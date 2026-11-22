import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {cloudDatabaseSettings} from './cloud-database.mjs';
const required=['DATABASE_URL','SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','APP_ORIGIN','GROQ_API_KEY'];
const missing=required.filter(key=>!process.env[key]);if(missing.length)throw new Error('Cloud configuration missing: '+missing.join(', '));
if(process.env.AUTH_MODE!=='supabase'||process.env.STORAGE_MODE!=='supabase')throw new Error('Cloud requires Supabase Auth and private Storage.');
if(new URL(process.env.APP_ORIGIN).protocol!=='https:')throw new Error('Cloud APP_ORIGIN must use HTTPS.');
const database=await cloudDatabaseSettings();
process.env.DATABASE_URL=database.prismaUrl;
function run(file,args){return new Promise((resolve,reject)=>{const child=spawn(process.execPath,[file,...args],{stdio:'inherit',env:process.env});child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(new Error('Cloud startup command failed')));});}
await run('node_modules/prisma/build/index.js',['migrate','deploy']);
const connection=new pg.Client(database.pgOptions);
try{await connection.connect();await connection.query(await readFile('docs/deploy/supabase.sql','utf8'));}finally{await connection.end();}
console.log('Cloud database migrations and access restrictions applied.');
const server=spawn(process.execPath,['apps/api/dist/server.js'],{stdio:'inherit',env:process.env});
process.on('SIGTERM',()=>server.kill('SIGTERM'));process.on('SIGINT',()=>server.kill('SIGINT'));
server.on('exit',code=>{process.exitCode=code||0;});
