/* Site Starter: turns a site's data into one standalone HTML page.
   Every piece of user text is escaped, and only http(s) links are allowed. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => { try { const x = new URL(String(u).trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
  const telHref = p => { const d = String(p || '').replace(/[^\d+]/g, ''); return d.length >= 7 ? 'tel:' + d : ''; };
  const isImg = d => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(d || ''));
  const t12 = hhmm => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; const h12 = ((h + 11) % 12) + 1; return m ? `${h12}:${String(m).padStart(2, '0')}${ap}` : `${h12}${ap}`; };

  function status(H, now) {
    var DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    function mins(x) { var p = String(x || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
    function t12(x) { var v = mins(x), h = Math.floor(v / 60), m = v % 60, ap = h >= 12 ? 'pm' : 'am'; h = ((h + 11) % 12) + 1; return m ? h + ':' + String(m).padStart(2, '0') + ap : h + ap; }
    var d = (now.getDay() + 6) % 7, m = now.getHours() * 60 + now.getMinutes(), h = H[d];
    var closed = function (x) { return !x || x.closed || x.c; };
    var o = function (x) { return x.open || x.o; }, e = function (x) { return x.close || x.e; };
    if (!closed(h) && m >= mins(o(h)) && m < mins(e(h))) return { open: true, next: 'Closes ' + t12(e(h)) };
    if (!closed(h) && m < mins(o(h))) return { open: false, next: 'Opens ' + t12(o(h)) + ' today' };
    for (var i = 1; i <= 7; i++) { var k = (d + i) % 7; if (!closed(H[k])) return { open: false, next: 'Opens ' + (i === 1 ? 'tomorrow' : DN[k]) + ' ' + t12(o(H[k])) }; }
    return { open: false, next: '' };
  }

  const TPL_CSS = {
    classic: '',
    glass: `
body.t-glass{background:radial-gradient(60% 50% at 12% 8%,color-mix(in srgb,var(--accent) 55%,transparent),transparent 70%),radial-gradient(55% 45% at 92% 30%,color-mix(in srgb,var(--accent) 30%,var(--card)),transparent 70%),radial-gradient(70% 60% at 50% 100%,color-mix(in srgb,var(--dark) 22%,transparent),transparent 70%),var(--bg);background-attachment:fixed}
.t-glass .hero{background:color-mix(in srgb,var(--card) 42%,transparent);color:var(--ink);border:1px solid color-mix(in srgb,#fff 70%,transparent);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);box-shadow:0 1px 0 #fff inset,0 30px 60px -30px rgba(0,0,0,.35)}
.t-glass .hero :focus-visible{outline-color:var(--ink);box-shadow:0 0 0 7px var(--card)}
.t-glass .hero h1{font-size:clamp(34px,9vw,78px);letter-spacing:-.04em}
.t-glass .tile{background:color-mix(in srgb,var(--card) 58%,transparent);border:1px solid color-mix(in srgb,#fff 65%,transparent);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 1px 0 #fff inset,0 20px 40px -28px rgba(0,0,0,.3)}
.t-glass .callbar{backdrop-filter:blur(10px)}`,
    poster: `
.t-poster .wrap{padding-top:0}
.t-poster .hero{border-radius:0 0 36px 36px;margin:0 -16px;background:var(--accent);color:var(--on-accent);min-height:72vh;align-content:end;padding:clamp(28px,6vw,64px)}
.t-poster .hero :focus-visible{outline-color:var(--on-accent);box-shadow:0 0 0 7px var(--accent)}
.t-poster .hero h1{font-size:clamp(40px,12vw,168px);line-height:.86;letter-spacing:-.05em;text-transform:uppercase;font-weight:900;overflow-wrap:break-word}
.t-poster .hero p{font-size:20px;font-weight:600;opacity:1}
.t-poster .hero .btn{background:var(--dark);color:var(--on-dark)}
.t-poster .grid{gap:0;margin-top:28px;border-top:3px solid var(--ink)}
.t-poster .tile{background:none;border-radius:0;border-bottom:3px solid var(--ink);padding:28px 4px}
.t-poster .tile h2{font-size:clamp(30px,5vw,48px);text-transform:uppercase;letter-spacing:-.03em;font-weight:900}
.t-poster .callbar{border-radius:18px;background:var(--dark);color:var(--on-dark)}`,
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
    editorial: `
.t-editorial h1,.t-editorial h2{font-family:Georgia,"Times New Roman",serif;font-weight:400}
.t-editorial .hero{background:none;color:var(--ink);padding:48px 0 32px;border-bottom:1px solid var(--ink);border-radius:0}
.t-editorial .hero :focus-visible{outline-color:var(--ink);box-shadow:none}
.t-editorial .hero h1{font-size:clamp(44px,11vw,132px);line-height:.92;letter-spacing:-.035em}
.t-editorial .hero p{font-size:clamp(18px,2.4vw,24px);font-style:italic;max-width:30ch}
.t-editorial .grid{gap:0 40px;margin-top:0}
.t-editorial .tile{background:none;border-radius:0;padding:28px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 30%,transparent)}
.t-editorial .tile h2{font-size:clamp(28px,4vw,40px);font-style:italic}
.t-editorial .row b{font-variant-numeric:tabular-nums}`,
    dusk: `
body.t-dusk{background:linear-gradient(170deg,color-mix(in srgb,var(--accent) 18%,var(--bg)) 0%,var(--bg) 45%,color-mix(in srgb,var(--dark) 12%,var(--bg)) 100%);background-attachment:fixed}
.t-dusk .hero{background:linear-gradient(140deg,color-mix(in srgb,var(--dark) 92%,var(--accent)) 0%,color-mix(in srgb,var(--dark) 70%,var(--accent)) 100%);border-radius:36px;box-shadow:0 40px 80px -40px color-mix(in srgb,var(--dark) 80%,transparent)}
.t-dusk .tile{border-radius:30px;box-shadow:0 1px 0 #fff inset,0 24px 50px -30px color-mix(in srgb,var(--dark) 55%,transparent),0 6px 14px -8px rgba(0,0,0,.12);transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s}
@media(hover:hover) and (pointer:fine){.t-dusk .tile:hover{transform:translateY(-4px) rotateX(2deg)}}`,
  };
  const ENTER = `
.js-in .hero,.js-in .tile{opacity:0;transform:scale(.97)}
.js-in .in{opacity:1!important;transform:none!important;transition:opacity .45s cubic-bezier(.2,.8,.2,1),transform .45s cubic-bezier(.2,.8,.2,1);transition-delay:var(--d,0ms)}`;

  const vars = t => ({ '--bg': t.bg, '--card': t.card, '--ink': t.ink, '--muted': t.muted, '--accent': t.accent, '--on-accent': t.onAccent, '--dark': t.dark, '--on-dark': t.onDark, '--good': t.good || '#12805C', '--bad': t.bad || '#B42318' });

  function css(t, f, preview, tpl) {
    return `
:root{${Object.entries(vars(t)).map(([k, v]) => k + ':' + v).join(';')}}${preview ? '\nbody,.hero,.tile,.btn,.callbar,.mark{transition:background-color var(--fade,.25s),color var(--fade,.25s)}' : ''}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-bottom:96px}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px;box-shadow:0 0 0 7px var(--card)}
.hero :focus-visible{outline-color:var(--on-dark);box-shadow:0 0 0 7px var(--dark)}
main:focus{outline:none;box-shadow:none}
.skip{position:absolute;left:12px;top:-200px;z-index:20;background:var(--card);color:var(--ink);padding:12px 16px;border-radius:12px;font-weight:700}
.skip:focus{top:12px}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ${f.body};-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:${f.head};line-height:1.1;margin:0}
a{color:inherit}
.wrap{max-width:1080px;margin:0 auto;padding:20px 16px 110px}
.hero{background:var(--dark);color:var(--on-dark);border-radius:28px;padding:clamp(28px,6vw,56px);display:grid;gap:12px}
.hero img.logo{width:72px;height:72px;object-fit:cover;border-radius:18px;background:#fff}
.hero h1{font-size:clamp(34px,7vw,60px);letter-spacing:-.02em}
.hero p{margin:0;font-size:18px;opacity:.88}
.btn{display:inline-flex;align-items:center;gap:8px;justify-self:start;min-height:48px;padding:0 22px;border-radius:999px;background:var(--accent);color:var(--on-accent);font-weight:700;text-decoration:none;transition:transform .15s ease-out,filter .15s ease-out}
.btn:active,.callbar:active{transform:scale(.97)}
@media(hover:hover) and (pointer:fine){.btn:hover,.callbar:hover{filter:brightness(1.06)}}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;margin-top:14px}
.tile{background:var(--card);border-radius:24px;padding:24px;position:relative}
.tile.wide{grid-column:1/-1}
.tile h2{font-size:22px;margin-bottom:12px}
.label{font-size:13px;font-weight:600;color:var(--muted);text-transform:none;margin-bottom:6px}
.row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 10%,transparent)}
.row:last-child{border-bottom:0}
.row b{white-space:nowrap}
.today{font-weight:700}
.status{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-weight:700;margin-bottom:8px}
.status small{font-weight:600;color:var(--muted);font-size:14px}
.mark{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--good);color:#fff;font:700 12px/1 system-ui,sans-serif}
.mark.closed{background:var(--bad)}
.review{margin:0 0 14px}
.review p{margin:4px 0 0}
.stars{color:var(--ink);letter-spacing:2px}
.note{font-size:13px;color:var(--muted);margin:8px 0 0}
.photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;display:block}
details{border-bottom:1px solid color-mix(in srgb,var(--ink) 10%,transparent);padding:10px 0}
summary{font-weight:700;cursor:pointer;min-height:28px}
.callbar{position:fixed;left:12px;right:12px;bottom:12px;z-index:10;display:flex;justify-content:center;align-items:center;gap:10px;min-height:56px;border-radius:999px;background:var(--accent);color:var(--on-accent);font-weight:800;font-size:18px;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:transform .15s ease-out,filter .15s ease-out}
@media(min-width:900px){.callbar{left:auto;right:24px;bottom:24px;padding:0 28px}}
footer{max-width:1080px;margin:0 auto;padding:0 16px 120px;font-size:13px;color:var(--muted);display:flex;flex-wrap:wrap;gap:6px 14px}
.pro-preview{outline:3px dashed var(--accent);outline-offset:-3px}
.pro-preview::after{content:"PRO preview";position:absolute;top:12px;right:12px;font:700 11px/1 system-ui,sans-serif;background:var(--accent);color:var(--on-accent);padding:5px 8px;border-radius:999px}
.empty{color:var(--muted);font-style:italic}
.callbar.todo{background:var(--card);color:var(--muted);border:2px dashed var(--muted);box-shadow:none}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(prefers-contrast:more){:root{--muted:var(--ink)}.hero p{opacity:1!important}.tile{border:2px solid var(--ink)}}
@media(forced-colors:active){.btn,.callbar,.tile,.hero,.mark{border:2px solid CanvasText}}
.callbar.away{opacity:0;transform:translateY(24px);pointer-events:none}
.callbar{transition:transform .25s cubic-bezier(.2,.8,.2,1),opacity .25s,filter .15s}${TPL_CSS[tpl] || ''}${ENTER}`;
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
        const rows = s.hours.map((h, i) => `<div class="row" data-day="${i}"><span>${esc(h.day)}</span><b>${h.closed ? 'Closed' : `${esc(t12(h.open))} – ${esc(t12(h.close))}`}</b></div>`).join('');
        return `<section class="tile"><h2>Hours</h2><div class="status" id="ss-status" hidden><span class="mark" aria-hidden="true"></span><span></span><small></small></div>${rows}</section>`;
      }
      case 'about':
        if (!s.about) return preview ? `<section class="tile"><h2>About</h2><p class="empty">Write a few lines about your business.</p></section>` : '';
        return `<section class="tile"><h2>About ${esc(name)}</h2><p style="margin:0;white-space:pre-line">${esc(s.about)}</p></section>`;
      case 'map': {
        if (!s.address) return preview ? `<section class="tile"><h2>Find us</h2><p class="empty">Add your address in the editor.</p></section>` : '';
        const q = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.address);
        return `<section class="tile"><h2>Find us</h2><p style="margin:0 0 14px">${esc(s.address)}</p><a class="btn" href="${esc(q)}" target="_blank" rel="noopener">Get directions</a></section>`;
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
        return `<section class="tile"><h2>Book online</h2><p style="margin:0 0 14px">Pick a time that works for you.</p><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Book now</a></section>`;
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
    const tpl = TPL_CSS[opts.template || s.template] !== undefined ? (opts.template || s.template) : 'classic';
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
      body += h;
    }
    const logo = isImg(s.logo) ? `<img class="logo" src="${s.logo}" alt="${esc(name)} logo">` : '';
    const cta = (SS.PRESETS[s.preset] || {}).cta || 'Call us';
    const call = tel
      ? `<a class="callbar" href="${tel}">${PHONE_ICON}Call ${esc(s.phone)}</a>`
      : s.email ? `<a class="callbar" href="mailto:${esc(s.email)}">Email us</a>`
      : opts.preview ? `<span class="callbar todo">Add a phone number</span>` : '';
    const hoursJson = JSON.stringify(s.hours.map(h => ({ c: !!h.closed, o: h.open, e: h.close }))).replace(/</g, '\\u003c');
    const year = new Date().getFullYear();
    const badge = opts.premium ? '' : `<span>Made with <a href="${esc(SS.HOME_URL)}" target="_blank" rel="noopener">Site Starter</a></span>`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}${s.type ? ' · ' + esc(s.type) : ''}</title>
<meta name="description" content="${esc(s.tagline || s.type || name)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(s.tagline || s.type || name)}">
<meta property="og:type" content="website">
<link rel="icon" href="data:,">
<style>${css(t, f, opts.preview, tpl)}</style>
</head>
<body class="t-${tpl}">
<a class="skip" href="#main">Skip to content</a>
<main class="wrap" id="main" tabindex="-1">
<header class="hero">
${logo}
<h1>${esc(name)}</h1>
${s.tagline ? `<p>${esc(s.tagline)}</p>` : opts.preview ? '<p style="opacity:.6">Add a short tagline</p>' : ''}
${sub ? `<p style="font-size:15px;opacity:.75">${sub}</p>` : ''}
${tel ? `<a class="btn" id="hero-call" href="${tel}">${PHONE_ICON}${esc(cta)}</a>` : ''}
</header>
<div class="grid">
${body}
</div>
</main>
<footer><span>© ${year} ${esc(name)}</span>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}${badge}</footer>
${call ? `<nav aria-label="Contact">${call}</nav>` : ''}
${opts.static ? '' : `<script>
document.querySelector('.skip').addEventListener('click',function(e){e.preventDefault();var m=document.getElementById('main');m.focus();m.scrollIntoView();});
(function(){var H=${hoursJson};var el=document.getElementById('ss-status');if(!el)return;
var status=${status.toString()};
var now=new Date(),d=(now.getDay()+6)%7,st=status(H,now);
el.hidden=false;el.children[1].textContent=st.open?'Open now':'Closed now';el.children[2].textContent=st.next;el.firstChild.textContent=st.open?'\u2713':'\u2715';if(!st.open)el.firstChild.className='mark closed';
var row=document.querySelector('[data-day="'+d+'"]');if(row)row.className+=' today';})();
(function(){var hc=document.getElementById('hero-call'),cb=document.querySelector('.callbar');if(!hc||!cb||!('IntersectionObserver' in window))return;
new IntersectionObserver(function(es){cb.classList.toggle('away',es[0].isIntersecting);}).observe(hc);})();
(function(){if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.body.classList.add('js-in');
var els=document.querySelectorAll('.hero,.tile'),io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -5% 0px'});
els.forEach(function(el,i){el.style.setProperty('--d',(i%4)*70+'ms');if(el.getBoundingClientRect().top<innerHeight)requestAnimationFrame(function(){el.classList.add('in');});else io.observe(el);});
setTimeout(function(){if(!document.querySelector('.tile.in')||document.querySelectorAll('.tile:not(.in)').length===els.length-1)els.forEach(function(el){el.classList.add('in');});},1200);})();${opts.demo ? `
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="tel:"],a[href^="mailto:"]');if(a){e.preventDefault();parent.postMessage({ss:'call',name:${JSON.stringify(name).replace(/</g, '\\u003c')},phone:${JSON.stringify(s.phone || '').replace(/</g, '\\u003c')},status:document.querySelector('#ss-status small')?document.querySelector('#ss-status small').textContent:''},'*');return;}
var l=e.target.closest('a[target="_blank"]');if(l){e.preventDefault();}});` : ''}
</script>`}
</body>
</html>`;
  }

  window.SSGen = { render, vars, esc, safeUrl, telHref, status };
})();
