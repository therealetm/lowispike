'use strict';
/* 29 Dec 2026 (the owner): "When someone uploads the profile picture, it has to look crispy. It has to look exactly like the way that they
   uploaded it. Because that picture is also what the people use to generate an AI version of themselves." and "where do I even see the
   upload more image so your AI can clone you button". Also his screenshot of the AI videos row: "why does it say you're okay ... the
   other video says something I can't even read". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const AP = require('../avatar-photo.js'), idx = R('index.html'), pp = R('profile-page.js'), me = R('studio/me.js'), space = R('studio/space.js'), frame = R('studio-frame.js');

test('the whole photo is kept: its own shape, never blown up, up to 2048 px', () => {
  assert.deepEqual(AP.fit(3024, 4032), {w: 1536, h: 2048}); assert.deepEqual(AP.fit(4032, 3024), {w: 2048, h: 1536}); assert.deepEqual(AP.fit(500, 640), {w: 500, h: 640});
  assert.deepEqual(AP.middle(4032, 3024), {x: 504, y: 0, s: 3024}); assert.deepEqual(AP.middle(500, 640), {x: 0, y: 70, s: 500});
  assert.deepEqual(AP.steps(1536, 400), [768, 400], 'halved on the way down, so hair and eyes stay clean'); assert.deepEqual(AP.steps(300, 300), [300]);
});
test('the name says that the whole photo is there and which shape it has', () => {
  const b = 'https://lena-kocht.example/u1/avatar-1766900000000';
  assert.deepEqual(AP.whole(b + '-hd-1536x2048.jpg'), {url: b + '-hd-big.jpg', ar: .75, px: 1536}); assert.deepEqual(AP.whole(b + '-hd.jpg'), {url: b + '-hd-big.jpg', ar: 1, px: 1200});
  for (const x of [b + '.jpg', 'data:image/jpeg;base64,AAAA', '', null, 'https://lena-kocht.example/x.jpg']) assert.equal(AP.whole(x), null);
});
test('an old small picture is shown as large as it stays sharp, not blown up across the phone', () => {
  assert.equal(AP.sharpWidth(320, 3), 213); assert.equal(AP.sharpWidth(320, 1), 320); assert.ok(AP.sharpWidth(1536, 3) > 720);
  assert.match(pp, /box\.style\.maxWidth = AP\(\)\.sharpWidth\(one\.naturalWidth \|\| 320, dpr\)/);
});
test('the photo waits on the phone until it is up, and the next start tries again', () => {
  assert.match(idx, /const AP = window\.LowiAvatarPhoto, p = await AP\.make\(f\); AP\.keep\(p\); cb\(p\.small\);/);
  const sync = idx.slice(idx.indexOf('R2.syncAvatar = async function(){'), idx.indexOf('function heroHTML(){'));
  assert.match(sync, /set = w && w\.small === a \? w : null/, 'only the photo that is the picture now'); assert.match(sync, /if \(set && AP\.whole\(url\)\) AP\.drop\(\);/, 'forgotten only once the whole one is up'); assert.match(sync, /url && s\.user\.avatar === a/, 'changed meanwhile: not overwritten');
  assert.match(idx, /LowiAvatarPhoto\.waiting\(\)\.then\(w => \{ if \(!w\) return; if \(w\.small === S\.user\.avatar\) LowiR2\.syncAvatar\(\); else LowiAvatarPhoto\.drop\(\); \}\)/);
  assert.match(idx, /indexedDB\.deleteDatabase\("lowi-photo"\)/, 'signing out takes it off this phone'); assert.match(R('home-settings-sleep-v2.js'), /deleteDatabase\('lowi-photo'\)/, 'deleting the account too');
  assert.match(R('sw.js'), /"avatar-photo\.js"/); assert.match(idx, /<script src="avatar-photo\.js\?v=[\w-]+"><\/script><script src="profile-page\.js/);
  const u = R('u/index.html'), at = u.indexOf('<script src="../avatar-photo.js"></script>'); assert.ok(at > 0 && at < u.indexOf('<script src="../profile-page.js"'), 'the public page shows the whole photo too');
});
test('the place where a photo was taken never goes along: every file is drawn anew', () => {
  const src = R('avatar-photo.js'); assert.match(src, /const mid = await blobOf\(/); assert.match(src, /let big = await blobOf\(whole\.c/); assert.doesNotMatch(src, /big[:=] ?file|big: file/);
});
test('a replaced or removed picture takes its whole photo off the server, and only the own one', () => {
  const src = /dropAvatar\(url\)\{ try \{([\s\S]*?)\} catch\(e\)\{\} \}/.exec(idx)[1], gone = [], U = '00000000-0000-4000-8000-000000000001';
  const f = new Function('window', 'LowiAvatarPhoto', 'live', 'uid', 'sb', 'BUCKET', 'url', src); const sb = {storage: {from: () => ({remove: l => { gone.push(...l); return Promise.resolve(); }})}}, W = {LowiAvatarPhoto: AP};
  f(W, AP, true, U, sb, 'media', 'https://lena-kocht.example/public/media/' + U + '/avatar-1766900000000-hd-1536x2048.jpg'); f(W, AP, true, U, sb, 'media', 'https://lena-kocht.example/public/media/' + U.replace(/1$/, '2') + '/avatar-1766900000000-hd-1536x2048.jpg'); f(W, AP, true, U, sb, 'media', 'https://lena-kocht.example/x.jpg');
  assert.deepEqual(gone, [U + '/avatar-1766900000000-hd-big.jpg']);
});
test('your own picture leads to a new photo and to more photos of you', () => {
  const f = pp.slice(pp.indexOf('    function openPhoto(st, b) {'), pp.indexOf('    /* ---- the More page'));
  assert.match(f, /data-big="new"/); assert.match(f, /data-big="more"/); assert.match(f, /W\.LowiStudioFrame\.me\(\)/); assert.match(f, /own \? '<p class="pp-bigold"/, 'only under your own');
  assert.match(frame, /function me\(\) \{/); assert.match(frame, /M\.open\(\)/); assert.match(frame, /video, me, destroy/);
  for (const k of ['photoNew', 'photoAdd', 'photoMore', 'photoMoreS', 'photoOld']) { const m = new RegExp(k + ": \\[('[^']+'), ('[^']+'), ('[^']+')\\]").exec(pp); assert.ok(m, k); assert.equal(new Set(m.slice(1)).size, 3, k); }
});
test('the AI you is made from the whole photo', () => {
  const src = /function profile\(\) \{([\s\S]*?)\n  \}/.exec(me)[1], f = u => new Function('user', src)(() => u), b = 'https://lena-kocht.example/u1/avatar-1766900000000';
  assert.deepEqual(f({avatarUrl: b + '-hd-1536x2048.jpg', avatar: 'data:image/jpeg;base64,AA'}), [b + '-hd-big.jpg', b + '-hd-1536x2048.jpg', 'data:image/jpeg;base64,AA']); assert.deepEqual(f({avatarUrl: b + '-hd.jpg'}), [b + '-hd-big.jpg', b + '-hd.jpg']); assert.deepEqual(f({avatarUrl: b + '.jpg'}), [b + '.jpg']);
});
/* 31 Dec 2026 (DECISIONS.md "The Studio asks one thing at a time"): the first thing behind the door More, which names it. Before: on the front page itself. */
test('"More photos of you" is one tap from the Studio\'s front page: first behind More, and the door says so', () => {
  assert.match(space, /function moreHTML\(\) \{ return '<div class="bx cs"><div class="bx-g">' \+ \(W\.StudioMe && W\.StudioMe\.front \? W\.StudioMe\.front\(\) : ''\)/); assert.match(space, /moreS: \['Photos of you/); assert.match(me, /fT: \['More photos of you', 'Mehr Fotos von dir', 'Más fotos tuyas'\]/);
  assert.match(me, /onScreen\(\) && Date\.now\(\) - ASKAT > 60000/, 'nothing is asked for a page nobody looks at, and not at every paint');
});
function shelf() {
  const w = {document: {addEventListener() { }}, localStorage: {getItem: () => null, setItem() { }, removeItem() { }}, STUDIO: {L: 'de', esc: String}, setTimeout, clearTimeout};
  new Function('window', 'document', 'setInterval', R('studio/ai-shelf.js'))(w, w.document, () => 0); return w.StudioShelf;
}
test('the AI videos row: plain labels, clean titles', () => {
  const S = shelf(); assert.deepEqual(S._T.ok, ['Preview', 'Vorschau', 'Vista previa']); assert.deepEqual(S._T.okA, ['Watch and approve', 'Ansehen und freigeben', 'Mirar y aprobar']);
  for (const [a, b] of [['[Three pans, one dinner', 'Three pans, one dinner'], ['[Hook] Three pans', 'Three pans'], ['[Pasta]', 'Pasta'], ['Hook: Three pans', 'Three pans'], ['“Three pans', 'Three pans'], ['Bowl (vegan)', 'Bowl (vegan)'], ['Lunch – 10 min!', 'Lunch – 10 min!'], ['', ''], [null, '']]) assert.equal(S.tidy(a), b);
});
test('the picture of a video never shows half words: a frame without words, else the part without them', () => {
  const S = shelf()._pic, w = 180, h = 320, px = f => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y), i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } return d; };
  const plate = (x, y) => ((x - 90) ** 2 + (y - 120) ** 2 < 3600 ? 245 : 45), words = (x, y) => (y >= 220 && y < 240 && x > 20 && x < 160 ? (x % 8 < 3 ? 255 : 0) : plate(x, y));
  assert.deepEqual(S.freeBand(S.wordRows(px(plate), w, h)), {y: 0, h}, 'a white plate is not a word');
  const b = S.clear(S.freeBand(S.wordRows(px(words), w, h)), h); assert.equal(b.y, 0); assert.ok(b.h > 190 && b.h <= 214, String(b.h));
  const q = S.cutOf({y: b.y * 2, h: b.h * 2}, 360, 640); assert.ok(q.y + q.h <= 430); assert.ok(Math.abs(q.w / q.h - 9 / 16) < .01); assert.ok(Math.abs(q.x * 2 + q.w - 360) < 1);
  assert.deepEqual(S.cutOf({y: 0, h: 200}, 360, 640), {x: 0, y: 0, w: 360, h: 640}, 'too little left: the whole picture'); assert.match(R('video-ready.js'), /lowi\.studio\.ai\.pics3\.v1/); /* 31 Dec 2026 (late): the shelf keeps pics3 since that morning; the message still read the old ones and had no picture. Before: pics2. */
});
