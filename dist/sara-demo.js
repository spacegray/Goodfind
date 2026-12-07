(() => {
  'use strict';
  // This script is included only on the public demo variant of a page.
  const url=new URL(location.href);
  const isSteve=url.searchParams.get('demo')==='steve';
  const slug=isSteve?'steve':'anna', name=isSteve?'Steve':'Anna';
  const prefix='goodfind-demo-v2:'+slug+':';
  const memory=new Map();
  const storage={
    getItem(key){if(memory.has(key))return memory.get(key);try{return sessionStorage.getItem(prefix+key);}catch{return null;}},
    setItem(key,value){try{sessionStorage.setItem(prefix+key,value);memory.delete(key);}catch{memory.set(key,value);}},
    removeItem(key){memory.delete(key);try{sessionStorage.removeItem(prefix+key);}catch{memory.set(key,null);}}
  };
  const shoppingKey='goodfind-v1', cartKey='goodfind-demo-checkout-v1', retailerKey='goodfind-retailer-cart-v1';
  const sampleLook=isSteve?'quince-mens-navy-teak':'quince-skirt-kaia-look';
  const lookPhoto='/assets/'+(isSteve?'winter-navy-teak':'quince-skirt-kaia-live')+'.webp';
  const list=isSteve?['Navy canvas overshirt','Teak cashmere crewneck','White high-top sneakers','Woven leather belt','Black rope cap']:['Cropped fitted leather jacket','Grace & Stella energizing eye pads','Black fitted cotton top','Black warm boot socks','Black platform pumps'];
  const lines=list.map((text,i)=>({id:slug+'-line-'+i,text,done:i===2}));
  const night=isSteve?['quince-edit-navy-canvas','quince-edit-cashmere-teak','quince-edit-black-rope-cap']:['quince-wine-silk-skirt','quince-black-kaia','micas-pointed-heels'];
  const wardrobe=isSteve?['quince-edit-white-high-top','quince-edit-bourbon-belt']:['everlane-white-linen-shirt','etsy-hammered-brass-hoops'];
  const seed={list:lines,savedLists:[{id:slug+'-weekend',name:isSteve?'Weekend layers':'Weekend shopping',items:lines}],
    favorites:[...night,...wardrobe],webFavorites:[],
    collections:[{id:slug+'-night',name:isSteve?'Weekender':'Cocktail hour',items:night},{id:slug+'-wardrobe',name:'On repeat',items:wardrobe}],
    outfit:isSteve?night:[night[0],night[1],wardrobe[1]],preferences:{priority:isSteve?'delivery':'price',interests:isSteve?['Fashion','Accessories']:['Fashion','Beauty','Accessories'],
      sampleProfile:isSteve?{name,clothingSize:'M',shoeSize:'10',occasions:['weekend travel','dinner'],interests:['menswear','layering'],materials:['cotton','cashmere','leather']}:{name,clothingSize:'S',shoeSize:'7',occasions:['going out','cocktail wear'],interests:['cosmetics','trendy'],materials:['cotton','modal','leather','rayon','faux leather'],ingredientPreference:'Prefers ingredient transparency'}}};
  const bio=isSteve?'Steve wears size M and a US 10 shoe. He looks for travel layers, cashmere and cotton, and prioritizes faster delivery.':'Anna wears size S and a US 7 shoe. She shops for cocktail looks and cosmetics, likes cotton and leather, and checks ingredient lists.';
  function reset(){
    storage.setItem(shoppingKey,JSON.stringify(seed));
    storage.setItem(cartKey,JSON.stringify({cart:[{id:'linen',quantity:1}],balance:20000,receipt:null}));
    storage.setItem(retailerKey,JSON.stringify(night.slice(0,2)));
    storage.removeItem('resume-step');
    storage.removeItem('hide-look');
    storage.removeItem('goodfind-appearance');
    storage.removeItem('folded');
    storage.removeItem('goodfind-closer-return');
  }
  if(storage.getItem(shoppingKey)===null){
    reset();
    if(!isSteve){
      try{
        const legacy='goodfind-sara-demo-v1:';
        const original=JSON.parse(sessionStorage.getItem(legacy+shoppingKey)||'null');
        if(original && Array.isArray(original.favorites) && Array.isArray(original.list)){
          if(original.preferences?.sampleProfile?.name==='Sara')original.preferences.sampleProfile.name=name;
          storage.setItem(shoppingKey,JSON.stringify(original));
          for(const key of [cartKey,retailerKey,'hide-look','folded']){
            const value=sessionStorage.getItem(legacy+key);if(value!==null)storage.setItem(key,value);
          }
        }
      }catch{/* New examples are ready if the previous demo data is unavailable. */}
    }
  }
  const mensItem='quince-edit-navy-canvas';
  const overlayItem=isSteve?mensItem:'baggu-fig-crescent-bag';
  // Keep previously shared links to the ninth tour stop on the same profile.
  if(isSteve && url.searchParams.get('step')==='9' && url.hash==='#listing-overlay' &&
      ['/try-on','/try-on.html'].includes(url.pathname) && url.searchParams.get('item')==='baggu-fig-crescent-bag'){
    url.searchParams.set('item',overlayItem);
    location.replace(url.href);
    return;
  }
  const sharedAccessories=new Set(['quince-avery-black-green','bellroy-slim-sleeve','baggu-black-cloud-carry-on','baggu-polka-dot-go-pouches']);
  function outfitSuggestions(pieces){
    const relevant=pieces.filter(piece=>{
      const tags=piece.tags??[];
      if(tags.includes('unisex')||sharedAccessories.has(piece.id))return true;
      return isSteve?tags.includes('menswear'):!tags.includes('menswear');
    });
    // The two pieces in this profile’s wardrobe complement its starter board.
    return [...wardrobe.flatMap(id=>relevant.filter(piece=>piece.id===id)),
      ...relevant.filter(piece=>!wardrobe.includes(piece.id))];
  }
  window.GoodfindDemo={storage,sampleLook,lookPhoto,name,outfitSuggestions,featuredEdit:isSteve?'mens':'womens'};
  window.GoodfindAccount={storage,signedIn:false};
  const steps=[
    ['Meet '+name,bio+' Open preferences to change the feed.','/#account'],
    ['Search and compare','Try “leather jacket” in search, or filter the gallery by store. Choose Compare on two or three finds to see their details together.','/#sample-catalog'],
    ['Check a retailer find','Review the details, save the piece, or visit the seller for current pricing and stock.','/item.html?id='+night[0]+'#item-main'],
    ['Find a gift','Browse gift picks by recipient or try one of the suggested gift searches.','/#gifts'],
    ['Work through a list',name+'’s five-item list is ready. Choose Find matches beside a piece, check it off, or save a new list. Unmatched items can show Google Shopping results.','/#list'],
    ['Organize favorites','Open one of the two saved collections. Try grouping finds by store, creating a collection, or adding a find from the gallery.','/#saved'],
    ['Build an outfit board','Three pieces are on the board. Add a piece, view them together, or save the look as a collection.','/#outfits'],
    ['Explore the Fitting Room','Switch sample looks to compare how the pieces work together. Personal-photo generation is a separate private pilot.',isSteve?'/try-on.html?item='+mensItem+'#mens-fitting':'/try-on.html?item=micas-corset&look=after-hours#micas-fitting'],
    ['Try a piece in 2D','Choose Use sample photo and adjust the cutout’s position, size or rotation. The Photo guide shows which photos work well.','/try-on.html?item='+overlayItem+'#listing-overlay'],
    ['Open a saved look','Tap the saved sample photo, zoom in, then choose Find pieces to pair to browse complementary products.','/try-on#my-outfits'],
    ['Try the demo checkout','Change quantities or place a sample order using demo credit. The retailer items below link out for actual purchases.','/cart.html#demo-cart-page']
  ];
  const pages=new Set(['/','/index.html','/item','/item.html','/try-on','/try-on.html','/cart','/cart.html','/photo-guide','/photo-guide.html','/about','/brand-kit','/privacy','/terms','/site-index']);
  const raw=url.searchParams.get('step');
  const index=raw && /^\d+$/.test(raw) && +raw>=1 && +raw<=steps.length ? +raw-1 : -1;
  let auto=url.searchParams.get('play')==='1' && index>=0;
  function demoUrl(path,step){
    const u=new URL(path,location.origin);
    u.searchParams.set('demo',slug);
    if(step>=0 && auto)u.searchParams.set('play','1');else u.searchParams.delete('play');
    if(step>=0)u.searchParams.set('step',String(step+1));
    else u.searchParams.delete('step');
    return u.pathname+u.search+u.hash;
  }
  function keepDemo(link){
    if(!link.hasAttribute('href')||link.hasAttribute('download')||link.hasAttribute('data-exit-demo'))return;
    const href=link.getAttribute('href');
    if(href.startsWith('#'))return;
    const u=new URL(link.href,location.href);
    if(u.origin!==location.origin||!pages.has(u.pathname)||u.searchParams.has('demo'))return;
    link.href=demoUrl(u.pathname+u.search+u.hash,-1);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('.test-user, [data-demo-launch], [data-copy-guest], [data-session-action]').forEach(el=>el.hidden=true);
    const note=document.querySelector('[data-account-note]');
    if(note){
      note.textContent=bio;
      document.querySelector('#account-title').textContent=name+'’s demo profile';
      const prefs=document.createElement('button');prefs.type='button';prefs.className='outline';prefs.textContent='Edit demo preferences';
      prefs.onclick=()=>document.querySelector('#pref-open').click();note.parentElement.after(prefs);
    }
    document.addEventListener('click',event=>{
      if(event.target.closest?.('[data-exit-demo]')&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)reset();
    },true);
    window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
    const toolbar=document.createElement('aside');toolbar.className='sara-guide';toolbar.setAttribute('aria-label',name+'’s demo');
    toolbar.innerHTML='<div class="sara-top"><strong></strong><span data-count></span><button type="button" data-fold aria-controls="sara-content">Minimize</button></div><div id="sara-content"><h2></h2><p></p><div class="sara-controls"></div></div>';
    const q=s=>toolbar.querySelector(s),actions=q('.sara-controls');
    q('strong').textContent=name+'’s demo';
    function link(text,href,cls){
      const a=document.createElement('a');a.textContent=text;a.href=href;if(cls)a.className=cls;actions.append(a);return a;
    }
    function button(text,fn){
      const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;actions.append(b);return b;
    }
    if(index>=0){
      q('[data-count]').textContent=(index+1)+' / '+steps.length;
      q('h2').textContent=steps[index][0];q('p').textContent=steps[index][1];
      if(index>0)link('Back',demoUrl(steps[index-1][2],index-1));
      link(index===steps.length-1?'Finish tour':'Next',index===steps.length-1?demoUrl('/#saved',-1):demoUrl(steps[index+1][2],index+1),'sara-primary');
      link('Explore freely',demoUrl(url.pathname+url.search+url.hash,-1));
    }else{
      q('h2').textContent='Explore as '+name;q('p').textContent='Try the saved finds and shopping lists. Your changes stay in this demo tab.';
      const resume=Number(storage.getItem('resume-step'));
      if(Number.isInteger(resume) && resume>0 && resume<=steps.length)link('Resume tour',demoUrl(steps[resume-1][2],resume-1));
      link('Guided tour',demoUrl(steps[0][2],0));
      link('Play auto tour',demoUrl(steps[0][2],0).replace('step=1','step=1&play=1'),'sara-primary');
      button('Reset demo',()=>{if(confirm('Restore '+name+'’s example data and clear your demo edits in this tab?')){reset();location.assign(demoUrl('/#account',-1));}});
    }
    link('Exit demo','/#account').setAttribute('data-exit-demo','');
    const fold=q('[data-fold]'),content=q('#sara-content');
    function folded(value){content.hidden=value;fold.textContent=value?'Open guide':'Minimize';fold.setAttribute('aria-expanded',String(!value));}
    folded(index===-1 && storage.getItem('folded')==='yes');
    fold.onclick=()=>{folded(!content.hidden);storage.setItem('folded',content.hidden?'yes':'no');};
    document.body.append(toolbar);
    if(index>=0){
      storage.setItem('resume-step',String(index+1));
      const root=document.documentElement;
      root.classList.add('tour-active');
      const targetId=steps[index][2].split('#')[1];
      const target=document.getElementById(targetId);
      if(target){
        if(target.matches('details'))target.open=true;
        target.classList.add('tour-target');
        const reveal=()=>target.scrollIntoView({block:'start',behavior:'instant'});
        if(target.getClientRects().length)reveal();
        else{const observer=new MutationObserver(()=>{if(target.getClientRects().length){observer.disconnect();reveal();}});observer.observe(target,{attributes:true});}
      }
      const next=q('.sara-primary');
      let moving=false;
      function travel(href){
        if(moving)return;
        moving=true;
        if(index===steps.length-1 && href===next.href)storage.removeItem('resume-step');
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){location.assign(href);return;}
        root.classList.add('tour-leaving');
        setTimeout(()=>location.assign(href),150);
      }
      toolbar.addEventListener('click',event=>{
        const a=event.target.closest('a');
        if(a && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey){event.preventDefault();travel(a.href);}
      });
      const controls=q('.sara-controls');
      let playing=auto, remaining=18000,last=performance.now();
      const play=button(playing?'Pause auto tour':'Play auto tour',()=>{
        playing=!playing;
        remaining=18000;last=performance.now();
        sync();
      });
      controls.insertBefore(play,next);
      const hint=document.createElement('small');hint.className='tour-clock';actions.after(hint);
      function sync(){
        auto=playing;
        play.textContent=playing?'Pause auto tour':'Play auto tour';
        play.setAttribute('aria-pressed',String(playing));
        const here=new URL(location.href);
        if(playing)here.searchParams.set('play','1');else here.searchParams.delete('play');
        history.replaceState(null,'',here);
        for(const a of actions.querySelectorAll('a')){
          const u=new URL(a.href);
          if(!u.searchParams.has('step'))continue;
          if(playing)u.searchParams.set('play','1');else u.searchParams.delete('play');
          a.href=u.href;
        }
        hint.textContent=playing?'Auto tour · advances after 18 idle seconds. Interact to take more time.':'Move at your own pace.';
      }
      sync();
      const extend=()=>{remaining=18000;last=performance.now();};
      for(const event of ['pointerdown','keydown','input','change','wheel','touchmove'])document.addEventListener(event,extend,{capture:true,passive:true});
      document.addEventListener('visibilitychange',()=>{last=performance.now();});
      setInterval(()=>{
        const now=performance.now(),delta=now-last;last=now;
        const focused=document.activeElement?.shadowRoot?.activeElement||document.activeElement;
        const editing=focused?.matches('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable=true]');
        if(!playing || moving || document.hidden || document.querySelector('dialog[open]') || editing)return;
        remaining-=Math.min(delta,1000);
        if(remaining<=0)travel(next.href);
      },300);
      window.addEventListener('pageshow',()=>{moving=false;root.classList.remove('tour-leaving');extend();});
    }
    const resize=()=>document.documentElement.style.setProperty('--sara-height',toolbar.offsetHeight+'px');
    new ResizeObserver(resize).observe(toolbar);resize();
    const updateLinks=el=>{if(el.matches?.('a[href]'))keepDemo(el);el.querySelectorAll?.('a[href]').forEach(keepDemo);};
    updateLinks(document.body);
    new MutationObserver(mutations=>{for(const m of mutations){if(m.type==='attributes')keepDemo(m.target);else m.addedNodes.forEach(updateLinks);}})
      .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
    if(index===6 && location.hash==='#outfits'){const board=document.querySelector('#outfits');if(board)board.open=true;}
  });
})();
