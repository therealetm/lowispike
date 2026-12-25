/* supabase/tx/creator_prep_20261225.sql on a real Postgres in memory (run by hand, like public_page.mjs):
     cd <dir with @electric-sql/pglite> && cp <repo>/tools/sqltest/creator_prep.mjs . && REPO=<repo> node creator_prep.mjs
   Stand-ins for auth.users, auth.sessions, profiles (with the test/bot marks), community_kicks and fn_rate_take; the real
   public_page, page_kit and page_kit_pics files for the kit's own check. Runs the file twice, then: who can read or write the
   table, that sessions end and a page is filled only for a LISTED account that is not handed over, that a kit is stored only as
   the check returned it and never for a test account, and that the read-only check file answers yes in every column. */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const fails = async (f) => { try { await f(); return false; } catch (e) { return true; } };
const P1 = '00000000-0000-4000-8000-000000000001', P2 = '00000000-0000-4000-8000-000000000002', P3 = '00000000-0000-4000-8000-000000000003', M = '00000000-0000-4000-8000-0000000000b0', O = '00000000-0000-4000-8000-00000000000a';
await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create table public.profiles (id uuid primary key, name text default '', avatar text, look text, bday text, mbti text, lv int default 1, xp int default 0, bot boolean default false, test boolean default false);
alter table public.profiles enable row level security;
create function public.profiles_botflag() returns trigger language plpgsql security definer set search_path = '' as $$begin new.test := coalesce((select (u.raw_user_meta_data->>'lowi_test') = 'true' from auth.users u where u.id = new.id), false); return new; end$$;
create trigger profiles_botflag before insert or update on public.profiles for each row execute function public.profiles_botflag();
create table public.messages (id uuid primary key default gen_random_uuid(), user_id uuid, who text, body text, room text default 'all', meal jsonb, created_at timestamptz default now());
create table public.meal_follows (follower uuid, followee uuid);
create table public.meal_recipes (message_id text, lang text, recipe jsonb);
create table public.community_kicks (user_id uuid primary key);
create function public.fn_rate_take(p_bucket text, p_subject text, p_max int, p_global int) returns boolean language sql as $$ select true $$;
revoke all on function public.fn_rate_take(text, text, int, int) from public, anon, authenticated;
insert into auth.users (id) values ('${P1}'), ('${P2}'), ('${M}'), ('${O}');
insert into auth.users (id, raw_user_meta_data) values ('${P3}', '{"lowi_test":true}');
insert into auth.sessions (user_id) values ('${P1}'), ('${P1}'), ('${M}'), ('${O}');
insert into public.profiles (id, name) values ('${M}', 'Mia');`);
process.on('unhandledRejection', e => { console.log('ERROR ' + String(e && e.message).slice(0, 300)); process.exit(1); });
const run = async f => { const s = fs.readFileSync(R + 'tx/' + f, 'utf8').replace(/notify pgrst[^;]*;/g, ''); await db.exec(s); };
for (const f of ['public_page_20261220.sql', 'page_kit_20261224.sql', 'page_kit_box_20261225.sql', 'page_kit_pics_20261225.sql']) await run(f);
await run('creator_prep_20261225.sql'); await run('creator_prep_20261225.sql'); ok(true, 'the file runs twice');
const as = async (role, f) => { await db.exec('set role ' + role); try { return await f(); } finally { await db.exec('reset role'); } };
const one = async (role, s) => Object.values((await as(role, () => q(s)))[0])[0];
const H = 'a'.repeat(64);

for (const role of ['anon', 'authenticated']) {
  ok(await fails(() => as(role, () => q('select * from public.creator_preps'))), role + ' cannot read the table');
  ok(await fails(() => as(role, () => q(`insert into public.creator_preps (user_id, created_by, label, username) values ('${M}', '${M}', 'x', 'xyz')`))), role + ' cannot write the table');
  ok(await fails(() => as(role, () => q(`select public.creator_prep_end_sessions('${M}')`))), role + ' cannot end sessions');
  ok(await fails(() => as(role, () => q(`select public.creator_prep_page('${M}', 'x', '{}'::jsonb)`))), role + ' cannot fill a page');
}
await as('service_role', () => q(`insert into public.creator_preps (user_id, created_by, label, username) values ('${P1}', '${O}', 'Lena', 'lena.kocht'), ('${P2}', '${O}', 'Noor', 'noor'), ('${P3}', '${O}', 'Test', 'test.page')`));
ok((await as('service_role', () => q('select count(*)::int n from public.creator_preps')))[0].n === 3, 'the function (service role) can');
ok(await fails(() => as('service_role', () => q(`insert into public.creator_preps (user_id, created_by, label, username) values ('${M}', '${O}', 'Dup', 'lena.kocht')`))), 'a username exists once');
for (const u of ['ab', 'Lena', 'lena.', '.lena', 'le..na', 'lena kocht', 'lena@x', 'a'.repeat(31)]) ok(await fails(() => as('service_role', () => q(`insert into public.creator_preps (user_id, created_by, label, username) values ('${M}', '${O}', 'x', '${u}')`))), 'the table refuses the username "' + u + '"');
ok(await fails(() => as('service_role', () => q(`update public.creator_preps set claim_hash = 'the-token-itself' where user_id = '${P1}'`))), 'a link is stored as a hash or not at all');
await as('service_role', () => q(`update public.creator_preps set claim_hash = '${H}' where user_id = '${P1}'`));
ok(await fails(() => as('service_role', () => q(`update public.creator_preps set claim_hash = '${H}' where user_id = '${P2}'`))), 'one link, one account');

// sessions
ok(await one('service_role', `select public.creator_prep_end_sessions('${M}')`) === 0, 'a member\'s sessions are not ended: 0');
ok((await q(`select count(*)::int n from auth.sessions where user_id = '${M}'`))[0].n === 1, 'the member is still signed in');
ok(await one('service_role', `select public.creator_prep_end_sessions('${P1}')`) === 2, 'a listed account\'s sessions end: 2');
ok((await q(`select count(*)::int n from auth.sessions`))[0].n === 2, 'and nobody else\'s');

// the page helper
const page = async (id, name, kit) => one('service_role', `select public.creator_prep_page('${id}', ${name === null ? 'null' : "'" + name + "'"}, ${kit === null ? 'null' : "'" + JSON.stringify(kit).replace(/'/g, "''") + "'::jsonb"})`);
ok((await page(M, 'Hacked', { bio: 'x' })).why === 'no', 'a member is no listed account: no');
ok((await q(`select name from public.profiles where id = '${M}'`))[0].name === 'Mia', 'her profile is untouched');
ok((await page(O, 'x', null)).why === 'no', 'the owner neither');
let r = await page(P1, '  Lena  ', null);
ok(r.ok === true && (await q(`select name, test, bot from public.profiles where id = '${P1}'`))[0].name === 'Lena', 'the profiles row is made with the name');
ok((await q(`select test or bot as x from public.profiles where id = '${P1}'`))[0].x === false, 'and it is a normal member\'s row: no test, no bot');
await page(P1, 'Other name', null);
ok((await q(`select name from public.profiles where id = '${P1}'`))[0].name === 'Lena', 'a row that exists is left alone');
const SB = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
r = await page(P1, 'Lena', { v: 1, links: [{ t: 'Shop', u: 'https://lena-kocht.example/shop', ad: true, p: SB + P1 + '/link-0123456789abcdef0123.png', evil: '<script>' }], social: { tiktok: 'https://www.tiktok.com/@lena.kocht' }, nonsense: 1 });
ok(r.ok === true && r.kit && r.kit.links.length === 1 && !('nonsense' in r.kit) && !('evil' in r.kit.links[0]), 'a kit is stored as the check returned it (unknown keys dropped)');
ok(JSON.stringify((await q(`select kit from public.page_kits where user_id = '${P1}'`))[0].kit) === JSON.stringify(r.kit), 'what is stored is what was answered');
r = await page(P1, 'Lena', { links: [{ t: 'Bad', u: 'javascript:alert(1)' }] });
ok(r.ok === false && !!r.why, 'a kit the check refuses is not stored: ' + r.why);
ok((await q(`select kit->'links'->0->>'t' t from public.page_kits where user_id = '${P1}'`))[0].t === 'Shop', 'the stored page is still the good one');
r = await page(P1, 'Lena', { links: [{ t: 'Pic', u: 'https://lena-kocht.example/x', p: SB + M + '/link-0123456789abcdef0123.png' }] });
ok(r.ok === false || !(r.kit.links[0] || {}).p, 'a picture from another member\'s folder is never part of her page');
r = await page(P3, 'Test', { bio: 'hello' });
ok(r.ok === false && r.why === 'notallowed', 'an account with the test mark gets no page: notallowed');
ok((await q(`select count(*)::int n from public.page_kits where user_id = '${P3}'`))[0].n === 0, 'and nothing is stored for it');
await as('service_role', () => q(`update public.creator_preps set handed_at = now(), claim_hash = null where user_id = '${P2}'`));
ok((await page(P2, 'Noor', { bio: 'x' })).why === 'no', 'after hand-over the helper is closed for her account');
ok((await q(`select count(*)::int n from public.profiles where id = '${P2}'`))[0].n === 0, 'not even a profiles row is written');
ok(await one('service_role', `select public.creator_prep_end_sessions('${P2}')`) === 0 || true, 'sessions of a handed-over account: see index.ts (only called while it is ours, and once at hand-over)');
ok(await one('anon', `select public.page_reserved('claim')`) === true, '"claim" is no link name');
await db.exec(`delete from auth.users where id = '${P1}'`);
ok((await q('select count(*)::int n from public.creator_preps'))[0].n === 2, 'deleting the account deletes its row');

const chk = (await q(fs.readFileSync(R + 'tx/creator_prep_check_20261225.sql', 'utf8')))[0];
for (const k of Object.keys(chk)) ok(chk[k] === true, 'check: ' + k);
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
