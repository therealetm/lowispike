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
  /* 27 Dec 2026 (XP made visible): the call also hands the celebration the extra XP lines ("+15 XP · moved after a meal"), so the
     done screen shows every amount this workout paid. One Done, one tap back to the room: unchanged. */
  assert.match(IX, /let mfLive = false; celebrateSession\(min, big, [^;]*\(\) => \{ if \(mfLive && !P && \$\("#mv-player\.on \.mv-done"\)\) closePlayer\(\); \}, complete, \{lines\}\); mfLive = true;/);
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

/* ---------- 24 Dec 2026, the tester's findings on the Workout room (fix round) ---------- */
const vm = require('vm');
const MSC = require('../my-stats-core.js'), MB = R('move-bubble.js'), MBC = R('move-bubble.css'), HC = require('../mirror-hinge-core.js'), MMC = R('mirror-move-core.js');
function gym(withCore, sessions) {
  const store = { 'lowispike.move.v1': JSON.stringify({ sessions }) };
  const W = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem() { } } }; W.window = W;
  if (withCore) W.LowiMyStatsCore = MSC;
  const D = { documentElement: { lang: 'en' }, addEventListener() { }, querySelector: () => null };
  vm.runInNewContext(GY, { window: W, document: D, localStorage: W.localStorage });
  return W.LowiGym;
}

test('ONE number and ONE goal: the Workout front page counts today\'s minutes exactly as Today does (my-stats-core), goal 20', () => {
  const now = Date.now(), day = MSC.dayKey(now);
  /* 215 s: the old page said 3 (floor) of 10, Today said 4 (rounded) of 20 */
  for (const sessions of [[{ ts: now, day, moved: 215 }], [{ ts: now, day, moved: 90 }, { ts: now, day, moved: 100 }, { ts: now - 3 * 864e5, moved: 999 }], [], [{ ts: now, day, moved: 1500 }]]) {
    const want = (MSC.collect({ move: { sessions } }, now).days[day] || { moveMin: 0 }).moveMin;
    for (const core of [true, false]) {
      const G = gym(core, sessions), tm = G.todayMove({ moved: 3, goal: 10 });
      assert.strictEqual(tm.moved, want, 'minutes as Today counts them' + (core ? '' : ' (the mirrored rule)'));
      assert.strictEqual(tm.goal, MSC.MOVE_MIN, 'the goal is Today\'s goal');
      const out = G.html({ name: k => k, mins: 10, moved: 3, goal: 10, streak: 0, days: [] });
      assert.ok(out.includes('>' + want + ' of ' + MSC.MOVE_MIN + ' minutes<'), 'the page shows it: ' + want + ' of ' + MSC.MOVE_MIN);
    }
  }
  assert.strictEqual(MSC.MOVE_MIN, 20);
  assert.ok(!/LowiCoach\.goal\(\)/.test(GY), 'the coach\'s session length is no second goal');
});

test('Steps today: the reward line shows inside the screen, beside the page\'s Back, never off the top edge', () => {
  assert.match(MB, /D\.querySelector\('#mv-screen \.wk-opts'\)/);
  assert.match(MB, /D\.querySelector\('#mv-screen \.wk-back'\)/, 'beside the page\'s Back button');
  assert.match(MB, /row \? br2\.top \+ 6 : room \? Math\.max\(8, Math\.min\(floor, cr\.bottom \+ 8\)\) : seen \? Math\.max\(8, r\.top - 30\) : W\.innerHeight \* \.42/, 'no visible anchor: the middle, not the top edge');
  assert.match(MBC, /\.wm-float\.wm-inroom \{[^}]*font-size: 16px/);
  assert.ok(!/\.wm-float \{[^}]*font-size: 13px/.test(MBC), 'nothing under 14 px');
});

test('the room has no box of its own inside the frame, and the questions\' Next bar paints nothing', () => {
  assert.match(GC, /html:root:root body #mv-screen#mv-screen\.gym\.gym\[data-w3emb\] \{ background: none !important; background-color: transparent !important; background-image: none !important;/);
  const foot = (CC.match(/\.co-onb \.co-foot \{[^}]*\}/) || [''])[0];
  assert.ok(foot && /background: none;/.test(foot) && !/#071d27/.test(foot), 'no darker strip behind Next');
});

test('the player\'s own labels and the safety tip exist in English, German and Spanish', () => {
  const a = IX.indexOf('function bodyStripHTML(){'), b = IX.indexOf('function finish(', a), P = IX.slice(a, b > a ? b : a + 30000);
  for (const [en, de, es] of [['Working', 'Hier arbeitet', 'Trabajan'], ['Up next:', 'Als Nächstes:', 'Ahora viene:'], ['In your body', 'In deinem Körper', 'En tu cuerpo'], ['Getting ready', 'Gleich geht es los', 'Preparándote'],
    ['Close this tip', 'Tipp schließen', 'Cerrar este consejo'], ['Sturdy chair, feet flat.', 'Stabiler Stuhl, Füße flach auf dem Boden.', 'Silla firme, pies planos en el suelo.'], ['Clear space, steady shoes.', 'Platz frei machen, feste Schuhe.', 'Espacio libre, calzado firme.'],
    ['Stop if anything hurts or you feel dizzy.', 'Hör auf, wenn etwas wehtut oder dir schwindelig wird.', 'Para si algo duele o te mareas.'], ['Get ready', 'Mach dich bereit', 'Prepárate'], ['Warm-up', 'Aufwärmen', 'Calentamiento']])
    assert.ok(P.includes('mvL("' + en + '", "' + de + '", "' + es + '")'), en);
  assert.ok(!/aria-label="Dismiss tip"|<span>Working<\/span>|"Up next: <b>"|>Getting ready</.test(P), 'no bare English chrome left');
  /* every "In your body" title and kind has its German and Spanish */
  const body = IX.slice(IX.indexOf('const BODY = {'), IX.indexOf('const bodyTrack = '));
  const tr = JSON.parse(IX.slice(IX.indexOf('const BODY_TR = ') + 16, IX.indexOf('};', IX.indexOf('const BODY_TR = ')) + 1));
  const want = new Set(); body.replace(/\b[kt]:"([^"]+)"/g, (m, s) => { want.add(s); return m; });
  assert.ok(want.size > 30);
  for (const s of want) assert.ok(Array.isArray(tr[s]) && tr[s].length === 2 && tr[s].every(Boolean), 'translated: ' + s);
  assert.ok(want.has('Calves switch on') && tr['Calves switch on'][0] === 'Die Waden schalten sich ein');
});

test('the camera chooser names the bed workout as its tile does, in all three languages', () => {
  for (const n of ['In bed', 'Im Bett', 'En la cama']) { assert.ok(GY.includes("'" + n + "'"), 'tile: ' + n); assert.ok(new RegExp('[“„«]' + n + '[”“»]').test(MMC), 'chooser: ' + n); }
  assert.ok(!/In-Bed-Training|In-Bed Training/.test(MMC));
});

test('deadlift set-up: three styles in plain words with the proper name small beside, nothing clipped, the buttons always in view', () => {
  const plain = { en: ['Straight legs', 'Classic', 'Wide feet'], de: ['Gestreckte Beine', 'Klassisch', 'Breite Füße'], es: ['Piernas rectas', 'Clásico', 'Pies separados'] };
  for (const l of ['en', 'de', 'es']) HC.VORDER.forEach((k, i) => assert.strictEqual(HC.txt(HC.VARIANTS[k].p, l), plain[l][i]));
  assert.match(MH, /<b>' \+ esc\(HC\.txt\(V\.p, l\)\) \+ '<\/b><small>' \+ esc\(HC\.txt\(V\.w, l\)\) \+ '<\/small>/);
  assert.match(WK, /#mmOv \.mh-vb \{[^}]*white-space: normal !important/, 'a long word wraps, it is not cut');
  assert.match(WK, /#mmOv \.mm-sheet:not\(\.mm-ask\) \.mm-panel:has\(\.mm-steps\) \{ max-height: 100% !important; overflow-y: auto !important;/);
  assert.match(WK, /\.mm-panel:has\(\.mm-steps\) > \.mm-acts \{ position: sticky !important; bottom: 0 !important;/);
});

test('Start my day: the button says the truth, one Back per page, plain words instead of jargon', () => {
  assert.match(GY, /startDayNew: \['6 short questions, then 4 quick checks', '6 kurze Fragen, dann 4 kurze Checks', '6 preguntas cortas y 4 pruebas rápidas'\]/);
  assert.match(CO, /\[0, 1, 2, 3, 4, 5\]\.map/, 'six pages');
  assert.match(CO, /tIntro: \['4 quick checks'/);
  assert.ok(!/class="co-b2" data-coach="obback"/.test(CO), 'no worded Back beside the round one');
  assert.match(CO, /const xBtn = back => '<button type="button" class="co-x" data-coach="' \+ \(back \? 'obback' : 'close'\)/);
  assert.match(CO, /ov\(xBtn\(i > 0\) \+ dots/);
  const T = CO.slice(CO.indexOf('const T = {'), CO.indexOf('const t = (k, v) =>'));
  assert.ok(!/only the dose changes|nur die Menge|solo cambia la dosis|Day A|Tag A|Día A|'Split'|Waist|Taille|Cintura/.test(T), 'no jargon left in the questions');
  assert.match(T, /waist: \['Around your belly \(cm\)', 'Bauchumfang \(cm\)', 'Contorno de barriga \(cm\)'\]/);
  assert.match(T, /mSplit: \['Two days taking turns', 'Zwei Tage im Wechsel', 'Dos días que se turnan'\]/);
});

test('"A book while you move" wears the room\'s look: words for the state, one worded button, chapters as rows, three languages', () => {
  const a = IX.indexOf('function roomHTML(){'), F = IX.slice(a, IX.indexOf('function chaptersSheet(){', a));
  assert.ok(a > 0 && F.length > 500);
  assert.match(IX, /book: window\.R3W \? \(R3W\.roomHTML \? R3W\.roomHTML\(\) : R3W\.rowHTML\(\)\) : ""/);
  assert.match(F, /L\("Turn the book on", "Buch einschalten", "Activar el libro"\)/); assert.match(F, /L\("Turn the book off", "Buch ausschalten", "Apagar el libro"\)/);
  assert.match(F, /class="wk-pri wk-bk-tg" data-r3w="book"/); assert.match(F, /class="wk-opt' \+ \(i === cur \? " on" : ""\) \+ '" data-r3w="goto"/);
  assert.ok(!/r3w-sw|r3w-ico|class="card/.test(F), 'no small switch, no gold book tile, no card in a card');
  const bk = GC.split('\n').filter(l => /\.wk-bk/.test(l)).join('\n');
  assert.ok(bk.length > 200); for (const m of bk.matchAll(/font-size: (\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 14, 'nothing under 14 px: ' + m[1]);
  assert.ok(!/#caa15a|#e5c47f|#8c6418/i.test(bk), 'no gold');
});

test('the Walk player shows no step number it did not count', () => {
  const a = IX.indexOf('function bodyTick(){'), F = noc(IX.slice(a, IX.indexOf('function countMove(', a))), w = noc(IX.slice(IX.indexOf('function msWhen(m, Q){'), IX.indexOf('function bodyStripHTML(){')));
  assert.ok(!/P\.steps/.test(F), 'the counter line never prints the clock\'s guess');
  assert.match(F, /mvL\("Steps: not counted", "Schritte: nicht gezählt", "Pasos: no contados"\)/);
  assert.ok(w.length > 100 && !/Q\.steps/.test(w), 'a milestone says the time, not a guessed step count');
});
