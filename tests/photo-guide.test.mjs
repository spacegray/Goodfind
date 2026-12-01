import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync,readFileSync} from 'node:fs';
const file = (name)=>new URL('../dist/'+name,import.meta.url);
const read=(name)=>readFileSync(file(name),'utf8');
test('photo guide and fitting room link to each other',()=>{
  assert.match(read('try-on.html'),/href="photo-guide\.html"/);
  assert.match(read('photo-guide.html'),/href="try-on\.html"/);
});
test('photo guide includes all three examples, ships its illustration and distinguishes plans from demo behavior',()=>{
  const page=read('photo-guide.html');
  assert.equal((page.match(/class="capture-photo" role="img" aria-label="/g)||[]).length,3);
  assert.ok(existsSync(file('assets/photo-guide-examples.webp')));
  assert.match(page,/Your background stays by default/);
  assert.match(page,/check your own photo in the fitting room without uploading it/);
});
