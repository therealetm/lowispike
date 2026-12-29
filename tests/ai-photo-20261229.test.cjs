'use strict';
/* 29 Dec 2026, Emmanuel: "some people have been cheating and they've been using AI pictures in the ... community chat, you know. We can
   look at metadata, right? So we should be able to determine if a picture was taken or was uploaded ... or is basically AI. And if it's
   AI, it should say AI when they upload it." ai-photo-core.js reads the original file; the answer travels in the picture's file name. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const A = require('../ai-photo-core.js'), K = require('../community-chat-core.js'), F = require('../food-points-core.js');
const IPTC = 'http://cv.iptc.org/newscodes/digitalsourcetype/';

/* ---------- small real files ---------- */
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; }, L1 = s => Buffer.from(s, 'latin1');
const chunk = (k, v) => { const b = Buffer.concat([L1(k), Buffer.isBuffer(v) ? v : L1(v)]); return Buffer.concat([u32(b.length - 4), b, u32(zlib.crc32 ? zlib.crc32(b) : 0)]); };
const png = (...more) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])), ...more, chunk('IDAT', zlib.deflateSync(Buffer.from([0, 9, 9, 9]))), chunk('IEND', '')]);
const text = (k, v) => chunk('tEXt', k + '\0' + v), itxt = (k, v) => chunk('iTXt', k + '\0\0\0\0\0' + v);
const seg = (m, b) => { b = Buffer.isBuffer(b) ? b : L1(b); const h = Buffer.alloc(4); h[0] = 0xff; h[1] = m; h.writeUInt16BE(b.length + 2, 2); return Buffer.concat([h, b]); };
const jpg = (...segs) => Buffer.concat([Buffer.from([0xff, 0xd8]), ...segs, Buffer.from([0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9])]);
function exif(tags, note, be) {
  const w16 = (b, n, i) => (be ? b.writeUInt16BE(n, i) : b.writeUInt16LE(n, i)), w32 = (b, n, i) => (be ? b.writeUInt32BE(n, i) : b.writeUInt32LE(n, i));
  const list = Object.entries(tags).map(([t, v]) => [+t, 2, L1(v + '\0')]), n = list.length + (note ? 1 : 0), size = 2 + n * 12 + 4; let at = 8 + size + (note ? 18 : 0); const ifd = Buffer.alloc(size), data = [];
  w16(ifd, n, 0); list.forEach(([t, ty, v], i) => { const e = 2 + i * 12; w16(ifd, t, e); w16(ifd, ty, e + 2); w32(ifd, v.length, e + 4); if (v.length <= 4) v.copy(ifd, e + 8); else { w32(ifd, at, e + 8); at += v.length; data.push(v); } });
  let sub = Buffer.alloc(0); if (note) { const e = 2 + list.length * 12, v = L1(note); w16(ifd, 0x8769, e); w16(ifd, 4, e + 2); w32(ifd, 1, e + 4); w32(ifd, 8 + size, e + 8); sub = Buffer.alloc(18); w16(sub, 1, 0); w16(sub, 0x9286, 2); w16(sub, 7, 4); w32(sub, v.length, 6); w32(sub, at, 10); data.push(v); }
  const h = Buffer.alloc(8); h.write(be ? 'MM' : 'II', 0, 'latin1'); w16(h, 42, 2); w32(h, 8, 4); return seg(0xe1, Buffer.concat([L1('Exif\0\0'), h, ifd, sub, ...data]));
}
const CAM = exif({ 0x10f: 'Apple', 0x110: 'iPhone 17', 0x131: '27.2' }), xmp = s => seg(0xe1, 'http://ns.adobe.com/xap/1.0/\0<x:xmpmeta><rdf:Description ' + s + '/></x:xmpmeta>');

test('a real photo is a real photo: phone camera, no data at all, signed by the camera, a food called like a generator', () => {
  assert.equal(A.scan(jpg(CAM), 'IMG_2041.jpg'), ''); assert.equal(A.scan(jpg(), 'image.jpg'), ''); assert.equal(A.scan(png(), 'Bildschirmfoto.png'), '');
  assert.equal(A.scan(jpg(CAM, seg(0xeb, 'JP\0\0jumbc2pa.actions c2pa.created digitalSourceType ' + IPTC + 'computationalCapture')), 'PXL_1.jpg'), '', 'content credentials alone are no proof');
  assert.equal(A.scan(jpg(CAM, xmp('xmp:CreatorTool="Adobe Lightroom 9" Iptc4xmpExt:DigitalSourceType="' + IPTC + 'digitalCapture"')), 'x.jpg'), '');
  assert.equal(A.scan(png(text('Software', 'Paint'), text('Description', 'Steps: wash, cut, cook')), 'rezept.png'), ''); assert.equal(A.scan(jpg(exif({ 0x10e: 'Seed: 3 g chia, dinner' })), 'a.jpg'), '');
  assert.equal(A.scan(new Uint8Array(0), ''), ''); assert.equal(A.scan(null), ''); assert.equal(A.scan(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 20, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 255, 255, 255, 255])), '', 'a broken file throws nothing');
});
test('a generator\'s own note says AI: signed credentials, photo fields, its settings, its name, its file name', () => {
  assert.equal(A.scan(png(chunk('caBX', 'jumbc2pa\0c2pa.created\0digitalSourceTypexF' + IPTC + 'trainedAlgorithmicMedia')), 'a.png'), 'ai');
  assert.equal(A.scan(jpg(xmp('Iptc4xmpExt:DigitalSourceType="' + IPTC + 'trainedAlgorithmicMedia"')), 'a.jpg'), 'ai');
  assert.equal(A.scan(png(text('parameters', 'a bowl of salad\nNegative prompt: hands\nSteps: 28, Sampler: Euler a, CFG scale: 7, Seed: 1'))), 'ai');
  assert.equal(A.scan(png(text('prompt', '{"3":{"class_type":"KSampler"}}'))), 'ai'); assert.equal(A.scan(png(itxt('invokeai_metadata', '{}'))), 'ai');
  assert.equal(A.scan(png(text('Description', 'salad --v 7 Job ID: 1b2c3d4e-aaaa-bbbb-cccc-1234567890ab'))), 'ai'); assert.equal(A.scan(png(text('Software', 'NovelAI'))), 'ai');
  for (const be of [false, true]) { assert.equal(A.scan(jpg(exif({ 0x131: 'DALL-E 3' }, '', be))), 'ai'); assert.equal(A.scan(jpg(exif({ 0x10f: 'Black Forest Labs' }, '', be))), 'ai'); assert.equal(A.scan(jpg(exif({ 0x131: 'x' }, 'ASCII\0\0\0salad\nSteps: 20, Sampler: DPM++, Seed: 4', be))), 'ai', 'settings in the user comment'); }
  assert.equal(A.scan(jpg(xmp('photoshop:Credit="Made with Google AI"'))), 'ai'); assert.equal(A.scan(jpg(xmp('TC260:AIGC="{&quot;Label&quot;:&quot;1&quot;}"'))), 'ai');
  for (const n of ['ChatGPT Image 29. Dez. 2026, 17_20_11.png', 'Gemini_Generated_Image_ab12.png', 'DALL\u00b7E 2026-01-02 - salad.png', 'grok-image-12.jpg']) assert.equal(A.scan(png(), n), 'ai', n);
});
test('a real photo that was changed with AI is "edited", not "AI"', () => {
  assert.equal(A.scan(jpg(CAM, xmp('Iptc4xmpExt:DigitalSourceType="' + IPTC + 'compositeWithTrainedAlgorithmicMedia"'))), 'edit'); assert.equal(A.scan(jpg(CAM, xmp('photoshop:Credit="Apple Photos Clean Up"'))), 'edit'); assert.equal(A.scan(jpg(CAM, xmp('photoshop:Credit="Edited with Google AI"'))), 'edit');
  const both = xmp('a="' + IPTC + 'compositeWithTrainedAlgorithmicMedia" b="' + IPTC + 'trainedAlgorithmicMedia"'); assert.equal(A.scan(jpg(CAM, both)), 'edit'); assert.equal(A.scan(jpg(both)), 'ai', 'without a camera it began as an AI picture');
});
test('read() looks at the file itself, also at the end of a big one, and never holds a photo up', async () => {
  assert.equal(await A.read(new File([png(text('Software', 'ComfyUI'))], 'a.png')), 'ai'); assert.equal(await A.read(new File([jpg(CAM)], 'ChatGPT Image 1.png')), 'ai');
  assert.equal(await A.read(new Blob([Buffer.alloc(6e6), L1(IPTC + 'trainedAlgorithmicMedia')])), 'ai'); assert.equal(await A.read(null), ''); assert.equal(await A.read({ slice() { }, size: 5, arrayBuffer: () => Promise.reject(new Error('x')) }), '');
  assert.equal(await A.read({ slice() { }, size: 5, arrayBuffer: () => new Promise(() => { }) }, 20), '', 'no answer in time = nothing known');
});
test('the mark stays with the picture: smaller copy, file name, address; the server\'s address rules accept it', () => {
  const b = new Blob(['x']); assert.equal(A.kept(A.keep(b, 'ai')), 'ai'); assert.equal(A.kept(new Blob(['x'])), ''); const u = 'data:image/jpeg;base64,' + 'q'.repeat(400); A.keep(u, 'edit'); assert.equal(A.kept(u), 'edit'); assert.equal(A.kept(u + 'z'), '');
  const M = K.mediaUrl('u-lena1/'), one = M + 'chat-' + A.prefix('ai') + 'p1f2e.jpg', al = M + 'chat-' + A.prefix(['', 'ai', 'edit']) + 'p' + 'a'.repeat(32) + '-1.jpg';
  assert.equal(A.of(one), 'ai'); assert.equal(K.photo(K.photoBody(one, 'hi'), 'u-lena1').src, one); assert.equal(A.of(M + 'meal-' + A.prefix('edit') + 'p1f2e.jpg'), 'edit');
  const g = K.album(K.albumBody(al, 3, 'x'), 'u-lena1'); assert.deepEqual(g.srcs.map(A.of), ['', 'ai', 'edit'], 'each picture of an album has its own');
  assert.equal(A.of(M + 'chat-pa1f2.jpg'), ''); assert.equal(A.of(M + 'chat-pa1f2-2.jpg'), ''); assert.equal(A.prefix(''), ''); assert.equal(A.prefix(['', '']), '');
  const ml = K.meal(K.mealBody(M + 'meal-aied-p1f2e.jpg', 'Soup', 'low', ''), 'u-lena1'); assert.equal(A.of(ml.src), 'edit');
  assert.deepEqual(['a', 'aa', 'oa', 'oe', '', 'x'].map(A.sum), ['ai', 'ai', 'mix', 'edit', '', '']); assert.deepEqual(A.unletter('oae'), ['', 'ai', 'edit']);
});
test('the chat: an AI picture is no meal and pays nothing; an edited one is a meal without XP; everybody sees the label', () => {
  const c = R('community-chat.js'); assert.match(c, /const \[p,mk\]=await Promise\.all\(\[shrinkPhoto\(file\),readMark\(file\)\]\);/, 'the original file is read, not the copy');
  assert.match(c, /if\(mk==='ai'\)pendingPhoto\.ai=\{st:'plain',why:'ai'\};else lookFood\(pendingPhoto,file\);/, 'no food check for it'); assert.match(c, /if\(pin&&pin\.mk\)return \{ai:1\};/);
  assert.equal(F.worth({ pct: 100, ai: true }), 0); assert.match(c, /'\/meal-'\+aiPre\(pin\.mk\)\+pin\.id/); assert.match(c, /'\/chat-'\+aiPre\(pin\.mk\)\+pin\.id/); assert.match(c, /if\(mk==='ai'\)return sharePics\(\{blobs:\[o\.blob\]/, 'a "meal" that is an AI picture goes out as a picture');
  assert.match(c, /esc\(localPic\(ph\.src\)\)\+'">'\+aiPill\(ph\.src\)\+'<\/button>'/); assert.match(c, /esc\(localPic\(s\)\)\+'">'\+aiPill\(s\)\+'<\/button>'/); assert.match(c, /<img alt="" src="'\+esc\(src\)\+'">'\+aiPill\(src\)/, 'also when it is opened big');
});
test('the camera sheet logs no AI picture; the meal page and the food wall say "edited"; the picture of a post keeps the mark on its way into the chat', () => {
  assert.match(R('cam-sheet.js'), /if \(m === 'ai'\) \{ aiCard\(pv\); return; \} run\(/); const MD = require('../meal-detail-core.js'); assert.match(R('meal-detail-core.js'), /\+ aiPill\(src, l\) :/); assert.ok(MD);
  assert.match(R('profile-page.js'), /chip: chips \? ampHTML\(m, 'xs'\) \+ aiPill\(m\.src, l\) : ''/);
  const h = R('index.html'); assert.match(h, /A\.read\(file\)\.then\(m => res\(A\.keep\(u, m\)\)/); assert.match(h, /marks:aiMarks\(toChat\)/);
});
test('the words are plain, in three languages, and loaded everywhere pictures are shown', () => {
  for (const k in A.W) assert.equal(A.W[k].filter(Boolean).length, 3, k); assert.equal(A.word('real', 'de', { n: 500 }), 'Ein Foto von deinem echten Essen gibt bis 500 XP.');
  assert.equal(A.pill('ai', 'de'), '<span class="lw-aip" data-noi18n>KI-Bild</span>'); assert.match(A.pill('edit', 'es', 'lw-aip-s'), />IA</); assert.equal(A.pill('', 'en'), ''); assert.equal(A.pill('toString', 'en').includes('function'), false);
  const h = R('index.html'); assert.ok(h.indexOf('<script src="ai-photo-core.js?v=') > 0 && h.indexOf('<script src="ai-photo-core.js?v=') < h.indexOf('<script src="community-chat.js?v=')); assert.match(h, /href="ai-photo\.css\?v=/);
  assert.match(R('sw.js'), /STATIC\.push\("ai-photo-core\.js", "ai-photo\.css"\);/); const u = R('u/index.html'); assert.match(u, /\.\.\/ai-photo-core\.js/); assert.match(u, /\.\.\/ai-photo\.css/); assert.doesNotMatch(R('ai-photo-core.js'), /fetch\(|XMLHttpRequest|sendBeacon/, 'nothing is sent anywhere');
});
test('the New post page speaks one language: every line it shows with a link has German and Spanish (seen while walking it)', () => {
  const h = R('index.html'), page = h.slice(h.indexOf('function paintPrev(state){'), h.indexOf('function trPhotosHTML(){'));
  for (const t of ["That doesn't look like a link yet.", 'Reading the link…', 'One line about it (needed)', 'Add your take (optional)', 'What is it and why is it good?', "Why you're sharing it", 'This text comes from the video itself.', 'This link has no title. Write one line about it below.', 'Only you. It stays on your phone.', 'This is my own video']) {
    assert.ok(page.replace(/\\'/g, "'").includes(t), 'on the page: ' + t); assert.ok(h.includes('["' + t + '", "'), 'translated: ' + t);
  }
  assert.doesNotMatch(page, /didn\\'t give us a title|Written from the link/);
});
