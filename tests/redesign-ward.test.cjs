/* Redesign Phase 4 in place (11 Dec 2026, redesign-ward.js): the wardrobe works where it is and reuses the tested paths */
const assert = require('assert'), fs = require('fs'), path = require('path');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const JS = rd('redesign-ward.js'), CSS = rd('redesign-ward.css'), HTML = rd('index.html'), P2 = rd('redesign-p2.js');
const t = (n, f) => { try { f(); console.log('ok - ' + n); } catch (e) { console.error('not ok - ' + n); throw e; } };
t('loaded once, after Phase 2', () => { const a = HTML.indexOf('redesign-p2.js'), b = HTML.indexOf('<script src="redesign-ward.js'); assert(a > 0 && b > a); assert.strictEqual(HTML.split('<script src="redesign-ward.js').length, 2); assert.strictEqual(HTML.split('href="redesign-ward.css').length, 2); });
t('Phase 2 hands the wardrobe over, keeps its own as fallback', () => { assert(/LowiWardV3 && W\.LowiWardV3\.on\(\)\) \{ if \(v\) show\(false\); return W\.LowiWardV3\.show\(v\)/.test(P2)); assert(!P2.includes('W.LowiWardV3.isOpen())) wardShow(false)') /* 13 Dec 2026: the widget room is the fourth tab and opens from every tab, so leaving Home no longer closes it */); assert(/lowi\.redesign\.ward/.test(JS) && /rdward/.test(JS)); });
/* 12 Dec 2026 (lead, "too much, overwhelming"): the widgets come from one ORDER list (Water first, Library and Creator last) */
t('settings sit on top, then every widget of Mockup 2', () => { const h = JS.slice(JS.indexOf('function html()')); assert(h.indexOf('settings()') < h.indexOf('ORDER.map')); ['wFeel', 'wWater', 'wFast', 'wSleep', 'wMove', 'wShop', 'wBook', 'wKitchen', 'wLib'].forEach(w => assert(JS.includes(': ' + w + ',') || JS.includes(': ' + w + ' }'), w)); /* 13 Dec 2026 (Emmanuel, mockup 1 "build exactly"): Feelings first, Water and Fasting side by side, Move, Sleep, Shopping list, then the rest */ /* second pass the same day: the fridge, the cookbook and the library stand open, Creator left (the Studio is a tab) */ /* third pass: the order of a day, sleep first */ /* fourth pass (Emmanuel: shopping list, library and cookbook removed) */ /* 19 Dec 2026 (Emmanuel: "everything in there is unnecessary apart from the workout lab and the fridge"): two rooms, Kitchen and Workout Lab */ assert(/const ORDER = \['kitchen', 'move'\]/.test(JS)); });
t('actions reuse the tested paths in place', () => { ['doCheckin(v)', "call('LowiSpirit', 'water', v)", "call('LowiHomeBloomsV2', 'undoWater')", "call('LowiFastDoor', 'start')", "call('LowiFastDoor', 'end')", "call('LowiFastDoor', 'setGoal'", "call('LowiSleepDoor', 'setHours'", 'data-mv="quick"', "call('LowiKitchen', 'listAdd'", "call('LowiKitchen', 'listBought'", "call('LowiKitchen', 'listRemove'", 'W.FYV.urlFor', "call('LowiFyEmbed', 'openOut', p)"].forEach(s => assert(JS.includes(s), s)); });
t('Move offers the chair and the bed routines', () => { assert(/\['desk',/.test(JS) && /\['bed',/.test(JS)); });
t('no old pages from the widgets: the rooms open only inside their widgets (EMB), never over the room', () => { ["'LowiBook', 'open'", "goTab('foryou')"].forEach(s => assert(!JS.includes(s), s)); ["call('LowiWaterDoor', 'open')", "call('LowiFastDoor', 'open')", "call('LowiSleepDoor', 'open')", "call('LowiKitchen', 'open')"].forEach(s => { assert.strictEqual(JS.split(s).length, 2, s); const i = JS.indexOf(s); assert(i > JS.indexOf('const EMB = {') && i < JS.indexOf('const embOn'), s + ' only in EMB'); }); });
t('13 Dec 2026, third pass: each real room is moved into its widget and given back when the room closes', () => {
  assert(/r\.setAttribute\('data-w3emb', k\); slot\.appendChild\(r\);/.test(JS), 'the same element, moved in');
  assert(/clearInterval\(emb\.iv\); emb\.iv = setInterval\(dock, 700\);/.test(JS));
  assert(/undock\(\); clearInterval\(emb\.iv\); emb\.iv = 0;/.test(JS), 'given back on close');
  assert(/if \(k === 'sleep' && r\.classList\.contains\('night'\)\)/.test(JS), 'a running night stays full screen');
  /* 14 Dec 2026: the player docks through the Workout Lab's stage (STAGE), the same element moved in */
  assert(/\['player', \(\) => \{ const p = D\.getElementById\('mv-player'\); return p && p\.classList\.contains\('on'\) \? p : null; \}/.test(JS), 'a started workout plays in the widget');
  assert(/ORDER\.forEach\(k => \{ if \(embOn\(k\)\) return;/.test(JS), 'a repaint never redraws a room');
  const CSSW = require('fs').readFileSync(require('path').join(__dirname, '..', 'redesign-ward.css'), 'utf8');
  assert(/#rdWard3 \[data-w3emb\]\{position:relative!important/.test(CSSW));
  assert(/#rdWard3 \.ld-shell\[data-w3emb\]>\.ld-head\{display:none\}/.test(CSSW));
});
t('nothing new is stored', () => { assert(!/localStorage\.setItem\((?!'lowi\.redesign\.ward')/.test(JS)); });
t('glass look, safe areas, 16px input (no iOS zoom)', () => { assert(/backdrop-filter/.test(CSS) && /safe-area-inset-top/.test(CSS) && /safe-area-inset-bottom/.test(CSS)); assert(/\.w3-add input\{[^}]*font-size:16px/.test(CSS)); });
t('loads in node without a DOM', () => { require('../redesign-ward.js'); });
/* 13 Dec 2026 mockup 1: the six everyday widgets stand open with their own controls, and keep their teal glass in Dark (true black) */
t('mockup 1: open widgets with their controls', () => { ["'+½'", "'+1'", "data-v=\"bottle\"", 'Stop fast', 'w3-ring', 'w3-glass', 'w3-play', 'w3-streak', "[5, 6, 7, 8, 9]", "case 'sleepSet'", 'Add item', 'LowiPortrait.own'].forEach(s => assert(JS.includes(s), s)); });
t('mockup 1: the glass keeps its teal under true black (data-tb-keep)', () => { const blk = CSS.slice(CSS.indexOf('mockup 1 look')); assert(/html:not\(\[data-tb-keep\]\) #rdWard3 \.w3\{/.test(blk)); assert(require('../true-black-core.js').skipSelector('html:not([data-tb-keep]) #rdWard3 .w3')); });
t('a tab: no extra round Back over the widget room', () => { assert(JS.includes("el.setAttribute('data-rda', 'skip')")); assert(/html\.rd-p1[^{]*#rdWard3 \.w3-close\{display:none\}/.test(CSS)); });

t('13 Dec 2026, second pass: nothing to pull, no way back to the classic buttons, the content is in the widgets', () => {
  assert(!/w3-grab|w3-grip/.test(JS.slice(JS.indexOf('function build()'))), 'no grab bars: a tab is not pulled');
  assert(!/data-w3a="old"/.test(JS.slice(JS.indexOf('function html()'), JS.indexOf('function paint()'))), 'no Classic buttons link');
  assert(!/touchend/.test(JS.slice(JS.indexOf('function build()'), JS.indexOf('function show(v)'))), 'no swipe-to-close');
  assert(/return pane\('kitchen'/.test(JS) && /return pane\('book'/.test(JS) && /return pane\('lib'/.test(JS), 'fridge, cookbook and library are open panes');
  assert(/OPEN = ORDER\.slice\(\)/.test(JS));
});
/* 13 Dec 2026, later (Emmanuel: "every interface that we created, all the bits and pieces should now be within a widget, within the
   widget room" and taps that "scroll up or down") */
t('Mirror mode, a page opened from a widget and the Period page stay inside the widget room', () => {
  const CSSW = fs.readFileSync(path.join(__dirname, '..', 'redesign-ward.css'), 'utf8');
  const GY = fs.readFileSync(path.join(__dirname, '..', 'gym-room.js'), 'utf8');
  /* 14 Dec 2026: Mirror mode docks through the Workout Lab's stage (STAGE in redesign-ward.js) with the player, the coach and the
     celebration; tests/widget-gym-inline-20261214.test.cjs pins the details */
  assert.match(JS, /\['mirror', \(\) => \{ const m = D\.getElementById\('mmOv'\);/, 'Mirror mode docks into the Workout Lab widget');
  assert.match(JS, /n\.setAttribute\('data-w3emb', k\); ps\.appendChild\(n\);/);
  assert.match(CSSW, /#rdWard3 #mmOv\[data-w3emb\]\{position:relative!important/);
  assert.match(JS, /function adopt\(n, host\)/, 'a full-screen page opened by a tap in a widget is placed under that widget');
  assert.match(JS, /if \(cs\.position !== 'fixed' \|\| cs\.display === 'none' \|\| r\.width < innerWidth \* \.8 \|\| r\.height < innerHeight \* \.6\) return;/);
  assert.match(JS, /POP_NEVER = '#rdWard3,#cshWrap,#rdDock,#rdStudio,\.lsp,#r2gate/, 'never the store page, the account form, the camera sheet or the tabs');   /* changed 20 Dec 2026 (lead): the camera sheet is never placed inside a widget */
  assert.match(JS, /undockPlayer\(\); undockMirror\(\); unpop\(\);/, 'everything goes back when the widget room closes');
  assert.match(CSSW, /#rdWard3 \[data-w3emb="pop"\]\{position:relative!important/);
  assert.match(JS, /W\.LowiCycleDoor\.isOpen\(\) \? c : D\.getElementById\('fstDoor'\)/, 'Period and fasting swap inside one widget');
  assert.match(GY, /if \(row && row !== scr\) \{ row\.insertAdjacentHTML\('afterend', h\); return; \}/, 'a machine card opens right under its row');
});

/* 13 Dec 2026, fourth pass (Emmanuel: "either the widget becomes bigger and the other stuff collapse away ... it needs to be intuitive and
   take you right to the right place"; "I can see the stick man doing the workout with me"; "recent fasts ... a click thingy to open") */
/* 13 Dec 2026, fifth pass (Emmanuel: "even just one click is too much ... everything ... in the same interface, and all they have to
   do is scroll down, almost like a checklist"): the cards are parked behind one switch; every room stands open in its widget */
t('fifth pass: every room open on one page, no cards, no ‹ (the card code is parked behind TILES)', () => {
  assert.match(JS, /const TILES = false;/);
  assert.match(JS, /return settings\(\) \+ '<div class="w3-grid">' \+ ORDER\.map\(k => embOn\(k\) \? \(TILES \? tile\(k\) : embPane\(k\)\) : WG\[k\]\(\)\)/);
  assert.match(JS, /if \(!embOn\(k\) \|\| \(TILES && k !== focus\)\) continue;/, 'every room is docked');
  assert.match(JS, /\(TILES \? '<button type="button" class="w3-back" data-w3a="unfocus"/, 'no back arrow on a room');
  assert.match(JS, /if \(TILES\) ORDER\.forEach\(k => \{ if \(!embOn\(k\)\) return;[^\n]*sec\.outerHTML = tile\(k\)/, 'a repaint never rebuilds a docked room');
  assert.match(JS, /if \(isOpen\(\) && !TILES\) \{ paint\(\); return true; \}/, 'a workout that ends leaves the page where you were');
  const order = JS.match(/const ORDER = \[([^\]]*)\]/)[1];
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
  assert.match(JS, /const PLAYER_IN = true;/);
  assert.match(JS, /H\.classList\.toggle\('w3-cover', on\);/);
  assert.match(JS, /if \(H\.classList\.contains\('w3-cover'\) \|\| Date\.now\(\) - \(cover\.off \|\| 0\) < 1500 \|\| Date\.now\(\) - \(stage\.off \|\| 0\) < 1500\) return;/);
  const CSSW = fs.readFileSync(path.join(__dirname, '..', 'redesign-ward.css'), 'utf8');
  assert.match(CSSW, /html\.w3-cover #rdWard3\{visibility:hidden!important/);
  assert.match(CSSW, /html\.w3-cover #rdDock\{visibility:hidden!important/, 'the tabs never cover the pause button');
  assert.match(CSSW, /\[data-w3emb="move"\] \.gy-shelf/, 'no second menu row in the Workout Lab widget');
});
t('fourth pass: the fasting history waits behind one row', () => {
  const FD = fs.readFileSync(path.join(__dirname, '..', 'fast-door.js'), 'utf8');
  assert.match(FD, /data-fd="hist" aria-expanded="' \+ histOn \+ '"/);
  assert.match(FD, /\(!histOn \? '' : '<p class="ld-label">' \+ esc\(f\('week'\)\)/);
  assert.match(FD, /var HIST = \{ en: 'History', de: 'Verlauf', es: 'Historial' \};/);
});
