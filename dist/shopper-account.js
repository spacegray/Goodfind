(() => {
  'use strict';
  if(window.GoodfindDemo)return;
  const node=document.getElementById('shopping-account');
  const account=node ? JSON.parse(node.textContent) : null;
  const key='goodfind-v1';
  let committed=JSON.stringify(account?.state || {}), draft=committed;
  let writing=false, error='', stale=false;
  function status(){
    const bar=document.getElementById('account-sync');
    if(!bar)return;
    bar.hidden=!writing&&!error;
    bar.querySelector('span').textContent=error || 'Saving to your account…';
    bar.querySelector('button').hidden=!error;
    bar.querySelector('button').textContent=stale?'Reload account':'Retry save';
  }
  function leaving(e){if(draft!==committed){e.preventDefault();e.returnValue='';}}
  async function flush(){
    if(writing||stale||draft===committed)return;
    writing=true;error='';status();
    try{
      while(draft!==committed){
        const snapshot=draft;
        const res=await fetch('/api/account',{method:'PUT',credentials:'same-origin',headers:{
          'Content-Type':'application/json','If-Match':account.revision},body:snapshot});
        if(!res.ok){
          stale=[401,409].includes(res.status);
          throw new Error(stale?'Your session or account changed. Reload to use the latest saves.':
            [413,422].includes(res.status)?'These changes exceed the account limits. Reduce your saved items and try again.':'Changes are waiting to save. Check your connection.');
        }
        account.revision=(await res.json()).revision;
        committed=snapshot;
      }
    }catch(e){error=e instanceof TypeError?'Changes are waiting to save. Check your connection.':e.message;}
    finally{writing=false;status();if(draft===committed)window.removeEventListener('beforeunload',leaving);}
  }
  const storage={
    getItem(k){return k===key&&account?draft:localStorage.getItem(account?'goodfind:'+account.lookScope+':'+k:k);},
    setItem(k,v){
      if(k!==key||!account){localStorage.setItem(account?'goodfind:'+account.lookScope+':'+k:k,v);return;}
      draft=v;
      window.addEventListener('beforeunload',leaving);
      void flush();
    }
  };
  window.GoodfindAccount={storage,signedIn:!!account,lookScope:account?.lookScope};
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  window.addEventListener('online',()=>{if(account)void flush();});
  document.addEventListener('visibilitychange',async()=>{
    if(document.hidden || writing || draft!==committed)return;
    try{
      const response=await fetch('/api/account',{cache:'no-store'});
      if(writing || draft!==committed)return;
      if(response.status===401 && account){location.reload();return;}
      if(response.ok){
        const latest=await response.json();
        if(!writing && draft===committed && latest.revision!==account?.revision)location.reload();
      }
    }catch{/* Offline tabs retain their current view. */}
  });
  document.addEventListener('DOMContentLoaded',()=>{
    const bar=document.createElement('div');
    bar.id='account-sync';bar.hidden=true;
    const label=document.createElement('span');
    label.setAttribute('role','status');
    const button=document.createElement('button');
    button.type='button';
    button.onclick=()=>{if(stale)location.reload();else void flush();};
    bar.append(label,button);document.body.append(bar);status();
    const action=document.querySelector('[data-session-action]');
    if(!action||!account)return;
    action.href='/signout-with-chatgpt?return_to=%2F%23account';
    action.textContent='Sign out';
    document.querySelector('[data-account-note]').textContent=(account.label?'Signed in as '+account.label+'. ':'Signed in. ')+'Your shopping lists, favorites, collections, outfit board and preferences save to your Goodfind account.';
    const cta=document.querySelector('[data-account-nav]');
    if(cta)cta.textContent='Account';
    let guest;
    try{guest=JSON.parse(localStorage.getItem(key)||'null');}catch{}
    const meaningful=s=>s && (['favorites','list','savedLists','collections','outfit','webFavorites'].some(k=>s[k]?.length) || s.preferences?.interests?.length || (s.preferences?.priority && s.preferences.priority!=='recommended'));
    const copy=document.querySelector('[data-copy-guest]');
    if(!meaningful(guest)||meaningful(account.state))return;
    copy.hidden=false;
    copy.onclick=async()=>{
      if(!confirm('Copy the guest shopping data on this device into your signed-in account?'))return;
      // A first import never replaces account activity made since this page opened.
      if(writing||meaningful(JSON.parse(draft))){copy.hidden=true;return;}
      draft=JSON.stringify(guest);window.addEventListener('beforeunload',leaving);
      await flush();
      if(!error)location.reload();
    };
  });
})();
