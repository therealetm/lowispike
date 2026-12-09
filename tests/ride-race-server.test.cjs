'use strict';
/* 9 Dec 2026, race a friend through the live table (TICKETS.md LS-RIDE-RACE-SERVER): public.ride_races, ride_race_answer,
   ride_race_result (supabase/proposals/ride_races_20261209.sql) and the race-time push (n1-push races.ts, q "race"). ride-race-core.js
   merge / owe / row fed made-up rows; ride-race.js and the push router by their source, checked against the SQL. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../ride-race-core.js');
const rr = read('ride-race.js'), sql = read('supabase/proposals/ride_races_20261209.sql'), push = read('supabase/functions/n1-push/races.ts'), idx = read('index.html'), sw = read('sw.js');
const MIN = 60000, NOW = Date.UTC(2026, 11, 9, 17, 0), AT = NOW + 3 * 3600e3;
const ME = '11111111-1111-4111-8111-111111111111', LINA = '22222222-2222-4222-8222-222222222222', RID = '33333333-3333-4333-8333-333333333333';
const rowOf = o => Object.assign({ id: RID, from_uid: ME, to_uid: LINA, seed: 7, starts_at: new Date(AT).toISOString(), status: 'asked', from_score: null, from_stars: null, from_time: null, to_score: null, to_stars: null, to_time: null }, o);
const names = uid => uid === LINA ? 'Lina' : '';

test('an invitation writes only the columns the server lets it write', () => {
    assert.deepStrictEqual(C.row(LINA, 7, AT), { to_uid: LINA, seed: 7, starts_at: new Date(AT).toISOString() });
    assert.strictEqual(C.row('nope', 7, AT), null); assert.strictEqual(C.row(LINA, 0, AT), null); assert.strictEqual(C.row(LINA, 7, 0), null);
    const g = sql.match(/grant insert \(([^)]*)\) on public\.ride_races to authenticated/); assert.ok(g, 'the grant is in the SQL');
    const allowed = g[1].split(',').map(x => x.trim());
    for (const k of Object.keys(C.row(LINA, 7, AT)).concat(['id'])) assert.ok(allowed.includes(k), k + ' may be written');
    assert.ok(rr.includes("sb.from('ride_races').insert(Object.assign({ id }, o))") && rr.includes("sb.from('ride_races').insert(o).select('id').single()"));
});

test('the rows on the server become the list on this phone: sent, asked, on, no, both results, a race from another phone', () => {
    let l = C.merge([], [rowOf({})], ME, names, NOW);
    assert.deepStrictEqual([l.length, l[0].st, l[0].sid, l[0].with.name, l[0].id], [1, 'sent', RID, 'Lina', C.idOf(7, AT, LINA)], 'a race this phone did not know (sent from another phone of the account)');
    assert.strictEqual(C.stage(l[0], NOW), 'sent');
    const hers = C.merge([], [rowOf({ from_uid: LINA, to_uid: ME })], ME, names, NOW); assert.strictEqual(hers[0].st, 'asked', 'she asked me');
    l = C.merge(l, [rowOf({ status: 'on' })], ME, names, NOW); assert.strictEqual(l[0].st, 'on');
    l = C.merge(l, [rowOf({ status: 'on', from_score: 120, from_stars: 2, from_time: 61.5, to_score: 90, to_stars: 1, to_time: 70 })], ME, names, AT + 3600e3);
    assert.deepStrictEqual([l[0].mine, l[0].theirs], [{ score: 120, st: 2, time: 61.5 }, { score: 90, st: 1, time: 70 }], 'my side is from_*, hers to_*');
    assert.strictEqual(C.stage(l[0], AT + 3600e3), 'done'); assert.strictEqual(C.winner(l[0].mine, l[0].theirs), 'me');
    const them = C.merge([], [rowOf({ from_uid: LINA, to_uid: ME, status: 'on', from_score: 5, to_score: 7 })], ME, names, AT + 60e3);
    assert.deepStrictEqual([them[0].mine.score, them[0].theirs.score], [7, 5], 'invited: my side is to_*');
    assert.strictEqual(C.merge([], [rowOf({ status: 'no' })], ME, names, NOW)[0].st, 'no');
});

test('the note and the row are one race; junk and other people\'s rows change nothing', () => {
    const viaNote = C.apply([], { k: 'i', seed: 7, at: AT }, { uid: LINA, name: 'Lina' }, true, NOW);
    const l = C.merge(viaNote, [rowOf({})], ME, names, NOW); assert.strictEqual(l.length, 1); assert.strictEqual(l[0].sid, RID);
    assert.strictEqual(C.clean(l, NOW)[0].sid, RID, 'kept on the phone'); assert.strictEqual(C.clean([Object.assign({}, l[0], { sid: 'x' })], NOW)[0].sid, undefined);
    assert.deepStrictEqual(C.merge([], [rowOf({ from_uid: LINA, to_uid: '44444444-4444-4444-8444-444444444444' }), rowOf({ id: 'bad' }), null, rowOf({ starts_at: 'never' }), rowOf({ to_uid: ME })], ME, names, NOW), []);
    assert.deepStrictEqual(C.merge([], [rowOf({})], '', names, NOW), [], 'signed out: nothing');
    assert.deepStrictEqual(C.merge([], 'junk', ME, names, NOW), []);
});

test('what the phone still owes the server: an answer given before the row was read, a result inside its two days', () => {
    let l = C.merge([], [rowOf({ from_uid: LINA, to_uid: ME })], ME, names, NOW); l[0].ans = 'yes'; l[0].st = 'on';
    l = C.clean(l, NOW); assert.strictEqual(l[0].ans, 'yes', 'kept until the server has it');
    assert.strictEqual(C.owe(l[0], rowOf({ from_uid: LINA, to_uid: ME }), ME, NOW), 'answer');
    const again = C.merge(l, [rowOf({ from_uid: LINA, to_uid: ME })], ME, names, NOW); assert.strictEqual(again[0].st, 'on', 'my answer is not turned back into a question');
    const done = C.merge(l, [rowOf({ from_uid: LINA, to_uid: ME, status: 'on' })], ME, names, NOW); assert.strictEqual(done[0].ans, undefined, 'the server has it: nothing owed');
    const r = Object.assign({}, done[0], { mine: { score: 40, st: 1, time: 50 } });
    assert.strictEqual(C.owe(r, rowOf({ from_uid: LINA, to_uid: ME, status: 'on' }), ME, AT + MIN), 'result');
    assert.strictEqual(C.owe(r, rowOf({ from_uid: LINA, to_uid: ME, status: 'on' }), ME, AT - MIN), '', 'not before the start');
    assert.strictEqual(C.owe(r, rowOf({ from_uid: LINA, to_uid: ME, status: 'on' }), ME, AT + 49 * 3600e3), '', 'not after two days');
    assert.strictEqual(C.owe(r, rowOf({ from_uid: LINA, to_uid: ME, status: 'on', to_score: 40 }), ME, AT + MIN), '', 'already kept');
    assert.strictEqual(C.owe(r, rowOf({ from_uid: LINA, to_uid: ME, status: 'asked' }), ME, AT + MIN), '', 'invited and not yet "on": the server would refuse');
    assert.strictEqual(C.owe(Object.assign({}, r), rowOf({ status: 'asked' }), ME, AT + MIN), 'result', 'the one who invited may ride even unanswered');
});

test('ride-race.js calls the live functions with the SQL\'s own parameter names', () => {
    const fa = sql.match(/function public\.ride_race_answer\(([^)]*)\)/)[1], fr = sql.match(/function public\.ride_race_result\(([^)]*)\)/)[1];
    for (const p of fa.split(',').map(x => x.trim().split(' ')[0])) assert.ok(rr.includes(p + ':'), 'answer: ' + p);
    for (const p of fr.split(',').map(x => x.trim().split(' ')[0])) assert.ok(rr.includes(p + ':'), 'result: ' + p);
    assert.ok(rr.includes("sb.rpc('ride_race_answer', { p_id: r.sid, p_yes: !!yes })") && rr.includes("sb.rpc('ride_race_result', { p_id: r.sid, p_score:"));
    assert.ok(rr.includes(".select('id,from_uid,to_uid,seed,starts_at,status,from_score,from_stars,from_time,to_score,to_stars,to_time')"), 'reads the account\'s rows (RLS: only its own)');
    assert.ok(rr.includes('sync(true);') && rr.includes('setInterval(() => { if (!D.hidden) sync(false); }, 120000);'), 'on open, and every two minutes while in view');
    assert.ok(rr.includes("writeRow(who.uid, e.at).then(") && rr.includes("await sendNote(S.uid, 'i', e)"), 'the row beside the note; the note stays for older phones');
    assert.ok(!/award|lowi:reward|xp/i.test(rr.replace(/\/\*[\s\S]*?\*\//g, '')), 'no XP');
});

test('the race-time push opens the race page', () => {
    assert.ok(push.includes('q: "race"'), 'the push carries q "race"');
    assert.ok(sw.includes('"?n1go=" + encodeURIComponent(q)') && sw.includes('c.postMessage(d.herbHome ? { n1go: "", herbHome: true } : { n1go: q })'), 'the service worker hands q to the app, cold or warm');
    const i = idx.indexOf('function go(q, tries){'), g = idx.slice(i, idx.indexOf('\n  n.act(q); }', i));
    assert.ok(g.includes('if (q === "race") {') && g.includes('LowiRideRace.open();'), 'index.html go() opens it');
    const rl = g.slice(g.indexOf('if (q === "race")')).split('\n')[0];
    assert.ok(!rl.includes('appFree'), 'on any tab, Home included: appFree() is false on Home, so it would never open there');
    assert.ok(rl.includes('gate-up') && rl.includes('g1-touring'), 'it waits for the start gate and the tour');
    assert.ok(g.indexOf('q === "race"') < g.indexOf('if (!n || !n.appFree())'), 'before the generic actions');
});
