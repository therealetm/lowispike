/* supabase/tx/photo_penalty_20261231.sql on a real Postgres in memory, with the live rule on profiles beside it. Not part of `node --test`.
   Run it by hand like courses.mjs: REPO=<repo> node photo_penalty.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/', db = new PGlite(), x = (s) => db.exec(s), q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const O = '00000000-0000-4000-8000-000000000001', M = '00000000-0000-4000-8000-000000000002', N = '00000000-0000-4000-8000-000000000003';
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role; create schema auth; grant usage on schema auth to anon, authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
create function public.is_app_owner() returns boolean language sql stable as $$ select auth.uid() = '${O}'::uuid $$;
create table auth.users (id uuid primary key); insert into auth.users values ('${O}'), ('${M}'), ('${N}');
create table public.profiles (id uuid primary key, xp int, lv int, xp_week int, wk text, xp_month int, mo text, updated_at timestamptz);
create table public.messages (id text primary key, user_id uuid, body text);
insert into public.profiles values ('${O}', 9000), ('${M}', 1500), ('${N}', 40); update public.profiles set updated_at = '2026-12-30';
insert into public.messages values ('m1', '${M}', U&'\\+01F37D https://abc.supabase.co/a.jpg#l=low&n=Salad'), ('m2', '${M}', 'hello'), ('m3', '${N}', U&'\\+01F37D https://abc.supabase.co/b.jpg#l=low&n=Soup'), ('m4', '${O}', U&'\\+01F37D https://abc.supabase.co/c.jpg#l=low&n=Fish');`);
/* the live rule: every write by a signed-in person stamps "last seen" */
await x(fs.readFileSync(R + 'xp_not_held_20261228.sql', 'utf8').replace(/^do \$\$[\s\S]*?^end \$\$;/m, '') .replace(/^select position[\s\S]*$/m, '')); await x('create trigger fair before insert or update on public.profiles for each row execute function public.profiles_fairplay()');
const sql = fs.readFileSync(R + 'photo_penalty_20261231.sql', 'utf8'); await x(sql); await x(sql);
const as = async (r, u, s) => { await x(`set t.uid = '${u}'; set request.jwt.claim.role = '${r}'; set role ${r}`); try { return await q(s); } catch (e) { return e.message; } finally { await x("reset role; set request.jwt.claim.role = ''"); } };
const own = async (s) => (await as('authenticated', O, `select public.${s} as v`))[0].v, xp = async (u) => (await q(`select xp from public.profiles where id = '${u}'`))[0].xp;
for (const [r, u, n] of [['anon', '', 'a visitor'], ['authenticated', M, 'a member']]) for (const f of ["penalty_give('m1')", "penalty_back('m1')", "penalty_state('m1')"]) ok(/owner only|permission denied/.test(await as(r, u, `select public.${f}`)), n + ' may not ' + f);
ok(/permission denied/.test(await as('authenticated', M, 'select * from public.photo_penalties')) && /permission denied/.test(await as('authenticated', O, `select public.penalty_xp('${M}', 5000)`)), 'the table and the XP helper are closed, to the owner too');
let r = await own("penalty_give('m1')"); ok(r.ok && r.new && await xp(M) === 1400, 'the owner gives it: 100 XP off on the shared list');
r = await own("penalty_give('m1')"); ok(r.ok && r.new === false && await xp(M) === 1400, 'a second tap costs nothing more');
ok((await q(`select updated_at < '2026-12-31' as old from public.profiles where id = '${M}'`))[0].old, 'and does not make the person look online');
ok(await own("penalty_state('m1')") === true && await own("penalty_state('m3')") === false, 'the page knows whether there is one');
for (const [m, w] of [['m2', 'photo'], ['m4', 'who'], ['zz', 'gone']]) ok((await own(`penalty_give('${m}')`)).why === w, m + ': ' + w);
const mine = async (u) => (await as('authenticated', u, 'select public.my_penalties() as v'))[0].v; let l = await mine(M);
ok(l.length === 1 && l[0].id === 'm1' && l[0].amt === 100 && l[0].pic === 'https://abc.supabase.co/a.jpg' && l[0].at > 1e12 && l[0].back === null && (await mine(N)).length === 0, 'a person reads only their own');
await x("delete from public.messages where id = 'm1'"); l = await mine(M); ok(await xp(M) === 1500 && l[0].back >= l[0].at, 'the photo is deleted: the XP are back by themselves');
r = await own("penalty_give('m3')"); ok(await xp(N) === 0, 'never below zero'); r = await own("penalty_back('m3')"); ok(r.on === false && await own("penalty_state('m3')") === false, 'the owner takes one back');
await own("penalty_give('m3')"); l = await mine(N); ok(l.length === 1 && l[0].back === null, 'and can give it again');
await x(`delete from auth.users where id = '${N}'`); ok((await q('select count(*)::int as n from public.photo_penalties'))[0].n === 1, 'an account that is deleted takes its rows along');
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
