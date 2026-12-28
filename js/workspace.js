// Form descriptors are defined by the client, never by API content.
(() => {
  const {api,list,id,name,local,action,state,upload,url,tokenKey,subscribed,report} = Wundart;
  const {$,$$,D,esc,card,avatar,eur,get,toast} = UI;
  const title = key=>key.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
  function field(key,spec,value) {
    const optional=typeof spec==='string' && spec.endsWith('?');
    const type=optional ? spec.slice(0,-1):spec;
    const attr=`name="${key}" ${optional || type==='checkbox'?'':'required'}`;
    const v=esc(type==='date'?value?.slice(0,10):value);
    let html;
    if (typeof type==='object') {
      const pairs=Array.isArray(type)?type.map(x=>[x,x]):Object.entries(type);
      html=`<select ${attr}><option value="">Select</option>${pairs.map(([k,t])=>`<option value="${esc(k)}" ${String(value)===String(k)?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
    } else if (type==='textarea') html=`<textarea ${attr} rows="4">${v}</textarea>`;
    else if (['image','images','pdf'].includes(type)) html=`<input ${attr} type="file" accept="${type==='pdf'?'application/pdf':'image/*'}" ${type==='images'?'multiple':''}>`;
    else html=`<input ${attr} type="${type}" value="${v}" ${type==='checkbox'&&value?'checked':''} ${type==='number'?'step="any" min="0"':''} ${type==='password'?'minlength="8"':''}>`;
    return `<div class="field"><label>${title(key)}${html}</label></div>`;
  }
  function form(root,fields,initial,save,label='Save') {
    const f=document.createElement('form');
    f.innerHTML=Object.entries(fields).map(([k,t])=>field(k,t,initial[k])).join('')+`<button class="btn">${esc(label)}</button>`;
    root.append(f);
    action(f,async()=>{
      const values={};
      for (const key of Object.keys(fields)) {
        const input=f.elements.namedItem(key);
        if (input.type==='file') values[key]=[...input.files];
        else if (input.type==='checkbox') values[key]=input.checked;
        else if (input.type==='number') values[key]=input.value===''?null:input.valueAsNumber;
        else values[key]=input.type==='password'?input.value:input.value.trim();
      }
      const btn=$('button',f); btn.disabled=true;
      try { await save(values,f); } finally { btn.disabled=false; }
    },'submit');
    return f;
  }
  function button(root,label,fn) {
    const b=document.createElement('button');
    b.type='button'; b.className='btn ghost sm'; b.textContent=label;
    action(b,fn); root.append(b); return b;
  }
  function panel(root,heading,info='') {
    const div=document.createElement('div'); div.className='panel';
    div.innerHTML=`<h3>${esc(heading)}</h3><p class="muted">${esc(info)}</p>`;
    root.append(div); return div;
  }
  function search(root) {
    const input=document.createElement('input');
    input.type='search'; input.placeholder='Search'; input.setAttribute('aria-label','Search');
    root.prepend(input);
    input.oninput=()=>{ for(const child of root.children) if(child.classList.contains('panel'))
      child.hidden=!child.textContent.toLowerCase().includes(input.value.toLowerCase()); };
    return input;
  }
  function remove(root,path,done) {
    button(root,'Delete',async()=>{
      if (!confirm('Delete this record?')) return;
      await api(path,'DELETE'); await done();
    });
  }
  function editWork(root,work,done,admin=false) {
    const fields={name:'text',artistName:'text?',type:['PHYSICAL','DIGITAL','PHOTOGRAPHY'],year:'number',technique:'text',
      width:'number',height:'number',depth:'number',weight:'number',unit:'number',isUnique:'checkbox',
      isBrittle:'checkbox',description:'textarea',price:'number',shippingCosts:'number?',images:work.id?'images?':'images'};
    form(root,fields,{type:'PHYSICAL',unit:1,isUnique:true,year:new Date().getFullYear(),...work},async v=>{
      if (!admin && (work.id ? work.status!=='CREATED' : !subscribed(state.me.subscription))) throw Error('This work cannot be changed.');
      if (!Number.isInteger(v.unit) || v.unit<1) throw Error('Enter a positive number of units.');
      const {images,...data}=v;
      data.shippingCosts ||= 0;
      const saved=work.id ? await api('artworks/'+work.id,'PATCH',data) :
        await api('artworks','POST',{...data,tags:[],status:'CREATED',soldOut:false,unitSold:0,unitAvailable:v.unit});
      const artwork=work.id || saved.data.id;
      try { for(const file of images) await upload(file,{artwork}); }
      catch(e) { await done(); throw Error('Work saved. Reopen it to retry missing uploads. '+e.message); }
      await done();
    });
    for(const m of (work.attachments || []).filter(m=>m.fileScaling==='GRID')) {
      const media=panel(root,m.name);
      if (url(m.url)) media.insertAdjacentHTML('beforeend',`<img width="100" alt="" src="${esc(url(m.url))}">`);
      button(media,'Use as cover',async()=>{await api('artworks/'+work.id,'PATCH',{mainAttachment:m.id});await done();});
      remove(media,'media/'+m.id,done);
    }
  }
  async function works(root,key,owner=state.me.id) {
    const reload=()=>{root.replaceChildren();return works(root,key,owner);};
    const sales=key==='sales';
    const rows=await list('artworks',{artist:owner},sales?['orderRows.order','mainAttachment']:['evaluation','mainAttachment','attachments']);
    if (key==='studio') button(root,'Add artwork',()=>{
      if (!subscribed(state.me.subscription)) { toast('An active subscription is required.');location.hash='plan';return; }
      root.replaceChildren(); button(root,'Back',reload); editWork(root,{},reload);
    });
    for (const w of rows) {
      if (sales) {
        for(const row of w.orderRows || []) panel(root,w.name,`${row.order?.status || ''} · ${row.qty} × ${eur(row.price)}`);
        continue;
      }
      const ev=w.evaluation;
      if (key==='evaluations' && !ev) continue;
      const box=panel(root,w.name,w.status+' · '+eur(w.price));
      if (url(w.mainAttachment?.url)) box.insertAdjacentHTML('afterbegin',`<img width="120" alt="" src="${esc(url(w.mainAttachment.url))}">`);
      if (key==='studio' && w.status==='CREATED') {
        button(box,'Edit',()=>{root.replaceChildren();button(root,'Back',reload);editWork(root,w,reload);});
        remove(box,'artworks/'+w.id,reload);
      }
      if (key==='evaluations') {
        box.insertAdjacentHTML('beforeend',`<p>${esc(ev.status)} · ${eur(ev.estimate)}</p>`);
        button(box,'Download report',async()=>{
          const link=url((await api('media/url/'+ev.id))?.[0]);
          if (!link) throw Error('Report unavailable.');
          location.assign(link);
        });
        if (ev.status==='EVALUATED') for (const choice of ['accept','reject']) button(box,title(choice),async()=>{
          if (!confirm(title(choice)+' this evaluation?')) return;
          await api('evaluations/'+choice+'/'+ev.id,'POST'); await reload();
        });
      }
    }
  }
  async function orders(root,admin=false) {
    const rows=await list('orders',admin?undefined:{user:state.me.id},['rows.artwork.mainAttachment','address','rows.artwork.artist'],{createdAt:'DESC'});
    if (admin) search(root);
    for(const o of rows) {
      if (!admin && o.user && id(o.user)!==state.me.id) continue;
      const a=o.address || {};
      const box=panel(root,'#'+o.id+' · '+o.status,[o.createdAt?.slice(0,10),a.name,a.surname,a.email,eur(o.total)].join(' '));
      box.insertAdjacentHTML('beforeend',`<details><summary>Order details</summary>
        <p>${esc([a.street,a.streetNumber,a.zipCode,a.city,a.country,a.phoneNumber].join(' '))}</p>
        ${(o.rows||[]).map(r=>`<p>${esc(r.artwork?.name)} · ${esc(name(r.artwork?.artist))} · ${esc(r.qty)} × ${eur(r.price)}</p>`).join('')}
        <p>Shipping ${eur(o.shippingCosts)}</p></details>`);
    }
    if (!rows.length) panel(root,'No orders yet');
  }
  async function messages(root,admin=false) {
    const me=state.me.id;
    const chats=(await list('chats',{$or:[{fromUser:me},{toUser:me}]},['fromUser','toUser'],{updatedAt:'DESC'}))
      .filter(c=>[id(c.fromUser),id(c.toUser)].includes(me));
    const refresh=()=>{root.replaceChildren();return messages(root,admin);};
    async function thread(chat,to) {
      const rows=chat?await list('messages',{chat:chat.id},['user','chat'],{createdAt:'ASC'}):[];
      root.replaceChildren(); button(root,'Back',refresh);
      for(const m of rows) panel(root,name(m.user),local(m.text));
      form(root,{text:'textarea'},{},async v=>{
        if (!to) await api('chats/send-to-admin','POST',v);
        else if (!chat) await Wundart.send(to,v.text);
        else await api('messages','POST',{user:me,chat:chat.id,text:v.text});
        if(chat) await thread(chat,to); else await refresh();
      },'Send');
      if(chat) button(root,'Refresh',()=>thread(chat,to));
    }
    if(!admin) button(root,'Contact Wundart',()=>thread(null,null));
    for (const c of chats) {
      const other=id(c.fromUser)===me?c.toUser:c.fromUser;
      button(panel(root,name(other),c.updatedAt?.slice(0,10)),'Open',()=>thread(c,id(other)));
    }
    if(admin) {
      search(root);
      for (const u of await list('users')) if (u.id!==me && !chats.some(c=>[id(c.fromUser),id(c.toUser)].includes(u.id)))
        button(panel(root,name(u),u.email),'Message',()=>thread(null,u.id));
    }
  }
  async function exhibitions(root,key) {
    const all=key?[]:await api('exhibitions/viewer/list');
    const rows=key?[await api('exhibitions/viewer/'+Number(key))]:all;
    if (key) button(root,'All exhibitions',()=>location.hash='exhibitions');
    for (const x of rows) {
      const box=panel(root,local(x.title),[x.startDate?.slice(0,10),x.endDate?.slice(0,10),x.curator].join(' · '));
      if(url(x.cover?.url)) box.insertAdjacentHTML('beforeend',`<img width="260" alt="" src="${esc(url(x.cover.url))}">`);
      if(!key) button(box,'View exhibition',()=>location.hash='exhibitions/'+x.id);
      else {
        panel(box,local(x.description),local(x.content));
        for(const a of x.artworks || []) {
          const work=UI.work(String(a.id));
          if(work) box.insertAdjacentHTML('beforeend',card(work));
          else panel(box,a.name,name(a.artist));
        }
      }
    }
    if(!rows.length) panel(root,'No exhibitions available');
  }
  function profile(root) {
    const me=state.me;
    const fields={firstName:'text',lastName:'text',nickname:'text?',displayNamePreference:['FULL_NAME','NICKNAME'],
      phone:'tel?',country:'text',city:'text',birthday:'date?',description:'textarea?',interests:'text?',photo:'image?'};
    if(me.profileType==='ARTIST') fields.assignedToGallery='text?';
    form(root,fields,{...me,displayNamePreference:me.displayNamePreference||'FULL_NAME',interests:(me.interests || []).join(', ')},async v=>{
      const {photo,...data}=v;
      data.interests=data.interests.split(',').map(s=>s.trim()).filter(Boolean);
      data.birthday ||= null;
      if ('assignedToGallery' in data) data.assignedToGallery ||= null;
      data.coverId=photo.length?(await upload(photo[0])).id:me.cover?.id;
      await api('auth/me','PUT',data);location.reload();
    });
    const pass=panel(root,'Change password');
    form(pass,{oldPassword:'password',password:'password',confirmPassword:'password'},{},async(v,f)=>{
      if(v.password!==v.confirmPassword) throw Error('Passwords do not match.');
      await api('auth/update-password','PUT',{...v,userId:me.id});f.reset();toast('Password updated.');
    });
  }
  function cv(root) {
    for(const [path,rows,fields] of [
      ['quotations',state.me.quotations,{title:'text',width:'number',height:'number',quote:'number',technique:'text?'}],
      ['gallery-participations',state.me.galleryParticipation,{title:'text',gallery:'text',quote:'number'}]
    ]) {
      for (const row of [...(rows||[]),{}]) {
        const box=panel(root,row.title || 'Add '+path);
        const item=row.id?path+'/'+row.id:path;
        form(box,fields,row,async v=>{await api(item,row.id?'PATCH':'POST',v);location.reload();});
        if(row.id) remove(box,item,()=>location.reload());
      }
    }
  }
  async function account() {
    const me=state.me,role=me.profileType;
    const nav={overview:'Overview',wishlist:'Wishlist',following:'Following',messages:'Messages',profile:'Profile',exhibitions:'Exhibitions'};
    if(role==='COLLECTOR') nav.orders='Orders';
    if(['ARTIST','GALLERY'].includes(role)) Object.assign(nav,{studio:'My artworks',evaluations:'Evaluations',plan:'Subscription'});
    if(role==='ARTIST') Object.assign(nav,{sales:'Sales',cv:'CV'});
    if(role==='GALLERY') nav.artists='My artists';
    async function render() {
      const [route,key]=location.hash.slice(1).split('/');
      const view=Object.hasOwn(nav,route) || route==='compose'?route:'overview';
      $('#main').innerHTML=`<div class="acc"><aside class="side"><div class="me">${avatar(Wundart.person(me))}
        <div><b>${esc(name(me))}</b><br><span class="small muted">${esc(role)}</span></div></div>
        <nav aria-label="Account">${Object.entries(nav).map(([k,label])=>`<a href="#${k}" ${k===view?'aria-current="page"':''}>${label}</a>`).join('')}
        ${state.admin?'<a href="admin.html">Admin panel</a>':''}</nav></aside><section id="view"><h1>${esc(nav[view]||'Message')}</h1></section></div>`;
      const root=$('#view');
      if(view==='overview') {
        panel(root,name(me),me.email+' · '+(me.subscription?.name || role));
        button(root,'Edit profile',()=>location.hash='profile');
        button(root,'Sign out',async()=>{
          await api('auth/logout','POST');sessionStorage.removeItem(tokenKey);
          for(const k of ['wish','follow','cart']) UI.store.set(k,[]);
          location.href='index.html';
        });
      }
      if(view==='profile') profile(root);
      if(view==='wishlist') root.insertAdjacentHTML('beforeend',`<div class="cards">${get('wish',[]).map(UI.work).filter(Boolean).map(card).join('')}</div>`);
      if(view==='following') for(const k of get('follow',[])) {
        const a=UI.artist(k) || UI.gallery(k);
        if(a) button(panel(root,a.name,a.city),'View',()=>location.href=(UI.artist(k)?'artist':'galleries')+'.html#'+a.id);
      }
      if(view==='orders') await orders(root);
      if(view==='messages') await messages(root);
      if(view==='compose') form(root,{text:'textarea'},{},async v=>{await Wundart.send(+key,v.text);location.hash='messages';},'Send');
      if(view==='exhibitions') await exhibitions(root,key);
      if(['sales','studio','evaluations'].includes(view)) await works(root,view);
      if(view==='plan') await Wundart.plans(root);
      if(view==='cv') cv(root);
      if(view==='artists') {
        const code=me.gallerySignCode;
        if(!code) {panel(root,'Gallery code unavailable');return;}
        const users=await list('users/artists',{profileType:'ARTIST',assignedToGallery:code});
        root.insertAdjacentHTML('beforeend',`<a class="btn" href="mailto:?subject=Wundart&amp;body=${encodeURIComponent('Join my gallery on Wundart with code '+code)}">Invite · ${esc(code)}</a>`);
        search(root);
        for(const a of users) button(panel(root,name(a),a.city),'Message',()=>location.hash='compose/'+a.id);
      }
    }
    addEventListener('hashchange',()=>render().catch(report));await render();
  }
  Object.assign(Wundart,{account,orders,works,messages,field,form,panel,button,search,remove,editWork});
})();
