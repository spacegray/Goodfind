(function(root){
  'use strict';
  const stop=new Set(['a','an','and','of','the','for','with','size','set','pair','pairs','in','my','show','me','find','some','please','looking','womens','mens','women','men']);
  const aliases={
    shoes:'shoe',footwear:'shoe',sneakers:'sneaker',trainers:'sneaker',trainer:'sneaker',
    flats:'flat',loafers:'loafer',pumps:'pump',heels:'heel',sandals:'sandal',boots:'boot',slippers:'slipper',
    shirts:'shirt',blouses:'blouse',dresses:'dress',skirts:'skirt',sweaters:'sweater',tops:'top',
    jackets:'jacket',trousers:'pants',trouser:'pants',jeans:'jean',tees:'tee',socks:'sock',panties:'panty',
    bags:'bag',purses:'bag',purse:'bag',totes:'tote',hoops:'hoop',earrings:'earring',pouches:'pouch',
    cleansers:'cleanser',serums:'serum',masks:'mask',pads:'pad',moisturizers:'moisturizer',
    notebooks:'notebook',books:'book',cases:'case',puzzles:'puzzle',journals:'journal',wallets:'wallet',sleeves:'sleeve',organizers:'organizer',organiser:'organizer',organisers:'organizer',bowls:'bowl',mugs:'mug',vases:'vase',carafes:'carafe',towels:'towel',lamps:'lamp',
    shades:'sunglasses',sunnies:'sunglasses',eyeglasses:'eyewear',handbag:'bag',handbags:'bag',
    cardholder:'wallet',cardholders:'wallet',rucksacks:'backpack',rucksack:'backpack',knits:'knit',
    pullovers:'pullover',jumpers:'sweater',jumper:'sweater',sweatshirts:'sweatshirt',hoodies:'hoodie',
    slacks:'pants',denims:'denim',kicks:'sneaker',sneaks:'sneaker',
    carryall:'tote',carryalls:'tote',moisturiser:'moisturizer',jewellery:'jewelry',makeup:'cosmetics',
    overshirts:'overshirt',shacket:'overshirt',shackets:'overshirt',belts:'belt',caps:'cap',hats:'hat',
    braided:'woven',slim:'fitted',warmth:'warm',thermal:'warm',patches:'patch',energising:'energizing',
    grey:'gray',colour:'color',accessory:'accessories',household:'home',
  };
  const taxonomy={
    sneaker:['shoe'],flat:['shoe'],loafer:['shoe'],pump:['shoe','heel'],heel:['shoe'],sandal:['shoe'],slipper:['shoe'],
    shirt:['top','clothing'],blouse:['shirt','top','clothing'],tee:['shirt','top','clothing'],
    sweater:['top','clothing'],dress:['clothing'],skirt:['clothing'],jean:['pants','clothing'],
    jacket:['clothing'],pants:['clothing'],tote:['bag'],crossbody:['bag'],hoop:['earring','jewelry'],earring:['jewelry'],
    cardigan:['knitwear','layering','sweater'],crewneck:['knitwear'],cashmere:['knitwear'],
    hoodie:['sweatshirt','layering'],overshirt:['outerwear','layering'],coat:['outerwear'],
    sunglasses:['eyewear'],carryon:['luggage'],weekender:['luggage','travel'],
    bracelet:['jewelry'],necklace:['jewelry'],mug:['drinkware'],carafe:['drinkware'],bowl:['tableware'],
    cleanser:['skincare'],serum:['skincare'],moisturizer:['skincare'],
  };
  function words(text){
    return (String(text??'').normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu,'')
      .replace(/\bt[ -]?shirts?\b/g,'tee').replace(/\bsun glasses\b/g,'sunglasses')
      .replace(/\bcrew[ -]+necks?\b/g,'crewneck').replace(/\bhigh[ -]?tops?\b/g,'high top')
      .replace(/\b(?:form[ -]fitting|slim[ -]fit(?:ting)?)\b/g,'fitted')
      .replace(/\b(?:under[ -]?)?eye[ -]+(?:pads?|patch(?:es)?)\b/g,'eye patch')
      .replace(/\bhand bags?\b/g,'bag').replace(/\bmake[ -]up\b/g,'cosmetics')
      .replace(/\b([a-z]+)[’']s\b/g,'$1').match(/[a-z0-9]+/g)||[])
      .filter(w=>!stop.has(w)).map(w=>Object.hasOwn(aliases,w)?aliases[w]:w);
  }

  // One insertion, deletion, substitution or adjacent transposition.
  function oneEdit(a,b){
    if(Math.abs(a.length-b.length)>1)return false;
    if(a.length>b.length)return oneEdit(b,a);
    let i=0;
    while(i<a.length && a[i]===b[i])i++;
    if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  }
  const indexes=new WeakMap();
  function indexFor(p){
    if(indexes.has(p))return indexes.get(p);
    const title=words(p.title),tags=words((p.tags||[]).join(' '));
    const fields=[title,tags,words([p.category,p.store].join(' ')),words(p.detail),
      [...title,...tags].flatMap(w=>Object.hasOwn(taxonomy,w)?taxonomy[w]:[])];
    const weights=new Map();
    fields.forEach((field,i)=>field.forEach(w=>{
      if(!weights.has(w))weights.set(w,[9,6,5,4,3][i]);
    }));
    const index={title,weights};
    indexes.set(p,index);
    return index;
  }
  function search(items,query){
    const terms=[...new Set(words(query))];
    if(!terms.length)return String(query??'').trim()?[]:items.slice();
    const vocab=new Set();
    for(const p of items)for(const w of indexFor(p).weights.keys())vocab.add(w);
    const candidates=terms.map(t=>{
      if(vocab.has(t))return [[t,0]];
      if(t.length<3 || !/^[a-z]+$/.test(t))return [];
      const result=[];
      for(const w of vocab){
        if(w.startsWith(t))result.push([w,1]);
        else if(t.length>=5 && (oneEdit(t,w)||(t.endsWith('s')&&oneEdit(t.slice(0,-1),w))))result.push([w,2]);
      }
      return result;
    });
    if(candidates.some(group=>!group.length))return [];
    return items.flatMap((p,index)=>{
      const {title,weights}=indexFor(p);
      if(candidates.some(group=>group.some(([w])=>w==='leather'))&&!terms.includes('faux')&&!terms.includes('vegan')&&/\b(?:faux|vegan|synthetic)\s+leather\b/i.test(p.title))return [];
      let score=0;
      for(const group of candidates){
        let best=0;
        for(const [word,penalty] of group){
          if(weights.has(word))best=Math.max(best,weights.get(word)-penalty);
        }
        if(!best)return [];
        score+=best;
      }
      if(title.some((_,i)=>terms.every((t,j)=>title[i+j]===t)))score+=8;
      return [{p,index,score}];
    }).sort((a,b)=>Number(!!a.p.sample)-Number(!!b.p.sample)||b.score-a.score||a.index-b.index).map(x=>x.p);
  }
  // Each alternative keeps the product type and all constraints outside this rule.
  const nearbyRules=[
    {type:'jacket', modifiers:['fitted','cropped']},
    {type:'overshirt', modifiers:['navy','canvas']},
    {type:'crewneck', modifiers:['teak'], broader:{teak:'brown'}},
  ];
  search.closeMatches=function(items,query,direct){
    const target=4,real=direct.filter(p=>!p.sample);
    if(real.length>=target)return [];
    const terms=words(query),rule=nearbyRules.find(rule=>terms.includes(rule.type));
    if(!rule)return [];
    const modifiers=rule.modifiers.filter(word=>terms.includes(word));
    const candidates=items.filter(p=>!p.sample);
    const seen=new Set(direct.map(p=>p.img?.split(/[?#]/)[0]||p.id)), close=[];
    for(const specific of [true,false]){
      for(const modifier of modifiers){
        const replacement=specific?rule.broader?.[modifier]:'';
        if(specific&&!replacement)continue;
        const alternative=terms.map(t=>t===modifier?replacement:t).filter(Boolean).join(' ');
        for(const p of search(candidates,alternative)){
          const key=p.img?.split(/[?#]/)[0]||p.id;
          if(seen.has(key))continue;
          seen.add(key);
          close.push(p);
          if(close.length===6)return close;
        }
      }
    }
    return close;
  };
  root.GoodfindProductSearch=search;
})(globalThis);
