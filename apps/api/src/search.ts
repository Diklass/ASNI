import { createHash } from 'node:crypto';
import { z } from 'zod';
import { searchInput } from '@asni/shared';
import { db, HttpError, serviceEvent } from './config.js';
type Input=z.infer<typeof searchInput>;
type Publication={title:string;doi:string|null;year:number|null;venue:string|null;abstract:string|null;url:string|null;provider:string;externalId:string;citationCount:number|null;authors:string[];type:string};
export const normalizeDoi=(v:unknown)=>typeof v==='string'?v.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'').replace(/^doi:\s*/i,'').toLowerCase():null;
const plain=(v:unknown)=>typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim():'';
const validDoi=(v:unknown)=>{const d=normalizeDoi(v);return d&&/^10\.\d{4,9}\/\S+$/.test(d)?d:null;};
async function json(url:string,headers:Record<string,string>={}){const res=await fetch(url,{headers:{'User-Agent':`ASNI/1.0 ${process.env.CROSSREF_MAILTO||'(research workspace)'}`,Accept:'application/json',...headers},signal:AbortSignal.timeout(18000)});if(!res.ok)throw new Error(`HTTP ${res.status}`);return res.json();}
async function crossref(input:Input):Promise<Publication[]>{
  const params=new URLSearchParams({query:input.query,rows:String(input.limit)});
  const filters=[];if(input.yearFrom)filters.push(`from-pub-date:${input.yearFrom}-01-01`);if(input.yearTo)filters.push(`until-pub-date:${input.yearTo}-12-31`);
  const typeMap:Record<string,string>={article:'journal-article',book:'book',conference:'proceedings-article'};if(typeMap[input.type])filters.push(`type:${typeMap[input.type]}`);
  if(filters.length)params.set('filter',filters.join(','));if(input.sort==='newest'){params.set('sort','published');params.set('order','desc');}if(process.env.CROSSREF_MAILTO)params.set('mailto',process.env.CROSSREF_MAILTO);
  const result=await json(`https://api.crossref.org/works?${params}`);
  return (result.message?.items||[]).filter((p:any)=>p.title?.[0]).map((p:any)=>({title:plain(p.title[0]).slice(0,1000),doi:validDoi(p.DOI),year:(p.published?.['date-parts']||p.issued?.['date-parts'])?.[0]?.[0]||null,venue:plain(p['container-title']?.[0])||null,abstract:plain(p.abstract)||null,url:validDoi(p.DOI)?`https://doi.org/${validDoi(p.DOI)}`:null,provider:'crossref',externalId:String(p.DOI),citationCount:Number.isInteger(p['is-referenced-by-count'])?p['is-referenced-by-count']:null,authors:(p.author||[]).map((a:any)=>plain([a.given,a.family].filter(Boolean).join(' '))).filter(Boolean).slice(0,100),type:p.type==='book'?'book':p.type==='proceedings-article'?'conference':/review/i.test(p.title[0])?'review':'article'}));
}
async function semantic(input:Input):Promise<Publication[]>{
  const params=new URLSearchParams({query:input.query,limit:String(input.limit),fields:'title,authors,year,abstract,venue,externalIds,url,citationCount,publicationTypes'});
  if(input.yearFrom||input.yearTo)params.set('year',`${input.yearFrom||''}:${input.yearTo||''}`);
  const data=await json(`https://api.semanticscholar.org/graph/v1/paper/search?${params}`,process.env.SEMANTIC_SCHOLAR_API_KEY?{'x-api-key':process.env.SEMANTIC_SCHOLAR_API_KEY}:{});
  return (data.data||[]).filter((p:any)=>p.title).map((p:any)=>({title:plain(p.title).slice(0,1000),doi:validDoi(p.externalIds?.DOI),year:p.year||null,venue:plain(p.venue)||null,abstract:plain(p.abstract)||null,url:`https://www.semanticscholar.org/paper/${encodeURIComponent(p.paperId)}`,provider:'semantic-scholar',externalId:p.paperId,citationCount:p.citationCount??null,authors:(p.authors||[]).map((a:any)=>plain(a.name)).filter(Boolean).slice(0,100),type:p.publicationTypes?.includes('Review')?'review':p.publicationTypes?.includes('Book')?'book':p.publicationTypes?.includes('Conference')?'conference':'article'}));
}
export const providerState=new Map<string,{status:string;checkedAt:string;message:string}>();
async function providerCall(provider:string,input:Input){try{const data=await(provider==='crossref'?crossref(input):semantic(input));const previous=providerState.get(provider);providerState.set(provider,{status:'available',checkedAt:new Date().toISOString(),message:`Получено: ${data.length}`});if(previous?.status==='unavailable')await serviceEvent(provider,'recovered','Поставщик снова доступен');return data;}catch(error){const message=error instanceof Error?error.message:'Ошибка соединения';providerState.set(provider,{status:'unavailable',checkedAt:new Date().toISOString(),message});await serviceEvent(provider,'failed',message);throw new Error(`${provider}: ${message}`);}}
async function storePublication(p:Publication){
  const where=p.doi?{doi:p.doi}:{provider_externalId:{provider:p.provider,externalId:p.externalId}};
  const existing=await db.source.findUnique({where});
  if(existing){if(!existing.abstract&&p.abstract)await db.source.update({where:{id:existing.id},data:{abstract:p.abstract}});return existing;}
  try{return await db.source.create({data:{...p,authors:{create:p.authors.map((name,order)=>({order,author:{create:{name:name.slice(0,255)}}}))}}});}catch(error){const duplicate=await db.source.findUnique({where});if(duplicate)return duplicate;throw error;}
}
export async function runSearch(input:Input,userId:string){
  const providers=[...new Set(input.providers)];const results=await Promise.allSettled(providers.map(p=>providerCall(p,input)));
  const warnings:string[]=[];let items:Publication[]=[];let successful=results.filter(r=>r.status==='fulfilled').length;
  results.forEach((r,i)=>r.status==='fulfilled'?items.push(...r.value):warnings.push(`${providers[i]} недоступен. ${r.reason.message}`));
  if(!items.length&&results.every(r=>r.status==='rejected')){
    const fallback=providers.includes('crossref')?'semantic-scholar':'crossref';
    if(!providers.includes(fallback)){try{items=await providerCall(fallback,input);successful++;warnings.push(`Автоматически использован ${fallback}`);await serviceEvent('search','fallback',`Переключение на ${fallback}`);}catch(error){warnings.push(String(error));}}
  }
  if(!successful)throw new HttpError(503,'Научные API временно недоступны. Сохранённые материалы и документы доступны. Повторите поиск позже.');
  const seen=new Set<string>();items=items.filter(p=>{const k=p.doi||createHash('sha256').update(p.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')+p.year).digest('hex');if(seen.has(k))return false;seen.add(k);return input.type==='all'||p.type===input.type;});
  if(input.sort==='newest')items.sort((a,b)=>(b.year||0)-(a.year||0));
  const saved:{id:string}[]=[];for(const item of items.slice(0,input.limit))saved.push(await storePublication(item));
  const query=await db.searchQuery.create({data:{userId,query:input.query,filters:input,warnings,results:{create:saved.map((s,position)=>({sourceId:s.id,position}))}}});
  const sources=await db.source.findMany({where:{id:{in:saved.map(s=>s.id)}},include:{authors:{include:{author:true},orderBy:{order:'asc'}}}});
  sources.sort((a,b)=>saved.findIndex(s=>s.id===a.id)-saved.findIndex(s=>s.id===b.id));return {id:query.id,sources,warnings,mode:'keyword'};
}
export async function citationLinks(doi:string|null,externalId:string|null,provider:string|null,direction:string){
  const id=doi?`DOI:${doi}`:provider==='semantic-scholar'?externalId:null;if(!id)return {items:[],message:'Нет идентификатора для запроса цитирований'};
  const data=await json(`https://api.semanticscholar.org/graph/v1/paper/${encodeURIComponent(id)}/${direction}?fields=title,authors,year,url,externalIds&limit=30`,process.env.SEMANTIC_SCHOLAR_API_KEY?{'x-api-key':process.env.SEMANTIC_SCHOLAR_API_KEY}:{});
  return {items:(data.data||[]).map((i:any)=>i.citingPaper||i.citedPaper).filter(Boolean),message:'Данные Semantic Scholar; список может быть неполным'};
}
export async function probeProviders(){const input=searchInput.parse({query:'research',limit:1});await Promise.allSettled(['crossref','semantic-scholar'].map(p=>providerCall(p,input)));}
