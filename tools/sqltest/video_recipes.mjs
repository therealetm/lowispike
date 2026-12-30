/* supabase/tx/video_recipes_20261230.sql on a real Postgres in memory. Not part of `node --test`. Run it by hand like studio_lock.mjs:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/video_recipes.mjs . && REPO=<repo> node video_recipes.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/', db = new PGlite(), x = (s) => db.exec(s), q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create schema cron; create table cron.job (jobname text primary key, schedule text, command text);
create function cron.schedule(a text, b text, c text) returns int language sql as $$ insert into cron.job values (a, b, c) on conflict (jobname) do update set command = excluded.command; select 1 $$;
create function cron.unschedule(a text) returns boolean language sql as $$ delete from cron.job where jobname = a; select true $$;
create schema net; create table net.calls (url text, headers jsonb); create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int) returns int language sql as $$ insert into net.calls values (url, headers); select 1 $$;
create table public.tx_cfg (id int primary key, tick text); insert into public.tx_cfg values (1, 'k');
create table public.tx_jobs (id int primary key, kind text, total int); create table public.tx_items (id bigserial primary key, job int, platform text, url text, title text, status text, text text);
insert into public.tx_jobs values (1, 'links', 91), (2, 'channel', 91), (3, 'links', 91), (4, 'links', 3);
insert into public.tx_items (job, platform, url, title, status, text) values
 (1, 'tiktok', 'https://vm.tiktok.com/A/', '@Lena.kocht: Bowl', 'done', 'CAPTION: a bowl with many good things in it and more of them SPOKEN: - ON SCREEN: - SHOWN: she cooks'),
 (1, 'tiktok', 'https://vm.tiktok.com/B/', 'no handle here', 'done', 'CAPTION: only the caption came back for this one, but it is long enough to read'),
 (1, 'tiktok', 'https://vm.tiktok.com/C/', '@tom: x', 'failed', ''), (1, 'tiktok', 'https://vm.tiktok.com/D/', '@tom: x', 'done', 'short'),
 (2, 'tiktok', 'https://vm.tiktok.com/E/', '@tom: x', 'done', 'SHOWN: a channel is not a list of recipes, so it stays out of here completely'),
 (3, 'tiktok', 'https://vm.tiktok.com/F/', '@tom: x', 'done', 'just the spoken words of one single video, never asked for in full, stays out'),
 (4, 'tiktok', 'https://vm.tiktok.com/G/', '@tom: x', 'done', 'CAPTION: one of three videos he saved for himself, which nobody else should ever see SHOWN: he cooks');`);
const sql = fs.readFileSync(R + 'video_recipes_20261230.sql', 'utf8'); await x(sql); await x(sql);
const rows = await q('select item, url, creator, state from public.video_recipes order by item');
ok(rows.length === 2 && rows[0].creator === 'lena.kocht' && rows[1].creator === '', 'only the finished videos of a full list: ' + JSON.stringify(rows.map((r) => r.url)));
const as = async (r, s) => { await x('set role ' + r); try { return await q(s); } catch (e) { return e.message; } finally { await x('reset role'); } };
ok(/permission denied/.test(await as('anon', 'select * from public.video_recipes')) && /permission denied/.test(await as('authenticated', "update public.video_recipes set state = 'ok'")), 'the table is closed');
ok(/permission denied/.test(await as('authenticated', 'select public.video_recipes_fill()')), 'only the server fills it');
ok(JSON.stringify((await as('anon', "select public.video_recipes_list('de') l"))[0].l) === '[]', 'nothing finished: an empty list');
await x(`update public.video_recipes set state = 'ok', thumb = 't', rec = '{"en":{"n":"Bowl","ing":[{"n":"Egg","q":"2"}],"steps":["Fry."],"swap":""},"de":{"n":"Schüssel","ing":[{"n":"Ei","q":"2"}],"steps":["Braten."],"swap":"x"}}' where item = 1`);
const de = (await as('anon', "select public.video_recipes_list('de') l"))[0].l, es = (await as('authenticated', "select public.video_recipes_list('es') l"))[0].l;
ok(de.length === 1 && de[0].n === 'Schüssel' && de[0].by === 'lena.kocht' && de[0].swap === 'x', 'everyone reads the finished ones'); await x("update public.video_recipes set rec = jsonb_set(rec, '{de,swap}', '\"Kein Ersatz nötig, da alles passt.\"') where item = 1"); ok((await as('anon', "select public.video_recipes_list('de') l"))[0].l[0].swap === '', 'a sentence that says nothing was replaced is not shown'); ok(es[0].n === 'Bowl', 'a missing language falls back to English'); ok(Array.isArray(de[0].e) && de[0].e.length === de[0].ing.length, 'the English food names come along (for the food pictures)');
const cmd = (await q("select command from cron.job where jobname = 'video-recipes'"))[0].command; await x(cmd); ok((await q('select * from net.calls')).length === 1, 'one waiting video: the job calls');
await x("update public.video_recipes set state = 'no' where item = 2; truncate net.calls;"); await x(cmd); ok((await q('select * from net.calls')).length === 0, 'nothing left: it does not call');
await x('delete from public.tx_items; delete from public.tx_jobs'); ok((await q("select 1 from public.video_recipes")).length === 2, 'deleting the list keeps the recipes');
console.log(bad ? bad + ' failed' : 'all right'); process.exit(bad ? 1 : 0);
