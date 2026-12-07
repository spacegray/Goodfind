import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../dist/server/index.js';
const fetchSite=(path,options)=>worker.fetch(new Request('https://goodfind.test'+path,options),{});
test('published information pages have unique headings, canonicals, navigation and theme control',async()=>{
  const headings=new Set();
  for(const slug of ['about','brand-kit','privacy','terms','site-index']){
    const response=await fetchSite('/'+slug);assert.equal(response.status,200);
    const page=await response.text(),heading=page.match(/<h1>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g,'');
    assert.ok(!headings.has(heading));headings.add(heading);
    assert.match(page,new RegExp('<link rel="canonical" href="https://goodfind.urbansafariwear.chatgpt.site/'+slug+'">'));
    assert.match(page,/data-site-theme/);assert.match(page,/href="\/privacy"/);
  }
});
test('catalog URLs in the sitemap have product metadata and demo pages stay unindexed',async()=>{
 const sitemap=await(await fetchSite('/sitemap.xml')).text();
 assert.match(sitemap,/quince-wine-silk-skirt/);assert.doesNotMatch(sitemap,/demo=|\/cart</);
 const path='/item?id=quince-wine-silk-skirt';
 const page=await(await fetchSite(path)).text();assert.match(page,/<title>Washable Silk Midi Skirt at Quince \| Goodfind<\/title>/);
 assert.doesNotMatch(page,/name="robots" content="noindex/);
 for(const who of ['anna','steve','sara']){
  const demo=await(await fetchSite(path+'&demo='+who,{headers:{'oai-authenticated-user-id':'qa'}})).text();
  assert.match(demo,/noindex/);assert.doesNotMatch(demo,/id="shopping-account"/);
 }
 const lost=await fetchSite('/missing-page',{headers:{Accept:'text/html'}});
 assert.equal(lost.status,404);assert.match(await lost.text(),/Browse the site index/);
});
test('tour links, visual controls and both fictional outfits exist',()=>{
 const home=readFileSync('dist/index.html','utf8');
 for(const name of ['anna','steve'])assert.ok(home.includes('demo='+name+'&amp;step=1&amp;play=1'));
 for(const image of ['quince-skirt-kaia-live','winter-navy-teak'])assert.ok(readFileSync('dist/assets/'+image+'.webp').length>0);
});
