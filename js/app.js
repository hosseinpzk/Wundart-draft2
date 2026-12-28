/* Wundart prototype — shared components: header, footer, artwork renderer, cart, wishlist, follows, toast */
window.UI = (() => {
  const D = window.WD;
  /* apply changes made in the admin panel (kept in this browser) so the public pages reflect them */
  const live = !!window.wundartConfig.api;
  if (!live) try {
    const ov = JSON.parse(localStorage.getItem('wd_adm_aw') || '{}');
    D.artworks.forEach(a => Object.assign(a, ov[a.id] || {}));
    const mine = JSON.parse(localStorage.getItem('wd_myworks') || '[]');
    mine.forEach(w => { Object.assign(w, ov[w.id] || {}); if (!D.artworks.some(a => a.id === w.id)) D.artworks.unshift({ added: '2026-12-16', gallery: null, depth: 2, desc: 'New work from the studio.', ...w }); });
  } catch { }
  if (!/admin\.html$/.test(location.pathname)) D.artworks = D.artworks.filter(a => a.status !== 'Hidden' && a.status !== 'In review' && a.status !== 'Rejected');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => '€' + Number(n).toLocaleString('en-GB', { maximumFractionDigits: live ? 2 : 0 });
  const byId = (list, id) => list.find(x => x.id === id);
  const artist = id => byId(D.artists, id);
  const work = id => byId(D.artworks, id);
  const gallery = id => byId(D.galleries, id);
  const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

  /* storage, safe if blocked */
  const prefix = live ? 'wd_api_' + window.wundartConfig.api + ':' : 'wd_';
  const store = {
    get(k, f) { try { const v = localStorage.getItem(prefix + k); return v ? JSON.parse(v) : f; } catch { return f; } },
    set(k, v) { try { localStorage.setItem(prefix + k, JSON.stringify(v)); } catch { } mem[k] = v; }
  };
  const mem = {};
  const get = (k, f) => mem[k] ?? (mem[k] = store.get(k, f));

  /* icons */
  const I = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
  };

  /* generative artwork renderer: every sample artwork is drawn from its id, so no photos are needed */
  let uid = 0;
  function rng(seed) { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function svg(a) {
    if (live && a.img) return `<img src="${esc(a.img)}" alt="${esc(a.title)}" style="width:100%;height:auto">`;
    if (live && !a.pal) return '';
    const r = rng(a.id + a.style), W = 300, H = Math.round(300 * a.h / a.w), p = D.PAL[a.pal] || D.PAL.ultra;
    const pick = () => p[1 + Math.floor(r() * (p.length - 1))], bg = p[0], k = 'g' + (++uid), vari = (parseInt(String(a.id).replace(/\D/g, '')) || 0) % 3;
    let s = '';
    switch (a.style) {
      case 'field': {
        const n = 2 + Math.floor(r() * 2), m = W * .09; let y = m; const hh = (H - m * 2 - (n - 1) * m * .6) / n;
        s += `<rect width="${W}" height="${H}" fill="${p[1]}" opacity=".25"/>`;
        for (let i = 0; i < n; i++) { s += `<rect x="${m}" y="${y}" width="${W - m * 2}" height="${hh}" rx="8" fill="${p[1 + ((i + 1) % (p.length - 1))]}" opacity=".93"/>`; y += hh + m * .6; }
        break;
      }
      case 'orbit': {
        s += `<rect width="${W}" height="${H}" fill="${p[1]}" opacity=".35"/>`;
        const n = 6 + Math.floor(r() * 5);
        for (let i = 0; i < n; i++) { const rr = 14 + r() * W * .32; s += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${rr.toFixed(1)}" fill="${pick()}" opacity="${(.6 + r() * .4).toFixed(2)}"/>`; }
        s += `<circle cx="${W * .7}" cy="${H * .25}" r="${W * .09}" fill="${p[3]}"/>`;
        break;
      }
      case 'leaf': {
        s += `<rect width="${W}" height="${H}" fill="${p[3]}" opacity=".18"/>`;
        for (let i = 0; i < 18; i++) {
          const x = r() * W, y = r() * H, l = 50 + r() * 100, g = (r() * 360).toFixed(0), c = pick();
          s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g})"><path d="M0 0Q${l * .5} ${-l * .38} ${l} 0Q${l * .5} ${l * .38} 0 0Z" fill="${c}"/><path d="M0 0L${l} 0" stroke="${bg}" stroke-width="1.3" opacity=".55"/></g>`;
        }
        break;
      }
      case 'grid': {
        const c = 3 + Math.floor(r() * 3), cw = W / c, rows = Math.ceil(H / cw);
        for (let i = 0; i < c; i++) for (let j = 0; j < rows; j++) {
          const x = i * cw, y = j * cw, t = r();
          s += `<rect x="${x + 3}" y="${y + 3}" width="${cw - 6}" height="${cw - 6}" fill="${pick()}"/>`;
          if (t > .66) s += `<circle cx="${x + cw / 2}" cy="${y + cw / 2}" r="${cw / 3}" fill="${pick()}"/>`;
          else if (t > .4) s += `<path d="M${x + 3} ${y + cw - 3}L${x + cw - 3} ${y + 3}L${x + cw - 3} ${y + cw - 3}Z" fill="${pick()}"/>`;
        }
        break;
      }
      case 'lines': {
        for (let i = 0; i < 26; i++) {
          const y = H * i / 26 + r() * 6; let d = `M-10 ${y.toFixed(1)}`;
          for (let x = 0; x <= W + 30; x += 30) d += ` Q${x + 15} ${(y + (r() - .5) * 34).toFixed(1)} ${x + 30} ${(y + (r() - .5) * 8).toFixed(1)}`;
          s += `<path d="${d}" fill="none" stroke="${i % 5 === 0 ? p[1] : pick()}" stroke-width="${(1 + r() * 3.5).toFixed(1)}" stroke-linecap="round"/>`;
        }
        break;
      }
      case 'figure': {
        const cx = W / 2, f = (x, y) => `${(cx + x * W).toFixed(1)} ${(y * H).toFixed(1)}`, sw = .9 + r() * .2, v = vari;
        s += `<rect width="${W}" height="${H}" fill="${bg}"/><rect y="${H * .9}" width="${W}" height="${H * .1}" fill="${p[3]}"/>`;
        s += `<ellipse cx="${cx + W * .06}" cy="${H * .9}" rx="${W * .32}" ry="${H * .025}" fill="#000" opacity=".22"/>`;
        if (v === 0) {
          const body = `M${f(-.24 * sw, .9)} C${f(-.33, .62)} ${f(-.27, .36)} ${f(-.1, .2)} C${f(-.04, .13)} ${f(.04, .13)} ${f(.1, .2)} C${f(.27, .36)} ${f(.33 * sw, .62)} ${f(.24, .9)}Z`;
          s += `<clipPath id="${k}"><path d="${body}"/></clipPath><path d="${body}" fill="${p[1]}"/><rect x="${cx + W * .02}" y="0" width="${W}" height="${H}" fill="${p[2]}" opacity=".55" clip-path="url(#${k})"/>`;
          s += `<path d="M${f(0, .24)} C${f(.02, .45)} ${f(-.02, .62)} ${f(0, .86)}" stroke="${p[4]}" stroke-opacity=".35" stroke-width="2" fill="none"/>`;
        } else if (v === 1) { /* stacked stones */
          let y = .9; [[.3, .1], [.22, .09], [.26, .08], [.15, .07], [.1, .06]].forEach(([rx, ry], i) => { const ox = (r() - .5) * .08; s += `<ellipse cx="${cx + ox * W}" cy="${(y - ry) * H}" rx="${rx * W}" ry="${ry * H}" fill="${i % 2 ? p[2] : p[1]}"/><ellipse cx="${cx + ox * W + rx * W * .25}" cy="${(y - ry) * H}" rx="${rx * W * .7}" ry="${ry * H * .8}" fill="#000" opacity=".12"/>`; y -= ry * 2 - .01; });
        } else { /* arch */
          s += `<path d="M${f(-.28, .9)} L${f(-.28, .45)} A${W * .28} ${W * .28} 0 0 1 ${f(.28, .45)} L${f(.28, .9)} L${f(.12, .9)} L${f(.12, .45)} A${W * .12} ${W * .12} 0 0 0 ${f(-.12, .45)} L${f(-.12, .9)}Z" fill="${p[1]}"/>`;
          s += `<path d="M${f(.12, .9)} L${f(.12, .45)} A${W * .12} ${W * .12} 0 0 0 ${f(-.12, .45)} L${f(-.12, .5)} A${W * .1} ${W * .1} 0 0 1 ${f(.1, .5)} L${f(.1, .9)}Z" fill="${p[2]}" opacity=".6"/>`;
        }
        break;
      }
      case 'photo': {
        s += `<defs><linearGradient id="${k}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[3]}"/><stop offset="1" stop-color="${p[2]}"/></linearGradient><filter id="${k}n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${Math.floor(r() * 99)}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".22"/></feComponentTransfer></filter></defs>`;
        s += `<rect width="${W}" height="${H}" fill="url(#${k}l)"/>`;
        if (vari === 0) { /* figure with shadow on wall */
          const x = W * (.3 + r() * .4);
          s += `<ellipse cx="${x + W * .18}" cy="${H * .6}" rx="${W * .3}" ry="${H * .48}" fill="${p[2]}" opacity=".5"/><ellipse cx="${x}" cy="${H * .66}" rx="${W * .3}" ry="${H * .46}" fill="${p[4]}" opacity=".85"/><ellipse cx="${x - W * .06}" cy="${H * .3}" rx="${W * .12}" ry="${H * .13}" fill="${p[4]}"/>`;
        } else if (vari === 1) { /* window light across a room */
          s += `<rect width="${W}" height="${H}" fill="${p[4]}" opacity=".55"/>`;
          for (let i = 0; i < 3; i++) s += `<path d="M${W * (.15 + i * .22)} ${H * .1} l${W * .16} 0 l${W * .3} ${H * .85} l${-W * .16} 0Z" fill="${p[3]}" opacity=".8"/>`;
          s += `<rect x="0" y="${H * .78}" width="${W}" height="${H * .22}" fill="${p[1]}" opacity=".6"/>`;
        } else { /* close-up of skin and fabric */
          for (let i = 0; i < 7; i++) s += `<path d="M-20 ${H * (i / 6) + r() * 20} C${W * .3} ${H * (i / 6) - 40} ${W * .6} ${H * (i / 6) + 60} ${W + 20} ${H * (i / 6)}" stroke="${i % 2 ? p[4] : p[3]}" stroke-width="${18 + r() * 22}" fill="none" opacity=".75"/>`;
          s += `<circle cx="${W * (.3 + r() * .4)}" cy="${H * (.3 + r() * .4)}" r="${W * .04}" fill="${p[4]}"/>`;
        }
        s += `<rect width="${W}" height="${H}" filter="url(#${k}n)"/>`;
        break;
      }
    }
    const who = artist(a.artist)?.name || '';
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(a.title)} by ${esc(who)}"><rect width="${W}" height="${H}" fill="${bg}"/>${s}</svg>`;
  }
  /* a framed artwork, as it would hang; sculpture stands without a frame */
  function framed(a, cls = '') {
    const sc = a.medium === 'Sculpture';
    return `<div class="art ${sc ? 'sculp' : ''} ${cls}"><div class="frame ${sc || a.medium === 'Print' ? 'bare' : ''}" style="${a.w >= a.h ? 'width:100%' : `width:${Math.round(100 * a.w / a.h)}%`}">${a.img ? `<img src="${esc(a.img)}" alt="${esc(a.title)}" style="width:100%;aspect-ratio:${a.w}/${a.h};object-fit:cover">` : svg(a)}</div></div>`;
  }
  const tagFor = a => a.status === 'Sold' ? '<span class="tag sold">Sold</span>' : a.status === 'Reserved' ? '<span class="tag res">Reserved</span>' : (a.added >= '2026-12-01' ? '<span class="tag">New</span>' : '');
  function card(a) {
    const ar = artist(a.artist), w = get('wish', []).includes(a.id);
    return `<article class="card">${tagFor(a)}<a href="artwork.html#${a.id}">${framed(a)}<div class="meta"><span class="t">${esc(a.title)}</span><span class="p">${a.status === 'Sold' ? 'Sold' : eur(a.price)}</span><span class="by">${esc(ar.name)}, ${esc(ar.city)}</span><span class="by">${a.w}×${a.h} cm</span></div></a>
      <div class="acts"><button type="button" data-wish="${a.id}" aria-pressed="${w}" aria-label="Save ${esc(a.title)} to wishlist">${I.heart}</button>${a.status === 'Available' ? `<button type="button" data-add="${a.id}" aria-label="Add ${esc(a.title)} to cart">${I.bag}</button>` : ''}</div></article>`;
  }
  const avColor = id => ['#2639c9', '#b3261e', '#1f5f74', '#c8842b', '#6d8b6a', '#2b3a67', '#a5694f', '#3d3c3a'][parseInt(id.replace(/\D/g, '')) % 8];
  const avatar = (p, lg) => live && p.photo ? `<img class="av ${lg ? 'lg' : ''}" alt="" src="${esc(p.photo)}">` : `<span class="av ${lg ? 'lg' : ''}" style="background:${avColor(p.id)}" aria-hidden="true">${esc(p.name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>`;

  /* toast */
  let tt;
  function toast(msg) {
    let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* cart + wishlist + follows */
  const cart = () => get('cart', []);
  function addToCart(id) {
    const c = cart(); const a = work(id);
    if (!a || a.status !== 'Available') return toast('This artwork is not available.');
    if (c.includes(id)) return toast(`${a.title} is already in your cart.`);
    c.push(id); store.set('cart', c); if(live) Wundart.syncCart(); counts(); toast(`Added ${a.title} to your cart.`);
  }
  function removeFromCart(id) { store.set('cart', cart().filter(x => x !== id)); if(live) Wundart.syncCart(); counts(); }
  function toggleWish(id) {
    const w = get('wish', []); const on = !w.includes(id);
    store.set('wish', on ? [...w, id] : w.filter(x => x !== id)); counts();
    $$(`[data-wish="${id}"]`).forEach(b => b.setAttribute('aria-pressed', on));
    toast(on ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
  }
  function toggleFollow(id) {
    const f = get('follow', []); const on = !f.includes(id);
    store.set('follow', on ? [...f, id] : f.filter(x => x !== id));
    return on;
  }
  function counts() {
    $$('[data-count=cart]').forEach(e => { e.textContent = cart().length; e.dataset.v = cart().length; });
    $$('[data-count=wish]').forEach(e => { e.textContent = get('wish', []).length; e.dataset.v = get('wish', []).length; });
  }

  /* header + footer */
  const page = location.pathname.split('/').pop() || 'index.html';
  const navItems = [['artworks.html', 'Artworks'], ['artists.html', 'Artists'], ['galleries.html', 'Galleries'], ['journal.html', 'Journal'], ['join.html', 'Sell on Wundart']];
  const cur = h => (h === page || (h === 'artworks.html' && page === 'artwork.html') || (h === 'artists.html' && page === 'artist.html')) ? ' aria-current="page"' : '';
  function header() {
    const el = $('#hd'); if (!el) return;
    el.className = 'hd';
    const st = get('adm_set', null);
    if (st && st.ban && st.banText) el.insertAdjacentHTML('beforebegin', `<div style="background:var(--sun);color:#15151a;text-align:center;padding:8px 16px;font-weight:600;font-size:14px">${esc(st.banText)}</div>`);
    el.innerHTML = `<div class="wrap"><a class="logo" href="index.html" aria-label="Wundart home">Wundart<b></b></a>
      <nav class="nav" id="nav" aria-label="Main">${navItems.map(([h, t]) => `<a href="${h}"${cur(h)}>${t}</a>`).join('')}</nav>
      <div class="tools"><button class="ic" type="button" data-theme-toggle aria-label="Switch to dark mode"></button><button class="ic" type="button" id="sbtn" aria-label="Search artworks" aria-expanded="false">${I.search}</button>
      <a class="ic" href="account.html#wishlist" aria-label="Wishlist">${I.heart}<span class="n" data-count="wish"></span></a>
      <a class="ic" href="${get('user', null) ? 'account.html' : 'login.html'}" aria-label="Your account">${I.user}</a>
      <a class="ic" href="cart.html" aria-label="Cart">${I.bag}<span class="n" data-count="cart"></span></a>
      <button class="ic menu-btn" type="button" id="mbtn" aria-label="Menu" aria-expanded="false" aria-controls="nav">${I.menu}</button></div></div>
      <div class="search-bar" id="sbar"><form class="wrap" action="artworks.html" id="sform"><input id="sq" type="search" placeholder="Search artworks, artists, cities, mediums" aria-label="Search"><button class="btn" type="submit">Search</button></form></div>`;
    $('#mbtn').onclick = e => { const o = $('#nav').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
    $('#sbtn').onclick = e => { const o = $('#sbar').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); if (o) $('#sq').focus(); };
    $('#sform').onsubmit = e => { e.preventDefault(); try { sessionStorage.setItem('wd_q', $('#sq').value); } catch { } mem.q = $('#sq').value; location.href = 'artworks.html'; };
  }
  function footer() {
    const el = $('#ft'); if (!el) return;
    el.className = 'ft';
    el.innerHTML = `<div class="wrap cols"><div><a class="logo" href="index.html">Wundart</a><p style="max-width:34ch;margin-top:12px">A curated online platform of contemporary art for artists, galleries and collectors.</p>
      <form id="fnews" style="display:flex;gap:8px;max-width:420px;flex-wrap:wrap"><label for="fmail" style="width:100%;color:var(--sun)">Newsletter</label><input id="fmail" type="email" required placeholder="Your email" style="flex:1 1 200px;background:#fff;color:#15151a;border-color:#fff"><button class="btn sun" type="submit">Subscribe</button></form></div>
      <div><h4>Buy art</h4><ul><li><a href="artworks.html">All artworks</a></li><li><a href="artists.html">Artists</a></li><li><a href="galleries.html">Galleries</a></li><li><a href="join.html#collectors">Collector account</a></li></ul></div>
      <div><h4>Sell art</h4><ul><li><a href="join.html#artists">For artists</a></li><li><a href="join.html#galleries">For galleries</a></li><li><a href="join.html#artists-plans">Plans and fees</a></li><li><a href="admin.html">Admin panel</a></li></ul></div>
      <div><h4>Help</h4><ul><li><a href="about.html">About Wundart</a></li><li><a href="about.html#faq">FAQ</a></li><li><a href="about.html#returns">Shipping and returns</a></li><li><a href="about.html#contact">Contact us</a></li></ul></div></div>
      <div class="wrap legal"><span>Wundart di Enrico Pescarolo s.a.s., Via Bramante 13, 20154 Milano, Italy. P.IVA 12363370961</span><span><a href="about.html#terms">Terms</a>&nbsp;&nbsp; <a href="about.html#privacy">Privacy</a>&nbsp;&nbsp; <a href="about.html#cookies">Cookies</a></span></div>
      <div class="wrap legal" style="border:0;padding-top:0">Prototype with sample data. Artists, artworks, galleries, orders and figures shown are invented for this demo.</div>`;
    $('#fnews').onsubmit = e => { e.preventDefault(); e.target.reset(); toast('Thanks. Check your inbox to confirm your subscription.'); };
  }

  /* delegated actions */
  document.addEventListener('click', e => {
    const w = e.target.closest('[data-wish]'); if (w) { e.preventDefault(); toggleWish(w.dataset.wish); }
    const c = e.target.closest('[data-add]'); if (c) { e.preventDefault(); addToCart(c.dataset.add); }
    const m = e.target.closest('[data-close]'); if (m) m.closest('.modal').classList.remove('open');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal.open').forEach(m => m.classList.remove('open')); });
  function railButtons(rail, prev, next) {
    const go = d => rail.scrollBy({ left: d * rail.clientWidth * .8, behavior: 'smooth' });
    prev.onclick = () => go(-1); next.onclick = () => go(1);
    rail.tabIndex = 0; rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  }

  /* light / dark switch, remembered in this browser */
  function themeIcons() {
    const dark = document.documentElement.dataset.theme === 'dark';
    $$('[data-theme-toggle]').forEach(b => { b.innerHTML = dark ? I.sun : I.moon; b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label'); });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    window.__wdt = next;
    try { localStorage.setItem('wd_theme', next); } catch { }
    document.documentElement.dataset.theme = next; themeIcons();
  });
  /* label table cells so stacked tables on phones keep their column names */
  const lab = () => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } };
  const labObs = new MutationObserver(lab); labObs.observe(document.documentElement, { childList: true, subtree: true });
  header(); footer(); counts(); themeIcons();
  return { D, $, $$, esc, eur, date, artist, work, gallery, svg, framed, card, avatar, avColor, toast, store, get, cart, addToCart, removeFromCart, toggleWish, toggleFollow, counts, I, railButtons, tagFor };
})();
