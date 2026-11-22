import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFragments,materializeEvidence} from '../apps/api/src/groq.js';

test('Groq fragment IDs reconstruct original quotes and offsets',()=>{
 const text='  Цель исследования — сравнить способы анализа.\nРезультат: оценка 28.4 сохраняется без разделения числа.\n  Метод — сравнительный эксперимент.';
 const fragments=makeFragments(text);assert.ok(fragments.length>=3);
 for(const f of fragments)assert.equal(text.slice(f.start,f.end),f.text);
 assert.ok(fragments.some(f=>f.text.includes('28.4')));
 const raw={summary:'Краткое содержание исследования.',goal:'Сравнение способов анализа.',methods:'Сравнительный эксперимент.',findings:'Оценка равна 28.4.',conclusion:'Результаты требуют проверки.',evidence:{summary:[fragments[0].id],goal:[fragments[0].id],methods:[fragments.at(-1)!.id],findings:[fragments[1].id],conclusion:[fragments[1].id]}};
 const result=materializeEvidence(raw,fragments);assert.equal(result.evidence.length,5);for(const e of result.evidence)assert.ok(text.includes(e.quote));
 assert.throws(()=>materializeEvidence({...raw,evidence:{...raw.evidence,goal:['unknown']}},fragments),/неизвестный/);
 assert.throws(()=>materializeEvidence({...raw,goal:'English output'},fragments),/русский/);
 const missing=materializeEvidence({...raw,goal:'Необоснованное утверждение.',evidence:{...raw.evidence,goal:[]}},fragments);assert.match(missing.goal,/явно не указано/);
 const noSummary=materializeEvidence({...raw,summary:'В доступном тексте явно не указано',evidence:{...raw.evidence,summary:[]}},fragments);assert.match(noSummary.summary,/Сравнение способов/);assert.ok(noSummary.evidence.some(e=>e.field==='summary'));
 const readable=materializeEvidence({...raw,goal:'Сравнение способов анализа (f1).'},fragments);assert.equal(readable.goal,'Сравнение способов анализа.');
});

test('Groq fragments remain bounded for a continuous long sentence',()=>{
 const text='Длинный текст без конечной пунктуации '.repeat(150);
 const fragments=makeFragments(text);assert.ok(fragments.length>2);for(const f of fragments){assert.ok(f.text.length<=1000);assert.equal(text.slice(f.start,f.end),f.text);}
});
