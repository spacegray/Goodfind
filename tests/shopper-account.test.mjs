import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleShopperAccount} from '../server/shopper-account.mjs';

function setup(){
  const sql=new DatabaseSync(':memory:');
  sql.exec(readFileSync('drizzle/0002_shopper_accounts.sql','utf8'));
  const DB={prepare(text){const stmt=sql.prepare(text);return {bind(...params){return {
    first:async()=>stmt.get(...params),run:async()=>({meta:stmt.run(...params)})
  };}};}};
  return (owner, state, rev, extra={})=>{
    const headers={'Content-Type':'application/json',Origin:'https://example.test',...extra};
    if(owner)headers['oai-authenticated-user-id']=owner;
    if(rev)headers['If-Match']=rev;
    const request=new Request('https://example.test/api/account',{headers,method:state===undefined?'GET':'PUT',body:JSON.stringify(state)});
    return handleShopperAccount(request,{DB});
  };
}
test('authenticated shopping persists across requests and is isolated by owner and revision',async()=>{
  const api=setup();
  assert.equal((await api(null)).status,401);
  const first=await api('alice');
  assert.match(first.headers.get('Cache-Control'),/no-store/);
  const a=await first.json(), b=await (await api('ben')).json();
  const state={favorites:['linen'],list:[{id:'id1',text:'Black pumps',done:false}],savedLists:[],collections:[{id:'c1',name:'Weekend',items:['linen']}],outfit:['linen'],preferences:{priority:'price',interests:['Fashion']}};
  assert.equal((await api('alice',state,a.revision,{Origin:'https://elsewhere.test'})).status,403);
  assert.equal((await api('alice',state)).status,428);
  assert.equal((await api('ben',state,a.revision)).status,409);
  assert.equal((await api('alice',state,a.revision)).status,200);
  assert.equal((await api('alice',{},a.revision)).status,409);
  assert.deepEqual((await (await api('alice')).json()).state,state);
  assert.deepEqual(await (await api('ben')).json(),b);
});
test('invalid and oversized payloads cannot replace stored data',async()=>{
  const api=setup(),{revision}=await(await api('a')).json();
  for(const data of [{owner_id:'b'},{photo:'data:image/png;base64,123'},{collections:[{id:'"bad',name:'x',items:[]}]},{list:[{id:'x',text:'x',done:'false'}]}]){
    assert.equal((await api('a',data,revision)).status,422);
  }
  assert.equal((await api('a',{x:'a'.repeat(200000)},revision)).status,413);
  assert.deepEqual((await (await api('a')).json()).state,{});
});

test('signed-in HTML initializes account-only storage and saves without changing guest data',async()=>{
  const {default:worker}=await import('../dist/server/index.js');
  const {runInNewContext}=await import('node:vm');
  const sql=new DatabaseSync(':memory:');
  sql.exec(readFileSync('drizzle/0002_shopper_accounts.sql','utf8'));
  const DB={prepare(text){const stmt=sql.prepare(text);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})};}};}};
  const origin='https://example.test';
  const headers={'oai-authenticated-user-id':'qa-user','oai-authenticated-user-email':'shopper@example.test'};
  const open=async(path)=>{
    const response=await worker.fetch(new Request(origin+path,{headers}),{DB});
    assert.match(response.headers.get('Cache-Control'),/no-store/);
    const html=await response.text();
    return JSON.parse(html.match(/id="shopping-account">(.*?)<\/script>/s)[1]);
  };
  const account=await open('/');
  let complete;
  const saved=new Promise(r=>{complete=r;});
  const window={addEventListener(){},removeEventListener(){}};
  const document={getElementById:id=>id==='shopping-account'?{textContent:JSON.stringify(account)}:null,addEventListener(){}};
  const localStorage={getItem(){throw Error('Guest storage touched')},setItem(){throw Error('Guest storage touched')}};
  const fetch=async(path,init)=>{
    const result=await worker.fetch(new Request(origin+path,{...init,headers:{...headers,...init.headers,Origin:origin}}),{DB});
    assert.equal(result.status,200);complete();return result;
  };
  runInNewContext(readFileSync('dist/shopper-account.js','utf8'),{window,document,localStorage,fetch});
  const state={favorites:['linen'],list:[{id:'one',text:'</script><b>Bag</b>',done:false}]};
  window.GoodfindAccount.storage.setItem('goodfind-v1',JSON.stringify(state));
  await saved;
  for(const route of ['/','/item?id=linen','/try-on'])assert.deepEqual((await open(route)).state,state);
  const guest=await worker.fetch(new Request(origin+'/'),{DB});
  assert.doesNotMatch(await guest.text(),/id="shopping-account"/);
});
