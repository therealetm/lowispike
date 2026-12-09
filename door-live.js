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
    W.LowiDoor = { id: id, name: d[0], tab: d[1], live: true, route: function (t) { return t === 'scan' ? t : d[1]; } };
    H.classList.add('lowi-door', 'door-' + id); H.setAttribute('data-door', id);
    if (d[1] === 'door') H.classList.add('door-wait');   /* lifts the moment the door's screen is open (door-mode.js) */
    cur = { id: id, mode: null, cam: null };
    quiet(); try { W.goTab(d[1]); } catch (e) { }
    try { cur.mode = W.LowiDoorMode.boot(W.LowiDoor); } catch (e) { }
    if (id === 'camera' && W.LowiCameraDoor) { try { cur.cam = W.LowiCameraDoor.boot(); } catch (e) { } }
    if (W.LowiHomeBack) W.LowiHomeBack.add(exit);
    return true;
  }
  /* 4 Dec 2026 (Emmanuel: Gym and Chat "slide in", Home "warps back ... very unnecessary"): opening a door and Home are instant,
     the same flag the X and back use (LowiSections.instant): no tab slide (liquid-glass.js), no galaxy warp (galaxy-zoom.js). */
  function quiet() { try { if (W.LowiSections) W.LowiSections.instant = true; } catch (e) { } }
  function call(o, f) { try { if (o && typeof o[f] === 'function') o[f](); } catch (e) { } }
  function exit() {
    if (!cur) return;
    /* a sleep night that is running is never ended by Home: Sleep stays open (its own wake ring ends the night) */
    try { var S = W.LowiSleepDoor; if (cur.id === 'sleep' && S && S.close && S.close() === false) return; } catch (e) { }
    var c = cur; cur = null;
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
    quiet(); try { W.goTab('home'); } catch (e) { }
  }
  /* 9 Dec 2026 (bug sweep: Water, Sleep and Intermittent fasting stayed open on Escape, only their Back closed them): Escape is
     the same Home, unless something inside the door took it first (a picker, a dialog) or the tutorial's card is up */
  if (D.addEventListener) D.addEventListener('keydown', function (e) {
    if (!cur || e.key !== 'Escape' || e.defaultPrevented) return;
    var up = Array.prototype.some.call(D.querySelectorAll('[aria-modal="true"]'), function (d) { return d.getClientRects().length > 0; });
    if (up) return;
    exit();
  });
  /* the world came back from the phone's memory (Studio's Home steps back): it is Home again, no door is waiting */
  W.addEventListener('pageshow', function (e) { if (e.persisted && !cur) { try { W.sessionStorage.removeItem('lowi.fromHome'); } catch (er) { } } });
  W.LowiDoorLive = { can: can, enter: enter, exit: exit, isOpen: function () { return !!cur; }, current: function () { return cur && cur.id; }, doors: DOORS };
})();
