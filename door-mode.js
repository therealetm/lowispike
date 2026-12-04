/* door-mode.js (4 Dec 2026, Emmanuel: "every bubble that has its own interface ... its own app ... when I put it on my home screen
   ... and when I send it to someone, they get the experience as if they just entered one app").
   The app opened as one door: ?door=kitchen | move | chat | gap | sleep (short links: kitchen/, move/, chat/, gap/, sleep/).
   The inline script in index.html <head> already picked the door, set its name, icon and manifest (so Add to Home Screen saves
   that door with its own icon and its own start URL) and gave goTab its route (LowiDoor.route): every way back to the world lands on
   the door's own page instead. This file only does what needs the page:
   - hides the world's tab bar and the "back to the world" buttons (.sec-x);
   - Gap: the existing gap screen (gap-view.js) as the whole app, it cannot be closed away to an empty page;
   - Sleep: the Sleep screen (sleep-door.js) as the whole app.
   - Water (4 Dec 2026): the Water screen (water-door.js) as the whole app, same water data as the world's Water bubble.
   - Companion (4 Dec 2026): the living world itself (Home: Misty, body galaxy, lessons, meal reactions); only the tab bar goes.
   Same account, same data, same server checks as the world: nothing about access or payments is decided here. */
(function () {
  'use strict';
  var W = window, D = document, door = W.LowiDoor;
  if (!door) return;
  var css = D.createElement('style');
  css.id = 'doorModeCss';
  css.textContent =
    'html.lowi-door #tabbar,html.lowi-door .sec-x{display:none!important}' +
    'html.door-gap .gv-ov{inset:0!important}html.door-gap .gv-ov .gv-x{visibility:hidden!important}' +
    'html.door-gap .gv-ov .gv-card{max-height:none!important;height:100%!important;border-radius:0!important}';
  D.head.appendChild(css);

  function signedIn() { try { return !!(W.LowiAuth && W.LowiAuth.signedIn && W.LowiAuth.signedIn()); } catch (e) { return false; } }

  function keepGap() {
    var G = W.LowiGapView;
    if (!G || !G.open) return;
    if (!G.isOpen()) { try { G.open(); } catch (e) { } }
  }
  function keepSleep() {
    var S = W.LowiSleepDoor;
    if (S && S.open && !S.isOpen()) { try { S.open(); } catch (e) { } }
  }
  function keepWater() {
    var S = W.LowiWaterDoor;
    if (S && S.open && !S.isOpen()) { try { S.open(); } catch (e) { } }
  }
  function keep() {
    if (!signedIn()) return;            /* the sign-in screen stays on top until there is an account */
    try { if (W.LowiHost && W.LowiHost.tab && W.LowiHost.tab() !== door.tab && typeof W.goTab === 'function') W.goTab(door.tab); } catch (e) { }
    if (door.id === 'gap') keepGap();
    if (door.id === 'sleep') keepSleep();
    if (door.id === 'water') keepWater();
  }
  function start() { keep(); setInterval(keep, 1200); }
  if (D.readyState === 'complete') setTimeout(start, 300); else W.addEventListener('load', function () { setTimeout(start, 300); });
})();
