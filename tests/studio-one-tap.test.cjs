// 28 Nov 2026 (Emmanuel: "the creator room ... a lot of things is not convenient enough ... It takes like 3 clicks or 4 clicks to get
// somewhere, where it should just take 1 click ... something like TikTok or Instagram or Facebook or Apple would actually design").
/* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the same three promises on the one screen: no account wall, one tap from
   an empty Studio to the phone's video picker (the dock button), and the one action always pinned at the bottom (the dock). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('no "add an account first" wall: a new creator gets My account at once', () => {
  const a = R('studio/accounts.js');
  assert.match(a, /if \(!A\.list\.length\) \{ var nid = 'a' \+ Date\.now\(\)\.toString\(36\); A\.list\.push\(migrate\(\{id: nid, name: t\('myAcc'\)/);
  assert.match(a, /myAcc: \['My account', 'Mein Account', 'Mi cuenta'\]/);
  assert.doesNotMatch(a, /if \(!a\) \{ main\.innerHTML = '<div class="ap-empty">/);
});
test('Add a B-roll video is one tap: with no video the dock button opens the phone video picker at once', () => {
  const h = R('studio/home.js'), c = R('studio/live-core.js');
  assert.match(c, /if \(ctx\.noRoll\) return \{title: w\('goAdd', lang\), sub: w\('subAdd', lang\), glyph: '＋'\};/);
  assert.match(h, /if \(m === 'broll' && !hasRoll\(\)\) return pickFiles\(\);/);
  assert.match(h, /FILE\.type = 'file'; FILE\.accept = 'video\/\*'; FILE\.multiple = true;/); assert.match(h, /FILE\.click\(\);/);
  assert.doesNotMatch(R('studio/video-machine.js'), /<label class="tt-go" for="vmFileP"/);
});
test('the one action stays at the bottom of the screen: the dock is fixed above the safe area', () => {
  const css = R('studio/st.css');
  assert.match(css, /\.st-dock\{position:fixed;z-index:30;left:0;right:0;bottom:0;padding:12px 16px calc\(12px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(R('studio/home.js'), /<button type="button" class="st-go" data-h="go">/);
});
