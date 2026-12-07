(() => {
  const key='goodfind-appearance', modes=['system','light','dark'];
  const media=matchMedia('(prefers-color-scheme: dark)');
  let preference='system';
  try{const stored=globalThis.GoodfindDemo?.storage.getItem(key)??localStorage.getItem(key);if(modes.includes(stored))preference=stored;}catch{}
  function apply(){
    const resolved=preference==='system'?(media.matches?'dark':'light'):preference;
    document.documentElement.dataset.theme=resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',resolved==='dark'?'#191619':'#f8f6f1');
    document.querySelectorAll('[data-site-theme]').forEach(control=>control.value=preference);
  }
  apply();
  if(media.addEventListener)media.addEventListener('change',apply);else media.addListener(apply);
  document.addEventListener('DOMContentLoaded',apply);
  document.addEventListener('change',event=>{
    if(!event.target.matches('[data-site-theme]')||!modes.includes(event.target.value))return;
    preference=event.target.value;apply();
    try{(globalThis.GoodfindDemo?.storage??localStorage).setItem(key,preference);}catch{}
  });
  addEventListener('storage',event=>{if(!globalThis.GoodfindDemo&&(event.key===key||event.key===null)){preference=modes.includes(event.newValue)?event.newValue:'system';apply();}});
})();
