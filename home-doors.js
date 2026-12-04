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
