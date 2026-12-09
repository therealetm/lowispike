/* 9 Dec 2026: Meal gap is Intermittent fasting (fast-door.js), built like Water and Sleep with the universal buttons
   (lowi-design.css), and the Scan chooser is a page (scan-glass.css "the Scan page"). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const P = require('../fast-door.js');
const H = 36e5;

test('fasting model: running timer, goal time and percent from lowi_fast_v1', () => {
    const now = Date.UTC(2026, 11, 9, 12), s = { last: now - 10 * H, v2: 1, target: 16, hist: [] };
    const m = P._model(now, s);
    assert.strictEqual(m.running, true);
    assert.strictEqual(m.elapsed, 10 * H);
    assert.strictEqual(m.goalAt, now + 6 * H);
    assert.strictEqual(Math.round(m.pct), 63);
    assert.strictEqual(m.reached, false);
    assert.strictEqual(P._model(now, { last: now - 17 * H, v2: 1, target: 16 }).reached, true);
    assert.strictEqual(P._model(now, { last: now - 17 * H, v2: 1, target: 16 }).pct, 100);
});

test('fasting model: stopped means no timer; history becomes days, average and goal hits', () => {
    const now = Date.UTC(2026, 11, 9, 12);
    const hist = [{ s: now - 30 * 864e5, e: now - 30 * 864e5 + 15 * H, ok: true }, { s: now - 2 * 864e5 - 16 * H, e: now - 2 * 864e5, ok: true, xp: 62 }, { s: now - 864e5 - 14 * H, e: now - 864e5, ok: false, xp: 43 }];
    const m = P._model(now, { off: 1, last: now - 864e5, v2: 1, hist });
    assert.strictEqual(m.running, false);
    assert.strictEqual(m.days.length, 7);
    assert.strictEqual(m.days[4].h, 16);
    assert.strictEqual(m.days[5].h, 14);
    assert.strictEqual(m.avg, 15, 'only the last 7 days count');
    assert.strictEqual(m.hits, 1);
    assert.strictEqual(m.count, 2);
    assert.strictEqual(m.recent[0].e, now - 864e5, 'newest first');
});

test('one-tap times: a running fast only offers end times after its start', () => {
    const now = Date.UTC(2026, 11, 9, 12);
    const off = P._choices(P._model(now, { off: 1, v2: 1 }));
    assert.deepStrictEqual(off.map(c => c[0]), [0, 30, 60, 120, 180]);
    const run = P._choices(P._model(now, { last: now - 40 * 60000, v2: 1 }));
    assert.deepStrictEqual(run.map(c => c[0]), [0, 15, 30], 'nothing before the fast started');
});

test('goals stop at 16 h: longer fasts never earn more (AGENTS.md, CAP_H 16)', () => {
    const src = read('fast-door.js');
    assert.match(src, /GOALS = \[12, 14, 16\]/);
    assert.match(src, /firstMeal\(/, 'start goes through LowiFastStop.firstMeal');
    assert.match(src, /F\.end\(Math\.min\(Date\.now\(\), t\), \{ keep: true, quiet: true, reward: false \}\)/, 'end goes through LowiFastStop.end (its record, once-per-fast points, cap)');
    assert.doesNotMatch(src, /award\(|addXP|LowiXP/, 'the page pays no XP of its own');
    assert.match(read('index.html'), /CAP_H = 16/);
});

test('strings: Intermittent fasting in EN / DE / ES, every key in every language, no Gap', () => {
    const A = P._all;
    assert.strictEqual(A.en.title, 'Intermittent fasting');
    assert.strictEqual(A.de.title, 'Intervallfasten');
    assert.strictEqual(A.es.title, 'Ayuno intermitente');
    for (const l of ['de', 'es']) assert.deepStrictEqual(Object.keys(A[l]).sort(), Object.keys(A.en).sort(), l);
    for (const l of ['en', 'de', 'es']) for (const v of Object.values(A[l])) assert.doesNotMatch(v, /\bGap\b|Essenspause|Meal gap|Pausa entre/, l + ': ' + v);
    assert.match(A.en.why, /insulin/);
    const gv = require('../gap-view.js').strings;
    assert.strictEqual(gv.en.title, 'Intermittent fasting');
    assert.strictEqual(gv.de.title, 'Intervallfasten');
    assert.strictEqual(gv.es.title, 'Ayuno intermitente');
});

test('wiring: the timer bubble, the gap door, every old way into Gap and Home close all reach the fasting page', () => {
    assert.match(read('home-blooms-v2.js'), /if \(kind === 'gap'\) return fn\(W\.LowiFastDoor, 'open'\) \? \(\) => inApp\(W\.LowiFastDoor, 'fstDoor'\)/);
    assert.match(read('door-mode.js'), /var P = W\.LowiFastDoor;/);
    assert.match(read('door-live.js'), /call\(W\.LowiFastDoor, 'close'\)/);
    assert.match(read('gap-view.js'), /if \(!\(opts && opts\.phases\) && W\.LowiFastDoor && typeof W\.LowiFastDoor\.open === 'function'\) return W\.LowiFastDoor\.open\(opts\);/);
    assert.match(read('fast-door.js'), /G\.open\(\{ phases: true, page: true \}\)/, 'the after-meal phases open as a page over it');
    const ix = read('index.html');
    assert.ok(ix.indexOf('src="fast-door.js?v=') > ix.indexOf('src="lowi-design.js?v='), 'loaded after the design system');
    assert.match(read('sw.js'), /"fast-door\.js"/);
    assert.match(read('tutorial.js'), /'gap-view': \{ stage: '#fstDoor'/);
});

test('universal buttons: Sleep tiles are the shared ones; Water, fasting and the Kitchen use the same set', () => {
    const css = read('lowi-design.css');
    for (const sel of ['.ld-tiles {', '.ld-choice b {', '.ld-choice.is-on', '.ld-fine {', '.ld-head-title.ld-head-title--wrap']) assert.ok(css.includes(sel), sel);
    assert.ok(read('fridge-kitchen.css').includes('#kgOv .kg-btn, #kgOv .kg-go {'), 'the kitchen main buttons');
    assert.match(read('sleep-door.js'), /class="sl-grid ld-tiles"/);
    assert.match(read('sleep-door.js'), /class="sl-fine ld-fine"/);
    assert.match(read('water-door.js'), /class="ld-choice" data-wd="cup"/);
    const fd = read('fast-door.js');
    assert.match(fd, /class="ld-tiles"/);
    assert.match(fd, /ld-btn--glass/);
});

test('the Scan chooser is a page: header card, "Pick one", page name; Barcode and Food name still inside', () => {
    const ix = read('index.html');
    assert.match(ix, /'<div class="b3-phero"><div class="b3-plens"/);
    assert.match(ix, /chooseL: \["Pick one", "Wähl eins", "Elige uno"\], pageT: \["Scan", "Scannen", "Escanear"\]/);
    assert.match(ix, /data-page="' \+ esc\(t\("pageT"\)\) \+ '"/);
    const css = read('scan-glass.css');
    assert.match(css, /html \.b3-cam\.b3-cam\.b3-pick \{ background-color: var\(--ld-bg, #040a18\) !important; background-image: var\(--ld-frost, none\) !important;/);
    assert.match(css, /html \.b3-cam\.b3-cam\.b3-pick \.b3-pickbox\.b3-pchoose \{ display: block !important;[^}]*background: none !important;/, 'no floating card');
    assert.match(css, /html \.b3-cam\.b3-cam\.b3-cam\.b3-pick\.b3-man \.b3-cbot\.b3-cbot \{ top: calc/, 'typing sits under the page name');
    assert.match(css, /html \.b3-cam\.b3-cam\.b3-pick \.ss-card \{ top: calc/, 'the result reads from the top');
    for (const id of ['picklive', 'pickshoot', 'picklib', 'pickbc', 'pickname']) assert.ok(ix.includes('data-b3="' + id + '"'), id);
});
