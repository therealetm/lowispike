'use strict';
/* 24 Dec 2026, the rooms redesign, the Workout room. The owner: "when doing the gym workouts, you don't see yourself. It doesn't really
   work accordingly. It's all very broken ... An 80-year-old person would know how to use it, and an 8-year-old ... that thing didn't
   even work with the step tracker alternative that we made."
   What is pinned here: the room's front page (one "Start my day", the workouts as pictures with plain names, today's true numbers),
   a workout that takes the whole screen with worded buttons, camera workouts where the person's own picture is the big thing and
   nothing lies on it, an X that asks before it ends (from 3 minutes, and saves what was done), one Done back to the room, pages that
   go one step back, and the steps the person says themselves. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const IX = R('index.html'), GY = R('gym-room.js'), GC = R('gym-room.css'), WK = R('workout-room.css'), MM = R('mirror-move.js');
const MH = R('mirror-hinge.js'), CO = R('coach.js'), CC = R('coach.css'), MF = R('move-finish.js'), MFC = R('move-finish.css'), WARD = R('redesign-ward.js');
const noc = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('front page: one filled "Start my day", the workouts as tiles with a picture and words, More as worded rows', () => {
  assert.match(GY, /<button type="button" class="wk-pri wk-day" data-coach="start"/);
  assert.strictEqual((GY.match(/class="wk-pri wk-day"/g) || []).length, 1, 'one primary action');
  assert.match(GY, /class="wk-tiles"/); assert.match(GY, /class="wk-rows"/);
  for (const k of ['desk', 'seat', 'walk', 'lift', 'bed', 'mirror', 'hinge']) assert.ok(new RegExp("\\b" + k + ": \\(\\) => SV\\(").test(GY) || new RegExp("\\b" + k + ": ").test(GY), k + ' has a picture');
  assert.match(GY, /'data-mm="open"' : k === 'hinge' \? 'data-mm="hinge"' : /, 'the camera workouts are tiles like the others, not a second door');
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(GY), 'line pictures, no emoji');
});

test('every word of the room exists in English, German and Spanish; "Mirror" is said in plain words', () => {
  const S = GY.slice(GY.indexOf('const S = {'), GY.indexOf('const t = (k, v) =>'));
  const rows = S.match(/\b\w+: \[[^\]]*\]/g) || [];
  assert.ok(rows.length > 60, 'the room has its own table of words');
  for (const r of rows) { const n = (r.match(/'(?:[^'\\]|\\.)*'/g) || []).length; assert.strictEqual(n, 3, 'three languages: ' + r.slice(0, 50)); }
  assert.match(S, /mirror: \['With my camera', 'Mit meiner Kamera', 'Con mi cámara'\]/);
  assert.match(MM, /'Workout with my camera'/);
  assert.ok(!/Mirror mode/.test(S), 'no "Mirror mode" on the room\'s front page');
});

test('today is true: minutes of the goal, the week\'s days, the streak, read from what was saved', () => {
  assert.match(GY, /class="wk-today"/); assert.match(GY, /class="wk-num"/); assert.match(GY, /class="wk-days"/); assert.match(GY, /class="wk-streak"/);
  assert.match(IX, /LowiGym\.shelf\(\{/, 'the room is drawn from the Move state on every refresh');
  assert.match(GY, /W\.LowiGym = \{ html, shelf, after,/);
});

test('steps: the person says one of three ranges; what they said last today is what the room shows', () => {
  assert.match(GY, /const SAID = 'lowi\.steps\.said\.v1';/);
  assert.match(GY, /stepsNow/);
  assert.match(GY, /'How many steps did you walk today\?'/);
  assert.match(GY, /LOWiSPIKE does not count your steps\. It takes your word\./, 'honest: nothing here pretends to count');
});

test('pages inside the room: one worded Back, Escape is one step, Safety notes is a page of the room', () => {
  assert.match(GY, /class="wk-back" data-gym="x">' \+ ART\.back\(\) \+ '<span>' \+ esc\(t\('back'\)\) \+ '<\/span>/);
  assert.match(GY, /\['steps', 'history', 'gear', 'parts', 'book', 'safety'\]/);
  assert.match(GY, /e\.preventDefault\(\); e\.stopImmediatePropagation\(\); closeCard\(\);/);
  for (const k of ['safe1', 'safe2', 'safe3', 'safe4', 'safe5']) assert.ok(GY.includes(k + ': ['), k);
});

test('the room\'s look: navy to teal glass, the one accent, nothing under 14 px, 48 px targets, a focus ring', () => {
  const css = noc(GC);
  assert.ok(css.includes('#5eead4') && /rgba\(94, ?234, ?212, ?\.38\)/.test(css));
  assert.ok(!/#2a2219|#17130e|#d9b26a|#f3d99c|#ffc456|#ffe6a0|#c9a15a/i.test(css), 'no brown or gold of the old gym');
  const sizes = (css.match(/font-size:\s*(\d+(?:\.\d+)?)px/g) || []).map(s => parseFloat(s.replace(/[^\d.]/g, '')));
  assert.ok(sizes.length > 10 && Math.min(...sizes) >= 14, 'smallest text is ' + Math.min(...sizes));
  assert.match(css, /outline:\s*2px solid #5eead4/);
  assert.match(css, /min-height:\s*(48|52|56)px/);
  assert.match(css, /prefers-reduced-motion/);
});

test('a workout takes the whole screen: lifted to <body>, fixed edge to edge, above the bar and the tabs', () => {
  assert.match(WARD, /const PLAYER_IN = false;/);
  assert.match(WARD, /if \(n\.parentNode !== D\.body\) D\.body\.appendChild\(n\);/);
  assert.match(WARD, /H\.classList\.toggle\('w3-cover', on\);/);
  assert.match(R('redesign-ward.css'), /html\.w3-cover #rdDock\{visibility:hidden!important/);
  assert.match(WK, /#mv-player \{ position: fixed !important; inset: 0 !important;/);
  assert.match(IX, /<link rel="stylesheet" id="wkCss" data-tb-keep href="workout-room\.css\?v=/, 'kept teal: the black look\'s rewriter skips it');
  assert.match(R('sw.js'), /"workout-room\.css"/, 'cached for offline');
  for (const f of ['gym-room.css', 'coach.css', 'move-finish.css']) assert.ok(new RegExp('<link[^>]*data-tb-keep[^>]*href="' + f.replace('.', '\\.')).test(IX), f + ' keeps its colours');
});

test('the player: worded Pause, Next and + 5 min, the name of the move, a big timer, the figure in its own box', () => {
  assert.match(IX, /const MVW = \{pause:\(\) => mvL\("Pause", "Pause", "Pausa"\), resume:\(\) => mvL\("Go on", "Weiter", "Seguir"\), next:\(\) => mvL\("Next", "Nächste", "Siguiente"\)/);
  assert.match(IX, /class="mp-wrap wkp"/);
  for (const c of ['wkp-top', 'wkp-stage', 'wkp-side', 'wkp-ctrl', 'wkp-main']) assert.ok(IX.includes(c), c);
  assert.match(WK, /#mv-player #mv-block \{[^}]*font-size: 60px !important/);
  assert.match(WK, /#mv-player \.wkp-ctrl [^{]*\{[^}]*min-height: 56px !important/);
  assert.match(WK, /\(min-width: ?700px\) and \(min-aspect-ratio: ?1\/1\)/, 'iPad on its side: figure left, controls right');
});

test('the X asks before ending from 3 minutes and saves what was done; Back on the question is "Keep going"', () => {
  assert.match(IX, /function endAsk\(\)\{ if \(!P\) return; if \(P\.moved < 180\) \{ quitNow\(\); return; \}/, 'under 3 minutes there is nothing to lose: it leaves at once (owner, 29 Nov 2026)');
  assert.match(IX, /"End this workout\?", "Training beenden\?", "¿Terminar el entreno\?"/);
  assert.match(IX, /"Keep going", "Weitermachen", "Seguir"/);
  assert.match(MM, /const ASK_S = 180;/, 'the camera workouts follow the same rule');
  assert.match(MM, /function askEnd\(\)/); assert.match(MM, /data-mm="keep"/); assert.match(MM, /data-mm="endsave"/);
  assert.match(MM, /if \(force !== true && asking\) return keepGoing\(\);/);
  assert.match(MM, /complete: s\.early \? false : true/, 'an early end is saved as it was: not as a finished routine');
});

test('the done screen has one Done; it closes the page under it too, so one tap is back in the room', () => {
  assert.match(R('move-finish-core.js'), /more: \{ en: 'Done', de: 'Fertig', es: 'Listo' \}/);
  assert.match(IX, /let mfLive = false; celebrateSession\(min, big, [^;]*\(\) => \{ if \(mfLive && !P && \$\("#mv-player\.on \.mv-done"\)\) closePlayer\(\); \}, complete\); mfLive = true;/);
  assert.ok(!/tap anywhere/i.test(noc(MF)), 'no "tap anywhere": the button says what it does');
  assert.match(MH, /data-mm="close">' \+ esc\(T\('Done', 'Fertig', 'Listo'\)\)/);
  assert.ok(noc(MFC).includes('#5eead4') && !/#ffc456|#ffe6a0|#d9b26a/i.test(MFC));
});

test('camera workouts: your own picture is the big thing, mirrored, and nothing lies on it', () => {
  assert.match(WK, /#mmOv \.mm-video \{ object-fit: cover !important; transform: scaleX\(-1\) !important;/);
  assert.match(WK, /#mmOv \.mm-pill \{ grid-row: 2 !important;[^}]*position: static !important;/, 'the instruction has its own row above the picture');
  assert.match(WK, /#mmOv \.mm-card \{[^}]*position: static !important/, 'the controls have their own row under it');
  assert.match(WK, /#mmOv \.mh-burst, #mmOv \.mh-orb, #mmOv \.mh-cells \{ display: none !important; \}/, 'never a second creature on the picture');
  assert.match(MM, /a = o\.solid \? 1 : 0\.12/, 'the outline over the camera is a faint guide, the person stays seen');
  assert.match(MM, /class="mm-note mm-safe"/, 'one safety line in the set-up');
});

test('camera refused: plain words and one way forward; the workout also runs without a camera', () => {
  assert.match(MM, /'The camera is not on'/);
  assert.match(MM, /'Follow without camera'/);
  assert.match(MM, /'Try again'/);
});

test('coach pages: full page in the same look, corner X, Escape one question back, the list stays where it was', () => {
  assert.match(CC, /\.co-ov \{ position: fixed; inset: 0;/);
  assert.ok(noc(CC).includes('#5eead4') && !/#ffc456|#d9b26a|#2a2219/i.test(CC));
  assert.match(CO, /if \(OB && OV\.classList\.contains\('co-onb'\) && OB\.i > 0\) \{ obRead\(\); OB\.i--; obPaint\(\); \} else ovClose\(\);/);
  assert.match(CO, /pgKey/, 'a repaint of the same page keeps its scroll position and focus');
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u{25B6}]/u.test(CO), 'no emoji, no bare triangle as a button');
  assert.match(CO, /lv1: \[/); assert.match(CO, /lv3: \[/);
});

test('walk test: when the phone does not count, the page says so and the person types the number', () => {
  assert.match(CO, /TS\.motOk = false;/);
  assert.match(CO, /'This phone is not counting\. Count your steps yourself\.'/);
  assert.match(CO, /id="coSteps"/, 'the counted number can always be corrected by hand');
});

test('every full page hands its corner button to the app\'s one Back arrow (no two arrows)', () => {
  assert.match(WK, /:is\(#mv-player, ?#mmOv, ?\.co-ov, ?\.mf-celebrate\) \.lw-bx-src ?\{ ?opacity: ?0 ?!important;/);
  assert.match(IX, /class="mv-icon mp-x wkp-x" data-mv="end-ask" data-bx/);
  assert.match(MF, /class="mf-x" data-bx/);
});
