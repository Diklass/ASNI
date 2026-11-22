import 'dotenv/config';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import pino from 'pino';
export const db=new PrismaClient();
export const log=pino({redact:['password','token','authorization','cookie'],level:process.env.LOG_LEVEL||'info'});
export const config={port:Number(process.env.PORT||3001),host:process.env.HOST||'127.0.0.1',origin:process.env.APP_ORIGIN||'http://127.0.0.1:3001',authMode:process.env.AUTH_MODE||'local',storageMode:process.env.STORAGE_MODE||'local',storageDir:path.resolve(process.env.STORAGE_DIR||'.local/uploads'),bucket:process.env.SUPABASE_STORAGE_BUCKET||'asni-documents',production:process.env.NODE_ENV==='production'};
export const supabase=process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY?createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}):null;
if(config.authMode==='supabase'&&!supabase)throw new Error('Supabase Auth не настроен');
if(config.storageMode==='supabase'&&!supabase)throw new Error('Supabase Storage не настроен');
if(config.production&&config.authMode==='local'&&!process.env.ALLOW_LOCAL_AUTH_PRODUCTION)throw new Error('Для production настройте Supabase Auth или явно разрешите local auth');
export class HttpError extends Error{constructor(public status:number,message:string){super(message);}}
export const notFound=()=>new HttpError(404,'Объект не найден');
export async function serviceEvent(component:string,status:string,message:string){log.info({component,status,message},'service');await db.serviceEvent.create({data:{component,status,message:message.slice(0,1000)}}).catch(()=>{});}
