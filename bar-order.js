/* bar-order.js (25 Nov 2026, Emmanuel: "I want to be able ... that menu bar, that you can move it, that I can pick what comes first ...
   I already had this somewhere where I can long press and then just move that menu bar to my liking ... do that to every menu bar, or
   secondary menu bar. Long press and then swipe around to pick ... so people can pick their own").
   The same gesture as Community's tabs (community-tab-order.js), for the other tab bars: hold a tab, the bar wiggles and the tab
   lifts, slide it left or right, let go. A plain tap still switches tabs; moving the finger before the hold ends (scrolling)
   cancels. The order is kept per bar in localStorage under lowispike.bar.<name> (lowispike.* keys are backed up to the account, so it
   follows you to other devices) and put back every time the bar is drawn again.
   Only bars listed in BARS take part: each was checked to find its tabs by name (a data attribute), never by position, and to draw
   no highlight that depends on the tab's place. Community (community-tab-order.js) and Cook (cook-tab-order.js) keep their own.

   27 Dec 2026 (Emmanuel: "the menu bar below, I want to be able to move things ... long press on one of the interfaces and then swipe
   to move them to the left, to the right ... Everyone, obviously, should have it. And that should be the case for almost every menu
   bar where it makes sense"), DECISIONS.md "tabs move everywhere":
   - ONE engine. This file no longer drags by itself: it hands every bar to Community's hold-and-drag (LowiCommunityTabs.row), so the
     timing, the lift, the others making room, the haptic tick, the keyboard way (Alt + Left/Right on the focused tab) and the spoken
     place ("Studio, place 2 of 4") are the same everywhere. This file keeps the list of bars, each bar's saved order and the look.
   - Three more bars: the app's bottom bar (dock), the widget room's bar of rooms (rooms) and the Creator Studio's top bar
     (studio-top; the Studio page loads community-tab-order.js and this file, nothing is copied).
   - Nothing opens differently because of an order: the app still starts where it started, the rooms on the room you left, the Studio
     on the tab it opened on. Only the places in the bar change.
   - A bar with `ids` knows its usual order: a saved order equal to it is not kept, a name that is no longer a tab is dropped, and a
     tab that is away for now (the Cycle room, School) keeps its place for when it is back.
   - reset(): every bar back to its usual order (Settings > "Put back the usual order", community-me.js); changed(): is any bar moved. */
(function (W, D) {
  'use strict';
  var PRE = 'lowispike.bar.';
  var KEYS = ['data-tab', 'data-k', 'data-t', 'data-mode', 'data-kind', 'data-wj-p', 'data-v', 'data-rd'];
  var BARS = [
    {sel: '.tabs[role="tablist"]', name: 'studio', only: /\/studio\//},   /* Studio: Swipe file, Agent file, Profile */
    {sel: '.ap-seg', name: 'studio-profile', only: /\/studio\//},          /* Studio profile: Inspo, B-rolls */
    {sel: '.wh-ms-tabs', name: 'misty-sheet'},                             /* Misty's sheet: Today, History, Misty */
    {sel: '.mh-seg[role="tablist"]', name: 'misty-hub'},                     /* her page's sections; not the period switch in her history (.mh-seg2, a radiogroup: time has an order) */
    {sel: '.mb-tabs', name: 'micro-book'},
    {sel: '.wd-tabs', name: 'wardrobe'},
    {sel: '.sc-tabs', name: 'spike-catch'},
    {sel: '.stp-tabs', name: 'store-picks'},
    /* 27 Dec 2026: two bars left this list, because their order carries meaning: the weight journey's periods ('.wj-tabs': a time
       range, short to long) and the ritual's Flexible | Streak ('.dr-seg': a two-way switch). They are drawn as designed again; an
       order saved for them is ignored and removed by reset(). */
    /* 27 Dec 2026: the bottom bar, the rooms, the Studio's top bar. `ids` is the usual order (the order each file draws). */
    {sel: '#rdDock .rd-tabs', name: 'dock', ids: ['foryou', 'home', 'widgets', 'studio']},
    {sel: '#rdWard3 .w3-tabs', name: 'rooms', ids: ['days', 'kitchen', 'move', 'cycle']},
    {sel: '.st-top .st-tabs', name: 'studio-top', ids: ['swipe', 'me', 'dl', 'school'], only: /\/studio\//}
  ];
  /* the two bars that keep their own file and key; reset() and changed() know them */
  var OWN_KEYS = [{key: 'lowispike.community.tabs', ids: ['chat', 'fy', 'rank', 'feed']}, {key: 'lowispike.cook.tabs', ids: ['shuffle', 'swipe']}];
  var HINT = ['Hold a tab to move it. With a keyboard: Alt and the arrow keys.', 'Halte einen Tab, um ihn zu verschieben. Mit Tastatur: Alt und die Pfeiltasten.', 'Mantén pulsada una pestaña para moverla. Con teclado: Alt y las flechas.'];

  /* ---------- pure ---------- */
  /* the order to show, from the bar's own order and the saved one (saved names first in their order, new ones after, in place) */
  function order(own, saved) {
    var rank = {}; saved.forEach(function (k, i) { if (!(k in rank)) rank[k] = i; });
    return own.map(function (k, i) { return {k: k, r: k in rank ? rank[k] : saved.length + i}; }).sort(function (a, b) { return a.r - b.r; }).map(function (x) { return x.k; });
  }
  /* a saved list made whole again: each name once, only names that are tabs (when the bar says which), and a tab the list does not
     know yet (a new one) added after the others in its usual order */
  function heal(saved, ids) {
    var out = [];
    (Array.isArray(saved) ? saved : []).forEach(function (k) { k = String(k); if (out.indexOf(k) < 0 && (!ids || ids.indexOf(k) >= 0)) out.push(k); });
    if (ids && out.length) ids.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  /* what to keep after a move: the tabs on screen in their new order, and each tab that is away right now (a room that is hidden for
     this person today) right after the tab it followed before, so it has its place when it comes back */
  function keep(dom, old) {
    var out = dom.slice();
    old.forEach(function (k, i) {
      if (out.indexOf(k) >= 0) return;
      var j = -1; for (var p = i - 1; p >= 0 && j < 0; p--) j = out.indexOf(old[p]);
      out.splice(j + 1, 0, k);
    });
    return out;
  }
  function moveTo(list, id, to) {
    var a = list.filter(function (k) { return k !== id; }); if (a.length === list.length) return list.slice();
    a.splice(Math.max(0, Math.min(a.length, to | 0)), 0, id); return a;
  }
  var same = function (a, b) { return a.join('\u0001') === b.join('\u0001'); };
  var core = {PRE: PRE, KEYS: KEYS, BARS: BARS, OWN_KEYS: OWN_KEYS, HINT: HINT, order: order, heal: heal, keep: keep, moveTo: moveTo};
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (!W || !D || W.LowiBarOrder) return;

  /* ---------- storage ---------- */
  function cfgOf(name) { for (var i = 0; i < BARS.length; i++) if (BARS[i].name === name) return BARS[i]; return null; }
  function load(name) { var c = cfgOf(name); try { return heal(JSON.parse(W.localStorage.getItem(PRE + name) || 'null'), c && c.ids); } catch (e) { return []; } }
  /* usual: the bar's usual order. That order again is nothing to keep (so Settings does not offer to put back what is already there). */
  function store(name, list, usual) {
    try {
      if (!list || !list.length || (usual && same(list, usual))) { W.localStorage.removeItem(PRE + name); return; }
      var v = JSON.stringify(list); if (W.localStorage.getItem(PRE + name) !== v) W.localStorage.setItem(PRE + name, v);
    } catch (e) { }
  }

  /* ---------- the bars ---------- */
  function keyOf(el) { for (var i = 0; i < KEYS.length; i++) { var v = el.getAttribute(KEYS[i]); if (v != null && v !== '') return v; } return null; }
  function items(bar) { return Array.prototype.filter.call(bar.children, function (c) { return c.tagName === 'BUTTON' || c.getAttribute('role') === 'tab'; }); }
  /* the tabs of a bar with their names; null when any tab has no name or two share one (such a bar is left alone) */
  function named(bar) { var l = items(bar), seen = {}; for (var i = 0; i < l.length; i++) { var k = keyOf(l[i]); if (k == null || seen[k]) return null; seen[k] = 1; } return l.length > 1 ? l : null; }
  function place(bar, l, want) {
    var by = {}; l.forEach(function (c) { by[keyOf(c)] = c; });
    var after = l[l.length - 1].nextSibling;
    want.forEach(function (k) { if (by[k]) bar.insertBefore(by[k], after); });
  }
  /* the usual order of the tabs on screen: the bar's `ids`, or the order the bar was drawn in, noted before this file first moves
     anything in it (a redraw draws it that way again) */
  function usualOf(bar, cfg, own) {
    if (cfg.ids) return order(own, cfg.ids);
    var u = bar.getAttribute('data-bo-own');
    if (u == null) { u = own.join(','); bar.setAttribute('data-bo-own', u); }
    return order(own, u ? u.split(',') : own);
  }
  function apply(bar, cfg) {
    if (bar.classList.contains('rm-arranging')) return;   /* a tab is in the air: the finger decides */
    var l = named(bar); if (!l) return;
    l.forEach(function (c) { if (!c.hasAttribute('data-bo')) c.setAttribute('data-bo', ''); });
    var own = l.map(keyOf), usual = usualOf(bar, cfg, own), saved = load(cfg.name);
    var want = saved.length ? order(usual, saved) : usual;
    if (!same(want, own)) place(bar, l, want);
  }
  function lang() { var l = ''; try { l = W.localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || D.documentElement.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
  function rowOf(cfg, bar) {
    return {
      tab: '[data-bo]',
      id: keyOf,
      move: moveTo,
      save: function (list) {
        if (!cfg.ids) { store(cfg.name, list, usualOf(bar, cfg, list)); return; }
        var old = load(cfg.name); store(cfg.name, keep(list, old.length ? old : cfg.ids), cfg.ids);
      },
      apply: function (t) { apply(t, cfg); },
      /* 29 Dec 2026: a bar that was drawn anew while its tab was in the air shows the dropped order too, at once */
      after: function () { setTimeout(function () { try { scan(); } catch (e) { } }, 0); },
      hint: function () { return HINT[lang()]; }
    };
  }
  function wire(bar, cfg) {
    var E = W.LowiCommunityTabs; if (!E || !E.row) return;
    if (!bar.hasAttribute('data-bo-bar')) bar.setAttribute('data-bo-bar', cfg.name);
    /* the engine measures each tab from its row (offsetLeft), so the row must be what its tabs are measured from; without this the
       lifted tab sat beside the finger by the row's own distance to its box (seen in the rooms and in the Studio, first walk) */
    try { if (W.getComputedStyle(bar).position === 'static') bar.style.position = 'relative'; } catch (e) { }
    if (bar.dataset.order !== '1') E.row(bar, rowOf(cfg, bar));
  }
  function scan() {
    for (var i = 0; i < BARS.length; i++) {
      var cfg = BARS[i]; if (cfg.only && !cfg.only.test(W.location.pathname)) continue;
      var els = D.querySelectorAll(cfg.sel);
      for (var j = 0; j < els.length; j++) { if (!named(els[j])) continue; apply(els[j], cfg); wire(els[j], cfg); }
    }
  }
  /* a bar that is drawn again is put in your order before the next picture: the observer runs before the browser paints */
  var busy = false, ANY = BARS.map(function (b) { return b.sel; }).join(',');
  /* only a change that brings a bar, or tabs into a bar, is looked at: the chat and the world add nodes all the time */
  function brings(n) {
    if (!n || n.nodeType !== 1) return false;
    try { return n.matches(ANY) || (!!n.firstElementChild && !!n.querySelector(ANY)) || (!!n.parentNode && n.parentNode.nodeType === 1 && n.parentNode.matches(ANY)); } catch (e) { return true; }
  }
  function seen(recs) {
    if (busy) return;
    var hit = false;
    for (var i = 0; i < recs.length && !hit; i++) for (var j = 0, a = recs[i].addedNodes; j < a.length && !hit; j++) hit = brings(a[j]);
    if (!hit) return;
    busy = true; try { scan(); } catch (e) { } busy = false;
  }
  function start() { scan(); try { new MutationObserver(seen).observe(D.body, {childList: true, subtree: true}); } catch (e) { } }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
  /* another window of the app changed an order (the Studio inside its frame, Settings' "Put back the usual order") */
  W.addEventListener('storage', function (e) { if (!e.key || e.key.indexOf(PRE) === 0) { try { scan(); } catch (x) { } } });

  /* ---------- Settings: is anything moved, and put everything back ---------- */
  function changed() {
    try {
      for (var i = 0; i < W.localStorage.length; i++) { var k = W.localStorage.key(i); if (k && k.indexOf(PRE) === 0 && cfgOf(k.slice(PRE.length)) && load(k.slice(PRE.length)).length) return true; }
      for (var j = 0; j < OWN_KEYS.length; j++) {
        var raw = W.localStorage.getItem(OWN_KEYS[j].key); if (!raw) continue;
        var v = heal(JSON.parse(raw), OWN_KEYS[j].ids); if (v.length && !same(v, OWN_KEYS[j].ids)) return true;
      }
    } catch (e) { }
    return false;
  }
  function reset() {
    try {
      var gone = [];
      for (var i = 0; i < W.localStorage.length; i++) { var k = W.localStorage.key(i); if (k && k.indexOf(PRE) === 0) gone.push(k); }
      OWN_KEYS.forEach(function (o) { gone.push(o.key); });
      gone.forEach(function (k) { W.localStorage.removeItem(k); });
    } catch (e) { }
    try { scan(); } catch (e) { }
    try { if (W.LowiCommunityTabs && W.LowiCommunityTabs.apply) W.LowiCommunityTabs.apply(); } catch (e) { }
    /* the Studio in its frame is another window of the same app: it hears the storage change and puts its bar back itself */
    return !changed();
  }

  /* the look: the same lift as Community's tabs (community-tab-order.css), for every bar of this file */
  var st = D.createElement('style'); st.id = 'boStyle';
  st.textContent = '[data-bo-bar]>[data-bo]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;transition:background .2s,color .2s,box-shadow .2s,transform .24s cubic-bezier(.2,.8,.2,1)!important}' +
    '[data-bo-bar].rm-arranging{touch-action:none;box-shadow:inset 0 0 0 1px rgba(143,231,255,.45),0 0 22px rgba(28,247,249,.22),0 6px 20px rgba(0,0,0,.25)!important}' +
    '[data-bo-bar].rm-arranging>[data-bo]:not(.rm-lifted){animation:bo-wig .32s ease-in-out infinite alternate}' +
    '[data-bo-bar].rm-arranging>[data-bo]:nth-child(even):not(.rm-lifted){animation-delay:-.16s}' +
    '[data-bo-bar]>[data-bo].rm-lifted{position:relative;z-index:3;transition:background .2s,color .2s,box-shadow .2s!important;color:#fff!important;' +
    'background:linear-gradient(180deg,rgba(28,247,249,.42),rgba(48,120,255,.34))!important;' +
    'box-shadow:inset 0 0 0 1.5px rgba(190,245,255,.95),0 0 22px rgba(28,247,249,.55),0 10px 22px rgba(0,0,0,.45)!important;cursor:grabbing}' +
    '#rdDock .rd-tabs>.rd-t.rm-lifted::before{background:#fff!important}' +
    /* the order in the bar is the order in the page (your own, or the usual one): no CSS order on top of it */
    'html.rd-start-com #rdDock .rd-tabs[data-bo-bar] .rd-t[data-rd="foryou"]{order:0}' +
    '@keyframes bo-wig{from{rotate:-1.6deg}to{rotate:1.6deg}}' +
    '@media (prefers-reduced-motion:reduce){[data-bo-bar].rm-arranging>[data-bo]:not(.rm-lifted){animation:none}[data-bo-bar]>[data-bo],[data-bo-bar]>[data-bo].rm-lifted{transition:none!important}}';
  (D.head || D.documentElement).appendChild(st);
  W.LowiBarOrder = {first: function (name) { return load(name)[0] || ''; }, order: order, heal: heal, keep: keep, BARS: BARS, KEYS: KEYS, load: load, changed: changed, reset: reset, _scan: scan};
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
