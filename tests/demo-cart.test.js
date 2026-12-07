const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../dist/retailer-products.js');
require('../dist/product-search.js');
require('../dist/catalog.js');
require('../dist/demo-cart.js');
const m=globalThis.GoodfindDemoCart;
const items=m.catalog(globalThis.GoodfindCatalog.products);
const add=(state,id)=>m.apply(state,{type:'add',id},items).state;
const qty=(state,id,quantity)=>m.apply(state,{type:'quantity',id,quantity},items).state;
const pay=(state,expected=m.signature(state,items))=>m.apply(state,{type:'checkout',expected,orderId:'GF-D-TEST-ORDER'},items);
test('only sample products with valid prices are eligible, even when a real ID is injected into browser storage',()=>{
  assert.ok(items.has('linen')&&items.has('pumps-r'));
  for(const id of ['baggu-fig-crescent-bag','everlane-black-day-glove','__proto__','fake']){
    assert.ok(!items.has(id));
    assert.equal(m.apply(null,{type:'add',id},items).changed,false);
    assert.deepEqual(m.clean({balance:m.START,cart:[{id,quantity:1}]},items).cart,[]);
  }
});
test('credit is only used at checkout; credit, receipt and empty cart commit together',()=>{
  const cart=add(add(null,'linen'),'bag');
  assert.equal(cart.balance,20000);
  assert.equal(m.order(cart,items).total,15300);
  const paid=pay(cart);
  assert.equal(paid.changed,true);
  assert.deepEqual(paid.state,{cart:[],balance:4700,receipt:{id:'GF-D-TEST-ORDER',total:15300,count:2,remaining:4700}});
  assert.equal(pay(paid.state).changed,false);
  assert.equal(m.apply(paid.state,{type:'reset'},items).state.balance,20000);
});
test('switching quantities updates the balance projection, blocks overspend and permits exact balance',()=>{
  let cart=qty(add(null,'linen'),'linen',5);
  assert.equal(m.order(cart,items).shortfall,12000);
  assert.equal(pay(cart).changed,false);
  assert.equal(m.apply(cart,{type:'add',id:'linen'},items).changed,false);
  assert.equal(m.apply(cart,{type:'quantity',id:'linen',quantity:1.5},items).changed,false);
  const stale=m.signature(cart,items);
  cart=qty(cart,'linen',1);
  assert.equal(pay(cart,stale).changed,false);
  cart=add(add(cart,'serum'),'shoes');
  assert.equal(m.order(cart,items).shortfall,0);
  assert.equal(pay(cart).state.balance,0);
  assert.equal(qty(cart,'linen',0).cart.length,2);
});
test('reload preserves credit and receipt, duplicate checkout is rejected, and reset leaves app favorites untouched',async()=>{
  const map=new Map([['goodfind-v1','original favorites and lists']]);
  const storage=()=>({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)});
  const setup=()=>m.createStore({storage,items,id:()=> 'GF-D-TEST-ORDER'});
  let s=setup();
  await s.change({type:'add',id:'serum'});
  const request={type:'checkout',expected:m.signature(s.read(),items)};
  const r=await Promise.all([s.change(request),setup().change(request)]);
  assert.equal(r.filter(a=>a.changed).length,1);
  s=setup();
  assert.equal(s.read().balance,16200);
  assert.equal(s.read().receipt.total,3800);
  await s.change({type:'reset'});
  assert.deepEqual(s.read(),{cart:[],balance:20000,receipt:null});
  assert.equal(map.get('goodfind-v1'),'original favorites and lists');
});
test('no success when the browser cannot write the credit deduction',async()=>{
  const existing=add(null,'linen');
  const s=m.createStore({items,storage:()=>({getItem:()=>JSON.stringify(existing),setItem:()=>{throw Error('blocked');}})});
  assert.match((await s.change({type:'checkout',expected:m.signature(existing,items)})).message,/No order was placed/);
  assert.equal(s.read().balance,20000);
});
test('public demo is discoverable and uses no payment or form fields',()=>{
  assert.match(fs.readFileSync('dist/index.html','utf8'),/<footer>[\s\S]*href="\/cart.html">Demo cart/);
  assert.match(fs.readFileSync('dist/item.html','utf8'),/id="item-demo-entry"[^>]+hidden/);
  const page=fs.readFileSync('dist/cart.html','utf8');
  assert.match(page,/No charge was made and nothing will ship/);
  assert.doesNotMatch(page,/<(form|input)\b/);
});
