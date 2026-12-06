'use strict';
/* Dec 6 2026, one galaxy, part three (Emmanuel: "when you're playing the game and you pinch out with 2 fingers ... you are now seeing
   the galaxy version, you know. That can also then become just a background where people like to just see it, look at it"). In the
   stream ride (stream-ride.js) a pinch out (or the wheel, or the minus key) holds the ride and pulls the camera back to the whole
   galaxy; it turns slowly by itself until a pinch in, the wheel, the plus key or a tap brings her back exactly where she was. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sr = read('stream-ride.js'), css = read('stream-ride.css');
const body = name => { const i = sr.indexOf('function ' + name + '('); assert.ok(i > 0, name); return sr.slice(i, sr.indexOf('\n}\n', i) + 2); };

test('two fingers are a pinch, never a steer, a jump or a hold: together for the galaxy, apart to come back', () => {
    assert.ok(sr.includes("if (ptr.size === 2) { pinchStart(); try { RUN.setPointerCapture(e.pointerId); } catch (er) { } return; }"), 'the second finger makes it a pinch');
    const ps = body('pinchStart');
    assert.ok(ps.includes("ptr.forEach(q => { q.lock = 'pinch'; clearTimeout(q.tm); if (q.hold) { q.hold = false; hold.n = Math.max(0, hold.n - 1); } });"), 'both fingers stop steering, holding and tapping');
    const pm = body('pinchMove');
    assert.ok(pm.includes("if (r < .7 && G.mode !== 'view') { pinch.done = true; askView(); }") && pm.includes("else if (r > 1.35 && G.mode === 'view') { pinch.done = true; leaveView(); }"), 'one pinch, one change');
    assert.ok(sr.includes("if (p.lock === 'pinch') { pinchMove(); return; }") && sr.includes('drag.on = ptr.size > 0; if (ptr.size < 2) pinch = null;'), 'a finger of a pinch never steers or taps afterwards');
});

test('a computer pinches with the wheel or a trackpad, or the minus and plus keys', () => {
    assert.ok(sr.includes("r.addEventListener('wheel', e => { if (R && R.on()) { e.preventDefault(); R.wheel(e); } }, { passive: false });"), 'the layer takes the wheel while the ride is on');
    const w = body('wheel');
    assert.ok(w.includes("} else if (G.mode !== 'view' && whS > 140) { whS = 0; askView(); }") && w.includes('else if (whS < -140) { whS = 0; leaveView(); }'), 'down for the galaxy, up to come back');
    assert.ok(w.includes('G.vw.D = Math.min(VIEW.dMax / MAP.s, G.vw.D * (1 + d * .0012))'), 'further out while it shows, within the galaxy');
    assert.ok(w.includes('if (now - whT > 600) whS = 0; whT = now; whS += d;'), 'one scroll adds up, even when a slow machine sends its steps far apart');
    assert.ok(w.includes('* (e.ctrlKey ? 3 : 1), -150, 150);'), 'a trackpad pinch (the wheel with ctrlKey) comes in small steps, so it counts three times');
    assert.ok(sr.includes("if (G.mode === 'view') wheel({ deltaY: 120, deltaMode: 0 }); else askView(); return; }"), 'the minus key asks the same way');
    assert.ok(sr.includes("if (k === '-' || k === '_') {") && sr.includes("if (k === '+' || k === '=' || (G.mode === 'view' && (k === ' ' || k === 'Enter'))) {"), 'keys');
});

test('a pinch or scroll out mid-jump, in the launch or while she is pulled is never lost: it opens the galaxy as soon as she can', () => {
    const a = body('askView');
    assert.ok(a.includes('if (enterView()) { viewAsk = 0; return true; }'), 'at once when it can');
    assert.ok(a.includes("if (G && !G.leaving && G.mode !== 'end' && G.mode !== 'home') viewAsk = performance.now() + 1600;"), 'otherwise for a moment, never after the ride is over');
    assert.ok(sr.includes("  if (viewAsk && (G.mode === 'view' || performance.now() > viewAsk || enterView())) viewAsk = 0;\n  if (G.mode === 'view') {"), 'every frame tries again, until it opens or the moment is gone');
    assert.ok(body('leaveView').includes('viewAsk = 0;') && body('stop').includes('pinch = null; viewAsk = 0;') && body('viewTick').includes("RUN.classList.remove('lr-view'); viewAsk = 0;"), 'coming back or leaving forgets it');
});

test('the galaxy view: the ride holds still, the camera pulls back to the galaxy\'s heart, it turns by itself, and comes back exactly', () => {
    const en = body('enterView');
    assert.ok(en.includes("if (!G || (G.mode !== 'ride' && G.mode !== 'fly') || G.leaving || G.air || !MAP) return false;"), 'from riding or flying, never mid-jump');
    assert.ok(en.includes('const cg = HC.clone().sub(MAP.o.clone().applyQuaternion(MAP.q.clone().invert()).divideScalar(MAP.s));'), 'around our bubble, the galaxy\'s heart');
    assert.ok(en.includes('P0: CAM.position.clone(), Q0: CAM.quaternion.clone(), fov0: CAM.fov, v: G.v') && en.includes("G.mode = 'view'; G.v = 0;"), 'held where she is');
    assert.ok(en.includes("RUN.classList.add('lr-view')"), 'the ride\'s chrome fades');
    assert.ok(sr.includes('const VIEW = { d: 560, dMin: 320, dMax: 900, out: 1.8, back: 1.4 };'), 'far out in the galaxy, never past its edge');
    const v = body('viewTick');
    assert.ok(v.includes('if (!drag.on && !key.dx) V.yaw += dt * .03;'), 'something to just look at: it turns slowly by itself');
    assert.ok(v.includes('if (!G.portal) homeG.visible = V.t < .3;'), 'Home\'s picture, seen from far before the window, is not a dark shape in the corner');
    assert.ok(v.includes("G.mode = V.from; G.v = V.v; G.vw = null; G.camP.copy(V.P0); CAM.position.copy(V.P0); CAM.quaternion.copy(V.Q0);"), 'back exactly where she was');
    assert.ok(v.includes('CAM.near = .1; CAM.far = 3000;') && v.includes("RUN.classList.remove('lr-view');"), 'and the ride as it was');
    assert.ok(sr.includes("if (G.mode === 'view') { hintTick(); viewTick(dt); world3(dt, zoneAt(G.s)); return; }"), 'nothing of the ride moves meanwhile');
    assert.ok(body('tapAt').includes("if (G.mode === 'view') { leaveView(); return; }"), 'a tap rides on');
    assert.ok(sr.includes("if (G.mode === 'fly' || G.mode === 'view') { drag.dx += dx / Math.min(vw, 520);"), 'a drag turns it');
    assert.ok(body('viewDots').includes('for (let i = g.i0; i < g.i1; i += 2) a.push('), 'the streams as a line of light');
    assert.ok(/#lwRide\.lr-view \.lr-prog, #lwRide\.lr-view \.lr-score, #lwRide\.lr-view \.lr-energy, #lwRide\.lr-view \.lr-combo \{ opacity: 0; \}/.test(css), 'only the galaxy, the X and the speaker');
    assert.ok(body('stop').includes("RUN.classList.remove('lr-view'); pinch = null;"), 'leaving from the view leaves nothing behind');
});

test('the hints: once a ride, by finger or by mouse, in English, German and Spanish', () => {
    const src = sr.slice(sr.indexOf('function texts() {'), sr.indexOf('let TX = texts();'));
    const pick = l => vm.runInNewContext(src + '; texts()', { T: (en, de, es) => ({ en, de, es })[l] });
    const en = pick('en'), de = pick('de'), es = pick('es');
    assert.strictEqual(en.galaxy, 'Pinch out to see the whole galaxy'); assert.strictEqual(en.galaxyW, 'Scroll down to see the whole galaxy'); assert.strictEqual(en.view, 'Tap to ride on');
    for (const k of ['galaxy', 'galaxyW', 'view']) { assert.ok(de[k] && de[k] !== en[k], k + ' de'); assert.ok(es[k] && es[k] !== en[k], k + ' es'); }
    assert.ok(sr.includes("if (!G.hints.galaxy && G.hints.planet && G.t > 40) { G.hints.galaxy = 1; hint(COARSE() ? TX.galaxy : TX.galaxyW, 3.2, 'galaxy'); }"), 'after the planets, once');
    assert.ok(body('enterView').includes("if (!G.hints.view) { G.hints.view = 1; hint(TX.view, 3, 'view'); }"), 'how to come back, once');
});
