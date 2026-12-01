import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
execFileSync(process.execPath,['scripts/build-worker.mjs']);
const {default:worker}=await import('../dist/server/index.js');
const at=(path,opts)=>new Request('https://goodfind.example'+path,opts);
test('Worker serves the original app and all retained pages and current media',async()=>{
  for(const [route,asset] of [['/','index.html'],['/item?id=linen','item.html'],['/cart','cart.html'],['/try-on?item=anything','try-on.html'],['/photo-guide','photo-guide.html'],['/mobile','mobile.html'],['/assets/try-on-models.webp','assets/try-on-models.webp'],['/assets/photo-guide-examples.webp','assets/photo-guide-examples.webp'],['/assets/overlay-sample.png','assets/overlay-sample.png'],['/list-search.js?v=18','list-search.js']]){
    const response=await worker.fetch(at(route),{});
    assert.equal(response.status,200,route);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync('dist/'+asset),route);
  }
});
test('Worker dispatches only the search API, preserves route query strings, and supports cache validation',async()=>{
  const env={};
  assert.equal((await worker.fetch(at('/api/shopping-search'),env)).status,405);
  const api=await worker.fetch(at('/api/shopping-search',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"query":"Linen pants"}'}),env);
  assert.equal(api.status,501);
  assert.equal((await api.json()).error,'Inline shopping is not connected');
  const redirect=await worker.fetch(at('/item/?id=linen'),env);
  assert.equal(redirect.headers.get('Location'),'https://goodfind.example/item?id=linen');
  assert.equal((await worker.fetch(at('/server/index.js'),env)).status,404);
  assert.equal((await worker.fetch(at('/.openai/hosting.json'),env)).status,404);
  const head=await worker.fetch(at('/',{method:'HEAD'}),env);
  assert.equal(await head.text(),'');
  assert.equal((await worker.fetch(at('/',{headers:{'If-None-Match':head.headers.get('ETag')}}),env)).status,304);
});
