import {createLocalPostgres} from './local-postgres.mjs';
import { existsSync } from 'node:fs';
import pg from 'pg';
export async function startDatabase(){
  if(process.env.LOCAL_POSTGRES!=='true')return null;
  const {PG_USER:user,PG_PASSWORD:password}=process.env;
  if(!user||!password)throw new Error('Выполните npm run setup для настройки БД');
  const port=Number(process.env.PG_PORT||55432);
  // Do not take over an unknown listener, even if it happens to accept a connection.
  const net=await import('node:net');
  const available=await new Promise(resolve=>{const s=net.createServer();s.once('error',()=>resolve(false));s.listen(port,'127.0.0.1',()=>s.close(()=>resolve(true)));});
  if(!available)throw new Error(`Порт PostgreSQL ${port} занят. Завершите предыдущий запуск АСНИ или укажите свободный PG_PORT и DATABASE_URL.`);
  const db=await createLocalPostgres({databaseDir:'.local/postgres',user,password,port,persistent:true,authMethod:'scram-sha-256',initdbFlags:['--encoding=UTF8','--locale=C'],postgresFlags:['-h','127.0.0.1'],onLog:()=>{},onError:message=>{if(String(message).includes('FATAL'))console.error(message);}});
  if(!existsSync('.local/postgres/PG_VERSION'))await db.initialise();
  await db.start();
  const client=new pg.Client({host:'127.0.0.1',port,user,password,database:'postgres'});
  await client.connect();
  const found=await client.query("SELECT 1 FROM pg_database WHERE datname='asni'");
  if(!found.rowCount)await client.query('CREATE DATABASE asni');
  await client.end();
  console.log(`PostgreSQL запущен на 127.0.0.1:${port}; данные: .local/postgres`);
  return db;
}
