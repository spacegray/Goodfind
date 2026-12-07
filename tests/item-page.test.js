const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const asset=name=>fs.readFileSync('dist/'+name,'utf8');
const run=(id, initialFavorites=[], entry='')=>{
  const elements=new Map(), fields={}, listeners={};
  const node=sel=>{if(!elements.has(sel))elements.set(sel,{children:[],append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;},hidden:true,attrs:{},addEventListener(name,fn){fields[sel+name]=fn;},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this[k]??this.attrs[k]??null;}});return elements.get(sel);};
  let raw=JSON.stringify({list:[{text:'test'}],favorites:initialFavorites,collections:[{items:['everlane-utility-jean']}]});
  const context=vm.createContext({URLSearchParams,window:{location:{search:'?id='+encodeURIComponent(id)+entry},addEventListener(name,fn){listeners[name]=fn;}},document:{querySelector:node,createElement:()=>node("create-"+elements.size),title:''},localStorage:{getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,'goodfind-v1');raw=v;}}});
  vm.runInContext(asset('retailer-products.js')+asset('product-search.js')+asset('catalog.js')+asset('discovery.js')+asset('overlay-sources.js')+asset('item.js'),context);
  return {catalog:context.GoodfindCatalog,node,fields,storage:()=>JSON.parse(raw)};
};
test('browse includes 143 actual listings plus safe legacy samples with unique photos',()=>{
  const {catalog}=run('unused');
  const items=catalog.browseProducts;
  assert.equal(items.filter(x=>!x.sample).length,143);
  assert.ok(items.length>=54);
  assert.equal(new Set(items.map(x=>x.img.split(/[?#]/)[0])).size,items.length);
  assert.equal(new Set(catalog.products.map(x=>x.id)).size,catalog.products.length);
  assert.ok(catalog.products.some(x=>x.id==='jacket-p'));
  assert.equal(catalog.itemUrl('etsy-hammered-brass-hoops'),'/item.html?id=etsy-hammered-brass-hoops');
});
test('retailer page shows matching listing and its favorites round-trip is non-destructive',()=>{
  const {catalog,node,fields,storage}=run('everlane-utility-jean');
  const p=catalog.products.find(x=>x.id==='everlane-utility-jean');
  assert.equal(node('#item-detail').hidden,false);
  assert.equal(node('#item-photo').src,p.img);
  assert.equal(node('#item-name').textContent,p.title);
  assert.equal(node('#item-seller').href,p.link);
  assert.match(node('#item-price').textContent,/See seller/);
  assert.ok(node('#item-about').textContent.length>60);
  fields['#item-saveclick']();
  assert.deepEqual(storage().favorites,[p.id]);
  fields['#item-saveclick']();
  assert.deepEqual(storage().favorites,[]);
  assert.deepEqual(storage().collections[0].items,[]);
  assert.deepEqual(storage().list,[{text:'test'}]);
  fields['#item-photoerror']();
  assert.equal(node('#item-photo-fallback').hidden,false);
});
test('sample and invalid detail IDs do not masquerade as current offers',()=>{
  const sample=run('jacket-p');
  assert.match(sample.node('#item-type').textContent,/SAMPLE/);
  assert.match(sample.node('#item-seller').textContent,/^Search/);
  const unknown=run('<b>not-a-listing</b>');
  assert.equal(unknown.node('#item-missing').hidden,false);
  assert.equal(unknown.node('#item-detail').hidden,true);
});
test('high-resolution detail retries with the matching grid image if its larger URL fails',()=>{
  const {catalog,node,fields}=run('quince-wine-silk-skirt');
  const row=catalog.products.find(x=>x.id==='quince-wine-silk-skirt');
  assert.notEqual(row.photoLarge,row.img);
  assert.equal(node('#item-photo').src,row.photoLarge);
  fields['#item-photoerror']();
  assert.equal(node('#item-photo').src,row.img);
  assert.equal(node('#item-photo-fallback').hidden,true);
  fields['#item-photoerror']();
  assert.equal(node('#item-photo-fallback').hidden,false);
});
test('wearable listings link to the Fitting Room and home listings do not',()=>{
  const wearable=run('quince-wine-silk-skirt');
  assert.equal(wearable.node('#item-try-on').href,'/try-on.html?item=quince-wine-silk-skirt');
  assert.equal(wearable.node('#item-try-note').hidden,false);
  assert.equal(run('etsy-hammered-brass-hoops').node('#item-try-on').hidden,false);
  assert.match(run('baggu-fig-crescent-bag').node('#item-try-note').textContent,/private 2D preview/);
  assert.match(wearable.node('#item-try-note').textContent,/private pilot/);
  assert.equal(run('ikea-tokabo-table-lamp').node('#item-try-on').hidden,true);
  assert.equal(run('cerave-hydrating-cleanser').node('#item-try-on').hidden,true);
});
test('recommendations are relevant, distinct, linked, and respond to existing favorites',()=>{
  const base=run('quince-wine-silk-skirt');
  const cards=base.node('#item-recommendations-grid').children.map(c=>c.children[0]);
  const picks=cards.map(c=>c.href);
  assert.equal(picks.length,4);
  assert.equal(new Set(picks).size,4);
  assert.equal(new Set(cards.map(c=>c.children[0].children[0].src.split(/[?#]/)[0])).size,4);
  assert.ok(!picks.some(href=>href.includes('quince-wine-silk-skirt')));
  assert.ok(picks[0].includes('utility-jean')||picks[0].includes('wide-pants')||/micas-(satin|suede-mini|denim-midi)/.test(picks[0]));
  const personalized=run('quince-wine-silk-skirt',['baggu-fig-crescent-bag','bogus','quince-wine-silk-skirt']);
  const newCards=personalized.node('#item-recommendations-grid').children.map(c=>c.children[0]);
  assert.ok(newCards.some(c=>/baggu-(strawberry-tote|gingham-cloud-bag)|quince-black-kaia|micas-crossbody|micas-clutch/.test(c.href)&&c.children.at(-1).textContent==='Inspired by your favorites'));
  assert.ok(!newCards.some(c=>c.href.includes('baggu-fig-crescent-bag')));
  assert.match(personalized.node('#item-recommendations-note').textContent,/on this device/);
});
test('listing context in the Fitting Room is limited to known wearable catalog items',()=>{
  const runEntry=id=>{
    const elements={};
    vm.runInNewContext(asset('retailer-products.js')+asset('product-search.js')+asset('catalog.js')+asset('discovery.js')+asset('fitting-entry.js'),{
      URLSearchParams, location:{search:'?item='+encodeURIComponent(id)},
      document:{getElementById:key=>elements[key]??=( {hidden:true} ),createElement:()=>({}),body:{append:node=>elements.module=node.src}},
    });
    return elements;
  };
  const known=runEntry('quince-wine-silk-skirt');
  assert.equal(known['fitting-listing-context'].hidden,false);
  assert.equal(known['fitting-listing-name'].textContent,'Washable Silk Midi Skirt');
  assert.equal(known['fitting-listing-back'].href,'/item.html?id=quince-wine-silk-skirt');
  assert.equal(known['listing-overlay'].hidden,false);
  assert.match(known.module,/^\/listing-overlay\.mjs/);
  assert.deepEqual(runEntry('ikea-tokabo-table-lamp'),{});
  assert.deepEqual(runEntry('<script>'),{});
  assert.match(asset('try-on.html'),/uses a sample skirt, not this listing/);
});

test('editorial item opens the same detail and returns to its originating section',()=>{
  const result=run('everlane-black-day-glove',[],'&from=edit');
  assert.equal(result.node('#item-name').textContent,'The Day Glove');
  assert.equal(result.node('#item-back').href,'/#retailer-edit');
  assert.match(result.node('#item-seller').href,/everlane\.com\/products\/womens-leather-day-glove2-black/);
  assert.match(result.node('#item-photo').src,/width=1200/);
  assert.equal(result.node('#item-detail').hidden,false);
  assert.equal(run('everlane-black-day-glove',[],'&from=https://evil.test').node('#item-back').href,undefined);
});

test('new gift listings show the intended retailer and keep the recipient on the return link',()=>{
  const {node}=run('bellroy-slim-sleeve',[],'&from=gift&recipient=men');
  assert.equal(node('#item-name').textContent,'Slim Sleeve Wallet');
  assert.equal(node('#item-seller').href,'https://bellroy.com/products/slim-sleeve-wallet');
  assert.equal(node('#item-back').href,'/?recipient=men#gifts');
  assert.match(node('#item-type').textContent,/RETAILER/);
});

test('the black Kaia has its own listing, exact retailer link, and try-on entry',()=>{
  const {node}=run('quince-black-kaia');
  assert.equal(node('#item-name').textContent,'Kaia Crossbody');
  assert.equal(node('#item-try-on').href,'/try-on.html?item=quince-black-kaia');
  assert.match(node('#item-seller').href,/color=black/);
});
