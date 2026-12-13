'use strict';
/* The ride goes on when you come back to the app (10 Dec 2026).
   A frame that lands while the page is hidden ends the ride's loop. Nothing started it again: the page only resized the picture.
   On the way home the ride's buttons are hidden, so a ride left for a moment could stand still with nothing to press. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'stream-ride.js'), 'utf8');

function loopParts() {
  const kick = src.match(/\nfunction kick\(\) \{[^\n]*\}\n/);
  const loop = src.match(/\nfunction loop\(now\) \{\n[\s\S]*?\n\}\n/);
  assert.ok(kick && loop, 'the loop and its starter are there');
  return kick[0] + loop[0];
}

function world() {
  const box = {
    frames: [], steps: 0,
    D: { hidden: false },
    performance: { now: () => 1000 },
    requestAnimationFrame(fn) { box.frames.push(fn); return box.frames.length; },
    hooks: { alive: () => true, lost() { } },
    step() { box.steps++; }
  };
  vm.createContext(box);
  vm.runInContext('var raf = 0, last = 0, on = true, HOLD = false, G = { mode: "ride", t: 0 };' + loopParts() + '; this.kick = kick;', box);
  return box;
}
const run = box => { const f = box.frames.shift(); f(1016); };

test('the ride draws frame after frame while the page is in view', () => {
  const w = world();
  w.kick(); assert.strictEqual(w.frames.length, 1);
  run(w); run(w); run(w);
  assert.strictEqual(w.steps, 3);
  assert.strictEqual(w.frames.length, 1, 'the next frame is asked for');
});

test('a frame that lands while the page is hidden ends the loop, and coming back starts it again', () => {
  const w = world();
  w.kick();
  w.D.hidden = true; run(w);
  assert.strictEqual(w.steps, 0, 'nothing is drawn for a screen that is off');
  assert.strictEqual(w.frames.length, 0, 'the loop has ended');
  w.kick(); assert.strictEqual(w.frames.length, 0, 'and it does not start while hidden');
  w.D.hidden = false; w.kick();
  assert.strictEqual(w.frames.length, 1, 'back in the app the loop runs again');
  run(w); assert.strictEqual(w.steps, 1);
});

test('starting twice never draws twice', () => {
  const w = world();
  w.kick(); w.kick(); w.kick();
  assert.strictEqual(w.frames.length, 1);
});

test('back in the app the page starts the ride again, not only resizes it', () => {
  assert.match(src, /size, resume: kick,/, 'the ride offers resume');
  const h = src.match(/D\.addEventListener\('visibilitychange', \(\) => \{([^\n]*)\n/);
  assert.ok(h, 'the page listens for coming back');
  assert.match(h[1], /!D\.hidden && R && R\.on\(\)/);
  assert.match(h[1], /R\.size\(\); R\.resume\(\);/);
});
