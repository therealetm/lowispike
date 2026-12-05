/* home-doors.js (4 Dec 2026, Emmanuel: "tapping a bubble opens that bubble's NEW full-screen interface, the same one its door shows
   ... nuke all shortcut sub-bubbles and long-press menus: one tap, straight in. There needs to be a way back to Home.")
   On Home, one tap on a bubble goes straight to that bubble's door page (same site, same sign-in: the doors share the account and
   storage). The door then shows a Home button (home-back.js) because we came from Home. Loaded early, so it sees the tap before
   the old bloom / sheet code and stops it there. Inside a door (LowiDoor) it does nothing. */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.LowiDoor) return;
  var MAP = { fuel: 'kitchen/', settings: 'behealthy/', water: 'water/', move: 'move/', scan: 'camera/', joy: 'studio/', sleep: 'sleep/', gap: 'gap/' };
  var KEY = 'lowi.fromHome';
  function bubble(e) {
    var t = e.target, b = t && t.closest && t.closest('[data-orbit]');
    if (!b) return null;
    var k = b.getAttribute('data-orbit');
    return MAP[k] ? k : null;
  }
  var going = false;
  function go(e) {
    var k = bubble(e); if (!k) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (going || W.LowiDoor) return;
    /* 4 Dec 2026 (Emmanuel: "they're all slow ... only Creator opens instantly"): open the door inside the world that is already
       running (door-live.js), no page load. Studio is its own small page and still opens as a page. */
    var L = W.LowiDoorLive, id = MAP[k].replace('/', '');
    if (L && L.can && L.can(id)) {
      try { if (W.navigator.vibrate) W.navigator.vibrate(8); } catch (er) { }
      if (L.enter(id)) return;
    }
    going = true;
    if (k === 'joy') { try { W.LowiMistySnap.svgNow(); } catch (er) { } }
    try { W.sessionStorage.setItem(KEY, '1'); } catch (er) { }
    try { if (W.navigator.vibrate) W.navigator.vibrate(8); } catch (er) { }
    try { W.sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (er) { }   /* the door opens with no launch scene (index.html lwBootJs) */
    W.location.href = MAP[k];
  }
  /* the tap itself opens the door; the press never starts a hold, a squish or a sub-bubble */
  W.addEventListener('click', go, true);
  W.addEventListener('contextmenu', function (e) { if (bubble(e)) e.preventDefault(); }, true);
  W.addEventListener('pageshow', function () { going = false; });
  W.LowiHomeDoors = { map: MAP, KEY: KEY };
})();

/* Misty snapshot for the Studio (5 Dec 2026, Emmanuel: "everyone sees their companion as if they're talking to their companion
   inside of the bubble, like the home page. In fact, the background could still be a blurred version of the home page.")
   The Studio is its own small page, so it cannot draw Home's world. While Home is showing, this keeps in localStorage
   (lowispike.mistysnap.v1): Misty's own drawing exactly as Home paints her (#spBubble svg.tmg-plant), with the styles that
   make her look and move baked in (her idle loops: blink, breathe, sway ...) plus those @keyframes, and a tiny picture of the
   world behind her. studio/knowledge.js shows both on the Misty call screen. Read-only on Home: nothing here changes Home. */
(function () {
  'use strict';
  var W = window, D = document;
  var SNAP = 'lowispike.mistysnap.v1';
  var PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray',
    'opacity', 'display', 'visibility', 'transform', 'transform-origin', 'transform-box', 'filter', 'mix-blend-mode', 'stop-color', 'stop-opacity',
    'animation-name', 'animation-duration', 'animation-timing-function', 'animation-delay', 'animation-iteration-count', 'animation-direction',
    'animation-fill-mode', 'translate', 'scale', 'rotate'];
  var SKIP = { 'animation-name': 'none', 'transform': 'none', 'filter': 'none', 'mix-blend-mode': 'normal', 'opacity': '1', 'visibility': 'visible',
    'translate': 'none', 'scale': 'none', 'rotate': 'none', 'display': 'inline' };
  var last = { sv: null, key: '', at: 0 }, bgAt = 0;
  function read() { try { var o = JSON.parse(W.localStorage.getItem(SNAP) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function save(o) { try { W.localStorage.setItem(SNAP, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function homeOn() { var t = D.getElementById('tab-home'); return !!(t && t.classList.contains('active')) && !D.hidden && !W.LowiDoor; }
  function keyframes(names) {
    var out = [], want = {};
    names.forEach(function (n) { want[n] = 1; });
    [].forEach.call(D.styleSheets, function (ss) {
      var rules; try { rules = ss.cssRules; } catch (e) { return; }
      [].forEach.call(rules || [], function walk(r) {
        if (r.type === 7 && want[r.name]) { out.push(r.cssText); delete want[r.name]; }
        else if (r.cssRules && r.type !== 7) [].forEach.call(r.cssRules, walk);
      });
    });
    return out.join('');
  }
  /* her drawing with the computed look of every part written onto it, so it needs none of Home's style sheets */
  function svgNow() {
    var b = D.getElementById('spBubble'), sv = b && b.querySelector('svg.tmg-plant');
    if (!sv || !sv.getBoundingClientRect().width) return false;
    var key = (sv.getAttribute('class') || '') + ':' + sv.getAttribute('data-cf-st') + ':' + sv.childElementCount + ':' + sv.innerHTML.length;
    if (last.sv === sv && last.key === key && Date.now() - last.at < 600000) return true;
    var copy = sv.cloneNode(true), src = [sv].concat([].slice.call(sv.querySelectorAll('*'))), dst = [copy].concat([].slice.call(copy.querySelectorAll('*'))), anim = {};
    for (var i = 0; i < src.length; i++) {
      var cs = W.getComputedStyle(src[i]), css = '';
      if (cs.display === 'none') { css = 'display:none'; }
      else PROPS.forEach(function (p) {
        var v = cs.getPropertyValue(p); if (!v || SKIP[p] === v) return;
        if (/^animation-/.test(p) && cs.getPropertyValue('animation-name') === 'none') return;
        if (p === 'animation-name') v.split(',').forEach(function (n) { n = n.trim(); if (n && n !== 'none') anim[n] = 1; });
        css += p + ':' + v + ';';
      });
      dst[i].removeAttribute('class'); dst[i].setAttribute('style', css);
    }
    copy.removeAttribute('id'); copy.setAttribute('class', 'ms-art'); copy.setAttribute('aria-hidden', 'true');
    ['animation-name', 'transform', 'translate', 'scale', 'filter'].forEach(function (p) { copy.style.removeProperty(p); });
    var o = read(); o.svg = copy.outerHTML; o.kf = keyframes(Object.keys(anim)); o.at = Date.now();
    if (!save(o)) return false;
    last = { sv: sv, key: key, at: Date.now() };
    return true;
  }
  /* the world behind her: a tiny picture of Home's 3D canvas, taken right after the world drew a frame (a microtask queued in its
     own frame hook runs after renderer.render in the same frame, before the picture is cleared), so no extra drawing at all */
  function bgNow() {
    var Wd = W.LowiWorld3D, off = null, done = false;
    if (!Wd || typeof Wd.onFrame !== 'function') return;
    var stop = function () { try { if (off) (off.off || off)(); } catch (e) { } };
    var fn = function () {
      if (done) return; done = true;
      (W.queueMicrotask || function (f) { Promise.resolve().then(f); })(function () {
        stop();
        try {
          var cv = D.querySelector('canvas');
          if (!cv || !cv.width) return;
          var w = 96, h = Math.round(w * cv.height / cv.width), c = D.createElement('canvas'); c.width = w; c.height = h;
          var x = c.getContext('2d'); x.drawImage(cv, 0, 0, w, h);
          var px = x.getImageData(0, 0, w, h).data, lit = 0;
          for (var i = 0; i < px.length; i += 64) lit += px[i] + px[i + 1] + px[i + 2];
          if (lit < 40) return;   /* a cleared (black) frame is no picture of Home */
          var o = read(); o.bg = c.toDataURL('image/jpeg', 0.6); o.bgAt = Date.now(); save(o); bgAt = Date.now();
        } catch (e) { }
      });
    };
    try { off = Wd.onFrame(fn); } catch (e) { }
    setTimeout(function () { if (!done) { done = true; stop(); } }, 4000);
  }
  function tick() {
    if (!homeOn()) return;
    try { svgNow(); } catch (e) { }
    if (Date.now() - bgAt > 90000) bgNow();
  }
  W.addEventListener('load', function () { setTimeout(tick, 5000); setInterval(tick, 30000); });
  W.LowiMistySnap = { read: read, svgNow: svgNow, bgNow: bgNow, KEY: SNAP };
})();
