import {approvedPhotoProvider} from './fixtures/photo-provider.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {BAG,SKIRT,KAIA,LOOK,MAX_BODY,handleAiFitting as handleUpload,mensFittingProducts} from '../server/ai-fitting.mjs';
import {guideFittingSteps,showView,connectAiFitting,connectPersonalPhotoForm,fittingDownloadName,setFittingDownload,nextFittingStep} from '../dist/ai-fitting-ui.mjs';
import {lookItems,outfitRecord} from '../dist/my-outfits.mjs';
function handleAiFitting(request,env,options={}) {
  return handleUpload(request,env,{...options,fetcher:approvedPhotoProvider(options.fetcher)});
}
const here='https://goodfind.test';
const photo=new Blob([readFileSync('dist/assets/baggu-fig-ai-reference.jpg')],{type:'image/jpeg'});
const img=Buffer.from(await photo.arrayBuffer()).toString('base64');
const username='owner@example.test';
const signed={'oai-authenticated-user-id':'owner','oai-authenticated-user-email':username};
function setup(){
 const sql=new DatabaseSync(':memory:');
 const DB={prepare(query){let params=[];return {bind(...values){params=values;return this;},async run(){const result=sql.prepare(query).run(...params);return {meta:{changes:Number(result.changes)}};}};}};
 let calls=0;
 const fetcher=async (url,init)=>{
  calls++;
  assert.equal(url,'https://api.openai.com/v1/images/edits');
  assert.equal(init.body.get('model'),'gpt-image-2.6-flare');
  assert.equal(init.body.has('input_fidelity'),false);
  assert.equal(init.body.getAll('image[]').length,2);
  assert.equal(init.body.getAll('image[]')[0].name,'person.jpg');
  assert.equal(init.body.getAll('image[]')[1].name,'product.jpg');
  return Response.json({data:[{b64_json:img}]});
 };
 return {env:{AI_FITTING_ENABLED:'1',AI_FITTING_TEST_EMAILS:username,Goodfind_Fitting_Studio_API:'test',DB},sql,fetcher,calls:()=>calls};
}
function req({headers=signed,origin=here,consent='photo-screen-and-preview-v2',item=BAG,file=photo}={}){
 const body=new FormData();body.set('item',item);if(consent)body.set('consent',consent);body.set('photo',file,'photo.jpg');
 return new Request(here+'/api/ai-fitting',{method:'POST',headers:{Origin:origin,...headers},body});
}
test('sample view swaps real assets, captions and pressed state in both directions',()=>{
 const el={};const cap={};
 const buttons=['edit','original'].map(k=>({dataset:{aiView:k},setAttribute(_,v){this.pressed=v;}}));
 const root={querySelector:s=>s==='[data-ai-image]'?el:cap,querySelectorAll:()=>buttons};
 showView(root,'original');assert.match(el.src,/overlay-sample\.webp$/);assert.match(el.alt,/without the bag/);
 assert.deepEqual(buttons.map(x=>x.pressed),['false','true']);
 showView(root,'edit');assert.match(el.src,/baggu-ai-handheld\.webp$/);assert.match(cap.textContent,/AI-edited/);
 assert.deepEqual(buttons.map(x=>x.pressed),['true','false']);
 assert.ok(readFileSync('dist'+el.src).length>1000);
});
test('unsigned, disabled, cross-origin, consentless and unsupported inputs never reach the provider',async()=>{
 const x=setup();const cfg={reference:photo,fetcher:x.fetcher};
 for(const [request,env,status] of [
  [req({headers:{}}),x.env,403],[req(),{...x.env,AI_FITTING_ENABLED:''},403],
  [req({headers:{...signed,'oai-authenticated-user-email':'other@example.test'}}),x.env,403],
  [req({origin:'https://different.test'}),x.env,403],[req({consent:''}),x.env,400],
  [req({item:'other'}),x.env,400],[req({file:new Blob(['not actually JPEG'],{type:'image/jpeg'})}),x.env,400],
  [req({headers:{...signed,'Content-Length':String(MAX_BODY+1)}}),x.env,413]
 ]) assert.equal((await handleAiFitting(request,env,cfg)).status,status);
 assert.equal(x.calls(),0);
});
test('consented pilot requests return uncached pixels; global daily and monthly caps cannot be exceeded',async()=>{
 const x=setup();
 for(let day=1;day<=13;day++){
  const now=new Date(Date.UTC(2026,11,day));
  const results=await Promise.all(Array.from({length:4},()=>handleAiFitting(req(),x.env,{reference:photo,fetcher:x.fetcher,now})));
  const expected=day<=11?4:day===12?1:0;
  assert.equal(results.filter(r=>r.status===200).length,expected);
  assert.equal(results.filter(r=>r.status===429).length,4-expected);
  results.forEach(r=>assert.match(r.headers.get('Cache-Control'),/no-store/));
 }
 assert.equal(x.calls(),45);
 assert.deepEqual(x.sql.prepare('PRAGMA table_info(ai_fitting_usage)').all().map(c=>c.name),['day','attempts']);
});

test('verification reports matched identity without allowing a generation request',async()=>{
  const x=setup();
  x.env.AI_FITTING_ENABLED='verify';
  const status=await handleAiFitting(new Request(here+'/api/ai-fitting',{headers:signed}),x.env);
  assert.deepEqual(await status.json(),{enabled:false,ownerRecognized:true});
  assert.equal((await handleAiFitting(req(),x.env,{reference:photo,fetcher:x.fetcher})).status,403);
  assert.equal(x.calls(),0);
});

test('only allowlisted garments can use their own fixed reference and prompt',async()=>{
  const x=setup();
  assert.equal((await handleAiFitting(req({item:SKIRT}),x.env,{reference:photo})).status,400);
  x.env.AI_FITTING_SKIRT='1';
  let requested;
  const status=await handleAiFitting(new Request(here+'/api/ai-fitting?item='+SKIRT,{headers:signed}),x.env);
  assert.equal((await status.json()).enabled,true);
  const result=await handleAiFitting(req({item:SKIRT}),x.env,{
    loadReference(path){requested=path;return photo;},
    async fetcher(url,init){
      assert.match(init.body.get('prompt'),/only the subject’s existing lower-body garment/i);
      assert.doesNotMatch(init.body.get('prompt'),/wrist/i);
      return x.fetcher(url,init);
    }
  });
  assert.equal(result.status,200);
  assert.equal(requested,'/assets/quince-ai-reference.jpg');
  assert.equal((await handleAiFitting(req({item:'arbitrary'}),x.env,{reference:photo})).status,400);
  assert.equal(x.calls(),1);
});
test('signed-in state binds to the upload form, not the sign-in paragraph',async()=>{
  const savedFetch=globalThis.fetch, savedAdd=globalThis.addEventListener;
  const signIn={hidden:true};
  let ready=false;
  const choice={addEventListener(){}};
  const form={hidden:true,querySelectorAll:()=>[],querySelector:sel=>sel==='[data-ai-result]'?{querySelector:(name)=>name==='[data-ai-save-look]'?choice:null,querySelectorAll:()=>[choice]}:['[data-ai-photo-fallback]','[data-ai-preview-pieces]'].includes(sel)?null:{},addEventListener(type){ready=type==='submit';}};
  const root={querySelector:sel=>sel==='form.ai-form'?form:sel==='[data-ai-sign-in]'?signIn:null,querySelectorAll:()=>[]};
  try {
    globalThis.fetch=async()=>Response.json({enabled:true});
    globalThis.addEventListener=()=>{};
    await connectAiFitting(root,BAG);
    assert.equal(form.hidden,false);
    assert.equal(signIn.hidden,true);
    assert.equal(ready,true);
  } finally {globalThis.fetch=savedFetch;globalThis.addEventListener=savedAdd;}
});

test('Kaia invokes the exact reference and stays behind the owner gate',async()=>{
 const x=setup();
 let path;
 const denied=await handleAiFitting(req({item:KAIA,headers:{}}),x.env,{loadReference:()=>{throw Error('not authorized');}});
 assert.equal(denied.status,403);
 const r=await handleAiFitting(req({item:KAIA}),x.env,{
  loadReference(p){path=p;return photo;},
  async fetcher(url,init){assert.match(init.body.get('prompt'),/exact Quince Kaia purse in black/);return x.fetcher(url,init);}
 });
 assert.equal(r.status,200);assert.equal(path,'/assets/kaia-ai-reference.jpg');
});
test('download name is predictable and the button is hidden without a generated image',()=>{
 const link={removeAttribute(name){delete this[name];}};
 assert.equal(fittingDownloadName(KAIA),'Quince_Kaia_Goodfind_fitting_studio.jpg');
 assert.equal(fittingDownloadName(SKIRT),'Quince_Silk_Midi_Skirt_Goodfind_fitting_studio.jpg');
 assert.equal(fittingDownloadName('../weird@file'),'Goodfind_fitting_studio.jpg');
 setFittingDownload(link,'blob:edited-jpeg',KAIA);
 assert.equal(link.hidden,false);assert.equal(link.href,'blob:edited-jpeg');
 assert.equal(link.download,'Quince_Kaia_Goodfind_fitting_studio.jpg');
 setFittingDownload(link,null,KAIA);
 assert.equal(link.hidden,true);assert.equal(link.href,undefined);assert.equal(link.download,undefined);
});

test('look sends one original and separate exact garment and accessory references in a single capped request',async()=>{
 const x=setup();
 const lookedUp=[];
 const opt={
   loadReference(path){lookedUp.push(path);return photo;},
   async fetcher(url,init){
     assert.match(init.body.get('prompt'),/Image 1 is the sole source of identity/);
     assert.match(init.body.get('prompt'),/Image 2 is ONLY.*skirt/);
     assert.match(init.body.get('prompt'),/Image 3 is ONLY.*Kaia/);
     assert.deepEqual(init.body.getAll('image[]').map(f=>f.name),['person.jpg','product.jpg','accessory.jpg']);
     return Response.json({data:[{b64_json:img}]});
   }
 };
 assert.equal((await handleAiFitting(req({item:LOOK}),x.env,opt)).status,400);
 x.env.AI_FITTING_LOOK='1';
 assert.equal((await handleAiFitting(req({item:LOOK,consent:''}),x.env,opt)).status,400);
 assert.equal((await handleAiFitting(req({item:LOOK}),x.env,opt)).status,200);
 assert.deepEqual(lookedUp,['/assets/quince-ai-reference.jpg','/assets/kaia-ai-reference.jpg']);
 assert.equal(x.sql.prepare('SELECT SUM(attempts) AS n FROM ai_fitting_usage').get().n,1);
});
test('guided steps prioritize missing photo, then consent, then explicit Generate',()=>{
 assert.equal(nextFittingStep(false,false),'photo');
 assert.equal(nextFittingStep(false,true),'photo');
 assert.equal(nextFittingStep(true,false),'consent');
 assert.equal(nextFittingStep(true,true),'generate');
 assert.equal(nextFittingStep(true,true,true),null);
 assert.equal(nextFittingStep(false,false,false,true),null);
});
test('saved look contains only the final JPEG and validated item selection',()=>{
 const row=outfitRecord({key:'22222222-2222-4222-8222-222222222222',look:LOOK,photo,filename:fittingDownloadName(LOOK),original:photo});
 assert.deepEqual(Object.keys(row),['key','look','photo','filename','createdAt']);
 assert.match(lookItems[row.look].query,/look=skirt-kaia/);
 assert.throws(()=>outfitRecord({...row,look:'untrusted'}));
 assert.throws(()=>outfitRecord({...row,filename:'../private.jpg'}));
});

test('photo and consent events guide the signed-in HTML without triggering an upload',async()=>{
  const previousFetch=globalThis.fetch,previousListen=globalThis.addEventListener;
  const make=()=>({listeners:{}, attrs:{},addEventListener(k,v){this.listeners[k]=v;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}});
  const photoInput={...make(),files:[]},check={...make(),checked:false},steps=['photo','consent','generate'].map(aiStep=>({...make(),dataset:{aiStep}}));
  const next={},btn=make(),fallback=make(),feedback={},failure={},result={querySelector:key=>key==='img'?make():null,querySelectorAll:()=>[]};
  const selectors=new Map([['[data-ai-status]',{}],['[data-ai-next]',next],['[data-ai-result]',result],['button[type=submit]',btn],['[data-ai-photo-fallback]',fallback],['[data-ai-photo-feedback]',feedback],['[data-ai-photo-check-status]',failure]]);
  const form={...make(),hidden:true,elements:{photo:photoInput,consent:check},querySelector:s=>selectors.get(s),querySelectorAll:()=>steps};
  const root={querySelector:s=>s==='form.ai-form'?form:null,querySelectorAll:()=>[]};
  let calls=0;
  try{
    globalThis.addEventListener=()=>{};
    globalThis.fetch=async(_,init)=>{calls++;assert.notEqual(init.method,'POST');return Response.json({enabled:true});};
    let checks=0;
    await connectAiFitting(root,BAG,{preflight:async()=>++checks===1?{ok:false,text:'Too dark. Face a window.'}:{ok:true,text:''}});
    const active=()=>steps.filter(s=>Object.hasOwn(s.attrs,'data-active')).map(s=>s.dataset.aiStep);
    assert.deepEqual(active(),['photo']);assert.equal(btn.disabled,true);
    photoInput.files=[photo];await photoInput.listeners.change();
    assert.deepEqual(active(),['photo']);assert.equal(btn.disabled,true);
    assert.equal(fallback.hidden,false);assert.match(failure.textContent,/Face a window/);assert.equal(calls,1);
    photoInput.files=[photo];await photoInput.listeners.change();
    assert.equal(fallback.hidden,true);
    assert.deepEqual(active(),['consent']);assert.equal(btn.disabled,true);
    check.checked=true;check.listeners.change();
    assert.deepEqual(active(),['generate']);assert.equal(btn.disabled,false);
    assert.match(next.textContent,/has not been sent/);assert.equal(calls,1);
    photoInput.files=[];await photoInput.listeners.change();
    assert.deepEqual(active(),['photo']);assert.equal(btn.disabled,true);
  } finally {globalThis.fetch=previousFetch;globalThis.addEventListener=previousListen;}
});
test('gallery identity follows each current login even when the pilot is paused',async()=>{
 const x=setup();x.env.AI_FITTING_ENABLED='0';
 const check=async(headers,version=2)=>(await handleAiFitting(new Request(here+'/api/ai-fitting?gallery='+version,{headers}),x.env)).json();
 const first=await check(signed);assert.match(first.scope,/^[a-f0-9]{64}$/);
 assert.deepEqual(await check(signed),first);
 assert.notEqual((await check({'oai-authenticated-user-id':'other'})).scope,first.scope);
 assert.deepEqual(await check({}),{scope:null});
 assert.deepEqual(await check(signed,1),{canOpenGallery:false});
});

test('pilot allows ten daily attempts, rejects the eleventh, and resets at UTC midnight',async()=>{
 const x=setup(),now=new Date(Date.UTC(2026,11,4,23,59,59));
 const results=await Promise.all(Array.from({length:11},()=>handleAiFitting(req(),x.env,{reference:photo,fetcher:x.fetcher,now})));
 assert.equal(results.filter(r=>r.status===200).length,10);
 const rejected=results.filter(r=>r.status===429);
 assert.equal(rejected.length,1);
 assert.match((await rejected[0].json()).error,/10 attempts per UTC day and 45 per UTC month/);
 assert.equal(x.calls(),10);
 const nextDay=new Date(Date.UTC(2026,11,5));
 assert.equal((await handleAiFitting(req(),x.env,{reference:photo,fetcher:x.fetcher,now:nextDay})).status,200);
});

test('the selected lower demo shade follows both models without changing the original or bag assets',()=>{
  const image={}, caption={};
  const root={querySelector:s=>s==='[data-ai-image]'?image:caption,querySelectorAll:()=>[]};
  for(const [model,letter] of [[0,'a'],[1,'b']]){
    showView(root,'edit',SKIRT,model,1);
    assert.equal(image.src,'/assets/skirt-olive-model-'+letter+'.webp');
    assert.match(image.alt,/sample midi skirt in moss olive/);
    assert.match(caption.textContent,/Moss olive/);
    assert.ok(readFileSync('dist'+image.src).length>1000);
    showView(root,'original',SKIRT,model,1);
    assert.match(image.src,/\/(overlay-sample\.webp|model-b-original\.webp)$/);
    showView(root,'edit',SKIRT,model,0);
    assert.match(image.src,/\/(quince-ai-try-on|model-b-skirt)\.webp$/);
    showView(root,'edit',LOOK,model,1);
    assert.match(image.src,/\/(quince-skirt-kaia-live|model-b-look)\.webp$/);
  }
});

test('step shimmer waits for visibility and moves only to the current step',()=>{
 let observeCallback;
 class Observe {constructor(fn){observeCallback=fn;} observe(){}}
 const steps=['photo','consent','generate'].map(aiStep=>({dataset:{aiStep}, attrs:new Set(),
   setAttribute(key){this.attrs.add(key);},removeAttribute(key){this.attrs.delete(key);}
 }));
 const [photoStep,consentStep,generateStep]=steps;
 const activate=guideFittingSteps(steps,Observe);
 const show=target=>observeCallback([{target,isIntersecting:true,intersectionRatio:.9}]);
 const glowing=()=>steps.filter(s=>s.attrs.has('data-guide-sweep')).map(s=>s.dataset.aiStep);
 activate('photo');
 assert.equal(photoStep.attrs.has('aria-current'),true);
 assert.deepEqual(glowing(),[]);
 show(photoStep);assert.deepEqual(glowing(),['photo']);
 activate('consent');assert.deepEqual(glowing(),[]);assert.equal(photoStep.attrs.has('data-active'),false);
 show(consentStep);assert.deepEqual(glowing(),['consent']);
 show(generateStep);assert.deepEqual(glowing(),['consent']);
 activate('generate');assert.deepEqual(glowing(),['generate']);
 activate(null);assert.deepEqual(glowing(),[]);assert.equal(generateStep.attrs.has('aria-current'),false);
});

test('each men’s look keeps its exact references, privacy controls, and existing owner-only production credential',async()=>{
 const x=setup();
 const {mensPhotoOptions}=await import('../dist/mens-photo-options.mjs');
 assert.deepEqual(Object.keys(mensFittingProducts).sort(),Object.keys(mensPhotoOptions).sort());
 const env={...x.env,AI_FITTING_ENABLED:'1',Goodfind_Fitting_Studio_API:'production-fixture'};
 const status=(id,e=env,headers=signed)=>handleAiFitting(new Request(here+'/api/ai-fitting?item='+id,{headers}),e);
 const look=Object.keys(mensFittingProducts)[0];
 assert.deepEqual(await (await status(look,{...env,Goodfind_Fitting_Studio_API:undefined})).json(),{enabled:false,setupRequired:true});
 assert.deepEqual(await (await status(look,env,{})).json(),{enabled:false,signIn:true});
 assert.deepEqual(await (await status(BAG)).json(),{enabled:true});
 assert.equal((await handleAiFitting(req({item:look,headers:{}}),env)).status,403);
 assert.equal((await handleAiFitting(req({item:look,consent:''}),env)).status,400);
 assert.equal((await handleAiFitting(req({item:look,origin:'https://example.test'}),env)).status,403);
 let i=0;
 for(const [id,row] of Object.entries(mensFittingProducts)){
   assert.deepEqual(await (await status(id)).json(),{enabled:true});
   assert.match(fittingDownloadName(id),/^Quince_.+_Goodfind_fitting_studio\.jpg$/);
   assert.equal(lookItems[id].anchor,'#mens-photo');
   const refs=[];
   const result=await handleAiFitting(req({item:id}),env,{
     now:new Date(Date.UTC(2026,11,4)),
     loadReference(path){refs.push(path);return new Blob([readFileSync('dist'+path)],{type:'image/webp'});},
     async fetcher(_,init){
       i++;assert.equal(init.headers.Authorization,'Bearer production-fixture');
       assert.match(init.body.get('prompt'),/existing gender presentation/);
       const [person,...references]=init.body.getAll('image[]');
       assert.equal(person.name,'person.jpg');
       assert.equal(references.length,3);
       assert.ok(references.every(blob=>blob.type==='image/webp'&&blob.name.endsWith('.webp')));
       return Response.json({data:[{b64_json:img}]});
     }
   });
   assert.equal(result.status,200);
   assert.match(result.headers.get('cache-control'),/private, no-store/);
   assert.deepEqual(refs,row.assets);
 }
 assert.equal(i,4);
 assert.ok(mensFittingProducts[look].assets.some(asset=>asset.endsWith('/quince-edit-white-high-top-cutout.webp')));
});

test('custom fitter accepts solo eyewear and accessory mixes, but never arbitrary product IDs, categories or sources',async()=>{
 const {CUSTOM_MENS_ID,selectedMensPieces}=await import('../dist/mens-custom-items.mjs');
 const x=setup(), apiPath=here+'/api/ai-fitting';
 const env={...x.env,AI_FITTING_ENABLED:'1',Goodfind_Fitting_Studio_API:'production-fixture'};
 const avery='quince-avery-black-green', belt='quince-edit-bourbon-belt', shoes='quince-edit-white-high-top', alternateShoes='quince-winter-high-top';
 const submit=async(pieces,expected)=>{
   const body=new FormData();body.set('item',CUSTOM_MENS_ID);body.set('consent','photo-screen-and-preview-v2');body.set('photo',photo,'person.jpg');body.set('pieces',JSON.stringify(pieces));
   let forwarded=0;
   const response=await handleAiFitting(new Request(apiPath,{method:'POST',headers:{...signed,Origin:here},body}),env,{
     now:new Date(Date.UTC(2026,11,4)),
     loadReference(path){return new Blob([readFileSync('dist'+path)],{type:'image/webp'});},
     async fetcher(_,request){
       forwarded++;const imageList=request.body.getAll('image[]');
       assert.equal(imageList.length,1+pieces.length);
       assert.deepEqual(new Uint8Array(await imageList[0].arrayBuffer()),new Uint8Array(await photo.arrayBuffer()));
       assert.match(request.body.get('prompt'),/Never outpaint/);
       return Response.json({data:[{b64_json:img}]});
     }
   });
   assert.equal(response.status,expected);assert.equal(forwarded,expected===200?1:0);
 };
 for(const p of [[avery],[belt],[shoes],[avery,shoes,belt],[avery,belt,shoes,'quince-edit-mesh-olive']])await submit(p,200);
 for(const p of [[],[shoes,alternateShoes],[avery,avery],[avery,belt,shoes,'quince-edit-mesh-olive','quince-studio-french-terry'],['https://example.com/shoes.jpg'],['__proto__']])await submit(p,400);
 assert.deepEqual(selectedMensPieces([belt,shoes,avery]),selectedMensPieces([avery,shoes,belt]));
});

test('correction codes use a fixed preservation instruction and invalid requests do not count',async()=>{
 const x=setup();
 const base=async codes=>{
   const body=await req().formData();
   codes?.forEach(code=>body.append('correction',code));
   return new Request(here+'/api/ai-fitting',{method:'POST',headers:{Origin:here,...signed},body});
 };
 const prompts=[];
 const opts={now:new Date(Date.UTC(2026,11,4)),reference:photo,async fetcher(_,init){
   prompts.push(init.body.get('prompt'));
   assert.deepEqual(new Uint8Array(await init.body.getAll('image[]')[0].arrayBuffer()),new Uint8Array(await photo.arrayBuffer()));
   return Response.json({data:[{b64_json:img}]});
 }};
 for(const codes of [['make me thinner'],['__proto__'],['proportions','item'],['']]){
   assert.equal((await handleAiFitting(await base(codes),x.env,opts)).status,400);
 }
 assert.equal(prompts.length,0);
 assert.equal((await handleAiFitting(await base(),x.env,opts)).status,200);
 assert.equal((await handleAiFitting(await base(['proportions']),x.env,opts)).status,200);
 assert.match(prompts[0],/original body size and proportions/);
 assert.match(prompts[1],/Correction priority: preserve the original body geometry exactly/);
 assert.equal(x.sql.prepare('SELECT attempts FROM ai_fitting_usage').get().attempts,2);
});

test('Adjust preview waits for an explicit retry, uses the same source and displayed items, and keeps the result on error',async()=>{
 const make=()=>({listeners:{},attrs:{},addEventListener(k,v){this.listeners[k]=v;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},focus(){this.focused=true;}});
 const by=(obj,s)=>obj[s]??null;
 const [field,consent,generate,adjust,panel,reason,retry,notice,status,next,image,caption]=Array.from({length:12},make);
 field.files=[];consent.checked=false;
 const loadingLabel=make(),loading={...make(),hidden:true,dataset:{},querySelector:()=>loadingLabel};
 const placeholder={hidden:false};
 const result={hidden:true,querySelector:s=>by({
   'img':image,'figcaption':caption,'[data-ai-adjust]':adjust,'[data-ai-adjust-panel]':panel,
   '[data-ai-adjust-reason]':reason,'[data-ai-retry]':retry,'[data-ai-adjust-status]':notice
 },s),querySelectorAll:()=>[]};
 const form={...make(),elements:{photo:field,consent},querySelector:s=>by({
   '[data-ai-result]':result,'[data-ai-status]':status,'[data-ai-next]':next,'button[type=submit]':generate,
   '[data-ai-loading]':loading,'[data-ai-placeholder]':placeholder
 },s),querySelectorAll:()=>[],reportValidity:()=>true};
 const calls=[];
 const beforeFetch=globalThis.fetch,beforeListen=globalThis.addEventListener,beforeDocument=globalThis.document;
 let selected=['micas-suede-mini','micas-suede-jacket'], prepared=0;
 try{
   globalThis.document={createElement:()=>({})};
   status.append=link=>{status.contact=link;};notice.append=link=>{notice.contact=link;};
   globalThis.addEventListener=()=>{};
   globalThis.fetch=async(_,init)=>{
     calls.push(init.body);
     assert.equal(loading.hidden,false);assert.equal(placeholder.hidden,true);
     assert.equal(loading.dataset.previous,calls.length===1?'false':'true');
     assert.match(loadingLabel.textContent,calls.length===1?/Creating/:/Adjusting/);
     if(calls.length===2)return Response.json({error:'Try again later.'},{status:429});
     if(calls.length===4)return Response.json({code:'screening_unavailable',error:'Please try again later.'},{status:503});
     if(calls.length===5)return Response.json({code:'photo_declined',error:'Please choose another photo.'},{status:422});
     return new Response(photo,{headers:{'Content-Type':'image/jpeg'}});
   };
   connectPersonalPhotoForm(form,()=> 'micas-womens-custom',{
     getPieces:()=>selected,preflight:async()=>({ok:true}),preparePhoto:async()=>{prepared++;return {jpg:photo,framing:'portrait'};}
   });
   field.files=[photo];await field.listeners.change();consent.checked=true;consent.listeners.change();
   await form.listeners.submit({preventDefault(){}});
   assert.equal(calls.length,1);assert.equal(loading.hidden,true);const first=image.src;
   selected=['micas-suede-mini'];form.listeners['goodfind:pieces-changed']();
   adjust.listeners.click();assert.equal(panel.hidden,false);assert.equal(reason.focused,true);
   assert.equal(reason.value,'proportions');assert.equal(calls.length,1);
   consent.checked=false;consent.listeners.change();assert.equal(retry.disabled,true);
   await retry.listeners.click();assert.equal(calls.length,1);
   consent.checked=true;consent.listeners.change();await retry.listeners.click();
   assert.equal(image.src,first);assert.equal(loading.hidden,true);assert.equal(panel.hidden,false);assert.match(notice.textContent,/Try again later/);
   await retry.listeners.click();
   assert.equal(prepared,1);assert.equal(panel.hidden,true);assert.notEqual(image.src,first);
   assert.match(status.textContent,/Adjusted preview is ready/);
   assert.equal(generate.disabled,false);
   for(const body of calls.slice(1)){
     assert.equal(body.get('correction'),'proportions');
     assert.equal(body.get('pieces'),calls[0].get('pieces'));
     assert.deepEqual(await body.get('photo').arrayBuffer(),await calls[0].get('photo').arrayBuffer());
   }
   adjust.listeners.click();
   await retry.listeners.click();
   assert.equal(notice.contact.href,'/about#contact');assert.equal(result.hidden,false);assert.equal(retry.disabled,false);
   await retry.listeners.click();
   assert.equal(status.contact.href,'/about#contact');assert.equal(result.hidden,true);assert.equal(retry.disabled,true);
   assert.equal(consent.checked,false);assert.equal(field.value,'');assert.equal(generate.disabled,true);
 }finally{globalThis.fetch=beforeFetch;globalThis.addEventListener=beforeListen;if(beforeDocument===undefined)delete globalThis.document;else globalThis.document=beforeDocument;}
});

test('only approved uploads reach rendering; both reviewers check the original and failures stay private',async()=>{
 const decision=content=>({choices:[{finish_reason:'stop',message:{content}}]});
 for(const [moderation,review,expected,steps] of [
  [{results:[{flagged:true}]},null,422,1],
  [{results:[]},null,503,1],
  [{results:[{flagged:false}]},decision('{"decision":"reject"}'),422,2],
  [{results:[{flagged:false}]},{choices:[{finish_reason:'stop',message:{refusal:'internal reason'}}]},422,2],
  [{results:[{flagged:false}]},{choices:[{finish_reason:'length'}]},503,2],
  [{results:[{flagged:false}]},decision('invalid'),503,2],
  [{results:[{flagged:false}]},new Response('provider detail',{status:429}),503,2],
  [new Error('private provider failure'),null,503,1],
  [{results:[{flagged:false}]},decision('{"decision":"approve"}'),200,3]
 ]){
  const x=setup(),seen=[];
  const result=await handleUpload(req(),x.env,{reference:photo,fetcher:async(url,init)=>{
   const path=new URL(url).pathname;
   seen.push(path);
   if(path.endsWith('/edits'))return x.fetcher(url,init);
   const payload=JSON.parse(init.body);
   const first=path.endsWith('/moderations');
   assert.equal(first?payload.input[0].image_url.url:payload.messages[1].content[0].image_url.url,'data:image/jpeg;base64,'+img);
   if(!first)assert.equal(payload.store,false);
   const reply=first?moderation:review;
   if(reply instanceof Error)throw reply;
   return reply instanceof Response?reply:Response.json(reply);
  }});
  assert.equal(result.status,expected);
  assert.deepEqual(seen,['/v1/moderations','/v1/chat/completions','/v1/images/edits'].slice(0,steps));
  if(expected!==200){
   const body=await result.json();
   assert.equal(body.code,expected===422?'photo_declined':'screening_unavailable');
   assert.doesNotMatch(body.error,/provider|child|nudity|internal/i);
  }
 }
});
test('earlier preview-only consent cannot initiate a safety check',async()=>{
 const x=setup();
 const r=await handleUpload(req({consent:'photo-to-openai-v1'}),x.env,{reference:photo,fetcher:()=>assert.fail('unexpected network call')});
 assert.equal(r.status,400);
});
