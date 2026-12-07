import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../dist/server/index.js';

test('contact form delivers privately, acknowledges retries, and reports unavailable delivery',async()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync('drizzle/0003_project_inquiries.sql','utf8'));
  db.exec(readFileSync('drizzle/0004_inquiry_attachments.sql','utf8'));
  const DB={prepare:sql=>({bind:(...values)=>({first:()=>db.prepare(sql).get(...values)})})};
  const fields={name:'Local tester',email:'tester@example.org',message:'A storefront with an accessible product gallery.'};
  const origin='https://goodfind.example';
  const post=(values=fields,env={DB},headers={})=>worker.fetch(new Request(origin+'/api/inquiries',{
    method:'POST',headers:{origin,accept:'application/json',...headers},body:new URLSearchParams(values)
  }),env);
  assert.equal((await post()).status,201);
  assert.equal((await post()).status,200);
  const stored=db.prepare('SELECT name,email,message FROM project_inquiries').get();
  assert.deepEqual({...stored},fields);
  assert.equal((await post({...fields,email:'missing-address'})).status,422);
  assert.equal((await post({...fields,message:' '.repeat(25)})).status,422);
  assert.equal((await post(fields,{DB},{origin:'https://elsewhere.example'})).status,403);
  assert.equal((await post(fields,{})).status,503);
  for(let n=0;n<4;n++)assert.equal((await post({...fields,message:'Project '+n})).status,201);
  assert.equal((await post({...fields,message:'Over limit'})).status,429);
  assert.equal((await post()).status,200);
  assert.equal((await worker.fetch(new Request(origin+'/api/inquiries'),{DB})).status,405);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM project_inquiries').get().n,5);
  db.close();
});
