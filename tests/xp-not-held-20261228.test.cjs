'use strict';
/* 28 Dec 2026 (Emmanuel, with a young player's screenshot of the Ranking: "the 8 year old is crying about his points"). On his phone the
   four people above him all stood at exactly 2,000 XP. Cause: the app wrote its profile row with an upsert, and the server's fair-play
   trigger cut a NEW row's XP to 2,000 on the INSERT half of every upsert. The app now updates an existing row, and the corrected server
   rule went on the server the same day (the owner allowed that one deploy). */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const APP = R('index.html'), OLD = R('supabase/proposals/leaderboard_fairplay_20261023.sql'), NEW = R('supabase/tx/xp_not_held_20261228.sql');
const body = s => { const a = s.indexOf('as $$', s.indexOf('create or replace function public.profiles_fairplay()')) + 5; return s.slice(a, s.indexOf('$$;', a)); };
const print = s => crypto.createHash('md5').update(s.replace(/\s+/g, ' ')).digest('hex');
const noNotes = s => s.split('\n').map(l => l.replace(/--.*$/, '')).join('\n');

function writer() { const a = APP.indexOf('async function writeProfile(sb, uid, body){'), b = APP.indexOf('return r; }', a) + 'return r; }'.length;
  assert.ok(a > 0 && b > a, 'writeProfile is in the app'); return new Function(APP.slice(a, b) + '; return writeProfile;')(); }
function fake(o) { const calls = [];
  return { calls, from(t) { return {
    update(b) { calls.push(['update', t, b]); return { eq(k, v) { calls.push(['eq', k, v]); return { select() { return Promise.resolve(o.update); } }; } }; },
    upsert(b) { calls.push(['upsert', t, b]); return Promise.resolve(o.upsert || { error: null }); } }; } }; }

test('a row that exists is updated, never upserted: the server\'s new-row rule cannot cut its XP', async () => {
  const sb = fake({ update: { error: null, data: [{ id: 'u1' }] } });
  const r = await writer()(sb, 'u1', { id: 'u1', xp: 5200, lv: 7, updated_at: 'now' });
  assert.equal(r.error, null);
  assert.deepEqual(sb.calls.map(c => c[0]), ['update', 'eq'], 'one update, no upsert');
  assert.deepEqual(sb.calls[0], ['update', 'profiles', { xp: 5200, lv: 7, updated_at: 'now' }], 'the XP goes out as it is, and the id is not rewritten');
  assert.deepEqual(sb.calls[1], ['eq', 'id', 'u1'], 'only the person\'s own row');
});

test('a row that is not there yet is created once; a failed update never falls through to an upsert', async () => {
  const sb = fake({ update: { error: null, data: [] } });
  await writer()(sb, 'u2', { id: 'u2', xp: 40, lv: 1 });
  assert.deepEqual(sb.calls.map(c => c[0]), ['update', 'eq', 'upsert'], 'update finds nothing, then the row is created');
  assert.deepEqual(sb.calls[2][2], { id: 'u2', xp: 40, lv: 1 }, 'the new row carries its id');
  const bad = fake({ update: { error: { message: 'offline' }, data: null } });
  const r = await writer()(bad, 'u3', { id: 'u3', xp: 9000 });
  assert.ok(r.error, 'the error comes back so the next change tries again');
  assert.deepEqual(bad.calls.map(c => c[0]), ['update', 'eq'], 'no upsert after a failed update');
});

test('the app\'s one profile write goes through writeProfile', () => {
  assert.match(APP, /const r = await writeProfile\(sb, uid, Object\.assign\(\{updated_at:new Date\(\)\.toISOString\(\)\}, row\)\); if \(r\.error\) lastProf = "";/);
  assert.equal((APP.match(/from\("profiles"\)\.upsert\(/g) || []).length, 1, 'the only upsert of a profile row is the create inside writeProfile');
});

test('what was wrong is on record: the old rule cut a new row to 2,000 and ran on every upsert', () => {
  const o = noNotes(body(OLD));
  assert.match(o, /xp_day\s+constant int := 1000;/);
  assert.match(o, /elsif new\.xp is not null and new\.xp > xp_day \* 2 then\s+new\.xp := xp_day \* 2;/, 'the INSERT half: at most 2,000');
  assert.match(OLD, /28 Dec 2026: as written here the all-time XP part held everyone above 2,000 XP at exactly 2,000/);
});

test('the corrected rule keeps XP between 0 and the board\'s own ceiling, with no limit per day, per write or for a new row', () => {
  const n = noNotes(body(NEW));
  const max = +(/XP_MAX = (\d+)/.exec(R('ranking-core.js')) || [])[1];
  assert.ok(max >= 1000000, 'the board has a ceiling');
  assert.match(n, new RegExp('xp_max\\s+constant int := ' + max + ';'), 'the same ceiling as the board');
  assert.match(n, /if new\.xp is not null then new\.xp := greatest\(0, least\(xp_max, new\.xp\)\); end if;/);
  assert.doesNotMatch(n, /xp_day|since|tg_op/, 'no daily rule, no new-row rule');
  assert.doesNotMatch(n, /\braise\b/, 'the trigger itself never raises, so a normal sync never fails');
});

test('everything else in the trigger is word for word as before', () => {
  const part = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i > 0 && j > i, a); return s.slice(i, j); };
  const o = body(OLD), n = body(NEW);
  assert.equal(part(n, '  -- week sunbeams', 'end '), part(o, '  -- week sunbeams', 'end '), 'the week and month sunbeam rules');
  assert.equal(part(n, 'begin\n', '  -- all-time XP'), part(o, 'begin\n', '  -- all-time XP'), 'who is exempt, updated_at and the level rule');
  assert.match(NEW, /language plpgsql set search_path = '' as \$\$/);
  assert.doesNotMatch(NEW, /drop trigger|create trigger|drop function|\bdelete\b|update public\.profiles/i, 'it only replaces the function; no row is edited');
  assert.doesNotMatch(NEW, /service_role|eyJ|sb_secret|password/i, 'no secrets');
});

test('it replaces only the text it was written against, and is safe to run twice', () => {
  const guard = /h not in \('([0-9a-f]{32})', '([0-9a-f]{32})'\)/.exec(NEW);
  assert.ok(guard, 'the guard is there');
  assert.equal(guard[1], print(body(OLD)), 'the first print is the rule that runs today');
  assert.equal(guard[2], print(body(NEW)), 'the second print is its own text');
  assert.ok(NEW.indexOf('raise exception') < NEW.indexOf('create or replace function'), 'the guard runs before anything is replaced');
  assert.match(NEW, /On the server since 28 Dec 2026 \(the owner allowed this one deploy; it answered old_rule 0, new_rule 76\)/);
});
