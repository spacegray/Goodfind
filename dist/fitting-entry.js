'use strict';
(() => {
  const params=new URLSearchParams(location.search);
  const id=params.get('item');
  const aiID=id==='quince-black-kaia'&&params.get('look')==='skirt-kaia'?'quince-skirt-kaia-look':id;
  const gallery=()=>import('/my-outfits.mjs?v=looks2').then(m=>m.openMyOutfits()).catch(()=>{});
  if(!id){gallery();return;}
  const product=GoodfindCatalog.products.find(row=>row.id===id);
  if(!GoodfindDiscovery.tryOnUrl(product))return;
  document.getElementById('featured-fitting').hidden=true;
  const context=document.getElementById('fitting-listing-context');
  document.getElementById('fitting-listing-name').textContent=product.title;
  document.getElementById('fitting-listing-back').href=GoodfindCatalog.itemUrl(product.id);
  context.hidden=false;
  if(id.startsWith('micas-')&&product.store==='MICAS'){
    context.hidden=true;
    document.querySelector('goodfind-try-on').hidden=true;
    document.getElementById('listing-overlay').hidden=false;
    document.querySelector('[data-my-looks-nav]').href='#my-outfits';
    gallery();
    import('/micas-studio.mjs?v=9').then(({connectMicas})=>{
      connectMicas(document.getElementById('micas-fitting'),id,params.get('look'));
      if(location.hash==='#micas-photo')document.getElementById('micas-photo').scrollIntoView();
      return import('/listing-overlay.mjs?v=micas2');
    }).catch(()=>{document.getElementById('featured-fitting').hidden=false;});
    if(location.hash==='#listing-overlay')document.getElementById('listing-overlay-details').open=true;
    return;
  }
  if(globalThis.GoodfindOverlaySources?.[id]?.cutout){
    context.hidden=true;
    document.querySelector('goodfind-try-on').hidden=true;
    const root=document.getElementById('mens-fitting');
    document.getElementById('listing-overlay').hidden=false;
    document.querySelector('[data-my-looks-nav]').href='#my-outfits';
    gallery();
    import('/mens-fitting.mjs?v=mens-edit10').then(({connectMensFitting})=>{
      connectMensFitting(root,id,params.get('look'));
      if(location.hash==='#mens-photo')document.getElementById('mens-photo').scrollIntoView();
      return import('/listing-overlay.mjs?v=mens-edit2');
    }).catch(()=>{document.getElementById('featured-fitting').hidden=false;});
    if(location.hash==='#listing-overlay')document.getElementById('listing-overlay-details').open=true;
    return;
  }
  if(location.hash==='#my-outfits')gallery();
  if(id==='baggu-fig-crescent-bag'||id==='quince-wine-silk-skirt'||id==='quince-black-kaia'){
    const ai=document.getElementById('ai-fitting');
    import('/ai-fitting-ui.mjs?v=23').then(({connectAiFitting})=>connectAiFitting(ai,aiID)).catch(()=>{});
  }
  document.getElementById('listing-overlay').hidden=false;
  if(location.hash==='#listing-overlay') document.getElementById('listing-overlay-details').open=true;
  const script=document.createElement('script');
  script.type='module';script.src='/listing-overlay.mjs?v=13';
  document.body.append(script);
})();
