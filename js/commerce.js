(() => {
  const {api,action,report,artwork,state,list} = Wundart;
  const {$,esc,store,cart,framed,toast,counts} = UI;
  const money = n=>Number(n).toLocaleString('en-IE',{style:'currency',currency:'EUR'});
  let sdk;
  async function buttons(el,options) {
    const client = wundartConfig.paypalClientId;
    if (!client) { el.textContent='PayPal is not configured.'; return; }
    sdk ||= new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      const params = new URLSearchParams({'client-id':client,currency:'EUR',vault:'true',
        intent:options.createOrder?'authorize':'subscription'});
      script.src = 'https://www.paypal.com/sdk/js?'+params;
      script.onload=resolve;
      script.onerror=()=>reject(Error('Could not load PayPal.'));
      document.head.append(script);
    });
    await sdk;
    if (!el.isConnected) return;
    await paypal.Buttons({...options,onError:report,onCancel:()=>toast('Payment cancelled.')}).render(el);
  }
  const subscribed = sub=>sub?.kind==='LIFETIME' ||
    !!(sub?.subscriptionId && sub.kind==='PAYPAL' && sub.captureMeta?.status==='ACTIVE');
  async function plans(el) {
    const me=state.me, product='WUNDART_'+me.profileType;
    const items=await list('plans',{productId:[product,product+'_GOLD']});
    el.innerHTML=`<h1>Subscription</h1><p>${esc(me.subscription?.name || 'Choose a plan')}</p>
      <div class="cards">${items.map(p=>`<div class="panel"><h3>${esc(p.planName)}</h3>
      <p>${esc(p.description)}</p><button class="btn" data-plan="${esc(p.planId)}" ${subscribed(me.subscription)?'disabled':''}>${money(p.price)}</button></div>`).join('')}</div>
      <div id="paypal"></div>`;
    for (const b of el.querySelectorAll('[data-plan]')) action(b,async()=>{
      const plan=encodeURIComponent(b.dataset.plan);
      $('#paypal').innerHTML='<div></div>';
      await buttons($('#paypal div'),{
        createSubscription:async()=> (await api('paypal/subscription/'+plan,'POST')).id,
        onApprove:async data=>{
          if (!data.subscriptionID) throw Error('Missing PayPal subscription.');
          await api('paypal/subscription/'+encodeURIComponent(data.subscriptionID)+'/capture','POST');
          location.reload();
        }
      });
    });
  }
  async function checkout() {
    const main=$('#main'), me=state.me;
    if (!cart().length) {
      main.innerHTML='<h1>Your cart</h1><div class="empty">Your cart is empty. <a href="artworks.html">Browse works</a></div>';
      return;
    }
    const basket={rows:cart().map(key=>({artwork:Number(key),qty:1}))};
    const preview=await api('carts/preview','POST',basket);
    const works=basket.rows.map(row=>preview.find(a=>a.id===row.artwork));
    const unavailable=works.some(a=>!a || a.soldOut || a.unitAvailable<=a.unitSold);
    const total=works.reduce((sum,w)=>sum+Number(w?.price || 0),0);
    const fields={name:me?.firstName,surname:me?.lastName,email:me?.email,phoneNumber:me?.phone,
      street:'',streetNumber:'',city:me?.city,zipCode:'',country:me?.country,countryCode:''};
    main.innerHTML=`<h1>Your cart</h1><div class="co"><div>
      ${works.map((w,i)=>`<div class="item">${w?framed(artwork(w)):''}<div><h3>${esc(w?.name || 'Unavailable')}</h3>
      <button class="link" data-remove="${i}">Remove</button></div>${money(w?.price || 0)}</div>`).join('')}
      ${unavailable?'<p>Remove unavailable works before checkout.</p>':`<form id="shipping"><h2>Delivery</h2>
      <div class="grid2">${Object.entries(fields).map(([k,v])=>`<div class="field"><label>${k==='countryCode'?'Country code (e.g. IT)':k.replace(/[A-Z]/g,c=>' '+c).toUpperCase()}
      <input name="${k}" required value="${esc(v)}" ${k==='email'?'type="email"':k==='countryCode'?'pattern="[A-Za-z]{2}"':''}></label></div>`).join('')}</div>
      <button class="btn">Calculate shipping</button></form>`}</div>
      <aside class="sum"><h3>Order summary</h3><div class="r">Subtotal <span>${money(total)}</span></div><div id="quote"></div></aside></div>`;
    for (const b of main.querySelectorAll('[data-remove]')) action(b,async()=>{
      UI.removeFromCart(cart()[b.dataset.remove]); await checkout();
    });
    const form=$('#shipping');
    if (!form) return;
    let version=0;
    form.oninput=()=>{version++;$('#quote').replaceChildren();};
    action(form,async()=>{
      const current=++version;
      const {countryCode,...address}=Object.fromEntries(new FormData(form));
      Object.assign(address,{street2:'',prefix:''});
      const result=await api('calc-shipping','POST',{
        items:works.map(a=>({height:String(a.height),length:String(a.depth),width:String(a.width),weight:String(a.weight/100)})),
        zipCode:address.zipCode,countryCode:countryCode.toUpperCase(),insuranceValue:String(total)
      });
      if (current!==version || !form.isConnected) return;
      const price=result?.data?.mbeResponse?.ShippingOptions?.ShippingOption?.[0]?.GrossShipmentTotalPrice;
      const shippingCosts=Number(price);
      if (!result.success || price==null || !Number.isFinite(shippingCosts) || shippingCosts<0) throw Error('No shipping quote available.');
      $('#quote').innerHTML=`<div class="r">Shipping <span>${money(shippingCosts)}</span></div>
        <div class="r tot">Total <span>${money(total+shippingCosts)}</span></div><div id="paypal"></div>`;
      await buttons($('#paypal'),{
        createOrder:async paypalData=>{
          if (current!==version || !form.isConnected) throw Error('Refresh your shipping quote.');
          const result=await api('orders/create-order','POST',{cart:basket,address,email:address.email,shippingCosts,paypalData});
          if (!result?.paypalOrder?.id) throw Error('Order unavailable. Refresh your cart.');
          return result.paypalOrder.id;
        },
        onApprove:async data=>{
          if (!data.orderID) throw Error('Missing order reference.');
          const order=await api('orders/capture/'+encodeURIComponent(data.orderID),'POST',{data});
          if (!order?.publicId) throw Error('Confirmation pending. Contact support before retrying.');
          store.set('cart',[]); Wundart.syncCart(); counts();
          main.innerHTML=`<div class="ok"><h1>Order placed</h1><p>${esc(order.publicId)}</p><a class="btn" href="artworks.html">Continue browsing</a></div>`;
        }
      });
    },'submit');
  }
  Object.assign(Wundart,{plans,subscribed,checkout});
})();
