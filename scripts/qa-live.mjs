import {readFile,writeFile} from 'node:fs/promises';
const fixture=JSON.parse(await readFile('.local/browser-qa.json','utf8'));
const base='http://127.0.0.1:3001/api/v1';
const get=async url=>{const r=await fetch(base+url,{headers:{cookie:fixture.cookie}});if(!r.ok)throw new Error(await r.text());return r.json();};
const project=await get('/projects/'+fixture.projectId);if(project.sources.length!==2)throw new Error('Данные не сохранились после перезапуска');
const started=Date.now();const response=await fetch(base+'/search',{method:'POST',headers:{cookie:fixture.cookie,'Content-Type':'application/json'},body:JSON.stringify({query:'machine learning scientific research',providers:['semantic-scholar'],limit:5})});const data=await response.json();if(!response.ok)throw new Error(JSON.stringify(data));if(!data.sources.length||!data.sources.some(s=>s.doi))throw new Error('API не вернул реальные DOI');
for(const source of data.sources)if(source.provider==='crossref'&&!source.doi)throw new Error('Нет DOI');
await writeFile('.local/live-check.json',JSON.stringify({checkedAt:new Date().toISOString(),durationMs:Date.now()-started,sourceCount:data.sources.length,providers:[...new Set(data.sources.map(s=>s.provider))],warnings:data.warnings,doi:data.sources[0].doi,searchId:data.id},null,2));console.log('Проект и документы сохранились после перезапуска. Живой поиск:',{count:data.sources.length,providers:[...new Set(data.sources.map(s=>s.provider))],warnings:data.warnings});
