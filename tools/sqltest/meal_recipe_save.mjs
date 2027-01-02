/* supabase/tx/meal_recipe_save_20270102.sql on a real Postgres in memory. Not part of `node --test`. Run it by hand like ai_share.mjs. */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/', db = new PGlite(), x = (s) => db.exec(s), q = async (s, p) => (await db.query(s, p)).rows;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const A = '00000000-0000-4000-8000-000000000001', B = '00000000-0000-4000-8000-000000000002';
await x(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated; create schema auth; grant usage on schema auth to anon, authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
create table public.messages (id text primary key, user_id uuid, body text);
create table public.meal_recipes (message_id text not null, lang text not null, recipe jsonb not null, created_at timestamptz not null default now(), primary key (message_id, lang),
  constraint meal_recipes_lang check (lang in ('en','de','es')), constraint meal_recipes_size check (jsonb_typeof(recipe) = 'object' and length(recipe::text) <= 6000));
insert into public.messages values ('pmeal1', '${A}', U&'\\+01F37D https://x/meal-1.jpg#l=low&n=Pudding'), ('ptext1', '${A}', 'Hello');
insert into public.meal_recipes values ('pmeal1', 'en', '{"title":"old"}'), ('pmeal1', 'es', '{"title":"viejo"}'), ('pother', 'en', '{"title":"stays"}');`);
const sql = fs.readFileSync(R + 'meal_recipe_save_20270102.sql', 'utf8'); await x(sql); await x(sql);
const save = async (role, uid, id, lang, rec) => { await x(`set t.uid = '${uid}'; set role ${role}`); try { return (await q('select public.meal_recipe_save($1,$2,$3) as z', [id, lang, rec])).at(0).z; } catch (e) { return e.message; } finally { await x('reset role'); } };
const good = { title: 'Pudding <b>', ing: [{ n: 'Rice flour', q: '50 g' }, { n: ' ', q: 'x' }, { n: 'Cocoa', q: '' }], steps: ['Cook the flour.', ' ', 'Mix the cocoa with a little water and pour it on top.'], own: true, evil: 1 };
ok(/not allowed/.test(await save('authenticated', B, 'pmeal1', 'de', good)), 'nobody else may change it');
ok(/not allowed/.test(await save('authenticated', A, 'ptext1', 'de', good)), 'only a meal has a recipe');
ok(/sign in/.test(await save('authenticated', '', 'pmeal1', 'de', good)), 'signed out: no');
ok(/permission denied/.test(await save('anon', A, 'pmeal1', 'de', good)), 'anon: no');
ok(/bad lang/.test(await save('authenticated', A, 'pmeal1', 'fr', good)), 'three languages');
for (const r of [{}, { ing: [], steps: [] }, { ing: 'x', steps: [] }, { ing: [{ n: 'a' }], steps: Array(11).fill('x') }, { ing: [{ n: ' ' }], steps: [] }]) ok(/bad recipe/.test(await save('authenticated', A, 'pmeal1', 'de', r)), 'refused: ' + JSON.stringify(r).slice(0, 40));
ok((await q(`select count(*)::int n from public.meal_recipes where message_id = 'pmeal1'`))[0].n === 2, 'a refused one changes nothing');
ok(await save('authenticated', A, 'pmeal1', 'de', good) === true, 'the poster saves');
const rows = await q(`select lang, recipe from public.meal_recipes where message_id = 'pmeal1'`);
ok(rows.length === 1 && rows[0].lang === 'de', 'the old languages are gone, this one is there');
const r = rows[0].recipe; ok(r.own === true && !('evil' in r) && r.ing.length === 2 && r.steps.length === 2 && !/[<>]/.test(JSON.stringify(r)) && /pour it on top/.test(r.steps[1]), 'plain shape, in order: ' + JSON.stringify(r));
ok((await q(`select count(*)::int n from public.meal_recipes where message_id = 'pother'`))[0].n === 1, 'other meals are not touched');
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
