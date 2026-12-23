'use strict';
/* 30 Nov 2026, Emmanuel's spec "Start my day – Daily-for-life Coach": one gold button on the Move screen, a voice coach through the whole
   session station by station; same moves for every age, only the dose changes; limitations swap moves silently; Daily mode at most 25 min;
   all content in editable JSON; tests, retest every 30 days, auto-progression, done screen with a share card, body avatar (simulation). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../coach-core.js');
const LIB = JSON.parse(read('coach-library.json'));
const CO = read('coach.js'), GYM = read('gym-room.js'), IDX = read('index.html'), SW = read('sw.js'), CSS = read('coach.css');
const X = C.byId(LIB);
const P = (o) => Object.assign({ level: 2, limits: [], equip: ['dumbbells', 'band', 'treadmill'], mode: 'daily' }, o);

test('the library is the spec: every exercise with its block, dose per level, muscles, pillar, requires, alternatives and three languages', () => {
    const ids = ['ankle_pumps', 'heel_slides', 'bridge_heel_slides', 'glute_bridge', 'side_lying_leg_lift', 'hip_90_90', 'knee_drop_twist', 'kneeling_ankle_sitback', 'deep_squat_hold', 'heels_up_squat', 'lateral_lunge', 'adductor_slides', 'sit_to_stand', 'seated_knee_extension', 'seated_march', 'seated_torso_rotation', 'seated_ankle_circles', 'wall_sit', 'tib_raise', 'calf_raise', 'banded_tke', 'wall_rotation', 'single_leg_balance', 'single_leg_balance_squat', 'wall_pushup', 'pogo_hops', 'walk_block', 'heel_to_toe', 'knee_over_toe_split_squat', 'single_leg_rdl', 'db_hip_thrust', 'single_leg_calf_raise', 'falling_towers', 'dead_bug', 'one_arm_row', 'one_arm_floor_press', 'one_arm_shoulder_press', 'lateral_raise', 'db_curl', 'overhead_triceps_ext', 'legs_up_wall', 'dead_hang'];
    for (const id of ids) {
        const e = X[id]; assert.ok(e, id);
        for (const k of ['name', 'station', 'block', 'type', 'dose', 'primary_muscles', 'secondary_muscles', 'pillar', 'requires', 'alternatives', 'cue', 'min_level']) assert.ok(k in e, id + ' ' + k);
        assert.ok(['strength', 'cardio', 'balance', 'floor_to_stand', 'mobility'].includes(e.pillar), id);
        assert.ok(e.i18n.de.name && e.i18n.de.cue && e.i18n.es.name && e.i18n.es.cue, id + ' DE/ES');
        for (const a of e.alternatives) assert.ok(X[a], id + ' -> ' + a);
        assert.ok(['L1', 'L2', 'L3'].some(l => C.parseDose(e.dose[l])), id + ' has a dose');
    }
    assert.deepStrictEqual(X.sit_to_stand.dose, { L1: '10', L2: '12, 3s down', L3: '20, 5s down' });
    assert.deepStrictEqual(X.sit_to_stand.alternatives, ['seated_knee_extension']);
});

test('dose strings read right', () => {
    assert.deepStrictEqual([C.parseDose('12, 3s down').reps, C.parseDose('12, 3s down').down], [12, 3]);
    const s = C.parseDose('3 × 8–12/arm'); assert.deepStrictEqual([s.sets, s.lo, s.hi, s.perSide, s.perArm], [3, 8, 12, true, true]);
    assert.strictEqual(C.parseDose('30 s/side eyes closed').hold, 30);
    assert.strictEqual(C.parseDose('5 min').hold, 300);
    assert.strictEqual(C.parseDose('–'), null);
});

test('Daily mode: the spec order (Bed, Mobility, Chair, Wall, Walk) and never more than 25 minutes, at every level, with every limitation and option', () => {
    const d = C.build(LIB, P({ level: 2 }), {}, new Date(2026, 10, 30));
    const blocks = [...new Set(d.steps.map(s => s.block))]; assert.deepStrictEqual(blocks, ['bed', 'mobility', 'chair', 'wall', 'walk']);
    assert.ok(d.steps.some(s => s.id === 'bridge_heel_slides') && d.steps.some(s => s.id === 'heels_up_squat') && d.steps.some(s => s.id === 'single_leg_balance_squat'), 'L2 variations');
    assert.ok(C.build(LIB, P({ level: 1 }), {}).steps.some(s => s.id === 'heel_slides'), 'L1 heel slides');
    assert.ok(C.build(LIB, P({ level: 3 }), {}).steps.some(s => s.id === 'pogo_hops'), 'L3 pogo hops');
    assert.ok(!C.build(LIB, P({ level: 2 }), {}).steps.some(s => s.id === 'pogo_hops'));
    const a = C.build(LIB, P(), {}, new Date(2026, 10, 30)).steps.map(s => s.id), b = C.build(LIB, P(), {}, new Date(2026, 11, 1)).steps.map(s => s.id);
    assert.ok((a.includes('lateral_lunge') !== b.includes('lateral_lunge')) && !(a.includes('lateral_lunge') && a.includes('adductor_slides')), 'lateral lunge OR adductor slides, by day, never both');
    for (const L of [1, 2, 3]) for (const lim of [[], ['knees'], ['left_arm'], ['balance'], ['lower_back'], ['legs'], ['wheelchair']]) for (const eq of [[], ['dumbbells', 'band']]) for (const o of [{}, { hang: true, cooldown: true }])
        assert.ok(C.build(LIB, P(Object.assign({ level: L, limits: lim, equip: eq }, o)), {}).est <= C.DAILY_MAX_S, [L, lim, eq, JSON.stringify(o)].join(' '));
});

test('Split mode: warm-up, Day A legs / Day B upper body, 3 sets with 90 s rest, finisher walk; A, B, A, B and a missed day continues', () => {
    const A = C.build(LIB, P({ mode: 'split' }), { splitNext: 'A' }), B = C.build(LIB, P({ mode: 'split' }), { splitNext: 'B' });
    assert.strictEqual(A.kind, 'A'); assert.strictEqual(B.kind, 'B');
    assert.deepStrictEqual(A.steps.filter(s => s.block === 'day_a').map(s => s.id), ['knee_over_toe_split_squat', 'single_leg_rdl', 'db_hip_thrust', 'single_leg_calf_raise', 'falling_towers', 'dead_bug']);
    assert.deepStrictEqual(B.steps.filter(s => s.block === 'day_b').map(s => s.id), ['one_arm_row', 'one_arm_floor_press', 'one_arm_shoulder_press', 'lateral_raise', 'db_curl', 'overhead_triceps_ext']);
    const row = B.steps.find(s => s.id === 'one_arm_row'); assert.deepStrictEqual([row.sets, row.rest, row.lo, row.hi, row.sides], [3, 90, 8, 12, 2]);
    assert.strictEqual(A.steps[A.steps.length - 1].id, 'walk_block');
    assert.strictEqual(C.defaultMode('muscle'), 'split'); assert.strictEqual(C.defaultMode('healthy'), 'daily');
});

test('limitations never show a move the person cannot do; one-arm moves run on the working arm only; the coach never names the limitation', () => {
    for (const lim of [['wheelchair'], ['knees'], ['left_arm'], ['right_arm'], ['lower_back'], ['legs']]) for (const mode of ['daily', 'split']) for (const sp of ['A', 'B']) {
        const prof = P({ mode, limits: lim, level: 3, hang: true }), s = C.build(LIB, prof, { splitNext: sp });
        for (const st of s.steps) assert.ok(C.can(X[st.id], prof), lim + ' ' + st.id);
    }
    const w = C.build(LIB, P({ limits: ['wheelchair'] }), {}); assert.ok(w.steps.every(s => !(X[s.id].requires || []).some(r => ['standing', 'kneeling', 'jumping', 'floor'].includes(r))));
    const k = C.build(LIB, P({ limits: ['knees'], level: 3 }), {}); assert.ok(!k.steps.some(s => ['kneeling_ankle_sitback', 'pogo_hops', 'heels_up_squat'].includes(s.id)));
    const one = C.build(LIB, P({ mode: 'split', limits: ['left_arm'] }), { splitNext: 'B' }); const r = one.steps.find(s => s.id === 'one_arm_row'); assert.deepStrictEqual([r.sides, r.side], [1, 'right']);
    assert.ok(!C.build(LIB, P({ limits: ['left_arm'], hang: true, level: 3 }), {}).steps.some(s => s.id === 'dead_hang'), 'both_arms hidden');
    const bal = C.build(LIB, P({ limits: ['balance'], level: 3 }), {}); assert.ok(bal.steps.every(s => !s.dose.eyes), 'no eyes-closed with balance care');
    assert.ok(!C.build(LIB, P({ equip: [] }), {}).steps.some(s => s.id === 'banded_tke'), 'no band, no banded move');
    for (const k2 of ['left_arm', 'right_arm', 'knees', 'wheelchair', 'lower_back']) assert.doesNotMatch(CO.split('function blocks(steps)')[1].split('const PARTS')[0], new RegExp("t\\('l_" + k2), 'the session never names ' + k2);
});

test('auto-progression: top of the range and Easy adds weight and resets reps; Right adds a rep; Hard keeps it', () => {
    const st = { lo: 8, hi: 12, target: 12, weight: 10 };
    assert.deepStrictEqual((({ w, target }) => ({ w, target }))(C.progress({}, st, [1, 2, 3].map(() => ({ reps: 12, w: 10, rating: 'easy' })))), { w: 12, target: 8 });
    assert.strictEqual(C.progress({}, Object.assign({}, st, { target: 9 }), [1, 2, 3].map(() => ({ reps: 9, w: 10, rating: 'right' }))).target, 10);
    assert.deepStrictEqual((({ w, target }) => ({ w, target }))(C.progress({}, Object.assign({}, st, { target: 9 }), [{ reps: 9, rating: 'hard' }, { reps: 7, rating: 'right' }])), { w: 10, target: 9 });
    assert.strictEqual(C.incFor(6), 1); assert.strictEqual(C.incFor(12), 2);
    assert.match(CO, /if \(st\.weight\) parts\.push\(st\.weight \+ ' ' \+ t\('kg'\)\);/, 'the weight and the reps to beat are shown with the move');
});

test('baseline tests: floor score, balance, 30-s sit-to-stand, 3-min walk -> 4 bars and a starting level; retest after 30 days', () => {
    assert.strictEqual(C.floorScore(1, 1), 8.5);
    assert.strictEqual(C.testScores({ floor: 4, balL: false, balR: false, sts: 6, steps: 180 }, 70).level, 1);
    assert.strictEqual(C.testScores({ floor: 7, balL: true, balR: false, sts: 13, steps: 280 }, 40).level, 2);
    assert.strictEqual(C.testScores({ floor: 10, balL: true, balR: true, sts: 22, steps: 380 }, 30).level, 3);
    assert.ok(C.retestDue([{ at: Date.now() - 31 * 864e5 }])); assert.ok(!C.retestDue([{ at: Date.now() - 5 * 864e5 }]));
    assert.match(CO, /list: \['intro'\]\.concat\(wc \|\| kn \? \[\] : \['floor'\], wc \? \[\] : \['balance', 'sts', 'walk'\], \['results'\]\)/, 'floor test skipped for wheelchair / knees');
});

test('the week: hard sets per muscle and their colours; the level-up question after a week of easy sets', () => {
    const now = Date.now(), sess = [0, 1, 2].map(d => ({ at: now - d * 864e5, day: 100 - d, items: [{ id: 'one_arm_row', sets: [1, 2, 3, 4].map(() => ({ rating: 'easy' })) }] }));
    const w = C.weekSets(LIB, sess, now); assert.strictEqual(w.lats, 12); assert.strictEqual(C.setColor(w.lats), 'gold');
    assert.deepStrictEqual([C.setColor(3), C.setColor(7), C.setColor(15), C.setColor(25)], ['gray', 'light', 'gold', 'red']);
    assert.ok(C.suggestLevel(sess, 1, now)); assert.ok(!C.suggestLevel(sess, 3, now));
    const s1 = C.shape({ height: 180, weight: 82 }, w, null, now), s2 = C.shape({ height: 180, weight: 120 }, w, s1, now + 864e5);
    assert.strictEqual(s2, s1, 'the body changes at most once a week');
});

test('the screens: one gold Start my day above the machines, the TODAY target is today\'s session, all in three languages', () => {
    /* 24 Dec 2026 (the rooms redesign): the room draws its own one big "Start my day" (the rooms' filled button, not gold) from what
       the coach tells it (LowiCoach.front()); the tap still goes to the coach (data-coach="start") */
    assert.match(GYM, /W\.LowiCoach && W\.LowiCoach\.front \? W\.LowiCoach\.front\(\) : null/);
    assert.match(GYM, /<button type="button" class="wk-pri wk-day" data-coach="start">/);
    assert.match(CO, /W\.LowiCoach = \{ heroHTML, front, goal, start, play,/);
    /* 24 Dec 2026 (tester: "3 of 10 minutes" in Workout, "4 of 20 minutes" on Today; there must be ONE number and ONE goal): the
       TODAY target is no longer the coach's session length, it is Today's own rule and goal (my-stats-core.js, 20 minutes) */
    assert.match(GYM, /const tm = todayMove\(c\), moved = tm\.moved, goal = tm\.goal/); assert.ok(!/LowiCoach\.goal\(\)/.test(GYM));
    assert.match(IDX, /<link rel="stylesheet" data-tb-keep href="coach\.css\?v=[^"]+"><script src="coach-core\.js\?v=[^"]+"><\/script><script src="coach\.js\?v=[^"]+"><\/script>/);
    assert.match(SW, /STATIC\.push\("coach\.css", "workout-room\.css", "coach-core\.js", "coach\.js", "coach-library\.json"\)/, 'works offline (24 Dec 2026: with the full-screen pages\' sheet)');
    assert.match(CO, /fetch\(url, \{ cache: 'no-cache' \}\)/, 'content updates without an app update');
    assert.match(CO, /<span class="co-simt">' \+ esc\(t\('sim'\)\)/, 'the body is labelled Simulation');
    for (const [k, v] of Object.entries(require('vm').runInNewContext('(' + CO.match(/const T = (\{[\s\S]*?\n    \});/)[1] + ')'))) assert.ok(Array.isArray(v) && v.length === 3 && v.every(Boolean), k);
    assert.match(CSS, /prefers-reduced-motion: reduce/);
});

/* 30 Nov 2026, evening, Emmanuel (screenshots of the coach screen next to the Move player): "what you made is ... so confusing. We already
   had a good one where we could actually see our coach basically doing the things ... just use what we already have ... the stick man ...
   We don't even have to read ... We can just look ... if the people want to, they can do each one separately or the whole set ... If I
   update the muscle man, it updates for all of them in ... my whole fitness virtual gym." */
test('the routine plays in the gym\'s own player with the one stick figure; every exercise names a figure move that exists', () => {
    assert.doesNotMatch(CO, /function liveStart|class="co-live|data-coach="rate"/, 'no separate coach screen any more');
    assert.match(CO, /W\.MOVE\.play\(\{ blocks: B \}, name, r => played\(s, steps, B, r, !part\)\)/);
    assert.match(IDX, /window\.MOVE = \{play:\(plan, name, onDone\) => start\("coach", 0, \{plan, name, onDone\}\),/);
    assert.match(IDX, /const plan = opts\.plan \? \(function \(pl\)/, 'the player takes a ready routine');
    assert.match(IDX, /\$\("#mv-name"\)\.textContent = b\.n \|\| /, 'with the coach\'s own names and cues');
    const moves = new Set([...IDX.matchAll(/\n  ([a-z_]+): \{n:"/g)].map(m => m[1]));
    for (const e of LIB.exercises) assert.ok(moves.has(e.figure), e.id + ' -> figure ' + e.figure);
    for (const ph of X.walk_block.phases) if (ph.figure) assert.ok(moves.has(ph.figure), ph.figure);
    assert.match(IDX, /else if \(tread && base === "walk"\) p = /, 'standing moves never stand on the treadmill');
    const MP = read('move-player.js'); for (const k of ['squat_hold', 'wall_sit', 'calf_stand', 'split_squat', 'wall_push', 'row_bent']) assert.match(MP, new RegExp(k + ": '"), 'body zone for ' + k);
});

test('one part on its own: Bed, Mobility, Chair, Wall, Weights, Walk under Start my day, each plays only its station', () => {
    assert.match(CO, /const PARTS = \[\['bed', \['bed'\]\], \['mobility', \['mobility', 'warmup'\]\], \['chair', \['chair'\]\], \['wall', \['wall', 'optional', 'cooldown'\]\], \['weights', \['day_a', 'day_b'\]\], \['walk', \['walk', 'finisher'\]\]\];/);
    assert.match(CO, /data-coach="part" data-v="' \+ k \+ '"/);
    assert.match(CO, /if \(a === 'part'\) return play\(v\);/);
    assert.match(CO, /if \(whole && s\.kind !== 'daily' && \(r\.complete \|\| \(r\.elapsed \|\| 0\) >= total \* 0\.5\)\) ST\.splitNext/, 'only the whole routine moves the A/B day on');
});

test('the blocks: every set and side is one block the figure shows, with short rests; the walk keeps its phases', () => {
    const W = { LowiCoachCore: C, LowiFig: { MOVES: new Proxy({}, { get: (o, k) => ({ base: /bed|bridge|heel_slide|side_leg|twist|ankle_pump|dead_bug|chest_press|legs_up/.test(k) ? 'bed' : 'stand' }) }) }, localStorage: { getItem: () => null, setItem() { } } };
    const D = { createElement: () => ({ style: {}, setAttribute() { }, classList: { add() { } } }), addEventListener() { }, querySelector: () => null, documentElement: { lang: 'en', classList: { add() { }, remove() { } } }, body: { appendChild() { } } };
    W.fetch = () => Promise.resolve({ ok: true, json: () => LIB }); W.speechSynthesis = null;
    new Function('window', 'document', 'fetch', 'URL', CO.replace("(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null)", '(window, document)'))(W, D, W.fetch, function (u) { this.href = u; });
    const s = C.build(LIB, P({ mode: 'split' }), { splitNext: 'B' }), B = W.LowiCoach._blocks(s.steps);
    const row = B.filter(b => b.cid === 'one_arm_row' && b.type === 'work'); assert.strictEqual(row.length, 6, '3 sets x 2 arms');
    assert.ok(B.some(b => b.type === 'rest' && b.dur === 90), '90 s rest between sets');
    const walk = B.filter(b => b.cid === 'walk_block'); assert.deepStrictEqual(walk.map(b => b.dur), [60, 180, 60]);
    assert.ok(B.every(b => b.move && b.dur > 0));
});

test('content rules: no spot fat-loss, no life-extension claims; mobility helps joints and range of motion', () => {
    const all = JSON.stringify(LIB) + CO;
    assert.doesNotMatch(all, /belly fat|burn fat|fat loss|extend (your )?life|longer life|live longer/i);
    assert.match(CO, /mob: \['Helps joints and range of motion\.'/);
});
