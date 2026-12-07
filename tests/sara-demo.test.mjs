import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import '../dist/retailer-products.js';
import '../dist/catalog.js';

const script=readFileSync('dist/sara-demo.js','utf8');
function visit(session,path='/?demo=sara'){
  const window={};
  runInNewContext(script,{window,URL,location:new URL(path,'https://goodfind.test'),document:{addEventListener(){}},
    sessionStorage:{getItem:k=>session.get(k)??null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)}});
  return window.GoodfindDemo;
}
test('Anna is seeded once per tab and demo edits never replace ordinary saves',()=>{
  const session=new Map([['goodfind-v1','personal']]),demo=visit(session);
  const state=JSON.parse(demo.storage.getItem('goodfind-v1'));
  assert.equal(state.preferences.sampleProfile.name,'Anna');assert.equal(state.collections.length,2);
  assert.equal(state.list.length,5);assert.equal(state.savedLists.length,1);
  assert.ok([...state.favorites,...state.outfit].every(id=>GoodfindCatalog.products.some(p=>p.id===id)));
  demo.storage.setItem('goodfind-v1','{"favorites":[]}');
  assert.equal(visit(session,'/item?demo=sara').storage.getItem('goodfind-v1'),'{"favorites":[]}');
  const steve=visit(session,'/?demo=steve');
  const his=JSON.parse(steve.storage.getItem('goodfind-v1'));
  assert.equal(his.preferences.sampleProfile.name,'Steve');
  assert.notDeepEqual(his.favorites,state.favorites);
  assert.ok([...his.favorites,...his.outfit].every(id=>GoodfindCatalog.products.some(p=>p.id===id)));
  assert.equal(visit(session,'/?demo=anna').storage.getItem('goodfind-v1'),'{"favorites":[]}');
  assert.equal(session.get('goodfind-v1'),'personal');
  assert.deepEqual(JSON.parse(visit(new Map()).storage.getItem('goodfind-v1')),state);
});
test('the same public demo is served across the tour even with a signed-in visitor and no database',async()=>{
 const worker=(await import('../dist/server/index.js')).default;
 for(const route of ['/','/item.html','/try-on','/cart.html','/photo-guide.html']){
  const request=new Request('https://goodfind.test'+route+'?demo=sara&step=1',{headers:{'oai-authenticated-user-id':'existing-user'}});
  const response=await worker.fetch(request,{});assert.equal(response.status,200);
  const html=await response.text();assert.ok(html.includes('src="/sara-demo.js?v=scopedlooks"'));assert.doesNotMatch(html,/id="shopping-account"|src="\/shopper-account.js"/);
 }
});

test('outfit suggestions lead with an available piece from each demo wardrobe',()=>{
  const pieces=GoodfindCatalog.products.filter(p=>['Fashion','Accessories'].includes(p.category));
  const suggestions=profile=>{
    const demo=visit(new Map(),'/?demo='+profile);
    const board=JSON.parse(demo.storage.getItem('goodfind-v1')).outfit;
    return demo.outfitSuggestions(pieces.filter(p=>!board.includes(p.id))).map(p=>p.id);
  };
  const mens=suggestions('steve'),womens=suggestions('anna');
  assert.equal(mens[0],'quince-edit-white-high-top');
  assert.ok(mens.includes('bellroy-slim-sleeve'));
  assert.ok(!mens.includes('quince-wine-silk-skirt'));
  assert.equal(womens[0],'everlane-white-linen-shirt');
  assert.equal(new Set(mens).size,mens.length);
});

test('each seeded shopping-list line opens at least four distinct retailer choices',async()=>{
  await import('../dist/product-search.js');
  const eligible=GoodfindCatalog.products;
  for(const profile of ['anna','steve']){
    const demo=visit(new Map(),'/?demo='+profile);
    for(const {text} of JSON.parse(demo.storage.getItem('goodfind-v1')).list){
      const direct=GoodfindCatalog.distinctBrowse(GoodfindProductSearch(eligible,text));
      const close=GoodfindProductSearch.closeMatches(eligible,text,direct);
      const real=[...direct.filter(p=>!p.sample),...close];
      assert.ok(real.length>=4,text);
      assert.deepEqual(GoodfindCatalog.distinctBrowse(real),real,text);
      assert.ok(real.every(p=>!p.sample&&p.link.startsWith('https://')),text);
    }
  }
});
