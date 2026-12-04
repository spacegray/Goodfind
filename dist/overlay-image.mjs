export const defaults=Object.freeze({x:50,y:52,size:40,angle:0});
export const limits=Object.freeze({x:[0,100],y:[0,100],size:[5,100],angle:[-90,90]});
export function placement(fields){
  return Object.fromEntries(Object.entries(limits).map(([key,[low,high]])=>{
    const value=fields[key];
    return [key,typeof value==='number'&&Number.isFinite(value)?Math.min(high,Math.max(low,value)):defaults[key]];
  }));
}
export function bounds(pixels,width,height,mode) {
  let left=width,top=height,right=-1,bottom=-1,opaque=0,clear=0,sourceClear=0;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const i=4*(y*width+x);
    const a=pixels[i+3];
    if(a<16)sourceClear++;
    if(mode==='micas-studio'||mode==='micas-eyewear'){
      // Applied exclusively to the ten known product-only MICAS studio references.
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2],light=Math.min(r,g,b);
      const chroma=Math.max(r,g,b)-light;
      const mask=Math.max(Math.min(1,Math.max(0,(chroma-7)/12)),Math.min(1,Math.max(0,(215-light)/28)));
      pixels[i+3]=Math.round(a*mask);
    }
    if(mode==='micas-knit'){
      // The exact white mock-neck reference has a darker neutral background.
      const light=Math.min(pixels[i],pixels[i+1],pixels[i+2]);
      pixels[i+3]=Math.round(a*Math.min(1,Math.max(0,(light-198)/24)));
    }
    if(mode==='fig-studio'){
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      const light=Math.min(r,g,b);
      const neutral=Math.max(r,g,b)-light;
      // Only for the audited Fig studio shot. Remove its neutral studio backdrop
      // and soft shadow, including inside the strap, while keeping purple pixels.
      const mask=Math.max(Math.min(1,Math.max(0,(neutral-12)/12)),Math.min(1,Math.max(0,(168-light)/22)));
      pixels[i+3]=Math.round(a*mask);
    }
    if(pixels[i+3]>24){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);opaque++;}
    else{pixels[i+3]=0;clear++;}
  }
  const total=width*height;
  if(!opaque||!clear|| ((mode==='fig-studio'||mode.startsWith('micas-'))&&(opaque/total<(mode==='micas-eyewear'?.004:mode.startsWith('micas-')?.014:.04)||opaque/total>.65||left===0||top===0||right===width-1||bottom===height-1)))return null;
  if(mode==='transparent' && sourceClear/total<.01)return null;
  return {left,top,width:right-left+1,height:bottom-top+1};
}
export async function makeCutout(src,mode){
  const img=new Image();
  if(mode==='fig-studio'){img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';}
  img.src=src;
  await img.decode();
  const factor=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const data=ctx.getImageData(0,0,canvas.width,canvas.height);
  const box=bounds(data.data,canvas.width,canvas.height,mode);
  if(!box)throw new Error('No usable cutout');
  ctx.putImageData(data,0,0);
  const cutout=document.createElement('canvas');
  cutout.width=box.width;cutout.height=box.height;
  cutout.getContext('2d').drawImage(canvas,box.left,box.top,box.width,box.height,0,0,box.width,box.height);
  return cutout;
}
