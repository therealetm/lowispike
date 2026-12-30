'use strict';
/* 13 Dec 2026 (Emmanuel: "open the link of my app and immediately be able to play the game ... any other room, that's where we hit
   them with the App Store ... it says Register ... after they registered ... what phone do you have? what browser do you use?") */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('play-first.js'), html = R('index.html'), sw = R('sw.js'), ig = R('install-guide.js'), aa = R('account-ask.js');
function load() {
  const W = { addEventListener() { }, matchMedia: () => ({ matches: false }) };
  const D = { documentElement: { classList: { add() { }, remove() { }, contains: () => false } }, addEventListener() { }, readyState: 'complete' };
  global.localStorage = { getItem: () => null, setItem() { } }; global.matchMedia = W.matchMedia; global.location = { hash: '', search: '' };
  /* changed 20 Dec 2026 (one-door): someone with nothing stored is a visitor now, so the module starts its watch here; the watch's
     timers are not what these tests look at and would keep the test process open */
  const si = global.setInterval; global.setInterval = () => 0;
  try {
  new Function('window', 'document', js.replace("typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null", 'window, document'))(W, D);
  } finally { global.setInterval = si; }
  return W.LowiPlayFirst;
}
test('who plays first: a marked new visitor without an account, in a browser, not on a deep link', () => {
  const w = load()._want;
  assert.equal(w({ flag: '1', account: false, standalone: false, deep: false }), true);
  assert.equal(w({ flag: 'played', account: false, standalone: false, deep: false }), true, 'after the game the store page is the way in');
  /* changed 20 Dec 2026 (one-door): a visitor is everyone without an account who is not using the app as a guest. There is no sign-in
     screen any more for the installed app, a shared link or a phone whose account went away, so they are visitors inside the app too */
  assert.equal(w({ flag: '', account: false, guest: true }), false, 'someone who uses the app as a guest is left alone');
  assert.equal(w({ flag: '', account: false, guest: false }), true, 'nobody signed in, not a guest: a visitor');
  assert.equal(w({ flag: '1', account: true, standalone: false, deep: false }), false);
  assert.equal(w({ flag: '1', account: false, standalone: true, deep: false }), true, 'in the installed app too: the sheet, not a wall');
  assert.equal(w({ flag: '1', account: false, standalone: false, deep: true }), true, 'a shared link opens what it points to, for a visitor');
  assert.equal(w({ flag: 'done', account: false, guest: true }), false);
  assert.equal(w({ flag: 'done', account: false, guest: false }), true, 'an account that went away: a visitor again');
  assert.equal(w({ flag: '0', account: false, standalone: false, deep: false }), false, 'the off switch');
});
/* 13 Dec 2026, later (Emmanuel: "the game starts immediately. That's annoying ... they're met with the companion. That tells them,
   click the stream behind me to start the game ... they can take a peek at the community ... the moment they scroll up in the chat,
   then they get hit with the register ... studio ... the moment they want to click on something ... same with the widget room") */
test('the game waits for their tap: Misty invites them to tap the stream, in three languages', () => {
  assert.doesNotMatch(js, /poll = setInterval\(tryStart/, 'the game never starts by itself');
  assert.match(js, /poll = setInterval\(tick, 420\)/);
  const tx = load()._tx;
  assert.equal(tx.en, 'Tap the stream behind me to start the game');
  assert.ok(tx.de && tx.es);
  assert.match(js, /showHint\(onHome\(\) && !D\.querySelector\('\.lsp'\)\)/, 'only at Home and never over the store page');
  assert.match(js, /function start\(\) \{ try \{ const R = W\.LowiStreamRide; if \(R && R\.canRide && R\.canRide\(\) && R\.tap\(\)\)/, 'a tap on the invite starts the ride too');
  /* changed 20 Dec 2026 (one-door): no game on this phone opens nothing by itself any more; the "Get started" pill is there */
  assert.doesNotMatch(js, /\+\+tries > 60/);
  assert.match(js, /if \(!can\) return;/);
  /* 15 Dec 2026 (Emmanuel: "it's the companion bubble talking. There's no point on having extra bubbles"): the invite is her own
     speech bubble now (jelly-talk.js pin), so there is no .pf-hint bubble (and no motion of its own to switch off) */
  assert.doesNotMatch(js, /pfHint|pf-hint/);
  assert.match(js, /J\.pin\(TX\[lang\(\)\], start\)/);
});
test('the rooms are there to look at: the tabs work, a tap inside or scrolling for more opens Register', () => {
  assert.match(js, /if \(t\.closest\('#rdDock'\)\) \{ if \(!t\.closest\('\.rd-t'\)\) block\(e\); return; \}/, 'the four tabs switch; the bar asks');
  assert.match(js, /t\.closest\('\.lr-again'\) \|\| t\.closest\('#tab-foryou'\) \|\| t\.closest\('#rdWard3'\)/);
  /* changed 20 Dec 2026 (one-door): the same moments open the one sign-up sheet with their own line, and scrolling asks once per visit */
  assert.match(js, /if \(t\.id === 'cmList'\) \{ if \(y < was - 24\) \{ asked = true; store\('chat'\); \} return; \}/, 'scrolling up in the chat');
  assert.match(js, /if \(t\.closest && t\.closest\('#rdWard3'\) && y > 40\) \{ asked = true; store\('start'\); \}/, 'scrolling down the widget room');
  assert.match(js, /if \(asked\) return;/);
  assert.match(js, /if \(Date\.now\(\) - touchT > 1200\) return;/, 'only a scroll by their finger or the wheel');
  assert.match(js, /d\.addEventListener\('click', e => \{ if \(active\(\) && !shown\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); store\('studio'\); \} \}, true\);/, 'a tap inside the Studio frame (changed 20 Dec 2026 (one-door): it says "Open the Studio")');
  /* changed 20 Dec 2026 (one-door): the sheet comes up over the room they are in; the room is not closed under it any more */
  assert.doesNotMatch(js, /W\.LowiStudioFrame\.close\(\)|W\.LowiWardV3\.close\(\)/);
});
test('leaving or finishing the game opens the store page with Register', () => {
  /* changed 20 Dec 2026 (one-door): it opens the one sign-up sheet, once; the store page with Register is not shown any more and the
     phone is no longer marked "played" to open on that page next time */
  assert.match(js, /if \(started && !shown && !rideOn\(\)\) \{ started = false; store\('start'\); \}/);
  assert.doesNotMatch(js.replace(/\/\*[\s\S]*?\*\//g, ''), /LowiStorePage\.open\(/);
  assert.match(js, /const Dr = W\.LowiOneDoor; if \(Dr && Dr\.open\) \{ if \(!Dr\.isOpen\(\)\) Dr\.open\(\{ why: typeof why === 'string' \? why : 'start' \}\); return true; \}/);
});
test('no setup and no sign-in wall before the game; Back on the account form returns to the store page', () => {
  assert.match(html, /function playFirst\(\)\{ try \{ const f = localStorage\.getItem\("lowi\.playfirst"\); return \(f === "1" \|\| f === "played"\) && !isAccount\(\); \}/);
  assert.match(html, /R2\.showGate = showGate; R2\.hideGate = hideGate;/);
  /* changed 20 Dec 2026 (one-door): there is no account form page to go Back from; Back in the sheet goes one step and then closes it */
  assert.doesNotMatch(js, /#r2gate \[data-r2a="home"\]/);
  assert.match(R('one-door.js'), /od-bk/);
});
/* rewritten 30 Dec 2026 (Emmanuel: "one continuous thing"): the phone knows which phone and browser it is; the two questions are gone and
   the Home Screen is the last page of the sign-in itself (one-door.js) */
test('after the account and its setup: the Home Screen step, without asking what the phone already knows', () => {
  assert.match(js, /W\.addEventListener\('lowi:setup-done'/);
  /* changed 20 Dec 2026 (one-door): through R2.installOnce, so the question comes once per phone and only with an account */
  assert.match(js, /if \(!account\(\)\) return; const f = get\(\);\n\s*if \(f === '1' \|\| f === 'played'\) set\('done'\);\n\s*H\.classList\.remove\('pf-on'\);/);
  assert.match(js, /try \{ if \(W\.LowiR2 && W\.LowiR2\.installOnce\) W\.LowiR2\.installOnce\(\); \}/);
  assert.match(html, /R2\.installOnce = function\(\)\{ try \{ return !!\(isAccount\(\) && window\.LowiOneDoor\.install\(true\)\); \}/);
  assert.doesNotMatch(aa, /function askBrowser|function askPhone/);
  assert.match(ig, /function brOf\(dev\) \{ const a = askOf\(dev\); return a \? a\.browser : dev === ENV\.device \? ENV\.browser :/, 'the guide reads it from the phone');
});
test('loaded after the store page and the account ask, and kept for offline use', () => {
  assert.ok(html.indexOf('<script src="play-first.js?v=') > html.indexOf('<script src="account-ask.js?v='));
  assert.match(sw, /"play-first\.js"/);
});
