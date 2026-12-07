import {micasPieces} from './micas-studio-data.mjs?v=4';
import {mensCustomPieces} from './mens-custom-items.mjs?v=1';
import {editLooks} from './mens-retailer-edit.mjs?v=1';

const evening=[
  ['micas-pointed-heels','shoes'],['micas-lace-blazer','layer'],['etsy-hammered-brass-hoops','jewelry'],
  ['everlane-white-linen-shirt','top'],['micas-clutch','bag'],['quince-wine-silk-skirt','bottom'],
  ['micas-square-shades','eyewear'],['micas-corset','top']
];
const daytime=[
  ['everlane-white-box-cut-tee','top'],['everlane-utility-jean','bottom'],['everlane-white-day-sneaker','shoes'],
  ['etsy-hammered-brass-hoops','jewelry'],['micas-suede','layer'],['micas-sunglasses','eyewear'],['micas-crossbody','bag']
];
const mens=[
  ['quince-edit-white-high-top','shoes'],['quince-black-jack-belt','belt'],['quince-avery-black-green','eyewear'],
  ['quince-edit-navy-canvas','layer'],['quince-edit-cashmere-teak','top'],['quince-winter-laptop-bag','bag'],['quince-edit-charcoal-trucker','hat']
];
const legacySlots={'quince-black-kaia':'bag','quince-wine-silk-skirt':'bottom','baggu-fig-crescent-bag':'bag'};
export function pairingGalleryUrl(row){
  const isMens=row.look.startsWith('quince-mens-');
  const preset=editLooks[row.look.replace('quince-mens-','')]?.items;
  const worn=row.pieces?.length?row.pieces:preset || (row.look==='quince-skirt-kaia-look'?['quince-wine-silk-skirt','quince-black-kaia']:[row.look]);
  const slots=new Set(worn.map(id=>micasPieces[id]?.slot || mensCustomPieces[id]?.slot || legacySlots[id]));
  if(slots.has('dress')){slots.add('top');slots.add('bottom');}
  const choices=isMens?mens:row.look==='baggu-fig-crescent-bag'?daytime:evening;
  const picks=choices.filter(([id,slot])=>!worn.includes(id)&&!slots.has(slot)).map(([id])=>id);
  return '/?pair='+picks.join(',')+'#sample-catalog';
}
