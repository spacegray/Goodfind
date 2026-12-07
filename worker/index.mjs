import {handleProjectInquiry} from '../server/project-inquiries.mjs';
import {handleShopperAccount,openShopperAccount} from '../server/shopper-account.mjs';
import {handleAiFitting} from '../server/ai-fitting.mjs';
import {handleShoppingSearch} from '../server/shopping-search.mjs';
import {handleDiscovered} from '../server/discovered-products.mjs';
import {assets,retailerMeta} from './assets.generated.mjs';

const shoppingPath='/api/shopping-search';
const plain=(status,value,headers={})=>new Response(value,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...headers}});
const routes=Object.freeze({
  '/':'/index.html',
  '/item':'/item.html',
  '/cart':'/cart.html',
  '/try-on':'/try-on.html',
  '/photo-guide':'/photo-guide.html',
  '/mobile':'/mobile.html',
  '/about':'/about.html',
  '/brand-kit':'/brand-kit.html',
  '/privacy':'/privacy.html',
  '/terms':'/terms.html',
  '/site-index':'/site-index.html'
});

const origin='https://goodfind.urbansafariwear.chatgpt.site';
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function detailHead(page,id){
  if(!Object.hasOwn(retailerMeta,id))return page;
  const product=retailerMeta[id],title=escapeHtml(product.title+' at '+product.store+' | Goodfind'),description=escapeHtml(product.description),canonical=origin+'/item?id='+encodeURIComponent(id);
  return page.replace(/<title>[^<]*<\/title>/,'<title>'+title+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+description+'">').replace('<meta name="robots" content="noindex,follow">','<link rel="canonical" href="'+canonical+'"><meta property="og:site_name" content="Goodfind"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+canonical+'"><meta property="og:type" content="website"><meta property="og:image" content="'+origin+'/assets/goodfind-social-showcase.jpg">');
}
function menuForSession(page,demo){
  const action=demo
    ? '<a data-menu-session data-exit-demo href="/#account">Log out of demo</a>'
    : '<a data-menu-session href="/signout-with-chatgpt?return_to=%2F%23account" target="_top">Log out</a>';
  if(demo){
    const label=demo==='steve'?'Steve Demo Account':'Anna Demo Account';
    page=page.replace(/(<a data-account-nav [^>]*>)Account<\/a>/,'$1'+label+'</a>');
  }
  return page.replace(/<a data-menu-session [^>]*>Log in<\/a>/,action);
}
function problem(request,status,title,message){
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'+title+' | Goodfind</title><link rel="stylesheet" href="/studio.css"><script src="/appearance.js?v=scopedlooks"></script></head><body class="studio-page"><main class="studio-story"><div class="story-title"><p>Goodfind</p><h1>'+title+'</h1></div><p>'+message+'</p><p><a href="/site-index">Browse the site index</a> · <a href="/?demo=anna#account">Explore the guest demo</a></p></main></body></html>';
  return new Response(request.method==='HEAD'?null:html,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    const path=url.pathname;
    if(path==='/api/inquiries')return handleProjectInquiry(request,env);
    if(path==='/api/account')return handleShopperAccount(request,env);
    if(path==='/api/ai-fitting'){
      const loadReference=key=>{const asset=assets[key];return asset?new Blob([Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0))],{type:asset.type}):undefined;};
      return handleAiFitting(request,env,{loadReference});
    }
    if(path==='/api/discovered')return handleDiscovered(request,env);
    if(path===shoppingPath)return handleShoppingSearch(request,env);
    if(request.method!=='GET'&&request.method!=='HEAD')return plain(405,'Method not allowed',{Allow:'GET, HEAD'});
    if(path.length>1&&path.endsWith('/')&&Object.hasOwn(routes,path.slice(0,-1))){
      return Response.redirect(new URL(path.slice(0,-1)+url.search,url),308);
    }
    if(path==='/sitemap.xml'){
      const paths=['/','/try-on','/photo-guide','/about','/brand-kit','/privacy','/terms','/site-index',...Object.keys(retailerMeta).map(id=>'/item?id='+encodeURIComponent(id))];
      return new Response(request.method==='HEAD'?null:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml','Cache-Control':'public,max-age=300'}});
    }
    const key=Object.hasOwn(routes,path)?routes[path]:path;
    if(!Object.hasOwn(assets,key))return request.headers.get('Accept')?.includes('text/html')?problem(request,404,'Page unavailable','This link may have moved. You can find the shopping studio and its features in the index.'):plain(404,'Page not found');
    const {type,text,base64,size,etag}=assets[key];
    // Demo pages always start with the fictional shopper, including for signed-in visitors.
    if(type.startsWith('text/html') && ['sara','anna','steve'].includes(url.searchParams.get('demo'))){
      const page=text;
      const html=menuForSession(page,url.searchParams.get('demo')).replace('<script src="/shopper-account.js?v=scopedlooks"></script>','').replace('<head>','<head><meta name="robots" content="noindex"><link rel="stylesheet" href="/sara-demo.css"><script src="/sara-demo.js?v=scopedlooks"></script>');
      return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':type,'Cache-Control':'private, no-store'}});
    }
    if(type.startsWith('text/html') && request.headers.has('oai-authenticated-user-id')){
      let page=menuForSession(text);
      if(page.includes('<script src="/shopper-account.js?v=scopedlooks"')){
        try{
          const account=await openShopperAccount(env.DB,request.headers.get('oai-authenticated-user-id'));
          account.label=request.headers.get('oai-authenticated-user-email') || '';
          const data=JSON.stringify(account).replaceAll('<','\\u003c');
          page=page.replace('<script src="/shopper-account.js?v=scopedlooks"',()=>'<script type="application/json" id="shopping-account">'+data+'</script><script src="/shopper-account.js?v=scopedlooks"');
        }catch{return problem(request,503,'Your account is temporarily unavailable','Refresh to try again, or explore a fictional demo profile while your account reconnects.');}
      }
      if(key==='/item.html')page=detailHead(page,url.searchParams.get('id'));
      return new Response(request.method==='HEAD'?null:page,{headers:{'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
    }
    if(key==='/item.html' && Object.hasOwn(retailerMeta,url.searchParams.get('id'))){
      const page=text;
      return new Response(request.method==='HEAD'?null:detailHead(page,url.searchParams.get('id')),{headers:{'Content-Type':type,'Cache-Control':'private,no-cache'}});
    }
    const headers={
      'Content-Type':type,
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':type.startsWith('text/html')?'private, no-cache':'public, max-age=300, must-revalidate',
      ETag:etag
    };
    if(request.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers});
    return new Response(request.method==='HEAD'?null:(text??Uint8Array.from(atob(base64), ch=>ch.charCodeAt(0))),{headers:{...headers,'Content-Length':String(size)}});
  }
};
