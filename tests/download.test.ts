import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from '../apps/web/src/lib/api.js';

test('cloud file download remains binary without Content-Disposition after a signed redirect',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response('%PDF-test',{headers:{'Content-Type':'application/pdf'}});
 try{const blob=await request('/documents/test/download',{},true);assert.ok(blob instanceof Blob);assert.equal(await blob.text(),'%PDF-test');}
 finally{globalThis.fetch=original;}
});
