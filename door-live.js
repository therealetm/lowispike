/* door-live.js (4 Dec 2026, Emmanuel: "It works but they're all slow. You open them, you see black. The only one that isn't slow,
   that opens instantly, is Creator ... apply that to the other ones.")
   Why Creator was instant: Studio is its own small page. Every other bubble went to its door link, which loaded the whole world
   again (index.html, about 3.8 MB) behind a dark cover just to show one screen that the world already has.
   Now a Home bubble opens its door inside the world that is already running: the same door screens (door-mode.js, camera-door.js),
   the same Home button (home-back.js), no page load, so nothing to wait for. Home closes the door in place and shows the world as
   it was (goTab keeps Home's page). Studio stays its own page (home-doors.js). Door links and home-screen door icons are unchanged:
   they still open the app as that door (head script). Same account, same data, same server checks: nothing about access is here. */
(function () {
  'use strict';
  var W = window, D = document, H = D.documentElement;
  /* the same doors as the head script: [name, page under it] */
  var DOORS = { kitchen: ['Kitchen', 'door'], move: ['Workout Lab', 'move'], gap: ['Fasting', 'door'], sleep: ['Sleep', 'door'], water: ['Water', 'door'],
    camera: ['Spike Camera', 'home'], behealthy: ['BeHealthy', 'foryou'] };
  var cur = null;   /* { id, mode, cam } while a door is open in place */
  function can(id) { return !W.LowiDoor && !cur && Object.prototype.hasOwnProperty.call(DOORS, id) && !!W.LowiDoorMode && typeof W.goTab === 'function'; }
  function enter(id) {
    if (!can(id)) return false;
    var d = DOORS[id];
    W.LowiDoor = { id: id, name: d[0], tab: d[1], live: true, route: function (t) {
      /* 9 Dec 2026: a Back that asks for Home (section-nav's back / edge swipe / Escape mark it LowiSections.instant) on the door's
         page is the one step back to Home: the door ends here and Home shows. Anything else stays on the door's page as before. */
      if (t === 'home' && d[1] !== 'home' && cur && cur.id === id && !cur.entering && backing()) { teardown(cur); return 'home'; }
      return t === 'scan' ? t : d[1]; } };
    H.classList.add('lowi-door', 'door-' + id); H.setAttribute('data-door', id);
    if (d[1] === 'door') H.classList.add('door-wait');   /* lifts the moment the door's screen is open (door-mode.js) */
    cur = { id: id, mode: null, cam: null, entering: true };
    quiet(); try { W.goTab(d[1]); } catch (e) { }
    try { cur.mode = W.LowiDoorMode.boot(W.LowiDoor); } catch (e) { }
    if (id === 'camera' && W.LowiCameraDoor) { try { cur.cam = W.LowiCameraDoor.boot(); } catch (e) { } }
    if (W.LowiHomeBack) W.LowiHomeBack.add(exit);
    /* 9 Dec 2026 (back-stack.js): the door is one screen over Home. Back inside it goes to the door's own pages first; on the door's
       first page Back is this one step to Home. The door's screen closing itself (its own Back, Escape, the phone's Back) is that
       same step: the door ends, Home shows, nothing opens it again. */
    try { if (W.LowiBackStack) W.LowiBackStack.push('door:' + id, exit, { label: 'Home' }); } catch (e) { }
    cur.entering = false;
    watch(cur);
    return true;
  }
  /* the door's own screen: open, or closed by its own Back. The camera has two layers (the chooser, a result over it). */
  function shut(c) {
    try {
      switch (c.id) {
        case 'kitchen': return !(W.LowiKitchen && W.LowiKitchen.isOpen && W.LowiKitchen.isOpen());
        case 'water': return !(W.LowiWaterDoor && W.LowiWaterDoor.isOpen && W.LowiWaterDoor.isOpen());
        case 'sleep': return !(W.LowiSleepDoor && W.LowiSleepDoor.isOpen && W.LowiSleepDoor.isOpen());
        case 'gap': return !(W.LowiFastDoor && W.LowiFastDoor.isOpen && W.LowiFastDoor.isOpen()) && !(W.LowiGapView && W.LowiGapView.isOpen && W.LowiGapView.isOpen());
        case 'camera': {
          var cam = !!D.getElementById('b3Cam'), busy = W.LowiCameraDoor && W.LowiCameraDoor.busy ? W.LowiCameraDoor.busy() : cam;
          if (cam) { c.camLast = 'cam'; return false; }
          if (busy) { c.camLast = 'over'; return false; }
          /* a result (or any page) over the chooser closed: one step back is the chooser, at once */
          if (c.camLast === 'over') { c.camLast = 'wait'; c.camAt = Date.now(); try { if (W.LowiLiving && W.LowiLiving.scan) W.LowiLiving.scan('cam'); else if (W.LowiDex && W.LowiDex.scan) W.LowiDex.scan('cam'); } catch (e) { } return false; }
          if (c.camLast === 'wait') return Date.now() - c.camAt > 2500;
          return c.camLast === 'cam';
        }
      }
    } catch (e) { }
    return false;
  }
  function watch(c) {
    if (!c) return;
    var seen = false;
    (function tick() {
      if (cur !== c) return;
      var s = shut(c);
      if (!s) seen = true;
      else if (seen) { exit(); if (cur !== c) return; seen = false; }   /* a running sleep night refuses: Sleep stays */
      /* a door whose screen never shows (signed out, a load error) keeps its Home step and is not closed under you */
      c.watchT = typeof setTimeout === 'function' ? setTimeout(tick, 150) : 0;
    })();
  }
  /* 4 Dec 2026 (Emmanuel: Gym and Chat "slide in", Home "warps back ... very unnecessary"): opening a door and Home are instant,
     the same flag the X and back use (LowiSections.instant): no tab slide (liquid-glass.js), no galaxy warp (galaxy-zoom.js). */
  function quiet() { try { if (W.LowiSections) W.LowiSections.instant = true; } catch (e) { } }
  function call(o, f) { try { if (o && typeof o[f] === 'function') o[f](); } catch (e) { } }
  function backing() { try { return !!(W.LowiSections && W.LowiSections.instant); } catch (e) { return false; } }
  function exit() {
    if (!cur) return;
    /* a sleep night that is running is never ended by Home: Sleep stays open (its own wake ring ends the night) */
    try { var S = W.LowiSleepDoor; if (cur.id === 'sleep' && S && S.close && S.close() === false) return; } catch (e) { }
    if (!teardown(cur)) return;
    quiet(); try { W.goTab('home'); } catch (e) { }
  }
  function teardown(c) {
    if (!c || cur !== c) return false;
    try { var S = W.LowiSleepDoor; if (c.id === 'sleep' && S && S.isOpen && S.isOpen() && S.close && S.close() === false) return false; } catch (e) { }
    cur = null;
    if (c.watchT && typeof clearTimeout === 'function') clearTimeout(c.watchT);
    try { if (W.LowiBackStack) W.LowiBackStack.drop('door:' + c.id); } catch (e) { }
    if (c.mode) call(c.mode, 'stop');
    if (c.cam) call(c.cam, 'stop');
    if (W.LowiHomeBack) W.LowiHomeBack.remove();
    /* close the door's screen; the world underneath was never left */
    call(W.LowiKitchen, 'close'); call(W.LowiGapView, 'close'); call(W.LowiFastDoor, 'close'); call(W.LowiSleepDoor, 'close'); call(W.LowiWaterDoor, 'close');
    call(W.LowiAsk, 'close');
    try { var cw = W.LowiCycleWorld; if (cw && cw.isOpen && cw.isOpen() && cw.close) cw.close(); } catch (e) { }
    var pm = D.getElementById('pmosDoor'); if (pm) pm.remove();
    /* a live camera is closed with its own X, so the camera and its stream stop the normal way */
    try { var cx = D.querySelector('#b3Cam [data-b3="camclose"]'); if (cx) cx.click(); else if (typeof W.closeScanner === 'function') W.closeScanner(true); } catch (e) { }
    try { W.LowiDoor = undefined; delete W.LowiDoor; } catch (e) { }
    H.classList.remove('lowi-door', 'door-' + c.id, 'door-wait'); H.removeAttribute('data-door');
    try { W.sessionStorage.removeItem('lowi.fromHome'); } catch (e) { }
    return true;
  }
  /* the world came back from the phone's memory (Studio's Home steps back): it is Home again, no door is waiting */
  W.addEventListener('pageshow', function (e) { if (e.persisted && !cur) { try { W.sessionStorage.removeItem('lowi.fromHome'); } catch (er) { } } });
  W.LowiDoorLive = { can: can, enter: enter, exit: exit, isOpen: function () { return !!cur; }, current: function () { return cur && cur.id; }, doors: DOORS };
})();
