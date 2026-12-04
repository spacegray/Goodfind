const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../dist/page-jumps.js');
const {nextIndex}=GoodfindPageJumps;

test('Next section always picks the first later section, never the current one or one at the bottom',()=>{
  assert.equal(nextIndex([60,350,870],2000),0);
  assert.equal(nextIndex([-400,16,600],1200),2);
  assert.equal(nextIndex([0,510],1100),1);
  assert.equal(nextIndex([30],2),-1);
  assert.equal(nextIndex([-300,0],350),-1);
});
test('Page jumps target major home sections in order and exclude nested result panels',()=>{
  const html=fs.readFileSync('dist/index.html','utf8');
  assert.deepEqual([...html.matchAll(/<section[^>]*id="([^"]+)" data-page-stop/g)].map(m=>m[1]),
    ['fitting-spotlight','retailer-edit','gifts','sample-catalog','list','saved','thoughtfully']);
  assert.match(html,/id="jump-top"/);
  assert.match(html,/id="jump-next"/);
});

test('floating jumps move clear of the search bar in a small viewport',()=>{
  const {overlapsDock}=GoodfindPageJumps;
  assert.equal(overlapsDock(554,498,568,50),true);
  assert.equal(overlapsDock(450,394,568,50),false);
  assert.equal(overlapsDock(640,580,568,50),false);
});
