import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createServer as mock} from 'node:http';
import {once} from 'node:events';
import vm from 'node:vm';
import {createServer} from '../server.mjs';

async function listen(t,server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  return 'http://127.0.0.1:'+server.address().port;
}
test('local runner serves all entry points, proxy and recovery deep links',async t=>{
  const upstream=await listen(t,mock(async(req,res)=>{
    let body='';
    for await(const part of req) body+=part;
    res.end(JSON.stringify({url:req.url,auth:req.headers.authorization,method:req.method,body}));
  }));
  const base=await listen(t,createServer({apiOrigin:upstream}));
  for(const name of (await readdir('.')).filter(n=>n.endsWith('.html'))) {
    const html=await (await fetch(base+'/'+name)).text();
    assert.match(html,/Wundart\.run/);
    for(const [,src,code] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
      const body=src?await (await fetch(base+'/'+src)).text():code;
      new vm.Script(body,{filename:src || name});
    }
  }
  assert.equal((await fetch(base+'/server.mjs')).status,404);
  assert.equal((await fetch(base+'/auth/password-reset/abc',{redirect:'manual'})).headers.get('location'),'/login.html?reset=abc');
  const response=await fetch(base+'/api/artworks/3?x=y',{method:'PATCH',headers:{authorization:'Bearer test'},body:'{}'});
  assert.deepEqual(await response.json(),{url:'/artworks/3?x=y',auth:'Bearer test',method:'PATCH',body:'{}'});
  assert.equal((await fetch(base+'/api/test',{headers:{origin:'https://other.invalid'}})).status,403);
});

async function client(path,reply) {
  const values=new Map(),calls=[],elements=new Map(),listeners={};
  const element=()=>({dataset:{},children:[],classList:{remove(){},toggle(){}},isConnected:true,
    querySelectorAll(){return [];},setAttribute(){},addEventListener(){},insertAdjacentHTML(){},append(...nodes){this.children.push(...nodes);},replaceChildren(){this.children=[];},remove(){}});
  function $(selector) {
    if(selector==='#ft' || selector==='#ft a[href="artists.html"]') return null;
    if(!elements.has(selector)) elements.set(selector,element());
    return elements.get(selector);
  }
  const context=vm.createContext({
    URL,URLSearchParams,FormData,console,confirm:()=>true,location:{pathname:'/'+path,href:'https://unit.test/'+path,hash:''},
    document:{createElement:element,addEventListener(k,f){listeners[k]=f;}},
    addEventListener(k,f){listeners[k]=f;},
    sessionStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
    wundartConfig:{api:'/api'},UI:{$,$$:()=>[],get:(k,d)=>values.get(k)??d,
      store:{get:(k,d)=>values.get(k)??d,set:(k,v)=>values.set(k,v)},counts(){},cart:()=>values.get('cart')||[],
      framed:()=>'',avatar:()=>'',esc:x=>x??'',eur:x=>String(x),toast:msg=>values.set('toast',msg),D:{}},
    fetch:async(url,options)=>{
      calls.push([options.method,url.pathname,options.body]);
      const result=reply(url.pathname.slice(5),options,url);
      return new Response(JSON.stringify(result),{status:result.statusCode||200});
    }
  });
  context.window=context;
  for(const file of ['live','public','commerce','workspace','admin'])
    vm.runInContext(await readFile('js/'+file+'.js','utf8'),context,{filename:file});
  return {context,w:context.Wundart,values,calls,$,listeners};
}
const user={id:1,profileType:'ARTIST',roles:[],firstName:'A',lastName:'B'};
const fixtures=(me=user)=>(path)=>{
  if(path==='auth/me') return {data:me};
  if(path==='carts/current-cart') return {rows:[{artwork:7,qty:1}]};
  if(path==='artworks') return {data:[
    {id:7,artist:me,name:'Published',status:'EVALUATION_ACCEPTED',likeId:9,soldOut:true},
    {id:8,artist:me,name:'Pending',status:'CREATED'}]};
  if(path==='users/artists')return {data:[me]};
  return {data:[]};
};
test('catalogue excludes unpublished works, restores basket and hearts, preserves sold state',async()=>{
  const {w,context,values,$}=await client('index.html',fixtures());
  let rendered=false;
  await w.run(()=>rendered=true);
  assert.ok(rendered,$('#main').innerHTML);
  assert.equal(context.UI.D.artworks.length,1);
  assert.equal(context.UI.D.artworks[0].status,'Sold');
  assert.equal(values.get('wish')[0],'7');
  assert.equal(values.get('cart')[0],'7');
  assert.equal(w.url('javascript:alert(0)'),'');
});
test('no admin data for signed out or non-admin sessions',async()=>{
  for(const me of [null,user]) {
    const {w,calls,context,$}=await client('admin.html',()=>me?{data:me}:{statusCode:401});
    await w.run(()=>assert.fail());
    assert.equal(calls.length,1);
    if(me) assert.match($('#main').innerHTML,/Administrator access required/);
    else assert.equal(context.location.href,'login.html');
  }
});
test('dashboard reads counts for an administrator',async()=>{
  const {w,calls,$}=await client('admin.html',fixtures({...user,roles:[{role:{name:'ADMIN'}}]}));
  await w.run(()=>assert.fail());
  assert.ok(calls.some(c=>c[1]==='/api/orders'),$('#main').innerHTML);
  assert.match($('#snav').innerHTML,/Subscriptions/);
});
test('role menus match original visibility',async()=>{
  for(const role of ['ARTIST','GALLERY','COLLECTOR']) {
    const {w,$}=await client('account.html',fixtures({...user,profileType:role}));
    await w.run(()=>assert.fail());
    const html=$('#main').innerHTML;
    assert.equal(html.includes('#sales'),role==='ARTIST',html);
    assert.equal(html.includes('#artists'),role==='GALLERY');
    assert.equal(html.includes('#orders'),role==='COLLECTOR');
    assert.equal(html.includes('#evaluations'),role!=='COLLECTOR');
  }
});
test('artwork submission gate follows LIFETIME or active PayPal contract',async()=>{
  const {w}=await client('account.html',fixtures());
  assert.ok(w.subscribed({kind:'LIFETIME'}));
  assert.ok(w.subscribed({kind:'PAYPAL',subscriptionId:'s',captureMeta:{status:'ACTIVE'}}));
  for (const sub of [null,{kind:'GIFT'},{kind:'PAYPAL',subscriptionId:'s',captureMeta:{status:'CANCELLED'}}]) assert.ok(!w.subscribed(sub));
});
test('failed requests never fall back to demo writes',async()=>{
  const {w,$}=await client('index.html',()=>({statusCode:503,message:'Unavailable'}));
  let rendered=false;
  await w.run(()=>rendered=true);
  assert.equal(rendered,false);assert.match($('#main').innerHTML,/Unavailable/);
});
test('message reuses the existing conversation in either direction',async()=>{
  const {w,calls}=await client('account.html',path=>path==='chats'?{data:[{id:15,fromUser:2,toUser:1}]}:{data:{}});
  w.state.me=user;
  await w.send(2,'Question');
  assert.deepEqual(calls.map(c=>c[1]),['/api/chats','/api/messages']);
  assert.deepEqual(JSON.parse(calls.at(-1)[2]),{chat:15,user:1,text:'Question'});
});

test('PayPal checkout keeps the basket until capture returns an order reference',async()=>{
  let captured=false,options;
  const {w,context,values,$,calls}=await client('cart.html',(path,req)=>{
    if(path==='carts/preview') return [{id:5,width:20,height:30,depth:5,weight:400,price:98,unitAvailable:1,unitSold:0}];
    if(path==='calc-shipping') return {success:true,data:{mbeResponse:{ShippingOptions:{ShippingOption:[{GrossShipmentTotalPrice:'12.50'}]}}}};
    if(path==='orders/create-order') return {paypalOrder:{id:'payment-id'}};
    if(path==='orders/capture/payment-id') return captured?{publicId:'order-id'}:{statusCode:409,message:'Pending'};
    return {};
  });
  values.set('cart',['5']);
  context.wundartConfig.paypalClientId='mock';
  context.FormData=class extends Map{constructor(){super([['countryCode','it'],['email','test@example.org'],['zipCode','10000']]);}};
  context.document.head={append:s=>s.onload()};
  context.paypal={Buttons(args){options=args;return {render(){}};}};
  await w.checkout();
  await $('#shipping').onsubmit({preventDefault(){}});
  assert.equal(await options.createOrder({}), 'payment-id');
  const sent=JSON.parse(calls.find(c=>c[1]==='/api/orders/create-order')[2]);
  assert.equal(sent.shippingCosts,12.5);
  assert.deepEqual(sent.cart.rows,[{artwork:5,qty:1}]);
  await assert.rejects(options.onApprove({orderID:'payment-id'}),/Pending/);
  assert.equal(values.get('cart').length,1);
  captured=true;
  await options.onApprove({orderID:'payment-id'});
  assert.equal(values.get('cart').length,0);
  assert.match($('#main').innerHTML,/order-id/);
});
test('sold works block delivery and order creation',async()=>{
  const {context,w,values,$,calls}=await client('cart.html',()=>[{id:5,soldOut:true,price:10}]);
  
  values.set('cart',['5']);
  await w.checkout();
  assert.match($('#main').innerHTML,/Remove unavailable/);
  assert.doesNotMatch($('#main').innerHTML,/id="shipping"/);
  assert.equal(calls.length,1);
});
test('evaluation decisions use the evaluation id, not the artwork id',async()=>{
  for (const decision of ['accept','reject']) {
    const {w,$,calls}=await client('account.html',path=>path==='artworks'?
      {data:[{id:2,status:'EVALUATED',evaluation:{id:42,status:'EVALUATED',estimate:100}}]}:{});
    w.state.me=user;
    const root=$('#view');
    await w.works(root,'evaluations');
    const btn=root.children[0].children.find(b=>b.textContent.toLowerCase()===decision);
    await btn.onclick({preventDefault(){}});
    assert.equal(calls[1][1],'/api/evaluations/'+decision+'/42');
    assert.equal(calls[1][0],'POST');
  }
});
