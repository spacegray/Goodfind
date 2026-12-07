import {bindPhotoPicker,MAX_PHOTO_BYTES} from './photo-picker.mjs';
import {defaults,limits,placement,makeCutout} from './overlay-image.mjs?v=micas2';
const usesEditSample=id=>/^(quince-(winter|edit)|uniqlo-mens)-|-studio-/.test(id??'');
const root=document.querySelector('#listing-overlay');
if(root){
  const q=s=>root.querySelector(s);
  const status=q('[data-overlay-status]'), stage=q('[data-stage]'), base=q('[data-photo]'),
    sample=q('[data-sample-photo]'), demo=q('[data-use-sample]'), overlay=q('[data-layer]'),
    controls=q('[data-placement]'), original=q('[data-show-original]'), itemStatus=q('[data-item-source]'),
    cutoutPicker=q('[data-cutout]'), pickCutout=q('[data-cutout-trigger]'),
    reset=q('[data-reset]');
  const sampleUrl=root.dataset.samplePhoto??(usesEditSample(root.dataset.defaultItem)?'/assets/winter-base.webp':root.dataset.defaultItem?'/assets/knit-model-original.webp':new URL('./assets/overlay-sample.webp',import.meta.url).href);
  let builtIn=null, custom=false, image=null, sourcePos=defaults, useSample=false, revision=0, style={...defaults};
  const apply=()=>{
    style=placement(style);
    for(const [key,val] of Object.entries(style)){
      controls.elements[key].value=val;
      overlay.style.setProperty('--'+key,val+(key==='angle'?'deg':'%'));
    }
  };
  const update=()=>{
    const hasPhoto=useSample||!base.hidden;
    const canCompare=hasPhoto&&!!image;
    stage.hidden=!hasPhoto;
    sample.hidden=!useSample;
    q('[data-stage-placeholder]').hidden=hasPhoto;
    q('[data-sample-note]').hidden=!useSample;
    demo.hidden=!useSample&&!base.hidden;
    demo.textContent=useSample?'Remove sample':'Use sample photo';
    controls.disabled=!canCompare;
    overlay.hidden=!canCompare||original.checked;
    stage.setAttribute('aria-label',original.checked||!image?'Original photo':'Photo with the item placed on top');
  };
  const changeImage=(canvas,label,initial)=>{
    image=canvas; overlay.replaceChildren(...(canvas?[canvas]:[]));
    sourcePos=initial;style={...sourcePos};original.checked=false;apply();update();
    itemStatus.textContent=label;
  };
  bindPhotoPicker(root,URL,async url=>{
    const probe=new Image();probe.src=url;await probe.decode();
  },{
    ready(){useSample=false;original.checked=false;update();},
    cleared(){original.checked=false;update();}
  });
  demo.addEventListener('click',()=>{
    if(!base.hidden)return; // do not silently replace a selected personal photo
    useSample=!useSample;
    if(useSample)sample.src=usesEditSample(currentRetailerId)?'/assets/winter-base.webp':sampleUrl;else sample.removeAttribute('src');
    original.checked=false;update();
    status.textContent=useSample?'Sample photo selected. Choose your own whenever you’re ready.':'Sample photo removed.';
  });
  q('[data-switch-source]').addEventListener('click',()=>{
    if(!builtIn)return;
    custom=false; ++revision;pickCutout.textContent='Choose item cutout';
    q('[data-switch-source]').hidden=true;
    changeImage(builtIn.canvas,builtIn.label||'Using the seller’s Fig bag photo.',builtIn.position);
    status.textContent='Seller photo restored.';
    pickCutout.focus();
  });
  pickCutout.addEventListener('click',()=>cutoutPicker.click());
  cutoutPicker.addEventListener('change',async ()=>{
    const file=cutoutPicker.files?.[0];cutoutPicker.value='';
    if(!file)return;
    const generation=++revision;
    if(!file.size||file.size>MAX_PHOTO_BYTES||!(['image/png','image/webp'].includes(file.type)||(!file.type&&/\.(png|webp)$/i.test(file.name)))){
      status.textContent='Choose a transparent PNG or WebP no larger than 20 MB.';return;
    }
    const url=URL.createObjectURL(file);
    status.textContent='Opening your item cutout…';
    try{
      const canvas=await makeCutout(url,'transparent');
      if(generation!==revision)return;
      custom=true;
      changeImage(canvas,'Using the cutout you selected. Goodfind does not verify it matches the listing.',defaults);
      q('[data-switch-source]').hidden=!builtIn;pickCutout.textContent='Change item cutout';
      status.textContent='Cutout ready. Nothing was uploaded.';
    }catch{
      if(generation===revision)status.textContent='That file needs a transparent background. Your previous preview hasn’t changed.';
    }finally{URL.revokeObjectURL(url);}
  });
  controls.addEventListener('input',e=>{
    const key=e.target.name;
    if(Object.hasOwn(limits,key)){style[key]=Number(e.target.value);apply();}
  });
  original.addEventListener('change',update);
  reset.addEventListener('click',()=>{style={...sourcePos};original.checked=false;apply();update();});
  let drag=null;
  overlay.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||overlay.hidden)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:style.x,startY:style.y};
    overlay.setPointerCapture(e.pointerId);
  });
  overlay.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||overlay.hidden)return;
    const frame=stage.getBoundingClientRect();
    style.x=drag.startX+100*(e.clientX-drag.x)/frame.width;
    style.y=drag.startY+100*(e.clientY-drag.y)/frame.height;
    apply();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  const id=new URLSearchParams(location.search).get('item');
  const listing=globalThis.GoodfindCatalog?.products.find(p=>p.id===id);
  const source=Object.hasOwn(globalThis.GoodfindOverlaySources||{},id)?GoodfindOverlaySources[id]:null;
  let currentRetailerId=root.dataset.defaultItem;
  async function setRetailerCutout(next){
    const options=globalThis.GoodfindOverlaySources;
    const cutout=Object.hasOwn(options??{},next)?options[next]:null;
    if(!cutout?.cutout)return;
    const product=globalThis.GoodfindCatalog?.products.find(p=>p.id===next);
    if(!product)return;
    currentRetailerId=next;
    if(useSample)sample.src=root.dataset.samplePhoto??(usesEditSample(next)?'/assets/winter-base.webp':'/assets/knit-model-original.webp');
    const generation=++revision;
    custom=false;builtIn=null;
    pickCutout.textContent='Choose item cutout';
    q('[data-switch-source]').hidden=true;
    changeImage(null,'Loading the retailer cutout…',cutout.position);
    try{
      const canvas=await makeCutout(cutout.cutout,cutout.mode??'transparent');
      if(generation!==revision)return;
      const label='Using a cutout from the retailer photo: '+product.title+'.';
      builtIn={canvas,position:cutout.position,label};
      changeImage(canvas,label,cutout.position);
    }catch{
      if(generation===revision)itemStatus.textContent='This cutout couldn’t load. You can still add your own transparent image.';
    }
  }
  root.addEventListener('goodfind:overlay-item',e=>void setRetailerCutout(e.detail));
  if(root.dataset.defaultItem)void setRetailerCutout(root.dataset.defaultItem);
  if(globalThis.GoodfindDiscovery?.tryOnUrl(listing) && source && listing.img?.split('?')[0]===source.photoPath){
    itemStatus.textContent='Loading the seller’s item photo…';
    try{
      const canvas=await makeCutout(listing.img,'fig-studio');
      builtIn={canvas,position:source.position};
      if(!custom)changeImage(canvas,'Using the seller’s Fig bag photo.',source.position);
      else q('[data-switch-source]').hidden=false;
    }catch{
      if(!custom)itemStatus.textContent='The seller photo couldn’t load as a cutout. You can still add a transparent item image.';
    }
  }
  apply();update();
}
