'use strict';
/* Dec 7 2026, the stream ride's finish (Emmanuel: "There should be a timer ... But that timer doesn't even get saved ... when you hit one
   of those red stuff, that should actually make you lose like a couple of coins, you know, just like Super Mario ... the end needs to
   be way more grandiose ... Where is the scoring board? ... ich habe den neuen Level geknackt ... diamonds or medals ... some of the
   points going into the overall points ... the camera movement is so weird at the end ... after like a few seconds of you seeing the
   scoreboard [it] disappears, and then it auto plays ... the autoplay shows every variation of how this game can be played").
   stream-ride.js: the time, the light a bump costs, the light coming back, the end card, the best rides, the XP for the total, the
   end camera, the fireworks and the autoplay. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sr = read('stream-ride.js'), css = read('stream-ride.css'), snd = read('stream-ride-sound.js');
const body = name => { const i = sr.indexOf('function ' + name + '('); assert.ok(i > 0, name); return sr.slice(i, sr.indexOf('\n}\n', i) + 2); };
const line = name => { const i = sr.indexOf('function ' + name + '('); assert.ok(i > 0, name); return sr.slice(i, sr.indexOf('\n', i)); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plain = x => JSON.parse(JSON.stringify(x));   /* values made in a vm context have that context's prototypes */

test('the time: shown in tenths while she rides, and never kept anywhere', () => {
    const fmt = vm.runInNewContext(line('fmtT') + '; fmtT');
    assert.deepStrictEqual(plain([0, 9.96, 61.27, 151.35, -3, 600].map(fmt)), ['0:00.0', '0:09.9', '1:01.2', '2:31.3', '0:00.0', '10:00.0']);
    assert.ok(line('clockTick').includes("if (G.tq >= .1 && el.time) { G.tq = 0; el.time.textContent = fmtT(G.time); }"), 'the chip changes ten times a second, not every frame');
    assert.ok(sr.includes("G.mode = 'ride'; G.t = 0; G.clock = true; G.jp0 = null; G.camP.copy(CAM.position);"), 'it starts when the ride does (10 Dec: the camera has flown to its place behind her)');
    assert.ok(body('finish').includes('G.clock = false;'), 'and stops at the finish');
    assert.ok(sr.includes('<div class="lr-chip lr-time" aria-hidden="true">'), 'a chip in the HUD');
    const b = body('bestsAdd');
    assert.ok(b.includes('JSON.stringify(L.slice(0, 5).map(x => ({ s: x.s, d: x.d, m: x.m })))') && !/time/.test(b), 'the best rides keep the score, the day and the medal, never the time');
    assert.strictEqual((sr.match(/localStorage\.setItem\(/g) || []).length, 1, 'the ride keeps nothing else');
});

test('a bump on a red cell costs light, like Mario: 3, and one more for every 500 she carries; flying fast smashes through for free', () => {
    const h = body('hit');
    const f = h.match(/const lose = (Math\.min\(G\.score, 3 \+ Math\.floor\(G\.score \/ 500\)\));/);
    assert.ok(f, 'the cost');
    const lose = score => vm.runInNewContext(f[1], { G: { score }, Math });
    assert.deepStrictEqual([0, 2, 40, 499, 500, 1700].map(lose), [0, 2, 3, 3, 4, 6]);
    assert.ok(h.indexOf('if (G.boostOn || G.pad > 0)') < h.indexOf('const lose'), 'never when she smashes through');
    assert.ok(h.includes('if (lose > 0) { G.score -= lose; G.lost += lose; setScore(); spill(lose); }'), 'the score shows it at once');
    const s = body('spill');
    assert.ok(s.includes("l.textContent = '\u2212' + n;") && s.includes("el.score.classList.add('hurt')") && s.includes("SND('lose')"), 'the loss floats from the score, which flashes, with its sound');
    assert.ok(/#lwRide \.lr-loss \{[^}]*position: absolute;/.test(css) && css.includes('#lwRide .lr-score.hurt {') && css.includes('@keyframes lrLoss'), 'and its look');
    assert.ok(/lose\(\) \{ \[4, 2, 0\]\.forEach/.test(snd), 'a falling run of three notes');
});

test('the light comes back: 45 s after it was caught or bumped, never right before her eyes (flying out and back pays, as he found)', () => {
    const r = body('respawnTick');
    assert.ok(r.includes('if (!it.got || !(it.gt >= 0) || G.age - it.gt < 45 || (it.k === G.k && Math.abs(it.s - G.s) < 70)) continue;'), 'when and where');
    assert.ok(r.includes('motes.geometry.attributes.position.setXYZ(it.i, it.p0[0], it.p0[1], it.p0[2])') && r.includes('placeCell(c, it.ci)') && r.includes('it.sp.visible = true'), 'light, cells and bubbles each back in their place');
    assert.ok(body('catchIt').includes('it.got = true; it.gt = G.age;') && body('hit').includes('it.got = true; it.gt = G.age;') && sr.includes("if (it.t === 'p') { if (da < .5) { it.got = true; it.gt = G.age;"), 'every catch and bump is timed');
    assert.ok(sr.includes('it.p0 = [tmp.x, tmp.y, tmp.z];') && sr.includes('c.it.g0 = [tmp.x, tmp.y, tmp.z];'), 'their places are kept when the course is built');
    assert.ok(body('arrive').includes('G.ip = 0; G.cg = 0;'), 'back on a stream, what came back behind her can be caught again');
});

test('the finish card: a medal (a diamond for all the light and no bump), the stars, the light counting up, the time, the bumps, the best rides', () => {
    const f = body('finish');
    const m = f.match(/const r = G\.total \? G\.got \/ G\.total : 0, (st = [^,]+, md = [^;]+);/);
    assert.ok(m, 'the medal rule');
    const medal = (got, total, hits) => plain(vm.runInNewContext('const r = G.total ? G.got / G.total : 0, ' + m[1] + '; [st, md]', { G: { got, total, hits } }));
    assert.deepStrictEqual(medal(10, 100, 0), [1, 0], 'bronze');
    assert.deepStrictEqual(medal(60, 100, 4), [2, 1], 'silver');
    assert.deepStrictEqual(medal(85, 100, 2), [3, 2], 'gold');
    assert.deepStrictEqual(medal(96, 100, 1), [3, 2], 'a bump keeps it gold');
    assert.deepStrictEqual(medal(96, 100, 0), [3, 3], 'diamond');
    assert.ok(f.includes('res.board = bestsAdd(res, !!quit); res.pay = quit ? null : payRide(res);'), 'a ride left with the X shows its card, but only a finished one is kept and pays');
    assert.ok(f.indexOf('if (G.auto)') < f.indexOf('bestsAdd('), 'the autoplay keeps and pays nothing');
    const c = body('endCard');
    for (const k of ['ICON.medal(res.md)', 'TX.medal(res.md)', 'ICON.star(i < res.st)', 'TX.stars(res.st)', 'fmtT(res.time)', 'TX.hits(res.hits)', 'TX.lostA(res.lost)', 'TX.levelUp(b.L)', 'TX.level(b.L, top)', 'TX.capped', 'TX.total(p.xp)', 'TX.now']) assert.ok(c.includes(k), k);
    assert.ok(c.includes('L.slice(0, 3).forEach((x, i) => rows.push([i, x]));') && c.includes('if (res.board.rank >= 3) rows.push([res.board.rank, L[res.board.rank]]);'), 'the best three, and this ride where it landed below them');
    assert.ok(body('endTick').includes('E.cnt = v; const sp = el.endN.lastChild; if (sp) sp.textContent = v;'), 'the light counts up');
    assert.ok(sr.includes("showEnd(true); SND('medal');") && /medal\(\) \{ \[0, 2, 4, 7\]\.forEach/.test(snd), 'the card comes with the medal\'s run of notes');
    /* the best rides on this phone */
    const store = {}, ctx = { W: { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } } }, BKEY: 'lowi.ride.best.v1', Date, JSON, Math, Number, Array };
    const add = vm.runInNewContext(body('bestsAdd') + '; bestsAdd', ctx);
    const a = add({ score: 500, md: 1 }); assert.strictEqual(a.rank, 0); assert.ok(a.isBest);
    const b = add({ score: 300, md: 0 }); assert.strictEqual(b.rank, 1); assert.ok(!b.isBest);
    [900, 800, 700, 600].forEach(s => add({ score: s, md: 2 }));
    assert.deepStrictEqual(JSON.parse(store['lowi.ride.best.v1']).map(x => x.s), [900, 800, 700, 600, 500], 'five kept, best first');
    const d = add({ score: 950, md: 3 }, true); assert.strictEqual(d.rank, -1); assert.ok(!d.isBest);
    assert.deepStrictEqual(JSON.parse(store['lowi.ride.best.v1']).map(x => x.s), [900, 800, 700, 600, 500], 'a ride left early is not kept');
    store['lowi.ride.best.v1'] = '{oops'; assert.strictEqual(add({ score: 10, md: 0 }).rank, 0, 'a broken store starts again');
});

/* 27 Dec 2026 (night, Emmanuel: "I actually don't want any cap ... as much as you want throughout the day ... using your eyes ...
   your neck ... your hand ... give more points ... on the treadmill ... even more", and a score that beats your own or lands in the
   top three takes points home). Before: the first three rides of a day only, no multiplier, no bonus. */
test('some of the points go to the total: every finished game pays 20 XP and 1 XP per 100 light (60 at most), twice with the body, three times on the treadmill, plus the best and top-three bonus, one eventId each', () => {
    const day = (() => { const d = new Date(), p = n => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();
    const S = { xp: 250, ledger: [{ src: 'ride', day: '2000-01-01', amt: 5 }] }, calls = [], G = {};
    const B = { state: () => S, awardWith: (amt, label, src, eventId, extra, quiet) => { if (S.ledger.some(e => e.eventId === eventId)) return 0; calls.push({ amt, src, eventId, quiet, extra }); S.xp += amt; S.ledger.push({ src, day, amt, eventId }); return amt; } };
    const W = { LowiVitalsBridge: B };
    const pay = vm.runInNewContext(body('payRide') + '; payRide', { W, G, clamp, TX: { name: 'Stream ride', best: 'New best' }, Date, Math, Array });
    assert.deepStrictEqual(plain(pay({ score: 1234, time: 100 })), { xp: 32, before: 250, after: 282 });
    assert.deepStrictEqual(plain(pay({ score: 50, time: 100 })), { xp: 21, before: 282, after: 303 }, 'finishing alone is worth 20 (1 Jan 2027; before: at least 2, at most 20)');
    assert.deepStrictEqual(plain(pay({ score: 9000, time: 100 })), { xp: 60, before: 303, after: 363 }, 'at most 60 with the finger on the glass');
    assert.deepStrictEqual(plain(pay({ score: 5000, time: 100 })), { xp: 60, before: 363, after: 423 }, 'the fourth game of the day pays too: no limit a day');
    G.extT = 60; assert.strictEqual(pay({ score: 1000, time: 100 }).xp, 60, 'played with the body for more than half of it: twice');
    G.extT = 40; assert.strictEqual(pay({ score: 1000, time: 100 }).xp, 30, 'for less than half: once');
    G.treadT = 80; assert.strictEqual(pay({ score: 1000, time: 100 }).xp, 90, 'on the treadmill: three times');
    G.treadT = G.extT = 0;
    assert.strictEqual(pay({ score: 2000, time: 100, board: { isBest: true, prev: 1000, rank: 0 } }).xp, 40 + 40, 'a new best: the light you beat it by, 1 XP per 25');
    assert.strictEqual(pay({ score: 9000, time: 100, board: { isBest: true, prev: 0, rank: 0 } }).xp, 60 + 100, 'at most 100');
    assert.strictEqual(pay({ score: 1000, time: 100, board: { isBest: false, prev: 9000, rank: 1 } }).xp, 30 + 10, 'in the top three without a best: 10 (the phone\'s list where the shared one is not to be had)');
    assert.strictEqual(pay({ score: 1000, time: 100, board: { isBest: false, prev: 9000, rank: 4 } }).xp, 30, 'neither: the game only');
    W.LowiRideBoard = { state: () => ({ last: [{ rank: 1, score: 9000 }, { rank: 2, score: 5000 }, { rank: 3, score: 3000 }, { rank: 7, score: 100, me: true }] }) };
    assert.strictEqual(pay({ score: 2800, time: 100, board: { isBest: false, prev: 9000, rank: 1 } }).xp, 48, 'the shared board decides: not past its third');
    assert.strictEqual(pay({ score: 3200, time: 100, board: { isBest: false, prev: 9000, rank: 4 } }).xp, 52 + 10, 'past the third of everyone: the top-three bonus');
    assert.strictEqual(pay({ score: 0, time: 100 }), null, 'no light, no points');
    assert.strictEqual(new Set(calls.map(c => c.eventId)).size, calls.length, 'one event id each: nothing is paid twice');
    assert.ok(calls.filter(c => c.src === 'ride').every((c, i) => c.eventId === 'ride:' + day + ':' + (i + 1)) && calls.some(c => c.src === 'ride-best' && /^ride-best:/.test(c.eventId)));
    assert.ok(calls.every(c => c.quiet === true && c.extra.score > 0), 'quiet (the card shows it), with its score');
    assert.strictEqual(vm.runInNewContext(body('payRide') + '; payRide({ score: 900 })', { W: {}, clamp, TX: { name: 'x' }, Date, Math, Array }), null, 'without the app, nothing');
    assert.ok(/#lwRide \.lr-xpbar i \{[^}]*transition: width 1\.2s/.test(css), 'the level bar fills');
    const dec = read('DECISIONS.md');
    assert.ok(/ride:<day>:<n>/.test(dec) && /first three rides/i.test(dec) && /as many a day as you play/.test(dec), 'the decision is written down, the old one and the new one');
});

test('the end camera: a slow turn round her with the world\'s up as up, and she stays whole in the room the card leaves her', () => {
    const c = body('endCam');
    assert.ok(c.includes('DUM.up.copy(UPV); DUM.lookAt(JP);') && c.includes('Q.multiply(QO.setFromUnitVectors(tmpN, NEGZ));'), 'never rolled with the string; turned so she shows at her spot');
    assert.ok(c.includes('if (!RM()) E.a += dt * .14 *'), 'the turn rests with reduced motion');
    const s = body('endSpot');
    assert.ok(s.includes('const L = END.offsetLeft, T = END.offsetTop') && s.includes('else { y = (top + T) / 2; room = T - top; }'), 'above the card (its own place, not its slide-in)');
    assert.ok(s.includes('if (L > vw * .28 && vw > vh) { x = (SAFE.l + L) / 2;'), 'on its side, left of it');
    assert.ok(s.includes('E.sd = clamp(2.3 * JK * vh / (2 * tanH * hpx), 4.5, 16);'), 'as near as fits that room');
    const f = body('finish');
    assert.ok(f.indexOf('endCard(res); endSpot();') > 0 && f.indexOf('endCard(res); endSpot();') < f.indexOf('showEnd(true)'), 'her place is known before the card shows');
    assert.ok(sr.includes('if (fin) endCam(dt, CP, CQ); else rideCam('), 'the ride camera is not used at the end');
    assert.ok(body('size').includes("if (G && G.mode === 'end') endSpot();") && body('showEnd').includes("if (G && G.mode === 'end') { endSpot();"), 'a turn of the phone or the card moves her spot');
    assert.ok(/#lwRide \.lr-end \{[^}]*bottom: calc\(env\(safe-area-inset-bottom\) \+ 14px\);/.test(css), 'the card sits low, the buttons under the thumb');
    assert.ok(/@media \(orientation: landscape\) and \(max-height: 520px\) \{\s*#lwRide \.lr-end \{[^}]*grid-template-columns: 1fr 1fr;/.test(css), 'on its side: two columns at the right');
    assert.ok(css.includes('#lwRide.lr-fin .lr-energy, #lwRide.lr-fin .lr-time, #lwRide.lr-fin .lr-combo, #lwRide.lr-fin .lr-prog { opacity: 0; }'), 'the ride\'s chips step back while the card shows');
});

test('fireworks round her at the finish: their own lights, gone before the next ride, none with reduced motion', () => {
    const t = body('endTick');
    assert.ok(t.includes('if (!RM() && G.endT < 6) {') && t.includes("firework(fwSpot(SV3), [GO, CY, PK][(rnd() * 3) | 0]); SND('firework');"), 'for six seconds, gold, cyan and pink');
    assert.ok(body('firework').includes('k < 64') && body('fwTick').includes('d.v.y -= dt * 1.6;'), 'a shell of sparks each, falling a little');
    assert.ok(sr.includes('fwData = Array.from({ length: 720 }') && sr.includes('fwTick(dt);') && body('setHome').includes('fwClear();'), 'one pool, moved every frame, cleared for the next ride');
    assert.ok(/firework\(\) \{ if \(!live\(\)\) return;/.test(snd), 'each one blooms softly');
});

test('the autoplay: the card left alone for 9 s steps aside and the ride plays itself, every way it can be played, until a touch', () => {
    assert.ok(body('endTick').includes('if (shown && !G.leaving) { G.idleT += dt; if (G.idleT > 9) autoStart(); }'), 'after nine quiet seconds');
    assert.ok(body('autoStart').includes("showEnd(false); if (el.auto) { el.auto.hidden = false;") && body('autoStart').includes('wake(true)'), 'the card steps aside, the sign shows, the screen stays on');
    /* 10 Dec 2026: the next ride starts with the camera, not through the light: back to the start of his stream and off again (ride-again-no-cut) */
    assert.ok(body('autoNext').includes('if (!restart(true)) restartLight(true);') && body('relaunch').includes('if (auto) { G.auto = true; AUTO.n++; }') && body('endTick').includes('if (G.auto) { if (G.endT > 4.5) autoNext(); return; }'), 'the next ride each time, after its fireworks');
    const a = body('autoTick');
    for (const k of ['if (dangerNear()) { jump(); return; }', 'enterView()', 'pullIn(w)', 'toStream(n)', 'leaveView()', 'jumpTarget() >= 0', 'key.dy = -1', 'key.b = A.t < A.boost']) assert.ok(a.includes(k), k);
    assert.ok(!/G\.score|G\.got|G\.s =/.test(a), 'her hands only: the player\'s own controls, no shortcuts');
    assert.ok(body('down').includes("if (AUTO) { AUTO.idle = 0; if (!(e.target.closest && e.target.closest('button,.lr-end'))) showEnd(true); return; }"), 'a touch brings the card back (the ride plays on behind it)');
    assert.ok(body('keyDown').includes("if (AUTO) { AUTO.idle = 0; if (!END.classList.contains('on')) { e.preventDefault(); showEnd(true); } return; }") && body('wheel').includes('if (AUTO) {'), 'so do a key and the wheel; Escape still leaves');
    assert.ok(sr.includes('if (AUTO && END.classList.contains(\'on\')) { AUTO.idle += dt; if (AUTO.idle > 9) showEnd(false); }'), 'shown again, it steps aside again');
    assert.ok(body('again').includes('autoOff();') && body('stop').includes('autoOff();') && body('autoOff').includes('wake(false);'), 'Again plays for real; leaving ends it and lets the screen sleep');
    assert.ok(sr.includes("'<div class=\"lr-auto\" hidden><span class=\"lr-dot\"></span><span class=\"lr-autot\"></span></div>'") && css.includes('#lwRide.lr-autoplay .lr-hint { bottom:'), 'a small sign at the bottom; the hints, its lessons, just above it');
});
