export function createPhotoViewer(){
  const dialog=document.createElement('dialog');
  dialog.className='ai-zoom-dialog';
  dialog.setAttribute('aria-label','Photo detail');
  dialog.innerHTML=`<div class="ai-zoom-tools">
    <strong data-title aria-live="polite"></strong>
    <button type="button" data-zoom aria-pressed="false">2× zoom</button>
    <a class="ai-pair-link" data-pair hidden>Find pieces to pair</a>
    <button type="button" data-close autofocus>Close</button>
  </div><div class="ai-zoom-stage">
    <div class="ai-zoom-scroll" tabindex="0" aria-label="Photo detail, scroll to pan"><img alt=""></div>
    <div data-navigation hidden>
      <button type="button" data-prev aria-label="Previous look"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
      <button type="button" data-next aria-label="Next look"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
    </div>
  </div>`;
  const q=selector=>dialog.querySelector(selector);
  const image=q('img'),scroll=q('.ai-zoom-scroll'),zoom=q('[data-zoom]');
  let slides=[],index=0,objectUrl;
  function release(){
    image.removeAttribute('src');
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=null;
  }
  function resetZoom(){
    image.style.width='';
    zoom.setAttribute('aria-pressed','false');
    scroll.scrollTo(0,0);
  }
  function toggleZoom(){
    if(image.style.width){resetZoom();return;}
    if(!image.complete||!image.naturalWidth)return;
    image.style.width=Math.round(image.getBoundingClientRect().width*2)+'px';
    zoom.setAttribute('aria-pressed','true');
    scroll.scrollTo((scroll.scrollWidth-scroll.clientWidth)/2,(scroll.scrollHeight-scroll.clientHeight)/2);
  }
  function show(next){
    index=(next+slides.length)%slides.length;
    const slide=slides[index];
    release();resetZoom();
    if(slide.photo)objectUrl=URL.createObjectURL(slide.photo);
    image.src=objectUrl??slide.src;image.alt=slide.label;
    q('[data-title]').textContent=slides.length>1?(index+1)+' of '+slides.length+' · '+slide.label:slide.label;
    const pair=q('[data-pair]');
    pair.hidden=!slide.pairUrl;
    if(slide.pairUrl)pair.href=slide.pairUrl;
    else pair.removeAttribute('href');
    q('[data-navigation]').hidden=slides.length<2;
  }
  zoom.addEventListener('click',toggleZoom);
  image.addEventListener('click',toggleZoom);
  q('[data-prev]').addEventListener('click',()=>show(index-1));
  q('[data-next]').addEventListener('click',()=>show(index+1));
  q('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',event=>{
    if(slides.length<2||image.style.width)return;
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();show(index+(event.key==='ArrowLeft'?-1:1));
  });
  dialog.addEventListener('close',()=>{release();slides=[];});
  return {
    open(items,position=0){
      if(!items.length||dialog.open)return;
      if(!dialog.isConnected)document.body.append(dialog);
      slides=items;show(position);dialog.showModal();
    },
    close(){if(dialog.open)dialog.close();}
  };
}
