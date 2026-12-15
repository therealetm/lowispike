/* 9 Dec 2026, letters on stone (since 15 Dec 2026 carved into his trees; stone-letters-core.js, stone-letters.js, mail/, supabase/tx/stone_letters_20261209.sql,
   supabase/functions/stone-letter). The travel-time maths, the checks on the words, and that the app, the public page and the server
   say the same thing. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../stone-letters-core.js');
const SQL = R('supabase/tx/stone_letters_20261209.sql'), FN = R('supabase/functions/stone-letter/index.ts');
const APP = R('stone-letters.js'), MAIL = R('mail/mail.js'), MAILH = R('mail/index.html');

test('the five speeds: 1 hour for the strongest, then 8 hours, a day, 3 days, a week', () => {
  assert.deepEqual(C.HOURS, [1, 8, 24, 72, 168]);
  assert.match(SQL, /array\[1, 8, 24, 72, 168\]/);
  assert.equal(C.hoursOf(0), 1); assert.equal(C.hoursOf(4), 168); assert.equal(C.hoursOf(9), 168); assert.equal(C.hoursOf(null), 168);
});
test('the level comes from all-time XP the way the app counts levels (world-home-core STAGES)', () => {
  const stages = R('world-home-core.js'), block = stages.slice(stages.indexOf('const STAGES = ['), stages.indexOf('];', stages.indexOf('const STAGES = [')));
  const xp = [...block.matchAll(/\{ xp: (\d+)/g)].map(m => +m[1]);
  assert.deepEqual(C.LEVEL_XP, xp);
  assert.match(SQL.replace(/\s+/g, ' '), new RegExp('array\\[' + xp.join(', ') + '\\]'));
  assert.equal(C.levelOfXp(0), 1); assert.equal(C.levelOfXp(99), 1); assert.equal(C.levelOfXp(100), 2); assert.equal(C.levelOfXp(87500), 25); assert.equal(C.levelOfXp(-5), 1);
});
test('stronger companion, faster stone (the same thresholds as the SQL)', () => {
  assert.deepEqual([1, 2, 3, 7, 8, 14, 15, 24, 25].map(C.tierOfLevel), [4, 4, 3, 3, 2, 2, 1, 1, 0]);
  assert.match(SQL, /when p_lv >= 25 then 0 when p_lv >= 15 then 1 when p_lv >= 8 then 2 when p_lv >= 3 then 3 else 4/);
  /* a profile claiming level 25 with no XP behind it travels like a new one; no account at all is the slowest */
  assert.equal(C.tierOf({ lv: 25, xp: 0 }), 4); assert.equal(C.tierOf({ lv: 25, xp: 90000 }), 0); assert.equal(C.tierOf({ lv: 9, xp: 90000 }), 2); assert.equal(C.tierOf(null), 4);
});
test('faster: sunbeams one speed, credits straight to 1 hour, never later and never sooner than a minute', () => {
  const now = Date.parse('2026-12-09T10:00:00Z'), l = { tier: 4, sent_at: '2026-12-09T09:00:00Z', arrive_at: '2026-12-16T09:00:00Z' };
  const s = C.boosted(l, 'sun', now); assert.equal(s.tier, 3); assert.equal(new Date(s.at).toISOString(), '2026-12-12T09:00:00.000Z');
  const c = C.boosted(l, 'credit', now); assert.equal(c.tier, 0); assert.equal(c.at, now + 60e3);   /* sent an hour ago: arrives in a minute */
  const late = C.boosted({ tier: 1, sent_at: '2026-12-09T09:59:00Z', arrive_at: '2026-12-09T10:30:00Z' }, 'sun', now); assert.equal(new Date(late.at).toISOString(), '2026-12-09T10:30:00.000Z');
  assert.equal(C.SUN_STEP, 5); assert.equal(C.CREDIT_PRICE, 3);
  assert.match(SQL, /if have < 5 then/); assert.match(SQL, /credits = credits - 3/);
});
test('what may be written on a stone', () => {
  const ok = ['Good morning Yumi!', 'Hallo Misty, schlaf gut', '¡Hola! ¿Cómo estás?', 'Scunthorpe is a town', 'rapeseed oil is fine', 'I ate 2 eggs at 8'];
  for (const s of ok) assert.equal(C.why(s), '', s);
  const bad = [['', 'empty'], ['   ', 'empty'], ['x'.repeat(501), 'long'], [Array(14).fill('a').join('\n'), 'lines'], ['see www.x.com', 'link'], ['go to https://a.b', 'link'], ['mail me a@b.de', 'link'],
    ['join t.me/abc', 'link'], ['call +49 176 1234 5678', 'number'], ['you fucking idiot', 'words'], ['du Hure', 'words'], ['eres una puta', 'words'], ['hola cabrón', 'words'], ['kill yourself', 'words']];
  for (const [s, w] of bad) assert.equal(C.why(s), w, s);
  assert.equal(C.why('x'.repeat(500)), '');
});
test('the word list and the link check are the same in the app and in the database', () => {
  assert.ok(SQL.includes('(^|[^[:alnum:]])(' + C.BAD.replace(/\\\\/g, '\\') + ')($|[^[:alnum:]])'));
  assert.match(SQL, /\(https\?:\|www\\\.\|\[a-z0-9-\]\+\\\.\(com\|net\|org\|de\|es\|io/);
  assert.match(SQL, /\[0-9\]\{8,\}/); assert.match(SQL, /between 1 and 500/); assert.match(SQL, /> 12 then 'lines'/);
  assert.equal(C.MAX, 500); assert.equal(C.MAX_LINES, 12);
});
test('the letter link and the handle', () => {
  assert.equal(C.link('misty-4k2p'), 'https://lowispike.com/mail/#misty-4k2p');
  assert.equal(C.handleIn('#misty-4k2p', ''), 'misty-4k2p'); assert.equal(C.handleIn('#mail/Misty-4k2p', ''), 'misty-4k2p'); assert.equal(C.handleIn('', '?to=misty-4k2p&x=1'), 'misty-4k2p');
  assert.equal(C.handleIn('#<script>', ''), ''); assert.equal(C.handleIn('#a', ''), ''); assert.equal(C.handleIn('#' + 'a'.repeat(40), ''), '');
  assert.match(SQL, /handle ~ '\^\[a-z0-9\]\[a-z0-9-\]\{2,30\}\[a-z0-9\]\$'/); assert.match(FN, /const HANDLE = \/\^\[a-z0-9\]\[a-z0-9-\]\{2,30\}\[a-z0-9\]\$\//);
});
test('when it arrives, in words (EN / DE / ES)', () => {
  const n = Date.parse('2026-12-09T10:00:00Z');
  assert.equal(C.eta(n + 30e3, n, 'en'), 'any minute now'); assert.equal(C.eta(n + 20 * 60e3, n, 'en'), 'in 20 min'); assert.equal(C.eta(n + 8 * 3600e3, n, 'de'), 'in 8 Std.');
  assert.equal(C.eta(n + 3 * 864e5, n, 'es'), 'en 3 días'); assert.equal(C.eta(n + 40 * 3600e3, n, 'en'), 'in 2 days');
  for (const l of ['en', 'de', 'es']) { assert.equal(C.TX[l].speed.length, 5); assert.deepEqual(Object.keys(C.TX[l].err).sort(), Object.keys(C.TX.en.err).sort()); }
  /* every error the server can answer has words */
  for (const code of new Set([...SQL.matchAll(/'error', '([a-z]+)'/g)].map(m => m[1]))) assert.ok(C.TX.en.err[code], code);
});
test('the server: RLS on every table, nothing dropped, writes only through functions, no secrets', () => {
  const tables = [...SQL.matchAll(/create table if not exists public\.(\w+)/g)].map(m => m[1]);
  assert.deepEqual(tables, ['letter_boxes', 'stone_letters', 'stone_letter_blocks']);
  for (const t of tables) assert.match(SQL, new RegExp('alter table public\\.' + t + ' enable row level security'));
  assert.doesNotMatch(SQL, /drop table|truncate|delete from|drop column/i);
  assert.doesNotMatch(SQL, /grant (insert|update|delete)/i);
  assert.match(SQL, /revoke all on public\.stone_letters from anon, authenticated/);
  assert.doesNotMatch(SQL.match(/grant select \(([^)]*)\)/)[1], /ip_hash/);   /* the receiver never sees the writer's hashed address */
  assert.match(SQL, /using \(to_uid = \(select auth\.uid\(\)\) and arrive_at <= now\(\)\)/);   /* a stone on its way cannot be read early */
  /* the travel time is set by the database from the sender, never sent by a client */
  assert.match(SQL, /tier := public\.stone_letter_tier_of\(p_from\);/); assert.doesNotMatch(SQL, /p_hours|p_tier integer\)\s*returns jsonb/);
  for (const f of ['stone_letter_web', 'stone_letter__put', 'stone_letter_box_public']) assert.match(SQL, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon, authenticated'));
  assert.doesNotMatch(SQL + FN, /service_role_key\s*[:=]\s*['"]|sk_live|eyJhbGci/);
  /* safe to run twice */
  assert.doesNotMatch(SQL.replace(/create table if not exists|create (unique )?index if not exists|create or replace function|drop policy if exists/g, ''), /create (table|index|function|unique index)/);
});
test('the public edge function checks everything itself', () => {
  assert.match(FN, /raw\.length > 4096/); assert.match(FN, /b\.hp/); assert.match(FN, /Number\(b\.ms\) >= 3000/); assert.match(FN, /body\.length > 500/);
  assert.match(FN, /sha\(ip \+ "\|" \+ salt\)/); assert.match(FN, /stone_letter_web/); assert.match(FN, /busy\("s:" \+ ip, 6\)/);
  assert.match(FN, /ORIGINS\.some/); assert.doesNotMatch(FN, /p_hours|arrive_at:\s*b\./);
  assert.ok(R('supabase/tx-functions.txt') !== undefined);
});
test('the public page: one link per companion, anonymous or signed in, and the way to get your own', () => {
  assert.match(MAILH, /<script src="\.\.\/stone-letters-core\.js"><\/script>\s*<script src="mail\.js"><\/script>/);
  assert.match(MAILH, /noindex/); assert.match(MAIL, /functions\/v1\/stone-letter/); assert.match(MAIL, /class="ml-hp"/); assert.match(MAIL, /href="\.\.\/\?from=mail"/);
  const tx = MAIL.slice(MAIL.indexOf('const TX = {'), MAIL.indexOf('const t = (k, o)'));
  const keys = l => [...tx.slice(tx.indexOf(l + ': {'), tx.indexOf('}', tx.indexOf(l + ': {'))).matchAll(/(\w+): '/g)].map(m => m[1]).sort();
  assert.deepEqual(keys('de'), keys('en')); assert.deepEqual(keys('es'), keys('en'));
  assert.match(MAIL, /esc\(body\)/); assert.doesNotMatch(MAIL, /innerHTML = S\.body|\+ S\.body \+/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'fonts', 'caveat-600.woff2'))); assert.ok(fs.existsSync(path.join(__dirname, '..', 'fonts', 'caveat-OFL.txt')));
});
test('the app: loaded after the core, precached, on Community cards and on her page', () => {
  const au = R('apple-ui.js'), sw = R('sw.js'), cc = R('community-chat.js');
  assert.ok(au.indexOf("'stone-letters-core.js'") > 0 && au.indexOf("'stone-letters-core.js'") < au.indexOf("'stone-letters.js'"));
  assert.ok(au.indexOf("'jelly-garden.js'") < au.indexOf("'stone-letters.js'"));
  /* 9 Dec 2026: stone-carve.js (the carved stones, modelled and lit like his home) loads between the core and the page */
  assert.match(sw, /"stone-letters-core\.js", "stone-carve\.js", "stone-letters\.js", "fonts\/caveat-600\.woff2"/);
  assert.ok(au.indexOf("'stone-letters-core.js'") < au.indexOf("'stone-carve.js'") && au.indexOf("'stone-carve.js'") < au.indexOf("'stone-letters.js'"));
  assert.match(cc, /button\('stone-letter'/); assert.match(cc, /a==='stone-letter'.*LowiStoneLetters\.write\(b\.dataset\.uid/);
  assert.match(APP, /W\.LowiLetters = \{ open: \(\) => open\(\) \}/);
  assert.match(R('misty-hub.js'), /W\.LowiLetters\.open\(\)/);
  const tx = APP.slice(APP.indexOf('const TX = {'), APP.indexOf('const t = (k, o)'));
  const keys = l => [...tx.slice(tx.indexOf(l + ': {'), tx.indexOf('\n        ' + (l === 'en' ? 'de' : l === 'de' ? 'es' : '}') )).matchAll(/(\w+): '/g)].map(m => m[1]).sort();
  assert.deepEqual(keys('de'), keys('en')); assert.deepEqual(keys('es'), keys('en'));
  assert.doesNotMatch(APP, /awardWith|lowi:care-sent|xp\s*\+=/);   /* letters pay no XP */
  assert.match(R('jelly-garden.js'), /spend: n =>/);
});
test('the bark: the same uneven shape for the same letter, lines that fit (15 Dec 2026: letters are carved into his trees, no stones)', () => {
  assert.deepEqual(C.outline('abc'), C.outline('abc')); assert.notDeepEqual(C.outline('abc'), C.outline('abd'));
  for (const p of C.outline('x')) { assert.ok(p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1); }
  assert.match(C.pathOf(C.outline('x'), 236, 200), /^M[\d. ]+(Q[\d. ]+)+Z$/);
  const ls = C.lines('Good morning Misty! I watched you grow all week. Do you like the new shell?', 17, 4);
  assert.equal(ls.length, 4); assert.ok(ls.every(l => l.length <= 17)); assert.ok(ls[3].endsWith('…'));
  assert.ok(C.handSize(10) > C.handSize(400));
  assert.doesNotMatch(C.barkSVG('a', '"><script>', 'x', '"><b'), /script|<b/);
  assert.equal(C.barkSVG('abc', '#112233', '#445566'), C.barkSVG('abc', '#112233', '#445566')); assert.notEqual(C.barkSVG('abc'), C.barkSVG('abd'));
  assert.equal(C.stoneSVG, undefined, 'no stone picture any more');
  /* no word of a stone or a cave left on any screen, in any language (the server and the file names keep theirs) */
  const words = /\b(stones?|Steine?n?|Brief-Stein|piedras?|caves?|Höhle|cueva)\b/i, said = src => [...src.matchAll(/(\w+): '((?:[^'\\]|\\.)*)'/g)].filter(m => words.test(m[2])).map(m => m[1] + ': ' + m[2]);
  const tx = f => { const s = R(f); return s.slice(s.indexOf('const TX = {'), s.indexOf('const t = (k, o)') > 0 ? s.indexOf('const t = (k, o)') : s.indexOf('const L = l =>')); };
  assert.deepEqual(said(tx('stone-letters.js')), []); assert.deepEqual(said(tx('mail/mail.js')), []); assert.deepEqual(said(tx('stone-letters-core.js')), []);
  assert.doesNotMatch(MAILH.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[^>]*><\/script>/g, ''), words);
});
