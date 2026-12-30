'use strict';
/* 30 Dec 2026 (Emmanuel, with two screenshots of a page he could not read: "check every mode when changing colour cause I change the
   colour to white or day and all of a sudden a lot of things not even readable or visible"). There used to be two interfaces, a dark one
   and an older light one that no new page was drawn for. Now there is ONE: dark boxes with white words. A mode (Day, Dark, Night,
   Auto, any spot on the slider) changes the ground behind the boxes and the companion's world, nothing else. */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const A = require('../atmosphere-core.js');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = c => c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const over = (g, a) => g.map(v => v * (1 - a) + 255 * a);

test('white words are easy to read on the ground at every half step of the day, quiet words too, in Dark and in Night', () => {
  for (const black of [false, true]) for (let p = 0; p <= 100; p += .5) {
    const h = A.ground(p, black); assert.match(h, /^#[0-9a-f]{6}$/); const g = rgb(h);
    assert.ok(ratio([255, 255, 255], g) >= 7, `white at ${p}: ${ratio([255, 255, 255], g).toFixed(1)} on ${h}`);
    assert.ok(ratio(over(g, .7), g) >= 4.5, `quiet words at ${p}: ${ratio(over(g, .7), g).toFixed(1)} on ${h}`);
  }
});
test('the ground glides through the day without a jump and differs between the named places', () => {
  for (const black of [false, true]) for (let p = .5; p <= 100; p += .5) { const a = rgb(A.ground(p - .5, black)), b = rgb(A.ground(p, black)); assert.ok(Math.max(...a.map((v, i) => Math.abs(v - b[i]))) <= 8, 'jump at ' + p); }
  assert.equal(new Set(A.MARKS.map(m => A.ground(m.p))).size, A.MARKS.length);
  assert.equal(A.ground(A.NIGHT, true), '#050505', 'Dark is true black'); assert.notEqual(A.ground(A.NIGHT, false), '#050505', 'Night is blue');
  for (const bad of [undefined, null, 'x', NaN]) assert.match(A.ground(bad), /^#[0-9a-f]{6}$/);
});
test('no second, light interface is left in any style sheet, script or page of the app', () => {
  const files = cp.execFileSync('git', ['ls-files', '*.css', '*.js', 'index.html', 'studio/*'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')
    .filter(f => /\.(css|js|html)$/.test(f) && !/^(vendor|tests|tools|fakeaway|scripts|supabase|\.agents|website)\//.test(f) && fs.existsSync(path.join(root, f)));
  assert.ok(files.length > 200);
  const bad = files.filter(f => /\[data-(?:ui|theme)=["']?light/.test(read(f)) || /html\.lt[ :.]/.test(read(f)));
  assert.deepEqual(bad, []);
  assert.ok(!fs.existsSync(path.join(root, 'appearance.js')), 'the old Appearance sheet is gone');
});
test('the ground is there before the first paint and the same in the Studio', () => {
  const html = read('index.html'), st = read('studio/index.html'), at = read('atmosphere.js');
  assert.match(html, /lowi\.gr/); assert.match(st, /lowi\.gr/); assert.match(st, /addEventListener\(["']storage["']/); assert.match(at, /--gr/);
  assert.ok(html.indexOf('lowi.gr') < html.indexOf('<div id="app"'), 'set before the first thing of the app exists');
  assert.doesNotMatch(html, /setAttribute\(["']data-theme["'],\s*["']light["']\)/);
});
test('pages, bars and fades stand on the ground colour, never on a black strip of their own', () => {
  const B = read('bento-app.css'), P = read('studio/box-pages.css'), H = read('studio/hub.css'), T = read('studio/st.css'), M = read('meal-detail.css'), L = read('lowi-design.css'), F = read('settings-box.css');
  for (const [n, c] of [['bento-app', B], ['box-pages', P]]) assert.doesNotMatch(c, /linear-gradient\(180deg,#070c0b/, n);
  assert.match(H, /\.st-top::before\{[^}]*linear-gradient\(180deg,var\(--gr,#050505\)/); assert.match(T, /\.st-page\{[^}]*background:var\(--gr,#000\)/);
  assert.match(M, /\.lm-page\{[^]*?background-color:var\(--gr,#040a18\)/); assert.match(M, /--lm-glass:#101413/, 'solid boxes on the ground, no see-through ones');
  assert.match(L, /--ld-bg: var\(--gr, #040a18\)/); assert.match(F, /body \.fbk-ov,/, 'the inbox too, however it was opened'); assert.doesNotMatch(F, /\.(?:fbk|pd)-ov\.cme-sub/);
});
test('the buttons of the inbox are readable: dark words on the light ones', () => {
  const F = read('feedback.css'), pick = re => { const m = F.match(re); assert.ok(m, re); return [m[1], m[2]].map(rgb); };
  for (const re of [/\.fbk-rvs\.wait \{ background: (#[0-9a-f]{6}); color: (#[0-9a-f]{6})/, /\.fbk-rvs\.live \{ background: (#[0-9a-f]{6}); color: (#[0-9a-f]{6})/, /\.fbk-btn\.fbk-pri \{ background: (#[0-9a-f]{6}); border-color: transparent; color: (#[0-9a-f]{6})/]) { const [a, b] = pick(re); assert.ok(ratio(a, b) >= 7, re + ' ' + ratio(a, b)); }
});
