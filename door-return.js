/* door-return.js (4 Dec 2026, Emmanuel: "every bubble is my own app ... when I click on it, it opens exactly that interface").
   A focused door (today: Studio, studio/) sends someone here to sign in or register, because the app's one sign-in lives here.
   Before it leaves, the door saves where it was (localStorage "lowi.door.return": {u, at}). Once this page holds a real account
   (not a guest) and the sign-in screen is gone, we go straight back to that page, so a friend who opened a shared strategy reads it
   right after signing in, and the Studio home-screen app stays the Studio. Only pages inside studio/ on this site, only for 15 minutes.
   Access itself is never decided here: the server checks the account (member function, RLS). */
(function () {
  'use strict';
  var W = window, KEY = 'lowi.door.return', TTL = 15 * 60 * 1000;
  function read() { try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j && j.u ? j : null; } catch (e) { return null; } }
  function drop() { try { localStorage.removeItem(KEY); } catch (e) { } }
  function account() { try { var s = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); return !!(s && s.user && !s.user.is_anonymous && s.user.email); } catch (e) { return false; } }
  function safe(u) {
    try { var x = new URL(u, W.location.href), base = new URL('studio/', W.location.href);
      return x.origin === W.location.origin && x.pathname.indexOf(base.pathname) === 0 ? x.href : ''; } catch (e) { return ''; }
  }
  var tries = 0, ready = 0;
  function tick() {
    var r = read(); if (!r) return;
    if (!(Date.now() - (+r.at || 0) < TTL)) { drop(); return; }
    var u = safe(r.u); if (!u) { drop(); return; }
    /* signed in and the sign-in screen has closed: wait two quiet checks so the account's backup can finish loading first */
    if (account() && !document.getElementById('r2gate')) { if (++ready >= 2) { drop(); W.location.replace(u); return; } } else ready = 0;
    if (++tries < 1200) setTimeout(tick, 1000);
  }
  if (read()) setTimeout(tick, 1200);
  W.LowiDoorReturn = { _safe: safe, _key: KEY };
})();
