import 'dotenv/config';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { existsSync,unlinkSync,watchFile,unwatchFile } from 'node:fs';
import { startDatabase } from './postgres.mjs';
process.chdir(path.resolve(import.meta.dirname,'..'));
if(existsSync('.local/stop'))unlinkSync('.local/stop');
const database=await startDatabase();
let children=[];let stopping=false;
async function stop(code=0){if(stopping)return;stopping=true;unwatchFile('.local/stop');for(const p of children){if(p.exitCode===null)p.kill('SIGTERM');}await new Promise(r=>setTimeout(r,1200));if(database)await database.stop();process.exitCode=code;}
watchFile('.local/stop',{interval:500},()=>{if(existsSync('.local/stop'))void stop();});
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
function launch(file,args){const child=spawn(process.execPath,[file,...args],{stdio:'inherit',env:process.env});children.push(child);return child;}
try{
  const migrate=launch('node_modules/prisma/build/index.js',['migrate','deploy']);
  const code=await new Promise(resolve=>migrate.once('exit',resolve));
  if(code!==0)await stop(1);
  const dev=process.argv.includes('--dev');
  const api=launch(dev?'node_modules/tsx/dist/cli.mjs':'apps/api/dist/server.js',dev?['watch','apps/api/src/server.ts']:[]);
  if(dev)launch('node_modules/vite/bin/vite.js',['apps/web','--host','127.0.0.1']);
  api.once('exit',code=>stop(code||0));
}catch(error){console.error(error);await stop(1);}
