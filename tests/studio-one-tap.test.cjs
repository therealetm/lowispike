// 28 Nov 2026 (Emmanuel: "the creator room ... a lot of things is not convenient enough ... It takes like 3 clicks or 4 clicks to get
// somewhere, where it should just take 1 click ... something like TikTok or Instagram or Facebook or Apple would actually design").
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('no "add an account first" wall: a new creator gets My account at once', () => {
  const a = R('studio/accounts.js');
  assert.match(a, /if \(!a\) \{ var nid = 'a' \+ Date\.now\(\)\.toString\(36\); A\.list\.push\(\{id: nid, name: t\('myAcc'\)/);
  assert.doesNotMatch(a, /if \(!a\) \{ main\.innerHTML = '<div class="ap-empty">/);
});
test('Make videos is one tap: the B-rolls tab and the phone video picker at once; Words from a link is one tap', () => {
  const a = R('studio/accounts.js');
  /* changed 30 Nov 2026: the Studio profile looks like Instagram / TikTok (highlights row, create sheet, icon tabs) */
  /* changed 1 Dec 2026 (Emmanuel: "Clips opens the clips ... we already have add b-roll"): no phone picker on Clip */
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the one action of an empty profile is the upload button itself: a label on the phone's video picker, one tap */ assert.match(R('studio/video-machine.js'), /<label class="tt-go" for="vmFileP" role="button" tabindex="0">' \+ esc\(t\('upB'\)\)/);
  /* 5 Dec 2026: Words from a video moved to Studio › Knowledge; an old 'words' tap opens the Knowledge tab */
  assert.doesNotMatch(a, /\['words', '🔗', t\('linkH'\)\]/); assert.match(a, /\[data-tab="knowledge"\]/);
  for (const k of ['makeV', 'linkW', 'myAcc']) assert.match(a, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});
test('the video machine actions stay at the bottom of the screen; the page clips instead of hiding so sticky works', () => {
  const h = R('studio/index.html');
  assert.match(h, /\.vm-prof > \.vm-acts:not\(\.vm-st-acts\)\{position:sticky;bottom:0;/);
  assert.match(h, /html,body\{overflow-x:clip!important\}/);
});
