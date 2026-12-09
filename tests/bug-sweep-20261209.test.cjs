/* Bug sweep of 9 Dec 2026: the app walked as a new and a returning user in Chromium at 390x844 and 320x568 (EN, DE, ES).
   One test per fix. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = (...p) => path.join(__dirname, '..', ...p);
const read = f => fs.readFileSync(R(f), 'utf8');

test('Water speaks the language the app has when it opens, not the one it had when the file loaded', () => {
    const html = { lang: 'en' };
    const doc = { documentElement: html, querySelector: () => ({ addEventListener() { }, getAttribute: () => '' }), createElement: () => ({ addEventListener() { } }), head: { appendChild() { } } };
    const win = { document: doc, navigator: { language: 'en' }, localStorage: { getItem: () => null }, addEventListener() { } };
    win.window = win;
    const ctx = vm.createContext(Object.assign({ module: undefined }, { window: win, globalThis: win }));
    vm.runInContext(read('water-door.js').replace('(typeof window !== \'undefined\' ? window : globalThis)', '(window)'), ctx);
    const W = win.LowiWaterDoor;
    assert.strictEqual(W._lang(), 'en');
    html.lang = 'de'; W.open(); W.close();
    assert.strictEqual(W._lang(), 'de'); assert.strictEqual(W._strings.title, 'Wasser');
    html.lang = 'es'; W.open(); W.close();
    assert.strictEqual(W._strings.title, 'Agua');
});

test('Escape closes a door opened from a Home bubble (Water, Sleep, Intermittent fasting), unless a dialog inside took it', () => {
    let keydown = null, modal = [];
    const cls = new Set();
    const doc = {
        documentElement: { classList: { add: (...a) => a.forEach(x => cls.add(x)), remove: (...a) => a.forEach(x => cls.delete(x)), contains: x => cls.has(x) }, setAttribute() { }, removeAttribute() { } },
        addEventListener: (n, f) => { if (n === 'keydown') keydown = f; },
        querySelectorAll: s => (s === '[aria-modal="true"]' ? modal : []), querySelector: () => null, getElementById: () => null
    };
    const closed = [];
    const win = {
        document: doc, addEventListener() { }, sessionStorage: { removeItem() { } }, goTab() { },
        LowiDoorMode: { boot: () => ({ stop() { } }) },
        LowiWaterDoor: { close: () => closed.push('water') }, LowiSleepDoor: { close: () => { closed.push('sleep'); return true; } }, LowiFastDoor: { close: () => closed.push('fast') }
    };
    vm.runInContext(read('door-live.js'), vm.createContext({ window: win, document: doc }));
    const L = win.LowiDoorLive;
    assert.ok(typeof keydown === 'function', 'door-live listens for Escape');
    assert.ok(L.enter('water')); assert.ok(L.isOpen());
    keydown({ key: 'Enter', defaultPrevented: false }); assert.ok(L.isOpen(), 'other keys do nothing');
    modal = [{ getClientRects: () => [1] }];
    keydown({ key: 'Escape', defaultPrevented: false }); assert.ok(L.isOpen(), 'a dialog on top takes Escape first');
    modal = [{ getClientRects: () => [] }];
    keydown({ key: 'Escape', defaultPrevented: true }); assert.ok(L.isOpen(), 'something inside the door already handled it');
    keydown({ key: 'Escape', defaultPrevented: false });
    assert.ok(!L.isOpen(), 'Escape is Home'); assert.ok(closed.includes('water'));
    keydown({ key: 'Escape', defaultPrevented: false });   /* no door: nothing happens */
});

test('the letter page never says "3 Std.." (a German time ends in a dot, so it is not put before the end of a sentence)', () => {
    const C = require(R('stone-letters-core.js'));
    const mail = read('mail/mail.js');
    const H = 3 * 3600e3 + 60e3, now = Date.UTC(2026, 11, 9, 12);
    const all = [...mail.matchAll(/sentAt: '([^']*)'/g)].map(x => x[1]);   /* en, de, es in that order */
    assert.strictEqual(all.length, 3);
    ['en', 'de', 'es'].forEach((L, i) => {
        for (const [ms, label] of [[H, 'hours'], [20 * 60e3, 'minutes'], [5 * 864e5, 'days']]) {
            const eta = C.eta(new Date(now + ms).toISOString(), now, L);
            assert.ok(!C.fill(all[i], { n: 'Coral Leaf', t: eta }).includes('..'), L + ' ' + label + ': ' + all[i]);
        }
    });
    assert.ok(mail.includes("sentAt: 'Er kommt {t} in {n}s Höhle an."), 'the German line');
});

test('the "Continue tutorial" pill never shows over the ride', () => {
    const core = require(R('tutorial-resume.js'));
    assert.strictEqual(core.shouldShow({ active: true, on: false }), true);
    assert.strictEqual(core.shouldShow({ active: true, on: false, ride: true }), false);
    const js = read('tutorial-resume.js');
    assert.ok(/ride: rideOn\(\)/.test(js) && /LowiStreamRide/.test(js), 'the live check asks the ride');
});

test('Next on the first tutorial card closes her card again (it is a page now, which closeTop leaves alone)', () => {
    const js = read('tutorial.js');
    const line = js.split('\n').find(l => l.includes("'misty-card': {"));
    assert.ok(line, 'the misty-card route');
    assert.ok(/back: \(\) => \{ const M = W\.LowiMistyHub, h = \$\('\.r2-ov:not\(\.off\) #mistyHub'\); if \(h && M && M\.close\) \{ M\.close\(\); return; \}/.test(line), 'back closes misty-hub.js itself');
    const wh = read('world-home.js');
    assert.ok(wh.includes("!t.classList.contains('r2-page')"), 'closeTop still skips pages (if this changes, the route can go back to closeTop)');
    assert.ok(read('misty-hub.js').includes('openSec, close, repaint'), 'the hub has close()');
});
