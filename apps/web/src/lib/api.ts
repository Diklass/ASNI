import { createClient,type SupabaseClient } from '@supabase/supabase-js';
export let supabase:SupabaseClient|null=null;
export let appConfig:any=null;
export async function initConfig(){appConfig=await request('/config');if(appConfig.authMode==='supabase')supabase=createClient(appConfig.supabaseUrl,appConfig.supabaseAnonKey);return appConfig;}
export async function request(url:string,options:RequestInit={},asBlob=false){
  const headers=new Headers(options.headers);if(options.body&&!(options.body instanceof FormData))headers.set('Content-Type','application/json');
  if(supabase){const {data}=await supabase.auth.getSession();if(data.session)headers.set('Authorization',`Bearer ${data.session.access_token}`);}
  const response=await fetch('/api/v1'+url,{credentials:'include',...options,headers});
  if(!response.ok){let message='Ошибка соединения с сервером';try{message=(await response.json()).error||message;}catch{}throw new Error(message);}
  if(response.status===204)return null;if(asBlob||response.headers.get('Content-Disposition'))return response.blob();return response.json();
}
export const post=(url:string,data:any={})=>request(url,{method:'POST',body:JSON.stringify(data)});
export const patch=(url:string,data:any)=>request(url,{method:'PATCH',body:JSON.stringify(data)});
export const del=(url:string)=>request(url,{method:'DELETE'});
export async function download(url:string,filename:string){const blob=await request(url,{},true);const objectUrl=URL.createObjectURL(blob);const a=document.createElement('a');a.href=objectUrl;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);}
