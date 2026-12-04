import {basicAiPhoto,inspectPhoto,open2D} from './photo-preflight.mjs?v=1';
import {addFittingItems,fittingThumbnail,mountFittingActions} from './fitting-actions.mjs?v=piece-icons1';
import {saveLocalOutfit} from './my-outfits.mjs?v=looks2';
import {mensSavedPhotos} from './mens-photo-options.mjs?v=2';
const bagViews=Object.freeze({
  edit:['/assets/baggu-ai-handheld.webp','AI-edited fictional model holding the Fig crescent bag by its strap','AI-edited example · fictional model'],
  original:['/assets/overlay-sample.webp','Original fictional model in an ivory shirt and dark trousers without the bag','Original sample · fictional model']
});
const skirtId='quince-wine-silk-skirt';
const kaiaId='quince-black-kaia';
const lookId='quince-skirt-kaia-look';
const kaiaViews=Object.freeze({
  edit:['/assets/kaia-ai-try-on.webp','Fictional skirt model holding the black Quince Kaia by its short handle','AI-edited example · fictional model'],
  original:['/assets/quince-ai-try-on.webp','Fictional skirt model before adding the black Kaia purse','Before adding the bag · fictional model']
});
const lookViews=Object.freeze({
  edit:['/assets/quince-skirt-kaia-live.webp','Fictional model with the wine silk skirt and black Kaia','AI styling example · fictional model'],
  original:['/assets/overlay-sample.webp','Original fictional model with black trousers and no bag','Before the styling edits · fictional model']
});
export function nextFittingStep(hasPhoto,consented,busy=false,finished=false){
  return busy||finished?null:!hasPhoto?'photo':!consented?'consent':'generate';
}
export function guideFittingSteps(steps,Observe=globalThis.IntersectionObserver){
  let active,played=false;
  const visible=new Set();
  const reveal=()=>{
    if(active&&!played&&visible.has(active)){
      active.setAttribute('data-guide-sweep','');
      played=true;
    }
  };
  const observer=Observe?new Observe(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting&&entry.intersectionRatio>=.35)visible.add(entry.target);
      else visible.delete(entry.target);
    });
    reveal();
  },{threshold:.35}):null;
  steps.forEach(step=>observer?.observe(step));
  return key=>{
    const next=steps.find(step=>step.dataset.aiStep===key);
    if(next===active)return;
    active?.removeAttribute('data-active');
    active?.removeAttribute('data-guide-sweep');
    active?.removeAttribute('aria-current');
    active=next;played=false;
    active?.setAttribute('data-active','');
    active?.setAttribute('aria-current','step');
    reveal();
  };
}
export function fittingDownloadName(id){
  const names={
    'quince-black-kaia':'Quince_Kaia',
    'quince-skirt-kaia-look':'Quince_Silk_Skirt_Kaia',
    'quince-wine-silk-skirt':'Quince_Silk_Midi_Skirt',
    'baggu-fig-crescent-bag':'BAGGU_Fig_Crescent'
  };
  if(id==='micas-womens-custom')return 'MICAS_Custom_Look_Goodfind_fitting_studio.jpg';
  if(id==='quince-mens-custom')return 'Custom_Look_Goodfind_fitting_studio.jpg';
  if(Object.hasOwn(mensSavedPhotos,id))return mensSavedPhotos[id].name.replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_|_$/g,'')+'_Goodfind_fitting_studio.jpg';
  return (Object.hasOwn(names,id)?names[id]:'Goodfind')+(Object.hasOwn(names,id)?'_Goodfind':'')+'_fitting_studio.jpg';
}
export function setFittingDownload(link,generatedUrl,id){
  if(!link)return;
  link.hidden=!generatedUrl;
  if(!generatedUrl){link.removeAttribute('href');link.removeAttribute('download');return;}
  link.href=generatedUrl;link.download=fittingDownloadName(id);
}
const skirtViews=Object.freeze({
  edit:['/assets/quince-ai-try-on.webp','Fictional model wearing the wine-red Quince silk midi skirt after the AI edit','AI-edited example · fictional model'],
  original:['/assets/overlay-sample.webp','Original fictional model wearing an ivory shirt and dark trousers','Original sample · fictional model']
});
const secondAssets=Object.freeze({
  'baggu-fig-crescent-bag':['baggu','holding the Fig BAGGU crescent'],
  'quince-black-kaia':['kaia','holding the black Quince Kaia'],
  'quince-wine-silk-skirt':['skirt','wearing the wine Quince silk skirt'],
  'quince-skirt-kaia-look':['look','wearing the wine silk skirt and holding the black Kaia']
});
export function showView(root,key,id='baggu-fig-crescent-bag',model=0,color=0){
  const views=id===lookId?lookViews:id===skirtId?skirtViews:id===kaiaId?kaiaViews:bagViews;
  if(!Object.hasOwn(views,key))return;
  const item=Object.hasOwn(secondAssets,id)?secondAssets[id]:secondAssets['baggu-fig-crescent-bag'];
  const modelName=model===1?'Model B':'Model A';
  const isOlive=id===skirtId&&key==='edit'&&color===1;
  const [src,alt,label]=isOlive?['/assets/skirt-olive-model-'+(model===1?'b':'a')+'.webp','Fictional '+modelName+' wearing the sample midi skirt in moss olive','Moss olive · sample skirt · '+modelName]:model===1?(key==='edit'?['/assets/model-b-'+(id===kaiaId?'look':item[0])+'.webp','Fictional Model B '+item[1],'AI-edited example · Model B']:id===kaiaId?['/assets/model-b-skirt.webp','Fictional Model B in the wine midi skirt before adding the Kaia','Before adding the bag · Model B']:['/assets/model-b-original.webp','Original fictional Model B in an ivory shirt and dark trousers','Original sample · Model B']):views[key];
  const img=root.querySelector('[data-ai-image]');
  img.alt=alt;img.src=src;
  root.querySelector('[data-ai-caption]').textContent=label;
  root.querySelectorAll('[data-ai-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.aiView===key)));
}
async function cleanPhoto(photo){
  if(!['image/jpeg','image/png','image/webp'].includes(photo.type)||photo.size>20_000_000)
    throw new Error('Choose a JPG, PNG, or WebP photo under 20 MB.');
  let source;
  try{source=await createImageBitmap(photo);}catch{throw new Error('This photo could not be opened. Try exporting it as a JPG.');}
  try{
    const scale=Math.min(1,1536/Math.max(source.width,source.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
    const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(source,0,0,canvas.width,canvas.height);
    const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.86));
    if(!jpg||jpg.size>2_000_000)throw new Error('This photo is too large after resizing. Try a smaller photo.');
    const ratio=canvas.width/canvas.height;
    return {jpg,framing:ratio<.85?'portrait':ratio>1.18?'landscape':'square'};
  } finally {source.close();}
}
export async function connectAiFitting(root,id,{preflight=inspectPhoto}={}){
  const isSkirt=id===skirtId;
  if(isSkirt){
    const heading=root.querySelector('#ai-fitting-title');
    const emphasis=heading.querySelector('em');emphasis.textContent='on.';
    heading.replaceChildren(document.createTextNode('See it '),emphasis);
    root.querySelector('[data-ai-description]').textContent='Preview the wine-red Quince silk midi skirt on a sample model.';
    root.querySelector('[data-ai-details]').textContent='Styling preview, not a fit or length prediction.';
    root.querySelector('[data-ai-photo-tip]').hidden=false;
    const signIn=root.querySelector('[data-ai-sign-in] a');
    signIn.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/try-on?item='+id+'#ai-fitting');
    showView(root,'edit',id);
  }
  if(id===kaiaId||id===lookId){
    root.querySelector('#ai-fitting-title').querySelector('em').textContent='in hand.';
    root.querySelector('[data-ai-description]').textContent='See the black Quince Kaia carried by its short handle.';
    root.querySelector('[data-ai-details]').textContent='Styling preview, not a scale or color guarantee.';
    root.querySelector('[data-ai-photo-tip]').textContent='Use a well-lit photo with one entire hand and wrist visible beside your body.';
    root.querySelector('[data-ai-photo-tip]').hidden=false;
    root.querySelector('[data-ai-sign-in] a').href='/signin-with-chatgpt?return_to='+encodeURIComponent('/try-on?item='+id+'#ai-fitting');
    if(id===lookId){
      root.querySelector('#ai-fitting-title').querySelector('em').textContent='together.';
      root.querySelector('[data-ai-description]').textContent='Try the wine silk skirt and black Kaia together from one photo.';
      root.querySelector('[data-ai-details]').textContent='Styling preview, not a fit or color guarantee.';
      root.querySelector('[data-ai-photo-tip]').textContent='Use a well-lit, full-body photo with your waist, legs and one whole hand visible.';
      root.querySelector('[data-ai-sign-in] a').href='/signin-with-chatgpt?return_to='+encodeURIComponent('/try-on?item=quince-black-kaia&look=skirt-kaia#ai-fitting');
    }
    showView(root,'edit',id);
  }
  if(id===lookId||id===kaiaId||id===skirtId){
    const choices=root.querySelector('[data-ai-choices]');
    choices.hidden=false;
    const current=id===lookId?'look':id===kaiaId?'bag':'skirt';
    choices.querySelector('[data-ai-choice="'+current+'"]').setAttribute('aria-current','true');
  }
  root.hidden=false;
  mountFittingActions(root,id);
  const sampleBus=globalThis.document;
  let selectedModel=Number(sampleBus?.querySelector('goodfind-try-on')?.shadowRoot?.querySelector('input[name=model]:checked')?.value||0);
  let selectedColor=isSkirt?Number(sampleBus?.querySelector('goodfind-try-on')?.shadowRoot?.querySelector('input[name=color]:checked')?.value||0):0;
  let selectedView='edit';
  const shadeControls=root.querySelector('[data-ai-shades]');
  if(shadeControls)shadeControls.hidden=!isSkirt;
  const repaint=()=>{
    root.querySelectorAll('[name=ai-sample-model]').forEach(radio=>{radio.checked=Number(radio.value)===selectedModel;});
    if(isSkirt)root.querySelectorAll('[name=ai-sample-color]').forEach(radio=>{radio.checked=Number(radio.value)===selectedColor;});
    showView(root,selectedView,id,selectedModel,selectedColor);
    if(isSkirt){
      root.querySelector('[data-ai-description]').textContent=selectedColor===1?'See the sample midi skirt in Moss olive. The listing and personal try-on still use Wine Tasting Red.':'Preview the wine-red Quince silk midi skirt on a sample model.';
    }
  };
  sampleBus?.addEventListener('goodfind:sample-model',event=>{
    if(event.detail?.model!==0&&event.detail?.model!==1)return;
    selectedModel=event.detail.model;repaint();
  });
  if(isSkirt) sampleBus?.addEventListener('goodfind:sample-color',event=>{
    if(event.detail?.color!==0&&event.detail?.color!==1)return;
    selectedColor=event.detail.color;
    selectedView='edit';
    repaint();
  });
  if(isSkirt)root.querySelectorAll('[name=ai-sample-color]').forEach(radio=>{
    const sendShade=()=>{
      if(radio.checked&&(selectedColor!==Number(radio.value)||selectedView!=='edit'))sampleBus?.dispatchEvent(new CustomEvent('goodfind:sample-color',{detail:{color:Number(radio.value)}}));
    };
    radio.addEventListener('click',sendShade);
    radio.addEventListener('change',sendShade);
  });
  root.querySelectorAll('[name=ai-sample-model]').forEach(radio=>radio.addEventListener('change',()=>{
    if(radio.checked)sampleBus?.dispatchEvent(new CustomEvent('goodfind:sample-model',{detail:{model:Number(radio.value)}}));
  }));
  root.querySelectorAll('[data-ai-view]').forEach(button=>button.addEventListener('click',()=>{
    selectedView=button.dataset.aiView;repaint();
  }));
  if(isSkirt||selectedModel===1)repaint();
  const response=await fetch('/api/ai-fitting?item='+encodeURIComponent(id),{cache:'no-store'}).catch(()=>null);
  const config=response?.ok?await response.json().catch(()=>null):null;
  if(config?.signIn)root.querySelector('[data-ai-sign-in]').hidden=false;
  if(!config?.enabled)return;
  return connectPersonalPhotoForm(root.querySelector('form.ai-form'),()=>id,{preflight});
}

function connectPreviewZoom(button,image){
  if(!button)return ()=>{};
  const dialog=document.createElement('dialog');
  dialog.className='ai-zoom-dialog';
  dialog.setAttribute('aria-label','Photo detail');
  dialog.innerHTML='<div class="ai-zoom-tools"><strong data-zoom-title></strong><button type="button" data-zoom-scale aria-pressed="false">2× zoom</button><button type="button" data-zoom-close autofocus>Close</button></div><div class="ai-zoom-scroll" tabindex="0" aria-label="Photo detail, scroll to pan"><img alt=""></div>';
  const q=key=>dialog.querySelector(key);
  const scale=q('[data-zoom-scale]'),scroll=q('.ai-zoom-scroll'),full=q('img');
  const reset=()=>{
    scale.setAttribute('aria-pressed','false');
    full.style.width='';
    scroll.scrollTo(0,0);
  };
  scale.addEventListener('click',()=>{
    if(scale.getAttribute('aria-pressed')==='true'){reset();return;}
    if(!full.complete||!full.naturalWidth)return;
    const width=full.getBoundingClientRect().width;
    full.style.width=Math.round(width*2)+'px';
    scale.setAttribute('aria-pressed','true');
    scroll.scrollTo((scroll.scrollWidth-scroll.clientWidth)/2,(scroll.scrollHeight-scroll.clientHeight)/2);
  });
  q('[data-zoom-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{full.removeAttribute('src');reset();});
  button.addEventListener('click',()=>{
    if(!image.getAttribute('src')||dialog.open)return;
    if(!dialog.isConnected)document.body.append(dialog);
    reset();
    full.src=image.src;full.alt=image.alt;q('[data-zoom-title]').textContent=image.alt;dialog.showModal();
  });
  return ()=>{if(dialog.open)dialog.close();full.removeAttribute('src');};
}
function connectPreviewPieces(panel){
  if(!panel)return ()=>{};
  const items=panel.querySelector('[data-ai-preview-items]');
  const add=panel.querySelector('[data-ai-bulk-add]');
  const status=panel.querySelector('[data-ai-bulk-status]');
  const selected=()=>[...items.querySelectorAll('input:checked')].map(box=>box.value);
  let locked=false,revision=0;
  const refresh=()=>{
    const count=selected().length;
    add.disabled=locked||count===0;
    add.textContent=count>0&&count===items.children.length?'Add all to cart':count?'Add selected ('+count+') to cart':'Add selected to cart';
  };
  items.addEventListener('change',()=>{status.textContent='';refresh();});
  add.addEventListener('click',async()=>{
    const chosen=selected(),version=revision;
    if(locked||!chosen.length)return;
    locked=true;refresh();
    try{
      const added=await addFittingItems(localStorage,chosen,navigator.locks);
      if(version===revision)status.textContent=added
        ?'Added '+added+(added===1?' piece':' pieces')+' to Retailer items in your cart. No purchase was made.'
        :'The selected pieces are already in your cart.';
    }catch{if(version===revision)status.textContent='Could not update the cart on this device.';}
    finally{locked=false;refresh();}
  });
  return ids=>{
    revision++;status.textContent='';
    const catalog=globalThis.GoodfindCatalog;
    const rows=(ids??[]).map(id=>{
      const product=catalog?.products.find(p=>p.id===id&&!p.sample),thumb=fittingThumbnail(id);
      if(!product||!thumb)return null;
      const tile=document.createElement('div'),label=document.createElement('label');
      const checkbox=document.createElement('input'),img=document.createElement('img'),name=document.createElement('span'),link=document.createElement('a');
      checkbox.type='checkbox';checkbox.checked=true;checkbox.value=id;
      img.src=thumb;img.alt='';img.width=62;img.height=72;img.decoding='async';
      name.textContent=product.title;
      label.append(checkbox,img,name);
      link.textContent='View listing';link.href=catalog.itemUrl(id);
      link.setAttribute('aria-label','View listing for '+product.title);
      tile.append(label,link);return tile;
    }).filter(Boolean);
    items.replaceChildren(...rows);panel.hidden=!rows.length;refresh();
  };
}
export function connectPersonalPhotoForm(form,getItem,{preflight=inspectPhoto,preparePhoto=cleanPhoto,getPieces}={}){
  const id=getItem();
  const lookControl=form.elements?.look;
  const status=form.querySelector('[data-ai-status]');
  const result=form.querySelector('[data-ai-result]');
  const placeholder=getPieces?form.querySelector('[data-ai-placeholder]'):null;
  const loadingNode=form.querySelector('[data-ai-loading]');
  const loadingLabel=loadingNode?.querySelector?.('[data-ai-loading-label]');
  const showLoading=(active,label)=>{
    if(!loadingLabel)return;
    loadingNode.hidden=!active;
    if(active){
      loadingNode.dataset.previous=String(!result.hidden);
      loadingLabel.textContent=label;
    }
    if(placeholder)placeholder.hidden=active||!result.hidden;
  };
  const button=form.querySelector('button[type=submit]');
  let imageURL,originalURL,generated,saveKey,savedItem,busy=false,finished=false;
  const image=result.querySelector('img');
  const closeZoom=connectPreviewZoom(result.querySelector('[data-ai-zoom]'),image);
  const showPreviewPieces=connectPreviewPieces(form.querySelector('[data-ai-preview-pieces]'));
  const download=result.querySelector('[data-ai-download]');
  const saveLook=result.querySelector('[data-ai-save-look]');
  const saveStatus=result.querySelector('[data-ai-save-status]');
  const adjustToggle=result.querySelector('[data-ai-adjust]');
  const adjustPanel=result.querySelector('[data-ai-adjust-panel]');
  const adjustReason=result.querySelector('[data-ai-adjust-reason]');
  const retryButton=result.querySelector('[data-ai-retry]');
  const adjustStatus=result.querySelector('[data-ai-adjust-status]');
  let lastRender;
  const setAdjustOpen=open=>{
    if(!adjustPanel)return;
    adjustPanel.hidden=!open;
    adjustToggle.setAttribute('aria-expanded',String(open));
  };
  adjustToggle?.addEventListener('click',()=>{
    setAdjustOpen(adjustPanel.hidden);
    if(!adjustPanel.hidden)adjustReason.focus();
  });
  const stepNote=form.querySelector('[data-ai-next]');
  const photoField=form.elements?.photo, consentBox=form.elements?.consent;
  const feedback=form.querySelector('[data-ai-photo-feedback]');
  const feedbackText=form.querySelector('[data-ai-photo-check-status]');
  const photoFallback=form.querySelector('[data-ai-photo-fallback]');
  const clearPhoto=form.querySelector('[data-ai-clear-photo]');
  const pieceInputs=form.querySelectorAll('[data-mens-piece], [data-micas-piece]');
  let checkVersion=0, checkedFile, checkResult,lastPieces=null;
  photoFallback?.addEventListener('click',open2D);
  const photoFeedback=(text,failed)=>{
    if(feedback)feedback.hidden=!text;
    if(feedbackText)feedbackText.textContent=text;
    if(photoFallback)photoFallback.hidden=!failed;
  };
  const highlightStep=guideFittingSteps([...form.querySelectorAll('[data-ai-step]')]);
  const chooseSteps=()=>{
    if(!photoField||!consentBox)return;
    const file=photoField.files[0],valid=!!file&&checkedFile===file&&checkResult?.ok===true;
    const selection=getPieces?.();
    const readyPieces=!getPieces||Boolean(selection?.length);
    const unchanged=getPieces&&lastPieces&&JSON.stringify(selection)===lastPieces;
    const active=nextFittingStep(valid,consentBox.checked,busy,finished||valid&&consentBox.checked&&(!readyPieces||!!unchanged));
    highlightStep(active);
    photoField.disabled=busy;consentBox.disabled=busy;
    if(lookControl)lookControl.disabled=busy;
    for(const input of pieceInputs)input.disabled=busy;
    if(clearPhoto){clearPhoto.hidden=!file;clearPhoto.disabled=busy;}
    if(getPieces)button.textContent=lastPieces?'Update look':'3. Generate AI preview';
    if(retryButton)retryButton.disabled=busy||!valid||!consentBox.checked||lastRender?.photo!==file;
    if(adjustReason)adjustReason.disabled=busy;
    button.disabled=busy||finished||!valid||!consentBox.checked||!readyPieces||Boolean(unchanged);
    const message=!busy&&getPieces&&valid&&consentBox.checked&&!readyPieces?'Choose at least one piece.':!busy&&unchanged?'Change a piece to update from your original photo.':active==='photo'?(file?'':'Next: choose your photo.'):active==='consent'?'Next: confirm permission.':active==='generate'?(lastPieces?'Ready to update from your original photo.':'Ready to generate. Your photo has not been sent.') :'';
    if(stepNote.textContent!==message)stepNote.textContent=message;
  };
  const choices=result.querySelectorAll('[data-ai-result-view]');
  const caption=result.querySelector('figcaption');
  const showResult=key=>{
    const original=key==='original',src=original?originalURL:imageURL;
    if(!src)return;
    image.src=src;
    image.alt=original?'Your original photo':'Generated styling preview';
    caption.textContent=original?'Your original photo · not edited':'AI styling preview · fit, color and length may differ';
    choices.forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.aiResultView===key)));
  };
  const clear=()=>{
    closeZoom();showPreviewPieces();
    if(imageURL)URL.revokeObjectURL(imageURL);
    if(originalURL)URL.revokeObjectURL(originalURL);
    imageURL=originalURL=null;generated=saveKey=null;setFittingDownload(download,null,id);
    if(saveLook){saveLook.hidden=true;saveLook.disabled=false;saveStatus.replaceChildren();}
    lastRender=null;
    setAdjustOpen(false);
    if(adjustStatus)adjustStatus.textContent='';
    if(adjustReason)adjustReason.value='proportions';
    image.removeAttribute('src');result.hidden=true;if(placeholder)placeholder.hidden=false;
  };
  choices.forEach(choice=>choice.addEventListener('click',()=>showResult(choice.dataset.aiResultView)));
  form.hidden=false;
  if(photoField&&consentBox){
    form.addEventListener('goodfind:pieces-changed',chooseSteps);
    photoField.addEventListener('change',async()=>{
      const version=++checkVersion,file=photoField.files[0];
      finished=false;checkedFile=undefined;checkResult=undefined;
      lastPieces=null;clear();status.textContent='';
      const basic=basicAiPhoto(file);
      photoFeedback(basic.ok?'Checking size and lighting on this device…':basic.text,!!file&&!basic.ok);
      chooseSteps();
      if(!basic.ok)return;
      let outcome;
      try{outcome=await preflight(file);}catch{outcome={ok:false,text:'This photo couldn’t be checked. Try another photo.'};}
      if(version!==checkVersion)return;
      checkedFile=file;checkResult=outcome;
      photoFeedback(outcome.ok?'':outcome.text,!outcome.ok);
      chooseSteps();
    });
    clearPhoto?.addEventListener('click',()=>{photoField.value='';consentBox.checked=false;photoField.dispatchEvent(new Event('change'));photoField.focus();});
    consentBox.addEventListener('change',chooseSteps);
    chooseSteps();
  }
  saveLook?.addEventListener('click',async()=>{
    if(!generated||!saveKey||saveLook.disabled)return;
    const key=saveKey;saveLook.disabled=true;
    try{
      await saveLocalOutfit({key,look:savedItem,photo:generated,filename:fittingDownloadName(savedItem),pieces:lastRender?.pieces});
      if(key!==saveKey)return;
      const link=document.createElement('a');link.href=document.querySelector('#my-outfits:not([hidden])')?'#my-outfits':'/try-on#my-outfits';link.textContent='Open My Looks';
      saveStatus.replaceChildren(document.createTextNode('Saved on this device. '),link);
    }catch(error){if(key===saveKey){saveStatus.textContent=error.message||'Could not save on this device.';saveLook.disabled=false;}}
  });
  addEventListener('pagehide',event=>{if(!event.persisted)clear();});
  const generate=async (retry=false)=>{
    if(busy||(retry?retryButton.disabled:button.disabled)||!form.reportValidity())return;
    const photo=form.elements.photo.files[0];
    if(!photo||photo!==checkedFile||!checkResult?.ok||!form.elements.consent.checked)return;
    const previous=lastRender;
    if(retry&&previous?.photo!==photo)return;
    const renderItem=retry?previous.item:getItem(), chosen=retry?previous.pieces:getPieces?.();
    if(!renderItem||(getPieces&&!chosen?.length))return;
    const correction=retry?adjustReason.value:null;
    busy=true;chooseSteps();
    showLoading(true,retry?'Adjusting your preview':lastPieces?'Updating your look':'Creating your preview');
    const notice=retry?adjustStatus:status;
    if(adjustStatus&&!retry)adjustStatus.textContent='';
    notice.textContent=retry?'Retrying from your original photo…':lastPieces?'Updating from your original photo…':'Creating the preview. This can take a minute or two.';
    try{
      const prepared=previous?.photo===photo?previous.prepared:await preparePhoto(photo);
      const body=new FormData();
      body.set('item',renderItem);body.set('consent','photo-to-openai-v1');
      if(chosen)body.set('pieces',JSON.stringify(chosen));
      if(correction)body.set('correction',correction);
      body.set('photo',prepared.jpg,'person.jpg');body.set('framing',prepared.framing);
      const render=await fetch('/api/ai-fitting',{method:'POST',body,cache:'no-store'});
      if(!render.ok){const info=await render.json().catch(()=>null);throw new Error(info?.error||'AI preview couldn’t finish.');}
      if(render.headers.get('Content-Type')!=='image/jpeg')throw new Error('No preview was returned.');
      const completed=await render.blob();
      clear();
      lastRender={photo,prepared,item:renderItem,pieces:chosen?[...chosen]:null};
      if(getPieces)lastPieces=JSON.stringify(chosen);
      generated=completed;
      saveKey=crypto.randomUUID();savedItem=renderItem;
      imageURL=URL.createObjectURL(generated);
      originalURL=URL.createObjectURL(photo);setFittingDownload(download,imageURL,renderItem);showResult('edit');result.hidden=false;if(placeholder)placeholder.hidden=true;
      showPreviewPieces(lastRender.pieces);
      status.textContent=retry?'Adjusted preview is ready. Compare it with your original.':'Your preview is ready.';
      if(!getPieces)finished=true;
      if(saveLook)saveLook.hidden=false;
      if(retry)adjustToggle.focus();
    }catch(error){notice.textContent=error.message||'AI preview couldn’t finish.';}
    finally{busy=false;showLoading(false);chooseSteps();}
  };
  retryButton?.addEventListener('click',()=>generate(true));
  form.addEventListener('submit',event=>{event.preventDefault();return generate();});
}
