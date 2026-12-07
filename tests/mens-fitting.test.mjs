import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {polo,belt,avery,looks,initialMensLook} from '../dist/mens-fitting.mjs';
import {fittingItems,updateFittingItem,retailerCartIds} from '../dist/fitting-actions.mjs';
const file=path=>readFileSync('dist/'+path);
const ctx={};for(const f of ['retailer-products.js','catalog.js','overlay-sources.js'])runInNewContext(file(f).toString(),ctx);
test('entry points start on the exact garment or accessory, with the mens pair opt-in',()=>{
  assert.equal(initialMensLook(polo), 'knit');
  assert.equal(initialMensLook(belt), 'belt');
  assert.equal(initialMensLook(avery), 'avery');
  assert.equal(initialMensLook(polo,'knit-belt'), 'pair');
  for(const look of Object.values(looks)){
    if(look.productPhoto){assert.equal(file(look.productPhoto.slice(1)).subarray(8,12).toString(),'WEBP');continue;}
    assert.equal(file('assets/'+(look.image.startsWith('winter-')?look.image:'knit-model-'+look.image)+'.webp').subarray(8,12).toString(),'WEBP');
  }
});
test('every shop control resolves to an exact real listing and a transparent retailer-photo cutout',()=>{
  for(const id of [polo,belt,avery]){
    const p=ctx.GoodfindCatalog.products.find(x=>x.id===id);
    assert.ok(p&&!p.sample);
    assert.equal(new URL(p.link).hostname,'www.quince.com');
    const asset=file(ctx.GoodfindOverlaySources[id].cutout.slice(1));
    assert.ok(asset.includes(Buffer.from('ALPH')));
  }
  assert.deepEqual(fittingItems('quince-knit-belt-look'),[polo,belt]);
  assert.deepEqual(fittingItems('quince-knit-avery-look'),[polo,avery]);
});
test('all three pieces can use the retailer cart without modifying the sample cart',async()=>{
  const data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  for(const id of [polo,belt,avery])assert.equal(await updateFittingItem(storage,'add',id),true);
  assert.deepEqual(retailerCartIds(storage),[polo,belt,avery]);
  assert.deepEqual([...data.keys()],['goodfind-retailer-cart-v1']);
});

test('winter outfits reference seven exact, unique products and their manufacturer cutouts',async()=>{
  const {winterLooks,winterIDs}=await import('../dist/winter-fitting-data.mjs');
  const included=new Set(Object.values(winterLooks).flatMap(look=>look.items));
  assert.deepEqual(included,new Set(winterIDs));
  const photoURLs=new Set();
  for(const id of winterIDs){
    const p=ctx.GoodfindCatalog.products.find(x=>x.id===id);
    assert.ok(p&&!p.sample);
    const link=new URL(p.link);
    const photo=new URL(p.photoLarge);
    assert.equal(link.hostname,'www.quince.com');
    assert.ok(link.searchParams.get('color'));
    assert.equal(link.pathname.startsWith('/search'),false);
    assert.equal(photo.hostname,'images.quince.com');
    photoURLs.add(photo.pathname);
    assert.match(initialMensLook(id),/weekend-layers|city-tailoring|oxford-edit/);
    assert.ok(winterLooks[initialMensLook(id)].items.includes(id));
    const source=ctx.GoodfindOverlaySources[id];
    assert.equal(new URL(source.sourcePhoto).hostname,'images.quince.com');
    assert.ok(file(source.cutout.slice(1)).includes(Buffer.from('ALPH')));
    assert.deepEqual(fittingItems(id),[id]);
  }
  assert.equal(photoURLs.size,7);
  assert.equal(initialMensLook('quince-winter-oxford'),'oxford-edit');
  assert.ok(!winterLooks['oxford-edit'].items.includes('quince-winter-poplin'));
});

test('all ten added colorways open the correct look with exact retailer photos and dedicated cutouts',async()=>{
  const {editIDs,editLooks}=await import('../dist/mens-retailer-edit.mjs');
  const colors=['bayberry-olive','indigo-check','navy','teak','moss','white','bourbon','black','charcoal','black'];
  const imageCodes=['BAYOLI','ICHK','NVY','TEAK','MOSGRE','WHT','BOURB','BLK','CHAR','BLK'];
  const cover=new Set();
  for(const [i,id] of editIDs.entries()){
    const listing=ctx.GoodfindCatalog.products.find(p=>p.id===id);
    assert.equal(new URL(listing.link).searchParams.get('color'),colors[i]);
    assert.match(listing.photoLarge,new RegExp(imageCodes[i]));
    const source=ctx.GoodfindOverlaySources[id];
    assert.match(source.sourcePhoto,new RegExp(imageCodes[i]));
    assert.ok(file(source.cutout.slice(1)).includes(Buffer.from('ALPH')));
    assert.deepEqual(fittingItems(id),[id]);
    assert.ok(editLooks[initialMensLook(id)].items.includes(id));
    cover.add(initialMensLook(id));
  }
  assert.equal(cover.size,4);
  assert.notEqual(ctx.GoodfindCatalog.products.find(p=>p.id===editIDs[3]).img,ctx.GoodfindCatalog.products.find(p=>p.id===editIDs[4]).img);
});

test('men’s personal editor keeps the result beside its controls and the cutout picker inside the 2D disclosure',()=>{
  const page=file('try-on.html').toString();
  const sample=page.slice(page.indexOf('id="mens-fitting"'),page.indexOf('id="fitting-listing-context"'));
  const overlay=page.slice(page.indexOf('id="listing-overlay"'));
  assert.doesNotMatch(sample,/data-mens-cutout-choice/);
  assert.match(overlay,/<details[^>]*id="listing-overlay-details"[\s\S]*data-mens-cutout-choice[\s\S]*?<\/details>/);
  assert.match(sample,/<form[^>]+mens-photo-grid[\s\S]*class="mens-photo-controls"[\s\S]*data-ai-step="generate"[\s\S]*class="mens-photo-stage"[\s\S]*data-ai-result[\s\S]*?<\/form>/);
  assert.match(sample,/<details[^>]*data-mens-more[\s\S]*data-mens-look="avery"[\s\S]*?<\/details>/);
});

test('the men’s edit uses the shared My Looks gallery and crystal cue without duplicating gallery storage',()=>{
 const html=file('try-on.html').toString();
 const photo=html.slice(html.indexOf('id="mens-photo"'),html.indexOf('id="micas-fitting"'));
 assert.match(photo,/Try it on with <em>your photo\.<\/em>/);
 assert.match(photo,/mens-preview-pieces-title/);
 assert.match(photo,/data-ai-bulk-add/);
 assert.ok(html.indexOf('id="my-outfits"')>html.indexOf('id="listing-overlay"'));
 assert.equal(html.match(/id="my-outfits"/g).length,1);
 assert.match(file('ai-fitting.css').toString(),/:is\(#micas-photo,#mens-photo\) \[data-ai-step=photo\]::before[\s\S]*goodfind-prismatic\.webp/);
 const {length}=html.match(/href="#mens-photo"/g);
 assert.ok(length>=1);
});

test('individual menswear listings resolve to their products, cutouts, and outfit slots',async()=>{
  const {mensCustomPieces,mensSingleIds,selectedMensPieces}=await import('../dist/mens-custom-items.mjs');
  const incoming=mensSingleIds.filter(id=>id.includes('-studio-'));
  const bySlot=slot=>incoming.filter(id=>mensCustomPieces[id].slot===slot);
  const pants=bySlot('pants'),layers=bySlot('layer'),hats=bySlot('hat');
  assert.deepEqual([pants.length,layers.length,hats.length],[5,7,4]);
  assert.equal(mensSingleIds.filter(id=>id.startsWith('uniqlo-mens-')).length,3);
  for(const id of mensSingleIds){
    assert.deepEqual(looks[id].items,[id]);
    assert.deepEqual(fittingItems(id),[id]);
    const listing=ctx.GoodfindCatalog.products.find(product=>product.id===id);
    assert.ok(listing&&!listing.sample);
    assert.equal(ctx.GoodfindOverlaySources[id].cutout,looks[id].productPhoto);
    assert.ok(file(looks[id].productPhoto.slice(1)).includes(Buffer.from('ALPH')));
    if(incoming.includes(id))assert.equal(initialMensLook(id),id);
  }
  assert.equal(selectedMensPieces([pants[0],layers[0],hats[0]]).length,3);
  for(const group of [pants,layers,hats])assert.equal(selectedMensPieces(group.slice(0,2)),null);
});

test('new lookbook presets open four different slots and all four retailer listings',async()=>{
  const {selectedMensPieces}=await import('../dist/mens-custom-items.mjs');
  for(const key of ['flight-club','navy-standard','steel-transit']){
    const {items}=looks[key];
    assert.equal(initialMensLook(items[0],key),key);
    assert.equal(selectedMensPieces(items).length,4);
    assert.ok(items.every(id=>fittingItems(id).includes(id)));
  }
});
