'use strict';
/* 30 Dec 2026 (night, Emmanuel): the price framing (list struck, member clean, EUR 21 Muse credit always), the
   examples (real source+remake pairs only) and the Creator Community (members only, posting never forced). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PW = require('../studio/paywall.js').core || require('../studio/paywall.js');

test('the framing: 299 struck over 277, and the credit is always 21', () => {
  const core = PW.framing ? PW : null; assert.ok(core, 'the paywall core exports the framing');
  assert.deepStrictEqual(PW.framing(27700, 29900), {member: 27700, list: 29900, credit: 21});
  assert.deepStrictEqual(PW.framing(27700, 0), {member: 27700, list: 29900, credit: 21}, 'the opening pair shows even before the owner sets a list price');
  assert.strictEqual(PW.framing(9900, 29900).credit, 21, 'the credit does not follow the prices');
  assert.strictEqual(PW.framing(29900, 27700).list, 0, 'a list price under the member price is never shown');
  for (const l of [0, 1, 2]) { assert.match(PW.TX.credit[l], /21/, 'the line names 21 in every language'); assert.ok(!/—/.test(PW.TX.credit[l]) || l === 0, 'no dash sentences'); }
  assert.match(PW.TX.credit[0], /Muse credit/); /* 31 Dec 2026: no second product name. Before: also /Muse Power/ */ assert.doesNotMatch(PW.TX.credit.join(), /Muse Power/);
});

test('the pay page renders the struck list apart from the clean member price', () => {
  const src = R('studio/paywall.js');
  assert.match(src, /pw-was"><s>/, 'the list price is struck in its own element');
  assert.match(src, /function priceHTML/, 'the price block is one place');
  assert.match(src, /tx\('credit', L\)/, 'the credit line stands under the price');
  const css = R('studio/paywall.css'); assert.match(css, /\.pw-was s\{/);
  const mem = R('studio/member.js');
  assert.match(mem, /listCents: LIST/, 'the member state carries the list price to the pay page');
  assert.match(mem, /action: 'list'/, 'the owner saves the list price on its own (no Stripe)');
  assert.match(mem, /creditL/, 'the owner page states the fixed credit');
  assert.ok(!/id="mlcred"|credit.*<input/.test(mem), 'the credit is not a field: it is always 21');
});

test('examples only ever show real pairs: source link and finished remake, or nothing', () => {
  const fn = R('supabase/functions/member/index.ts');
  assert.match(fn, /a === "examples"/);
  assert.match(fn, /state=eq\.official_ready/, 'only finished remakes');
  assert.match(fn, /endsWith\("\/official\.mp4"\)|\/official\.mp4/, 'the finished video file');
  assert.match(fn, /!\/\^https:\\\/\\\//, 'a source without a link is skipped');
  assert.match(fn, /pairs\.length >= 6/, 'a small page');
  const src = R('studio/paywall.js');
  assert.match(src, /function pairsHTML/, 'the sheet draws the pairs');
  assert.match(src, /video class="pw-remake"/, 'the remake plays in place');
  assert.match(src, /pw-orig/, 'the original stands beside it');
  assert.match(src, /talkLine|foodLine/, 'one factual line per pair');
});

test('the Creator Community is gated like the Studio and posting is never forced', () => {
  const sql = R('supabase/tx/studio_creator_community_20261230.sql');
  /* 31 Dec 2026: the live check itself (studio_member_uid), and no signed-in person can call these with somebody else's number. Before: a new studio_is_member_for */
  assert.match(sql, /public\.studio_member_uid\(/, 'one membership check, the Studio\u2019s own'); assert.doesNotMatch(sql, /grant execute[^;]*(anon|authenticated)/); assert.match(sql, /studio_creator_remove/); assert.match(sql, /jsonb_agg\(q\.x order by q\.at desc\)/, 'the feed runs (tools/sqltest/shop.mjs)');
  assert.match(sql, /members only/, 'the server refuses non-members');
  assert.match(sql, /own videos only/, 'a post can only carry the poster\u2019s own video');
  assert.match(sql, /studio_creator_feed|studio_creator_post|studio_creator_comment|studio_creator_love/, 'feed, post, comment, love');
  const page = R('studio/creator-community.js');
  assert.match(page, /Creator Community/, 'named plainly');
  /* 31 Dec 2026: one short sentence, no speech about not posting (grandma test); nothing asks for a post. Before: /nobody has to post/ */
  assert.match(page, /Show your videos and ask the other creators\./); assert.doesNotMatch(page, /streak|every day|you have to/i); assert.match(page, /ST\.err = !ST\.feed/, 'a failed load never says "nothing here yet"');
  assert.match(page, /data-cc="post"/); assert.match(page, /data-cc="love"/); assert.match(page, /data-cc="send"/);
  assert.match(page, /locked/, 'non-members see that it exists, locked');
  const home = R('studio/home.js');
  assert.match(home, /StudioCreatorCommunity/, 'the row sits in the Studio');
  assert.match(home, /k === 'ccom'/, 'and it opens');
  const idx = R('supabase/functions/studio-mcp/index.ts');
  assert.match(idx, /creator_feed/); assert.match(idx, /p_uid: me\.uid/, 'the functions are called for the caller only');
});
