(function(root){
  'use strict';
  const starter=['Linen pants','Everyday sunscreen','A gift for mom','Cropped leather jacket','Black platform pumps','Cotton T-shirt'];
  const clean=value=>String(value??'').trim().replace(/\s+/g,' ').slice(0,120);
  function completion(value,start,end,choices=starter){
    if(start!==end||start<1||(start<value.length&&value[start]!=='\n'))return null;
    const from=value.lastIndexOf('\n',start-1)+1;
    const full=value.slice(from,start), prefix=full.trimStart();
    if(prefix.length<2||prefix.length>120||prefix.trimEnd()!==prefix)return null;
    if(choices.some(c=>c.toLowerCase()===prefix.toLowerCase()))return null;
    const choice=choices.find(c=>c.length>prefix.length&&c.toLowerCase().startsWith(prefix.toLowerCase()));
    if(!choice)return null;
    return {from,end:start,replacement:full.slice(0,full.length-prefix.length)+choice,label:choice};
  }
  function attach(input,suggestion,choices){
    function get(){return completion(input.value,input.selectionStart,input.selectionEnd,choices());}
    function refresh(){
      const next=get();suggestion.hidden=!next;
      if(next)suggestion.querySelector('strong').textContent=next.label;
    }
    function accept(){
      const next=get();
      if(!next)return false;
      input.setRangeText(next.replacement,next.from,next.end,'end');
      suggestion.hidden=true;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      return true;
    }
    for(const name of ['input','focus','click','select','compositionend'])input.addEventListener(name,refresh);
    input.addEventListener('keyup',event=>{if(event.key.startsWith('Arrow')||['Home','End'].includes(event.key))refresh();});
    input.addEventListener('blur',()=>{if(!suggestion.matches(':focus'))suggestion.hidden=true;});
    suggestion.addEventListener('pointerdown',event=>event.preventDefault());
    suggestion.addEventListener('click',()=>{accept();input.focus();});
    input.addEventListener('keydown',event=>{
      if(event.key==='Tab'&&!event.shiftKey&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.isComposing&&!suggestion.hidden&&accept())event.preventDefault();
      if(event.key==='Escape'&&!suggestion.hidden){suggestion.hidden=true;event.stopPropagation();event.preventDefault();}
    });
    return refresh;
  }
  function stateFor({query,source,count,filtered}){
    return (source==='catalog'||(source==='list'&&!count&&!filtered))&&/[\p{L}\p{N}]/u.test(query)?clean(query):'';
  }
  function createFallback({lookup,render}){
    let active='', activeMode, controller, revision=0;
    return {
      update(query,mode){
        if(query===active&&mode===activeMode)return;
        active=query;activeMode=mode;controller?.abort();const request=++revision;
        if(!query){render('idle',[]);return;}
        const current=controller=new AbortController();
        const show=(status,rows)=>mode?render(status,rows,query,mode):render(status,rows,query);
        show('loading',[]);
        Promise.resolve().then(()=>current.signal.aborted?[]:lookup(query,current.signal,mode)).then(rows=>{
          if(request===revision)show(rows.length?'results':'empty',rows);
        }).catch(error=>{
          if(request===revision)show(['not-connected','limit'].includes(error?.message)?error.message:'unavailable',[]);
        });
      },
      retry(){const query=active;active='';this.update(query,activeMode);}
    };
  }
  root.GoodfindListSearch={starter,clean,completion,attach,stateFor,createFallback};
})(globalThis);
