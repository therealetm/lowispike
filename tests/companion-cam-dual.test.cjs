'use strict';
/* 9 Dec 2026 (Emmanuel): the companion camera was "zoomed in", should record TikTok (9:16) and YouTube (16:9) at the same time from one
   take, and she sat small and flat at the edge in a close selfie. The Studio's "‹ Home" pill covered a video's buttons. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const C = require('../companion-cam-core.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('crops: the largest 9:16 and 16:9 parts of any camera picture, whole even pixels', () => {
    const p = C.crops(1440, 1920);   /* an iPhone's 4:3 picture, held upright */
    assert.deepStrictEqual(p.v, { x: 180, y: 0, w: 1080, h: 1920 });
    assert.deepStrictEqual(p.h, { x: 0, y: 555, w: 1440, h: 810 });
    const l = C.crops(1920, 1080);   /* a 16:9 picture: the wide video is all of it */
    assert.deepStrictEqual(l.h, { x: 0, y: 0, w: 1920, h: 1080 });
    assert.strictEqual(l.v.h, 1080); assert.strictEqual(l.v.w % 2, 0); assert.ok(Math.abs(l.v.w / l.v.h - 9 / 16) < 0.01);
    for (const [w, h] of [[720, 960], [481, 853], [1280, 720], [999, 1777]]) {
        const c = C.crops(w, h);
        for (const k of ['v', 'h']) {
            const b = c[k]; assert.ok(b.w % 2 === 0 && b.h % 2 === 0, 'even ' + k);
            assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, 'inside ' + k + ' ' + w + 'x' + h);
        }
    }
});

test('crops: the wide part follows the focus up and down but never leaves the picture', () => {
    assert.strictEqual(C.crops(1440, 1920, { hy: 0 }).h.y, 0);
    assert.strictEqual(C.crops(1440, 1920, { hy: 1 }).h.y, 1920 - 810);
    assert.strictEqual(C.crops(1440, 1920, { hy: 0.3 }).h.y, Math.round(0.3 * 1920 - 405));
});

test('camAsk: the camera\'s whole picture, never a 9:16 slice (the "zoomed in" bug); 1080p or 720p, 30 a second', () => {
    const a = C.camAsk('user', '1080'), b = C.camAsk('environment', '720');
    assert.strictEqual(a.aspectRatio, undefined, 'no forced aspect ratio');
    assert.ok(a.width.ideal > a.height.ideal, 'asked in the sensor\'s own (landscape) terms');
    assert.ok(Math.abs(a.width.ideal / a.height.ideal - 4 / 3) < 0.01, '4:3, the sensor\'s shape');
    assert.strictEqual(a.width.ideal, 1920); assert.strictEqual(b.width.ideal, 1280); assert.strictEqual(b.facingMode, 'environment');
    assert.strictEqual(a.frameRate.ideal, 30);
    assert.deepStrictEqual(C.zoomOut({ zoom: { min: 0.5, max: 10 } }), { advanced: [{ zoom: 0.5 }] });
    assert.strictEqual(C.zoomOut({}), null); assert.strictEqual(C.zoomOut(null), null);
});

test('dualOK: both formats only where two recorders can run; otherwise vertical only', () => {
    assert.strictEqual(C.dualOK({ recorder: true, capture: true, cores: 6 }), true);
    assert.strictEqual(C.dualOK({ recorder: true, capture: true }), true, 'unknown cores (iPhone Safari) still tries');
    assert.strictEqual(C.dualOK({ recorder: true, capture: true, cores: 2 }), false);
    assert.strictEqual(C.dualOK({ recorder: true, capture: true, cores: 8, memory: 2 }), false);
    assert.strictEqual(C.dualOK({ recorder: false, capture: true }), false);
    assert.strictEqual(C.dualOK({ recorder: true, capture: false }), false);
});

function faceLm(cx, cy, wid) {
    const lm = []; for (let i = 0; i < 478; i++) lm.push({ x: cx, y: cy, z: 0 });
    lm[234] = { x: cx - wid / 2, y: cy }; lm[454] = { x: cx + wid / 2, y: cy }; lm[1] = { x: cx, y: cy + 0.02 };
    lm[10] = { x: cx, y: cy - wid * 0.6 }; lm[152] = { x: cx, y: cy + wid * 0.6 };
    return lm;
}
test('anchorsFace: a face close to the lens (no shoulders) still gives her a face and a side', () => {
    const a = C.anchorsFace(faceLm(0.5, 0.45, 0.8), 720, 960);
    assert.ok(a && a.close, 'found, marked close');
    assert.ok(Math.abs(a.face.x - 360) < 1 && Math.abs(a.face.r - 0.8 * 720 * 0.75) < 1);
    assert.strictEqual(a.side, 1); assert.ok(a.sh.x <= 720 && a.sh.y <= 960);
    assert.strictEqual(C.anchorsFace(null, 720, 960), null);
    assert.strictEqual(C.anchorsFace(faceLm(0.5, 0.5, 0).slice(0, 100), 720, 960), null);
});

test('sizeFor: a fifth to under a third of the visible width, never a speck', () => {
    assert.strictEqual(C.sizeFor(40, 500), 100);
    assert.strictEqual(C.sizeFor(1000, 500), 150);
    assert.strictEqual(C.sizeFor(200, 500), 120);
    assert.strictEqual(C.sizeFor(200, 0), 120);
});

test('a close selfie: she sits low in the corner on her side (the shoulder), not on the eyes, at a size that reads', () => {
    const view = { x0: 140, x1: 580, y0: 70, y1: 790 };
    const A = { face: { x: 300, y: 500, r: 420 }, sh: { x: 560, y: 900 }, tilt: 0, yaw: 0, seen: false, other: null, side: 1 };
    const B = C.brain(C.persona('pisces'), () => 0.5);
    let s; for (let i = 0; i < 120; i++) s = B.tick(1 / 30, { a: A, w: 720, h: 960, reduce: true, view });
    assert.ok(s.y > A.face.y, 'below the eyes: ' + s.y);
    assert.ok(s.x > A.face.x, 'on her side');
    assert.ok(s.size >= (view.x1 - view.x0) * 0.2 - 0.01, 'big enough to see');
    assert.ok(s.x + s.size * 0.6 <= view.x1 + 0.5 && s.y + s.size * 0.48 <= view.y1 + 0.5, 'never cut off');
});

test('the camera page: whole picture, both videos, a small wide window, settings as a page, in three languages', () => {
    const s = read('companion-cam.js');
    assert.ok(!/aspectRatio:\s*\{\s*ideal:\s*9\s*\/\s*16/.test(s), 'no 9:16 request');
    assert.ok(/getUserMedia\(\{ video: C\.camAsk\(/.test(s), 'asks with camAsk');
    assert.ok(/C\.zoomOut\(/.test(s) && /applyConstraints/.test(s), 'the lens at its widest');
    assert.ok(/H\.tracks = function \(kinds/.test(s) && /\['v', 'h'\]/.test(s), 'two pictures, two recorders');
    assert.ok(/a\.clone\(\)/.test(s), 'the same sound in both videos');
    assert.ok(/H\.track = function \(to\) \{ return H\.tracks\(\['full'\]/.test(s), 'the Spoken camera keeps its whole picture');
    assert.ok(/class="ccam-pip"/.test(s) && /class="ccam-set"/.test(s) && /class="ccam-which"/.test(s));
    for (const t of ['Vertical and wide', 'Hochkant und breit', 'Vertical y ancho', 'This phone records the vertical video only.', 'Dieses Handy nimmt nur das Hochkant-Video auf.', 'Este móvil graba solo el vídeo vertical.', 'Save both', 'Beide speichern', 'Guardar los dos'])
        assert.ok(s.includes(t), t);
    assert.ok(/if \(!setEl\.hidden\) \{ closeSet\(\); return; \}/.test(s), 'Back from the settings page goes to the camera, one step');
    const css = read('companion-cam.css');
    assert.ok(/\.ccam-pip\.ccam-pip-off/.test(css) && /prefers-reduced-motion[^}]*\.ccam-pip/.test(css));
    assert.ok(/grp\.rotation\.set\(0\.42/.test(s), 'her body seen a little from above: round, not a flat disc');
});

test('Studio from Home: its own round Back goes home, no "‹ Home" pill over its content', () => {
    const s = read('home-back.js');
    const i = s.indexOf("var sb = studio && D.getElementById('back');"), j = s.lastIndexOf('W.LowiHomeBack.add(tap);');
    assert.ok(i > 0 && j > i, 'the Studio branch returns before the pill is made');
    assert.ok(/sb\.addEventListener\('click'[^\n]*tap\(\)/.test(s));
    assert.ok(read('studio/index.html').includes('id="back"'));
});
