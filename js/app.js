/* Site Starter: editor logic */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = SSGen.esc;
  const editor = $('#editor'), frame = $('#preview'), device = $('#device');
  const QR_LIB = 'js/vendor/qrcode.js'; // qrcode-generator 1.4.4, MIT, bundled so no outside server is needed
  let openBlock = null;
  const openSecs = new Set(['look', 'business']);
  let pendingTemplate = null;
  const isPremium = () => SS.state.plan === 'premium';

  /* ---------- toasts and dialogs ---------- */
  function toast(msg) {
    const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    let left = 4000, since = 0, timer = 0, over = false;
    const run = () => {
      const hold = over || document.hidden;
      if (hold && timer) { clearTimeout(timer); timer = 0; left -= Date.now() - since; }
      else if (!hold && !timer) { since = Date.now(); timer = setTimeout(t.drop, left); }
    };
    t.drop = () => { clearTimeout(timer); document.removeEventListener('visibilitychange', run); t.remove(); };
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { over = true; run(); } });
    t.addEventListener('pointerleave', () => { over = false; run(); });
    document.addEventListener('visibilitychange', run);
    box.style.top = Math.max(16, $('.topbar').getBoundingClientRect().bottom + 8) + 'px';
    box.prepend(t);
    while (box.children.length > 3) box.lastChild.drop();
    run();
  }
  const dialog = SSA11y.dialog;
  function confirmBox(title, text, yesLabel, onYes, danger) {
    dialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p>`, [['Keep it'], [yesLabel, onYes, danger ? 'danger' : 'dark']]);
  }

  /* ---------- saving + preview ---------- */
  let saveTimer, previewTimer, saveText = '', unsaved = false;
  function setSaveState(text) {
    if (saveText === text) return;
    saveText = text;
    $('#save-state').textContent = text;
    $$('.save-line').forEach(x => { x.textContent = text; });
  }
  function commit(structural) {
    setSaveState('Saving…');
    clearTimeout(saveTimer); unsaved = true;
    saveTimer = setTimeout(() => {
      unsaved = false;
      const ok = SS.save();
      setSaveState(ok ? 'Saved in this browser' : 'Not saved: browser storage is full');
      if (!ok) toast('Storage is full. Remove a photo or two so your work can save.');
    }, 300);
    if (structural) renderEditor();
    clearTimeout(previewTimer); previewTimer = setTimeout(updatePreview, 80);
    renderReceipts(); if (structural) renderTopbar();
  }
  let scrollY = 0;
  const parser = new DOMParser();
  function patchPreview(html) {
    let doc, win;
    try { doc = frame.contentDocument; win = frame.contentWindow; } catch (e) { return false; }
    if (!doc || !doc.body || doc.readyState !== 'complete' || typeof win.ssInit !== 'function') return false;
    const nd = parser.parseFromString(html, 'text/html');
    const st = doc.querySelector('style'), ns = nd.querySelector('style');
    if (!st || !ns) return false;
    if (st.textContent !== ns.textContent) st.textContent = ns.textContent;
    if (doc.title !== nd.title) doc.title = nd.title;
    const tcls = nd.body.className.match(/\bt-\w+/)?.[0] || '';
    doc.body.className = doc.body.className.replace(/\bt-\w+/, '').trim() + ' ' + tcls;
    const swap = (a, b) => { if (a.outerHTML !== b.outerHTML) a.replaceWith(doc.importNode(b, true)); };
    const oh = doc.querySelector('.hero'), nh = nd.querySelector('.hero');
    if (oh && nh) swap(oh, nh);
    const og = doc.querySelector('.grid'), ng = nd.querySelector('.grid');
    const ids = g => [...g.children].map(c => c.dataset.block || c.className).join();
    if (og && ng) {
      if (ids(og) !== ids(ng)) og.replaceWith(doc.importNode(ng, true));
      else [...ng.children].forEach((c, i) => swap(og.children[i], c));
    }
    const of = doc.querySelector('footer'), nf = nd.querySelector('footer');
    if (of && nf) swap(of, nf);
    const on = doc.querySelector('nav[aria-label="Contact"]'), nn = nd.querySelector('nav[aria-label="Contact"]');
    if (on && nn) swap(on, nn);
    else if (on) on.remove();
    else if (nn) doc.body.insertBefore(doc.importNode(nn, true), doc.querySelector('body > script'));
    win.ssInit();
    restorePick();
    return true;
  }
  let restorePick = () => {};
  function updatePreview() {
    const s = SS.current();
    if (s && frame.dataset.site === s.id && patchPreview(SSGen.render(s, { premium: isPremium(), preview: true }))) return;
    frame.dataset.site = s ? s.id : '';
    try { scrollY = frame.contentWindow.scrollY || 0; } catch (e) { scrollY = 0; }
    frame.onload = () => { try { frame.contentWindow.scrollTo(0, scrollY); } catch (e) {} wirePreview(); };
    frame.srcdoc = s ? SSGen.render(s, { premium: isPremium(), preview: true })
      : '<body style="font:16px system-ui;display:grid;place-items:center;height:90vh;color:#5A6070;margin:0">Pick a business type to start.</body>';
  }

  let picked = null;
  const DOTS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  function wirePreview() {
    const doc = frame.contentDocument; if (!doc || !doc.body) return;
    const desk = () => matchMedia('(pointer: fine) and (min-width: 821px)').matches;
    let bar = null, el = null;
    const clear = () => { bar?.remove(); bar = null; el?.classList.remove('ss-sel'); el = null; picked = null; };
    const place = () => {
      if (!bar || !el) return;
      const r = el.getBoundingClientRect(), W = doc.documentElement.clientWidth, H = doc.documentElement.clientHeight;
      const bw = bar.offsetWidth, bh = bar.offsetHeight, g = 10;
      let x = r.right - bw + g, y = r.top - bh / 2;
      if (x + bw > W - 6) x = W - bw - 6;
      if (x < 6) x = 6;
      if (y < 6) y = r.top + 8 < H - bh ? Math.max(6, r.top + 8) : r.bottom - bh - 8;
      if (y + bh > H - 6) y = Math.max(6, r.top - bh - 8);
      bar.style.left = x + 'px'; bar.style.top = y + 'px';
    };
    const pick = node => {
      clear();
      el = node; picked = node.dataset.block; el.classList.add('ss-sel');
      const id = picked, info = SS.blockInfo(id);
      bar = doc.createElement('div'); bar.className = 'ss-bar';
      bar.innerHTML = `<button type="button" data-ss="edit" aria-label="Edit ${esc(info.name)}" title="Edit ${esc(info.name)}">${DOTS}</button>${info.fixed ? '' : `<button type="button" data-ss="hide" aria-label="Hide ${esc(info.name)}" title="Hide ${esc(info.name)}">${X}</button>`}`;
      doc.body.append(bar); place();
      bar.addEventListener('click', e => {
        e.stopPropagation();
        const b = e.target.closest('[data-ss]'); if (!b) return;
        if (b.dataset.ss === 'edit') goToBlock(id);
        else { const s = SS.current(), blk = s && s.blocks.find(x => x.id === id); if (blk) { blk.on = false; picked = null; commit(true); toast(`${info.name} hidden.`); } }
      });
    };
    doc.addEventListener('click', e => {
      if (!desk()) return;
      const node = e.target.closest('[data-block]');
      if (e.target.closest('.ss-bar')) return;
      if (e.target.closest('a,button,summary')) e.preventDefault();
      if (!node) { clear(); return; }
      if (node === el) { goToBlock(node.dataset.block); return; }
      pick(node);
    }, true);
    doc.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });
    frame.contentWindow.addEventListener('scroll', place, { passive: true });
    frame.contentWindow.addEventListener('resize', place);
    restorePick = () => { if (!picked || !desk()) return; const n = doc.querySelector(`[data-block="${picked}"]`); if (n) pick(n); else clear(); };
    restorePick();
  }
  function goToBlock(id) {
    const s = SS.current(); if (!s) return;
    if (id === 'header' || id === 'call') {
      const sec = id === 'header' ? 'business' : 'contact';
      openSecs.add(sec); renderEditor();
      const d = $(`details.sec[data-sec="${sec}"]`);
      d?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      $(id === 'header' ? '[data-f="name"]' : '[data-f="phone"]')?.focus({ preventScroll: true });
      return;
    }
    openSecs.add('blocks'); openBlock = id; renderEditor();
    const btn = $(`[data-act="expand"][data-id="${id}"]`), card = btn?.closest('.block');
    card?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    card?.classList.add('flash'); setTimeout(() => card?.classList.remove('flash'), 900);
    (card?.querySelector('.block-body input, .block-body textarea, .block-body select') || btn)?.focus({ preventScroll: true });
  }

  /* ---------- top bar ---------- */
  function renderTopbar() {
    renderSiteMenu();
    const chip = $('#plan-chip');
    chip.textContent = isPremium() ? '★ Premium (demo)' : 'Free plan';
    chip.classList.toggle('premium', isPremium());
  }

  /* ---------- receipt ---------- */
  function receiptHtml(s) {
    if (!s) return `<p class="help save-line">${esc(saveText)}</p>`;
    const prem = isPremium();
    let proPreview = false;
    const lines = s.blocks.filter(b => b.on).map(b => {
      const info = SS.blockInfo(b.id);
      const v = info.pro && !prem ? 'PRO' : '✓';
      if (info.pro && !prem) proPreview = true;
      return `<div class="line"><span>${esc(info.name.toLowerCase())}</span><span class="dots"></span><span style="${v === 'PRO' ? 'font-weight:700' : ''}">${v}</span></div>`;
    }).join('');
    return `<div class="receipt"><div class="paper">
      <div style="text-align:center;font-weight:700">YOUR SITE #${esc(s.id.slice(0, 4).toUpperCase())}</div>
      <div style="text-align:center;color:var(--subtle)">${esc(s.name || 'untitled')}</div>
      <div class="dash"></div>${lines}<div class="dash"></div>
      <div class="line"><b>PLAN</b><span class="dots"></span><b>${prem ? 'PREMIUM' : 'FREE'}</b></div>
      <div class="line"><b>TOTAL</b><span class="dots"></span><b>$0.00</b></div>
      ${prem ? '<div style="color:var(--subtle)">demo: Premium cannot be charged</div>' : ''}
      ${proPreview ? '<div style="font-weight:700;margin-top:6px">PRO items show in preview only</div>' : ''}
      <div class="barcode" aria-hidden="true"></div><div class="save-line">${esc(saveText)}</div></div><div class="tear"></div></div>`;
  }
  function renderReceipts() {
    const h = receiptHtml(SS.current());
    $('#receipt-rail').innerHTML = h;
    const copy = $('#receipt-copy'); if (copy) copy.innerHTML = h;
  }

  /* ---------- editor ---------- */
  const CHEV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const UP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
  const DOWN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  const MAX = { name: 80, type: 60, tagline: 160, phone: 30, email: 120, address: 160, bookingUrl: 500 };
  const field = (label, key, val, type = 'text', extra = '') =>
    `<label class="field">${label}<input type="${type}" data-f="${key}" value="${esc(val)}" maxlength="${MAX[key]}" ${extra}></label>`;

  function presetPicker() {
    return `<div class="presets">${Object.keys(SS.PRESETS).map(p => `<button class="preset" type="button" data-act="preset" data-preset="${p}">${p === 'other' ? 'Something else' : p[0].toUpperCase() + p.slice(1)}</button>`).join('')}</div>`;
  }

  function blockBody(id, s) {
    const prem = isPremium(), info = SS.blockInfo(id);
    const proNote = '';
    switch (id) {
      case 'services':
        return proNote + s.services.map((x, i) => `<div class="mini">
          <input aria-label="Service ${i + 1} name" data-list="services" data-i="${i}" data-k="name" value="${esc(x.name)}" maxlength="80" placeholder="Haircut">
          <input aria-label="Service ${i + 1} price" data-list="services" data-i="${i}" data-k="price" value="${esc(x.price)}" maxlength="40" placeholder="$25">
          <button class="icon-btn" type="button" data-act="del" data-list="services" data-i="${i}" aria-label="Remove ${esc(x.name || 'item')}">${X}</button></div>`).join('')
          + `<button class="btn small" type="button" data-act="add" data-list="services">+ Add item</button>`;
      case 'hours':
        return s.hours.map((h, i) => `<div class="mini hours">
          <b>${h.day}</b>
          <label class="check"><input type="checkbox" data-hours-closed data-i="${i}" ${h.closed ? 'checked' : ''}> Closed</label>
          <input type="time" aria-label="${h.day} opens" data-hours="open" data-i="${i}" value="${esc(h.open)}" ${h.closed ? 'disabled' : ''}>
          <input type="time" aria-label="${h.day} closes" data-hours="close" data-i="${i}" value="${esc(h.close)}" ${h.closed ? 'disabled' : ''}></div>`).join('');
      case 'about':
        return `<label class="field">About you<textarea data-f="about" maxlength="2000" placeholder="What makes your business special?">${esc(s.about)}</textarea></label>`;
      case 'map':
        return '';
      case 'reviews':
        return proNote + s.reviews.map((r, i) => `<div style="display:grid;gap:6px"><div class="mini review">
          <input aria-label="Reviewer ${i + 1} name" data-list="reviews" data-i="${i}" data-k="name" value="${esc(r.name)}" maxlength="60" placeholder="Customer's first name">
          <select aria-label="Stars" data-list="reviews" data-i="${i}" data-k="stars">${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${+r.stars === n ? ' selected' : ''}>${n} ★</option>`).join('')}</select>
          <button class="icon-btn" type="button" data-act="del" data-list="reviews" data-i="${i}" aria-label="Remove review">${X}</button></div>
          <div class="mini faq"><textarea aria-label="Review ${i + 1} text" data-list="reviews" data-i="${i}" data-k="text" maxlength="800" placeholder="What they said, word for word">${esc(r.text)}</textarea></div></div>`).join('')
          + `<button class="btn small" type="button" data-act="add" data-list="reviews">+ Add a review</button>
          <label class="check"><input type="checkbox" data-check="reviewsReal" ${s.reviewsReal ? 'checked' : ''}> These are real reviews from real customers, copied word for word, and I have their permission to share them.</label>
          `;
      case 'gallery':
        return proNote + `<div class="thumbs">${s.gallery.map((d, i) => `<div class="thumb"><img src="${d}" alt="Photo ${i + 1}"><button type="button" data-act="photo-del" data-i="${i}" aria-label="Delete photo ${i + 1}">×</button></div>`).join('')}</div>
          <label class="btn small upload">Upload photos<input type="file" accept="image/*" multiple data-upload="gallery" class="sr"></label>
          `;
      case 'booking': {
        const bad = s.bookingUrl && !SSGen.safeUrl(s.bookingUrl);
        return proNote + field('Booking link', 'bookingUrl', s.bookingUrl, 'url', 'placeholder="https://calendly.com/your-shop"')
          + (bad ? '<p class="notice">Links need to start with https://</p>' : '');
      }
      case 'faq':
        return proNote + s.faq.map((x, i) => `<div style="display:grid;gap:6px"><div class="mini faq">
          <input aria-label="Question ${i + 1}" data-list="faq" data-i="${i}" data-k="q" value="${esc(x.q)}" maxlength="160" placeholder="Question">
          <button class="icon-btn" type="button" data-act="del" data-list="faq" data-i="${i}" aria-label="Remove question">${X}</button></div>
          <div class="mini faq"><textarea aria-label="Answer ${i + 1}" data-list="faq" data-i="${i}" data-k="a" maxlength="800" placeholder="Answer">${esc(x.a)}</textarea></div></div>`).join('')
          + `<button class="btn small" type="button" data-act="add" data-list="faq">+ Add a question</button>`;
      default: return '';
    }
  }

  const LEGAL = '<p class="help legal rail-copy"><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms</a></p>';
  function renderEditor() {
    const s = SS.current();
    if (!s) {
      editor.innerHTML = `<div class="group"><h2>What kind of business is it?</h2>${presetPicker()}</div>
        <div class="rail-copy" id="receipt-copy"></div>${LEGAL}`;
      renderReceipts();
      return;
    }
    const movable = s.blocks.filter(b => !SS.blockInfo(b.id).fixed).map(b => b.id);
    const blocks = s.blocks.map(b => {
      const info = SS.blockInfo(b.id);
      const mi = movable.indexOf(b.id);
      const hasBody = !['header', 'call'].includes(b.id);
      const open = openBlock === b.id;
      return `<div class="block${b.on ? ' on' : ''}">
        <div class="block-head">
          <button class="switch" type="button" role="switch" aria-checked="${b.on}" aria-label="${info.name} block" data-act="toggle" data-id="${b.id}" ${info.fixed ? 'disabled title="Always on"' : ''}></button>
          <div class="name"><b>${info.name}${info.pro ? ' <span class="pro">Pro</span>' : ''}</b><span>${info.fixed && b.id === 'call' ? 'Always on: customers can always reach you.' : info.desc}</span></div>
          ${hasBody ? `<button class="icon-btn" type="button" data-act="expand" data-id="${b.id}" aria-expanded="${open}" aria-label="Edit ${info.name}" style="${open ? 'transform:rotate(180deg)' : ''}">${CHEV}</button>` : ''}
        </div>
        ${hasBody && open ? `<div class="block-body"><div class="order-row">Position
          <button class="icon-btn" type="button" data-act="up" data-id="${b.id}" aria-label="Move ${info.name} up" ${mi <= 0 ? 'disabled' : ''}>${UP}</button>
          <button class="icon-btn" type="button" data-act="down" data-id="${b.id}" aria-label="Move ${info.name} down" ${mi === movable.length - 1 ? 'disabled' : ''}>${DOWN}</button></div>${blockBody(b.id, s)}</div>` : ''}
      </div>`;
    }).join('');

    const tpl = SS.TEMPLATES[s.template] ? s.template : 'classic';
    const sec = (key, title, icon, summary, body) => `<details class="sec" data-sec="${key}"${openSecs.has(key) ? ' open' : ''}>
        <summary><span class="sec-ico" aria-hidden="true">${icon}</span><span class="sec-t"><b>${title}</b><small>${esc(summary)}</small></span><span class="sec-chev" aria-hidden="true">${CHEV}</span></summary>
        <div class="sec-body">${body}</div></details>`;
    const on = s.blocks.filter(b => b.on).length;
    editor.innerHTML = `
      ${sec('look', 'Look', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>', `${SS.TEMPLATES[tpl].name} · ${(SS.THEMES[s.theme] || SS.THEMES.coral).name}`, `
        <div class="tpl-now"><div><b>${SS.TEMPLATES[tpl].name}</b></div><button class="btn small dark" type="button" data-act="looks">Browse looks</button></div>
        <div class="tpl-strip" role="group" aria-label="Look">${Object.entries(SS.TEMPLATES).map(([k, t]) => `<button type="button" data-act="tpl" data-v="${k}" aria-pressed="${tpl === k}">${t.name}</button>`).join('')}</div>
        <div class="field"><span id="theme-label">Colors</span><div id="theme-dd"></div></div>
        <div class="field"><span>Font</span><div class="seg" role="group" aria-label="Font style">${Object.entries(SS.FONTS).map(([k, f]) => `<button type="button" data-act="font" data-v="${k}" aria-pressed="${s.font === k}">${f.name}</button>`).join('')}</div></div>`)}
      ${sec('business', 'Business', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>', s.name || 'Name, tagline, logo', `
        ${field('Business name', 'name', s.name, 'text', 'placeholder="Lucky Laundromat" autocomplete="organization"')}
        ${field('What you do', 'type', s.type, 'text', 'placeholder="Laundromat"')}
        ${field('Short tagline', 'tagline', s.tagline, 'text', `placeholder="${esc((SS.PRESETS[s.preset] || SS.PRESETS.other).tagline)}"`)}
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          ${s.logo ? `<div class="thumb" style="width:64px"><img src="${s.logo}" alt="Your logo"><button type="button" data-act="logo-del" aria-label="Delete logo">×</button></div>` : ''}
          <label class="btn small upload">${s.logo ? 'Change logo' : 'Upload logo'}<input type="file" accept="image/*" data-upload="logo" class="sr"></label>
        </div>`)}
      ${sec('contact', 'Contact', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>', s.phone || 'Phone, email, address', `
        <div class="two">${field('Phone', 'phone', s.phone, 'tel', 'placeholder="(555) 014-2290" autocomplete="tel"')}${field('Email', 'email', s.email, 'email', 'placeholder="hello@shop.com" autocomplete="email"')}</div>
        ${field('Address', 'address', s.address, 'text', 'placeholder="12 Elm Street, Springfield" autocomplete="street-address"')}`)}
      ${sec('blocks', 'Blocks', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/></svg>', `${on} on · tap one to edit`, blocks)}
      <div class="rail-copy" id="receipt-copy"></div>${LEGAL}`;
    $('#theme-dd').append(SSA11y.dropdown({
      labelledby: 'theme-label', value: s.theme,
      options: Object.entries(SS.THEMES).map(([value, t]) => ({ value, label: t.name, hint: t.hint, swatch: [t.accent, t.dark] })),
      onSelect: v => { s.theme = v; commit(false); }, onPreview: v => paint(v || s.theme),
    }).el);
    renderReceipts();
  }
  function paint(key) {
    const root = frame.contentDocument && frame.contentDocument.documentElement;
    if (!root) return;
    if (document.documentElement.dataset.motion === 'reduce') root.style.setProperty('--fade', '0s');
    Object.entries(SSGen.vars(SS.THEMES[key] || SS.THEMES.coral)).forEach(([k, v]) => root.style.setProperty(k, v));
  }

  /* ---------- images ---------- */
  async function shrink(file, max) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', .82);
    } finally { URL.revokeObjectURL(url); }
  }
  async function handleUpload(input) {
    const id = SS.state.currentId; if (!SS.current()) return;
    const kind = input.dataset.upload, picked = [...input.files];
    input.value = '';
    const files = picked.filter(f => f.type.startsWith('image/') && f.size <= 25e6);
    if (files.length < picked.length) toast('Skipped a file. Photos need to be images under 25 MB.');
    let added = false;
    for (const f of kind === 'logo' ? files.slice(0, 1) : files) {
      let data;
      try { data = await shrink(f, kind === 'logo' ? 256 : 1200); }
      catch (e) { toast("That image couldn't be read. Try a JPG or PNG."); continue; }
      const s = SS.state.sites.find(x => x.id === id); if (!s) return;
      if (kind === 'logo') s.logo = data;
      else if (s.gallery.length >= 12) { toast('The gallery holds up to 12 photos.'); break; }
      else s.gallery.push(data);
      added = true;
    }
    if (added) commit(true);
  }

  /* ---------- editor events ---------- */
  editor.addEventListener('input', e => {
    const t = e.target, s = SS.current(); if (!s) return;
    if (t.dataset.f) { s[t.dataset.f] = t.value; commit(false); if (t.dataset.f === 'name') renderTopbar(); return; }
    if (t.dataset.list && t.dataset.k) { s[t.dataset.list][+t.dataset.i][t.dataset.k] = t.value; commit(false); return; }
    if (t.dataset.hours) { s.hours[+t.dataset.i][t.dataset.hours] = t.value; commit(false); }
  });
  editor.addEventListener('change', e => {
    const t = e.target, s = SS.current(); if (!s) return;
    if (t.matches('[data-hours-closed]')) { s.hours[+t.dataset.i].closed = t.checked; commit(true); }
    else if (t.dataset.check) { s[t.dataset.check] = t.checked; commit(true); }
    else if (t.dataset.upload) handleUpload(t);
    else if (t.dataset.f === 'bookingUrl') commit(true);
  });
  editor.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, s = SS.current();
    if (act === 'preset') { createSite(b.dataset.preset); return; }
    if (act === 'upgrade') { upgrade(); return; }
    if (!s) return;
    const idx = id => s.blocks.findIndex(x => x.id === id);
    if (act === 'toggle') {
      const blk = s.blocks[idx(b.dataset.id)]; blk.on = !blk.on;
      if (blk.on && SS.blockInfo(blk.id).pro && !isPremium()) toast('Pro block added to your preview. Upgrade to include it when you export.');
      if (blk.on) openBlock = blk.id;
      commit(true); $(`[data-act="toggle"][data-id="${blk.id}"]`)?.focus();
    }
    if (act === 'up' || act === 'down') {
      const fixedCount = s.blocks.filter(x => SS.blockInfo(x.id).fixed).length;
      const i = idx(b.dataset.id), j = act === 'up' ? i - 1 : i + 1;
      if (j < fixedCount || j >= s.blocks.length) return;
      [s.blocks[i], s.blocks[j]] = [s.blocks[j], s.blocks[i]];
      commit(true); $(`[data-act="${act}"][data-id="${b.dataset.id}"]`)?.focus();
    }
    if (act === 'expand') { openBlock = openBlock === b.dataset.id ? null : b.dataset.id; renderEditor(); $(`[data-act="expand"][data-id="${b.dataset.id}"]`)?.focus(); }
    if (act === 'add') {
      const blank = { services: { name: '', price: '' }, reviews: { name: '', stars: 5, text: '' }, faq: { q: '', a: '' } }[b.dataset.list];
      s[b.dataset.list].push(blank); commit(true);
      const inputs = $$(`[data-list="${b.dataset.list}"][data-k]`); inputs[inputs.length - (b.dataset.list === 'services' ? 2 : b.dataset.list === 'reviews' ? 3 : 2)]?.focus();
    }
    if (act === 'del') { s[b.dataset.list].splice(+b.dataset.i, 1); commit(true); }
    if (act === 'photo-del') { s.gallery.splice(+b.dataset.i, 1); commit(true); toast('Photo deleted.'); }
    if (act === 'logo-del') { s.logo = ''; commit(true); toast('Logo deleted.'); }
    if (act === 'font') { s.font = b.dataset.v; commit(true); $(`[data-act="font"][data-v="${s.font}"]`)?.focus(); }
    if (act === 'tpl') { s.template = b.dataset.v; commit(true); $(`[data-act="tpl"][data-v="${s.template}"]`)?.focus(); }
    if (act === 'looks') openLooks();
  });

  editor.addEventListener('toggle', e => {
    const d = e.target; if (!d.matches || !d.matches('details.sec')) return;
    if (d.open) openSecs.add(d.dataset.sec); else openSecs.delete(d.dataset.sec);
  }, true);

  function openLooks() {
    const s = SS.current(); if (!s) return;
    const box = document.createElement('div');
    box.className = 'scrim looks-scrim';
    box.innerHTML = `<div class="looks-dlg" role="dialog" aria-modal="true" aria-labelledby="looks-t"><div class="looks-head"><h2 id="looks-t">Pick a look</h2><button class="icon-btn" type="button" data-x aria-label="Close">${X}</button></div><div id="looks-ring"></div></div>`;
    document.body.append(box);
    const last = document.activeElement;
    document.body.classList.add('looks-open');
    const close = () => { box.remove(); document.body.classList.remove('looks-open'); document.removeEventListener('keydown', onKey); last?.focus?.(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-x]')) close(); });
    SSRing.mount($('#looks-ring', box), {
      label: 'Looks for your site', value: s.template || 'classic', pickLabel: 'Use',
      items: Object.entries(SS.TEMPLATES).map(([k, t]) => ({ key: k, name: t.name, hint: t.hint, html: SSGen.render(s, { template: k, premium: isPremium(), static: true }) })),
      onPick: k => { s.template = k; close(); commit(true); toast(`${SS.TEMPLATES[k].name} is on.`); },
    });
    $('.ring-stage', box).focus();
  }

  /* ---------- sites ---------- */
  function createSite(preset) {
    const site = SS.newSite(preset);
    if (preset !== 'other') site.type = preset[0].toUpperCase() + preset.slice(1);
    if (pendingTemplate) { site.template = pendingTemplate; pendingTemplate = null; }
    SS.state.sites.push(site); SS.state.currentId = site.id; openBlock = null;
    commit(true);
    $('[data-f="name"]')?.focus();
  }
  const SLOTS = { free: 1, premium: 4 };
  const slots = () => SLOTS[isPremium() ? 'premium' : 'free'];
  function newSiteFlow() {
    if (SS.state.sites.length >= slots()) {
      if (!isPremium()) upgrade('Free includes 1 website. Premium has room for 4.');
      else toast('All 4 Premium slots are in use. Delete a site in Settings to free one.');
      return;
    }
    const d = dialog(`<h2>New site</h2><p>What kind of business is it?</p>${presetPicker()}`, [['Cancel']]);
    d.el.addEventListener('click', e => { const p = e.target.closest('[data-preset]'); if (p) { d.close(); createSite(p.dataset.preset); } });
  }
  const sdd = $('#site-dd');
  let sddOpen = false;
  function renderSiteMenu() {
    const cur = SS.current(), used = SS.state.sites.length, cap = slots();
    const rows = SS.state.sites.map((x, i) => `<li role="menuitemradio" tabindex="-1" aria-checked="${x.id === SS.state.currentId}" data-site="${x.id}" style="--i:${i}"><span class="sdd-dot" style="--c:${esc((SS.THEMES[x.theme] || SS.THEMES.green).accent)}"></span><span class="sdd-name">${esc(x.name || 'Untitled site')}</span><span class="sdd-tick" aria-hidden="true">✓</span></li>`);
    for (let i = used; i < 4; i++) {
      rows.push(i < cap
        ? `<li role="menuitem" tabindex="-1" data-new class="sdd-empty" style="--i:${i}"><span class="sdd-plus" aria-hidden="true">+</span><span class="sdd-name">New site</span></li>`
        : `<li role="menuitem" tabindex="-1" data-up class="sdd-lock" style="--i:${i}"><span class="sdd-plus" aria-hidden="true">★</span><span class="sdd-name">Slot ${i + 1}</span><span class="pro">Pro</span></li>`);
    }
    sdd.innerHTML = `<button type="button" class="sdd-btn" aria-haspopup="menu" aria-expanded="${sddOpen}"><span class="sdd-dot" style="--c:${esc(cur ? (SS.THEMES[cur.theme] || SS.THEMES.green).accent : 'var(--line-strong)')}"></span><span class="sdd-name">${esc(cur ? cur.name || 'Untitled site' : 'No site yet')}</span><span class="sdd-count">${used}/${cap}</span><span class="sdd-chev" aria-hidden="true"></span></button>${sddOpen ? `<ul class="sdd-list" role="menu" aria-label="Your sites">${rows.join('')}</ul>` : ''}`;
  }
  function openSites(focusFirst) {
    sddOpen = true; renderSiteMenu();
    const items = $$('.sdd-list li', sdd);
    (items.find(li => li.getAttribute('aria-checked') === 'true') || items[0])?.focus({ preventScroll: true });
  }
  function closeSites(refocus) {
    if (!sddOpen) return;
    const list = $('.sdd-list', sdd);
    sddOpen = false; $('.sdd-btn', sdd).setAttribute('aria-expanded', 'false');
    const done = () => { renderSiteMenu(); if (refocus) $('.sdd-btn', sdd).focus(); };
    if (!list || matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce') return done();
    list.classList.add('out'); setTimeout(done, 120);
  }
  sdd.addEventListener('click', e => {
    if (e.target.closest('.sdd-btn')) { sddOpen ? closeSites(true) : openSites(); return; }
    const li = e.target.closest('li'); if (!li) return;
    if (li.dataset.site) { const changed = li.dataset.site !== SS.state.currentId; SS.state.currentId = li.dataset.site; closeSites(true); if (changed) { openBlock = null; commit(true); } }
    else if ('new' in li.dataset) { closeSites(false); newSiteFlow(); }
    else if ('up' in li.dataset) { closeSites(false); upgrade('Premium has room for 4 websites.'); }
  });
  sdd.addEventListener('keydown', e => {
    const items = $$('.sdd-list li', sdd), at = items.indexOf(document.activeElement);
    if (!sddOpen) { if (e.key === 'ArrowDown' && e.target.closest('.sdd-btn')) { e.preventDefault(); openSites(); } return; }
    if (e.key === 'Escape') { e.preventDefault(); closeSites(true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[Math.min(items.length - 1, at + 1)]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[Math.max(0, at - 1)]?.focus(); }
    else if ((e.key === 'Enter' || e.key === ' ') && at >= 0) { e.preventDefault(); items[at].click(); }
    else if (e.key === 'Tab') closeSites(false);
  });
  document.addEventListener('pointerdown', e => { if (sddOpen && !sdd.contains(e.target)) closeSites(false); });

  /* ---------- plan: upgrade and cancel ---------- */
  function upgrade(reason) {
    if (isPremium()) { toast("You're already on Premium."); return; }
    dialog(`<h2>Premium (demo)</h2>
      ${reason ? `<p style="color:var(--ink);font-weight:600">${esc(reason)}</p>` : ''}
      <ul><li>4 websites</li><li>Reviews, photo gallery, booking button and FAQ blocks</li><li>QR code flyer</li><li>No footer badge</li></ul>
      <p>Planned price: $5 a month. No free trial. Cancel any time.</p>`,
      [['Not now'], ['Switch to Premium (demo)', () => { SS.state.plan = 'premium'; commit(true); toast('Premium is on. You can cancel any time in Settings.'); }, 'pri']]);
  }
  function cancelPremium() {
    SS.state.plan = 'free'; commit(true);
    toast("Premium cancelled. You're on the Free plan. Your Pro content stays saved.");
  }
  $('#plan-chip').addEventListener('click', () => isPremium() ? openSettings() : upgrade());

  /* ---------- settings: plan and data ---------- */
  function openSettings() {
    const s = SS.current();
    const d = dialog(`<h2>Settings</h2>
      <h3 style="font-size:1.0625rem;margin:14px 0 6px">Plan</h3>
      <p>You're on <b>${isPremium() ? 'Premium (demo)' : 'Free'}</b>.</p>
      ${isPremium() ? '<button class="btn small danger" type="button" data-s="cancel">Cancel Premium</button>' : '<button class="btn small pri" type="button" data-s="upgrade">See Premium</button>'}
      <h3 style="font-size:1.0625rem;margin:20px 0 6px">Your data</h3>
      <p>Your sites, text and photos are stored only in this browser. Nothing is uploaded to us.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button class="btn small" type="button" data-s="download">Download my data</button>
        ${s ? '<button class="btn small danger" type="button" data-s="del-site">Delete this site</button>' : ''}
        <button class="btn small danger" type="button" data-s="del-all">Delete everything</button>
      </div>
      <p class="help legal" style="margin-top:14px"><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms</a></p>`, [['Done']]);
    d.el.addEventListener('click', e => {
      const a = e.target.closest('[data-s]')?.dataset.s; if (!a) return;
      d.close();
      if (a === 'cancel') cancelPremium();
      if (a === 'upgrade') upgrade();
      if (a === 'download') {
        const blob = new Blob([JSON.stringify(SS.state, null, 2)], { type: 'application/json' });
        const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'site-starter-data.json';
        document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
      if (a === 'del-site') confirmBox('Delete this site?', `"${s.name || 'Untitled site'}" and its photos will be erased from this browser. This can't be undone.`, 'Delete site', () => {
        SS.state.sites = SS.state.sites.filter(x => x.id !== s.id); SS.state.currentId = SS.state.sites[0]?.id || null; openBlock = null; commit(true); toast('Site deleted.');
      }, true);
      if (a === 'del-all') confirmBox('Delete everything?', 'Every site, photo and setting will be erased from this browser. This cannot be undone.', 'Delete everything', () => {
        clearTimeout(saveTimer); unsaved = false; SS.deleteEverything(); SSA11y.reset(); openBlock = null; setSaveState('Nothing saved'); renderEditor(); renderTopbar(); renderReceipts(); updatePreview();
        toast('Everything is deleted from this browser, photos included.');
      }, true);
    });
  }
  $('#settings-btn').addEventListener('click', openSettings);

  /* ---------- export ---------- */
  const slug = s => (s.name || 'my-site').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-site';
  $('#export-btn').addEventListener('click', () => {
    const s = SS.current();
    if (!s) { toast('Pick a business type first.'); return; }
    if (!s.name.trim()) { toast('Add your business name first.'); $('[data-f="name"]')?.focus(); return; }
    const html = SSGen.render(s, { premium: isPremium() });
    const left = s.blocks.filter(b => b.on && SS.blockInfo(b.id).pro && !isPremium()).map(b => SS.blockInfo(b.id).name);
    const d = dialog(`<h2>Export your site</h2>
      <p>You'll get one HTML file. Upload it to any web host (GitHub Pages and Netlify have free plans) and it just works.</p>
      ${left.length ? `<p class="notice">Left out because they're Pro: ${esc(left.join(', '))}.</p>` : ''}
      <p style="margin-top:14px"><button class="btn small" type="button" data-qr>QR flyer <span class="pro">Pro</span></button></p>`,
      [['Copy HTML', () => { navigator.clipboard.writeText(html).then(() => toast('HTML copied.'), () => toast('Your browser blocked copying. Use Download instead.')); }],
       ['Download file', () => {
         const blob = new Blob([html], { type: 'text/html' });
         const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = slug(s) + '.html';
         document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
         toast(`Downloaded ${slug(s)}.html`);
       }, 'pri']]);
    d.el.addEventListener('click', e => { if (e.target.closest('[data-qr]')) { d.close(); qrFlyer(); } });
  });

  /* ---------- QR flyer (Premium) ---------- */
  function loadScript(src) {
    return new Promise((ok, fail) => {
      if (window.qrcode) return ok();
      const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = fail; document.head.append(el);
    });
  }
  async function qrFlyer() {
    if (!isPremium()) { upgrade('The QR code flyer is a Premium tool.'); return; }
    const s = SS.current(); if (!s) { toast('Make a site first.'); return; }
    let libOk = true;
    try { await loadScript(QR_LIB); } catch (e) { libOk = false; }
    const d = dialog(`<h2>QR code flyer</h2><p>Print it for your window, counter or van.</p>
      <label class="field">Where does your website live?<input type="url" id="qr-url" value="${esc(s.siteUrl)}" maxlength="500" placeholder="https://your-shop.netlify.app"></label>
      <div id="flyer" style="margin-top:14px"><h3>${esc(s.name || 'Your business')}</h3><p style="margin:0 0 10px">Scan to visit our website</p><div class="qr" id="qr-box"></div>${s.phone ? `<p style="margin:10px 0 0;font-weight:700">${esc(s.phone)}</p>` : ''}</div>`,
      [['Close'], ['Print flyer', () => { document.body.classList.add('print-flyer'); window.print(); document.body.classList.remove('print-flyer'); return false; }, 'pri']]);
    const box = $('#qr-box', d.el), inp = $('#qr-url', d.el);
    const draw = () => {
      const u = SSGen.safeUrl(inp.value);
      const live = SS.state.sites.find(x => x.id === s.id);
      if (live) { live.siteUrl = inp.value; SS.save(); }
      if (!libOk) { box.innerHTML = '<p class="notice">The QR tool couldn\'t load. Refresh the page and try again.</p>'; return; }
      if (!u) { box.innerHTML = '<p class="help">Enter your web address (starting with https://) to make the code.</p>'; return; }
      const qr = qrcode(0, 'M'); qr.addData(u); qr.make();
      box.innerHTML = qr.createSvgTag(6, 2);
      const svg = $('svg', box); if (svg) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code for ' + u); }
    };
    inp.addEventListener('input', draw); draw();
  }

  /* ---------- view controls ---------- */
  $$('[data-device]').forEach(b => b.addEventListener('click', () => {
    $$('[data-device]').forEach(x => x.setAttribute('aria-pressed', x === b));
    device.classList.toggle('phone', b.dataset.device === 'phone');
  }));
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    $$('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#layout').classList.toggle('show-preview', b.dataset.tab === 'preview');
  }));

  const SEE = [
    ['', 'Normal', 'Full color vision', ''],
    ['protan', 'Protanopia', 'Red-blind', 'url(#cb-protan)'],
    ['protanomaly', 'Protanomaly', 'Red-weak', 'url(#cb-protanomaly)'],
    ['deutan', 'Deuteranopia', 'Green-blind', 'url(#cb-deutan)'],
    ['deuteranomaly', 'Deuteranomaly', 'Green-weak', 'url(#cb-deuteranomaly)'],
    ['tritan', 'Tritanopia', 'Blue-blind', 'url(#cb-tritan)'],
    ['tritanomaly', 'Tritanomaly', 'Blue-weak', 'url(#cb-tritanomaly)'],
    ['gray', 'Achromatopsia', 'No color', 'grayscale(1)'],
    ['grayweak', 'Achromatomaly', 'Very little color', 'grayscale(.7)'],
  ];
  let seeing = '';
  function look(v) {
    const [, label, , filter] = SEE.find(x => x[0] === v);
    device.style.filter = filter;
    $('#see-note').hidden = !v;
    $('#see-note').textContent = v ? `Preview shown as ${label}, approximately. Your site's colors don't change.` : '';
  }
  $('#see-dd').append(SSA11y.dropdown({
    labelledby: 'see-label', value: '', overlay: true,
    options: SEE.map(([value, label, hint]) => ({ value, label, hint })),
    onSelect: v => { seeing = v; }, onPreview: v => look(v ?? seeing),
  }).el);

  function resync() {
    if (unsaved) return;
    SS.reload(); saveText = ''; setSaveState(SS.state.sites.length ? 'Saved in this browser' : 'Nothing saved yet');
    renderEditor(); renderTopbar(); renderReceipts(); updatePreview();
  }
  window.addEventListener('storage', e => { if (e.key === SS.KEY || e.key === null) resync(); });
  window.addEventListener('pageshow', e => { if (e.persisted) resync(); });
  window.addEventListener('pagehide', () => { if (unsaved) { clearTimeout(saveTimer); unsaved = false; SS.save(); } });

  /* ---------- start ---------- */
  SS.state.sites.forEach(x => { x.template = { poster: 'awning', editorial: 'chalk' }[x.template] || x.template; });
  if (SS.state.currentId && !SS.current()) SS.state.currentId = SS.state.sites[0]?.id || null;
  const want = new URLSearchParams(location.search).get('preset');
  const wantTpl = new URLSearchParams(location.search).get('template');
  if (wantTpl && SS.TEMPLATES[wantTpl]) { if (SS.current()) { SS.current().template = wantTpl; SS.save(); } else pendingTemplate = wantTpl; }
  if (!SS.state.sites.length && want && Object.hasOwn(SS.PRESETS, want)) createSite(want);
  if (!saveText) setSaveState(SS.state.sites.length ? 'Saved in this browser' : 'Nothing saved yet');
  renderEditor(); renderTopbar(); renderReceipts(); updatePreview();
})();
