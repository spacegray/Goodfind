const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const get=file=>fs.readFileSync('dist/'+file,'utf8');
test('mobile uses the same live search form without an expansion step',()=>{
  const home=get('index.html');
  assert.equal([...home.matchAll(/id="search-form"/g)].length,1);
  assert.match(home,/id="query" type="search" enterkeyhint="search"/);
  assert.match(home,/type="submit" aria-label="Search products"/);
  assert.doesNotMatch(home,/mobile-search-toggle/);
  assert.match(get('mobile-polish.css'),/\.hero \.hero-copy \.search\{\s*display:flex/);
});
test('portrait and reduced chrome are mobile-only; core shortcuts remain reachable',()=>{
  const css=get('mobile-polish.css'), home=get('index.html');
  assert.match(css,/@media \(max-width:800px\)[\s\S]*goodfind-editorial\.jpg/);
  assert.match(css,/\.hero \.popular[^{}]+\{display:none\}/);
  assert.match(home,/<a class="hero-fitting-primary" href="\/try-on.html">Try the Fitting Room/);
  assert.match(css,/\.page-jumps\[data-over-search\]/);
  for(const page of ['index','item','photo-guide','cart','try-on']) assert.match(get(page+'.html'),/mobile-polish\.css/);
});
