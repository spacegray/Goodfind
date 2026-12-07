// Shared allowlist: the browser displays labels; the Worker resolves only fixed retailer references.
export const CUSTOM_MENS_ID='quince-mens-custom';
export const mensPieceGroups=Object.freeze({
  top:'Tops',layer:'Outer layers',pants:'Pants',eyewear:'Sunglasses',shoes:'Shoes',belt:'Belts',hat:'Hats',tie:'Ties',bag:'Bags'
});
export const mensCustomPieces=Object.freeze(Object.fromEntries([
  ['uniqlo-mens-chinos', 'pants', 'Slim Chino Pants · Beige', 'Beige slim chino pants. Slim, straight legs with a clean hem. Preserve the original pose, footwear and clothing outside the pants.'],
  ['uniqlo-mens-jeans', 'pants', 'Straight Selvedge Jeans · Navy', 'Navy straight selvedge jeans. Straight-cut dark denim with turned-up hems. Preserve the original pose, footwear and clothing outside the pants.'],
  ['uniqlo-mens-cargos', 'pants', 'Cargo Pants · Olive', 'Olive cargo pants. A relaxed, straight leg with cargo pockets at the sides. Preserve the original pose, footwear and clothing outside the pants.'],
  ["quince-studio-french-terry", "pants", "French Terry 5-Pocket Pants - Slim · True Black", "True Black French Terry 5-Pocket Pants - Slim. Black stretch-knit French terry in a slim five-pocket cut."],
  ["quince-studio-traveler", "pants", "Slim Traveler 5-Pocket Pants · Dark Charcoal", "Dark Charcoal Comfort Stretch Traveler 5-Pocket Pants. Slim five-pocket pants in dark charcoal with a smooth stretch finish."],
  ["quince-studio-pintuck", "pants", "Stretch Knit Pintuck Trousers · Steel", "Steel Stretch Knit Pintuck Trousers. Steel stretch-knit trousers with front pintucks and an ankle-length hem."],
  ["quince-studio-transit-cargo", "pants", "Transit Cargo Joggers · Steel", "Steel Transit Cargo Joggers. Steel cargo joggers with side pockets, tapered legs and elastic cuffs."],
  ["quince-studio-dress-wool", "pants", "Straight Stretch Wool Dress Pants · Charcoal Melange", "Charcoal Melange Stretch Wool Dress Pants. Straight-fit stretch wool dress pants in charcoal mélange with pressed creases."],
  ["quince-studio-leather-harrington", "layer", "100% Leather Harrington Jacket · True Black", "True Black 100% Leather Harrington Jacket. A point-collar leather jacket with a matte black front zipper."],
  ["quince-studio-leather-flight", "layer", "Shearling Collar Leather Flight Jacket · True Black", "True Black Shearling Collar Leather Flight Jacket. Black leather with a contrasting shearling collar and ribbed cuffs and hem."],
  ["quince-studio-suede-puffer-vest", "layer", "100% Suede Puffer Vest · Charcoal Black", "Charcoal Black 100% Suede Puffer Vest. A zip-front suede puffer vest with a stand collar."],
  ["quince-studio-cashmere-peacoat", "layer", "Wool Cashmere Peacoat · Melange Atlas Navy", "Melange Atlas Navy Wool Cashmere Peacoat. A structured double-breasted peacoat with broad lapels."],
  ["quince-studio-hooded-quilted-jacket", "layer", "Men's Responsible Down Hooded Quilted Jacket · Black", "Black Men's Responsible Down Hooded Quilted Jacket. A hooded down jacket with horizontal quilting."],
  ["quince-studio-cashmere-overcoat", "layer", "100% Mongolian Cashmere Overcoat · Navy", "Navy 100% Mongolian Cashmere Overcoat. A tailored button-front overcoat with notch lapels."],
  ["quince-studio-cashmere-bomber", "layer", "100% Mongolian Cashmere Bomber Jacket · Heather Graphite", "Heather Graphite 100% Mongolian Cashmere Bomber Jacket. A zip-front cashmere bomber with a short collar and ribbed hem."],
  ["quince-studio-classic-cap", "hat", "Water Repellent Performance Classic Hat · Black", "Black Water Repellent Performance Classic Hat. A lightweight black baseball cap with a curved bill and water-repellent finish."],
  ["quince-studio-straw-panama", "hat", "Toquilla Straw Panama Hat · Black", "Black Toquilla Straw Panama Hat. Handwoven black toquilla straw with a pinched crown and a broad brim."],
  ["american-hat-makers-studio-chi-town", "hat", "Chi-Town Men’s Crushable Wool Felt Pork Pie Hat · Black", "Black Chi-Town Men’s Crushable Wool Felt Pork Pie Hat. Black wool felt with a flat-topped pork pie crown, turned-up brim and grosgrain band."],
  ["trendhim-studio-fido-fedora", "hat", "Fido Black Wool Fedora Hat With Band · Black", "Black Fido Black Wool Fedora Hat With Band. Fawler’s black wool fedora with a pinched crown and matching dark hatband."],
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
export const mensSingleIds=Object.keys(mensCustomPieces).filter(id=>['pants','layer','hat'].includes(mensCustomPieces[id].slot));
export function selectedMensPieces(ids){
  if(!Array.isArray(ids)||ids.length<1||ids.length>4)return null;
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
