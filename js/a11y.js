(function () {
  const KEY = 'site-starter:a11y';
  const toggle = [['', 'Off'], ['on', 'On']];
  const SETTINGS = [
    ['colors', 'Color-blind friendly colors', 'Swaps red warnings, like delete buttons, for orange.', toggle],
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
    } catch (e) {}
    return out;
  }
  let prefs = read();
  function apply() {
    const d = document.documentElement.dataset;
    SETTINGS.forEach(([k]) => { if (prefs[k]) d[k] = prefs[k]; else delete d[k]; });
  }
  function save() {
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
    s.addEventListener('click', e => { if (e.target === s) close(); });
    document.addEventListener('keydown', onKey);
    document.body.append(s);
    (box.querySelector('input,textarea,select') || box.querySelector('.row-btns button:last-child')).focus();
    return { el: s, close };
  }

  function control([k, , , values]) {
    const ids = `aria-labelledby="a11y-${k}" aria-describedby="a11y-${k}-help"`;
    if (values === toggle) return `<button class="switch" type="button" role="switch" data-k="${k}" ${ids}></button>`;
    return `<div class="seg" role="group" ${ids}>${values.map(([v, label]) => `<button type="button" data-k="${k}" data-v="${v}">${label}</button>`).join('')}</div>`;
  }

  function open() {
    let el;
    const sync = () => el.querySelectorAll('[data-k]').forEach(b => {
      const on = (prefs[b.dataset.k] || '') === (b.dataset.v ?? 'on');
      b.setAttribute(b.matches('.switch') ? 'aria-checked' : 'aria-pressed', on);
    });
    const d = dialog(`<h2>Accessibility</h2><p>Changes apply right away and stay in this browser. They don't change the websites you make.</p>
      ${SETTINGS.map(s => `<div class="a11y-row"><div><b id="a11y-${s[0]}">${s[1]}</b><span class="help" id="a11y-${s[0]}-help">${s[2]}</span></div>${control(s)}</div>`).join('')}`,
      [['Reset', () => { reset(); sync(); return false; }], ['Done', null, 'dark']]);
    el = d.el;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      const v = b.matches('.switch') ? (prefs[k] ? '' : 'on') : b.dataset.v;
      if (v) prefs[k] = v; else delete prefs[k];
      save(); apply(); sync();
    });
    sync();
    el.querySelector('[data-k]').focus();
  }

  apply();
  document.addEventListener('click', e => { if (e.target.closest('[data-a11y]')) open(); });
  window.addEventListener('pageshow', e => { if (e.persisted) { prefs = read(); apply(); } });
  window.SSA11y = { KEY, open, reset, dialog };
})();
