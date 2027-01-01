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

/* 1 Jan 2027: the Community welcome never opens by itself any more, with or without an account (tests/new-member-20270101.test.cjs) */
test('a guest looking at Community never gets the welcome and rules on their own', () => {
    assert.doesNotMatch(cm, /maybeWelcome/);
});

test('with an account nothing opens once Community is on screen either', () => {
    const calls = cm.match(/openWelcome\(/g) || []; assert.strictEqual(calls.length, 1, 'only its own definition');
});

test('nothing waits for the sign-up form to close, and no answers are written', () => {
    assert.doesNotMatch(cm, /function otherUp|function hasAccount|localStorage\.setItem\(k,/);
});

test('the Community fit tick only fits the bar', () => {
    assert.match(cm, /setInterval\(\(\)=>\{if\(bar&&bar\.isConnected&&bar\.offsetWidth\)fit\(bar\);\},800\);/);
});

test('the rules page lists no rooms and no Circle', () => {
    assert.doesNotMatch(cm, /\bobK\d/);
});
