import {buildHeaders} from './build-header.mjs';
import {createHash} from 'node:crypto';
import {mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import '../dist/retailer-products.js';
import {gzipSync} from 'node:zlib';

// Keep serving the established static site from the Worker; no third-party asset host or install required.
const mime={'.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
buildHeaders();
const assets=Object.create(null);
function collect(dir,base=''){
  for(const file of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
    if(file.name.startsWith('.')||(!base&&file.name==='server'))continue;
    const rel=base+'/'+file.name;
    if(file.isDirectory()){collect(join(dir,file.name),rel);continue;}
    const type=mime[extname(file.name)];
    if(!file.isFile()||!type)throw Error('Unsupported Goodfind asset '+rel);
    const bytes=readFileSync(join(dir,file.name));
    const etag='"'+createHash('sha256').update(bytes).digest('hex').slice(0,32)+'"';
    const content=type.includes('charset=utf-8')?{text:bytes.toString('utf8')}:{base64:bytes.toString('base64')};
    assets[rel]={type,size:bytes.length,etag,...content};
  }
}
collect('dist');
if(!assets['/index.html'])throw Error('Missing index page');
const retailerMeta=Object.fromEntries(globalThis.GoodfindRetailerProducts.map(product=>[product.id,{title:product.title,description:product.description||product.detail,store:product.store}]));
const assetModule='const assets='+JSON.stringify(assets)+';\nconst retailerMeta='+JSON.stringify(retailerMeta)+';\n';
const sources=['dist/product-search.js','dist/web-favorites.js','server/shopper-account.mjs','server/inquiry-attachment.mjs','server/project-inquiries.mjs','server/shopping-search.mjs','server/discovered-products.mjs','dist/mens-custom-items.mjs','dist/micas-studio-data.mjs','server/photo-screening.mjs','server/ai-fitting.mjs'];
const api=sources.map(file=>readFileSync(file,'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,'')).join('\n');
const worker=readFileSync('worker/index.mjs','utf8').replace(/^import .*;\n/gm,'');
const bundle=assetModule+api+'\n'+worker;
const zipped=gzipSync(bundle).byteLength;
if(zipped>2_900_000)throw Error('Worker artifact exceeds 2.9 MB compressed');
rmSync('dist/server',{recursive:true,force:true});
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js',bundle);
console.log('Packaged '+Object.keys(assets).length+' assets into '+zipped+' compressed bytes');
