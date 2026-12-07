const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const data = require('../catalog/retailer-edit.json');
const html = fs.readFileSync('dist/index.html','utf8');
test('curated catalog builds deterministically and has 143 real product links',()=>{
  execFileSync(process.execPath,['scripts/build-retailer-edit.cjs','--check']);
  const items=data.groups.flatMap(group=>group.items);
  assert.equal(items.length,143);
  assert.equal(new Set(items.map(row=>row.url)).size,items.length);
  assert.equal(items.filter(row=>row.store==='Etsy').length,2);
  for(const item of items){
    const url=new URL(item.url);
    assert.equal(url.protocol,'https:');
    assert.notEqual(url.pathname,'/');
    assert.doesNotMatch(url.pathname,/\/search\/?$/);
  }
});
test('real picks and sample results are distinct and main search wiring remains',()=>{
  assert.ok(html.indexOf('id="retailer-edit"') < html.indexOf('id="sample-catalog"'));
  assert.match(html,/href="#retailer-edit">Browse real finds/);
  assert.match(html,/id="search-form"/);
  assert.doesNotMatch(html,/marketplace-search|marketplaces\.js/);
});

test('all real picks carry a distinct HTTPS photo with accurate alternative text',()=>{
  const items = data.groups.flatMap(group=>group.items);
  assert.equal(new Set(items.map(row=>row.photo)).size, items.length);
  for(const row of items){
    assert.equal(new URL(row.photo).protocol, 'https:');
    assert.ok(row.photoAlt?.trim());
  }
  const section = html.split('<!-- RETAILER EDIT START -->')[1].split('<!-- RETAILER EDIT END -->')[0];
  assert.equal((section.match(/loading="lazy" decoding="async" width="96" height="96" referrerpolicy="no-referrer"/g)||[]).length, items.filter(row=>!row.gridOnly).length);
});

test('successful and unavailable seller images update the slot without removing its card',()=>{
  const makePhoto=(complete,naturalWidth)=>({
    complete,naturalWidth,parentElement:{dataset:{photoState:'pending'}},handlers:{},
    addEventListener(name, cb){this.handlers[name]=cb;},
  });
  const cached=makePhoto(true,300), absent=makePhoto(true,0), pending=makePhoto(false,0), laterSuccess=makePhoto(false,0);
  require('node:vm').runInNewContext(fs.readFileSync('dist/retailer-photos.js','utf8'),{
    document:{querySelectorAll:()=>[cached,absent,pending,laterSuccess]},
  });
  assert.equal(cached.parentElement.dataset.photoState,'ready');
  assert.equal(absent.parentElement.dataset.photoState,'missing');
  assert.equal(pending.parentElement.dataset.photoState,'pending');
  pending.handlers.error();
  assert.equal(pending.parentElement.dataset.photoState,'missing');
  laterSuccess.naturalWidth=450;
  laterSuccess.handlers.load();
  assert.equal(laterSuccess.parentElement.dataset.photoState,'ready');
});

test('each editorial card is a native detail link with a unique catalog ID',()=>{
 const section=html.split('<!-- RETAILER EDIT START -->')[1].split('<!-- RETAILER EDIT END -->')[0];
 const rows=data.groups.flatMap(group=>group.items.filter(item=>!item.gridOnly));
 assert.equal(rows.length,16);
 const hrefs=[...section.matchAll(/href="\/item\.html\?id=([a-z0-9-]+)&amp;from=edit"/g)].map(hit=>hit[1]);
 assert.deepEqual(hrefs,rows.map(r=>r.id));
 assert.doesNotMatch(section,/target="_blank"|href="https:/);
 for (const group of data.groups) assert.ok(group.items.length>=6,group.category);
});
