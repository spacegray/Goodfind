const fs = require('node:fs');
const data = require('../catalog/retailer-edit.json');
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const motifs = {
  Fashion:'<path d="M9 13l10-5 3 6h4l3-6 10 5 4 10-8 4-3-6v19H16V21l-3 6-8-4z"/>',
  Accessories:'<circle cx="18" cy="27" r="10"/><circle cx="31" cy="20" r="10"/><path d="M33 5v6m-3-3h6"/>',
  Beauty:'<rect x="15" y="19" width="18" height="23" rx="4"/><path d="M20 19v-8h8v8m-4-8V7h11M20 31h8"/>',
  Home:'<path d="M11 27h26l-6-16H17zM24 27v12m-8 2h16M39 7v7m-3.5-3.5h7"/>',
};
const checked = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(data.checked+'T00:00:00Z'));
const section = `<section class="wrap retailer-edit" id="retailer-edit" data-page-stop aria-labelledby="retailer-edit-title">
  <div class="retailer-edit-header"><div><p class="eyebrow">THE GOOD EDIT · SHOPPABLE PICKS</p><h2 id="retailer-edit-title">Good things to <em>discover.</em></h2></div><p>Real products, handpicked across shops. See each seller for today’s price, stock and sizes.</p></div>
  <div class="retailer-groups">
  ${data.groups.map(group=>`<section class="retailer-group" data-category="${escape(group.category.toLowerCase())}" aria-label="${escape(group.category)}">
    <div class="retailer-group-heading"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${motifs[group.category]}</svg><div><p>${escape(group.category)}</p><h3>${escape(group.label)}</h3></div></div>
    <ul>${group.items.filter(item=>!item.gridOnly).map(({id,title,store,note,photo,photoAlt})=>`<li><a href="/item.html?id=${escape(encodeURIComponent(id))}&amp;from=edit" aria-label="View details for ${escape(title)} at ${escape(store)}"><span class="retailer-photo" data-photo-state="${photo?'pending':'missing'}"><span class="retailer-photo-fallback" aria-hidden="true">Photo at seller</span>${photo?`<img src="${escape(photo)}" alt="${escape(photoAlt)}" loading="lazy" decoding="async" width="96" height="96" referrerpolicy="no-referrer">`:''}</span><span class="retailer-item-copy"><strong>${escape(title)}</strong><span>${escape(note)}</span><small>${escape(store)}</small></span></a></li>`).join('')}</ul>
  </section>`).join('')}
  </div>
  <p class="retailer-edit-footnote">Catalog updated <time datetime="${escape(data.checked)}">${escape(checked)}</time>. This is a curated collection, not a live feed. Photos are hosted by the sellers.</p>
</section>`;
const path = 'dist/index.html';
const page = fs.readFileSync(path,'utf8');
const markers = /<!-- RETAILER EDIT START -->[\s\S]*?<!-- RETAILER EDIT END -->/;
if (!markers.test(page)) throw new Error('Retailer edit insertion point is missing');
const updated = page.replace(markers,()=>`<!-- RETAILER EDIT START -->\n${section}\n<!-- RETAILER EDIT END -->`);
if(process.argv.includes('--check')) {
  if(page !== updated) throw new Error('Run node scripts/build-retailer-edit.cjs to sync the catalog');
} else fs.writeFileSync(path,updated);

const productRows = [];
for(let i=0;i<Math.max(...data.groups.map(group=>group.items.length));i++){
  for(const group of data.groups){
    if(!group.items[i])continue;
    const {id,title,store,note,url,photo,photoLarge,photoAlt,keywords,description,spec,checked}=group.items[i];
    productRows.push({
  id,title,category:group.category,store,detail:note,link:url,img:photo,photoLarge,photoAlt,tags:keywords.split(/\s+/),
  description,spec,checked:checked??data.checked,sample:false,price:null,delivery:null,rating:null,badge:'Retailer find',
    });
  }
}
const assets = 'dist/retailer-products.js';
const generated = 'globalThis.GoodfindRetailerProducts = ' + '[\n' + productRows.map(product=>JSON.stringify(product)).join(',\n') + '\n]' + ';\n';
if(process.argv.includes('--check')){
  if(fs.readFileSync(assets,'utf8')!==generated) throw new Error('Retailer product data needs to be rebuilt');
}else fs.writeFileSync(assets,generated);
