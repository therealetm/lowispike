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
  new Function('window', 'document', js.replace("typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null", 'window, document'))(W, D);
  return W.LowiPlayFirst;
}
test('who plays first: a marked new visitor without an account, in a browser, not on a deep link', () => {
  const w = load()._want;
  assert.equal(w({ flag: '1', account: false, standalone: false, deep: false }), true);
  assert.equal(w({ flag: 'played', account: false, standalone: false, deep: false }), true, 'after the game the store page is the way in');
  assert.equal(w({ flag: '', account: false, standalone: false, deep: false }), false, 'someone who uses the app is never marked');
  assert.equal(w({ flag: '1', account: true, standalone: false, deep: false }), false);
  assert.equal(w({ flag: '1', account: false, standalone: true, deep: false }), false, 'never in the installed app');
  assert.equal(w({ flag: '1', account: false, standalone: false, deep: true }), false, 'a shared link opens what it points to');
  assert.equal(w({ flag: 'done', account: false, standalone: false, deep: false }), false);
  assert.equal(w({ flag: '0', account: false, standalone: false, deep: false }), false, 'the off switch');
});
test('the game starts by itself; leaving it, finishing it or another room opens the store page with Register', () => {
  assert.match(js, /ok = !!\(R && R\.canRide && R\.canRide\(\) && R\.tap\(\)\)/);
  assert.match(js, /if \(started && !shown && !rideOn\(\)\) store\(\);/);
  assert.match(js, /W\.LowiStorePage\.open\(\{ register: true \}\)/);
  assert.match(js, /if \(t\.closest\('#rdDock'\) \|\| t\.closest\('\.lr-again'\)\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); store\(\); return; \}/);
  assert.match(js, /if \(tries > 60\) store\(\);/, 'no game on this phone: the store page instead');
  assert.match(js, /set\('played'\)/);
});
test('no setup and no sign-in wall before the game; Back on the account form returns to the store page', () => {
  assert.match(html, /function playFirst\(\)\{ try \{ const f = localStorage\.getItem\("lowi\.playfirst"\); return \(f === "1" \|\| f === "played"\) && !isAccount\(\); \}/);
  assert.match(html, /R2\.showGate = showGate; R2\.hideGate = hideGate;/);
  assert.match(js, /t\.closest\('#r2gate \[data-r2a="home"\]'\)/);
});
test('after the account and its setup: the Home Screen question, for the phone and browser they name', () => {
  assert.match(js, /W\.addEventListener\('lowi:setup-done'/);
  assert.match(js, /set\('done'\); H\.classList\.remove\('pf-on'\);\n\s*try \{ if \(W\.LowiAccountAsk && W\.LowiAccountAsk\.afterSignup\) W\.LowiAccountAsk\.afterSignup\(\); \}/);
  assert.match(aa, /function askBrowser\(dev\)/);
  assert.match(ig, /ASK = opts\.dev && opts\.browser && \(opts\.dev === 'ios' \|\| opts\.dev === 'android'\) \? \{ dev: opts\.dev, browser: String\(opts\.browser\) \} : null;/);
  assert.match(ig, /function brOf\(dev\) \{ const a = askOf\(dev\); return a \? a\.browser :/);
});
test('loaded after the store page and the account ask, and kept for offline use', () => {
  assert.ok(html.indexOf('<script src="play-first.js?v=') > html.indexOf('<script src="account-ask.js?v='));
  assert.match(sw, /"play-first\.js"/);
});
