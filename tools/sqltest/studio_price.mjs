/* The Studio price SQL (supabase/tx/studio_price_20261220.sql) on a real Postgres in memory, after the lock SQL it builds on.
   Not part of `node --test`. Run it by hand like tools/sqltest/studio_lock.mjs:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/studio_price.mjs . && REPO=<repo> node studio_price.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows;
const x = s => db.exec(s);
// ---- a stand-in for Supabase: roles, auth schema, the tables the Studio SQL touches
await x(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;      -- as Supabase does: everything
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;   -- new in public is granted to
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;   -- all three until revoked
create schema auth;
create table auth.users (id uuid primary key, raw_app_meta_data jsonb default '{}'::jsonb, is_anonymous boolean default false);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create table public.app_admins (user_id uuid primary key);
create function public.is_app_owner() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.app_admins where user_id = (select auth.uid())); $$;
revoke execute on function public.is_app_owner() from public, anon; grant execute on function public.is_app_owner() to authenticated;
create table public.studio_config (id text primary key, data jsonb);
alter table public.studio_config enable row level security; grant select on public.studio_config to authenticated;
insert into public.studio_config values ('main', '{"swipe":[],"lists":[],"items":{}}');
create table public.ai_credits (uid uuid primary key, credits int not null default 0, updated_at timestamptz default now());
`);
const run = async f => { let s = fs.readFileSync(R + f, 'utf8'); await x(s); };
await run('proposals/ai_usage_20261122.sql');
await run('proposals/studio_members_20261203.sql');
await run('proposals/studio_open_preview_20261203.sql');
await run('proposals/studio_tighten_20261203.sql');
const U = { owner: '00000000-0000-4000-8000-000000000001', paid: '00000000-0000-4000-8000-000000000002', grant: '00000000-0000-4000-8000-000000000003', plain: '00000000-0000-4000-8000-000000000004', guest: '00000000-0000-4000-8000-000000000005', lapsed: '00000000-0000-4000-8000-000000000006' };
const until = new Date(Date.now() + 86400e3 * 20).toISOString(), past = new Date(Date.now() - 86400e3 * 2).toISOString();
await x(`insert into auth.users values ('${U.owner}','{}',false),('${U.paid}','{"lowi_member_until":"${until}"}',false),('${U.grant}','{"lowi_member_grant":true}',false),('${U.plain}','{}',false),('${U.guest}','{}',true),('${U.lapsed}','{"lowi_member_until":"${past}"}',false);
  insert into public.app_admins values ('${U.owner}');`);
const claims = k => JSON.stringify({ sub: U[k], role: 'authenticated', is_anonymous: k === 'guest', app_metadata: k === 'paid' ? { lowi_member_until: until } : k === 'grant' ? { lowi_member_grant: true } : k === 'lapsed' ? { lowi_member_until: past } : {} });
async function as(k, sql) {   // run as that person, like PostgREST does
  await x(`set role ${k === 'out' ? 'anon' : 'authenticated'}; select set_config('request.jwt.claims', '${k === 'out' ? '{}' : claims(k)}', false);`);
  try { return await q(sql); } finally { await x(`reset role; select set_config('request.jwt.claims', '', false);`); }
}
const sr = async sql => { await x('set role service_role'); try { return await q(sql); } finally { await x('reset role'); } };
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

await run('tx/studio_lock_20261208.sql');
await run('tx/studio_price_20261220.sql'); await run('tx/studio_price_20261220.sql');
const price = async k => (await as(k, 'select public.studio_price() p'))[0].p;
const before = await price('out');
ok(before.cents === null && before.currency === 'eur' && before.open === false, 'deployed: no price yet, euros, locked: ' + JSON.stringify(before));
ok(!('stripe_price' in before), 'the Stripe id is never shown');
const tryAs = async (k, s) => { try { await as(k, s); return ''; } catch (e) { return e.message; } };
ok(/permission denied/.test(await tryAs('out', "select public.studio_price_set(1200,'eur','price_abc123')")), 'someone signed out cannot set the price');
ok(/owner only/.test(await tryAs('plain', "select public.studio_price_set(1200,'eur','price_abc123')")), 'a person who is not the owner cannot');
ok(/owner only/.test(await tryAs('paid', "select public.studio_price_set(1200,'eur','price_abc123')")), 'a paying member cannot');
ok(/bad_price/.test(await tryAs('owner', "select public.studio_price_set(50,'eur','price_abc123')")), 'under 1.00: refused');
ok(/bad_currency/.test(await tryAs('owner', "select public.studio_price_set(1200,'jpy','price_abc123')")), 'an unknown currency: refused');
ok(/bad_stripe_price/.test(await tryAs('owner', "select public.studio_price_set(1200,'eur','x; drop')")), 'a made-up Stripe id: refused');
const set = (await as('owner', "select public.studio_price_set(1450,'USD','price_1QabcDEF') p"))[0].p;
ok(set.cents === 1450 && set.currency === 'usd', 'the owner sets 14.50 USD: ' + JSON.stringify(set));
const now = await price('out'); ok(now.cents === 1450 && now.currency === 'usd', 'everyone reads it, signed out too');
const row = (await sr("select stripe_price, open from public.studio_settings where id = 'main'"))[0];
ok(row.stripe_price === 'price_1QabcDEF' && row.open === false, 'the server keeps the Stripe price; the lock is untouched');
ok(/permission denied/.test(await tryAs('plain', 'select * from public.studio_settings')), 'people cannot read the table itself');
await run('tx/studio_price_20261220.sql');
ok((await price('out')).cents === 1450, 'running the SQL again keeps the price');
ok(Object.values((await q(require_check()))[0]).every(v => v === true), 'the check file answers yes everywhere');
function require_check() { return fs.readFileSync(R + 'tx/studio_price_check_20261220.sql', 'utf8').replace(/--[^\n]*/g, ''); }
console.log(fails ? 'FAILED ' + fails : 'ALL OK');
process.exit(fails ? 1 : 0);
