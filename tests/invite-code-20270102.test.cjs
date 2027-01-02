'use strict';
/* 2 Jan 2027 (DECISIONS.md "The invite code is on the front page"). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), I = require('../invite.js'), SRC = R('invite.js'), SQL = R('supabase/tx/invite_code_20270102.sql');
test('every word is there in three languages and no placeholder stays', () => { for (const k of Object.keys(I.T)) { assert.equal(I.T[k].length, 3, k); for (let l = 0; l < 3; l++) assert.doesNotMatch(I.say(k, l, { c: 'ABC123', a: 1, b: 2 }), /[{}]|undefined|\u2014/, k + l); } });
test('only a real code and a safe address are taken from outside', () => {
  assert.deepEqual(I.clean({ code: ' abC123 ', url: 'https://muse.ai/join' }), { name: 'Muse', code: 'ABC123', url: 'https://muse.ai/join', gift: true }); assert.equal(I.clean({ code: 'ABC123', url: 'https://muse.ai/join', gift: false }).gift, false);
  for (const j of [null, {}, { code: '<b>', url: 'https://muse.ai' }, { code: 'ABC123', url: 'javascript:alert(1)' }, { code: 'ABC123', url: 'https://x.de/"><script>' }, { code: 'ABC123', url: 'http://muse.ai/join' }]) assert.equal(I.clean(j), null);
});
/* 2 Jan 2027, later: only in the Studio, only until the assistant has worked for the account */
test('it stands only in the Studio, goes once the assistant has worked for them, and nothing opens by itself', () => {
  assert.doesNotMatch(R('my-stats.js'), /LowiInvite/); assert.doesNotMatch(R('eat-kitchen.js'), /LowiInvite\.strip/); assert.doesNotMatch(SRC, /cpRoom|mg-chat/); assert.match(R('studio/home.js'), /<div class="mg-host"><\/div><div class="stt-host">/); assert.match(R('copied.js'), /!W\.LowiInvite\.have\(\) && W\.StudioPages \? [^\n]*W\.LowiInvite\.card\(true\)/);
  assert.match(R('studio/ai-shelf.js'), /LowiInvite\.usedBy\(r\.jobs\)/); assert.match(R('studio/connect.js'), /LK\.n && W\.LowiInvite/); assert.match(SRC, /ls\(K2\) === '1' \|\| !!u && ls\(K4\) === u/);
  assert.doesNotMatch(SRC, /tab-home|setTimeout\(open|setInterval/);
});
test('one truth: the other places read the code from here, and without tokens no code and no promise is left', () => {
  assert.match(SRC, /a\.code = g\.gift \? g\.code : ''/); assert.match(SRC, /b\.code = g\.gift \? g\.code : ''/); for (const k of ['sH0', 'sS0', 'go0', 'h', 's']) for (const w of I.T[k]) assert.doesNotMatch(w, /\{c\}|[Tt]oken/); assert.match(SRC, /g\.gift \? 'sH' : 'sH0'/); assert.match(R('store/store.js'), /C\.MUSE\.code \? '<div class="sx-code">/);
  const C = require('../studio/connect-core.js'), M = require('../store/shop-core.js'); assert.equal(C.HELPER.code, I.OWN.code); assert.equal(M.MUSE.code, I.OWN.code); assert.ok(SQL.includes("'" + I.OWN.code + "'"));
});
test('the server: only the owner changes and counts, nobody reads the tables, no person is stored', () => {
  assert.equal((SQL.match(/raise exception 'owner only'/g) || []).length, 2); assert.equal((SQL.match(/enable row level security/g) || []).length, 2); assert.match(SQL, /revoke all on public\.invite_code, public\.invite_taps from public, anon, authenticated/); assert.match(SQL, /on conflict \(id\) do nothing/); assert.doesNotMatch(SQL, /auth\.uid|grant (select|insert|update)/); assert.doesNotMatch(SQL, /grant execute on function public\.invite_(set|count)\([^)]*\) to [^;]*anon/);
});
test('the numbers are called what they are: taps, and who really joined stands only over there', () => { for (const w of I.T.oW) assert.match(w, /\{n\}/); assert.match(SRC, /t\('oW'\)/); assert.ok(fs.statSync(path.join(__dirname, '../media/muse-friends.webp')).size < 200000); assert.match(R('sw.js'), /"invite\.js", "invite\.css", "media\/muse-friends\.webp"/); });
/* 2 Jan 2027: "Why is there still an emoji?" */
test('the Kitchen never draws a symbol where the photo of the usual meal is missing', () => {
  const k = R('eat-kitchen.js'); assert.match(k, /if \(!usualPic\(r\.x\)\) return '<div class="ek-fr is-one"/);
  const h = k.match(/const half = [^\n]*/)[0]; assert.match(h, /is-w/); assert.doesNotMatch(h, /data-emoji/);
});
