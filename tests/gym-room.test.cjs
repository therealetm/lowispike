// 29 Nov 2026 (Emmanuel: "I want to click on X to leave ... It should be X and Xing out, and then getting back to the main page ... Make it
// look like an actual gym. Gamify it just like you gamified the kitchen ... the UI design all needs to be the same").
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('X in a workout leaves at once when nothing is worth saving (under 3 minutes), no question, no congratulations', () => {
  const h = R('index.html');
  assert.match(h, /function endAsk\(\)\{ if \(!P\) return; if \(P\.moved < 180\) \{ quitNow\(\); return; \}/);
  /* 27 Dec 2026 (XP made visible, "never silently nothing"): it still leaves at once, with no question and no congratulations. What
     changed: quitNow(gone) says in ONE short line why there is no XP when a minute or more was moved (under a minute it was a look
     inside and nothing is said), so the function no longer ends at closePlayer(). */
  /* 28 Dec 2026 (the owner: "the day scores at 0 the whole time. Same with Move"): from one minute on the minutes are kept (saveSession),
     so a short workout counts for the day. Still no question, no XP and no celebration. */
  assert.match(h, /function quitNow\(gone\)\{[^\n]*P = null;\n[\s\S]{0,420}?if \(!gone && sec >= 60\) saveSession\(\{fmt:was\.fmt, name:was\.name, mins:was\.mins, moved:sec\}\);\n  closePlayer\(\);\n  if \(!gone && sec >= 60\) try \{[^\n]*MF\.none\("short", mvLang\(\)\)[^\n]*\} catch\(e\)\{\} \}/);
  assert.doesNotMatch(h.slice(h.indexOf('function quitNow(gone){'), h.indexOf('function endAsk(){')), /celebrateSession|award|mv-confirm/, 'still no question, no XP, no celebration');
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
  // 24 Dec 2026 (the rooms redesign, the owner: "Don't make me have to go into the widget room to notice that there's even a tiny thing
  // that is from the old design"): the black, brass and walnut gym is gone; the room wears the rooms' glass (navy to teal, #5eead4).
  // The buttons are still there, each reachable one way (tests/rooms-workout-20261224.test.cjs walks the new page).
  const css = R('gym-room.css');
  assert.match(css, /html:root body #mv-screen\.gym\.gym:not\(\[data-w3emb\]\) \{ background-color: #071d27 !important;/, 'the rooms\' own background');
  assert.ok(!/#2a2219|#15120e|#d9b26a|#f3d99c/i.test(css), 'no brown or gold left');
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
  // 24 Dec 2026 (the rooms redesign): the four brass buttons are plain rows under "More" now, each opening its own page in the room
  // (the safety notes are a fifth: the old sheet opened under the rooms and seemed to do nothing)
  assert.match(g, /\['steps', 'history', 'gear', 'parts', 'book', 'safety'\]\.indexOf\(k\) >= 0\) setView\(k\)/);
  for (const k of ['gear', 'steps', 'history']) assert.match(g, new RegExp("row\\('" + k + "'"), k);
  assert.match(g, /function openDrawer\(k\)/); assert.match(g, /function after\(s\)/);
});
// 29 Nov 2026 (Emmanuel: "when you update something, you update everything ... Stop making things cover ... we can't see his feet or
// his head ... why is the text so big?"): the workout player and Mirror mode wear the gym's look; nothing sits on the figure.
test('the workout player and Mirror mode match the gym; the figure is never covered; short text', () => {
  // 24 Dec 2026 (the rooms redesign, the owner: "when doing the gym workouts, you don't see yourself ... Don't make me have to go into
  // the widget room to notice that there's even a tiny thing that is from the old design"): gym-player.css (black and brass) holds no
  // rules any more; the player and the camera workouts are dressed in workout-room.css, in the rooms' look. What this test guarded
  // still holds there: nothing sits on the figure (the safety tip and the working label are beside or under it), short text.
  const c = R('gym-player.css'), w = R('workout-room.css'), h = R('index.html');
  assert.match(h, /<link rel="stylesheet" data-tb-keep href="gym-room\.css\?v=[^"]+">\n<link rel="stylesheet" href="gym-player\.css\?v=/);
  assert.ok(!/\{/.test(c.replace(/\/\*[\s\S]*?\*\//g, '')), 'gym-player.css holds no rules');
  assert.match(w, /#mv-player \.mv-safe \{ position: static !important;/, 'the safety tip is not on the figure');
  assert.match(w, /#mv-player #mp-zone \{ position: static !important;/, 'the working label is under the figure');
  assert.match(w, /#mv-player #mv-gear, #mv-player #mv-easy \{ display: none !important; \}/);
  assert.ok(h.includes('<div class="mv-stage mp-stage wkp-stage"><svg id="mv-fig" viewBox="10 0 190 200" aria-hidden="true"></svg><div class="mv-count" id="mv-count">3</div></div>'), 'the stage holds the figure and the countdown, nothing else');
  assert.ok(!/#2a2219|#17130e|#d9b26a/i.test(w), 'no brown or gold');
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
