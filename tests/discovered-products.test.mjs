import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {catalogListings,readDiscovered,rememberListings,matchDiscovered} from '../server/discovered-products.mjs';
import {handleShoppingSearch,reserveSearch} from '../server/shopping-search.mjs';

const seed=[
  {title:'Linen Wide Leg Pants',source:'Target',product_link:'https://www.target.com/p/linen-pants/-/A-1234?utm_source=ignored&token=private',thumbnail:'https://cdn.example/photo',price:'$80'},
  {title:'Floral Cotton Sundress',source:'Nordstrom',link:'https://www.google.com/search?ibp=oshop&prds=catalogid%3A1234567890%2Cproductid%3A2345678901%2Cpvt%3Ahg&q=private'}
];
function database(){
  const sql=new DatabaseSync(':memory:');
  for(const p of ['0000_shopping_budget','0001_discovered_products'])sql.exec(readFileSync('drizzle/'+p+'.sql','utf8'));
  const db={prepare(stmt){return {bind(...params){return {
    first:async()=>sql.prepare(stmt).get(...params),
    all:async()=>({results:sql.prepare(stmt).all(...params)}),
    run:()=>sql.prepare(stmt).run(...params)
  }}}},async batch(statements){for(const stmt of statements)stmt.run();}};
  return {sql,db};
}
const request=query=>new Request('https://goodfind.example/api/shopping-search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query})});
test('only safe product pointers are persisted; no search URLs, metadata, query strings, photos or quotes',()=>{
  const results=catalogListings([...seed,seed[0],{title:'name@example.com',source:'Target',link:seed[0].product_link},{title:'Custom name mug',source:'Sample',link:'https://www.google.com/shopping/product/8000800'},{title:'Arbitrary link',source:'Other',link:'https://bad.example'}]);
  assert.deepEqual(results,[
    {title:'Linen Wide Leg Pants',store:'Target',link:'https://www.target.com/p/linen-pants/-/A-1234'},
    {title:'Floral Cotton Sundress',store:'Nordstrom',link:'https://www.google.com/shopping/product/1234567890'}
  ]);
});
test('catalog is shared, expired listings disappear, and repeat results upsert without duplicates',async()=>{
  const {db,sql}=database(), now=Date.UTC(2026,11,1);
  await rememberListings(db,seed,now);
  await rememberListings(db,[{...seed[0],title:'Linen Wide Leg Trousers'}],now+1);
  const recent=await readDiscovered(db,{recent:true,now:now+2});
  assert.equal(recent.length,2);
  assert.equal(recent[0].title,'Linen Wide Leg Trousers');
  assert.ok(recent.every(p=>p.catalog===true));
  assert.equal((await readDiscovered(db,{query:'linen pants',now:now+2})).length,1);
  assert.deepEqual(await readDiscovered(db,{query:'red linen pants',now:now+2}),[]);
  assert.deepEqual(await readDiscovered(db,{recent:true,now:now+31*86400000}),[]);
  assert.deepEqual(matchDiscovered(recent,'constructor'),[]);
  sql.close();
});
test('first live search saves eligible results; a related query returns its link without reserving another credit',async()=>{
  const {sql,db}=database();
  let calls=0;
  const env={DB:db,SERPAPI_API_KEY:'test-secret'};
  const options={reserve:reserveSearch,fetcher:async()=>{calls++;return Response.json({shopping_results:seed});}};
  const fresh=await(await handleShoppingSearch(request('linen pants'),env,options)).json();
  assert.equal(fresh.source,'live');
  assert.equal(fresh.results[0].price,'$80');
  const saved=await(await handleShoppingSearch(request('wide leg linen pants'),env,options)).json();
  assert.equal(saved.source,'catalog');
  assert.equal(saved.results.length,1);
  assert.equal(saved.results[0].price,undefined);
  assert.equal(calls,1);
  assert.equal(sql.prepare('SELECT month_used FROM shopping_budget').get().month_used,1);
  const miss=await(await handleShoppingSearch(request('unmatched'),env,{...options,catalogOnly:true})).json();
  assert.deepEqual(miss,{source:'catalog',results:[]});
  assert.equal(calls,1);
  sql.close();
});
