/* The shop's SQL (supabase/tx/shop_20261231.sql) and the Creator Community's (studio_creator_community_20261230.sql) on a real Postgres in
   memory. Not part of `node --test`; run by hand like tools/sqltest/studio_price.mjs:
     cp <repo>/tools/sqltest/shop.mjs . && REPO=<repo> node shop.mjs */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/tx/';
const db = new PGlite(), x = s => db.exec(s), q = async (s, p) => (await db.query(s, p)).rows, one = async (s, p) => Object.values((await q(s, p))[0])[0];
await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth; create schema storage; create table auth.users (id uuid primary key); create table storage.buckets (id text primary key, name text, public boolean);
create table public.profiles (id uuid primary key, name text, avatar text); create table public.app_admins (user_id uuid primary key);
create table public.studio_settings (id text primary key, open boolean not null default false, price_cents integer, currency text default 'eur', stripe_price text); insert into public.studio_settings (id) values ('main');
create function public.is_app_owner() returns boolean language sql as $$ select false $$;
create table public.studio_assistant_jobs (id uuid primary key, uid uuid, state text, files jsonb);
create function public.studio_member_uid(p uuid) returns boolean language sql stable as $$ select p::text like '1%' $$;`);
const U = n => String(n).padStart(8, '0') + '-0000-4000-8000-000000000000', LENA = U(10000001), TOM = U(10000002), OUT = U(20000003), BOSS = U(90000009);
for (const [u, n] of [[LENA, 'Lena'], [TOM, 'Tom'], [OUT, 'Sam'], [BOSS, 'Boss']]) await x(`insert into auth.users values ('${u}'); insert into public.profiles values ('${u}', '${n}')`);
for (let i = 1; i <= 200; i++) await x(`insert into auth.users values ('${U(30000000 + i)}')`);
await x(`insert into public.app_admins values ('${BOSS}')`);
const run = f => x(fs.readFileSync(R + f, 'utf8'));
for (const f of ['shop_20261231.sql', 'studio_list_price_20261230.sql', 'studio_creator_community_20261230.sql']) { await run(f); await run(f); }
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
let n = 0; const sale = (seller, buyer) => { n++; return one('select public.shop_sale_apply($1,$2,$3,$4,$5,$6,$7)', ['cs_live_' + n, 'muse-diary', buyer || U(30000000 + n % 200 + 1), seller, 4900, 'usd', 'pi_' + n]); };
const me = u => one('select public.shop_me($1, true)', [u]);
ok((await one('select public.shop_me($1)', [LENA])).code === null && (await one('select public.shop_overview()')).sellers.length === 0, 'looking makes nobody a seller');
let m = await me(LENA); ok(/^[a-z0-9]{8}$/.test(m.code) && m.rate === 10 && m.sold === 0 && !m.waived, 'a personal link and 10% to begin with'); ok((await me(LENA)).code === m.code, 'the link stays');
await me(TOM);
let r = await sale(LENA); ok(r.new && r.seller === LENA && r.month === 1, 'a sale counts for the right seller'); ok((await me(TOM)).sold === 0, 'and for nobody else');
r = await one("select public.shop_sale_apply('cs_live_1','muse-diary',$1,$2,4900,'usd','pi_1')", [OUT, TOM]); ok(!r.new && r.seller === LENA && (await me(LENA)).sold === 1 && (await me(TOM)).sold === 0, 'the same checkout again changes nothing, whoever it names');
ok(!(await me(LENA)).waived, 'one sale: the fee stays'); r = await sale(LENA); ok(r.month === 2 && (await me(LENA)).waived, 'two sales in a month: the fee is gone');
r = await sale(LENA, LENA); ok(r.seller === null && (await me(LENA)).sold === 2, 'the own link counts nothing for oneself'); r = await sale(U(77777777)); ok(r.new && r.seller === null, 'an unknown seller: the sale stands without one');
while ((await me(LENA)).sold < 9) await sale(LENA); ok((await me(LENA)).rate === 10, '9 sold: 10%');
const last = async () => (await me(LENA)).sales[0];
const step = async (to, before, after) => { while ((await me(LENA)).sold < to) { ok2 = await one('select public.shop_rate(public.shop_sold($1))', [LENA]); await sale(LENA); } const mm = await me(LENA); const c = await q('select rate, commission_cents c from public.shop_sales where seller = $1 order by at desc, id desc', [LENA]);
  ok(ok2 === before && mm.rate === after, `sale ${to} itself pays ${before}%, then the level is ${after}%`); await sale(LENA); const d = await q("select rate, commission_cents c from public.shop_sales where id = $1", ['cs_live_' + n]); ok(d[0].rate === after && d[0].c === Math.round(49 * after), `the next sale pays ${after}% (${d[0].c} cents)`); };
let ok2; await step(10, 10, 15); await step(50, 15, 25); await step(150, 25, 45);
m = await me(LENA); const sum = await one('select sum(commission_cents)::int from public.shop_sales where seller = $1', [LENA]); ok(m.earned === sum && m.paid === 0, 'earned is the sum of the table: ' + sum); ok(m.sales.length === 30 && !('buyer' in m.sales[0]), 'the seller sees sales, never who bought');
ok(await one('select public.shop_sale_undo($1)', ['pi_1']) && !(await one('select public.shop_sale_undo($1)', ['cs_live_1'])), 'money back takes the sale out once'); ok((await me(LENA)).earned === sum - 490 && (await me(LENA)).sold === m.sold - 1, 'and out of the sums');
ok(await one('select public.shop_start_set($1,$2)', [TOM, 10]) && (await me(TOM)).rate === 15 && (await me(TOM)).month === 0 && !(await me(TOM)).waived, 'a starting number sets the level, never the fee'); r = await sale(TOM); ok((await me(TOM)).earned === 735, 'and the first sale after it pays 15%');
ok(!(await one('select public.shop_payout_add($1,$2)', [TOM, 736])) && await one('select public.shop_payout_add($1,$2)', [TOM, 735]) && !(await one('select public.shop_payout_add($1,$2)', [TOM, 735])), 'never paid more than owed, never twice');
const o = await one('select public.shop_overview()'); const t = o.sellers.find(s => s.uid === TOM); ok(o.sellers[0].uid === LENA && t.earned === 735 && t.paid === 735 && t.name === 'Tom', 'the owner sees everyone, most sold first');
await x("update public.shop_sales set at = now() - interval '40 days' where seller = '" + TOM + "'"); await sale(TOM); ok((await me(TOM)).month === 1, 'an older month does not count for this one');
ok(await one('select public.shop_waiver_add($1,27700,$2)', [LENA, 'eur']) && !(await one('select public.shop_waiver_add($1,27700,$2)', [LENA, 'eur'])) && (await me(LENA)).credit.cents === 27700, 'the credit is written once a month');
await x(`delete from auth.users where id = '${TOM}'`); ok(await one("select count(*)::int from public.shop_sales where seller is null and commission_cents = 735") >= 1, 'a deleted account leaves the sales standing');
for (const role of ['anon', 'authenticated']) { await x('set role ' + role); let k = 0; for (const s of ['select * from public.shop_sales', `select public.shop_me('${LENA}')`, 'select public.shop_overview()', `select public.shop_start_set('${LENA}', 500)`, `select public.studio_creator_post('${LENA}', null, 'x', null)`, 'select * from public.studio_creator_posts']) try { await x(s); console.log('open:', s); } catch (e) { k++; } await x('reset role'); ok(k === 6, role + ' reaches none of it directly'); }
/* the Creator Community */
const J = U(50000005); await x(`insert into public.studio_assistant_jobs values ('${J}', '${LENA}', 'official_ready', '[{"path":"a/official.mp4"},{"path":"a/in/me.jpg"}]')`);
const fails = async (s, p) => { try { await q(s, p); return ''; } catch (e) { return e.message; } }, P = 'select public.studio_creator_post($1,$2,$3,$4)';
const p1 = await one(P, [LENA, 'a/official.mp4', 'Mine', J]); ok(p1.ok && p1.id, 'a member posts a finished video of their own'); ok(/own videos/.test(await fails(P, [LENA, 'a/in/me.jpg', '', J])) && /own videos/.test(await fails(P, [U(10000004), 'a/official.mp4', '', J])), 'never a private file, never somebody else\'s');
ok(/members only/.test(await fails(P, [OUT, null, 'hi', null])) && (await one('select public.studio_creator_feed($1)', [OUT])).locked, 'not for others'); const f1 = await one('select public.studio_creator_feed($1)', [LENA]); ok(f1.posts.length === 1 && f1.posts[0].mine, 'the room shows it');
ok(!(await one('select public.studio_creator_remove($1,$2)', [OUT, p1.id])).ok && (await one('select public.studio_creator_remove($1,$2)', [BOSS, p1.id])).ok, 'own posts and the owner: out again; nobody else');
console.log(bad ? bad + ' FAILED' : 'all fine'); process.exit(bad ? 1 : 0);
