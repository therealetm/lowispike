/* door-fit · 27 Dec 2026. Emmanuel: "I've noticed that new people, when they open the app, there's this weird button that says, I
   think sign in or register or whatever, that just doesn't fit in my app. Don't just throw ugly stuff at the wall."
   The floating "Get started" pill is gone. The way to the account stands where a room's content would be: the Community chat
   says what the room is and holds one main button and one quiet line (one-door.js accountHTML, community-chat.js doorCard).
   Still ONE sheet and one flow. DECISIONS.md "the way to the account stands in the room".
   Changed 30 Dec 2026 (Emmanuel: "check that someone who's 80 or someone who's 8 can actually go through ... one continuous thing
   that is fast and efficient and simplistic"): the two ways in stand where a member types, in the chat's box and in the bar on Home
   (one-door.js barHTML); the card in the chat only says what the room is. DECISIONS.md "one page to get in". */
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
    assert.doesNotMatch(js, /odPill|mountPill|unmountPill|od-pill|createElement\('button'\)/);
    assert.doesNotMatch(css, /#odPill|\.od-pill|--od-pill-w|position: fixed; z-index: 2147482000/);
    assert.doesNotMatch(css, /\.rm-top|\.rm-bar|#rdWard3|\.w3-bar/, 'the Community row and the fourth tab\'s bar sit where a member\'s do');
    for (const f of ['index.html', 'play-first.js', 'store-page.js', 'account-ask.js', 'profile-page.js', 'u/index.html', 'studio/paywall.js'])
        assert.doesNotMatch(code(read(f)), /mountPill|unmountPill|LowiOneDoor\.pill\(|#odPill/, f);
    assert.match(read('index.html'), /if \(isAccount\(\)\) \{ Dr\.visitor\(false\); setTimeout\(later, 1800\); return; \}/);
    assert.match(read('index.html'), /\n  Dr\.visitor\(true\);/);
    assert.match(read('index.html'), /try \{ window\.LowiOneDoor\.visitor\(true\); \} catch\(e\)\{\} showGate\("signin", \{way:"have"\}\);/, 'an account that went away: the mark and the log-in page');
});

test('the words are honest and short in three languages: nobody is told to "get started"', () => {
    /* changed 30 Dec 2026: two words each, they stand side by side in the bar */
    assert.deepEqual(D.TX.join, ['Join free', 'Kostenlos mitmachen', 'Únete gratis']);
    assert.deepEqual(D.TX.login, ['Log in', 'Anmelden', 'Entrar']);
    for (const k of ['pill', 'pillA', 'start', 'haveAcc']) assert.equal(D.TX[k], undefined, k);
    for (const k of Object.keys(D.TX)) for (const x of D.TX[k]) assert.doesNotMatch(x, /Get started|Loslegen|Empezar/, k);
    for (const x of D.TX.join) assert.ok(x.length <= 20, x);
    for (const x of D.TX.login) assert.ok(x.length <= 10, x);
    /* the line under the sheet's why says what you get */
    assert.deepEqual(D.TX.sub, ['Free. It keeps your things and you can talk to people.', 'Kostenlos. Es sichert deine Sachen, und du kannst mit anderen reden.', 'Gratis. Guarda tus cosas y puedes hablar con la gente.']);
});

test('barHTML: two buttons where a member types, the free account first, Log in goes straight to the log-in page', () => {
    for (const l of LANGS) {
        const h = D.barHTML({ why: 'chat' }, l), i = LANGS.indexOf(l);
        assert.match(h, /^<div class="od-bar"[^>]*data-noi18n/);
        assert.equal((h.match(/<button type="button"/g) || []).length, 2, 'two real buttons');
        assert.match(h, new RegExp('class="od-bar-go"[^>]*data-od-door="chat"[^>]*data-od-way="new"[^>]*>' + D.TX.join[i] + '</button>'), l);
        assert.match(h, new RegExp('class="od-bar-in"[^>]*data-od-door="signin"[^>]*data-od-way="have"[^>]*>' + D.TX.login[i] + '</button>'), l);
        assert.ok(h.indexOf('od-bar-go') < h.indexOf('od-bar-in'), 'the main one first');
    }
    assert.match(D.barHTML({ why: 'studio' }, 'en'), /data-od-door="studio"/);
    assert.match(D.barHTML({ why: '"><img' }, 'en'), /class="od-bar-go"[^>]*data-od-door="start"/, 'an unknown why is the plain one');
    assert.match(D.barHTML(null, 'en'), /data-od-door="start"/);
});

/* one-door.js in a pretend page: enough of a document to mount the sheet */
function page(o) {
    o = o || {};
    const listeners = {}, body = [], cls = new Set();
    const stub = () => { const seen = {}, f = mk('form'); f.name = mk('input'); f.email = mk('input'); f.password = mk('input'); [f.name, f.email, f.password].forEach(i => { i.value = ''; });
        return q => (/form\.od-form/.test(q) ? f : (seen[q] = seen[q] || mk('div'))); };
    const mk = tag => {
        const el = { tagName: String(tag).toUpperCase(), attrs: {}, kids: [], className: '', innerHTML: '', id: '',
            classList: { add: c => { el.className += ' ' + c; }, remove() { }, toggle() { }, contains: () => false },
            setAttribute(k, v) { el.attrs[k] = String(v); }, getAttribute: k => (k in el.attrs ? el.attrs[k] : null),
            querySelector: s => (el.find ? el.find(s) : null), querySelectorAll: () => [], addEventListener() { }, appendChild(c) { el.kids.push(c); }, remove() { el.gone = true; }, offsetWidth: 0,
            closest: () => ({ querySelector: () => mk('span') }), focus() { }, contains: () => false, insertAdjacentHTML(w, h) { el.innerHTML += h; }, style: { setProperty() { } } };
        if (tag === 'div' && !o.flat) el.find = s => { el.find = stub(); return el.find(s); };
        return el;
    };
    const D2 = { createElement: mk, getElementById: () => null, querySelector: s => (o.bars && o.bars[s]) || null, activeElement: null, currentScript: null,
        documentElement: { lang: o.lang || 'en', classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: c => cls.has(c) }, style: { setProperty() { }, removeProperty() { } } },
        body: { appendChild: c => body.push(c) },
        addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); }, dispatchEvent() { } };
    const W2 = { document: D2, location: { href: 'http://localhost/' }, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, addEventListener() { }, removeEventListener() { },
        requestAnimationFrame: f => f(), setTimeout: f => f(), CustomEvent: function () { }, URL, innerHeight: 844, navigator: { userAgent: 'iPhone' }, LowiOneDoorHost: o.host || null };
    W2.window = W2;
    vm.runInNewContext(read('one-door.js').replace("typeof window !== 'undefined' ? window : {}, typeof document !== 'undefined' ? document : {}", 'W2, D2'), { W2, D2, URL, Date, JSON, Promise, Object, String, Array, Math, isFinite, setTimeout: f => f(), setInterval: () => 1, clearInterval() { }, navigator: { userAgent: 'iPhone' }, module: undefined });
    const tap = attrs => { let stopped = false; const b = { disabled: false, getAttribute: k => (k in attrs ? attrs[k] : null) };
        for (const f of listeners.click || []) f({ target: { closest: s => (s === '[data-od-door]' && 'data-od-door' in attrs ? b : null) }, preventDefault() { stopped = true; }, stopPropagation() { } }); return stopped; };
    return { W2, D2, body, cls, tap };
}

test('a tap on a room\'s button opens the ONE page: the choice is made already, so the first question stands there at once', () => {
    const p = page();
    assert.equal(typeof p.W2.LowiOneDoor.barHTML, 'function');
    assert.equal(typeof p.W2.LowiOneDoor.visitor, 'function');
    assert.equal(p.W2.LowiOneDoor.mountPill, undefined); assert.equal(p.W2.LowiOneDoor.pill, undefined);
    assert.equal(p.tap({}), false, 'a tap anywhere else is not ours');
    assert.equal(p.body.length, 0);
    assert.equal(p.tap({ 'data-od-door': 'chat' }), true);
    assert.equal(p.body.length, 1, 'one page, no scrim over a half-seen app');
    const sheet = p.body[0];
    assert.equal(sheet.id, 'odSheet'); assert.equal(sheet.attrs.role, 'dialog'); assert.equal(sheet.attrs['data-step'], 'start');
    assert.equal(sheet.querySelector('#odWhy').textContent, 'Join the chat');
    assert.ok(p.W2.LowiOneDoor.isOpen());
    /* the two buttons of the bar: inside the app they skip the choice */
    const host = { signedIn: () => false, online: () => true, name: () => '', settings: () => Promise.resolve({}) };
    const q = page({ lang: 'de', host });
    q.tap({ 'data-od-door': 'signin', 'data-od-way': 'have' });
    assert.equal(q.W2.LowiOneDoor.step(), 'login'); assert.equal(q.body[0].querySelector('#odWhy').textContent, 'Willkommen zurück');
    assert.equal(q.body[0].querySelector('#odSub').innerHTML, 'Dein Konto bringt alles zurück.');
    const n = page({ lang: 'es', host }); n.tap({ 'data-od-door': 'chat', 'data-od-way': 'new' });
    assert.equal(n.W2.LowiOneDoor.step(), 'name'); assert.equal(n.body[0].querySelector('#odWhy').textContent, '¿Cómo te llamas?');
    /* a why nobody knows is the plain line, never a broken one */
    const r = page(); r.tap({ 'data-od-door': 'nope' });
    assert.equal(r.body[0].querySelector('#odWhy').textContent, 'Join LOWiSPIKE');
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
    const h = draw({}, 0)('cs-empty');
    /* changed 30 Dec 2026: the card says it, the two buttons stand in the box below (one-door.js bars()); not two pairs of buttons */
    assert.match(h, /^<div class="cs-empty cs-door"><span class="cs-lantern" aria-hidden="true">✧<\/span><b>People talk here<\/b><p>With a free account/);
    assert.doesNotMatch(h, /<button/);
    assert.match(draw({}, 1)('cg-empty'), /^<div class="cg-empty cs-door">.*<b>Hier reden Menschen<\/b><p>[^<]+<\/p><\/div>$/, 'without the sheet module: the words, no dead button');
    /* both empty places use it, and only while nobody is signed in */
    assert.match(js, /const emptyHTML=\(quietRoom\?!scope\|\|D\.documentElement\.classList\.contains\('od-visitor'\)\?doorCard\('cg-empty'\):'<div class="cg-empty">/);
    assert.match(js, /const html=shown\.length\?rows\.join\(''\):\(!scope\|\|D\.documentElement\.classList\.contains\('od-visitor'\)\)\?doorCard\('cs-empty'\):'<div class="cs-empty">/);
    assert.match(js, /inp\.placeholder=!scope\?tr\('doorWrite'\):selN\?/);
    assert.match(js, /inp\.setAttribute\('data-door',scope\?'':'1'\);/);
    assert.match(css, /textarea#cmInput\[data-door="1"\]::placeholder\{white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/, 'the words never break into a second, cut line');
    assert.match(css, /@media\(max-width:359px\)\{[^\n]*textarea#cmInput\[data-door="1"\]\[data-door="1"\]\{padding-left:8px!important;padding-right:8px!important\}[^\n]*textarea#cmInput\[data-door="1"\]::placeholder\{font-size:13px!important\}\}/);
    assert.match(css, /#cmPaneChat \.cs-status\[data-state=auth\]\{display:none\}/, 'no grey "Sign in to join" line beside the card');
    assert.match(js, /waiting:\['The conversation appears here once it loads\.'/, 'a member who is waiting still reads that');
});

test('the buttons are the app\'s own shapes: at least 48 px, rounded like its fields, a focus ring, no motion', () => {
    const css = code(read('one-door.css'));
    assert.match(css, /\.od-bar button \{[^}]*min-height: 48px !important;[^}]*border-radius: 18px !important;/);
    assert.match(css, /\.od-bar \.od-bar-go \{[^}]*linear-gradient\(135deg, #5eead4, #2dd4bf\) !important;[^}]*color: #04222a !important;/, 'the page\'s own main button');
    assert.match(css, /\.od-bar button:focus-visible \{ outline: 3px solid #fff; outline-offset: 2px; \}/);
    assert.doesNotMatch(css, /\.od-entry|transition/, 'the old entry card is gone, and nothing moves');
    assert.doesNotMatch(css, /\.od-bar[^{]*\{[^}]*position: (fixed|absolute)/, 'nothing floats');
    /* the other things in the box step aside, so nothing covers the two buttons */
    assert.match(css, /html\.od-visitor[^{]*\.cm-compose[^{]*> :not\(\.od-bar\)[^{]*\{ display: none !important; \}/);
});

test('the guard lets the buttons through, and a tab is not "Join the chat"', () => {
    const pf = read('play-first.js');
    assert.match(pf, /if \(t\.closest\('#jtBubble'\) \|\| t\.closest\('#odSheet, \[data-od-door\]'\)\) return;/);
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
    /* changed 30 Dec 2026: the two buttons are "Join free" and "Log in" */
    assert.match(ob, /\*\*Join free\*\* \(Kostenlos mitmachen \/ Únete gratis\) and \*\*Log in\*\* \(Anmelden \/ Entrar\)/);
    assert.match(dec, /## 30 Dec 2026 \(night\): one page to get in/);
    assert.doesNotMatch(ob, /with the pill \*\*Get started\*\*|one small pill top right, \*\*Get started\*\*/);
    assert.match(dec, /## 27 Dec 2026 \(night\): the way to the account stands in the room/);
    assert.match(map, /\*\*The way to the account for someone without one\*\* \(27 Dec 2026, door-fit/);
    for (const f of ['one-door.js', 'one-door.css', 'community-chat.css', 'sun-meter.css', 'tests/door-fit-20261227.test.cjs', 'DECISIONS.md', 'TESTING.md'])
        assert.doesNotMatch(read(f), /\n\n$/, f + ' does not end with a blank line');
});
