const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');

test('the only hero promotion and desktop/mobile navigation lead to the real studio',()=>{
  const home=readFileSync('dist/index.html','utf8');
  const hero=home.match(/<section class="hero wrap".*?<\/section>/s)[0];
  assert.equal([...hero.matchAll(/class="hero-fitting-primary"/g)].length,1);
  assert.match(hero,/href="\/try-on\.html">Try the Fitting Room/);
  assert.match(hero,/href="#retailer-edit">Browse real finds/);
  assert.match(hero,/id="search-form"/);
  assert.doesNotMatch(hero,/Demo cart|MICAS|men’s edit|hero-demo-links|class="popular"/);
  assert.match(home,/<nav aria-label="Main navigation">[^]*?<a class="nav-fitting" href="\/try-on\.html">Fitting Room<\/a>[^]*?<\/nav>/);
  const studio=readFileSync('dist/try-on.html','utf8');
  for(const page of [home,studio]){
    assert.match(page,/href="\/try-on\.html\?item=micas-corset&amp;look=after-hours"/);
    const mensUrl=page===studio?'quince-studio-leather-flight&amp;look=flight-club':'quince-edit-navy-canvas';
    assert.ok(page.includes('href="/try-on.html?item='+mensUrl+'"'));
    for(const match of page.matchAll(/src="(\/assets\/(?:micas-look-after-hours|winter-navy-teak|winter-flight-club)\.webp)"/g))assert.ok(existsSync('dist'+match[1]));
  }
  assert.ok(home.indexOf('id="fitting-spotlight"')<home.indexOf('id="retailer-edit"'));
});

test('Saved retains the board, old link, and existing storage key',()=>{
  const html=readFileSync('dist/index.html','utf8');
  const saved=html.match(/<section class="wrap saved-section"[^]*?<\/section>/)[0];
  assert.match(saved,/<details id="outfits" class="saved-outfit-board"><summary[^>]*><span>Outfit board/);
  assert.match(saved,/id="save-outfit"/);assert.match(saved,/id="outfit-select"/);
  const app=readFileSync('dist/app.js','utf8');
  assert.match(app,/const key='goodfind-v1'/);
  assert.match(app,/location\.hash!=='#outfits'[\s\S]*board\.open=true/);
  assert.match(app,/hashchange',revealOutfitBoard/);
});
