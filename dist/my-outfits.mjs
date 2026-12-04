import {mensSavedPhotos} from './mens-photo-options.mjs?v=2';
import {MICAS_CUSTOM_ID,selectedMicasPieces} from './micas-studio-data.mjs?v=4';
import {CUSTOM_MENS_ID,selectedMensPieces} from './mens-custom-items.mjs?v=1';
const savedKey=key=>typeof key==='string'&&/^[0-9a-f-]{36}$/.test(key);
const studioLook=look=>look===MICAS_CUSTOM_ID||look===CUSTOM_MENS_ID;
export function normalizedSavedPieces(look,pieces){
  const rows=look===MICAS_CUSTOM_ID?selectedMicasPieces(pieces):look===CUSTOM_MENS_ID?selectedMensPieces(pieces):null;
  return rows?.map(row=>row.id)??null;
}
const storageName='goodfind-my-outfits-v1', storeName='outfits';
export const outfitLimit=25;
export const lookItems=Object.freeze({
  ...mensSavedPhotos,
  'micas-womens-custom':Object.freeze({name:'MICAS custom look',query:'item=micas-suede',anchor:'#micas-photo'}),
  'quince-black-kaia':Object.freeze({name:'Quince Kaia',query:'item=quince-black-kaia'}),
  'quince-wine-silk-skirt':Object.freeze({name:'Quince silk midi skirt',query:'item=quince-wine-silk-skirt'}),
  'baggu-fig-crescent-bag':Object.freeze({name:'BAGGU Fig Crescent',query:'item=baggu-fig-crescent-bag'}),
  'quince-skirt-kaia-look':Object.freeze({name:'Quince silk skirt + black Kaia',query:'item=quince-black-kaia&look=skirt-kaia'})
});
export function outfitRecord({key,look,photo,filename,createdAt=Date.now(),pieces}){
  if(!Object.hasOwn(lookItems,look)||!(photo instanceof Blob)||photo.type!=='image/jpeg'||!photo.size||photo.size>12_000_000||
    !savedKey(key)||
    typeof filename!=='string'||!/^[a-zA-Z0-9_]+_fitting_studio\.jpg$/.test(filename))throw new Error('This preview can’t be saved.');
  const ids=normalizedSavedPieces(look,pieces);
  if(studioLook(look)&&pieces!=null&&!ids)throw new Error('This look contains unsupported pieces.');
  return {key,look,photo,filename,createdAt,...(ids?{pieces:ids}:{})};
}
function openDb(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('Your browser isn’t allowing local photo storage.'));return;}
    const request=indexedDB.open(storageName,1);
    request.onupgradeneeded=()=>request.result.createObjectStore(storeName,{keyPath:'key'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function transaction(mode,work){
  const db=await openDb();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,mode);
      const store=tx.objectStore(storeName);
      let message,result;
      const failed=()=>reject(message||tx.error||new Error('Local storage is unavailable.'));
      tx.oncomplete=()=>resolve(result);tx.onerror=failed;tx.onabort=failed;
      const done=v=>{result=v;};
      const stop=e=>{message=e;tx.abort();};
      work(store,done,stop);
    });
  }finally{db.close();}
}
export async function saveLocalOutfit(opts){
  const row=outfitRecord(opts);
  await transaction('readwrite',(store,done,stop)=>{
    const count=store.count();count.onsuccess=()=>{
      const old=store.get(row.key);old.onsuccess=()=>{
        if(!old.result&&count.result>=outfitLimit){stop(new Error('My Looks is full. Delete a look or download this photo instead.'));return;}
        store.put(row);done(row.key);
      };
    };
  });
  globalThis.dispatchEvent?.(new Event('goodfind:looks-saved'));
}
export const listLocalOutfits=()=>transaction('readonly',(store,done)=>{const q=store.getAll();q.onsuccess=()=>done(q.result.sort((a,b)=>b.createdAt-a.createdAt));});
export async function reopenSavedPieces(look,key){
  if(!studioLook(look)||!savedKey(key))return null;
  try{
    const row=await transaction('readonly',(store,done)=>{const q=store.get(key);q.onsuccess=()=>done(q.result);});
    return row?.look===look?normalizedSavedPieces(look,row.pieces):null;
  }catch{return null;}
}
export function outfitEditLink(row){
  if(!Object.hasOwn(lookItems,row.look))return null;
  const info=lookItems[row.look],params=new URLSearchParams(info.query);
  const custom=studioLook(row.look);
  const usable=custom&&savedKey(row.key)&&!!normalizedSavedPieces(row.look,row.pieces);
  if(usable)params.set('savedLook',row.key);
  return {label:custom&&!usable?'Open studio':'Edit look',href:'/try-on.html?'+params+(info.anchor??'#ai-fitting')};
}
export const deleteLocalOutfit=key=>transaction('readwrite',(store,done)=>{store.delete(key);done(true);});
const make=(tag,text)=>{const element=document.createElement(tag);if(text)element.textContent=text;return element;};
export async function openMyOutfits(){
  const section=document.querySelector('#my-outfits');
  if(!section)return;
  const reply=await fetch('/api/ai-fitting?gallery=1',{cache:'no-store'}).catch(()=>null);
  const status=section.querySelector('[data-outfit-gallery-status]'),grid=section.querySelector('[data-outfit-gallery]');
  section.hidden=false;
  if(!reply?.ok||!(await reply.json().catch(()=>null))?.canOpenGallery){
    const a=make('a','Sign in with ChatGPT to open My Looks');
    a.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/try-on#my-outfits');
    status.replaceChildren(a);
  }else{
    const urls=[];
    const more=section.querySelector('[data-outfit-gallery-more]');
    let expanded=false,version=0;
    async function show(){
      const current=++version;
      try{
        const records=(await listLocalOutfits()).filter(row=>Object.hasOwn(lookItems,row.look));
        if(current!==version)return;
        urls.splice(0).forEach(url=>URL.revokeObjectURL(url));
        grid.replaceChildren();
        status.textContent=records.length?'':'No saved looks yet. Try on a look and choose Save to My Looks.';
        const visible=expanded?records:records.slice(0,6);
        more.hidden=records.length<=6;
        more.textContent=expanded?'Show fewer looks':'Show all '+records.length+' saved looks';
        visible.forEach(row=>{
          const info=lookItems[row.look],card=make('article'),img=make('img'),actions=make('div');
          const url=URL.createObjectURL(row.photo);urls.push(url);img.src=url;img.alt='Saved AI preview: '+info.name;img.loading='lazy';
          const target=outfitEditLink(row),edit=make('a',target.label);edit.href=target.href;
          const download=make('a','Download');download.href=url;download.download=row.filename;
          const del=make('button','Delete');del.type='button';del.setAttribute('aria-label','Delete saved '+info.name);
          del.addEventListener('click',async()=>{
            if(!confirm('Delete this look from this device?'))return;
            del.disabled=true;
            try{await deleteLocalOutfit(row.key);await show();status.textContent='Look deleted from this device.';}
            catch{del.disabled=false;status.textContent='Couldn’t delete this look.';}
          });
          actions.className='ai-outfit-actions';actions.append(edit,download,del);card.append(img,make('h3',info.name),actions);grid.append(card);
        });
      }catch{status.textContent='Local photo storage isn’t available in this browser.';}
    }
    more.addEventListener('click',()=>{expanded=!expanded;void show();});
    addEventListener('goodfind:looks-saved',show);
    addEventListener('pagehide',event=>{if(!event.persisted){version++;urls.splice(0).forEach(url=>URL.revokeObjectURL(url));}});
    await show();
  }
  if(location.hash==='#my-outfits')section.scrollIntoView();
}
