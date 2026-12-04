'use strict';
const products=GoodfindCatalog.products;
const compareIds=new Set();
const key='goodfind-v1'; let state={favorites:[],collections:[],list:[],savedLists:[],webFavorites:[],outfit:[],preferences:{priority:'recommended',interests:[]}};try{const s=JSON.parse(localStorage.getItem(key));if(s&&typeof s==='object')state={...state,...s,preferences:{...state.preferences,...s.preferences}}}catch(e){} let category='All',query='',collection='all',searchSource='catalog';
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){toast('Could not save on this device. Check browser storage settings.')}}
let timer;function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),3000)}
function shopUrl(q){return 'https://www.google.com/search?tbm=shop&q='+encodeURIComponent(q)}
function openShop(q){if(!q.trim()){toast('Enter something to search for first.');return}window.open(shopUrl(q),'_blank','noopener,noreferrer')}
function priceLabel(p){return p.sample ? '$'+p.price+' sample' : 'Price at seller'}
function card(p){
  const saved=state.favorites.includes(p.id), id=esc(p.id), url=esc(GoodfindCatalog.itemUrl(p.id));
  const imageAlt=p.sample?'Illustrative image for '+p.title:p.photoAlt;
  return `<article class="product ${p.sample?'sample-product':'retailer-product'}"><div class="image"><a class="product-image-link" href="${url}" aria-label="View ${esc(p.title)}"><img src="${esc(p.img)}" alt="${esc(imageAlt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a><span class="badge">${esc(p.badge)}</span><button class="heart ${saved?'on':''}" data-fav="${id}" aria-label="${saved?'Remove':'Save'} ${esc(p.title)}" aria-pressed="${saved}">${saved?'♥':'♡'}</button></div><p class="category">${esc(p.store||'Sample store')} · ${esc(p.category)} · ${p.sample?'SAMPLE':'RETAILER'}</p><h3><a href="${url}">${esc(p.title)}</a></h3><p class="detail">${esc(p.detail)}</p><span class="price">${p.sample?`$${p.price} <small>sample</small>`:'Price at seller'}</span>${p.sample&&p.rating?`<span class="rating">★ ${p.rating} (${p.reviews} sample)</span>`:''}<div class="product-actions"><a href="${url}">View details</a><button data-add-outfit="${id}">Add to outfit board</button><button data-file="${id}">Add to collection</button><button data-compare="${id}" aria-pressed="${compareIds.has(p.id)}">${compareIds.has(p.id)?'Remove from compare':'Compare'}</button></div></article>`;
}
const browseMobile=window.matchMedia('(max-width:800px)');
const previewCount=4, browseBatch=8;
let browseLimit=previewCount, browseResults=[];
const browseSort=$('.discovery .sort'), browseStore=$('.browse-store'), browseCategories=$('#filters');
const browseSortHome=browseSort.parentNode, browseStoreHome=browseStore.parentNode;
const browseCategoriesHome=browseCategories.parentNode, browsePanel=$('#browse-filters-panel');
const browseToggle=$('#browse-filters-toggle');
function showBrowseFilters(open, returnFocus=false){
  browsePanel.hidden=!open;
  browseToggle.setAttribute('aria-expanded',String(open));
  if(returnFocus)browseToggle.focus({preventScroll:true});
}
function layoutBrowse(){
  const active=document.activeElement;
  const inControls=[browseSort,browseStore,browseCategories].some(control=>control.contains(active));
  if(browseMobile.matches){
    $('.browse-toolbar').hidden=false;
    browsePanel.insertBefore(browseCategories,$('.browse-filter-selects'));
    $('.browse-filter-selects').append(browseStore,browseSort);
    showBrowseFilters(inControls);
  }else{
    browseSortHome.append(browseSort);
    browseStoreHome.prepend(browseStore);
    browseCategoriesHome.insertBefore(browseCategories,$('#results-label'));
    showBrowseFilters(false);
    $('.browse-toolbar').hidden=true;
  }
  if(inControls)active.focus({preventScroll:true});
  else if(!browseMobile.matches&&(active===browseToggle||browsePanel.contains(active)))browseCategories.querySelector('.active')?.focus({preventScroll:true});
}
browseToggle.onclick=()=>showBrowseFilters(browsePanel.hidden);
$('#browse-close-filters').onclick=()=>showBrowseFilters(false,true);
browsePanel.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();showBrowseFilters(false,true);}
});
function resetBrowseLimit(){browseLimit=query ? browseBatch : previewCount;}
function updateBrowseControls(){
  const store=$('#store-filter').value, sort=$('#sort').value;
  const count=Number(category!=='All')+Number(store!=='all')+Number(sort!=='recommended');
  const badge=$('#browse-filter-count');
  badge.textContent=count;
  badge.hidden=!count;
  if(count)browseToggle.setAttribute('aria-label',`Filters, ${count} active`);
  else browseToggle.removeAttribute('aria-label');
  $('#browse-clear-filters').hidden=!count;
  browseCategories.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)));
}
$('#browse-clear-filters').onclick=()=>{
  category='All';
  $('#store-filter').value='all';
  $('#sort').value='recommended';
  browseCategories.querySelectorAll('button').forEach(button=>button.classList.toggle('active',button.dataset.category==='All'));
  resetBrowseLimit();renderProducts();
  browseCategories.querySelector('.active').focus({preventScroll:true});
};
function updateBrowseCounts(){
  const count=browseResults.length;
  const shown=Math.min(browseLimit,count);
  const real=browseResults.filter(p=>!p.sample).length, samples=count-real;
  $('#results-label').textContent=`${shown<count?`Showing ${shown} of `:''}${count} ${count===1?'find':'finds'}${query?' for “'+query+'”':''}${count&&shown===count?` · ${real} retailer · ${samples} sample`:''}`;
  $('#browse-more').hidden=shown>=count;
}
$('#browse-load-more').onclick=()=>{
  const next=browseResults.slice(browseLimit,browseLimit+browseBatch);
  if(!next.length)return;
  const grid=$('#products'), before=grid.children.length;
  browseLimit+=next.length;
  grid.insertAdjacentHTML('beforeend',next.map(card).join(''));
  updateBrowseCounts();
  grid.children[before]?.querySelector('a')?.focus();
  $('#browse-status').textContent=`${next.length} more ${next.length===1?'find':'finds'} loaded. Showing ${browseLimit} of ${browseResults.length}.`;
};
layoutBrowse();
browseMobile.addEventListener('change',()=>{layoutBrowse();renderProducts();});
function renderProducts(){
  const store=$('#store-filter').value;
  let arr=GoodfindCatalog.search(products,query).filter(p=>(category==='All'||(category==='Materials'?p.tags.some(x=>['linen','silk','merino','cotton','wool','leather','glass','brass','nylon','stoneware','steel'].includes(x)):p.category===category))&&(store==='all'||p.store===store));
  arr=GoodfindCatalog.distinctBrowse(arr);
  let sort=$('#sort').value;
  if(sort==='price')arr.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
  if(sort==='delivery')arr.sort((a,b)=>(a.delivery??Infinity)-(b.delivery??Infinity));
  if(sort==='rating')arr.sort((a,b)=>(b.rating??-1)-(a.rating??-1));
  if(sort==='recommended'&&!query){
    const interests=state.preferences.interests;
    arr.sort((a,b)=>Number(a.sample)-Number(b.sample)||Number(interests.includes(b.category))-Number(interests.includes(a.category)));
  }
  browseResults=arr;
  $('#products').innerHTML=arr.slice(0,browseLimit).map(card).join('');
  $('#empty').hidden=!!arr.length;
  $('#browse-status').textContent='';
  updateBrowseCounts();
  updateBrowseControls();
  $('#catalog-web-next').hidden=!query;
  $('#online-empty').href=shopUrl(query);
  const fallbackQuery=GoodfindListSearch.stateFor({query,source:searchSource,count:arr.length,filtered:category!=='All'||store!=='all'});
  if(fallbackQuery)$('#empty').hidden=true;
  listWeb.update(fallbackQuery,searchSource);
  renderRecentDiscoveries();
  $('#compare-selected').textContent=`Compare selected (${compareIds.size})`;
}
function renderSaved(){const c=state.collections.find(x=>x.id===collection);if(collection!=='all'&&!c)collection='all';const ids=collection==='all'?state.favorites:(c?.items||[]);const total=state.favorites.length+(state.webFavorites||[]).length;$('#saved-count').textContent=total?'('+total+')':'';$('#collection-list').innerHTML=`<button class="collection ${collection==='all'?'active':''}" data-collection="all">All favorites (${total})</button>`+state.collections.map(x=>`<button class="collection ${collection===x.id?'active':''}" data-collection="${x.id}">${esc(x.name)} (${x.items.length})</button>`).join('');$('#collection-title').textContent=c?.name||'All favorites';$('#rename-collection').hidden=collection==='all';$('#delete-collection').hidden=collection==='all';const saved=products.filter(p=>ids.includes(p.id));const web=collection==='all'?(state.webFavorites||[]):[];const byStore=$('#saved-view').value==='stores';$('#saved-products').classList.toggle('by-store',byStore);$('#saved-products').innerHTML=byStore?Object.entries(GoodfindCatalog.groupByStore(saved)).map(([store,items])=>`<section class="store-group"><h4>${esc(store)} · ${items.length} ${items.length===1?'item':'items'}</h4><p class="muted">${items.some(p=>!p.sample)?'Retailer prices, shipping and tax are shown on the seller sites.':'Sample subtotal: $'+items.reduce((n,p)=>n+p.price,0).toFixed(2)+' · shipping and tax unknown'}</p><div class="saved-grid">${items.map(card).join('')}</div></section>`).join(''):saved.map(card).join('');if(web.length){$('#saved-products').insertAdjacentHTML('beforeend',`<section class="saved-web"><h4>Saved web finds</h4><p class="muted">Details reflect when saved and may have changed.</p><div class="saved-grid">${web.map((p,i)=>webCard(p,i,true)).join('')}</div></section>`)}$('#saved-empty').hidden=saved.length+web.length>0}
function renderList(){const selected=$('#saved-lists').value;$('#saved-lists').innerHTML='<option value="">Select a list</option>'+(state.savedLists||[]).map(l=>`<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');$('#saved-lists').value=selected;$('#list-items').innerHTML=state.list.map(x=>`<li><input type="checkbox" data-check="${x.id}" aria-label="Mark ${esc(x.text)} complete" ${x.done?'checked':''}><span ${x.done?'style="text-decoration:line-through"':''}>${esc(x.text)}</span><button data-list-search="${x.id}">Find matches</button><button data-amazon-search="${x.id}">Amazon</button><button data-remove-list="${x.id}" aria-label="Remove ${esc(x.text)}">Remove</button></li>`).join('');$('#list-empty').hidden=!!state.list.length}
function renderOutfit(){$('#outfit-select').innerHTML=products.filter(p=>['Fashion','Accessories'].includes(p.category)&&!state.outfit.includes(p.id)).map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join('');$('#outfit-items').innerHTML=state.outfit.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(p=>`<span class="outfit-chip">${esc(p.title)} <button data-remove-outfit="${p.id}" aria-label="Remove ${esc(p.title)}">×</button></span>`).join('')||'<p class="muted">Your look starts here.</p>';$('#add-outfit').disabled=!$('#outfit-select').value}
function render(){renderProducts();renderSaved();renderList();renderOutfit()}
function dialog(title,html){$('#dialog-title').textContent=title;$('#dialog-content').innerHTML='<div class="dialog-body">'+html+'</div>';$('#dialog').showModal()}
function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function toggleFav(id){if(state.favorites.includes(id)){state.favorites=state.favorites.filter(x=>x!==id);state.collections.forEach(c=>c.items=c.items.filter(x=>x!==id));toast('Removed from favorites')}else{state.favorites.push(id);toast('Saved to favorites')}save();render()}
function preferences(){const cats=['Fashion','Beauty','Home','Accessories'];dialog('Make it yours',`<p>Your preferences help prioritize the demo feed and are saved in this browser.</p><label for="priority">What matters most?</label><select id="priority"><option value="recommended">A little of everything</option><option value="price">Lower prices</option><option value="delivery">Faster delivery</option><option value="rating">Higher ratings</option></select><fieldset><legend>What are you into?</legend>${cats.map(c=>`<label><input type="checkbox" class="interest" value="${c}" ${state.preferences.interests.includes(c)?'checked':''}> ${c==='Home'?'Home & living':c}</label>`).join('')}</fieldset><p>Lists, favorites and outfits are saved in this browser. Preferences are saved in this browser too. No sign-in or cross-device sync is active.</p><button id="save-prefs" class="dark-btn">Save preferences</button><button id="clear-data" class="outline">Clear my data</button>`);$('#priority').value=state.preferences.priority;$('#save-prefs').onclick=()=>{state.preferences={priority:$('#priority').value,interests:[...document.querySelectorAll('.interest:checked')].map(x=>x.value)};$('#sort').value=state.preferences.priority;save();render();$('#dialog').close();toast('Preferences saved in this browser')};$('#clear-data').onclick=()=>{if(confirm('Clear preferences, lists, favorites, collections and outfits in this browser?')){localStorage.removeItem(key);location.reload()}}}
function help(){dialog('How can we help?',`<p>Goodfind is an early preview. Products and orders are not connected, so purchases and order issues remain with the retailer you bought from.</p><p>A support address hasn’t been configured yet, so feedback cannot be submitted through this preview.</p><p><strong>Need help with an order?</strong> Contact the retailer directly using your order confirmation.</p><p>Questions about this preview? Share them with the person who sent it to you.</p>`)}
function submitSearch(value,source){const text=GoodfindListSearch.clean(value);const recipient=GoodfindGifts.recipientFor(text);if(recipient&&!$('#gifts').hidden){renderGifts(recipient);$('#gift-title').focus({preventScroll:true});$('#gifts').scrollIntoView({block:'start'});return;}query=text;searchSource=source;resetBrowseLimit();showBrowseFilters(false);$('#query').value=query;$('#query-suggestion').hidden=true;category='All';$('#store-filter').value='all';$('#sort').value='recommended';document.querySelectorAll('#filters button').forEach(b=>b.classList.toggle('active',b.dataset.category==='All'));renderProducts();const results=$('#results-label');results.scrollIntoView({block:'center'});results.focus({preventScroll:true});}
$('#search-form').onsubmit=e=>{e.preventDefault();submitSearch($('#query').value,'catalog');};
function searchListItem(item){if(!item)return;if($('#list-dialog').open)$('#list-dialog').close();submitSearch(item.text,'list');}
document.querySelectorAll('[data-query]').forEach(b=>b.onclick=()=>{$('#query').value=b.dataset.query;$('#search-form').requestSubmit()});$('#filters').onclick=e=>{let b=e.target.closest('[data-category]');if(!b)return;category=b.dataset.category;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('active',x===b));resetBrowseLimit();renderProducts()};$('#sort').onchange=()=>{resetBrowseLimit();renderProducts()};$('#list-form').onsubmit=e=>{e.preventDefault();const lines=$('#list-input').value.split(/\n/).map(x=>x.trim()).filter(Boolean).slice(0,30);if(!lines.length){toast('Add at least one item first.');return}lines.forEach(text=>state.list.push({id:newId(),text:text.slice(0,120),done:false}));$('#list-input').value='';$('#list-suggestion').hidden=true;save();renderList();toast('Added to your list')};$('#list-search').onclick=()=>{const item=state.list.find(x=>!x.done);if(!item){toast('Add an unchecked item first.');return}searchListItem(item)};$('#create-collection').onclick=()=>{const name=prompt('Name your collection:')?.trim();if(!name)return;if(name.length>60){toast('Use a name under 60 characters.');return}const c={id:newId(),name,items:[]};state.collections.push(c);collection=c.id;save();renderSaved()};$('#rename-collection').onclick=()=>{const c=state.collections.find(x=>x.id===collection),name=prompt('Rename collection:',c.name)?.trim();if(name&&name.length<=60){c.name=name;save();renderSaved()}};$('#delete-collection').onclick=()=>{const c=state.collections.find(x=>x.id===collection);if(confirm(`Delete “${c.name}”? Your favorites will stay saved.`)){state.collections=state.collections.filter(x=>x.id!==collection);collection='all';save();renderSaved()}};$('#add-outfit').onclick=()=>{let id=$('#outfit-select').value;if(id&&!state.outfit.includes(id)){state.outfit.push(id);save();renderOutfit()}};$('#save-outfit').onclick=()=>{if(!state.outfit.length){toast('Add a piece to your look first.');return}dialog('Save your look',`<p>Save these pieces together in your collections on this device.</p><label for="look-name">Collection name</label><input id="look-name" type="text" maxlength="60" placeholder="e.g. Night out"><button id="confirm-look" class="dark-btn">Save look</button><p id="look-error" role="alert"></p>`);$('#confirm-look').onclick=()=>{const name=$('#look-name').value.trim();if(!name){$('#look-error').textContent='Enter a collection name.';return}state.outfit.forEach(id=>{if(!state.favorites.includes(id))state.favorites.push(id)});const c={id:newId(),name,items:[...state.outfit]};state.collections.push(c);collection=c.id;save();render();$('#dialog').close();toast('Look saved to collections')}};
document.addEventListener('click',e=>{const el=e.target.closest('button');if(!el)return;if(el.dataset.file){const id=el.dataset.file;if(!state.collections.length){toast('Create a collection in Saved first.');return}dialog('Add to collection',`<label for="file-select">Choose a collection</label><select id="file-select">${state.collections.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><button id="file-save" class="dark-btn">Save to collection</button>`);$('#file-save').onclick=()=>{const c=state.collections.find(x=>x.id===$('#file-select').value);if(!c.items.includes(id))c.items.push(id);if(!state.favorites.includes(id))state.favorites.push(id);save();render();$('#dialog').close();toast('Added to collection')}}if(el.dataset.compare){const id=el.dataset.compare;if(compareIds.has(id))compareIds.delete(id);else if(compareIds.size<3)compareIds.add(id);else toast('Choose up to three items to compare');render()}if(el.dataset.fav)toggleFav(el.dataset.fav);if(el.dataset.collection){collection=el.dataset.collection;renderSaved()}if(el.dataset.removeList){state.list=state.list.filter(x=>x.id!==el.dataset.removeList);save();renderList()}if(el.dataset.listSearch){searchListItem(state.list.find(x=>x.id===el.dataset.listSearch))}if(el.dataset.amazonSearch){let x=state.list.find(x=>x.id===el.dataset.amazonSearch);window.open('https://www.amazon.com/s?k='+encodeURIComponent(x.text),'_blank','noopener,noreferrer')}if(el.dataset.removeOutfit){state.outfit=state.outfit.filter(x=>x!==el.dataset.removeOutfit);save();renderOutfit()}if(el.dataset.addOutfit){if(!state.outfit.includes(el.dataset.addOutfit)){state.outfit.push(el.dataset.addOutfit);save();renderOutfit()}toast('Added to your outfit board')}});document.addEventListener('change',e=>{if(e.target.dataset.check){let x=state.list.find(x=>x.id===e.target.dataset.check);if(x){x.done=e.target.checked;save();renderList()}}});$('#pref-open').onclick=preferences;$('#privacy-open').onclick=preferences;$('#help-open').onclick=help;$('#bottom-help').onclick=help;$('#dialog-close').onclick=()=>$('#dialog').close();$('#about-demo').onclick=()=>dialog('About this preview','<p>Browse real retailer finds alongside clearly marked sample products. Sample figures are illustrative; retailer prices and stock are on the seller page.</p><p>Your list, favorites, collections, outfit and preferences are saved in this browser. When inline shopping is enabled, only the selected list item text is sent for web search. Prices and stock are verified on the seller’s site.</p><p>Accounts, syncing, orders, checkout, loyalty cards, affiliate tracking and cross-platform reviews are not connected yet.</p>');$('#sort').value=state.preferences.priority;$('#store-filter').innerHTML+=[...new Set(products.map(p=>p.store).filter(Boolean))].sort().map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');$('#store-filter').onchange=()=>{resetBrowseLimit();renderProducts()};$('#saved-view').onchange=renderSaved;$('#compare-selected').onclick=()=>{const selected=products.filter(p=>compareIds.has(p.id));if(selected.length<2){toast('Choose two or three items to compare');return}dialog('Compare finds',`<p>Sample figures are illustrative. See the seller for current price, delivery and stock on retailer finds.</p><div class="compare-grid">${selected.map(p=>`<div><strong>${esc(p.title)}</strong><p>${esc(p.store||'Sample store')} · ${esc(priceLabel(p))}</p><p>${esc(p.detail)}</p><p>Delivery: ${p.sample?(p.delivery?p.delivery+' sample days':'unknown'):'See seller'}</p></div>`).join('')}</div>`)};

$('#load-sara').onclick=()=>{if(!confirm('Add Sara’s five example items to your current list and apply her sample preferences? Your existing items will stay.'))return;const entries=['Cropped fitted leather jacket size small','Grace & Stella energizing eye pads','Black cotton fitted top size small','Set of black warm boot socks','Black platform pumps size 7'];for(const text of entries){if(!state.list.some(x=>x.text.toLowerCase()===text.toLowerCase()))state.list.push({id:newId(),text,done:false})}state.preferences={...state.preferences,interests:['Fashion','Beauty','Accessories'],sampleProfile:{name:'Sara',clothingSize:'S',shoeSize:'7',occasions:['going out','cocktail wear'],interests:['cosmetics','trendy'],materials:['cotton','modal','leather','rayon','faux leather'],ingredientPreference:'non-toxic: criteria not specified'}};save();render();toast('Sara’s example is ready')};

// Shopping lists are stored locally until user accounts are connected.
const listCard=$('#list-card'),listParent=listCard.parentNode,listNext=listCard.nextSibling;
$('#expand-list').onclick=()=>{const d=$('#list-dialog');$('#list-dialog-content').appendChild(listCard);$('#expand-list').hidden=true;d.showModal()};
$('#list-dialog-close').onclick=()=>$('#list-dialog').close();
$('#list-dialog').addEventListener('close',()=>{listParent.insertBefore(listCard,listNext);$('#expand-list').hidden=false});
$('#save-list').onclick=()=>{if(!state.list.length){toast('Add items before saving your list');return}let name=prompt('Name this shopping list:')?.trim().slice(0,60);if(!name)return;state.savedLists??=[];state.savedLists.push({id:newId(),name,items:state.list.map(x=>({...x}))});save();renderList();toast('List saved on this device')};
$('#load-list').onclick=()=>{const l=(state.savedLists||[]).find(x=>x.id===$('#saved-lists').value);if(!l){toast('Choose a saved list first');return}if(state.list.length&&!confirm('Replace the current list with this saved list? Save your current list first if you want to keep it.'))return;state.list=l.items.map(x=>({...x}));save();renderList();toast('List opened')};
$('#delete-list').onclick=()=>{const id=$('#saved-lists').value;if(!id){toast('Choose a saved list first');return}if(confirm('Delete this saved list?')){state.savedLists=state.savedLists.filter(x=>x.id!==id);save();renderList();toast('Saved list deleted')}};
function revealOutfitBoard(){
  if(location.hash!=='#outfits')return;
  const board=$('#outfits');
  if(!board)return;
  board.open=true;
  if(typeof board.scrollIntoView==='function')board.scrollIntoView({block:'start'});
}
revealOutfitBoard();
if(typeof window.addEventListener==='function')window.addEventListener('hashchange',revealOutfitBoard);
$('#preview-outfit').onclick=()=>{const items=state.outfit.map(id=>products.find(p=>p.id===id)).filter(Boolean);if(!items.length){toast('Add a piece to preview your look');return}dialog('Your look',`<p>Items shown together for inspiration. Any sample items are illustrative.</p><div class="look-preview">${items.map(p=>`<figure><img src="${esc(p.img)}" alt="${esc(p.title)}" loading="lazy"><figcaption>${esc(p.title)}</figcaption></figure>`).join('')}</div>`)};
let currentWebResults=[];
let recentDiscoveries=[];
function discoveredLink(p){return `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${new URL(p.link).hostname==='www.google.com'?'View on Google Shopping':'View at retailer'}</a>`;}
function renderRecentDiscoveries(){
  $('#recent-discoveries').hidden=Boolean(query)||category!=='All'||$('#store-filter').value!=='all'||!recentDiscoveries.length;
}
async function loadRecentDiscoveries(){
  try{
    const res=await fetch('/api/discovered');
    if(!res.ok)return;
    const {results}=await res.json();
    if(!Array.isArray(results))return;
    recentDiscoveries=results.slice(0,6).map(GoodfindWeb.normalize).filter(p=>p?.link);
    $('#recent-discovery-grid').innerHTML=recentDiscoveries.map(p=>`<article class="product discovery-link-card"><p class="category">${esc(p.store)} · SAVED FIND</p><h4>${esc(p.title)}</h4>${discoveredLink(p)}</article>`).join('');
    renderRecentDiscoveries();
  }catch{}
}
function webCard(p,i,savedView=false){p=GoodfindWeb.normalize(p);if(!p)return '';const selected=(state.webFavorites||[]).some(x=>x.id===p.id);
  if(p.catalog&&p.link)return `<article class="product discovery-link-card"><button class="heart ${selected?'on':''}" data-web-index="${i}" data-web-saved="${savedView?'yes':'no'}" aria-label="${selected?'Remove':'Save'} ${esc(p.title)}" aria-pressed="${selected}">${selected?'♥':'♡'}</button><p class="category">${esc(p.store)} · SAVED FIND</p><h4>${esc(p.title)}</h4><p>See seller for price and stock.</p>${discoveredLink(p)}</article>`;
  return `<article class="product"><div class="image">${p.image?`<img src="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<button class="heart ${selected?'on':''}" data-web-index="${i}" data-web-saved="${savedView?'yes':'no'}" aria-label="${selected?'Remove':'Save'} ${esc(p.title)}" aria-pressed="${selected}">${selected?'♥':'♡'}</button></div><p class="category">${esc(p.store||'Retailer')} · WEB</p><h3>${esc(p.title)}</h3><p>${esc(p.price||'Price unavailable')}</p><p class="detail">${esc(p.delivery||'Delivery details unavailable')}</p>${p.link?`<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">View listing</a>`:'<span class="muted">Retailer link unavailable</span>'}</article>`}
function renderWeb(){const grid=$('#web-grid');if(!grid)return;grid.innerHTML=currentWebResults.map((p,i)=>webCard(p,i)).join('')}
const listWeb=GoodfindListSearch.createFallback({
  async lookup(text,signal,mode){
    const response=await fetch(mode==='list'?'/api/shopping-search':'/api/discovered',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:text}),signal});
    if(response.status===404||response.status===405||response.status===501)throw new Error('not-connected');
    if(response.status===429)throw new Error('limit');
    if(!response.ok)throw new Error('Search unavailable');
    const body=await response.json();
    if(!Array.isArray(body.results))throw new Error('Unexpected response');
    const results=body.results.slice(0,30).map(GoodfindWeb.normalize).filter(p=>p?.link);
    return [...new Map(results.map(p=>[p.id,p])).values()].slice(0,12);
  },
  render(status,rows,text,mode){
    currentWebResults=rows;
    const panel=$('#list-web');
    panel.hidden=status==='idle';
    $('#list-web-retry').hidden=status!=='unavailable';
    const cached=rows[0]?.catalog===true||mode==='catalog';
    $('#list-web-title').textContent=text?`${cached?'Saved finds':'Google Shopping'}: “${text}”`:'Shopping results';
    if(status==='results'&&mode==='list'&&!cached)loadRecentDiscoveries();
    $('#list-web-status').textContent=({
      loading:mode==='list'?'Checking saved finds, then Google Shopping if needed…':'Checking saved finds…',
      results:cached?`${rows.length} previously found ${rows.length===1?'product':'products'}. No live search needed. Check the listing for current price and stock.`:`${rows.length} web ${rows.length===1?'result':'results'}. Check the seller for the latest price and availability.`,
      empty:mode==='catalog'?'No catalog or saved finds match this search. Try a different phrase or open Google Shopping.':'No products were returned for this item. Try a different phrase or open Google Shopping.',
      unavailable:'No Goodfind matches. Inline web results are unavailable right now. You can still open Google Shopping below.',
      limit:'Goodfind’s web search limit has been reached. You can still open Google Shopping below.',
      'not-connected':'No Goodfind matches. Inline Google Shopping isn’t connected yet. You can still open Google Shopping below.',
      idle:''
    })[status];
    renderWeb();
  }
});
$('#list-web-retry').onclick=()=>listWeb.retry();
const giftTerms=GoodfindGifts.terms(products);
function suggestions(isList){
  const starter=GoodfindListSearch.starter;
  return [...GoodfindGifts.recipientTerms,...(isList?[...starter,...giftTerms]:[...giftTerms,...starter]),
    ...(isList?state.list.map(x=>x.text):[]),...products.map(p=>p.title)];
}
GoodfindListSearch.attach($('#list-input'),$('#list-suggestion'),()=>suggestions(true));
GoodfindListSearch.attach($('#query'),$('#query-suggestion'),()=>suggestions(false));
let giftRows=[], giftLimit=previewCount, giftRecipient='all';
function giftCard({product:p,name,note}){
  const url=esc(GoodfindCatalog.itemUrl(p.id)+'&from=gift&recipient='+encodeURIComponent(giftRecipient));
  return `<article class="gift-card"><a class="gift-image" href="${url}" aria-label="View ${esc(p.title)}"><img src="${esc(p.img)}" alt="${esc(p.photoAlt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a><div class="gift-copy"><h3>${esc(name)}</h3><p>${esc(note)}</p><p class="gift-store">${esc(p.store)} · Retailer</p><a href="${url}">${esc(p.title)}</a></div></article>`;
}
function updateGiftCount(){
  const shown=Math.min(giftLimit,giftRows.length);
  const label=`Showing ${shown} of ${giftRows.length} gift ideas`;
  $('#gift-count').textContent=label;
  $('#gift-status').textContent=label;
  $('#gift-more').hidden=shown>=giftRows.length;
}
function renderGifts(recipient='all',limit=previewCount){
  giftRecipient=recipient;
  giftRows=GoodfindGifts.picks(products,recipient);
  giftLimit=limit;
  $('#gift-filters').querySelectorAll('[data-gift-recipient]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.giftRecipient===recipient));
  });
  $('#gift-grid').innerHTML=giftRows.slice(0,giftLimit).map(giftCard).join('');
  $('#gift-terms').innerHTML='<strong>Try a search:</strong>'+giftRows.slice(0,6).map(({term})=>`<button type="button" data-gift-query="${esc(term)}">${esc(term)}</button>`).join('');
  updateGiftCount();
  $('#gifts').hidden=!giftRows.length&&recipient==='all';
}
$('#gift-load-more').onclick=()=>{
  const next=giftRows.slice(giftLimit,giftLimit+previewCount);
  if(!next.length)return;
  const grid=$('#gift-grid'), before=grid.children.length;
  grid.insertAdjacentHTML('beforeend',next.map(giftCard).join(''));
  giftLimit+=next.length;
  updateGiftCount();
  grid.children[before]?.querySelector('a')?.focus();
};
$('#gift-grid').addEventListener('click',event=>{
  const link=event.target.closest('a[href^="/item.html?"]');
  if(link){
    const url=new URL(link.href);
    url.searchParams.set('shown',giftLimit);
    link.href=url.pathname+url.search;
  }
});
$('#gift-filters').addEventListener('click',event=>{
  const button=event.target.closest('button[data-gift-recipient]');
  if(button)renderGifts(button.dataset.giftRecipient);
});
$('#gift-terms').addEventListener('click',event=>{
  const button=event.target.closest('button[data-gift-query]');
  if(button)submitSearch(button.dataset.giftQuery,'catalog');
});
const giftReturnParams=new URLSearchParams(location.search);
const giftReturn=giftReturnParams.get('recipient'), giftReturnLimit=Number(giftReturnParams.get('shown'));
renderGifts(location.hash==='#gifts'&&['men','women'].includes(giftReturn)?giftReturn:'all',location.hash==='#gifts'&&Number.isSafeInteger(giftReturnLimit)?Math.max(previewCount,Math.min(products.length,giftReturnLimit)):previewCount);
render();
if(location.hash==='#gifts'&&!$('#gifts').hidden){
  requestAnimationFrame(()=>{if(location.hash==='#gifts')$('#gifts').scrollIntoView({block:'start',behavior:'instant'});});
}
loadRecentDiscoveries();

document.addEventListener('click',e=>{const b=e.target.closest('[data-web-index]');if(!b)return;const index=Number(b.dataset.webIndex);const source=b.dataset.webSaved==='yes'?(state.webFavorites||[]):currentWebResults;const item=source[index];if(!item)return;state.webFavorites??=[];const found=state.webFavorites.some(p=>p.id===item.id);state.webFavorites=found?state.webFavorites.filter(p=>p.id!==item.id):[...state.webFavorites,item];save();renderWeb();renderSaved();toast(found?'Removed from favorites':'Saved to favorites')});


// Store a local-only snapshot when leaving for an item so the return link can restore the browse filters.
const browseReturnKey='goodfind-closer-return';
document.addEventListener('click',event=>{
  if(!event.target.closest('#products a[href^="/item.html?"]'))return;
  try{sessionStorage.setItem(browseReturnKey,JSON.stringify({query,category,searchSource,browseLimit,store:$('#store-filter').value,sort:$('#sort').value}));}catch{}
});
function restoreBrowse(){
  try{
    if(new URLSearchParams(location.search).get('resume')!=='closer'&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
    const previous=JSON.parse(sessionStorage.getItem(browseReturnKey)||'null');
    if(!previous)return;
    if(Number.isSafeInteger(previous.browseLimit))browseLimit=Math.max(previewCount,Math.min(products.length,previous.browseLimit));
    query=typeof previous.query==='string'?previous.query:'';
    searchSource=previous.searchSource==='list'?'list':'catalog';
    $('#query').value=query;
    const buttons=[...document.querySelectorAll('#filters [data-category]')];
    category=buttons.some(b=>b.dataset.category===previous.category)?previous.category:'All';
    buttons.forEach(b=>b.classList.toggle('active',b.dataset.category===category));
    for(const [id,value] of [['#store-filter',previous.store],['#sort',previous.sort]]){
      const target=$(id);
      if([...target.options].some(o=>o.value===value))target.value=value;
    }
    renderProducts();
  }catch{}
}
restoreBrowse();
window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  try{
    const latest=JSON.parse(localStorage.getItem(key)||'null');
    if(latest&&Array.isArray(latest.favorites)){state.favorites=latest.favorites;if(Array.isArray(latest.collections))state.collections=latest.collections;}
    renderSaved();renderProducts();
  }catch{}
});
