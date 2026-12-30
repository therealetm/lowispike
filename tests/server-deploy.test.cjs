/* 9 Dec 2026 (server-deploy): the deploy lists and the read-only looks that go with the review delete (TICKETS.md LS-REVIEW-DELETE-SQL). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const lines = f => R(f).trim().split('\n').filter(Boolean);
test('every file and function the deploy lists name exists', () => {
  for (const f of lines('supabase/tx-sql.txt')) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f);
  for (const fn of lines('supabase/tx-functions.txt')) assert.ok(fs.existsSync(path.join(__dirname, '..', 'supabase/functions', fn, 'index.ts')), fn);
});
test('the review delete look only reads and answers yes/no', () => {
  const look = R('supabase/tx/review_delete_check_20261209.sql').replace(/--[^\n]*/g, '').replace(/'[^']*'/g, "''");
  assert.doesNotMatch(look, /\b(insert|update|delete|create|alter|drop|grant|revoke|truncate|do)\b/i);
  assert.strictEqual((look.match(/;/g) || []).length, 1);
});
test('the review delete SQL can run twice and gives delete only to the owner policy', () => {
  const s = R('supabase/proposals/app_reviews_delete_20261209.sql');
  assert.match(s, /drop policy if exists "owner deletes review voice notes"/);
  assert.match(s, /create or replace function public\.app_reviews_guard\(\)/);
  for (const m of s.matchAll(/create policy [^;]+;/g)) assert.match(m[0], /is_app_owner\(\)/, 'every new policy is the owner\'s');
  assert.doesNotMatch(s.replace(/--[^\n]*/g, ''), /\bdrop table\b|\btruncate\b|\bdelete from\b/i);
});
test('the ride race look only reads; the table SQL takes every right back and counts outside its own policy', () => {
  const look = R('supabase/tx/ride_races_check_20261209.sql').replace(/--[^\n]*/g, '').replace(/'[^']*'/g, "''");
  assert.doesNotMatch(look, /\b(insert|update|delete|create|alter|drop|grant|revoke|truncate|do)\b/i);
  const s = R('supabase/proposals/ride_races_20261209.sql');
  assert.match(s, /revoke all on public\.ride_races from public, anon, authenticated;/);
  assert.match(s, /grant insert \(id, from_uid, to_uid, seed, starts_at\) on public\.ride_races to authenticated;/);
  assert.doesNotMatch(s.replace(/--[^\n]*/g, ''), /with check \([^;]*from public\.ride_races/, 'a policy that reads its own table is refused by Postgres');
  assert.match(R('tools/sqltest/ride_races.mjs'), /created_at cannot be back-dated/);
});
test('the hardening of 9 Dec 2026: read-only check, safe twice, no data deleted, tested on a real Postgres', () => {
  const look = R('supabase/tx/hardening_check_20261209.sql').replace(/--[^\n]*/g, '').replace(/'[^']*'/g, "''");
  assert.doesNotMatch(look, /\b(insert|update|delete|create|alter|drop|grant|revoke|truncate|do)\b/i);
  const s = R('supabase/tx/hardening_20261209.sql').replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\bdrop table\b|\bdelete from\b|\btruncate public/i);
  assert.match(s, /create index if not exists/); assert.match(s, /drop trigger if exists world_notes_stamp/);
  assert.match(R('tools/sqltest/hardening.mjs'), /a changed transcript waits for approval again/);
});
/* rewritten 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): "plan" (which parts are on the plate) is read by the member's own
   assistant, so it does not touch the app's daily stop at all. Before: counted against it before Gemini was asked (media-plan, PLAN_DAY). */
test('ai-media "plan" never touches the app\'s AI: a member\'s own assistant reads the plate, an old app is told that it is old', () => {
  const s = R('supabase/functions/ai-media/index.ts');
  const plan = s.slice(s.indexOf('b.action === "plan"'), s.indexOf('b.action === "image"'));
  assert.doesNotMatch(s, /take\(|ai_take|gemini\(/); assert.match(plan, /app_old/); assert.match(plan, /members_only/); assert.match(plan, /helper\(me\.uid, b\.ask_id, /);
});
test('the race push lives in n1-push, runs from the cron before the automatic-nudge switch, and the deploy sends every file', () => {
  const idx = R('supabase/functions/n1-push/index.ts'), r = R('supabase/functions/n1-push/races.ts');
  assert.match(idx, /import \{ races \} from "\.\/races\.ts";/);
  const cron = idx.slice(idx.indexOf('if (b.a === "cron")'));
  assert.ok(cron.indexOf('races(db, send, T)') > 0 && cron.indexOf('races(db, send, T)') < cron.indexOf('AUTO_OFF'), 'a race push is one person to another, not an automatic nudge');
  assert.match(r, /pushed_at=is\.null/); assert.match(r, /energyOpen\(row, now\)/);
  for (const l of ['en', 'de', 'es']) assert.match(r, new RegExp('\\b' + l + ': \\(n\\)'));
  assert.match(R('supabase/tx-deploy.sh'), /for x in \*\.ts; do printf -- "-F file=@%s "/);
});
