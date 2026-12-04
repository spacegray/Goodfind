(function(root){
  'use strict';
  const entries=[
    ['jacket-r','Cropped faux leather jacket','Fashion','Revolve',128,'Faux leather · size S','jacket leather cropped fitted small', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=650&q=80'],
    ['jacket-p','Cropped leather moto jacket','Fashion','Poshmark',75,'Leather · size S · pre-owned','jacket leather cropped fitted small','https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=650&q=80'],
    ['jacket-d','Fitted faux leather jacket','Fashion','Dolls Kill',98,'Faux leather · size S','jacket leather cropped fitted small','https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=650&q=80'],
    ['eye-t','Energizing eye masks · 24 pairs','Beauty','Target',24,'Gold eye masks · 24 pairs','grace stella energizing eye pads masks','https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=650&q=80'],
    ['eye-a','Energizing eye masks · 24 pairs','Beauty','Amazon',22,'Gold eye masks · 24 pairs','grace stella energizing eye pads masks','https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=650&q=80'],
    ['panties-n','Black cotton cropped top','Fashion','Nordstrom',18,'Cotton blend · size S','black cotton fitted top small','https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=650&q=80'],
    ['panties-a','Black ribbed cotton top','Fashion','Amazon',16,'Cotton blend · size S','black cotton fitted top small','https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=650&q=80'],
    ['socks-t','Warm boot socks · black 3-pack','Accessories','Target',20,'Black · 3 pairs','set black warm boot socks','https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=650&q=80'],
    ['socks-a','Black cozy boot socks · 3-pack','Accessories','Amazon',18,'Black · 3 pairs','set black warm boot socks','https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=650&q=80'],
    ['pumps-d','Black platform Mary Jane pumps','Accessories','Dolls Kill',89,'Black · size 7','black platform pumps shoes 7','assets/mary-jane-pumps.jpg'],
    ['pumps-r','Black platform pumps','Accessories','Revolve',148,'Black · size 7','black platform pumps shoes 7','assets/platform-pumps.jpg']
  ];
  const stores={Amazon:'https://www.amazon.com/s?k=',Revolve:'https://www.revolve.com/r/Search.jsp?search=', 'Dolls Kill':'https://www.dollskill.com/search?q=',Poshmark:'https://poshmark.com/search?query=',Target:'https://www.target.com/s?searchTerm=',Nordstrom:'https://www.nordstrom.com/sr?keyword='};
  const catalog=entries.map(([id,title,category,store,price,detail,tags,img])=>({id,title,category,store,price,detail,tags:tags.split(' '),img,badge:'Demo listing',delivery:null,rating:null,reviews:null,link:stores[store]+encodeURIComponent(title)}));
  const examples=[
{id:'linen',title:'The everyday linen shirt',category:'Fashion',price:64,delivery:3,rating:4.8,reviews:128,detail:'Linen blend · relaxed fit',tags:['linen','shirt','clothing','natural'],img:'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=650&q=80',badge:'A wardrobe favorite'},
{id:'serum',title:'The daily glow serum',category:'Beauty',price:38,delivery:2,rating:4.7,reviews:264,detail:'Skincare · daily ritual',tags:['beauty','skin','serum','cosmetics'],img:'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=650&q=80',badge:'The beauty edit'},
{id:'bag',title:'The anywhere shoulder bag',category:'Accessories',price:89,delivery:4,rating:4.9,reviews:89,detail:'Everyday bag · warm brown',tags:['bag','fashion','accessories'],img:'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=650&q=80',badge:'Everyday essential'},
{id:'vase',title:'The sculptural ceramic vase',category:'Home',price:32,delivery:5,rating:4.6,reviews:72,detail:'Home accent · ceramic',tags:['home','vase','ceramic','household'],img:'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=650&q=80',badge:'For your space'},
{id:'trousers',title:'The easy tailored trouser',category:'Fashion',price:76,delivery:3,rating:4.7,reviews:156,detail:'Tailored · versatile fit',tags:['pants','trousers','clothing','fashion'],img:'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=650&q=80',badge:'Wear on repeat'},
{id:'cream',title:'The little hand cream',category:'Beauty',price:24,delivery:2,rating:4.8,reviews:204,detail:'Body care · everyday',tags:['beauty','cream','cosmetics','skincare'],img:'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=650&q=80',badge:'A little luxury'},
{id:'shoes',title:'The weekend printed pumps',category:'Accessories',price:98,delivery:4,rating:4.6,reviews:64,detail:'Printed high-heel pumps',tags:['shoe','pump','heel','printed','fashion'],img:'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=650&q=80',badge:'The finishing touch'},
{id:'throw',title:'The soft woven throw',category:'Home',price:58,delivery:5,rating:4.8,reviews:91,detail:'Home textile · woven',tags:['home','throw','textile','household'],img:'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=650&q=80',badge:'For slower moments'}];
  const products=[...(root.GoodfindRetailerProducts||[]),...examples.map(p=>({...p,sample:true})),...catalog.map(p=>({...p,sample:true}))];
  function distinctBrowse(items){
    const photos=new Set(), seenIds=new Set();
    return items.filter(item=>{
      const key=item.img?.split(/[?#]/)[0];
      if(!key || photos.has(key) || seenIds.has(item.id))return false;
      photos.add(key);seenIds.add(item.id);return true;
    });
  }
  // Keep legacy IDs available in Saved, collections and existing looks. Only one card per image can enter the browse grid.
  const browseProducts=distinctBrowse(products);
  function itemUrl(id){return '/item.html?id='+encodeURIComponent(id);}
  const stop=new Set(['a','an','and','of','the','for','with','size','set','pair','pairs','in','my','show','me','find','some','please','looking','womens','mens','women','men']);
  const aliases={
    shoes:'shoe',footwear:'shoe',sneakers:'sneaker',trainers:'sneaker',trainer:'sneaker',
    flats:'flat',loafers:'loafer',pumps:'pump',heels:'heel',sandals:'sandal',boots:'boot',slippers:'slipper',
    shirts:'shirt',blouses:'blouse',dresses:'dress',skirts:'skirt',sweaters:'sweater',tops:'top',
    jackets:'jacket',trousers:'pants',trouser:'pants',jeans:'jean',tees:'tee',socks:'sock',panties:'panty',
    bags:'bag',purses:'bag',purse:'bag',totes:'tote',hoops:'hoop',earrings:'earring',pouches:'pouch',
    cleansers:'cleanser',serums:'serum',masks:'mask',pads:'pad',moisturizers:'moisturizer',
    notebooks:'notebook',books:'book',cases:'case',puzzles:'puzzle',journals:'journal',wallets:'wallet',sleeves:'sleeve',organizers:'organizer',organiser:'organizer',organisers:'organizer',bowls:'bowl',mugs:'mug',vases:'vase',carafes:'carafe',towels:'towel',lamps:'lamp',
    grey:'gray',colour:'color',accessory:'accessories',household:'home',
  };
  const taxonomy={
    sneaker:['shoe'],flat:['shoe'],loafer:['shoe'],pump:['shoe','heel'],heel:['shoe'],sandal:['shoe'],slipper:['shoe'],
    shirt:['top','clothing'],blouse:['shirt','top','clothing'],tee:['shirt','top','clothing'],
    sweater:['top','clothing'],dress:['clothing'],skirt:['clothing'],jean:['pants','clothing'],
    jacket:['clothing'],pants:['clothing'],tote:['bag'],crossbody:['bag'],hoop:['earring','jewelry'],earring:['jewelry'],
    cleanser:['skincare'],serum:['skincare'],moisturizer:['skincare'],
  };
  function words(text){
    return (String(text??'').normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu,'')
      .replace(/\b([a-z]+)[’']s\b/g,'$1').match(/[a-z0-9]+/g)||[])
      .filter(w=>!stop.has(w)).map(w=>Object.hasOwn(aliases,w)?aliases[w]:w);
  }
  function search(items,query){
    const requested=words(query);
    const terms=[...new Set(requested)];
    if(!terms.length)return String(query??'').trim()?[]:items.slice();
    return items.map((p,index)=>{
      const title=words(p.title);
      if(terms.includes('leather')&&!terms.includes('faux')&&!terms.includes('vegan')&&/\b(?:faux|vegan|synthetic)\s+leather\b/.test(String(p.title).toLowerCase()))return null;
      const tags=words((p.tags||[]).join(' '));
      const detail=words(p.detail);
      const categorization=words([p.category,p.store].join(' '));
      const related=new Set([...title,...tags].flatMap(w=>Object.hasOwn(taxonomy,w)?taxonomy[w]:[]));
      const scores=terms.map(t=>title.includes(t)?9:tags.includes(t)?6:categorization.includes(t)?5:detail.includes(t)?4:related.has(t)?3:0);
      if(scores.includes(0))return null;
      const contiguous=title.some((_,i)=>requested.every((t,j)=>title[i+j]===t));
      return {p,index,score:scores.reduce((a,b)=>a+b,0)+(contiguous?8:0)};
    }).filter(Boolean).sort((a,b)=>Number(a.p.sample)-Number(b.p.sample)||b.score-a.score||a.index-b.index).map(x=>x.p);
  }
  function groupByStore(items){return items.reduce((groups,p)=>{(groups[p.store||'Sample store']??=[]).push(p);return groups},{})}
  root.GoodfindCatalog={catalog,products,browseProducts,distinctBrowse,itemUrl,search,groupByStore};
})(typeof globalThis!=='undefined'?globalThis:this);
