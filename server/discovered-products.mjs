import '../dist/product-search.js';
import '../dist/web-favorites.js';
import {reply,str,https,handleShoppingSearch} from './shopping-search.mjs';
const catalogMaxAge=30*24*60*60*1000;
const catalogMaxRows=2500;
const retailPaths=new Map([
  ['target.com',/^\/p\/.+\/\-\/A-[0-9]+$/i],
  ['walmart.com',/^\/ip\/(?:[^/]+\/)?[0-9]+$/i],
  ['nordstrom.com',/^\/s\/(?:[^/]+\/)?[0-9]+$/i],
  ['sephora.com',/^\/product\/[a-z0-9-]+-P[0-9]+$/i],
  ['bestbuy.com',/^\/product\/[a-z0-9-]+\/[a-z0-9-]+$/i],
  ['amazon.com',/^\/(?:[^/]+\/)?dp\/[a-z0-9]{10}$/i],
  ['ulta.com',/^\/p\/[a-z0-9-]+-pimprod[0-9]+$/i],
  ['quince.com',/^\/(?:women|men|home)\/[a-z0-9-]+$/i],
  ['everlane.com',/^\/products\/[a-z0-9-]+$/i],
  ['baggu.com',/^\/products\/[a-z0-9-]+$/i]
]);
function stableListingUrl(record,title,store){
  let google='';
  for(const candidate of [record.product_link,record.link]){
    const safe=https(candidate);
    if(!safe)continue;
    const u=new URL(safe);
    if(u.port)continue;
    const domain=u.hostname.toLowerCase().replace(/^www\./,'');
    const path=u.pathname.replace(/\/$/,'');
    if(retailPaths.get(domain)?.test(path))return u.origin+path;
    if(domain==='google.com' && (path.startsWith('/shopping/product/') || u.searchParams.has('prds')))google=safe;
  }
  return google?globalThis.GoodfindWeb.destination({title,store,link:google})?.href||'':'';
}
const excludedDiscovery=/\b(?:adult toy|sex toy|pornographic|firearm|handgun|pistol|ammunition|cannabis|marijuana|vape|prescription|ssn|social security)\b/i;
function reusableText(input,max){
  const words=str(input,max).replace(/\s+/g,' ');
  if(/[@<>]|https?:|\b\d{3}[- .]\d{3}[- .]\d{4}\b|\b(?:personalized|personalised|custom name|monogrammed)\b/i.test(words))return '';
  return excludedDiscovery.test(words)?'':words;
}
export function catalogListings(records){
  const chosen=new Map();
  for(const row of Array.isArray(records)?records.slice(0,60):[]){
    const title=reusableText(row?.title,180),store=reusableText(row?.source,80);
    const link=title&&store&&stableListingUrl(row,title,store);
    if(link&&title&&store&&!chosen.has(link))chosen.set(link,{link,title,store});
    if(chosen.size===12)break;
  }
  return [...chosen.values()];
}
export async function rememberListings(db,records,now=Date.now()){
  const safe=catalogListings(records);
  if(!safe.length)return 0;
  const keep=db.prepare("INSERT INTO discovered_products (link,title,store,last_seen) VALUES (?1,?2,?3,?4) ON CONFLICT(link) DO UPDATE SET title=excluded.title,store=excluded.store,last_seen=excluded.last_seen WHERE excluded.last_seen>=discovered_products.last_seen");
  const statements=safe.map(p=>keep.bind(p.link,p.title,p.store,now));
  statements.push(db.prepare("DELETE FROM discovered_products WHERE last_seen < ?1").bind(now-catalogMaxAge));
  statements.push(db.prepare("DELETE FROM discovered_products WHERE link IN (SELECT link FROM discovered_products ORDER BY last_seen DESC,link LIMIT -1 OFFSET ?1)").bind(catalogMaxRows));
  await db.batch(statements);
  return safe.length;
}
export function matchDiscovered(rows,query){
  if(!query.trim())return [];
  return globalThis.GoodfindProductSearch(rows,query).slice(0,48);
}
export async function readDiscovered(db,{query='',recent=false,offset=0,now=Date.now()}={}){
  if(!db)return [];
  const q=db.prepare(recent
    ?"SELECT title,store,link,last_seen FROM discovered_products WHERE last_seen>=?1 ORDER BY last_seen DESC,link LIMIT 13 OFFSET ?2"
    :"SELECT title,store,link,last_seen FROM discovered_products WHERE last_seen>=?1 ORDER BY last_seen DESC,link LIMIT 2500");
  const {results=[]}=await q.bind(now-catalogMaxAge,...(recent?[offset]:[])).all();
  const selected=recent?results:matchDiscovered(results,query);
  return selected.map(({title,store,link})=>({title,store,link,catalog:true}));
}
export async function handleDiscovered(request,env){
  if(request.method==='GET'){
    try{
      const offset=Number(new URL(request.url).searchParams.get('offset')||0);
      if(!Number.isInteger(offset)||offset<0||offset>catalogMaxRows)return reply(400,{error:'Invalid page'});
      const rows=await readDiscovered(env.DB,{recent:true,offset});
      return reply(200,{source:'catalog',results:rows.slice(0,12),nextOffset:rows.length>12?offset+12:null});
    }
    catch{return reply(503,{error:'Saved finds are unavailable'});}
  }
  return handleShoppingSearch(request,env,{catalogOnly:true});
}
