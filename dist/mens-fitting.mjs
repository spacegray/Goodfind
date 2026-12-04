import {mountFittingActions} from './fitting-actions.mjs?v=piece-icons1';
import {editLooks,editLookFor} from './mens-retailer-edit.mjs?v=1';
import {winterLooks,winterLookFor} from './winter-fitting-data.mjs?v=1';
import {mensCustomPieces} from './mens-custom-items.mjs?v=1';

export const polo='quince-dark-fossil-polo', belt='quince-black-jack-belt', avery='quince-avery-black-green';
export const looks=Object.freeze({
  ...editLooks,
  ...winterLooks,
  original:{image:'original',label:'Ivory tee and stone trousers',items:[]},
  knit:{image:'polo',label:'Dark Fossil Grey polo',items:[polo]},
  belt:{image:'belt',label:'Black woven belt',items:[belt]},
  pair:{image:'pair',label:'Dark Fossil Grey polo and black woven belt',items:[polo,belt]},
  avery:{image:'avery',label:'Dark Fossil Grey polo and Avery sunglasses',items:[polo,avery]}
});
export function initialMensLook(id,requested){
  if(requested==='knit-belt')return 'pair';
  return editLookFor(id)??winterLookFor(id)??(id===belt?'belt':id===avery?'avery':'knit');
}
export function connectMensFitting(root,id,requested){
  const $=q=>root.querySelector(q);
  const visual=$('[data-mens-image]'), caption=$('[data-mens-caption]');
  const buttons=[...root.querySelectorAll('[data-mens-look]')];
  const overlay=document.getElementById('listing-overlay');
  const picker=overlay.querySelector('[data-mens-cutout-choice]');
  const pickerLabel=picker.closest('label');
  let currentOverlay=id, selectedLook;
  let syncPersonalLook=()=>{};
  const show=key=>{
    if(!Object.hasOwn(looks,key))return;
    const look=looks[key];
    selectedLook=key;syncPersonalLook(key);
    $('[data-mens-style-note]').textContent=look.note??'A soft charcoal-gray polo, stone trousers and two ways to finish the look.';
    visual.src='/assets/'+(look.image.startsWith('winter-')?look.image:'knit-model-'+look.image)+'.webp';
    visual.alt='Fictional model styled in '+look.label.toLowerCase();
    caption.textContent=look.label+' · fictional model'+(key==='original'?'':' · AI styling sample');
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mensLook===key)));
    const shop=$('[data-ai-shopping]');
    if(look.items.length)mountFittingActions(root,look.items,{compact:true});
    else{shop.hidden=true;shop.replaceChildren();}
    if(!look.items.length)return; // Original is a sample view; keep the current 2D option.
    picker.replaceChildren(...look.items.map(id=>new Option(mensCustomPieces[id]?.label??globalThis.GoodfindCatalog.products.find(item=>item.id===id)?.title??id,id)));
    const active=look.items.includes(currentOverlay)?currentOverlay:look.items[0];
    pickerLabel.hidden=look.items.length<2;
    if(active){
      picker.value=active;
      if(active!==currentOverlay){currentOverlay=active;overlay.dispatchEvent(new CustomEvent('goodfind:overlay-item',{detail:active}));}
    }
  };
  buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.mensLook)));
  picker.addEventListener('change',()=>{
    currentOverlay=picker.value;
    overlay.dispatchEvent(new CustomEvent('goodfind:overlay-item',{detail:currentOverlay}));
  });
  overlay.dataset.defaultItem=currentOverlay;
  const initial=initialMensLook(id,requested);
  $('[data-mens-more]').open=!Object.hasOwn(editLooks,initial);
  show(initial);
  overlay.dataset.defaultItem=currentOverlay;
  root.hidden=false;
  import('./mens-personal-photo.mjs?v=8').then(m=>{syncPersonalLook=m.connectMensPersonalPhoto(root,id,()=>selectedLook,looks);}).catch(()=>{root.querySelector('[data-mens-photo-status]').textContent='The AI preview could not load. You can still try the browser-only 2D preview.';});
}
