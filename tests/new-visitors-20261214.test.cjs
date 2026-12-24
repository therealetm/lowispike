'use strict';
/* 14 Dec 2026, Emmanuel (screenshots from the Instagram browser): "When someone new clicks on the link, first of all, there's this
   notification that doesn't make sense ... And then when they want to spy on the community, this whole thing appears, which that
   should appear only after they've registered."
   1. daily-ritual.js: the Day card is for people with an account, from their second day on. A guest (lowi.gate "try") never gets
      it; on the first day it is marked seen.
   2. community-rooms-ui.js: the Community welcome and rules open on their own only once the person has an account, and not over
      another dialog. The stale "Circle: the pool table" line is not in it any more. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const dr = R('daily-ritual.js'), cm = R('community-rooms-ui.js');

function grab(src, name) {
    const i = src.indexOf('function ' + name + '(');
    assert.ok(i >= 0, name + ' exists');
    let d = 0, j = src.indexOf('{', i);
    for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
    throw new Error('unbalanced ' + name);
}

function dayHarness(acct, days) {
    const log = { seen: [] };
    const ctx = vm.createContext({
        W: acct === 'throws' ? { LowiAuth: { signedIn() { throw new Error('x'); } } } : { LowiAuth: { signedIn: () => !!acct } },
        dayCount: () => days, setSeen: k => log.seen.push(k)
    });
    vm.runInContext(grab(dr, 'hasAccount') + grab(dr, 'dayFor'), ctx);
    return { dayFor: k => vm.runInContext('dayFor(' + JSON.stringify(k) + ')', ctx), log };
}

test('a guest trying the app never gets the Day card', () => {
    for (const d of [1, 2, 9]) { const h = dayHarness(false, d); assert.strictEqual(h.dayFor('2026-12-14'), false); assert.deepStrictEqual(h.log.seen, [], 'not marked seen: after sign-up on a later day it can still come'); }
    assert.strictEqual(dayHarness('throws', 3).dayFor('2026-12-14'), false, 'a broken auth check counts as no account');
});

test('an account gets no Day card on its first day, and that day is marked seen', () => {
    const h = dayHarness(true, 1);
    assert.strictEqual(h.dayFor('2026-12-14'), false);
    assert.deepStrictEqual(h.log.seen, ['2026-12-14']);
});

test('an account gets the Day card from its second day on', () => {
    for (const d of [2, 3, 30]) { const h = dayHarness(true, d); assert.strictEqual(h.dayFor('2026-12-14'), true); assert.deepStrictEqual(h.log.seen, []); }
});

test('tick() asks dayFor() after the quiet checks and before counting quiet ticks', () => {
    const t = grab(dr, 'tick');
    assert.match(t, /busy\(\)[^\n]*\n\s*if \(!dayFor\(k\)\) \{ quiet = 0; return; \}\n\s*quiet\+\+;/);
});

test('tick() never opens the card while dayFor() says no', () => {
    const t = grab(dr, 'tick'), log = { opened: 0 };
    const ctx = vm.createContext({
        D: { visibilityState: 'visible', documentElement: { classList: { contains: () => false } } },
        $: s => (s === '#spHome' ? {} : null), dayKey: () => '2026-12-14', shouldShowDaily: () => true, seenDay: () => '', S: () => ({}),
        busy: () => false, dayFor: () => false, dayClose() {}, dayCard: () => { log.opened++; return true; },
        DAY_CARD_OFF: false   /* 24 Dec 2026: the card is off as shipped (DAY_CARD_OFF = true, tests/quiet-app-20261224.test.cjs); this keeps the rule for the day it comes back */
    });
    vm.runInContext('var quiet = 0;\n' + t, ctx);
    for (let i = 0; i < 6; i++) vm.runInContext('tick()', ctx);
    assert.strictEqual(log.opened, 0);
});

function welcomeHarness(o) {
    const log = { opened: 0 };
    const ctx = vm.createContext({
        W: { LowiAuth: { signedIn: () => !!o.acct }, LowiTutorial: null },
        D: { documentElement: { classList: { contains: c => c === 'gate-up' && !!o.gate } }, querySelectorAll: () => (o.modal ? [{ getClientRects: () => [1] }] : []) },
        getComputedStyle: () => ({ visibility: 'visible' }),
        navigator: { webdriver: false }, ob: null, bar: { isConnected: true, getBoundingClientRect: () => ({ width: o.hidden ? 0 : 390 }) },
        lsGet: () => o.seen || null, OBK: 'lowi.cm.welcome.v1', openWelcome: () => { log.opened++; }
    });
    vm.runInContext('var obSeen=false;' + grab(cm, 'otherUp') + grab(cm, 'hasAccount') + grab(cm, 'maybeWelcome'), ctx);
    return { run: () => vm.runInContext('maybeWelcome()', ctx), log, ctx };
}

test('a guest looking at Community never gets the welcome and rules on their own', () => {
    const h = welcomeHarness({ acct: false });
    for (let i = 0; i < 5; i++) h.run();
    assert.strictEqual(h.log.opened, 0);
});

test('with an account it opens once Community is on screen', () => {
    const h = welcomeHarness({ acct: true }); h.run();
    assert.strictEqual(h.log.opened, 1);
    assert.strictEqual(welcomeHarness({ acct: true, hidden: true }).run() || 0, 0);
});

test('it waits while the sign-up form or another dialog is open, and never comes back once seen', () => {
    const a = welcomeHarness({ acct: true, gate: true }); a.run(); assert.strictEqual(a.log.opened, 0);
    const b = welcomeHarness({ acct: true, modal: true }); b.run(); assert.strictEqual(b.log.opened, 0);
    const c = welcomeHarness({ acct: true, seen: { seen: 1 } }); c.run(); c.run(); assert.strictEqual(c.log.opened, 0);
    assert.strictEqual(vm.runInContext('obSeen', c.ctx), true, 'remembered, so it stops reading storage');
});

test('the Community fit tick also checks the welcome (so it comes after a sign-up without a reload)', () => {
    assert.match(cm, /setInterval\(\(\)=>\{if\(bar&&bar\.isConnected&&bar\.offsetWidth\)\{fit\(bar\);if\(!ob&&!obSeen\)maybeWelcome\(\);\}\},800\);/);
});

test('the welcome no longer lists the Circle pool table (Circle is hidden since the redesign)', () => {
    assert.doesNotMatch(cm, /\['obK1'/);
    assert.match(cm, /\['obK2'\]\.map/);
});
