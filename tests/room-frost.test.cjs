/* Frosted rooms (8 Dec 2026): Kitchen, Workout Lab and Community take the shared frosted-glass look through one stylesheet. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = R('room-frost.css');
test('room-frost.css is loaded by the app and cached for offline', () => {
  assert.match(R('index.html'), /<link rel="stylesheet" href="room-frost\.css\?v=/);
  assert.match(R('sw.js'), /"room-frost\.css"/);
});
test('it covers the Kitchen, the Workout Lab and the Community', () => {
  for (const sel of ['#tab-shelf', '#mv-screen.gym', '#tab-foryou', '#cookHoloScrim', '.gy-floor', '.co-start', '#cpRoom', '.rm-feed']) assert.ok(css.includes(sel), sel);
});
test('the backdrop is made in code, never a picture (no-wallpaper rule)', () => {
  assert.ok(!/url\(/.test(css), 'no url() in room-frost.css');
});
test('it only changes colours: no layout, size or visibility rules', () => {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const prop of ['display', 'position', 'width', 'height', 'margin', 'padding', 'inset', 'top', 'left', 'z-index', 'visibility', 'opacity', 'pointer-events'])
    assert.ok(!new RegExp('[{;]\\s*' + prop + '\\s*:').test(body), prop + ' must not be set here');
});
test('the light theme keeps its own Kitchen and Community colours', () => {
  const lines = css.split('\n').filter((l) => /#tab-shelf|#tab-foryou|#cookHoloScrim/.test(l) && /^html/.test(l));
  assert.ok(lines.length > 5); for (const l of lines) assert.ok(l.includes(':not(.lt)'), l.slice(0, 80));
});
test('recipe pages, cook mode and the billiards table take the frosted look too, dark theme only', () => {
  /* 1 Jan 2027, night: cooking is its own black stage, cook-slides.css */ for (const sel of ['.p2-recov', '.rt-felt', '.rt-rail', '.rt-board', '.rt-stick']) assert.ok(css.includes(sel), sel);
  const lines = css.split('\n').filter((l) => /\.p2-recov|\.p2-ckov|\.rt-wrap/.test(l) && /^html/.test(l));
  assert.ok(lines.length >= 2, 'the recipe page itself is bento since 1 Jan 2027'); for (const l of lines) assert.ok(l.includes(':not(.lt)'), l.slice(0, 80));
});
test('28 Dec 2026: the Community glow is one picture, never a 340px tile (seen with Reduce Motion on, where nothing else set the size back)', () => {
  const r = css.slice(css.indexOf('#tab-foryou#tab-foryou.tab.active {')), rule = r.slice(0, r.indexOf('}'));
  assert.match(rule, /background-image: var\(--rf-frost\) !important; background-size: 100% 100% !important; background-repeat: no-repeat !important/);
});
