// Shared allowlist: the browser displays labels; the Worker resolves only fixed retailer references.
export const CUSTOM_MENS_ID='quince-mens-custom';
export const mensPieceGroups=Object.freeze({
  top:'Tops',layer:'Outer layers',eyewear:'Sunglasses',shoes:'Shoes',belt:'Belts',hat:'Hats',tie:'Ties',bag:'Bags'
});
export const mensCustomPieces=Object.freeze(Object.fromEntries([
  ['quince-edit-mesh-olive','top','Mesh polo · Bayberry Olive','Open-stitch olive button-front polo; keep existing coverage or add a plain ivory undershirt if needed.'],
  ['quince-dark-fossil-polo','top','Cotton-silk polo · Dark Fossil Grey','Dark Fossil Grey cotton-silk Johnny collar polo.','knit-polo-cutout.webp'],
  ['quince-edit-cashmere-teak','top','Cashmere crewneck · Teak','Warm teak-brown cashmere crewneck.'],
  ['quince-edit-cashmere-moss','top','Cashmere crewneck · Moss','Dark moss-green cashmere crewneck.'],
  ['quince-winter-oxford','top','Slim Royal Oxford · White','White slim Royal Oxford dress shirt.'],
  ['quince-winter-poplin','top','Stretch poplin shirt · White','White stretch-poplin dress shirt.'],
  ['quince-winter-hoodie','top','Cashmere hoodie · Black','Black cashmere pullover hoodie; layer it under outerwear if selected.'],
  ['quince-edit-indigo-check','layer','Fleece shirt · Indigo Check','Indigo check fleece shirt, styled as an outer layer.'],
  ['quince-edit-navy-canvas','layer','Canvas overshirt · Navy','Navy double-brushed cotton-canvas overshirt, worn over the existing or selected top.'],
  ['quince-winter-shadowplaid','layer','Wool-cashmere overshirt · Brown Shadowplaid','Brown Shadowplaid wool-cashmere overshirt, styled as an outer layer.'],
  ['quince-winter-officer','layer','Officer topcoat · Heather Charcoal','Heather Charcoal long double-breasted officer topcoat, open enough to see the top.'],
  ['quince-avery-black-green','eyewear','Avery sunglasses · Black with green lens','Black acetate Avery frames and green-tinted lenses, at natural scale on the bridge of the nose. Preserve the face and expression without reshaping.','knit-avery-cutout.webp'],
  ['quince-edit-white-high-top','shoes','Leather high-tops · White','White Italian leather high-top sneakers. Replace the shoes only where the feet are already visible.'],
  ['quince-winter-high-top','shoes','Leather high-tops · Black','Black Italian leather high-top sneakers. Replace the shoes only where the feet are already visible.'],
  ['quince-edit-bourbon-belt','belt','James woven belt · Bourbon','Bourbon brown woven stretch belt with leather trim; fasten naturally at the existing waistband, never over outerwear.'],
  ['quince-black-jack-belt','belt','Italian leather woven belt · Black Jack','Black Jack woven Italian leather belt; fasten naturally at the existing waistband, never over outerwear.','knit-belt-cutout.webp'],
  ['quince-edit-black-rope-cap','hat','Performance rope cap · Black','Black performance rope cap with original rope trim.'],
  ['quince-edit-charcoal-trucker','hat','Performance trucker cap · Charcoal','Charcoal trucker cap; preserve the original facial features.'],
  ['quince-edit-black-grenadine','tie','Silk grenadine tie · Black','Black grenadine tie, naturally knotted if the original or selected shirt has a compatible collar. Do not add a shirt just to attach the tie.'],
  ['quince-winter-laptop-bag','bag','Excursion laptop bag · Black','Black slim Excursion laptop bag carried by its handles only if a visible hand can hold it, with natural gravity and grip.']
].map(([id,slot,label,instructions,file])=>[id,Object.freeze({slot,label,instructions,asset:'/assets/'+(file??id+'-cutout.webp')})])));
export function selectedMensPieces(ids){
  if(!Array.isArray(ids)||ids.length<1||ids.length>3)return null;
  const result=[];
  const groups=new Set();
  for(const id of ids){
    if(typeof id!=='string'||!Object.hasOwn(mensCustomPieces,id))return null;
    const piece=mensCustomPieces[id];
    if(groups.has(piece.slot))return null;
    groups.add(piece.slot);
    result.push({...piece,id});
  }
  return result.sort((a,b)=>Object.keys(mensPieceGroups).indexOf(a.slot)-Object.keys(mensPieceGroups).indexOf(b.slot));
}
