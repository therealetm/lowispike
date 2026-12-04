/* home-back.js (4 Dec 2026): when a door was opened from a Home bubble (home-doors.js set lowi.fromHome for this tab), a Home button
   takes you back to the world. A door opened from its own home-screen icon or a shared link has no Home behind it, so no button. */
(function () {
  'use strict';
  var W = window, D = document, KEY = 'lowi.fromHome';
  var from = false; try { from = W.sessionStorage.getItem(KEY) === '1'; } catch (e) { }
  if (!from) return;
  var studio = /\/studio\/?/.test(W.location.pathname);
  if (!W.LowiDoor && !studio) { try { W.sessionStorage.removeItem(KEY); } catch (e) { } return; }   /* back on Home */
  function home() { return studio ? W.location.pathname.replace(/studio\/?.*$/, '') : W.location.pathname; }
  function add() {
    if (D.getElementById('lowiHomeBack') || !D.body) return;
    var b = D.createElement('button');
    b.id = 'lowiHomeBack'; b.type = 'button';
    var de = /^de/i.test(D.documentElement.lang || W.navigator.language || '');
    b.setAttribute('aria-label', de ? 'Zurück zur Welt' : 'Back to the world');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span>Home</span>';
    b.style.cssText = 'position:fixed;left:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:2147483600;display:flex;align-items:center;gap:4px;' +
      'height:40px;padding:0 14px 0 10px;border-radius:20px;border:1px solid rgba(255,255,255,.22);background:rgba(10,14,28,.62);color:#fff;' +
      'font:600 14px/1 -apple-system,system-ui,sans-serif;-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);' +
      'box-shadow:0 6px 20px rgba(0,0,0,.35);cursor:pointer;-webkit-tap-highlight-color:transparent';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      /* forget the door too: the home-screen app would otherwise reopen the same door on the world's page (4 Dec 2026 fix) */
      try { W.sessionStorage.removeItem(KEY); W.sessionStorage.removeItem('lowi.door'); } catch (er) { }
      try { W.sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (er) { }   /* no launch scene on the way back (index.html lwBootJs) */
      W.location.replace(home());
    });
    D.body.appendChild(b);
  }
  if (D.body) add(); else D.addEventListener('DOMContentLoaded', add);
})();
