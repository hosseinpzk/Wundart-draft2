(() => {
  const {api,list,state,id,name,local,form,panel,button,search,remove,editWork,upload,action,report,url} = Wundart;
  const {$,esc,eur,toast} = UI;
  const nav={dashboard:'Dashboard',people:'Users',artworks:'Artworks',slides:'Slides',exhibitions:'Exhibitions',
    journal:'Journal',inbox:'Messages',templates:'Mail templates',newsletter:'Newsletter',translations:'Translations',
    orders:'Orders',subscriptions:'Subscriptions'};
  const choices=(rows,label)=>Object.fromEntries(rows.map(r=>[r.id,label(r)]));
  const person=u=>name(u)+' · '+u.email;
  const asText=x=>typeof x==='object'?JSON.stringify(x,null,2):x;
  const parse=x=>{try{return JSON.parse(x);}catch{return x;}};
  const save=(path,row,v)=>api(row.id?path+'/'+row.id:path,row.id?'PATCH':'POST',v);
  function editor(root,label,fields,row,submit) {
    const details=document.createElement('details');
    details.innerHTML=`<summary class="btn ghost sm">${esc(label)}</summary>`;
    root.append(details); return form(details,fields,row,submit);
  }
  async function people(root,refresh) {
    const role=location.hash.split('/')[1];
    const roles=['ARTIST','GALLERY','COLLECTOR','ADMIN'];
    for(const k of ['All',...roles]) button(root,k,()=>location.hash=k==='All'?'people':'people/'+k);
    const users=await list('users',roles.includes(role)?{roles:{role:{name:role}}}:undefined,['cv']);
    const fields={firstName:'text',lastName:'text',email:'email',username:'text',country:'text',city:'text',phone:'tel',
      profileType:['ARTIST','GALLERY','COLLECTOR'],status:['ACTIVE','DISABLED','PENDING']};
    editor(root,'Create user',{...fields,password:'password'},{status:'ACTIVE'},async v=>{
      await api('users','POST',{...v,topics:'-',likeCount:0,emailVerified:true,notified:false,vatNumber:'-',businessName:'-'});
      await refresh();
    });
    search(root);
    for(const u of users) {
      const box=panel(root,person(u),u.profileType+' · '+u.status);
      editor(box,'Edit',{...fields,description:'textarea?',galleryName:'text?'},u,async v=>{await save('users',u,v);await refresh();});
      if(u.cv?.id) button(box,'CV',async()=>{
        const links=await api('media/url/'+u.cv.id);
        const link=url(links?.[0]);
        if (!link) throw Error('CV unavailable.');
        location.assign(link);
      });
      button(box,'Artworks',()=>location.hash='artworks/'+u.id);
      button(box,'Sales',async()=>{
        root.replaceChildren(); button(root,'Back',refresh);await Wundart.works(root,'sales',u.id);
      });
      if (u.id!==state.me.id) remove(box,'users/'+u.id,refresh);
    }
  }
  async function artworks(root,refresh,owner) {
    const rows=await list('artworks',owner?{artist:+owner}:undefined,['artist','mainAttachment','attachments','evaluation']);
    search(root);
    for(const w of rows) {
      const box=panel(root,w.name,`${name(w.artist)} · ${w.status} · ${eur(w.price)}`);
      if(url(w.mainAttachment?.url)) box.insertAdjacentHTML('beforeend',`<img width="100" alt="" src="${esc(url(w.mainAttachment.url))}">`);
      button(box,'Manage',()=>{root.replaceChildren();button(root,'Back',refresh);editWork(root,w,refresh,true);});
      for (const [label,status] of [['Approve','APPROVED'],['Decline','DECLINED']]) button(box,label,async()=>{
        if (!confirm(label+' this artwork?')) return;
        await save('artworks',w,{status}); await refresh();
      });
      editor(box,'Evaluate',{estimate:'number',shippingCosts:'number',report:'pdf?'},
        {estimate:w.evaluation?.estimate ?? w.price,shippingCosts:w.shippingCosts||0},async({estimate,shippingCosts,report})=>{
          const evaluation=(await save('evaluations',w.evaluation || {},{estimate,status:'EVALUATED',description:w.evaluation?.description || '-'})).data;
          await save('artworks',w,{price:estimate,shippingCosts,status:'EVALUATED',evaluation:evaluation.id,
            width:+w.width,height:+w.height,depth:+w.depth,weight:+w.weight,unit:+w.unit});
          try { if(report.length) await upload(report[0],{evaluation:evaluation.id}); }
          finally { await refresh(); }
        });
      remove(box,'artworks/'+w.id,refresh);
    }
  }
  async function subscriptions(root,refresh) {
    const [users,plans,subs]=await Promise.all([list('users'),list('plans'),list('subscriptions',undefined,['user','plan'])]);
    editor(root,'New subscription',{name:'text',description:'textarea?',user:choices(users,person),
      plan:choices(plans,p=>p.planName),kind:['LIFETIME','GIFT'],fromDate:'date?',toDate:'date?'},{},async v=>{
      if(v.kind==='GIFT' && (!v.fromDate || !v.toDate || v.fromDate>v.toDate)) throw Error('Enter a valid gift period.');
      if(v.kind!=='GIFT') v.fromDate=v.toDate=null;
      await api('subscriptions','POST',{...v,user:+v.user,plan:+v.plan,price:0}); await refresh();
    });
    search(root);
    for(const s of subs) {
      const box=panel(root,name(s.user),[s.name,s.kind,s.plan?.planName,s.fromDate,s.toDate,s.captureMeta?.status].join(' '));
      if(s.kind==='PAYPAL') box.insertAdjacentHTML('beforeend','<p>Deleting a record does not confirm PayPal cancellation.</p>');
      remove(box,'subscriptions/'+s.id,refresh);
    }
  }
  async function slides(root,refresh) {
    const rows=await list('slides');
    for(const s of [{},...rows]) {
      const box=panel(root,s.id?local(s.name):'New slide',s.id?(s.visible?'Visible':'Hidden'):'');
      editor(box,s.id?'Edit':'Create',{name:'text',visible:'checkbox',media:'images?'},{name:s.name?.['it-IT'],visible:s.visible},async v=>{
        const result=await save('slides',s,{name:{'it-IT':v.name},visible:v.visible});
        for(const f of v.media) await upload(f,{slide:s.id||result.data.id});
        await refresh();
      });
      if (!s.id) continue;
      button(box,'Media',async e=>{
        const rows=await list('media',{slide:s.id,fileScaling:'DEFAULT'});
        e.target.remove();
        for(const m of rows) {
          const item=panel(box,m.name);
          if(url(m.url)) item.insertAdjacentHTML('beforeend',`<img width="150" src="${esc(url(m.url))}" alt="">`);
          remove(item,'media/'+m.id,refresh);
        }
      });
      remove(box,'slides/'+s.id,refresh);
    }
  }
  async function members(root,exhibition,refresh) {
    const [users,works,invites,links]=await Promise.all([list('users'),list('artworks',undefined,['artist']),
      list('user-exhibitions',{exhibition},['user']),list('artwork-exhibitions',{exhibition},['artwork','artwork.artist'])]);
    const invited=new Set(invites.map(i=>id(i.user))),added=new Set(links.map(l=>id(l.artwork)));
    const invite=user=>api('user-exhibitions','POST',{exhibition,user});
    form(root,{user:choices(users.filter(u=>!invited.has(u.id)),person)},{},async v=>{await invite(+v.user);await refresh();},'Invite');
    const pending=[...new Set(links.map(l=>id(l.artwork.artist)).filter(k=>k&&!invited.has(k)))];
    if(pending.length) button(root,'Invite remaining artists ('+pending.length+')',async()=>{
      if (!confirm('Invite all '+pending.length+' remaining artists?')) return;
      try { for(const user of pending) await invite(user); } finally { await refresh(); }
    });
    for(const i of invites) remove(panel(root,name(i.user),'Invitation'),'user-exhibitions/'+i.id,refresh);
    form(root,{artwork:choices(works.filter(w=>!added.has(w.id)),w=>w.name+' · '+w.status)},{},async v=>{
      await api('artwork-exhibitions','POST',{exhibition,artwork:+v.artwork});await refresh();
    },'Add artwork');
    for(const l of links) remove(panel(root,l.artwork.name,'Exhibition entry'),'artwork-exhibitions/'+l.id,refresh);
  }
  async function exhibitions(root,refresh,key) {
    if (key) {button(root,'All exhibitions',()=>location.hash='exhibitions');return members(root,+key,refresh);}
    const rows=await list('exhibitions',undefined,['cover']);
    for(const x of [{},...rows]) {
      const box=panel(root,x.id?local(x.title):'New exhibition',x.curator);
      const fields={curator:'text?',startDate:'date',endDate:'date',cover:x.id?'image?':'image'};
      const initial={...x};
      const localized=['title','description','content'];
      for (const k of localized) for (const lang of ['En','It']) {
        fields[k+lang]=k==='title'&&lang==='En'?'text':'textarea?';
        initial[k+lang]=x[k]?.[lang.toLowerCase()];
      }
      editor(box,x.id?'Edit':'Create',fields,initial,async v=>{
        if(v.startDate>v.endDate) throw Error('End date precedes start date.');
        const payload={curator:v.curator||null,startDate:new Date(v.startDate+'T00:00:00').toISOString(),
          endDate:new Date(v.endDate+'T23:59:59').toISOString(),cover:v.cover.length?(await upload(v.cover[0])).id:x.cover?.id};
        for (const k of localized) payload[k]={en:v[k+'En'],it:v[k+'It']};
        await save('exhibitions',x,payload);await refresh();
      });
      if (x.id) {
        button(box,'Invitations & artworks',()=>location.hash='exhibitions/'+x.id);
        remove(box,'exhibitions/'+x.id,refresh);
      }
    }
  }
  async function translations(root,refresh,key) {
    const path=key?'translations':'languages';
    const rows=await list(path,key?{language:+key}:undefined);
    if(key) button(root,'Languages',()=>location.hash='translations');
    search(root);
    for(const row of [{},...rows]) {
      const box=panel(root,row.id?(row.key || row.name):'New entry',key?asText(row.translation):row.code);
      const fields=key?{key:'text',translation:'textarea',frontendOnly:'checkbox'}:{name:'text',code:'text'};
      editor(box,row.id?'Edit':'Create',fields,{...row,translation:asText(row.translation)},async v=>{
        if(key) { v.translation=parse(v.translation); if(!row.id) v.language=+key; }
        await save(path,row,v);await refresh();
      });
      if(row.id) {
        if(!key) button(box,'Translations',()=>location.hash='translations/'+row.id);
        remove(box,path+'/'+row.id,refresh);
      }
    }
  }
  async function journal(root,refresh) {
    const rows=await list('blogs',undefined,['cover']);
    search(root);
    for(const row of [{},...rows]) {
      const box=panel(root,row.title || 'New article',row.status);
      const fields={title:'text',content:'textarea',tags:'text?',externalAuthor:'text?',main:'checkbox',
        status:['DRAFT','PUBLISHED','HIDDEN'],cover:row.id?'image?':'image'};
      editor(box,row.id?'Edit':'Create',fields,{...row,content:asText(row.content),
        tags:asText(row.tags),status:row.status || 'DRAFT'},async v=>{
        const payload={...v,version:row.version || 1,author:id(row.author)||state.me.id,
          cover:v.cover.length?(await upload(v.cover[0])).id:row.cover.id,
          content:parse(v.content),tags:v.tags?parse(v.tags):[]};
        if(typeof payload.content==='string') payload.content={en:payload.content};
        if(typeof payload.tags==='string') payload.tags=payload.tags.split(',').map(s=>s.trim());
        await save('blogs',row,payload);await refresh();
      });
      if(row.id) remove(box,'blogs/'+row.id,refresh);
    }
  }
  async function templates(root,refresh,newsletter) {
    const path='mail-templates';
    const rows=await list(path,{newsletter},['father']);
    search(root);
    for(const row of [{},...rows]) {
      const box=panel(root,row.key || 'New template',row.subject);
      const fields={key:'text',subject:'text?',content:'textarea',system:'checkbox'};
      const edit=(r,label)=>editor(box,label,fields,{...r,content:asText(r.content)},async v=>{
        await save(path,r,{...v,newsletter,content:parse(v.content),father:id(r.father)||null});await refresh();
      });
      edit(row,row.id?'Edit':'Create');
      if(!row.id) continue;
      edit({...row,id:undefined,key:row.key+'-copy'},'Clone');
      button(box,'Preview',async()=>{
        const html=await api(path+'/build-template/'+encodeURIComponent(row.key),'POST',{});
        const frame=document.createElement('iframe');frame.setAttribute('sandbox','');frame.title='Preview';
        frame.srcdoc=html;box.append(frame);
      });
      if(newsletter) button(box,'Send to subscribers',async()=>{
        if (!confirm('Send '+row.key+' to ALL subscribers?')) return;
        const result=await api('newsletter-subscribers/send-to-all','POST',{templateKey:row.key});
        toast(result.message || 'Newsletter queued.');
      });
      remove(box,path+'/'+row.id,refresh);
    }
  }
  async function admin() {
    if(!state.admin) throw Error('Administrator access required.');
    $('.top .av').textContent=name(state.me).slice(0,2);
    $('.top .av').title=name(state.me);
    $('#mb').onclick=()=>$('#sb').classList.toggle('open');
    let query='';
    async function render() {
      const [route,key]=location.hash.slice(1).split('/');
      const view=Object.hasOwn(nav,route)?route:'dashboard';
      $('#snav').innerHTML=Object.entries(nav).map(([k,t])=>`<a href="#${k}" ${view===k?'aria-current="page"':''}>${t}</a>`).join('');
      $('#sb').classList.remove('open');
      $('#main').innerHTML=`<h1>${nav[view]}</h1><section id="records"></section>`;
      const root=$('#records');
      if(view==='dashboard') {
        const grid=document.createElement('div');grid.className='kp';root.append(grid);
        await Promise.all(['users','artworks','orders','subscriptions'].map(async path=>{
          const result=await api(path,'GET',undefined,{page:0,pageSize:1});
          button(panel(grid,path,result.totalCount ?? '—'),'Open',()=>location.hash=path==='users'?'people':path);
        }));
      }
      if(view==='people') await people(root,render);
      if(view==='orders') await Wundart.orders(root,true);
      if(view==='artworks') await artworks(root,render,key);
      if(view==='journal') await journal(root,render);
      if(view==='inbox') await Wundart.messages(root,true);
      if(view==='subscriptions') await subscriptions(root,render);
      if(view==='slides') await slides(root,render);
      if(view==='exhibitions') await exhibitions(root,render,key);
      if(view==='translations') await translations(root,render,key);
      if(view==='templates'||view==='newsletter') await templates(root,render,view==='newsletter');
      const input=$('input[type=search]',root);
      if(query && input && root.isConnected) {input.value=query;input.oninput();query='';}
    }
    action($('#gs'),async()=>{
      query=$('#gq').value.trim();
      const route=/^#?\d+$/.test(query)?'orders':'people';
      if(location.hash==='#'+route) await render(); else location.hash=route;
    },'submit');
    addEventListener('hashchange',()=>render().catch(report));
    await render();
  }
  Wundart.admin=admin;
})();
