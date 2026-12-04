const AI_TYPES=new Set(['image/jpeg','image/png','image/webp']);
export const photoGood=Object.freeze({ok:true,text:''});
const fail=text=>({ok:false,text});
export function basicAiPhoto(file){
  if(!file)return fail('');
  if(!AI_TYPES.has(file.type)||!file.size||file.size>20_000_000)return fail('Choose a JPG, PNG, or WebP photo under 20 MB.');
  return photoGood;
}
export function checkPhotoPixels(width,height,pixels){
  if(Math.min(width,height)<256)return fail('This image is too small for a clear AI preview. Choose the full-resolution photo.');
  let count=0,dark=0,light=0;
  // Check for near-total tonal clipping across the frame, not the subject or their body.
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<240)continue;
    const y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
    count++;if(y<14)dark++;if(y>247)light++;
  }
  if(!count||count<pixels.length/4*.15)return fail('Choose a photo with a visible background and subject.');
  if(dark/count>.97)return fail('This photo is too dark for a clear AI preview. Try facing a window or turning on a light in front of you.');
  if(light/count>.985)return fail('This photo is overexposed. Move out of direct light or lower the exposure and try again.');
  return photoGood;
}
export async function inspectPhoto(file){
  let source,release;
  try{
    if(typeof createImageBitmap==='function'){
      try{source=await createImageBitmap(file);release=()=>source.close();}catch{}
    }
    if(!source){
      const url=URL.createObjectURL(file);
      release=()=>URL.revokeObjectURL(url);
      source=new Image();source.src=url;await source.decode();
    }
    const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=48;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return fail('This browser couldn’t check the photo. Try another image or the 2D preview.');
    ctx.drawImage(source,0,0,48,48);
    return checkPhotoPixels(width,height,ctx.getImageData(0,0,48,48).data);
  }catch{return fail('This photo couldn’t be opened. Try another image or export it as a JPG.');}
  finally{release?.();}
}
export function open2D(event){
  const section=document.querySelector('#listing-overlay');
  const details=section?.querySelector('details');
  if(!details||section.hidden)return;
  event?.preventDefault();
  details.open=true;
  if(location.hash!=='#listing-overlay')history.pushState(null,'','#listing-overlay');
  section.scrollIntoView({block:'start'});
  details.querySelector('summary')?.focus({preventScroll:true});
}
