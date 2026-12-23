/* 22 Dec 2026, the owner: "I need the Secret Santa link and open it so it's no password so I can check what everyone's gift was."
   The organiser gets one view with no PIN (who gives to whom, and the wishes) and a door to it in Settings. Family members still
   need their own PIN. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const sj = read('santa/santa.js'), sql = read('supabase/tx/santa_overview_20261222.sql'), cme = read('community-me.js');
const M = require('../community-me.js');

test('the server gives the overview to the organiser only, and never a PIN', () => {
  assert.match(sql, /if not \(\(p_admin is not null and p_admin = e\.admin_key\) or \(e\.owner is not null and e\.owner = auth\.uid\(\)\)\) then raise exception 'santa: not admin'; end if;/);
  assert.ok(!/'pin'/.test(sql), 'no PINs in it');
  assert.match(sql, /'wishes', p\.wishes, 'to', p\.recipient/);
  assert.match(sql, /language plpgsql stable security definer/, 'it only reads');
  assert.ok(!/\b(update|insert|delete)\b/i.test(sql.replace(/--.*$/gm, '')), 'it changes nothing');
});

test('the organiser panel has "See everything", fetched only on a tap, with no PIN asked', () => {
  assert.match(sj, /data-a="sec" data-k="all"/);
  assert.match(sj, /k === 'all' \? await rpc\('santa_overview', \{ p_token: T, p_admin: adminKey\(\) \}\)/);
  assert.match(sj, /allBtn: \['See everything: who gives to whom', 'Alles sehen: wer wen beschenkt'\]/);
  assert.match(sj, /secData\.drawn \? ppl\.find\(q => q\.id === p\.to\) : null/, 'before the draw it shows wishes only');
});

test('every wish is escaped and a link opens outside', () => {
  const v = sj.slice(sj.indexOf("if (secOpen === 'all')"), sj.indexOf("} else if (secOpen === 'pins')"));
  assert.match(v, /esc\(w\.t \|\| w\.u\)/); assert.match(v, /esc\(w\.n\)/); assert.match(v, /href="' \+ esc\(w\.u\) \+ '" target="_blank" rel="noopener nofollow"/);
  assert.match(v, /esc\(p\.name\)/); assert.match(v, /esc\(r\.name\)/);
});

test('the page finds the app sign-in (it is saved as lowi.auth)', () => {
  assert.match(sj, /if \(k === 'lowi\.auth' \|\| \/\^sb-\.\*-auth-token\$\/\.test\(k\)\)/);
});

test('Settings has the door only on a phone that organises a Secret Santa; it opens over Settings and Back is one step', () => {
  assert.ok(M.GROUPS.find(g => g.key === 'circle').ids.includes('santa'));
  assert.strictEqual(M.rowKind('santa'), 'stay', 'Settings stays underneath');
  assert.match(cme, /if \(id === 'santa'\) \{ let own = false; try \{ own = !!\(root\.LowiOwnerAdmin && root\.LowiOwnerAdmin\.isOwner\(\)\); \} catch \(e\) \{ \} return santaMine\(\) \|\| own; \}/);
  assert.match(cme, /function santaMine\(\) \{ try \{ const a = JSON\.parse\(root\.localStorage\.getItem\('santa\.events'\) \|\| '\[\]'\); return Array\.isArray\(a\) && a\.length > 0; \}/);
  assert.match(cme, /f\.src = 'santa\/\?in=1&lang=' \+ l;/);
  assert.match(cme, /santaEl\.style\.setProperty\('z-index', '2147483200', 'important'\)/);
  assert.match(cme, /b\.addEventListener\('click', santaClose\);/);
  for (const l of ['en', 'de', 'es']) assert.ok(/santa: '/.test(cme) && M.TX[l], l);
});

test('a signed-in owner who is not the organiser on this phone asks the server once for his events', () => {
  assert.match(sj, /if \(!adminKey\(\) && !load\.asked && authToken\(\)\) \{ load\.asked = true; try \{ \(\(await rpc\('santa_mine', \{\}\)\) \|\| \[\]\)\.forEach\(remember\); \} catch \(e\) \{ \} \}/);
  const c = read('supabase/tx/santa_owner_claim_20261222.sql');
  assert.match(c, /e\.owner = auth\.uid\(\) or \(own and exists \(select 1 from santa_owner_claims c where c\.token_md5 = md5\(e\.token\)\)\)/);
  assert.match(c, /if auth\.uid\(\) is null then return '\[\]'::jsonb; end if;/);
  assert.match(c, /revoke all on public\.santa_owner_claims from anon, authenticated;/);
  assert.ok(!/values \('[0-9a-f]{20}'\)/.test(c), 'the link code itself is not written down, only its md5');
});

test('the private organiser link: the secret is checked on the server, kept nowhere in the repo, and leaves the address bar', () => {
  assert.match(sj, /if \(Q\.get\('k'\) && !load\.unlocked\) \{ load\.unlocked = true; try \{ if \(!adminKey\(\)\) remember\(await rpc\('santa_unlock', \{ p_token: T, p_key: Q\.get\('k'\) \}\)\); \}/);
  assert.match(sj, /u\.searchParams\.delete\('k'\); history\.replaceState\(null, '', u\.pathname \+ u\.search\);/);
  const u = read('supabase/tx/santa_unlock_20261222.sql');
  assert.match(u, /c\.key_md5 is not null and c\.key_md5 = md5\(p_key\)/); assert.match(u, /length\(p_key\) < 24 then raise exception 'santa: not admin'/);
  assert.match(u, /c\.token_md5 = md5\(e\.token\)/, 'a key opens only its own event');
});
