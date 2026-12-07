import {reopenSavedPieces} from './my-outfits.mjs?v=saved4';
import {MICAS_CUSTOM_ID,micasGroups,micasPieces,micasLooks,initialMicasLook,selectedMicasPieces} from './micas-studio-data.mjs?v=micas4';
import {mountFittingActions} from './fitting-actions.mjs?v=piece-icons1';
import {connectPersonalPhotoForm} from './ai-fitting-ui.mjs?v=micas4';

export function connectMicas(root,id,requested){
  const q=s=>root.querySelector(s), form=q('form'), preset=form.elements.look;
  const fields=[...form.querySelectorAll('[data-micas-piece]')];
  const buttons=q('[data-micas-looks]');
  const overlay=document.querySelector('#listing-overlay');
  overlay.dataset.samplePhoto='/assets/overlay-sample.webp';
  overlay.dataset.defaultItem=id;
  const cutout=overlay.querySelector('[data-mens-cutout-choice]');
  cutout.closest('label').hidden=false;
  cutout.replaceChildren(...Object.values(micasPieces).map(piece=>new Option(piece.label,piece.id)));
  cutout.value=id;
  const changeCutout=next=>{
    cutout.value=next;
    overlay.dispatchEvent(new CustomEvent('goodfind:overlay-item',{detail:next}));
  };
  cutout.addEventListener('change',()=>changeCutout(cutout.value));
  preset.replaceChildren(new Option('Start from scratch','custom'),...Object.entries(micasLooks).map(([key,look])=>new Option(look.heading,key)));
  Object.entries(micasLooks).forEach(([key,look])=>{
    const button=document.createElement('button');button.type='button';button.dataset.micasLook=key;button.textContent=look.heading;
    button.addEventListener('click',()=>show(key));buttons.append(button);
  });
  for(const field of fields){
    field.append(new Option('No piece selected',''));
    for(const [slot,name] of Object.entries(micasGroups)){
      const group=document.createElement('optgroup');group.label=name;
      Object.values(micasPieces).filter(p=>p.slot===slot).forEach(p=>group.append(new Option(p.label,p.id)));
      field.append(group);
    }
  }
  const getPieces=()=>selectedMicasPieces(fields.map(field=>field.value).filter(Boolean))?.map(piece=>piece.id)??[];
  let draftRevision=0;
  function refresh(){
    draftRevision++;
    const pieces=getPieces();
    for(const field of fields){
      const others=new Set(fields.filter(x=>x!==field).map(x=>micasPieces[x.value]?.slot));
      for(const opt of field.options)opt.disabled=Boolean(opt.value&&others.has(micasPieces[opt.value]?.slot));
    }
    const areas={dress:'shoulders through the expected hem',layer:'upper body',top:'upper body',bottom:'waist and legs',bag:'one hand and wrist',shoes:'both feet',eyewear:'face'};
    const visible=[...new Set(pieces.map(piece=>areas[micasPieces[piece].slot]))];
    q('[data-ai-photo-tip]').textContent=visible.length?'Choose a well-lit photo that shows your '+new Intl.ListFormat('en',{type:'conjunction'}).format(visible)+'.':'Choose a well-lit photo that shows where the selected pieces will go.';
    q('[data-micas-piece-status]').textContent=pieces.length?pieces.length+' of '+fields.length+' pieces selected.':'Choose at least one piece. Accessories work on their own, too.';
    form.dispatchEvent(new Event('goodfind:pieces-changed'));
  }
  function choose(key){
    preset.value=key;
    fields.forEach((field,i)=>{field.value=micasLooks[key]?.items[i]??'';});
    refresh();
  }
  const viewButtons=[...root.querySelectorAll('[data-micas-view]')];
  let selectedKey, view='model';
  function showView(next){
    view=next;
    viewButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.micasView===view)));
    q('[data-micas-model]').hidden=view!=='model';
    q('[data-micas-view=model]').hidden=!selectedKey;
    q('[data-micas-board]').hidden=view!=='products';
    q('[data-micas-caption]').textContent=(micasLooks[selectedKey]?.heading??micasPieces[id].label)+
      (view==='model'?' · AI styling illustration, not a fit or color guarantee':' · exact MICAS colorways');
  }
  viewButtons.forEach(button=>button.addEventListener('click',()=>showView(button.dataset.micasView)));
  function show(key){
    const look=key?micasLooks[key]:{items:[id],heading:micasPieces[id].label,note:'Try this exact piece on its own, or choose another piece to build a look.'};
    if(!look)return;
    if(key&&!selectedKey)view='model';
    selectedKey=key;
    const model=q('[data-micas-model]');
    if(key)model.src='/assets/micas-look-'+key+'.webp';
    else model.removeAttribute('src');
    model.alt='Fictional model wearing the '+look.heading+' outfit';
    q('[data-micas-note]').textContent=look.note;
    for(const b of buttons.children)b.setAttribute('aria-pressed',String(b.dataset.micasLook===key));
    const board=q('[data-micas-board]');
    board.replaceChildren(...look.items.map(item=>{
      const row=micasPieces[item],link=document.createElement('a'),img=new Image(),label=document.createElement('span');
      img.src=row.asset;img.alt='';img.width=200;img.height=240;
      link.href=GoodfindCatalog.itemUrl(item);label.textContent=row.label;
      link.append(img,label);return link;
    }));
    showView(key?view:'products');
    mountFittingActions(root,look.items,{compact:true});
    if(!preset.disabled){
      if(key)choose(key);
      else{preset.value='custom';fields.forEach((field,i)=>{field.value=i===0?id:'';});refresh();}
    }
  }
  preset.addEventListener('change',()=>{if(preset.value==='custom')choose('custom');else show(preset.value);});
  fields.forEach(field=>field.addEventListener('change',()=>{
    const slot=micasPieces[field.value]?.slot;
    for(const other of fields.filter(x=>x!==field)){
      const otherSlot=micasPieces[other.value]?.slot;
      if((slot==='dress'&&['top','bottom'].includes(otherSlot))||
         (otherSlot==='dress'&&['top','bottom'].includes(slot)))other.value='';
    }
    preset.value='custom';refresh();
  }));
  const wardrobe=q('[data-micas-wardrobe-filter]'), rack=q('[data-micas-wardrobe-rack]');
  wardrobe.replaceChildren(...Object.entries(micasGroups).map(([slot,name])=>{
    const count=Object.values(micasPieces).filter(piece=>piece.slot===slot).length;
    return new Option(name+' ('+count+')',slot);
  }));
  wardrobe.value=micasPieces[id].slot;
  function browse(){
    rack.replaceChildren(...Object.values(micasPieces).filter(piece=>piece.slot===wardrobe.value).map(piece=>{
      const link=document.createElement('a'),img=new Image(),name=document.createElement('span');
      img.src=piece.asset;img.alt='';img.width=110;img.height=138;img.loading='lazy';
      name.textContent=piece.label;link.href=GoodfindCatalog.itemUrl(piece.id);link.append(img,name);
      return link;
    }));
  }
  wardrobe.addEventListener('change',browse);
  browse();
  show(initialMicasLook(id,requested));
  root.hidden=false;
  const status=q('[data-micas-access]');
  if(globalThis.GoodfindDemo){status.textContent='Explore the sample looks and the 2D preview. Personal-photo generation is in a private pilot.';return;}
  const openingRevision=draftRevision;
  fetch('/api/ai-fitting?item='+MICAS_CUSTOM_ID,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(async data=>{
    if(data?.enabled){
      const restored=await reopenSavedPieces(MICAS_CUSTOM_ID,new URLSearchParams(location.search).get('savedLook'));
      if(restored&&draftRevision===openingRevision){
        preset.value='custom';fields.forEach((field,i)=>{field.value=restored[i]??'';});refresh();
      }
      status.hidden=true;connectPersonalPhotoForm(form,()=>MICAS_CUSTOM_ID,{getPieces});return;
    }
    if(data?.signIn){
      const link=document.createElement('a');link.textContent='Sign in with ChatGPT';
      link.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/try-on.html?item='+encodeURIComponent(id)+'#micas-photo');
      status.replaceChildren(link,document.createTextNode(' to try these pieces on your photo.'));
    }else status.textContent='AI generation isn’t available for this account. You can still browse every look.';
  }).catch(()=>{status.textContent='Couldn’t check AI generation access. You can still browse every look.';});
}
