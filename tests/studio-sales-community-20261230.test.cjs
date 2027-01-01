'use strict';
/* 30 Dec 2026 (night, Emmanuel): the price framing (list struck, member clean; the credit left on 1 Jan 2027), the
   examples (real source+remake pairs only) and the Creator Community (members only, posting never forced). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PW = require('../studio/paywall.js').core || require('../studio/paywall.js');

/* 1 Jan 2027 (the owner: "let's remove ... saying that we're going to give them 21 euros ... Let's just set our price ... with the discount or
   whatever ... you can use our studio for free with the free account. But obviously, you get your best by upgrading separately") */
test('the framing: only the owner\'s own prices, no opening pair and no credit', () => {
  const core = PW.framing ? PW : null; assert.ok(core, 'the paywall core exports the framing');
  assert.deepStrictEqual(PW.framing(9900, 19900), {member: 9900, list: 19900});
  assert.deepStrictEqual(PW.framing(27700, 0), {member: 27700, list: 0}, 'nothing is crossed out unless the owner says so');
  assert.strictEqual(PW.framing(27700, 19900).list, 0, 'a crossed-out price under the price is never shown');
  for (const l of [0, 1, 2]) { for (const k of ['muse1', 'muse2', 'r5', 'c5']) assert.match(PW.TX[k][l], /Muse|No\.|Nein\./, k); }
  assert.doesNotMatch(JSON.stringify(PW.TX), /\b21\b|credit|Guthaben|cr.dito|Muse Power/i); assert.doesNotMatch(R('studio/member.js'), /creditL|€21|21 €/);
  assert.doesNotMatch(R('store/shop-core.js'), /\{n\} Muse|Muse-Guthaben/);
});
/* 1 Jan 2027: "I changed the price, but it didn't change the price on the main page": two Save buttons, only the second was pressed */
test('one Save button keeps both prices, the page shows first what people will see, and a price that was not kept is never called saved', () => {
  const m = R('studio/member.js'); assert.strictEqual((m.match(/class="ld-btn ld-btn--primary[^"]*" id="ml(ps|ls)"/g) || []).length, 1); assert.doesNotMatch(m, /id="mlls"/);
  assert.ok(m.indexOf('id="mlpr"') < m.indexOf('id="mllp"') && m.indexOf('id="mllp"') < m.indexOf('id="mlsee"') && m.indexOf('id="mlsee"') < m.indexOf('id="mlps"'), 'price, crossed-out price, what people see, Save');
  assert.match(m, /j\.saved === false/); assert.match(m, /if \(l && l <= c\) return stop\(\$l, t\('listLow'/); assert.match(m, /\$p\.oninput = \$l\.oninput = \$c\.onchange/);
});

test('the pay page renders the struck list apart from the clean member price', () => {
  const src = R('studio/paywall.js');
  assert.match(src, /pw-was"><s>/, 'the list price is struck in its own element');
  assert.match(src, /function priceHTML/, 'the price block is one place');
  assert.match(src, /tx\('muse1', L\)/, 'under the price: a free account is enough');   /* 1 Jan 2027: before, the credit line */
  const css = R('studio/paywall.css'); assert.match(css, /\.pw-was s\{/);
  const mem = R('studio/member.js');
  assert.match(mem, /listCents: LIST/, 'the member state carries the list price to the pay page');
  assert.match(mem, /action: 'list'/, 'the crossed-out price never touches Stripe');
  assert.ok(!/id="mlcred"|Muse credit|Guthaben/i.test(mem.replace(/\/\*[\s\S]*?\*\//g, '')), 'no credit anywhere on the owner page');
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
