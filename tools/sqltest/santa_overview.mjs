/* The Secret Santa organiser's overview (supabase/tx/santa_overview_20261222.sql) on a real Postgres in memory.
   Not part of `node --test`. Run by hand before changing that SQL:  REPO=<repo> node santa_overview.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import assert from 'assert';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows;
const x = s => db.exec(s);
await x(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;
`);
for (const f of ['santa_20261207.sql', 'santa_pre_20261211.sql', 'santa_20261211.sql']) await x(fs.readFileSync(R + 'tx/' + f, 'utf8'));
const sql = fs.readFileSync(R + 'tx/santa_overview_20261222.sql', 'utf8');
await x(sql); await x(sql);   // safe to run twice
const anon = async s => { await x(`set role anon;`); try { return await q(s); } finally { await x('reset role;'); } };
const ev = (await anon(`select public.santa_create('Fam', 30, '[{"name":"Lena","age":30},{"name":"Tom","age":34},{"name":"Ana","age":8}]'::jsonb) as r`))[0].r;
const st = (await anon(`select public.santa_state('${ev.token}', null, null, '${ev.admin_key}', null) as r`))[0].r;
const sec = (await anon(`select public.santa_admin('${ev.token}', '${ev.admin_key}', 'secrets', '{}'::jsonb) as r`))[0].r;
const lena = sec.people.find(p => p.name === 'Lena');
await anon(`select public.santa_save('${ev.token}', '${lena.id}', 'k1', '[{"t":"Book","u":"https://example.com/b","n":"blue"}]'::jsonb, '${lena.pin}')`);
let o = (await anon(`select public.santa_overview('${ev.token}', '${ev.admin_key}') as r`))[0].r;
assert.strictEqual(o.drawn, false); assert.strictEqual(o.people.length, 3);
assert.deepStrictEqual(o.people.find(p => p.name === 'Lena').wishes, [{ t: 'Book', u: 'https://example.com/b', n: 'blue' }], 'the organiser reads the wishes with no PIN');
assert.ok(o.people.every(p => p.to == null), 'nobody gives to anyone before the draw');
assert.ok(!('pin' in o.people[0]), 'no PINs in the overview');
await anon(`select public.santa_admin('${ev.token}', '${ev.admin_key}', 'draw', '{"force":true}'::jsonb)`);
o = (await anon(`select public.santa_overview('${ev.token}', '${ev.admin_key}') as r`))[0].r;
assert.strictEqual(o.drawn, true);
const ids = o.people.map(p => p.id);
assert.ok(o.people.every(p => ids.includes(p.to) && p.to !== p.id), 'after the draw everyone gives to one other person');
const bad = async s => { try { await anon(s); return false; } catch (e) { return /not admin|no event/.test(e.message); } };
assert.ok(await bad(`select public.santa_overview('${ev.token}', 'wrong')`), 'a wrong key is refused');
assert.ok(await bad(`select public.santa_overview('${ev.token}', null)`), 'no key is refused');
assert.ok(await bad(`select public.santa_overview('nope', '${ev.admin_key}')`), 'an unknown event is refused');
assert.ok(st.people.length === 3);
console.log('santa_overview: all checks passed');
