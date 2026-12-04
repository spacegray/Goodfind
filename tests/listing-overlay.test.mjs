import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {placement,bounds} from '../dist/overlay-image.mjs';
const read=n=>fs.readFileSync('dist/'+n,'utf8');
const data=(w,h,fill,points=[])=>{
  const pixels=new Uint8ClampedArray(w*h*4);
  for(let i=0;i<w*h;i++)pixels.set(fill,4*i);
  for(const [x,y,v] of points)pixels.set(v,4*(x+w*y));
  return pixels;
};
test('exact seller asset is allowlisted and matches the catalog, not a generic bag',()=>{
 const context=vm.createContext({});
 for(const n of ['retailer-products.js','catalog.js','overlay-sources.js'])vm.runInContext(read(n),context);
 const list=context.GoodfindCatalog.products;
 assert.deepEqual(Object.keys(context.GoodfindOverlaySources).filter(id=>context.GoodfindOverlaySources[id].photoPath),['baggu-fig-crescent-bag']);
 const product=list.find(r=>r.id==='baggu-fig-crescent-bag');
 assert.equal(product.img.split('?')[0],context.GoodfindOverlaySources[product.id].photoPath);
 assert.match(product.detail,/Fig/);
});
test('studio mask leaves the Fig color, removes the background and shadow, and trims the canvas',()=>{
 const bag=[52,36,63,255], backdrop=[232,230,231,255],shadow=[208,204,205,255];
 const pixels=data(5,5,backdrop,[[1,1,bag],[2,1,bag],[3,1,bag],[3,2,bag],[3,3,bag],[2,2,shadow]]);
 assert.deepEqual(bounds(pixels,5,5,'fig-studio'),{left:1,top:1,width:3,height:3});
 assert.deepEqual([...pixels.slice(24,28)],bag);
 assert.equal(pixels[4*(2+5*2)+3],0);
 assert.equal(bounds(data(5,5,backdrop),5,5,'fig-studio'),null);
 assert.equal(bounds(data(5,5,bag),5,5,'fig-studio'),null);
});
test('custom files need actual visible content and transparency',()=>{
 const item=[232,230,231,255],clear=[0,0,0,0];
 assert.equal(bounds(data(3,3,item),3,3,'transparent'),null);
 assert.equal(bounds(data(3,3,clear),3,3,'transparent'),null);
 assert.deepEqual(bounds(data(3,3,clear,[[1,0,item],[2,2,item]]),3,3,'transparent'),{left:1,top:0,width:2,height:3});
});
test('invalid or extreme slider values cannot put the center off-canvas',()=>{
 assert.deepEqual(placement({x:-2,y:123,size:NaN,angle:99}),{x:0,y:100,size:40,angle:90});
 assert.deepEqual(placement({x:'20',y:0,size:0,angle:-99}),{x:50,y:0,size:5,angle:-90});
});
test('the private photo path has controls, keeps its input local, and does not offer AI fit',()=>{
 const html=read('try-on.html'), overlay=read('listing-overlay.mjs');
 assert.match(html,/id="listing-overlay"[\s\S]+?doesn’t predict fit or size/);
 assert.match(html,/Photos stay in this tab and aren’t uploaded or saved/);
 assert.match(overlay,/URL.createObjectURL\(file\)/);
 assert.doesNotMatch(overlay,/\b(fetch|XMLHttpRequest|localStorage|sessionStorage)\b/);
});
