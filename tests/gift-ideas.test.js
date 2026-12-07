const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../dist/retailer-products.js');
require('../dist/product-search.js');
require('../dist/catalog.js');
require('../dist/gift-ideas.js');
require('../dist/list-search.js');
const {products,search,distinctBrowse}=globalThis.GoodfindCatalog;
const {picks,terms}=globalThis.GoodfindGifts;
const {completion,stateFor}=globalThis.GoodfindListSearch;

test('gift cards only resolve to distinct real retailer products with unique photos',()=>{
  const gifts=picks(products);
  assert.equal(gifts.length,20);
  assert.equal(new Set(gifts.map(({product})=>product.img)).size,gifts.length);
  for(const {product,term} of gifts){
    assert.equal(product.sample,false);
    assert.equal(new URL(product.link).protocol,'https:');
    const results=distinctBrowse(search(products,term));
    assert.ok(results.some(row=>row.id===product.id));
    assert.equal(stateFor({query:term,source:'catalog',count:results.length,filtered:false}),term);
    assert.equal(completion(term.slice(0,-1),term.length-1,term.length-1,terms(products)).label,term);
  }
});
test('unavailable gift products are omitted rather than showing a dead link or unrelated sample',()=>{
  const gifts=picks(products);
  const id=gifts[0].product.id;
  const filtered=products.map(product=>product.id===id?{...product,sample:true}:product);
  assert.equal(picks(filtered).length,gifts.length-1);
  assert.ok(!terms(filtered).includes(gifts[0].term));
  assert.deepEqual(picks([]),[]);
});
test('Gift ideas and autocomplete are wired into the live entry points',()=>{
  const index=fs.readFileSync('dist/index.html','utf8');
  const app=fs.readFileSync('dist/app.js','utf8');
  const item=fs.readFileSync('dist/item.js','utf8');
  assert.match(index,/<a href="#gifts">Gift ideas<\/a>/);
  assert.match(index,/id="query-suggestion" type="button" hidden/);
  assert.match(app,/attach\(\$\('#query'\),\$\('#query-suggestion'\)/);
  assert.match(app,/submitSearch\(button\.dataset\.giftQuery,'catalog'\)/);
  assert.match(app,/&from=gift/);
  assert.match(item,/'\/#gifts'/);
});

test('recipient filters have distinct picks, share versatile ideas, and only intercept exact broad searches',()=>{
  const {recipientTerms,recipientFor}=globalThis.GoodfindGifts;
  const men=terms(products,'men'), women=terms(products,'women');
  assert.ok(men.includes('Glass carafe')&&!women.includes('Glass carafe'));
  assert.ok(women.includes('Brass hoops')&&!men.includes('Brass hoops'));
  for(const options of [men,women])assert.ok(options.includes('Stoneware mug'));
  assert.deepEqual(recipientTerms.map(recipientFor),['men','women']);
  assert.equal(recipientFor('  GIFT for HER  '),'women');
  assert.equal(recipientFor('Gifts for men under $50'),null);
  assert.equal(recipientFor('Gifts for the home'),null);
});

test('the Gift ideas fragment target exists and can be reached before rendering',()=>{
  const html=fs.readFileSync('dist/index.html','utf8');
  const section=html.match(/<section[^>]*id="gifts"[^>]*>/)?.[0];
  assert.ok(section);
  assert.doesNotMatch(section,/\bhidden\b/);
});

test('each recipient gets a substantial edit with a mix of interests and retailers',()=>{
  for(const recipient of ['men','women']){
    const curated=picks(products,recipient);
    assert.equal(curated.length,13);
    assert.equal(curated.filter(gift=>gift.audience===recipient).length,7);
    assert.ok(new Set(curated.map(gift=>gift.product.store)).size>=8);
    assert.ok(new Set(curated.map(gift=>gift.term)).size>=12);
  }
});
