/* Spoken: one text remote (10 Dec 2026, Emmanuel: "the remote, where I can move the text ... middle, left, right, center, text size ...
   everything that I'm telling you to do for spoken videos needs to be applied to B-roll. The interfaces need to look the same").
   Spoken had two remotes that behaved differently: the joystick (under the chat or in Settings) barely moved left and right, and the
   camera's row had other steps and no left / right at all. Now every way of moving the text (joystick, camera row, a finger, the
   chat's words) takes the same step and stops at the same place: where this text, by its own widest line, still shows on a tall phone. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SP = R('studio/spoken.js');

function core() {
  const lim = /var XL = ([\d.]+), XR = ([\d.]+), MX = null;/.exec(SP), fn = /function xIn\(x, w\) \{[^\n]*\}\n/.exec(SP);
  assert.ok(lim && fn, 'the limits and xIn() are in spoken.js');
  return { XL: +lim[1], XR: +lim[2], xIn: vm.runInNewContext('var XL = ' + lim[1] + ', XR = ' + lim[2] + ';' + fn[0] + 'xIn') };
}

test('the text stays inside what a tall phone shows: the limits are a hair inside the 82 % TikTok keeps of a 9:16 video', () => {
  const c = core(), seen = 390 / (844 * 9 / 16);   /* an iPhone 14: the 9:16 frame fills the height, the sides are cut */
  assert.ok(c.XL > (1 - seen) / 2 && c.XL < (1 - seen) / 2 + 0.02, 'left');
  assert.ok(c.XR < 1 - (1 - seen) / 2 && c.XR > 1 - (1 - seen) / 2 - 0.02, 'right');
  assert.match(SP, /var TXW = 0\.78;/, 'the block is narrower than what a tall phone shows, so a centred text always fits');
});

test('a short text can sit left or right, a wide one stays where all of it shows', () => {
  const { xIn, XL, XR } = core(), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ~ ' + b);
  /* one word, 14 % of the frame wide */
  near(xIn(0.1, 0.14), XL + 0.07); near(xIn(0.95, 0.14), XR - 0.07); near(xIn(0.3, 0.14), 0.3);
  /* a line as wide as the block: it can hardly move */
  near(xIn(0.1, 0.78), XL + 0.39); near(xIn(0.9, 0.78), XR - 0.39); assert.ok(XR - 0.39 - (XL + 0.39) < 0.04);
  /* wider than the room there is: the middle */
  near(xIn(0.2, 0.9), 0.5);
  /* the middle is always allowed */
  for (const w of [0.02, 0.2, 0.5, 0.78]) near(xIn(0.5, w), 0.5);
});

test('grid, camera and the saved video put a text at the same place', () => {
  assert.match(SP, /function xFor\(s, P\) \{ return xIn\(P\.x, wide\(s, P\.s\)\); \}/);
  assert.match(SP, /function overlay\(s\) \{ var P = POS\(\); return ttlHTML\(\) \+ '<div class="sp-tx" style="left:' \+ \(xFor\(s, P\) \* 100\)\.toFixed\(2\) \+ '%;top:'/, 'grid and previews');
  assert.match(SP, /tx\.style\.left = \(xFor\(cur\(\)\.text, P\) \* 100\)\.toFixed\(2\) \+ '%';/, 'the camera');
  assert.match(SP, /var cx = xIn\(P\.x, Math\.max\(0\.02, Math\.min\(TXW, mw \/ w\)\)\) \* w;/, 'the saved video measures its own lines');
  assert.match(SP, /x\.strokeText\(l, cx, y\); x\.shadowBlur = 0; x\.fillText\(l, cx, y\);/);
  /* measured with the same font and the same line breaks as the saved video */
  assert.match(SP, /MX\.font = FONT\.replace\('\{s\}', size\); var m = 0; wrap\(MX, s, 390 \* TXW\)\.forEach\(/);
  assert.match(SP, /\} catch \(e\) \{ return TXW; \}/, 'a phone that cannot measure keeps the text in the middle band');
  /* the dashed frame in the camera hugs the text */
  assert.match(SP, /\.sp-tx\{position:absolute;width:max-content;max-width:78%;transform:translateX\(-50%\);/);
});

test('every remote takes the same step: the joystick, the camera\'s row, and the chat\'s words twice as far', () => {
  assert.match(SP, /function nudge\(dx, dy, s0\) \{/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): the Settings joystick and the chat's words are gone with
     the old Spoken screen; the camera's row is the one remote: 3 % sideways, 2.5 % up and down */
  assert.doesNotMatch(SP, /data-sp="spmv"|data-sp="spsz"|k === 'spmv'|k === 'spsz'/);
  assert.match(SP, /if \(k === 'tmove'\) \{ nudge\(\+b\.dataset\.dx \|\| 0, \+b\.dataset\.dy \|\| 0, cur\(\)\.text\); save\(\); return txApply\(\); \}/);
  for (const a of ['data-sp="tmove" data-dx="-0.03"', 'data-sp="tmove" data-dy="-0.025"', 'data-sp="tmove" data-dy="0.025"', 'data-sp="tmove" data-dx="0.03"']) assert.ok(SP.includes(a), a);
  assert.match(SP, /data-sp="treset" aria-label="' \+ esc\(t\('reset'\)\) \+ '">⟲<\/button>/, 'and one press back to the start');
  /* size: 2 a press on both, 12 to 40 */
  assert.match(SP, /data-sp="tsize" data-d="-2"/); assert.match(SP, /data-sp="tsize" data-d="2"/);
  assert.match(SP, /function txSize\(d\) \{ var P = POS\(\); P\.s = Math\.max\(12, Math\.min\(40, P\.s \+ d\)\);/);
  assert.doesNotMatch(SP, /data-d="-?1\.5"/);
  assert.doesNotMatch(SP, /Math\.max\(0\.42, Math\.min\(0\.58/, 'no fixed band left anywhere');
});

test('a press never goes into nothing: the shared place goes as far as the narrowest text can, in the camera as far as the text you see', () => {
  assert.match(SP, /\(s0 != null \? \[\{text: s0\}\] : texts\(\)\)\.forEach\(function \(x\) \{ if \(x && String\(x\.text \|\| ''\)\.trim\(\)\) w = Math\.min\(w, wide\(x\.text, P\.s\)\); \}\);/);
  assert.match(SP, /P\.x = Math\.max\(lo, Math\.min\(hi, Math\.max\(lo, Math\.min\(hi, P\.x\)\) \+ dx\)\);/, 'first back into reach, then the step');
  /* a finger starts where the text shows and stops where it fits */
  assert.match(SP, /var wd = wide\(cur\(\)\.text, P\.s\); P\.x = xIn\(P\.x, wd\);/);
  assert.match(SP, /setPos\(\{x: xIn\(DR\.p0\.x \+ \(e\.clientX - DR\.x0\) \/ DR\.w, DR\.wd\), y:/);
});

test('under the chat a press on the remote does not open Settings over the videos', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): no chat, no Settings fold: the remote lives in the camera,
     and a press there only moves the text in the camera (txApply), never redraws a page under it */
  assert.doesNotMatch(SP, /SETO = true|function DOCK\(/);
  assert.match(SP, /if \(k === 'tsize'\) return txSize\(\+b\.dataset\.d \|\| 0\);/);
  assert.match(SP, /if \(k === 'treset'\) \{ setPos\(POS0\); save\(\); return txApply\(\); \}/);
});

test('Spoken\'s wording: no name is used twice, every name used exists, and the camera\'s row is read out as what it does', () => {
  const body = /var T = \{([\s\S]*?)\n  \};/.exec(SP)[1], keys = [...body.matchAll(/(?:^|[,{\s])([A-Za-z_][A-Za-z0-9_]*): \[/g)].map(m => m[1]);
  const seen = {}, twice = []; keys.forEach(k => { if (seen[k]) twice.push(k); seen[k] = 1; });
  assert.deepStrictEqual(twice, [], 'a name defined twice silently takes the later text (A− / A+ were read out as "Show the video bigger" / "Show more words")');
  const used = [...new Set([...SP.matchAll(/\bt\('([A-Za-z0-9_]+)'/g)].map(m => m[1]))].filter(k => !seen[k]);
  assert.deepStrictEqual(used, []);
  assert.match(SP, /smaller: \['Smaller text', 'Kleinerer Text', 'Texto más pequeño'\], bigger: \['Bigger text', 'Größerer Text', 'Texto más grande'\]/);
  assert.match(SP, /left: \['Further left', 'Weiter links', 'Más a la izquierda'\], right: \['Further right', 'Weiter rechts', 'Más a la derecha'\]/);
  assert.match(SP, /edBigger: \['Show more words', 'Mehr Wörter zeigen', 'Ver más palabras'\], edSmaller: \['Show the video bigger', 'Video größer zeigen', 'Ver el vídeo más grande'\]/);
  assert.match(SP, /bg\.setAttribute\('aria-label', t\(ED\.big \? 'edSmaller' : 'edBigger'\)\);/);
});
