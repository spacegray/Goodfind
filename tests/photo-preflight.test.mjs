import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {basicAiPhoto,checkPhotoPixels} from '../dist/photo-preflight.mjs';
const pixels=(n,get)=>Uint8ClampedArray.from(Array.from({length:n},(_,i)=>[...get(i),255]).flat());
test('rejects tiny photos and nearly clipped lighting, not a merely low-key composition',()=>{
 assert.match(checkPhotoPixels(100,1280,pixels(100,()=>[80,80,80])).text,/too small/);
 assert.match(checkPhotoPixels(512,512,pixels(100,()=>[4,4,4])).text,/too dark.*facing a window/);
 assert.match(checkPhotoPixels(512,512,pixels(100,()=>[255,255,255])).text,/overexposed/);
 assert.equal(checkPhotoPixels(512,512,pixels(100,i=>i<65?[7,7,7]:[68,52,42])).ok,true);
 assert.equal(checkPhotoPixels(512,512,pixels(100,i=>i<75?[249,250,251]:[85,66,57])).ok,true);
 assert.equal(basicAiPhoto(new Blob(['x'],{type:'image/heic'})).ok,false);
});
test('the 2D disclosure and detailed privacy copy default closed, with the fallback only by the photo form',()=>{
 const html=readFileSync('dist/try-on.html','utf8');
 assert.match(html,/<details class="overlay-disclosure" id="listing-overlay-details">\s*<summary id="listing-preview-title"><span>Try in <em>2D/);
 assert.doesNotMatch(html,/<div class="ai-preview-links">[^\n]+#listing-overlay/);
 assert.match(html,/<a href="#listing-overlay" data-ai-photo-fallback hidden>Try in 2D instead/);
 assert.match(html,/<details class="ai-privacy"><summary>Photo privacy details/);
 assert.match(html,/When you choose Generate, Goodfind sends your photo to OpenAI/);
});
