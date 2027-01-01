/* door-mode.js (4 Dec 2026, Emmanuel: "every bubble that has its own interface ... its own app ... when I put it on my home screen
   ... and when I send it to someone, they get the experience as if they just entered one app").
   The app opened as one door: ?door=kitchen | move | chat | gap | sleep (short links: kitchen/, move/, chat/, gap/, sleep/).
   The inline script in index.html <head> already picked the door, set its name, icon and manifest (so Add to Home Screen saves
   that door with its own icon and its own start URL) and gave goTab its route (LowiDoor.route): every way back to the world lands on
   the door's own page instead. This file only does what needs the page:
   - hides the world's tab bar and the "back to the world" buttons (.sec-x);
   - Gap: the existing gap screen (gap-view.js) as the whole app, it cannot be closed away to an empty page;
   - Sleep: the Sleep screen (sleep-door.js) as the whole app.
   - FHP (4 Dec 2026): the Community page with only For You and Feed (your profile and weight journey), opening on Feed.
   - Water (4 Dec 2026): the Water screen (water-door.js) as the whole app, same water data as the world's Water bubble.
   - PMOS Tracker (4 Dec 2026): the cycle screen (pmos-door.js) as the whole app, same cycle data as My cycle.
   - Companion (4 Dec 2026): the living world itself (Home: Misty, body galaxy, lessons, meal reactions); only the tab bar goes.
   - My Store (4 Dec 2026): Community's Circle (Billiards, Ranking, Family tree) as the whole app; the For You / Chat / Feed tabs and
     + Post are hidden, Circle's own games bar stays the menu.
   - BeHealthy (4 Dec 2026, Emmanuel: BeHealthy, the food community chat, as its own app): opens straight into the community
     chat room (LowiRoomsUI.setTab(true)), with the room's back arrow hidden so it cannot close away to the For You page.
     /chat/ still opens For You with Circle and Feed.
   - Kitchen (4 Dec 2026): the Food room (food-shuffle.js, 1 Jan 2027; before, the Kitchen) as the whole app, its close button hidden; never the old Cook screen.
   - DAC, Deep Analyst Chat (4 Dec 2026): the app's AI chat (lowi-ask.js) as the whole app. Its Back arrow is hidden while a chat is
     open (there is nothing behind it to go back to) and stays for the Chats list. Sign-in and the AI's own server limits are unchanged.
   Same account, same data, same server checks as the world: nothing about access or payments is decided here. */
(function () {
  'use strict';
  var W = window, D = document;
  /* 4 Dec 2026 (Emmanuel: "they're all slow ... the only one that opens instantly is Creator"): boot(door) runs a door on a page
     that is already loaded too. door-live.js opens a Home bubble's door inside the world that is already running (no reload, no
     black screen) and stops it again with the returned stop() when Home is tapped. A door link (?door=) boots at load as before. */
  function boot(door) {
  if (!door) return null;
  var stopped = false, timer = 0;
  if (!D.getElementById('doorModeCss')) {
  var css = D.createElement('style');
  css.id = 'doorModeCss';
  css.textContent =
    'html.door-behealthy #cgClose{visibility:hidden!important}' +
    'html.lowi-door #tabbar,html.lowi-door .sec-x{display:none!important}' +
    'html.door-gap .gv-ov:not(.gv-page){inset:0!important}html.door-gap .gv-ov:not(.gv-page) .gv-x{visibility:hidden!important}' +
    'html.door-mystore .rm-tabs,html.door-mystore .rm-post{display:none!important}' +
    'html.door-kitchen #fdOv .fds-x{display:none!important}' +
    'html.door-gap .gv-ov:not(.gv-page) .gv-card{max-height:none!important;height:100%!important;border-radius:0!important}' +
    /* FHP (4 Dec 2026): For You and Feed only; Chat and Circle stay in the Chat door */
    'html.door-fhp .rm-tabs .rm-tab[data-rm="chat"],html.door-fhp .rm-tabs .rm-tab[data-rm="room"]{display:none!important}' +
    'html.door-dac #lwAsk:not(.ak-list) .ak-b{visibility:hidden!important;pointer-events:none!important}';
  D.head.appendChild(css);
  }

  function signedIn() { try { return !!(W.LowiAuth && W.LowiAuth.signedIn && W.LowiAuth.signedIn()); } catch (e) { return false; } }

  function keepGap() {
    /* 9 Dec 2026: the gap door is the Intermittent fasting page (fast-door.js); the old Gap screen only where it is missing */
    var P = W.LowiFastDoor;
    if (P && P.open) { if (!P.isOpen()) { try { P.open(); } catch (e) { } } return; }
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
  /* My Store: Circle, or one of its own tabs (Ranking, Family tree); For You, Feed and the channel list go back to Circle */
  function keepStore() {
    var U = W.LowiRoomsUI, c = D.getElementById('tab-foryou');
    if (!U || !U.view || !U.setTab || !c || !c.classList.contains('active')) return;
    var v = U.view(), first = !keepStore.done;
    keepStore.done = true;
    /* on entry also leave a chat thread the app opened by itself; a chat opened later from Circle stays open */
    if (v === 'fy' || v === 'feed' || v === 'chans' || (first && U.tab && U.tab() === 'chat')) { try { U.setTab(false); } catch (e) { } }
  }
  /* BeHealthy opens on the community chat once; after that For You, Circle and Feed stay where you tapped
     (4 Dec 2026, Emmanuel: "when I click on ... Circle or Feed ... it takes me automatically back to chat") */
  var bhStarted = false;
  function keepBehealthy() {
    if (bhStarted) return;
    var U = W.LowiRoomsUI;
    if (!U || !U.setTab || !U.tab) return;
    if (W.LowiHost && W.LowiHost.tab && W.LowiHost.tab() !== 'foryou') return;
    if (U.tab() !== 'chat') { try { U.setTab(true, true); } catch (e) { return; } }
    bhStarted = true;
  }
  /* FHP: opens on your Feed (profile + weight journey) once; Circle views lead back to Feed. A chat thread you open stays open. */
  var fhpStarted = false;
  function keepFhp() {
    var U = W.LowiRoomsUI;
    if (!U || !U.showView) return;
    try {
      if (!fhpStarted) { fhpStarted = true; if (U.openOn) U.openOn('feed'); else U.showView('feed'); return; }
      var v = U.view && U.view(), t = U.tab && U.tab();
      if (t !== 'chat' && v !== 'fy' && v !== 'feed') U.showView('feed');
    } catch (e) { }
  }
  function keepKitchen() {
    var K = W.LowiKitchen;
    if (K && K.open && !K.isOpen()) { try { K.open(); } catch (e) { } }
  }
  /* PMOS Tracker: pmos-door.js is loaded only in this door (same build version as this file) */
  var pmosLoading = false;
  function keepPmos() {
    var S = W.LowiPmosDoor;
    if (!S) {
      if (pmosLoading) return; pmosLoading = true;
      var me = D.querySelector('script[src*="door-mode.js"]'), v = me ? (me.getAttribute('src').split('?v=')[1] || '') : '';
      var sc = D.createElement('script'); sc.src = 'pmos-door.js' + (v ? '?v=' + v : ''); sc.onerror = function () { pmosLoading = false; };
      D.body.appendChild(sc); return;
    }
    if (S.open && !S.isOpen()) { try { S.open(); } catch (e) { } }
  }
  function keepDac() {
    var A = W.LowiAsk;   /* open only when no chat is on screen, so the Chats list or a running answer is never reset */
    if (A && A.open && !D.getElementById('lwAsk')) { try { A.open({}); } catch (e) { } }
  }
  var shownOnce = false;
  function keep() {
    if (stopped || !signedIn()) return;            /* the sign-in screen stays on top until there is an account */
    /* 9 Dec 2026 (back-stack.js): a door opened from a Home bubble inside the running world (door-live.js) is opened once; when its
       screen closes by its own Back that was the step back to Home (door-live.js ends the door), so it is never opened again here */
    if (door.live) { if (shownOnce) return; if (doorOpen() && door.id !== 'move' && door.id !== 'camera') { shownOnce = true; return; } }
    try { if (W.LowiHost && W.LowiHost.tab && W.LowiHost.tab() !== door.tab && typeof W.goTab === 'function') W.goTab(door.tab); } catch (e) { }
    if (door.id === 'gap') keepGap();
    if (door.id === 'sleep') keepSleep();
    if (door.id === 'water') keepWater();
    if (door.id === 'mystore') keepStore();
    if (door.id === 'behealthy') keepBehealthy();
    if (door.id === 'fhp') keepFhp();
    if (door.id === 'kitchen') keepKitchen();
    if (door.id === 'dac') keepDac();
    if (door.id === 'pmos') keepPmos();
  }
  /* 4 Dec 2026 (Emmanuel: "there is still the ghost show ... this background that shouldn't be there"): the doors whose screen sits
     over an empty page (Kitchen, Gap, Sleep, Water, PMOS, DAC) open behind a plain dark cover (html.door-wait, head script) that lifts
     the moment their screen is open, so nothing underneath ever flashes. Signed out, or if the screen cannot open, it lifts after 2.5 s. */
  var H = D.documentElement, t0 = Date.now();
  function doorOpen() {
    try {
      switch (door.id) {
        case 'gap': return !!(W.LowiFastDoor && W.LowiFastDoor.isOpen && W.LowiFastDoor.isOpen()) || !!(W.LowiGapView && W.LowiGapView.isOpen && W.LowiGapView.isOpen());
        case 'sleep': return !!(W.LowiSleepDoor && W.LowiSleepDoor.isOpen && W.LowiSleepDoor.isOpen());
        case 'water': return !!(W.LowiWaterDoor && W.LowiWaterDoor.isOpen && W.LowiWaterDoor.isOpen());
        case 'kitchen': return !!(W.LowiKitchen && W.LowiKitchen.isOpen && W.LowiKitchen.isOpen());
        case 'pmos': return !!(W.LowiPmosDoor && W.LowiPmosDoor.isOpen && W.LowiPmosDoor.isOpen());
        case 'dac': return !!D.getElementById('lwAsk');
      }
    } catch (e) { }
    return true;
  }
  function lift() {
    if (stopped || !H.classList.contains('door-wait')) return;
    if (doorOpen() || Date.now() - t0 > 2500) { H.classList.remove('door-wait'); return; }
    keep(); setTimeout(lift, 60);
  }
  var started = false;
  function start() { if (started || stopped) return; started = true; keep(); timer = setInterval(keep, 1200); }
  if (H.classList.contains('door-wait')) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', lift); else lift(); }
  if (D.readyState === 'complete') setTimeout(start, 0); else W.addEventListener('load', function () { setTimeout(start, 0); });
  return { stop: function () { stopped = true; clearInterval(timer); H.classList.remove('door-wait'); } };
  }
  W.LowiDoorMode = { boot: boot };
  if (W.LowiDoor) boot(W.LowiDoor);
})();
