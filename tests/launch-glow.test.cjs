// 24 Nov 2026. First (evening): Misty's glow in the aura colours. Changed the same night (Emmanuel: "This is even worse ... When the app
// is opened, it looks completely different to the intro. I would rather have it completely darked out in black with some falling stars").
// REWRITTEN 30 Dec 2026 (owner, on his iPhone: "when opening the app, it takes too long for the app to open, and then it flashes, it opens,
// but then it flashes black, and then it flashes ... So remove that weird animation transition from the app completely, anywhere ...
// you click and it's opened"): the stars, the glow and the fade are gone. The cover is the screen the app opens on, and it goes in one cut.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = (/<style id="lwBootCss">([\s\S]*?)<\/style>/.exec(html) || [])[1];
const boot = (/<script id="lwBootJs">([\s\S]*?)<\/script>/.exec(html) || [])[1];
const shellCss = (/<style id="lwShellCss"[^>]*>([\s\S]*?)<\/style>/.exec(html) || [])[1];
const plain = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
test('the cover is the app\'s own near-black, not navy, and shows no glow, glass, bubbles or stars', () => {
  assert.match(css, /#lwLaunch\{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;[^}]*background:#050506;/);
  assert.doesNotMatch(html, /class="lwl-(neb|m|arm|b|s|core|lq|k|wave|shine)[\s"]/, 'nothing of the old scenes is left in the page');
  assert.doesNotMatch(plain(css), /\.lwl-(?!gl\b)/, 'and no style for them');
});
test('nothing moves on the cover: no stars, no keyframes, no transition', () => {
  assert.doesNotMatch(plain(css) + plain(shellCss), /@keyframes|animation:|animation-name|transition:(?!none)/);
  assert.match(css, /html\.lw-boot body \*\{animation-play-state:paused!important\}/, 'and the app behind it holds still too');
});
test('the hand-over is one cut: the cover leaves the page in the same step that shows the app', () => {
  assert.match(boot, /H\.classList\.remove\("lw-boot"\); H\.classList\.remove\("lw-lean"\);\s*var L = document\.getElementById\("lwLaunch"\); if \(L && L\.parentNode\) L\.parentNode\.removeChild\(L\);/);
  assert.match(css, /html:not\(\.lw-boot\) #lwLaunch\{display:none!important\}/);
  assert.doesNotMatch(html, /lw-launch-out/, 'the fading state does not exist any more');
});
test('the last wait before Home: two still polls or 0.35 s (was three polls or 0.7 s, so every launch waited 0.7 s)', () => {
  assert.match(boot, /if \(seen && same >= 2\) \{ fin\("still"\); return; \}/); assert.match(boot, /Date\.now\(\) - q >= 350 && Date\.now\(\) - w\.at >= 150/);
});
