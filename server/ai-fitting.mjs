import {screenFittingUpload} from './photo-screening.mjs';
import {lookScopeFor} from './shopper-account.mjs';
import {MICAS_CUSTOM_ID,selectedMicasPieces} from '../dist/micas-studio-data.mjs';
import {CUSTOM_MENS_ID,selectedMensPieces} from '../dist/mens-custom-items.mjs';
export const BAG='baggu-fig-crescent-bag';
export const SKIRT='quince-wine-silk-skirt';
export const KAIA='quince-black-kaia';
export const LOOK='quince-skirt-kaia-look';
export const MAX_BODY=2_150_000;
const MAX_IMAGE=2_000_000;
const DAY_LIMIT=10, MONTH_LIMIT=45;
const secret=env=>env.Goodfind_Fitting_Studio_API;
const endpoint='https://api.openai.com/v1/images/edits';
const bagPrompt=`Edit the first photo only. It is the identity and scene reference; the second image is the exact product. Keep the subject recognizable, preserving face geometry, hairstyle, skin tone, age, expression, body proportions, outfit, framing, background and light. Change only the hand/wrist and immediate area required so the subject naturally grips the center of the Fig nylon crescent bag strap in one visible hand, with anatomically correct fingers occluding the strap, gravitational drape and coherent shadows. Match the seller's muted fig-purple crescent silhouette, nylon, hardware, and webbing. Bag body dimensions: 13.75 inches wide x 8 inches high x 4 inches deep, excluding the strap. Use plausible perspective and approximate ordinary scale relative to this person. Avoid enlarging or slimming the subject, editorial retouching, or changing pose beyond what the grip requires. Output one photorealistic frame, no text or collage. This is a visual style preview, not a measurement.`;
const skirtPrompt=`Edit the first photo. The first image alone defines the subject, face, proportions, skin tone, hair, pose, backdrop, lighting, top and footwear. In the second image use ONLY the wine-red skirt as a garment reference, never its wearer, styling, pose, shoes or backdrop. Replace only the subject’s existing lower-body garment with the exact Quince Wine Tasting Red washable mulberry silk midi skirt. Preserve the same waist and hip proportions, stance and body geometry. Render bias-cut liquid drape, restrained satin sheen, rich wine-red color, plain construction and original gently tapered midi silhouette; no slit, belt, print, or new styling. Hem generally below the knee toward mid-calf; follow the reference silhouette without making an exact hem-length claim. Keep the original fingers and footwear, correct overlap at the waist and hands, preserve camera distance and framing. Do not retouch the person or reshape the body. One realistic photo, no text. Styling mock-up, not sizing or fit prediction.`;
const kaiaPrompt=`Edit only the first photo. Preserve the person’s face, skin tone, hairstyle, expression, proportions, outfit, shoes, stance, lighting, framing and background. In the second reference use only the exact Quince Kaia purse in black: compact trapezoid body in black pebbled leather, sculptural padded short handle, discreet brass-tone side rings. Show it held by the short handle without the removable long strap. Change only one visible hand and nearby wrist as needed for a believable grip and natural occlusion. The purse hangs alongside the thigh with realistic gravity, shadow and perspective. Listed dimensions are 9 inches high by 9.5 inches wide by 5.5 inches deep and about 3 inches handle drop. Preserve its shape and black color; do not enlarge it into a tote. No restyling or body reshaping. Photorealistic styling illustration, not a measurement.`;
const lookPrompt=`Create one realistic styling preview by editing the first image. Image 1 is the sole source of identity, face, hair, expression, skin tone, body shape, pose, unchanged top and footwear, background and light. Image 2 is ONLY the reference for the Quince Wine Tasting Red bias-cut silk midi skirt; replace just the lower garment, preserving its deep wine color and close bias-cut silhouette and the person’s natural proportions. Image 3 is ONLY the exact Quince black Kaia handbag: black pebbled leather, compact trapezoid body, wide sculptural short grip, three-inch handle drop and subtle brass side rings, no long strap. Have a visible hand hold the short handle at the outer thigh, with natural finger occlusion, weight and shadows. Bag width about 9.5 inches relative to the person, not a tote. Keep the full head and shoes and unchanged scene. Do not adopt another person’s body or features, add accessories, change the camera angle, collage, or beautify. No text. Styling visualization, not fit or sizing.`;
const MENS_PREFIX='quince-mens-';
const mensIdentity=`Edit image 1 only. Image 1 is the sole source of identity, age, face geometry, hairstyle, facial hair, skin tone, expression, body shape and proportions, pose, existing gender presentation, background, lighting and camera framing. Preserve all of them. Do not use the catalog wearers or a sample model as the person. Do not feminize, masculinize, slim, enlarge, beautify or retouch the subject. Other images show only the authorized garments/accessories. Match their individual cut, color, texture and hardware. Change only the specified clothing and accessories, preserving all original pieces not listed and the same body geometry beneath. Do not add a new pose, background or unrelated accessories. Render accurate occlusion, sensible drape and natural shadows, one photorealistic frame without text. This is a styling preview, not a fit or scale prediction.`;
const mensProduct=(items,edit)=>Object.freeze({assets:items.map(id=>'/assets/quince-'+id+'-cutout.webp'),prompt:mensIdentity+' '+edit});
export const mensFittingProducts=Object.freeze({
  [MENS_PREFIX+'olive-weekend']:mensProduct(['edit-mesh-olive','edit-bourbon-belt','edit-white-high-top'],'Image 2 is the Bayberry Olive mesh-stitch polo, worn open over any suitable existing plain base layer or a simple ivory undershirt if coverage is needed. Image 3 is the Bourbon brown woven belt: fasten it at natural waist only where visible, without changing the trousers. Image 4 is the WHITE Italian leather high-top; replace footwear with the pair only where the original feet are visible. Do not outpaint any cropped-off body parts.'),
  [MENS_PREFIX+'navy-teak']:mensProduct(['edit-navy-canvas','edit-cashmere-teak','edit-black-rope-cap'],'Layer image 2, the NAVY canvas overshirt jacket, open over image 3, the TEAK warm-brown cashmere crewneck. Add image 4, the BLACK performance cap with its original rope trim, without obscuring the face. Keep the original lower outfit.'),
  [MENS_PREFIX+'indigo-moss']:mensProduct(['edit-indigo-check','edit-cashmere-moss','edit-charcoal-trucker'],'Layer image 2, the INDIGO CHECK sweater fleece shirt, open over image 3, the MOSS green cashmere crewneck. Add image 4, the CHARCOAL trucker cap, without obscuring the face. Keep the original lower outfit.'),
  [MENS_PREFIX+'grenadine']:mensProduct(['edit-black-grenadine','winter-oxford','winter-officer'],'Wear image 2, the BLACK silk grenadine tie, properly knotted over image 3, the WHITE slim-fit royal Oxford shirt, under image 4, the HEATHER CHARCOAL double-breasted officer topcoat. Leave the coat open so the tie and collar remain visible. Preserve original lower garments and shoes.')
});
const isMensFit=id=>id===CUSTOM_MENS_ID||Object.hasOwn(mensFittingProducts,id);
const isCustomPilot=id=>id===MICAS_CUSTOM_ID||isMensFit(id);
export const fittingProducts=Object.freeze({
  [BAG]: Object.freeze({asset:'/assets/baggu-fig-ai-reference.jpg',prompt:bagPrompt}),
  [SKIRT]: Object.freeze({asset:'/assets/quince-ai-reference.jpg',prompt:skirtPrompt}),
  [KAIA]: Object.freeze({asset:'/assets/kaia-ai-reference.jpg',prompt:kaiaPrompt}),
  [LOOK]: Object.freeze({assets:['/assets/quince-ai-reference.jpg','/assets/kaia-ai-reference.jpg'],prompt:lookPrompt})
});
const supported=(id,env)=>isCustomPilot(id)||id===BAG||id===KAIA||(id===LOOK&&env.AI_FITTING_LOOK==='1')||(id===SKIRT&&env.AI_FITTING_SKIRT==='1');
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
const photoDeclined=()=>json({code:'photo_declined',error:'We couldn’t accept this photo. Please choose another.'},422);
const screeningUnavailable=()=>json({code:'screening_unavailable',error:'We couldn’t check this photo right now. Please try again later.'},503);
function ownerMatches(request,env){
  const emails=String(env.AI_FITTING_TEST_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  return Boolean(request.headers.get('oai-authenticated-user-id')&&email&&emails.includes(email));
}
const pilotReady=env=>Boolean(env.AI_FITTING_ENABLED==='1'&&secret(env)&&env.DB);
const eligible=(request,env)=>pilotReady(env)&&ownerMatches(request,env);
async function boundedBody(request){
  const reader=request.body?.getReader();
  if(!reader)return null;
  let size=0;
  const pieces=[];
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.length;
    if(size>MAX_BODY){await reader.cancel();return null;}
    pieces.push(value);
  }
  return new Blob(pieces);
}
function isJpeg(bytes){
  return bytes.length>4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
}
async function reserve(db,now){
  await db.prepare('CREATE TABLE IF NOT EXISTS ai_fitting_usage (day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)').run();
  const day=now.toISOString().slice(0,10);
  const month=day.slice(0,7)+'-';
  const {meta}=await db.prepare(`INSERT INTO ai_fitting_usage(day, attempts)
    SELECT ?, 1 WHERE (SELECT COALESCE(SUM(attempts),0) FROM ai_fitting_usage WHERE day >= ? AND day <= ?) < ?
    ON CONFLICT(day) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?`)
    .bind(day,month+'01',month+'31',MONTH_LIMIT,DAY_LIMIT).run();
  return meta.changes===1;
}
const preserveSource = 'Final fidelity check: preserve the person’s original body size and proportions, including shoulder width, waist, hips, arms and legs. Keep visible anatomy and landmarks aligned to image 1 and preserve their original pose, camera viewpoint, crop and scene. Garment thickness and drape may change the outline of fabric, never the anatomy beneath it. Do not make the person larger or smaller, and do not recenter, zoom, or outpaint the source.';
const corrections = Object.freeze({
  proportions: 'Correction priority: preserve the original body geometry exactly. Anchor the garment to the original shoulders, waist and hips. Keep the original visible limbs, stance and proportions, and confine changes at the silhouette to the newly selected fabric or accessory.',
  likeness: 'Correction priority: keep the original facial features, expression, hair, complexion and gender presentation. Preserve unedited facial detail except for natural occlusion by explicitly selected eyewear.',
  framing: 'Correction priority: preserve the original framing, perspective, pose and placement at the same coordinates. Do not zoom, recompose, outpaint or relocate the person.',
  item: 'Correction priority: match the selected product references for cut, color, texture and hardware. Do not substitute items or borrow the reference model, styling or background.'
});
async function renderPhoto(photo,references,key,fetcher,size,prompt){
  try{
    const body=new FormData();
    body.set('model','gpt-image-2.6-flare');body.set('prompt',prompt);
    body.set('n','1');body.set('size',size);body.set('quality','medium');body.set('output_format','jpeg');
    body.append('image[]',photo,'person.jpg');
    references.forEach((reference,index)=>body.append('image[]',reference,(index?'accessory':'product')+(index>1?index:'')+(reference.type==='image/webp'?'.webp':'.jpg')));
    const result=await fetcher(endpoint,{method:'POST',headers:{Authorization:'Bearer '+key},body,signal:AbortSignal.timeout(120_000)});
    if(!result.ok){
      const code=(await result.json().catch(()=>null))?.error?.code;
      if(code==='moderation_blocked'||code==='content_policy_violation')return photoDeclined();
    }
    if(!result.ok)return json({error:'AI preview couldn’t finish. The original photo is unchanged.'},502);
    const encoded=(await result.json()).data?.[0]?.b64_json;
    if(typeof encoded!=='string'||encoded.length>15_000_000)return json({error:'No preview was returned.'},502);
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    if(!isJpeg(bytes))return json({error:'No preview was returned.'},502);
    return new Response(bytes,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }catch{return json({error:'AI preview couldn’t finish. The original photo is unchanged.'},503);}
}
export async function handleAiFitting(request,env,{fetcher=fetch,reference,loadReference,now=new Date()}={}){
  if(request.method==='GET'){
    const params=new URL(request.url).searchParams;
    if(params.get('gallery')==='1')return json({canOpenGallery:false});
    if(params.get('gallery')==='2')return json({scope:await lookScopeFor(request.headers.get('oai-authenticated-user-id'))});
    const item=params.get('item')||BAG;
    if(!supported(item,env))return json({enabled:false});
    const enabled=eligible(request,env);
    if(isCustomPilot(item)&&ownerMatches(request,env)&&!pilotReady(env))return json({enabled:false,setupRequired:true});
    if(!isCustomPilot(item)&&env.AI_FITTING_ENABLED==='verify')return json({enabled:false,ownerRecognized:ownerMatches(request,env)});
    if(pilotReady(env)&&!enabled)return json({enabled:false,signIn:true});
    return json({enabled});
  }
  if(request.method!=='POST')return json({error:'Method not allowed.'},405,{Allow:'GET, POST'});
  if(!ownerMatches(request,env)||!pilotReady(env))return json({error:'Live AI preview is not enabled for this account.'},403);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Open the fitting room to start.'},403);
  if(!request.headers.get('Content-Type')?.startsWith('multipart/form-data;'))return json({error:'Choose a photo and try again.'},415);
  if(Number(request.headers.get('Content-Length'))>MAX_BODY)return json({error:'This photo is too large.'},413);
  let data;
  try{
    const body=await boundedBody(request);
    if(!body)return json({error:'This photo is too large.'},413);
    data=await new Response(body,{headers:{'Content-Type':request.headers.get('Content-Type')}}).formData();
  }catch{return json({error:'Could not read this photo.'},400);}
  const correction=data.get('correction');
  if(correction!==null&&(data.getAll('correction').length!==1||!Object.hasOwn(corrections,correction)))
    return json({error:'Choose one of the listed preview adjustments.'},400);
  const photo=data.get('photo');
  const item=data.get('item');
  if(data.get('consent')!=='photo-screen-and-preview-v2'||!supported(item,env)||data.getAll('photo').length!==1)
    return json({error:'Refresh the Fitting Room, confirm photo permission and choose a supported listing.'},400);
  const pixels=photo instanceof Blob && photo.type==='image/jpeg' && photo.size<=MAX_IMAGE ? new Uint8Array(await photo.arrayBuffer()) : null;
  if(!pixels||!isJpeg(pixels))
    return json({error:'Choose a valid photo under 2 MB after resizing.'},400);
  if(!eligible(request,env))return json({error:'Live AI preview is not enabled for this look.'},403);
  let product=isMensFit(item)?mensFittingProducts[item]:fittingProducts[item];
  if(item===CUSTOM_MENS_ID||item===MICAS_CUSTOM_ID){
    const raw=data.get('pieces');let pieces;
    try{if(typeof raw==='string'&&raw.length<=250&&data.getAll('pieces').length===1)pieces=(item===MICAS_CUSTOM_ID?selectedMicasPieces:selectedMensPieces)(JSON.parse(raw));}catch{}
    if(!pieces)return json({error:'Choose one to four pieces, with no duplicate clothing or accessory types.'},400);
    product={assets:pieces.map(piece=>piece.asset),prompt:mensIdentity+' Ignore any styling, model, or background visible in product references. Apply only these selected retailer pieces where visible in the original photo. Never outpaint cropped body parts or add unselected items. '+pieces.map((piece,index)=>'Image '+(index+2)+': '+piece.instructions).join(' ')};
  }
  const refs=loadReference?(product.assets||[product.asset]).map(loadReference):[reference];
  if(refs.some(ref=>!ref)||refs.length!==(product.assets?.length||1))return json({error:'The listing reference is unavailable.'},503);
  try{
    if(!await reserve(env.DB,now))return json({error:`The fitting pilot allows ${DAY_LIMIT} attempts per UTC day and ${MONTH_LIMIT} per UTC month. Try the sample or 2D preview.`},429);
    try {
      if (!await screenFittingUpload(pixels,secret(env),fetcher)) return photoDeclined();
    } catch {
      return screeningUnavailable();
    }
    const size={portrait:'1024x1536',landscape:'1536x1024',square:'1024x1024'};
    return await renderPhoto(photo,refs,secret(env),fetcher,Object.hasOwn(size,data.get('framing'))?size[data.get('framing')]:size.square,[product.prompt,preserveSource,correction?corrections[correction]:null].filter(Boolean).join(' '));
  }catch{return json({error:'AI preview couldn’t finish. The original photo is unchanged.'},503);}
}
