/* Redesign Phase 4 in place (11 Dec 2026, redesign-ward.js): the wardrobe works where it is and reuses the tested paths */
const assert = require('assert'), fs = require('fs'), path = require('path');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const JS = rd('redesign-ward.js'), CSS = rd('redesign-ward.css'), HTML = rd('index.html'), P2 = rd('redesign-p2.js');
const t = (n, f) => { try { f(); console.log('ok - ' + n); } catch (e) { console.error('not ok - ' + n); throw e; } };
t('loaded once, after Phase 2', () => { const a = HTML.indexOf('redesign-p2.js'), b = HTML.indexOf('<script src="redesign-ward.js'); assert(a > 0 && b > a); assert.strictEqual(HTML.split('<script src="redesign-ward.js').length, 2); assert.strictEqual(HTML.split('href="redesign-ward.css').length, 2); });
/* changed 30 Dec 2026: the fallback list of cards and its "Classic buttons" (the old Home with its bubbles) are gone */
t('Phase 2 hands the wardrobe over; there is no second one and no way back to the old Home', () => { assert(/function wardShow\(v\) \{ if \(!W\.LowiWardV3\) return false; if \(v\) show\(false\); return W\.LowiWardV3\.show\(v\); \}/.test(P2)); assert(!/Classic buttons'|Klassische Kn|rd-p1-plus|data-wa=/.test(P2)); assert(!P2.includes('W.LowiWardV3.isOpen())) wardShow(false)') /* 13 Dec 2026: the widget room is the fourth tab and opens from every tab, so leaving Home no longer closes it */); assert(!/lowi\.redesign\.ward|rdward/.test(JS)); });
/* changed 24 Dec 2026 (frame; the owner: "We need to redesign widget completely ... It's difficult to use on an iPad and on a phone. Maybe we
   should just make it an interface ... a little menu bar where you can switch ... An 80-year-old person would know how to use it, and an
   8-year-old"): the fourth tab is a menu bar and ONE room at a time. The blocks below that pinned the long page of widgets (ORDER,
   wFeel ... wLib, the Settings row, pages adopted under a widget, TILES) now pin the frame; none was removed.
   tests/rooms-frame-20261224.test.cjs pins the details. */
t('a menu bar on top (the rooms, then the gear = Settings), one room under it', () => { assert(/const ROOMS = \['days', 'kitchen', 'move', 'cycle'\];/.test(JS)); assert(JS.includes('<nav class="w3-bar" role="tablist" aria-orientation="horizontal"></nav><div class="w3-body" id="w3Room" role="tabpanel" tabindex="-1"></div>')); const b = JS.slice(JS.indexOf('function barHTML(rs)'), JS.indexOf('function drawBar()')); assert(b.indexOf('class="w3-tabs"') < b.indexOf('class="w3-gear')); ['wFeel', 'wWater', 'wFast', 'wSleep', 'wMove', 'wShop', 'wBook', 'wKitchen', 'wLib'].forEach(w => assert(!JS.includes('function ' + w + '('), w + ' is gone')); });
t('the rooms reuse the tested screens: My days, the cycle widget, the fridge, the gym, the Settings page', () => { ["call('LowiMyStats', 'mount', slot)", 'C.html()', "call('LowiKitchen', 'open')", "byId('mv-screen')", "call('LowiCommunityMe', 'open')"].forEach(s => assert(JS.includes(s), s)); ['doCheckin(', "'LowiSpirit', 'water'", "'LowiFastDoor'", "'LowiSleepDoor'", "'listAdd'", 'FYV.urlFor'].forEach(s => assert(!JS.includes(s), s + ' (an old in-place widget) is gone')); });
t('the Workout room is the gym itself (its routines live in gym-room.js, no copy here)', () => { assert(!/\['desk',/.test(JS) && !/\['bed',/.test(JS)); assert(/move: \{ root: byId\('mv-screen'\), open: moveOpen, close: moveClose \}/.test(JS)); });
t('no old pages from the rooms: a room opens only inside the frame (EMB), never over it', () => { ["'LowiBook', 'open'", "goTab('foryou')"].forEach(s => assert(!JS.includes(s), s)); ["call('LowiKitchen', 'open')", "call('LowiCommunityMe', 'open')"].forEach(s => { assert.strictEqual(JS.split(s).length, 2, s); const i = JS.indexOf(s); assert(i > JS.indexOf('const EMB = {') && i < JS.indexOf('const embOn'), s + ' only in EMB'); }); ["call('LowiWaterDoor', 'open')", "call('LowiFastDoor', 'open')", "call('LowiSleepDoor', 'open')"].forEach(s => assert(!JS.includes(s), s + ' left the fourth tab on 19 Dec 2026')); });
t('13 Dec 2026, third pass: each real room is moved into its widget and given back when the room closes', () => {
  assert(/r\.setAttribute\('data-w3emb', k\); slot\.appendChild\(r\);/.test(JS), 'the same element, moved in');
  assert(/clearInterval\(emb\.iv\); emb\.iv = setInterval\(dock, 700\);/.test(JS));
  assert(/undock\(\); clearInterval\(emb\.iv\); emb\.iv = 0;/.test(JS), 'given back on close');
  assert(/const k = room, slot = slotOf\(k\);/.test(JS), 'only the room on screen is docked (changed 24 Dec 2026: Sleep left the tab on 19 Dec, its night rule with it)');
  /* 14 Dec 2026: the player docks through the Workout Lab's stage (STAGE), the same element moved in */
  assert(/\['player', \(\) => \{ const p = D\.getElementById\('mv-player'\); return p && p\.classList\.contains\('on'\) \? p : null; \}/.test(JS), 'a started workout plays in the widget');
  assert(/if \(!sec \|\| sec\.getAttribute\('data-room'\) !== room\) \{ body\.innerHTML = roomHTML\(room\); body\.scrollTop = 0; \}/.test(JS), 'a repaint never rebuilds the room that is on screen (changed 24 Dec 2026)');
  const CSSW = require('fs').readFileSync(require('path').join(__dirname, '..', 'redesign-ward.css'), 'utf8');
  assert(/#rdWard3 \[data-w3emb\]\{position:relative!important/.test(CSSW));
  assert(/#rdWard3 \.ld-shell\[data-w3emb\]>\.ld-head\{display:none\}/.test(CSSW));
});
t('nothing new is stored here', () => { assert(!/localStorage\.setItem\(/.test(JS)); assert(/const ORDER = 'lowispike\.bar\.rooms';/.test(JS)); /* 24 Dec 2026: the app remembered the room you were in; 29 Dec 2026: it opens on the first room of your own order */ });
t('glass look, safe areas, 48 px targets in the bar', () => { assert(/backdrop-filter/.test(CSS) && /safe-area-inset-top/.test(CSS)); assert(/#rdWard3 \.w3-tab\{[^}]*min-width:48px;height:48px/.test(CSS) && /#rdWard3 \.w3-gear\{[^}]*width:48px;height:48px/.test(CSS)); /* changed 24 Dec 2026: the room has no input of its own any more; the clearance above the tab bar is norm.css .w3-body */ assert(/safe-area-inset-bottom/.test(rd('norm.css'))); });
t('loads in node without a DOM', () => { require('../redesign-ward.js'); });
/* 13 Dec 2026 mockup 1: the six everyday widgets stand open with their own controls, and keep their teal glass in Dark (true black) */
t('the old in-place widgets and their controls are gone from the frame', () => { ["'+½'", 'Stop fast', 'w3-ring', 'w3-glass', 'w3-play', 'w3-streak', "case 'sleepSet'", 'Add item', 'w3-setmain'].forEach(s => assert(!JS.includes(s) && !CSS.includes(s), s)); /* changed 24 Dec 2026: "Don't make me ... notice that there's even a tiny thing that is from the old design" */ });
t('the glass keeps its teal under true black (data-tb-keep): the room is in the Dark look\'s skip list', () => { assert(require('../true-black-core.js').skipSelector('html:not([data-tb-keep]) #rdWard3 .w3')); assert(CSS.includes('#rdWard3{position:fixed;inset:0;z-index:58;display:none;flex-direction:column;color:#fff;background:linear-gradient(180deg,rgba(6,14,28,.82),rgba(8,40,48,.78))')); });
t('a tab: no extra round Back over the room, no close button in it', () => { assert(JS.includes("el.setAttribute('data-rda', 'skip')")); assert(!/w3-close/.test(JS) && !/w3-close/.test(CSS)); /* changed 24 Dec 2026: the × is gone, not hidden */ });

t('13 Dec 2026, second pass: nothing to pull, no way back to the classic buttons, the content is in the widgets', () => {
  assert(!/w3-grab|w3-grip/.test(JS.slice(JS.indexOf('function build()'))), 'no grab bars: a tab is not pulled');
  assert(!/data-w3a="old"/.test(JS), 'no Classic buttons link');
  assert(!/touchend/.test(JS.slice(JS.indexOf('function build()'), JS.indexOf('function show(v)'))), 'no swipe-to-close');
  assert(!/return pane\(/.test(JS) && /kitchen: \{ root: byId\('fdOv'\)/.test(JS), 'Food is its own room (changed 24 Dec 2026: the panes are gone; 1 Jan 2027: food-shuffle.js in place of the fridge)');
  assert(/function go\(k, o\) \{/.test(JS), 'one room at a time, switched from the bar');
});
/* 13 Dec 2026, later (Emmanuel: "every interface that we created, all the bits and pieces should now be within a widget, within the
   widget room" and taps that "scroll up or down") */
t('Mirror mode, a page opened from a widget and the Period page stay inside the widget room', () => {
  const CSSW = fs.readFileSync(path.join(__dirname, '..', 'redesign-ward.css'), 'utf8');
  const GY = fs.readFileSync(path.join(__dirname, '..', 'gym-room.js'), 'utf8');
  /* 14 Dec 2026: Mirror mode docks through the Workout Lab's stage (STAGE in redesign-ward.js) with the player, the coach and the
     celebration; tests/widget-gym-inline-20261214.test.cjs pins the details */
  assert.match(JS, /\['mirror', \(\) => \{ const m = D\.getElementById\('mmOv'\);/, 'Mirror mode docks into the Workout Lab widget');
  /* changed 24 Dec 2026 (the rooms redesign, the owner: "when doing the gym workouts, you don't see yourself ... It's all very
     broken"): a page of the Workout room is no longer put in a window inside the room. stage() lifts it to <body> and marks it
     data-wk-full; workout-room.css lays it over the whole screen (tests/rooms-workout-20261224.test.cjs). */
  assert.match(JS, /if \(n\.parentNode !== D\.body\) D\.body\.appendChild\(n\);\n\s+if \(n\.getAttribute\('data-wk-full'\) !== k\) n\.setAttribute\('data-wk-full', k\);/);
  assert.ok(!/#mmOv\[data-w3emb\]|#mv-player\.mp\[data-w3emb\]|\.co-ov\[data-w3emb\]/.test(CSSW), 'no window rules for the workout pages left');
  /* changed 24 Dec 2026 (frame): a page opened from a room is its own full page over the room with its own Back; nothing is adopted */
  assert.ok(!/function adopt\(|className = 'w3-popwrap'/.test(JS), 'no page is squeezed under a widget any more');
  assert.match(JS, /const OVER = '\.r2-ov, #sheetwrap\.open, \[role="dialog"\], \[role="alertdialog"\], \[aria-modal="true"\], \.ld-shell';/, 'such a page is known as standing over the room');
  assert.match(JS, /if \(over\(\) \|\| Date\.now\(\) - \(over\.off \|\| 0\) < 400\) \{ over\.off = Date\.now\(\); return; \}/, 'its own Escape closes it, the room stays: one step');
  assert.match(JS, /undockPlayer\(\); undockMirror\(\);/, 'everything goes back when the room is left');
  assert.ok(!/data-w3emb="pop"|w3-popwrap/.test(CSSW), 'no framed pop-up window left in the styles');
  assert.ok(!/fstDoor/.test(JS) && /cycle: \['Cycle', 'Zyklus', 'Ciclo'\]/.test(JS), 'the cycle has its own room (Fasting left the tab on 19 Dec 2026)');
  /* changed 24 Dec 2026 (the rooms redesign): a workout's set-up is one page of the room (the front page steps aside), not a card under a row */
  assert.match(GY, /function openCard\(k\) \{ if \(k === 'mirror' \|\| k === 'hinge' \|\| WORK\.indexOf\(k\) < 0\) return; setView\('st:' \+ k\); \}/, 'a workout opens its own page in the room');
});

/* 13 Dec 2026, fourth pass (Emmanuel: "either the widget becomes bigger and the other stuff collapse away ... it needs to be intuitive and
   take you right to the right place"; "I can see the stick man doing the workout with me"; "recent fasts ... a click thingy to open") */
/* 13 Dec 2026, fifth pass (Emmanuel: "even just one click is too much ... everything ... in the same interface, and all they have to
   do is scroll down, almost like a checklist"): the cards are parked behind one switch; every room stands open in its widget */
t('24 Dec 2026: one room at a time from the bar; the parked card code (TILES) and the long page are gone', () => {
  assert.ok(!/const TILES|function tile\(|w3-tbtn|function setFocus\(/.test(JS), 'the parked cards are removed, not parked');
  assert.match(JS, /const roomHTML = k => '<section class="w3-room"'/, 'the section is the room: no card, no title in a box');
  assert.match(JS, /if \(slot && embOn\(k\)\) \{/, 'the room on screen is docked');
  assert.ok(!/data-w3a="unfocus"/.test(JS), 'no back arrow on a room: the bar switches'); assert.ok(JS.includes("k === 'cycle' ? '<button type=\"button\" class=\"w3-back\" data-w3b>'"), '1 Jan 2027: only the cycle, a page of Today, has one');
  assert.match(JS, /undock\(\); room = k; body\.innerHTML = '';/, 'switching gives the old room back before the new one is built');
  assert.match(JS, /if \(isOpen\(\)\) \{ paint\(\); return true; \}/, 'a workout that ends leaves the room where you were');
  const order = JS.match(/const ROOMS = \[([^\]]*)\]/)[1];
  ['shop', 'book', 'lib'].forEach(k => assert(!order.includes("'" + k + "'"), k + ' is gone'));
  for (const [f, attr] of [['water-door.js', 'data-wd="hist"'], ['sleep-door.js', 'data-sd="hist"']]) {
    const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert(src.includes(attr + ' aria-expanded="\' + histOn + \'"'), f + ': the history waits behind one row');
    assert.match(src, /HIST = \{ en: 'History', de: 'Verlauf', es: 'Historial' \}/);
    assert.match(src, /\(!histOn \? '' : /);
  }
});
/* 14 Dec 2026 (Emmanuel: "Everything happens in the same window, which is the widget"): the fourth pass's full screen is parked behind
   PLAYER_IN (true now: they play inside the Workout Lab widget); w3-cover stays for a workout started outside the widget room */
t('fourth pass, changed 14 Dec 2026: a workout and Mirror mode play inside the widget (full screen parked); ending it is one step back', () => {
  /* changed 24 Dec 2026 (the rooms redesign): full screen again (PLAYER_IN false), over the room's bar and the tab bar; ending it is
     still one step back to the room */
  assert.match(JS, /const PLAYER_IN = false;/);
  assert.match(JS, /H\.classList\.toggle\('w3-cover', on\);/);
  assert.match(JS, /if \(H\.classList\.contains\('w3-cover'\) \|\| Date\.now\(\) - \(cover\.off \|\| 0\) < 1500 \|\| Date\.now\(\) - \(stage\.off \|\| 0\) < 1500\) return;/);
  const CSSW = fs.readFileSync(path.join(__dirname, '..', 'redesign-ward.css'), 'utf8');
  assert.match(CSSW, /html\.w3-cover #rdWard3\{visibility:hidden!important/);
  assert.match(CSSW, /html\.w3-cover #rdDock\{visibility:hidden!important/, 'the tabs never cover the pause button');
  assert.ok(!/gy-shelf|gy-drawers/.test(CSSW), '24 Dec 2026: the old shelf is gone; the room\'s "More" rows are its own (gym-room.js)');
});
t('fourth pass: the fasting history waits behind one row', () => {
  const FD = fs.readFileSync(path.join(__dirname, '..', 'fast-door.js'), 'utf8');
  assert.match(FD, /data-fd="hist" aria-expanded="' \+ histOn \+ '"/);
  assert.match(FD, /\(!histOn \? '' : '<p class="ld-label">' \+ esc\(f\('week'\)\)/);
  assert.match(FD, /var HIST = \{ en: 'History', de: 'Verlauf', es: 'Historial' \};/);
});
