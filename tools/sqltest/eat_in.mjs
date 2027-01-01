/* The Kitchen's post box (supabase/tx/eat_in_20270101.sql) on a real Postgres in memory. By hand, like tools/sqltest/studio_price.mjs:
     cp <repo>/tools/sqltest/eat_in.mjs . && REPO=<repo> node eat_in.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/eat_in_20270101.sql', db = new PGlite(), q = async s => (await db.query(s)).rows, one = async s => Object.values((await q(s))[0])[0];
let n = 0; const ok = (c, w) => { if (!c) { console.log('FAIL', w); process.exitCode = 1; } else n++; };
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth; create table auth.users (id uuid primary key); insert into auth.users values ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002');`);
const sql = fs.readFileSync(R, 'utf8'); await db.exec(sql); const last = (await db.exec(sql)).at(-1).rows[0];   // twice
ok(last.done === 'eat in ok' && last.open_to_phones === false, 'ends well, closed to phones');
const A = "'00000000-0000-4000-8000-000000000001'", B = "'00000000-0000-4000-8000-000000000002'", h = c => `'${c.repeat(64)}'`, H = h('a');
ok(await one(`select public.eat_in_open(${A}, ${H}, 'de')`) === 'ok' && await one(`select public.eat_in_open(${A}, ${H}, 'de')`) === 'ok', 'open, twice'); ok(await one(`select public.eat_in_open(${B}, ${H}, 'de')`) === 'bad', "somebody else's");
ok(await one(`select public.eat_in_open(${A}, 'x', 'de')`) === 'bad', 'no hash'); ok((await one(`select public.eat_in_get(${A}, ${H})`)).state === 'open', 'open');
ok((await one(`select public.eat_in_see(${H}, false)`)).lang === 'de' && (await one(`select public.eat_in_get(${A}, ${H})`)).state === 'open', 'a preview is not read'); await one(`select public.eat_in_see(${H}, true)`); ok((await one(`select public.eat_in_get(${A}, ${H})`)).state === 'seen', 'read');
ok(await one(`select public.eat_in_put(${H}, '{"meals":[1]}')`) === 'ok' && await one(`select public.eat_in_put(${H}, '{"meals":[1,2]}')`) === 'ok', 'put, the newer counts'); ok(await one(`select public.eat_in_put(${H}, '[]')`) === 'bad', 'not an object'); ok(await one(`select public.eat_in_put(${h('f')}, '{}')`) === null, 'unknown');
const g = await one(`select public.eat_in_get(${A}, ${H})`); ok(g.state === 'here' && g.heard.meals.length === 2, 'here'); ok((await one(`select public.eat_in_get(${B}, ${H})`)).state === 'gone', 'not for somebody else'); ok(await one(`select public.eat_in_done(${B}, ${H})`) === false, 'nor to wipe');
ok(await one(`select public.eat_in_done(${A}, ${H})`) === true && (await q('select heard from public.eat_in'))[0].heard === null, 'wiped'); ok(await one(`select public.eat_in_put(${H}, '{}')`) === 'done' && (await one(`select public.eat_in_get(${A}, ${H})`)).state === 'gone', 'done');
for (let i = 0; i < 19; i++) await one(`select public.eat_in_open(${A}, '${i.toString(16).padStart(64, '0')}', 'xx')`); ok(await one(`select public.eat_in_open(${A}, ${h('b')}, 'en')`) === 'limit', '20 a day');
await db.exec(`update public.eat_in set expires_at = now() - interval '1 minute'`); ok(await one(`select public.eat_in_see(${H}, true)`) === null, 'too old'); ok(await one(`select public.eat_in_open(${B}, ${h('c')}, 'es')`) === 'ok' && (await q('select 1 from public.eat_in')).length === 1, 'old ones are gone');
for (const r of ['anon', 'authenticated']) { await db.exec('set role ' + r); for (const s of ['select * from public.eat_in', `select public.eat_in_get(${A}, ${H})`, `select public.eat_in_put(${H}, '{}')`]) { let no = false; try { await q(s); } catch { no = true; } ok(no, r + ': ' + s); } await db.exec('reset role'); }
console.log(process.exitCode ? 'NOT ok' : 'ok', n);
