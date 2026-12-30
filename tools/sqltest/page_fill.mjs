/* supabase/tx/page_fill_20261230.sql on a real Postgres in memory (run by hand):
     cd <dir with @electric-sql/pglite> && cp <repo>/tools/sqltest/page_fill.mjs . && REPO=<repo> node page_fill.mjs
   The owner puts links on the page of somebody who already has an account. Checked here: nobody but the service role reaches it, only
   the owner's id may stand behind it, nothing the person had can go or change, the page is never made public by it, two at the same
   moment cannot lose anything, "take it back" gives exactly the old page and never writes over the person's own change, and the person
   can read the note and take the links out. Fixture people only. */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite(), q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const fails = async (f) => { try { await f(); return false; } catch (e) { return true; } };
const id = (n) => '00000000-0000-4000-8000-0000000000' + n, O = id('0a'), MIA = id('b0'), TOM = id('b1'), GUEST = id('b2'), TEST = id('b3'), KICKED = id('b4'), PCT = id('b5');
await db.exec(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}', is_anonymous boolean default false);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create table public.profiles (id uuid primary key, name text default '', avatar text, look text, bday text, mbti text, lv int default 1, xp int default 0, bot boolean default false, test boolean default false);
alter table public.profiles enable row level security;
create table public.messages (id uuid primary key default gen_random_uuid(), user_id uuid, who text, body text, room text default 'all', meal jsonb, created_at timestamptz default now());
create table public.meal_follows (follower uuid, followee uuid); create table public.meal_recipes (message_id text, lang text, recipe jsonb);
create table public.community_kicks (user_id uuid primary key); create table public.app_admins (user_id uuid primary key);
insert into auth.users (id, is_anonymous) values ('${O}', false), ('${MIA}', false), ('${TOM}', false), ('${GUEST}', true), ('${TEST}', false), ('${KICKED}', false), ('${PCT}', false);
insert into public.app_admins values ('${O}');`);
process.on('unhandledRejection', e => { console.log('ERROR ' + String(e && e.message).slice(0, 300)); process.exit(1); });
const run = async f => db.exec(fs.readFileSync(R + 'tx/' + f, 'utf8').replace(/notify pgrst[^;]*;/g, ''));
for (const f of ['public_page_20261220.sql', ...fs.readdirSync(R + 'tx').filter(f => /^page_kit(_[a-z]+)?_202612\d\d\.sql$/.test(f)).sort((a, b) => a.match(/\d{8}/)[0] - b.match(/\d{8}/)[0] || a.length - b.length)]) await run(f);
await db.exec(`insert into public.profiles (id, name, test) values ('${O}', 'Owner', false), ('${MIA}', 'Mia Backt', false), ('${TOM}', 'Tom', false), ('${GUEST}', 'Mia Guest', false), ('${TEST}', 'Mia Test', true), ('${KICKED}', 'Mia Gone', false), ('${PCT}', '100% Mia_x', false); insert into public.community_kicks values ('${KICKED}'); update public.profiles set handle = 'miabackt', page_public = true where id = '${MIA}'`);
await run('page_fill_20261230.sql'); await run('page_fill_20261230.sql'); ok(true, 'the file runs twice');
const as = async (role, f, sub) => { await db.exec(`set role ${role}; select set_config('request.jwt.claims', '${sub ? JSON.stringify({ sub }) : ''}', false)`); try { return await f(); } finally { await db.exec("reset role; select set_config('request.jwt.claims', '', false)"); } };
const one = async (role, s, sub) => Object.values((await as(role, () => q(s), sub))[0])[0];
const J = (o) => "'" + JSON.stringify(o).replace(/'/g, "''") + "'::jsonb", set = (by, who, was, kit) => one('service_role', `select public.page_fill_set('${by}', '${who}', ${J(was)}, ${J(kit)})`), get = (who) => one('service_role', `select public.page_fill_get('${who}')`), find = async (s) => (await one('service_role', `select public.page_fill_find('${s}')`)).map((x) => x.name);
const kitOf = async (who) => ((await q(`select kit from public.page_kits where user_id = '${who}'`))[0] || {}).kit || null;
const L = (t, u) => ({ t, u: 'https://' + u });

for (const role of ['anon', 'authenticated']) {
  ok(await fails(() => as(role, () => q('select * from public.page_fills'))), role + ' cannot read the list');
  for (const c of [`page_fill_find('mia')`, `page_fill_get('${MIA}')`, `page_fill_set('${O}', '${MIA}', '{}', '{}')`, `page_fill_undo('${MIA}')`, `page_fill_keeps('{}', '{}')`, `page_fill_count('{}')`]) ok(await fails(() => as(role, () => q('select public.' + c), MIA)), role + ' cannot call ' + c.slice(0, 18));
}
ok(await fails(() => as('anon', () => q('select public.page_fill_me()'))) && await fails(() => as('anon', () => q('select public.page_fill_answer(true)'))), 'signed out: nothing to read, nothing to answer');

ok(JSON.stringify(await find('mia')) === '["Mia Backt","100% Mia_x"]', 'the search: members only, no guest, no test account, nobody who was removed; names that start with it first');
ok(JSON.stringify(await find('@miab')) === '["Mia Backt"]' && JSON.stringify(await find('100%')) === '["100% Mia_x"]' && (await find('m_a')).length === 0 && (await find('m')).length === 0, 'by link name; % and _ mean themselves; one letter finds nobody');

const mine = { bio: 'I bake.', links: [L('My shop', 'mia-backt.example/shop')], social: { instagram: 'https://www.instagram.com/mia.backt' } };
await db.exec(`insert into public.page_kits (user_id, kit) values ('${MIA}', ${J(mine)})`);
const g = await get(MIA); ok(g.ok && g.name === 'Mia Backt' && g.handle === 'miabackt' && g.public === true && g.n === 2 && g.undo === false, 'the page as it is');
for (const w of [GUEST, TEST, KICKED, id('ff')]) ok((await get(w)).why === 'gone' && (await set(O, w, {}, { links: [L('x', 'x.example')] })).why === 'gone', 'not a member with a page: nothing');
const more = { ...mine, links: mine.links.concat([L('Podcast', 'open.spotify.com/show/abc')]), social: { ...mine.social, tiktok: 'https://www.tiktok.com/@mia.backt' } };
ok((await set(TOM, MIA, mine, more)).why === 'no' && (await set(id('ff'), MIA, mine, more)).why === 'no', 'only the owner\'s id may stand behind it');
ok((await set(O, MIA, {}, more)).why === 'again', 'the page changed since it was read: nothing is stored');
for (const [k, n] of [[{ ...more, bio: 'Other' }, 'the sentence'], [{ ...more, bio: undefined }, 'the sentence gone'], [{ ...more, links: more.links.slice(1) }, 'a link gone'], [{ ...more, links: [L('Other name', 'mia-backt.example/shop'), more.links[1]] }, 'a link renamed'], [{ ...more, social: { ...more.social, instagram: 'https://www.instagram.com/other' } }, 'a network changed']]) ok((await set(O, MIA, mine, k)).why === 'keep', 'refused: ' + n);
ok((await set(O, MIA, mine, { ...more, links: more.links.concat([{ t: 'x', u: 'javascript:alert(1)' }]) })).why === 'kit' && (await set(O, MIA, mine, mine)).why === 'none', 'refused: a bad address; nothing new');
ok(JSON.stringify(await kitOf(MIA)) === JSON.stringify((await get(MIA)).kit) && (await get(MIA)).n === 2, 'after all of that her page is untouched');

const r1 = await set(O, MIA, mine, more); ok(r1.ok && r1.n === 4 && r1.was === 2, 'filled: two more things');
const note = await one('authenticated', 'select public.page_fill_me()', MIA); ok(note && note.n === 2 && note.undo === true, 'she finds the note');
ok((await one('authenticated', 'select public.page_fill_me()', TOM)) === null, 'somebody else does not');
const more2 = { ...(await kitOf(MIA)) }; more2.links = more2.links.concat([L('Recipes', 'mia-backt.example/rezepte')]);
ok((await set(O, MIA, await kitOf(MIA), more2)).n === 5 && (await get(MIA)).undo === true, 'filled again');
const u1 = await one('service_role', `select public.page_fill_undo('${MIA}')`); ok(u1.ok && u1.n === 2 && JSON.stringify(await kitOf(MIA)) === JSON.stringify((await db.query(`select ${J(mine)} k`)).rows[0].k), 'taken back: exactly the page from before the first time');
ok((await one('authenticated', 'select public.page_fill_me()', MIA)) === null && (await one('service_role', `select public.page_fill_undo('${MIA}')`)).why === 'gone', 'then there is nothing more to take back');

await set(O, MIA, mine, more); await db.exec(`update public.page_kits set kit = kit || '{"bio":"I bake bread."}' where user_id = '${MIA}'`);
ok((await one('service_role', `select public.page_fill_undo('${MIA}')`)).why === 'changed' && (await get(MIA)).undo === false && (await kitOf(MIA)).bio === 'I bake bread.', 'she changed something: it is hers, nothing is taken back over it');
ok((await one('authenticated', 'select public.page_fill_answer(false)', MIA)).why === 'changed' && (await one('authenticated', 'select public.page_fill_answer(true)', MIA)).ok && (await one('authenticated', 'select public.page_fill_me()', MIA)) === null, 'she keeps it: the note is gone');

const tomKit = { links: [L('Shop', 'tom.example/shop')], contact: { email: 'tom@tom-kocht.example' } };
ok((await set(O, TOM, {}, tomKit)).ok && (await get(TOM)).public === false && (await q(`select page_public p, handle h from public.profiles where id = '${TOM}'`))[0].h === null, 'an empty page is filled; it is not public and has no link name: that stays his own tap');
ok((await one('authenticated', 'select public.page_fill_answer(false)', TOM)).ok && (await kitOf(TOM)) === null, 'he takes it out again himself: the page is empty as before');
await set(O, TOM, {}, { contact: { email: 'tom@tom-kocht.example' } }); ok((await get(TOM)).ok && (await kitOf(TOM)).contact.email === 'tom@tom-kocht.example', 'only a contact address is something too');
await db.exec(`delete from auth.users where id = '${TOM}'`); ok((await q(`select count(*)::int n from public.page_fills where user_id = '${TOM}'`))[0].n === 0, 'the account goes: the row goes');
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
