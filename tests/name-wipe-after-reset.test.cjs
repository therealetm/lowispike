'use strict';
/* 1 Dec 2026 (Eman: "One of the users of my app isn't showing up anymore ... for me and everyone else she's showing up as a
   question mark ... Even in the leaderboard she's disappeared even though she has a lot of points"). His sister signed back in
   with a password-reset link on a phone holding blank guest data. The link skipped the account restore a normal sign-in does,
   so the first sync merged the blank guest name over her real name; profiles without a name are hidden from People, Ranking
   and the family tree. Three guards: the link restores the account, a blank text never beats a filled one in a merge, and a
   phone with no name takes the account's own name back. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../account-sync-core.js');
const N = require('../name-heal-core.js');

test('first sync on a fresh phone keeps the account name, points and birthday (the case that hid her)', () => {
    const remote = { 'lowispike.v2': JSON.stringify({ user: { name: 'Christabel', bday: '2001-05-04', avatar: 'a.png' }, xp: 3170 }) };
    const local = { 'lowispike.v2': JSON.stringify({ user: { name: '', bday: '', avatar: '' }, xp: 0 }) };
    const m = C.merge(local, remote, {});
    const s = JSON.parse(m.merged['lowispike.v2']);
    assert.equal(s.user.name, 'Christabel');
    assert.equal(s.user.bday, '2001-05-04');
    assert.equal(s.xp, 3170);
});
test('a blank text never wipes a filled one, in either order', () => {
    assert.equal(C.combine('', 'Christabel'), 'Christabel');
    assert.equal(C.combine('Christabel', ''), 'Christabel');
    assert.equal(C.combine('New', 'Old'), 'New');
});
test('name heal: takes the account\'s own name, never another account\'s, never a placeholder', () => {
    assert.equal(N.pick({ local: 'Eman', ownRow: { name: 'X' } }), '');
    assert.equal(N.pick({ local: '', ownRow: { name: 'Christabel' } }), 'Christabel');
    assert.equal(N.pick({ local: '', meta: { full_name: 'Chris M' } }), 'Chris M');
    const rows = [
        { user_id: 'other', who: 'Eman', created_at: '2026-12-01T10:00:00Z' },
        { user_id: 'me', who: 'Member', created_at: '2026-12-01T09:00:00Z' },
        { user_id: 'me', who: 'Chrissy', created_at: '2026-10-01T09:00:00Z' },
        { user_id: 'me', who: 'Christabel', created_at: '2026-11-24T09:00:00Z' }];
    assert.equal(N.pick({ local: '', rows, uid: 'me' }), 'Christabel');
    assert.equal(N.pick({ local: '', rows: [{ user_id: 'me', who: 'Member' }], uid: 'me' }), '');
    assert.equal(N.pick({ local: '   ', ownRow: { name: '?' }, meta: {}, rows: [], uid: 'me' }), '');
});
test('the app wires the heal in: loads the file, runs it after connecting, and saves through the host', () => {
    const html = read('index.html');
    assert.match(html, /<script src="name-heal-core\.js\?v=/);
    assert.match(read('sw.js'), /"name-heal-core\.js"/);
    assert.match(html, /healName\(q, chatOwner\);/);
    assert.match(html, /setName\(n\)\{[^}]*S\.user\.name = n; save\(\);/);
});
/* changed 8 Dec 2026 (security): the link now says whose account it is for and asks first (tests/pw-reset.test.cjs), so the tokens
   here are shaped like real ones (the app reads the account from them) and the question is answered with yes. */
const jwt = o => 'h.' + Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.s';
const atob = s => Buffer.from(s, 'base64').toString('binary');
test('a reset link into another account restores that account before the reload', async () => {
    const calls = [];
    const store = { 'lowi.pwreset': JSON.stringify({ a: jwt({ sub: 'sister', email: 's@x.de' }), r: 'RT' }) };
    const sb = { auth: {
        getSession: async () => ({ data: { session: { user: { id: 'guest-1', is_anonymous: true } } } }),
        setSession: async () => { calls.push('setSession'); return { data: { user: { id: 'sister', email: 's@x.de' } }, error: null }; } } };
    const x = { client: async () => sb, setUser: u => calls.push('setUser:' + u.id), restore: async () => { calls.push('restore'); return true; } };
    const W = { location: { hash: '', origin: 'https://a', pathname: '/', reload: () => calls.push('reload') },
        history: { replaceState() {} }, sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
        addEventListener() {}, atob, LowiR2: { X: () => x } };
    const D = { readyState: 'loading', addEventListener() {} };
    vm.runInNewContext(read('pw-reset.js'), { window: W, document: D, URLSearchParams, setTimeout: () => 0, JSON });
    W.LowiPwReset.ask = async info => { calls.push('asked:' + info.email); return true; };
    await W.LowiPwReset.finish();
    assert.deepEqual(calls, ['asked:s@x.de', 'setSession', 'setUser:sister', 'restore', 'reload']);
    assert.deepEqual(JSON.parse(store['lowi.pwreset']), { ask: 1 });
});
test('a reset link on a phone already in that account does not overwrite its data', async () => {
    const calls = [];
    const store = { 'lowi.pwreset': JSON.stringify({ a: jwt({ sub: 'sister', email: 's@x.de' }), r: 'RT' }) };
    const sb = { auth: {
        getSession: async () => ({ data: { session: { user: { id: 'sister' } } } }),
        setSession: async () => ({ data: { user: { id: 'sister' } }, error: null }) } };
    const x = { client: async () => sb, setUser: () => calls.push('setUser'), restore: async () => { calls.push('restore'); } };
    const W = { location: { hash: '', origin: 'https://a', pathname: '/', reload: () => calls.push('reload') },
        history: { replaceState() {} }, sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
        addEventListener() {}, atob, LowiR2: { X: () => x } };
    vm.runInNewContext(read('pw-reset.js'), { window: W, document: { readyState: 'loading', addEventListener() {} }, URLSearchParams, setTimeout: () => 0, JSON });
    W.LowiPwReset.ask = async () => { calls.push('asked'); return true; };
    await W.LowiPwReset.finish();
    assert.deepEqual(calls, ['reload'], 'the phone is already in that account: no question, no restore');
});
