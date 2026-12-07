(function(root){
  'use strict';
  function safeUrl(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
  function normalize(item){if(!item||typeof item!=='object')return null;const title=String(item.title||'').trim().slice(0,300);if(!title)return null;const link=safeUrl(item.link);const image=safeUrl(item.image);const store=String(item.store||'Retailer').slice(0,150);return {title,link,image,store,...(item.catalog===true?{catalog:true}:{}),price:String(item.price||'').slice(0,100),delivery:String(item.delivery||'').slice(0,300),id:'web:'+encodeURIComponent(link||`${store}|${title}`)} }
  function searchQuery(text,department){const q=String(text||'').trim();return department==='women'?`women's ${q}`:department==='men'?`men's ${q}`:q}
  // Verified retailer destinations for Google-only listings already in the shared catalog.
  const retailerPages=new Map([
    ['hydro flask|hydro flask carryout lunch tote','https://www.hydroflask.com/carryout-lunch-tote'],
    ['target|thermos lunch tote bag','https://www.target.com/p/-/A-95097769'],
    ['target|thermos small lunch tote bag','https://www.target.com/p/-/A-95097770'],
    ['at home|at home modern floral insulated lunch tote','https://www.athome.com/pink-modern-floral-insulated-lunch-tote/124412162.html'],
    ["dick's sporting goods|yeti daytrip 9l insulated box",'https://www.dickssportinggoods.com/p/yeti-daytrip-9l-insulated-box-26yetuhydrdytrp9lbmtu/26yetuhydrdytrp9lbmtu'],
    ['walmart|fit & fresh evelyn quilted insulated lunch tote for women, blue floral print, size: 8.5 inch','https://www.walmart.com/ip/18257207945']
  ]);
  function destination({title,store,link}){
    const safe=safeUrl(link);
    if(!safe)return null;
    const url=new URL(safe);
    if(!['www.google.com','google.com'].includes(url.hostname))return {href:safe,label:'View at '+(store||'retailer')};
    const key=[store,title].map(s=>String(s||'').trim().replace(/’/g,"'").toLowerCase()).join('|');
    const direct=retailerPages.get(key);
    if(direct)return {href:direct,label:'View at '+store};
    if(!title)return null;
    const search=new URL('https://www.google.com/search');
    search.searchParams.set('tbm','shop');
    search.searchParams.set('q',[title,store].filter(Boolean).join(' '));
    return {href:search.href,label:'Find this item on Google Shopping'};
  }
  root.GoodfindWeb={normalize,searchQuery,destination};
})(globalThis);
