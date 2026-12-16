'use strict';
/* 10 Dec 2026, play without hands, third round (Emmanuel: "let's remove the double tap ... triple tap on the companion ... there should be
   a timer so you know how long you're supposed to do the movements ... like Apple ... then it closes, and now you're in the interface
   ... click on [the label], not stop ... change the control ... it assumes it just goes to playing the game mode ... the only time it
   starts the game is when you actually tap on the stream ... Maybe saying the words play"). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../ride-hands-free-core.js');
const hf = read('ride-hands-free.js'), jh = read('jelly-home.js');

/* 15 Dec 2026 (Emmanuel: "One click is just tickling it ... Double click is opening that settings ... Triple click is activating the
   gestures"): this test pinned "two taps on her are the menu, a moment later" (10 Dec). The owner changed exactly that: two taps on
   her now open her page. Three taps turning it on, the gaps and the distance are pinned as before. */
test('three quick taps on her, close together, turn it on; two open her page (a moment later), slow or far taps are first taps again', () => {
    const i = jh.indexOf('    function herTap(tap, src) {'), j = jh.indexOf('\n    }\n', i) + 6;
    assert.ok(i > 0 && j > i);
    const J = require('../jelly-home.js'), timers = [];
    const ctx = vm.createContext({ K: J.K, herTaps: J.herTaps, pageWait: J.pageWait, her: null, pageT: 0, pageBy: -1e9, swallowAt: -1e9, menuT: 0, crumbT: 0, bubT: 0, triAt: -1e9, S: { holo: true, on: true }, setHolo(v) { ctx.S.holo = v; }, lastTap: null, opened: 0, tickled: 0, tickle() { ctx.tickled++; },
        clearTimeout(id) { const t = timers.find(x => x.id === id); if (t) t.off = true; }, setTimeout(f, ms) { const t = { id: timers.length + 1, f, ms }; timers.push(t); return t.id; }, herPage() { ctx.paged = (ctx.paged || 0) + 1; },
        W: { LowiHandsFree: { quick: () => { ctx.opened++; return true; } }, LowiCompanion: { isOpen: () => false, close() { } } } });
    vm.runInContext(jh.slice(i, j), ctx);
    const tap = (x, t) => ctx.herTap({ x, y: 300, t }, 'water');
    assert.deepStrictEqual([tap(100, 0), tap(102, 300), tap(101, 600)], [1, 2, 3]); assert.strictEqual(ctx.opened, 1);
    assert.strictEqual(timers.length, 1, 'the second tap asked for her page'); assert.strictEqual(timers[0].off, true, 'and the third took that back: her page never opens under Play without hands');
    assert.strictEqual(timers[0].ms, 380, 'her page waits your own rhythm (300 ms) plus 80 ms');
    assert.strictEqual(ctx.S.holo, false, 'the menu steps aside'); assert.strictEqual(ctx.triAt, 600, 'the third tap is remembered, so its click does not start the ride');
    assert.deepStrictEqual([tap(100, 2000), tap(100, 2300), tap(100, 2800)], [1, 2, 1], 'a pause over 420 ms starts counting again');
    assert.deepStrictEqual([tap(100, 5000), tap(100, 5200), tap(260, 5400)], [1, 2, 1], 'a tap far away is not the third');
    assert.strictEqual(ctx.opened, 1);
    assert.ok(!jh.includes("menuT = setTimeout(() => { menuT = 0; setHolo(!S.holo, 'tap'); }, K.DBL_MS + 40)"), 'two taps on her are no longer the menu');
    assert.ok(!jh.includes('function tri3('), 'one counter for her taps');
});

test('with the menu up, a tap on her bubble starts the ride a moment later, so three taps there turn hands-free on instead', () => {
    const i = jh.indexOf("    W.addEventListener('click', e => {"), j = jh.indexOf('    }, true);', i) + 13;
    assert.ok(i > 0 && j > i);
    const later = [], b = { isConnected: true, clicked: 0, click() { this.clicked++; ctx.lis({ target: { closest: () => b }, timeStamp: 9999, preventDefault() { }, stopImmediatePropagation() { } }); } };
    const ctx = vm.createContext({ K: { TRI_GAP: 420, DBL_MS: 380, HOLD_MS: 520 }, S: { on: true }, bubT: 0, bubDn: 0, bubPass: false, triAt: -1e9, clearTimeout() { }, setTimeout: f => { later.push(f); return 1; },
        W: { addEventListener: (n, f) => { ctx.lis = f; } } });
    vm.runInContext(jh.slice(i, j), ctx);
    let stopped = 0; const click = t => ctx.lis({ target: { closest: () => b }, timeStamp: t, preventDefault() { }, stopImmediatePropagation() { stopped++; } });
    click(100); assert.strictEqual(stopped, 1, 'held back'); assert.strictEqual(later.length, 1); later.shift()(); assert.strictEqual(b.clicked, 1, 'then it goes on as before (the ride)');
    ctx.triAt = 1000; click(1100); assert.strictEqual(later.length, 0, 'the click of the third tap: nothing more');
    ctx.bubDn = 0; click(900); assert.strictEqual(later.length, 0, 'a long press: left to world-home');
});

test('the lock-in has a timer: the seconds left count down while it sees you, and it is long enough to watch', () => {
    const cal = C.calib('head', { hold: 2.5 }), m = { a: 0, size: 0.3, y: 0.5 };
    const face = { roll: 0, size: 0.3, ny: 0.1 };
    const keys = Object.keys(C.calib('head').out()); assert.ok(keys.includes('left') && keys.includes('tot'));
    let r = cal.step(null, 1 / 30); assert.strictEqual(r.left, 2.5, 'nothing seen: the full time is still to go'); assert.strictEqual(r.tot, 2.5);
    const head = C.read.head((() => { const lm = []; const F = C.F; lm[F.RO] = { x: 0.4, y: 0.45 }; lm[F.LO] = { x: 0.6, y: 0.45 }; lm[F.NOSE] = { x: 0.5, y: 0.52 }; lm[F.CHIN] = { x: 0.5, y: 0.61 }; return lm; })(), 1);
    for (let i = 0; i < 30; i++) r = cal.step(head, 1 / 30);
    assert.ok(Math.abs(r.left - 1.5) < 0.05, 'one second seen: 1.5 s left ' + r.left);
    for (let i = 0; i < 46; i++) r = cal.step(head, 1 / 30);
    assert.strictEqual(r.done, true); assert.strictEqual(r.left, 0);
    assert.strictEqual(C.calib('hand', { handHold: 2 }).out().tot, 2); assert.strictEqual(C.calib('hand').out().tot, C.CAL.handHold, 'without options: as before');
    assert.ok(hf.includes('const CALO = { hold: 2.5, handHold: 2 };') && hf.split(', CALO)').length - 1 >= 3, 'the app asks for the longer holds');
    assert.ok(hf.includes("if (!r.done && !r.fail && S.phase === 'on' && !tm) tm = t.left(Math.max(1, Math.ceil("), 'the seconds on the screen');
    for (const w of ["left: n => T(n + ' s', n + ' Sek.', n + ' s')", "wait: T('Waiting for you', 'Ich warte auf dich', 'Te espero')"]) assert.ok(hf.includes(w), w);
    assert.ok(hf.includes('now - S.doneT > 1800) { scanClose(); S.closedAt = now; close(); }'), 'it closes by itself');
});

test('turning it on never starts the ride: "play" said out loud does, or (where it cannot listen) the fast move held for two seconds', () => {
    const yes = [['play', 'en'], ["Let's play", 'en'], ['spielen', 'de'], ['los', 'de'], ['play', 'de'], ['jugar', 'es'], ['¡juega!', 'es'], ['play', 'es']];
    const no = [['display', 'en'], ['player one', 'en'], ['lost', 'de'], ['la playa', 'es'], ['los niños', 'es'], ['', 'en']];
    for (const [t, l] of yes) assert.strictEqual(C.heard(t, l), true, l + ' ' + t);
    for (const [t, l] of no) assert.strictEqual(C.heard(t, l), false, l + ' ' + t);
    assert.ok(hf.includes("S.goT = !voiceOk() && o.go && now - S.closedAt > 1500 && now > S.cool ? S.goT + dt : 0;") && hf.includes('if (S.goT > 2) {'), 'the hold only where it cannot listen, and two seconds');
    assert.ok(hf.includes("if (riding()) { const a = D.querySelector('#lwRide .lr-again');") && hf.includes('if (j && j.ride) j.ride();'), '"play": the ride at Home, Again on the score card');
    for (const w of ['Say “play” to ride.', 'Sag „spielen“, dann fährt sie los.', 'Di «jugar» para correr.']) assert.ok(hf.includes(w), w);
});

test('the microphone: only while the camera is on, shown in the pill, said on the page, never recorded by the app', () => {
    assert.ok(hf.includes("audio: false"), 'the camera never takes sound');
    assert.ok(hf.includes('S.gen++; const was = S.phase !== \'off\'; camOff(); voiceOff();') && hf.includes("S.gen++; camOff(); voiceOff();"), 'off and paused: it stops listening');
    assert.ok(hf.includes("if (!S.v.want && !S.open) voiceOn();") && hf.indexOf("if (!S.v.want && !S.open) voiceOn();") > hf.indexOf('if (S.cal) { scanStep(dt, now);'), 'it starts listening once it is on and locked in');
    assert.ok(hf.includes("if (mic.hidden === !!S.v.on) mic.hidden = !S.v.on;"), 'a mic in the pill while it listens');
    assert.ok(!/processLocally = true/.test(hf), 'never processLocally: it crashed the page in Chromium (10 Dec 2026)');
    assert.ok(!/MediaRecorder|captureStream|fetch\(|sendBeacon/.test(hf), 'nothing recorded or sent by the app');
    for (const w of ['your browser\\\'s speech recognition listens for “play”', 'may use its own online service', 'Online-Dienst', 'servicio en línea', 'LOWiSPIKE keeps nothing.', 'LOWiSPIKE speichert nichts.', 'LOWiSPIKE no guarda nada.']) assert.ok(hf.includes(w), w);
});

test('the pill: the way opens a switcher right there (Head, Eyes, Hand, Finger, Settings); a new way is locked in on the spot; Stop stops', () => {
    assert.ok(hf.includes('<button type="button" class="hf-swb" aria-haspopup="true" aria-expanded="false">') && hf.includes('<button type="button" class="hf-stop"></button>'), 'two buttons');
    assert.ok(hf.includes("b.querySelector('.hf-swb').addEventListener('click', e => { e.stopPropagation(); if (S.sw) swClose(); else swOpen(); });"));
    assert.ok(hf.includes("C.MODES.map(m => '<button type=\"button\" class=\"hfw-m\" data-mode=\"' + m + '\" aria-pressed=\"' + (m === md) + '\">'"), 'the four ways, the current one pressed');
    assert.ok(hf.includes("if (S.phase === 'on' && pref.mode === m) { S.keep = null; S.steer.reset(); scanOpen(); }"), 'only the new way is locked in');
    assert.ok(hf.includes("if (b.classList.contains('hfw-more')) { swClose(); open(); return; }"), 'Settings: the full page');
    assert.ok(/#hfSw \.hfw-m\{[^}]*min-height:64px/.test(hf) && /#hfDot>button\{[^}]*height:44px/.test(hf), 'real touch targets');
    for (const w of ["sw: T('Steer with', 'Lenken mit', 'Guiar con')", "swA: T('Change how you steer', 'Ändern, womit du lenkst', 'Cambiar con qué guías')"]) assert.ok(hf.includes(w), w);
});

test('three taps start it straight away; already on: its settings; a problem: the page that says it', () => {
    const i = hf.indexOf('    function quick() {'), q = hf.slice(i, hf.indexOf('\n    }\n', i));
    assert.ok(q.includes("if (S.phase === 'on' || S.phase === 'asking' || S.phase === 'loading') return open();") && q.includes('if (RM()) return open();') && q.includes('letGo(); start(false); return true;'));
    assert.ok(hf.includes("catch (e) { if (gen !== S.gen) return; camOff(); scanClose(); S.phase = 'off'; S.err = errOf(e); paint(); if (quiet) toast(tx().err[S.err]); else if (!S.open) open(); return; }"), 'no camera: the page says why');
    assert.ok(hf.includes("sc.style.pointerEvents = 'none'; setTimeout(() => { sc.style.pointerEvents = ''; }, 450);"), 'the third tap never presses the lock-in\'s buttons');
});

test('the voice comes from the one shared mic (mic-dictate.js LowiMic.recognizer), never a second copy', () => {
    const md = fs.readFileSync(path.join(__dirname, '..', 'mic-dictate.js'), 'utf8');
    assert.match(md, /function recognizer\(\) \{\s*if \(!SR \|\| engine\(\) !== 'native'\) return null;/, 'none where in-page recognition is missing or broken');
    assert.match(md, /engine: engine, recognizer: recognizer,/);
    assert.ok(hf.includes('r = SRec().recognizer();') && !/new \(SRec\(\)\)|webkitSpeechRecognition/.test(hf));
});
