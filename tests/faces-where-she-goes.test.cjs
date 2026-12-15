'use strict';
/* She faces where she goes (10 Dec 2026, Emmanuel: "Why is she still facing the camera? The eyes. It doesn't make sense ... any game,
   when the character is flying ... that's where they face ... It looks like it's floating through the streams with its back").
   Her 3D body tilted towards where she flew, but her face was always turned to the camera. Now her front (+Z) turns to where she is
   going: flying away from you, you see her back; in a turn her cheek; coming towards you, or resting, she looks at you. Her face is
   drawn only on the side turned to you. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const C = require('../cell-jelly-3d.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const jh = read('jelly-home.js'), cj = read('cell-jelly-3d.js');
let T3 = null;
async function three() { if (!T3) T3 = await import(path.join(ROOT, 'vendor/three-0.160.1.module.min.js')); return T3; }
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-6);
const PI = Math.PI;

test('her front turns to where she is going: away from you, you see her back', () => {
    const up = [0, 1, 0];
    assert.ok(near(Math.abs(C.faceYaw(up, [0, 0, -1])), PI), 'flying into the picture: turned right round');
    assert.ok(near(C.faceYaw(up, [0, 0, 1]), 0), 'coming towards you: she looks at you');
    assert.ok(near(C.faceYaw(up, [1, 0, 0]), PI / 2) && near(C.faceYaw(up, [-1, 0, 0]), -PI / 2), 'to a side: her side');
    assert.ok(near(Math.abs(C.faceYaw(up, [0, 0, -40])), PI), 'how fast does not matter');
    const cheek = C.faceYaw(up, [0.5, 0, -1]);
    assert.ok(cheek > PI / 2 && cheek < PI, 'away and to the right: her back, and a little of her right cheek');
});

test('no telling: standing still, or going straight along her own axis, says nothing (she keeps looking where she looked)', () => {
    assert.strictEqual(C.faceYaw([0, 1, 0], [0, 0, 0]), null);
    assert.strictEqual(C.faceYaw([0, 1, 0], [0, 3, 0]), null, 'straight up, bell first');
    assert.strictEqual(C.faceYaw([1, 0, 0], [2, 0.1, 0]), null, 'swimming across, bell first: her face stays yours');
    assert.notStrictEqual(C.faceYaw([1, 0, 0], [2, 0, -2]), null);
});

test('she turns the short way round, never faster than allowed', () => {
    assert.ok(near(C.turnTo(0, 1, 0.25), 0.25));
    assert.ok(near(C.turnTo(0, 0.1, 0.25), 0.1), 'and stops where she wanted to look');
    assert.ok(C.turnTo(3, -3, 0.2) > 3, 'from 172 to -172 degrees she goes on through the back, not all the way round the front');
    assert.ok(C.turnTo(-3, 3, 0.2) < -3);
    let a = 0; for (let i = 0; i < 100; i++) a = C.turnTo(a, PI, 5 / 60);
    assert.ok(near(a, PI), 'a full turn-around takes well under a second and ends exactly there');
    let n = 0, b = 0; while (!near(b, PI) && n < 600) { b = C.turnTo(b, PI, 5 / 60); n++; }
    assert.ok(n > 20 && n < 50, 'about two thirds of a second at 60 frames: ' + n);
});

test('her face is seen only where it is turned to you', () => {
    assert.strictEqual(C.seen([0, 0, 1], [0, 0, 1]), 1);
    assert.strictEqual(C.seen([0, 0, -1], [0, 0, 1]), 0, 'round the back: nothing');
    const side = C.seen([1, 0, 0], [0, 0, 1]); assert.ok(side > 0 && side < 0.5, 'on the edge: fading');
    assert.strictEqual(C.seen([0.35, 0, 0.94], [0, 0, 1]), 1, 'an eye of a face looking at you');
});

test('the turn it asks for really brings her front there (the body\'s own turning code, with three.js)', async () => {
    const T = await three();
    const vecs = jh.match(/\n    function vecs\(\) \{[^\n]*\n/), orient = jh.slice(jh.indexOf('\n    function orient(group, hd, baseQ, roll) {'), jh.indexOf('\n    function place(dt) {'));
    assert.ok(vecs && orient.length > 100, 'her turning code is there');
    const run = new Function('S', 'let V = null;' + vecs[0] + orient + '\nreturn orient;')({ THREE: T });
    const g = { quaternion: new T.Quaternion() }, id = new T.Quaternion(), front = new T.Vector3(), topv = new T.Vector3();
    const cases = [[[0, 1, 0], [0, 0, -1]], [[0, 1, 0], [1, 0, 0]], [[0, 0.77, -0.64], [0, 0, -1]], [[0.54, 0.68, -0.5], [0.45, 0, -0.89]], [[-0.6, 0.7, 0.39], [-0.7, 0.1, 0.7]], [[0.2, 0.9, 0.3], [0.3, -0.8, -0.5]], [[0.05, 0.1, 0.99], [1, 0.2, 0]], [[0, 0.1, -0.99], [0.2, 1, 0]]];
    for (const [up, vel] of cases) {
        const yaw = C.faceYaw(up, vel); assert.notStrictEqual(yaw, null);
        run(g, up, id, yaw);
        const ul = Math.hypot(...up), y = up.map(v => v / ul), vl = Math.hypot(...vel), d = (vel[0] * y[0] + vel[1] * y[1] + vel[2] * y[2]) / vl;
        const f = [vel[0] / vl - y[0] * d, vel[1] / vl - y[1] * d, vel[2] / vl - y[2] * d], fl = Math.hypot(...f);
        front.set(0, 0, 1).applyQuaternion(g.quaternion); topv.set(0, 1, 0).applyQuaternion(g.quaternion);
        assert.ok(topv.x * y[0] + topv.y * y[1] + topv.z * y[2] > 0.9999, 'her bell still points where it pointed');
        assert.ok((front.x * f[0] + front.y * f[1] + front.z * f[2]) / fl > 0.9999, 'her front looks where she goes: up ' + up + ' going ' + vel);
    }
    run(g, [0, 1, 0], id, 0); front.set(0, 0, 1).applyQuaternion(g.quaternion);
    assert.ok(front.z > 0.9999, 'no turn: her front to you, as before');
});

test('from behind you see no face: each part of it fades as it turns away (the real body, with three.js)', async () => {
    const T = await three();
    /* the body itself is only made in a page: here the file runs with a stand-in window */
    const page = { window: {} }; vm.createContext(page); vm.runInContext(cj, page);
    const j = page.window.LowiCellJelly.make(T, { form: 0, sign: 'pisces' }), eye = new T.Vector3(0, 0, 10);   /* 14 Dec 2026: the Jellybud is form 0 now (the egg is gone) */
    let face = null; j.group.traverse(o => { if (!face && o.isGroup && o !== j.group && o.children.length === 7) face = o; });
    assert.ok(face, 'the Jellybud has a face: two eyes, two lights in them, two cheeks, a smile');
    const mats = new Set(face.children.map(c => c.material)); assert.strictEqual(mats.size, 7, 'each part fades by itself');
    const look = yaw => { j.group.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), yaw); j.group.updateMatrixWorld(true); j.update(0.016, { eye }); return face.children.map(c => c.visible ? c.material.opacity / c.userData.op : 0); };
    assert.ok(look(0).every(k => k > 0.99), 'looking at you: all of her face');
    assert.ok(look(PI).every(k => k === 0), 'from behind: none of it, not even through her glass');
    const side = look(PI / 2), n = side.filter(k => k > 0.9).length, gone = side.filter(k => k === 0).length;
    assert.ok(n >= 2 && gone >= 2, 'from her side: the near eye and cheek, not the far ones');
    j.group.quaternion.identity(); j.group.updateMatrixWorld(true); j.update(0.016, {});
    assert.ok(face.children.every(c => c.visible), 'a caller that does not say where you are sees her as before');
    j.dispose();
});

test('the ride: her front follows where she flies; slow or still she looks at you', () => {
    const rb = jh.slice(jh.indexOf('function rideBody(scene, cam, sp, T) {'), jh.indexOf('W.LowiRideBody = rideBody;'));
    assert.ok(rb.includes('const fy = speed > 0.35 ? W.LowiCellJelly.faceYaw(RD.h, [v.c.x, v.c.y, v.c.z]) : 0;'), 'where she is going, as the camera sees it');
    assert.ok(rb.includes('S.face = W.LowiCellJelly.turnTo(S.face, fy == null ? S.face : fy, dt * K.FACE_TURN);'), 'smoothly; no telling keeps her look');
    assert.ok(rb.includes('orient(g, RD.h, v.cq.clone(), S.face);') && !rb.includes('orient(g, RD.h, v.cq.clone(), 0);'), 'no longer always turned to the camera');
    assert.ok(rb.includes('eye: cam.getWorldPosition(v.e) });'), 'her face is drawn for where you are');
    assert.ok(/FACE_TURN: 5,/.test(jh) && /spin: 0, face: 0,/.test(jh));
});

test('at Home: flying off into the picture she turns her back, coming closer or resting she looks at you; her lean in depth is the right way round', () => {
    const live = jh.slice(jh.indexOf('function live(dt) {'), jh.indexOf('/* ---------- out in the world'));
    assert.ok(live.includes('const p0 = S.p.slice();'), 'her own way this frame (not the view turning)');
    assert.ok(live.includes('own = [(S.p[0] - p0[0]) / dd, (S.p[1] - p0[1]) / dd, -(S.p[2] - p0[2]) * 0.75 / dd];'), 'as you see it: into the picture is away from you');
    assert.ok(live.includes("const going = !S.holo && S.mode !== 'dock' && S.mode !== 'sleep' && !(S.greet > 0) && Math.hypot(own[0], own[1], own[2]) > K.BODY * 0.35;"), 'in the menu, asleep, greeting or still she looks at you');
    /* round 2, 15 Dec 2026: across, her face turns at most K.FACE.side towards where she goes (faceCap); on the ask screen she looks at you */
    /* round 2, second pass (changed on purpose): after a touch on her (petT) she turns her face to you fast (K.PET.turn), and a scene that
       shows you something (the pearl on her crown, play.face) keeps her face yours */
    assert.ok(live.includes("const fy = going ? W.LowiCellJelly.faceYaw(seenH(S.h), own) : 0; S.face = W.LowiCellJelly.turnTo(S.face, S.mode === 'ask' || S.petT > 0 || (S.play && S.play.face) ? 0 : faceCap(fy, own), dt * (S.petT > 0 ? K.PET.turn : K.FACE_TURN));"));
    assert.ok(jh.includes('const seenH = h => [h[0], h[1], -h[2]];') && jh.includes('const tl = tilt(seenH(S.h), S.up, dt); S.up = tl.up;') && jh.includes('orient(g, tl.a, baseQ, S.spin + S.face);'), 'one turn for her pet-spin and her look; her bell leans into the picture when she swims into it');
    /* 15 Dec 2026: the lean into the picture keeps its side and is capped at 30 degrees (tilt, tests/team-r1-20261215.test.cjs) */
    const J = require('../jelly-home.js'), into = J.tilt([0, 0.2, -0.98], [0, 1], 0).a, out = J.tilt([0, 0.2, 0.98], [0, 1], 0).a;
    assert.ok(into[2] < 0 && out[2] > 0, 'into the picture she leans away from you, coming closer towards you');
    assert.ok(live.includes('eye: S.api.camera.getWorldPosition(vecs().e) });'));
    assert.ok(jh.includes('RD.h = seenH(S.h);') && (jh.match(/S\.h = seenH\(RD\.h\);/g) || []).length === 2, 'handed to the ride and back the same way');
});

test('written down', () => {
    const dec = read('DECISIONS.md');
    assert.match(dec, /## 10 Dec 2026: she faces where she goes/);
    assert.ok(read('TESTING.md').includes('tests/faces-where-she-goes.test.cjs'));
    assert.ok(cj.includes('faceYaw() says how far to turn it to where she is going'));
});
