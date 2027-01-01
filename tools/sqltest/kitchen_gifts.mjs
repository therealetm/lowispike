/* supabase/tx/kitchen_gifts_20270101.sql on a real Postgres in memory. Not part of `node --test`. Run it by hand like courses.mjs:
   REPO=<repo> node kitchen_gifts.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const db = new PGlite(), x = s => db.exec(s), q = async s => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const O = '00000000-0000-4000-8000-000000000001', M = '00000000-0000-4000-8000-000000000002', N = '00000000-0000-4000-8000-000000000003';
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role; create schema auth; create table auth.users (id uuid primary key); insert into auth.users values ('${O}'), ('${M}'), ('${N}');
create table public.app_admins (user_id uuid primary key); insert into public.app_admins values ('${O}');`);
const sql = fs.readFileSync((process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/kitchen_gifts_20270101.sql', 'utf8'); await x(sql); await x(sql);
const as = async (r, s) => { await x('set role ' + r); try { return await q(s); } catch (e) { return e.message; } finally { await x('reset role'); } };
for (const r of ['anon', 'authenticated']) for (const s of ['select * from public.kitchen_gifts', `select public.kitchen_gift_get('${M}')`, `select public.kitchen_gift_done('${M}','${M}','all')`, `select public.kitchen_gift_ready('${M}','${M}')`, `select public.kitchen_gift_put('${O}','${M}','{}',false,false)`]) ok(/permission denied/.test(await as(r, s)), r + ' may not: ' + s.slice(7, 45));
const f = async s => (await as('service_role', `select public.${s} as v`))[0].v, H = `'{"meals":[{"name":"Soup"}]}'::jsonb`;
ok(await f(`kitchen_gift_put('${M}','${N}',${H},false,false)`) === null, 'only the owner gives one'); ok(await f(`kitchen_gift_put('${O}','${O.replace(/1$/, '9')}',${H},false,false)`) === null, 'nobody: nothing'); ok(await f(`kitchen_gift_put('${O}','${M}',null,false,true)`) === null, 'an empty one: nothing');
let g = await f(`kitchen_gift_put('${O}','${M}',${H},false,true)`), r = await f(`kitchen_gift_get('${M}')`); ok(g.id && g.pending === null && r.heard.meals.length === 1 && r.at && !r.waits, 'meals only: ready at once');
ok((await f(`kitchen_gift_done('${M}','${g.id}','foods')`)).files.length === 0 && (await f(`kitchen_gift_get('${M}')`)).heard === null, 'the phone has them: wiped here');
const a = await f(`kitchen_gift_put('${O}','${M}',null,true,true)`); r = await f(`kitchen_gift_get('${M}')`); ok(a.pending === `${M}/kitchen/${a.id}.mp4` && r.waits && !r.video && !r.at, 'a video: waits until it has arrived');
ok(await f(`kitchen_gift_ready('${M}','${g.id}')`) === null, 'an older gift cannot be finished'); ok((await f(`kitchen_gift_ready('${M}','${a.id}')`)).old === null && (await f(`kitchen_gift_get('${M}')`)).video === a.pending, 'then it is there');
const b = await f(`kitchen_gift_put('${O}','${M}',${H},true,false)`), c = await f(`kitchen_gift_put('${O}','${M}',${H},true,false)`); ok(b.stale === null && c.stale === b.pending, 'a try that never arrived is named for deletion'); ok((await f(`kitchen_gift_get('${M}')`)).video === a.pending, 'the old video stays until the new one is there');
ok((await f(`kitchen_gift_ready('${M}','${c.id}')`)).old === a.pending, 'then the old one is named for deletion'); r = await f(`kitchen_gift_done('${M}','${c.id}','all')`); ok(r.files[0] === c.pending && await f(`kitchen_gift_get('${M}')`) === null, 'delete: the row and the file');
await f(`kitchen_gift_put('${O}','${N}',${H},false,true)`); await x(`delete from auth.users where id = '${N}'`); ok((await q('select count(*)::int n from public.kitchen_gifts'))[0].n === 0, 'an account that is deleted takes it along');
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
