import {micasPieces} from './micas-studio-data.mjs?v=3';
import {winterIDs} from './winter-fitting-data.mjs?v=1';
import {editIDs} from './mens-retailer-edit.mjs?v=1';
import {mensSingleIds} from './mens-custom-items.mjs?v=mens-wardrobe2';
const CART='goodfind-retailer-cart-v1',SHOP='goodfind-v1';
const ids=Object.freeze({
  ...Object.fromEntries([...mensSingleIds,...winterIDs,...editIDs,...Object.keys(micasPieces)].map(id=>[id,[id]])),
  'quince-skirt-kaia-look':['quince-wine-silk-skirt','quince-black-kaia'],
  'quince-wine-silk-skirt':['quince-wine-silk-skirt'],
  'quince-black-kaia':['quince-black-kaia'],
  'baggu-fig-crescent-bag':['baggu-fig-crescent-bag'],
  'quince-dark-fossil-polo':['quince-dark-fossil-polo'],
  'quince-black-jack-belt':['quince-black-jack-belt'],
  'quince-knit-belt-look':['quince-dark-fossil-polo','quince-black-jack-belt'],
  'quince-knit-avery-look':['quince-dark-fossil-polo','quince-avery-black-green']
});
export function fittingItems(item){return Object.hasOwn(ids,item)?[...ids[item]]:[];}
const approvedThumbs=Object.freeze({
  ...Object.fromEntries(Object.values(micasPieces).map(piece=>[piece.id,piece.asset])),
  ...Object.fromEntries([...mensSingleIds,...winterIDs,...editIDs].map(id=>[id,'/assets/'+id+'-cutout.webp'])),
  'quince-wine-silk-skirt':'/assets/quince-ai-reference.jpg',
  'quince-black-kaia':'/assets/kaia-ai-reference.jpg',
  'baggu-fig-crescent-bag':'/assets/baggu-fig-ai-reference.jpg',
  'quince-dark-fossil-polo':'/assets/knit-polo-cutout.webp',
  'quince-black-jack-belt':'/assets/knit-belt-cutout.webp',
  'quince-avery-black-green':'/assets/knit-avery-cutout.webp'
});
export const fittingThumbnail=id=>Object.hasOwn(approvedThumbs,id)?approvedThumbs[id]:null;
const valid=id=>Object.values(ids).some(x=>x.includes(id));
export function retailerCartIds(storage){
  try{
    const list=JSON.parse(storage.getItem(CART)||'[]');
    return Array.isArray(list)?[...new Set(list.filter(valid))]:[];
  }catch{return [];}
}
export async function addFittingItems(storage,selected,locks){
  const requested=[...new Set(selected.filter(valid))];
  if(!requested.length)return 0;
  const apply=()=>{
    const existing=retailerCartIds(storage);
    const next=[...new Set([...existing,...requested])];
    if(next.length!==existing.length)storage.setItem(CART,JSON.stringify(next));
    return next.length-existing.length;
  };
  return locks?locks.request(CART,apply):apply();
}
export const favoriteIds=storage=>{
  try{const x=JSON.parse(storage.getItem(SHOP)||'{}');return Array.isArray(x?.favorites)?x.favorites:[];}catch{return [];}
};
export async function updateFittingItem(storage,operation,id,locks){
  if(!valid(id))return false;
  const apply=()=>{
    if(operation==='add'||operation==='remove'){
      const next=retailerCartIds(storage).filter(value=>value!==id);
      if(operation==='add')next.push(id);
      storage.setItem(CART,JSON.stringify(next));return true;
    }
    if(operation!=='favorite')return false;
    const saved=JSON.parse(storage.getItem(SHOP)||'{}');
    const state=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};
    const favorites=Array.isArray(state.favorites)?state.favorites:[];
    const active=favorites.includes(id);
    state.favorites=active?favorites.filter(value=>value!==id):[...favorites,id];
    storage.setItem(SHOP,JSON.stringify(state));return !active;
  };
  return locks?locks.request(operation==='favorite'?SHOP:CART,apply):apply();
}
const make=(tag,label,attrs={})=>{
  const el=document.createElement(tag);
  if(label)el.textContent=label;
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  return el;
};
const actionPaths=Object.freeze({
  cart:'M2.5 3.5h2l2.2 11a2 2 0 0 0 2 1.5h8.9a2 2 0 0 0 2-1.6l1.4-7.4H5.2 M9 20h.01 M18 20h.01 M11 11h5 M13.5 8.5v5',
  heart:'M20.9 5.8a4.8 4.8 0 0 0-6.8 0L12 7.9 9.9 5.8a4.8 4.8 0 0 0-6.8 6.8L12 21.4l8.9-8.8a4.8 4.8 0 0 0 0-6.8Z'
});
function pieceActionIcon(kind){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  for(const [key,value] of Object.entries({viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(key,value);
  path.setAttribute('d',actionPaths[kind]);svg.append(path);return svg;
}
export function mountFittingActions(root,item,{compact=false}={}){
  const list=root.querySelector('[data-ai-shopping]');
  if(!list)return;
  const control=make('section',null,{'aria-label':'Shop the pieces'});
  const msg=make('p',null,{role:'status','class':'fine'});
  control.append(make('p','THE PIECES',{'class':'eyebrow'}));
  for(const id of Array.isArray(item)?item.filter(valid):fittingItems(item)){
    const p=globalThis.GoodfindCatalog.products.find(x=>x.id===id);
    if(!p)continue;
    const tile=make('div',null,{'class':'ai-shop-tile'});
    const title=make('a',null,{href:GoodfindCatalog.itemUrl(id),'class':'ai-shop-product'});
    const img=make('img',null,{src:fittingThumbnail(id),alt:'',width:60,height:70,decoding:'async','class':'ai-shop-thumb'});
    title.append(img,make('span',p.title));
    const cart=make('button',compact?null:'Add item to cart',{type:'button','aria-label':'Add '+p.title+' to cart'});
    const favorite=make('button',null,{type:'button'});
    if(compact){
      cart.className='ai-piece-icon ai-piece-cart';cart.title='Add to cart';cart.append(pieceActionIcon('cart'));
      favorite.className='ai-piece-icon ai-piece-favorite';favorite.append(pieceActionIcon('heart'));
    }
    const refresh=()=>{
      let active=false;try{active=favoriteIds(globalThis.GoodfindAccount?.storage ?? localStorage).includes(id);}catch{}
      favorite.setAttribute('aria-pressed',String(active));
      if(compact)favorite.title=active?'Remove from favorites':'Save to favorites';
      else favorite.textContent=active?'Saved to favorites':'Save item to favorites';
      favorite.setAttribute('aria-label',(active?'Remove '+p.title+' from favorites':'Save '+p.title+' to favorites'));
    };
    cart.addEventListener('click',async()=>{
      try{await updateFittingItem(globalThis.GoodfindDemo?.storage??globalThis.GoodfindAccount?.storage??localStorage,'add',id,navigator.locks);msg.textContent='Added '+p.title+' to Retailer items in your cart. No purchase was made.';}
      catch{msg.textContent='Could not update the cart on this device.';}
    });
    favorite.addEventListener('click',async()=>{
      try{await updateFittingItem(globalThis.GoodfindAccount?.storage ?? localStorage,'favorite',id,navigator.locks);refresh();msg.textContent=favorite.getAttribute('aria-pressed')==='true'?'Saved to favorites.':'Removed from favorites.';}
      catch{msg.textContent='Could not update favorites on this device.';}
    });
    refresh();
    const actions=make('div',null,{'class':'ai-shop-controls'+(compact?' ai-shop-controls--icons':'')});actions.append(cart,favorite);
    tile.append(title,actions);control.append(tile);
  }
  const view=make('a','View cart',{href:'/cart#retailer-cart','class':'ai-shop-cart-link'});
  list.replaceChildren(control,view,msg);list.hidden=false;
}
export function mountRetailerCart(){
  const container=document.querySelector('[data-retailer-cart-list]');
  if(!container)return;
  const empty=document.querySelector('[data-retailer-cart-empty]');
  const status=document.querySelector('[data-retailer-cart-status]');
  function render(){
    let ids=[];try{ids=retailerCartIds(globalThis.GoodfindDemo?.storage??globalThis.GoodfindAccount?.storage??localStorage);}catch{}
    const rows=ids.map(id=>GoodfindCatalog.products.find(p=>p.id===id&&!p.sample)).filter(Boolean);
    empty.hidden=rows.length>0;
    container.replaceChildren(...rows.map(p=>{
      const row=make('li',null,{'class':'cart-line'});
      const pic=make('img',null,{src:p.img,alt:'',width:'96',height:'96',loading:'lazy',referrerpolicy:'no-referrer'});
      const info=make('div',null,{'class':'cart-item-text'});
      info.append(make('a',p.title,{href:GoodfindCatalog.itemUrl(p.id)}),make('p','Price and stock at seller.'));
      const actions=make('div',null,{'class':'cart-item-controls'});
      const remove=make('button','Remove',{type:'button','aria-label':'Remove '+p.title});
      remove.addEventListener('click',async()=>{
        try{await updateFittingItem(globalThis.GoodfindDemo?.storage??globalThis.GoodfindAccount?.storage??localStorage,'remove',p.id,navigator.locks);render();status.textContent='Removed '+p.title+'.';}
        catch{status.textContent='Could not update this cart on this device.';}
      });
      actions.append(make('a','View at '+p.store,{href:p.link,target:'_blank',rel:'noopener noreferrer'}),remove);
      row.append(pic,info,actions);return row;
    }));
  }
  addEventListener('storage',e=>{if(e.key===CART||e.key===null)render();});
  addEventListener('pageshow',e=>{if(e.persisted)render();});
  render();
}
if(typeof document!=='undefined'&&document.querySelector('[data-retailer-cart-list]'))mountRetailerCart();
