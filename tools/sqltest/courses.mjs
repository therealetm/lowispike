/* supabase/tx/courses_20261230.sql on a real Postgres in memory. Not part of `node --test`. Run it by hand like studio_lock.mjs:
     mkdir /tmp/sqltest && cd /tmp/sqltest && npm init -y && npm install @electric-sql/pglite
     cp <repo>/tools/sqltest/courses.mjs . && REPO=<repo> node courses.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/', db = new PGlite(), x = (s) => db.exec(s), q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const O = '00000000-0000-4000-8000-000000000001', M = '00000000-0000-4000-8000-000000000002', B = 'https://abc.supabase.co/storage/v1/object/public/media/';
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role; create schema auth; grant usage on schema auth to anon, authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
create function public.is_app_owner() returns boolean language sql stable as $$ select auth.uid() = '${O}'::uuid $$;`);
const sql = fs.readFileSync(R + 'courses_20261230.sql', 'utf8'); await x(sql); await x(sql);
const as = async (r, u, s) => { await x(`set t.uid = '${u}'; set role ${r}`); try { return await q(s); } catch (e) { return e.message; } finally { await x('reset role'); } };
const lit = (o) => "'" + JSON.stringify(o).replace(/'/g, "''") + "'::jsonb", save = (r, u, p) => as(r, u, `select public.course_save(${lit(p)}) as id`);
const good = { title: { de: ' Was ich  <b>an einem Tag</b> esse ' }, tell: true, items: [{ v: B + O + '/course-abc12-0.mp4', p: B + O + '/course-abc12-0.jpg', s: 42, c: { en: 'Breakfast' } }, { v: 'https://www.tiktok.com/@lena.kocht.example/video/7000000000000000001', p: 'https://evil.example/x.jpg', c: {}, s: 'x' }] };
for (const [r, u, n] of [['anon', '', 'a visitor'], ['authenticated', M, 'a member']]) ok(/owner only|permission denied/.test(await save(r, u, good)), n + ' cannot post a course');
ok(/permission denied/.test(await as('authenticated', O, 'select * from public.courses')) && /permission denied/.test(await as('anon', '', 'select * from public.course_told')), 'both tables are closed');
const s = await save('authenticated', O, good); ok(Array.isArray(s) && /^[0-9a-f-]{36}$/.test(s[0].id), 'the owner can');
const l = (await as('anon', '', 'select public.courses_list() as l'))[0].l; console.log(JSON.stringify(l));
ok(l.length === 1 && l[0].t.en === 'Was ich b an einem Tag /b esse' && l[0].t.es === l[0].t.de, 'a missing language takes the one that is there, no markup');
ok(l[0].items.length === 2 && l[0].items[0].s === 42 && l[0].items[0].c.de === 'Breakfast' && l[0].items[1].p === '' && l[0].items[1].s === 0 && l[0].items[1].c === null, 'only known pictures and numbers are kept');
for (const v of ['https://evil.example/a.mp4', B + M + '/course-abc12-0.mp4', B + O + '/meal-abc12.mp4', 'javascript:alert(1)', 'https://www.tiktok.com/@a"onload=x/video/1']) ok(/bad video/.test(await save('authenticated', O, { ...good, items: [{ v }] })), 'refused: ' + v.slice(0, 60));
ok(/bad course/.test(await save('authenticated', O, { ...good, title: { en: '  ' } })) && /no video/.test(await save('authenticated', O, { ...good, items: [] })), 'no title or no video: refused');
await save('authenticated', O, { ...good, items: Array(20).fill(good.items[0]) }); ok((await as('anon', '', 'select public.courses_list() as l'))[0].l[0].items.length === 12, 'twelve videos at most, the newest course first');
ok(/owner only/.test(await as('authenticated', M, `select public.course_drop('${s[0].id}')`)), 'a member cannot delete it'); await as('authenticated', O, `select public.course_drop('${s[0].id}')`);
ok((await as('anon', '', 'select public.courses_list() as l'))[0].l.every((c) => c.id !== s[0].id), 'deleted: nobody sees it');
await x(`insert into public.course_told (course, phone) values ('${s[0].id}', 'p1')`); let twice = ''; try { await x(`insert into public.course_told (course, phone) values ('${s[0].id}', 'p1')`); } catch (e) { twice = e.message; } ok(/duplicate/.test(twice), 'a phone can be claimed once');
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
