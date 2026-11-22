import { randomUUID } from 'node:crypto';
import type { Prisma,Job } from '@prisma/client';
import { db,log,serviceEvent } from './config.js';
import { readFileBytes } from './storage.js';
import { extractText,type Page } from './extraction.js';
import { analyze,verifyEvidence } from './ai.js';
import { AiQuotaWait,AiRequestError } from './groq.js';
let stopping=false;let running=false;let timer:NodeJS.Timeout|undefined;
class WaitingForAnalysis extends Error {}
export function jobData(userId:string,kind:string,targetId:string,payload:Prisma.InputJsonValue={}){return {userId,kind,targetId,payload};}
export async function claimJob(){return db.$transaction(async tx=>{
  const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM analysis_job WHERE ((status='queued' AND available_at<=NOW()) OR (status='processing' AND lease_until<NOW())) ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1`;
  if(!rows.length)return null;const id=rows[0].id;
  return tx.job.update({where:{id},data:{status:'processing',attempts:{increment:1},leaseUntil:new Date(Date.now()+180000),leaseToken:randomUUID()}});
});}
async function fenced(job:Job,work:(tx:Prisma.TransactionClient)=>Promise<void>){await db.$transaction(async tx=>{const locked=await tx.$queryRaw<{id:string}[]>`SELECT id FROM analysis_job WHERE id=${job.id}::uuid AND lease_token=${job.leaseToken}::uuid AND status='processing' FOR UPDATE`;if(!locked.length)return;await work(tx);await tx.job.update({where:{id:job.id},data:{status:'completed',leaseToken:null,leaseUntil:null,error:null}});});}
async function processExtraction(job:Job){
  const document=await db.document.findFirst({where:{id:job.targetId,userId:job.userId}});if(!document)throw new Error('Документ удалён');
  await db.extraction.update({where:{documentId:document.id},data:{status:'processing',error:null}});
  const result=await extractText(await readFileBytes(document.storageKey),document.mime);
  await fenced(job,async tx=>{await tx.extraction.update({where:{documentId:document.id},data:{status:'completed',text:result.text,pages:result.pages as unknown as Prisma.InputJsonValue,error:null}});});
}
async function processAnalysis(job:Job){
  const analysis=await db.analysis.findFirst({where:{id:job.targetId,userId:job.userId},include:{source:true,document:{include:{extraction:true}}}});if(!analysis)throw new Error('Анализ удалён');
  await db.analysis.update({where:{id:analysis.id},data:{status:'processing',error:null}});
  let text:string;let pages:Page[];let inputType:string;
  if(analysis.documentId){const extraction=analysis.document?.extraction;if(extraction?.status!=='completed')throw new Error('Сначала дождитесь извлечения текста документа');text=extraction.text;pages=extraction.pages as unknown as Page[];inputType='document';}
  else{text=analysis.source.abstract||'';pages=[{page:null,text,start:0,end:text.length}];inputType='abstract';}
  if(text.trim().length<30)throw new Error('Нет аннотации или извлечённого текста. Загрузите полный документ.');
  const started=Date.now();const result=await analyze(text,analysis.engine);const evidence=verifyEvidence(result.data,text,pages,inputType);
  if(analysis.engine!=='extractive'&&!evidence.length)throw new Error('Модель не вернула ни одной проверяемой цитаты. Результат отклонён.');
  const {evidence:_,...content}=result.data;
  const evidenceFields=new Set(evidence.map(e=>e.field));
  if(analysis.engine!=='extractive')for(const field of ['summary','goal','methods','findings','conclusion'] as const){if(!evidenceFields.has(field)&&!content[field].includes('явно не указано'))content[field]='Не подтверждено: модель не предоставила точной цитаты для этого раздела.';}
  if(result.truncated)content.summary+='\n\nОбработаны первые 70 000 символов документа; выводы не охватывают оставшуюся часть.';
  await fenced(job,async tx=>{await tx.evidence.deleteMany({where:{analysisId:analysis.id}});await tx.analysis.update({where:{id:analysis.id},data:{...content,status:'completed',inputType,model:result.model,durationMs:Date.now()-started,error:null,evidence:{create:evidence}}});});
}
async function processReview(job:Job){
  const review=await db.review.findFirst({where:{id:job.targetId,project:{ownerId:job.userId}},include:{sources:{include:{source:{include:{authors:{include:{author:true},orderBy:{order:'asc'}}}}}}}});if(!review)throw new Error('Обзор удалён');
  const analyses=await db.analysis.findMany({where:{userId:job.userId,sourceId:{in:review.sources.map(s=>s.sourceId)},status:'completed'},orderBy:{createdAt:'desc'},include:{evidence:true}});
  if(await db.analysis.count({where:{userId:job.userId,sourceId:{in:review.sources.map(s=>s.sourceId)},status:{in:['queued','processing']}}}))throw new WaitingForAnalysis('Ожидание анализов источников');
  await db.review.update({where:{id:review.id},data:{status:'processing'}});
  const parts=[review.title,'Обзор подготовлен из сохранённых результатов анализа. Сопоставление требует проверки исследователем.'];
  const fields=[['goal','Цели исследований'],['methods','Методы'],['findings','Результаты'],['conclusion','Выводы']] as const;
  for(const [field,title] of fields){parts.push(`\n${title}`);review.sources.forEach(({source},i)=>{const a=analyses.find(a=>a.sourceId===source.id);parts.push(`[${i+1}] ${a?.[field]||'Анализ отсутствует; выводы не сформированы.'}`);});}
  parts.push('\nОграничения');review.sources.forEach(({source},i)=>{const a=analyses.find(a=>a.sourceId===source.id);parts.push(`[${i+1}] ${a?`${a.engine==='extractive'?'Извлечение фрагментов, без ИИ':`ИИ: ${a.model}`}; ${a.inputType==='abstract'?'анализ только аннотации':'анализ загруженного текста'}.`:'Нет анализа.'}`);});
  parts.push('\nПроверяемые фрагменты');review.sources.forEach(({source},i)=>{const a=analyses.find(a=>a.sourceId===source.id);for(const e of a?.evidence||[])parts.push(`[${i+1}] «${e.quote}»${e.page?` (с. ${e.page})`:e.inputType==='abstract'?' (аннотация)':' (текст документа)'}`);});
  parts.push('\nСписок источников');review.sources.forEach(({source:s},i)=>parts.push(`[${i+1}] ${s.authors.map(a=>a.author.name).join(', ')}. ${s.title}. ${s.year||'Год не указан'}. ${s.doi?`https://doi.org/${s.doi}`:s.url||'Пользовательский документ'}`));
  await fenced(job,async tx=>{await tx.review.update({where:{id:review.id},data:{content:parts.join('\n\n'),status:'completed',error:null}});});
}
export async function workOnce(){if(running||stopping)return;running=true;let job:Job|null=null;let heartbeat:NodeJS.Timeout|undefined;
  try{job=await claimJob();if(!job)return;
    if(job.attempts>job.maxAttempts)throw new Error('Исчерпаны попытки после прерывания задачи');
    const active=job;heartbeat=setInterval(()=>{void db.job.updateMany({where:{id:active.id,leaseToken:active.leaseToken,status:'processing'},data:{leaseUntil:new Date(Date.now()+180000)}}).catch(e=>log.error({message:String(e)},'lease heartbeat'));},30000);
    if(job.kind==='extract')await processExtraction(job);else if(job.kind==='analysis')await processAnalysis(job);else if(job.kind==='review')await processReview(job);else throw new Error('Неизвестный вид задачи');
  }catch(error){if(job){
    if(error instanceof WaitingForAnalysis||error instanceof AiQuotaWait){const delay=error instanceof AiQuotaWait?error.retryAfterMs||60000:3000;await db.$transaction(async tx=>{const j=await tx.job.updateMany({where:{id:job!.id,leaseToken:job!.leaseToken,status:'processing'},data:{status:'queued',attempts:{decrement:1},availableAt:new Date(Date.now()+delay),leaseToken:null,leaseUntil:null,error:error.message}});if(j.count&&job!.kind==='analysis')await tx.analysis.updateMany({where:{id:job!.targetId},data:{status:'queued',error:error.message}});});return;}
    const message=error instanceof Error?error.message:'Ошибка обработки';const failed=job.attempts>=job.maxAttempts||error instanceof AiRequestError&&error.permanent;const active=job;
    await db.$transaction(async tx=>{const locked=await tx.$queryRaw<{id:string}[]>`SELECT id FROM analysis_job WHERE id=${active.id}::uuid AND lease_token=${active.leaseToken}::uuid AND status='processing' FOR UPDATE`;if(!locked.length)return;
      await tx.job.update({where:{id:active.id},data:{status:failed?'failed':'queued',error:message,availableAt:new Date(Date.now()+Math.min(60000,active.attempts*5000)),leaseUntil:null,leaseToken:null}});
      if(active.kind==='extract')await tx.extraction.updateMany({where:{documentId:active.targetId},data:{status:failed?'failed':'queued',error:message}});
      if(active.kind==='analysis')await tx.analysis.updateMany({where:{id:active.targetId},data:{status:failed?'failed':'queued',error:message}});
      if(active.kind==='review')await tx.review.updateMany({where:{id:active.targetId},data:{status:failed?'failed':'queued',error:message}});
    });await serviceEvent('worker',failed?'failed':'retry',message);
  }else log.error({message:String(error)},'worker');}finally{if(heartbeat)clearInterval(heartbeat);running=false;}
}
export function startWorker(){stopping=false;timer=setInterval(()=>void workOnce(),Number(process.env.WORKER_POLL_MS||1500));void workOnce();}
export async function stopWorker(){stopping=true;if(timer)clearInterval(timer);const until=Date.now()+10000;while(running&&Date.now()<until)await new Promise(r=>setTimeout(r,100));}
