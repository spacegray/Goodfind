import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {handleShoppingSearch,normalizeShopping,reserveSearch} from '../server/shopping-search.mjs';
const endpoint='https://goodfind.example/api/shopping-search';
const request=(body,headers={})=>new Request(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
const configured={SERPAPI_API_KEY:'unit-test-only',DB:{}};
test('inline cards use real structured fields, HTTPS only, no duplicates',()=>{
  const clean={title:'A linen pair',product_link:'https://example.com/item',thumbnail:'https://example.com/photo',source:'Example',price:'$60'};
  assert.deepEqual(normalizeShopping([null,clean,clean,{title:'bad',link:'javascript:alert(1)'},{title:'bad',link:'http://example.com'}]),[
    {title:clean.title,link:clean.product_link,image:clean.thumbnail,store:'Example',price:'$60',delivery:''}
  ]);
});
test('provider search is not attempted if configuration, origin, input or budget check fails',async()=>{
  const fetcher=()=>assert.fail('should not contact provider');
  assert.equal((await handleShoppingSearch(request({query:'pants'}),{}, {fetcher})).status,501);
  assert.equal((await handleShoppingSearch(request({query:'pants'},{Origin:'https://example.com'}),configured,{fetcher})).status,403);
  assert.equal((await handleShoppingSearch(request({query:'.'}),configured,{fetcher})).status,400);
  assert.equal((await handleShoppingSearch(request({query:'x'.repeat(1501)}),configured,{fetcher})).status,413);
  assert.equal((await handleShoppingSearch(request({query:'pants'}),configured,{fetcher,reserve:async()=>false,readCatalog:async()=>[]})).status,429);
});
test('only the selected search text goes upstream; key is not in the response',async()=>{
  const response=await handleShoppingSearch(request({query:'  Linen   pants  ',list:['do not send'],photo:'do not send'}),configured,{
    reserve:async()=>true,readCatalog:async()=>[],writeCatalog:async()=>0,
    async fetcher(target){
      const url=new URL(target);
      assert.equal(url.origin,'https://serpapi.com');
      assert.equal(url.searchParams.get('engine'),'google_shopping_light');
      assert.equal(url.searchParams.get('q'),'Linen pants');
      assert.equal(url.searchParams.has('list'),false);
      assert.equal(url.searchParams.has('photo'),false);
      return Response.json({shopping_results:[{title:'Linen pants',product_link:'https://example.com/pants'}]});
    }
  });
  assert.equal(response.status,200);
  const body=await response.text();
  assert.doesNotMatch(body,/unit-test-only|do not send/);
  assert.match(body,/example\.com\/pants/);
});
test('budget gate resets each UTC day and does not exceed 200 attempts per month',async()=>{
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../drizzle/0000_shopping_budget.sql',import.meta.url),'utf8'));
  const db={prepare(sql){return {bind(...values){return{first:async()=>sqlite.prepare(sql).get(...values)}}}}};
  for(let day=1;day<=25;day++){
    const now=new Date(Date.UTC(2026,11,day));
    const attempts=await Promise.all(Array.from({length:12},()=>reserveSearch(db,now)));
    assert.equal(attempts.filter(Boolean).length,8);
  }
  assert.equal(await reserveSearch(db,new Date('2026-12-26')),false);
  assert.equal(await reserveSearch(db,new Date('2027-01-01')),true);
  sqlite.close();
});
