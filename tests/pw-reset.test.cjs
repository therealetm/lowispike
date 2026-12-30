'use strict';
/* 19 Nov 2026 (Emmanuel: "it says they should message me ... everyone thinks I can see their password"): Forgot password? sends
   a Supabase reset link by email. Nobody is told to ask Emmanuel, and the app never says whether an email has an account. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('pw-reset.js'), html = read('index.html');

test('the sign-in screen has a Forgot password? button and no "Ask Emmanuel" line', () => {
    /* changed 20 Dec 2026 (one-door): the sign-in page is gone; the same button (same data-r2a, same handler) sits in the one sheet */
    { const od = read('one-door.js');
      /* changed 30 Dec 2026 (one page to get in): it is a step of the page: the email that is typed already comes along, one button sends the link */
      assert.match(od, /data-od="forgot"[^>]*>' \+ esc\(t\('forgot', null, l\)\) \+ '<\/button>/);
      assert.match(od, /forgot: \['Forgot password\?', 'Passwort vergessen\?', '¿Olvidaste la contraseña\?'\]/);
      assert.match(od, /const r = await W\.LowiPwReset\.send\(em\);/, 'the page asks the one reset'); }
    assert.doesNotMatch(html, /'<div class="r2-fine">Forgot your password\? Ask Emmanuel/);
    assert.match(html, /<script src="pw-reset\.js\?v=/);
    assert.match(read('sw.js'), /"pw-reset\.js"/);
});
test('it sends a Supabase reset link back to this app', () => {
    assert.match(src, /sb\.auth\.resetPasswordForEmail\(em, \{ redirectTo: appUrl\(\) \}\)/);
});
test('the answer is the same whether or not the email has an account', () => {
    /* changed 30 Dec 2026: the answer is a page of its own (one-door.js "sent"); send() has no word for "no such account" */
    const D = require('../one-door.js');
    assert.match(D.TX.sentS[0], /^If \{e\} has an account, the link is on its way\./); assert.match(D.TX.sentS[1], /^Wenn es zu \{e\} ein Konto gibt/); assert.match(D.TX.sentS[2], /^Si \{e\} tiene cuenta/);
    const fn = src.slice(src.indexOf('async function send(typed)'), src.indexOf('async function send(typed)') + 1200);
    assert.deepEqual([...new Set([...fn.slice(0, fn.indexOf('\n    }\n')).matchAll(/return '(\w+)'/g)].map(m => m[1]))].sort(), ['bad', 'offline', 'ok', 'rate', 'user']);
});
test('the link signs in once, clears the address bar and opens set a new password', () => {
    assert.match(src, /history\.replaceState\(null, '', appUrl\(\)\)/);
    assert.match(src, /sb\.auth\.setSession\(\{ access_token: st\.a, refresh_token: st\.r \}\)/);
    assert.match(src, /setAttribute\('data-r2p', 'pwforgot'\)/);
});

/* 8 Dec 2026 (security): a reset link signs the phone in to ONE account, and anyone can send someone a link for the sender's own
   account. The app now reads whose account the link is for, shows it and asks before it signs in. */
const vm = require('vm');
const jwt = o => 'h.' + Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.s';
function page(session, token) {
    const calls = [], store = { 'lowi.pwreset': JSON.stringify({ a: token, r: 'RT' }) };
    const sb = { auth: { getSession: async () => ({ data: { session } }), setSession: async () => { calls.push('setSession'); return { data: { user: { id: 'x' } }, error: null }; } } };
    const W = { location: { hash: '', origin: 'https://a', pathname: '/', reload: () => calls.push('reload') }, history: { replaceState() {} },
        sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
        addEventListener() {}, atob: s2 => Buffer.from(s2, 'base64').toString('binary'),
        LowiR2: { X: () => ({ client: async () => sb, setUser() {}, restore: async () => true }), toast: m => calls.push('toast:' + m) } };
    vm.runInNewContext(src, { window: W, document: { readyState: 'loading', addEventListener() {} }, URLSearchParams, setTimeout: () => 0, JSON });
    return { W, calls, store };
}
test('the link says whose account it is for and asks before it signs in', async () => {
    const p = page(null, jwt({ sub: 'attacker', email: 'someone@example.invalid' })), asked = [];
    p.W.LowiPwReset.ask = async (info, other) => { asked.push([info.id, info.email, other]); return true; };
    await p.W.LowiPwReset.finish();
    assert.deepEqual(asked, [['attacker', 'someone@example.invalid', false]]);
    assert.deepEqual(p.calls, ['setSession', 'reload']);
});
test('"No, stop": nothing is signed in, the tokens are thrown away, the app says nothing changed', async () => {
    const p = page({ user: { id: 'me', is_anonymous: false } }, jwt({ sub: 'attacker', email: 'someone@example.invalid' })), asked = [];
    p.W.LowiPwReset.ask = async (info, other) => { asked.push(other); return false; };
    await p.W.LowiPwReset.finish();
    assert.deepEqual(asked, [true], 'signed in as someone else: the question says so');
    assert.deepEqual(p.calls, ['toast:Nothing was changed.']);
    assert.equal(p.store['lowi.pwreset'], undefined);
    await p.W.LowiPwReset.finish(); assert.deepEqual(p.calls, ['toast:Nothing was changed.'], 'and it stays that way');
});
test('a guest phone is asked too (its entries would land in the link\'s account); the same account is never asked', async () => {
    const g = page({ user: { id: 'guest', is_anonymous: true } }, jwt({ sub: 'attacker', email: 'a@example.invalid' })), asked = [];
    g.W.LowiPwReset.ask = async (info, other) => { asked.push(other); return false; };
    await g.W.LowiPwReset.finish(); assert.deepEqual(asked, [false]); assert.deepEqual(g.calls, ['toast:Nothing was changed.']);
    const same = page({ user: { id: 'me', is_anonymous: false } }, jwt({ sub: 'me', email: 'me@example.invalid' }));
    same.W.LowiPwReset.ask = async () => { throw new Error('must not ask'); };
    await same.W.LowiPwReset.finish(); assert.deepEqual(same.calls, ['setSession', 'reload']);
});
test('a link whose account cannot be read is still asked about, never signed in silently; a question that breaks counts as no', async () => {
    const p = page(null, 'not-a-token'), asked = [];
    assert.equal(p.W.LowiPwReset.who('not-a-token'), null);
    assert.deepEqual({ ...p.W.LowiPwReset.who(jwt({ sub: 'u1', email: 'ü@example.invalid' })) }, { id: 'u1', email: 'ü@example.invalid' });
    p.W.LowiPwReset.ask = async info => { asked.push(info.email); throw new Error('broken'); };
    await p.W.LowiPwReset.finish();
    assert.deepEqual(asked, ['']); assert.deepEqual(p.calls, ['toast:Nothing was changed.']);
});
test('the question on screen: the email, the warning, No has the focus, both buttons answer', async () => {
    const made = [];
    const el = tag => { const e = { tag, style: {}, kids: [], attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.kids.push(c); return c; }, addEventListener(k, f) { this['on_' + k] = f; }, remove() { this.gone = true; }, focus() { made.focus = this; } }; made.push(e); return e; };
    const D = { readyState: 'loading', addEventListener() {}, createElement: el, body: el('body') };
    const W = { location: { hash: '', origin: 'https://a', pathname: '/' }, history: { replaceState() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {} };
    vm.runInNewContext(src, { window: W, document: D, URLSearchParams, setTimeout: () => 0, JSON });
    const texts = () => made.map(e => e.textContent).filter(Boolean);
    const q = W.LowiPwReset.ask({ id: 'u', email: 'me@example.invalid' }, true);
    assert.deepEqual(texts(), ['Set a new password?', 'This link signs this phone in as me@example.invalid.', 'Only go on if that is your own email and you asked for the link yourself.', 'Yes, that is me', 'No, stop', 'Right now this phone is signed in to a different account.']);
    const box = made.find(e => e.id === 'pwrAsk'); assert.equal(box.attrs.role, 'dialog'); assert.equal(box.attrs['aria-modal'], 'true');
    assert.equal(made.focus.textContent, 'No, stop', 'the safe answer has the focus');
    made.find(e => e.textContent === 'No, stop').onclick(); assert.equal(await q, false); assert.ok(box.gone);
    const q2 = W.LowiPwReset.ask({ id: 'u', email: '' }, false);
    assert.ok(texts().includes('This link signs this phone in to an account.'));
    made.filter(e => e.textContent === 'Yes, that is me').pop().onclick(); assert.equal(await q2, true);
    const q3 = W.LowiPwReset.ask({ id: 'u', email: 'x' }, false); made.filter(e => e.id === 'pwrAsk').pop().on_keydown({ key: 'Escape' }); assert.equal(await q3, false, 'Escape is no');
});
test('every sentence of the reset flow exists in English, German and Spanish', () => {
    const keys = [...src.matchAll(/\b(?:t|say)\((?:form, )?'((?:[^'\\]|\\.)+)'/g)].map(m => m[1].replace(/\\'/g, "'"));
    /* changed 30 Dec 2026: the sentences before the email is sent stand on the one page (one-door.js); both places are checked */
    const D = require('../one-door.js');
    for (const k of ['forgotS', 'send', 'sending', 'sentT', 'sentS', 'sentGo', 'userReset', 'badMail', 'rate', 'offline']) { assert.equal(D.TX[k].length, 3, k); assert.equal(new Set(D.TX[k]).size, 3, k); keys.push(''); }
    assert.ok(keys.length >= 13, 'found ' + keys.length); while (keys[keys.length - 1] === '') keys.pop();
    for (const k of new Set(keys)) {
        const row = html.split('\n').find(l => l.trimStart().startsWith('[' + JSON.stringify(k) + ','));
        assert.ok(row, 'no translation row for: ' + k);
        const r = JSON.parse(row.trim().replace(/,$/, '')); assert.equal(r.length, 3, k); assert.ok(r[1] && r[2] && r[1] !== r[0], k);
    }
    assert.match(src, /W\.LowiPwReset = \{[^}]*\bsend\b[^}]*\};/); assert.match(src, /W\.LowiPwReset = \{[^}]*finish[^}]*who[^}]*ask: askFirst[^}]*\};/);
});
