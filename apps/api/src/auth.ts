import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import type { Request,Response,NextFunction } from 'express';
import { db,config,supabase,HttpError } from './config.js';
declare global {namespace Express {interface Request {userId:string}}}
const hashToken=(value:string)=>createHash('sha256').update(value).digest('hex');
export function passwordHash(password:string){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64).toString('hex');}
export function passwordValid(password:string,hash:string){const [salt,value]=hash.split(':');const a=Buffer.from(value,'hex'),b=scryptSync(password,salt,64);return a.length===b.length&&timingSafeEqual(a,b);}
export function sessionToken(req:Request){const cookie=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('asni_session='));return cookie?.slice('asni_session='.length);}
export async function newSession(userId:string,res:Response){const token=randomBytes(32).toString('hex');const expiresAt=new Date(Date.now()+7*86400000);await db.localSession.create({data:{id:hashToken(token),userId,expiresAt}});res.cookie('asni_session',token,{httpOnly:true,sameSite:'strict',secure:config.production,maxAge:7*86400000,path:'/'});}
export async function revokeSession(req:Request,res:Response){const token=sessionToken(req);if(token)await db.localSession.deleteMany({where:{id:hashToken(token)}});res.clearCookie('asni_session',{path:'/'});}
export async function requireAuth(req:Request,_res:Response,next:NextFunction){try{
  if(config.authMode==='supabase'){
    const token=req.headers.authorization?.replace(/^Bearer /i,'');if(!token)throw new HttpError(401,'Войдите в аккаунт');
    const {data,error}=await supabase!.auth.getUser(token);if(error||!data.user?.email)throw new HttpError(401,'Сессия истекла');
    const user=data.user;await db.user.upsert({where:{id:user.id},create:{id:user.id,email:user.email!,fullName:String(user.user_metadata.full_name||user.email)},update:{email:user.email!}});req.userId=user.id;
  }else{
    const token=sessionToken(req);if(!token)throw new HttpError(401,'Войдите в аккаунт');
    const session=await db.localSession.findUnique({where:{id:hashToken(token)}});if(!session||session.expiresAt<new Date())throw new HttpError(401,'Сессия истекла');req.userId=session.userId;
  }next();
}catch(error){next(error);}}
export function checkOrigin(req:Request,_res:Response,next:NextFunction){if(!['GET','HEAD','OPTIONS'].includes(req.method)){
  const origin=req.headers.origin;if(origin&&origin!==config.origin&&!( !config.production&&origin==='http://127.0.0.1:5173'))return next(new HttpError(403,'Недопустимый источник запроса'));
  if(req.headers['sec-fetch-site']==='cross-site')return next(new HttpError(403,'Межсайтовый запрос отклонён'));
}next();}
