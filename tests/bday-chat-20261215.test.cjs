'use strict';
/* 15 Dec 2026 (the owner: "update how the experience of the app is when it's someone's birthday. It should look more impressive,
   especially in the chat. It needs to be somehow highlighted somewhere at the top that it's someone's birthday, even if they
   haven't sent in anything in the chat room yet, with the star sign ... their companion ... only on the most recent picture ...
   if she posts a new picture, the companion leaves that picture and then goes to the newest picture").
   Pins chat-birthday.js: who has their birthday today (only the shared day and month of others, the own profile for yourself,
   never a year), the row at the top of the room, the companion on the newest picture only (one creature, she moves, no timers
   left behind), the cake by the name, and the wiring into community-chat.js, People, index.html and sw.js. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const B = require('../chat-birthday.js');
const PS = require('../profile-share-core.js');
const F = require('../festive-core.js');

const DAY = '2026-12-15';
const ME = 'me000000-0000-4000-8000-000000000000', A = 'aaaaaaaa-0000-4000-8000-000000000001', T = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003';
const people = () => [
    { uid: J, n: 'Juno', bday: '0004-08-21' },
    { uid: T, n: 'Tobin', bday: '0004-12-15' },
    { uid: A, n: 'Mira', bday: '0004-12-15' }
];
const ask = (o) => B.todays(Object.assign({ people: people(), own: { n: 'Fixture', bday: '1990-03-01' }, scope: ME, ps: PS, now: DAY }, o || {}));

test('birthdays today: the people whose shared day is today, by name, also when they never wrote', () => {
    const l = ask();
    assert.deepStrictEqual(l.map(b => b.n), ['Mira', 'Tobin']);
    assert.ok(l.every(b => b.sign === 'Sagittarius' && b.me === false));
});

test('your own birthday comes from your own profile and stands first', () => {
    const l = ask({ own: { n: 'Fixture', bday: '1990-12-15' } });
    assert.deepStrictEqual(l.map(b => b.uid), [ME, A, T]);
    assert.strictEqual(l[0].me, true);
    assert.strictEqual(l[0].sign, 'Sagittarius');
    /* a people row of yourself never makes a second card */
    assert.strictEqual(ask({ own: { n: 'Fixture', bday: '1990-12-15' }, people: people().concat({ uid: ME, n: 'Fixture', bday: '0004-12-15' }) }).filter(b => b.uid === ME).length, 1);
});

test('an ordinary day: nobody, nothing festive', () => {
    assert.deepStrictEqual(ask({ now: '2026-12-16' }), []);
    assert.strictEqual(B.topHTML([], { ps: PS }), '');
});

test('only the shared public form counts for others: a full date with a real year, junk or nothing never shows', () => {
    const l = ask({ people: [{ uid: A, n: 'Mira', bday: '1988-12-15' }, { uid: T, n: 'Tobin', bday: '15.12.' }, { uid: J, n: 'Juno', bday: '' }, { uid: 'dddd', n: 'Sol' }] });
    assert.deepStrictEqual(l, []);
});

test('bots, test accounts, people you blocked and nameless rows are left out', () => {
    const l = ask({ people: [{ uid: A, n: 'Mira', bday: '0004-12-15', bot: true }, { uid: T, n: 'Tobin', bday: '0004-12-15', test: true }, { uid: J, n: 'Juno', bday: '0004-12-15' }, { uid: 'eeee', n: ' ', bday: '0004-12-15' }, { uid: 'ffff', n: 'Sol', bday: '0004-12-15' }], skip: u => u === J });
    assert.deepStrictEqual(l.map(b => b.n), ['Sol']);
});

test('29 February counts on 28 February in a year without one (the shared rules decide the day)', () => {
    const row = [{ uid: A, n: 'Mira', bday: '0004-02-29' }];
    assert.strictEqual(ask({ people: row, now: '2027-02-28' }).length, 1);
    assert.strictEqual(ask({ people: row, now: '2028-02-28' }).length, 0);
    assert.strictEqual(ask({ people: row, now: '2028-02-29' }).length, 1);
    assert.strictEqual(F.isBirthday({ m: 12, d: 15 }, DAY), true);
});

test('the newest picture of each birthday person, by time; text and other people do not count', () => {
    const pic = m => /^pic/.test(m.t);
    const ms = [
        { id: 'a1', uid: A, t: 'pic old', ts: 100 }, { id: 'j1', uid: J, t: 'pic', ts: 150 }, { id: 'a2', uid: A, t: 'pic new', ts: 300 },
        { id: 'a3', uid: A, t: 'thanks', ts: 400 }, { id: 't1', uid: T, t: 'hello', ts: 500 }
    ];
    const m = B.newestPhotos(ms, [A, T], pic);
    assert.strictEqual(m.get(A), 'a2');
    assert.strictEqual(m.has(T), false);
    assert.strictEqual(m.has(J), false);
    /* a newer picture arrives: it is that one */
    assert.strictEqual(B.newestPhotos(ms.concat({ id: 'a4', uid: A, t: 'pic newest', ts: 600 }), [A], pic).get(A), 'a4');
    /* the order of the list does not matter, the time does */
    assert.strictEqual(B.newestPhotos(ms.slice().reverse(), [A], pic).get(A), 'a2');
});

test('the row at the top: one card per person that opens their profile card, with the sign as a sky, in three languages', () => {
    const list = ask({ own: { n: 'Fixture', bday: '1990-12-15' } });
    for (const [l, word, sign] of [[0, 'Birthday today', 'Sagittarius'], [1, 'Heute Geburtstag', 'Schütze'], [2, 'Cumpleaños hoy', 'Sagitario']]) {
        const h = B.topHTML(list, { lang: l, ps: PS, face: (u, k) => '<i data-face="' + u + '" data-k="' + k + '"></i>' });
        assert.strictEqual((h.match(/class="cb-card"/g) || []).length, 3);
        assert.strictEqual((h.match(/data-chat="profile"/g) || []).length, 3);
        assert.ok(h.includes('data-uid="' + A + '" data-name="Mira"'));
        assert.ok(h.includes(word) && h.includes(sign), 'words in language ' + l);
        assert.ok(h.includes('data-n="3"'));
        assert.ok(h.includes('data-face="' + T + '"'), 'their companion is drawn');
        assert.ok(h.includes('<polyline class="cb-line"') && h.includes('cb-star'), 'constellation lines and stars');
        assert.ok(h.includes('♐'), 'the sign glyph');
        assert.ok(h.includes(B.palette('sagittarius')[0]), 'the sign colours');
        assert.ok(!/\b(19|20)\d\d\b/.test(h) && !h.includes('0004'), 'never a year');
    }
});

test('the row escapes names and gives a nameless own card a word', () => {
    const h = B.topHTML([{ uid: ME, n: '', sign: 'Leo', me: true }, { uid: A, n: '<b>Mi"ra</b>', sign: 'Leo', me: false }], { lang: 1, ps: PS });
    assert.ok(h.includes('<b>Du</b>'));
    assert.ok(!h.includes('<b>Mi"ra</b>') && h.includes('&lt;b&gt;Mi&quot;ra&lt;/b&gt;'));
});

test('every sign has its constellation and its two colours, the same as the rest of the app', () => {
    const Hc = require('../herb-tamagotchi-core.js').CONSTELLATIONS;
    for (const s of PS.SIGNS) {
        const k = s.toLowerCase();
        assert.deepStrictEqual(B.CONSTELLATIONS[k], Hc[s], s);
        const m = new RegExp(k + ':\\["(#[0-9a-f]{6})", "(#[0-9a-f]{6})"').exec(read('index.html'));
        assert.ok(m, 'LS_PAL ' + k);
        assert.deepStrictEqual(B.PAL[k], [m[1], m[2]]);
        const sky = B.skyHTML(s, 'x');
        assert.ok(sky.includes('<polyline') && sky.includes(B.PAL[k][0]));
    }
    assert.ok(B.skyHTML('', 'x').includes('<svg'), 'no sign: stars only, no error');
});

test('the cake by the name: a symbol with a spoken meaning, the same symbol and gold as People', () => {
    assert.strictEqual(B.MARK, '\u{1F382}');
    for (const [l, w] of [[0, 'Birthday today'], [1, 'Heute Geburtstag'], [2, 'Cumpleaños hoy']]) assert.ok(B.markHTML(l).includes('aria-label="' + w + '"') && B.markHTML(l).includes(B.MARK));
    assert.ok(read('people-directory.js').includes(B.MARK));
    assert.ok(read('people-directory.css').includes('.pd-bday-now{color:' + B.GOLD + '}'));
    assert.ok(read('chat-birthday.css').includes('color:' + B.GOLD));
    assert.ok(/postWho[\s\S]{0,900}\u{1F382}/u.test(read('community-chat.js')));
});

/* ---------- a small DOM, enough for sync() ---------- */
function dom() {
    const byId = new Map();
    class El {
        constructor(tag) { this.tag = tag; this.kids = []; this.parentNode = null; this.attrs = {}; this.cls = new Set(); this.dataset = {}; this.hidden = false; this.html = ''; this.listeners = {}; const self = this;
            this.classList = { add: c => self.cls.add(c), remove: c => self.cls.delete(c), contains: c => self.cls.has(c), toggle: (c, on) => { if (on === undefined ? !self.cls.has(c) : on) self.cls.add(c); else self.cls.delete(c); } };
            this.style = { props: {}, setProperty(k, v) { this.props[k] = v; } }; }
        set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
        get className() { return [...this.cls].join(' '); }
        set id(v) { this._id = v; byId.set(v, this); } get id() { return this._id; }
        set innerHTML(v) { this.html = v; this.writes = (this.writes || 0) + 1; } get innerHTML() { return this.html; }
        setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; }
        appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.kids.push(c); return c; }
        insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = this.kids.indexOf(ref); this.kids.splice(i < 0 ? this.kids.length : i, 0, c); return c; }
        removeChild(c) { const i = this.kids.indexOf(c); if (i >= 0) this.kids.splice(i, 1); c.parentNode = null; return c; }
        get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === root; }
        contains(o) { for (let n = o; n; n = n.parentNode) if (n === this) return true; return false; }
        all(out) { for (const k of this.kids) { out.push(k); k.all(out); } return out; }
        match(sel) { return sel[0] === '#' ? this._id === sel.slice(1) : this.cls.has(sel.slice(1)); }
        querySelectorAll(sel) { return this.all([]).filter(e => e.match(sel)); }
        querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
        addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
    }
    const make = (tag, o) => { const e = new El(tag); if (o && o.id) e.id = o.id; if (o && o.cls) e.className = o.cls; return e; };
    const root = make('div', { id: 'cmPaneChat' }), thread = make('section', { id: 'cgThread' }), list = make('div', { id: 'cmList' });
    root.appendChild(thread); thread.appendChild(list);
    const docListeners = {};
    const D = { hidden: false, documentElement: make('html'), createElement: t => make(t), getElementById: id => { const e = byId.get(id); return e && e.isConnected ? e : null; }, addEventListener: (t, f) => { (docListeners[t] = docListeners[t] || []).push(f); } };
    const post = (id, photo) => { const a = make('article', { id: 'cm-' + id }); if (photo) a.appendChild(make('button', { cls: 'cs-photo' })); list.appendChild(a); return a; };
    return { D, root, thread, list, post, docListeners };
}
function load(env, reduce) {
    const timers = []; let intervals = 0, frames = 0;
    const win = { document: env.D, LowiFestive: F, matchMedia: () => ({ matches: !!reduce }) };
    const src = read('chat-birthday.js');
    new Function('window', 'module', 'require', 'setTimeout', 'clearTimeout', 'setInterval', 'requestAnimationFrame', src)(win, undefined, undefined,
        (f, ms) => { timers.push({ f, ms }); return timers.length; }, id => { if (timers[id - 1]) timers[id - 1].f = null; }, () => { intervals++; }, () => { frames++; });
    return { api: win.LowiChatBirthday, timers, counts: () => ({ intervals, frames }), run: () => { for (const t of timers.splice(0)) if (t.f) t.f(); } };
}
const pets = env => env.root.querySelectorAll('.cb-pet').map(p => p.getAttribute('data-uid') + '@' + p.parentNode.parentNode.id + (p.classList.contains('cb-leave') ? ' leaving' : ''));
const isPic = m => !!m.pic;
const mira = { uid: A, n: 'Mira', sign: 'Sagittarius', me: false }, tobin = { uid: T, n: 'Tobin', sign: 'Sagittarius', me: false };

test('in the room: the row appears above the messages, and she is on the newest picture only, however often it paints', () => {
    const env = dom(), L = load(env);
    env.post('a1', true); env.post('j1', true); env.post('a2', true); env.post('a3', false);
    const ms = [{ id: 'a1', uid: A, pic: 1, ts: 1 }, { id: 'j1', uid: J, pic: 1, ts: 2 }, { id: 'a2', uid: A, pic: 1, ts: 3 }, { id: 'a3', uid: A, ts: 4 }];
    const o = { root: env.root, list: [mira, tobin], messages: ms, isPhoto: isPic, face: u => '<i>' + u + '</i>', lang: 0, ps: PS, open: true };
    for (let i = 0; i < 6; i++) L.api.sync(o);
    const top = env.root.querySelector('#crBday');
    assert.ok(top && !top.hidden && top.parentNode === env.thread);
    assert.ok(env.thread.kids.indexOf(top) < env.thread.kids.indexOf(env.list), 'above the messages, outside the list');
    assert.strictEqual(top.writes, 1, 'the row is written once, not on every paint');
    assert.strictEqual((top.innerHTML.match(/class="cb-card"/g) || []).length, 2, 'Tobin has a card though he wrote nothing');
    assert.strictEqual(env.root.dataset.bday, '2');
    assert.deepStrictEqual(pets(env), [A + '@cm-a2'], 'one creature, on the newest picture, none for someone without a picture');
    const pet = env.root.querySelector('.cb-pet');
    assert.ok(pet.classList.contains('cb-on'), 'no observer here: she swims');
    assert.strictEqual(pet.__bob.innerHTML, '<i>' + A + '</i>');
    assert.strictEqual(pet.__bob.writes, 1);
    assert.ok(/companion/.test(pet.getAttribute('aria-label')) && pet.getAttribute('aria-label').includes('Mira'));
    assert.deepStrictEqual(L.counts(), { intervals: 0, frames: 0 }, 'no interval and no frame loop');
    assert.strictEqual(L.timers.length, 0, 'no timer while she just swims');
});

test('a new picture arrives: she leaves the old one and shows up on the new one; the leave timer ends itself', () => {
    const env = dom(), L = load(env);
    env.post('a1', true); env.post('a2', true);
    const ms = [{ id: 'a1', uid: A, pic: 1, ts: 1 }, { id: 'a2', uid: A, pic: 1, ts: 3 }];
    const o = { root: env.root, list: [mira], messages: ms, isPhoto: isPic, face: () => '<i></i>', lang: 1, ps: PS, open: true };
    L.api.sync(o);
    assert.deepStrictEqual(pets(env), [A + '@cm-a2']);
    env.post('a9', true); o.messages = ms.concat({ id: 'a9', uid: A, pic: 1, ts: 9 });
    L.api.sync(o); L.api.sync(o);
    assert.deepStrictEqual(pets(env), [A + '@cm-a2 leaving', A + '@cm-a9']);
    assert.ok(env.root.querySelectorAll('.cb-pet')[1].classList.contains('cb-arrive'), 'she arrives on the new picture');
    assert.strictEqual(L.timers.length, 1, 'one short timer for the leaving one, also after two paints');
    L.run();
    assert.deepStrictEqual(pets(env), [A + '@cm-a9']);
    assert.strictEqual(L.timers.length, 0);
    assert.ok(/Begleiter/.test(env.root.querySelector('.cb-pet').getAttribute('aria-label')));
});

test('a row that is drawn again gets her back once; with Reduce Motion the old one goes at once, no timer', () => {
    const env = dom(), L = load(env, true);
    let art = env.post('a2', true);
    const o = { root: env.root, list: [mira], messages: [{ id: 'a2', uid: A, pic: 1, ts: 3 }], isPhoto: isPic, face: () => '<i></i>', lang: 0, ps: PS, open: true };
    L.api.sync(o);
    env.list.removeChild(art); art = env.post('a2', true);   /* the chat re-drew this message */
    L.api.sync(o); L.api.sync(o);
    assert.deepStrictEqual(pets(env), [A + '@cm-a2']);
    assert.ok(!env.root.querySelector('.cb-pet').classList.contains('cb-arrive'), 'the same picture: she does not arrive again');
    env.post('a9', true); o.messages = o.messages.concat({ id: 'a9', uid: A, pic: 1, ts: 9 });
    L.api.sync(o);
    assert.deepStrictEqual(pets(env), [A + '@cm-a9']);
    assert.strictEqual(L.timers.length, 0);
});

test('the day is over or the room is closed: the row hides and every creature goes', () => {
    const env = dom(), L = load(env);
    env.post('a2', true);
    const o = { root: env.root, list: [mira], messages: [{ id: 'a2', uid: A, pic: 1, ts: 3 }], isPhoto: isPic, face: () => '', lang: 0, ps: PS, open: true };
    L.api.sync(o);
    assert.strictEqual(pets(env).length, 1);
    L.api.sync(Object.assign({}, o, { list: [] })); L.run();
    assert.deepStrictEqual(pets(env), []);
    assert.strictEqual(env.root.querySelector('#crBday').hidden, true);
    assert.strictEqual(env.root.dataset.bday, undefined);
    assert.ok(!env.root.querySelector('.cs-photo').classList.contains('cb-host'));
    L.api.sync(o); L.api.sync(Object.assign({}, o, { open: false })); L.run();
    assert.deepStrictEqual(pets(env), []);
    /* an ordinary day in a fresh room: nothing is added at all */
    const e2 = dom(), L2 = load(e2); e2.post('x', true);
    L2.api.sync({ root: e2.root, list: [], messages: [{ id: 'x', uid: A, pic: 1, ts: 1 }], isPhoto: isPic, open: true, ps: PS });
    assert.strictEqual(e2.root.querySelector('#crBday'), null);
    assert.deepStrictEqual(pets(e2), []);
});

test('she rests when the tab is hidden; an album keeps her on the whole album', () => {
    const env = dom(), L = load(env);
    const art = env.post('a2', false), alb = env.D.createElement('div'); alb.className = 'cs-album'; const ph = env.D.createElement('button'); ph.className = 'cs-photo'; alb.appendChild(ph); art.appendChild(alb);
    L.api.sync({ root: env.root, list: [mira], messages: [{ id: 'a2', uid: A, pic: 1, ts: 3 }], isPhoto: isPic, face: () => '', lang: 0, ps: PS, open: true });
    assert.strictEqual(env.root.querySelector('.cb-pet').parentNode, alb);
    assert.strictEqual(env.docListeners.visibilitychange.length, 1);
    L.api.sync({ root: env.root, list: [mira], messages: [], isPhoto: isPic, open: true, ps: PS });
    assert.strictEqual(env.docListeners.visibilitychange.length, 1, 'wired once');
    env.D.hidden = true; env.docListeners.visibilitychange[0]();
    assert.ok(env.D.documentElement.classList.contains('cb-hold'));
    env.D.hidden = false; env.docListeners.visibilitychange[0]();
    assert.ok(!env.D.documentElement.classList.contains('cb-hold'));
});

test('the styles: she takes no taps, rests off screen and with the tab hidden, sits still with Reduce Motion, the row never covers messages', () => {
    const css = read('chat-birthday.css');
    assert.ok(/\.cb-pet\{[^}]*pointer-events:none/.test(css));
    assert.ok(/\.cb-pet:not\(\.cb-on\) \.cb-swim[^{]*html\.cb-hold[^{]*\{animation-play-state:paused\}/.test(css));
    assert.ok(/@media\(prefers-reduced-motion:reduce\)\{\s*#cmPaneChat \.cb-swim,#cmPaneChat \.cb-bob,#cmPaneChat \.cb-star[^{]*\{animation:none\}/.test(css));
    assert.ok(/\.cb-top\{flex:none;position:relative/.test(css), 'in the flow, not laid over the list');
    assert.ok(/@supports not \(width:1cqw\)/.test(css), 'older phones: she sits in the corner');
    assert.ok(/html\.cs-chat-typing #cmPaneChat \.cb-top\{display:none\}/.test(css), 'typing: the messages keep the room');
});

test('the wiring: the chat marks the name, syncs after every paint, reads the day from festive-core, and the files are loaded and cached', () => {
    const chat = read('community-chat.js'), js = read('chat-birthday.js');
    assert.ok(chat.includes("fillRx(list);if(menuFor)placeMenu();bdaySync(el,shown);"));
    assert.strictEqual((chat.match(/\+bdayMark\(m\.uid\)[+:]/g) || []).length, 2, 'text posts and photo posts');   /* changed 20 Dec 2026: on a photo card the mark is the last thing in the head row (no pill after it) */
    assert.ok(/function bdayList\(\)[\s\S]{0,400}B\.todays\(\{people:\(H\.people&&H\.people\(\)\)\|\|\[\],own:own\(\)/.test(chat), 'others from the shared people list, yourself from your profile');
    assert.ok(/skip:u=>blocked\(u\)\|\|hiddenAcct\(u\)\|\|removedBy\(\{uid:u\}\)\|\|isBotId\(u\)/.test(chat));
    assert.ok(/nx=P\.next\(pub\.md,festNow\(\)\)/.test(chat) && /PS\.next\(md,festNow\(\)\)/.test(chat), 'the post line and the card count from the same day');
    assert.ok(/C\(\)\.bdays\(list, source\(\), W\.LowiProfileShare, festNow\(\)\)/.test(read('people-directory.js')));
    assert.ok(!/new Date\(/.test(js) && !/setInterval|requestAnimationFrame/.test(js), 'the day comes from festive-core; no loops');
    assert.ok(/isBirthday\(/.test(js));
    const html = read('index.html'), i = html.indexOf('chat-birthday.js?v='), c = html.indexOf('community-chat.js?v=');
    assert.ok(i > 0 && i < c && html.indexOf('festive-core.js?v=') < c, 'both loaded before the chat');
    assert.ok(/F = o\.festive \|\| \(root && root\.LowiFestive\)/.test(js), 'the rules are looked up when asked, so the load order of the two does not matter');
    const v = /festive-core\.js\?v=([\w-]+)/.exec(html)[1];
    assert.ok(html.includes('chat-birthday.css?v=' + v) && html.includes('chat-birthday.js?v=' + v), 'the same build id as its neighbours');
    assert.ok(/STATIC\.push\("chat-birthday\.js", "chat-birthday\.css"\)/.test(read('sw.js')));
});
