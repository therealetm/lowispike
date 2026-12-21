/* 21 Dec 2026, the owner: "why isn't my highest score in the board. Everyone should see who's on the highest score. No one goes on
   twice tho, just always your highest." */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const B = require('../ride-board.js'), src = read('ride-board.js'), sql = read('supabase/tx/ride_bests_20261221.sql');
const top = [{ uid: 'a', name: 'Lena', score: 900 }, { uid: 'a', name: 'Lena', score: 800 }, { uid: 'b', name: 'Tom', score: 700 }, { uid: 'x', name: 'Bot', score: 650 }, { uid: 'c', name: 'Ana', score: 600 }, { uid: 'd', name: 'Sam', score: 500 }];

test('your best is the highest this phone knows, not the ride just finished', () => {
  assert.strictEqual(B.best([{ s: 120 }, { s: 640 }, { s: 'x' }], 90), 640);
  assert.strictEqual(B.best([], 90), 90);
  assert.strictEqual(B.best(null, -5), 0);
});

test('the board: nobody twice, the top three, then you with your real place', () => {
  const r = B.rows(top, 'me', 120, 9, { x: 1 });
  assert.deepStrictEqual(r.map(x => x.name + ':' + x.score + ':' + x.rank), ['Lena:900:1', 'Tom:700:2', 'Ana:600:3', ':120:9']);
  assert.strictEqual(r[3].me, true);
  assert.strictEqual(r.filter(x => x.name === 'Lena').length, 1);
});

test('among the top three your own row is marked and not repeated', () => {
  const r = B.rows(top, 'b', 700, 0, {});
  assert.strictEqual(r.length, 3); assert.strictEqual(r[1].me, true);
});

test('a ride left early sends nothing; the old best goes up once after sign-in', () => {
  assert.match(src, /if \(!d \|\| d\.quit \|\| !me\(\)\) return;/);
  assert.match(src, /if \(mine > sent\) send\(mine, 0, 0\)/);
  assert.match(src, /T\('Best of everyone', 'Die Besten von allen', 'Los mejores de todos'\)/);
});

test('the server keeps one row per member and only ever raises it; nobody writes the table directly', () => {
  assert.match(sql, /uid uuid primary key references auth\.users\(id\) on delete cascade/);
  assert.match(sql, /score = greatest\(b\.score, excluded\.score\)/);
  assert.match(sql, /revoke all on public\.ride_bests from public, anon, authenticated;\ngrant select on public\.ride_bests to authenticated;/);
  assert.match(sql, /security definer set search_path = ''/);
});

test('the module is loaded and kept for offline', () => {
  assert.ok(read('apple-ui.js').includes("'ride-board.js','ride-race-core.js'"));
  assert.ok(read('sw.js').includes('"ride-board.js"'));
});
