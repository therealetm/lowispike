/* water-door.js (4 Dec 2026, Emmanuel: "some people are missing our water tracker ... bring the water tracking back. And then we can
   make the water tracking also its own app interface"; redesign same day: "it looks bad", built only from the shared design system).
   The Water screen as the whole app when LOWiSPIKE is opened as the Water door (?door=water, short link water/).
   Look: lowi-design.css / lowi-design.js only (.ld-* components, --ld-* tokens, data-ld-door="water" accent). The one
   door-specific piece is the glass picture, drawn with design tokens only.
   No new store and no new records: it reads today's glasses from the same place the Water bubble does (lowi_fast_v1, f.water[day])
   and logs through the same calls (LowiSpirit.water('sips'|'cup'|'bottle'), undo = LowiHomeBloomsV2.undoWater), so XP, sync and the
   world's Water bubble stay one story. Bottle size: LowiSpiritCore (the same size the Water bloom's long press on Bottle steps). */
(function (root) {
  'use strict';
  /* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore. Nobody does that, and people can abuse it."): the Water
     page is closed. open() does nothing and says false, so no door, link or old button can show it; the link water/ and
     ?door=water open the plain app (index.html head script, water/index.html). What a person logged before stays stored,
     untouched. With the switch off the page works as before (its tests run that way). */
  var WATER_OFF = true;
  var D = root.document, el = null, wantOpen = false, loading = false, histOn = false;   /* 13 Dec 2026, fifth pass: the last 7 days wait behind one History row, as in Fasting */
  var HIST = { en: 'History', de: 'Verlauf', es: 'Historial' };
  var GOAL = 6, ML = 250;
  function lang() { try { var l = (D.documentElement.lang || navigator.language || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } }
  var L = lang(), de = L === 'de';
  var ALL = {
    en: { title: 'Water', of: 'of 6 glasses today', toGo: '{n} to go', done: 'Goal reached', log: 'Log a drink', sips: '10 sips', glass: 'A glass', bottle: 'A bottle', sipsS: 'about ½ glass', glassS: '250 ml',
      size: 'Bottle size', sizeS: 'Tap to change', undo: 'Undo last', undoS: 'Takes back your last entry', week: 'Last 7 days', avg: 'a day on average', hit: 'days at 6 glasses', none: 'Nothing logged yet today.', hold: 'Rough is fine: a glass is about 250 ml, 10 sips about half a glass.' },
    de: { title: 'Wasser', of: 'von 6 Gläsern heute', toGo: 'noch {n}', done: 'Ziel erreicht', log: 'Getränk eintragen', sips: '10 Schlucke', glass: 'Ein Glas', bottle: 'Eine Flasche', sipsS: 'etwa ½ Glas', glassS: '250 ml',
      size: 'Flaschengröße', sizeS: 'Tippen zum Ändern', undo: 'Letztes zurück', undoS: 'Nimmt deinen letzten Eintrag zurück', week: 'Letzte 7 Tage', avg: 'pro Tag im Schnitt', hit: 'Tage mit 6 Gläsern', none: 'Heute noch nichts eingetragen.', hold: 'Ungefähr reicht: ein Glas etwa 250 ml, 10 Schlucke etwa ein halbes Glas.' },
    es: { title: 'Agua', of: 'de 6 vasos hoy', toGo: 'faltan {n}', done: 'Meta cumplida', log: 'Anotar bebida', sips: '10 sorbos', glass: 'Un vaso', bottle: 'Una botella', sipsS: 'medio vaso', glassS: '250 ml',
      size: 'Tamaño de botella', sizeS: 'Toca para cambiar', undo: 'Deshacer', undoS: 'Quita tu última entrada', week: 'Últimos 7 días', avg: 'al día de media', hit: 'días con 6 vasos', none: 'Nada registrado hoy.', hold: 'Aproximado vale: un vaso unos 250 ml, 10 sorbos medio vaso.' }
  }, T = ALL[L];
  /* 9 Dec 2026 (bug sweep: the page stayed in English for German and Spanish): the language is read again on every open, like
     sleep-door.js, because this file can load before the page has its language */
  function relang() { var l = lang(); if (l === L) return; L = l; de = L === 'de'; T = ALL[L]; api._strings = T; if (el) { el.remove(); el = null; } }
  function esc(s) { var X = root.LowiDesign; if (X && X.esc) return X.esc(s); return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(n, c) { var X = root.LowiDesign; return X && X.icon ? X.icon(n, c) : ''; }
  function dayKey(t) { var d = new Date(t == null ? Date.now() : t), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function store() { try { var o = JSON.parse(root.localStorage.getItem('lowi_fast_v1') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function cups(day) { var w = store().water || {}; var n = +w[day]; return n > 0 ? Math.round(n * 4) / 4 : 0; }
  function fmt(n) { var K = root.LowiSpiritCore; if (K && typeof K.waterFmt === 'function') return K.waterFmt(n); return String(Math.round(n * 4) / 4); }
  function bottle() { var K = root.LowiSpiritCore; try { if (K && K.bottleMl && K.bottleLitres) return K.bottleLitres(K.bottleMl(), L); } catch (e) { } return ''; }
  function litres(n) { var t = String(Math.round(n * ML / 100) / 10); return (de || L === 'es' ? t.replace('.', ',') : t) + '\u00a0l'; }

  /* the three drinks, drawn in the design system's icon style (24 grid, 1.8 stroke, round caps, currentColor) */
  var SVG = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var DRINK = {
    sips: '<svg ' + SVG + '><path d="M8 9.5c1.6 2 2.7 3.5 2.7 5a2.7 2.7 0 0 1-5.4 0c0-1.5 1.1-3 2.7-5z"/><path d="M16 4c1.6 2 2.7 3.5 2.7 5a2.7 2.7 0 0 1-5.4 0c0-1.5 1.1-3 2.7-5z"/><path d="M16 15.5c1 1.3 1.7 2.2 1.7 3.1a1.7 1.7 0 0 1-3.4 0c0-.9.7-1.8 1.7-3.1z"/></svg>',
    cup: '<svg ' + SVG + '><path d="M5.5 4h13l-1.6 15.2a2 2 0 0 1-2 1.8H9.1a2 2 0 0 1-2-1.8z"/><path d="M6.6 10.5h10.8"/></svg>',
    bottle: '<svg ' + SVG + '><path d="M10 2.8h4M10.5 2.8v3.1L8.2 9a2 2 0 0 0-.4 1.2V19a2.2 2.2 0 0 0 2.2 2.2h4a2.2 2.2 0 0 0 2.2-2.2v-8.8a2 2 0 0 0-.4-1.2l-2.3-3.1V2.8"/><path d="M7.8 13h8.4"/></svg>'
  };

  /* door-specific: the glass picture (tokens only) */
  var CSS = '#watDoor .wd-hero{display:flex;align-items:center;gap:var(--ld-s5)}' +
    '#watDoor .wd-glass{position:relative;flex:none;width:92px;height:124px}' +
    '#watDoor .wd-glass svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
    '#watDoor .wd-glass .wd-wall{fill:var(--ld-glass-flat);stroke:var(--ld-rim-strong);stroke-width:2}' +
    '#watDoor .wd-glass .wd-shine{fill:none;stroke:rgba(255,255,255,.28);stroke-width:2.4;stroke-linecap:round}' +
    '#watDoor .wd-hero-tx{flex:1 1 auto;min-width:0}' +
    '#watDoor .wd-hero-tx .ld-sub{margin:var(--ld-s1) 0 var(--ld-s3)}' +
    '#watDoor .wd-hero-tx .ld-cap{display:block;margin-top:var(--ld-s2)}' +
    '#watDoor .wd-hero.is-done .ld-cap{color:var(--ld-accent);font-weight:var(--ld-w-semi)}' +
    '#watDoor .ld-choices{margin-bottom:var(--ld-s2)}' +
    '#watDoor .ld-list{margin-top:var(--ld-s3)}' +
    '#watDoor .ld-row[disabled]{opacity:.45;pointer-events:none}' +
    '#watDoor .ld-stats{margin-top:var(--ld-s2)}';

  function glass(pct) {
    var y = 116 - Math.round(pct / 100 * 104);
    return '<div class="wd-glass" aria-hidden="true"><svg viewBox="0 0 92 124"><defs>' +
      '<clipPath id="wdClip"><path d="M10 6h72l-7.4 106a8 8 0 0 1-8 7.4H25.4a8 8 0 0 1-8-7.4z"/></clipPath>' +
      '<linearGradient id="wdWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ld-accent)"/><stop offset="1" stop-color="var(--ld-accent-2)"/></linearGradient></defs>' +
      '<path class="wd-wall" d="M10 6h72l-7.4 106a8 8 0 0 1-8 7.4H25.4a8 8 0 0 1-8-7.4z"/>' +
      '<g clip-path="url(#wdClip)"><rect x="0" y="' + y + '" width="92" height="130" fill="url(#wdWater)" opacity=".92"/>' +
      (pct > 0 ? '<rect x="0" y="' + y + '" width="92" height="3" fill="rgba(255,255,255,.35)"/>' : '') + '</g>' +
      '<path class="wd-shine" d="M20 16l5.4 82"/></svg></div>';
  }

  function ensureDesign(cb) {
    if (root.LowiDesign && D.querySelector('link[href*="lowi-design.css"]')) return cb();
    var v = ''; try { var s = D.querySelector('script[src*="water-door.js"]'); var m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src')); v = m ? '?v=' + m[1] : ''; } catch (e) { }
    if (!D.querySelector('link[href*="lowi-design.css"]')) { var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css' + v; D.head.appendChild(l); }
    if (root.LowiDesign) return cb();
    if (loading) return; loading = true;
    var j = D.querySelector('script[src*="lowi-design.js"]');
    if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js' + v; D.head.appendChild(j); }
    j.addEventListener('load', function () { loading = false; cb(); });
  }

  function mount() {
    if (el) return el;
    if (!D.getElementById('watDoorCss')) { var s = D.createElement('style'); s.id = 'watDoorCss'; s.textContent = CSS; D.head.appendChild(s); }
    var sh = root.LowiDesign.shell({ door: 'water', title: T.title, back: false, id: 'watDoor' });
    el = sh.root; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'main');
    el._col = sh.col;
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    return el;
  }
  function paint() {
    if (!el) return;
    var today = dayKey(), n = cups(today), pct = Math.min(100, n / GOAL * 100), done = n >= GOAL;
    var days = []; for (var i = 6; i >= 0; i--) { var t = Date.now() - i * 864e5; days.push({ k: dayKey(t), d: new Date(t), c: 0 }); }
    days.forEach(function (x) { x.c = cups(x.k); });
    var max = Math.max(GOAL, Math.max.apply(null, days.map(function (x) { return x.c; })));
    var sum = days.reduce(function (a, x) { return a + x.c; }, 0), hit = days.filter(function (x) { return x.c >= GOAL; }).length;
    var lit = bottle(), loc = de ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB';
    var cap = done ? T.done : T.toGo.replace('{n}', fmt(GOAL - n));
    el._col.innerHTML =
      '<section class="ld-card ld-card--hero ld-card--rim wd-hero' + (done ? ' is-done' : '') + '">' + glass(pct) +
      '<div class="wd-hero-tx"><div class="ld-num">' + esc(fmt(n)) + '</div><p class="ld-sub">' + esc(T.of) + '</p>' +
      '<div class="ld-progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + GOAL + '" aria-valuenow="' + n + '"><i style="--ld-p:' + pct + '%"></i></div>' +
      '<span class="ld-cap">' + esc((n > 0 ? '≈ ' + litres(n) + ' · ' : '') + cap) + '</span></div></section>' +
      '<p class="ld-label">' + esc(T.log) + '</p>' +
      '<div class="ld-choices">' +
      '<button type="button" class="ld-choice" data-wd="sips">' + DRINK.sips + esc(T.sips) + '<small>' + esc(T.sipsS) + '</small></button>' +
      '<button type="button" class="ld-choice" data-wd="cup">' + DRINK.cup + esc(T.glass) + '<small>' + esc(T.glassS) + '</small></button>' +
      '<button type="button" class="ld-choice" data-wd="bottle">' + DRINK.bottle + esc(T.bottle) + (lit ? '<small>' + esc(lit) + '</small>' : '') + '</button></div>' +
      '<div class="ld-list">' +
      '<button type="button" class="ld-row" data-wd="size"><span class="ld-row-ico">' + DRINK.bottle + '</span><span class="ld-row-tx"><b>' + esc(T.size) + '</b><small>' + esc(T.sizeS) + '</small></span>' +
      (lit ? '<span class="ld-row-end">' + esc(lit) + '</span>' : '') + ico('chev', 'ld-chev') + '</button>' +
      '<button type="button" class="ld-row" data-wd="undo"' + (n > 0 ? '' : ' disabled') + '><span class="ld-row-ico">' + ico('undo') + '</span><span class="ld-row-tx"><b>' + esc(T.undo) + '</b><small>' + esc(n > 0 ? T.undoS : T.none) + '</small></span></button>' +
      '</div>' +
      '<div class="ld-list" style="margin-top:var(--ld-s3)"><button type="button" class="ld-row wd-histbtn" data-wd="hist" aria-expanded="' + histOn + '"><span class="ld-row-ico">' + ico('undo') + '</span><span class="ld-row-tx"><b>' + esc(HIST[L] || HIST.en) + '</b><small>' + esc(T.week) + '</small></span>' + ico('chev', 'ld-chev') + '</button></div>' +
      (!histOn ? '' : '<p class="ld-label">' + esc(T.week) + '</p>' +
      '<div class="ld-bars">' + days.map(function (x, i) {
        return '<div class="ld-bar' + (i === 6 ? ' is-today' : '') + '"><span>' + esc(fmt(x.c)) + '</span><i style="--ld-p:' + Math.round(x.c / max * 100) + '%' + (x.c >= GOAL ? '' : ';opacity:.55') + '"></i>' +
          esc(x.d.toLocaleDateString(loc, { weekday: 'short' }).replace('.', '')) + '</div>';
      }).join('') + '</div>' +
      '<div class="ld-stats"><div class="ld-stat"><b>' + esc(fmt(sum / 7)) + '</b><small>' + esc(T.avg) + '</small></div>' +
      '<div class="ld-stat"><b>' + hit + '/7</b><small>' + esc(T.hit) + '</small></div></div>') +
      '<p class="ld-note">' + esc(T.hold) + '</p>';
  }
  function log(kind) {
    var S = root.LowiSpirit, V = root.LowiVitalsBridge;
    try {
      if (S && typeof S.water === 'function') S.water(kind);
      else if (V && typeof V.water === 'function') V.water('wd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), kind);
      else return false;
    } catch (e) { return false; }
    return true;
  }
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-wd]') : null;
    if (!b || b.disabled) return;
    var k = b.getAttribute('data-wd');
    if (k === 'sips' || k === 'cup' || k === 'bottle') log(k);
    else if (k === 'undo') { try { var B = root.LowiHomeBloomsV2; if (B && typeof B.undoWater === 'function') B.undoWater(); } catch (er) { } }
    else if (k === 'hist') histOn = !histOn;
    else if (k === 'size') { var K = root.LowiSpiritCore; try { if (K && K.nextBottleMl && K.setBottleMl) K.setBottleMl(K.nextBottleMl(K.bottleMl())); } catch (er) { } }
    setTimeout(paint, 60);
  }
  function onData() { if (el) paint(); }
  if (root.addEventListener) ['lowi:water', 'lowi:state', 'storage'].forEach(function (n) { root.addEventListener(n, onData); });
  function open() { if (WATER_OFF) return false; relang(); wantOpen = true; if (el) { paint(); return true; } ensureDesign(function () { if (!wantOpen || el || !root.LowiDesign) return; mount(); paint(); }); return true; }
  function close() { wantOpen = false; if (el) { el.remove(); el = null; } return true; }
  var api = { WATER_OFF: WATER_OFF, open: open, close: close, isOpen: function () { return !!el || (wantOpen && loading); }, _cups: cups, _strings: T, _lang: function () { return L; } };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiWaterDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
