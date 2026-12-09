'use strict';
/* 9 Dec 2026, Emmanuel: "in the auto play the scoreboard button should just be there for like five seconds or 10 seconds. I'm talking
   about when it starts auto playing, because I screen record that part and ... they don't have to know it's auto".
   stream-ride.js: the autoplay's sign shows for seven seconds, then fades; a touch brings the card and, after it, the sign again. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const sr = fs.readFileSync(path.join(root, 'stream-ride.js'), 'utf8'), css = fs.readFileSync(path.join(root, 'stream-ride.css'), 'utf8');
const body = name => { const i = sr.indexOf('function ' + name + '('); assert.ok(i > 0, name); return sr.slice(i, sr.indexOf('\n}\n', i) + 2); };
const line = name => { const i = sr.indexOf('function ' + name + '('); assert.ok(i > 0, name); return sr.slice(i, sr.indexOf('\n', i)); };

test('the sign stays between five and ten seconds', () => {
    const m = sr.match(/const SIGN_S = (\d+);/); assert.ok(m, 'one number');
    assert.ok(+m[1] >= 5 && +m[1] <= 10, 'his "five seconds or 10 seconds"');
});

test('it shows when the autoplay starts, fades after its seconds, and comes back after a touch', () => {
    const cls = new Set(['dim']);
    const el = { auto: { hidden: true, classList: { toggle: (c, v) => { if (v) cls.add(c); else cls.delete(c); }, remove: c => cls.delete(c), add: c => cls.add(c) } } };
    const ctx = vm.createContext({ el, AUTO: null });
    vm.runInContext(sr.match(/const SIGN_S = \d+;/)[0].replace('const', 'var') + line('signGone').replace('function signGone', 'var signGone = function') + ';' +
        'var tick = function (dt) { ' + body('step').split('\n').find(l => l.includes('SIGN_S')) + ' };', ctx);
    ctx.AUTO = { idle: 0, sign: 0, gone: false };
    for (let i = 0; i < 60 * 4; i++) ctx.tick(1 / 60);
    assert.strictEqual(cls.has('gone'), false, 'still there after four seconds');
    for (let i = 0; i < 60 * 4; i++) ctx.tick(1 / 60);
    assert.strictEqual(cls.has('gone'), true, 'gone after eight');
    assert.strictEqual(ctx.AUTO.gone, true);
    ctx.signGone(false);   /* the card you called up steps aside again (showEnd(false)) */
    assert.strictEqual(cls.has('gone'), false, 'a touch brought it back'); assert.strictEqual(ctx.AUTO.sign, 0);
    for (let i = 0; i < 60 * 8; i++) ctx.tick(1 / 60);
    assert.strictEqual(cls.has('gone'), true, 'and it fades again');
    ctx.AUTO = null; ctx.tick(1); ctx.signGone(true);   /* no autoplay: nothing happens, nothing throws */
});

test('wired: every autoplay starts with the sign, the card stepping aside shows it again, and it fades slowly', () => {
    assert.ok(body('autoStart').includes("sign: 0, gone: false") && body('autoStart').includes("el.auto.classList.remove('gone')"), 'a new autoplay starts with it');
    assert.ok(body('showEnd').includes('if (AUTO && !v) signGone(false);'), 'the card steps aside: the sign is back');
    assert.ok(body('down').includes("if (AUTO) { AUTO.idle = 0; if (!(e.target.closest && e.target.closest('button,.lr-end'))) showEnd(true); return; }"), 'a touch still brings the card');
    assert.ok(/#lwRide \.lr-auto\.gone \{ opacity: 0; transition: opacity 1\.2s ease; \}/.test(css), 'a slow fade');
    assert.ok(css.includes('pointer-events: none') && !/lr-auto\.gone[^}]*display/.test(css), 'never a control, and only faded');
    assert.ok(sr.includes('sign: !!(AUTO && !AUTO.gone),'), 'the probe says whether it shows');
});
