// invite_code_20270102.sql on PGlite: run as tools/sqltest/studio_price.mjs (REPO=... node invite_code.mjs)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import assert from 'assert/strict';
const db = new PGlite(), sql = fs.readFileSync((process.env.REPO || '../..') + '/supabase/tx/invite_code_20270102.sql', 'utf8'), q = async s => (await db.query(s)).rows[0];
await db.exec(`create role anon; create role authenticated; create role service_role; create function public.is_app_owner() returns boolean language sql as $$ select current_setting('t.owner', true) = '1' $$;`);
await db.exec(sql); await db.exec(`set t.owner='0'; set role anon`); assert.equal((await q('select public.invite_get() j')).j.code, 'W73XF8');
await db.exec(`select public.invite_tap('W73XF8','copy'); select public.invite_tap('W73XF8','copy'); select public.invite_tap('NOPE','copy'); select public.invite_tap('W73XF8','x'); select public.invite_tap(null,null)`);
await assert.rejects(q('select * from public.invite_taps')); await assert.rejects(q('select public.invite_count()')); await assert.rejects(q(`select public.invite_set('A','b',true)`));
await db.exec('reset role; set role authenticated'); await assert.rejects(q(`select public.invite_set('NEW123','https://muse.ai/join',true)`), /owner only/); await assert.rejects(q('select public.invite_count()'), /owner only/);
await db.exec(`set t.owner='1'`); assert.deepEqual((await q('select public.invite_count() j')).j, { code: 'W73XF8', url: 'https://muse.ai/join', gift: true, copy: 2, open: 0, have: 0 });
await assert.rejects(q(`select public.invite_set('NEW123','javascript:x',true)`)); assert.equal((await q(`select public.invite_set(' new123 ','https://muse.ai/join',false) j`)).j.code, 'NEW123'); assert.equal((await q('select public.invite_count() j')).j.copy, 0);
await db.exec('reset role'); await db.exec(sql); assert.equal((await q('select public.invite_get() j')).j.code, 'NEW123', 'a second run keeps it'); console.log('invite_code ok');
