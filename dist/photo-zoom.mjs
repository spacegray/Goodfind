export function connectPreviewZoom(button,image,{title,pairUrl}={}){
  if(!button)return ()=>{};
  const dialog=document.createElement('dialog');
  dialog.className='ai-zoom-dialog';
  dialog.setAttribute('aria-label','Photo detail');
  dialog.innerHTML='<div class="ai-zoom-tools"><strong data-zoom-title></strong><button type="button" data-zoom-scale aria-pressed="false">2× zoom</button><button type="button" data-zoom-close autofocus>Close</button></div><div class="ai-zoom-scroll" tabindex="0" aria-label="Photo detail, scroll to pan"><img alt=""></div>';
  const q=key=>dialog.querySelector(key);
  const scale=q('[data-zoom-scale]'),scroll=q('.ai-zoom-scroll'),full=q('img');
  if(pairUrl){
    const link=document.createElement('a');
    link.className='ai-pair-link';link.href=pairUrl;link.textContent='Find pieces to pair';
    q('[data-zoom-close]').before(link);
  }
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
  dialog.addEventListener('close',()=>{full.removeAttribute('src');reset();dialog.remove();});
  button.addEventListener('click',()=>{
    if(!image.getAttribute('src')||dialog.open)return;
    if(!dialog.isConnected)document.body.append(dialog);
    reset();
    full.src=image.src;full.alt=image.alt;q('[data-zoom-title]').textContent=title || image.alt;dialog.showModal();
  });
  return ()=>{if(dialog.open)dialog.close();full.removeAttribute('src');};
}
