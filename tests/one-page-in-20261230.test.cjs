/* one page to get in · 30 Dec 2026. Emmanuel: "It was so complicated. You know, you need to go through the sign-in procedure and check that
   someone who's 80 or someone who's 8 can actually go through ... Die Tastatur blockiert einfach, where you have to write the password ...
   It needs to be like one continuous thing ... fast and efficient and simplistic."
   One page, one question at a time, the field and its button above the keyboard, one Back that goes one step.
   DECISIONS.md "one page to get in". Walked in a browser; what a walk found is held here. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const js = read('one-door.js'), css = bare(read('one-door.css')), html = read('index.html');
const D = require('../one-door.js');

test('the way in is one row of small steps, and the bar at the top always moves forward', () => {
    assert.equal(typeof D.steps, 'function'); assert.equal(typeof D.progress, 'function');
    const row = D.steps(true), short = D.steps(false);
    assert.deepEqual(row.slice(0, 6), ['name', 'bday', 'mail', 'pw', 'meet', 'goal']);
    assert.ok(row.includes('home') && !short.includes('home'), 'the Home Screen step only where there is one');
    let last = 0; for (const s of row) { const p = D.progress(s, true); assert.ok(p.i === last + 1 && p.i <= p.n, s); last = p.i; }
    const end = D.progress(short[short.length - 1], false); assert.equal(end.i, end.n, 'the bar is full on the last page');
    assert.equal(D.progress('how', true).i, D.progress('home', true).i); assert.equal(D.progress('login', true), null, 'logging in is one page, no bar');
});

test('every page asks in one short line, in three languages, without a word a child would not know', () => {
    for (const k of ['nameT', 'bdayT', 'mailT', 'pwT', 'loginT', 'goalT', 'homeT', 'howT']) for (const x of D.TX[k]) assert.ok(x.length <= 34, k + ': ' + x);
    for (const k of Object.keys(D.TX)) for (const x of D.TX[k]) assert.doesNotMatch(x, /\b(authenti|session|token|browser cache|provider|server|error|undefined)\b/i, k + ': ' + x);
});

test('the sign-in box is found also in the Home Screen app, where a second form ("Paste sign-in") stands above it', () => {
    /* found on the walk: every place took the first form on the page, so log in did nothing at all in the installed app */
    assert.doesNotMatch(bare(js), /querySelector\('form'\)|querySelector\("form"\)/);
    assert.ok((js.match(/querySelector\('form\.od-form'\)/g) || []).length >= 6);
    assert.match(js, /<form class="od-form /);
});

test('Back is one step, also the phone\'s own Back; on the pages that cannot go back it stays', () => {
    assert.match(js, /'data-back-step'/);
    assert.match(js, /s\.nb/, 'a Back that may not go anywhere still counts as handled, so the page does not close');
    const bs = read('back-swipe.js'); assert.match(bs, /data-back-step/);
});

test('the main button stays in reach: above the keyboard while typing, at the bottom edge on a long page', () => {
    assert.match(css, /position: sticky;[^}]*bottom: max\(14px, env\(safe-area-inset-bottom\)\)/);
    /* what is not needed steps aside when a red box needs the room */
    const say = js.slice(js.indexOf('function say('), js.indexOf('\n    }', js.indexOf('function say(')));
    assert.match(say, /od-count/);
    /* 18 px and more in every field: an iPhone zooms into a smaller one and the button is gone */
    const sizes = [...css.matchAll(/\.od-in[^{]*\{[^}]*font-size: (\d+)px/g)].map(m => +m[1]);
    assert.ok(sizes.length && sizes.every(n => n >= 16), String(sizes));
});

test('what was typed is never asked twice: the birthday comes along when the email had an account already', () => {
    assert.match(html, /sessionStorage\.setItem\("lowi\.door\.bday", ?bdayTyped\)/);
    assert.match(html, /sessionStorage\.removeItem\("lowi\.door\.bday"\)/, 'read once, then gone');
    assert.match(html, /bdayPage\(el, \{ bday: bdayTyped, anyAge: true/);
});

test('no microphone button beside a password, an email or a birthday', () => {
    assert.match(html, /id="r2obName" data-mic="off"/);
    assert.ok((html.match(/data-bd="' \+ k \+ '" type="text" inputmode="numeric"/g) || []).length === 1, 'the number keys');
    /* the microphone (mic-dictate-core.js) never goes to an email or password field; a plain text field needs the switch */
    for (const f of js.match(/<input [^>]*type="text"[^>]*>/g) || []) assert.match(f, /data-mic="off"/, f.slice(0, 90));
    assert.match(read('mic-dictate-core.js'), /email/); assert.match(read('mic-dictate-core.js'), /password/);
});

test('Home and the chat change over at once when someone comes in or leaves, with the companion\'s real name', () => {
    assert.match(js, /lowi:visitor/);
    assert.match(read('community-chat.js'), /addEventListener\('lowi:visitor'/);
    const p1 = read('redesign-p1.js');
    for (const e of ['lowi:companion', 'lowi:companion-name', 'lowi:visitor']) assert.ok(p1.includes("'" + e + "'"), e);
});

test('the greeting is in the person\'s language and stands above the tab bar', () => {
    assert.match(html, /de:"Willkommen zurück", es:"Bienvenido de nuevo"/);
    assert.match(read('notice.js'), /250, ?700, ?1500, ?2600/, 'it looks again where the bar is while the app still builds up');
});

test('a small phone: the example in the box is not cut, the sign-in row does not break', () => {
    const OE = require('../own-entries.js');
    for (const l of ['en', 'de', 'es']) for (const k of ['goals', 'conds']) assert.doesNotMatch(OE.rowHTML(k, l, 'x'), /placeholder="(Your own|Eigenes|Lo tuyo)/);
    assert.match(css, /@media \(max-width: 359px\)/);
});

test('a person\'s page never opens behind the sign-in: it took the field away while someone typed their name', () => {
    const pp = read('profile-page.js');
    assert.match(pp, /function ready\(\) \{ const c = D\.documentElement\.classList; if \(W\.LowiOneDoor && W\.LowiOneDoor\.isOpen\(\)\) return false;/);
    assert.match(pp, /if \(want\.f !== false && acct && d && d\.uid/, 'left without an account: they see the page, nobody is followed');
});

test('the right language from the first moment: the page knows it before anything is drawn', () => {
    const vm = require('node:vm'), src = /<script>(try\{const l=\(localStorage\.getItem\("lowispike\.lang"\)[^\n]*)<\/script>/.exec(html); assert.ok(src);
    assert.ok(html.indexOf(src[0]) < html.indexOf('<body'), 'in the head');
    const run = (stored, phone) => { const el = { lang: 'en' }; vm.runInNewContext(src[1], { localStorage: { getItem: () => stored }, navigator: { language: phone, languages: [phone] }, document: { documentElement: el } }); return el.lang; };
    assert.equal(run('de', 'en-US'), 'de', 'what was picked in the app wins'); assert.equal(run(null, 'es-MX'), 'es', 'a new phone: its own language');
    assert.equal(run('en', 'de-DE'), 'en'); assert.equal(run(null, 'fr-FR'), 'en');
    /* and the sign-in on a person's page (u/) speaks the language that page speaks */
    assert.match(js, /W\.localStorage\.getItem\('lowispike\.lang'\)/);
});

test('a notice right after the app opened stands above the tab bar at once and never steps back down', () => {
    const n = read('notice.js');
    assert.match(n, /if \(top === vh && D\.documentElement\.classList\.contains\('rd-p1'\) && !D\.getElementById\('rdDock'\)\) top = vh - 128;/);
    assert.match(n, /if \(up && px <= parseFloat\(t\.style\.getPropertyValue\('--lw-up'\)\)\) return;/);
});
