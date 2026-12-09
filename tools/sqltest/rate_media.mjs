/* supabase/tx/rate_media_20261209.sql on a real Postgres in memory (run by hand, like studio_lock.mjs):
     cd <dir with @electric-sql/pglite> && cp <repo>/tools/sqltest/rate_media.mjs . && REPO=<repo> node rate_media.mjs
   The storage part (bucket limits) needs Supabase's storage schema: a small stand-in table is made for it. */
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const R = (process.env.REPO || process.cwd()).replace(/\/$/, '') + '/supabase/';
const db = new PGlite(); const q = async (s) => (await db.query(s)).rows;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema storage; create table storage.buckets (id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
insert into storage.buckets values ('media', true, 52428800, null), ('legacy', false, 52428800, null);`);
const S = fs.readFileSync(R + 'tx/rate_media_20261209.sql', 'utf8');
await db.exec(S); await db.exec(S); ok(true, 'runs twice');
const take = async (b, s, m, g) => (await q(`select public.fn_rate_take('${b}', '${s}', ${m}, ${g}) as r`))[0].r;
let n = 0; for (let i = 0; i < 5; i++) if (await take('h1', 'ip:1', 3, 100)) n++;
ok(n === 3, 'one caller stops at its own number (3 of 5)');
ok(await take('h1', 'ip:2', 3, 100), 'another caller goes on');
ok(await take('h2', 'ip:1', 3, 100), 'a new window starts again');
let m = 0; for (let i = 0; i < 10; i++) if (await take('h3', 'ip:' + i, 5, 4)) m++;
ok(m === 4, 'everyone together stops at the app-wide number');
ok((await q(`select public.fn_rate_take(null, 'x', 1, 1) as r`))[0].r === false, 'nonsense is refused');
const b = (await q(`select * from storage.buckets order by id`));
ok(b[1].file_size_limit == 20971520 && b[1].allowed_mime_types.join() === 'image/*,audio/*,video/*' && b[1].public === true, 'media: pictures, sound, video, 20 MB, still public');
ok(b[0].file_size_limit == 52428800 && b[0].allowed_mime_types === null, 'other buckets untouched');
await db.exec(`set role authenticated`); let refused = false; try { await q(`select public.fn_rate_take('a','b',1,1)`); } catch (e) { refused = true; } await db.exec('reset role');
ok(refused, 'people cannot call the counter');
await db.exec(`set role anon`); refused = false; try { await q(`select * from public.fn_rate`); } catch (e) { refused = true; } await db.exec('reset role');
ok(refused, 'guests cannot read it');
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
