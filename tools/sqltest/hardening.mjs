/* supabase/tx/hardening_20261209.sql on a real Postgres in memory (run by hand, like studio_lock.mjs):
     cd <dir with @electric-sql/pglite> && cp <repo>/tools/sqltest/hardening.mjs . && REPO=<repo> node hardening.mjs
   Builds the tables it touches from the repo's own SQL (app reviews, world notes) plus small stand-ins, runs the file twice and checks
   truncate is gone, the indexes exist, an edited review waits again and a note is stamped by the server. */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const fails = async (f) => { try { await f(); return false; } catch (e) { return true; } };
await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create table public.app_admins (user_id uuid primary key);
create function public.is_app_owner() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.app_admins where user_id = (select auth.uid())); $$;
create table public.profiles (id uuid primary key, name text default '', avatar text, bot boolean default false, test boolean default false);
alter table public.profiles enable row level security; create policy p on public.profiles for select to authenticated using (true);
create table public.messages (id uuid primary key default gen_random_uuid(), user_id uuid, body text);
alter table public.messages enable row level security;
create table public.posts (id uuid primary key default gen_random_uuid(), user_id uuid);
create table public.community_kicks (user_id uuid primary key, kicked_by uuid); create table public.community_blocks (user_id uuid, blocked_user_id uuid);
grant select on public.community_kicks, public.community_blocks to authenticated;
`);
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', O = '99999999-9999-4999-8999-999999999999';
await db.exec(`insert into auth.users values ('${A}'),('${B}'),('${O}'); insert into public.app_admins values ('${O}'); insert into public.profiles (id, name) values ('${A}', 'Ada Real'), ('${B}', '');`);
const strip = s => s.replace(/notify pgrst[^;]*;/g, '');
for (const f of ['proposals/app_reviews_20261123.sql', 'proposals/app_reviews_approve_20261129.sql', 'proposals/app_reviews_delete_20261209.sql', 'proposals/world_notes_20261128.sql', 'proposals/world_notes_fix_20261128.sql']) {
  let s = strip(fs.readFileSync(R + f, 'utf8'));
  if (/delete_2026/.test(f)) s = s.replace(/drop policy if exists "owner [^;]*;\s*create policy "owner [^;]*;/g, '');   // storage.objects is not in the stand-in
  await db.exec(s);
}
const H = fs.readFileSync(R + 'tx/hardening_20261209.sql', 'utf8');
await db.exec(H); await db.exec(H); ok(true, 'the hardening runs twice');
const as = async (uid, f) => { await db.exec(`set role authenticated; select set_config('request.jwt.claims', '{"sub":"${uid}"}', false);`); try { return await f(); } finally { await db.exec(`reset role;`); } };
ok((await q(`select count(*)::int n from information_schema.role_table_grants where table_schema='public' and grantee in ('anon','authenticated') and privilege_type='TRUNCATE'`))[0].n === 0, 'nobody can truncate a public table');
ok(await fails(() => as(A, () => q(`truncate public.messages`))), 'a person cannot truncate messages');
await db.exec(`create table public.later (id int)`);
ok((await q(`select count(*)::int n from information_schema.role_table_grants where table_name='later' and privilege_type='TRUNCATE' and grantee in ('anon','authenticated')`))[0].n === 0, 'a table made later has no truncate either');
ok((await q(`select to_regclass('public.messages_user_id_idx') is not null as x`))[0].x, 'messages(user_id) has an index');
ok((await q(`select to_regclass('public.posts_user_id_idx') is not null as x`))[0].x, 'posts(user_id) has an index');
ok((await q(`select to_regclass('public.vip_messages_user_id_idx') is null as x`))[0].x, 'a missing table is skipped');
// reviews
await as(A, () => q(`insert into public.app_reviews (user_id, stars, body) values ('${A}', 5, 'nice')`));
await as(O, () => q(`update public.app_reviews set approved = true where user_id = '${A}'`));
ok((await q(`select approved from public.app_reviews`))[0].approved === true, 'the owner approves');
await as(A, () => q(`update public.app_reviews set transcript = 'changed' where user_id = '${A}'`));
ok((await q(`select approved from public.app_reviews`))[0].approved === false, 'a changed transcript waits for approval again');
await as(O, () => q(`update public.app_reviews set approved = true where user_id = '${A}'`));
await as(A, () => q(`update public.app_reviews set lang = 'de' where user_id = '${A}'`));
ok((await q(`select approved from public.app_reviews`))[0].approved === false, 'a changed language waits again');
await as(A, () => q(`update public.app_reviews set hidden = true where user_id = '${A}'`));
ok((await q(`select hidden from public.app_reviews`))[0].hidden === false, 'a member still cannot hide or unhide');
ok((await as(A, () => q(`delete from public.app_reviews returning user_id`))).length === 0, 'a member cannot delete their review');
ok((await as(O, () => q(`delete from public.app_reviews returning user_id`))).length === 1, 'the owner deletes it for good');
// world notes
await as(A, () => q(`insert into public.world_notes (to_uid, from_name, body, created_at) values ('${B}', 'LOWiSPIKE Team', 'hi', now() - interval '3 days')`));
let n = (await q(`select from_name, created_at > now() - interval '1 minute' as fresh, seen_at from public.world_notes`))[0];
ok(n.from_name === 'Ada Real', 'the note carries the sender\'s Community name, not the one the phone sent');
ok(n.fresh, 'the server sets the time (no back-dating past the daily count)');
await as(B, () => q(`insert into public.world_notes (to_uid, from_name, body) values ('${A}', 'Bea', 'hello')`));
ok((await q(`select from_name from public.world_notes where from_uid = '${B}'`))[0].from_name === 'Bea', 'without a Community name the phone\'s name stays');
ok(await fails(() => as(A, () => q(`select public.world_notes_stamp()`))), 'nobody calls the stamp function');
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
