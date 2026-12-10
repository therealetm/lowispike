// 22 Nov 2026 (Emmanuel): Studio > Profile: several accounts, a TikTok-like switcher, profile from a link, inspo picked from the Swipe file.
/* changed 10 Dec 2026 (owner message 13: one Studio screen; the tab bar, the ☰ menu, the switcher sheet, the Inspo picker and the Drafts tile are gone):
   tests 1-3 and 6-9 now pin the one screen (studio/home.js) and its full pages; tests 4-5 (cloud row, profile reader) are unchanged. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = R('studio/index.html'), js = R('studio/accounts.js'), fn = R('supabase/functions/studio-ai/index.ts'), sql = R('supabase/proposals/studio_accounts_20261122.sql');
const home = R('studio/home.js'), css = R('studio/st.css');
test('the Studio is one screen with no tab bar; accounts.js and home.js are loaded in that order', () => {
  assert.doesNotMatch(html, /data-tab="/); assert.doesNotMatch(html, /class="tabs"/);
  const a = html.indexOf('<script src="accounts.js?v='), h = html.indexOf('<script src="home.js?v='); assert.ok(a > 0 && h > a);
  assert.match(home, /accounts: \['Accounts', 'Accounts', 'Cuentas'\]/);
});
test('the hero reads the account from accounts.js: picture opens About you, the name opens Accounts', () => {
  assert.match(home, /W\.StudioAcc\.avatar\(a, 56\)/); assert.match(home, /data-h="about"/); assert.match(home, /data-h="accounts"/);
  assert.match(home, /if \(k === 'about'\) return aboutPage\(\);/); assert.match(home, /if \(k === 'accounts'\) return accountsPage\(\);/);
  assert.doesNotMatch(html, /StudioAcc\.addBtn\(/); assert.doesNotMatch(js, /function addBtn\(/);
});
test('accounts: use, add from a link and share on the Accounts page; About you edits and deletes (second tap)', () => {
  for (const k of ['use', 'add', 'share']) assert.ok(home.includes('data-ac="' + k + '"'), k);
  for (const k of ['refresh', 'save', 'del']) assert.ok(home.includes('data-ab="' + k + '"'), k);
  for (const f of ['use', 'update', 'remove', 'fetchProfile', 'avatar']) assert.match(js, new RegExp('\\b' + f + ': '), f);
  for (const k of ["'switch'", "'pick'", "'ptog'", "'psave'"]) assert.ok(!js.includes('k === ' + k), 'gone: ' + k);
});
test('accounts are kept on the phone and in the person\'s own cloud row', () => { assert.match(js, /lowi\.studio\.accounts\.v1/); assert.match(js, /from\('studio_accounts'\)\.upsert\(\{user_id: UID/); assert.match(sql, /using \(user_id = auth\.uid\(\)\)/); assert.match(sql, /revoke all on public\.studio_accounts from anon/); });
test('profile link reader returns name, handle, bio and a lasting picture', () => { assert.match(fn, /body\.action === "profile"/); assert.match(fn, /webapp\.user-detail/); assert.match(fn, /async function asDataUrl/); assert.match(fn, /take\(sub, "profile", 30\)/); });
test('Swipe file: adding a link or @handle that is already there asks first, with a second tap instead of a pop-up', () => {
  assert.match(html, /function dupOf\(o\)/); assert.match(html, /if \(!id\) \{ var same = dupOf\(o\); if \(same\.length && !sure\(b, t\('dupQ'\)/);
  assert.match(html, /function sure\(b, msg\)/); assert.doesNotMatch(html, /\bconfirm\(/);
});
test('Accounts is a full page: the list with the picture and a ✓ on the one in use, a link field and two buttons', () => {
  assert.match(home, /P\.push\('accounts', \{title: t\('accounts'\)/); assert.match(home, /W\.StudioAcc\.avatar\(x, 40\)/); assert.match(home, /aria-current="true"/);
  assert.match(home, /<input id="acLink" class="ld-field" type="url"/); assert.match(home, /tiktok\\\.com\|instagram\\\.com/);
  assert.doesNotMatch(html, /\.dlg \.in>\.btns:last-child/); assert.match(css, /\[data-ld-door=studio\] \.ld-row,\[data-ld-door=studio\] \.ld-field\{box-sizing:border-box\}/);
});
test('ideas are notes: Your texts lists drafts tagged Note next to the liked and saved texts; the dock field (with its mic) replaces + Idea', () => {
  assert.match(home, /noteTag: \['Note', 'Notiz', 'Nota'\]/); assert.match(home, /function textsPage\(/); assert.match(home, /a\.drafts/);
  assert.match(home, /var SR = W\.SpeechRecognition \|\| W\.webkitSpeechRecognition/);
  for (const k of ["'idea'", "'isave'", "'imic'", "'drafts'", "'dopen'", "'idel'"]) assert.ok(!js.includes('k === ' + k), 'gone: ' + k);
});
test('Swipe file playlists: rows that swipe sideways, the name opens the full grid as its own page, the owner makes them in Edit', () => {
  assert.match(css, /\.pl-row\{display:grid;grid-auto-flow:column/); assert.match(html, /if \(b\.dataset\.pl\) \{ if \(TAB === 'swipe' && LVL\(\) === 'over'\) return window\.StudioMember && StudioMember\.sheet\('view'\); return openPl\(b\.dataset\.pl\); \}/);
  assert.match(html, /function plDlg\(id\)/); assert.match(html, /DOC\.lists = L0; return save\(\)/); assert.match(html, /StudioPages\.push\('pl', \{title: q \? q\.name : t\('plMore'\)/);
  assert.match(html, /if \(TAB === 'swipe' && PL\) \{ var q = lists\(\)/);
});
