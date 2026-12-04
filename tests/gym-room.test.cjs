// 29 Nov 2026 (Emmanuel: "I want to click on X to leave ... It should be X and Xing out, and then getting back to the main page ... Make it
// look like an actual gym. Gamify it just like you gamified the kitchen ... the UI design all needs to be the same").
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('X in a workout leaves at once when nothing is worth saving (under 3 minutes), no question, no congratulations', () => {
  const h = R('index.html');
  assert.match(h, /function endAsk\(\)\{ if \(!P\) return; if \(P\.moved < 180\) \{ quitNow\(\); return; \}/);
  assert.match(h, /function quitNow\(\)\{[^\n]*P = null; closePlayer\(\); \}/);
});
test('the Move screen is a gym: a mirror and machines as the buttons, one card with big time buttons and one Start, three languages', () => {
  const W = { localStorage: { getItem: () => null } }; W.window = W;
  const D = { documentElement: { lang: 'en' }, addEventListener() { } };
  vm.runInNewContext(R('gym-room.js'), { window: W, document: D, localStorage: W.localStorage });
  const G = W.LowiGym, out = G.html({ name: k => k, mins: 10, moved: 4, goal: 10, streak: 2, days: [{ l: 'M', on: true }], meal: true, hinge: true });
  for (const k of ['mirror', 'desk', 'seat', 'walk', 'lift', 'bed', 'hinge']) { assert.match(out, new RegExp('data-k="' + k + '"'), k); assert.ok(!/Gradient/.test(G.ART[k]()), k + ' is flat like the kitchen'); }
  assert.match(out, /data-mv="quick" data-fmt="desk" data-min="10"/, 'just ate: one button');
  for (const [k, v] of Object.entries(G._S)) assert.ok(v.length === 3 && v.every(Boolean), k);
  const h = R('index.html');
  assert.match(h, /s\.classList\.add\("gym"\); h \+= LowiGym\.html\(/);
  assert.match(h, /<script src="gym-room\.js\?v=/); assert.match(R('sw.js'), /"gym-room\.css", "gym-room\.js"/);
  assert.match(R('gym-room.css'), /#mv-screen\.gym \{ background: radial-gradient\(90% 50% at 50% 0%, #2a2219 0%, #15120e 55%, #0a0908 100%\)/, 'the kitchen\'s own background');
});
// 29 Nov 2026 (Emmanuel, dad's Xiaomi: "the phone gets stuck when you're clicking on any of the bubbles", dark icons)
test('Android: no live blur, the 3D world sleeps under the kitchen and a workout, a lighter world resolution', () => {
  const h = R('index.html'), w = R('body-world-3d.js');
  assert.match(h, /if\(\/Android\/i\.test\(navigator\.userAgent\)\)document\.documentElement\.classList\.add\("lw-lite"\)/);
  assert.match(h, /html\.lw-lite \*,html\.lw-lite \*::before,html\.lw-lite \*::after\{-webkit-backdrop-filter:none!important;backdrop-filter:none!important\}/);
  assert.match(w, /if \(H\.classList\.contains\('kg-on'\) \|\| D\.querySelector\('#mv-player\.on, #mmOv, \.gy-card'\)\) return true;/);
  assert.match(w, /if \(env\.android\) return \(env\.mem && env\.mem <= 2\) \? 1 : 1\.25;/);
});
// 29 Nov 2026 (Emmanuel: "You update it then just stuff all the rubbish below? ... tidy up"): nothing hangs below the gym; gear, audiobook,
// steps and history are four brass buttons on the gym's shelf, each opening its own card.
test('the gym page ends with the shelf: no session list, no loose cards below', () => {
  const h = R('index.html'), g = R('gym-room.js');
  assert.ok(!h.includes('<div class="mv-quick">'), 'no second list of sessions in the gym (4 Dec 2026: the old list is deleted)');
  assert.match(h, /s\.innerHTML = '<div class="stack">' \+ h \+ LowiGym\.shelf\(\{/); assert.match(h, /LowiGym\.after\(s\); return; \}/);
  for (const k of ['gear', 'book', 'steps', 'history']) assert.match(g, new RegExp("\\['gear', 'book', 'steps', 'history'\\]"), k);
  assert.match(g, /function openDrawer\(k\)/); assert.match(g, /function after\(s\)/);
});
// 29 Nov 2026 (Emmanuel: "when you update something, you update everything ... Stop making things cover ... we can't see his feet or
// his head ... why is the text so big?"): the workout player and Mirror mode wear the gym's look; nothing sits on the figure.
test('the workout player and Mirror mode match the gym; the figure is never covered; short text', () => {
  const c = R('gym-player.css'), h = R('index.html');
  assert.match(h, /<link rel="stylesheet" href="gym-room\.css\?v=[^"]+">\n<link rel="stylesheet" href="gym-player\.css\?v=/);
  assert.match(c, /\.mp-stage > \.mv-safe \{ position: static !important;/, 'the safety tip is not on the figure');
  assert.match(c, /\.mp-stage > \.mp-zone \{ position: static !important;/, 'the working label is under the figure');
  assert.match(c, /#mv-gear, html #app #mv-player\.mp #mv-easy \{ display: none !important; \}/);
  assert.match(c, /\.mm-ov \{ background: radial-gradient\(90% 50% at 50% 0%, #2a2219 0%/);
  assert.match(R('AGENTS.md'), /## Update the whole journey \(Emmanuel, 29 Nov 2026\)/);
});
// 29 Nov 2026 (Emmanuel, deadlift screenshots: "can't even see the leg ... check all others that they are clearly seen"): without the
// camera, Mirror mode scales the whole drawing into the space between the top bar (and rep counter) and the bottom card.
test('Mirror mode without camera fits the figure between the top bar and the card', () => {
  const m = R('mirror-move.js');
  assert.match(m, /function fitFree\(view, s\) \{\n        if \(!flow \|\| flow\.mode === 'camera' \|\| !ov\) return;/);
  assert.match(m, /HG\(\)\.paint\(ctx, s, view, now, \{ sm \}\)/); assert.match(m, /fitFree\(view, s\); HG\(\)\.paint/);
  assert.match(m, /ctx\.clearRect\(0, 0, view\.W, view\.H\); fitFree\(view, s\);\n        const A = s\.phase/);
});
