'use strict';
/* 20 Dec 2026, "their companions in your water" (friends-aquarium-core.js, friends-aquarium.js,
   supabase/tx/friends_aquarium_20261220.sql). The owner, 17 Dec 2026: friends further away, family further away but now and then up
   to the screen, a partner right next to me; a week without the app and their companion is dying. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const C = require('../friends-aquarium-core.js');
const N = require('../her-needs-core.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const UI = read('friends-aquarium.js'), SQL = read('supabase/tx/friends_aquarium_20261220.sql');
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const LOOK = '1.2.1.7fe0e0.ffd1e5.s.v.n.m.rs';
const row = (n, o) => Object.assign({ id: id(n), name: 'Lena', look: LOOK, lv: 4, days: 0, kin: false }, o || {});

test('closeness: three kinds, kept under a lowispike.* key (backed up with the account)', () => {
    assert.deepStrictEqual(C.KINDS, ['partner', 'family', 'friend']);
    assert.match(C.KEY, /^lowispike\./, 'account-sync-core.js syncs lowispike.* whole');
    let st = C.fresh();
    assert.strictEqual(C.relOf(st, id(1), false), 'friend', 'no choice: a friend');
    assert.strictEqual(C.relOf(st, id(1), true), 'family', 'no choice, joined family: family');
    st = C.setRel(st, id(1), 'family'); assert.strictEqual(C.relOf(st, id(1), false), 'family');
    st = C.setRel(st, id(1), 'friend'); assert.strictEqual(C.relOf(st, id(1), true), 'friend', 'the choice wins over the family tree');
    st = C.setRel(st, id(1), ''); assert.strictEqual(C.relOf(st, id(1), true), 'family', 'forgotten: the default again');
    assert.deepStrictEqual(C.setRel(st, 'not-an-id', 'partner').rel, {}, 'only account ids');
    assert.deepStrictEqual(C.setRel(st, id(1), 'enemy').rel, {}, 'only the three kinds');
});

test('at most one partner: a new partner takes the place, the old one is a friend again', () => {
    let st = C.setRel(C.fresh(), id(1), 'partner');
    st = C.setRel(st, id(2), 'partner');
    assert.strictEqual(st.rel[id(2)], 'partner'); assert.strictEqual(st.rel[id(1)], 'friend');
    assert.strictEqual(Object.values(st.rel).filter(k => k === 'partner').length, 1);
    /* a damaged or hand-edited store with two partners keeps one */
    const p = C.parse(JSON.stringify({ rel: { [id(1)]: 'partner', [id(2)]: 'partner', bad: 'family', [id(3)]: 'boss' } }));
    assert.strictEqual(Object.values(p.rel).filter(k => k === 'partner').length, 1);
    assert.deepStrictEqual(Object.keys(p.rel).length, 1);
    assert.strictEqual(C.parse('{{').visit, true, 'malformed: visiting stays on (the owner\'s default)');
    assert.strictEqual(C.parse({ visit: false }).visit, false);
    assert.strictEqual(C.parse(null).pend, false);
});

test('whom the server is asked about: the chosen ones first, then the people you follow, never yourself, at most 40', () => {
    const st = C.setRel(C.setRel(C.fresh(), id(9), 'family'), id(8), 'partner');
    const ask = C.askIds(st, [id(1), id(2), id(9), 'junk', id(7)], id(7));
    assert.deepStrictEqual(ask, [id(8), id(9), id(1), id(2)]);
    const many = []; for (let i = 1; i <= 80; i++) many.push(id(100 + i));
    assert.strictEqual(C.askIds(C.fresh(), many, id(7)).length, C.MAX_ASK);
});

test('a visitor: needs an id and a shared look (a hidden companion never visits); days are whole and capped at 30', () => {
    assert.strictEqual(C.visitor(row(1, { look: '' })), null);
    assert.strictEqual(C.visitor(row(1, { look: null })), null);
    assert.strictEqual(C.visitor({ id: 'x', look: LOOK }), null);
    const v = C.visitor(row(1, { days: 400.7, lv: 99, name: '  Lena <b>\n' }));
    assert.strictEqual(v.days, 30); assert.strictEqual(v.lv, 25); assert.strictEqual(v.name, 'Lena b');
    assert.strictEqual(C.visitor(row(1, { days: null })).days, null, 'unknown stays unknown');
    assert.strictEqual(C.visitor(row(1, { days: 6.9 })).days, 6);
    assert.strictEqual(C.visitor(row(1, { kin: 'yes' })).kin, false);
});

test('how they feel: her-needs thresholds (5 quiet, 7 neglected, 14 dying); unknown is fine; never dead', () => {
    assert.strictEqual(N.T.fade, C.FEEL.quiet); assert.strictEqual(N.T.dying, C.FEEL.neglected); assert.strictEqual(N.T.dead, C.FEEL.dying);
    const s = d => C.feel(d, N.T).state;
    assert.deepStrictEqual([null, 0, 4, 5, 6, 7, 13, 14, 30].map(s), ['fine', 'fine', 'fine', 'quiet', 'quiet', 'neglected', 'neglected', 'dying', 'dying']);
    assert.strictEqual(C.feel(8).state, 'neglected', 'the same numbers without her-needs-core');
    const f = [0, 5, 7, 14].map(d => C.feel(d));
    for (let i = 1; i < f.length; i++) { assert.ok(f[i].dim > f[i - 1].dim, 'dimmer'); assert.ok(f[i].slow > f[i - 1].slow, 'slower'); }
    assert.strictEqual(C.feel(14).still, true); assert.strictEqual(C.feel(7).still, false);
    assert.ok(!['dead'].includes(C.feel(999).state));
});

test('who is in the water: at most 6, the partner first, at most 3 family, then friends; blocked people never', () => {
    const list = []; for (let i = 1; i <= 12; i++) list.push(row(i, { name: 'P' + i, days: i }));
    let st = C.setRel(C.fresh(), id(5), 'partner');
    [6, 7, 8, 9].forEach(n => { st = C.setRel(st, id(n), 'family'); });
    const got = C.pick(list, st, 0, null);
    assert.strictEqual(got.length, C.MAX);
    assert.deepStrictEqual(got.map(v => v.rel), ['partner', 'family', 'family', 'family', 'friend', 'friend']);
    assert.strictEqual(got[0].id, id(5));
    assert.deepStrictEqual(got.slice(1, 4).map(v => v.id), [id(6), id(7), id(8)], 'the family seen most recently');
    /* the friends take turns by the day */
    const a = C.pick(list, st, 0, null).slice(4).map(v => v.id), b = C.pick(list, st, 1, null).slice(4).map(v => v.id);
    assert.notDeepStrictEqual(a, b);
    assert.deepStrictEqual(C.pick(list, st, 0, null), C.pick(list, st, 0, null), 'steady within a day');
    assert.ok(!C.pick(list, st, 0, x => x === id(5)).some(v => v.id === id(5)), 'hidden on this phone');
    /* joined family without a choice is family; duplicates and rows without a look drop */
    const kin = C.pick([row(1, { kin: true }), row(1), row(2, { look: '' })], C.fresh(), 0, null);
    assert.deepStrictEqual(kin.map(v => [v.id, v.rel]), [[id(1), 'family']]);
    assert.deepStrictEqual(C.pick([], C.fresh(), 0, null), []);
});

test('a small phone holds 4; a far one crossing your companion\'s head goes behind her and lets the touch through', () => {
    assert.strictEqual(C.maxFor(390, 844), 6); assert.strictEqual(C.maxFor(430, 932), 6); assert.strictEqual(C.maxFor(320, 568), 4); assert.strictEqual(C.maxFor(375, 667), 4);
    const list = []; for (let i = 1; i <= 12; i++) list.push(row(i, { name: 'P' + i, days: i }));
    let st = C.setRel(C.fresh(), id(5), 'partner'); [6, 7, 8].forEach(n => { st = C.setRel(st, id(n), 'family'); });
    assert.deepStrictEqual(C.pick(list, st, 0, null, 4).map(v => v.rel), ['partner', 'family', 'family', 'friend']);
    assert.strictEqual(C.pick(list, st, 0, null, 99).length, 6, 'never more than 6');
    const her = { x: 200, y: 300, r: 60 };
    assert.strictEqual(C.behind({ x: 200, y: 300 }, 23, her), 0.12, 'right behind her head: faint');
    assert.strictEqual(C.behind({ x: 200, y: 100 }, 23, her), 1, 'clear of her: in full view');
    assert.ok(C.behind({ x: 200, y: 225 }, 23, her) < 0.6 && C.behind({ x: 200, y: 225 }, 23, her) > 0.12, 'at her edge: on its way');
    assert.strictEqual(C.behind({ x: 1, y: 1 }, 23, null), 1);
    assert.match(UI, /s\.el\.style\.pointerEvents = back \? 'none' : ''/, 'a touch on her stays hers');
});

test('where they swim: friends far and small, family further back at the sides, the partner biggest', () => {
    const o = { vw: 390, vh: 844, top: 96, bar: 110, t: 3 };
    assert.ok(C.sizeOf('partner', 844) > C.sizeOf('family', 844) && C.sizeOf('family', 844) > C.sizeOf('friend', 844));
    const fr = [0, 1, 2].map(i => C.spot(Object.assign({ rel: 'friend', i, n: 3 }, o)));
    const fa = [0, 1].map(i => C.spot(Object.assign({ rel: 'family', i, n: 2 }, o)));
    fr.forEach(p => { assert.ok(p.y < 844 * 0.32, 'friends keep to the far band'); assert.ok(p.y - p.h / 2 >= 96 - 1, 'under the level ring'); assert.ok(p.op < fa[0].op, 'fainter than family'); });
    assert.ok(fr[0].x < fr[1].x && fr[1].x < fr[2].x, 'spread across');
    assert.ok(fa[0].x < 390 * 0.3 && fa[1].x > 390 * 0.7, 'family at the sides, your companion keeps the middle');
    fa.forEach(p => assert.ok(p.y > fr[0].y, 'family nearer than friends'));
    /* every spot stays on the screen and above the Home bar, on a small phone too, at every moment */
    for (const [vw, vh] of [[390, 844], [320, 568], [430, 932]]) for (let t = 0; t < 200; t += 1.7) for (const rel of ['friend', 'family']) for (let i = 0; i < 5; i++) for (const d of [0, 6, 9, 20]) {
        const p = C.spot({ rel, i, n: 5, t, vw, vh, top: 90, bar: 100, feel: C.feel(d), side: i % 2 ? 1 : -1 });
        assert.ok(p.x - p.h * 0.4 >= 0 && p.x + p.h * 0.4 <= vw, 'x in view ' + JSON.stringify([vw, vh, t, rel, i, d, p]));
        assert.ok(p.y + p.h * 0.5 <= vh - 100 + 1, 'above the bar ' + JSON.stringify([vw, vh, t, rel, i, d, p]));
        assert.ok(p.y > 0 && p.op >= 0.3 && p.op <= 1);
    }
});

test('family swims up to the glass now and then, one after the other; a weak one never does; friends never do', () => {
    const o = { rel: 'family', i: 0, n: 2, vw: 390, vh: 844, top: 96, bar: 110 };
    const at = t => C.spot(Object.assign({ t }, o));
    const peak = C.VISIT.first + C.VISIT.up + 1;
    assert.strictEqual(at(0).near, 0); assert.strictEqual(C.nearAt(peak, 0), 1);
    assert.ok(at(peak).h > at(0).h * 1.6, 'bigger at the glass'); assert.ok(at(peak).y > at(0).y, 'lower, nearer'); assert.ok(at(peak).op > at(0).op);
    assert.strictEqual(C.nearAt(peak, 1), 0, 'the second one waits its turn');
    assert.strictEqual(C.nearAt(peak + C.VISIT.gap, 1), 1);
    assert.strictEqual(C.nearAt(peak + C.VISIT.every, 0), 1, 'again and again');
    let up = 0; for (let t = 0; t < C.VISIT.every; t += 0.5) if (C.nearAt(t, 0) > 0) up++;
    assert.ok(up * 0.5 <= 11 && up * 0.5 >= 8, 'about ten seconds of every ' + C.VISIT.every);
    /* it comes up on the side that is free of your companion */
    assert.ok(C.spot(Object.assign({ t: peak, side: 1 }, o)).x > 195); assert.ok(C.spot(Object.assign({ t: peak, side: -1 }, o)).x < 195);
    for (const d of [7, 14]) assert.strictEqual(C.spot(Object.assign({ t: peak, feel: C.feel(d) }, o)).near, 0, 'too weak to swim up');
    assert.strictEqual(C.spot(Object.assign({}, o, { rel: 'friend', t: peak })).near, 0);
});

test('neglected: lower, drooping, dimmer; dying: on its side, still; reduced motion: everyone rests in place', () => {
    const o = { rel: 'friend', i: 1, n: 3, vw: 390, vh: 844, top: 96, bar: 110 };
    const fine = C.spot(Object.assign({ t: 0 }, o)), neg = C.spot(Object.assign({ t: 0, feel: C.feel(8) }, o)), dy = C.spot(Object.assign({ t: 0, feel: C.feel(20) }, o));
    assert.ok(neg.y > fine.y && neg.rot > 0 && neg.op < fine.op);
    assert.ok(dy.y > neg.y && dy.rot > 60 && dy.op < neg.op);
    assert.deepStrictEqual(C.spot(Object.assign({ t: 5, feel: C.feel(20) }, o)), C.spot(Object.assign({ t: 77, feel: C.feel(20) }, o)), 'a dying one does not move');
    for (const rel of ['friend', 'family']) assert.deepStrictEqual(C.spot(Object.assign({}, o, { rel, t: 5, calm: true })), C.spot(Object.assign({}, o, { rel, t: 19.5, calm: true })), 'calm: no drift, no visit');
    assert.notDeepStrictEqual(C.spot(Object.assign({ t: 5 }, o)), C.spot(Object.assign({ t: 19.5 }, o)));
});

test('the partner: right beside your companion, on the side with room, never on her face, never off the screen', () => {
    const base = { vw: 390, vh: 844, top: 96, bar: 110 };
    const mid = C.beside(Object.assign({ her: { x: 195, y: 400, r: 60 } }, base));
    assert.ok(Math.abs(mid.x - 195) >= 60 + mid.h * 0.8 * 0.5, 'clear of her head'); assert.ok(Math.abs(mid.x - 195) < 60 + mid.h * 1.2, 'but close');
    assert.ok(Math.abs(mid.y - 400) < 60, 'at her height');
    assert.strictEqual(C.beside(Object.assign({ her: { x: 90, y: 400, r: 60 } }, base)).side, 1, 'she is left: it is on her right');
    assert.strictEqual(C.beside(Object.assign({ her: { x: 300, y: 400, r: 60 } }, base)).side, -1);
    /* it keeps its side while there is room (no flutter as she swims) */
    assert.strictEqual(C.beside(Object.assign({ her: { x: 215, y: 400, r: 50 }, prev: 1 }, base)).side, 1);
    assert.strictEqual(C.beside(Object.assign({ her: { x: 340, y: 400, r: 50 }, prev: 1 }, base)).side, -1, 'no room left on that side: it crosses over');
    /* a big head on a narrow phone: no room beside it, so it keeps under her head, beside her arms */
    const tight = C.beside({ vw: 320, vh: 568, top: 90, bar: 100, her: { x: 160, y: 220, r: 110 } });
    assert.strictEqual(tight.th, Math.PI / 2); assert.ok(tight.y >= 220 + 110, 'under her head');
    for (const [vw, vh] of [[390, 844], [320, 568]]) for (let x = 0; x <= vw; x += 20) for (let y = 60; y <= vh; y += 40) for (const r of [40, 75, 120]) for (const d of [0, 8, 20]) {
        const p = C.beside({ vw, vh, top: 90, bar: 100, her: { x, y, r }, feel: C.feel(d) });
        assert.ok(p.x - p.h * 0.4 >= 0 && p.x + p.h * 0.4 <= vw && p.y + p.h / 2 <= vh - 100 + 1 && p.y - p.h / 2 >= 90 - p.h * 0.1, JSON.stringify([vw, vh, x, y, r, d, p]));
        /* her face stays free: beside her head or under it, unless she herself is down at the Home bar */
        if (d === 0 && y + r * 2 < vh - 100 - p.h) assert.ok(Math.hypot(p.x - x, p.y - y) >= r * 0.95, 'not on her head ' + JSON.stringify([vw, vh, x, y, r, p]));
    }
    assert.ok(C.beside(Object.assign({ her: null }, base)).x > 0, 'no body known: beside the middle');
    const weak = C.beside(Object.assign({ her: { x: 195, y: 400, r: 60 }, feel: C.feel(8) }, base)), dying = C.beside(Object.assign({ her: { x: 195, y: 400, r: 60 }, feel: C.feel(20) }, base));
    assert.ok(weak.y > mid.y && weak.rot > 0); assert.ok(dying.y > weak.y && dying.rot > 60, 'on the floor');
});

test('the partner changes sides round under her head, never across her face; and is pushed off her head if she darts into it', () => {
    const her = { x: 200, y: 400, r: 60 }, need = 110, b = { vw: 390, w: 80, top: 100, floor: 700 };
    /* from her right (0) to her left (PI): every step of the way is at least `need` from her middle and never above it */
    let th = 0; for (let i = 0; i < 200; i++) { th = C.swing(th, Math.PI, 0.05); const q = C.around(her, th, need, her.r, C.feel(0), b); assert.ok(q.y >= her.y - 1, 'never over her head'); assert.ok(Math.hypot(q.x - her.x, q.y - her.y) >= need - 1 || q.x <= b.w / 2 + 6 || q.x >= b.vw - b.w / 2 - 6); }
    assert.ok(Math.abs(th - Math.PI) < 0.01, 'it arrives');
    assert.strictEqual(C.swing(NaN, Math.PI, 0.1), Math.PI, 'first frame: where it belongs');
    const out = C.apart({ x: 210, y: 405 }, her, 96); assert.ok(Math.abs(Math.hypot(out.x - her.x, out.y - her.y) - 96) < 0.01);
    assert.deepStrictEqual(C.apart({ x: 400, y: 400 }, her, 96), { x: 400, y: 400 }, 'far enough: untouched');
    assert.deepStrictEqual(C.apart({ x: 200, y: 400 }, her, 96), { x: 200, y: 496 }, 'right on her: down, beside her arms');
});

test('the bubble finds a place off your companion: covered() measures what a box would hide', () => {
    assert.strictEqual(C.covered([0, 0, 100, 100], [[50, 50, 150, 150]]), 2500);
    assert.strictEqual(C.covered([0, 0, 100, 100], [[100, 0, 200, 100]]), 0);
    assert.strictEqual(C.covered([0, 0, 100, 100], [[10, 10, 20, 20], [200, 200, 300, 300]]), 100);
    assert.strictEqual(C.covered([0, 0, 10, 10], []), 0);
});

test('copy: EN, DE and ES for every line, short, warm, no guilt, no numbers in the lines', () => {
    for (const [k, r] of Object.entries(C.T)) { assert.strictEqual(r.length, 3, k); r.forEach(s => { assert.ok(s && s.length <= 150, k + ': ' + s); assert.ok(!/\u2014|\u2013/.test(s), 'no dashes: ' + s); }); }
    for (const k of ['partner', 'family', 'friend', 'hello']) C.T[k].forEach(s => assert.ok(s.length <= 12, 'a short label: ' + s));
    /* changed 20 Dec 2026 (aquarium-3d): the owner's Home showed "Very weak after two quiet weeks. A hello from you may help." and he
       called it out; the lines about how a visitor feels are gone, and no line anywhere says weak, neglected, guilt or death */
    for (const k of ['fine', 'quiet', 'neglected', 'dying']) assert.strictEqual(C.T[k], undefined, 'no line about how it feels: ' + k);
    assert.strictEqual(C.line, undefined);
    for (const r of Object.values(C.T)) r.forEach(s => assert.ok(!/weak|schwach|d\u00e9bil|neglect|not cared|versorgt|sin cuidados|your fault|you forgot|shame|schuld|culpa|died|dead|tot\b|muert/i.test(s), 'no guilt, no alarm, no death: ' + s));
    assert.strictEqual(C.t('who', 'en', { n: 'Lena' }), 'Lena\u2019s companion');
    assert.strictEqual(C.t('who', 'de', { n: 'Lena' }), 'Begleiter von Lena');
    assert.strictEqual(C.t('who', 'es', { n: 'Tom' }), 'Compa\u00f1ero de Tom');
    assert.strictEqual(C.t('hello', 'fr'), C.T.hello[0], 'another language: English');   /* changed 20 Dec 2026 (aquarium-3d): the feel lines these used are gone */
    /* the switch says what is shared */
    C.T.visitOn.forEach(s => assert.match(s, /look|Aussehen|aspecto/i)); C.T.visitOn.forEach(s => assert.match(s, /level|nivel/i)); C.T.visitOn.forEach(s => assert.match(s, /days|Tage|d\u00edas/i));
});

test('the page: pictures only (no live 3D body), hidden where Home is not plainly shown, a temporary bubble, no XP', () => {
    assert.match(UI, /P\.svg\(g, 'aqf'/, 'companion-portrait pictures');
    assert.ok(!/LowiCellJelly|THREE|WebGLRenderer|\.make\(/.test(UI), 'no 3D body of its own');
    for (const k of ['aq-holo', 'lr-on', 'lr-wait', 'g1-touring', 'hn-rite', 'rd-typing', 'jt-asking']) assert.ok(UI.includes("'" + k + "'"), 'hidden during ' + k);
    /* changed 20 Dec 2026, round 2 (aquarium-3d): the flat pictures are still hidden in all of these (homeUp() is only the plain Home);
       the real companions wait at the sides in the tour and fade at night */
    assert.doesNotMatch(UI, /if \(night\(\)\) return '';/, 'at night too (owner, 21 Dec 2026)'); assert.match(UI, /return tourOn\(\) \? 'aside' : 'up';/, 'not in the tour');
    assert.match(UI, /\.r2-ov:not\(\.off\)/, 'not under a sheet');
    assert.match(UI, /if \(!calm\) raf = W\.requestAnimationFrame\(frame\)/, 'reduced motion: one still frame, no loop');
    assert.match(UI, /if \(!layer \|\| layer\.hidden \|\| !sprites\.length\) return;/, 'no frames while hidden');
    /* changed 20 Dec 2026 (aquarium-3d): one quiet line, gone after 5 s (was a card for 8 s); only the people in your tree (pick() gets it) */
    assert.match(UI, /bubbleT = W\.setTimeout\(closeBubble, 5000\)/, 'the bubble leaves by itself');
    assert.match(UI, /server === 'yes' \? C\.pick\(rows, read\(\), day, hidden, three \? C\.max3d\([^;]*\) : C\.maxFor\(W\.innerWidth, vh\), tree\(\)\) : \[\]/, 'nothing until the server part answers');
    assert.ok(!/addXP|award|ledger|\.xp\s*\+=/.test(UI), 'no XP');
    assert.ok(!/setInterval\([^)]*, ?(\d{1,3})\)/.test(UI), 'no fast timer');
    assert.match(UI, /data-rda', 'skip'/, 'not a window: no Back step of its own');
    /* the names never sit on Home: the sprites carry them only as their spoken label */
    assert.match(UI, /el\.setAttribute\('aria-label', tr\('who', \{ n: v\.name \}\)/);
    assert.match(UI, /el\.innerHTML = art;/);
    assert.match(UI, /o\.share === false/, 'a hidden companion: the switch says it visits nobody'); assert.match(UI, /'visitHidden'/);
    assert.match(UI, /hidden\(uid\) && \(isFollowing\(uid\) \|\| known\[uid\]\)/, 'the closeness question only for people you are connected to');
});

test('loaded once, late (before cave-gifts), with the build id of its neighbours; cached by the service worker', () => {
    const html = read('index.html'), sw = read('sw.js');
    const m = html.match(/<script src="friends-aquarium-core\.js\?v=([\d-]+)"><\/script><script src="friends-aquarium\.js\?v=([\d-]+)"><\/script>\n<link rel="stylesheet" href="share-in\.css\?v=([\d-]+)">/);
    assert.ok(m, 'its own line, right before the share-in line (the lines after it are pinned by their own tests)'); assert.strictEqual(m[1], m[2]); assert.strictEqual(m[2], m[3]);
    assert.strictEqual(html.split('friends-aquarium.js').length, 2);
    assert.ok(html.indexOf('follow-meals.js') < html.indexOf('friends-aquarium-core.js') && html.indexOf('her-needs-core.js') < html.indexOf('friends-aquarium-core.js'));
    assert.match(sw, /STATIC\.push\("friends-aquarium-core\.js", "friends-aquarium\.js"\);/);
});

test('server: functions only, security definer, nothing for strangers, hidden or switched-off companions; coarse days', () => {
    assert.match(SQL, /create table if not exists public\.aquarium_prefs/);
    assert.match(SQL, /alter table public\.aquarium_prefs enable row level security;/);
    assert.match(SQL, /revoke all on public\.aquarium_prefs from public, anon, authenticated;/);
    assert.ok(!/create policy/i.test(SQL), 'no table policy opened');
    assert.ok(!/grant (select|insert|update|delete|all)[^;]* on public\.aquarium_prefs/i.test(SQL), 'no direct table access');
    const fns = SQL.match(/create or replace function public\.aquarium_\w+\([^)]*\)[\s\S]*?\$\$;/g) || [];
    assert.strictEqual(fns.length, 3);
    fns.forEach(f => { assert.match(f, /security definer set search_path = ''/); assert.match(f, /if me is null then raise exception/); });
    for (const sig of ['aquarium_me()', 'aquarium_visit_set(boolean)', 'aquarium_visitors(uuid[])']) {
        assert.ok(SQL.includes('revoke all on function public.' + sig + ' from public, anon;'), sig);
        assert.ok(SQL.includes('grant execute on function public.' + sig + ' to authenticated;'), sig);
    }
    const v = fns.find(f => /aquarium_visitors/.test(f));
    assert.match(v, /m\.follower = me and m\.followee = p\.id/, 'only people I follow');
    assert.match(v, /l\.status = ''joined''/, 'or family I joined trees with');
    assert.match(v, /p\.look is not null/, 'a hidden companion never visits');
    assert.match(v, /a\.user_id = p\.id and not a\.visit/, 'switched off: never');
    assert.match(v, /b\.user_id = p\.id and b\.banned = me/, 'someone who blocked me: never');
    assert.match(v, /not coalesce\(p\.bot, false\) and not coalesce\(p\.test, false\)/);
    assert.match(v, /least\(30, greatest\(0, floor\(extract\(epoch from \(now\(\) - s\.seen\)\) \/ 86400\)\)\)::integer/, 'whole days, at most 30');
    assert.match(v, /limit 24;/);
    assert.ok(!/health|cycle|weight|glucose/i.test(SQL.replace(/--.*$/gm, '')), 'no health data');
    assert.ok(!/timestamptz\)|returns table \([^)]*seen/i.test(v.split('language')[0]), 'no exact time leaves the function');
});

test('the water is not remembered as empty while the drawing modules are still loading', () => {
    const js = read('friends-aquarium.js');
    const b = js.slice(js.indexOf('function build()'), js.indexOf('function herBox()'));
    const wait = b.indexOf('if (!(W.LowiPortrait && W.LowiPortrait.svg && W.LowiCompanionCore && W.LowiCompanionCore.decode)) return;');
    assert.ok(wait > 0, 'build waits for the picture modules');
    assert.ok(wait < b.indexOf('shownKey = key'), 'and it waits before it notes who is shown');
    assert.match(js, /W\.setInterval\(\(\) => \{ if \(!D\.hidden\) \{ paintSoon\(\);/, 'and it looks again by itself');
});
