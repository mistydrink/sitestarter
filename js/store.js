/* Site Starter: data store.
   Everything lives in this browser's localStorage. Nothing is sent to a server. */
(function () {
  const KEY = 'site-starter:v1';
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const BLOCKS = [
    { id: 'header',   name: 'Header',        pro: false, fixed: true,  desc: 'Your name, what you do and where.' },
    { id: 'call',     name: 'Call button',   pro: false, fixed: true,  desc: 'Always on, so customers can always reach you.' },
    { id: 'services', name: 'Price list',    pro: false, desc: 'What you offer and what it costs.' },
    { id: 'hours',    name: 'Hours',         pro: false, desc: 'Shows if you\'re open and when that changes.' },
    { id: 'about',    name: 'About',         pro: false, desc: 'A few lines about you.' },
    { id: 'map',      name: 'Map',           pro: false, desc: 'Your address with a directions link.' },
    { id: 'reviews',  name: 'Reviews',       pro: true,  desc: 'Real reviews from real customers.' },
    { id: 'gallery',  name: 'Photo gallery', pro: true,  desc: 'Show off your work.' },
    { id: 'booking',  name: 'Booking button',pro: true,  desc: 'Link to your booking page.' },
    { id: 'faq',      name: 'FAQ',           pro: true,  desc: 'Answer the questions you get every day.' },
  ];

  const THEMES = {
    green:  { name: 'Green',  bg: '#F1F6F3', card: '#FFFFFF', ink: '#10201A', muted: '#45584E', accent: '#34C77B', onAccent: '#10201A', dark: '#10201A', onDark: '#FFFFFF' },
    dark:   { name: 'Dark',   bg: '#15171C', card: '#1E2127', ink: '#EDEFF3', muted: '#B3B8C3', accent: '#34C77B', onAccent: '#10201A', dark: '#0B0D10', onDark: '#FFFFFF' },
    midnight: { name: 'Midnight', bg: '#070A12', card: '#0E1424', ink: '#E4E9F6', muted: '#A0AAC4', accent: '#34C77B', onAccent: '#10201A', dark: '#03050A', onDark: '#FFFFFF' },
    coral:  { name: 'Coral',  bg: '#F3F4F6', card: '#FFFFFF', ink: '#121417', muted: '#4B5160', accent: '#FF5A36', onAccent: '#121417', dark: '#121417', onDark: '#FFFFFF' },
    ocean:  { name: 'Ocean',  bg: '#EFF4FB', card: '#FFFFFF', ink: '#0F172A', muted: '#475569', accent: '#2563EB', onAccent: '#FFFFFF', dark: '#0F172A', onDark: '#FFFFFF' },
    forest: { name: 'Forest', bg: '#F0F5F1', card: '#FFFFFF', ink: '#12241A', muted: '#45584C', accent: '#15803D', onAccent: '#FFFFFF', dark: '#12241A', onDark: '#FFFFFF' },
    berry:  { name: 'Berry',  bg: '#FBF1F5', card: '#FFFFFF', ink: '#24101A', muted: '#5E4652', accent: '#BE185D', onAccent: '#FFFFFF', dark: '#24101A', onDark: '#FFFFFF' },
    night:  { name: 'Night',  bg: '#0F1115', card: '#1A1D24', ink: '#F2F4F7', muted: '#AEB4C0', accent: '#FFC857', onAccent: '#121417', dark: '#000000', onDark: '#FFFFFF' },
    clear:  { name: 'Clear',  bg: '#F4F6F8', card: '#FFFFFF', ink: '#111827', muted: '#4B5563', accent: '#005A8F', onAccent: '#FFFFFF', dark: '#111827', onDark: '#FFFFFF', hint: 'Easy to tell apart' },
    protan: { name: 'Blue and gold', bg: '#F5F7FB', card: '#FFFFFF', ink: '#10182B', muted: '#47516B', accent: '#0A5FB4', onAccent: '#FFFFFF', dark: '#10182B', onDark: '#FFFFFF', good: '#0A5FB4', bad: '#8A5A00', hint: 'Red-blind: protanopia, protanomaly' },
    deutan: { name: 'Navy and orange', bg: '#F7F6F3', card: '#FFFFFF', ink: '#12203F', muted: '#4A5470', accent: '#F59B00', onAccent: '#121417', dark: '#12203F', onDark: '#FFFFFF', good: '#1F4E9C', bad: '#A84300', hint: 'Green-blind: deuteranopia, deuteranomaly' },
    tritan: { name: 'Crimson and teal', bg: '#F4F8F7', card: '#FFFFFF', ink: '#1A1416', muted: '#54494D', accent: '#C4123F', onAccent: '#FFFFFF', dark: '#06302E', onDark: '#FFFFFF', good: '#00706B', bad: '#B00020', hint: 'Blue-yellow: tritanopia, tritanomaly' },
    mono:   { name: 'Black and white', bg: '#F4F4F4', card: '#FFFFFF', ink: '#111111', muted: '#444444', accent: '#5E5E5E', onAccent: '#FFFFFF', dark: '#000000', onDark: '#FFFFFF', good: '#444444', bad: '#000000', hint: 'No color: achromatopsia, achromatomaly' },
  };

  const TEMPLATES = {
    glass:     { name: 'Liquid glass', hint: 'Frosted cards over a soft glow' },
    poster:    { name: 'Poster',       hint: 'Giant type, loud color blocks' },
    bento:     { name: 'Bento',        hint: 'Tiles of every size, like a menu board' },
    editorial: { name: 'Editorial',    hint: 'Big serif headline, magazine rules' },
    dusk:      { name: 'Dusk',         hint: 'Calm gradient, soft 3D cards' },
    classic:   { name: 'Classic',      hint: 'Clean and simple' },
  };

  const FONTS = {
    modern:  { name: 'Modern',  head: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', body: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
    classic: { name: 'Classic', head: 'Georgia, "Times New Roman", serif', body: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
    rounded: { name: 'Rounded', head: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', body: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif' },
  };

  const PRESETS = {
    barber:     { cta: 'Book a chair', tagline: 'Fresh fades on Main Street', services: [['Haircut', '$25'], ['Beard trim', '$15'], ['Hot towel shave', '$30']], about: 'Classic cuts and clean fades in a friendly neighborhood shop.', faq: [['Do I need an appointment?', 'Walk-ins are welcome, but booking means no wait.']] },
    bakery:     { cta: 'Call to order', tagline: 'Warm bread every morning on Oak Street', services: [['Sourdough loaf', '$7'], ['Croissant', '$3.50'], ['Custom cake', 'from $45']], about: 'Fresh bread and pastries baked every morning.', faq: [['Do you take custom orders?', 'Yes, with 48 hours notice.']] },
    plumber:    { cta: 'Call a plumber', tagline: 'Leaks fixed fast, all over town', services: [['Leak repair', 'from $90'], ['Drain cleaning', 'from $120'], ['Water heater install', 'Call for a quote']], about: 'Licensed, local and on time.', faq: [['Do you do emergencies?', 'Yes. Call us any time.']] },
    laundromat: { cta: 'Call the shop', tagline: 'Wash, dry and fold on Elm Street', services: [['Wash and fold, per lb', '$1.75'], ['Comforter', '$18'], ['Dry cleaning', 'from $6']], about: 'Clean machines, free Wi-Fi and same-day wash and fold.', faq: [['Is there parking?', 'Yes, free parking out front.']] },
    other:      { cta: 'Call us', tagline: 'One line about what you do', services: [['Your first service', '$0']], about: '', faq: [] },
  };

  const callWords = preset => (Object.hasOwn(PRESETS, preset) ? PRESETS[preset] : PRESETS.other).cta;

  const uid = () => Math.random().toString(36).slice(2, 10);

  function newSite(preset = 'other') {
    const p = PRESETS[preset] || PRESETS.other;
    return {
      id: uid(), created: Date.now(),
      name: '', type: '', tagline: '', phone: '', email: '', address: '', siteUrl: '', logo: '',
      preset,
      theme: 'green', font: 'modern', template: 'glass',
      blocks: BLOCKS.map(b => ({ id: b.id, on: !b.pro })),
      services: p.services.map(([name, price]) => ({ name, price })),
      hours: DAYS.map((d, i) => ({ day: d, closed: i === 6, open: '09:00', close: '17:00' })),
      about: p.about,
      reviews: [], reviewsReal: false,
      gallery: [],
      bookingUrl: '',
      faq: p.faq.map(([q, a]) => ({ q, a })),
    };
  }

  function blank() { return { v: 1, plan: 'free', sites: [], currentId: null }; }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.sites)) return blank();
      return s;
    } catch (e) { return blank(); }
  }

  let state = load();
  let saveError = null;

  function reload() {
    const keep = state.currentId;
    state = load();
    if (state.sites.some(s => s.id === keep)) state.currentId = keep;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); saveError = null; return true; }
    catch (e) { saveError = e; return false; }
  }

  function current() { return state.sites.find(s => s.id === state.currentId) || null; }

  // Wipes everything this app stored, uploads included. Nothing else holds a copy.
  function deleteEverything() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = blank();
  }

  window.SS = {
    KEY, DAYS, BLOCKS, THEMES, FONTS, PRESETS, TEMPLATES,
    get state() { return state; },
    get saveError() { return saveError; },
    newSite, save, reload, current, deleteEverything, uid, callWords,
    blockInfo: id => BLOCKS.find(b => b.id === id),
    // Where "Made with Site Starter" links to. Change this once the site is live.
    HOME_URL: 'https://mistydrink.github.io/sitestarter/',
  };
})();
