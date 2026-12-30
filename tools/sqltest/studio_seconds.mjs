/* The week's video seconds (supabase/tx/studio_video_seconds_20261230.sql) on a real Postgres in memory. Not part of `node --test`. By hand:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/studio_seconds.mjs . && REPO=<repo> node studio_seconds.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import { createRequire } from 'module';
const REPO = (process.env.REPO || process.cwd()).replace(/\/$/, ''), C = createRequire(import.meta.url)(REPO + '/studio/connect-core.js');
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows, x = s => db.exec(s);
await x(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, raw_app_meta_data jsonb default '{}'::jsonb, is_anonymous boolean default false);
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
grant usage on schema public to anon, authenticated, service_role;
create table public.app_admins (user_id uuid primary key);
create or replace function auth.uid() returns uuid language sql as $$ select null::uuid $$;
`);
const run = f => x(fs.readFileSync(REPO + '/supabase/tx/' + f, 'utf8').replace(/create extension if not exists (pg_net|pg_cron)[^;]*;/gi, ''));
const FILES = ['studio_connect_20261227.sql', 'studio_claude_bridge_20261229.sql', 'studio_connect_yes_20261229.sql', 'studio_connect_pass_20261229.sql', 'studio_job_flow_20261229.sql', 'studio_me_20261229.sql', 'studio_me_place_20261229.sql', 'studio_pass_one_link_20261229.sql', 'studio_job_official_20261230.sql'];
for (const f of FILES) await run(f);
await run('studio_video_seconds_20261230.sql'); const last = await run('studio_video_seconds_20261230.sql');   /* twice: safe */
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
console.log(last[last.length - 1].rows[0]);
ok(/rls true, closed to people true/.test(last[last.length - 1].rows[0].done), 'closed to people');
const one = async (s, p) => (await q('select ' + s + ' r', p))[0].r;
ok(await one('public.studio_video_week()') === C.PLAN.week, 'the database and the app say the same number');
const U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'); let nu = 0;
const person = async () => { const u = U(++nu); await x(`insert into auth.users(id) values ('${u}')`); return u; };
const job = async (u, o = {}) => (await one('public.studio_job_create($1,$2,$3,$4)', [u, 'food_video', 'Soup', JSON.stringify({ flow: 'preview_first', workflow: 'viral-words-over-food', ...o })])).id;
const send = (u, id, phase, rep) => one('public.studio_job_deliver($1,$2,$3,$4,$5)', [u, id, phase, JSON.stringify([{ name: phase + '.mp4', path: u + '/' + id + '/' + phase + '.mp4', kind: 'video', of: phase }]), JSON.stringify(rep || {})]);
const yes = (u, id, ...a) => one('public.studio_job_approve($1,$2,$3,$4,$5)', [u, id, ...a]);
const plan = async u => C.planOf(await one('public.studio_video_plan($1,null)', [u]), Date.now());
const st = async id => (await q('select state, payload, reports from public.studio_assistant_jobs where id = $1', [id]))[0];

let u = await person(), a = await job(u), r;
ok((await plan(u)).left === 45, 'nothing used: 45 s left');
r = await send(u, a, 'preview', { film: 41, need: 15 }); ok(r.state === 'preview_ready' && (await plan(u)).left === 45, 'a preview uses nothing');
r = await yes(u, a, 15, 15, false); ok(r.state === 'approved' && (await plan(u)).left === 30, 'the yes books 15 s'); ok((await st(a)).payload.loop === 15, 'and the loop is written into the job');
await yes(u, a, 15, 15, false); ok((await plan(u)).left === 30, 'a second tap books nothing twice');
r = await send(u, a, 'official', { film: 41, video_seconds: 20 }); ok(r.state === 'official_ready' && (await plan(u)).left === 25, 'it took 20 s with its tries: 25 s left');
await x(`update public.studio_assistant_jobs set state = 'deleted' where id = '${a}'`); ok((await plan(u)).left === 25, 'a deleted video still counts');
let b = await job(u); await send(u, b, 'preview', { film: 60, need: 60 });
r = await yes(u, b, 60, null, false); ok(r.error === 'over' && (await st(b)).state === 'preview_ready' && (await plan(u)).left === 25, '60 s: stopped, nothing started, nothing booked');
r = await yes(u, b, 60, null, true); ok(r.state === 'approved' && (await plan(u)).used === 80, 'told and wanted all the same: it goes on and is counted');
await x(`update public.studio_assistant_jobs set state = 'deleted' where id = '${b}'`); ok((await plan(u)).used === 20, 'taken back before anybody began: not counted');

u = await person(); a = await job(u, { loop: 15 }); await send(u, a, 'preview', { film: 41, need: 15 }); await yes(u, a, 41, 0, false);
ok((await st(a)).payload.loop === undefined && (await plan(u)).left === 4, 'every picture moves: the loop is gone from the job, 41 s booked');
await q('select public.studio_job_seen($1,$2,true)', [u, a]); await x(`update public.studio_assistant_jobs set official_started_at = now() where id = '${a}'`); await x(`update public.studio_assistant_jobs set state = 'deleted' where id = '${a}'`); ok((await plan(u)).left === 4, 'deleted while it was being made: counted');
await x(`update public.studio_video_seconds set at = now() - interval '7 days 1 minute' where uid = '${u}'`); ok((await plan(u)).left === 45, 'after seven days it is back');

u = await person(); await one('public.studio_assistant_always($1,true)', [u]);
for (const n of [1, 2, 3]) { a = await job(u); r = await send(u, a, 'preview', { film: 41, need: 15 }); ok(r.state === 'approved' && r.held === false, 'always approve, video ' + n + ': goes on by itself'); r = await send(u, a, 'official', { film: 41 }); }
ok((await plan(u)).left === 0, 'three videos: the week is full'); a = await job(u); r = await send(u, a, 'preview', { film: 41, need: 15 });
ok(r.state === 'preview_ready' && r.held === true && r.always === false && (await st(a)).reports.preview.held === true, 'the fourth waits for the person');
await one('public.studio_video_plan($1,true)', [u]); r = await yes(u, a, 41, 0, false); ok(r.state === 'approved', 'with an upgrade nothing is stopped'); ok((await plan(u)).more === true && (await plan(u)).used === 86, 'but counted');

u = await person(); a = await job(u); await send(u, a, 'preview', { film: 30, need: 30 }); await yes(u, a, 30, null, false); await send(u, a, 'official', { film: 30 });
const redo = (o) => one('public.studio_job_redo($1,$2,$3,5)', [u, a, JSON.stringify(o)]);
r = await redo({ why: ['person'], need: 30, sure: false }); ok(r.error === 'over' && (await st(a)).state === 'official_ready', 'sent back once more: 30 s do not fit any more, said first');
r = await redo({ why: ['sound'], need: 0, sure: false }); ok(r.state === 'approved' && (await plan(u)).left === 15, 'only the sound: no video time');
await send(u, a, 'official', { film: 30 }); r = await redo({ why: ['person'], need: 30, sure: true }); ok(r.state === 'approved' && (await plan(u)).used === 60, 'and with a yes 30 s more');

u = await person(); a = await job(u, { seconds: 60 }); await send(u, a, 'preview', { film: 60, need: 60 }); const again = o => one('public.studio_job_again($1,$2,$3,2)', [u, a, JSON.stringify(o)]);
r = await again({ short: 15 }); let j = await st(a); ok(r.state === 'queued' && j.state === 'queued' && j.payload.short === 15 && j.reports.change.short === 15 && !j.reports.preview, 'make it 15 seconds: a new free preview is asked for'); ok((await plan(u)).left === 45, 'and nothing is used');
await send(u, a, 'preview', { film: 15, need: 15 }); r = await again({ why: ['look', 'other'], note: 'the blue shirt' }); j = await st(a); ok(r.n === 2 && j.reports.change.note === 'the blue shirt' && j.payload.short === 15, 'something to change: said and kept, still short');
await send(u, a, 'preview', { film: 15, need: 15 }); r = await again({ why: ['look'] }); ok(r.error === 'limit', 'not for ever');
r = await one('public.studio_job_approve($1,$2)', [u, a]); ok(r.state === 'approved' && (await plan(u)).left === 30, 'an app from before approves as before, and it is counted');
a = await job(u, { make: 'photo' }); await x(`update public.studio_assistant_jobs set state = 'approved' where id = '${a}'`); ok((await plan(u)).left === 30, 'a photo uses none');
let shut = ''; await x('set role authenticated'); try { await q('select * from public.studio_video_seconds'); } catch (e) { shut = e.message; } await x('reset role'); ok(/permission denied/.test(shut), 'nobody reads the table');
await x(`delete from auth.users where id = '${u}'`); ok(!(await q(`select 1 from public.studio_video_seconds where uid = '${u}'`)).length, 'it goes with the account');
console.log(fails ? fails + ' FAILED' : 'all fine'); process.exit(fails ? 1 : 0);
