const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../dist/list-search.js');
const {completion,attach,stateFor,createFallback}=globalThis.GoodfindListSearch;
test('only the current line is completed, without changing adjacent shopping items',()=>{
  const value='Black shoes\n  lin\nRed lipstick';
  const caret=value.indexOf('\nRed');
  const found=completion(value,caret,caret);
  assert.equal(value.slice(0,found.from)+found.replacement+value.slice(found.end),'Black shoes\n  Linen pants\nRed lipstick');
  assert.equal(completion(value,caret-1,caret-1),null);
  assert.equal(completion(value,caret-1,caret),null);
  assert.equal(completion('',0,0),null);
  assert.equal(completion('zz',2,2),null);
});
test('Tab accepts a visible suggestion once; Shift+Tab, composition and the next Tab are native',()=>{
  class TextArea extends EventTarget{
    value='lin';selectionStart=3;selectionEnd=3;
    setRangeText(text,from,end){
      this.value=this.value.slice(0,from)+text+this.value.slice(end);
      this.selectionStart=this.selectionEnd=from+text.length;
    }
  }
  function evt(key,props={}){
    return Object.assign(new Event('keydown',{cancelable:true}),{key},props);
  }
  const input=new TextArea(),button=new EventTarget(),strong={};
  button.querySelector=()=>strong;
  attach(input,button,()=>['Linen pants','Linen pants for spring'])();
  assert.equal(strong.textContent,'Linen pants');
  assert.equal(input.dispatchEvent(evt('Tab',{shiftKey:true})),true);
  assert.equal(input.dispatchEvent(evt('Tab',{isComposing:true})),true);
  assert.equal(input.dispatchEvent(evt('Tab')),false);
  assert.equal(input.value,'Linen pants');
  assert.equal(button.hidden,true);
  assert.equal(input.dispatchEvent(evt('Tab')),true);
});
test('submitted catalog searches can show shopping results alongside local matches; list matching uses online fallback',()=>{
  const args={query:'Linen pants',source:'list',count:0,filtered:false};
  assert.equal(stateFor(args),'Linen pants');
  assert.equal(stateFor({...args,source:'catalog',count:3}),'Linen pants');
  for(const change of [{source:'unknown'},{count:1},{filtered:true},{query:'…'},{query:' '}])
    assert.equal(stateFor({...args,...change}),'');
});
test('new search cancels stale results; changing other UI without changing query does not issue another request',async()=>{
  const renders=[], pending=[];
  const ui=createFallback({lookup:(query,signal)=>new Promise(resolve=>pending.push({query,signal,resolve})),render:(...args)=>renders.push(args)});
  ui.update('One');
  await Promise.resolve();
  ui.update('One');
  assert.equal(pending.length,1);
  ui.update('Two');
  await Promise.resolve();
  assert.equal(pending[0].signal.aborted,true);
  pending[1].resolve(['new']);
  pending[0].resolve(['old']);
  await new Promise(setImmediate);
  assert.deepEqual(renders.at(-1),['results',['new'],'Two']);
  ui.update('');
  assert.deepEqual(renders.at(-1),['idle',[]]);
});
test('empty, missing configuration and provider failure have different UI states',async()=>{
  const rendered=[];
  const ui=createFallback({lookup:async q=>{
    if(q!=='empty')throw Error(q);
    return [];
  },render:state=>rendered.push(state)});
  for(const q of ['empty','not-connected','temporary outage']){
    ui.update(q);
    await new Promise(setImmediate);
  }
  assert.deepEqual(rendered,['loading','empty','loading','not-connected','loading','unavailable']);
});
