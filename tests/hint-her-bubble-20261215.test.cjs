'use strict';
/* 15 Dec 2026, Emmanuel: "when a new person is entering the world, the bubble that tells them to click on the stream behind them
   should be the bubble coming from the companion. You made it an extra bubble, but it's the companion bubble talking. There's no
   point on having extra bubbles."
   play-first.js no longer makes a bubble: it pins the line on her (jelly-talk.js pin), she says it in her own bubble and voice
   until the ride starts, and a tap on her bubble starts the ride. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const jt = R('jelly-talk.js'), pf = R('play-first.js');
function grab(src, name) {
    const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name);
    let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); }
    throw new Error(name);
}

test('play-first makes no bubble of its own: it pins the line on her and unpins it when the ride starts or she leaves Home', () => {
    assert.doesNotMatch(pf, /createElement\('button'\)[^\n]*pfHint|pf-hint|pfHintCss/);
    const sh = grab(pf, 'showHint');
    assert.match(sh, /J\.pin\(TX\[lang\(\)\], start\)/);
    assert.match(sh, /J\.pin\(''\)/);
    const ctx = vm.createContext({ W: { LowiJellyTalk: { pin: (t, f) => { ctx.log.push([t, typeof f]); return true; } } }, TX: { en: 'Tap the stream behind me to start the game' }, lang: () => 'en', start() { }, hint: null, log: [] });
    vm.runInContext('var hint = null;' + sh, ctx);
    vm.runInContext('showHint(true); showHint(true); showHint(false); showHint(false);', ctx);
    assert.deepStrictEqual(ctx.log, [['Tap the stream behind me to start the game', 'function'], ['Tap the stream behind me to start the game', 'function'], ['', 'undefined']], 'unpinned once');
});

test('jelly-talk: pin() keeps one line, pin(\'\') ends it and takes a pinned bubble away', () => {
    const log = [];
    const ctx = vm.createContext({ S: { pin: null, pinAt: 5, tap: null }, hide: a => log.push('hide:' + a) });
    vm.runInContext(grab(jt, 'pin'), ctx);
    const f = () => 1;
    assert.strictEqual(vm.runInContext('pin', ctx)('Tap the stream', f), true);
    assert.strictEqual(ctx.S.pin.text, 'Tap the stream'); assert.strictEqual(ctx.S.pin.tap, f); assert.strictEqual(ctx.S.pinAt, 0, 'a new line shows at once');
    ctx.S.pinAt = 99; vm.runInContext('pin', ctx)('Tap the stream', f); assert.strictEqual(ctx.S.pinAt, 99, 'the same line keeps its rhythm');
    ctx.S.tap = f; vm.runInContext('pin', ctx)('');
    assert.strictEqual(ctx.S.pin, null); assert.strictEqual(ctx.S.tap, null); assert.deepStrictEqual(log, ['hide:true']);
});

test('jelly-talk: while a line is pinned she says only that (no chatter), about 6.5 s on and 2.2 s off, never over the field', () => {
    assert.match(jt, /if \(S\.pin\) \{ pinTick\(now\); return; \}/);
    const t = grab(jt, 'tick');
    assert.ok(t.indexOf('if (S.pin)') < t.indexOf('if (S.down > 0 || !free(false))') && t.indexOf('if (S.pin)') < t.indexOf('LowiJellyIdle'), 'before her chatter and the Home greeting');
    const pt = grab(jt, 'pinTick');
    assert.match(pt, /if \(!S\.pin \|\| S\.form \|\| now < \(S\.pinAt \|\| 0\)\) return false;/);
    assert.match(pt, /if \(j && j\.awake && j\.state && j\.state\(\)\.mode === 'sleep'\) j\.awake\(40\);[^\n]*\n\s*if \(!free\(true\)\) return false;/, 'at night she wakes for the invite (a new visitor at night still gets it)');
    assert.match(pt, /S\.tap = S\.pin\.tap;/);
    assert.match(jt, /const PIN_ON = 6500, PIN_GAP = 2200;/);
});

test('a tap on her bubble does what a pinned line says; any other line still opens the field', () => {
    assert.match(jt, /b\.addEventListener\('click', e => \{ e\.stopPropagation\(\); if \(S\.tap\) \{ const f = S\.tap; S\.tap = null; hide\(true\); try \{ f\(\); \} catch \(x\) \{ \} return; \} openForm\(\); \}\);/);
    assert.match(grab(jt, 'show'), /S\.tap = null;/, 'an ordinary line never carries the tap');
    assert.match(jt, /W\.LowiJellyTalk = Object\.assign\(\{ say: \(\) => !!speak\(\), tell, teach, pin,/);
});
