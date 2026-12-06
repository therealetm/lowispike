/* LOWiSPIKE world · core. One namespace (L), the saved state, drawn icons, light and levels.
   Plain classic scripts on purpose: they run from a file, an artifact preview or GitHub Pages without a build step. */
(function () {
'use strict';
const L = window.L = window.L || {};
const D = document;
L.$ = (s, r) => (r || D).querySelector(s);
L.$$ = (s, r) => Array.prototype.slice.call((r || D).querySelectorAll(s));
L.RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* a page-level CSS zoom (used only to film the app at high resolution) makes script coordinates differ from layout px */
L.zoom = () => parseFloat(getComputedStyle(D.documentElement).zoom) || 1;
L.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = n => String(n).padStart(2, '0');
L.day = t => { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
L.hm = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ':' + pad(m % 60); };
L.clock = t => { const d = new Date(t == null ? Date.now() : t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
L.dayName = k => { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en', { weekday: 'short' }); };
L.lastDays = n => { const o = []; for (let i = n - 1; i >= 0; i--) o.push(L.day(Date.now() - i * 864e5)); return o; };

/* ---------- what the app remembers (this browser only for now) ---------- */
const KEY = 'lowi3';
const DEF = () => ({
  v: 3, light: 30, xp: 0, led: {},
  wear: 'aqua', owned: ['aqua'], place: 'stream', ownedP: ['stream'],
  lastMeal: 0, goal: 14, gaps: [],
  water: { goal: 6, days: {} },
  sleep: { goal: 8, nights: [], start: 0 },
  pmos: { days: {}, starts: [] },
  food: { seen: {} },
  lessons: {}, run: { day: '', got: 0 }, best: 0, caps: {}
});
let S;
try { S = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { S = {}; }
const base = DEF();
S = Object.assign(base, S);
['water', 'sleep', 'pmos', 'food'].forEach(k => { S[k] = Object.assign(DEF()[k], S[k]); });
L.S = S;
L.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: keep going in memory */ } };
if (S.run.day !== L.day()) S.run = { day: L.day(), got: 0 };

/* ---------- light, levels ---------- */
L.LV = [[0, 'Spark'], [100, 'Little cell'], [300, 'Glow cell'], [700, 'Bright cell'], [1500, 'Star cell'], [3000, 'Legend']];
L.level = () => {
  const x = S.xp; let n = 0;
  L.LV.forEach((l, i) => { if (x >= l[0]) n = i; });
  const lo = L.LV[n][0], nx = L.LV[n + 1], hi = nx ? nx[0] : null;
  return { n: n + 1, name: L.LV[n][1], next: nx ? nx[1] : '', lo: lo, hi: hi, p: hi == null ? 1 : (x - lo) / (hi - lo), xp: x };
};
/* Light is paid once per event id. Taps, tab switches and opening screens never pay. */
L.award = (amt, label, eid) => {
  amt = Math.round(amt);
  if (!(amt > 0)) return 0;
  if (eid) {
    if (S.led[eid]) return 0;
    S.led[eid] = 1;
    const ks = Object.keys(S.led);
    if (ks.length > 600) ks.slice(0, ks.length - 500).forEach(k => { delete S.led[k]; });
  }
  const before = L.level().n;
  S.light += amt; S.xp += amt; L.save();
  if (L.refresh) L.refresh();
  if (L.toast) L.toast('+' + amt + ' light' + (label ? ' · ' + label : ''));
  const after = L.level().n;
  if (after > before && L.levelUp) setTimeout(() => L.levelUp(after), 900);
  return amt;
};
/* taking a log back (undo) takes its light back too, so add-and-undo can never be farmed. A level never goes down. */
L.revoke = (eid, amt) => {
  if (!S.led[eid]) return;
  delete S.led[eid]; S.light = Math.max(0, S.light - amt); S.xp = Math.max(L.level().lo, S.xp - amt); L.save();
  if (L.refresh) L.refresh();
};
L.spend = n => { if (S.light < n) return false; S.light -= n; L.save(); if (L.refresh) L.refresh(); return true; };
/* a daily allowance for things that could be farmed: returns how many of `n` still fit today */
L.cap = (key, max, n) => {
  const d = L.day(); S.caps = S.caps && S.caps.d === d ? S.caps : { d: d };
  const used = S.caps[key] || 0, ok = Math.max(0, Math.min(n, max - used));
  S.caps[key] = used + ok; return ok;
};

/* ---------- what the jelly can wear, and where it can live ---------- */
L.LOOKS = [['aqua', 'Aqua', 0, 'none'], ['mint', 'Mint', 40, 'hue-rotate(-40deg) saturate(1.2)'], ['silver', 'Silver', 60, 'saturate(.15) brightness(1.18)'],
  ['rose', 'Rose', 80, 'hue-rotate(150deg) saturate(1.3)'], ['gold', 'Gold', 120, 'hue-rotate(-160deg) saturate(1.6) brightness(1.05)'], ['coral', 'Coral', 150, 'hue-rotate(175deg) saturate(1.8)']];
L.look = id => L.LOOKS.find(l => l[0] === id) || L.LOOKS[0];
L.PLACES = [['stream', 'Stream', 0, 'none'], ['moss', 'Moss', 50, 'hue-rotate(-62deg) saturate(1.1)'], ['ember', 'Ember', 90, 'hue-rotate(-165deg) saturate(1.25)'], ['deep', 'Deep', 40, 'hue-rotate(-14deg) brightness(.78) saturate(1.2)']];
L.placeOf = id => L.PLACES.find(l => l[0] === id) || L.PLACES[0];

/* ---------- the picture ---------- */
L.IW = 768; L.IH = 1364;
/* the jelly, lifted out of the picture: a feathered oval of it at height h (px). Used wherever the jelly shows up outside Home. */
L.jp = (h, look) => {
  const k = h / 295, w = Math.round(h * 245 / 295);
  const f = L.look(look || S.wear)[3];
  return 'width:' + w + 'px;height:' + h + 'px;background-size:' + (L.IW * k).toFixed(1) + 'px ' + (L.IH * k).toFixed(1) + 'px;background-position:' + (w / 2 - 225 * k).toFixed(1) + 'px ' + (h / 2 - 815 * k).toFixed(1) + 'px;filter:' + (f === 'none' ? 'none' : f);
};
L.jelly = (h, extra) => '<div class="pic jp ' + (extra || '') + '" style="' + L.jp(h) + '" role="img" aria-label="Your jelly"></div>';

/* ---------- drawn icons, no emoji anywhere ---------- */
const I = {
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  drop: '<path d="M12 3.5c3.5 4.2 6 7.4 6 10.4a6 6 0 0 1-12 0c0-3 2.5-6.2 6-10.4z"/>',
  play: '<path d="M8.5 6.5v11l9-5.5z" fill="currentColor"/>',
  bag: '<path d="M5.5 8.5h13l-1 11h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  light: '<path d="M12 2.5c.6 5 2.5 6.9 7.5 9.5-5 2.6-6.9 4.5-7.5 9.5-.6-5-2.5-6.9-7.5-9.5 5-2.6 6.9-4.5 7.5-9.5z" fill="#e7c66f" stroke="#fff3c8" stroke-width=".8"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2" stroke="#e7c66f"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z" stroke="#e7c66f"/>',
  back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  apps: '<circle cx="7" cy="7" r="2.1"/><circle cx="17" cy="7" r="2.1"/><circle cx="7" cy="17" r="2.1"/><circle cx="17" cy="17" r="2.1"/>',
  jelly: '<path d="M5.5 12.5a6.5 6 0 0 1 13 0c0 1.2-1.2 1.8-2.6 1.8H8.1c-1.4 0-2.6-.6-2.6-1.8z"/><path d="M8.5 14.5c0 2-.8 3.2-.8 4.5M12 14.5v5M15.5 14.5c0 2 .8 3.2.8 4.5"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  camera: '<path d="M4 8.5h3l1.5-2h7L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  pot: '<path d="M5 10.5h14v5.5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M3.5 10.5h17M9 7c0-1 1-1.2 1-2.4M13.5 7c0-1 1-1.2 1-2.4"/>',
  dumbbell: '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19c3-4 6-6.5 9-8"/>',
  pulse: '<path d="M3 12h4l2-5 4 10 2.5-5H21"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.3"/>',
  video: '<rect x="3.5" y="6.5" width="12" height="11" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
  chat: '<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4 3.5V16.5h-.5a2 2 0 0 1-2-2z"/><path d="M12 7.5v4.5M9.8 9.8h4.4"/>',
  blossom: '<circle cx="12" cy="12" r="2.1"/><circle cx="12" cy="6.3" r="2.5"/><circle cx="17.4" cy="10.2" r="2.5"/><circle cx="15.4" cy="16.6" r="2.5"/><circle cx="8.6" cy="16.6" r="2.5"/><circle cx="6.6" cy="10.2" r="2.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M8 5.5L3.5 10 8 14.5"/><path d="M4 10h9.5a5.5 5.5 0 0 1 0 11H10"/>',
  chev: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  out: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V9a1.5 1.5 0 0 1 1.5-1.5H10"/>',
  scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7.5 12h9"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>',
  gallery: '<rect x="7" y="4.5" width="13" height="13" rx="2.5"/><path d="M4 8v10a2 2 0 0 0 2 2h10"/>',
  barcode: '<path d="M5 6v12M8.5 6v12M11 6v12M14.5 6v12M17 6v12M19.5 6v12"/>',
  text: '<path d="M5 7h14M12 7v11M9 18h6"/>',
  mic: '<rect x="9.5" y="3.5" width="5" height="10" rx="2.5"/><path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5"/>',
  spark: '<path d="M12 3.5c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7z"/>',
  book: '<path d="M5 5.5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2z"/><path d="M5 18.5V5.5M9.5 8h6"/>',
  rings: '<circle cx="9" cy="9" r="4.5"/><circle cx="15" cy="9" r="4.5"/><circle cx="12" cy="14.5" r="4.5"/>',
  bars: '<path d="M5 19V9M10 19V5M15 19v-7M20 19V8"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6.5H5v1.5a3 3 0 0 0 3 3M16 6.5h3v1.5a3 3 0 0 1-3 3M12 13.5V17M8.5 19.5h7"/>',
  tree: '<circle cx="12" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="18.5" r="2"/><path d="M12 7.5v4M12 11.5H6v5M12 11.5h6v5"/>',
  cart: '<path d="M3.5 5h2.5l2 10.5h9.5l2-7.5H7"/><circle cx="10" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  fridge: '<rect x="6.5" y="3.5" width="11" height="17" rx="2.5"/><path d="M6.5 10.5h11M9.5 7v1.5M9.5 13v3"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5"/>',
  mirror: '<ellipse cx="12" cy="10" rx="5.5" ry="6.5"/><path d="M12 16.5V20.5M8.5 20.5h7"/>',
  walk: '<circle cx="13.5" cy="4.8" r="1.8"/><path d="M12 8.5l-2.5 4 3 2 1 5.5M12 8.5l3 3.5 3 .5M9.5 12.5L7 17"/>',
  heart: '<path d="M12 19.5C5.5 15 3.5 11.5 3.5 8.8A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 8.5 1.6c0 2.7-2 6.2-8.5 10.7z"/>',
  hand: '<path d="M7 12V6.5a1.4 1.4 0 0 1 2.8 0V11M9.8 11V4.8a1.4 1.4 0 0 1 2.8 0V11M12.6 11V5.8a1.4 1.4 0 0 1 2.8 0V12M15.4 12v-1.3a1.4 1.4 0 0 1 2.8 0V15a6 6 0 0 1-6 6h-.7a5 5 0 0 1-4.2-2.3L4.5 15"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>',
  pen: '<path d="M5 19l1-4 9.5-9.5a2 2 0 0 1 2.8 2.8L8.8 17.8z"/>',
  film: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M8 5v14M16 5v14M4 9.5h4M16 9.5h4M4 14.5h4M16 14.5h4"/>',
  stack: '<path d="M12 4.5l8 4-8 4-8-4z"/><path d="M4 12.5l8 4 8-4M4 16.5l8 4 8-4"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/>',
  file: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5"/>',
  feed: '<rect x="4" y="4.5" width="16" height="6" rx="2"/><rect x="4" y="13.5" width="16" height="6" rx="2"/>',
  path: '<path d="M5 19c4 0 3-7 7-7s3-7 7-7"/><circle cx="5" cy="19" r="1.2"/><circle cx="19" cy="5" r="1.2"/>',
  tag: '<path d="M4 12V5.5A1.5 1.5 0 0 1 5.5 4H12l8 8-8 8z"/><circle cx="8.5" cy="8.5" r="1.2"/>',
  star: '<path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8L9.6 9z"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
};
L.IC = I;
L.ic = (n, c) => '<svg class="ic' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || I.spark) + '</svg>';

/* ---------- the places of the new world: every app and where it comes from ----------
   kind native = rebuilt in the new world, live = the working app inside the world's frame.
   words are Emmanuel's own taglines and feature names. */
L.APPS = [
  { id: 'companion', name: 'Companion', tag: 'Your jelly, and what it knows about your body', place: 'Your jelly and your body', ic: 'jelly', h: '#7ef6ff', kind: 'native',
    feat: [['Metabolic lessons', 'book'], ['Reacts to every meal', 'jelly']] },
  { id: 'gap', name: 'Gap', tag: 'Time between meals, made visible', ic: 'clock', h: '#7ef6ff', kind: 'native',
    feat: [['Meal-gap clock', 'clock'], ['Blood-sugar phases', 'pulse'], ['History', 'bars'], ['Light', 'light']] },
  { id: 'water', name: 'Water', tag: 'Drink, log, level up', ic: 'drop', h: '#6fc8ff', kind: 'native',
    feat: [['Glass logging', 'drop'], ['Daily goal', 'check'], ['History', 'bars']] },
  { id: 'sleep', name: 'Sleep', tag: 'Hear your night', ic: 'moon', h: '#a9c4ff', kind: 'native',
    feat: [['Night mode', 'moon'], ['Sound clips', 'mic'], ['AI review', 'spark'], ['Rewards', 'light']], liveFeat: ['Sound clips', 'AI review'] },
  { id: 'camera', name: 'Spike Camera', short: 'Camera', tag: 'See a spike before you eat', ic: 'camera', h: '#ffd98a', kind: 'native',
    feat: [['Live Scan', 'scan'], ['Photo', 'photo'], ['Gallery', 'gallery'], ['Barcode', 'barcode'], ['Food name', 'text']], liveFeat: ['Live Scan', 'Photo', 'Gallery', 'Barcode'] },
  { id: 'kitchen', name: 'Kitchen Hub', short: 'Kitchen', tag: 'Your kitchen as a game', ic: 'pot', h: '#ffb98a', kind: 'live',
    feat: [['Supermarket', 'cart'], ['Fridge & pantry', 'fridge'], ['Shopping list', 'cart'], ['Food costs', 'coin']] },
  { id: 'move', name: 'Workout Lab', short: 'Workout', tag: 'Workouts for every body', ic: 'dumbbell', h: '#9ff0b8', kind: 'live',
    feat: [['Mirror mode', 'mirror'], ['Seniors', 'sun'], ['Adaptive', 'hand'], ['Advanced', 'dumbbell'], ['Steps', 'walk']] },
  { id: 'pmos', name: 'PMOS Tracker', short: 'PMOS', tag: 'Built for women’s hormones', ic: 'blossom', h: '#ffb3c8', kind: 'native',
    feat: [['Cycle tracking', 'blossom'], ['Symptom log', 'pen'], ['Hormone-friendly meals', 'leaf']], liveFeat: ['Hormone-friendly meals'] },
  { id: 'behealthy', name: 'BeHealthy', tag: 'Real meals, real people', ic: 'leaf', h: '#9ff0b8', kind: 'live',
    feat: [['Community chat', 'chat'], ['Food analysis', 'search']] },
  { id: 'fhp', name: 'FHP', tag: 'Your full health story', ic: 'pulse', h: '#ff9fb0', kind: 'live',
    feat: [['Feed', 'feed'], ['Health Journey', 'path']] },
  { id: 'mystore', name: 'My Store', tag: 'Games with your circle', ic: 'ball', h: '#ffd98a', kind: 'live',
    feat: [['Billiards', 'ball'], ['Ranking', 'trophy'], ['Family Tree', 'tree']] },
  { id: 'studio', name: 'Creator Studio', short: 'Studio', tag: 'Viral videos into your next post', place: 'Videos into your next post', ic: 'video', h: '#e7c66f', kind: 'live',
    feat: [['Spoken', 'mic'], ['B-roll', 'film'], ['Swipe File', 'stack'], ['My Style', 'user'], ['Agent File', 'file']] },
  { id: 'dac', name: 'DAC', tag: 'Deep Analyst Chat. Ask anything about your food', place: 'Deep Analyst Chat', ic: 'chat', h: '#c9d6e2', kind: 'live',
    feat: [['Ask anything about your food', 'chat']] },
  { id: 'play', name: 'Stream run', short: 'Play', tag: 'Fly down the stream with your jelly', ic: 'play', h: '#7ef6ff', kind: 'native', feat: [] },
  { id: 'shop', name: 'Shop', tag: 'Make the jelly and its world yours', ic: 'bag', h: '#e7c66f', kind: 'native', feat: [] }
];
L.app = id => L.APPS.find(a => a.id === id);

/* where the live apps come from: next to this page on our own sites, otherwise out to the web */
L.canFrame = (() => { try { return /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|(www\.)?lowispike\.com|therealetm\.github\.io)$/.test(location.hostname); } catch (e) { return false; } })();
L.liveUrl = id => (L.canFrame ? '../' : 'https://lowispike.com/') + id + '/';
L.webUrl = id => 'https://lowispike.com/' + id;
})();
