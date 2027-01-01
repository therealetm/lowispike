/* Free and Power keep their own seconds (supabase/tx/studio_seconds_plan_20270101.sql) on a real Postgres in memory. Not part of `node --test`.
   By hand, like tools/sqltest/studio_seconds.mjs: copy it to a folder with @electric-sql/pglite and run REPO=<repo> node studio_seconds_plan.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import { createRequire } from 'module';
const REPO = (process.env.REPO || process.cwd()).replace(/\/$/, ''), C = createRequire(import.meta.url)(REPO + '/studio/connect-core.js');
const db = new PGlite(), x = s => db.exec(s), one = async (s, p) => (await db.query('select ' + s + ' r', p)).rows[0].r;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create table public.studio_video_room (uid uuid primary key, more boolean not null default false, at timestamptz not null default now());
create table public.studio_video_seconds (uid uuid, job uuid, turn integer default 0, sec numeric, made boolean default false, at timestamptz default now());
create function public.studio_video_week() returns integer language sql immutable as $$ select 45 $$;`);
const U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), put = (u, j, sec) => x(`insert into public.studio_video_seconds(uid, job, sec) values ('${U(u)}', '${U(100 + j)}', ${sec})`);
const plan = async (u, more) => C.planOf(await one('public.studio_video_plan($1,$2)', [U(u), more === undefined ? null : more]), Date.now());
await put(1, 1, 200); await put(1, 2, 92); await put(2, 3, 30); await put(3, 4, 10); await x(`insert into public.studio_video_room(uid, more) values ('${U(3)}', true)`);
const sql = fs.readFileSync(REPO + '/supabase/tx/studio_seconds_plan_20270101.sql', 'utf8'); await x(sql); await put(2, 9, 5); const last = await x(sql);
ok(/without a plan true, closed to people true/.test(last[last.length - 1].rows[0].done), last[last.length - 1].rows[0].done);
let p = await plan(1); ok(p.used === 0 && p.left === 45 && p.others.length === 2, '292 s were never the free plan: free says 0 of 45');
p = await plan(1, true); ok(p.used === 292 && p.others.length === 0, 'and Power still knows them');
p = await plan(2); ok(p.used === 35 && p.left === 10, 'a free week stays as it was');
p = await plan(3); ok(p.more && p.used === 10, 'booked with Power chosen');
await put(3, 5, 7); await plan(3, false); await put(3, 6, 40); p = await plan(3); ok(p.used === 40 && p.left === 5, 'after a change of plan only the free ones count');
ok(await one('public.studio_video_fits($1,5,null)', [U(3)]) === true && await one('public.studio_video_fits($1,6,null)', [U(3)]) === false, 'the limit at the server measures the same');
await plan(3, true); ok(await one('public.studio_video_fits($1,600,null)', [U(3)]) === true, 'Power is not stopped');
await x(sql); p = await plan(3, false); ok(p.used === 40, 'run again later: nothing is sorted anew');
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
