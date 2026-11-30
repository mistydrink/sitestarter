(function () {
  const KEY = 'site-starter:a11y';
  const toggle = [['', 'Off'], ['on', 'On']];
  const SETTINGS = [
    ['theme', 'Theme', '', [['', 'Light'], ['dark', 'Dark'], ['midnight', 'Midnight']]],
    ['colors', 'Color scheme', 'For every type of color blindness. Hover or use the arrow keys to preview.', [['', 'Standard', 'The usual Site Starter colors', '#34C77B'], ['protan', 'Blue and gold', 'Red-blind: protanopia, protanomaly', '#0A5FB4'], ['deutan', 'Navy and orange', 'Green-blind: deuteranopia, deuteranomaly', '#F59B00'], ['tritan', 'Crimson and teal', 'Blue-yellow: tritanopia, tritanomaly', '#C4123F'], ['mono', 'Black and white', 'No color: achromatopsia, achromatomaly', '#8A8F99']]],
    ['contrast', 'Contrast', 'System follows your device setting.', [['', 'System'], ['standard', 'Standard'], ['more', 'More']]],
    ['text', 'Text size', 'Makes the words on Site Starter bigger.', [['', '100%'], ['115', '115%'], ['130', '130%']]],
    ['readable', 'Readable font', 'Atkinson Hyperlegible with more room between letters, words and lines.', toggle],
    ['links', 'Underline links', 'Draws a line under text links.', toggle],
    ['motion', 'Reduce motion', 'Stops animation. System follows your device setting.', [['', 'System'], ['reduce', 'Reduce']]],
  ];

  function read() {
    const out = {};
    try {
      const raw = JSON.parse(localStorage.getItem(KEY)) || {};
      SETTINGS.forEach(([k, , , values]) => { if (values.some(([v]) => v && v === raw[k])) out[k] = raw[k]; });
      if (raw.colors === 'on') out.colors = 'deutan';
    } catch (e) {}
    return out;
  }
  let prefs = read();
  function apply() {
    const d = document.documentElement.dataset;
    SETTINGS.forEach(([k]) => { if (prefs[k]) d[k] = prefs[k]; else delete d[k]; });
  }
  function save() {
    setTimeout(() => document.dispatchEvent(new CustomEvent('ss-a11y')));
    try {
      if (Object.keys(prefs).length) localStorage.setItem(KEY, JSON.stringify(prefs));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function reset() { prefs = {}; save(); apply(); }

  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  let count = 0;
  function dialog(html, buttons = [['Close']]) {
    const back = document.activeElement;
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" tabindex="-1">${html}<div class="row-btns"></div></div>`;
    const box = s.firstElementChild;
    const title = box.querySelector('h2');
    if (title) { title.id = title.id || 'dialog-title-' + (++count); box.setAttribute('aria-labelledby', title.id); }
    const close = () => { s.remove(); document.removeEventListener('keydown', onKey); if (back && back.isConnected) back.focus(); };
    const onKey = e => {
      if (s !== [...document.querySelectorAll('.scrim')].pop()) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const items = [...box.querySelectorAll(FOCUSABLE)].filter(x => x.getClientRects().length);
      const first = items[0], last = items[items.length - 1], at = document.activeElement;
      if (!items.includes(at) || at === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
    };
    buttons.forEach(([label, fn, cls]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ' + (cls || ''); b.textContent = label;
      b.onclick = () => { if (fn && fn(close) === false) return; close(); };
      box.querySelector('.row-btns').append(b);
    });
    s.addEventListener('click', e => { if (e.target === s && e.detail < 2) close(); });
    document.addEventListener('keydown', onKey);
    document.body.append(s);
    (box.querySelector('input,textarea,select') || box.querySelector('.row-btns button:last-child')).focus();
    return { el: s, close };
  }

  let menus = 0;
  function dropdown({ labelledby, options, value, onSelect, onPreview = () => {}, overlay }) {
    const id = 'menu-' + (++menus);
    const face = o => `${o.swatch ? `<i class="dd-chip" aria-hidden="true" style="--a:${o.swatch[0]};--b:${o.swatch[1]}"></i>` : ''}<span class="dd-text"><span>${o.label}</span>${o.hint ? `<small>${o.hint}</small>` : ''}</span>`;
    const el = document.createElement('div'); el.className = 'dd' + (overlay ? ' dd-over' : '');
    el.innerHTML = `<button class="dd-btn" type="button" id="${id}-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" aria-labelledby="${labelledby} ${id}-btn"></button>
      <ul class="dd-list" id="${id}" role="listbox" aria-labelledby="${labelledby}" hidden>${options.map((o, i) => `<li role="option" tabindex="-1" style="--i:${i}">${face(o)}<span class="dd-tick" aria-hidden="true">✓</span></li>`).join('')}</ul>`;
    const btn = el.firstElementChild, list = el.lastElementChild, items = [...list.children];
    let isOpen = false, picked = 0, shown = -1;
    function set(v) {
      picked = Math.max(0, options.findIndex(o => o.value === v));
      btn.innerHTML = face(options[picked]);
      items.forEach((li, i) => li.setAttribute('aria-selected', i === picked));
    }
    const outside = e => { if (!el.contains(e.target)) close(); };
    function open() {
      isOpen = true; list.hidden = false; list.classList.remove('closing');
      btn.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', outside, true);
      items[picked].focus();
    }
    function close(refocus) {
      if (!isOpen) return;
      isOpen = false; btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      if (refocus) btn.focus();
      onPreview(null);
      list.classList.add('closing');
      Promise.allSettled(list.getAnimations().map(a => a.finished)).then(() => { if (!isOpen) { list.hidden = true; list.classList.remove('closing'); } });
    }
    function choose(i) { set(options[i].value); onSelect(options[i].value); close(true); }
    btn.addEventListener('click', () => isOpen ? close(true) : open());
    items.forEach((li, i) => {
      const show = () => { if (isOpen) { shown = i; onPreview(options[i].value); } };
      li.addEventListener('pointermove', () => { if (isOpen && shown !== i) { li.focus({ preventScroll: true }); show(); } });
      li.addEventListener('focus', show);
      li.addEventListener('click', () => choose(i));
    });
    list.addEventListener('mousedown', e => e.preventDefault());
    list.addEventListener('pointerleave', () => { if (isOpen) { shown = -1; onPreview(null); } });
    el.addEventListener('focusout', e => { if (e.relatedTarget && !el.contains(e.relatedTarget)) close(); });
    el.addEventListener('keydown', e => {
      const k = e.key, at = items.indexOf(document.activeElement);
      if (!isOpen) { if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); open(); } return; }
      const to = { ArrowDown: Math.min(items.length - 1, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: items.length - 1 }[k];
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (k === 'Tab') close(true);
      else if (to !== undefined) { e.preventDefault(); items[to].focus(); }
      else if ((k === 'Enter' || k === ' ') && at >= 0) { e.preventDefault(); choose(at); }
    });
    set(value);
    return { el, set };
  }

  function control([k, , , values]) {
    const ids = `aria-labelledby="a11y-${k}"`;
    if (k === 'colors') return `<div class="a11y-colors"><div class="sample" aria-hidden="true"><span class="btn small pri">Button</span><span class="s-good">✓ Saved</span><span class="s-bad">✕ Delete</span><span class="s-link">Link</span></div><div data-menu></div></div>`;
    if (values === toggle) return `<button class="switch" type="button" role="switch" data-k="${k}" ${ids}></button>`;
    return `<div class="seg" role="group" ${ids}>${values.map(([v, label]) => `<button type="button" data-k="${k}" data-v="${v}">${label}</button>`).join('')}</div>`;
  }

  function open() {
    let el, colors;
    const sync = () => {
      colors.set(prefs.colors || '');
      el.querySelectorAll('[data-k]').forEach(b => {
        const on = (prefs[b.dataset.k] || '') === (b.dataset.v ?? 'on');
        b.setAttribute(b.matches('.switch') ? 'aria-checked' : 'aria-pressed', on);
      });
    };
    const d = dialog(`<h2>Accessibility</h2>
      ${SETTINGS.filter(s => s[0] !== 'theme').map(s => `<div class="a11y-row"><div><b id="a11y-${s[0]}">${s[1]}</b></div>${control(s)}</div>`).join('')}`,
      [['Reset', () => { reset(); sync(); return false; }], ['Done', null, 'dark']]);
    el = d.el;
    colors = dropdown({
      labelledby: 'a11y-colors', value: prefs.colors || '',
      options: SETTINGS.find(x => x[0] === 'colors')[3].map(([value, label, hint, a]) => ({ value, label, hint, swatch: [a, '#121417'] })),
      onSelect: v => { if (v) prefs.colors = v; else delete prefs.colors; save(); apply(); },
      onPreview: v => { const d = document.documentElement.dataset, use = v ?? prefs.colors; if (use) d.colors = use; else delete d.colors; },
    });
    el.querySelector('[data-menu]').append(colors.el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      const v = b.matches('.switch') ? (prefs[k] ? '' : 'on') : b.dataset.v;
      if (v) prefs[k] = v; else delete prefs[k];
      save(); apply(); sync();
    });
    sync();
    el.querySelector('.dd-btn').focus();
  }

  const ICONS = {
    '': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
    dark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    midnight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l1.8 4.7L18.5 8.5l-4.7 1.8L12 15l-1.8-4.7L5.5 8.5l4.7-1.8z"/><path d="M18.5 14l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/><path d="M6 15.5l.7 1.8 1.8.7-1.8.7L6 20.5l-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
  };
  const NAMES = { '': 'Light', dark: 'Dark', midnight: 'Midnight' };
  function setTheme(v) {
    if (v) prefs.theme = v; else delete prefs.theme;
    save(); apply(); paintSwitches();
    document.dispatchEvent(new CustomEvent('ss-theme', { detail: v || '' }));
  }
  function paintSwitches() {
    document.querySelectorAll('.theme-sw button').forEach(b => b.setAttribute('aria-pressed', (prefs.theme || '') === b.dataset.t));
  }
  function mountSwitches() {
    document.querySelectorAll('.a11y-btn[data-a11y]').forEach(btn => {
      if (btn.nextElementSibling && btn.nextElementSibling.classList.contains('theme-sw')) return;
      const g = document.createElement('div');
      g.className = 'theme-sw'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Theme');
      g.innerHTML = Object.keys(NAMES).map(k => `<button type="button" data-t="${k}" aria-label="${NAMES[k]} theme" title="${NAMES[k]}">${ICONS[k]}</button>`).join('');
      g.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTheme(b.dataset.t); });
      btn.after(g);
    });
    paintSwitches();
  }

  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountSwitches); else mountSwitches();
  document.addEventListener('touchstart', () => {}, { passive: true });
  document.addEventListener('click', e => { if (e.target.closest('[data-a11y]')) open(); });
  window.addEventListener('pageshow', e => { if (e.persisted) { prefs = read(); apply(); paintSwitches(); } });
  window.SSA11y = { KEY, open, reset, dialog, dropdown, theme: () => prefs.theme || '', setTheme };
})();
