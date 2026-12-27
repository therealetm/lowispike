/* door-fit · 27 Dec 2026. Emmanuel: "I've noticed that new people, when they open the app, there's this weird button that says, I
   think sign in or register or whatever, that just doesn't fit in my app. Don't just throw ugly stuff at the wall."
   The floating "Get started" pill is gone. The way to the account stands where a room's content would be: the Community chat
   says what the room is and holds one main button and one quiet line (one-door.js accountHTML, community-chat.js doorCard).
   Still ONE sheet and one flow. DECISIONS.md "the way to the account stands in the room". */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const D = require('../one-door.js');
const LANGS = ['en', 'de', 'es'];

test('there is no pill: no element, no style, no bar that makes room for one', () => {
    const js = code(read('one-door.js')), css = code(read('one-door.css'));
    assert.doesNotMatch(js, /odPill'\)\s*;\s*if \(!el\)|mountPill|unmountPill|od-pill|createElement\('button'\)/);
    assert.doesNotMatch(css, /#odPill|\.od-pill|--od-pill-w|position: fixed; z-index: 2147482000/);
    assert.doesNotMatch(css, /\.rm-top|\.rm-bar|#rdWard3|\.w3-bar/, 'the Community row and the fourth tab\'s bar sit where a member\'s do');
    for (const f of ['index.html', 'play-first.js', 'store-page.js', 'account-ask.js', 'profile-page.js', 'u/index.html', 'studio/paywall.js'])
        assert.doesNotMatch(code(read(f)), /mountPill|unmountPill|LowiOneDoor\.pill\(|#odPill/, f);
    assert.match(read('index.html'), /if \(isAccount\(\)\) \{ Dr\.visitor\(false\); setTimeout\(later, 1800\); return; \}/);
    assert.match(read('index.html'), /\n  Dr\.visitor\(true\);/);
    assert.match(read('index.html'), /try \{ window\.LowiOneDoor\.visitor\(true\); \} catch\(e\)\{\} showGate\("signin"\);/, 'an account that went away: the mark and the sheet');
});

test('the words are honest and short in three languages: nobody is told to "get started"', () => {
    assert.deepEqual(D.TX.make, ['Create free account', 'Kostenloses Konto anlegen', 'Crear cuenta gratis']);
    assert.deepEqual(D.TX.haveAcc, ['I have an account', 'Ich habe schon ein Konto', 'Ya tengo cuenta']);
    for (const k of ['pill', 'pillA', 'start']) assert.equal(D.TX[k], undefined, k);
    for (const k of Object.keys(D.TX)) for (const x of D.TX[k]) assert.doesNotMatch(x, /Get started|Loslegen|Empezar/, k);
    for (const x of D.TX.make) assert.ok(x.length <= 26, x);
    for (const x of D.TX.haveAcc) assert.ok(x.length <= 26, x);
    /* the line under the sheet's why says what you get */
    assert.deepEqual(D.TX.sub, ['Free. It keeps your things and you can talk to people.', 'Kostenlos. Es sichert deine Sachen, und du kannst mit anderen reden.', 'Gratis. Guarda tus cosas y puedes hablar con la gente.']);
});

test('accountHTML: one main button with the room\'s why, one quiet line for someone who has an account', () => {
    for (const l of LANGS) {
        const h = D.accountHTML({ why: 'chat' }, l), i = LANGS.indexOf(l);
        assert.match(h, /^<div class="od-entry" data-noi18n data-sfx="none">/);
        assert.equal((h.match(/<button type="button"/g) || []).length, 2, 'two real buttons');
        assert.ok(h.includes('<button type="button" class="od-entry-go" data-od-door="chat">' + D.TX.make[i] + '</button>'), l);
        assert.ok(h.includes('<button type="button" class="od-entry-have" data-od-door="signin">' + D.TX.haveAcc[i] + '</button>'), l);
        assert.ok(h.indexOf('od-entry-go') < h.indexOf('od-entry-have'), 'the main one first');
    }
    assert.match(D.accountHTML({ why: 'studio' }, 'en'), /data-od-door="studio"/);
    assert.match(D.accountHTML({ why: '"><img' }, 'en'), /class="od-entry-go" data-od-door="start"/, 'an unknown why is the plain one');
    assert.match(D.accountHTML(null, 'en'), /data-od-door="start"/);
});

/* one-door.js in a pretend page: enough of a document to mount the sheet */
function page(o) {
    o = o || {};
    const listeners = {}, body = [], cls = new Set();
    const mk = tag => {
        const el = { tagName: String(tag).toUpperCase(), attrs: {}, kids: [], className: '', innerHTML: '', id: '',
            classList: { add: c => { el.className += ' ' + c; }, remove() { }, toggle() { }, contains: () => false },
            setAttribute(k, v) { el.attrs[k] = String(v); }, getAttribute: k => (k in el.attrs ? el.attrs[k] : null),
            querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, appendChild(c) { el.kids.push(c); }, remove() { el.gone = true; }, offsetWidth: 0 };
        return el;
    };
    const D2 = { createElement: mk, getElementById: () => null, activeElement: null, currentScript: null,
        documentElement: { lang: o.lang || 'en', classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: c => cls.has(c) }, style: { setProperty() { }, removeProperty() { } } },
        body: { appendChild: c => body.push(c) },
        addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); }, dispatchEvent() { } };
    const W2 = { document: D2, location: { href: 'http://localhost/' }, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, addEventListener() { }, removeEventListener() { },
        requestAnimationFrame: f => f(), setTimeout: f => f(), CustomEvent: function () { }, URL, LowiOneDoorHost: o.host || null };
    W2.window = W2;
    vm.runInNewContext(read('one-door.js').replace("typeof window !== 'undefined' ? window : {}, typeof document !== 'undefined' ? document : {}", 'W2, D2'), { W2, D2, URL, Date, JSON, Promise, Object, String, Array, Math, isFinite, setTimeout: f => f(), module: undefined });
    const tap = attrs => { let stopped = false; const b = { disabled: false, getAttribute: k => (k in attrs ? attrs[k] : null) };
        for (const f of listeners.click || []) f({ target: { closest: s => (s === '[data-od-door]' && 'data-od-door' in attrs ? b : null) }, preventDefault() { stopped = true; } }); return stopped; };
    return { W2, D2, body, cls, tap };
}

test('a tap on a room\'s button opens the ONE sheet with that room\'s line; nothing else does', () => {
    const p = page();
    assert.equal(typeof p.W2.LowiOneDoor.accountHTML, 'function');
    assert.equal(typeof p.W2.LowiOneDoor.visitor, 'function');
    assert.equal(p.W2.LowiOneDoor.mountPill, undefined); assert.equal(p.W2.LowiOneDoor.pill, undefined);
    assert.equal(p.tap({}), false, 'a tap anywhere else is not ours');
    assert.equal(p.body.length, 0);
    assert.equal(p.tap({ 'data-od-door': 'chat' }), true);
    assert.equal(p.body.length, 2, 'the scrim and the sheet');
    const sheet = p.body[1];
    assert.equal(sheet.id, 'odSheet'); assert.equal(sheet.attrs.role, 'dialog');
    assert.match(sheet.innerHTML, /<h2 class="od-why" id="odWhy" data-why="Join the chat">Join the chat<\/h2>/);
    assert.ok(p.W2.LowiOneDoor.isOpen());
    /* the quiet line: the same sheet, with the line for someone who has an account */
    const q = page({ lang: 'de' });
    q.tap({ 'data-od-door': 'signin' });
    assert.match(q.body[1].innerHTML, /data-why="Anmelden oder registrieren"/);
    assert.match(q.body[1].innerHTML, /Dein Konto bringt alles zurück\./);
    /* a why nobody knows is the plain line, never a broken one */
    const r = page(); r.tap({ 'data-od-door': 'nope' });
    assert.match(r.body[1].innerHTML, /data-why="Join LOWiSPIKE"/);
});

test('with an account nothing is asked and the page carries no mark', () => {
    const p = page({ host: { signedIn: () => true } });
    assert.equal(p.tap({ 'data-od-door': 'chat' }), true);
    assert.equal(p.body.length, 0, 'a leftover button asks a member nothing');
    const v = page();
    v.W2.LowiOneDoor.visitor(true); assert.ok(v.cls.has('od-visitor'));
    assert.equal(v.body.length, 0, 'the mark draws nothing');
    v.W2.LowiOneDoor.visitor(false); assert.ok(!v.cls.has('od-visitor'));
});

test('the Chat for someone without an account: what the room is, the account right there, an honest box', () => {
    const js = read('community-chat.js'), css = read('community-chat.css');
    const row = k => { const m = js.match(new RegExp('\\n ' + k + ":\\[('(?:[^'\\\\]|\\\\.)*'),('(?:[^'\\\\]|\\\\.)*'),('(?:[^'\\\\]|\\\\.)*')\\],")); assert.ok(m, k); return m.slice(1).map(x => vm.runInNewContext(x)); };
    const title = row('doorTitle'), body = row('doorBody'), write = row('doorWrite');
    assert.deepEqual(title, ['People talk here', 'Hier reden Menschen', 'Aquí habla la gente']);
    for (const x of body) { assert.ok(x.length <= 90, x); assert.match(x, /free|kostenlos|gratis/i, 'it says it is free'); }
    for (const x of write) assert.ok(x.length <= 20, 'fits the box on a 320 px phone: ' + x);
    for (const x of title.concat(body, write)) assert.doesNotMatch(x, /—|–|Get started|Loslegen|once it loads/);
    /* the card: drawn from the source itself, with and without the sheet module */
    const src = js.match(/\nfunction doorCard\(cls\)\{[^\n]*\}\n/); assert.ok(src);
    const draw = (W, lang) => vm.runInNewContext(src[0] + ';doorCard', { W, tr: k => ({ doorTitle: title, doorBody: body })[k][lang] });
    const h = draw({ LowiOneDoor: { accountHTML: o => D.accountHTML(o, 'en') } }, 0)('cs-empty');
    assert.match(h, /^<div class="cs-empty cs-door"><span class="cs-lantern" aria-hidden="true">✧<\/span><b>People talk here<\/b><p>With a free account/);
    assert.match(h, /class="od-entry-go" data-od-door="chat">Create free account<\/button>/, 'the main button opens "Join the chat"');
    assert.match(h, /class="od-entry-have" data-od-door="signin">I have an account<\/button><\/div><\/div>$/);
    assert.match(draw({}, 1)('cg-empty'), /^<div class="cg-empty cs-door">.*<b>Hier reden Menschen<\/b><p>[^<]+<\/p><\/div>$/, 'without the sheet module: the words, no dead button');
    /* both empty places use it, and only while nobody is signed in */
    assert.match(js, /const emptyHTML=\(quietRoom\?!scope\?doorCard\('cg-empty'\):'<div class="cg-empty">/);
    assert.match(js, /const html=shown\.length\?rows\.join\(''\):!scope\?doorCard\('cs-empty'\):'<div class="cs-empty">/);
    assert.match(js, /inp\.placeholder=!scope\?tr\('doorWrite'\):selN\?/);
    assert.match(js, /inp\.setAttribute\('data-door',scope\?'':'1'\);/);
    assert.match(css, /textarea#cmInput\[data-door="1"\]::placeholder\{white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/, 'the words never break into a second, cut line');
    assert.match(css, /@media\(max-width:359px\)\{[^\n]*textarea#cmInput\[data-door="1"\]\[data-door="1"\]\{padding-left:8px!important;padding-right:8px!important\}[^\n]*textarea#cmInput\[data-door="1"\]::placeholder\{font-size:13px!important\}\}/);
    assert.match(css, /#cmPaneChat \.cs-status\[data-state=auth\]\{display:none\}/, 'no grey "Sign in to join" line beside the card');
    assert.match(js, /waiting:\['The conversation appears here once it loads\.'/, 'a member who is waiting still reads that');
});

test('the buttons are the app\'s own shapes: 48 and 44 px, a focus ring, no motion when asked', () => {
    const css = code(read('one-door.css'));
    assert.match(css, /\.od-entry \.od-entry-go \{ min-height: 48px !important;[^}]*border-radius: 999px !important; color: #04222a !important; background: linear-gradient\(135deg, #5eead4, #2dd4bf\) !important;/, 'the sheet\'s own main button');
    assert.match(css, /\.od-entry \.od-entry-have \{ min-height: 44px !important;[^}]*background: none !important;/);
    assert.match(css, /\.od-entry \.od-entry-go:focus-visible, \.od-entry \.od-entry-have:focus-visible \{ outline: 2px solid #fff; outline-offset: 2px; \}/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.od-entry \.od-entry-go \{ transition: none; \}/);
    assert.doesNotMatch(css, /\.od-entry[^{]*\{[^}]*position: (fixed|absolute)/, 'nothing floats');
});

test('the guard lets the buttons through, and a tab is not "Join the chat"', () => {
    const pf = read('play-first.js');
    assert.match(pf, /if \(t\.closest\('#jtBubble'\) \|\| t\.closest\('#odSheet, \.od-scrim, \[data-od-door\]'\)\) return;/);
    assert.match(pf, /if \(t\.closest\('\.rm-tab'\) && !t\.closest\('\.rm-tab\[data-rm="chat"\]'\)\) return 'start';[^\n]*\n\s*if \(t\.closest\('#tab-foryou'\)\) return 'chat';/);
    assert.doesNotMatch(code(pf), /odPill/);
});

test('the Community strip is a plain box: it no longer cuts the corners of the top bar', () => {
    const css = code(read('sun-meter.css'));
    assert.match(css, /\.ls-track \{[^}]*border-radius: 99px;[^}]*overflow: hidden; \}/, 'the sun bar keeps its look');
    assert.match(css, /#cmTrack\.ls-track \{ border-radius: 0; background: none; \}/);
    assert.ok(css.indexOf('#cmTrack.ls-track') > css.indexOf('.ls-track {'), 'after the rule it undoes');
    assert.match(read('index.html'), /<div class="ls-track" id="cmTrack"/, 'the strip the clash landed on');
});

test('the docs say what a new person sees now', () => {
    const ob = read('ONBOARDING.md'), dec = read('DECISIONS.md'), map = read('SCREEN_MAP.md');
    assert.match(ob, /there is no "Get started" pill/);
    assert.match(ob, /\*\*Create free account\*\* \(Kostenloses Konto anlegen \/ Crear cuenta gratis\)/);
    assert.doesNotMatch(ob, /with the pill \*\*Get started\*\*|one small pill top right, \*\*Get started\*\*/);
    assert.match(dec, /## 27 Dec 2026 \(night\): the way to the account stands in the room/);
    assert.match(map, /\*\*The way to the account for someone without one\*\* \(27 Dec 2026, door-fit/);
    for (const f of ['one-door.js', 'one-door.css', 'community-chat.css', 'sun-meter.css', 'tests/door-fit-20261227.test.cjs', 'DECISIONS.md', 'TESTING.md'])
        assert.doesNotMatch(read(f), /\n\n$/, f + ' does not end with a blank line');
});
