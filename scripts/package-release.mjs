import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {zipSync,strToU8} from 'fflate';
import {createHash} from 'node:crypto';
import {parse} from 'dotenv';
process.chdir(path.resolve(import.meta.dirname,'..'));
const roots=['apps','packages','prisma','scripts','assets','demo','.github','docs','tests'];
const rootFiles=['package.json','package-lock.json','tsconfig.base.json','.gitignore','.node-version','.env.example','.env.production.example','render.yaml','README.md','START_ASNI.cmd'];
const archive={};const manifest=[];
const settings=[process.env];
for(const file of ['.env','.env.production']){try{settings.push(parse(await readFile(file,'utf8')));}catch(error){if(error.code!=='ENOENT')throw error;}}
const secrets=settings.flatMap(env=>{
 const values=['GROQ_API_KEY','GEMINI_API_KEY','SUPABASE_SERVICE_ROLE_KEY','PG_PASSWORD','DATABASE_URL'].map(k=>env[k]);
 try{const password=new URL(env.DATABASE_URL).password;values.push(password,decodeURIComponent(password));}catch{}
 return values;
}).filter(v=>v&&v.length>=8&&!v.startsWith('YOUR_')&&!v.includes('PROJECT_REF'));
async function add(name){
 const normalized=name.replaceAll('\\','/');
 if(normalized.split('/').some(part=>['node_modules','dist','.git','.local'].includes(part)||part.startsWith('.env')&&!['.env.example','.env.production.example'].includes(part))||normalized.endsWith('.tsbuildinfo'))return;
 const bytes=new Uint8Array(await readFile(name));
 const text=Buffer.from(bytes).toString('utf8');if(secrets.some(value=>text.includes(value)))throw new Error('Secret found in release file: '+normalized);
 archive[normalized]=bytes;manifest.push({path:normalized,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
async function walk(directory){for(const entry of await readdir(directory,{withFileTypes:true})){if(entry.isDirectory()){if(!['node_modules','dist','.git','.local','screenshots'].includes(entry.name))await walk(path.join(directory,entry.name));}else if(entry.isFile())await add(path.join(directory,entry.name));}}
for(const root of roots)await walk(root);for(const file of rootFiles)await add(file);
archive['RELEASE-MANIFEST.json']=strToU8(JSON.stringify({version:JSON.parse(await readFile('package.json','utf8')).version,files:manifest},null,2));
await mkdir('releases',{recursive:true});const output='releases/ASNI-demo-source.zip';await writeFile(output,zipSync(archive,{level:6}));
await writeFile('releases/manifest.json',JSON.stringify({archive:output,files:manifest.length,sha256:createHash('sha256').update(await readFile(output)).digest('hex')},null,2));
console.log(`Release prepared: ${output}; ${manifest.length} files. Credentials and runtime data excluded.`);
