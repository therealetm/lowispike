/* Clips from other chats (supabase/tx/studio_usage_20270101.sql) on a real Postgres in memory. Not part of `node --test`. By hand, like
   tools/sqltest/studio_week.mjs: copy it to a folder with @electric-sql/pglite and run REPO=<repo> node studio_usage.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import { createRequire } from 'module';
const REPO = (process.env.REPO || process.cwd()).replace(/\/$/, ''), C = createRequire(import.meta.url)(REPO + '/studio/connect-core.js');
const db = new PGlite(), x = s => db.exec(s), one = async (s, p) => (await db.query('select ' + s + ' r', p)).rows[0].r;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create schema auth; create table auth.users (id uuid primary key); create table public.app_admins (user_id uuid primary key);
create table public.studio_video_room (uid uuid primary key, more boolean not null default false, at timestamptz not null default now());
create table public.studio_video_seconds (uid uuid, job uuid, turn integer default 0, sec numeric, made boolean default false, pro boolean, at timestamptz default now());
create table public.studio_assistant_jobs (id uuid primary key, uid uuid, state text default 'approved', reports jsonb default '{}', progress jsonb, seen_at timestamptz, updated_at timestamptz, official_started_at timestamptz);`);
const U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), NOW = Date.now(), iso = h => new Date(NOW - h * 36e5).toISOString(), day = d => new Date(NOW - d * 864e5).toISOString().slice(0, 10);
await x(`insert into auth.users values ('${U(1)}'), ('${U(2)}'); insert into public.app_admins values ('${U(1)}'); insert into public.studio_video_room(uid, more) values ('${U(1)}', true), ('${U(2)}', true)`);
await x(fs.readFileSync(REPO + '/supabase/tx/studio_week_20270101.sql', 'utf8'));
const src = fs.readFileSync(REPO + '/supabase/tx/studio_usage_20270101.sql', 'utf8').replaceAll("'2027-01-02 06:00+00'", "'2099-01-02 06:00+00'"), last = (await x(src)).pop().rows[0].done; ok(/keys 1, closed to people true/.test(last), last); await x(src);
const tell = async (u, o) => { const p = C.usageOf(o, Date.now()); if (p.error) throw new Error(p.error); return one('public.studio_usage_report($1,$2,$3,$4,$5)', [U(u), JSON.stringify(p.clips), JSON.stringify(p.days), p.full, p.tz]); }, plan = async (u, m) => C.planOf(await one('public.studio_video_plan($1,$2)', [U(u), m === undefined ? null : m]), Date.now());
/* one by one */
let r = await tell(2, { clips: [{ at: iso(.2), seconds: 16 }, { at: iso(.2), seconds: 16 }, { at: iso(30), seconds: 26, id: 'x1' }] }), p = await plan(2); ok(r.added === 3 && p.seven.n === 3 && p.seven.sec === 58 && p.seven.out === 3, 'three clips from another chat, two of them alike'); ok(C.usedOf([], null, Date.now(), p.clips).hour.n === 2, 'two of them in this hour');
r = await tell(2, { clips: [{ at: iso(.2), seconds: 16 }, { at: iso(.2), seconds: 16 }, { at: iso(29), seconds: 26, id: 'x1' }] }); ok(r.added === 0 && r.n === 3, 'told twice: counted once'); r = await tell(2, { clips: [{ at: iso(200), seconds: 5 }] }).catch(e => e.message); ok(/Nothing to count/.test(r), 'older than seven days: does not count');
await tell(2, { full: iso(.1) }); p = await plan(2); ok(p.full && Math.abs(p.full.back - (NOW - 30 * 36e5 + 7 * 864e5)) < 2000, 'the week is refused in another chat: a pause, room when the oldest is seven days old');
await tell(2, { clips: [{ at: iso(100), seconds: 5 }] }); p = await plan(2); ok(p.full && Math.abs(p.full.back - (NOW - 100 * 36e5 + 7 * 864e5)) < 2000, 'an older clip comes to light: the moment moves with it');
await x(`update public.studio_ai_week set at = now() - interval '2 hours'`); await tell(2, { clips: [{ at: iso(0), seconds: 7 }] }); ok(!(await plan(2)).full, 'a clip after the refusal: there is room again'); await tell(2, { full: iso(3) }); ok(!(await plan(2)).full, 'an old refusal does not come back');
/* totals of days on top of what is there */
await x(`insert into public.studio_clip_log(uid, sec, pro, at) values ('${U(1)}', 10, true, '${day(2)}T10:00:00Z'), ('${U(1)}', 12, true, '${day(1)}T09:00:00Z'), ('${U(1)}', 8, true, '${day(1)}T11:00:00Z')`);
const days = [{ day: day(2), clips: 3, seconds: 41 }, { day: day(1), clips: 5, seconds: 50 }]; r = await tell(1, { days, full: iso(.01), tz: 'UTC' }); p = await plan(1); ok(r.added === 5 && p.seven.n === 8 && p.seven.sec === 91 && p.seven.out === 5, 'filled up to the totals, what was known is not counted twice'); ok(p.full && p.full.back === Date.parse(day(2) + 'T00:00:00Z') + 7 * 864e5, 'the earliest moment is the start of the first day');
ok((await tell(1, { days, tz: 'UTC' })).added === 0, 'the same totals again: nothing'); ok((await tell(1, { clips: [{ at: day(1) + 'T12:00:00Z', seconds: 9 }] })).added === 0, 'a single clip of a day that was told as a total is in it already');
p = await plan(1, false); ok(p.seven.n === 0 && !p.full, 'Free does not see them'); await plan(1, true); ok((await tell(1, { days: [{ day: day(1), clips: 1, seconds: 3 }], tz: 'UTC' })).n === 8, 'a smaller total takes nothing away');
await tell(2, { days: [{ day: day(3), clips: 1, seconds: 3 }], tz: 'Europe/Berlin' }); ok(new Date(await one(`(select min(at) from public.studio_clip_log where uid = '${U(2)}' and ref like 'd:%')`)).getUTCMinutes() === 0, 'another time zone');
for (let i = 0; i < 9; i++) await tell(2, { clips: Array.from({ length: 60 }, (_, k) => ({ at: iso(1), seconds: 1, id: 'f' + i + '-' + k })) }); ok((await plan(2)).seven.n === 400, 'never more than 400 in a week');
/* the key */
const h = /select '([0-9a-f]{64})'/.exec(src)[1]; ok((await one('public.studio_usage_key($1)', [h])) === U(1), 'the key belongs to the owner'); for (let i = 0; i < 4; i++) await one('public.studio_usage_key($1)', [h]); ok((await one('public.studio_usage_key($1)', [h])) === null, 'five uses, then it is over');
await x(`delete from auth.users where id in ('${U(1)}','${U(2)}')`); ok(await one(`(select (select count(*) from public.studio_clip_log) + (select count(*) from public.studio_usage_keys))::int`) === 0, 'gone with the account');
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
