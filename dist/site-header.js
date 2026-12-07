(() => {
  const header=document.querySelector('.gf-header');
  if(!header)return;
  const menu=header.querySelector('details'),toggle=menu.querySelector('summary');
  function close(restoreFocus){
    if(!menu.open)return;
    menu.open=false;
    if(restoreFocus)toggle.focus({preventScroll:true});
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.open){e.preventDefault();close(true);}
  });
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))close(false);});
  document.addEventListener('focusin',e=>{if(!menu.contains(e.target))close(false);});
  menu.addEventListener('click',e=>{
    if(e.target.closest('a,button'))close(true);
  },true);
  window.addEventListener('pageshow',()=>close(false));
  function markCurrent(){
    const page=location.pathname.replace(/\.html$/,'').replace(/^\/index$/,'/');
    for(const link of header.querySelectorAll('nav a')){
      const url=new URL(link.href),dest=url.pathname.replace(/\.html$/,'');
      const active=dest===page && (url.hash?url.hash===location.hash:!url.search)&&!url.searchParams.has('panel');
      if(active)link.setAttribute('aria-current',url.hash?'location':'page');
      else link.removeAttribute('aria-current');
    }
  }
  markCurrent();
  window.addEventListener('hashchange',markCurrent);
  // The same menu choices also open the home page’s existing dialogs from other pages.
  if(document.querySelector('#pref-open')){
    document.addEventListener('DOMContentLoaded',()=>{
      const url=new URL(location.href),action=url.searchParams.get('panel');
      const id=action==='preferences'?'pref-open':action==='help'?'help-open':null;
      if(!id)return;
      url.searchParams.delete('panel');history.replaceState(null,'',url);
      toggle.focus({preventScroll:true});document.getElementById(id).click();
    });
  }
})();
