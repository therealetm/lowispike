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
    assert.match(js, /if \(want\.f !== false && acct && d && d\.uid && W\.LowiFollow/, 'a recipe wish does not follow anyone (30 Dec 2026: and nobody follows without an account)');
    assert.match(js, /if \(want && want\.m\) mealWhenReady\(String\(d\.uid\), String\(want\.m\)\);/, 'after signing up the meal they tapped opens');
    /* one pill, top right; no second bar */
    /* changed 24 Dec 2026, night (the page is one bento box; Emmanuel: "if I took a screenshot, I should be able to see everything"):
       the bar with the "Get started" pill is gone from the visitor page, so the tray gets the whole first screen. The ONE way in is
       the quiet line under the box, "Made with LOWiSPIKE" (page-kit-core.js footHTML, data-pp="get"), and it opens the same ONE
       sheet the pill opened (getStarted); without script it is a plain link to the app. Still no second bar. */
    assert.ok(!/id="pvGet"|class="pv-bar"|od-pill pv-get/.test(u), 'no pill, no bar');
    assert.match(read('page-kit-core.js'), /<a class="pb-made" href="' \+ esc\(o\.made\) \+ '" data-pp="get" aria-label="' \+ esc\(t\('madeA', l\)\) \+ '">' \+ esc\(t\('madeWith', l\)\) \+ '<\/a>'/);
    assert.match(js, /else if \(a === 'get'\) \{ if \(W\.LowiOneDoor && W\.LowiOneDoor\.open\) getStarted\(\); else \{ try \{ W\.location\.href = b\.getAttribute\('href'\) \|\| appUrl\(''\); \} catch \(x\) \{ \} \} \}/);
    assert.match(js, /function footHTML\(st\) \{ const k = KC\(\); return k \? k\.footHTML\(st\.kit \|\| null, \{ l: lang\(\), made: st\.visitor \? appUrl\(st\.gone \? '' : st\.handle\) : '' \}\) : ''; \}/, 'only a visitor gets the line');
    assert.match(u, /<noscript><p[^>]*><a href="\.\.\/"[^>]*>Made with LOWiSPIKE<\/a><\/p><\/noscript>/);
    assert.ok(!/pvCta|class="pv-cta"/.test(u), 'the bottom "See every recipe, free" bar is gone');
    assert.match(u, /\.lm-page\.lm-public \.lm-cta \{ display: none !important; \}/, 'and the meal page\'s copy of it');
    assert.match(u, /<script src="\.\.\/one-door\.js"><\/script>\n<script src="\.\.\/profile-page\.js" data-pp-visitor><\/script>/);
    assert.match(u, /<link rel="stylesheet" href="\.\.\/one-door\.css">/);
    assert.equal(D.whyText('recipe', '', 'en'), 'Read the recipe');
    assert.equal(D.whyText('recipe', '', 'de'), 'Rezept lesen');
    assert.equal(D.whyText('follow', 'Lena', 'es'), 'Seguir a Lena');
    assert.equal(D.whyText('follow', '', 'en'), 'Join LOWiSPIKE', 'no name: the plain line');
    /* changed 27 Dec 2026 (door-fit): "Get started" said nothing and its pill is gone; a room shows these two buttons instead.
       changed 30 Dec 2026 (Emmanuel: "one continuous thing that is fast and efficient and simplistic"): the page itself asks the one
       question first, new here or an account already */
    assert.equal(D.TX.pill, undefined); assert.equal(D.TX.pillA, undefined);
    assert.deepEqual(D.TX.isNew, ['I’m new here', 'Ich bin neu hier', 'Es mi primera vez']);
    assert.deepEqual(D.TX.have, ['I have an account', 'Ich habe ein Konto', 'Ya tengo cuenta']);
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
    /* changed 30 Dec 2026: a page that is simply there (no scrim, no slide); the only motion is the waiting ring, slow when asked */
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.od-spin \{ animation-duration: 3s; \} \}/);
    assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /transition:|\.od-scrim/);
    assert.match(css, /\.od-btn\.pri \{ color: #04222a; background: linear-gradient\(135deg, #5eead4, #2dd4bf\)/, 'the teal look');
    assert.match(read('sw.js'), /STATIC\.push\("one-door\.js", "one-door\.css"\);/);
});

/* ---------------- part B: one door ----------------
   Every way to an account opens the one sheet (one-door.js, window.LowiOneDoor). No start screen, no separate sign-in page,
   no store page, no automatic Add to Home Screen. A visitor is inside the app with one small pill. */
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const r2 = () => { const h = read('index.html'); const a = h.indexOf('/* ---------- start screen ----------'); const b = h.indexOf('R2.authBoot = function(){', a); assert.ok(a > 0 && b > a); return h.slice(a, h.indexOf('\n})();', b)); };

test('B: the app loads the one sheet, on its own line right after the person page it serves', () => {
    const h = read('index.html');
    assert.match(h, /<script src="profile-page\.js\?v=[\d-]+"><\/script>\n<link rel="stylesheet" href="one-door\.css\?v=[\d-]+"><script src="one-door\.js\?v=[\d-]+"><\/script>\n/);
    assert.equal(h.split('one-door.js?v=').length, 2, 'loaded once');
});

test('B: R2.showGate, what every module calls for an account, opens the one sheet and nothing else', () => {
    const src = r2(), a = src.indexOf('function showGate(view, o){'), fn = src.slice(a, src.indexOf('\n}', a));
    assert.ok(a > 0);
    assert.match(fn, /const Dr = window\.LowiOneDoor; if \(!Dr \|\| !Dr\.open \|\| isAccount\(\)\) return null;/, 'never for someone signed in');
    assert.match(fn, /const why = o && o\.why \? o\.why : view === "signin" \? "signin" : fromStudio\(\) \? "studio" : "start";/);
    assert.match(fn, /return Dr\.open\(Object\.assign\(\{\}, o \|\| \{\}, \{why\}\)\);/);
    const code = strip(src);
    assert.ok(!/gateEl\s*=\s*document\.createElement/.test(code), 'the full-screen gate is never built');
    assert.ok(!/function formHTML\(mode\)|function startHTML\(\)\{\n  const back/.test(code), 'the start screen and the account pages are gone');
    for (const old of ['I already have an account', 'Create your account', '<h1>Welcome back', 'Skip the spike.', 'Three fields.']) assert.ok(!code.includes(old), old);
    assert.match(src, /R2\.showGate = showGate; R2\.hideGate = hideGate;/, 'the same name the modules already call');
});

test('B: the page is never hidden behind a sign-in gate at start; a visitor starts in the chat', () => {
    const h = read('index.html');
    assert.ok(!/classList\.add\(["']gate-boot["']\)/.test(strip(h)), 'gate-boot is never set');
    const a = h.indexOf('<script id="oldLink">'); assert.ok(a > 0);
    assert.match(h, /nobody signed in and not using the app as a guest = a visitor\. The chat is their first screen too/);
});

test('B: who is a visitor: no account and not a guest who is using the app', () => {
    const src = read('play-first.js');
    const want = new Function('return ' + /function want\(o\) \{ return [^}]+\}/.exec(src)[0])();
    assert.equal(want({ account: false, flag: null, guest: false }), true, 'someone new');
    assert.equal(want({ account: false, flag: '1', guest: true }), true, 'someone who came through the old store page');
    assert.equal(want({ account: false, flag: 'played', guest: true }), true);
    assert.equal(want({ account: false, flag: null, guest: true }), false, 'a guest who chose to try the app keeps it as it was');
    assert.equal(want({ account: false, flag: '0', guest: false }), false, 'switched off');
    assert.equal(want({ account: true, flag: '1', guest: false }), false, 'a member, never');
    assert.match(r2(), /function visitor\(\)\{ if \(isAccount\(\)\) return false; let f = ""; try \{ f = localStorage\.getItem\("lowi\.playfirst"\) \|\| ""; \} catch\(e\)\{\} return f !== "0" && \(f === "1" \|\| f === "played" \|\| !trying\(\)\); \}/, 'index.html has the same rule');
});

test('B: a visitor\'s tap on something that needs an account opens the sheet with its own line; the app\'s own clicks do not', () => {
    const src = read('play-first.js'), code = strip(src);
    assert.match(src, /if \(e\.isTrusted === false\) return;/, 'only a real tap asks');
    assert.match(src, /const Dr = W\.LowiOneDoor; if \(Dr && Dr\.open\) \{ if \(!Dr\.isOpen\(\)\) Dr\.open\(\{ why: typeof why === 'string' \? why : 'start' \}\); return true; \}/);
    assert.ok(!/LowiStorePage\.open\(/.test(code), 'no store page from here');
    /* changed 27 Dec 2026 (door-fit): no pill; a room's own account buttons (data-od-door) pass the guard and open the sheet themselves */
    assert.match(src, /#odSheet, \[data-od-door\]/, 'the page and a room\'s account buttons are never caught by the guard');
    for (const k of ['chat', 'studio', 'scan', 'cook', 'move', 'shop', 'profile', 'post', 'companion', 'heart', 'save', 'recipe', 'follow', 'signin', 'start', 'keep']) {
        assert.ok(D.WHY[k], k);
        for (const l of ['en', 'de', 'es']) assert.ok(D.whyText(k, 'Lena', l).length > 3);
    }
    assert.equal(D.whyText('chat', '', 'de'), 'Im Chat mitreden');
    assert.equal(D.whyText('no-such-key', '', 'en'), 'Join LOWiSPIKE');
});

test('B: the old doors are closed: the start screen, the store page, the banner', () => {
    const hs = read('herb-start.js');
    assert.match(hs, /const START_OFF=true;\nfunction want\(back\)\{if\(START_OFF\)return false;/, 'the "Eat smarter ..." start is never wanted');
    const sp = read('store-page.js');
    assert.match(sp, /if \(!\(o && o\.store\)\) \{ try \{ const Dr = W\.LowiOneDoor; if \(Dr && Dr\.open\) \{ Dr\.open\(\{ why: 'start' \}\); return null; \} \} catch \(e\) \{ \} return null; \}/, 'LowiStorePage.open() is the one sheet');
    const h = read('index.html');
    assert.match(h, /function a2hsHint\(\)\{ \{ const w = \$\("#lcA2hs"\); if \(w\) w\.remove\(\); return; \}/, 'the Add to Home Screen banner that came back every visit is off');
    const aa = read('account-ask.js');
    assert.match(aa, /const Dr = W\.LowiOneDoor; if \(Dr && Dr\.open && W\.LowiOneDoorHost\) \{ Dr\.open\(\{ why: 'keep', focus: false \}\); return true; \}/, 'the guest\'s "save your progress" question is the same sheet');
    assert.deepEqual(D.WHY.keep, ['Save your progress', 'Fortschritt sichern', 'Guarda tu progreso']);
});

test('B: one flow for new and returning people, through the app\'s own sign-in and sign-up', () => {
    const src = r2(), js = read('one-door.js');
    assert.match(src, /window\.LowiOneDoorHost = \{\n  signin: doSignin, signup: doSignup,/, 'no second way to an account');
    assert.match(src, /form\.__r2ok = true;/); assert.match(src, /form\.__r2err = e;/);
    assert.equal(D.kind({ message: 'Invalid login credentials' }), 'nomatch');
    assert.equal(D.kind({ message: 'User already registered' }), 'exists');
    assert.equal(D.kind({ code: 'email_exists', message: 'A user with this email address has already been registered' }), 'exists');
    assert.equal(D.kind(new Error('Failed to fetch')), 'offline', 'changed 30 Dec 2026: no internet has its own red box');
    assert.equal(D.kind({ message: 'Unable to validate email address: invalid format' }), 'badMail');
    assert.ok(!/signInWithPassword|signUp\(|updateUser\(|supabase\.co/.test(strip(js)), 'the sheet itself never talks to the auth server');
    assert.match(js, /const r = await W\.LowiPwReset\.send\(em\);/, 'Forgot password is the existing reset (pw-reset.js), asked on this page');
    assert.match(js, /setStep\(s, 'sent', \{ push: false \}\)/, 'and the answer is a page of its own, not a line that disappears');
    /* 30 Dec 2026: someone types the email of an account they have into "I'm new here": the typed password is tried first; when it does
       not fit they are on the log-in page with the email filled in, never a dead end */
    const ex = js.slice(js.indexOf("if (step === 'pw') {"), js.indexOf('} else after = () => bad(s, step'));
    assert.match(ex, /kind\(f\.__r2err\) === 'exists'/); assert.match(ex, /await h\.signin\(f\);/);
    assert.match(ex, /setStep\(s, 'login', \{ push: false, focus: false \}\); say\(s, t\('hasAcc', null, l\), \['forgot'\]\);/);
    for (const k of ['email', 'go', 'nameT', 'mailT', 'pwT', 'loginT', 'create', 'wrong', 'forgot', 'hasAcc', 'offline']) assert.equal(D.TX[k].length, 3, k);
});

test('B: Apple and Google show only when the server says they are on', () => {
    assert.deepEqual(D.providers({ external: { email: true, apple: false, google: false } }), []);
    assert.deepEqual(D.providers({ external: { email: true, apple: true, google: true } }), ['apple', 'google']);
    assert.deepEqual(D.providers({ external: { google: true, apple: 'yes' } }), ['google'], 'only a real true counts');
    assert.deepEqual(D.providers(null), []); assert.deepEqual(D.providers({}), []); assert.deepEqual(D.providers({ external: 'x' }), []);
    const src = r2();
    assert.match(src, /settings: async \(\) => \{ const c = window\.LOWI_CFG; if \(!c \|\| !c\.url \|\| !c\.key\) throw new Error\("nocfg"\); const r = await fetch\(c\.url \+ "\/auth\/v1\/settings", \{headers:\{apikey:c\.key\}\}\);/, 'the server\'s public answer, with the publishable key');
    assert.deepEqual(D.TX.apple, ['Continue with Apple', 'Mit Apple fortfahren', 'Continuar con Apple']);
    assert.deepEqual(D.TX.google, ['Continue with Google', 'Mit Google fortfahren', 'Continuar con Google']);
});

test('B: the sheet opens by itself only for someone who came for it', () => {
    const src = r2(), a = src.indexOf('function doorBoot(){'), fn = src.slice(a, src.indexOf('\n}\n', a));
    assert.ok(a > 0);
    /* changed 27 Dec 2026 (door-fit): mountPill / unmountPill became visitor(true / false): only the mark on the page, no button */
    assert.match(fn, /if \(isAccount\(\)\) \{ Dr\.visitor\(false\);/, 'a member: no mark, no sheet');
    assert.match(fn, /if \(!visitor\(\)\) return;/, 'a guest using the app: nothing');
    assert.match(fn, /Dr\.visitor\(true\);/);
    const autos = fn.match(/auto = \{/g) || [];
    /* changed 30 Dec 2026: and someone who came out of TikTok's or Instagram's own browser (#join) */
    assert.equal(autos.length, 5, 'a wish from a person\'s page, out of an app\'s browser, the Studio, the Home Screen app, a phone that had an account');
    assert.match(fn, /localStorage\.getItem\(GATE\) === "done" && !sessionStorage\.getItem\("lowi\.door\.auto"\)/, 'and that last one once per visit');
    assert.match(src, /R2\.authBoot = function\(\)\{\n  hookProfile\(\);\n  doorBoot\(\);/);
});

test('B: install is offered by itself once, after the account, never before', () => {
    /* changed 30 Dec 2026: the Home Screen is the last page of the same flow (one-door.js after), and once after signing in on a new phone */
    const src = r2(), h = read('index.html'), js = read('one-door.js');
    assert.match(src, /R2\.installOnce = function\(\)\{ try \{ return !!\(isAccount\(\) && window\.LowiOneDoor\.install\(true\)\); \} catch\(e\)\{ return false; \} \};/);
    assert.match(js, /ASKED = 'lowi\.install\.asked'/);
    assert.match(js, /if \(canHome\(\) && signed\(\) && !wasAsked\(\) && !s\.homeSeen\) \{ s\.homeSeen = true; setAsked\(\); setStep\(s, 'home', \{ push: false \}\); return; \}/, 'only with an account, only once per phone');
    assert.match(js, /if \(!host\(\) \|\| standalone\(\) \|\| !phone\(\) \|\| \(once && \(wasAsked\(\) \|\| env\(\)\.inapp\)\)\) return false;/, 'never in the installed app, never on a computer');
    const calls = (strip(h).match(/R2\.installOnce\(\)/g) || []).length;
    assert.equal(calls, 1, 'in the app: only after a sign-in');
    const pf = read('play-first.js'), a = pf.indexOf("W.addEventListener('lowi:setup-done'");
    assert.match(pf.slice(a, a + 500), /if \(!account\(\)\) return;[\s\S]*installOnce\(\)/, 'after setup only with an account');
    assert.ok(!/afterSignup/.test(strip(h) + strip(read('account-ask.js'))), 'nothing else asks');
    const u = read('u/index.html');
    assert.ok(!/a2hs|beforeinstallprompt|Home Screen/i.test(u), 'nothing about installing on a person\'s page');
});

/* rewritten 27 Dec 2026 (door-fit; Emmanuel: "this weird button ... just doesn't fit in my app"). Before: 'B: the pill: small, top
   right, never over a control, gone when the sheet is up' pinned #odPill's place and the room every bar made for it. The pill is
   gone; tests/door-fit-20261227.test.cjs holds what stands in its place. */
test('B: there is no pill: nothing floats over the app, no bar makes room for one', () => {
    const css = read('one-door.css'), js = read('one-door.js');
    assert.doesNotMatch(css, /#odPill|\.od-pill|--od-pill-w/);
    assert.doesNotMatch(css, /\.rm-top|#rdWard3/, 'the Community row and the fourth tab\'s bar are no longer moved for a visitor');
    assert.doesNotMatch(js, /mountPill|unmountPill/);
    /* changed 30 Dec 2026: the two ways in stand in the box a person would type into (barHTML), not in a card of their own */
    assert.match(js, /handle, resume, pending, barHTML, visitor,/);
    assert.match(css, /\.od-sub b \{[^}]*overflow-wrap: anywhere;[^}]*\}/, 'a long email address stays on the page');
});

/* 20 Dec 2026 (lead): no pill on the companion Home. Rewritten 27 Dec 2026 (door-fit): no pill anywhere, and the entry that replaced
   it is drawn only inside the Community chat, never on Home. */
{
  const t2 = require('node:test'), a2 = require('node:assert'), f2 = require('node:fs'), p2 = require('node:path');
  /* changed 30 Dec 2026: Home has one bar and nothing else. For someone without an account that one bar IS the way in ("Join free" and
     "Log in" at the place where a member types); still no pill, no card and no button of its own on Home. */
  t2('one-door: on the companion Home the way in is the bar itself, nothing is added', () => {
    const root = p2.join(__dirname, '..'), css = f2.readFileSync(p2.join(root, 'one-door.css'), 'utf8');
    a2.doesNotMatch(css, /#odPill/);
    const js = f2.readFileSync(p2.join(root, 'one-door.js'), 'utf8');
    const users = f2.readdirSync(root).filter(f => /\.js$/.test(f) && f !== 'one-door.js' && /\.accountHTML\(|\.barHTML\(/.test(f2.readFileSync(p2.join(root, f), 'utf8')));
    a2.deepStrictEqual(users, [], 'nobody else draws the way in');
    a2.match(js, /const BARS = \[\['\.cm-compose'[^\]]*\], \['#rdDock \.rd-bar'[^\]]*\]\];/, 'the chat\'s box and the bar on Home, no third place');
    a2.match(css, /html\.od-visitor #rdDock#rdDock#rdDock \.rd-bar > :not\(\.od-bar\) \{ display: none !important; \}/, 'the two buttons take the place of the field');
  });
}
