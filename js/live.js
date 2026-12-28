// API mode shares the prototype's components but never reads its demo identities or overrides.
window.Wundart = (() => {
  const { $, $$, D, get, store, esc, toast, eur, card, framed, counts } = UI;
  const config = window.wundartConfig;
  const page = location.pathname.split('/').pop() || 'index.html';
  const base = config.api.replace(/\/$/, '');
  const tokenKey = 'wd.auth:' + base;
  const state = { me: null, admin: false };
  const id = x => Number(x?.id ?? x);
  const local = x => typeof x === 'object' && x ? x[store.get('lang','en')] || x.en || x.it || Object.values(x)[0] || '' : x ?? '';
  const name = u => u?.galleryName || [u?.firstName,u?.lastName].filter(Boolean).join(' ') || u?.nickname || 'Wundart';
  const url = raw => {
    try {
      if (!raw) return '';
      const u = new URL(raw, location.href);
      return ['https:','http:'].includes(u.protocol) ? u.href : '';
    } catch { return ''; }
  };
  async function api(path, method = 'GET', body, query = {}) {
    const target = new URL(base + '/' + path, location.href);
    for (const [k,v] of Object.entries(query)) {
      if (v !== undefined) target.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : v);
    }
    const token = sessionStorage.getItem(tokenKey);
    const lang = store.get('lang','en');
    const headers = { Accept: 'application/json, text/html', 'Accept-Language': lang+','+lang };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const res = await fetch(target, {method, headers, body, credentials:'include', redirect:'error'});
    const raw = await res.text();
    let result;
    try { result = raw ? JSON.parse(raw) : null; }
    catch {
      if (path.startsWith('mail-templates/build-template/') && res.ok) result=raw;
      else if (path.startsWith('paypal/subscription/') && /^[\w-]+$/.test(raw)) result = raw;
      else throw Error('Expected JSON. Check the Wundart API proxy.');
    }
    if (!res.ok || result?.error) {
      const error = Error(result?.message || result?.detail || 'Request failed (' + res.status + ')');
      error.status = res.status;
      throw error;
    }
    return result;
  }
  async function list(path, filters, includes, sorting) {
    const rows = [];
    for (let page = 0; ; page++) {
      const result = await api(path,'GET',undefined,{filters,includes,sorting,page,pageSize:100});
      const chunk = Array.isArray(result) ? result : result?.data;
      if (!Array.isArray(chunk)) throw Error('Invalid list response for ' + path);
      rows.push(...chunk);
      if (!result.totalCount || rows.length >= result.totalCount || (page+1)*100 >= result.totalCount) return rows;
    }
  }
  async function upload(file, extra = {}) {
    if (!file?.size) throw Error('Choose a file.');
    const form = new FormData();
    let width = 0, height = 0;
    if (file.type.startsWith('image/')) {
      const img = await createImageBitmap(file);
      width = img.width; height = img.height; img.close();
    }
    const fields = {name:file.name,mimetype:file.type,extension:file.name.split('.').pop(),
      width,height,size:file.size,url:'',fileScaling:'DEFAULT',...extra,file};
    for (const [key,value] of Object.entries(fields)) form.append(key,value);
    return (await api('media/upload','POST',form)).data;
  }
  function report(e) { toast(e.message || 'Request failed'); }
  function action(el, fn, event = 'click') {
    if (!el) return;
    el['on'+event] = async e => {
      e.preventDefault();
      if (el.dataset.busy) return;
      el.dataset.busy = '1';
      try { await fn(e); } catch (err) { report(err); }
      finally { delete el.dataset.busy; }
    };
  }
  const login = () => { location.href = 'login.html'; };
  async function session() {
    try {
      state.me = (await api('auth/me','GET',undefined,{includes:['roles.role','cover','subscription','subscription.plan','quotations','galleryParticipation']})).data;
    } catch (e) {
      if (![401,403].includes(e.status)) throw e;
      sessionStorage.removeItem(tokenKey);
    }
    state.admin = !!state.me?.roles?.some(r => r.role?.name === 'ADMIN');
    const account = $('#hd [aria-label="Your account"]');
    if (account) account.href = state.me ? 'account.html' : 'login.html';
    if (!state.admin) $('#ft a[href="admin.html"]')?.remove();
  }
  function person(u) {
    return {id:String(id(u)),name:name(u),bio:local(u.description),city:u.city || '',country:u.country || '',
      medium:u.technique || '',level:u.typeOfArtist || '',born:parseInt(u.birthday) || '—',since:parseInt(u.createdAt) || '—',
      likes:Number(u.likeCount)||0,photo:url(u.cover?.url)};
  }
  function artwork(a) {
    return {id:String(id(a)),artist:String(id(a.artist)),title:local(a.name),desc:local(a.description),
      w:Number(a.width)||1,h:Number(a.height)||1,depth:Number(a.depth)||0,year:Number(a.year)||'',
      price:Number(a.price),weight:Number(a.weight),likes:Number(a.wishesCount ?? a.likeCount)||0,
      medium:local(a.technique) || 'Other',material:local(a.technique),img:url(a.mainAttachment?.url),
      photos:(a.attachments || []).map(m=>url(m.url)).filter(Boolean),
      status:a.soldOut || a.unitAvailable === 0 ? 'Sold':'Available', added:String(a.createdAt || '').slice(0,10)};
  }
  async function journal() {
    D.posts=[];
    const posts=await list('blogs',{status:'PUBLISHED'},['cover'],{createdAt:'DESC'});
    D.posts=posts.filter(p=>p.status==='PUBLISHED').map(p=>{
      const plain=String(local(p.content)).replace(/<[^>]*>/g,' ').trim();
      return {id:encodeURIComponent(p.id),title:p.title,date:String(p.createdAt).slice(0,10),
        read:Math.max(1,Math.ceil(plain.split(/\s+/).length/200)),body:plain.split(/\n+/),
        excerpt:plain.slice(0,170),img:url(p.cover?.url),style:'journal'};
    });
  }
  async function catalogue() {
    const [works,artists,galleries] = await Promise.all([
      list('artworks',{status:'EVALUATION_ACCEPTED'},['mainAttachment','artist','attachments']),
      list('users/artists',{status:'ACTIVE'},['cover','covers']),
      list('users/galleries',{status:'ACTIVE'},['cover','covers'])
    ]);
    D.galleries = galleries.map(person);
    const people = new Map(artists.map(u => [id(u),u]));
    D.artworks = works.filter(a=>a.status==='EVALUATION_ACCEPTED' && id(a.artist)).map(a=>{
      if (!people.has(id(a.artist))) people.set(id(a.artist),a.artist);
      return artwork(a);
    });
    D.artists = [...people.values()].map(u => {
      const p = person(u);
      const gallery = galleries.find(g=>g.gallerySignCode && g.gallerySignCode===u.assignedToGallery);
      if (gallery) p.gallery = String(gallery.id);
      for (const a of D.artworks) if (a.artist===p.id) {
        a.gallery = p.gallery;
        p.medium ||= a.medium;
      }
      return p;
    });
    const likes = [];
    for (const [items,field] of [[works,'artwork'],[artists.concat(galleries),'artist']]) {
      for (const item of items) if (item.likeId) likes.push({id:item.likeId,[field]:item.id});
    }
    state.likes = likes;
    for (const [key,field] of [['wish','artwork'],['follow','artist']])
      store.set(key,likes.filter(l=>id(l[field])).map(l=>String(id(l[field]))));
    counts();
  }
  async function like(field, key) {
    if (!state.me) return login();
    const found = state.likes.find(l=>id(l[field])===Number(key));
    if (found) {
      await api('likes/'+found.id,'DELETE');
      state.likes.splice(state.likes.indexOf(found),1);
    } else {
      const body = {user:state.me.id,[field]:Number(key)};
      const r = await api('likes','POST',body);
      state.likes.push({...body,id:(r.data || r).id});
    }
    if (field==='artwork') UI.toggleWish(key);
    else { UI.toggleFollow(key); location.reload(); }
  }
  const cartRows = () => ({rows:UI.cart().map(key=>({artwork:Number(key),qty:1}))});
  let pending=Promise.resolve();
  function syncCart() {
    if (!state.me) return;
    const body=cartRows();
    pending=pending.then(()=>api('carts/preview','POST',body)).catch(report);
    return pending;
  }
  async function restoreCart() {
    const owner=state.me?.id || 0;
    const previous=get('cartOwner',0);
    if (previous && previous!==owner) store.set('cart',[]);
    if (owner && owner!==previous) {
      const remote=await api('carts/current-cart');
      const merged=new Set([...UI.cart(),...(remote.rows||[]).map(r=>String(id(r.artwork)))]);
      store.set('cart',[...merged]);
      if (merged.size) await syncCart();
    }
    store.set('cartOwner',owner);counts();
  }
  function bindPublic() {
    document.addEventListener('click',e=>{
      const b = e.target.closest('[data-wish],[data-follow],#fol');
      if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (b.disabled) return;
      b.disabled=true;
      like(b.dataset.wish ? 'artwork':'artist',b.dataset.wish || b.dataset.follow || location.hash.slice(1) || D.artists[0]?.id)
        .catch(report).finally(()=>b.disabled=false);
    },true);
    action($('#fnews'),async e=>{
      await api('newsletter-subscribers/subscribe','POST',{email:$('#fmail').value});
      e.target.reset(); toast('Subscription received.');
    },'submit');
    $('#ft .legal:last-child')?.remove();
    $('#ft a[href="artists.html"]')?.parentElement.insertAdjacentHTML('afterend','<li><a href="account.html#exhibitions">Exhibitions</a></li>');
    $$('.sample').forEach(el=>el.remove());
  }
  async function run(render) {
    if (!base) return render();
    try {
      for (const f of $$('#lf,#fnews,#cform,#mform')) f.onsubmit=e=>e.preventDefault();
      await session();
      const protectedPage = ['account.html','admin.html'].includes(page);
      if (protectedPage && !state.me) return login();
      if (page==='admin.html' && !state.admin) throw Error('Administrator access required.');
      if (page!=='admin.html' && page!=='login.html') await restoreCart();
      if (!['admin.html','login.html','cart.html'].includes(page)) await catalogue();
      if (page==='login.html') {
        D.artworks=[];
        try {
          const result=await api('artworks','GET',undefined,{filters:{status:'EVALUATION_ACCEPTED'},includes:['mainAttachment'],pageSize:1});
          if(result?.data?.[0]) D.artworks.push(artwork(result.data[0]));
        } catch { /* Account recovery must not depend on the decorative artwork. */ }
      }
      if (['index.html','journal.html'].includes(page)) {
        try { await journal(); } catch(e) { if(page==='journal.html') throw e; report(e); }
      }
      if (page==='admin.html') await Wundart.admin();
      else if (page==='account.html') await Wundart.account();
      else if (page==='cart.html') await Wundart.checkout();
      else {
        if ((page==='artist.html' && !D.artists.length) || (page==='artwork.html' && !D.artworks.length))
          throw Error('No matching result.');
        render();
        Wundart.publicForms();
      }
      bindPublic();
      if ($('#ft')) Wundart.preferences().catch(report);
    } catch (err) {
      const el = $('#main') || $('main') || document.body;
      el.innerHTML = `<div class="empty" role="alert">${esc(err.message)} <a href="index.html">Home</a></div>`;
    }
  }
  return {syncCart,api,list,upload,action,report,login,state,page,tokenKey,id,name,local,url,person,artwork,run};
})();
