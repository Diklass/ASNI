// Disposable local QA account; never a default product account.
import {writeFile,mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:3001/api/v1';
const response=await fetch(base+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'browser-qa@example.test',password:'QA-local-ASNI-2026!',fullName:'Проверка интерфейса'})});
const user=await response.json();if(!response.ok)throw new Error(user.error);
const cookie=response.headers.get('set-cookie').split(';')[0];
const request=async(url,data)=>{const r=await fetch(base+url,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});const body=await r.json();if(!r.ok)throw new Error(body.error);return body;};
const project=await request('/projects',{title:'Анализ научных текстов',description:'Временный проект для проверки рабочего сценария и интерфейса. Данные будут удалены после тестирования.'});
for(const [name,text] of [['Исследование методов.txt','Цель исследования — оценить методы обработки научных текстов. Метод включает сравнительный анализ правил и языковых моделей. Результаты показали необходимость проверять выводы по цитатам. Вывод: прозрачность источников повышает проверяемость анализа.'],['Проверяемость результатов.txt','Цель работы — исследовать проверяемость результатов анализа. Метод: эксперимент на открытых научных текстах и ручная проверка цитат. Результаты показали, что точные фрагменты позволяют обнаружить ошибки интерпретации. В заключение рекомендуется сохранять первоисточники и отмечать ограничения данных.']]){
  const form=new FormData();form.set('projectId',project.id);form.set('file',new Blob([text],{type:'text/plain'}),name);const r=await fetch(base+'/documents/upload',{method:'POST',headers:{cookie},body:form});if(!r.ok)throw new Error(await r.text());
}
await mkdir('.local',{recursive:true});await writeFile('.local/browser-qa.json',JSON.stringify({id:user.id,cookie,projectId:project.id}));
console.log('Временный QA-проект создан.');
