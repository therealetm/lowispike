'use strict';
/* 9 Dec 2026, Emmanuel: "when I tilt my phone as I'm playing the game, it looks weird ... it looks squeezed". An iPhone turned on its
   side can send its resize before the screen has its new shape, or none (seen in Chromium by dropping the resize events: the ride's
   picture stayed 390x844 stretched over an 844x390 screen). The ride now checks its size every frame and again after a turn; Home
   measures again after a turn. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const sr = read('stream-ride.js'), bw = read('body-world-3d.js');

test('the ride: every frame its picture has the shape of the screen it is drawn on', () => {
    const i = sr.indexOf('function step(dt) {'), j = sr.indexOf('\n}\n', i), st = sr.slice(i, j);
    assert.ok(st.includes("if (G.mode !== 'home' && !G.leaving && RUN.clientWidth && RUN.clientHeight && (RUN.clientWidth !== vw || RUN.clientHeight !== vh)) size();"), 'checked at the start of every ride frame');
    assert.ok(st.indexOf('size();') < st.indexOf('\n', st.indexOf('size();')) && st.indexOf('size();') < 900, 'before it draws');
    assert.ok(/  else step\(dt\);/.test(sr), 'every frame that is not Home is a step');
    const k = sr.indexOf('function size() {'), sz = sr.slice(k, sr.indexOf('\n}\n', k));
    assert.ok(sz.includes('vw = Math.max(1, RUN.clientWidth || innerWidth); vh = Math.max(1, RUN.clientHeight || innerHeight);') && sz.includes('CAM.aspect = vw / vh;') && sz.includes('CAM.updateProjectionMatrix()'), 'size() takes the new shape for the picture and the camera');
});

test('after a turn the ride and Home measure again, also when the turn\'s own resize came too early', () => {
    for (const [name, src, fn] of [['ride', sr, 'turned'], ['Home', bw, 'turned']]) {
        assert.ok(src.includes("W.addEventListener('orientationchange', " + fn + ');'), name + ': orientationchange');
        assert.ok(src.includes("W.screen.orientation.addEventListener('change', " + fn + ')'), name + ': screen.orientation');
        assert.ok(/\[60, 250, 600\]\.forEach\(ms => setTimeout\(/.test(src), name + ': again a little later');
    }
    assert.ok(bw.includes("W.visualViewport.addEventListener('resize', () => setTimeout(reflow, 60))"), 'Home: the visible area changed');
    assert.ok(bw.includes("W.addEventListener('resize', reflow);"), 'the plain resize stays');
});
