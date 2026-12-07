import {mountFittingActions} from './fitting-actions.mjs?v=mens-wardrobe2';
import {editLooks,editLookFor} from './mens-retailer-edit.mjs?v=1';
import {winterLooks,winterLookFor} from './winter-fitting-data.mjs?v=1';
import {mensCustomPieces,mensSingleIds,mensPieceGroups} from './mens-custom-items.mjs?v=lookbook4';

export const polo='quince-dark-fossil-polo', belt='quince-black-jack-belt', avery='quince-avery-black-green';
const studioLookbook=Object.freeze({
  'flight-club':{
    heading:'Flight Club',image:'winter-flight-club',label:'Black leather flight jacket, slim French terry pants, black high-tops and a curved-bill cap',
    note:'The tan shearling collar breaks up an all-black outfit. Slim French terry pants sit neatly above the leather high-tops.',
    items:['quince-studio-leather-flight','quince-studio-french-terry','quince-winter-high-top','quince-studio-classic-cap']
  },
  'navy-standard':{
    heading:'Navy Standard',image:'winter-navy-standard',label:'Navy cashmere overcoat, white Oxford shirt, charcoal wool trousers and black Fido fedora',
    note:'Wear the navy overcoat open to show the white Oxford. Straight charcoal trousers echo its long lines, and a black wool fedora finishes the look.',
    items:['quince-studio-cashmere-overcoat','quince-winter-oxford','quince-studio-dress-wool','trendhim-studio-fido-fedora']
  },
  'steel-transit':{
    heading:'Steel Transit',image:'winter-steel-transit',label:'Suede puffer vest, moss cashmere crewneck, steel cargo joggers and white high-tops',
    note:'Layer the charcoal suede vest over moss cashmere. The joggers taper at the ankle to show the white leather high-tops.',
    items:['quince-studio-suede-puffer-vest','quince-edit-cashmere-moss','quince-studio-transit-cargo','quince-edit-white-high-top']
  }
});
export const looks=Object.freeze({
  ...studioLookbook,
  ...Object.fromEntries(mensSingleIds.map(id=>{
    const {label,asset}=mensCustomPieces[id];
    return [id,{productPhoto:asset,label,heading:label,items:[id]}];
  })),
  ...editLooks,
  ...winterLooks,
  original:{image:'original',label:'Ivory tee and stone trousers',items:[]},
  knit:{image:'polo',label:'Dark Fossil Grey polo',items:[polo]},
  belt:{image:'belt',label:'Black woven belt',items:[belt]},
  pair:{image:'pair',label:'Dark Fossil Grey polo and black woven belt',items:[polo,belt]},
  avery:{image:'avery',label:'Dark Fossil Grey polo and Avery sunglasses',items:[polo,avery]}
});
export function initialMensLook(id,requested){
  if(Object.hasOwn(studioLookbook,requested)&&studioLookbook[requested].items.includes(id))return requested;
  if(requested==='knit-belt')return 'pair';
  return editLookFor(id)??winterLookFor(id)??(mensSingleIds.includes(id)?id:id===belt?'belt':id===avery?'avery':'knit');
}
export function connectMensFitting(root,id,requested){
  const $=q=>root.querySelector(q);
  const visual=$('[data-mens-image]'), caption=$('[data-mens-caption]');
  const buttons=[...root.querySelectorAll('[data-mens-look]')];
  const garmentPickers=[...root.querySelectorAll('[data-garment-slot]')];
  const pieceOptions=id=>new Option(mensCustomPieces[id].label,id);
  const garmentGroups=garmentPickers.map(select=>{
    const slot=select.dataset.garmentSlot;
    const ids=mensSingleIds.filter(id=>mensCustomPieces[id].slot===slot);
    select.append(...ids.map(pieceOptions));
    const group=document.createElement('optgroup');
    group.label=mensPieceGroups[slot];
    group.append(...ids.map(pieceOptions));
    return group;
  });
  const overlay=document.getElementById('listing-overlay');
  const picker=overlay.querySelector('[data-mens-cutout-choice]');
  const pickerLabel=picker.closest('label');
  let currentOverlay=id, selectedLook;
  let syncPersonalLook=()=>{};
  const show=key=>{
    if(!Object.hasOwn(looks,key))return;
    const look=looks[key];
    selectedLook=key;syncPersonalLook(key);
    const product=look.productPhoto?globalThis.GoodfindCatalog.products.find(row=>row.id===key):null;
    $('[data-mens-style-note]').textContent=product?.description??look.note??'A soft charcoal-gray polo, stone trousers and two ways to finish the look.';
    visual.src=look.productPhoto??('/assets/'+(look.image.startsWith('winter-')?look.image:'knit-model-'+look.image)+'.webp');
    visual.alt=look.productPhoto?look.label:'Fictional model styled in '+look.label.toLowerCase();
    visual.classList.toggle('product-flatlay',Boolean(look.productPhoto));
    visual.parentElement.querySelector('.fine').hidden=Boolean(look.productPhoto);
    caption.textContent=product?product.store+' · '+look.label:look.label+' · fictional model'+(key==='original'?'':' · AI styling sample');
    garmentPickers.forEach(select=>{select.value=mensCustomPieces[key]?.slot===select.dataset.garmentSlot?key:'';});
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mensLook===key)));
    const shop=$('[data-ai-shopping]');
    if(look.items.length)mountFittingActions(root,look.items,{compact:true});
    else{shop.hidden=true;shop.replaceChildren();}
    if(!look.items.length)return; // Original is a sample view; keep the current 2D option.
    const currentItems=look.items.filter(id=>!mensSingleIds.includes(id));
    picker.replaceChildren(...currentItems.map(pieceOptions),...garmentGroups);
    const active=look.items.includes(currentOverlay)?currentOverlay:look.items[0];
    pickerLabel.hidden=false;
    if(active){
      picker.value=active;
      if(active!==currentOverlay){currentOverlay=active;overlay.dispatchEvent(new CustomEvent('goodfind:overlay-item',{detail:active}));}
    }
  };
  garmentPickers.forEach(select=>select.addEventListener('change',()=>show(select.value)));
  buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.mensLook)));
  picker.addEventListener('change',()=>{
    currentOverlay=picker.value;
    overlay.dispatchEvent(new CustomEvent('goodfind:overlay-item',{detail:currentOverlay}));
  });
  overlay.dataset.defaultItem=currentOverlay;
  const initial=initialMensLook(id,requested);
  $('[data-mens-more]').open=!Object.hasOwn(studioLookbook,initial)&&!mensSingleIds.includes(initial);
  show(initial);
  overlay.dataset.defaultItem=currentOverlay;
  root.hidden=false;
  import('./mens-personal-photo.mjs?v=lookbook4').then(m=>{syncPersonalLook=m.connectMensPersonalPhoto(root,id,()=>selectedLook,looks);}).catch(()=>{root.querySelector('[data-mens-photo-status]').textContent='The AI preview could not load. You can still try the browser-only 2D preview.';});
}
