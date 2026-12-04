export const MAX_PHOTO_BYTES=20*1024*1024;
const types=new Set(['image/jpeg','image/png','image/webp','image/heic','image/heif']);
const extension=/\.(jpe?g|png|webp|heic|heif)$/i;
export const validatePhoto=(file)=>{
  if(!file.size) return 'This file is empty. Choose another photo.';
  if(file.size>MAX_PHOTO_BYTES) return 'Choose a photo that is 20 MB or smaller.';
  if(!types.has(file.type) && !((!file.type || file.type==='application/octet-stream') && extension.test(file.name))) return 'Choose a JPEG, PNG, WebP or HEIC photo.';
  return '';
};
export function bindPhotoPicker(section, urls=URL, decode=async url=>{
  const probe=new Image();
  probe.src=url;
  await probe.decode();
}, events={}) {
  const pick=section.querySelector('[data-photo-pick]');
  const trigger=section.querySelector('[data-photo-trigger]');
  const selected=section.querySelector('[data-photo-selection]');
  const remove=section.querySelector('[data-photo-remove]');
  const photo=section.querySelector('[data-photo]');
  const status=section.querySelector('[data-photo-status]');
  let revision=0, active, pending;
  const syncControls=()=>{
    trigger.textContent=active?'Change photo':'Choose photo';
    selected.hidden=remove.hidden=!active;
  };
  trigger.addEventListener('click',()=>pick.click());
  syncControls();
  const cancelPending=()=>{
    if(pending) urls.revokeObjectURL(pending);
    pending=undefined;
  };
  const clear=()=>{
    revision++;
    cancelPending();
    photo.removeAttribute('src');
    photo.hidden=true;
    if(active) urls.revokeObjectURL(active);
    active=undefined;
    pick.value='';
    syncControls();
  };
  remove.addEventListener('click',()=>{
    clear();
    status.textContent='Photo removed.';
    events.cleared?.();
    trigger.focus();
  });
  pick.addEventListener('change',async ()=>{
    const file=pick.files?.[0];
    if(!file) return;
    const selection=++revision;
    cancelPending();
    pick.value='';
    const error=validatePhoto(file);
    if(error){status.textContent=error+(active?' Your previous photo is still shown.':'');events.invalid?.(error);return;}
    status.textContent='Opening photo…';
    events.opening?.();
    let url;
    try{
      url=urls.createObjectURL(file);
      pending=url;
      await decode(url);
      if(selection!==revision) return;
      pending=undefined;
      if(active) urls.revokeObjectURL(active);
      active=url;
      photo.src=url;
      photo.hidden=false;
      syncControls();
      status.textContent='Preview ready. Nothing was uploaded.';
      events.ready?.(file);
    }catch{
      if(selection!==revision) return;
      cancelPending();
      status.textContent='This photo could not open here. If it’s HEIC, try a JPEG copy.'+(active?' Your previous photo is still shown.':'');
      events.invalid?.(status.textContent);
    }
  });
  return clear;
}
