const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../dist/retailer-products.js');
require('../dist/catalog.js');
const {products,search,distinctBrowse}=globalThis.GoodfindCatalog;
const result=q=>distinctBrowse(search(products,q));
const ids=q=>result(q).map(p=>p.id);
test('screenshot regression: shoes returns real shoes and excludes jackets, cotton tops, socks and bags',()=>{
  const rows=result('shoes');
  assert.equal(rows.filter(p=>!p.sample).length,2);
  assert.deepEqual(new Set(rows.map(p=>p.id)),new Set(['everlane-black-day-glove','everlane-white-day-sneaker','shoes','pumps-d','pumps-r']));
  assert.ok(rows.slice(0,2).every(p=>!p.sample));
});
test('combination of color, material, product type and brand does not devolve into partial matches',()=>{
  assert.deepEqual(ids('black leather shoes'),['everlane-black-day-glove']);
  assert.deepEqual(ids('white sneakers'),['everlane-white-day-sneaker']);
  assert.deepEqual(ids('Everlane black sneakers'),[]);
  assert.deepEqual(ids('linen shirt').slice(0,2).sort(),['everlane-white-linen-shirt','uniqlo-premium-linen-natural']);
  assert.deepEqual(ids('linen dress'),[]);
  assert.deepEqual(ids('The Ordinary face cleansers'),['ordinary-squalane-cleanser']);
  assert.deepEqual(ids('GLASS CARAFES'),['ikea-karaff-carafe']);
});
test('whole words, plurals and conventional compound phrases preserve intent',()=>{
  assert.deepEqual(ids('shoe rack'),[]);
  assert.deepEqual(ids('lingerie'),[]);
  assert.deepEqual(ids('show me a pair of white trainers'),['everlane-white-day-sneaker']);
  assert.deepEqual(ids('black and cream gingham bag'),['baggu-gingham-cloud-bag']);
  assert.deepEqual(ids('constructor'),[]);
  assert.deepEqual(ids('…'),[]);
  assert.ok(result(' ').length>40);
});
