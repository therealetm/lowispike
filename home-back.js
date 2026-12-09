/* home-back.js (4 Dec 2026): when a door was opened from a Home bubble (home-doors.js set lowi.fromHome for this tab), a Home button
   takes you back to the world. A door opened from its own home-screen icon or a shared link has no Home behind it, so no button.
   4 Dec 2026 (Emmanuel: "they're all slow ... the only one that opens instantly is Creator"): a door opened inside the running world
   (door-live.js) gets the same button through LowiHomeBack.add(fn): Home then closes the door in place, no reload, no black screen.
   Studio's Home goes back in history first, so the world the phone kept in memory comes back at once; a fresh load only if not. */
(function () {
  'use strict';
  var W = window, D = document, KEY = 'lowi.fromHome';
  function make(onTap) {
    var old = D.getElementById('lowiHomeBack'); if (old) old.remove();
    if (!D.body) return null;
    var b = D.createElement('button');
    b.id = 'lowiHomeBack'; b.type = 'button';
    /* 9 Dec 2026 (back-stack.js): the floor of the round Back. A screen's own Back inside the door goes first; this only when none is left */
    b.setAttribute('data-bx-floor', '');
    var lg = String(D.documentElement.lang || W.navigator.language || '').slice(0, 2).toLowerCase();
    b.setAttribute('aria-label', lg === 'de' ? 'Zurück zur Welt' : lg === 'es' ? 'Volver al mundo' : 'Back to the world');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span>Home</span>';
    b.style.cssText = 'position:fixed;left:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:2147483600;display:flex;align-items:center;gap:4px;' +
      'height:40px;padding:0 14px 0 10px;border-radius:20px;border:1px solid rgba(255,255,255,.22);background:rgba(10,14,28,.62);color:#fff;' +
      'font:600 14px/1 -apple-system,system-ui,sans-serif;-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);' +
      'box-shadow:0 6px 20px rgba(0,0,0,.35);cursor:pointer;-webkit-tap-highlight-color:transparent';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); onTap(); });
    D.body.appendChild(b);
    return b;
  }
  W.LowiHomeBack = {
    add: function (onTap) { return D.body ? make(onTap) : (D.addEventListener('DOMContentLoaded', function () { make(onTap); }), null); },
    remove: function () { var b = D.getElementById('lowiHomeBack'); if (b) b.remove(); }
  };
  var from = false; try { from = W.sessionStorage.getItem(KEY) === '1'; } catch (e) { }
  if (!from) return;
  var studio = /\/studio\/?/.test(W.location.pathname);
  if (!W.LowiDoor && !studio) { try { W.sessionStorage.removeItem(KEY); } catch (e) { } return; }   /* back on Home */
  function home() { return studio ? W.location.pathname.replace(/studio\/?.*$/, '') : W.location.pathname; }
  function leave() {
    /* forget the door too: the home-screen app would otherwise reopen the same door on the world's page (4 Dec 2026 fix) */
    try { W.sessionStorage.removeItem(KEY); W.sessionStorage.removeItem('lowi.door'); } catch (er) { }
    try { W.sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (er) { }   /* no launch scene on the way back (index.html lwBootJs) */
    W.location.replace(home());
  }
  function tap() {
    /* Studio came from the world in this tab: step back to it, the phone usually still holds it, so it shows at once.
       If that page is not there (or back stays inside Studio), load the world after a short moment as before. */
    if (studio && W.history.length > 1) {
      try { W.sessionStorage.removeItem(KEY); W.sessionStorage.removeItem('lowi.door'); W.sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (er) { }
      var t = setTimeout(leave, 700);
      W.addEventListener('pagehide', function () { clearTimeout(t); }, { once: true });
      try { W.history.back(); } catch (er) { clearTimeout(t); leave(); }
      return;
    }
    leave();
  }
  /* 9 Dec 2026 (Emmanuel's screenshots: the "‹ Home" pill covered a video's check button and the camera's caption line): the Studio has
     its own round Back at the top left (#back). It is the one way home from there (one step back to the world it came from); no pill. */
  var sb = studio && D.getElementById('back');
  if (sb) {
    sb.style.visibility = 'visible';
    sb.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); tap(); }, true);
    return;
  }
  W.LowiHomeBack.add(tap);
})();
