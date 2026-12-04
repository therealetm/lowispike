/* water-door.js (4 Dec 2026, Emmanuel: "some people are missing our water tracker ... bring the water tracking back. And then we can
   make the water tracking also its own app interface").
   The Water screen as the whole app when LOWiSPIKE is opened as the Water door (?door=water, short link water/).
   No new store and no new records: it reads today's glasses from the same place the Water bubble does (lowi_fast_v1, f.water[day])
   and logs through the same calls (LowiSpirit.water('sips'|'cup'|'bottle'), undo = LowiHomeBloomsV2.undoWater), so XP, sync and the
   world's Water bubble stay one story. Bottle size: LowiSpiritCore (the same size the Water bloom's long press on Bottle steps). */
(function (root) {
  'use strict';
  var D = root.document, el = null;
  var GOAL = 6;
  function lang() { try { var l = (D.documentElement.lang || navigator.language || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } }
  var L = lang(), de = L === 'de';
  var T = {
    en: { title: 'Water', sub: 'Tap what you just drank. Rough is fine.', of: 'of 6 glasses today', sips: '10 sips', glass: 'A glass', bottle: 'A bottle', size: 'Bottle size', undo: 'Undo last', week: 'Last 7 days', none: 'Nothing logged yet today.', hold: 'about 250 ml a glass, 10 sips about half a glass' },
    de: { title: 'Wasser', sub: 'Tipp, was du gerade getrunken hast. Ungefähr reicht.', of: 'von 6 Gläsern heute', sips: '10 Schlucke', glass: 'Ein Glas', bottle: 'Eine Flasche', size: 'Flaschengröße', undo: 'Letztes zurück', week: 'Letzte 7 Tage', none: 'Heute noch nichts eingetragen.', hold: 'ein Glas etwa 250 ml, 10 Schlucke etwa ein halbes Glas' },
    es: { title: 'Agua', sub: 'Toca lo que acabas de beber. Aproximado vale.', of: 'de 6 vasos hoy', sips: '10 sorbos', glass: 'Un vaso', bottle: 'Una botella', size: 'Tamaño de botella', undo: 'Deshacer', week: 'Últimos 7 días', none: 'Nada registrado hoy.', hold: 'un vaso unos 250 ml, 10 sorbos medio vaso' }
  }[L];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dayKey(t) { var d = new Date(t == null ? Date.now() : t), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function store() { try { var o = JSON.parse(root.localStorage.getItem('lowi_fast_v1') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function cups(day) { var w = store().water || {}; var n = +w[day]; return n > 0 ? Math.round(n * 4) / 4 : 0; }
  function fmt(n) { var K = root.LowiSpiritCore; if (K && typeof K.waterFmt === 'function') return K.waterFmt(n); return String(Math.round(n * 4) / 4); }
  function bottle() { var K = root.LowiSpiritCore; try { if (K && K.bottleMl && K.bottleLitres) return K.bottleLitres(K.bottleMl(), L); } catch (e) { } return ''; }

  var CSS = '#watDoor{position:fixed;inset:0;z-index:2147483000;background:#040a18;color:#e8f0ff;font:16px/1.4 -apple-system,system-ui,sans-serif;overflow:auto;-webkit-overflow-scrolling:touch;' +
    'padding:calc(env(safe-area-inset-top,0px) + 18px) 18px calc(env(safe-area-inset-bottom,0px) + 24px)}' +
    '#watDoor h1{font-size:30px;margin:6px 0 4px}#watDoor p{color:#a8b6d2;margin:6px 0}#watDoor h2{font-size:18px;margin:26px 0 8px;color:#8fc0ff}' +
    '#watDoor .wd-glass{position:relative;width:150px;height:200px;margin:22px auto 8px;border:3px solid #4f8fff;border-top:0;border-radius:0 0 34px 34px;overflow:hidden;background:#07142c}' +
    '#watDoor .wd-fill{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#5fa8ff,#2f6fe0);transition:height .5s ease}' +
    '#watDoor .wd-n{text-align:center;font-size:40px;font-weight:700;margin-top:6px}#watDoor .wd-of{text-align:center;color:#a8b6d2;margin:0 0 6px}' +
    '#watDoor .wd-btns{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0 6px}' +
    '#watDoor .wd-b{border:0;border-radius:18px;padding:18px 6px;background:linear-gradient(135deg,#4f8fff,#2f5fd0);color:#fff;font:inherit;font-weight:700;font-size:16px}' +
    '#watDoor .wd-b small{display:block;font-weight:400;font-size:12px;opacity:.85;margin-top:3px}' +
    '#watDoor .wd-row{display:flex;gap:10px;margin:10px 0}#watDoor .wd-s{flex:1;border:1px solid #2a3c66;background:#0c1730;color:#dfe8fb;border-radius:999px;padding:10px 12px;font:inherit;font-size:14px}' +
    '#watDoor .wd-s[disabled]{opacity:.45}#watDoor .wd-note{font-size:12px;color:#7d8bab;text-align:center}' +
    '#watDoor .wd-week{display:flex;gap:8px;align-items:flex-end;height:110px;padding:10px;border-radius:14px;background:#0c1730}' +
    '#watDoor .wd-d{flex:1;text-align:center;font-size:11px;color:#8a98b8}#watDoor .wd-bar{margin:0 auto 4px;width:70%;border-radius:6px 6px 2px 2px;background:#4f8fff;min-height:3px}';

  function mount() {
    if (el) return el;
    if (!D.getElementById('watDoorCss')) { var s = D.createElement('style'); s.id = 'watDoorCss'; s.textContent = CSS; D.head.appendChild(s); }
    el = D.createElement('div'); el.id = 'watDoor'; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'main');
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    return el;
  }
  function paint() {
    if (!el) return;
    var today = dayKey(), n = cups(today), pct = Math.min(100, n / GOAL * 100);
    var days = []; for (var i = 6; i >= 0; i--) { var t = Date.now() - i * 864e5; days.push({ k: dayKey(t), d: new Date(t) }); }
    var max = Math.max(GOAL, Math.max.apply(null, days.map(function (x) { return cups(x.k); })));
    var lit = bottle();
    el.innerHTML = '<h1>' + esc(T.title) + '</h1><p>' + esc(T.sub) + '</p>' +
      '<div class="wd-glass" aria-hidden="true"><div class="wd-fill" style="height:' + pct + '%"></div></div>' +
      '<div class="wd-n">' + esc(fmt(n)) + '</div><div class="wd-of">' + esc(T.of) + '</div>' +
      '<div class="wd-btns">' +
      '<button type="button" class="wd-b" data-wd="sips">' + esc(T.sips) + '</button>' +
      '<button type="button" class="wd-b" data-wd="cup">' + esc(T.glass) + '</button>' +
      '<button type="button" class="wd-b" data-wd="bottle">' + esc(T.bottle) + (lit ? '<small>' + esc(lit) + '</small>' : '') + '</button></div>' +
      '<p class="wd-note">' + esc(T.hold) + '</p>' +
      '<div class="wd-row"><button type="button" class="wd-s" data-wd="size">' + esc(T.size) + (lit ? ': ' + esc(lit) : '') + '</button>' +
      '<button type="button" class="wd-s" data-wd="undo"' + (n > 0 ? '' : ' disabled') + '>' + esc(T.undo) + '</button></div>' +
      (n > 0 ? '' : '<p class="wd-note">' + esc(T.none) + '</p>') +
      '<h2>' + esc(T.week) + '</h2><div class="wd-week">' + days.map(function (x) {
        var c = cups(x.k), h = Math.round(c / max * 80);
        return '<div class="wd-d"><div class="wd-bar" style="height:' + h + 'px"></div>' + esc(fmt(c)) + '<br>' + esc(x.d.toLocaleDateString(de ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB', { weekday: 'short' })) + '</div>';
      }).join('') + '</div>';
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
    else if (k === 'size') { var K = root.LowiSpiritCore; try { if (K && K.nextBottleMl && K.setBottleMl) K.setBottleMl(K.nextBottleMl(K.bottleMl())); } catch (er) { } }
    setTimeout(paint, 60);
  }
  function onData() { if (el) paint(); }
  if (root.addEventListener) ['lowi:water', 'lowi:state', 'storage'].forEach(function (n) { root.addEventListener(n, onData); });
  function open() { mount(); paint(); return true; }
  function close() { if (el) { el.remove(); el = null; } return true; }
  var api = { open: open, close: close, isOpen: function () { return !!el; }, _cups: cups, _strings: T };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiWaterDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
