import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
execFileSync(process.execPath,['scripts/build-worker.mjs']);
const {default:worker}=await import('../dist/server/index.js');
const at=(path,opts)=>new Request('https://goodfind.example'+path,opts);
test('Worker serves the original app and all retained pages and current media',async()=>{
  for(const [route,asset] of [['/','index.html'],['/item?id=linen','item.html'],['/cart','cart.html'],['/try-on?item=anything','try-on.html'],['/photo-guide','photo-guide.html'],['/mobile','mobile.html'],['/assets/try-on-models.webp','assets/try-on-models.webp'],['/assets/photo-guide-examples.webp','assets/photo-guide-examples.webp'],['/assets/overlay-sample.webp','assets/overlay-sample.webp'],['/list-search.js?v=18','list-search.js']]){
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
test('public share metadata identifies Goodfind and its showcase image',async()=>{
  const html=await (await worker.fetch(at('/'),{})).text();
  const url='https://goodfind.urbansafariwear.chatgpt.site';
  assert.ok(html.includes(`<link rel="canonical" href="${url}/">`));
  assert.match(html,/property="og:site_name" content="Goodfind"/);
  assert.match(html,/property="article:published_time" content="2026-12-01"/);
  assert.match(html,/<title>Goodfind \| Find your kind of good<\/title>/);
  const description=html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  assert.ok(description?.length>=100);
  assert.ok(html.includes(`<meta property="og:description" content="${description}">`));
  assert.ok(html.includes(`<meta name="twitter:description" content="${description}">`));
  const cover='/assets/goodfind-social-showcase.jpg';
  for(const tag of ['property="og:image"','name="twitter:image"']){
    assert.ok(html.includes(`<meta ${tag} content="${url}${cover}">`));
  }
  assert.match(html,/og:image:width" content="1200"/);
  assert.match(html,/og:image:height" content="675"/);
  assert.match(html,/Goodfind home"><img src="\/assets\/goodfind-logo.svg"/);
  for(const [path,mime] of [[cover,'image/jpeg'],['/assets/goodfind-favicon.svg','image/svg+xml'],['/assets/goodfind-logo.svg','image/svg+xml'],['/assets/goodfind-icon-180.png','image/png']]){
    const response=await worker.fetch(at(path),{});
    assert.equal(response.status,200,path);
    assert.equal(response.headers.get('Content-Type'),mime,path);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync('dist'+path),path);
  }
});

test('built Worker routes AI fitting and denies unsigned requests without touching a provider',async()=>{
  const status=await worker.fetch(at('/api/ai-fitting'),{});
  assert.equal(status.status,200);
  assert.deepEqual(await status.json(),{enabled:false});
  const post=await worker.fetch(at('/api/ai-fitting',{method:'POST'}),{});
  assert.equal(post.status,403);
  assert.equal((await worker.fetch(at('/api/ai-fitting-smoke'),{})).status,404);
});

test('clothing sample and listing remain available without signing in',async()=>{
  const detail=await worker.fetch(at('/item?item=quince-wine-silk-skirt'),{});
  assert.equal(detail.status,200);
  const page=await (await worker.fetch(at('/try-on?item=quince-wine-silk-skirt'),{})).text();
  assert.match(page,/Your original/);
  const photo=await worker.fetch(at('/assets/quince-ai-try-on.webp'),{});
  assert.equal(photo.status,200);
  assert.equal(photo.headers.get('Content-Type'),'image/webp');
  assert.equal((await worker.fetch(at('/api/ai-fitting-skirt-test'),{})).status,404);
});
test('storefront and fitting pages load the same neutral canvas palette',()=>{
 for(const name of ['index','item','cart','try-on','photo-guide']){
   assert.match(readFileSync('dist/'+name+'.html','utf8'),/href="\/palette\.css\?v=\d+"/);
 }
 const css=readFileSync('dist/palette.css','utf8');
 assert.match(css,/--gf-canvas:\s*#f8f6f1/);
 assert.match(readFileSync('dist/ai-fitting.css','utf8'),/\.ai-fitting\{[^}]*background:var\(--gf-surface\)/);
});
