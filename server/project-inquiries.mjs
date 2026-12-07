import {prepareInquiryAttachment, approveInquiryAttachment} from './inquiry-attachment.mjs';
const delivered = 'Thank you. Your inquiry has been delivered to Ayla’s Goodfind inbox.';
function inquiryResult(request,status,message) {
  const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if (request.headers.get('Accept')?.includes('application/json')) {
    return Response.json({message},{status,headers});
  }
  // Only application-defined messages are used in this standalone, script-free response.
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="stylesheet" href="/studio.css"><title>Project inquiry | Goodfind</title><body class="studio-page"><main class="studio-story"><h1>Project inquiry</h1><p>'+message+'</p><a href="/about#contact">Back to contact</a></main></body></html>',{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}
async function readInquiryFields(request, multipart) {
  const limit = multipart ? 1240000 : 32768;
  const reader = request.body?.getReader();
  const chunks = [];
  let bytes = 0;
  if (reader) {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new RangeError('Body too large');
      }
      chunks.push(value);
    }
  }
  const body = new Response(new Blob(chunks), {headers:{'Content-Type':request.headers.get('Content-Type')}});
  return multipart ? body.formData() : new URLSearchParams(await body.text());
}

export async function handleProjectInquiry(request,env,{fetcher=fetch}={}) {
  const result=(status,message)=>inquiryResult(request,status,message);
  if(request.method!=='POST')return result(405,'Use the form on the About page.');
  if(request.headers.get('Origin')!==new URL(request.url).origin)return result(403,'Please send your inquiry from Goodfind.');
  const type=request.headers.get('Content-Type')?.split(';')[0];
  if(!['application/x-www-form-urlencoded','multipart/form-data'].includes(type))return result(415,'Please use the project inquiry form.');
  let fields;
  try { fields=await readInquiryFields(request,type==='multipart/form-data'); }
  catch(error) { return result(error instanceof RangeError ? 413 : 400,'Please check the file size and try again.'); }
  const field = key => typeof fields.get(key)==='string' ? fields.get(key).trim() : '';
  const name=field('name'), email=field('email'), message=field('message').replace(/\r\n?/g,'\n');
  if(!name||name.length>100||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2||!message||message.length>2400){
    return result(422,'Enter your name, a reply email and a message of up to 2,400 characters.');
  }
  const optional = {};
  for(const [key,limit] of [['organization',120],['timeline',100],['projectType',100]]) {
    const value=field(key);
    if(value.length>limit)return result(422,'Please shorten your optional project details.');
    if(value) optional[key]=value;
  }
  const details=JSON.stringify(optional);
  let attachment;
  try { attachment=await prepareInquiryAttachment(fields); }
  catch { return result(422,'This attachment could not be accepted. Choose another file or contact the developer.'); }
  const hash=attachment ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',attachment.bytes)), byte=>byte.toString(16).padStart(2,'0')).join('') : '';
  const match='email=?2 AND name=?1 AND message=?3 AND details=?4 AND attachment_hash=?5 AND created_at>=unixepoch()-600';
  const values=[name,email,message,details,hash];
  try {
    const existing=()=>env.DB.prepare('SELECT id FROM project_inquiries WHERE '+match+' LIMIT 1').bind(...values).first();
    if(await existing())return result(200,delivered);
    if(attachment) {
      if(!env.Goodfind_Fitting_Studio_API)return result(503,'Attachment screening is unavailable. Try again later or send your inquiry without a file.');
      const hour=Math.floor(Date.now()/3600000);
      const usage=await env.DB.prepare(`INSERT INTO inquiry_screening_usage(hour,attempts)
        SELECT ?1,1 WHERE (SELECT COALESCE(SUM(attempts),0) FROM inquiry_screening_usage WHERE hour BETWEEN ?2 AND ?1)<150
        ON CONFLICT(hour) DO UPDATE SET attempts=attempts+1 WHERE attempts<25`).bind(hour,hour-23).run();
      if(!usage.meta.changes)return result(429,'Attachment screening is busy. Try again later or send your inquiry without a file.');
      try {
        if(!await approveInquiryAttachment(attachment,env.Goodfind_Fitting_Studio_API,fetcher))
          return result(422,'This attachment could not be accepted. Choose another file or contact the developer.');
      } catch { return result(503,'Attachment screening is unavailable. Try again later or send your inquiry without a file.'); }
    }
    const row=await env.DB.prepare(`INSERT INTO project_inquiries(name,email,message,details,attachment_hash,attachment_type,attachment)
      SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE NOT EXISTS (SELECT 1 FROM project_inquiries WHERE ${match})
      AND (SELECT count(*) FROM project_inquiries WHERE email=?2 AND created_at>=unixepoch()-3600)<5
      AND (SELECT count(*) FROM project_inquiries WHERE created_at>=unixepoch()-3600)<150 RETURNING id`)
      .bind(...values,attachment?.type??null,attachment?.bytes.buffer??null).first();
    if(row)return result(201,delivered);
    if(await existing())return result(200,delivered);
    return result(429,'Please try again later or use the email app option.');
  } catch { return result(503,'The inbox is temporarily unavailable. Please try again or open your message in your email app.'); }
}
