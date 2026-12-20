/* 20 Dec 2026 (one-door). Emmanuel: "https://lowispike.com/#u=<a member id> / The tree isn't working even on a private page. The link
   tree is supposed to work, only when a person clicks on the picture to read the recipe as well the signup pops up. / ... You need
   to check every door that leads to signing up and registering ... we need to make a universal because it's getting too much and
   annoying. / I like how higgsfield does it".
   Part A: a shared profile link always works. Part B (below, further down): one door. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const D = require('../one-door.js');
const P = require('../profile-page.js');

/* ---------------- part A ---------------- */

test('A: Share profile never makes the old #u= / #m= link again', () => {
    const html = read('index.html');
    const a = html.indexOf('async function share(uid, name){'), fn = html.slice(a, html.indexOf('function deepLink(){', a));
    assert.ok(a > 0);
    assert.match(fn, /PP\.shareOf\(uid \|\| "", name \|\| ""\)/, 'index.html share() goes to the person page');
    assert.ok(!/"#u="|"#m="/.test(fn), 'no member-id link is built');
    assert.ok(!/SITE \+ \(uid \? "#u="/.test(html));
    const js = read('profile-page.js');
    assert.ok(!/#u=|#m=/.test(js.replace(/\/\*[\s\S]*?\*\//g, '')), 'profile-page.js builds no old link');
    for (const f of ['community-feed.js']) assert.ok(!/["'`]#u=/.test(read(f)), f);
});

test('A: my page, someone with a page, someone without: what is shared', () => {
    const js = read('profile-page.js');
    const a = js.indexOf('    function shareMe(st) {'), blk = js.slice(a, js.indexOf('    /* ---- the Public page sheet ---- */', a));
    assert.match(blk, /if \(my\.on && my\.handle\) return sharePage\(st\);/, 'public: my link at once');
    assert.match(blk, /else if \(my\.server === 'yes' && my\.ok !== false\) openSwitchSheet\(st, \{ share: true \}\); else shareApp\(st\.p\.n\)/, 'private: the one sheet; an older server: the app link');
    assert.match(blk, /return linkOf\(uid\)\.then\(l => \(l \? shareUrl\(\{ title: .{10,80}, url: l \}\) : shareApp\(n\)\)\);/, 'someone else: page_link, else the app address');
    assert.match(blk, /text: t\('lookAt', l, \{ n \}\), url: HOME/, 'their name is in the text, the link is lowispike.com');
    assert.equal(P.HOME, 'https://lowispike.com/');
    assert.equal(P.link('Lena'), 'https://lowispike.com/@lena');
    assert.deepEqual(P.TX.lookAt, ['Have a look at {n} on LOWiSPIKE', 'Schau dir {n} auf LOWiSPIKE an', 'Mira a {n} en LOWiSPIKE']);
    assert.deepEqual(P.TX.shareT, ['Share my page', 'Meine Seite teilen', 'Compartir mi página']);
    assert.match(js, /shareOf, shareApp, getStarted,/);
});

test('A: the "Share my page" sheet is one tap: page_set(on) and then the share sheet', () => {
    const js = read('profile-page.js');
    const a = js.indexOf('    function openSwitchSheet(st, o) {'), blk = js.slice(a, js.indexOf('    function refreshMine()', a));
    assert.match(blk, /const share = !!\(o && o\.share\);/);
    assert.match(blk, /esc\(t\(share \? 'shareT' : 'shT', l\)\)/, 'its own title');
    assert.match(blk, /my\.handle \|\| suggest\(st\.p\.n\)/, 'the handle is prefilled from the name');
    assert.match(blk, /rpc\('page_handle_free'/, 'the live free check stays');
    assert.match(blk, /\(share \? '' : '<button type="button" class="ld-btn ld-btn--quiet ld-btn--block" data-pps="not">'/, 'one button in share mode');
    assert.match(blk, /rpc\('page_set', \{ p_on: true, p_handle: norm\(inp\.value\) \}\)/);
    assert.match(blk, /if \(share && my\.on\) \{ st\.link = myLink\(\); sharePage\(st\); \}/, 'the same tap opens the share sheet');
    assert.match(blk, /t\('shSees', l\)[\s\S]*t\('shNoT', l\)/, 'the same list of what a visitor sees');
    assert.equal(P.suggest('Léna Müller'), 'lena.muller');
});

/* the head script of index.html, run against a pretend address bar */
function oldLink(href, auth, gate) {
    const html = read('index.html'), a = html.indexOf('<script id="oldLink">'), b = html.indexOf('</script>', a);
    assert.ok(a > 0 && a < html.indexOf('<script src='), 'it runs before any other script file');
    const u = new URL(href), out = { to: null, state: null };
    const ctx = { location: { href, hash: u.hash, search: u.search, pathname: u.pathname, replace: x => { out.to = x; } }, URL, JSON, decodeURIComponent, encodeURIComponent,
        localStorage: { getItem: k => (k === 'lowi.auth' ? auth : k === 'lowi.gate' ? gate : null) || null }, history: { replaceState: (s, t, x) => { out.state = x; } } };
    vm.runInNewContext(html.slice(html.indexOf('>', a) + 1, b), ctx);
    return out;
}
const UID = '11111111-2222-4333-8444-555555555555';
const MEMBER = JSON.stringify({ user: { id: 'x', email: 'a@example.invalid', is_anonymous: false } });

test('A: an old link opened without an account goes to the visitor page, never the start screen', () => {
    assert.equal(oldLink('https://lowispike.com/#u=' + UID, null, null).to, 'u/?uid=' + UID);
    assert.equal(oldLink('https://lowispike.com/?u=' + UID.toUpperCase(), null, null).to, 'u/?uid=' + UID);
    assert.equal(oldLink('https://lowispike.com/#m=Some%20Name', null, null).to, 'u/?gone=1', 'a name link cannot be looked up: the private state');
    assert.equal(oldLink('https://lowispike.com/#u=not-an-id', null, null).to, 'u/?gone=1');
    assert.equal(oldLink('https://lowispike.com/#u=' + UID, JSON.stringify({ user: { id: 'g', is_anonymous: true } }), null).to, 'u/?uid=' + UID, 'a guest session is not an account');
    /* nothing to do: no link, or a handle (?u=lena is the app's own page link) */
    assert.equal(oldLink('https://lowispike.com/', null, null).to, null);
    assert.equal(oldLink('https://lowispike.com/?u=lena', null, null).to, null);
    assert.equal(oldLink('https://lowispike.com/#door=x', null, null).to, null);
});

test('A: a member (or a phone trying the app) keeps the in-app page', () => {
    assert.equal(oldLink('https://lowispike.com/#u=' + UID, MEMBER, 'done').to, null);
    assert.equal(oldLink('https://lowispike.com/#m=Name', MEMBER, 'done').to, null);
    assert.equal(oldLink('https://lowispike.com/#u=' + UID, null, 'try').to, null);
    const r = oldLink('https://lowispike.com/?u=' + UID + '&x=1', MEMBER, 'done');
    assert.equal(r.to, null); assert.equal(r.state, '/?x=1#u=' + UID, '?u=<id> becomes the hash deepLink() reads');
    assert.match(read('index.html'), /function deepLink\(\)\{\n  const h = location\.hash \|\| "", mu = h\.match\(\/\[#&\]u=\(\[\^&\]\+\)\/\)/, 'the in-app open is unchanged');
});

test('A: page_by_uid answers a handle only while the page is on, and nothing else', () => {
    const sql = read('supabase/tx/page_by_uid_20261220.sql');
    assert.match(sql, /create or replace function public\.page_by_uid\(p_uid uuid\)\nreturns jsonb language plpgsql stable security definer set search_path = '' as \$\$/);
    assert.match(sql, /grant execute on function public\.page_by_uid\(uuid\) to anon, authenticated;/);
    assert.match(sql, /revoke all on function public\.page_by_uid\(uuid\) from public;/);
    assert.match(sql, /if not found or not public\.page_person_ok\(p_uid\) then return jsonb_build_object\('missing', true\); end if;/);
    assert.match(sql, /if pub and h is not null then return jsonb_build_object\('handle', h\); end if;\n  return jsonb_build_object\('private', true\);/);
    const body = sql.slice(sql.indexOf('create or replace'));
    assert.ok(!/\b(name|avatar|email|bday|look)\b/.test(body), 'no other field leaves');
    assert.ok(!/\b(insert|update|delete|drop|alter)\b/i.test(body), 'it only reads; safe to run twice');
});

test('A: the visitor page resolves the old link, and falls back to the private state', () => {
    const js = read('profile-page.js'), u = read('u/index.html');
    assert.match(u, /var mu = \/\(\?:\^\|&\)uid=\(/);
    assert.match(u, /P\.openHandle\(h, \{ visitor: true, root: document\.getElementById\('ppRoot'\), uid: window\.__ppUid \|\| '', gone: window\.__ppGone \? 'private' : '' \}\);/);
    assert.match(u, /if \(uid && me && me\.user && me\.user\.id && !me\.user\.is_anonymous && me\.user\.email\) \{ location\.replace\('\.\.\/#u=' \+ uid\); return; \}/, 'a member goes to the in-app page');
    const a = js.indexOf('    async function byUid(st, uid) {'), blk = js.slice(a, js.indexOf('    async function loadVisitor(st) {', a));
    assert.match(blk, /anonRpc\('page_by_uid', \{ p_uid: uid\.toLowerCase\(\) \}\)/);
    assert.match(blk, /catch \(e\) \{ d = null; \}/, 'a server without the function, or no network');
    assert.match(blk, /if \(!h \|\| why\(h\) !== 'ok'\) return goneNow\(st, d && d\.missing \? 'missing' : 'private'\);/, 'then the quiet private state, never a blank page');
    assert.match(blk, /W\.history\.replaceState\(W\.history\.state, '', W\.location\.pathname \+ '\?' \+ h\);/, 'the address becomes the real page');
    assert.match(js, /if \(o\.gone\) \{ goneNow\(st, o\.gone === 'missing' \? 'missing' : 'private'\); return st; \}/);
    assert.deepEqual(P.TX.privT, ['This page is private', 'Diese Seite ist privat', 'Esta página es privada']);
});

test('A: the visitor page is free to look at; a meal, Follow and the pill open the ONE sheet', () => {
    const js = read('profile-page.js'), u = read('u/index.html');
    assert.match(js, /if \(r !== null && r !== false\) \{ if \(st\.visitor\) recipeDoor\(st, m\); return; \}/, 'the meal page opens AND the sheet rises');
    assert.match(js, /door\(st, 'recipe', \{ f: false, m: String\(m\.id\) \}, \{ k: 'person', h: st\.handle, meal: String\(m\.id\) \}\)/);
    assert.match(js, /function visitorFollow\(st\) \{ door\(st, 'follow', \{ f: true \}, \{ k: 'person', h: st\.handle, follow: true \}\); \}/);
    assert.match(js, /Dr\.open\(\{ why, n: st\.p\.n, then, app: appUrl\(st\.handle\), onClose: \(\) => wish\(st, null\) \}\);/, 'closing drops the wish and leaves them where they were');
    assert.match(js, /if \(want\.f !== false && d && d\.uid && W\.LowiFollow/, 'a recipe wish does not follow anyone');
    assert.match(js, /if \(want && want\.m\) mealWhenReady\(String\(d\.uid\), String\(want\.m\)\);/, 'after signing up the meal they tapped opens');
    /* one pill, top right; no second bar */
    assert.match(u, /<a class="od-pill pv-get" id="pvGet" href="\.\.\/">Get started<\/a><\/header>/);
    assert.ok(!/pvCta|class="pv-cta"/.test(u), 'the bottom "See every recipe, free" bar is gone');
    assert.match(u, /\.lm-page\.lm-public \.lm-cta \{ display: none !important; \}/, 'and the meal page\'s copy of it');
    assert.match(u, /<script src="\.\.\/one-door\.js"><\/script>\n<script src="\.\.\/profile-page\.js" data-pp-visitor><\/script>/);
    assert.match(u, /<link rel="stylesheet" href="\.\.\/one-door\.css">/);
    assert.equal(D.whyText('recipe', '', 'en'), 'Read the recipe');
    assert.equal(D.whyText('recipe', '', 'de'), 'Rezept lesen');
    assert.equal(D.whyText('follow', 'Lena', 'es'), 'Seguir a Lena');
    assert.equal(D.whyText('follow', '', 'en'), 'Join LOWiSPIKE', 'no name: the plain line');
    assert.deepEqual(D.TX.pill, ['Get started', 'Loslegen', 'Empezar']);
});

test('A: the sheet module: three languages everywhere, a safe wish, served offline', () => {
    for (const k of Object.keys(D.WHY)) { assert.equal(D.WHY[k].length, 3, k); D.WHY[k].forEach(x => assert.ok(x && x.length <= 34, k + ' is one short line')); }
    for (const k of Object.keys(D.TX)) { assert.equal(D.TX[k].length, 3, k); D.TX[k].forEach(x => assert.ok(x && !/—|–/.test(x), k)); }
    assert.deepEqual(D.cleanThen({ k: 'person', h: 'lena', meal: 'm1', follow: true, bad: { x: 1 }, fn() { } }), { k: 'person', h: 'lena', meal: 'm1', follow: true });
    assert.equal(D.cleanThen({ k: 'Bad Kind' }), null); assert.equal(D.cleanThen(() => 1), null); assert.equal(D.cleanThen(null), null);
    assert.ok(D.mailOk('a@b.co')); assert.ok(!D.mailOk('a@b')); assert.ok(!D.mailOk('a b@c.de'));
    const js = read('one-door.js'), css = read('one-door.css');
    assert.match(js, /W\.LowiOneDoor = \{ open, close,/);
    assert.ok(!/W\.LowiDoor\s*=/.test(js), 'window.LowiDoor belongs to the focused doors (door-mode.js)');
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.od-scrim, \.od-sheet, \.od-btn \{ transition: none !important; \} \}/);
    assert.match(css, /\.od-btn\.pri \{ color: #04222a; background: linear-gradient\(135deg, #5eead4, #2dd4bf\)/, 'the teal look');
    assert.match(read('sw.js'), /STATIC\.push\("one-door\.js", "one-door\.css"\);/);
});
