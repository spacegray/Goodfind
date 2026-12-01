(function(root){
  'use strict';
  const KEY='goodfind-demo-checkout-v1', START=20000, MAX=5, MAX_LINES=25;
  const empty=()=>({cart:[],balance:START,receipt:null});
  const catalog=products=>new Map(products.filter(p=>p.sample===true&&Number.isSafeInteger(p.price)&&p.price>0&&p.price<=START/100&&/^[a-z0-9-]+$/.test(p.id)).map(p=>[p.id,{...p,cents:p.price*100}]));
  const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  function clean(state,items){
    if(!state || !Number.isSafeInteger(state.balance)||state.balance<0||state.balance>START)return empty();
    const seen=new Set(), cart=[];
    for(const row of Array.isArray(state.cart)?state.cart:[]){
      if(items.has(row?.id)&&!seen.has(row.id)&&Number.isInteger(row.quantity)&&row.quantity>0&&row.quantity<=MAX){
        seen.add(row.id);cart.push({id:row.id,quantity:row.quantity});if(cart.length===MAX_LINES)break;
      }
    }
    let receipt=null;
    const r=state.receipt;
    if(r&&typeof r.id==='string'&&/^GF-D-[A-Z0-9-]{4,60}$/.test(r.id)&&
      Number.isSafeInteger(r.total)&&r.total>0&&r.total<=START&&r.remaining===state.balance&&
      r.total+r.remaining<=START&&Number.isInteger(r.count)&&r.count>=1&&r.count<=MAX*MAX_LINES)
      receipt={id:r.id,total:r.total,remaining:r.remaining,count:r.count};
    return {cart,balance:state.balance,receipt};
  }
  function order(state,items){
    const lines=state.cart.map(row=>({...row,product:items.get(row.id)}));
    const total=lines.reduce((amount,row)=>amount+row.product.cents*row.quantity,0);
    const count=lines.reduce((amount,row)=>amount+row.quantity,0);
    return {lines,total,count,shortfall:Math.max(0,total-state.balance),remaining:Math.max(0,state.balance-total)};
  }
  const signature=(state,items)=>JSON.stringify([state.balance,state.cart,order(state,items).total]);
  function apply(raw,action,items){
    const state=clean(raw,items);
    const fail=(message)=>({state,message,changed:false});
    if(action.type==='reset')return {state:empty(),message:'Demo reset. $200.00 in demo credit is ready.',changed:true};
    if(action.type==='add'||action.type==='quantity'){
      if(!items.has(action.id))return fail('Only sample listings can go in the demo cart.');
      const existing=state.cart.find(x=>x.id===action.id);
      const quantity=action.type==='add'?(existing?.quantity||0)+1:action.quantity;
      if(!Number.isInteger(quantity)||quantity<0||quantity>MAX)return fail('Choose up to 5 of each sample.');
      if(!existing&&!quantity)return fail('That item is no longer in your demo cart.');
      if(!existing&&state.cart.length===MAX_LINES)return fail('The demo cart is full.');
      state.cart=existing?state.cart.flatMap(x=>x.id!==action.id?[x]:quantity?[{id:x.id,quantity}]:[]):[...state.cart,{id:action.id,quantity}];
      return {state,message:action.type==='add'?'Added to demo cart.':quantity?'Quantity updated.':'Removed from demo cart.',changed:true};
    }
    if(action.type!=='checkout')return fail('That demo action is unavailable.');
    const invoice=order(state,items);
    if(!invoice.count)return fail('Your demo cart is empty.');
    if(action.expected!==signature(state,items))return fail('Your cart changed. Review the new total before checking out.');
    if(invoice.shortfall)return fail('Not enough demo credit. Remove an item or lower a quantity.');
    const receipt={id:action.orderId,total:invoice.total,count:invoice.count,remaining:invoice.remaining};
    return {state:{cart:[],balance:invoice.remaining,receipt},message:'Demo order placed. No real purchase was made.',changed:true};
  }
  function createStore({storage,items,locks,notify=()=>{},id=()=> 'GF-D-'+(root.crypto?.randomUUID?.()||Date.now().toString(36)).toUpperCase()}){
    const read=()=>{const data=storage().getItem(KEY); return clean(data?JSON.parse(data):null,items);};
    const execute=(action)=>{
      const result=apply(read(),{...action,orderId:action.type==='checkout'?id():undefined},items);
      if(result.changed){storage().setItem(KEY,JSON.stringify(result.state));notify();}
      return result;
    };
    return {read,change:async action=>{
      try{return await (locks?locks.request(KEY,()=>execute(action)):execute(action));}
      catch{return {changed:false,message:'Demo cart storage is unavailable in this browser. No order was placed.'};}
    }};
  }
  root.GoodfindDemoCart={KEY,START,MAX,money,catalog,clean,order,signature,apply,createStore};
})(globalThis);
