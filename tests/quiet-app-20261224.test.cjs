'use strict';
/* 24 Dec 2026 (Emmanuel, with a reminder card over the Community chat: "Remove all these random notifications and pop-ups. They're
   annoying and nobody actually uses them."). DECISIONS.md "24 Dec 2026: nothing pops up by itself".
   Seven pure nudges are switched off, each with one named switch at the top of its module so it can come back with one line.
   Off means: no timer runs for it, nothing is drawn, nothing is spoken, its trigger writes no storage. What the person opens on
   purpose still works. One test per switch (each module is loaded as it ships into a small fake page), and one test for what
   stays. The reminder cards themselves (LowiN1 show) are pinned in tests/misty-pop.test.cjs. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const html = read('index.html');

/* a small fake page: records every timer, every element added to <body>, every storage write and every spoken line */
function page(o = {}) {
    const log = { intervals: [], timeouts: [], added: [], writes: [], spoken: [], listeners: {} };
    const store = new Map(Object.entries(o.local || {}));
    const el = tag => {
        const e = { tagName: String(tag).toUpperCase(), children: [], style: { setProperty() {}, getPropertyValue: () => '' }, dataset: {}, attrs: {}, className: '', hidden: false, isConnected: true,
            classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
            setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute: k => (k in e.attrs ? e.attrs[k] : null), removeAttribute(k) { delete e.attrs[k]; }, hasAttribute: k => k in e.attrs,
            appendChild(c) { e.children.push(c); return c; }, insertBefore(c) { e.children.push(c); return c; }, remove() {}, addEventListener() {}, removeEventListener() {},
            querySelector: () => null, querySelectorAll: () => [], closest: () => null, contains: () => false, focus() {}, click() {},
            getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }), getClientRects: () => [1], offsetWidth: 100, offsetHeight: 100 };
        return e;
    };
    const body = el('body'); body.appendChild = c => { log.added.push(c); return c; }; body.insertBefore = body.appendChild;
    const head = el('head');
    const on = (who) => (name, fn) => { (log.listeners[who + ':' + name] = log.listeners[who + ':' + name] || []).push(fn); };
    const D = { body, head, documentElement: Object.assign(el('html'), { lang: 'en', clientWidth: 390 }), readyState: 'complete', visibilityState: 'visible', hidden: false, currentScript: null,
        createElement: el, getElementById: id => (o.byId && o.byId[id]) || null, querySelector: s => (o.query ? o.query(s) : null), querySelectorAll: () => [],
        addEventListener: on('doc'), removeEventListener() {} };
    let now = o.now || Date.UTC(2026, 11, 24, 19, 0, 0);
    const FakeDate = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
    const W = { document: D, console, JSON, Math, Promise, Array, Object, String, Number, RegExp, Error, Map, Set, WeakMap, Date: FakeDate, parseInt, parseFloat, isNaN, encodeURIComponent,
        innerWidth: 390, innerHeight: 844, navigator: { userAgent: 'node', vibrate() {} }, location: { href: 'https://example.test/', search: '', hash: '' },
        localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem(k, v) { log.writes.push(k); store.set(k, String(v)); }, removeItem(k) { if (store.has(k)) { log.writes.push(k); store.delete(k); } } },
        sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        setInterval(fn, ms) { log.intervals.push({ fn, ms }); return log.intervals.length; }, clearInterval() {},
        setTimeout(fn, ms) { log.timeouts.push({ fn, ms: ms || 0 }); return log.timeouts.length; }, clearTimeout() {},
        requestAnimationFrame(fn) { log.timeouts.push({ fn, ms: 0 }); return 1; }, cancelAnimationFrame() {},
        matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
        addEventListener: on('win'), removeEventListener() {}, dispatchEvent() { return true; }, CustomEvent: function (t, i) { this.type = t; this.detail = i && i.detail; },
        LowiVoice: { speak(s) { log.spoken.push(s); } }, LowiSFX: { play(s) { log.spoken.push('sfx:' + s); } } };
    W.window = W; W.self = W; W.globalThis = W;
    Object.assign(W, o.globals || {});
    const ctx = vm.createContext(W);
    return { W, D, log, store, load: f => vm.runInContext(read(f), ctx, { filename: f }), tick: ms => { now += ms; }, ids: () => log.added.map(e => e.id || e.className) };
}
const everyMs = p => p.log.intervals.map(t => t.ms);

test('1. Day card: DAY_CARD_OFF is on, no check timer starts, tick() and the card draw nothing; the rhythm picker still opens', () => {
    const src = read('daily-ritual.js');
    assert.match(src, /\n    const DAY_CARD_OFF = true;\n/);
    const p = page({ globals: { LowiAuth: { signedIn: () => true } } });
    p.load('daily-ritual.js');
    const R = p.W.LowiRitual;
    assert.equal(R.DAY_CARD_OFF, true);
    assert.ok(!everyMs(p).includes(1200), 'the Day card check (every 1.2 s) is not started');
    assert.ok(!p.log.timeouts.some(t => t.ms === 3500), 'nor its first look after 3.5 s');
    const w0 = p.log.writes.length;
    for (let i = 0; i < 6; i++) R.tick();
    assert.deepEqual(p.ids(), [], 'nothing drawn');
    assert.equal(p.log.writes.length, w0, 'the day is not marked seen');
    assert.match(src, /if \(DAY_CARD_OFF \|\| dayOpen \|\| \$\('#drDay'\)\) return false;/, 'dayCard() itself refuses');
    /* on purpose: the goal chip on Home opens the rhythm picker */
    assert.equal(typeof R.openPicker, 'function'); assert.equal(typeof R.progress, 'function');
    assert.match(src, /else if \(a === 'chip'\) pickOpen\(\);/);
    R.openPicker();
    assert.deepEqual(p.ids(), ['drPick'], 'the picker opens when asked');
});

test('2. Evening catch-up: GREET_OFF is on, no greeting timer, greet() draws and says nothing; the catch-up opens on purpose', () => {
    const src = read('evening-catchup.js');
    assert.match(src, /\n    const GREET_OFF = true;\n/);
    const p = page();
    p.load('evening-catchup-core.js'); p.load('evening-catchup.js');
    const E = p.W.LowiEveningCatchup;
    assert.equal(E.GREET_OFF, true);
    assert.deepEqual(everyMs(p), [], 'no timer at all (the greeting check ran every 4 s)');
    E.greet();
    assert.deepEqual(p.ids(), [], 'no card');
    assert.deepEqual(p.log.spoken, [], 'not spoken');
    assert.deepEqual(p.log.writes, [], 'the day is not marked seen');
    assert.match(src, /function showGreet\(\) \{\n        if \(GREET_OFF\) return;/);
    assert.match(src, /if \(GREET_OFF \|\| busy\(\) \|\| !due\(\)\)/);
    /* on purpose: Settings "Catch up on today", My day, the day recap */
    assert.equal(typeof E.open, 'function');
    assert.ok((p.log.listeners['doc:click'] || []).length >= 1, 'data-ec-open still listens');
    assert.match(read('home-settings-sleep-v2.js'), /catchUp: \{ has: \(\) => !!\(root\.LowiEveningCatchup && fn\(root\.LowiEveningCatchup, 'open'\)\), run: \(\) => root\.LowiEveningCatchup\.open\(\{ from: 'settings' \}\) \}/);
    assert.match(read('misty-hub.js'), /W\.LowiEveningCatchup\.open\(\{ from: 'myday' \}\)/);
});

test('3. Review ask: ASK_OFF is on, no timer, show() and five minutes of app time draw and write nothing; Feedback opens the review page', async () => {
    const src = read('review-ask.js');
    assert.match(src, /\n  const ASK_OFF = true;\n/);
    assert.equal(require('../review-ask.js').ASK_OFF, true);
    /* a signed-in member with an unsent draft and "Later" four days ago: the old rules would ask, and remind daily */
    const now = Date.UTC(2026, 11, 24, 19, 0, 0);
    const p = page({ now, local: { 'lowi.review.v3': JSON.stringify({ shown: now - 5 * 864e5, later: now - 4 * 864e5 }), 'lowi.review.draft3': JSON.stringify({ stars: 5, body: 'Lovely' }) },
        globals: { LOWI_CLOUD: { live: () => true }, LOWI_CLOUD_X: { client: async () => { throw new Error('the server must not be asked'); } } },
        byId: { 'tab-home': { classList: { contains: () => true } } } });
    p.load('review-ask.js');
    const A = p.W.LowiReviewAsk;
    assert.equal(A.ASK_OFF, true);
    assert.deepEqual(everyMs(p), [], 'no timer (the ask check ran every 5 s)');
    const w0 = p.log.writes.length;
    A.show();
    await A._skip(10 * 60e3);
    assert.deepEqual(p.ids(), [], 'no card');
    assert.equal(p.log.writes.length, w0, 'no "shown" written');
    assert.equal(JSON.parse(p.store.get('lowi.review.draft3')).body, 'Lovely', 'the draft is kept');
    /* on purpose: Settings > Send feedback > Write a public review */
    assert.equal(typeof A.open, 'function');
    const fb = read('feedback.js');
    assert.match(fb, /data-fbk="review"/);
    assert.match(fb, /else if \(a === 'review'\) \{ if \(canReview\(\) && closeShell\(false\)\) \{ try \{ window\.LowiReviewAsk\.open\(\); \}/);
    const words = /const RVLINK = (\{[\s\S]*?\}) \};/.exec(fb); assert.ok(words, 'the button has its words');
    const RV = vm.runInNewContext('(' + words[1] + ' })');
    for (const l of ['en', 'de', 'es']) assert.ok(RV[l] && RV[l].b.length > 8 && RV[l].s.length > 20, 'words in ' + l);
    assert.match(read('home-settings-sleep-v2.js'), /feedback: \{ has: \(\) => !!\(root\.LowiFeedback && fn\(root\.LowiFeedback, 'open'\)\), run: \(\) => root\.LowiFeedback\.open\(\) \}/);
});

test('4. What\'s New: NEWS_OFF is on and tick() stops before the news part (the card is never started from there)', () => {
    assert.match(html, /\nconst NEWS_OFF = true;\n/);
    const i = html.indexOf('function tick(){ if (document.hidden) return; if (TOUR) { helpPlace(); return; }'), j = html.indexOf('/* b2-offer: once per news id */', i);
    assert.ok(i > 0 && j > i);
    const tick = html.slice(i, j), stop = tick.indexOf('if (NEWS_OFF) return;');
    assert.ok(stop > 0, 'the stop is in tick()');
    for (const call of ['LowiTutorial.news(u)', 'offerTour()', 'offerNews()', 'markTour(u.ids)']) assert.ok(tick.indexOf(call) > stop, call + ' comes after the stop');
    /* nothing else starts the card: these are the only callers */
    const calls = (s, re) => (s.match(re) || []).length;
    assert.equal(calls(html, /LowiTutorial\.news\(/g), 1, 'one caller of the tutorial\'s news card');
    assert.equal(calls(html.replace(/function offer(Tour|News)\(/g, ''), /offer(Tour|News)\(\)/g), 2, 'the older cards are called only from tick()');
    assert.match(html, /window\.LowiG1 = \{NEWS_OFF, /);
    /* the behaviour itself (nothing shown, nothing marked seen) runs in tests/update-news.test.cjs and tests/news-once.test.cjs */
});

test('5a. "Pick up the tour?": OFFER_OFF is on, a tour left halfway is left alone; a brand-new account still gets the tour once', () => {
    const src = read('tutorial-auto.js');
    assert.match(src, /\n    const OFFER_OFF = true;\n/);
    const KEY = 'lowispike.tutorial-auto.v1';
    const started = [];
    const mk = st => {
        const pad = { isConnected: true, getBoundingClientRect: () => ({ width: 100, height: 100 }) };
        const p = page({ local: { [KEY]: JSON.stringify(st) }, query: s => (s === '#whPad' ? pad : null), byId: { 'tab-home': { classList: { contains: () => true } } },
            globals: { LowiTutorial: { isOn: () => false, busyBy: () => '', start: o => { started.push(o); return true; } } } });
        p.load('tutorial-auto.js'); return p;
    };
    /* left halfway: no card, the one offer counts as not wanted */
    let p = mk({ s: 'running', step: 'scan' });
    assert.equal(p.W.LowiTutorialAuto.OFFER_OFF, true);
    p.W.LowiTutorialAuto.tick(); p.tick(3000); p.W.LowiTutorialAuto.tick(); p.tick(3000); p.W.LowiTutorialAuto.tick();
    assert.deepEqual(p.ids(), [], 'no "Pick up the tour?" card');
    assert.equal(JSON.parse(p.store.get(KEY)).s, 'declined');
    assert.deepEqual(started, []);
    assert.match(src, /function showOffer\(st\) \{\n        if \(OFFER_OFF\) return;/);
    /* KEPT (owner decision of 4 Nov 2026): the first-time tour starts by itself for a brand-new account */
    p = mk({ s: 'pending', at: 1 });
    assert.ok(everyMs(p).includes(1000), 'the first-tour check still runs');
    p.W.LowiTutorialAuto.tick(); p.tick(3000); p.W.LowiTutorialAuto.tick();
    assert.equal(started.length, 1); assert.equal(started[0].from, 'auto');
    assert.equal(JSON.parse(p.store.get(KEY)).s, 'running');
    assert.deepEqual(p.ids(), []);
});

test('5b. "Continue tutorial" pill: OFF is on, no timer or observer, nothing built, covers() is false; the tour\'s place is still kept', () => {
    const src = read('tutorial-resume.js');
    assert.match(src, /\n    const OFF = true;\n/);
    const KEY = 'lowi.tutorial.v1';
    let observed = 0;
    const p = page({ local: { [KEY]: JSON.stringify({ resume: { at: 'scan', i: 2, n: 9, next: 'cook', fin: false } }) },
        globals: { LowiTutorial: { isOn: () => false, busyBy: () => '', ids: () => ['a', 'scan', 'cook'], start() { throw new Error('must not start by itself'); } },
            MutationObserver: function () { this.observe = () => { observed++; }; } } });
    p.load('tutorial-resume.js');
    const R = p.W.LowiTutorialResume;
    assert.equal(R.OFF, true);
    assert.deepEqual(everyMs(p), [], 'no timer (the pill looked every 0.7 s and every 2 s)');
    assert.equal(observed, 0, 'no observer');
    assert.ok(!p.log.listeners['doc:visibilitychange']);
    R.tick(); R.tick();
    assert.deepEqual(p.ids(), [], 'no pill');
    assert.equal(R.visible(), false);
    assert.equal(R.covers(), false);
    assert.equal(R.active(JSON.parse(p.store.get(KEY))), true, 'the place is still known');
    /* the tutorial's events still keep the place, so Settings > Tutorial and a later switch-on find it */
    const on = p.log.listeners['win:lowi:tutorial']; assert.equal(on.length, 1);
    on[0]({ detail: { on: true, step: 'cook' } });
    assert.equal(JSON.parse(p.store.get(KEY)).resume.at, 'cook');
    assert.deepEqual(p.ids(), []);
});

test('6. Notification permission: PUSH_ASK_OFF is on, maybeAsk() shows and saves nothing (also when forced), the 20 s timer no longer calls it', () => {
    assert.match(html, /\nconst PUSH_ASK_OFF = true;\n/);
    const i = html.indexOf('function maybeAsk(opts){'), j = html.indexOf('/* ---------- the switch in the reminder settings ---------- */', i);
    assert.ok(i > 0 && j > i);
    const calls = [];
    const ctx = vm.createContext({ PUSH_ASK_OFF: true, calls, Date,
        N: () => ({ show: n => calls.push('show:' + n.id), tourSeen: () => true, appFree: () => true, cur: () => null, log: () => ({}) }),
        askable: () => true, save: o => calls.push('save:' + Object.keys(o)), w: k => k, enable: () => Promise.resolve('on'), st: () => ({}) });
    vm.runInContext(html.slice(i, j) + '\nglobalThis.r = [maybeAsk(), maybeAsk({force:true})];', ctx);
    assert.deepEqual([...ctx.r], [false, false]);
    assert.deepEqual(calls, [], 'no card and no "asked" written');
    /* the same code with the switch off does ask: the switch is what stops it */
    const ctx2 = vm.createContext(Object.assign({}, ctx, { PUSH_ASK_OFF: false, calls: [] }));
    ctx2.save = o => ctx2.calls.push('save:' + Object.keys(o)); ctx2.N = () => ({ show: n => ctx2.calls.push('show:' + n.id), tourSeen: () => true, appFree: () => true, cur: () => null, log: () => ({}) });
    vm.runInContext(html.slice(i, j) + '\nmaybeAsk();', ctx2);
    assert.deepEqual(ctx2.calls, ['save:asked', 'show:pushAsk']);
    assert.match(html, /setInterval\(\(\) => \{ if \(D\.hidden\) return; sync\(false\); if \(!PUSH_ASK_OFF\) maybeAsk\(\); \}, 20000\);/);
    /* on purpose: the On chip in the reminder settings asks for the permission */
    assert.match(html, /if \(k === "on"\) \{ a\.disabled = true; enable\(\)\.then\(repaint, repaint\); \}/);
});

test('7. Streak banner and fanfare: BANNERS_OFF is on, they draw and play nothing; the bonus is paid the same and shows as the small XP toast', () => {
    const src = read('xp-tap.js');
    assert.match(src, /\n    const BANNERS_OFF = true;\n/);
    const awards = [];
    const p = page({ globals: { award: (...a) => { awards.push(a); return a[0]; }, LowiVitalsBridge: { state: () => ({ logs: [], ledger: [] }) } } });
    p.load('xp-tap-core.js'); p.load('xp-tap.js');
    const X = p.W.LowiTapXP;
    assert.equal(X.BANNERS_OFF, true);
    X.banner('3 healthy in a row!', '+10 XP', true);
    X.fanfare('+50 XP', '7 days in a row!', 'Day streak badge unlocked');
    assert.deepEqual(p.ids(), [], 'no banner, no fanfare');
    assert.deepEqual(p.log.spoken, [], 'no sound');
    /* a streak of three just completed: same amount, source and event id as before, now with the small toast (not quiet) */
    p.W.LowiTapXPCore.comboDue = () => [{ n: 3, xp: 10, eventId: 'combo:2026-12-24:3', tier: 'pop' }];
    X.checkCombo();
    assert.equal(awards.length, 1);
    assert.deepEqual(awards[0].slice(0, 5), [10, 'Healthy streak \u00d73', null, 'combo', 'combo:2026-12-24:3']);
    assert.equal(awards[0][5].quiet, false, 'award() shows its own "+10 XP" toast');
    assert.deepEqual(p.ids(), []);
    /* the day-streak badge: its XP toast comes from award(); the fanfare on top is gone */
    const reward = p.log.listeners['win:lowi:reward'][0];
    const before = p.log.timeouts.length;
    reward({ detail: { entry: { amt: 50, label: '7-day streak badge', src: 'streak' } } });
    assert.ok(!p.log.timeouts.slice(before).some(t => t.ms === 900), 'no fanfare is queued');
    /* XP rules untouched */
    const core = read('xp-tap-core.js');
    assert.match(src, /W\.award\(m\.xp, label, null, 'combo', m\.eventId, /);
    assert.match(html, /if \(!\(arguments\[5\] && arguments\[5\]\.quiet\)\) toast\("\+" \+ amt \+ " XP · " \+ label\);/);
    assert.ok(/comboDue/.test(core));
});

test('what stays: the companion\'s own speech, arrivals another person caused, the first tour, XP and Saved toasts, gates and the deliberate ways in', () => {
    const ui = read('apple-ui.js'), sw = read('sw.js');
    const loaded = f => html.includes(f + '?v=') || ui.includes(f);
    /* the companion at Home (owner decision), arrivals from other people, the birthday moment, sign-in / account asks, the Home Screen question */
    for (const f of ['jelly-talk.js', 'redesign-p2.js', 'home-visit.js', 'stone-letters.js', 'birthday.js', 'chat-birthday.js', 'account-ask.js', 'install-guide.js', 'feedback.js', 'tutorial.js']) {
        assert.ok(fs.existsSync(path.join(ROOT, f)), f + ' exists'); assert.ok(loaded(f), f + ' is still loaded');
    }
    for (const f of ['jelly-talk.js', 'home-visit.js', 'stone-letters.js']) assert.ok(!/\n\s*const [A-Z_]*OFF = true;/.test(read(f)), f + ' has no off switch');
    /* the first-time tour and Settings > Tutorial */
    assert.equal(require('../tutorial-steps.js').OFF, false, 'the tour is on');
    assert.match(read('tutorial-auto.js'), /if \(what === 'start'\) \{ quietSince = 0; set\(Object\.assign\(\{\}, st, \{ s: 'running' \}\)\); if \(!\(t && t\.start && t\.start\(\{ from: 'auto' \}\)\)\) set\(st\); \}/);
    assert.match(read('tutorial.js'), /tutorial-auto\.js\?v=/);
    const settings = read('home-settings-sleep-v2.js');
    const ids = /const SETTINGS_IDS = \[([^\]]+)\]/.exec(settings)[1];
    for (const row of ['catchUp', 'notifications', 'tutorial', 'feedback']) assert.ok(ids.includes("'" + row + "'"), 'Settings row ' + row);
    /* XP and level-up toasts */
    assert.match(html, /toast\("\+" \+ amt \+ " XP · " \+ label\)/);
    assert.match(html, /if \(after > before\) setTimeout\(\(\) => toast\(/);
    /* the update loading is untouched */
    assert.match(html, /function showUpd\(\)\{ if \(!document\.body\) return;/);
    /* reminder cards: only a deliberate tap passes (tests/misty-pop.test.cjs) */
    assert.match(html, /function show\(n\)\{ if \(!n \|\| !n\.force\) return false;/);
    /* the switched-off modules are still shipped, so each comes back with one line */
    for (const f of ['daily-ritual.js', 'evening-catchup.js', 'review-ask.js', 'tutorial-auto.js', 'tutorial-resume.js', 'xp-tap.js']) assert.ok(sw.includes(f), f + ' is still cached');
});

test('each switch is written once, at the top of its module, with the owner\'s words and the way back', () => {
    const want = [['daily-ritual.js', 'DAY_CARD_OFF'], ['evening-catchup.js', 'GREET_OFF'], ['review-ask.js', 'ASK_OFF'], ['tutorial-auto.js', 'OFFER_OFF'], ['tutorial-resume.js', 'OFF'], ['xp-tap.js', 'BANNERS_OFF'], ['index.html', 'NEWS_OFF'], ['index.html', 'PUSH_ASK_OFF']];
    for (const [f, name] of want) {
        const s = read(f), re = new RegExp('const ' + name + ' = (true|false);', 'g'), m = s.match(re) || [];
        assert.deepEqual(m, ['const ' + name + ' = true;'], f + ' ' + name);
        const at = s.indexOf(m[0]), note = s.slice(Math.max(0, at - 900), at);
        assert.ok(/24 Dec 2026/.test(note) && /Remove all these random notifications and pop-ups/.test(note) && /Set to false to bring/.test(note), f + ': dated note with the way back');
        if (f !== 'index.html') assert.ok(at < s.indexOf("'use strict'") + 900 || at < 5200, f + ': at the top');
    }
});
