'use strict';
(() => {
  const model=GoodfindDemoCart;
  const items=model.catalog(GoodfindCatalog.products);
  const store=model.createStore({storage:()=>globalThis.GoodfindDemo?.storage??globalThis.GoodfindAccount?.storage??localStorage,items,locks:navigator.locks,
    notify:()=>window.dispatchEvent(new Event('goodfind-demo-cart-change'))});
  const $=(s)=>document.querySelector(s);
  const page=$('#demo-cart-page');
  const itemButton=$('#item-demo-add');
  const id=new URLSearchParams(location.search).get('id');
  const status=page?$('#cart-status'):$('#item-demo-status')||$('#demo-cart-status');
  let busy=false, current;
  const make=(tag,text,attrs={})=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
    return el;
  };
  function itemNode(p,quantity){
    const wrap=make('li',null,{'class':quantity?'cart-line':'cart-pick'});
    const img=make('img',null,{src:p.img,alt:'',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer',width:96,height:96});
    const info=make('div',null,{'class':'cart-item-text'});
    info.append(make('a',p.title,{href:GoodfindCatalog.itemUrl(p.id)}),make('p',model.money(p.cents)+(quantity?' per item':' demo price')));
    wrap.append(img,info);
    if(!quantity){
      wrap.append(make('button','Add to demo cart',{'type':'button','class':'outline','data-demo-add':p.id,'aria-label':'Add '+p.title+' to demo cart'}));
      return wrap;
    }
    const options=make('div',null,{'class':'cart-item-controls'});
    const label=make('label','Quantity');
    const select=make('select',null,{'data-demo-quantity':p.id,'aria-label':'Quantity for '+p.title});
    for(let q=1;q<=model.MAX;q++)select.append(make('option',q,{value:q}));
    select.value=quantity;
    label.append(select);
    options.append(label,make('button','Remove',{'type':'button','data-demo-remove':p.id,'aria-label':'Remove '+p.title}),make('strong',model.money(p.cents*quantity)));
    wrap.append(options);
    return wrap;
  }
  function render(){
    try{current=store.read();}catch{current=null;}
    const count=current?model.order(current,items).count:0;
    for(const badge of document.querySelectorAll('[data-demo-count]'))badge.textContent=count?' ('+count+')':'';
    if(!page)return;
    const action=$('#cart-checkout');
    if(!current){
      $('#cart-unavailable').hidden=false;
      action.disabled=true;return;
    }
    $('#cart-unavailable').hidden=true;
    const invoice=model.order(current,items);
    $('#cart-count').textContent=invoice.count+' '+(invoice.count===1?'item':'items');
    $('#cart-lines').replaceChildren(...invoice.lines.map(row=>itemNode(row.product,row.quantity)));
    $('#cart-empty').hidden=invoice.count!==0;
    $('#cart-balance').textContent=model.money(current.balance);
    $('#cart-subtotal').textContent=model.money(invoice.total);
    $('#cart-remaining-row').hidden=!!invoice.shortfall;
    $('#cart-remaining').textContent=model.money(invoice.remaining);
    $('#cart-shortfall').hidden=!invoice.shortfall;
    $('#cart-shortfall').textContent=invoice.shortfall?model.money(invoice.shortfall)+' over your demo balance. Remove an item or lower a quantity.':'';
    action.disabled=busy||!invoice.count||!!invoice.shortfall;
    $('#cart-receipt').hidden=!current.receipt;
    if(current.receipt){
      const r=current.receipt;
      $('#cart-receipt-copy').textContent=r.id+' · '+r.count+' '+(r.count===1?'item':'items')+' · '+model.money(r.total)+' demo credit used.';
      $('#cart-receipt-balance').textContent=model.money(r.remaining)+' demo credit left after this order.';
    }
  }
  async function commit(action){
    if(busy)return;
    busy=true;
    const result=await store.change(action);
    busy=false;
    render();
    if(status)status.textContent=result.message;
    if(!page)return;
    if(action.type==='checkout'&&result.changed)$('#cart-receipt-title').focus();
    if(action.type==='quantity'){
      const next=$('[data-demo-quantity="'+action.id+'"]');
      (next||$('#cart-lines [data-demo-quantity]')||$('#cart-start-title')).focus();
    }
    if(action.type==='reset'&&result.changed){$('#cart-reset-menu').open=false;$('#cart-title').focus();}
  }
  if(itemButton&&items.has(id)){
    itemButton.hidden=false;
    $('#item-demo-entry').hidden=false;
    itemButton.addEventListener('click',()=>commit({type:'add',id}));
  }
  if(page){
    $('#cart-picks').replaceChildren(...['linen','bag','serum'].filter(id=>items.has(id)).map(id=>itemNode(items.get(id))));
    page.addEventListener('click',e=>{
      const el=e.target.closest('button');if(!el)return;
      if(el.dataset.demoAdd)commit({type:'add',id:el.dataset.demoAdd});
      if(el.dataset.demoRemove)commit({type:'quantity',id:el.dataset.demoRemove,quantity:0});
    });
    page.addEventListener('change',e=>{
      if(e.target.dataset.demoQuantity)commit({type:'quantity',id:e.target.dataset.demoQuantity,quantity:Number(e.target.value)});
    });
    $('#cart-checkout').onclick=()=>{if(current)commit({type:'checkout',expected:model.signature(current,items)});};
    $('#cart-reset').onclick=()=>commit({type:'reset'});
    $('#cart-reset-cancel').onclick=()=>{$('#cart-reset-menu').open=false;$('#cart-reset-menu summary').focus();};
  }
  window.addEventListener('goodfind-demo-cart-change',render);
  window.addEventListener('storage',e=>{if(e.key===model.KEY||e.key===null)render();});
  window.addEventListener('pageshow',e=>{if(e.persisted)render();});
  render();
})();
