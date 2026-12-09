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
