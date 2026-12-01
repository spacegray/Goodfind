import test from 'node:test';
import assert from 'node:assert/strict';
import { bindPhotoPicker, validatePhoto, MAX_PHOTO_BYTES } from '../dist/photo-picker.mjs';
const fixture=(name='photo.png',type='image/png',size=12)=>({name,type,size});
function setup(){
  const node=()=>({hidden:true, listeners:{},addEventListener(k,f){this.listeners[k]=f;},removeAttribute(k){delete this[k];},click(){this.clicked=true;},focus(){this.focused=true;}});
  const pick=node(),trigger=node(),selection=node(),remove=node(),photo=node(),status=node(), revoked=[],pending=new Map();
  const nodes={'[data-photo-pick]':pick,'[data-photo-trigger]':trigger,'[data-photo-selection]':selection,'[data-photo-remove]':remove,'[data-photo]':photo,'[data-photo-status]':status};
  bindPhotoPicker({querySelector:k=>nodes[k]}, {createObjectURL:f=>'blob:'+f.name,revokeObjectURL:v=>revoked.push(v)},url=>new Promise((ok,fail)=>pending.set(url,{ok,fail})));
  const change=f=>{pick.files=[f];return pick.listeners.change();};
  return {photo,remove,pick,trigger,selection,status,revoked,pending,change};
}
test('format, size and empty files are checked without trusting a spoofed SVG extension',()=>{
  assert.equal(validatePhoto(fixture('IMG.HEIC','')), '');
  assert.equal(validatePhoto(fixture('IMG.HEIC','application/octet-stream')), '');
  assert.match(validatePhoto(fixture('trick.png','image/svg+xml')), /Choose a JPEG/);
  assert.match(validatePhoto(fixture('photo.png','image/png',0)), /empty/);
  assert.match(validatePhoto(fixture('photo.png','image/png',MAX_PHOTO_BYTES+1)), /20 MB/);
  assert.equal(validatePhoto(fixture('photo.png','image/png',MAX_PHOTO_BYTES)), '');
});
test('a late decode never replaces the current selection',async ()=>{
  const h=setup(); const first=h.change(fixture('first.png')); const second=h.change(fixture('second.png'));
  h.pending.get('blob:second.png').ok(); await second;
  h.pending.get('blob:first.png').ok(); await first;
  assert.equal(h.photo.src,'blob:second.png');
  assert.equal(h.photo.hidden,false);
  assert.deepEqual(h.revoked,['blob:first.png']);
  assert.match(h.status.textContent,/Nothing was uploaded/);
});
test('a corrupt replacement keeps the current photo; removing clears pending and active URLs',async ()=>{
  const h=setup();
  const first=h.change(fixture('first.png')); h.pending.get('blob:first.png').ok(); await first;
  const bad=h.change(fixture('bad.png')); h.pending.get('blob:bad.png').fail(); await bad;
  assert.equal(h.photo.src,'blob:first.png'); assert.match(h.status.textContent,/previous photo/);
  const late=h.change(fixture('late.png')); h.remove.listeners.click();
  h.pending.get('blob:late.png').ok(); await late;
  assert.equal(h.photo.src,undefined); assert.equal(h.photo.hidden,true);
  assert.equal(h.remove.hidden,true); assert.equal(h.trigger.focused,true);
  assert.deepEqual(h.revoked,['blob:bad.png','blob:late.png','blob:first.png']);
});

test('visible picker language stays in sync with the actual preview',async ()=>{
  const h=setup();
  assert.equal(h.trigger.textContent,'Choose photo');
  assert.equal(h.selection.hidden,true);
  h.trigger.listeners.click(); assert.equal(h.pick.clicked,true);
  const selected=h.change(fixture('one.png'));
  assert.equal(h.selection.hidden,true);
  h.pending.get('blob:one.png').ok(); await selected;
  assert.equal(h.pick.value,''); // permit choosing the same file again
  assert.equal(h.trigger.textContent,'Change photo');
  assert.equal(h.selection.hidden,false);
  assert.equal(h.photo.src,'blob:one.png');
  const bad=h.change(fixture('bad.png')); h.pending.get('blob:bad.png').fail(); await bad;
  assert.equal(h.trigger.textContent,'Change photo');
  assert.equal(h.selection.hidden,false);
  assert.equal(h.photo.src,'blob:one.png');
  h.remove.listeners.click();
  assert.equal(h.selection.hidden,true);
  assert.equal(h.trigger.textContent,'Choose photo');
});
