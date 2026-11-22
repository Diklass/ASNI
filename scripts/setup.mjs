import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
process.chdir(path.resolve(import.meta.dirname,'..'));
mkdirSync('.local',{recursive:true});
if(!existsSync('.env')) {
  const password=randomBytes(24).toString('hex');
  writeFileSync('.env',readFileSync('.env.example','utf8').replaceAll('CHANGE_ME',password));
  console.log('Создан .env со случайным паролем локальной БД.');
}
const npm=process.platform==='win32'?'npm.cmd':'npm';
function run(args){const r=spawnSync(npm,args,{stdio:'inherit',shell:process.platform==='win32'});if(r.status!==0)process.exit(r.status||1);}
run(['run','db:generate']);
run(['run','build']);
console.log('Готово. Запуск: npm start (или START_ASNI.cmd). Первый запуск создаст PostgreSQL и применит миграции.');
