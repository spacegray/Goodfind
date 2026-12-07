import {readDiscovered, rememberListings} from './discovered-products.mjs';
// Hosted route. Never include the provider key in client assets, logs, or responses.
export const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const str=(value,len)=>typeof value==='string'?value.trim().slice(0,len):'';
export function https(value){
  if(typeof value!=='string'||value.length>2048)return '';
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}
}
export function normalizeShopping(input){
  if(!Array.isArray(input))return [];
  const cards=new Map();
  for(const record of input.slice(0,60)){
    const title=str(record?.title,280);
    const links=[https(record?.product_link),https(record?.link)].filter(Boolean);
    const link=links.find(value=>!['google.com','www.google.com'].includes(new URL(value).hostname))||links[0];
    if(!title||!link||cards.has(link))continue;
    cards.set(link,{title,link,image:https(record.thumbnail),store:str(record.source,140),price:str(record.price,80),delivery:str(record.delivery,160)});
    if(cards.size>=12)break;
  }
  return [...cards.values()];
}
export async function reserveSearch(db,now=new Date()){
  const day=now.toISOString().slice(0,10),month=day.slice(0,7);
  // Atomic reservation before calling the provider. A failed provider response still uses a reservation.
  const row=await db.prepare(
    "INSERT INTO shopping_budget(month, day, month_used, day_used) VALUES (?1, ?2, 1, 1) ON CONFLICT(month) DO UPDATE SET month_used=month_used+1, day_used=CASE WHEN day=excluded.day THEN day_used+1 ELSE 1 END, day=excluded.day WHERE month_used<200 AND (day<excluded.day OR (day=excluded.day AND day_used<8)) RETURNING month_used"
  ).bind(month,day).first();
  return Boolean(row);
}
export async function handleShoppingSearch(request,env,{fetcher=(url,init)=>globalThis.fetch(url,init),reserve=reserveSearch,readCatalog=readDiscovered,writeCatalog=rememberListings,catalogOnly=false}={}){
  if(request.method!=='POST')return reply(405,{error:'Use POST'});
  const origin=request.headers.get('Origin');
  if((origin&&origin!==new URL(request.url).origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')return reply(403,{error:'Search from Goodfind'});
  if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return reply(415,{error:'Send JSON'});
  let raw='',stage='request';
  try{
    const reader=request.body?.getReader();
    if(!reader)return reply(400,{error:'Enter a shopping query'});
    const decoder=new TextDecoder();
    let size=0;
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>1500){await reader.cancel();return reply(413,{error:'Query too long'});}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    let input;try{input=JSON.parse(raw)?.query;}catch{return reply(400,{error:'Invalid request'});}
    if(typeof input!=='string'||input.length>120)return reply(400,{error:'Enter a short shopping query'});
    const query=input.trim().replace(/\s+/g,' ');
    if(!/[\p{L}\p{N}]/u.test(query))return reply(400,{error:'Enter a shopping query'});
    stage='catalog';
    const reusable=!/[@]|https?:|\b\d{3}[- .]\d{3}[- .]\d{4}\b/i.test(query);
    if(env?.DB&&reusable){
      try{
        const saved=await readCatalog(env.DB,{query});
        if(saved.length)return reply(200,{source:'catalog',results:saved});
      }catch{console.warn('Goodfind saved catalog read failed');}
    }
    if(catalogOnly)return reply(200,{source:'catalog',results:[]});
    if(!env?.SERPAPI_API_KEY||!env?.DB)return reply(501,{error:'Inline shopping is not connected'});
    stage='budget';
    if(!await reserve(env.DB))return reply(429,{error:'Search limit reached'});
    stage='provider';
    const url=new URL('https://serpapi.com/search.json');
    url.search=new URLSearchParams({engine:'google_shopping_light',q:query,gl:'us',hl:'en',api_key:env.SERPAPI_API_KEY}).toString();
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),7000);
    let data;
    try{
      const response=await fetcher(url.href,{signal:controller.signal,redirect:'manual'});
      if(!response.ok){
        console.warn('Goodfind shopping upstream HTTP status',response.status);
        return reply(502,{error:'Shopping provider unavailable'});
      }
      stage='provider-response';
      data=await response.json();
    }finally{clearTimeout(timeout);}
    if(data?.error||(!Array.isArray(data?.shopping_results)&&data?.search_metadata?.status!=='Success'))return reply(502,{error:'Shopping provider unavailable'});
    const results=normalizeShopping(data.shopping_results);
    if(reusable&&results.length){
      try{await writeCatalog(env.DB,data.shopping_results);}
      catch{console.warn('Goodfind saved catalog write failed');}
    }
    return reply(200,{source:'live',results});
  }catch(error){
    // Classify transport failures without recording exception text (it can include the request URL).
    const message=String(error?.message||'');
    const kind=error?.name==='AbortError'?'timeout':/illegal invocation/i.test(message)?'invocation':/unsupported|not a function/i.test(message)?'unsupported':/egress|policy|prohibited|denied|allowlist/i.test(message)?'policy':'failure';
    console.warn('Goodfind shopping error',stage,kind);
    return reply(503,{error:'Inline shopping is unavailable'});
  }
}
