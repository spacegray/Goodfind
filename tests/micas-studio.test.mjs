import {approvedPhotoProvider} from './fixtures/photo-provider.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {MICAS_CUSTOM_ID,micasLooks,micasPieces,initialMicasLook,selectedMicasPieces} from '../dist/micas-studio-data.mjs';
import {fittingDownloadName} from '../dist/ai-fitting-ui.mjs';
import {lookItems} from '../dist/my-outfits.mjs';
import {handleAiFitting as handleUpload} from '../server/ai-fitting.mjs';
const read=path=>readFileSync(path,'utf8');

function handleAiFitting(request,env,options={}) {
  return handleUpload(request,env,{...options,fetcher:approvedPhotoProvider(options.fetcher)});
}
test('27 MICAS variants retain exact listing photos, category coverage and eight styling recipes',()=>{
 const ctx={};
 runInNewContext(read('dist/retailer-products.js')+read('dist/overlay-sources.js'),ctx);
 const items=Object.values(micasPieces);
 assert.equal(items.length,27);
 assert.deepEqual(Object.fromEntries(['layer','top','bottom','dress','bag','shoes','eyewear'].map(slot=>[slot,items.filter(i=>i.slot===slot).length])),{layer:4,top:4,bottom:5,dress:4,bag:2,shoes:4,eyewear:4});
 assert.equal(Object.keys(micasLooks).length,8);
 const covered=new Set(Object.values(micasLooks).flatMap(look=>look.items));
 assert.equal(covered.size,12);
 for(const [key,look] of Object.entries(micasLooks)){
   assert.equal(look.items.length,3);
   assert.equal(selectedMicasPieces(look.items).length,3);
   assert.ok(readFileSync('dist/assets/micas-look-'+key+'.webp').length>0);
 }
 for(const p of items){
   const defaultLook=initialMicasLook(p.id);
   if(covered.has(p.id))assert.ok(micasLooks[defaultLook].items.includes(p.id));
   else assert.equal(defaultLook,null);
   const listing=ctx.GoodfindRetailerProducts.find(x=>x.id===p.id);
   assert.equal(listing.store,'MICAS');
   const url=new URL(listing.link);
   assert.equal(url.hostname,'shopmicas.com');
   assert.match(url.searchParams.get('variant'),/^\d+$/);
   const source=ctx.GoodfindOverlaySources[p.id];
   assert.equal(new URL(source.sourcePhoto).pathname,new URL(listing.img).pathname);
   assert.equal(source.cutout,p.asset);
   assert.ok(readFileSync('dist'+p.asset).length>0);
 }
 const page=read('dist/try-on.html');
 assert.match(page,/<section[^>]*id="micas-fitting"[\s\S]*data-micas-view="products"[\s\S]*id="micas-photo"/);
 assert.match(lookItems[MICAS_CUSTOM_ID].query,/micas/);
 assert.equal(fittingDownloadName(MICAS_CUSTOM_ID),'MICAS_Custom_Look_Goodfind_fitting_studio.jpg');
});

test('MICAS generation accepts footwear, bags or sunglasses alone, gates by owner and uses only allowlisted product references',async()=>{
 assert.equal(selectedMicasPieces(['micas-crossbody','micas-clutch']),null);
 assert.equal(selectedMicasPieces(['https://example.test/foo.webp']),null);
 assert.equal(selectedMicasPieces(['__proto__']),null);
 const photo=new Blob([readFileSync('dist/assets/quince-ai-reference.jpg')],{type:'image/jpeg'});
 const owner={'oai-authenticated-user-email':'owner@example.test','oai-authenticated-user-id':'owner'};
 const env={Goodfind_Fitting_Studio_API:'production-fixture',AI_FITTING_ENABLED:'1',AI_FITTING_TEST_EMAILS:'owner@example.test',DB:{prepare(){return {bind(){return this},async run(){return {meta:{changes:1}}}}}}};
 const url='https://goodfind.test/api/ai-fitting';
 async function attempt(picks,headers=owner){
  let refs=[],sent=0;
  const body=new FormData();
  body.set('item',MICAS_CUSTOM_ID);
  body.set('consent','photo-screen-and-preview-v2');
  body.set('pieces',JSON.stringify(picks));
  body.set('photo',photo,'person.jpg');
  const result=await handleAiFitting(new Request(url,{method:'POST',body,headers:{...headers,Origin:'https://goodfind.test'}}),env,{
    loadReference(path){refs.push(path);return new Blob([readFileSync('dist'+path)],{type:'image/webp'});},
    async fetcher(_,init){
      sent++;
      assert.equal(init.headers.Authorization,'Bearer production-fixture');
      assert.match(init.body.get('prompt'),/existing gender presentation/);
      const [original,...references]=init.body.getAll('image[]');
      assert.deepEqual(new Uint8Array(await original.arrayBuffer()),new Uint8Array(await photo.arrayBuffer()));
      assert.equal(references.length,picks.length);
      return Response.json({data:[{b64_json:Buffer.from(await photo.arrayBuffer()).toString('base64')}]});
    }
  });
  return {status:result.status,refs,sent};
 }
 assert.deepEqual(await attempt(['micas-sunglasses'],{}),{status:403,refs:[],sent:0});
 assert.deepEqual(await attempt(['micas-clutch','micas-crossbody']),{status:400,refs:[],sent:0});
 for(const id of ['micas-sunglasses','micas-clutch','micas-boots']){
  assert.deepEqual(await attempt([id]),{status:200,refs:[micasPieces[id].asset],sent:1});
 }
 const four=[...micasLooks['after-hours'].items,'micas-boots'];
 assert.deepEqual(await attempt(four),{status:200,refs:selectedMicasPieces(four).map(piece=>piece.asset),sent:1});
 assert.deepEqual(await attempt([...four,'micas-suede']),{status:400,refs:[],sent:0});
 const mixed=await attempt(micasLooks['winter-satin'].items);
 assert.equal(mixed.status,200);
 assert.deepEqual(new Set(mixed.refs),new Set(micasLooks['winter-satin'].items.map(id=>micasPieces[id].asset)));
});

test('the three new presets use real, interchangeable pieces and have their own deep links',()=>{
  const expected={
    'city-neutrals':['micas-suede','micas-trousers','micas-sunglasses'],
    'denim-after-five':['micas-corset','micas-barrel','micas-clutch'],
    'suede-and-satin':['micas-suede','micas-satin','micas-boots']
  };
  for(const [preset,ids] of Object.entries(expected)){
    assert.deepEqual(micasLooks[preset].items,ids);
    for(const id of ids)assert.equal(initialMicasLook(id,preset),preset);
  }
  assert.ok(selectedMicasPieces(['micas-corset','micas-trousers','micas-boots']));
  assert.ok(selectedMicasPieces(['micas-suede','micas-barrel','micas-clutch']));
});

test('the real brown patchwork set is linked, and dresses replace separates but can be layered',()=>{
  assert.deepEqual(micasLooks['matching-suede'].items,['micas-suede','micas-suede-mini','micas-brown-ankle-boots']);
  assert.equal(initialMicasLook('micas-suede-mini'),'matching-suede');
  assert.equal(selectedMicasPieces(['micas-knit-dress','micas-satin']),null);
  assert.equal(selectedMicasPieces(['micas-knit-dress','micas-corset']),null);
  assert.equal(selectedMicasPieces(['micas-floral-dress','micas-lace-blazer','micas-pointed-heels']).length,3);
});

test('MICAS keeps the photo controls and places My Looks immediately after the optional 2D preview',()=>{
 const html=readFileSync('dist/try-on.html','utf8');
 const photoStart=html.indexOf('id="micas-photo"');
 const overlay=html.indexOf('id="listing-overlay"');
 const gallery=html.indexOf('id="my-outfits"');
 assert.ok(photoStart>0&&overlay>photoStart&&gallery>overlay);
 assert.equal(html.slice(photoStart,overlay).match(/<select data-micas-piece/g).length,4);
 assert.equal(html.match(/id="my-outfits"/g).length,1);
 assert.match(html.slice(photoStart,overlay),/Try it on with <em>your photo\.<\/em>/);
 for(const selector of ['data-ai-adjust','data-ai-zoom','data-ai-save-look','data-ai-preview-pieces']){
  assert.ok(html.slice(photoStart,overlay).includes(selector),selector);
 }
 assert.match(html.slice(gallery),/My <em>Looks\.<\/em>/);
 assert.match(readFileSync('dist/my-outfits.mjs','utf8'),/goodfind-my-outfits-v2/);
});
