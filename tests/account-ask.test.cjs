'use strict';
/* 13 Dec 2026 (Emmanuel, after a follower could not get the app onto the Home Screen: "we have to make getting into the app extremely
   easy ... chill with the Add to Home Screen a little bit ... like the apps you can try out"): try first. A new person goes into the
   app without an account; the free account is asked after the first real thing or on a later day (account-ask.js), and the Home Screen
   only once there is an account to carry over. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('account-ask.js'), html = R('index.html'), hs = R('herb-start.js'), sw = R('sw.js');

function load() {
  const listeners = {};
  const store = {};
  const W = { addEventListener: (n, f) => { (listeners[n] = listeners[n] || []).push(f); }, navigator: { userAgent: 'test' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  const D = { readyState: 'loading', addEventListener() { }, documentElement: { classList: { contains: () => false } } };
  const ctx = vm.createContext({ window: W, document: D, navigator: W.navigator, localStorage: W.localStorage, setTimeout: () => 0, clearTimeout() { }, Date, JSON, Math, String, Object });
  vm.runInContext(js, ctx);
  return { A: W.LowiAccountAsk, listeners, store };
}

test('the account is asked only of someone trying the app, after setup, at most once a day', () => {
  const { A } = load(); const w = A._wantAsk;
  const base = { trying: true, account: false, setupDone: true, today: '2026-12-13', why: 'first' };
  assert.strictEqual(w({}, base), true, 'their first real thing');
  assert.strictEqual(w({}, Object.assign({}, base, { account: true })), false, 'never with an account');
  assert.strictEqual(w({}, Object.assign({}, base, { trying: false })), false, 'never on the sign-in screen');
  assert.strictEqual(w({}, Object.assign({}, base, { setupDone: false })), false, 'never during setup');
  assert.strictEqual(w({ day: '2026-12-13' }, base), false, 'Later = not again today');
  assert.strictEqual(w({ day: '2026-12-12' }, base), true, 'the next day again');
});
test('coming back on a later day asks once; the first day does not count as coming back', () => {
  const { A } = load(); const w = A._wantAsk;
  const back = { trying: true, account: false, setupDone: true, today: '2026-12-14', why: 'back' };
  assert.strictEqual(w({ since: '2026-12-13' }, back), true);
  assert.strictEqual(w({ since: '2026-12-14' }, back), false, 'same day is not coming back');
  assert.strictEqual(w({}, back), false, 'no first day known yet');
});
test('after three Laters it asks every third day at most', () => {
  const { A } = load(); const w = A._wantAsk;
  const c = d => ({ trying: true, account: false, setupDone: true, today: d, why: 'back' });
  assert.strictEqual(w({ since: '2026-12-01', n: 3, day: '2026-12-13' }, c('2026-12-14')), false);
  assert.strictEqual(w({ since: '2026-12-01', n: 3, day: '2026-12-13' }, c('2026-12-15')), false);
  assert.strictEqual(w({ since: '2026-12-01', n: 3, day: '2026-12-13' }, c('2026-12-16')), true);
  assert.strictEqual(w({ since: '2026-12-01', n: 2, day: '2026-12-13' }, c('2026-12-14')), true, 'before three, daily');
});
test('it listens for real things only: meals, care, scans, water, moves, a fast; never for taps or navigation', () => {
  const { listeners } = load();
  for (const n of ['lowi:meal-logged', 'lowi:care', 'lowi:scan-verdict', 'lowi:water', 'lowi:mirror-done', 'lowi:fast-start']) assert.ok(listeners[n] && listeners[n].length, n);
  assert.ok(!listeners.click && !listeners.hashchange && !listeners.popstate, 'nothing on taps or navigation');
});
/* rewritten 30 Dec 2026: this file has no words of its own any more (its two sheets "What phone do you have?" are gone); the question is
   the one sign-in page with the line "Save your progress" (one-door.js), so the words checked are that page's */
test('three languages with the same words, short and plain', () => {
  const D = require('../one-door.js');
  assert.match(js, /Dr\.open\(\{ why: 'keep', focus: false \}\)/, 'the question is the one page');
  assert.doesNotMatch(js, /What phone do you have\?'|createElement|innerHTML/, 'no sheet of its own');
  for (const k of ['keep']) { assert.strictEqual(D.WHY[k].length, 3); D.WHY[k].forEach(x => assert.ok(x.length <= 34, x)); }
  assert.strictEqual(D.WHY.keep[1], 'Fortschritt sichern');
  assert.deepStrictEqual(D.TX.subKeep, ['Free. Everything you did so far moves into your account.', 'Kostenlos. Alles, was du bisher gemacht hast, kommt in dein Konto.', 'Gratis. Todo lo que has hecho pasa a tu cuenta.']);
});
test('it waits for a quiet screen: never over setup, the sign-in screen, the store page, the tour or another sheet', () => {
  for (const c of ['gate-up', 'gate-boot', 'lsp-open', 'g1-touring', 'rd-chat']) assert.ok(js.includes("'" + c + "'"), c);
  assert.match(js, /T\.busyBy && T\.busyBy\(\)/, 'the tour\'s own busy check');
  assert.match(js, /\[aria-modal="true"\], \.r2-ov, #sheetwrap\.open/);
  /* changed 30 Dec 2026: the page is one-door.js's; Escape there is one step back, and off the first step it closes = Later */
  const od = R('one-door.js');
  assert.match(od, /e\.key === 'Escape'/); assert.match(od, /aria-modal/, 'it counts as a sheet itself, so nothing else opens over it');
});
test('the Home Screen comes right after the account exists, never before, and carries the sign-in (13 Dec 2026)', () => {
  /* changed 20 Dec 2026 (one-door): still right after the account, now through R2.installOnce: once per phone (lowi.install.asked), the
     only install offer that comes by itself.
     changed 30 Dec 2026 (Emmanuel: "one continuous thing"): it is the last step of the same page; which phone and which browser it is,
     the page sees by itself, so the two questions are gone. A small picture shows the way for exactly that phone. */
  const od = R('one-door.js');
  assert.match(od, /if \(canHome\(\) && signed\(\) && !wasAsked\(\) && !s\.homeSeen\)/);
  assert.match(html, /R2\.installOnce = function\(\)\{ try \{ return !!\(isAccount\(\) && window\.LowiOneDoor\.install\(true\)\); \}/);
  assert.doesNotMatch(js, /afterSignup\s*[:(]|What phone do you have\?'|Welches Handy/, 'nobody is asked what the phone knows');
  assert.match(R('install-guide.js'), /inapp|android|ios/i, 'one guide per kind of phone');
  assert.match(html, /LowiHandoff\.carry/, 'the sign-in is put on the icon');
  /* changed 20 Dec 2026 (one-door; Emmanuel: "it's getting too much and annoying"): the Today note is off altogether, for everyone */
  assert.match(html, /function a2hsHint\(\)\{ \{ const w = \$\("#lcA2hs"\); if \(w\) w\.remove\(\); return; \}/, 'the Today note is off');
});
test('loaded by the app and kept for offline use', () => {
  assert.ok(html.indexOf('<script src="account-ask.js?v=') > html.indexOf('install-replay.js?v='));
  assert.match(sw, /STATIC\.push\("account-ask\.js"\)/);
});
test('try first: the name step goes into the app; the sign-in screen is not for a phone that is trying it', () => {
  assert.match(hs, /try\{if\(R\(\)\.tryApp\)\{R\(\)\.tryApp\(\);return;\}/);
  assert.match(hs, /data-hs="you">'\+esc\(t\('askBtn'\)\)/, 'the button says Continue, not Create account');
  assert.match(hs, /tryFine:'Kostenlos\. Ausprobieren ohne Konto\.'/);
  assert.match(html, /function needsGate\(\)\{ return !isAccount\(\) && !trying\(\); \}/);
  /* changed 20 Dec 2026 (one-door): nobody gets a sign-in screen before first paint any more, trying or not */
  assert.doesNotMatch(html, /classList\.add\("gate-boot"\)/, 'the page is never hidden behind the gate at start');
  assert.match(html, /R2\.tryApp = function\(\)\{\n  try \{ if \(localStorage\.getItem\(GATE\) !== "done"\) localStorage\.setItem\(GATE, "try"\); \} catch\(e\)\{\}/, 'a phone that had an account signs in again');
  assert.match(html, /if \(v === "home" && trying\(\) && !isAccount\(\)\) \{ hideGate\(true\); return; \}/, 'Back from the account form goes back into the app');
  assert.match(html, /else if \(trying\(\) && !playFirst\(\)\) \{ const s = R2\.S\(\); if \(setupPending\(s\)\) setTimeout\(\(\) => R2\.onboard\(\), 900\); \}/, 'an unfinished setup comes back (not while a new visitor plays first, 13 Dec 2026)');
});
test('a guest stays private: no Community card until they have an account; setup does not claim an account', () => {
  assert.match(html, /function pushProfile\(\)\{ clearTimeout\(profT\); profT = setTimeout\(async \(\) => \{ if \(!live \|\| !email\) return;/);
  /* changed 30 Dec 2026: the "You're all set" page that said where things are saved is gone, setup ends in the app; Profile still says it */
  const a = html.indexOf('function finishOb(){'), fin = html.slice(a, html.indexOf('\n}', a));
  assert.match(fin, /saveOb\(true\);[\s\S]*LowiOneDoor\.after\(\)/); assert.doesNotMatch(fin, /innerHTML|Saved to your account/);
  assert.match(html, /<b>Not saved yet<\/b><small>Create an account so nothing gets lost and you can sign in on any phone\.<\/small>/);
});
test('signing up later keeps everything: the guest session is upgraded, same id (unchanged)', () => {
  /* 25 Dec 2026: the upgrade also clears the guest's test mark (data: { name, lowi_test: false }), DECISIONS.md "signing up makes a
     real account"; still the same id, still updateUser. tests/signup-real-account-20261225.test.cjs holds the mark itself. */
  assert.match(html, /if \(cur && cur\.user && cur\.user\.is_anonymous\) \{\n\s+\/\/ upgrade this phone's guest account: same id, so everything already here stays\n(?:\s+\/\/[^\n]*\n)*\s+const r = await sb\.auth\.updateUser\(\{ email: em, password: pw, data: \{ name, lowi_test: false \} \}\);/);
  assert.match(html, /localStorage\.setItem\(GATE, "done"\);\n    const s = R2\.S\(\); s\.user = s\.user \|\| \{\}; s\.user\.name = name; R2\.save\(\);/);
});

/* 13 Dec 2026 (Emmanuel: "they can play 2 rounds, and then it takes them to the registration") */
test('every second finished ride round asks for the free account, even after an ask earlier that day', () => {
  const { A } = load();
  const c = { trying: true, account: false, setupDone: true, today: '2026-12-13', why: 'rounds' };
  const st = { day: '2026-12-13', n: 1 };
  assert.equal(A._wantAsk(st, Object.assign({}, c, { rounds: 1 })), false, 'round 1: keep playing');
  assert.equal(A._wantAsk(st, Object.assign({}, c, { rounds: 2 })), true, 'round 2: ask');
  assert.equal(A._wantAsk(st, Object.assign({}, c, { rounds: 3 })), false);
  assert.equal(A._wantAsk(st, Object.assign({}, c, { rounds: 4 })), true);
  assert.equal(A._wantAsk(st, Object.assign({}, c, { rounds: 2, account: true })), false, 'never with an account');
  assert.match(js, /addEventListener\('lowi:ride-finish', e => \{ if \(e && e\.detail && e\.detail\.quit\) return;/, 'a quit round does not count');
});
