const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../dist/retailer-products.js');
require('../dist/catalog.js');
const {products,search,distinctBrowse}=globalThis.GoodfindCatalog;
const result=q=>distinctBrowse(search(products,q));
const ids=q=>result(q).map(p=>p.id);
test('screenshot regression: shoes returns real shoes and excludes jackets, cotton tops, socks and bags',()=>{
  const rows=result('shoes');
  assert.equal(rows.filter(p=>!p.sample).length,8);
  assert.deepEqual(new Set(rows.map(p=>p.id)),new Set(['everlane-black-day-glove','everlane-white-day-sneaker','quince-winter-high-top','quince-edit-white-high-top','micas-boots','micas-pointed-heels','micas-leopard-flats','micas-brown-ankle-boots','shoes','pumps-d','pumps-r']));
  assert.ok(rows.slice(0,8).every(p=>!p.sample));
});
test('combination of color, material, product type and brand does not devolve into partial matches',()=>{
  assert.deepEqual(new Set(ids('black leather shoes')),new Set(['everlane-black-day-glove','quince-winter-high-top','micas-pointed-heels']));
  assert.deepEqual(new Set(ids('white sneakers')),new Set(['everlane-white-day-sneaker','quince-edit-white-high-top']));
  assert.deepEqual(ids('Everlane black sneakers'),[]);
  assert.deepEqual(ids('linen shirt').slice(0,2).sort(),['everlane-white-linen-shirt','uniqlo-premium-linen-natural']);
  assert.deepEqual(ids('linen dress'),[]);
  assert.deepEqual(ids('The Ordinary face cleansers'),['ordinary-squalane-cleanser']);
  assert.deepEqual(ids('GLASS CARAFES'),['ikea-karaff-carafe']);
});
test('whole words, plurals and conventional compound phrases preserve intent',()=>{
  assert.deepEqual(ids('shoe rack'),[]);
  assert.deepEqual(ids('lingerie'),[]);
  assert.deepEqual(new Set(ids('show me a pair of white trainers')),new Set(['everlane-white-day-sneaker','quince-edit-white-high-top']));
  assert.deepEqual(ids('black and cream gingham bag'),['baggu-gingham-cloud-bag']);
  assert.deepEqual(ids('constructor'),[]);
  assert.deepEqual(ids('…'),[]);
  assert.ok(result(' ').length>40);
});

test('gift items beyond the teaser match everyday shopping-list phrasing',()=>{
  const checks={
    'silk sleep mask':'brooklinen-silk-eye-mask',
    'black weekender bag':'baggu-black-cloud-carry-on',
    'ring travel organizer':'mejuri-beige-travel-case',
    'padded sunglasses cases':'baggu-cherries-glasses-sleeve',
    'library jigsaw puzzle':'eeboo-library-puzzle',
    'loose leaf tea sampler':'ug-book-lovers-tea-box',
    'pocket notebooks':'field-notes-original-kraft',
    'ceramic lined coffee travel mug':'fellow-carter-move-mug',
    'undated dotted notebooks':'leuchtturm-bullet-journal-edition-2',
  };
  for(const [query,id] of Object.entries(checks))assert.ok(ids(query).includes(id),query);
  assert.equal(ids('red weekender bag').includes('baggu-black-cloud-carry-on'),false);
});

test('MICAS footwear is searchable as faux leather without presenting it as genuine leather',()=>{
  assert.deepEqual(ids('MICAS black faux leather boots'),['micas-boots']);
  assert.ok(ids('MICAS brown sunglasses').includes('micas-sunglasses'));
});
