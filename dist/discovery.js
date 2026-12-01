(function(root){
  'use strict';
  const groups=[
    ['skirt','midi','jeans','denim','trouser','trousers','pants','pleats'],
    ['shirt','button','top','sweater','knit','crewneck','jacket','moto'],
    ['bag','purse','tote','crossbody'],['hoop','hoops','earrings','jewelry'],
    ['scrunchie','hair','tie'],['pumps','pump','loafer','shoes','socks'],
    ['cleansing','cleanser','skincare','balm','serum','cream'],
    ['eyeshadow','brush','shadow','lip','makeup','gloss'],
    ['lamp','light'],['mug','coffee','tea'],['storage','container','kitchen','spoons','bake'],
  ];
  const ignore=new Set(['fashion','clothing','beauty','home','accessories','sample','wear','lifestyle','fitted','relaxed','small','large','natural','size','set','black','white','blue','neutral','daily','everyday','gold','cream','travel','cream']);
  const terms=p=>new Set((p.tags||[]).map(x=>x.toLowerCase()).filter(x=>x.length>2&&!ignore.has(x)));
  const signals=p=>{
    const raw=new Set((p.tags||[]).map(x=>x.toLowerCase()));
    return {terms:terms(p),groups:new Set(groups.flatMap((group,i)=>group.some(t=>raw.has(t))?[i]:[]))};
  };
  const photoKey=p=>p.img?.split(/[?#]/)[0];
  const overlap=(a,b)=>[...a].filter(x=>b.has(x)).length;
  function tryOnUrl(product) {
    return ['Fashion','Accessories'].includes(product?.category) && /^[a-z0-9-]+$/.test(product.id)
      ? '/try-on.html?item='+encodeURIComponent(product.id) : null;
  }
  function recommend(catalog,current,favorites){
    if(!current)return [];
    const liked=new Set(Array.isArray(favorites)?favorites:[]);
    const source=signals(current);
    const history=catalog.filter(p=>liked.has(p.id)&&p.id!==current.id).map(p=>({p,tags:signals(p)}));
    const score=(a,b)=>4*overlap(a.terms,b.terms)+6*overlap(a.groups,b.groups);
    const ranked=catalog.filter(p=>p.id!==current.id&&!liked.has(p.id)&&photoKey(p)&&photoKey(p)!==photoKey(current)).map(p=>{
      const tags=signals(p);
      const context=score(source,tags)+(current.category===p.category?3:0);
      const favorite=Math.max(0,...history.map(f=>f.p.category===p.category?score(f.tags,tags):0));
      return {product:p,context,favorite};
    });
    const compare=(a,b)=>Number(a.product.sample)-Number(b.product.sample)||a.product.title.localeCompare(b.product.title);
    const contextual=ranked.filter(r=>r.product.category===current.category).sort((a,b)=>(b.context+Math.min(b.favorite,5))-(a.context+Math.min(a.favorite,5))||compare(a,b));
    const personalized=ranked.filter(r=>r.favorite>=6).sort((a,b)=>b.favorite-a.favorite||b.context-a.context||compare(a,b));
    const selected=[], ids=new Set(), photos=new Set();
    function add(row,reason){
      const {product}=row, image=photoKey(product);
      if(ids.has(product.id)||photos.has(image)||selected.length===4)return false;
      photos.add(image);ids.add(product.id);selected.push({product,reason});return true;
    }
    for(const row of contextual){if(selected.length>=2)break;add(row,'similar');}
    const fromFavorites=personalized.find(r=>!ids.has(r.product.id)&&!photos.has(photoKey(r.product)));
    if(fromFavorites)add(fromFavorites,'favorites');
    for(const row of contextual){if(selected.length===4)break;add(row,'similar');}
    return selected;
  }
  root.GoodfindDiscovery={recommend,tryOnUrl};
})(globalThis);
