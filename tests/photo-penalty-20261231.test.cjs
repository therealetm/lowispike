/* 31 Dec 2026. The owner, about the same packed meal posted twice: "he gets a penalty. Send him a notification that he gets a penalty, and he
   gets 100 points deducted, and he has to remove the image to get his points back", and on "Report message": "Just the admin can do that."
   photo-penalty.js, n1-push penalty.ts, supabase/tx/photo_penalty_20261231.sql (its rules run on a real Postgres in
   tools/sqltest/photo_penalty.mjs). Fixture people only. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P = require('../photo-penalty.js'), K = require('../ranking-core.js'), J = R('photo-penalty.js'), SQL = R('supabase/tx/photo_penalty_20261231.sql'), PUSH = R('supabase/functions/n1-push/penalty.ts'), IDX = R('supabase/functions/n1-push/index.ts');
const NOW = new Date(2026, 11, 31, 14, 10).getTime(), row = o => Object.assign({ id: 'm2', amt: 100, pic: '', at: NOW - 6e4, back: null }, o);

test('100 XP go once, come back once, on every phone of the account', () => {
  const S = { xp: 640, ledger: [{ ts: NOW - 36e5, amt: 500, src: 'community-photo' }] };
  assert.deepEqual(P.settle(S, [row()], NOW, '2026-12-31'), { took: 100, gave: 0 }); assert.equal(S.xp, 540);
  assert.deepEqual(P.settle(S, [row()], NOW + 1, '2026-12-31'), { took: 0, gave: 0 }); assert.equal(S.ledger.length, 2); assert.equal(S.ledger[1].amt, 0, 'it is no earned XP'); assert.equal(S.ledger[1].pen, 100);
  assert.deepEqual(P.settle(S, [row({ back: NOW + 5 })], NOW + 6, '2026-12-31'), { took: 0, gave: 100 }); assert.equal(S.xp, 640);
  assert.deepEqual(P.settle(S, [row({ back: NOW + 5 })], NOW + 7, '2026-12-31'), { took: 0, gave: 0 }); assert.equal(S.xp, 640); assert.equal(S.ledger.length, 2, 'the entry stays, so nothing is returned twice');
  P.settle(S, [row({ at: NOW + 9 })], NOW + 10, '2026-12-31'); assert.equal(S.xp, 540, 'given again after it was taken back: a new one');
});
test('never below zero, and only what was really taken comes back', () => {
  const S = { xp: 40, ledger: [] }; assert.equal(P.settle(S, [row()], NOW, 'd').took, 40); assert.equal(S.xp, 0); assert.equal(P.settle(S, [row({ back: 1 })], NOW, 'd').gave, 40); assert.equal(S.xp, 40);
  const T = { xp: 40, ledger: [] }; P.settle(T, [row({ back: 1 })], NOW, 'd'); assert.equal(T.xp, 40, 'over before this phone ever knew'); assert.equal(T.ledger.length, 0);
  assert.deepEqual(P.settle({ xp: 1 }, [row()], NOW, 'd'), { took: 0, gave: 0 }); assert.deepEqual(P.settle(S, 'x', NOW, 'd'), { took: 0, gave: 0 });
});
test('Your XP lists it, the day and the line under your place count it, and forget it when it is given back', () => {
  const L = [{ ts: NOW - 36e5, amt: 500, src: 'community-photo', eventId: 'a' }, { ts: NOW, amt: 0, pen: 100, src: 'penalty', eventId: 'penalty:m2:1' }], B = [L[0], Object.assign({ back: NOW + 1 }, L[1])];
  assert.equal(K.xpToday(L, NOW + 5), 400); assert.equal(K.xpToday(B, NOW + 5), 500); assert.equal(K.xpLast(L).amt, -100); assert.equal(K.xpLast(B).amt, 500);
  const g = K.xpList(L, NOW + 5, 60); assert.equal(g[0].sum, 400); assert.equal(g[0].rows.length, 2); assert.equal(K.xpList(B, NOW + 5, 60)[0].sum, 500);
  assert.equal(K.xpKind(L[1]), 'pen'); assert.equal(K.xpKind(B[1]), 'penback'); assert.equal(K.pace(L, NOW + 5), Math.round(500 / 7), 'what was earned stays what was earned');
  const RK = R('ranking.js'); assert.match(RK, /xw_pen: \[/); assert.match(RK, /data-lpp="open"/); assert.match(J, /LowiRanking\.closeXp\(\)/);
});
test('it stands first on Report message, for the owner alone, and only on a meal photo', () => {
  const c = R('community-chat.js'); assert.match(c, /const ph=isAdmin\(\)&&W\.LowiPhotoPenalty&&!m\.bot\?photoOf\(m\):null;/); assert.match(c, /sheet\(\(ph&&ph\.meal\?W\.LowiPhotoPenalty\.ownerHTML\(mid,m\.by\):''\)\+'<h2>'\+tr\('report'\)/);
  for (const f of ['penalty_give', 'penalty_back', 'penalty_state']) { const b = SQL.split('function public.' + f + '(')[1].split('end $$;')[0]; assert.match(b, /auth\.uid\(\) is null or not public\.is_app_owner\(\) then raise exception 'owner only'/, f); }
  assert.match(SQL, /revoke all on public\.photo_penalties from public, anon, authenticated;/); assert.match(SQL, /revoke all on function public\.penalty_xp\(uuid, int\) from public, anon, authenticated;/); assert.match(SQL, /where p\.user_id = auth\.uid\(\)/);
});
test('the photo gone is enough: the XP come back by themselves', () => {
  assert.match(SQL, /create trigger photo_penalty_end after delete on public\.messages/); const b = SQL.split('function public.photo_penalty_end()')[1].split('end $$;')[0]; assert.match(b, /exception when others then null;/, 'deleting a post never fails because of this'); assert.match(b, /penalty_xp\(r\.user_id, r\.amt\)/);
  assert.match(J, /from\('messages'\)\.delete\(\)\.eq\('id', id\)\.eq\('user_id', uid\(\)\)/);
});
test('the notification: only that person, not at night, once, and a tap opens the page', () => {
  assert.match(PUSH, /!on\(r, "c"\)/); assert.match(PUSH, /return !quiet\(L\.h, qs, qe\)/); assert.match(PUSH, /q: "penalty"/); const b = IDX.split('async function penalties()')[1].split('\n}')[0];
  assert.match(b, /uid=eq\." \+ x\.user_id/); assert.ok(b.indexOf('method: "PATCH"') > 0 && b.indexOf('method: "PATCH"') < b.indexOf('await push('), 'claimed before it is sent'); assert.match(IDX, /if \(b\.a === "penalty"\) return J\(await penalties\(\)\);/);
  assert.match(IDX, /try \{ await penalties\(\); \}[^\n]*\n(?:[^\n]*await kitchens\(\);[^\n]*\n)?\s*if \(AUTO_OFF/, 'the cron sends what had to wait'); assert.match(R('lis-push.js'), /q === "penalty"/);
});
test('in the app: one red card once, away from the game, the camera and the start', () => {
  assert.match(J, /tell\(evId\(r\)\); W\.LowiNotice\.show\(t\('nS'/); for (const c of ['gate-up', 'lr-on', 'rd-camon', 'g1-touring']) assert.ok(J.includes("'" + c + "'"), c); assert.ok(!/setInterval/.test(J));
  assert.match(R('index.html'), /<script src="photo-penalty\.js\?v=[\d-]+"><\/script>/); assert.match(R('sw.js'), /STATIC\.push\("photo-penalty\.js"\)/);
});
test('three languages, plain and never unkind', () => {
  for (const k in P.T) { assert.equal(P.T[k].length, 3, k); for (const s of P.T[k]) assert.ok(s && !/[\u2014!]|cheat|betr\u00fcg|schumm|tramp/i.test(s), k + ': ' + s); }
  for (const l of ['en', 'de', 'es']) assert.match(PUSH, new RegExp('\\b' + l + ': \\["')); assert.ok(!/cheat|betr\u00fcg/i.test(PUSH));
});
