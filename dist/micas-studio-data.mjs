// Verified MICAS colorways. The server resolves only these local product references.
export const MICAS_CUSTOM_ID='micas-womens-custom';
export const micasGroups=Object.freeze({layer:'Outerwear',top:'Tops',bottom:'Bottoms',dress:'Dresses',bag:'Bags',shoes:'Shoes',eyewear:'Sunglasses'});
export const micasPieces=Object.freeze(Object.fromEntries([
 ['suede','layer','Suede-look jacket · Brown','Brown faux-suede and faux-leather patchwork zip jacket; keep an existing base layer.'],
 ['barrel','bottom','Barrel jeans · Mid Wash Blue','Mid-wash blue patchwork barrel-leg denim with frayed seams and rivets.'],
 ['crossbody','bag','Cross-body bag · Brown','Brown faux-leather cross-body bag; match strap, hardware and shape.'],
 ['knit','top','One-shoulder knit · Khaki','Khaki ribbed asymmetric one-shoulder knit, retaining original neckline and sleeve shape.'],
 ['trousers','bottom','Belted trousers · Beige','Beige high-waisted, belted wide-leg trousers. Keep the drape and swatch.'],
 ['sunglasses','eyewear','Oval sunglasses · Brown','Brown oval full-frame sunglasses at natural scale. Do not change face, eye shape or expression.'],
 ['corset','top','Mesh corset top · Black','Black long-sleeve mesh patchwork corset top. Maintain opaque coverage at the bust, with sheer mesh confined to non-intimate areas.'],
 ['satin','bottom','Pleated satin skirt · Burgundy','Burgundy satin-finish pleated layered skirt; follow the product silhouette and layered hem.'],
 ['clutch','bag','Croc-pattern clutch · Burgundy','Burgundy crocodile-pattern faux-leather clutch, held naturally in a visible hand.'],
 ['boots','shoes','Pointed knee-high boots · Black','Black pointed-toe faux-leather knee-high boots with zipper; change footwear only where feet are visible.'],
 ["suede-mini", "bottom", "Suede-look zip mini · Brown", "Brown faux-suede and faux-leather patchwork mini skirt, with matching zipper details and a straight silhouette."],
 ["denim-midi", "bottom", "Asymmetric denim midi · Dark Wash Blue", "Dark-wash denim midi skirt with an asymmetric hem."],
 ["mock-knit", "top", "Textured mock-neck sweater · White", "White knit with a textured body, a mock neckline and batwing sleeves."],
 ["satin-top", "top", "Ruched satin mock-neck top · Burgundy", "Burgundy satin mock-neck top with ruching and long sleeves."],
 ["lace-blazer", "layer", "Lace-trim blazer · Black", "Black notched-lapel blazer with the exact lace trim from the reference."],
 ["scallop-jacket", "layer", "Scalloped cropped jacket · Caramel", "Caramel cropped jacket with scalloped lapels and the same front closure as the reference."],
 ["zip-cardigan", "layer", "Ivory zip cardigan · Ivory", "Ivory knitted zip-up cardigan with metallic hardware."],
 ["knit-dress", "dress", "Puff-hem knit mini dress · Burgundy", "Burgundy long-sleeve V-neck knit mini dress with a puff hem."],
 ["ruched-dress", "dress", "Ruched long-sleeve midi · Brown", "Brown ruched long-sleeve midi dress. Keep drape, neckline and approximate hem from the reference."],
 ["belted-dress", "dress", "Belted lapel mini dress · Gray Melange", "Gray melange asymmetric lapel mini dress with belt and long sleeves."],
 ["floral-dress", "dress", "Floral satin cowl-neck midi · Green", "Green floral satin cowl-neck midi dress with draping and asymmetrical ruching."],
 ["pointed-heels", "shoes", "Pointed leather heels · Black", "Black pointed-toe heels; replace only original footwear already in frame."],
 ["leopard-flats", "shoes", "Leopard square-toe flats · Brown", "Brown leopard-print faux-leather square-toe flats with metallic accents."],
 ["brown-ankle-boots", "shoes", "Belted ankle boots · Brown", "Brown faux-leather patchwork pointed ankle boots with belts near the ankle."],
 ["square-shades", "eyewear", "Black square frames · Black", "Black square sunglasses; preserve the face and expression behind the frames."],
 ["metal-shades", "eyewear", "Chocolate metal frames · Chocolate", "Chocolate-colored metal-frame sunglasses with the reference shape and lens tint."],
 ["ombre-shades", "eyewear", "Light-brown ombré frames · Light Brown", "Light brown ombré frame sunglasses with the reference lens tint and frame shape."]
].map(([key,slot,label,instructions])=>['micas-'+key,Object.freeze({id:'micas-'+key,slot,label,instructions,asset:'/assets/micas-'+key+'.webp'})])));
export const micasLooks=Object.freeze({
  'suede-city':{heading:'Suede in the city',note:'A brown patchwork jacket gives mid-wash barrel denim structure. A tonal cross-body bag ties it together.',items:['micas-suede','micas-barrel','micas-crossbody']},
  'soft-tailoring':{heading:'Soft tailoring',note:'A ribbed one-shoulder knit contrasts with the clean line of belted trousers. Brown oval frames finish the warm neutrals.',items:['micas-knit','micas-trousers','micas-sunglasses']},
  'after-hours':{heading:'Burgundy after hours',note:'Black mesh grounds the shine of a layered satin skirt. A croc-pattern clutch picks up the burgundy without matching the texture.',items:['micas-corset','micas-satin','micas-clutch']},
  'winter-satin':{heading:'Winter satin',note:'Pair the satin skirt with a warm ribbed knit and black pointed boots for a daytime-to-dinner look.',items:['micas-knit','micas-satin','micas-boots']},
  'city-neutrals':{heading:'City neutrals',note:'A cropped brown jacket defines the waist over beige wide-leg trousers. Brown sunglasses keep the palette warm.',items:['micas-suede','micas-trousers','micas-sunglasses']},
  'denim-after-five':{heading:'Denim after five',note:'A fitted black mesh top balances the volume of barrel denim. The burgundy clutch adds a little polish.',items:['micas-corset','micas-barrel','micas-clutch']},
  'matching-suede':{heading:'Matching suede',note:'The brown patchwork jacket and zip mini make an easy fall set. Wear them together or mix each into your autumn wardrobe.',items:['micas-suede','micas-suede-mini','micas-brown-ankle-boots']},
  'suede-and-satin':{heading:'Suede & satin',note:'A cropped brown jacket contrasts with the sheen of a pleated burgundy mini. Pointed black knee-highs sharpen the silhouette.',items:['micas-suede','micas-satin','micas-boots']}
});
export function initialMicasLook(id,requested){
  return Object.hasOwn(micasLooks,requested)&&micasLooks[requested].items.includes(id)?requested:Object.keys(micasLooks).find(key=>micasLooks[key].items.includes(id))??null;
}
export function selectedMicasPieces(ids){
  if(!Array.isArray(ids)||ids.length<1||ids.length>3)return null;
  const rows=ids.map(id=>typeof id==='string'&&Object.hasOwn(micasPieces,id)?micasPieces[id]:null);
  if(rows.some(row=>!row)||new Set(rows.map(row=>row.slot)).size!==rows.length)return null;
  if(rows.some(row=>row.slot==='dress')&&rows.some(row=>row.slot==='top'||row.slot==='bottom'))return null;
  return rows.sort((a,b)=>Object.keys(micasGroups).indexOf(a.slot)-Object.keys(micasGroups).indexOf(b.slot));
}
