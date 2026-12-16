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

test('the saved YouTube file is the band, raw: 1920 x 1080 or bigger, no text, nothing blurred (changed 14 Dec 2026)', () => {
  /* 13 Dec 2026 it held the whole picture with a blurred fill. Emmanuel, 14 Dec 2026: "the YouTube that it records needs to be as if I
     literally tilted my phone ... YouTube can actually be raw ... you added blur bars": the band of the picture's whole width, raw */
  assert.match(JS, /if \(id === 'youtube'\) \{ var c = bandOf\(fw, fh, tk\.hy\), big = c\.w >= 2400; return \{id: id, w: big \? 2560 : 1920, h: big \? 1440 : 1080, bitrate: cap\(big \? 24e6 : 16e6\), crop: c, text: false\}; \}/);
  assert.match(JS, /return \{id: 'tiktok', w: hi \? 1440 : 1080, h: hi \? 2560 : 1920, bitrate: cap\(hi \? 20e6 : 14e6\), fit: true, crop: up, text: !!tk\.txt\};/);
  assert.match(JS, /SP\._bake\(\{blob: tk\.blob, url: tk\.url, mir: tk\.mir, ms: tk\.ms, text: o\.text \? text : '', dead: isDead, fit: !!o\.fit, crop: o\.crop \|\| null, size: \{w: o\.w, h: o\.h\}, bits: o\.bitrate/);
  assert.ok(LY.crops(2160, 2160, {hy: 0.4}).h.w >= 1920, 'the crop helper answers');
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

test('the hint names the movable window in all three languages; the window shows no text, so the hook stays on the picture (changed 14 Dec 2026)', () => {
  /* 13 Dec 2026 the window held the hook and the stage hid its own. Emmanuel, 14 Dec 2026: "why is the text on screen ... inside of the
     YouTube? For YouTube, we don't do text on screen" */
  assert.match(JS, /wideHint: \['The small window is your YouTube video: wide, without text\. Drag it wherever you like\.', 'Das kleine Fenster ist dein YouTube-Video: breit, ohne Text\. Zieh es, wohin du willst\.', 'La ventana pequeña es tu vídeo de YouTube: ancho, sin texto\. Arrástrala donde quieras\.'\]/);
  assert.doesNotMatch(JS, /is-dualwin/);
  assert.doesNotMatch(CSS, /is-dualwin/);
  const dw = JS.match(/function drawWide\(cv, src\) \{[\s\S]*?\n  \}/)[0];
  assert.doesNotMatch(dw, /drawHook|fitBlur/, 'raw: no hook, no blur');
  assert.match(dw, /x\.drawImage\(src, c\.x, c\.y, c\.w, c\.h, 0, 0, w, h\)/);
});

test('the live 16:9 window can be moved anywhere and sized; its first place is low on the left (changed 14 Dec 2026)', () => {
  /* 13 Dec 2026 it was big at the top, a picture nobody could touch (a tap fell through to the camera and flipped it). Emmanuel,
     14 Dec 2026: "I need to be able to move it wherever I want to move it" */
  assert.match(JS, /<div class="cm-wide cm-wide-pip" id="cmWide" hidden role="img"/);
  const r = CSS.match(/\.cm-wide\.cm-wide-pip\{([^}]*)\}/);
  assert.ok(r, 'the window rule');
  assert.match(r[1], /left:calc\(env\(safe-area-inset-left,0px\) \+ 16px\)/);
  assert.match(r[1], /bottom:calc\(env\(safe-area-inset-bottom,0px\) \+ 176px\)/);
  assert.match(r[1], /border:1\.5px solid rgba\(255,255,255/);
  assert.match(CSS, /\.cm-wide\{[^}]*pointer-events:auto;touch-action:none/);
  assert.match(JS, /function wireWide\(\)/);
  assert.match(JS, /WIDE\.addEventListener\('pointerdown'/);
  assert.match(JS, /ST\.pip = \{x: /);
  assert.match(CSS, /\.cm\.is-edit \.cm-wide\{display:none\}/);
  assert.match(CSS, /prefers-reduced-motion:reduce/);
  assert.match(HTML, /cam\.css\?v=\d+/); assert.match(HTML, /cam\.js\?v=\d+/); /* 13 Dec 2026: the exact numbers live in the newest camera test */ /* changed 16 Dec 2026 (cam-core.js got the 9:16 cut and the square check): v3 or newer */ assert.match(HTML, /cam-core\.js\?v=([3-9]|\d{2,})"/);
});
