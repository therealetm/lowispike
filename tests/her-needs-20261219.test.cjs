/* 19 Dec 2026: her needs, her death and the next one (her-needs-core.js, her-needs.js; DECISIONS.md "Her needs"). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../her-needs-core.js');
const T = require('../herb-tamagotchi-core.js');
const J = require('../cell-jelly-3d.js');
const K = require('../companion-core.js');

const D = C.DAY, NOW = new Date(2026, 11, 19, 12, 0, 0).getTime(), BASE = NOW - 90 * D;
const photo = ago => ({ id: 'p' + ago, eventId: 'meal:p' + ago, ts: NOW - ago * D, photo: 'local', via: 'photo' });
const typed = ago => ({ id: 't' + ago, eventId: 'meal:t' + ago, ts: NOW - ago * D, photo: '', via: 'text' });
const move = ago => ({ ts: NOW - ago * D, amt: 10, label: 'Move session · 5 min', src: 'move:session', eventId: 'move:' + ago });
const kit = ago => ({ id: 'k' + ago, n: 'Lentils', at: NOW - ago * D });
const rd = (o, level, extra) => C.read(Object.assign({ last: C.last(o), now: NOW, base: BASE, level: level == null ? 5 : level }, extra || {}));

test('fed: a food picture; fine under 2 days, hungry from 2, starving from 4', () => {
    assert.deepEqual(C.T.fed, [2, 4]);
    assert.equal(rd({ logs: [photo(0.5)] }).fed.name, 'fine');
    assert.equal(rd({ logs: [photo(1.9)] }).fed.name, 'fine');
    assert.equal(rd({ logs: [photo(2)] }).fed.name, 'hungry');
    assert.equal(rd({ logs: [photo(3.9)] }).fed.name, 'hungry');
    assert.equal(rd({ logs: [photo(4)] }).fed.name, 'starving');
    /* a meal typed without a picture is care, but it does not feed her */
    const r = rd({ logs: [photo(5), typed(0.2)] });
    assert.equal(r.fed.name, 'starving'); assert.equal(r.days, 0); assert.equal(r.life, 'ok');
});

test('well: movement; fine under 4 days, unwell from 4, sick from 7', () => {
    assert.deepEqual(C.T.well, [4, 7]);
    assert.equal(rd({ ledger: [move(3.9)] }).well.name, 'fine');
    assert.equal(rd({ ledger: [move(4)] }).well.name, 'unwell');
    assert.equal(rd({ ledger: [move(7)] }).well.name, 'sick');
    for (const src of ['move:session', 'move:meal', 'move:steps', 'move:est']) assert.equal(C.ledgerKinds({ amt: 5, src, ts: 1 }).well, true, src);
    assert.ok(!C.ledgerKinds({ amt: 15, src: 'meal:spirit', label: 'Meal logged', ts: 1 }).well);
    assert.ok(!C.ledgerKinds({ amt: 10, src: 'water', label: 'Water', ts: 1 }).well);
});

/* 1 Jan 2027: the fridge left the app, so an empty kitchen is no need any more (was: weak from 10, very weak from 14 days) */
test('an empty kitchen never makes her weak; what was put away still counts as care', () => {
    assert.deepEqual(C.KINDS, ['fed', 'well']);
    assert.equal(rd({ kitchen: [kit(9.9)] }).strong.name, 'fine');
    assert.equal(rd({ kitchen: [kit(10)] }).strong.name, 'fine');
    assert.equal(rd({ kitchen: [kit(14)], logs: [typed(1)] }).strong.name, 'fine');
    assert.equal(rd({ kitchen: [NOW - 2 * D] }).strong.name, 'fine', 'a plain time counts too (groceries added)');
});

test('one real action of that kind sets the need back to fine', () => {
    const before = rd({ logs: [photo(5)], ledger: [move(8)], kitchen: [kit(15)] });
    assert.deepEqual([before.fed.lv, before.well.lv, before.strong.lv], [2, 2, 0]);
    assert.equal(rd({ logs: [photo(5), photo(0)], ledger: [move(8)], kitchen: [kit(15)] }).fed.lv, 0);
    assert.equal(rd({ logs: [photo(5)], ledger: [move(8), move(0)], kitchen: [kit(15)] }).well.lv, 0);
    assert.equal(rd({ logs: [photo(5)], ledger: [move(8)], kitchen: [kit(15), kit(0)] }).strong.lv, 0);
    /* a meal entered for an earlier day still feeds her today: this phone saw it happen now */
    assert.equal(rd({ logs: [photo(5)], seen: { fed: NOW - 1000 } }).fed.lv, 0);
});

test('it shows in her body, and worse needs show more', () => {
    const fine = rd({ logs: [photo(0)], ledger: [move(0)], kitchen: [kit(0)] }).body;
    assert.deepEqual(fine, { dim: 0, slow: 0, low: 0, sleepy: 0, still: 0, grey: 0 });
    const hungry = rd({ logs: [photo(2)], ledger: [move(0)], kitchen: [kit(0)] }).body, starving = rd({ logs: [photo(4)], ledger: [move(0)], kitchen: [kit(0)] }).body;
    assert.ok(hungry.dim > 0 && starving.dim > hungry.dim && starving.slow > hungry.slow);
    const sick = rd({ logs: [photo(0)], ledger: [move(7)], kitchen: [kit(0)] }).body; assert.ok(sick.slow >= 0.6 && sick.sleepy === 1);
    const weak = rd({ logs: [photo(0)], ledger: [move(0)], kitchen: [kit(14)] }).body; assert.equal(weak.low, 0);
    const dead = C.body({ life: 'dead' }); assert.deepEqual([dead.still, dead.grey], [1, 1]);
    for (const b of [fine, hungry, starving, sick, weak, dead]) for (const k of Object.keys(b)) assert.ok(b[k] >= 0 && b[k] <= 1);
});

test('life: dying after 7 days without any real action, dead after 14, only from Level 2', () => {
    assert.equal(C.T.dying, 7); assert.equal(C.T.dead, 14); assert.equal(C.T.minLevel, 2);
    assert.equal(rd({ logs: [photo(6.9)] }).life, 'ok');
    assert.equal(rd({ logs: [photo(7)] }).life, 'dying');
    assert.equal(rd({ logs: [photo(8)] }).state, 'dying');
    assert.equal(rd({ logs: [photo(13.9)] }).life, 'dying');
    assert.equal(rd({ logs: [photo(14)] }).life, 'dead');
    assert.equal(rd({ logs: [photo(15)] }, 2).life, 'dead');
    /* any real action keeps her alive: a typed meal, a Move, the kitchen, a scan that earned XP */
    assert.equal(rd({ logs: [photo(20), typed(1)] }).life, 'ok');
    assert.equal(rd({ logs: [photo(20)], ledger: [move(1)] }).life, 'ok');
    assert.equal(rd({ logs: [photo(20)], kitchen: [kit(1)] }).life, 'ok');
    assert.equal(rd({ logs: [photo(20)], ledger: [{ ts: NOW - D, amt: 5, src: 'scan:pathfinder', label: 'Pathfinder' }] }).life, 'ok');
});

test('a Level 1 companion never dies, and neither does a brand-new one', () => {
    for (const ago of [7, 14, 30, 400]) { const r = rd({ logs: [photo(ago)] }, 1); assert.equal(r.life, 'ok'); assert.equal(r.fading, false); assert.equal(r.mortal, false); }
    assert.equal(rd({}, 1).life, 'ok');
    /* nothing at all saved and no start yet: nothing counts */
    assert.equal(C.read({ last: C.last({}), now: NOW, base: 0, level: 9 }).life, 'ok');
    assert.equal(C.read({ last: C.last({}), now: NOW, base: NOW - D, level: 9 }).life, 'ok');
});

test('opening the app is not care: entries that earn nothing do not count', () => {
    assert.deepEqual(C.ledgerKinds({ ts: NOW, amt: 0, src: 'tap', label: 'tap' }), {});
    assert.deepEqual(C.ledgerKinds({ ts: NOW, amt: 0, src: 'rebirth', label: 'Rebirth' }), {});
    assert.equal(rd({ logs: [photo(15)], ledger: [{ ts: NOW, amt: 0, src: 'tap' }] }).life, 'dead');
    const js = read('her-needs.js');
    assert.ok(!/visibilitychange[^\n]*mark\(/.test(js), 'coming back to the app marks no care');
    assert.ok(!/addEventListener\('(focus|pageshow|click|pointerdown)'[^\n]*mark\(/.test(js));
});

test('time inside the app is never counted against the person', () => {
    const L = C.last({ logs: [photo(14.5)] });
    assert.equal(C.read({ last: L, now: NOW, base: BASE, level: 5 }).life, 'dead');
    assert.equal(C.read({ last: L, now: NOW, base: BASE, level: 5, inside: { any: 0.6 * D } }).life, 'dying', 'the hours the app was open are taken off');
    assert.equal(C.daysSince(NOW - 3 * D, NOW, 0, 1.5 * D), 1);
    assert.equal(C.read({ last: C.last({ logs: [photo(2.2)] }), now: NOW, base: BASE, level: 5, inside: { fed: 0.5 * D } }).fed.name, 'fine');
    const js = read('her-needs.js');
    assert.match(js, /function insideTick\(\)/); assert.match(js, /visibilityState !== 'visible'/);
});

test('a fair start: nothing counts from before the rule reached the phone or before she was born', () => {
    const L = C.last({ logs: [photo(40)], ledger: [move(40)], kitchen: [kit(40)] });
    const r = C.read({ last: L, now: NOW, base: NOW - 1 * D, level: 5 });
    assert.equal(r.life, 'ok'); assert.deepEqual([r.fed.lv, r.well.lv, r.strong.lv], [0, 0, 0]);
    assert.equal(C.baseOf({ start: 5, born: 9 }), 9); assert.equal(C.baseOf({ start: 12, born: 9 }), 12);
    assert.match(read('her-needs.js'), /if \(!ST\.start\) \{ ST\.start = n; save\(\); \}/);
});

test('death is kept, and the return goes bury, clean, promise, birth', () => {
    let st = C.die(C.blank(), { now: NOW, at: NOW - D, name: 'Nami', lv: 5, from: NOW - 40 * D });
    assert.deepEqual(st.dead, { at: NOW - D, name: 'Nami', lv: 5, from: NOW - 40 * D, gen: 0 }); assert.equal(st.rite, 0);
    assert.equal(C.die(st, { now: NOW + 5, name: 'Other', lv: 9 }).dead.name, 'Nami', 'she dies once');
    /* a late action cannot bring her back: the kept death wins */
    assert.equal(C.read({ last: C.last({ logs: [photo(0)] }), now: NOW, base: BASE, level: 5, dead: st.dead }).life, 'dead');
    st = C.bury(st); assert.equal(st.rite, 1); assert.equal(st.mark.name, 'Nami'); assert.equal(st.mark.to, NOW - D); assert.equal(st.mark.from, NOW - 40 * D);
    st = C.step(st, 2); assert.equal(st.rite, 2); assert.equal(C.step(st, 1).rite, 2, 'never a step back');
    const sig = C.sigPack([[[10, 60], [80, 20], [150, 62], [240, 30]]]);
    const r = C.rebirth(st, { now: NOW, sig, xp: 1600, led: 1540 });
    assert.equal(r.st.gen, 1); assert.equal(r.st.dead, null); assert.equal(r.st.rite, 0); assert.equal(r.st.born, NOW); assert.equal(r.st.xp0, 1600);
    assert.deepEqual(r.st.past.map(g => [g.id, g.name, g.lv]), [['g0', 'Nami', 5]]);
    assert.equal(r.st.mark.sig, sig, 'the signature is shown on the marker');
    assert.equal(C.rebirth(r.st, { now: NOW }), null, 'no birth without a death');
    /* the saved state survives a round trip, and junk does not break it */
    assert.deepEqual(C.parse(JSON.stringify(r.st)), r.st);
    assert.deepEqual(C.parse('{"gen":"x","past":[{"id":"evil<","name":"<b>"}],"dead":{"at":"no"}}'), C.blank());
    assert.equal(C.parse({ gen: 2, dead: { at: 5, gen: 1, name: 'Old' } }).dead, null, 'a death of an earlier generation is over');
    assert.equal(C.deathAt(NOW - 20 * D, BASE, 0), NOW - 6 * D);
});

test('the XP ledger stays the one source of truth: a rebirth marker, and her XP counts from it', () => {
    const led = [{ ts: NOW - 30 * D, amt: 100, src: 'meal:spirit' }, { ts: NOW - 20 * D, amt: 50, src: 'move:session' }];
    assert.equal(C.ledgerSum(led), 150); assert.equal(C.xpSince(led), null); assert.equal(C.reconcile(1600, led), 1600, 'no marker: nothing changes');
    const r = C.rebirth(C.die(C.blank(), { now: NOW, name: 'Nami', lv: 5 }), { now: NOW, sig: '', xp: 1600, led: C.ledgerSum(led) });
    assert.deepEqual([r.entry.amt, r.entry.src, r.entry.eventId, r.entry.base, r.entry.led, r.entry.ts], [0, 'rebirth', 'rebirth:1', 1600, 150, NOW]);
    const after = led.concat(r.entry);
    assert.equal(after.length, 3, 'nothing is deleted from the ledger'); assert.equal(C.ledgerSum(after), 150);
    assert.equal(C.xpSince(after), 0); assert.equal(C.reconcile(1600, after), 0, 'her level counts from 0 again');
    const later = after.concat({ ts: NOW + D, amt: 15, src: 'meal:spirit' }, { ts: NOW + 2 * D, amt: 10, src: 'move:session' });
    assert.equal(C.xpSince(later), 25); assert.equal(C.reconcile(1625, later), 25, 'another phone that still had the old total follows');
    assert.equal(C.reconcile(20, later), 20, 'never raised');
    /* the thresholds are untouched */
    const W = require('../world-home-core.js');
    assert.deepEqual(W.STAGES.slice(0, 6).map(s => s.xp), [0, 100, 300, 700, 1500, 3000]);
    assert.equal(W.stage(C.reconcile(1600, after)).index, 0, 'Level 1');
    const js = read('her-needs.js');
    assert.match(js, /s\.ledger\.push\(res\.entry\)/); assert.ok(!/ledger\s*=\s*\[\]|ledger\.(splice|shift|pop)\(/.test(js), 'her-needs.js never removes from the ledger');
    assert.ok(!/\baward\(/.test(js), 'no XP is paid here');
});

test('the next one looks a bit different, and everyone alive keeps exactly the look they have', () => {
    for (const s of [0, 1, 4242, 65535]) assert.equal(C.variantSeed(s, 0), s);
    assert.equal(C.variantSeed(4242, undefined), 4242);
    assert.notEqual(C.variantSeed(4242, 1), 4242); assert.notEqual(C.variantSeed(4242, 2), C.variantSeed(4242, 1));
    for (let g = 0; g < 40; g++) { const v = C.variantSeed(60000, g); assert.ok(v >= 0 && v < 65536 && Number.isInteger(v)); }
    const prof = { sign: { name: 'Pisces', element: 'water' }, personality: '', palette: { a: '#78d6da', b: '#aca2ed' } };
    const g0 = K.genome(prof, 0, C.variantSeed(4242, 0)), g1 = K.genome(prof, 0, C.variantSeed(4242, 1));
    assert.deepEqual([g1.el, g1.a, g1.b, g1.sh, g1.sy, g1.pt, g1.au], [g0.el, g0.a, g0.b, g0.sh, g0.sy, g0.pt, g0.au], 'the same sign, colours and type');
    const l0 = J.look(J.lookKey(g0)), l1 = J.look(J.lookKey(g1));
    assert.notDeepEqual(l1, l0); assert.equal(l1.orb.kind, l0.orb.kind);
    assert.ok(Math.abs(l1.hue) <= 12 && l1.wide >= 0.9 && l1.wide <= 1.1 && l1.tall >= 0.9 && l1.tall <= 1.12, 'a bit different, not another creature');
    assert.deepEqual(J.look(J.lookKey(g1)), l1, 'stable for this generation');
    const co = read('companion.js');
    assert.match(co, /V\.variantSeed\(sd, gen\)/); assert.match(co, /return gen > 0 && V && V\.variantSeed \? V\.variantSeed\(sd, gen\) : sd;/);
});

test('the signature: a real stroke of the finger, kept small', () => {
    assert.equal(C.sigOk(C.sigPack([[[10, 10], [11, 11]]])), false, 'a dot is not a signature');
    const s = C.sigPack([[[10.4, 60.2], [80, 20], [150, 62]], [[200, 30], [260, 70]]]);
    assert.equal(s, '10,60 80,20 150,62|200,30 260,70'); assert.equal(C.sigOk(s), true);
    assert.equal(C.sigPath(s), 'M10 60L80 20L150 62M200 30L260 70');
    assert.equal(C.sigPack([[[-50, 500], [9999, -3]]]), '0,90 300,0', 'inside the sheet');
    const long = []; for (let i = 0; i < 2000; i++) long.push([i % 300, (i * 7) % 90]);
    assert.ok(C.sigPack([long]).length <= 900);
    assert.equal(C.sigPath('<script>'), ''); assert.equal(C.parse({ gen: 1, mark: { id: 'g0', name: 'N', to: 5, sig: 'M0 0<x>' } }).mark.sig, '');
});

test('her words: EN, DE and ES, short, worried about the person, never shaming', () => {
    const keys = Object.keys(C.TX.en);
    for (const l of ['de', 'es']) assert.deepEqual(Object.keys(C.TX[l]), keys, l);
    const all = [];
    for (const l of C.LANGS) for (const k of keys) { const v = C.TX[l][k]; (Array.isArray(v) ? v : [v]).forEach(s => all.push([l, k, s])); if (Array.isArray(v)) assert.equal(v.length, C.TX.en[k].length, l + ' ' + k); }
    for (const [l, k, s] of all) {
        assert.ok(s.length > 0 && s.length <= 66, l + ' ' + k + ': ' + s);
        assert.ok(!/\b(fat|weight|lazy|fault|shame|guilt|blame|bad|should have|calorie|diet|gewicht|faul|schuld|sch\u00e4m|dick|kalorie|di\u00e4t|gord|peso|culpa|verg\u00fcenza|perezos|dieta|calor\u00eda)/i.test(s), 'no shaming: ' + s);
        assert.ok(!/\b(diabet|glucose|insulin|blood sugar|blutzucker|gluc|az\u00facar en sangre|cure|heal|heilt|cura)/i.test(s), 'no medical claim: ' + s);
        assert.ok(!/have you eaten|did you eat|what did you eat|hungry yet|schon gegessen|was gab es|schon hunger|has comido|qu\u00e9 comiste|ya tienes hambre/i.test(s), 'no checking on eating: ' + s);
        assert.ok(!/[\u2014]/.test(s));
    }
    assert.equal(C.t('gone', 'en', { name: 'Nami' }), 'Nami did not make it.'); assert.equal(C.t('waited', 'en'), 'She waited for you.');
    assert.equal(C.t('promise', 'en'), 'I will take care of the next one.');
    /* 1 Jan 2027: an animal that wants food; nobody is told to show a plate, and nobody is "back" or "missed" (untrue on the first day) */
    assert.ok(C.TX.en.hungry.includes('I am hungry.'));
    assert.ok(C.TX.en.dying.includes('One food picture wakes me up.'));
    for (const [l, k, s] of all) if (k !== 'goneN' && k !== 'fadeN') assert.ok(!/show me|zeig(st du)? mir|ens\u00e9\u00f1a|missed you|gefehlt|ech\u00e9 de menos|you are back|zur\u00fcck|has vuelto|good to see you/i.test(s), l + ' ' + k + ': ' + s);
    assert.equal(C.t('gone', 'fr', { name: 'N' }), 'N did not make it.', 'an unknown language falls back to English');
    /* non-repetitive: never one of her recent lines while she has another */
    const seq = [0, 0, 0, 0]; let i = 0; const got = []; for (let n = 0; n < 3; n++) got.push(C.line('hungry', 'en', { recent: got.slice(), rnd: () => seq[i++ % 4] }));
    assert.equal(new Set(got).size, 3);
});

test('the old checking lines are gone from her greeting and her reminder', () => {
    const p2 = read('redesign-p2.js');
    for (const old of ['Hungry yet?', 'What did you eat today?', 'Eggs or salad today?', 'Snack time? Ask me first.', 'Schon Hunger?', 'Was gab es heute zu essen?']) assert.ok(!p2.includes(old), old);
    assert.match(p2, /function greetLine\(\)/); assert.match(p2, /!\(N\.quiet && N\.quiet\(\)\) \? wnm\(N\.line\(\)\) : ''/);
    for (const lang of ['en', 'de', 'es']) for (const need of ['water', 'sunlight', 'dance', 'vitamin', 'bloom', 'cheer']) {
        const s = T.reminder({ lang, need }, NOW); assert.ok(s && s.length <= 90, s);
        assert.ok(!/meal log|essenseintrag|registras una comida|watering dance/i.test(s), s);
    }
    assert.match(T.reminder({ lang: 'en', need: 'water' }, NOW), /I am hungry\. A food picture would be nice\./);
    assert.match(T.reminder({ lang: 'en', need: 'cheer' }, NOW), /Hi\. How are you today\?/);
});

test('warnings before death: from day 5 the one daily reminder says she is fading', () => {
    assert.equal(C.T.fade, 5);
    for (const lang of ['en', 'de', 'es']) {
        assert.equal(T.reminder({ lang, need: 'water', careAt: NOW - 4.9 * D, lvl: 5 }, NOW), T.reminder({ lang, need: 'water' }, NOW), 'day 4: the usual one');
        assert.equal(T.reminder({ lang, need: 'water', careAt: NOW - 5 * D, lvl: 5 }, NOW), C.t('fadeN', lang));
        assert.equal(T.reminder({ lang, need: 'dance', careAt: NOW - 13 * D, lvl: 2 }, NOW), C.t('fadeN', lang));
        assert.equal(T.reminder({ lang, need: 'dance', careAt: NOW - 14 * D, lvl: 2 }, NOW), C.t('goneN', lang));
        assert.equal(T.reminder({ lang, need: 'water', careAt: NOW - 30 * D, lvl: 1 }, NOW), T.reminder({ lang, need: 'water' }, NOW), 'Level 1 never fades');
        assert.equal(C.remind({ careAt: NOW - 6 * D, lvl: 3 }, NOW, lang), C.t('fadeN', lang));
    }
    assert.equal(C.remind({ careAt: NOW - 6 * D, lvl: 1 }, NOW, 'en'), ''); assert.equal(C.remind({ careAt: NOW - 2 * D, lvl: 9 }, NOW, 'en'), '');
    assert.equal(rd({ logs: [photo(5)] }).fading, true); assert.equal(rd({ logs: [photo(4.9)] }).fading, false);
    /* still one a day, never at night: the window is unchanged */
    const t = h => Date.UTC(2026, 11, 19, h);
    assert.equal(T.reminderWindow(t(2), 'Europe/Berlin').allowed, false); assert.equal(T.reminderWindow(t(22), 'Europe/Berlin').allowed, false);
    const m = T.reminderWindow(t(9), 'Europe/Berlin'); assert.equal(m.allowed, true); assert.equal(T.reminderWindow(t(12), 'Europe/Berlin', m.day).allowed, false);
    assert.match(read('herb-tamagotchi.js'), /config\.careAt=c\.careAt;config\.lvl=c\.lvl;/);
    assert.match(read('sw.js'), /tag: "lowi-herb-daily"/);
});

test('the marker stands in view in her home', () => {
    const v = { yaw: 0, pitch: -0.0865, tanX: 0.3236, tanY: 0.7002, eo: [0, 0, 0] };
    const q = C.project(C.MARK.x, 0, C.MARK.z, v);
    assert.ok(q && Math.abs(q.nx) < 0.8 && q.ny < 0 && q.ny > -0.6, JSON.stringify(q));
    assert.equal(C.project(0, 0, 5, v), null, 'behind you: not drawn');
    assert.equal(C.dateText(new Date(2026, 10, 3).getTime(), 'en'), '3 Nov 2026'); assert.equal(C.dateText(new Date(2026, 10, 3).getTime(), 'de'), '3. Nov. 2026'); assert.equal(C.dateText(0, 'en'), '');
});

test('wiring: loaded once before the cave gifts, cached, her body, her page, the hidden clock', () => {
    const html = read('index.html'), sw = read('sw.js'), js = read('her-needs.js'), jh = read('jelly-home.js');
    assert.match(html, /<script src="her-needs-core\.js\?v=[\d-]+"><\/script><script src="her-needs\.js\?v=[\d-]+"><\/script>\n(?:.*\n){0,4}<script src="birthday\.js/);
    assert.equal(html.split('her-needs.js').length - 1, 1);
    assert.match(sw, /STATIC\.push\("her-needs-core\.js", "her-needs\.js"\);/);
    /* idempotent */
    assert.match(js, /if \(!C \|\| W\.LowiHerNeeds\) return;/);
    /* her body on Home reads it; without it nothing changes */
    assert.match(jh, /function needBody\(\) \{ try \{ const N = W\.LowiHerNeeds; return N && N\.body \? N\.body\(\) : null; \} catch \(e\) \{ return null; \} \}/);
    assert.match(jh, /sleep: nb \? Math\.max\(sleep, nb\.slow \* 0\.7\) : sleep, dim: nb \? nb\.dim : 0/);
    assert.match(read('cell-jelly-3d.js'), /\(1 - 0\.35 \* sl\) \* \(1 - 0\.62 \* clamp\(o\.dim \|\| 0, 0, 1\)\)/);
    /* her page: who came before her */
    assert.match(read('companion.js'), /W\.LowiHerNeeds\.beforeHTML\(\)/);
    /* the hidden clock is read only, by this module only */
    assert.match(js, /const n = W\.__lowiNow;/);
    for (const f of fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== 'her-needs.js')) assert.ok(!read(f).includes('__lowiNow'), f + ' must not touch the walk clock');
    /* no permanent Home control: the layer exists only while she is gone, it is no window (no Back), and nothing here adds a bubble */
    assert.match(js, /const want = \(!!ST\.dead \|\| birthing > 0\) && homeUp\(\);/);
    assert.match(js, /el\.setAttribute\('data-rda', 'skip'\)/);
    assert.match(js, /rite\.el\.remove\(\); rite = null;/);
    assert.match(js, /#hnMark\{[^}]*pointer-events:none/);
    /* reduced motion, and she eats each picture once */
    assert.match(js, /@media \(prefers-reduced-motion:reduce\)/); assert.match(js, /if \(RM\(\) \|\| !el\.animate\)/);
    assert.match(js, /LS\.get\(ATE_KEY\) !== id/);
    /* she says nothing once she is gone */
    assert.match(js, /line: \(\) => \{\n\s+if \(ST\.dead \|\| birthing\) return '';/);
});
