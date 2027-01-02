// 25-28 Nov 2026 (Emmanuel, with a screenshot of Antje, 80, in the chat: "the share in community & chat scan are confusing & often get it
// wrong. Make it so we can talk to the ai so & just casually tell it what it is & how we made it so it does it properly", "Birthday is
// mandatory", "turn the chat button into a button where I can basically message the person, but not in a chat. That message then appears
// in their world").
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const P = require('../food-policy-core.js');
test('a food named with what it does NOT contain is not rated by that food (ohne Mehl, no flour, sin harina, -frei)', () => {
  assert.strictEqual(P.rateName('Chili-Knoblauch-Sahnesoße ohne Mehl').verdict, 'JA');
  assert.strictEqual(P.rateName('Garlic chili cream sauce, no flour').verdict, 'JA');
  assert.strictEqual(P.rateName('Salsa sin harina').verdict, 'JA');
  assert.strictEqual(P.unsaid('glutenfreie nudeln'), 'nudeln');
  assert.strictEqual(P.unsaid('zuckerfreier pudding'), 'zuckerfreier pudding', 'sugar words stay, like the server gift-basket list');
  assert.strictEqual(P.rateName('Brot').verdict, 'NEIN', 'bread is still bread');
  assert.match(P.rateName('Burger ohne Brötchen und Pommes').rules.join(','), /starch_staple/, 'only the part after "ohne" goes, the fries stay');
  assert.strictEqual(P.rateName('Zero soda').verdict, 'NEIN', '"Zero" is a product name, not a "without"');
});
test('chat photo: the result shows before it is sent, a plain-words fix button, and a failed read can be told what it is', () => {
  const c = R('community-chat.js');
  assert.match(c, /if\(pin\.wait\)\{pin\.wait=false;notice=tr\('foodSeen'\)/, 'a Send during the check no longer posts by itself');
  assert.doesNotMatch(c, /if\(pin\.wait\)\{pin\.wait=false;notice='';refresh\(\);sendPhoto\(\);return;\}/);
  /* changed 20 Dec 2026 (food-card, the owner: "too many words"): the composer's words field is a small "Not this?" / "What is it?" */
  /* changed 28 Dec 2026 (the stats popup, the owner: "Edit meal for accuracy (not "Not this?")") */
  const P = require('../meal-pop-core.js'); assert.deepStrictEqual(P.T.edit, ['Edit meal for accuracy', 'Mahlzeit bearbeiten', 'Editar la comida']); /* changed 2 Jan 2027: the owner's own word */ assert.doesNotMatch(c, /not:'Not this/);
  assert.match(c, /words=ai\.st==='plain'&&foodWanted\(\)&&canAsk\(\);/);
  assert.match(c, /r=ai\.res\|\|\{isFood:true,dishes:\[\],confidence:'low'\}/, 'words alone make the meal');
});
test('a shared meal can be corrected by its author by talking; the server only lets the author change the meal, never the picture', () => {
  const c = R('community-chat.js'), sql = R('supabase/proposals/fix_my_meal_20261125.sql');
  assert.match(c, /function fixAfter\(ov,m,ph\)/);
  assert.match(c, /String\(m\.uid\|\|''\)===String\(scope\|\|''\)&&scope&&String\(m\.t\|\|''\)\.startsWith\('\\u\{1F37D\} '\)\)fixAfter\(ov,m,ph\)/);
  assert.match(c, /sb\.rpc\('fix_my_meal',\{msg_id:String\(m\.id\),new_body:nb,new_meal:nm\}\)/);
  assert.match(sql, /where id = msg_id and user_id = \(select auth\.uid\(\)\)/);
  assert.match(sql, /split_part\(split_part\(old, ' ', 2\), '#', 1\) <> split_part\(split_part\(new_body, ' ', 2\), '#', 1\)/);
});
test('birthday is mandatory: a finished account without one gets a sheet that cannot be closed; Edit profile cannot clear it', () => {
  const h = R('index.html');
  assert.match(h, /function needBday\(s\)\{ return !!s && !!s\.setupDone && !bdayOk\(s\.user && s\.user\.bday\); \}/);
  /* changed 30 Dec 2026 (one page to get in): the same birthday page as in setup, on the one sign-in page; there is no way round it */
  const ask = h.slice(h.indexOf('R2.askBday = function(){'), h.indexOf('R2.onboard = function(opts){'));
  assert.match(ask, /bdayPage\(el, \{ bday: bdayTyped, anyAge: true/); assert.match(ask, /Dr\.head\("bday", bdayTx\("h"\), bdayTx\("p"\)\);/);
  assert.match(R('one-door.js'), /const stuck = s => /);
  assert.match(h, /if \(needBday\(s2\) && !setupPending\(s2\) && !document\.getElementById\("r2ob"\)\) R2\.askBday\(\);/);
  /* changed 24 Dec 2026 (one profile editor; Emmanuel: "This whole thing is still messy ... We need to unify everything"): the birthday has its own small
     screen; it still cannot be saved empty or wrong */
  assert.match(h, /saveBday\(v\)\{ const s = R2\.S\(\); s\.user = s\.user \|\| \{\}; const nb = String\(v \|\| ""\); if \(!bdayOk\(nb\)\) return false;/);
  assert.match(R('page-guide.js'), /if \(!pe\.bdayOk\(nb\)\) return failAt\('bday', nb \? 'e_bdayChk' : 'e_bdayNeed'\);/);
  for (const l of ['en', 'de', 'es']) assert.match(h, new RegExp(l + ': \\{ h: "'));
});
test('world notes: the card sends into their world (not the chat), private to the two, shown as a Home visit, Reply writes back', () => {
  const c = R('community-chat.js'), w = R('world-notes.js'), v = R('home-visit.js'), sql = R('supabase/proposals/world_notes_20261128.sql'), h = R('index.html');
  assert.match(c, /\(!bt&&W\.LowiWorldNotes\?button\('world-note'/);
  assert.match(c, /if\(a==='world-note'\)\{try\{if\(W\.LowiWorldNotes\)W\.LowiWorldNotes\.compose\(b\.dataset\.uid,b\.dataset\.name\|\|''\);/);
  assert.match(w, /sb\.from\('world_notes'\)\.insert\(\{ to_uid: uid, from_name: myName\(\), body \}\)/);
  assert.match(w, /\.eq\('to_uid', u\)\.is\('seen_at', null\)/);
  assert.match(v, /if \(wn && W\.LowiWorldNotes\) W\.LowiWorldNotes\.compose\(uid, by\)/);
  assert.match(v, /function stale\(q, now\) \{ if \(q\.wn\) return false;/);
  assert.match(sql, /using \(to_uid = \(select auth\.uid\(\)\) or from_uid = \(select auth\.uid\(\)\)\)/);
  assert.match(sql, /b\.user_id = to_uid and b\.blocked_user_id = \(select auth\.uid\(\)\)/, 'blocked senders cannot reach you');
  assert.match(sql, /< 30/);
  /* 28 Nov 2026: the cap must not read world_notes inside its own policy (Postgres: infinite recursion, every note refused) */
  const fix = R('supabase/proposals/world_notes_fix_20261128.sql');
  assert.match(fix, /security definer/); assert.match(fix, /and public\.world_notes_sent_today\(\) < 30/);
  assert.match(w, /m === 'refused' \? 'blocked'/, 'a refusal is not called a daily limit');
  assert.match(w, /ov\.style\.height = vv\.height \+ 'px'/, 'the sheet stays above the keyboard');
  assert.match(h, /<script src="world-notes\.js\?v=/);
  for (const l of ['en', 'de', 'es']) assert.ok(w.includes(l + ": { h: '"), l);
});
