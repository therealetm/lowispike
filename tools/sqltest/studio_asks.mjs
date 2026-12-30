/* The asks SQL (supabase/tx/studio_ai_asks_20261230.sql) on a real Postgres in memory. Not part of `node --test`. By hand:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/studio_asks.mjs . && REPO=<repo> node studio_asks.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows, x = s => db.exec(s);
await x(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, raw_app_meta_data jsonb default '{}'::jsonb, is_anonymous boolean default false);
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
insert into storage.buckets values ('studio-assistant','studio-assistant',false,104857600,array['video/mp4','image/jpeg']);
grant usage on schema public to anon, authenticated, service_role;
create table public.app_admins (user_id uuid primary key);
create table public.studio_connect_links (id uuid primary key default gen_random_uuid(), uid uuid not null, off_at timestamptz);
`);
const run = async () => db.exec(fs.readFileSync(R + 'tx/studio_ai_asks_20261230.sql', 'utf8'));
await run(); const last = await run();   /* twice: safe */
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
console.log(last[last.length - 1].rows);
ok(/rls true, line rls true, closed to people true/.test(last[last.length - 1].rows[0].result), 'both tables closed to people');
ok((await q(`select allowed_mime_types a from storage.buckets`))[0].a.includes('audio/wav'), 'the store takes sounds');
const A = '00000000-0000-4000-8000-000000000001', B = '00000000-0000-4000-8000-000000000002', ask = n => '10000000-0000-4000-8000-' + String(n).padStart(12, '0');
await x(`insert into auth.users(id) values ('${A}'),('${B}')`);
const one = async (s, p) => (await q('select ' + s + ' r', p))[0].r;
const put = (u, n, step = 'words', o = {}) => one('public.studio_ask_put($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [u, ask(n), step, 'words', 'swipe', 'T' + n, JSON.stringify(o.body || { prompt: 'p', format: { type: 'object' } }), o.keep ? JSON.stringify(o.keep) : null, o.open || 12, o.day || 300]);
const look = (u, n = 4, hold = 25, first = true) => one('public.studio_ask_next($1,$2,$3,$4)', [u, n, hold, first]);
const next = async (...a) => (await look(...a)).asks;
const ans = (u, id, a, why = null, note = null) => one('public.studio_ask_answer($1,$2,$3,$4,$5)', [u, id, a ? JSON.stringify(a) : null, why, note]);
const st = (u, n, seen = true, full = false) => one('public.studio_ask_state($1,$2,$3,$4)', [u, ask(n), seen, full]);
ok((await put(A, 1)).error === 'connect', 'nobody connected: no row is made, the page shows the connect screen');
ok(!(await q('select 1 from public.studio_ai_asks')).length, 'really no row');
await x(`insert into public.studio_connect_links(uid) values ('${A}')`);
const p1 = await put(A, 1, 'words', { keep: { views: 5 } }); ok(p1.new && p1.state === 'queued', 'a tap makes one ask');
const p1b = await put(A, 1); ok(!p1b.new && p1b.id === p1.id && p1b.keep.views === 5, 'the same tap again: the same row, what was kept is still there');
ok((await next(B)).length === 0, 'somebody else sees nothing');
let w = await next(A); ok(w.length === 1 && w[0].id === p1.id && w[0].body.prompt === 'p', 'the assistant takes it with everything in it');
ok((await next(A)).length === 0, 'it is taken once');
let s = await st(A, 1); ok(s.asks[0].state === 'working' && s.asks[0].tries === 1 && !('answer' in s.asks[0]), 'the page sees: working');
ok(new Date(s.line.until) > new Date(s.now) && s.line.on === true, 'and that the assistant is on the line');
ok(await ans(B, p1.id, { a: 1 }) === 'gone', 'a stranger cannot answer it');
ok(await ans(A, p1.id, null, null, 'listening') === 'ok' && (await st(A, 1)).asks[0].note === 'listening', 'a word on the way');
ok(await ans(A, p1.id, { transcript: 'x' }) === 'ok' && await ans(A, p1.id, { transcript: 'y' }) === 'had', 'answered once, the second changes nothing');
s = await st(A, 1, true, true); ok(s.asks[0].answer.transcript === 'x' && s.asks[0].keep.views === 5 && s.asks[0].state === 'done', 'the server reads the answer');
/* silent */
await put(A, 2); w = await next(A); ok(w.length === 1, 'taken');
for (let i = 1; i <= 3; i++) {
  await x(`update public.studio_ai_asks set heard_at = now() - interval '6 minutes' where ask = '${ask(2)}'`);
  s = await st(A, 2); if (i < 3) { ok(s.asks[0].state === 'queued', 'silent for five minutes: back in line (' + i + ')'); w = await next(A); ok(w.length === 1 && w[0].tries === i + 1, 'taken again'); }
}
ok(s.asks[0].state === 'failed' && s.asks[0].why === 'silent', 'after the third time it ends honestly');
ok(await ans(A, w[0].id, { late: true }) === 'ok' && (await st(A, 2)).asks[0].state === 'done', 'a late answer still counts');
/* stop, why, limits */
const p3 = await put(A, 3, 'words', { body: { prompt: 'p', files: [{ path: 'a/b.mp4' }] } }); ok((await one('public.studio_ask_stop($1,$2)', [A, ask(3)]))[0] === 'a/b.mp4', 'stopped: its files are named');
ok(await ans(A, p3.id, { a: 1 }) === 'gone', 'a stopped one takes no answer');
const p4 = await put(A, 4); ok(await ans(A, p4.id, null, 'the video is gone') === 'ok' && (await st(A, 4)).asks[0].why === 'the video is gone', 'it can say why not');
await put(A, 5); await put(A, 6); ok((await put(A, 7, 'words', { open: 2 })).error === 'full', 'not more open at a time than allowed');
ok((await put(A, 8, 'words', { day: 3 })).error === 'day', 'not more in a day than allowed');
ok((await put(A, 9, 'Bad Step')).error === 'bad', 'a wrong name is refused');
/* the line */
await x(`update public.studio_ai_line set until = now() - interval '50 seconds'`); await next(A, 0); s = await st(A, 5); ok(s.line.gap >= 49 && s.line.gap <= 52, 'how long it was away is measured: ' + s.line.gap);
ok((await st(A, 5)).asks[0].state === 'queued', 'looking with p_n 0 takes nothing');
await next(A, 0, 25, false); ok((await st(A, 5)).line.gap >= 49, 'the later looks of one request do not change it');
ok(await one('public.studio_ask_wake($1,$2)', [A, 'http://x']) === false && await one('public.studio_ask_wake($1,$2)', [A, 'https://hooks.example.com/a']) === true, 'only https can be knocked at');
await x(`update public.studio_ai_line set until = now() - interval '1 second'`);
ok((await put(A, 10)).wake === 'https://hooks.example.com/a' && !(await put(A, 11)).wake, 'a new ask knocks, at most every 20 seconds');
/* forgetting */
await x(`update public.studio_ai_asks set created_at = now() - interval '3 days' where ask = '${ask(3)}'`);
const p12 = await put(A, 12); ok(p12.old && p12.old[0] === 'a/b.mp4' && !(await st(A, 3)).asks.length, 'forgotten after two days, the files are named');
await x(`update public.studio_ai_asks set created_at = now() - interval '25 hours' where ask = '${ask(5)}'`); ok((await st(A, 5)).asks[0].why === 'old', 'nothing waits longer than a day');
await x('set role authenticated'); let shut = ''; try { await q('select * from public.studio_ai_asks'); } catch (e) { shut = e.message; } await x('reset role'); ok(/permission denied/.test(shut), 'a person cannot read the table');
await x(`update public.studio_ai_asks set seen_at = now() - interval '10 minutes'`); ok((await look(A, 0)).busy === false, 'nobody in the Studio: the assistant may go');
await x(`update public.studio_ai_line set until = now() - interval '1 second', woke_at = null`); ok(await one('public.studio_ask_open($1)', [A]) === 'https://hooks.example.com/a' && (await look(A, 0)).busy === true, 'the Studio is open: it is knocked at and told to stay');
await x(`update public.studio_ai_asks set state = 'done' where uid = '${A}'`); await put(A, 20); w = await next(A); await x(`update public.studio_ai_asks set heard_at = now() - interval '2 minutes' where ask = '${ask(20)}'`);
ok((await next(A, 4, 25, false)).length === 0 && (await next(A)).length === 1, 'an answer that never arrived: handed out again when the assistant comes for more, not in the middle of a look');
await x(`delete from auth.users where id = '${A}'`); ok(!(await q('select 1 from public.studio_ai_asks')).length && !(await q(`select 1 from public.studio_ai_line where uid = '${A}'`)).length, 'gone with the account');
console.log(fails ? fails + ' FAILED' : 'all fine'); process.exit(fails ? 1 : 0);
