(function () {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce';
  const LAYERS = 6;

  function mount(host, { html, title, rest = [-22, 8] }) {
    host.classList.add('p3-stage');
    host.innerHTML = `
      <div class="p3" aria-hidden="false">
        ${Array.from({ length: LAYERS }, (_, i) => `<div class="p3-layer" style="--z:${-(i + 1) * 2.6}"></div>`).join('')}
        <div class="p3-back" aria-hidden="true"><div class="p3-cam"><i></i><i></i><i></i></div><span class="logo-grid"><span></span><span></span><span></span><span></span></span></div>
        <div class="p3-front">
          <div class="p3-screen">
            <iframe sandbox="allow-scripts" title="${title}"></iframe>
            <div class="p3-call" hidden></div>
          </div>
          <div class="p3-island" aria-hidden="true"></div>
        </div>
      </div>`;
    const p = host.querySelector('.p3'), frame = host.querySelector('iframe'), callEl = host.querySelector('.p3-call');
    const screen = host.querySelector('.p3-screen');
    let zoom = '';
    const zoomed = h => h.replace('</head>', `<style id="ss-zoom">${zoom}</style></head>`);
    const send = () => frame.contentWindow?.postMessage({ ss: 'zoom', css: zoom }, '*');
    const fit = () => { const k = screen.clientWidth / 390; if (k) { zoom = `html{zoom:${k}}`; send(); } };
    fit(); new ResizeObserver(fit).observe(screen);
    frame.addEventListener('load', send);
    frame.srcdoc = zoomed(html);

    let rx = rest[1], ry = rest[0], vx = 0, vy = 0, tx = 0, ty = 0, drag = null, raf = 0, last = 0;
    const clampX = v => Math.max(-38, Math.min(38, v));
    const apply = () => {
      const ax = rx + ty, ay = ry + tx, r = Math.PI / 180;
      p.style.transform = `rotateX(${ax.toFixed(2)}deg) rotateY(${ay.toFixed(2)}deg)`;
      p.classList.toggle('flip', Math.cos(ax * r) * Math.cos(ay * r) < 0);
    };
    apply();

    function tick(t) {
      const dt = Math.min(48, t - (last || t)) / 16.67; last = t;
      if (!drag) {
        ry += vy * dt; rx = clampX(rx + vx * dt);
        vy *= Math.pow(0.93, dt); vx *= Math.pow(0.93, dt);
      }
      apply();
      if (drag || Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02) raf = requestAnimationFrame(tick);
      else { raf = 0; last = 0; }
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
    if (touch) {
      host.classList.add('p3-touch');
      let t0 = 0, sway = 0;
      const swayTick = t => {
        if (!t0) t0 = t;
        const k = (t - t0) / 1000;
        if (!reduce()) { ry = rest[0] + Math.sin(k * 0.55) * 12; rx = rest[1] + Math.sin(k * 0.37 + 1) * 4; apply(); }
        sway = requestAnimationFrame(swayTick);
      };
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!sway) sway = requestAnimationFrame(swayTick); } else { cancelAnimationFrame(sway); sway = 0; } });
      io.observe(host);
    }
    host.addEventListener('pointerdown', e => {
      if (touch) return;
      if (e.button !== 0 || e.target.closest('.p3-call')) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      vx = vy = 0; host.setPointerCapture(e.pointerId); host.classList.add('grabbing'); kick();
    });
    host.addEventListener('pointermove', e => {
      if (drag && e.pointerId === drag.id) {
        const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = Math.max(1, now - drag.t) / 16.67;
        ry += dx * 0.45; rx = clampX(rx - dy * 0.35);
        vy = (dx * 0.45) / k; vx = (-dy * 0.35) / k;
        drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
        return;
      }
      if (e.pointerType === 'mouse' && !reduce()) {
        const r = host.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - .5) * 10; ty = -((e.clientY - r.top) / r.height - .5) * 8;
        if (!raf) apply();
      }
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (performance.now() - drag.t > 80) vx = vy = 0;
      if (reduce()) vx = vy = 0;
      drag = null; host.classList.remove('grabbing'); kick();
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
    host.addEventListener('pointerleave', () => { tx = ty = 0; if (!raf) apply(); });
    host.addEventListener('dblclick', e => { if (e.target.closest('.p3-call')) return; rx = rest[1]; ry = rest[0]; vx = vy = 0; apply(); });

    const reset = () => { rx = rest[1]; ry = rest[0]; vx = vy = 0; apply(); };
    host.tabIndex = -1;

    window.addEventListener('message', e => {
      if (e.source !== frame.contentWindow || !e.data || e.data.ss !== 'call') return;
      const back = ((ry % 360) + 360) % 360;
      if (back > 90 && back < 270) { ry = rest[0]; apply(); }
      call(e.data);
    });

    let timers = [];
    function call({ name, phone, status }) {
      timers.forEach(clearTimeout); timers = [];
      const initials = String(name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
      const st = String(status || ''), open = /^open/i.test(st);
      const rest = st.split('·')[1] ? st.split('·')[1].trim() : '';
      const when = open ? (rest ? ` We ${rest.replace(/^closes\s*/i, 'close at ')}.` : '') : (/^opens/i.test(st) ? ` We ${st.replace(/^opens\s+/i, 'open ')}.` : '');
      const lines = [
        `${name}, how can I help?`,
        (open ? "Yes, we're open right now." : "We're closed right now.") + when,
        'Great, see you soon!',
      ];
      callEl.innerHTML = `
        <div class="pc-top"><div class="pc-avatar"><span>${SSGen.esc(initials)}</span></div>
          <b class="pc-name">${SSGen.esc(name)}</b><span class="pc-state" aria-live="polite">Calling ${SSGen.esc(phone)}…</span></div>
        <div class="pc-bubbles" aria-live="polite"></div>
        <div class="pc-keys">
          <button type="button" class="pc-key" aria-pressed="false"><span aria-hidden="true">🔇</span>Mute</button>
          <button type="button" class="pc-key" aria-pressed="false"><span aria-hidden="true">⌗</span>Keypad</button>
          <button type="button" class="pc-key" aria-pressed="false"><span aria-hidden="true">🔊</span>Speaker</button>
        </div>
        <button type="button" class="pc-end" aria-label="Hang up"><svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.996.996 0 0 1 0-1.41C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.39.39.39 1.02 0 1.41l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85a.99.99 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg></button>`;
      callEl.hidden = false;
      requestAnimationFrame(() => callEl.classList.add('on'));
      const state = callEl.querySelector('.pc-state'), bubbles = callEl.querySelector('.pc-bubbles');
      const endBtn = callEl.querySelector('.pc-end');
      endBtn.focus({ preventScroll: true });
      callEl.querySelectorAll('.pc-key').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
      let secs = 0, clock = 0;
      timers.push(setTimeout(() => {
        callEl.classList.add('live');
        state.textContent = '00:00';
        clock = setInterval(() => { secs++; state.textContent = `00:${String(secs).padStart(2, '0')}`; }, 1000);
        lines.forEach((l, i) => timers.push(setTimeout(() => {
          const b = document.createElement('p'); b.textContent = l; bubbles.append(b);
        }, 700 + i * 1900)));
        timers.push(setTimeout(hang, 700 + lines.length * 1900 + 1400));
      }, 1800));
      function hang() {
        timers.forEach(clearTimeout); clearInterval(clock); timers = [];
        callEl.classList.remove('live'); state.textContent = 'Call ended';
        timers.push(setTimeout(() => { callEl.classList.remove('on'); timers.push(setTimeout(() => { callEl.hidden = true; callEl.innerHTML = ''; }, 300)); }, 900));
      }
      endBtn.addEventListener('click', hang);
    }

    return { frame, reset, setHtml: h => { frame.srcdoc = zoomed(h); }, setSkin: k => { try { frame.contentWindow.postMessage({ ss: 'skin', css: k.css, cls: k.cls }, '*'); } catch (e) {} } };
  }

  window.SSPhone = { mount };
})();
