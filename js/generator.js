/* Site Starter: turns a site's data into one standalone HTML page.
   Every piece of user text is escaped, and only http(s) links are allowed. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => { try { const x = new URL(String(u).trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
  const telHref = p => { const d = String(p || '').replace(/[^\d+]/g, ''); return d.length >= 7 ? 'tel:' + d : ''; };
  const isImg = d => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(d || ''));
  const t12 = hhmm => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; const h12 = ((h + 11) % 12) + 1; return m ? `${h12}:${String(m).padStart(2, '0')}${ap}` : `${h12}${ap}`; };

  const status = (hours, now) => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const mins = x => { const p = /^([01]?\d|2[0-3]):([0-5]\d)/.exec(x || ''); return p ? p[1] * 60 + +p[2] : -1; };
    const usable = h => !!h && !h.c && mins(h.o) >= 0 && mins(h.e) > mins(h.o);
    const today = (now.getDay() + 6) % 7, at = now.getHours() * 60 + now.getMinutes(), h = hours[today];
    if (usable(h) && at >= mins(h.o) && at < mins(h.e)) return { open: true, head: 'Open now', detail: 'Closes ' + t12(h.e), text: 'Open now · closes ' + t12(h.e) };
    for (let k = 0; k <= 7; k++) {
      const i = (today + k) % 7, n = hours[i];
      if (!usable(n) || (k === 0 && at >= mins(n.o))) continue;
      const next = 'Opens ' + (k === 0 ? 'today' : k === 1 ? 'tomorrow' : days[i]) + ' ' + t12(n.o);
      return { open: false, head: 'Closed now', detail: next, text: next };
    }
    return { open: false, head: 'Closed', detail: '', text: 'Closed' };
  };
  const compactHours = hours => hours.map(h => ({ c: !!h.closed, o: h.open, e: h.close }));

  const TPL_CSS = {
    classic: '',
    glass: `
body.t-glass::before,body.t-dusk::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none}
body.t-glass::before{background:radial-gradient(60% 50% at 12% 8%,color-mix(in srgb,var(--accent) 55%,transparent),transparent 70%),radial-gradient(55% 45% at 92% 30%,color-mix(in srgb,var(--accent) 30%,var(--card)),transparent 70%),radial-gradient(70% 60% at 50% 100%,color-mix(in srgb,var(--dark) 22%,transparent),transparent 70%),var(--bg)}
.t-glass .hero{background:color-mix(in srgb,var(--card) 42%,transparent);color:var(--ink);border:1px solid color-mix(in srgb,#fff 70%,transparent);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);box-shadow:0 1px 0 #fff inset,0 30px 60px -30px rgba(0,0,0,.35)}
.t-glass .hero :focus-visible{outline-color:var(--ink);box-shadow:0 0 0 7px var(--card)}
.t-glass .hero h1{font-size:clamp(34px,9vw,78px);letter-spacing:-.04em}
.t-glass .tile{background:color-mix(in srgb,var(--card) 58%,transparent);border:1px solid color-mix(in srgb,#fff 65%,transparent);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 1px 0 #fff inset,0 20px 40px -28px rgba(0,0,0,.3)}
.t-glass .callbar{backdrop-filter:blur(10px)}`,
    awning: `
.t-awning .wrap{padding-top:0}
.t-awning .hero{position:relative;margin:0 -16px;border-radius:0 0 28px 28px;padding:clamp(96px,14vw,128px) clamp(22px,6vw,64px) clamp(28px,6vw,56px);background:var(--card);color:var(--ink);box-shadow:0 18px 40px -28px rgba(0,0,0,.35)}
.t-awning .hero::before{content:"";position:absolute;left:0;right:0;top:0;height:72px;background:repeating-linear-gradient(90deg,var(--accent) 0 44px,color-mix(in srgb,var(--accent) 18%,var(--card)) 44px 88px);-webkit-mask:radial-gradient(22px at 22px 100%,#0000 98%,#000) 0 0/44px 100%;mask:radial-gradient(22px at 22px 100%,#0000 98%,#000) 0 0/44px 100%}
.t-awning .hero::after{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:var(--dark)}
.t-awning .hero :focus-visible{outline-color:var(--ink);box-shadow:0 0 0 7px var(--card)}
.t-awning .hero h1{font-family:Georgia,"Times New Roman",serif;font-weight:700;font-size:clamp(38px,8vw,84px);line-height:1.02;letter-spacing:-.01em}
.t-awning .hero p{opacity:.8}
.t-awning .grid{margin-top:18px;gap:16px}
.t-awning .tile{border-radius:18px;border:2px solid color-mix(in srgb,var(--ink) 14%,transparent);box-shadow:0 2px 0 color-mix(in srgb,var(--ink) 14%,transparent)}
.t-awning .tile h2{font-family:Georgia,"Times New Roman",serif;font-weight:700;display:flex;align-items:center;gap:10px}
.t-awning .tile h2::before{content:"";width:14px;height:14px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 25%,transparent)}`,
    bento: `
.t-bento .grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));grid-auto-flow:dense;gap:12px;margin-top:12px}
.t-bento .hero{border-radius:32px;min-height:340px;align-content:end}
.t-bento .tile{border-radius:28px;padding:26px}
.t-bento .tile:nth-child(3n+1){grid-column:span 2}
.t-bento .tile:nth-child(4n+2){background:var(--accent);color:var(--on-accent)}
.t-bento .tile:nth-child(4n+2) .row{border-color:color-mix(in srgb,var(--on-accent) 25%,transparent)}
.t-bento .tile:nth-child(4n+2) .note,.t-bento .tile:nth-child(4n+2) .label{color:inherit;opacity:.85}
.t-bento .tile:nth-child(4n+2) .btn{background:var(--dark);color:var(--on-dark)}
.t-bento .tile:nth-child(5n+4){background:var(--dark);color:var(--on-dark)}
.t-bento .tile:nth-child(5n+4) .row{border-color:color-mix(in srgb,var(--on-dark) 20%,transparent)}
.t-bento .tile:nth-child(5n+4) .note{color:inherit;opacity:.75}
@media(max-width:560px){.t-bento .tile:nth-child(3n+1){grid-column:auto}}`,
    chalk: `
body.t-chalk{--board:color-mix(in srgb,var(--dark) 78%,#1d3326);--chalk:#F1ECE0;background:var(--board);color:var(--chalk)}
.t-chalk .hero,.t-chalk .tile{background:none;color:var(--chalk);border:2px dashed color-mix(in srgb,var(--chalk) 45%,transparent);border-radius:20px}
.t-chalk .hero{text-align:center;justify-items:center;padding:clamp(32px,7vw,64px) clamp(20px,5vw,48px)}
.t-chalk .hero :focus-visible{outline-color:var(--chalk);box-shadow:none}
.t-chalk h1,.t-chalk h2{font-family:"Segoe Print","Bradley Hand","Marker Felt","Comic Sans MS",cursive;font-weight:400}
.t-chalk .hero h1{font-size:clamp(40px,9vw,92px);line-height:1.05;letter-spacing:.01em}
.t-chalk .hero p{opacity:.85}
.t-chalk .hero .btn{justify-self:center}
.t-chalk .tile h2{text-align:center;font-size:30px;margin-bottom:18px}
.t-chalk .tile h2::after{content:"";display:block;width:60px;height:3px;margin:10px auto 0;border-radius:3px;background:var(--accent)}
.t-chalk .row{border-bottom:0;align-items:baseline;gap:8px}
.t-chalk .row span{flex:none;max-width:60%}
.t-chalk .row::after{content:"";order:1;flex:1;border-bottom:2px dotted color-mix(in srgb,var(--chalk) 40%,transparent);transform:translateY(-4px)}
.t-chalk .row b{order:2;color:var(--accent)}
.t-chalk .label,.t-chalk .note,.t-chalk .empty,.t-chalk footer{color:color-mix(in srgb,var(--chalk) 70%,transparent)}
.t-chalk details{border-color:color-mix(in srgb,var(--chalk) 25%,transparent)}
.t-chalk .btn.alt{color:var(--chalk);border-color:var(--chalk)}
.t-chalk :focus-visible{outline-color:var(--chalk);box-shadow:none}`,
    dusk: `
body.t-dusk::before{background:linear-gradient(170deg,color-mix(in srgb,var(--accent) 18%,var(--bg)) 0%,var(--bg) 45%,color-mix(in srgb,var(--dark) 12%,var(--bg)) 100%)}
.t-dusk .hero{background:linear-gradient(140deg,color-mix(in srgb,var(--dark) 92%,var(--accent)) 0%,color-mix(in srgb,var(--dark) 70%,var(--accent)) 100%);border-radius:36px;box-shadow:0 40px 80px -40px color-mix(in srgb,var(--dark) 80%,transparent)}
.t-dusk .tile{border-radius:30px;box-shadow:0 1px 0 #fff inset,0 24px 50px -30px color-mix(in srgb,var(--dark) 55%,transparent),0 6px 14px -8px rgba(0,0,0,.12);transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s}
@media(hover:hover) and (pointer:fine){.t-dusk .tile:hover{transform:translateY(-4px) rotateX(2deg)}}`,
  };
  const ENTER = `
.js-in .hero,.js-in .tile{opacity:0;transform:scale(.97)}
.js-in .in{opacity:1!important;transform:none!important;transition:opacity .45s cubic-bezier(.2,.8,.2,1),transform .45s cubic-bezier(.2,.8,.2,1);transition-delay:var(--d,0ms)}`;

  const vars = t => ({ '--bg': t.bg, '--card': t.card, '--ink': t.ink, '--muted': t.muted, '--accent': t.accent, '--on-accent': t.onAccent, '--dark': t.dark, '--on-dark': t.onDark, '--good': t.good || '#12805C', '--bad': t.bad || '#B42318' });

  function css(t, f, preview, tpl, mode = {}) {
    const lum = h => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16); return isNaN(n) ? 1 : ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };
    const out = `${lum(t.bg) < .4 ? ':root{color-scheme:dark}' : ''}
:root{${Object.entries(vars(t)).map(([k, v]) => k + ':' + v).join(';')}}
*{box-sizing:border-box;min-width:0}
html{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--ink) 28%,transparent) var(--bg)}
::-webkit-scrollbar{width:8px;height:8px}
::-webkit-scrollbar-track{background:var(--bg)}
::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--ink) 28%,transparent);border-radius:8px;border:2px solid var(--bg)}
::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,var(--ink) 45%,transparent)}
html:has(body.t-chalk){scrollbar-color:rgba(241,236,224,.35) color-mix(in srgb,var(--dark) 78%,#1d3326)}
html:has(body.t-chalk) ::-webkit-scrollbar-track{background:color-mix(in srgb,var(--dark) 78%,#1d3326)}
html:has(body.t-chalk) ::-webkit-scrollbar-thumb{background:rgba(241,236,224,.35);border-color:color-mix(in srgb,var(--dark) 78%,#1d3326)}
html{scroll-padding-bottom:96px}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px;box-shadow:0 0 0 7px var(--card)}
.hero :focus-visible{outline-color:var(--on-dark);box-shadow:0 0 0 7px var(--dark)}
main:focus{outline:none;box-shadow:none}
.skip{position:absolute;left:12px;top:-200px;z-index:20;background:var(--card);color:var(--ink);padding:12px 16px;border-radius:12px;font-weight:700}
.skip:focus{top:12px}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ${f.body};-webkit-font-smoothing:antialiased;overflow-wrap:break-word}
h1,h2,h3{font-family:${f.head};line-height:1.1;margin:0}
a{color:inherit}
.wrap{max-width:1080px;margin:0 auto;padding:20px 16px 110px}
.hero{background:var(--dark);color:var(--on-dark);border-radius:24px;padding:clamp(28px,7vw,72px) clamp(22px,6vw,64px);display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.hero img.logo{width:72px;height:72px;object-fit:cover;border-radius:16px;background:#fff}
.hero h1{font-size:clamp(34px,11vw,104px);line-height:.98;letter-spacing:-.035em;text-wrap:balance}
.hero p{margin:0;font-size:19px;max-width:34em;opacity:.88}
.hero .btn{margin-top:12px;min-height:56px;padding:0 28px;font-size:18px}
.btn{display:inline-flex;align-items:center;gap:8px;justify-self:start;min-height:48px;padding:0 22px;border-radius:999px;background:var(--accent);color:var(--on-accent);font-weight:700;text-decoration:none}
.btn.alt{background:transparent;color:var(--ink);border:2px solid var(--ink)}
.btn,.callbar{transition:transform .15s ease-out}
.btn:active,.callbar:active{transform:scale(.97)}
@media(hover:hover) and (pointer:fine){.btn:hover,.callbar:hover{filter:brightness(.93)}.btn.alt:hover{filter:none;background:color-mix(in srgb,var(--ink) 8%,transparent)}.callbar.todo:hover{filter:none}}${preview ? '\nbody,.hero,.tile,.mark{transition:background-color var(--fade,.25s),color var(--fade,.25s)}\n.btn,.callbar{transition:transform .15s ease-out,background-color var(--fade,.25s),color var(--fade,.25s),border-color var(--fade,.25s)}' : ''}
.grid{display:flex;flex-wrap:wrap;gap:14px;margin-top:14px}
.tile{flex:1 1 280px;background:var(--card);border-radius:20px;padding:28px 24px;position:relative}
.tile:nth-child(4n+1),.tile:nth-child(4n+4){flex-grow:1.7;flex-basis:360px}
.tile.wide{flex-basis:100%}
.tile h2{font-size:26px;letter-spacing:-.015em;margin-bottom:16px}
.label{font-size:13px;font-weight:600;color:var(--muted);text-transform:none;margin-bottom:6px}
.row{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 10%,transparent)}
.row:last-child{border-bottom:0}
.row b{max-width:60%;text-align:right;font-variant-numeric:tabular-nums}
.today{font-weight:700}
.status{display:flex;align-items:center;gap:10px;font-weight:700;font-size:19px;margin-bottom:8px;font-variant-numeric:tabular-nums}
.mark{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--good);color:#fff;font:700 12px/1 system-ui,sans-serif}
.mark.closed{background:var(--bad)}
.review{margin:0 0 14px}
.review p{margin:4px 0 0}
.stars{color:var(--ink);letter-spacing:2px}
.note{font-size:13px;color:var(--muted);margin:8px 0 0}
.photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;display:block}
details{border-bottom:1px solid color-mix(in srgb,var(--ink) 10%,transparent)}
details p{padding-bottom:12px}
summary{font-weight:700;cursor:pointer;min-height:44px;padding:10px 0}
.callbar{position:fixed;left:12px;right:12px;bottom:12px;z-index:10;display:flex;justify-content:center;align-items:center;gap:10px;min-height:56px;border-radius:999px;background:var(--accent);color:var(--on-accent);font-weight:800;font-size:18px;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.25)}
@media(min-width:900px){.callbar{left:auto;right:24px;bottom:24px;padding:0 28px}}
footer{max-width:1080px;margin:0 auto;padding:0 16px 120px;font-size:13px;color:var(--muted);display:flex;flex-wrap:wrap;align-items:center;gap:0 16px}
footer a{display:inline-flex;align-items:center;min-height:44px;min-width:44px}
.pro-preview{outline:3px dashed var(--accent);outline-offset:-3px}
.pro-preview::after{content:"PRO preview";position:absolute;top:12px;right:12px;font:700 11px/1 system-ui,sans-serif;background:var(--accent);color:var(--on-accent);padding:5px 8px;border-radius:999px}
.empty{color:var(--muted);font-style:italic}
.callbar.todo{background:var(--card);color:var(--muted);border:2px dashed var(--muted);box-shadow:none}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(prefers-contrast:more){:root{--muted:var(--ink)}.hero p{opacity:1!important}.tile{border:2px solid var(--ink)}}
@media(forced-colors:active){.btn,.callbar,.tile,.hero,.mark{border:2px solid CanvasText}}
.callbar{transition:transform .25s cubic-bezier(.2,.8,.2,1),opacity .25s}${preview ? `
[data-block]{cursor:pointer;outline-offset:4px;transition:outline-color .15s}
@media(hover:hover) and (pointer:fine){[data-block]:hover{outline:2px dashed color-mix(in srgb,var(--accent) 75%,transparent)}}
[data-block].ss-sel{outline:3px solid var(--accent)}
nav[data-block] .callbar{outline-offset:4px}
nav[data-block].ss-sel .callbar{outline:3px solid var(--ink)}
.ss-bar{position:fixed;z-index:50;display:flex;gap:6px;padding:4px;border-radius:999px;background:var(--ink);box-shadow:0 8px 24px rgba(0,0,0,.25);animation:ss-bar .18s cubic-bezier(.2,.8,.2,1)}
.ss-bar button{width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--card);display:grid;place-items:center;cursor:pointer;transition:transform .15s ease-out,background-color .15s}
.ss-bar button:hover{background:color-mix(in srgb,var(--card) 18%,transparent)}
.ss-bar button:active{transform:scale(.94)}
@keyframes ss-bar{from{opacity:0;transform:scale(.9)}}` : ''}
.callbar.away{opacity:0;transform:translateY(24px);pointer-events:none}${TPL_CSS[tpl] || ''}${preview || mode.static ? '' : ENTER}${mode.static ? '\n*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}\n.t-glass .hero,.t-glass .tile{background:color-mix(in srgb,var(--card) 72%,transparent)}' : ''}${mode.demo ? '\nhtml{scrollbar-width:none}::-webkit-scrollbar{display:none}\n.ss-thumb{position:fixed;right:4px;width:3px;border-radius:3px;z-index:15;background:color-mix(in srgb,var(--ink) 35%,transparent);opacity:0;pointer-events:none;transition:opacity .25s ease-out}.ss-thumb.on{opacity:1}.t-chalk .ss-thumb{background:color-mix(in srgb,var(--chalk) 35%,transparent)}' : ''}${mode.demo ? '\n*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}\nsummary{pointer-events:none}' : ''}`;
    return mode.demo || mode.static ? out.replace(/([\d.]+)vw/g, (_, n) => +(n * 3.9).toFixed(2) + 'px') + '\n@media (max-resolution:1.75dppx){.row,details{border-color:color-mix(in srgb,var(--ink) 6%,transparent)}\n.t-glass .hero,.t-glass .tile{border-color:color-mix(in srgb,#fff 40%,transparent)}}' : out;
  }

  const PHONE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';

  function blockHtml(id, s, preview) {
    const name = s.name || 'Your business';
    switch (id) {
      case 'services': {
        const items = s.services.filter(x => x.name || x.price);
        if (!items.length) return preview ? `<section class="tile"><h2>Prices</h2><p class="empty">Add your services in the editor.</p></section>` : '';
        return `<section class="tile"><h2>Prices</h2>${items.map(x => `<div class="row"><span>${esc(x.name)}</span><b>${esc(x.price)}</b></div>`).join('')}</section>`;
      }
      case 'hours': {
        const rows = s.hours.map((h, i) => `<div class="row" data-day="${i}"><span>${esc(h.day)}</span><b>${h.closed || !h.open || !h.close ? 'Closed' : `${esc(t12(h.open))} – ${esc(t12(h.close))}`}</b></div>`).join('');
        return `<section class="tile"><h2>Hours</h2><div class="status" id="ss-status" data-h="${esc(JSON.stringify(compactHours(s.hours)))}" hidden><span class="mark" aria-hidden="true"></span><span></span></div>${rows}</section>`;
      }
      case 'about':
        if (!s.about) return preview ? `<section class="tile"><h2>About</h2><p class="empty">Write a few lines about your business.</p></section>` : '';
        return `<section class="tile"><h2>About ${esc(name)}</h2><p style="margin:0;white-space:pre-line">${esc(s.about)}</p></section>`;
      case 'map': {
        if (!s.address) return preview ? `<section class="tile"><h2>Find us</h2><p class="empty">Add your address in the editor.</p></section>` : '';
        const q = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.address);
        return `<section class="tile"><h2>Find us</h2><p style="margin:0 0 14px">${esc(s.address)}</p><a class="btn alt" href="${esc(q)}" target="_blank" rel="noopener">Get directions</a></section>`;
      }
      case 'reviews': {
        const list = s.reviews.filter(r => r.text);
        if (!s.reviewsReal || !list.length) return preview ? `<section class="tile"><h2>Reviews</h2><p class="empty">Add real reviews from real customers and confirm they're genuine to show this block.</p></section>` : '';
        return `<section class="tile"><h2>What customers say</h2>${list.map(r => { const n = Math.max(1, Math.min(5, Number(r.stars) || 5)); return `<div class="review"><span class="stars" role="img" aria-label="${n} out of 5 stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span><p>“${esc(r.text)}”</p><b>${esc(r.name || 'A customer')}</b></div>`; }).join('')}</section>`;
      }
      case 'gallery': {
        const imgs = s.gallery.filter(isImg);
        if (!imgs.length) return preview ? `<section class="tile wide"><h2>Photos</h2><p class="empty">Upload photos of your work in the editor.</p></section>` : '';
        return `<section class="tile wide"><h2>Photos</h2><div class="photos">${imgs.map((d, i) => `<img src="${d}" alt="${esc(name)} photo ${i + 1}" loading="lazy">`).join('')}</div></section>`;
      }
      case 'booking': {
        const u = safeUrl(s.bookingUrl);
        if (!u) return preview ? `<section class="tile"><h2>Book online</h2><p class="empty">Paste your booking link (starting with https://) in the editor.</p></section>` : '';
        return `<section class="tile"><h2>Book online</h2><p style="margin:0 0 14px">Pick a time that works for you.</p><a class="btn alt" href="${esc(u)}" target="_blank" rel="noopener">Book now</a></section>`;
      }
      case 'faq': {
        const list = s.faq.filter(x => x.q);
        if (!list.length) return preview ? `<section class="tile"><h2>FAQ</h2><p class="empty">Add the questions customers ask you most.</p></section>` : '';
        return `<section class="tile"><h2>Questions</h2>${list.map(x => `<details><summary>${esc(x.q)}</summary><p style="margin:6px 0 0">${esc(x.a)}</p></details>`).join('')}</section>`;
      }
      default: return '';
    }
  }

  /* opts.premium: Pro blocks allowed, no badge.
     opts.preview: show empty-state hints, and Pro blocks with a "PRO preview" mark if not premium. */
  function render(s, opts = {}) {
    const t = SS.THEMES[s.theme] || SS.THEMES.coral;
    const f = SS.FONTS[s.font] || SS.FONTS.modern;
    const want = { poster: 'awning', editorial: 'chalk' }[opts.template || s.template] || opts.template || s.template;
    const tpl = TPL_CSS[want] !== undefined ? want : 'classic';
    const name = s.name || (opts.preview ? 'Your business name' : 'Our business');
    const tel = telHref(s.phone);
    const sub = [s.type, s.address].filter(Boolean).map(esc).join(' · ');
    let body = '';
    for (const b of s.blocks) {
      if (!b.on || b.id === 'header' || b.id === 'call') continue;
      const info = SS.blockInfo(b.id);
      if (info.pro && !opts.premium && !opts.preview) continue;
      let h = blockHtml(b.id, s, opts.preview);
      if (h && info.pro && !opts.premium) h = h.replace('<section class="tile', '<section class="pro-preview tile');
      if (h && opts.preview) h = h.replace('<section ', `<section data-block="${b.id}" `);
      body += h;
    }
    const logo = isImg(s.logo) ? `<img class="logo" src="${s.logo}" alt="${esc(name)} logo">` : '';
    const call = tel
      ? `<a class="callbar" href="${tel}">${PHONE_ICON}Call ${esc(s.phone)}</a>`
      : s.email ? `<a class="callbar" href="mailto:${esc(s.email)}">Email us</a>`
      : opts.preview ? `<span class="callbar todo">Add a phone number</span>` : '';
    const title = name + (s.type ? ' · ' + s.type : '');
    const summary = s.tagline || s.type || name;
    const siteUrl = safeUrl(s.siteUrl);
    const year = new Date().getFullYear();
    const badge = opts.premium ? '' : `<span>Made with <a href="${esc(SS.HOME_URL)}" target="_blank" rel="noopener">Site Starter</a></span>`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(summary)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(summary)}">
<meta property="og:type" content="website">${siteUrl ? `\n<meta property="og:url" content="${esc(siteUrl)}">` : ''}
<meta name="twitter:card" content="summary">
<link rel="icon" href="data:,">
<style>${css(t, f, opts.preview, tpl, opts)}</style>
</head>
<body class="t-${tpl}">
<a class="skip" href="#main">Skip to content</a>
<main class="wrap" id="main" tabindex="-1">
<header class="hero"${opts.preview ? ' data-block="header"' : ''}>
${logo}
<h1>${esc(name)}</h1>
${s.tagline ? `<p>${esc(s.tagline)}</p>` : opts.preview ? '<p style="opacity:.6">Add a short tagline</p>' : ''}
${sub ? `<p style="font-size:15px;opacity:.75">${sub}</p>` : ''}
${tel ? `<a class="btn" id="hero-call" href="${tel}">${PHONE_ICON}${esc(SS.callWords(s.preset))}</a>` : ''}
</header>
<div class="grid">
${body}
</div>
</main>
<footer><span>© ${year} ${esc(name)}</span>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}${badge}</footer>
${call ? `<nav aria-label="Contact"${opts.preview ? ' data-block="call"' : ''}>${call}</nav>` : ''}
${opts.static ? '' : `<script>
(function(){var W=window,D=document,off=[],t12=${t12},status=${status};
function on(t,ev,f,o){t.addEventListener(ev,f,o);off.push(function(){t.removeEventListener(ev,f,o);});}
W.ssInit=function(){off.forEach(function(f){f();});off=[];clearTimeout(W.__ssT);
on(D,'touchstart',function(){},{passive:true});
var sk=D.querySelector('.skip');if(sk)on(sk,'click',function(e){e.preventDefault();var m=D.getElementById('main');m.focus();m.scrollIntoView();});
var el=D.getElementById('ss-status');if(el){var H=JSON.parse(el.getAttribute('data-h')||'[]');
var paint=function(){clearTimeout(W.__ssT);var now=new Date(),d=(now.getDay()+6)%7,st=status(H,now);
el.hidden=false;el.lastChild.textContent=st.text;el.firstChild.textContent=st.open?'✓':'✕';el.firstChild.className=st.open?'mark':'mark closed';
D.querySelectorAll('[data-day]').forEach(function(r){r.classList.toggle('today',+r.getAttribute('data-day')===d);});
W.__ssT=setTimeout(paint,60050-Date.now()%60000);};
paint();on(D,'visibilitychange',function(){if(!D.hidden)paint();});}
var hc=D.getElementById('hero-call'),cb=D.querySelector('.callbar');if(hc&&cb&&'IntersectionObserver' in W){var io1=new IntersectionObserver(function(es){cb.classList.toggle('away',es[0].isIntersecting);});io1.observe(hc);off.push(function(){io1.disconnect();});}
${opts.preview ? '' : `if('IntersectionObserver' in W&&!matchMedia('(prefers-reduced-motion: reduce)').matches){D.body.classList.add('js-in');
var els=D.querySelectorAll('.hero,.tile'),io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -5% 0px'});off.push(function(){io.disconnect();});
els.forEach(function(x,i){x.style.setProperty('--d',(i%4)*70+'ms');if(x.getBoundingClientRect().top<innerHeight)requestAnimationFrame(function(){x.classList.add('in');});else io.observe(x);});
setTimeout(function(){if(!D.querySelector('.tile.in')||D.querySelectorAll('.tile:not(.in)').length===els.length-1)els.forEach(function(x){x.classList.add('in');});},1200);}`}
${opts.demo ? `on(D,'click',function(e){e.preventDefault();var a=e.target.closest('a[href^="tel:"],a[href^="mailto:"]');if(!a)return;var st=D.querySelector('#ss-status span:last-child');parent.postMessage({ss:'call',name:${JSON.stringify(name).replace(/</g, '\\u003c')},phone:${JSON.stringify(s.phone || '').replace(/</g, '\\u003c')},status:st?st.textContent:''},'*');},true);
on(D,'selectstart',function(e){e.preventDefault();});on(D,'contextmenu',function(e){e.preventDefault();});on(D,'dragstart',function(e){e.preventDefault();});
var th=D.createElement('div'),tt;th.className='ss-thumb';th.setAttribute('aria-hidden','true');D.body.appendChild(th);off.push(function(){clearTimeout(tt);th.remove();});
on(W,'scroll',function(){var r=D.documentElement,h=r.scrollHeight,v=r.clientHeight;if(h<=v)return;th.style.height='calc((100% - 80px) * '+v/h+')';th.style.top='calc(40px + (100% - 80px) * '+r.scrollTop/h+')';th.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){th.classList.remove('on');},800);},{passive:true});
on(W,'message',function(e){if(e.source!==parent||!e.data)return;if(e.data.ss==='zoom'){var z=D.getElementById('ss-zoom');if(z)z.textContent=e.data.css;}if(e.data.ss!=='skin')return;D.querySelector('style').textContent=e.data.css;D.body.className=D.body.className.replace(/\\bt-\\w+/,'')+' '+e.data.cls;});` : ''}
};W.ssInit();})();
</script>`}
</body>
</html>`;
  }

  function skin(s, opts = {}) {
    const t = SS.THEMES[s.theme] || SS.THEMES.coral, f = SS.FONTS[s.font] || SS.FONTS.modern;
    const want = { poster: 'awning', editorial: 'chalk' }[opts.template || s.template] || opts.template || s.template;
    const tpl = TPL_CSS[want] !== undefined ? want : 'classic';
    return { css: css(t, f, opts.preview, tpl, opts), cls: 't-' + tpl };
  }

  window.SSGen = { render, skin, vars, esc, safeUrl, telHref, status: (hours, now) => status(compactHours(hours), now) };
})();
