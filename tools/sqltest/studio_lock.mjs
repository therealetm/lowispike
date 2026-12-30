/* The Studio payment lock SQL (supabase/tx/studio_lock_20261208.sql) on a real Postgres in memory.
   Not part of `node --test` (the app has no npm dependencies). Run it by hand before changing that SQL:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/studio_lock.mjs . && REPO=<repo> node studio_lock.mjs
   It builds a stand-in for Supabase (roles, auth.users, auth.jwt(), auth.uid(), the tables the Studio SQL touches), runs the
   SQL that is live since 3 Dec 2026, shows the bug that SQL had (the app's own AI refused for everyone who is not a Studio
   member), then applies the lock switch twice and checks who is in, who may flip it, and that the AI limiter only counts. */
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
const mem = async k => (await as(k, 'select public.is_studio_member() m'))[0].m;
const rows = async k => (await as(k, "select count(*)::int n from public.studio_config"))[0].n;
const take = async (sub, f, um = 20, gm = 400) => (await sr(`select public.ai_take('${sub}','${f}',${um},${gm}) r`))[0].r;

console.log('--- before (the SQL that is live since 3 Dec)');
ok(await take(U.plain, 'ask', 15) === 'members_only', 'BUG reproduced: the app\'s own "ask" for a normal user answers members_only');
ok(await take(U.guest, 'mealfix', 15) === 'members_only', 'BUG reproduced: a guest\'s meal fix answers members_only');
await x('delete from public.ai_usage');

console.log('--- apply the lock switch SQL, twice');
const file = f => fs.readFileSync(R + f, 'utf8');
{ const b = (await q(file('tx/studio_lock_pre_20261208.sql')))[0]; ok(b.limiter_refused_non_members === true && b.switch_already_there === false, 'the read-only look before: the limiter refuses non-members, no switch yet'); }
await run('tx/studio_lock_20261208.sql'); await run('tx/studio_lock_20261208.sql');
/* the stand-in grants everything new in public to anon, authenticated and service_role, as Supabase does, so these answers show
   that the SQL's own revokes really take those away */
{ const a = (await q(file('tx/studio_lock_check_20261208.sql')))[0]; ok(a.open_now === false, 'the read-only look after: locked');
  for (const k of Object.keys(a)) if (k !== 'open_now') ok(a[k] === true, 'after: ' + k); }
ok((await q('select open from public.studio_settings'))[0].open === false, 'starts locked: nothing changes for anyone by deploying');
for (const [k, want] of [['owner', true], ['paid', true], ['grant', true], ['plain', false], ['guest', false], ['lapsed', false]]) ok(await mem(k) === want, 'locked: ' + k + ' member=' + want);
ok(await rows('plain') === 0 && await rows('paid') === 1 && await rows('owner') === 1, 'locked: the full Swipe file only for members and the owner');
for (const [k, want] of [['owner', true], ['paid', true], ['grant', true], ['plain', false], ['guest', false], ['lapsed', false]]) ok((await sr(`select public.studio_member_uid('${U[k]}') m`))[0].m === want, 'locked: by id ' + k + '=' + want);

console.log('--- who may flip it');
for (const k of ['plain', 'paid', 'grant', 'guest']) { let err = ''; try { await as(k, 'select public.studio_open_set(true)'); } catch (e) { err = e.message; } ok(/owner only/.test(err), k + ' cannot open the Studio: ' + err.slice(0, 40)); }
{ let err = ''; try { await as('out', 'select public.studio_open_set(true)'); } catch (e) { err = e.message; } ok(/permission denied|owner only/.test(err), 'signed out cannot open it: ' + err.slice(0, 50)); }
{ let err = ''; try { await as('plain', "update public.studio_settings set open = true"); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'nobody writes the table directly: ' + err.slice(0, 50)); }
{ let err = ''; try { await as('plain', "select * from public.studio_settings"); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'nor reads it directly'); }
ok((await as('out', 'select public.studio_open() o'))[0].o === false && (await as('plain', 'select public.studio_open() o'))[0].o === false, 'everyone may ask whether it is open');
ok((await as('owner', 'select public.studio_open_set(true) o'))[0].o === true, 'the owner opens it');

console.log('--- open');
for (const [k, want] of [['owner', true], ['paid', true], ['grant', true], ['plain', true], ['lapsed', true], ['guest', false]]) ok(await mem(k) === want, 'open: ' + k + ' member=' + want);
ok((await as('out', 'select public.is_studio_member() m'))[0].m === false, 'open: signed out is still outside (sign in, it is free)');
ok(await rows('plain') === 1 && await rows('guest') === 0, 'open: a real account reads the full Swipe file, a guest session does not');
for (const [k, want] of [['plain', true], ['guest', false], ['paid', true]]) ok((await sr(`select public.studio_member_uid('${U[k]}') m`))[0].m === want, 'open: by id ' + k + '=' + want);
ok((await as('owner', 'select public.studio_open_set(false) o'))[0].o === false && await mem('plain') === false, 'the owner locks it again: outside again at once');

console.log('--- the AI limiter only counts again');
ok(await take(U.plain, 'ask', 15) === 'ok', 'a normal app user\'s "ask" is counted, not refused');
ok(await take(U.guest, 'mealfix', 15) === 'ok', 'a guest\'s meal fix too');
ok(await take('ip:1.2.3.4', 'translate', 20) === 'ok', 'ip subjects as before');
for (let i = 0; i < 14; i++) await take(U.plain, 'ask', 15);
ok(await take(U.plain, 'ask', 15) === 'user', 'the person\'s own daily limit still stops them');
ok(await take('owner', 'ask', 1000000000, 1000000000) === 'ok', 'the owner is never stopped');
await x('delete from public.ai_usage');
console.log('--- the day\'s stop has three steps');
ok((await sr('select public.studio_paid_count() n'))[0].n === 1, 'one person pays right now (the lapsed one and the free grant do not count)');
for (const [sub, want] of [[U.guest, 0], ['ip:1.2.3.4', 0], ['ip:1.2.3.4:abcdef', 0], ['bulk', 0], ['00000000-0000-4000-8000-00000000ffff', 0], [U.plain, 1], [U.lapsed, 1], [U.paid, 2], [U.grant, 2], [U.paid + ':deep', 2], [U.plain + ':deep', 1]])
  ok((await sr(`select public.ai_tier('${sub}') t`))[0].t === want, 'tier of ' + sub.slice(-12) + ' = ' + want);
await x(`insert into public.ai_usage (subject, feature, n) values ('bulk', 'ask', 299)`);
ok(await take(U.guest, 'ask', 15) === 'ok', 'below 300 a guest is counted like everyone');
ok(await take(U.guest, 'ask', 15) === 'global', 'at 300 guest sessions stop ...');
ok(await take('ip:6.6.6.6', 'translate', 20) === 'global', '... and so do callers without a session, whatever address they send');
ok(await take('ip:7.7.7.7:made-up-token-tail', 'translate', 20) === 'global', '... or whatever they put behind it');
ok(await take(U.plain, 'ask', 15) === 'ok', 'a person with an account goes on');
await x(`update public.ai_usage set n = 399 where subject = 'bulk'`);   /* 399 + the guest's 1 + plain's 1 = 401 */
ok(await take(U.plain, 'ask', 15) === 'global', 'at 400 people with an account stop, as before');
ok(await take(U.paid, 'captions', 20) === 'ok', 'a paying member goes on past 400');
ok(await take(U.grant, 'captions', 20) === 'ok', 'and so does someone the owner let in');
ok(await take(U.paid + ':deep', 'knowledge_deep', 20) === 'ok', 'the knowledge chat\'s second counter belongs to the same person');
await x(`update public.ai_usage set n = 456 where subject = 'bulk'`);   /* 456 + 5 = 461, past 400 + 60 */
ok(await take(U.paid, 'captions', 20) === 'global', 'past 460 (400 + 60 for the one paying member) members stop too');
ok(await take(U.plain, 'profile', 30) === 'ok', 'profile autofill (not AI) is never part of that');
ok(await take(U.guest, 'profile', 30) === 'ok', 'for a guest neither');
ok(await take('owner', 'fill', 1000000000, 1000000000) === 'ok', 'the owner passes the whole-app stop');
await x(`update auth.users set raw_app_meta_data = '{"lowi_member_until":"not a date"}' where id = '${U.lapsed}'`);
ok((await sr('select public.studio_paid_count() n'))[0].n === 0, 'a broken date in one account: the count answers 0 instead of failing');
ok((await sr(`select public.ai_tier('${U.lapsed}') t`))[0].t === 1, '... that account is read as a person with an account');
ok(await take('ip:9.9.9.9', 'translate', 20) === 'global', '... and the limiter still answers');
await x(`update auth.users set raw_app_meta_data = '{}' where id = '${U.lapsed}'; delete from public.ai_usage;`);
await x(`insert into public.ai_usage (subject, feature, n) values ('bulk', 'ask', 100000)`);
ok(await take('owner', 'ask', 1000000000, 1000000000) === 'ok', 'huge numbers never overflow for the owner');
ok(await take(U.paid, 'ask', 15, 50000) === 'global', 'nor for a stop far below the day\'s use');
ok(await take(U.plain, 'ask', 15, 2000000000) === 'ok', 'nor for a stop near the largest number');
await x('delete from public.ai_usage');
console.log('--- pictures and videos keep their own rule');
await x(`insert into public.ai_credits values ('${U.plain}', 5), ('${U.paid}', 5)`);
ok((await q(`select public.ai_credit_take('${U.plain}', 1) r`))[0].r === false, 'locked: a non-member cannot spend credits on pictures');
ok((await q(`select public.ai_credit_take('${U.paid}', 1) r`))[0].r === true, 'a member can');
await as('owner', 'select public.studio_open_set(true)');
ok((await q(`select public.ai_credit_take('${U.plain}', 1) r`))[0].r === true, 'open: a real account can spend its own credits');
{ let err = ''; try { await as('plain', `select public.studio_member_uid('${U.paid}')`); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'people cannot ask about other people\'s membership'); }
{ let err = ''; try { await as('plain', `select public.ai_take('x','ask',1,1)`); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'people cannot call the limiter'); }
{ let err = ''; try { await as('plain', `select public.studio_paid_count()`); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'people cannot read how many pay'); }
{ let err = ''; try { await as('plain', `select public.ai_tier('${U.paid}')`); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'people cannot ask who pays'); }
console.log('--- 30 Dec 2026: the Studio has no AI of the app, so members count like everybody (ai_take_members_20261230.sql), twice');
for (let i = 0; i < 2; i++) await x(file('tx/ai_take_members_20261230.sql'));
await x(`delete from public.ai_usage; insert into public.ai_usage (subject, feature, n) values ('bulk', 'ask', 399)`);
ok(await take(U.paid, 'ask', 20) === 'ok' && await take(U.paid, 'ask', 20) === 'global', 'a paying member stops at 400 like every account');
ok(await take(U.grant, 'ask', 20) === 'global' && await take(U.plain, 'ask', 20) === 'global', 'so does someone the owner let in, and everybody else');
ok(await take('owner', 'ask', 1000000000, 1000000000) === 'ok', 'the owner goes on'); ok(await take(U.guest, 'profile', 30) === 'ok', 'profile autofill (not AI) is never part of it');
await x(`update public.ai_usage set n = 300 where subject = 'bulk'; delete from public.ai_usage where subject <> 'bulk'`); ok(await take(U.guest, 'ask', 15) === 'global' && await take(U.plain, 'ask', 15) === 'ok', 'guests still stop at three quarters');
{ let err = ''; try { await as('plain', `select public.ai_take('x','ask',1,1)`); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'people still cannot call the limiter'); }
console.log(fails ? 'FAILED ' + fails : 'ALL OK');
process.exit(fails ? 1 : 0);
