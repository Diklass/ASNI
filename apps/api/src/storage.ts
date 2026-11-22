import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { mkdir,writeFile,readFile,unlink } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { config,supabase,HttpError } from './config.js';
export function validateFile(file:Express.Multer.File){
  // Multipart filenames without filename* are decoded as Latin-1 by Busboy.
  if([...file.originalname].every(c=>c.charCodeAt(0)<=255)){
    try{file.originalname=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.from(file.originalname,'latin1'));}catch{/* Already decoded or a genuine Latin-1 filename. */}
  }
  const ext=path.extname(file.originalname).toLowerCase();const data=file.buffer;
  if(!data.length||data.length>25*1024*1024)throw new HttpError(400,'Допустимы непустые файлы до 25 МБ');
  if(ext==='.pdf'&&data.subarray(0,5).toString()==='%PDF-'&&['application/pdf','application/octet-stream'].includes(file.mimetype))return 'application/pdf';
  if(ext==='.docx'&&data[0]===0x50&&data[1]===0x4b&&['application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/octet-stream'].includes(file.mimetype)){
    // Read uncompressed sizes before decompression to reject ZIP bombs.
    let expanded=0;let entries=0;for(let i=0;i<data.length-46;i++){if(data.readUInt32LE(i)===0x02014b50){expanded+=data.readUInt32LE(i+24);entries++;if(expanded>60*1024*1024||entries>2000)throw new HttpError(400,'Слишком большой распакованный DOCX');}}
    try{const parts=unzipSync(data,{filter:entry=>['[Content_Types].xml','word/document.xml'].includes(entry.name)});if(!parts['word/document.xml']||!parts['[Content_Types].xml'])throw new Error();return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';}catch{throw new HttpError(400,'Некорректный документ DOCX');}
  }
  if(ext==='.txt'&&['text/plain','application/octet-stream'].includes(file.mimetype)&&!data.includes(0)){
    try{new TextDecoder('utf-8',{fatal:true}).decode(data);return 'text/plain';}catch{throw new HttpError(400,'TXT должен быть в кодировке UTF-8');}
  }
  throw new HttpError(400,'Допустимы PDF, DOCX и TXT. Расширение, MIME и содержимое должны соответствовать формату.');
}
function localPath(key:string){const resolved=path.resolve(config.storageDir,key);if(!resolved.startsWith(config.storageDir+path.sep))throw new Error('Invalid storage key');return resolved;}
export async function putFile(userId:string,file:Express.Multer.File,mime:string){const key=`${userId}/${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
  if(config.storageMode==='supabase'){const {error}=await supabase!.storage.from(config.bucket).upload(key,file.buffer,{contentType:mime,upsert:false});if(error)throw new Error('Не удалось сохранить файл в Storage');}
  else{const target=localPath(key);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,file.buffer,{flag:'wx'});}return key;
}
export async function readFileBytes(key:string){if(config.storageMode==='supabase'){const {data,error}=await supabase!.storage.from(config.bucket).download(key);if(error)throw new Error('Не удалось прочитать файл');return Buffer.from(await data.arrayBuffer());}return readFile(localPath(key));}
export async function removeFile(key:string){if(config.storageMode==='supabase'){const {error}=await supabase!.storage.from(config.bucket).remove([key]);if(error)throw new Error('Не удалось удалить файл');}else{await unlink(localPath(key)).catch((e:NodeJS.ErrnoException)=>{if(e.code!=='ENOENT')throw e;});}}
export async function signedUrl(key:string){if(config.storageMode!=='supabase')return null;const {data,error}=await supabase!.storage.from(config.bucket).createSignedUrl(key,60);if(error)throw new Error('Не удалось создать ссылку');return data.signedUrl;}
