import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleProjectInquiry} from '../server/project-inquiries.mjs';

function fixture(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const file of ['0003_project_inquiries','0004_inquiry_attachments'])db.exec(readFileSync('drizzle/'+file+'.sql','utf8'));
  const env={Goodfind_Fitting_Studio_API:'fake-test-key',DB:{prepare(sql){
    return {bind(...values){
      const args=values.map(value=>value instanceof ArrayBuffer?new Uint8Array(value):value);
      const statement=db.prepare(sql);
      return {first:()=>statement.get(...args),run:()=>({meta:statement.run(...args)})};
    }};
  }}};
  const send=(body,fetcher)=>handleProjectInquiry(new Request('https://staging.example/api/inquiries',{
    method:'POST',headers:{Origin:'https://staging.example',Accept:'application/json'},body
  }),env,{fetcher});
  return {db,env,send};
}
function form() {
  const fields=new FormData();
  for(const [k,v] of Object.entries({name:'Test',email:'test@example.invalid',message:'Project mockup',organization:'Studio',timeline:'Spring',projectType:'Website or app'}))fields.set(k,v);
  return fields;
}
function picture() {
  const f=form();
  f.set('width','2'); f.set('height','1');
  f.set('attachment',new Blob([Uint8Array.from([230,195,203,0,30,80])],{type:'application/octet-stream'}),'reference.rgb');
  return f;
}
const moderate=flagged=>Response.json({results:[{flagged}]});
const decide=decision=>Response.json({choices:[{finish_reason:'stop',message:{content:decision}}]});

test('stores approved pixels and optional details together, and recognizes exact retries',async t=>{
  const {db,send}=fixture(t);
  let calls=0,reviewed;
  const fetcher=async(url,opts)=>{
    calls++;
    const payload=JSON.parse(opts.body);
    if(url.endsWith('/moderations')){
      reviewed=payload.input[0].image_url.url;
      return moderate(false);
    }
    assert.equal(payload.messages[1].content[0].image_url.url,reviewed);
    return decide('APPROVE');
  };
  assert.equal((await send(picture(),fetcher)).status,201);
  assert.equal((await send(picture(),fetcher)).status,200);
  assert.equal(calls,2);
  const row=db.prepare('SELECT * FROM project_inquiries').get();
  assert.equal(row.attachment_type,'image/png');
  assert.equal('data:image/png;base64,'+Buffer.from(row.attachment).toString('base64'),reviewed);
  assert.deepEqual(JSON.parse(row.details),{organization:'Studio',timeline:'Spring',projectType:'Website or app'});
});

test('rejections, malformed and unavailable reviews never reach private storage',async t=>{
  const {db,env,send}=fixture(t);
  assert.equal((await send(picture(),()=>moderate(true))).status,422);
  assert.equal((await send(picture(),url=>url.endsWith('/moderations')?moderate(false):decide('REJECT'))).status,422);
  for(const fetcher of [()=>{throw Error('network');},()=>Response.json({}),url=>url.endsWith('/moderations')?moderate(false):decide('unknown')]){
    assert.equal((await send(picture(),fetcher)).status,503);
  }
  const bad=picture();bad.set('width','1');
  assert.equal((await send(bad,()=>assert.fail('invalid file reached reviewer'))).status,422);
  delete env.Goodfind_Fitting_Studio_API;
  assert.equal((await send(picture(),()=>assert.fail())).status,503);
  assert.equal(db.prepare('SELECT count(*) AS n FROM project_inquiries').get().n,0);
  assert.equal((await send(new URLSearchParams(form()),()=>assert.fail())).status,201);
});

test('screens the full text brief and differentiates files on otherwise identical inquiries',async t=>{
  const {db,send}=fixture(t);
  for(const [body,flagged] of [['first proposal',false],['second proposal',false],['blocked fixture',true]]){
    const f=form();f.set('attachment',new Blob([body],{type:'text/plain'}),'brief.txt');
    assert.equal((await send(f,(_,opts)=>{assert.equal(JSON.parse(opts.body).input,body);return moderate(flagged);})).status,flagged?422:201);
  }
  for(const file of [new Blob([new Uint8Array([0,255])],{type:'text/plain'}),new Blob(['x'.repeat(16385)],{type:'text/plain'}),new Blob(['unsupported'],{type:'application/pdf'})]){
    const f=form();f.set('attachment',file,'brief');
    assert.equal((await send(f,()=>assert.fail())).status,422);
  }
  assert.equal(db.prepare('SELECT count(*) AS n FROM project_inquiries').get().n,2);
});
