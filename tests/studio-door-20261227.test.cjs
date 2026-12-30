'use strict';
/* 27 Dec 2026 (night), Emmanuel with a screenshot of the Studio tab: "Dude where is it all? Put it here so it's clearly visible &
   usable". What the Studio can make stands on its own page, above the counts. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function page(lang, o) {
  const doc = { addEventListener() {}, querySelector: () => null, getElementById: () => null };
  const w = { document: doc, localStorage: { getItem: () => null, setItem() {} }, STUDIO: { L: lang, esc: s => String(s), sw: () => [], fmtViews: String, cover: () => '' }, location: { pathname: '/studio/' }, setTimeout, clearTimeout, console };
  if (!o.noMaker) { w.StudioRemix = { open() {} }; w.StudioAiMedia = { openFood() {} }; }
  if (!o.noConnect) w.StudioConnect = { open() {}, title: () => 'CONNECT', icon: () => '<path d="M1 1"/>' };
  if (o.text) w.StudioStyle = { rowHTML: () => '<button data-sty="open">TEXT</button>' };
  w.window = w; vm.runInNewContext(R('studio/space.js'), w); return w.StudioSpace.html({ name: 'Lena', handle: '@lena.kocht.example' }, 'vid');
}
/* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): one button became two, Talking video and Cooking video, under one heading; the folders took the place of the counts. */
/* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): with the camera they are one group, Make a video; each is a lit compartment. Before: 'Make a video with AI', two filled mint buttons. */
test('the AI video makers are the two lit tiles on the Studio page, above the folders, in three languages', () => {
  for (const [l, b] of [['en', 'Make a video'], ['de', 'Video machen'], ['es', 'Crear un vídeo']]) {
    const h = page(l, { text: true }); assert.ok(h.includes('<h2>' + b + '</h2>'), l);
    const i = h.indexOf('cs-mk bx-k-teal" data-h="remix"'); assert.ok(i > h.indexOf('</header>') && i < h.indexOf('cs-mk bx-k-amber" data-h="pfood"') && h.indexOf('data-h="pfood"') < h.indexOf('class="cs-folds"'), 'between the name and the folders');
    assert.equal(h.split('data-h="remix"').length, 2, 'once');
  }
});
test('under the folders the text for a video and Connect your AI, side by side; one alone takes the width', () => {
  const h = page('en', { text: true }), a = h.indexOf('data-h="remix"'), t = h.indexOf('data-sty="open"'), c = h.indexOf('data-h="connect"');
  assert.ok(a < t && t < c && h.indexOf('class="cs-folds"') < t); assert.match(h, /class="bx-g cs-do2"/); assert.match(h, /<svg[^>]*><path d="M1 1"\/><\/svg>/, 'its icon is drawn');
  assert.match(page('en', {}), /class="bx-g cs-do2 is-one"/);
});
test('when a part did not load, the page stands without its door', () => {
  const h = page('en', { noMaker: true, noConnect: true, text: true }); assert.ok(!/data-h="remix"|data-h="pfood"|data-h="connect"/.test(h)); assert.match(h, /data-sty="open"/); assert.match(h, /cs-film bx-k-red is-wide" data-h="camgo"/, 'the camera takes the whole row');
});
test('the taps open the screens, the button is big enough, and it is written down', () => {
  const H = R('studio/home.js'), css = R('studio/hub.css');
  assert.match(H, /if \(k === 'remix'\) return W\.StudioRemix && W\.StudioRemix\.open\(\{format: 'talk'\}\);/ /* 30 Dec 2026: the door says which sort. Before: open() */); assert.match(H, /if \(k === 'connect'\) return W\.StudioConnect && W\.StudioConnect\.open\(\);/);
  assert.match(css, /\.bx-t\.cs-mk\{[^}]*min-height:78px/); assert.match(css, /\.cs-all\{[^}]*min-height:44px/);
  assert.match(R('DECISIONS.md'), /what the Studio can make stands on the Studio page/);
});
