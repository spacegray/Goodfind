'use strict';
(() => {
  const id=new URLSearchParams(location.search).get('item');
  if(!id)return;
  const product=GoodfindCatalog.products.find(row=>row.id===id);
  if(!GoodfindDiscovery.tryOnUrl(product))return;
  const context=document.getElementById('fitting-listing-context');
  document.getElementById('fitting-listing-name').textContent=product.title;
  document.getElementById('fitting-listing-back').href=GoodfindCatalog.itemUrl(product.id);
  context.hidden=false;
  document.getElementById('listing-overlay').hidden=false;
  const script=document.createElement('script');
  script.type='module';script.src='/listing-overlay.mjs?v=12';
  document.body.append(script);
})();
