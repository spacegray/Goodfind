import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outfitRecord,outfitEditLink,reopenSavedPieces} from '../dist/my-outfits.mjs';
const a='0499bd84-d57b-45a8-b4c6-4141acd4736c',b='f6594a92-e0e5-4417-8be1-ca436153102b';
const photo=new Blob(['fixture'],{type:'image/jpeg'});
const filename='Goodfind_fitting_studio.jpg';
const micas='micas-womens-custom',mens='quince-mens-custom';

test('custom outfit records reopen distinct, validated piece selections after reload',async()=>{
  const chosen=['micas-suede','micas-suede-mini'];
  const first=outfitRecord({key:a,look:micas,photo,filename,pieces:chosen});
  chosen.splice(0,2,'micas-satin-top','micas-trousers');
  const second=outfitRecord({key:b,look:micas,photo,filename,pieces:chosen});
  const mensLook=outfitRecord({key:a,look:mens,photo,filename,pieces:['quince-edit-white-high-top','quince-avery-black-green']});
  assert.notEqual(outfitEditLink(first).href,outfitEditLink(second).href);
  assert.match(outfitEditLink(mensLook).href,/savedLook=.*#mens-photo$/);
  assert.doesNotMatch(outfitEditLink(first).href,/micas-suede-mini/);
  const legacy=outfitRecord({key:b,look:micas,photo,filename});
  assert.equal(outfitEditLink(legacy).label,'Open studio');
  assert.doesNotMatch(outfitEditLink(legacy).href,/savedLook/);
  assert.throws(()=>outfitRecord({key:a,look:mens,photo,filename,pieces:['micas-suede-mini']}));
  const store=new Map([[a,first],[b,second]]);
  let dbReads=0;
  const scope='1'.repeat(64), originalFetch=globalThis.fetch, originalAccount=globalThis.GoodfindAccount;
  globalThis.GoodfindAccount={signedIn:true,lookScope:scope};
  globalThis.fetch=async()=>Response.json({scope});
  const original=globalThis.indexedDB;
  globalThis.indexedDB={open(){
    const request={result:{
      close(){},
      transaction(){
        const tx={objectStore(){return {get(key){
          dbReads++;
          const get={result:store.get(key)};
          queueMicrotask(()=>{get.onsuccess();tx.oncomplete();});
          return get;
        }}}};
        return tx;
      }
    }};
    queueMicrotask(()=>request.onsuccess());return request;
  }};
  try {
    assert.deepEqual(await reopenSavedPieces(micas,a),['micas-suede','micas-suede-mini']);
    assert.deepEqual(await reopenSavedPieces(micas,b),['micas-satin-top','micas-trousers']);
    assert.equal(await reopenSavedPieces(mens,a),null);
    store.set(a,mensLook);
    assert.deepEqual(await reopenSavedPieces(mens,a),['quince-avery-black-green','quince-edit-white-high-top']);
    store.set(b,legacy);
    assert.equal(await reopenSavedPieces(micas,b),null);
    assert.equal(await reopenSavedPieces(micas,'https://example.test/'),null);
    assert.equal(dbReads,5);
  }finally{globalThis.indexedDB=original;globalThis.fetch=originalFetch;globalThis.GoodfindAccount=originalAccount;}
});
