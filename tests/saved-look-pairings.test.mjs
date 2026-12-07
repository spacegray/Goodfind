import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookItems,outfitRecord} from '../dist/my-outfits.mjs';
import {pairingGalleryUrl} from '../dist/look-pairings.mjs';
import '../dist/retailer-products.js';
const picks=row=>{
  const url=new URL(pairingGalleryUrl(row),'https://goodfind.example');
  assert.equal(url.pathname,'/');assert.equal(url.hash,'#sample-catalog');
  return url.searchParams.get('pair').split(',');
};
test('all legacy looks open the gallery with actual wearable retailer listings',()=>{
  for(const look of Object.keys(lookItems)){
    const ids=picks({look});assert.ok(ids.length>=3,look);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(ids.every(id=>GoodfindRetailerProducts.some(p=>p.id===id && ['Fashion','Accessories'].includes(p.category))));
  }
  const matched=picks({look:'quince-skirt-kaia-look'});
  assert.ok(matched.includes('micas-pointed-heels'));
  assert.ok(!matched.includes('quince-wine-silk-skirt')&&!matched.includes('micas-clutch'));
});
test('custom saved looks keep the selected pieces and omit their categories from suggestions',()=>{
 const look=outfitRecord({key:'22222222-2222-4222-8222-222222222222',look:'micas-womens-custom',pieces:['micas-knit-dress','micas-pointed-heels'],photo:new Blob(['jpeg'],{type:'image/jpeg'}),filename:'demo_fitting_studio.jpg'});
 assert.deepEqual(look.pieces,['micas-knit-dress','micas-pointed-heels']);
 const matched=picks(look);
 assert.ok(matched.includes('etsy-hammered-brass-hoops'));
 for(const excluded of ['micas-pointed-heels','quince-wine-silk-skirt','micas-corset','everlane-white-linen-shirt'])assert.ok(!matched.includes(excluded));
});
