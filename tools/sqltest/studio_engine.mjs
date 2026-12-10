/* The Studio engine SQL (supabase/tx/studio_engine_20261210.sql) on a real Postgres in memory.
   Not part of `node --test` (the app has no npm dependencies). Run it by hand before changing that SQL:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/studio_engine.mjs . && REPO=<repo> node studio_engine.mjs
   It builds a stand-in for Supabase (roles with Supabase's default grants, auth.uid()), runs the _pre file, the SQL twice, then the
   _check file (every answer must be true), and checks as owner, member and guest: a member reads only their own run, a guest reads
   nothing, nobody but the service role writes either table, and nobody but the service role reads the blueprints. */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows;
const x = s => db.exec(s);
await x(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;      -- as Supabase does: everything
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
create schema auth;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
`);
const file = f => fs.readFileSync(R + f, 'utf8');
const U = { owner: '00000000-0000-4000-8000-000000000001', member: '00000000-0000-4000-8000-000000000002', other: '00000000-0000-4000-8000-000000000003' };
const claims = k => JSON.stringify({ sub: U[k], role: 'authenticated' });
async function as(k, sql) {   // run as that person, like PostgREST does
  await x(`set role ${k === 'out' ? 'anon' : 'authenticated'}; select set_config('request.jwt.claims', '${k === 'out' ? '{}' : claims(k)}', false);`);
  try { return await q(sql); } finally { await x(`reset role; select set_config('request.jwt.claims', '', false);`); }
}
const sr = async sql => { await x('set role service_role'); try { return await q(sql); } finally { await x('reset role'); } };
const refused = async (k, sql) => { try { await as(k, sql); return false; } catch (_e) { return true; } };
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

console.log('--- before');
const pre = (await db.exec(file('tx/studio_engine_pre_20261210.sql'))).pop().rows[0];
console.log(JSON.stringify(pre));
ok(pre.blueprints_already_there === false && pre.runs_already_there === false, 'pre: nothing there yet');
ok(pre.auth_uid_exists === true && pre.server_bypasses_rls === true, 'pre: auth.uid() and the service role are there');

console.log('--- apply the engine SQL, twice');
const first = (await db.exec(file('tx/studio_engine_20261210.sql'))).pop().rows[0];
ok(first.blueprints_ready && first.runs_ready, 'the SQL answers yes/no only: both tables ready');
await sr(`insert into public.studio_runs (id, subject, uid, kind, status, events) values
  ('10000000-0000-4000-8000-000000000001', 'owner', '${U.owner}', 'broll', 'done', '[{"type":"start","seq":1,"t":0}]'),
  ('10000000-0000-4000-8000-000000000002', '${U.member}', '${U.member}', 'broll', 'run', '[]'),
  ('10000000-0000-4000-8000-000000000003', '${U.other}', '${U.other}', 'spoken', 'stop', '[]'),
  ('10000000-0000-4000-8000-000000000004', 'selftest', null, 'broll', 'done', '[]')`);
await sr(`insert into public.studio_blueprints (key, kind, src, data, model) values ('bp1:${'a'.repeat(64)}', 'bp', 'V1', '{"pattern":"reframe"}', 'm');`);
await db.exec(file('tx/studio_engine_20261210.sql'));
ok((await sr('select count(*)::int n from public.studio_runs'))[0].n === 4, 'the second run keeps every row (no data loss)');
ok((await sr('select count(*)::int n from public.studio_blueprints'))[0].n === 1, 'and every blueprint');
const pol = await q("select count(*)::int n from pg_policies where tablename = 'studio_runs'");
ok(pol[0].n === 1, 'still one policy after two runs');

console.log('--- check');
const chk = (await db.exec(file('tx/studio_engine_check_20261210.sql'))).pop().rows[0];
console.log(JSON.stringify(chk));
ok(Object.values(chk).every(v => v === true), 'check: every answer is true');
ok(Object.values(chk).every(v => typeof v === 'boolean') && Object.values(pre).every(v => typeof v === 'boolean'), 'pre and check print yes/no only, never row data');

console.log('--- who reads and writes');
const mine = await as('member', 'select id from public.studio_runs');
ok(mine.length === 1 && mine[0].id === '10000000-0000-4000-8000-000000000002', 'a member reads only their own run');
ok((await as('owner', 'select id from public.studio_runs')).length === 1, 'the owner reads only the owner\'s runs (uid), not the members\'');
ok(await refused('out', 'select id from public.studio_runs'), 'a guest reads nothing (no grant)');
ok(await refused('member', 'select key from public.studio_blueprints'), 'a member cannot read the blueprints');
ok(await refused('out', 'select key from public.studio_blueprints'), 'a guest cannot read the blueprints');
for (const k of ['member', 'owner', 'out']) {
  ok(await refused(k, `insert into public.studio_runs (id, subject, uid, kind) values ('20000000-0000-4000-8000-00000000000${k.length}', '${U.member}', '${U.member}', 'broll')`), k + ' cannot insert a run');
  ok(await refused(k, `update public.studio_runs set status = 'done' where id = '10000000-0000-4000-8000-000000000002'`), k + ' cannot update a run');
  ok(await refused(k, `delete from public.studio_runs where id = '10000000-0000-4000-8000-000000000002'`), k + ' cannot delete a run');
  ok(await refused(k, `insert into public.studio_blueprints (key, kind, data) values ('bp1:x${k}', 'bp', '{}')`), k + ' cannot write a blueprint');
}
ok(await refused('member', 'truncate public.studio_runs'), 'a member cannot truncate');
ok((await sr('select count(*)::int n from public.studio_runs'))[0].n === 4, 'all four runs are still there');
await sr(`update public.studio_runs set status = 'done', done = '{"texts":[]}' where id = '10000000-0000-4000-8000-000000000002'`);
await sr(`delete from public.studio_runs where subject = 'selftest'`);
ok((await sr('select count(*)::int n from public.studio_runs'))[0].n === 3, 'the service role writes and trims (retention)');
ok(await refused('member', `select 1 from public.studio_runs where kind = 'nope'`) === false, 'reading is a plain select under the policy');
let bad = false; try { await sr(`insert into public.studio_runs (id, subject, kind, status) values ('30000000-0000-4000-8000-000000000001', 'x', 'broll', 'weird')`); } catch (_e) { bad = true; }
ok(bad, 'status is one of run, done, fail, stop');
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
