/* 1 Dec 2026 (Emmanuel: "Spoken ... should work like Clips ... thumbnails instead of B-rolls ... up to nine videos ... I click on it ...
   the ones I want new text ... the one I haven't clicked on doesn't change"): Spoken's grid holds up to nine videos with a tick and ↻ each,
   ✨ New texts rewrites only the ticked ones in place, and a shelf of thumbnails sits on top like Clip's B-roll shelf. */
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): Talking is the second
   mode of the one screen and works like On-screen text: pick how many (3 / 6 / 9), the one gold button writes them and the new texts
   REPLACE the old ones (a text you already filmed keeps its own words), each card has ♥ and a round Record, ▶ n plays its takes.
   No ticks, no per-card ↻, no thumbnail shelf, no Grid | For You switch: the owner asked for one interface. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const SP = fs.readFileSync(path.join(__dirname, '../studio/spoken.js'), 'utf8');
const HM = fs.readFileSync(path.join(__dirname, '../studio/home.js'), 'utf8');
test('up to nine videos, each with a tick and a ↻ like Clip', () => {
  assert.match(SP, /var CAP = 9/);
  assert.match(HM, /\[3, 6, 9\]\.map\(function \(n\) \{ var on = talkN\(\) === n;/, 'how many: 3, 6 or 9');
  assert.match(HM, /'<div class="st-cards">' \+ tx\.slice\(0, 9\)\.map\(cardHTML\)\.join\(''\) \+ '<\/div>'/);
  assert.doesNotMatch(SP + HM, /data-sp="tsel"|data-sp="reone"/, 'no ticks, no ↻ on the cards');
});
test('✨ New texts replaces only the ticked texts in their own place and fills empty places', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the first text of a run replaces every card without a recording */
  /* changed 10 Dec 2026 (review of owner message 13): right after an account switch the new account's recordings may not be read yet
     (known = StudioSpoken.loaded(id)); then nothing is dropped */
  assert.match(HM, /l\.forEach\(function \(x\) \{ if \(!known \|\| \(sp0 && sp0\.takes\(x\.id\)\)\) keep\.push\(x\); else if \(x\.text\) W\.StudioAcc\.seen\(x\.text\); \}\);/);
  assert.match(HM, /var pos = a\.talkNew \|\| 0; l\.splice\(pos, 0, mkTalk\(d\)\); a\.talkNew = pos \+ 1;/, 'the new texts in the order they come, above the filmed ones');
  assert.doesNotMatch(SP, /texts\(\)\.unshift\(\{id: 's'/);
});
test('tapping a video still opens the camera or plays the take', () => {
  assert.match(HM, /<button type="button" class="st-rec" data-h="rec" data-i="' \+ i \+ '" aria-label="' \+ esc\(t\('record'\) \+ ': ' \+ x\.text\.slice\(0, 60\)\) \+ '">/);
  assert.match(HM, /\(k \? '<button type="button" class="ld-chip st-play" data-h="tfeed" data-i="' \+ i \+ '">▶ ' \+ k \+ '<\/button>' : ''\)/);
});
test('a shelf of thumbnails like the B-roll shelf; the photo from before keeps its place', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): no thumbnail shelf; a filmed text shows its take's own picture */
  assert.doesNotMatch(SP, /vm-shelf sp-shelf|data-sp="thsel"/);
  assert.match(SP, /var tk = takeOf\(x\.id\), src = THUMB \|\| \(tk && tk\.thumb\) \|\| ''/);
  assert.match(SP, /tk\.thumb = b; takePut\(tk\);/);
});
/* 1 Dec 2026, late (Emmanuel: "I don't need that mechanism. I didn't need that when it came to the B row ... I'm not going to swipe
   through that"): no Older texts list. Only the nine show (grid, For You, camera arrows); ＋ on a full grid replaces the ticked video in
   its place or asks for a tick, it never pushes an unticked video out. Texts beyond nine from before stay saved. */
test('no Older texts: only the nine show, nothing spills over', () => {
  assert.doesNotMatch(SP, /sp-old|OLDO|t\('older'/);
  assert.match(SP, /function vis\(\) \{ return texts\(\)\.slice\(0, CAP\); \}/);
  assert.match(SP, /'<div class="sf-list">' \+ vis\(\)\.map/);
  assert.match(SP, /function go\(d\) \{ var R = REC, n = vis\(\)\.length;/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): a text from a B-roll part goes first; one not filmed yet makes room */
  assert.match(SP, /for \(var k = l\.length - 1; k > 0 && l\.length > CAP; k--\) if \(!takeOf\(l\[k\]\.id\) && !l\[k\]\.done\) l\.splice\(k, 1\);/);
  assert.doesNotMatch(SP, /texts\(\)\.unshift\(/);
});
/* 1 Dec 2026, late (Emmanuel: "B-roll ... the whole interface looks completely different to spoken ... it should just look the same ...
   one says new text eight ... one says make five videos ... one doesn't have that ... B-rolls on this phone"): Spoken uses Clip's layout. */
test('Spoken looks like Clip: phone line over the shelf, two equal buttons, the same Grid | For You switch', () => {
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): it is the same screen: the same hero, the same segmented control,
     the same Live window slot and the same dock with the one gold button; only the middle differs (parts or cards) */
  const paint = HM.slice(HM.indexOf('function paint() {'), HM.indexOf('function soon()'));
  assert.match(paint, /var y = W\.scrollY, m = mode\(\), h = (?:camHTML\(\) \+ )?heroHTML\(\) \+ segHTML\(\);/);   /* 13 Dec 2026: the camera button stands first inside the app */
  assert.equal((paint.match(/<div class="st-live-slot"><\/div>/g) || []).length, 3, 'the Live window has its place in both modes (and on the empty B-roll screen)');
  assert.match(HM, /kind: st\.running && st\.kind === 'ask' \? 'ask' : m === 'talk' \? 'spoken' : 'broll'/, 'one button label for both (a running question says Reading, changed 10 Dec 2026)');
  assert.doesNotMatch(SP, /<div class="vm-views" role="group">|class="sp-bar"|class="sp-views"|data-sp="write">|data-sp="viral">|data-sp="recsel"/);
});
