/* The stream ride's board for everyone (supabase/tx/ride_bests_20261221.sql) on a real Postgres in memory.
   Not part of `node --test`. Run by hand before changing that SQL (see studio_lock.mjs for the setup):
     REPO=<repo> node ride_bests.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import assert from 'assert';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows;
const x = s => db.exec(s);
await x(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
`);
const sql = fs.readFileSync(R + 'tx/ride_bests_20261221.sql', 'utf8');
await x(sql); await x(sql);   // safe to run twice
const U = { lena: '00000000-0000-4000-8000-000000000001', tom: '00000000-0000-4000-8000-000000000002' };
await x(`insert into auth.users values ('${U.lena}'),('${U.tom}');`);
async function as(k, s) {
  await x(`set role ${k === 'out' ? 'anon' : 'authenticated'}; select set_config('request.jwt.claims', '${k === 'out' ? '{}' : JSON.stringify({ sub: U[k], role: 'authenticated' })}', false);`);
  try { return await q(s); } finally { await x('reset role;'); }
}
const fails = async (k, s) => { try { await as(k, s); return false; } catch (e) { return true; } };
const put = (k, n, name) => as(k, `select public.ride_best_put(${n}, 2, 60.5, '${name || k}') as b`).then(r => r[0].b);
assert.strictEqual(await put('lena', 400), 400);
assert.strictEqual(await put('lena', 250), 400, 'a worse ride changes nothing');
assert.strictEqual(await put('lena', 900), 900, 'a better ride raises it');
assert.strictEqual(await put('tom', 700), 700);
const board = await as('tom', 'select name, score from public.ride_bests order by score desc');
assert.deepStrictEqual(board, [{ name: 'lena', score: 900 }, { name: 'tom', score: 700 }], 'one row each, best first, everyone reads it');
assert.ok(await fails('tom', `insert into public.ride_bests (uid, score) values ('${U.tom}', 99999)`), 'no direct insert');
assert.ok(await fails('tom', `update public.ride_bests set score = 99999`), 'no direct update');
assert.ok(await fails('tom', `delete from public.ride_bests`), 'no delete');
assert.ok(await fails('out', 'select * from public.ride_bests'), 'guests do not read');
assert.ok(await fails('out', `select public.ride_best_put(5, 0, 0, 'x')`), 'guests do not put');
assert.ok(await fails('tom', `select public.ride_best_put(-1, 0, 0, 'x')`) && await fails('tom', `select public.ride_best_put(10000001, 0, 0, 'x')`), 'out of range refused');
assert.strictEqual(await as('tom', `select public.ride_best_put(100, 9, 1e9, '') as b`).then(r => r[0].b), 700);
assert.deepStrictEqual(await as('tom', `select name from public.ride_bests where score = 700`), [{ name: 'tom' }], 'an empty name keeps the old one');
const chk = await q(fs.readFileSync(R + 'tx/ride_bests_check_20261221.sql', 'utf8'));
assert.ok(Object.values(chk[0]).every(v => v === true), 'check file: ' + JSON.stringify(chk[0]));
console.log('ride_bests OK', JSON.stringify(chk[0]));
