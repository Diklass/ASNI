import EmbeddedPostgres from 'embedded-postgres';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
export async function createLocalPostgres(options){
  const database=new EmbeddedPostgres(options);
  const platform=process.platform==='win32'?'windows':process.platform;
  const {pg_ctl}=await import(`@embedded-postgres/${platform}-${process.arch}`);
  let stopped=false;
  // embedded-postgres uses taskkill /f on Windows. pg_ctl performs a checkpoint
  // and removes the PID file, which is essential for a consistent cold backup.
  database.stop=async()=>{if(stopped)return;await promisify(execFile)(pg_ctl,['stop','-D',path.resolve(options.databaseDir),'-m','fast','-w','-t','30'],{windowsHide:true});stopped=true;};
  return database;
}
