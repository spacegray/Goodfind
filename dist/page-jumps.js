(function(root){
  'use strict';
  // Skip the section already at the top of the viewport and any hidden sections.
  function nextIndex(offsets,remaining){
    return remaining<=2?-1:offsets.findIndex(offset=>offset>24);
  }
  function overlapsDock(bottom,top,viewportHeight,dockHeight){
    return top<viewportHeight&&bottom>viewportHeight-dockHeight-8;
  }
  root.GoodfindPageJumps={nextIndex,overlapsDock};
  if(!root.document)return;
  const nav=document.querySelector('#page-jumps');
  if(!nav)return;
  const top=document.querySelector('#jump-top');
  const next=document.querySelector('#jump-next');
  const protectedControls=[...document.querySelectorAll("#search-form,#query-suggestion")];
  const stops=[...document.querySelectorAll('[data-page-stop]')];
  const visibleStops=()=>stops.filter(section=>!section.hidden);
  const currentNext=()=>{
    const targets=visibleStops();
    const remaining=document.documentElement.scrollHeight-window.innerHeight-window.scrollY;
    return targets[nextIndex(targets.map(section=>section.getBoundingClientRect().top),remaining)];
  };
  function go(target){
    const heading=target.querySelector('h1,h2')||target;
    if(!heading.hasAttribute('tabindex'))heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function update(){
    top.disabled=window.scrollY<=2;
    next.disabled=!currentNext();
    const viewportHeight=window.visualViewport?.height||window.innerHeight;
    const dockHeight=nav.offsetHeight||50;
    const overSearch=protectedControls.some(control=>{
      const {top,bottom,height}=control.getBoundingClientRect();
      return height>0&&overlapsDock(bottom,top,viewportHeight,dockHeight);
    });
    nav.toggleAttribute('data-over-search',overSearch);
  }
  top.addEventListener('click',()=>go(document.querySelector('#page-top')));
  next.addEventListener('click',()=>{const target=currentNext();if(target)go(target);});
  let frame=0;
  function schedule(){
    if(frame)return;
    frame=window.requestAnimationFrame(()=>{frame=0;update();});
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  document.querySelector('#query')?.addEventListener('input',schedule);
  for(const event of ['resize','load','pageshow','hashchange'])window.addEventListener(event,schedule);
  // Search and gift filters can move the later sections without scrolling the page.
  if(typeof ResizeObserver==='function')new ResizeObserver(schedule).observe(document.querySelector('main'));
  nav.hidden=false;
  update();
})(globalThis);
