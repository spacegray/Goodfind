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
function stableListingUrl(record){
  const safe=https(record?.product_link)||https(record?.link);
  if(!safe)return '';
  const u=new URL(safe);
  const domain=u.hostname.toLowerCase().replace(/^www\./,'');
  if(u.port)return '';
  if(domain==='google.com'){
    const id=u.pathname.match(/^\/shopping\/product\/(\d{5,25})\/?$/)?.[1];
    const composite=u.searchParams.get('prds')||'';
    const hasProductRoute=['/search','/shopping'].includes(u.pathname)&&composite.length<1600;
    const embedded=hasProductRoute?composite.match(/(?:^|,)catalogid:([1-9]\d{4,24})(?:,|$)/)?.[1]:'';
    const declared=String(record.product_id||'');
    const providerId=hasProductRoute&&composite&&/^[1-9]\d{4,24}$/.test(declared)?declared:'';
    const catalogId=id||embedded||providerId;
    return catalogId?'https://www.google.com/shopping/product/'+catalogId:'';
  }
  const path=u.pathname.replace(/\/$/,'');
  if(!retailPaths.get(domain)?.test(path))return '';
  return 'https://'+u.hostname.toLowerCase()+path;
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
    const link=stableListingUrl(row),title=reusableText(row?.title,180),store=reusableText(row?.source,80);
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
const catalogSkip=new Set(['a','an','the','for','with','and','or','of','in','my','me','find','please','show','looking','pair','size','everyday']);
const catalogAliases={trainers:'sneaker',trousers:'pant',trouser:'pant',sunnies:'sunglass',purses:'bag'};
const catalogWords=text=>[...new Set((String(text).normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu,'').match(/[\p{L}\p{N}]+/gu)||[]).filter(x=>!catalogSkip.has(x)).map(x=>Object.hasOwn(catalogAliases,x)?catalogAliases[x]:(x.length>3&&x.endsWith('s')&&!x.endsWith('ss')?x.slice(0,-1):x)))];
export function matchDiscovered(rows,query){
  const requested=catalogWords(query);
  if(!requested.length||requested.length>20)return [];
  return rows.map(p=>{
    const title=catalogWords(p.title),store=catalogWords(p.store);
    const points=requested.map(word=>title.includes(word)?3:store.includes(word)?1:0);
    return {p,score:points.includes(0)?0:points.reduce((a,b)=>a+b,0)};
  }).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score||b.p.last_seen-a.p.last_seen).slice(0,12).map(({p})=>p);
}
export async function readDiscovered(db,{query='',recent=false,now=Date.now()}={}){
  if(!db)return [];
  const q=db.prepare(recent
    ?"SELECT title,store,link,last_seen FROM discovered_products WHERE last_seen>=?1 ORDER BY last_seen DESC,link LIMIT 6"
    :"SELECT title,store,link,last_seen FROM discovered_products WHERE last_seen>=?1 ORDER BY last_seen DESC,link LIMIT 2500");
  const {results=[]}=await q.bind(now-catalogMaxAge).all();
  const selected=recent?results:matchDiscovered(results,query);
  return selected.map(({title,store,link})=>({title,store,link,catalog:true}));
}
export async function handleDiscovered(request,env){
  if(request.method==='GET'){
    try{return reply(200,{source:'catalog',results:await readDiscovered(env.DB,{recent:true})});}
    catch{return reply(503,{error:'Saved finds are unavailable'});}
  }
  return handleShoppingSearch(request,env,{catalogOnly:true});
}
