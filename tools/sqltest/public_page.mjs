/* supabase/tx/public_page_20261220.sql on a real Postgres in memory (run by hand, like hardening.mjs):
     cd <dir with @electric-sql/pglite> && cp <repo>/tools/sqltest/public_page.mjs . && REPO=<repo> node public_page.mjs
   Small stand-ins for profiles, messages, meal_follows, meal_recipes and community_kicks; runs the file twice and checks the handle
   rules, the switch, what a visitor (anon) can and cannot read, and that a caption, a private page or a removed person never leaks. */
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
create schema auth;
create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create table public.profiles (id uuid primary key, name text default '', avatar text, look text, bday text, mbti text, lv int default 1, xp int default 0, bot boolean default false, test boolean default false);
alter table public.profiles enable row level security;
create policy p_read on public.profiles for select to authenticated using (true);
create policy p_upd on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.profiles from anon;
create table public.messages (id uuid primary key default gen_random_uuid(), user_id uuid, who text, body text, room text default 'all', meal jsonb, created_at timestamptz default now());
alter table public.messages enable row level security; revoke all on public.messages from anon;
create policy m_read on public.messages for select to authenticated using (room = 'all');
create table public.meal_follows (follower uuid, followee uuid);
create table public.meal_recipes (message_id text, lang text, recipe jsonb);
create table public.community_kicks (user_id uuid primary key);
`);
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', K = '33333333-3333-4333-8333-333333333333', BOT = '44444444-4444-4444-8444-444444444444';
await db.exec(`insert into auth.users values ('${A}'),('${B}'),('${K}'),('${BOT}');
insert into public.profiles (id, name, avatar, look, bday, mbti, lv) values ('${A}', 'Lena', 'https://x.example/a.jpg', '1.2.3', '0004-06-16', 'ENTP', 4), ('${B}', 'Tom', 'data:image/png;base64,xx', null, '1990-01-02', 'INTJ', 2), ('${K}', 'Kicked', null, null, null, null, 1);
insert into public.profiles (id, name, bot) values ('${BOT}', 'Bot', true);
insert into public.community_kicks values ('${K}');
insert into public.meal_follows values ('${B}', '${A}');`);
const SB = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
const meal = (uid, n, lvl, cap, md, room) => `insert into public.messages (user_id, who, body, room, meal, created_at) values ('${uid}', 'x', '\u{1F37D} ${SB}${uid}/meal-abcd${n}.jpg#l=${lvl}&n=Dish%20${n}${cap ? ' ' + cap : ''}', '${room || 'all'}', ${md ? `'${JSON.stringify(md)}'` : 'null'}, now() - interval '${100 - n} minutes')`;
await db.exec(meal(A, 1, 'low', 'my secret caption', { v: 1, name: 'Dish 1', total: { kcal: 620, carbs: 6 }, secret: 'x' }) + ';' + meal(A, 2, 'high', '', null) + ';' + meal(A, 3, 'mid', '', null, 'dm') + ';' +
  `insert into public.messages (user_id, body) values ('${A}', 'just text'), ('${A}', '\u{1F37D} ${SB}${B}/meal-abcd9.jpg#l=low&n=Stolen');` + meal(B, 4, 'low', '', null) + ';' + meal(K, 5, 'low', '', null));
const S = fs.readFileSync(R + 'tx/public_page_20261220.sql', 'utf8').replace(/notify pgrst[^;]*;/g, '');
await db.exec(S); await db.exec(S); ok(true, 'the file runs twice');
const as = async (uid, f) => { await db.exec(uid ? `set role authenticated; select set_config('request.jwt.claims', '{"sub":"${uid}"}', false);` : `set role anon; select set_config('request.jwt.claims', '', false);`); try { return await f(); } finally { await db.exec(`reset role;`); } };
const one = async (uid, s) => Object.values((await as(uid, () => q(s)))[0])[0];

// handle rules
ok(await one(A, `select public.page_handle_free('lena')`) === 'ok', 'a free handle is ok');
ok(await one(A, `select public.page_handle_free('@Lena')`) === 'ok', 'a typed @ and capitals are read as the handle');
ok(await one(A, `select public.page_handle_free('lowispike.com/@lena')`) === 'ok', 'a pasted link is read as the handle');
ok(await one(A, `select public.page_handle_free('ab')`) === 'bad', 'too short is bad');
ok(await one(A, `select public.page_handle_free('le na')`) === 'bad', 'a space is bad');
ok(await one(A, `select public.page_handle_free('.lena')`) === 'bad', 'a leading dot is bad');
ok(await one(A, `select public.page_handle_free('studio')`) === 'reserved', 'a site folder is reserved');
ok(await one(A, `select public.page_handle_free('admin')`) === 'reserved', 'admin is reserved');
ok(await fails(() => as(null, () => q(`select public.page_handle_free('lena')`))), 'a visitor cannot probe handles');
ok(await fails(() => as(null, () => q(`select public.page_set(true, 'lena')`))), 'a visitor cannot switch anything');

// the switch
let r = await one(A, `select public.page_me()`);
ok(r.handle == null && r.on === false, 'a page starts off without a handle');
r = await one(A, `select public.page_set(true, null)`); ok(r.ok === false && r.why === 'bad', 'on without a handle is refused');
r = await one(A, `select public.page_set(true, 'Lena')`); ok(r.ok === true && r.on === true && r.handle === 'lena', 'on with a handle');
ok(await one(B, `select public.page_handle_free('lena')`) === 'taken', 'someone else sees it taken');
ok(await one(A, `select public.page_handle_free('lena')`) === 'mine', 'the owner sees it as theirs');
r = await one(B, `select public.page_set(true, 'lena')`); ok(r.ok === false && r.why === 'taken', 'a taken handle is refused');
ok(await fails(() => as(B, () => q(`update public.profiles set handle = 'lena' where id = '${B}'`))), 'a direct write cannot steal a handle');
ok(await fails(() => as(B, () => q(`update public.profiles set handle = 'studio' where id = '${B}'`))), 'a direct write cannot take a reserved word');
r = await one(K, `select public.page_set(true, 'kicked')`); ok(r.ok === false && r.why === 'notallowed', 'a removed person cannot open a page');

// what a visitor reads
let P = await one(null, `select public.public_page('lena')`);
ok(P.name === 'Lena' && P.lv === 4 && P.bday === '0004-06-16' && P.mbti === 'ENTP' && P.followers === 1, 'the public fields');
ok(P.uid === undefined, 'a visitor does not get the account id');
ok(P.avatar === 'https://x.example/a.jpg' && P.look === '1.2.3', 'picture and companion look');
ok(P.meals_n === 2 && P.meals.length === 2, 'only room-all meal posts of this person (no text, no other room, no other person\'s photo)');
ok(!JSON.stringify(P).includes('secret'), 'no caption and no unknown photo-check field leaks');
ok(P.meals[0].n === 'Dish%202' && P.meals[1].md.total.kcal === 620 && P.meals[1].lvl === 'low', 'newest first, with the label and the numbers');
ok((await one(A, `select public.public_page('lena')`)).uid === A, 'a member gets the id to open the in-app page');
await as(A, () => q(`select public.page_set(false, null)`));
P = await one(null, `select public.public_page('lena')`); ok(P.private === true && !P.name && !P.meals, 'off: private, nothing else');
ok((await one(A, `select public.page_me()`)).handle === 'lena', 'off keeps the handle reserved');
ok((await one(B, `select public.page_link('${A}')`)) === null, 'no link while off');
ok((await one(null, `select public.public_page('nobody')`)).missing === true, 'an unknown handle is nobody');
ok((await one(null, `select public.public_page('u')`)).missing === true, 'a reserved word is nobody');
await db.exec(`update public.profiles set handle = 'tom', page_public = true where id = '${B}'`);
P = await one(null, `select public.public_page('tom')`); ok(P.bday === undefined && P.mbti === undefined && P.avatar === undefined, 'a full birthday or a data picture is never shown');
await db.exec(`update public.profiles set handle = 'kicked', page_public = true where id = '${K}'`);
ok((await one(null, `select public.public_page('kicked')`)).missing === true, 'a removed person has no page');
ok((await one(A, `select public.page_link('${B}')`)) === 'tom', 'a member reads a public link');

// recipes
const mid = (await q(`select id::text from public.messages where user_id = '${A}' and body like '%Dish 1%' or (user_id = '${A}' and body like '%Dish%201%')`))[0].id;
await db.exec(`insert into public.meal_recipes values ('${mid}', 'en', '{"title":"Dish 1","ing":[{"n":"Egg"}]}')`);
ok((await one(null, `select public.public_recipe('${mid}', 'en')`)) === null, 'no recipe while the page is off');
await as(A, () => q(`select public.page_set(true, null)`));
ok((await one(null, `select public.public_recipe('${mid}', 'en')`)).title === 'Dish 1', 'a written recipe while the page is on');
ok((await one(null, `select public.public_recipe('${mid}', 'de')`)) === null, 'never a new one');
ok(await fails(() => as(null, () => q(`select * from public.messages`))), 'a visitor still cannot read messages');
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
