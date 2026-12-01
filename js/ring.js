(function () {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce';

  const ZOOM = `<style>html{zoom:${230 / 390}}@media (max-width:200px){html{zoom:${180 / 390}}}</style>`;
  const zoomed = h => h.replace('</head>', ZOOM + '</head>');
  const barWidth = () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:50px;height:50px;overflow:scroll;scrollbar-width:thin'; document.body.append(d); const w = d.offsetWidth - d.clientWidth; d.remove(); return w; };

  function mount(host, { items, value, onChange = () => {}, onPick = () => {}, pickLabel = 'Use this look', label = 'Templates' }) {
    const N = items.length, step = 360 / N;
    host.classList.add('ring');
    host.style.setProperty('--sb', barWidth() + 'px');
    host.innerHTML = `
      <div class="ring-stage" tabindex="0" role="listbox" aria-label="${label}" aria-roledescription="carousel">
        <div class="ring-spin">${items.map((it, i) => `
          <div class="rc" role="option" id="rc-${it.key}" data-i="${i}" aria-selected="false" aria-label="${it.name}: ${it.hint}">
            <div class="rc-screen"><iframe sandbox="" tabindex="-1" aria-hidden="true" title=""></iframe></div>
            <div class="rc-label"><b>${it.name}</b><span>${it.hint}</span></div>
          </div>`).join('')}</div>
      </div>
      <div class="ring-ctl">
        <button class="btn small ring-prev" type="button" aria-label="Previous look"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
        <button class="btn pri ring-pick" type="button"></button>
        <button class="btn small ring-next" type="button" aria-label="Next look"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
      </div>`;
    const stage = host.querySelector('.ring-stage'), spin = host.querySelector('.ring-spin'), cards = [...host.querySelectorAll('.rc')];
    const pickBtn = host.querySelector('.ring-pick');
    const loaded = new Set();
    let queue = [], busy = false;
    const pump = () => { const i = queue.shift(); if (i === undefined) { busy = false; return; } busy = true; const f = cards[i].querySelector('iframe'); f.addEventListener('load', () => setTimeout(pump, 60), { once: true }); f.srcdoc = zoomed(items[i].html); };
    const load = i => { if (loaded.has(i)) return; loaded.add(i); queue.push(i); if (!busy) requestAnimationFrame(pump); };

    let r = 0;
    const layout = () => {
      const w = cards[0].offsetWidth || 220;
      r = Math.round((w / 2) / Math.tan(Math.PI / N) + 70);
      cards.forEach((c, i) => { c.style.transform = `rotateY(${i * step}deg) translateZ(${r}px)`; });
      draw();
    };
    let rot = -Math.max(0, items.findIndex(it => it.key === value)) * step, vel = 0, target = rot, drag = null, raf = 0, last = 0, front = -1;
    const idx = a => ((Math.round(-a / step) % N) + N) % N;
    function draw() {
      spin.style.transform = `translateZ(${-r}px) rotateY(${rot.toFixed(2)}deg)`;
      cards.forEach((c, i) => {
        let d = ((i * step + rot) % 360 + 540) % 360 - 180;
        const k = Math.min(1, Math.abs(d) / 90);
        c.style.opacity = (1 - k * .55).toFixed(3);
        c.style.filter = k > .05 ? `saturate(${1 - k * .6}) brightness(${1 - k * .25})` : '';
        c.style.visibility = Math.abs(d) > 90 ? 'hidden' : 'visible';
        if (Math.abs(d) <= 90) load(i);
      });
      const f = idx(rot);
      if (f !== front) {
        front = f;
        cards.forEach((c, i) => c.setAttribute('aria-selected', i === f));
        stage.setAttribute('aria-activedescendant', cards[f].id);
        pickBtn.textContent = `${pickLabel}: ${items[f].name}`;
        onChange(items[f].key);
      }
    }
    function tick(t) {
      const dt = Math.min(48, t - (last || t)) / 16.67; last = t;
      if (!drag) {
        const k = 0.09, c = 0.62;
        vel += (target - rot) * k * dt; vel *= Math.pow(c, dt); rot += vel * dt;
        if (Math.abs(target - rot) < 0.05 && Math.abs(vel) < 0.05) { rot = target; vel = 0; }
      }
      draw();
      if (drag || rot !== target) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
    }
    const go = t => { target = t; if (reduce()) { rot = t; vel = 0; draw(); return; } if (!raf) raf = requestAnimationFrame(tick); };
    const to = i => { const cur = idx(rot), diff = ((i - cur) % N + N + N / 2) % N - N / 2; go(Math.round(target / step) * step - diff * step); };

    stage.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, start: rot, t: performance.now(), lx: e.clientX, moved: 0, card: e.target.closest('.rc') };
      vel = 0; stage.setPointerCapture(e.pointerId); stage.classList.add('grabbing');
      if (!raf && !reduce()) raf = requestAnimationFrame(tick);
    });
    stage.addEventListener('pointermove', e => {
      if (!drag) return;
      const now = performance.now(), dx = e.clientX - drag.lx;
      drag.moved += Math.abs(dx);
      rot += dx * 0.32; vel = dx * 0.32 / Math.max(1, (now - drag.t) / 16.67);
      drag.lx = e.clientX; drag.t = now; draw();
    });
    const end = () => {
      if (!drag) return;
      const d = drag; drag = null; stage.classList.remove('grabbing');
      if (d.moved < 6 && d.card) {
        const i = +d.card.dataset.i;
        if (i === idx(rot)) { onPick(items[i].key); return; }
        to(i); return;
      }
      if (performance.now() - d.t > 90) vel = 0;
      go(Math.round((rot + vel * 12) / step) * step);
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(target / step) * step - step); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(target / step) * step + step); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(items[idx(target)].key); }
    });
    host.querySelector('.ring-prev').addEventListener('click', () => go(Math.round(target / step) * step + step));
    host.querySelector('.ring-next').addEventListener('click', () => go(Math.round(target / step) * step - step));
    pickBtn.addEventListener('click', () => onPick(items[idx(target)].key));
    window.addEventListener('resize', layout);
    requestAnimationFrame(layout);
    layout();
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
    idle(() => items.forEach((_, i) => load(i)), { timeout: 2500 });
    return { setHtml: (key, html) => { const i = items.findIndex(it => it.key === key); if (i >= 0) { items[i].html = html; if (loaded.has(i) && !queue.includes(i)) cards[i].querySelector('iframe').srcdoc = zoomed(html); } }, current: () => items[idx(target)].key };
  }

  window.SSRing = { mount };
})();
