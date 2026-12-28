(() => {
  const {api,action,report,state,tokenKey,page,upload,login,list,id} = Wundart;
  const {$,$$,D,esc,toast} = UI;
  const value = sel => $(sel)?.value?.trim() || '';
  async function signIn(email,password) {
    const auth = await api('auth/login','POST',{username:email,password});
    if (!auth?.data?.jwtToken) throw Error('Sign-in did not return a session.');
    sessionStorage.setItem(tokenKey,auth.data.jwtToken);
    location.href='account.html';
  }
  async function register(full,email,password,profileType,extra={}) {
    const [firstName,...rest] = full.trim().split(/\s+/);
    if (!rest.length) throw Error('Enter both first and last names.');
    await api('auth/signup','POST',{firstName,lastName:rest.join(' '),email,username:email,password,profileType,
      country:value('#country'),city:value('#city') || value('#f_city'),phone:value('#phone') || '-',...extra});
    await signIn(email,password);
  }
  const address = `<div class="field"><label>Country<input id="country" required></label></div>
    <div class="field"><label>Phone<input id="phone" type="tel"></label></div>`;
  const city = '<div class="field"><label>City<input id="city" required></label></div>';
  function join(tab) {
    const form = $('#f');
    $('#plans-sec').hidden = true;
    const type = {artists:'ARTIST',galleries:'GALLERY',collectors:'COLLECTOR'}[tab];
    if (type!=='COLLECTOR') {
      const product='WUNDART_'+type;
      list('plans',{productId:[product,product+'_GOLD']}).then(items=>{
        if (!form.isConnected || !items.length) return;
        $('#plans-sec').hidden=false;
        $('#bill').hidden=true;
        $('#plans-s').textContent='Select a plan in your account after registration.';
        $('#plans').innerHTML=items.map(p=>`<div class="plan"><h3>${esc(p.planName)}</h3><p>${esc(p.description)}</p><b>${UI.eur(p.price)}</b><a class="btn" href="#apply">Apply</a></div>`).join('');
      }).catch(report);
    }
    $('#f_terms').closest('label').insertAdjacentHTML('beforebegin',address + ($('#f_city')?'':city) +
      ($('#f_pw')?'':'<div class="field"><label>Password<input type="password" id="f_pw" required minlength="8"></label></div>'));
    action(form,async()=>{
      if (!form.reportValidity()) return;
      const file = $('#f_pdf')?.files[0];
      if (file?.size > 10485760) throw Error('The PDF limit is 10 MB.');
      const extra = {socialMediaLinks:value('#f_link'),interests:$$('#likes [aria-pressed=true]').map(b=>b.textContent.trim())};
      if (file) extra.cv = (await upload(file,{useAsCv:true,email:value('#f_email')})).id;
      if (type==='ARTIST') Object.assign(extra,{galleries:value('#f_gals'),typeOfArtist:value('#f_level'),assignedToGallery:value('#f_code') || undefined});
      if (type==='GALLERY') Object.assign(extra,{galleryName:value('#f_name'),roleInGallery:value('#f_level'),numberOfArtistPortfolio:Number(value('#f_n'))});
      await register(value('#f_contact') || value('#f_name'),value('#f_email'),$('#f_pw').value,type,extra);
    },'submit');
  }
  function auth() {
    $('.demo')?.remove();
    $('#rl').insertAdjacentHTML('beforeend',address+city);
    $('#l_role').innerHTML='<option value="COLLECTOR">Collector</option><option value="ARTIST">Artist</option><option value="GALLERY">Gallery</option>';
    const form=$('#lf');
    const token = new URLSearchParams(location.search).get('reset');
    if (token) {
      $('.pill-tabs').remove();
      form.innerHTML='<h1>Reset password</h1><label>New password<input type="password" id="new" required minlength="8"></label><label>Confirm password<input type="password" id="confirm" required minlength="8"></label><button class="btn">Save password</button>';
      action(form,async()=>{
        const password=$('#new').value,confirmPassword=$('#confirm').value;
        if (password!==confirmPassword) throw Error('Passwords do not match.');
        await api('auth/reset-password','PUT',{token,password,confirmPassword});
        login();
      },'submit');
      return;
    }
    const sync=()=>{ for(const input of $$('#rl input')) input.disabled=$('#rl').hidden; };
    sync(); ['#t1','#t2'].forEach(s=>$(s).addEventListener('click',sync));
    action(form,async()=>{
      const email=value('#l_email'),password=$('#l_pw').value;
      if ($('#rl').hidden) await signIn(email,password);
      else await register(value('#l_name'),email,password,value('#l_role'));
    },'submit');
    action($('#forgot'),async()=>{
      if (!$('#l_email').reportValidity()) return;
      await api('auth/recovery-password','POST',{email:value('#l_email')});
      toast('Check your email for recovery instructions.');
    });
  }
  async function send(to,text) {
    if (!state.me) return login();
    if (!to || to===state.me.id || !text.trim()) throw Error('Choose another recipient and enter a message.');
    const from = state.me.id;
    const existing = (await list('chats',{$or:[{fromUser:from,toUser:to},{fromUser:to,toUser:from}]},['fromUser','toUser']))
      .find(c=>[id(c.fromUser),id(c.toUser)].includes(to) && [id(c.fromUser),id(c.toUser)].includes(from));
    const chat = existing || (await api('chats','POST',{fromUser:from,toUser:to})).data;
    await api('messages','POST',{chat:chat.id,user:from,text});
  }
  async function quick(to,title) {
    if (!state.me) return login();
    const button=$('#mform button');
    if (button.disabled) return;
    button.disabled=true;
    try {
      await send(+to,title+' — '+value('#mtopic')+'\n'+value('#mtext'));
      $('#mform').reset(); $('#msg').classList.remove('open'); toast('Message sent.');
    } catch(e) {report(e);} finally {button.disabled=false;}
  }
  async function contact() {
    if (!state.me) return login();
    try {
      await api('chats/send-to-admin','POST',{text:['#c_topic','#c_order','#c_msg'].map(value).join('\n')});
      $('#cform').reset(); toast('Message sent.');
    } catch(e) {report(e);}
  }
  function publicForms() {
    if (page==='login.html') auth();
    if (page==='artwork.html') {
      const photos=()=>{
        const art=UI.work(location.hash.slice(1)) || D.artworks[0];
        const src=[...new Set([art.img,...art.photos].filter(Boolean))];
        if (src.length>1) {
          $('#stage').insertAdjacentHTML('afterend',`<div class="chips" id="photos">${src.map((s,i)=>`<button class="chip" data-image="${i}">${i+1}</button>`).join('')}</div>`);
          $('#photos').onclick=e=>{ if(e.target.dataset.image) $$('#stage img').forEach(img=>img.src=src[e.target.dataset.image]); };
        }
        if ($('#rate')) { $('#rate').textContent='Calculated at checkout'; $('#cty').disabled=true; }
      };
      photos(); addEventListener('hashchange',photos);
    }
  }
  Object.assign(Wundart,{join,publicForms,quick,send,contact});
})();

Wundart.preferences = async function preferences() {
  const { $, $$, esc, store, toast }=UI;
  const { list, api, action, state, page }=Wundart;
  const legal=$('#ft .legal');
  if (!legal) return;
  const prefs=store.get('consent',null);
  const keys=['preferences','statistics','marketing'];
  legal.insertAdjacentHTML('beforeend',`<details id="privacy"><summary>Cookie settings</summary>
    <p>Essential cookies are required for sign-in. Optional choices are saved in this browser.</p>
    ${keys.map(k=>`<label class="check"><input type="checkbox" name="${k}" ${prefs?.[k]?'checked':''}>${k}</label>`).join('')}
    <button class="btn sm" data-choice="all">Allow all</button>
    <button class="btn sm" data-choice="some">Save selection</button>
    <button class="btn sm" data-choice="none">Deny all</button></details>`);
  $('#privacy').open=!prefs;
  for(const b of $$('#privacy button')) action(b,()=>{
    const choices=Object.fromEntries(keys.map(k=>[k,b.dataset.choice==='all' || (b.dataset.choice==='some' && $('#privacy input[name='+k+']').checked)]));
    store.set('consent',choices);
    for(const k of keys) $('#privacy input[name='+k+']').checked=choices[k];
    $('#privacy').open=false;
    toast('Preferences saved.');
  });
  const languages=await list('languages');
  if(!languages.length) return;
  const code=store.get('lang','en');
  const current=languages.find(l=>l.code===code) || languages[0];
  legal.insertAdjacentHTML('beforeend',`<label>Language<select id="locale">${languages.map(l=>`<option value="${esc(l.code)}" ${l.id===current.id?'selected':''}>${esc(l.name)}</option>`).join('')}</select></label>`);
  $('#locale').onchange=e=>{store.set('lang',e.target.value);location.reload();};
  document.documentElement.lang=current.code;
  const text=await api('languages/frontend/'+encodeURIComponent(current.code));
  const map={
    '#nav a[href="artworks.html"]':'common.artworks','#nav a[href="artists.html"]':'common.artists',
    '#nav a[href="galleries.html"]':'common.galleries','#nav a[href="journal.html"]':'common.blog',
    '#ft a[href="account.html#exhibitions"]':'common.exhibitions','#ft a[href="admin.html"]':'common.backoffice',
    '#ft a[href="about.html"]':'common.aboutUs'
  };
  if(page==='index.html') Object.assign(map,{'#h1':'home.hero.title','.hero .wrap p':'home.hero.subtitle',
    '#hnew':'home.newArtworks.title','.cta a[href="artworks.html"]':'home.newArtworks.discovery'});
  if(page==='about.html') map.h1='aboutUs.hero.title';
  for(const [selector,key] of Object.entries(map)) {
    const target=$(selector);
    if(!target) continue;
    if(typeof text[key]==='string' && text[key]) target.textContent=text[key];
    if(!state.admin) continue;
    target.title='Alt-click to edit '+key;
    target.onclick=async e=>{
      if(!e.altKey) return;
      e.preventDefault();
      const value=prompt(key,target.textContent);
      if(!value) return;
      try {
        const [row]=await list('translations',{language:current.id,key});
        if(row) await api('translations/'+row.id,'PATCH',{translation:value});
        else await api('translations','POST',{language:current.id,key,translation:value,frontendOnly:true});
        target.textContent=value;
      } catch(err){ Wundart.report(err); }
    };
  }
};
