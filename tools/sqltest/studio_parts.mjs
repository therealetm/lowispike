/* The parts of a talking video (supabase/tx/studio_job_parts_20261231.sql) on a real Postgres in memory. Not part of `node --test`. By hand: as in studio_seconds.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const REPO = (process.env.REPO || process.cwd()).replace(/\/$/, ''), db = new PGlite(), q = async (s, p) => (await db.query(s, p)).rows, x = s => db.exec(s);
const seconds = fs.readFileSync(REPO + '/tools/sqltest/studio_seconds.mjs', 'utf8');
await x(seconds.match(/await x\(`([\s\S]*?)`\);/)[1]);
const run = f => x(fs.readFileSync(REPO + '/supabase/tx/' + f, 'utf8').replace(/create extension if not exists (pg_net|pg_cron)[^;]*;/gi, ''));
for (const f of seconds.match(/const FILES = \[([^\]]*)\]/)[1].match(/[\w.]+\.sql/g).concat('studio_video_seconds_20261230.sql', 'studio_job_break_20261231.sql', 'studio_job_parts_20261231.sql', 'studio_talk_route_20261231.sql')) await run(f);
const last = await run('studio_talk_route_20261231.sql'); let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
ok(/closed to people true/.test(last[last.length - 1].rows[0].done), 'closed to people');
const one = async (s, p) => (await q('select ' + s + ' r', p))[0].r, U = '00000000-0000-4000-8000-000000000001', V = '00000000-0000-4000-8000-000000000002'; await x(`insert into auth.users(id) values ('${U}'),('${V}')`);
const id = (await one('public.studio_job_create($1,$2,$3,$4)', [U, 'talk_video', 'Me', JSON.stringify({ flow: 'preview_first', workflow: 'talk-like-this' })])).id, check = (n, o, u = U) => one('public.studio_job_check($1,$2,$3,$4,$5)', [u, id, n, JSON.stringify(o), 5]), st = async () => (await q('select state, reports, progress from public.studio_assistant_jobs where id=$1', [id]))[0];
ok((await check(1, { ok: true })).error === 'not_approved', 'nothing before the yes');
await x(`update public.studio_assistant_jobs set state='approved', approved_at=now()`);
ok((await check(1, { ok: true }, V)).error === 'not_approved', 'not somebody else\'s'); ok((await check(1, { ok: 'yes' })).error === 'bad' && (await check(0, { ok: true })).error === 'bad' && (await check(1, { ok: true, saw: 'x'.repeat(5000) })).error === 'bad', 'a check that is none');
let r = await check(1, { ok: true, saw: 'a' }); ok(r.tries === 1 && r.passed === 1, 'one passed'); r = await check(2, { ok: false, why: 'lips' }); ok(r.tries === 1 && r.passed === 1, 'one failed'); r = await check(2, { ok: false, why: 'lips' }); ok(r.tries === 2, 'counted');
let s = await st(); ok(s.progress.done === 1 && s.progress.of === 5 && s.progress.stage === 'video' && s.reports.checks['2'].why === 'lips', 'the bar and the reason'); r = await check(2, { ok: true }); ok(r.passed === 2 && r.tries === 3, 'then it passed');
await x(`update public.studio_assistant_jobs set progress='{"stage":"stuck","why":"video_hourly_limit_exceeded","left":3000}'::jsonb || jsonb_build_object('at', now())`); await check(3, { ok: true }); s = await st(); ok(s.progress.stage === 'stuck' && s.progress.done === 3, 'a break of an hour stays a break');
await x(`update public.studio_assistant_jobs set state='official_ready'`); await new Promise(z => setTimeout(z, 20)); r = await one('public.studio_job_redo($1,$2,$3,$4)', [U, id, JSON.stringify({ why: ['lips'] }), 5]); ok(r.state === 'approved', 'sent back');
r = await check(4, { ok: true }); ok(r.passed === 1 && r.tries === 1, 'only what passed since then counts'); r = await check(2, { ok: false, why: 'body' }); ok(r.tries === 1, 'tries begin anew');
/* evening: what the tool can do */
r = await one('public.studio_job_route($1,$2,$3)', [U, id, JSON.stringify({ tool: 'x', offers: 30, max: 30, test: true })]); ok(r.route.max === 30 && r.route.at, 'the route is kept'); ok((await one('public.studio_job_route($1,$2,$3)', [V, id, '{"max":9}'])).error === 'not_approved' && (await one('public.studio_job_route($1,$2,$3)', [U, id, '{}'])).error === 'bad', 'only on an own approved job');
await new Promise(z => setTimeout(z, 20)); r = await check(1, { ok: true }); ok(r.passed === 1 && r.tries === 1, 'another cut: checks from before it do not count');
const talk = (u, o) => one('public.studio_talk_route($1,$2)', [u, o && JSON.stringify(o)]); ok(await talk(U, null) === null, 'nothing measured yet'); await talk(U, { tool: 'x', offers: 30, max: 28, full: true }); r = await talk(U, { tool: 'x', offers: 30, max: 20, full: false }); ok(r.max === 28 && r.full === false && await talk(V, null) === null, 'the longest stays, each their own'); await x(`delete from auth.users where id='${U}'`); ok(await talk(U, null) === null, 'gone with the account');
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
