// The Sites edge authenticates the session and supplies the site-scoped owner header.
const shoppingByteLimit = 192 * 1024;
const accountHeaders = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'};
function accountJson(value, status=200) {
  return Response.json(value, {status, headers:accountHeaders});
}
const shopperId = request => request.headers.get('oai-authenticated-user-id');
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const shortText = (value, max) => typeof value === 'string' && value.length <= max;
const shopId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,140}$/.test(value);
const shopArray = (value, max, check) => Array.isArray(value) && value.length <= max && value.every(check);
const shopFields = (value, rules) => isRecord(value) && Object.keys(value).every(k=>Object.hasOwn(rules,k) && rules[k](value[k]));
const idList = value => shopArray(value,1000,shopId);
const lineItem = v => isRecord(v) && shopId(v.id) && shortText(v.text,120) && typeof v.done==='boolean' && Object.keys(v).length===3;
const listItems = v => shopArray(v,1000,lineItem);
const namedGroup = (v, check) => isRecord(v) && shopId(v.id) && shortText(v.name,60) && check(v.items) && Object.keys(v).length===3;
const textList = v => shopArray(v,32,x=>shortText(x,100));
const webUrl = v => v==='' || (shortText(v,4096) && URL.canParse(v) && ['http:','https:'].includes(new URL(v).protocol));
const webFind = v => isRecord(v) && typeof v.title==='string' && typeof v.id==='string' && shopFields(v,{
  id:x=>shortText(x,12500),title:x=>shortText(x,300),store:x=>shortText(x,150),price:x=>shortText(x,100),
  delivery:x=>shortText(x,300),link:webUrl,image:webUrl,catalog:x=>typeof x==='boolean'
});
const preferenceRules = {
  priority:x=>['recommended','price','delivery','rating'].includes(x), interests:textList,
  sampleProfile:x=>shopFields(x,{name:s=>shortText(s,80),clothingSize:s=>shortText(s,20),shoeSize:s=>shortText(s,20),
    occasions:textList,interests:textList,materials:textList,ingredientPreference:s=>shortText(s,120)})
};
export function validShoppingState(value) {
  return shopFields(value,{favorites:idList,outfit:idList,list:listItems,collections:v=>shopArray(v,250,x=>namedGroup(x,idList)),
    savedLists:v=>shopArray(v,250,x=>namedGroup(x,listItems)),webFavorites:v=>shopArray(v,500,webFind),
    preferences:v=>shopFields(v,preferenceRules)});
}
async function accountBody(request) {
  if(Number(request.headers.get('Content-Length'))>shoppingByteLimit) throw new RangeError();
  const reader=request.body?.getReader();
  if(!reader) throw new SyntaxError();
  const chunks=[]; let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>shoppingByteLimit){await reader.cancel();throw new RangeError();}
    chunks.push(value);
  }
  return JSON.parse(await new Blob(chunks).text());
}
export async function lookScopeFor(owner) {
  if(!owner)return null;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('goodfind:local-looks:'+owner));
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export async function openShopperAccount(db, owner) {
  const select=db.prepare('SELECT revision, shopping_state FROM shopper_accounts WHERE owner_id = ?').bind(owner);
  let row=await select.first();
  if(!row){
    await db.prepare('INSERT INTO shopper_accounts(owner_id, revision) VALUES (?, ?) ON CONFLICT(owner_id) DO NOTHING').bind(owner,crypto.randomUUID()).run();
    row=await select.first();
  }
  return {lookScope:await lookScopeFor(owner),revision:row.revision,state:JSON.parse(row.shopping_state)};
}
export async function handleShopperAccount(request, env) {
  const owner=shopperId(request);
  if(!owner)return accountJson({error:'Sign in to open your account.'},401);
  try {
    if(request.method==='GET') return accountJson(await openShopperAccount(env.DB,owner));
    if(request.method!=='PUT')return accountJson({error:'Method unavailable.'},405);
    if(request.headers.get('Origin')!==new URL(request.url).origin)return accountJson({error:'Same-origin request required.'},403);
    if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return accountJson({error:'JSON required.'},415);
    const previous=request.headers.get('If-Match');
    if(!previous)return accountJson({error:'Reload your account to get the latest revision.'},428);
    let state;
    try {state=await accountBody(request);} catch(e){return accountJson({error:'Invalid or oversized shopping data.'},e instanceof RangeError?413:400);}
    if(!validShoppingState(state))return accountJson({error:'Unsupported shopping data.'},422);
    const revision=crypto.randomUUID();
    const result=await env.DB.prepare('UPDATE shopper_accounts SET shopping_state = ?, revision = ?, updated_at = unixepoch() WHERE owner_id = ? AND revision = ?')
      .bind(JSON.stringify(state),revision,owner,previous).run();
    if(!result.meta.changes)return accountJson({error:'Your session or saved data changed. Reload before saving.'},409);
    return accountJson({revision});
  }catch{return accountJson({error:'Your account is temporarily unavailable.'},503);}
}
