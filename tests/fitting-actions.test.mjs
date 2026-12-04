import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fittingItems,fittingThumbnail,retailerCartIds,favoriteIds,updateFittingItem,addFittingItems} from '../dist/fitting-actions.mjs';
const storage=()=>{const values=new Map();return {getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)}};
test('the look has independent item actions, with retail picks separate from demo checkout',async()=>{
 const local=storage();
 const [skirt,bag]=fittingItems('quince-skirt-kaia-look');
 assert.equal(skirt,'quince-wine-silk-skirt');assert.equal(bag,'quince-black-kaia');
 local.setItem('goodfind-demo-checkout-v1','unchanged');
 for(const id of [skirt,bag,bag])assert.equal(await updateFittingItem(local,'add',id),true);
 assert.deepEqual(retailerCartIds(local),[skirt,bag]);
 assert.equal(await updateFittingItem(local,'add','random'),false);
 assert.equal(local.getItem('goodfind-demo-checkout-v1'),'unchanged');
 assert.equal(await updateFittingItem(local,'remove',bag),true);
 assert.deepEqual(retailerCartIds(local),[skirt]);
});
test('favorite action reads the freshest app state and preserves lists and collections',async()=>{
 const local=storage();const key='goodfind-v1';
 local.setItem(key,JSON.stringify({favorites:['other'],list:[{text:'Boots'}],collections:[{name:'Work'}]}));
 assert.equal(await updateFittingItem(local,'favorite','quince-black-kaia'),true);
 assert.deepEqual(favoriteIds(local),['other','quince-black-kaia']);
 assert.equal(await updateFittingItem(local,'favorite','quince-black-kaia'),false);
 assert.deepEqual(JSON.parse(local.getItem(key)),{favorites:['other'],list:[{text:'Boots'}],collections:[{name:'Work'}]});
});

test('each shopping tile gets its own approved local thumbnail',()=>{
 const [skirt,kaia]=fittingItems('quince-skirt-kaia-look');
 assert.match(fittingThumbnail(skirt),/quince-ai-reference/);
 assert.match(fittingThumbnail(kaia),/kaia-ai-reference/);
 assert.equal(fittingThumbnail('unknown'),null);
});
test('bulk cart adds only checked MICAS listings, without duplicates or changes to checkout',async()=>{
 const local=storage(), locks={names:[],request(name,apply){this.names.push(name);return apply();}};
 const skirt='micas-suede-mini',boots='micas-brown-ankle-boots';
 const selected=[skirt,boots];
 const {micasPieces}=await import('../dist/micas-studio-data.mjs');
 assert.ok(selected.every(id=>Object.hasOwn(micasPieces,id)));
 assert.ok(selected.every(id=>fittingThumbnail(id)===micasPieces[id].asset));
 local.setItem('goodfind-demo-checkout-v1','unchanged');
 await updateFittingItem(local,'add','quince-black-kaia');
 assert.equal(await addFittingItems(local,[...selected,skirt,'fake-id'],locks),2);
 assert.deepEqual(retailerCartIds(local),['quince-black-kaia',...selected]);
 assert.equal(await addFittingItems(local,selected,locks),0);
 assert.equal(await addFittingItems(local,[],locks),0);
 assert.deepEqual(locks.names,['goodfind-retailer-cart-v1','goodfind-retailer-cart-v1']);
 assert.equal(local.getItem('goodfind-demo-checkout-v1'),'unchanged');
});
