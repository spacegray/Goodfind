import {reopenSavedPieces} from './my-outfits.mjs?v=saved4';
import {CUSTOM_MENS_ID,mensCustomPieces,mensPieceGroups,selectedMensPieces} from './mens-custom-items.mjs?v=lookbook4';
import {connectPersonalPhotoForm} from './ai-fitting-ui.mjs?v=lookbook4';

export function connectMensPersonalPhoto(root,initialProduct,currentLook,looks){
  const region=root.querySelector('#mens-photo');
  const status=region.querySelector('[data-mens-photo-status]');
  const form=region.querySelector('form');
  const control=form.elements.look;
  const tip=form.querySelector('[data-ai-photo-tip]');
  const choices=[...form.querySelectorAll('[data-mens-piece]')];
  const presets=Object.fromEntries(Object.entries(looks).filter(([,look])=>look.items.length&&!look.productPhoto).map(([key,look])=>[key,look.items]));
  const presetLabel=key=>looks[key]?.heading??({'knit':'Knit only','belt':'Woven belt only','pair':'Knit + woven belt','avery':'Knit + Avery sunglasses'}[key]??key);
  control.replaceChildren(new Option('Start from scratch', 'custom'),...Object.keys(presets).map(key=>new Option(presetLabel(key),key)));
  for(const select of choices){
    select.append(new Option('No piece selected',''));
    for(const [group,label] of Object.entries(mensPieceGroups)){
      const section=document.createElement('optgroup');section.label=label;
      for(const [id,piece] of Object.entries(mensCustomPieces))if(piece.slot===group)section.append(new Option(piece.label,id));
      select.append(section);
    }
  }
  const getPieces=()=>selectedMensPieces(choices.map(choice=>choice.value).filter(Boolean))?.map(piece=>piece.id)??[];
  let draftRevision=0;
  function refresh(){
    draftRevision++;
    const current=getPieces();
    for(const select of choices){
      const others=new Set(choices.filter(field=>field!==select).map(field=>mensCustomPieces[field.value]?.slot).filter(Boolean));
      [...select.options].forEach(option=>{option.disabled=Boolean(option.value&&others.has(mensCustomPieces[option.value]?.slot));});
    }
    const groups=new Set(current.map(id=>mensCustomPieces[id].slot));
    const areas=[];
    if(groups.has('eyewear')||groups.has('hat'))areas.push('your face and head');
    if(groups.has('belt'))areas.push('your waistband');
    if(groups.has('pants'))areas.push('your legs from waist to ankles');
    if(groups.has('shoes'))areas.push('both shoes');
    if(groups.has('top')||groups.has('layer')||groups.has('tie'))areas.push('your upper body');
    if(groups.has('bag'))areas.push('one hand and wrist');
    tip.textContent=areas.length?'Use a well-lit photo that clearly shows '+new Intl.ListFormat('en',{style:'long',type:'conjunction'}).format(areas)+'.':'Use a well-lit photo that shows where the selected pieces will go.';
    form.querySelector('[data-mens-piece-status]').textContent=current.length?current.length+' of 4 pieces selected.':'Choose at least one piece. A single accessory works, too.';
    form.dispatchEvent(new Event('goodfind:pieces-changed'));
  }
  const sync=key=>{
    if(control.disabled)return;
    control.value=Object.hasOwn(presets,key)?key:'custom';
    const items=looks[key]?.items??[];
    choices.forEach((field,i)=>{field.value=items[i]??'';});
    refresh();
  };
  sync(currentLook());
  control.addEventListener('change',()=>sync(control.value));
  choices.forEach(select=>select.addEventListener('change',()=>{control.value='custom';refresh();}));
  const openingRevision=draftRevision;
  void (async()=>{
    if(globalThis.GoodfindDemo){status.textContent='Explore the sample looks and the 2D preview. Personal-photo generation is in a private pilot.';return;}
    let data;
    try{
      const reply=await fetch('/api/ai-fitting?item='+encodeURIComponent(CUSTOM_MENS_ID),{cache:'no-store'});
      if(reply.ok)data=await reply.json();
    }catch{}
    if(data?.enabled){
      const restored=await reopenSavedPieces(CUSTOM_MENS_ID,new URLSearchParams(location.search).get('savedLook'));
      if(restored&&openingRevision===draftRevision){
        control.value='custom';choices.forEach((field,i)=>{field.value=restored[i]??'';});refresh();
      }

      status.hidden=true;
      connectPersonalPhotoForm(form,()=>CUSTOM_MENS_ID,{getPieces});
      return;
    }
    if(data?.signIn){
      const link=document.createElement('a');link.textContent='Sign in with ChatGPT';
      link.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/try-on.html?item='+encodeURIComponent(initialProduct)+'#mens-photo');
      status.replaceChildren(link,document.createTextNode(' to open the private AI fitting pilot.'));
      return;
    }
    status.textContent=data?.setupRequired?'Live generation isn’t configured for this account. The sample looks and browser-only 2D preview are available now.':'Live AI generation isn’t available in this environment. Try a sample look or the browser-only 2D preview.';
  })();
  return sync;
}
