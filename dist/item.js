'use strict';
(() => {
  const params=new URLSearchParams(window.location.search);
  const id=params.get('id');
  const product=GoodfindCatalog.products.find(row=>row.id===id);
  const $=sel=>document.querySelector(sel);
  const pair=params.get('pair');
  if(pair && /^[a-z0-9-]+(?:,[a-z0-9-]+){0,11}$/.test(pair) && pair.length<1000){
    const back=$('#item-back');back.href='/?pair='+encodeURIComponent(pair)+'#sample-catalog';back.textContent='Back to pairing ideas';
  }
  if(params.get('from')==='edit'){
    const back=$('#item-back');back.href='/#retailer-edit';back.textContent='Back to Good things to discover';
  }
  if(params.get('from')==='gift'){
    const back=$('#item-back'), recipient=params.get('recipient');
    back.href=['men','women'].includes(recipient)?'/?recipient='+recipient+'#gifts':'/#gifts';
    const shown=Number(params.get('shown'));
    if(Number.isSafeInteger(shown)&&shown>4&&shown<=GoodfindCatalog.products.length){
      const url=new URL(back.href);
      url.searchParams.set('shown',shown);
      back.href=url.pathname+url.search+url.hash;
    }
    back.textContent='Back to Gift ideas';
  }
  if(!product){$('#item-missing').hidden=false;return;}
  const set=(id,value)=>{$('#item-'+id).textContent=value;};
  document.title=product.title+' | Goodfind';
  set('name',product.title);
  set('type',product.sample?'ILLUSTRATIVE SAMPLE':'RETAILER FIND');
  set('summary',product.detail);
  set('about',product.description||'This sample shows how Goodfind organizes a product. Its photo is illustrative, and its details are not a verified retailer offer.');
  set('store',product.store||'Sample store');
  set('category',product.category==='Home'?'Home & living':product.category);
  set('spec',product.spec||product.detail);
  set('price',product.sample?`$${product.price} sample price · ${product.delivery?`${product.delivery} sample delivery days`:'No verified delivery estimate'}`:'See seller for current price, options and stock.');
  set('caption',product.sample?'Illustrative product photo':'Listing photo provided by the seller');
  set('notice',product.sample?'Sample prices, delivery and reviews are not current retailer offers.':'Goodfind does not take orders. Confirm the current product details, shipping and return terms with the seller.');
  const photo=$('#item-photo');
  photo.alt=product.sample?'Illustrative photo for '+product.title:product.photoAlt;
  photo.addEventListener('error',()=>{
    if(photo.getAttribute('src')!==product.img){photo.src=product.img;return;}
    photo.hidden=true;$('#item-photo-fallback').hidden=false;
  });
  photo.src=product.photoLarge||product.img;
  const seller=$('#item-seller');
  if(product.link||product.sample){
    seller.href=product.link||'https://www.google.com/search?tbm=shop&q='+encodeURIComponent(product.title);
    seller.textContent=product.sample?(product.store?'Search '+product.store:'Search Google Shopping'):'View at '+product.store;
    seller.hidden=false;
  }
  const tryOn=GoodfindDiscovery.tryOnUrl(product);
  if(tryOn){
    const link=$('#item-try-on');link.href=tryOn;link.hidden=false;
    if(id==='quince-wine-silk-skirt'||id==='quince-black-kaia'){
      set('try-note','See the AI styling sample. Live try-on is available in the private pilot.');
    }else if(globalThis.GoodfindOverlaySources?.[id]?.cutout){
      set('try-note','See the on-model styling sample or try a retailer cutout on your photo in private 2D.');
    }else if(product.img && globalThis.GoodfindOverlaySources?.[id]?.photoPath===product.img.split('?')[0]){
      set('try-note','Place this exact item on your photo in a private 2D preview.');
    }
    $('#item-try-note').hidden=false;
  }
  const shoppingStorage=globalThis.GoodfindAccount?.storage ?? localStorage;
  const key='goodfind-v1';
  const load=()=>{
    try{const saved=JSON.parse(shoppingStorage.getItem(key)||'null');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};}catch{return {};}
  };
  const button=$('#item-save');
  function renderRecommendations(favorites){
    const visible=GoodfindDiscovery.recommend(GoodfindCatalog.products,product,favorites);
    const panel=$('#item-recommendations');
    panel.hidden=!visible.length;
    $('#item-recommendations-note').textContent=visible.some(row=>row.reason==='favorites')
      ? (globalThis.GoodfindAccount?.signedIn?'Similar finds and a pick inspired by your account favorites.':'Similar finds and a pick inspired by your favorites on this device.')
      : 'Similar finds from the Goodfind catalog.';
    const make=(tag,className,text)=>{
      const node=document.createElement(tag); if(className)node.className=className;
      if(text)node.textContent=text;return node;
    };
    $('#item-recommendations-grid').replaceChildren(...visible.map(({product:p,reason})=>{
      const card=make('li','related-card');
      const link=make('a','related-link');
      link.href=GoodfindCatalog.itemUrl(p.id);
      const picture=make('span','related-photo');
      const image=make('img');
      image.alt=''; image.loading='lazy'; image.decoding='async'; image.referrerPolicy='no-referrer';
      image.addEventListener('error',()=>{image.hidden=true;},{once:true}); image.src=p.img;
      picture.append(image);
      link.append(picture,make('span','related-meta',(p.store||'Sample store')+(p.sample?' · Sample':'')),
        make('strong','related-name',p.title),make('span','related-reason',reason==='favorites'?'Inspired by your favorites':'Similar find'));
      card.append(link);
      return card;
    }));
  }
  function renderFavorite(){
    const current=load();
    const active=Array.isArray(current.favorites)&&current.favorites.includes(product.id);
    button.textContent=active?'Remove from favorites':'Save to favorites';
    button.setAttribute('aria-pressed',String(active));
    renderRecommendations(current.favorites);
  }
  button.addEventListener('click',()=>{
    try{
      const current=load();
      const favorites=Array.isArray(current.favorites)?current.favorites:[];
      const active=favorites.includes(product.id);
      current.favorites=active?favorites.filter(x=>x!==product.id):[...favorites,product.id];
      if(active&&Array.isArray(current.collections))current.collections=current.collections.map(c=>Array.isArray(c?.items)?{...c,items:c.items.filter(x=>x!==product.id)}:c);
      shoppingStorage.setItem(key,JSON.stringify(current));
      renderFavorite();
      set('status',active?'Removed from favorites.':'Added to favorites.');
    }catch{set('status','Could not save. Check browser storage settings.');}
  });
  renderFavorite();
  window.addEventListener('pageshow',renderFavorite);
  $('#item-detail').hidden=false;
})();
