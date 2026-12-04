import {handleAiFitting} from '../server/ai-fitting.mjs';
import {handleShoppingSearch} from '../server/shopping-search.mjs';
import {handleDiscovered} from '../server/discovered-products.mjs';
import {assets} from './assets.generated.mjs';

const shoppingPath='/api/shopping-search';
const plain=(status,value,headers={})=>new Response(value,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...headers}});
const routes=Object.freeze({
  '/':'/index.html',
  '/item':'/item.html',
  '/cart':'/cart.html',
  '/try-on':'/try-on.html',
  '/photo-guide':'/photo-guide.html',
  '/mobile':'/mobile.html'
});

export default {
  async fetch(request,env){
    const url=new URL(request.url);
    const path=url.pathname;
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
    const key=Object.hasOwn(routes,path)?routes[path]:path;
    if(!Object.hasOwn(assets,key))return plain(404,'Page not found');
    const {type,base64,size,etag}=assets[key];
    const headers={
      'Content-Type':type,
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':type.startsWith('text/html')?'no-cache':'public, max-age=300, must-revalidate',
      ETag:etag
    };
    if(request.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers});
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(base64), ch=>ch.charCodeAt(0)),{headers:{...headers,'Content-Length':String(size)}});
  }
};
