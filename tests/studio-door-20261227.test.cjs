'use strict';
/* 27 Dec 2026 (night), Emmanuel with a screenshot of the Studio tab: "Dude where is it all? Put it here so it's clearly visible &
   usable". What the Studio can make stands on its own page, above the counts. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function page(lang, o) {
  const doc = { addEventListener() {}, querySelector: () => null, getElementById: () => null };
  const w = { document: doc, localStorage: { getItem: () => null, setItem() {} }, STUDIO: { L: lang, esc: s => String(s), sw: () => [], fmtViews: String, cover: () => '' }, location: { pathname: '/studio/' }, setTimeout, clearTimeout, console };
  if (!o.noMaker) w.StudioRemix = { open() {} };
  if (!o.noConnect) w.StudioConnect = { open() {}, title: () => 'CONNECT', icon: () => '<path d="M1 1"/>' };
  if (o.text) w.StudioStyle = { rowHTML: () => '<button data-sty="open">TEXT</button>' };
  w.window = w; vm.runInNewContext(R('studio/space.js'), w); return w.StudioSpace.html({ name: 'Lena', handle: '@lena.kocht.example' }, 'vid');
}
test('the AI video maker is the filled button on the Studio page, above the counts, in three languages', () => {
  for (const [l, b] of [['en', 'Make a video with AI'], ['de', 'Video mit KI machen'], ['es', 'Crear un vídeo con IA']]) {
    const h = page(l, { text: true }); assert.ok(h.includes('<b>' + b + '</b>'), l);
    const i = h.indexOf('class="cs-mk" data-h="remix"'); assert.ok(i > h.indexOf('</header>') && i < h.indexOf('class="cs-stats"'), 'between the name and the counts');
    assert.equal(h.split('data-h="remix"').length, 2, 'once');
  }
});
test('under it the text for a video and Connect your AI, side by side; one alone takes the width', () => {
  const h = page('en', { text: true }), a = h.indexOf('data-h="remix"'), t = h.indexOf('data-sty="open"'), c = h.indexOf('data-h="connect"');
  assert.ok(a < t && t < c && c < h.indexOf('class="cs-stats"')); assert.match(h, /class="cs-do2"/); assert.match(h, /<svg[^>]*><path d="M1 1"\/><\/svg>/, 'its icon is drawn');
  assert.match(page('en', {}), /class="cs-do2 is-one"/);
});
test('when a part did not load, the page stands without its door', () => {
  const h = page('en', { noMaker: true, noConnect: true, text: true }); assert.ok(!/cs-do|data-h="remix"|data-h="connect"/.test(h)); assert.match(h, /data-sty="open"/);
});
test('the taps open the screens, the button is big enough, and it is written down', () => {
  const H = R('studio/home.js'), css = R('studio/hub.css');
  assert.match(H, /if \(k === 'remix'\) return W\.StudioRemix && W\.StudioRemix\.open\(\);/); assert.match(H, /if \(k === 'connect'\) return W\.StudioConnect && W\.StudioConnect\.open\(\);/);
  assert.match(css, /\.cs-mk\{[^}]*min-height:64px/); assert.match(css, /max-height:640px\)\{[^\n]*\.cs-mk\{min-height:50px[^\n]*\.cs-do2 \.cs-wl\{min-height:44px/);
  assert.match(R('DECISIONS.md'), /what the Studio can make stands on the Studio page/);
});
