// Screen time (16 Dec 2026): the pure core, its hook into the game-world mood, the room in the widget room, storage and wiring.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../screen-time-core.js'), M = require('../world-mood-core.js'), WH = require('../world-health-core.js'), SYNC = require('../account-sync-core.js');
const NOW = new Date(2026, 10, 10, 15, 0).getTime(), DAY = C.dayKey(NOW), YDAY = C.shift(DAY, -1);
const at = (h, m, d) => new Date(2026, 10, d || 10, h, m).getTime();
const store = (apps, extra) => Object.assign(C.blank(), { days: { [DAY]: { apps, src: 'manual' } } }, extra || {});

test('every kind has an allowed time with a reason in three languages; talking, listening and work have no limit', () => {
    assert.deepStrictEqual(C.KIND_IDS, ['svideo', 'social', 'games', 'video', 'browser', 'chat', 'voice', 'work', 'other']);
    for (const k of C.KIND_IDS) { const x = C.KINDS[k]; assert.ok(x.limit === null || (x.limit >= 15 && x.limit <= 120), k); assert.strictEqual(x.n.length, 3); assert.strictEqual(x.why.length, 3); x.why.concat(x.n).forEach(t => assert.ok(t && t.length <= 70, k + ': ' + t)); }
    assert.strictEqual(C.KINDS.voice.limit, null); assert.strictEqual(C.KINDS.work.limit, null);
    assert.strictEqual(C.KINDS.svideo.limit, 30); assert.strictEqual(C.KINDS.chat.limit, 60);
});
test('the kind is guessed from the name and can be anything else', () => {
    assert.strictEqual(C.guessKind('TikTok'), 'svideo'); assert.strictEqual(C.guessKind('Instagram'), 'social'); assert.strictEqual(C.guessKind('WhatsApp'), 'chat');
    assert.strictEqual(C.guessKind('YouTube'), 'video'); assert.strictEqual(C.guessKind('Safari'), 'browser'); assert.strictEqual(C.guessKind('Voice AI'), 'voice');
    assert.strictEqual(C.guessKind('Block Puzzle'), 'games'); assert.strictEqual(C.guessKind('Maps'), 'work'); assert.strictEqual(C.guessKind('Something new'), 'other');
});
test('the person can change the allowed time per app, set no limit, and go back to the usual', () => {
    const s = C.blank(), a = { n: 'TikTok', c: 'svideo', m: 90 };
    assert.strictEqual(C.limitOf(s, a), 30);
    C.setLimit(s, 'TikTok', 62); assert.strictEqual(C.limitOf(s, a), 60, 'steps of five minutes');
    C.setLimit(s, 'tiktok', null); assert.strictEqual(C.limitOf(s, a), null);
    C.setLimit(s, 'TikTok', undefined); assert.strictEqual(C.limitOf(s, a), 30);
    assert.strictEqual(C.limitOf(s, { n: 'Voice AI', c: 'voice', m: 300 }), null);
});
test('damage counts only minutes over the allowed time: gentle, then faster, capped per app', () => {
    assert.strictEqual(C.overDamage(0), 0); assert.strictEqual(C.overDamage(-5), 0);
    const d = [15, 30, 60, 90, 120].map(C.overDamage);
    for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1]);
    assert.ok(d[0] < 3, 'a quarter of an hour over is small: ' + d[0]);
    assert.ok((d[4] - d[3]) > (d[1] - d[0]) * 1.5, 'it rises faster later');
    assert.strictEqual(C.overDamage(600), C.APP_CAP);
    assert.strictEqual(C.overDamage(60), Math.round((60 / 8 + 3 * Math.pow(60 / 45, 2)) * 10) / 10);
});
test('the moment an app went over its time, when its hours are known', () => {
    const h = C.spread(160, [13, 14, 20, 21]);
    assert.strictEqual(h.reduce((a, x) => a + x, 0), 160); assert.strictEqual(h[13], 40);
    assert.strictEqual(C.crossAt({ n: 'x', m: 160, h }, 30), 13 * 60 + 45);
    assert.strictEqual(C.crossAt({ n: 'x', m: 160, h }, 60), 14 * 60 + 30);
    assert.strictEqual(C.crossAt({ n: 'x', m: 160, h }, 200), null, 'never went over');
    assert.strictEqual(C.crossAt({ n: 'x', m: 160 }, 30), null, 'no hours, no moment');
    assert.strictEqual(C.crossAt({ n: 'x', m: 160, h }, null), null, 'no limit');
    assert.strictEqual(C.spread(0, [1]), null); assert.strictEqual(C.spread(30, []), null);
    assert.deepStrictEqual(C.spread(500, [3]).filter(Boolean), [60], 'an hour holds sixty minutes');
});
test('the night is 23:00 to 06:00 local time and belongs to the day it ends on', () => {
    assert.deepStrictEqual(C.NIGHT, { start: 1380, end: 360, len: 420 });
    assert.strictEqual(C.nightPos(at(22, 59)), -1); assert.strictEqual(C.nightPos(at(23, 0)), 0); assert.strictEqual(C.nightPos(at(0, 30)), 90);
    assert.strictEqual(C.nightPos(at(5, 59)), 419); assert.strictEqual(C.nightPos(at(6, 0)), -1); assert.strictEqual(C.nightPos(at(14, 0)), -1);
    assert.strictEqual(C.nightKey(at(23, 30, 9)), DAY); assert.strictEqual(C.nightKey(at(1, 0, 10)), DAY);
});
test('this app notes its own open minutes at night, never by day, and joins neighbours into one stretch', () => {
    const s = C.blank();
    assert.strictEqual(C.note(s, at(14, 0)), false); assert.deepStrictEqual(s.night, {});
    assert.strictEqual(C.note(s, at(0, 40)), true); assert.strictEqual(C.note(s, at(0, 40)), false, 'the same minute once');
    C.note(s, at(0, 41)); C.note(s, at(0, 42)); C.note(s, at(3, 10)); C.note(s, at(23, 20, 9));
    assert.deepStrictEqual(s.night[DAY], [[20, 21], [100, 103], [250, 251]]);
});
test('red spots: every active stretch in the night costs a pick-up plus its minutes, capped a night', () => {
    const s = store([{ n: 'TikTok', c: 'svideo', m: 60, h: C.spread(60, [1, 14]) }], { night: { [DAY]: [[100, 103]] } });
    s.days[YDAY] = { apps: [{ n: 'Films', c: 'video', m: 20, h: C.spread(20, [23]) }], src: 'manual' };
    const sp = C.spots(s, DAY);
    assert.deepStrictEqual(sp.map(x => [x.s, x.e, x.min]), [[0, 20, 20], [100, 103, 3], [120, 150, 30]]);
    assert.deepStrictEqual(sp.map(x => [C.clock(x.from), C.clock(x.to)]), [['23:00', '23:20'], ['00:40', '00:43'], ['01:00', '01:30']]);
    assert.strictEqual(sp[1].dmg, Math.round((C.PICK + C.PER_MIN * 3) * 10) / 10);
    assert.strictEqual(C.phoneFree(sp), 270, 'the longest stretch without the phone: 01:30 to 06:00');
    assert.strictEqual(C.phoneFree([]), 420);
    const all = C.spots(Object.assign(C.blank(), { night: { [DAY]: [[0, 200], [210, 420]] } }), DAY);
    assert.strictEqual(Math.round(all.reduce((a, x) => a + x.dmg, 0)), C.NIGHT_CAP);
});
test('a day: apps ranked by damage, total, night, score and mood; an empty day is "none", never a verdict', () => {
    const none = C.day(C.blank(), DAY);
    assert.strictEqual(none.mood, 'none'); assert.strictEqual(none.damage, 0); assert.strictEqual(none.has, false); assert.strictEqual(none.worst, null);
    const s = store([{ n: 'WhatsApp', c: 'chat', m: 45 }, { n: 'TikTok', c: 'svideo', m: 160, h: C.spread(160, [0, 1, 13, 14, 20, 21]) }, { n: 'Voice AI', c: 'voice', m: 240 }, { n: 'Instagram', c: 'social', m: 70 }]);
    const d = C.day(s, DAY);
    assert.deepStrictEqual(d.apps.map(a => a.n), ['TikTok', 'Instagram', 'Voice AI', 'WhatsApp']);
    assert.strictEqual(d.total, 515); assert.strictEqual(d.worst.n, 'TikTok'); assert.strictEqual(d.apps[0].dmg, C.APP_CAP);
    assert.strictEqual(d.apps[2].dmg, 0, 'four hours of talking and listening cost nothing');
    assert.strictEqual(d.night.spots.length, 2); assert.strictEqual(d.mood, 'heavy'); assert.strictEqual(d.score, 100 - d.damage);
    assert.ok(d.damage <= C.DAY_CAP);
    const light = C.day(store([{ n: 'Instagram', c: 'social', m: 20 }]), DAY);
    assert.strictEqual(light.mood, 'clear'); assert.strictEqual(light.damage, 0); assert.strictEqual(light.night.free, 420);
    const worst = C.day(store(Array.from({ length: 6 }, (_, i) => ({ n: 'App ' + i, c: 'svideo', m: 600 }))), DAY);
    assert.strictEqual(worst.damage, C.DAY_CAP, 'a day never costs more than the cap');
    assert.strictEqual(C.week(s, DAY).length, 7); assert.strictEqual(C.week(s, DAY)[6].day, DAY); assert.strictEqual(C.week(s, DAY)[5].mood, 'none');
});
test('the store: anything broken becomes a valid store, old days fall off, names are made safe', () => {
    assert.deepStrictEqual(C.clean(null, NOW), C.blank()); assert.deepStrictEqual(C.clean('x', NOW), C.blank());
    const old = C.shift(DAY, -C.KEEP_DAYS - 3);
    const s = C.clean({ limits: { ' TikTok ': 47, x: 'nope', y: null }, days: { [DAY]: { apps: [{ n: '<b>Tik</b>', m: 30.4 }, { n: '', m: 5 }, { n: 'Zero', m: 0 }, { n: '<B>TIK</b>', m: 9 }, { n: 'Big', m: 99999, h: 'no' }], src: 'evil' }, [old]: { apps: [{ n: 'Old', m: 5 }] }, nonsense: 1 },
        night: { [DAY]: [[5, 9], [8, 20], ['a', 'b'], [500, 900]], bad: [[1, 2]] }, extra: 1 }, NOW);
    assert.deepStrictEqual(s.limits, { tiktok: 45, y: -1 });
    assert.deepStrictEqual(Object.keys(s.days), [DAY]);
    assert.deepStrictEqual(s.days[DAY], { apps: [{ n: 'bTik/b', c: 'other', m: 30 }, { n: 'Big', c: 'other', m: 1440 }], src: 'manual' });
    assert.deepStrictEqual(s.night, { [DAY]: [[5, 20]] }); assert.strictEqual(s.extra, undefined);
    assert.ok(C.putApp(s, DAY, { n: 'Big', m: 10 })); assert.strictEqual(s.days[DAY].apps.filter(a => a.n === 'Big')[0].m, 10, 'the same app again replaces it');
    assert.ok(C.putApp(s, DAY, { n: 'Bigger', m: 12 }, 'Big')); assert.ok(!s.days[DAY].apps.some(a => a.n === 'Big'), 'a renamed app does not stay twice');
    assert.strictEqual(C.putApp(s, DAY, { n: 'No time', m: 0 }), false);
    assert.ok(C.dropApp(s, DAY, 'bigger')); C.dropApp(s, DAY, 'bTik/b'); assert.strictEqual(s.days[DAY], undefined, 'an emptied day is gone');
});
test('a reader\'s answer is made safe before it becomes a day (the plug for a screenshot reader)', () => {
    const a = C.fromReader({ apps: [{ name: 'TikTok', minutes: 135, hours: new Array(24).fill(0).map((_, i) => i === 20 ? 60 : i === 21 ? 60 : i === 22 ? 15 : 0) }, { name: 'tiktok', minutes: 5 }, { name: 'WhatsApp', minutes: '40', kind: 'nonsense' }, { minutes: 9 }, null] });
    assert.deepStrictEqual(a.map(x => [x.n, x.c, x.m, !!x.h]), [['TikTok', 'svideo', 135, true], ['WhatsApp', 'chat', 40, false]]);
    assert.deepStrictEqual(C.fromReader(null), []); assert.deepStrictEqual(C.fromReader({ apps: 'x' }), []);
});
test('words: short, three languages, no blame, no medical claims; her line names the app or one easy thing', () => {
    const all = []; Object.keys(C.LINES).forEach(k => C.LINES[k].forEach(l => { assert.strictEqual(l.length, 3, k); l.forEach(t => { all.push(t); assert.ok(t.length <= 90, t); }); }));
    Object.keys(C.MOOD).forEach(k => assert.strictEqual(C.MOOD[k].length, 3));
    const ui = require('../screen-time.js')._strings; assert.deepStrictEqual(Object.keys(ui).sort(), ['de', 'en', 'es']);
    for (const l of ['de', 'es']) assert.deepStrictEqual(Object.keys(ui[l]).sort(), Object.keys(ui.en).sort(), l + ' has every string');
    Object.keys(ui).forEach(l => Object.keys(ui[l]).forEach(k => all.push(ui[l][k])));
    for (const t of all) assert.doesNotMatch(t, /addict|süchtig|adict|shame|schäm|vergüenza|lazy|faul|guilt|schuld|culpa|melatonin|insomnia|Schlafstörung|insomnio|diagnos|disease|Krankheit|enfermedad|brain rot|should have|hättest/i, t);
    for (const t of all) assert.doesNotMatch(t, /\bREM\b/, t);
    assert.match(ui.en.rule, /score, not a health measurement/); assert.match(ui.de.rule, /keine Gesundheitsmessung/); assert.match(ui.es.rule, /no una medida de salud/);
    assert.match(ui.en.how, /cannot see your other apps/);
    const heavy = C.day(store([{ n: 'TikTok', c: 'svideo', m: 300 }]), DAY);
    assert.strictEqual(heavy.mood, 'heavy');
    assert.match(C.line(heavy, 'en', 1), /TikTok/); assert.match(C.line(heavy, 'de', 1), /TikTok/); assert.doesNotMatch(C.line(heavy, 'en', 0), /\{app\}/);
    assert.strictEqual(C.line(C.day(C.blank(), DAY), 'en', 3), C.LINES.none[0][0]);
    assert.ok(C.LINES.free.some(l => l[0] === C.line(C.day(store([{ n: 'Instagram', c: 'social', m: 10 }]), DAY), 'en', 0)));
    assert.strictEqual(C.dur(135, 'en'), '2 h 15'); assert.strictEqual(C.dur(45, 'de'), '45 min'); assert.strictEqual(C.dur(120), '2 h'); assert.strictEqual(C.clock(1385), '23:05'); assert.strictEqual(C.clock(1445), '00:05');
});
test('her world: damage adds a little haze, never a storm; one Move clears it; a phone-free night brightens it', () => {
    const heavy = store([{ n: 'TikTok', c: 'svideo', m: 300 }, { n: 'Instagram', c: 'social', m: 200 }]);
    const w = C.world(heavy, NOW);
    assert.ok(w.haze > 0.2 && w.haze <= C.WORLD.haze, 'haze ' + w.haze); assert.strictEqual(w.lift, 0);
    assert.strictEqual(C.WORLD.haze, M.SCREEN.haze, 'both files agree on the most haze');
    assert.deepStrictEqual(C.world(C.blank(), NOW), { haze: 0, lift: 0 }, 'no data: nothing changes');
    const st = { logs: [], ledger: [] };
    const plain = M.read(st, NOW, WH), hazy = M.read(st, NOW, WH, { screen: w });
    assert.strictEqual(plain.level, 0); assert.strictEqual(plain.screen, 0); assert.strictEqual(hazy.level, w.haze);
    assert.strictEqual(hazy.tier, 'clear', 'screen time alone never turns the world stormy'); assert.deepStrictEqual(hazy.why, []);
    assert.notStrictEqual(M.look(hazy.level).filter, M.look(0).filter);
    assert.ok(+/brightness\(([\d.]+)\)/.exec(M.look(hazy.level).filter)[1] >= 0.93, 'only a little dimmer');
    const moved = M.read({ logs: [], ledger: [{ day: WH.dayKey(NOW), src: 'move', label: 'Move session', amt: 10, ts: NOW }] }, NOW, WH, { screen: w });
    assert.strictEqual(moved.level, 0, 'one real healthy action takes the haze away');
    assert.strictEqual(M.read(st, NOW, WH, { screen: { haze: 9 } }).level, M.SCREEN.haze, 'clamped');
    const light = C.world(store([{ n: 'Instagram', c: 'social', m: 20, h: C.spread(20, [12]) }]), NOW);
    assert.deepStrictEqual(light, { haze: 0, lift: 1 });
    const up = M.read(st, NOW, WH, { screen: light });
    assert.strictEqual(up.level, 0); assert.strictEqual(up.lift, 1);
    assert.strictEqual(M.look(0).filter, 'saturate(1.08) brightness(1.04)', 'without it the clear look is what it was');
    assert.strictEqual(M.look(0, 1).filter, 'saturate(1.150) brightness(1.080)');
    assert.strictEqual(C.world(store([{ n: 'Instagram', c: 'social', m: 20, h: C.spread(20, [2]) }]), NOW).lift, 0, 'a night with the phone on does not brighten');
    for (const l of ['en', 'de', 'es']) { assert.match(M.line(hazy, l), /·/); assert.notStrictEqual(M.line(hazy, l), M.line(plain, l)); assert.notStrictEqual(M.line(up, l), M.line(plain, l)); }
    assert.match(M.line(hazy, 'en'), /hazy from screen time · a Move calms it/);
    const js = read('world-mood.js');
    assert.match(js, /W\.LowiScreenTime && W\.LowiScreenTime\.world && W\.LowiScreenTime\.world\(\)/); assert.match(js, /C\.read\(s, now, wh, \{ screen: scr \}\)/);
    assert.match(js, /C\.look\(cur\.level, cur\.lift\)/); assert.match(js, /'lowi:care', 'lowi:screentime'\]/);
});
test('storage: one key, on this phone only (never in the account backup), wiped with the rest at sign-out', () => {
    assert.strictEqual(C.KEY, 'lowi.screentime.v1');
    assert.strictEqual(SYNC.synced(C.KEY), false, 'the backup never carries it');
    const js = read('screen-time.js');
    assert.deepStrictEqual(Array.from(new Set(js.match(/setItem\([^,]+/g))), ['setItem(C.KEY'], 'nothing else is written');
    /* 25 Dec 2026 (Creator pages, the data wall): the same wipe now also takes the account's keys outside the two prefixes
       (lowi_fast_v1, lowi_r3w_v1), so the line reads "... === 0 || acctKey(k)) && !KEEP(k)". lowi.* keys still go. */
    assert.match(read('index.html'), /k\.indexOf\("lowi\."\) === 0 \|\| acctKey\(k\)\) && !KEEP\(k\)\) localStorage\.removeItem\(k\)/, 'sign-out and start fresh wipe lowi.* keys');
    assert.match(read('DATA_CONTRACTS.md'), /lowi\.screentime\.v1/);
});
test('the room: one more room of the widget room, never on Home; no XP; no server call; the reader is a marked plug', () => {
    const ward = read('redesign-ward.js'), js = read('screen-time.js'), core = read('screen-time-core.js'), html = read('index.html'), sw = read('sw.js');
    assert.match(ward, /EMB\.screen = \{ root: byId\('stDoor'\), open: \(\) => call\('LowiScreenTime', 'open'\), close: \(\) => call\('LowiScreenTime', 'close'\)/);
    /* changed 24 Dec 2026 (frame: the fourth tab is a menu bar with one room at a time): the parked room would be one more room of the bar */
    assert.match(ward, /if \(SCREEN_ROOM\) ROOMS\.push\('screen'\);/);
    assert.strictEqual(html.split('<script src="screen-time-core.js').length, 2); assert.strictEqual(html.split('<script src="screen-time.js').length, 2);
    assert.ok(html.indexOf('screen-time-core.js') < html.indexOf('<script src="screen-time.js') && html.indexOf('<script src="screen-time.js') < html.indexOf('<script src="cave-gifts.js'));
    const build = /cave-gifts\.js\?v=([\d-]+)/.exec(html)[1];
    assert.ok(html.includes('screen-time-core.js?v=' + build) && html.includes('screen-time.js?v=' + build), 'the same build id as its neighbours');
    for (const f of ['screen-time-core.js', 'screen-time.js', 'screen-time.css']) assert.ok(sw.includes('"' + f + '"'), f + ' is cached for offline');
    for (const f of ['jelly-home.js', 'home-orbit-v2.js', 'redesign-p1.js', 'redesign-p2.js', 'tutorial-steps.js']) assert.doesNotMatch(read(f), /LowiScreenTime|screen-time\.|['"#]stDoor/, f + ' does not know the room');
    for (const src of [js, core]) { assert.doesNotMatch(src, /awardWith|addXP|\.xp\b|ledger/i, 'no XP'); assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|supabase/i, 'no network of its own'); }
    assert.match(js, /var READER = null;/, 'no reader is connected');
    assert.match(js, /\(READER \? '<label class="ld-btn ld-btn--glass ld-btn--block st-shot">/, 'the screenshot button only shows with a reader');
    assert.strictEqual(js.split('serverReader(').length - 1, 1, 'the server half is defined and never called');
    assert.match(js, /role="alert"/); assert.match(js, /aria-pressed/); assert.match(js, /role="img" aria-label=/);
    assert.match(js, /if \(e\.key !== 'Escape' \|\| !el \|\| !form\) return; e\.stopPropagation\(\);/, 'Back closes the open form first: one step');
    const css = read('screen-time.css');
    assert.match(css, /\[data-ld-door="screen"\]/); assert.match(css, /#stDoor \.st-hr \{ min-height: 44px/); assert.doesNotMatch(css, /@keyframes|animation:|transition:/, 'nothing moves: nothing to reduce');
    assert.match(read('lowi-design.css'), /\.ld-field \{[^}]*font-size: 16px/, 'fields do not zoom on iPhone');
});
test('the room loads without a DOM and its rules are written down', () => {
    assert.strictEqual(typeof require('../screen-time.js').open, 'function');
    const dec = read('DECISIONS.md'); assert.match(dec, /16 Dec 2026[^\n]*[Ss]creen time/); assert.match(dec, /it tracks how long you've been on other apps/);
    assert.match(read('SCREEN_MAP.md'), /screen-time\.js/); assert.match(read('ARCHITECTURE.md'), /screen-time-core\.js/); assert.match(read('TESTING.md'), /screen-time-20261216\.test\.cjs/);
});

/* 16 Dec 2026 (the owner's screenshots of the add form: the keyboard up at once, iOS offering to fill in his contact name, a long form) */
test('the add form: usual apps are one tap, no contact autofill, no keyboard at once, the hours are folded away', () => {
    const js = require('fs').readFileSync(require('path').join(__dirname, '..', 'screen-time.js'), 'utf8');
    assert.match(js, /var QUICK = \['TikTok', 'Instagram', 'YouTube'/);
    assert.match(js, /id="stApp" name="stapp" type="text" maxlength="28" autocomplete="off" autocorrect="off" spellcheck="false"/);
    assert.doesNotMatch(js, /id="stName"|name="n"/, 'nothing iOS reads as a person name field');
    for (const ph of ["fNamePh: 'Another app'", "fNamePh: 'Andere App'", "fNamePh: 'Otra app'"]) assert.ok(js.includes(ph), ph);
    assert.doesNotMatch(js, /querySelector\('#stApp'\); if \(i\) \{ try \{ i\.focus/, 'opening the form does not raise the keyboard');
    assert.match(js, /data-st="tq" aria-pressed="false"/);
    assert.match(js, /<details class="st-when"/);
});

/* 16 Dec 2026, later (the owner: "hide the whole thing"): typed-in screen time is off; only this app's own night minutes would be
   left, and that would punish people for using this app */
test('screen time is switched off: no room in the widget room, no global, no night counting, nothing reaches her world', () => {
    const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    const js = rd('screen-time.js'), ward = rd('redesign-ward.js');
    const off = js.indexOf('var OFF = true;\n  if (OFF) return;'), glob = js.indexOf('root.LowiScreenTime = api;'), tick = js.indexOf("D.addEventListener('visibilitychange', tick);");
    assert.ok(off > 0 && off < glob && off < tick, 'the switch sits before the global and before the night counter');
    /* changed 24 Dec 2026 (frame): the list of rooms is ROOMS now (the bar), the switch is the same */
    assert.match(ward, /const SCREEN_ROOM = false;[^\n]*\n\s*if \(SCREEN_ROOM\) ROOMS\.push\('screen'\);/);
    assert.match(rd('world-mood.js'), /W\.LowiScreenTime && W\.LowiScreenTime\.world/, 'her world only listens when the module exists');
});
