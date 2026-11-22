import {createLocalPostgres} from './local-postgres.mjs';
import {parse} from 'dotenv';
import {existsSync} from 'node:fs';
import {readFile,cp,rm} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
process.chdir(path.resolve(import.meta.dirname,'..'));
if(!process.argv[2])throw new Error('Укажите каталог резервной копии: npm run backup:verify -- путь');
const backup=path.resolve(process.argv[2]);if(!existsSync(path.join(backup,'postgres/PG_VERSION')))throw new Error('Не найдена PostgreSQL в резервной копии');
const env=parse(await readFile(path.join(backup,'.env')));const destination=path.resolve('.local','restore-check-'+randomUUID());
await cp(path.join(backup,'postgres'),path.join(destination,'postgres'),{recursive:true});
const db=await createLocalPostgres({databaseDir:path.join(destination,'postgres'),user:env.PG_USER,password:env.PG_PASSWORD,port:55433,persistent:true,postgresFlags:['-h','127.0.0.1'],onLog:()=>{},onError:()=>{}});
try{await db.start();const client=new pg.Client({host:'127.0.0.1',port:55433,user:env.PG_USER,password:env.PG_PASSWORD,database:'asni'});try{await client.connect();const counts=await client.query('SELECT (SELECT count(*) FROM app_user)::int AS users,(SELECT count(*) FROM research_project)::int AS projects,(SELECT count(*) FROM uploaded_document)::int AS documents,(SELECT count(*) FROM literature_review)::int AS reviews');const files=await client.query('SELECT storage_key FROM uploaded_document');for(const file of files.rows){const full=path.resolve(backup,'uploads',file.storage_key);if(!full.startsWith(path.join(backup,'uploads')+path.sep)||!existsSync(full))throw new Error('Не найден файл резервной копии');}console.log('Восстановленная копия доступна. Проверены таблицы и все ссылки на файлы:',counts.rows[0]);}finally{await client.end();}}
finally{await db.stop();const root=path.resolve('.local')+path.sep;if(!destination.startsWith(root)||!path.basename(destination).startsWith('restore-check-'))throw new Error('Unsafe cleanup path');await rm(destination,{recursive:true,force:true});}
