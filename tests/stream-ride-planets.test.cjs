'use strict';
/* Dec 6 2026, one galaxy, part two (Emmanuel: "you can click on the planet, and now all of a sudden the companion is being pulled over
   to that world ... they can still fly out of that world, you know, normally ... We still see the strings somewhere down below ...
   the moment you get closer to it, or when you click on it, it pulls you back and now you're riding again", and "when you click on
   the water stream ... you basically jump to the other water stream"). In the stream ride (stream-ride.js) a tap does what is under
   the finger; inside a world she flies free; the streams take her back. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sr = read('stream-ride.js'), sc = read('body-world-3d-scene.js'), snd = read('stream-ride-sound.js'), css = read('stream-ride.css');
const body = name => { const i = sr.indexOf('function ' + name + '('); assert.ok(i > 0, name); return sr.slice(i, sr.indexOf('\n}\n', i) + 2); };

test('a tap does what is under the finger: a stream takes her, a planet pulls her in, anything else is the jump; a bad cell ahead keeps it the jump', () => {
    assert.ok(sr.includes("else if (!p.lock && e.type === 'pointerup' && performance.now() - p.t0 < 350) { if (!tri(e.clientX, e.clientY)) tapAt(e.clientX, e.clientY); }"), 'a quick tap asks what is under it (three on her open the gesture controller)');
    const t = body('tapAt'), at = s => { const i = t.indexOf(s); assert.ok(i > 0, s); return i; };
    const guard = at("if (!G.portal || G.s < C.sp + 30 || G.air || dangerNear()) { jump(); return; }");
    const stream = at('const t = streamAt(x, y);\n  if (t) {'), world = at('const w = worldAt(x, y); if (w) { pullIn(w); return; }\n  jump();');
    assert.ok(guard < stream && stream < world, 'in his picture, mid-jump or with a cell ahead it jumps; then a stream, then a planet, then the jump');
    assert.ok(t.includes("if (t.k === G.k && t.s > G.s - 20 && t.s < G.s + 120) { jump(); return; }"), 'her own stream just ahead: the jump');
    assert.ok(t.includes("if (t.k !== G.k && Math.abs(t.s - G.s) < 90 && reach(t.k)) { startJump(t.k); G.jumps++; SND('jump'); return; }"), 'a stream beside her: the jump across to it');
    assert.ok(t.includes('toStream(t); return;'), 'a stream further off: she flies across to it');
    assert.ok(t.includes("if (G.mode === 'fly') { const w = worldAt(x, y); if (w) { pullIn(w); return; } const t = streamAt(x, y); if (t) toStream(t); return; }"), 'in flight: a planet or a stream');
    const d = body('dangerNear');
    assert.ok(d.includes("it.t === 'x' && !it.got && it.k === G.k") && d.includes('Math.abs(wrapA(it.th - G.th)) < .6'), 'only a bad cell on her own line counts');
    const s = body('streamAt');
    assert.ok(s.includes('(RS * k / d + 18)') && s.includes('if (d < 4 || d > far) continue;'), 'a finger\'s width round water that shows');
    const w = body('worldAt');
    assert.ok(w.includes('if (dist < w.r * 1.1) return;') && w.includes('Math.hypot(x - q.x, y - q.y) > rp + 10'), 'its disc on the screen, never the one she is in');
    assert.ok(body('stringPts').includes('if (s >= C.sp + 40 && s <= C.finish - 6)'), 'streams to land on are out in the cosmos, before the finish');
});

test('the planets are the galaxy\'s own worlds, where the ride sees them, in their own colours', () => {
    const m = body('worldsInRide');
    assert.ok(m.includes('const qi = MAP.q.clone().invert();') && m.includes('.sub(MAP.o).applyQuaternion(qi).divideScalar(MAP.s).add(HC), r: w.r / MAP.s'), 'the inverse of skyPass\'s ride-to-galaxy');
    assert.ok(m.includes('forEach((w, i) => { if (i) WLD.push('), 'our own bubble is not a planet to fly to');
    assert.ok(sr.includes('skyMap(); stringPts(); worldsInRide();'), 'worked out with each course');
    assert.ok(sc.includes("col: '#' + u.uRim.value.getHexString(), col2: '#' + u.uRim2.value.getHexString()"), 'the world lists the colours of each world\'s glass');
    const P = sr.match(/skyPass\(\) \{[\s\S]*?c\.position\.copy\(CAM\.position\)\.sub\(HC\)\.multiplyScalar\(MAP\.s\)\.applyQuaternion\(MAP\.q\)\.add\(MAP\.o\);/);
    assert.ok(P, 'and skyPass maps the other way');
});

test('pulled into a world she flies free; close to a stream, or with a tap on one or on the arrow, the stream takes her back', () => {
    const pi = body('pullIn'), ar = body('arrive'), fl = body('flyTick');
    /* 31 Dec 2026: a place from inside the body stands in the middle of the world (inside-worlds.js), so she arrives a little further out to see it whole; still past the glass (.9 of its radius at most). Without a place: .45 as before. */
    assert.ok(pi.includes('end: w.c.clone().addScaledVector(tmp, pc ? Math.min(w.r * .9, pc.S * 2.7) : w.r * .45)') && pi.includes("SND('pull')"), 'into the world, past its glass');
    for (const r of [30, 68.7, 113, 257]) { const S = Math.min(34, Math.max(9, r * .3)), at = Math.min(r * .9, S * 2.7); assert.ok(at < r && at > S * 1.9, 'inside the glass and in front of the place, world of ' + r); }
    assert.ok(ar.includes("G.mode = 'fly';") && ar.includes("G.mode = 'ride'; G.inW = null; G.k = p.k; G.s = p.s;"), 'a world gives free flight, a stream the ride again');
    assert.ok(fl.includes('if (n.d < 24 && G.t - G.flyT > .8 && !homeward) { toStream(n);'), 'near a stream it takes her (10 Dec: not on her way back into his home)');
    assert.ok(fl.includes('if (n && n.d > 1400 && !G.inW) {'), 'lost far out in the open she turns back; inside a world she is free');
    assert.ok(fl.includes('const tgt = boost ? 95 : inPlace() ? clamp(PLC.S * .42, 6, 14) : 30;'), 'hold her to fly fast (31 Dec 2026: near a place inside a world she goes slowly to look; holding her is fast everywhere)');
    assert.ok(sr.includes("if (G.mode === 'fly' || G.mode === 'view') { drag.dx += dx / Math.min(vw, 520); drag.dy += dy / Math.min(vh, 760);"), 'in flight a drag steers every way');
    assert.ok(sr.includes("if (!G || (G.mode !== 'ride' && G.mode !== 'fly' && G.mode !== 'view')) return;") && sr.includes("else if (k === ' ') { if (!e.repeat && G.mode === 'ride') jump(); }"), 'keys steer in flight too');
    assert.ok(sr.includes("'<button type=\"button\" class=\"lr-way\" data-no-bx hidden>' + ICON.way + '</button>'") && sr.includes("u.way.setAttribute('aria-label', TX.way)"), 'the arrow is a real, named button');
    assert.ok(sr.includes("UI.way.addEventListener('click', e => { e.stopPropagation(); if (R && R.on()) R.way(); });"), 'a tap on the arrow takes her back');
    assert.ok(body('wayTick').includes('if (Math.abs(sx) > .82 || Math.abs(sy) > .72) {'), 'the arrow shows only while the stream is off the screen');
    assert.ok(/#lwRide \.lr-way \{[^}]*width: 52px; height: 52px;/.test(css) && css.includes('#lwRide .lr-way[hidden] { display: none; }'), 'a finger-sized arrow, gone when not needed');
    assert.ok(sr.includes('SC.fog.near = 34 + 146 * FOGW; SC.fog.far = 230 + 1370 * FOGW;') && sr.includes('new T3.PerspectiveCamera(70, 1, .1, 3000)'), 'out among the worlds the streams show far below');
    assert.ok(sr.includes("inner.visible = false; inner.frustumCulled = false;") && sr.includes('side: T3.BackSide, transparent: true, depthWrite: false, blending: T3.AdditiveBlending'), 'inside a world its glass is all round her');
    assert.ok(sr.includes("closeX: () => { if (G && G.mode === 'ride' && G.score && !G.leaving && !G.auto) { finish(true); return true; } return false; }"), 'the X in flight leaves, as on Home (with light caught, its card first: never paid, never kept)');
});

test('the hints say it once and at the right time; a flight drops what was waiting; every new word in English, German and Spanish', () => {
    const src = sr.slice(sr.indexOf('function texts() {'), sr.indexOf('let TX = texts();'));
    const de = vm.runInNewContext(src + '; texts()', { T: (en, de, es) => de }), es = vm.runInNewContext(src + '; texts()', { T: (en, de, es) => es }), en = vm.runInNewContext(src + '; texts()', { T: en => en });
    assert.strictEqual(en.planet, 'Tap a planet to fly there'); assert.strictEqual(en.fly, 'Drag to fly. Tap a stream to ride again'); assert.strictEqual(en.way, 'Back to the stream');
    for (const k of ['planet', 'fly', 'way']) { assert.ok(de[k] && de[k] !== en[k], k + ' de'); assert.ok(es[k] && es[k] !== en[k], k + ' es'); }
    assert.ok(sr.includes("if (!G.hints.planet && G.portal && G.s > C.sp + 120 && G.t > G.pt) { G.pt = G.t + .5; if (planetInView()) { G.hints.planet = 1; hint(TX.planet, 3.2, 'planet'); } }"), 'once a planet is in good view');
    assert.ok(sr.includes("if (!G.hints.fly) { G.hints.fly = 1; hint(TX.fly, 3.6, 'fly'); }"), 'on the first flight');
    assert.ok(sr.includes("function hintsDrop() { G.hl.forEach(h => { if (h[2]) G.hints[h[2]] = 0; }); G.hl = [];"), 'a dropped hint comes again when it fits');
    assert.ok(body('startPull').includes('hintsDrop();') && body('arrive').includes('hintsDrop();'), 'off on a flight and back on a stream');
});

test('the pull has its own calm sound; nothing is paid for flying', () => {
    assert.ok(snd.includes('pull() { glide(semi(7), semi(19), 0.9, 0.07); },'), 'one long rising breath');
    for (const f of ['tapAt', 'pullIn', 'toStream', 'startPull', 'pullTick', 'arrive', 'flyTick']) assert.ok(!/LowiXP|award\(|addXp|wallet|LowiSun/.test(body(f)), f + ' pays nothing');
});
