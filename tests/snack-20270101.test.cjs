/* 1 Jan 2027. The owner, about one food after the other posted for points: "He wants to get points for the pictures to rank up. We need to fix
   that", and yes to: "Snack" instead of a percent, the points said before sending, no way round it, and "Not a meal" for the owner alone.
   The server's rules run on a real Postgres in tools/sqltest/photo_snack.mjs. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), A = require('../lowi-ampel.js'), F = require('../food-points-core.js'), MD = require('../meal-detail-core.js'), P = require('../photo-penalty.js'), K = require('../ranking-core.js');
const NOW = new Date(2027, 0, 1, 14).getTime(), DAY = F.dayKey(NOW), env = { F, pct: (m, l) => A.raw(m, l), ai: () => false };
const apple = { v: 1, lvl: 'low', items: [{ name: 'Apple', v: 'JA' }] }, plate = { v: 1, lvl: 'low', items: [{ name: 'Salmon', v: 'JA' }, { name: 'Salad', v: 'JA' }] };
function post(S, o) { const x = F.plan(S.ledger, NOW, o); if (x && !S.ledger.some(e => e.eventId === x.eventId)) { S.ledger.push({ ts: NOW, day: DAY, amt: x.amt, src: F.SRC, eventId: x.eventId, pct: x.pct == null ? undefined : x.pct, one: x.one ? 1 : undefined }); S.xp += x.amt; } return S.xp; }
const row = o => Object.assign({ id: 'm1', at: NOW + 1e3, posted: NOW, back: null, lvl: 'low', meal: plate, rest: [] }, o);

test('one plain food has no percent anywhere, its card says Snack; a plate keeps its percent', () => {
  assert.equal(A.of(apple, 'low'), 'snack'); assert.equal(A.pct(apple, 'low'), null); assert.ok(A.raw(apple, 'low') > 80); assert.equal(A.of(plate, 'low'), A.raw(plate, 'low'));
  assert.equal(A.of(null, 'low', 'Karotten'), 'snack', 'an old post without details: by its name'); assert.equal(A.of(null, 'low', 'Carrot soup'), 90); assert.equal(A.of(Object.assign({ snack: true }, plate), 'low'), 'snack', 'the mark decides');
  for (const [l, w] of [['en', 'Snack'], ['de', 'Snack'], ['es', 'Tentempié']]) { const h = A.html({ md: apple, lvl: 'low' }, { size: 's', l }); assert.ok(h.includes('>' + w + '<') && !/%|la-ring/.test(h), h); assert.equal(A.html('snack', { size: 's', l }), h); assert.equal(A.label('snack', l), w); }
  assert.equal(MD.clean({ snack: true, lvl: 'low' }).snack, true); assert.ok(!('snack' in MD.clean({ snack: 1, lvl: 'low' })));
  const pg = MD.pageHTML({ id: 'a', title: 'Apple', lvl: 'low', md: apple }, { l: 'en' }); assert.match(pg, /One food alone is a snack, so it has no percent\./); assert.ok(!/lm-score[\s\S]{0,300}\d\s?%/.test(pg));
});
test('every screen asks the one rule', () => {
  for (const f of ['community-chat.js', 'meal-detail-core.js', 'meal-detail.js', 'follow-meals.js', 'chat-post-save.js']) assert.match(R(f), /\.of\((d|md|post\.md|c\.md|o\.detail),/, f);
  assert.match(R('community-chat.js'), /if\(d&&oneFood\(ai\)\)d\.snack=true;/, 'the mark goes out with the photo');
});
test('the owner says "Not a meal": what the photo had paid more than a snack is taken off, and a real meal later that day still pays in full', () => {
  const S = { xp: 1000, ledger: [] }, w = A.raw(plate, 'low'); post(S, { pct: w }); assert.equal(S.xp, 1000 + F.xpFor(w));
  const r = P.snacks(S, [row()], NOW + 2e3, DAY, env); assert.equal(S.xp, 1010); assert.equal(r.took, F.xpFor(w) - 10); assert.equal(P.snacks(S, [row()], NOW + 3e3, DAY, env).took, 0, 'once');
  assert.equal(F.today(S.ledger, NOW).paid, 10); assert.equal(post(S, { pct: w }), 1000 + F.xpFor(w), 'the same percent pays again'); assert.equal(post(S, { pct: w }), 1000 + F.xpFor(w), 'not twice');
  const e = S.ledger.find(x => x.src === 'snack'); assert.equal(e.amt, 0); assert.equal(K.xpKind(e), 'snack'); assert.equal(K.xpToday(S.ledger, NOW + 9e3), F.xpFor(w));
  P.snacks(S, [row({ back: NOW + 4e3 })], NOW + 5e3, DAY, env); assert.equal(S.xp, 1000 + F.xpFor(w), 'a meal again: the day is worth its best photo, never more');
});
test('a meal again gives back what was taken', () => {
  const S = { xp: 0, ledger: [] }; post(S, { pct: 90 }); const had = S.xp; P.snacks(S, [row({ meal: null })], NOW, DAY, env); assert.equal(S.xp, 10);
  assert.equal(P.snacks(S, [row({ meal: null, back: NOW + 1 })], NOW + 2, DAY, env).gave, had - 10); assert.equal(S.xp, had); assert.equal(F.today(S.ledger, NOW).paid, had); assert.equal(P.snacks(S, [row({ meal: null, back: NOW + 1 })], NOW + 3, DAY, env).gave, 0);
});
test('only the extra of that one photo: another meal of the day keeps its points', () => {
  const S = { xp: 0, ledger: [] }; post(S, { pct: 65 }); post(S, { pct: 90 }); P.snacks(S, [row({ meal: null })], NOW, DAY, env); assert.equal(S.xp, 325, 'the 65 % meal before it stands');
  const T = { xp: 0, ledger: [] }; post(T, { pct: 90 }); P.snacks(T, [row({ meal: null, rest: [{ at: NOW + 5, lvl: 'mid', meal: null, src: '' }] })], NOW, DAY, env); assert.equal(T.xp, 325, 'a lower one posted after it counts now');
  const U = { xp: 0, ledger: [] }; post(U, { pct: 90 }); P.snacks(U, [row({ meal: null, lvl: 'mid' })], NOW, DAY, env); assert.equal(U.xp, 450, 'a photo that was not the best one costs nothing');
  const V = { xp: 0, ledger: [] }; post(V, { pct: 65 }); post(V, { pct: 90 }); P.snacks(V, [row({ id: 'a', meal: null, lvl: 'mid' }), row({ id: 'b', meal: null })], NOW, DAY, env); assert.equal(V.xp, 10, 'both are snacks: one snack a day');
  const Z = { xp: 50, ledger: [] }; P.snacks(Z, [row()], NOW, DAY, env); assert.equal(Z.xp, 50); assert.equal(Z.ledger.length, 0, 'a phone that does not know that day yet books nothing');
});
test('only the owner sees the button; no blame, no message; every word in three languages', () => {
  const J = R('photo-penalty.js'), Q = R('supabase/tx/photo_snack_20270101.sql');
  for (const k of ['kT', 'kS', 'kB', 'konT', 'konS', 'koffB', 'koffT', 'koffS']) { assert.equal(P.T[k].length, 3, k); assert.ok(!/cheat|schummel|betr|tramp|!/i.test(P.T[k].join(' ')), k); }
  assert.deepEqual(P.T.kB, ['Not a meal', 'Keine Mahlzeit', 'No es una comida']); assert.match(J, /\(sn \? 'snack_' : 'penalty_'\) \+ \(give \? 'give' : 'back'\)/);
  for (const f of ['snack_give', 'snack_back', 'snack_state']) assert.match(Q, new RegExp('function public\\.' + f + '\\(p_msg text\\)[\\s\\S]{0,260}is_app_owner\\(\\) then raise exception')); assert.ok(!/net\.http_post/.test(Q), 'nobody is notified');
  const RK = R('ranking.js'); assert.match(RK, /xw_snack: \[/); assert.match(RK, /e\.src !== 'snack' \? '<button/);
});
