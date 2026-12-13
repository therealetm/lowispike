/* 13 Dec 2026 (owner, comparing the Studio's Dual with the iPhone's Dual app: "the YouTube video looks like a zoomed crop of the
   TikTok one"). While Dual is on the camera is asked for its widest frame first (square where the phone has it), kept only when it is
   wider; both videos are cut from the full frame (16:9 = the frame's whole width); the live 16:9 window is big at the top. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const C = require(path.join(__dirname, '..', 'studio', 'cam-core.js'));
const LY = require(path.join(__dirname, '..', 'studio', 'cam-layers.js'));
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'studio', f), 'utf8');
const JS = read('cam.js'), CSS = read('cam.css'), HTML = read('index.html');

test('Dual asks for a square frame as big as the camera says it can, at most 2160', () => {
  const a = C.askWide('user', {width: {max: 4224}, height: {max: 4224}});
  assert.strictEqual(a.width.ideal, 2160); assert.strictEqual(a.height.ideal, 2160);
  assert.strictEqual(a.aspectRatio.ideal, 1); assert.strictEqual(a.facingMode, 'user');
  assert.strictEqual(a.resizeMode.ideal, 'none', 'a browser must not cut a square out of a 4:3 picture');
  assert.ok(!('exact' in a.width) && !('min' in a.width), 'only wishes: a camera without the size answers with its own');
  const b = C.askWide('user', {width: {max: 1600}, height: {max: 1200}});
  assert.strictEqual(b.width.ideal, 1600); assert.strictEqual(b.height.ideal, 1600);
  const c = C.askWide('environment', null);
  assert.strictEqual(c.width.ideal, C.WIDE_MAX); assert.strictEqual(c.facingMode, 'environment');
  assert.strictEqual(c.frameRate.max, 30);
});

test('the normal request is untouched by Dual (still the 4:3 picture)', () => {
  const q = C.ask('user', 'hd');
  assert.deepStrictEqual([q.width.ideal, q.height.ideal], [1920, 1440]);
  assert.ok(!('aspectRatio' in q));
});

test('the square frame is kept only when it is closer to square than 3:4 and wider than before', () => {
  assert.ok(C.squareish(2160, 2160)); assert.ok(!C.squareish(1440, 1920)); assert.ok(!C.squareish(1920, 1440)); assert.ok(!C.squareish(0, 0));
  assert.ok(C.wideBetter({w: 1440, h: 1920}, {w: 2160, h: 2160}), 'the new iPhone front camera: square 2160 beats 1440 x 1920');
  assert.ok(C.wideBetter({w: 1920, h: 2560}, {w: 2160, h: 2160}));
  assert.ok(!C.wideBetter({w: 1440, h: 1920}, {w: 1440, h: 1920}), 'an older iPhone stays 4:3: back to the normal request');
  assert.ok(!C.wideBetter({w: 1440, h: 1920}, {w: 1440, h: 1440}), 'a square cut out of the 4:3 picture is not wider');
  assert.ok(!C.wideBetter({w: 1440, h: 1920}, {w: 1080, h: 1080}), 'never smaller');
  assert.ok(!C.wideBetter({w: 1440, h: 1920}, null));
});

test('the 16:9 video is the full width of a square frame and of a 3:4 frame; the 9:16 one is the full height', () => {
  const sq = LY.crops(2160, 2160, {hy: 0.4});
  assert.strictEqual(sq.h.w, 2160); assert.strictEqual(sq.h.x, 0); assert.strictEqual(sq.h.h, 1214);
  assert.strictEqual(sq.v.h, 2160); assert.strictEqual(sq.v.w, 1214); assert.strictEqual(sq.v.x, Math.round(1080 - 607));
  assert.ok(sq.h.w > sq.v.w * 1.7, 'the YouTube picture is much wider than the TikTok one, not a crop of it');
  const p = LY.crops(1440, 1920, {hy: 0.4});
  assert.strictEqual(p.h.w, 1440); assert.strictEqual(p.h.x, 0); assert.strictEqual(p.h.h, 810);
  assert.strictEqual(p.v.h, 1920); assert.strictEqual(p.v.w, 1080);
  /* hy moves the band; it never leaves the frame */
  const top = LY.crops(2160, 2160, {hy: 0}).h, bot = LY.crops(2160, 2160, {hy: 1}).h;
  assert.strictEqual(top.y, 0); assert.strictEqual(bot.y + bot.h, 2160);
});

test('the saved YouTube file holds the whole picture: 1920 x 1080, nothing cut, made the exact way (changed 13 Dec 2026)', () => {
  /* Emmanuel, 13 Dec 2026: "when I finish the video, it zooms in ... the wider the better, especially for YouTube": no crop any more,
     the camera's whole picture in the 16:9 frame with the space around it blurred */
  assert.match(JS, /if \(tk\.fmt\.h\) o\.push\(\{id: 'youtube', w: 1920, h: 1080, bitrate: 12e6\}\)/);
  assert.match(JS, /if \(tk\.fmt\.v\) o\.push\(\{id: 'tiktok', w: 1080, h: 1920, bitrate: 12e6\}\)/);
  assert.doesNotMatch(JS, /crop: cr\.h/);
  assert.match(JS, /SP\._bake\(\{blob: tk\.blob, url: tk\.url, mir: tk\.mir, ms: tk\.ms, text: text, dead: isDead, fit: true, size: \{w: o\.w, h: o\.h\}, bits: o\.bitrate/);
  assert.ok(LY.crops(2160, 2160, {hy: 0.4}).h.w >= 1920, 'the crop helper still answers (layers use it)');
});

test('cam.js tries the wide frame while Dual is on, gives it back silently, and never changes size while filming', () => {
  assert.match(JS, /function fitDual\(\)/);
  assert.match(JS, /CC\.askWide\(face, caps\)/);
  assert.match(JS, /CC\.wideBetter\(before, now\)/);
  assert.match(JS, /if \(!wantWide\(\)\) \{ if \(RT\.sq\) \{ RT\.sq = false; applyQuiet\(vt, normalAsk/);
  assert.match(JS, /RT\.rec \|\| RT\.starting\) return;/);
  assert.match(JS, /pill\(\); geom\(\); paintTop\(\); fitDual\(\);/);
  assert.match(JS, /noDual: \['This phone makes the 9:16 video only\.'/);
  assert.match(JS, /function dims\(vt\)[^\n]*getSettings/, 'the size the track reports at once, not a picture that has not caught up');
});

test('the hint names the big window in all three languages; the stage hook hides behind it (the window shows the hook)', () => {
  /* changed 13 Dec 2026: nothing to drag any more, the window holds the whole picture */
  assert.match(JS, /wideHint: \['The picture at the top is your YouTube video: your whole picture, nothing cut\.', 'Das Bild oben ist dein YouTube-Video: dein ganzes Bild, nichts abgeschnitten\.', 'La imagen de arriba es tu vídeo de YouTube: toda tu imagen, sin cortes\.'\]/);
  assert.doesNotMatch(JS, /The small picture is your YouTube video/);
  assert.doesNotMatch(JS, /Drag it up or down\./);
  assert.match(JS, /EL\.classList\.toggle\('is-dualwin', !WIDE\.hidden\)/);
  assert.match(CSS, /\.cm\.is-dualwin \.cm-text\{visibility:hidden\}/);
});

test('the live 16:9 window is big at the top (full width minus 16 px), with a thin white frame, above the right-side buttons', () => {
  assert.match(JS, /class="cm-wide cm-wide-top" id="cmWide"/);
  const r = CSS.match(/\.cm-wide\.cm-wide-top\{([^}]*)\}/);
  assert.ok(r, 'the top window rule');
  assert.match(r[1], /left:calc\(env\(safe-area-inset-left,0px\) \+ 16px\)/);
  assert.match(r[1], /right:calc\(env\(safe-area-inset-right,0px\) \+ 16px\)/);
  assert.match(r[1], /top:calc\(env\(safe-area-inset-top,0px\) \+ 60px\)/);
  assert.match(r[1], /bottom:auto/);
  assert.match(r[1], /border:1\.5px solid rgba\(255,255,255/);
  assert.match(JS, /function fitWide\(\)[\s\S]{0,400}rr\.top - 10 - top/, 'never down onto the rail');
  assert.match(CSS, /\.cm\.is-edit \.cm-wide\{display:none\}/);
  assert.doesNotMatch(CSS, /\.cm-wide\.cm-wide-s\{/, 'changed 13 Dec 2026: no small window in the sheet (nothing to move)');
  assert.match(JS, /<div class="cm-wide cm-wide-top" id="cmWide" hidden role="img"/, 'a picture, not a slider');
  assert.match(CSS, /prefers-reduced-motion:reduce/);
  assert.match(HTML, /cam\.css\?v=\d+/); assert.match(HTML, /cam\.js\?v=\d+/); /* 13 Dec 2026: the exact numbers live in the newest camera test */ assert.match(HTML, /cam-core\.js\?v=2/);
});
