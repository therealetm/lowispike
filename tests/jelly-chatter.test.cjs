/* jelly-talk.js, her rhythm (10 Dec 2026, Emmanuel: "the bubbles when the companion is actually saying something, it takes too long
   for them to appear ... when I'm not clicking on it or making it move, when it's just still, it's just yapping ... naturally, in a
   rhythm of 2 seconds with some breaks here and there"). The pure rhythm is measured, and the real module runs here on a small
   stand-in page with a clock we move by hand. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const T = require('../jelly-talk.js'); const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ten minutes of her alone, from the pure helpers: when each line starts (ms) */
function alone(seed, o) {
    o = o || {}; const rnd = rng(seed), starts = []; let t = 0, run = 0;
    while (t < (o.ms || 600000)) {
        if (run <= 0) run = T.runLen(rnd, o.still);
        const l = T.line({ skill: o.skill || 0, words: o.words || [], lang: o.lang || 'en', rnd });
        starts.push(t); run--; t += T.readMs(l.text) + T.pause(run, t / 1000, rnd, o.still);
    }
    return starts;
}
const gaps = a => a.slice(1).map((x, i) => x - a[i]);

test('inside a run her next line starts about two seconds after the last one began', () => {
    for (const seed of [3, 7, 19, 101]) {
        const g = gaps(alone(seed)).filter(x => x < 4500).sort((a, b) => a - b), med = g[g.length >> 1];
        assert.ok(g.length > 20, 'she chatters: ' + g.length);
        assert.ok(med >= 1700 && med <= 2300, 'the middle beat is about 2 s: ' + med);
        assert.ok(g[0] >= 1500 && g[g.length - 1] <= 2600, 'no beat rushed or dragged: ' + g[0] + ' ' + g[g.length - 1]);
    }
    /* a long sentence takes longer to read, so its beat is longer, but never more than a little over four seconds */
    const g = gaps(alone(5, { skill: 3, words: [{ w: 'a very long word to read' }] })).filter(x => x < 4500);
    assert.ok(Math.max(...g) <= 4200 && Math.min(...g) >= 1500);
});
test('she takes breaths: runs of 2 to 5 lines, then 5 seconds or more, now and then a long one', () => {
    for (const seed of [2, 11, 47]) {
        const st = alone(seed, { ms: 120000 }), g = gaps(st); let run = 1; const runs = [];
        g.forEach(x => { if (x < 4500) run++; else { runs.push(run); run = 1; } });
        assert.ok(runs.length >= 4, 'several runs in two minutes');
        for (const r of runs) assert.ok(r >= 2 && r <= 5, 'a run has 2 to 5 lines: ' + r);
        for (const x of g.filter(x => x >= 4500)) assert.ok(x >= 5000 + 1300, 'a breath is at least 5 s after the bubble went: ' + x);
    }
    const r = rng(9); let long = 0, n = 400; for (let i = 0; i < n; i++) if (T.pause(0, 0, r) > T.R.REST[1] * 1000) long++;
    assert.ok(long > n * 0.1 && long < n * 0.32, 'about one breath in five is a long one: ' + long);
    for (let i = 0; i < 50; i++) { const p = T.pause(2, 0, r); assert.ok(p >= 350 && p <= 900, 'between two lines of a run the bubble is away for a moment: ' + p); }
});
test('the longer she is left alone the calmer she gets; a touch makes her lively again', () => {
    assert.strictEqual(T.calm(0), 1); assert.strictEqual(T.calm(-5), 1); assert.strictEqual(T.calm(1e6), T.R.CALM_MAX);
    assert.ok(T.calm(300) > T.calm(60) && T.calm(60) > 1);
    for (const seed of [4, 13]) {
        const st = alone(seed), first = st.filter(x => x < 120000).length, last = st.filter(x => x >= 480000).length;
        assert.ok(first >= 12, 'lively at first: ' + first); assert.ok(last < first * 0.7, 'calmer after eight minutes: ' + first + ' -> ' + last);
        assert.ok(last >= 2, 'but she never falls silent: ' + last);
    }
});
test('a line stays as long as it takes to read it: 1.3 to 3.2 seconds', () => {
    assert.strictEqual(T.readMs('Mi lu?'), T.R.READ[0]); assert.strictEqual(T.readMs('x'.repeat(200)), T.R.READ[1]);
    assert.ok(T.readMs('You taught me water. Thank you!') > T.readMs('I like water!'));
    assert.ok(T.readMs('') === T.R.READ[0] && T.readMs(null) === T.R.READ[0]);
});
test('with reduced motion she says single lines with longer breaths', () => {
    assert.strictEqual(T.runLen(rng(3), true), 1);
    const g = gaps(alone(8, { still: true, ms: 300000 }));
    assert.ok(g.length >= 5 && Math.min(...g) >= 10000, 'never two bubbles in a row: ' + Math.min(...g));
});
test('grown she has plenty to say, in three languages, and none of her last four lines again', () => {
    for (const l of ['en', 'de', 'es']) {
        assert.ok(T.SAY[l].idle.length >= 16 && new Set(T.SAY[l].idle).size === T.SAY[l].idle.length, l);
        assert.strictEqual(T.SAY[l].idle.length, T.SAY.en.idle.length, 'the same thoughts in every language');
        for (const t of T.SAY[l].idle) assert.ok(Array.from(t).length <= 32 && !/\{w\}/.test(t), t);
        for (const words of [[], [{ w: 'water' }]]) for (const sk of [2, 3]) {
            const r = rng(21), recent = [], seen = new Set();
            for (let i = 0; i < 80; i++) {
                const x = T.line({ skill: sk, words, lang: l, rnd: r, recent: recent.slice() }).text;
                assert.ok(recent.indexOf(x) < 0, 'said again too soon: ' + x); seen.add(x); recent.push(x); if (recent.length > T.K.RECENT) recent.shift();
            }
            assert.ok(seen.size >= 14, l + ' ' + sk + ' ' + seen.size);
        }
    }
    /* small she still speaks alien: nothing of this reaches Puffcell */
    for (let i = 0; i < 30; i++) assert.match(T.line({ skill: 0, words: [], rnd: rng(i + 1) }).text, /^[A-Z][a-z]+ [a-z]+[?!]$/);
});

/* ---------- the real module on a stand-in page ---------- */
function page(o) {
    o = o || {}; let clock = 0, rafs = [], timers = [], ticks = [], seed = o.seed || 5; const lis = {}, store = {};
    const rnd = rng(seed);
    const el = tag => { const e = { tag, children: [], style: {}, _c: new Set(), _l: {}, hidden: false, isConnected: true, offsetWidth: 120, offsetHeight: 44, _t: '',
        classList: { add: c => e._c.add(c), remove: c => e._c.delete(c), contains: c => e._c.has(c), toggle: (c, on) => { if (on) e._c.add(c); else e._c.delete(c); } },
        addEventListener: (t, f) => { (e._l[t] = e._l[t] || []).push(f); }, setAttribute() { }, appendChild: c => { e.children.push(c); return c; }, remove() { e.isConnected = false; },
        querySelector: () => null, focus() { } };
        Object.defineProperty(e, 'textContent', { get: () => e._t, set: v => { e._t = String(v); e.children = []; } }); return e; };
    const home = { on: true, holo: false, out: false, mode: 'rest', form: o.form || 0 };
    const doc = { hidden: false, documentElement: el('html'), head: el('head'), body: el('body'), _ids: {},
        getElementById: id => doc._ids[id] || null, createElement: el, querySelector: () => null,
        addEventListener: (t, f) => { (lis[t] = lis[t] || []).push(f); } };
    const at = { x: 195, y: 420, h: 120 };
    const win = { document: doc, LowiJellyHome: { state: () => Object.assign({}, home), px: () => Object.assign({}, at), cheer() { } },
        addEventListener() { }, matchMedia: () => ({ matches: !!o.still }) };
    const ctx = vm.createContext({ window: win, document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
        performance: { now: () => clock }, requestAnimationFrame: f => { rafs.push(f); return rafs.length; }, cancelAnimationFrame() { rafs = []; },
        setInterval: (f, ms) => { ticks.push({ f, ms, at: ms }); }, setTimeout: (f, ms) => { const t = { f, at: clock + (ms || 0) }; timers.push(t); return t; }, clearTimeout: t => { timers = timers.filter(x => x !== t); }, innerWidth: 390, innerHeight: 844, console });
    vm.runInContext('Math.random = __r;', Object.assign(ctx, { __r: rnd }));
    vm.runInContext(read('jelly-talk.js'), ctx);
    const talk = win.LowiJellyTalk, lines = []; let count = 0;
    const bubble = () => doc.body.children.find(c => c.tag === 'button');
    function step(ms) {
        for (let t = 0; t < ms; t += 50) {
            clock += 50;
            const due = timers.filter(x => x.at <= clock); timers = timers.filter(x => x.at > clock); due.forEach(x => x.f());
            const r = rafs; rafs = []; r.forEach(f => f());
            ticks.forEach(k => { if (clock >= k.at) { k.at += k.ms; k.f(); } });
            const c = talk.state().count; if (c !== count) { count = c; const b = bubble(); lines.push({ t: clock, text: b._t, hint: b.children.some(x => x.tag === 'small') }); }
        }
    }
    const fire = (t, target) => (lis[t] || []).forEach(f => f({ target: target || { closest: () => null } }));
    const global = (k, v) => { win[k] = v; ctx[k] = v; }; /* in a browser a property of window is a global too */
    return { step, fire, home, doc, win, global, talk, lines, bubble, store, at, now: () => clock };
}
test('left alone at Home she starts after a few seconds and keeps a beat of about two seconds', () => {
    const p = page({ seed: 5 }); p.step(60000);
    assert.ok(p.lines.length >= 8, 'a minute alone: ' + p.lines.length + ' lines');
    assert.ok(p.lines[0].t >= 2200 && p.lines[0].t <= 4700, 'her first line comes after 2 to 4 seconds of stillness: ' + p.lines[0].t);
    const g = gaps(p.lines.map(l => l.t)), beat = g.filter(x => x < 5200);
    assert.ok(beat.length >= 4 && Math.min(...beat) >= 1500 && Math.max(...beat) <= 3800, 'beats: ' + beat.join(' '));
    assert.ok(g.some(x => x >= 6000), 'with a breath here and there');
    assert.ok(p.talk.state().count === p.lines.length && !('CAP' in p.talk.K), 'no cap on a visit any more');
});
/* Until 10 Dec 2026 (later) the line read "Tap to teach a word" and went away after three words taught (lowi.jelly.taught). The
   owner asked for talking ("conversation with her makes her do things in the world"), so the one field is "Say something" now:
   the line reads "Tap to talk" and goes away after your first three lines to her (lowi.jelly.said). The old count is not read. */
test('only the first line of a run carries "Tap to talk"; after you have said three things to her, none does', () => {
    const p = page({ seed: 9 }); p.step(40000);
    const g = gaps(p.lines.map(l => l.t));
    assert.ok(p.lines[0].hint, 'the first line of the first run shows how to talk to her');
    p.lines.forEach((l, i) => { if (i > 0 && g[i - 1] < 4500) assert.ok(!l.hint, 'inside a run the bubble is only her line'); });
    const q = page({ seed: 9 }); q.store['lowi.jelly.said'] = '3'; q.step(40000);
    assert.ok(q.lines.length >= 4 && q.lines.every(l => !l.hint));
    const old = page({ seed: 9 }); old.store['lowi.jelly.taught'] = '3'; old.step(20000);
    assert.ok(old.lines[0].hint, 'someone who only taught words before still learns that she can be talked to');
    assert.strictEqual(T.TX.tap.en, 'Tap to talk'); assert.strictEqual(T.TX.tap.de, 'Tippen zum Reden'); assert.strictEqual(T.TX.tap.es, 'Toca para hablar');
});
test('you say something: your line shows as text, she keeps one new word, answers, and the count of your first lines goes up', () => {
    const p = page({ seed: 4, form: 3 }); p.step(1000);
    assert.strictEqual(p.talk.sayTo('   '), false, 'nothing said: nothing happens');
    assert.strictEqual(p.talk.sayTo('do you like <b>bananas</b>?'), true);
    const you = p.doc.body.children.find(c => c.tag === 'div');
    assert.ok(you && you._t === 'do you like b bananas /b ?', 'your line, as text, without markup characters: ' + (you && you._t));
    assert.deepStrictEqual(JSON.parse(p.store['lowi.jelly.words']).map(x => x.w), ['bananas']); assert.strictEqual(p.store['lowi.jelly.said'], '1');
    p.step(1500); assert.match(p.bubble()._t, /bananas/i, 'no world of things on this page: she answers all the same');
    assert.ok(!p.bubble().children.some(x => x.tag === 'small'), 'her answer carries no hint');
    const h = p.talk.state().heard; assert.strictEqual(h.act, ''); assert.strictEqual(h.word, 'bananas'); assert.strictEqual(h.acted, false);
    /* with her world of things she is asked to do it, with her answer */
    const q = page({ seed: 4, form: 3 }); const asked = []; q.global('LowiJellyThings', { act: (name, o) => { asked.push([name, o.line]); return true; } }); q.step(1000);
    q.talk.sayTo('come here'); q.talk.sayTo('xyzzy plugh');
    assert.strictEqual(asked[0][0], 'come'); assert.ok(T.ANSWER.en.come.includes(asked[0][1]), asked[0][1]);
    assert.strictEqual(asked[1][0], 'listen', 'what she does not understand she listens to'); assert.strictEqual(q.store['lowi.jelly.said'], '2');
    const before = q.lines.length; q.step(6000); assert.strictEqual(q.lines.length, before, 'her own chatter waits while she answers and does it');
});
test('a finger already on its way to her bubble still gets it for a moment after it has faded, not the water behind it', () => {
    const p = page({ seed: 5 }); p.step(3000); let b = null, late = false;
    for (let i = 0; i < 600 && !late; i++) { p.step(50); b = p.bubble(); late = !!b && !b._c.has('on') && b._c.has('jt-late'); }
    assert.ok(late, 'faded, but a tap where it was still opens the field'); assert.strictEqual(b.hidden, false);
    const src = read('jelly-talk.js');
    assert.match(src, /#jtBubble\.jt-late\{pointer-events:auto\}/); assert.ok(T.K.LATE_MS >= 500 && T.K.LATE_MS <= 900);
    assert.match(src, /if \(!p \|\| !free\(true\)\) \{ hide\(true\); return; \}/, 'she left Home or the ride has her: gone at once');
    assert.match(src, /css\(\); hide\(true\);/, 'the field opened: gone at once');
    const q = page({ seed: 5 }); q.step(3000); for (let i = 0; i < 600; i++) { q.step(50); const x = q.bubble(); if (x && x._c.has('on')) break; }
    q.home.holo = true; q.step(250); assert.ok(!q.bubble()._c.has('jt-late'), 'the menu came: no late moment');
});
test('a touch stops her chatter; she starts again when it is still', () => {
    const p = page({ seed: 12 }); p.step(20000); const before = p.lines.length; assert.ok(before >= 2);
    p.fire('pointerdown'); p.step(12000);
    assert.strictEqual(p.lines.length, before, 'a finger on the screen: she is quiet');
    p.fire('pointerup'); const t0 = p.now(); p.step(6000);
    assert.ok(p.lines.length > before, 'still again: she talks');
    assert.ok(p.lines[before].t - t0 >= 2200, 'but only after 2 seconds of stillness: ' + (p.lines[before].t - t0));
    assert.ok(p.talk.state().alone <= 6, 'and she is lively again');
    /* a touch on her bubble is not "making her move": it keeps the bubble for the tap */
    const q = page({ seed: 12 }); q.step(20000); const n = q.lines.length;
    q.fire('pointerdown', { closest: s => (/jtBubble/.test(s) ? {} : null) }); q.step(100);
    assert.strictEqual(q.talk.state().alone > 6, true, 'a tap on the bubble does not reset her rhythm'); assert.ok(n >= 2);
});
test('she is quiet in the menu, asleep, pulled, in the ride, in the tour and with the page hidden, and her bubble goes at once', () => {
    for (const how of ['holo', 'sleep', 'ride', 'hidden', 'pull', 'tour']) {
        const p = page({ seed: 15 }); p.step(15000); const n = p.lines.length; assert.ok(n >= 1, how);
        if (how === 'holo') p.home.holo = true; else if (how === 'sleep') p.home.mode = 'sleep'; else if (how === 'pull') p.home.mode = 'pull';
        else if (how === 'ride') p.doc.documentElement.classList.add('lr-on'); else if (how === 'hidden') p.doc.hidden = true;
        else p.global('LowiTutorial', { isOn: () => true });
        p.step(400); assert.ok(!p.talk.state().showing, how + ': the bubble is gone');
        p.step(30000); assert.strictEqual(p.lines.length, n, how + ': not one line');
        if (how === 'holo') p.home.holo = false; else if (how === 'ride') p.doc.documentElement.classList.remove('lr-on'); else if (how === 'hidden') p.doc.hidden = false;
        else if (how === 'tour') p.global('LowiTutorial', null); else p.home.mode = 'rest';
        const t0 = p.now(); p.step(6000); assert.ok(p.lines.length > n, how + ': free again, she talks');
        assert.ok(p.lines[n].t - t0 >= 2000, how + ': after a moment of stillness, not at once (' + (p.lines[n].t - t0) + ')');
    }
});
test('her bubble never sits on her: above her, or under her when she swims at the top of the screen', () => {
    const p = page({ seed: 23 }); p.step(7000); assert.ok(p.talk.state().showing || p.lines.length >= 1);
    while (!p.talk.state().showing) p.step(100);
    p.step(100); const b = p.bubble(), top = parseFloat(b.style.top);
    assert.ok(!b.classList.contains('jt-below') && top <= p.at.y - p.at.h / 2 - 14 + 0.5, 'in the middle of the screen: its foot ends above her head (' + top + ')');
    p.at.y = 70; while (!p.talk.state().showing) p.step(100);
    p.step(100); const t2 = parseFloat(b.style.top);
    assert.ok(b.classList.contains('jt-below'), 'at the top there is no room above her: it goes under her');
    assert.ok(t2 - b.offsetHeight >= p.at.y + p.at.h / 2 + 14 - 0.5, 'its top edge starts below her (' + t2 + ')');
    /* until 9 Dec 2026 (later) this pinned a square tail (top:-7px). The owner: "the bubbles ... doesn't really fit the world ... a
       cellular jelly bubble world": the tail is two small bubbles that lead to her now (tests/jelly-talk-top.test.cjs) */
    assert.match(read('jelly-talk.js'), /#jtBubble\.jt-below::after\{bottom:auto;top:-17px\}#jtBubble\.jt-below::before\{bottom:auto;top:-28px\}/, 'and its small bubbles lead up to her');
});
test('she talks while she rests or wanders, not while she eats', () => {
    const p = page({ seed: 17 }); p.home.mode = 'eat'; p.step(20000); assert.strictEqual(p.lines.length, 0);
    p.home.mode = 'wander'; p.step(8000); assert.ok(p.lines.length >= 1);
});
test('with reduced motion on the phone: one line, a long breath, one line', () => {
    const p = page({ seed: 6, still: true }); p.step(180000);
    const g = gaps(p.lines.map(l => l.t));
    assert.ok(p.lines.length >= 3 && Math.min(...g) >= 10000, p.lines.length + ' lines, closest ' + Math.min(...g));
});
test('the rule is written down where agents and people read it', () => {
    const agents = read('AGENTS.md'), dec = read('DECISIONS.md'), map = read('SCREEN_MAP.md');
    assert.match(agents, /left alone[^\n]*about two seconds/i);
    assert.ok(!/a few times a visit, never on navigation/.test(agents), 'the old "a few times a visit" rule is gone from AGENTS.md');
    assert.match(dec, /## 10 Dec 2026: left alone she chatters/);
    assert.match(map, /chatters/);
    assert.match(read('TESTING.md'), /jelly-chatter\.test\.cjs/);
});
