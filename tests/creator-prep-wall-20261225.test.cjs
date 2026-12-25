'use strict';
/* 25 Dec 2026, THE DATA WALL (Creator pages; DECISIONS.md "one phone, two accounts: nothing crosses"). The owner signs out of his
   own account and signs in to a creator's prepared account on the same phone, and back. Nothing of his (meals, XP, fasting, the
   reward book, health notes) may reach her account or its backup, and nothing of hers may reach his.
   This file runs the app's OWN code: the wall and restore() are cut out of index.html as text and run against a stand-in phone
   (localStorage) and a stand-in cloud (user_state). The same walk was done in a real browser with a stand-in server
   (TESTING.md "Creator pages"). Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const SYNC = require('../account-sync-core.js');

const OWNER = { id: '00000000-0000-4000-8000-00000000000a', email: 'owner@owner.example', app_metadata: {} };
const PREP = { id: '00000000-0000-4000-8000-000000000001', email: 'lena.kocht@prep.lowispike.com', app_metadata: { lowi_prep: true, lowi_prep_label: 'Lena' } };
const GUEST = { id: '00000000-0000-4000-8000-0000000000c0', is_anonymous: true, app_metadata: {} };

const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i > 0 && j > i, a); return html.slice(i, j); };
const WALL = cut('const DATA_OWNER = "lowi.data.owner"', 'const _set = Storage.prototype.setItem;');
const KEEP = /\nconst KEEP = k => [^\n]+/.exec(html)[0];
const WIPE = /Object\.keys\(localStorage\)\.forEach\(k => \{ if \(\(k\.indexOf\("lowispike\."\) === 0 \|\| k\.indexOf\("lowi\."\) === 0 \|\| acctKey\(k\)\) && !KEEP\(k\)\) localStorage\.removeItem\(k\); \}\);/.exec(html)[0];
const STASH = /try \{ const st = x && x\.state\(\); const v = JSON\.parse\(localStorage\.getItem\("lowispike\.v2"\) \|\| "\{\}"\); if \(st && st\.uid && v\.health\) localStorage\.setItem\("lowi\.health\." \+ st\.uid, JSON\.stringify\(v\.health\)\); \} catch\(e\)\{\}/.exec(html)[0];
const BLOCK = /Storage\.prototype\.setItem = function\(k, v\)\{ if \(walled && this === window\.localStorage && wallBlocks\(k\)\) return;/;

/* one phone and one cloud; app() is one page load (a reload makes a new one over the same phone) */
function device() {
    class Store { getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; } setItem(k, v) { this[k] = String(v); } removeItem(k) { delete this[k]; } }
    const d = { ls: new Store(), cloud: {}, session: null, cloudDown: false, reloads: 0, signedOut: 0 };
    d.app = () => {
        const env = {
            localStorage: d.ls, window: { LowiR2: {} }, _set: Store.prototype.setItem, uid: d.session ? d.session.id : null,
            sb: {
                auth: { getSession: async () => ({ data: { session: d.session ? { user: d.session } : null } }), signOut: async () => { d.signedOut++; d.session = null; } },
                from: () => ({ select: () => ({ eq: (c, id) => ({ maybeSingle: async () => (d.cloudDown ? { error: { message: 'x' }, data: null } : { error: null, data: d.cloud[id] ? { data: d.cloud[id], updated_at: '2026-12-25T09:00:00Z' } : null }) }) }) })
            },
            syncedKey: k => SYNC.synced(k), acctKey: k => SYNC.synced(k), SYNC: () => SYNC, SYNC_META: 'lowi.sync.v1', saveSyncMeta: m => { d.ls.setItem('lowi.sync.v1', JSON.stringify(m)); },
            canReload: () => true, location: { reload: () => { d.reloads++; } }, setTimeout: f => { f(); return 0; }, clearTimeout: () => { }, keepCondUser: () => { }, condTag: () => false
        };
        return new Function('env', 'with (env) { let syncFrozen = false, backT = 0, profT = 0;' + KEEP + '\nwindow.LowiR2.keepKey = KEEP;\n' + WALL +
            '\nreturn { wallNeeded, wallRestore, wallAtStart, restore, wallBlocks, KEEP, state: () => ({ walled, syncFrozen }),' +
            ' signOut: () => { const x = { state: () => ({ uid: env.uid }) }; ' + STASH + '\n' + WIPE + ' } }; }')(env);
    };
    /* what the app's sign-in does: the session, then restore() (index.html doSignin -> setUser -> restore), then a reload */
    d.signIn = async u => { d.session = u; const a = d.app(); const r = await a.restore(); return { a, r }; };
    /* what the account's backup would carry: every synced key on the phone (index.html snapshot) */
    d.backup = () => { const o = {}; Object.keys(d.ls).forEach(k => { if (SYNC.synced(k)) o[k] = d.ls[k]; }); return o; };
    return d;
}
const ownerData = () => ({
    'lowispike.v2': JSON.stringify({ user: { name: 'Owner' }, xp: 4321, meals: [{ id: 'm1', name: 'Owner lunch' }], health: { cyc: 'OWNER-HEALTH', notes: ['private'] } }),
    'lowi_fast_v1': JSON.stringify({ start: 111, water: 7, who: 'OWNER-FAST' }), 'lowi_r3w_v1': JSON.stringify({ book: ['OWNER-REWARD'] }),
    'lowi.r3.social.v1': JSON.stringify({ friends: ['OWNER-FRIEND'] }), 'lowispike.chat.v1': 'OWNER-CHAT', 'lowi.pagekit.draft.v1': 'OWNER-DRAFT',
    'lowi.theme': 'dark', 'lowispike.lang': 'de'
});
/* the health form of a brand-new guest, as the app makes it (index.html, the default state): nothing typed */
const BLANK = { cycleOn: false, irregular: false, lastPeriod: '', cycleLen: 28, manualPhase: '', weight: '', cyc: { v: 1, days: {}, len: 0, pcos: false, irregular: false, manual: '', sync: false, show: null, xp: {}, swaps: {}, setup: false } };
const fill = (d, o) => Object.keys(o).forEach(k => d.ls.setItem(k, o[k]));
const all = d => JSON.stringify(Object.assign({}, d.ls));
/* the phone without the health notes it keeps per account (they never leave it and are only ever given back to their own account) */
const rest = d => JSON.stringify(Object.fromEntries(Object.keys(d.ls).filter(k => k.indexOf('lowi.health.') !== 0).map(k => [k, d.ls[k]])));
const nothingOf = (text, who, msg) => { for (const mark of who === 'owner' ? ['OWNER-', 'Owner lunch', '4321'] : ['LENA-', 'Lena pasta']) assert.ok(!text.includes(mark), msg + ': found ' + mark); };

test('the wall is wired in: restore() asks it first, the start asks it, and the emptied phone refuses old memory', () => {
    assert.match(WALL, /async function restore\(\)\{\n  let who = null; try \{ who = \(await sb\.auth\.getSession\(\)\)\.data\.session\.user; \} catch\(e\)\{ who = null; \}\n  if \(who && wallNeeded\(who\)\) return wallRestore\(who, true\);/);
    assert.match(html, /uid = session\.user\.id;[^\n]*\n[^\n]*if \(await wallAtStart\(session\.user\)\) \{ booting = false; return; \}|if \(await wallAtStart\(session\.user\)\) \{ booting = false; return; \}/);
    assert.match(html, BLOCK);
    assert.match(html, /R2\.keepKey = KEEP;/);
    /* every way into an account goes through restore(): the password form, a sign-in code, a Google or Apple return, a new password */
    assert.ok((html.match(/\.restore\(\)/g) || []).length >= 3);
});

test('the walk: owner -> sign out -> the prepared account -> sign out -> owner. Nothing crosses.', async () => {
    const d = device();
    /* 1. the owner, signed in, with meals, XP, fasting, the reward book, friends and health notes; his backup is in the cloud */
    d.session = OWNER; fill(d, ownerData()); d.ls.setItem('lowi.data.owner', OWNER.id); d.ls.setItem('lowi.auth', 'OWNER-SESSION');
    d.cloud[OWNER.id] = d.backup();
    assert.ok(d.cloud[OWNER.id]['lowi_fast_v1'] && d.cloud[OWNER.id]['lowi_r3w_v1'] && d.cloud[OWNER.id]['lowispike.v2']);
    /* 2. he signs out (the app's own wipe) */
    d.app().signOut(); d.ls.removeItem('lowi.auth'); d.session = null;
    assert.equal(d.ls.getItem('lowi_fast_v1'), null, 'fasting and water go at sign-out (they stayed before 25 Dec 2026)'); assert.equal(d.ls.getItem('lowi_r3w_v1'), null, 'the reward book goes');
    assert.equal(d.ls.getItem('lowispike.v2'), null); assert.equal(d.ls.getItem('lowi.data.owner'), null);
    assert.equal(d.ls.getItem('lowi.health.' + OWNER.id), JSON.stringify({ cyc: 'OWNER-HEALTH', notes: ['private'] }), 'his health notes are put by on this phone, under his account');
    assert.deepEqual([d.ls.getItem('lowi.theme'), d.ls.getItem('lowispike.lang')], ['dark', 'de'], 'the look and the language stay');
    /* 3. the app starts as a guest and the guest writes a little */
    d.ls.setItem('lowispike.v2', JSON.stringify({ user: {}, xp: 5, meals: [], who: 'GUEST-STATE', health: BLANK })); d.ls.setItem('lowi_fast_v1', JSON.stringify({ water: 1, who: 'GUEST-FAST' }));
    /* 4. he signs in to the prepared account. It is brand new: no backup in the cloud */
    assert.equal(d.app().wallNeeded(PREP), true, 'a prepared account always starts from its own copy');
    const s = await d.signIn(PREP); d.ls.setItem('lowi.auth', 'PREP-SESSION');
    assert.equal(s.r, false, 'no copy to bring down: the app opens it as a new account');
    assert.deepEqual(s.a.state(), { walled: true, syncFrozen: true });
    nothingOf(rest(d), 'owner', 'on the phone while the prepared account is in');
    assert.ok(!all(d).includes('GUEST-'), 'and nothing a guest left');
    /* the one thing that stays is the phone's language (a setting of the phone that sign-out keeps on purpose; it is part of every backup) */
    assert.deepEqual(d.backup(), { 'lowispike.lang': 'de' }, 'what would be backed up into her account: nothing but the language this phone is set to');
    assert.equal(d.ls.getItem('lowi.data.owner'), PREP.id); assert.equal(d.ls.getItem('lowi.auth'), 'PREP-SESSION');
    /* the page's old memory (it still holds the guest's state until the reload) can write nothing into the emptied phone */
    for (const k of ['lowispike.v2', 'lowi_fast_v1', 'lowi_r3w_v1', 'lowi.r3.social.v1', 'lowispike.chat.v1', 'lowi.pagekit.draft.v1', 'lowi.anything']) assert.equal(s.a.wallBlocks(k), true, k);
    for (const k of ['lowi.auth', 'lowi.gate', 'lowi.theme', 'lowispike.lang', 'lowi.health.' + OWNER.id, 'someone.elses.key']) assert.equal(s.a.wallBlocks(k), false, k);
    /* 5. after the reload he builds her page: her meals, her fasting; the backup carries exactly that */
    d.ls.setItem('lowispike.v2', JSON.stringify({ user: { name: 'Lena' }, xp: 10, meals: [{ id: 'l1', name: 'Lena pasta' }] })); d.ls.setItem('lowi_fast_v1', JSON.stringify({ who: 'LENA-FAST' }));
    d.cloud[PREP.id] = d.backup();
    nothingOf(JSON.stringify(d.cloud[PREP.id]), 'owner', 'in the prepared account\'s backup'); assert.ok(!JSON.stringify(d.cloud[PREP.id]).includes('HEALTH'), 'no health note of anyone');
    assert.equal(d.app().wallNeeded(PREP), false, 'the same account again: nothing is wiped'); assert.equal(await d.app().wallAtStart(PREP), false);
    /* 6. he signs out of her account */
    d.session = PREP; d.app().signOut(); d.ls.removeItem('lowi.auth'); d.session = null;
    nothingOf(all(d), 'lena', 'on the phone after signing out of her account');
    /* 7. back into his own account: his backup comes down, his health notes come back, nothing of hers.
       The app has started as a guest in between, and a guest always has an EMPTY health form: it must not win over his notes. */
    d.ls.setItem('lowispike.v2', JSON.stringify({ user: {}, xp: 0, meals: [], health: BLANK }));
    const o = await d.signIn(OWNER);
    assert.equal(o.r, true);
    const v = JSON.parse(d.ls.getItem('lowispike.v2'));
    assert.deepEqual(v.health, { cyc: 'OWNER-HEALTH', notes: ['private'] }, 'his health notes are back (found missing on the walk, 25 Dec 2026)');
    assert.equal(v.xp, 4321); assert.deepEqual(v.meals, [{ id: 'm1', name: 'Owner lunch' }]); assert.equal(d.ls.getItem('lowi_fast_v1'), d.cloud[OWNER.id]['lowi_fast_v1']); assert.equal(d.ls.getItem('lowi_r3w_v1'), d.cloud[OWNER.id]['lowi_r3w_v1']);
    nothingOf(all(d), 'lena', 'in his account after coming back');
    assert.equal(d.ls.getItem('lowi.data.owner'), OWNER.id);
    nothingOf(JSON.stringify(d.cloud[PREP.id]), 'owner', 'her backup, still');
});

test('the harder walk: no sign-out at all (a sign-in that ended by itself). The wall alone keeps the two apart, in both directions.', async () => {
    const d = device();
    d.session = OWNER; fill(d, ownerData()); d.ls.setItem('lowi.data.owner', OWNER.id); d.cloud[OWNER.id] = d.backup();
    /* his session is gone (ended on the server): nothing was wiped, his data lies on the phone under a guest */
    d.session = null;
    const s = await d.signIn(PREP);
    assert.equal(s.r, false);
    assert.equal(d.ls.getItem('lowi.health.' + OWNER.id), JSON.stringify({ cyc: 'OWNER-HEALTH', notes: ['private'] }), 'his health notes were put by before the phone was emptied');
    nothingOf(rest(d), 'owner', 'on the phone'); assert.deepEqual(d.backup(), { 'lowispike.lang': 'de' });
    for (const k of ['lowi_fast_v1', 'lowi_r3w_v1', 'lowi.r3.social.v1', 'lowispike.chat.v1', 'lowi.pagekit.draft.v1', 'lowispike.v2']) assert.equal(d.ls.getItem(k), null, k);
    assert.deepEqual([d.ls.getItem('lowi.theme'), d.ls.getItem('lowispike.lang')], ['dark', 'de']);
    /* her page gets content and a health note of its own; then HER session ends by itself too, and he signs in to his own account */
    d.ls.setItem('lowispike.v2', JSON.stringify({ user: { name: 'Lena' }, xp: 10, meals: [{ id: 'l1', name: 'Lena pasta' }], health: { cyc: 'LENA-HEALTH' } })); d.ls.setItem('lowi_fast_v1', JSON.stringify({ who: 'LENA-FAST' }));
    d.cloud[PREP.id] = (() => { const b = d.backup(), x = JSON.parse(b['lowispike.v2']); delete x.health; b['lowispike.v2'] = JSON.stringify(x); return b; })();
    d.session = null;
    assert.equal(d.app().wallNeeded(OWNER), true, 'what lies here is another account\'s');
    const o = await d.signIn(OWNER);
    assert.equal(o.r, true);
    const v = JSON.parse(d.ls.getItem('lowispike.v2'));
    assert.equal(v.xp, 4321); assert.deepEqual(v.health, { cyc: 'OWNER-HEALTH', notes: ['private'] }, 'his own health notes, from this phone');
    assert.equal(d.ls.getItem('lowi_fast_v1'), d.cloud[OWNER.id]['lowi_fast_v1']);
    nothingOf(rest(d), 'lena', 'in his account');
    assert.equal(JSON.parse(d.ls.getItem('lowi.health.' + PREP.id)).cyc, 'LENA-HEALTH', 'her health note stays on this phone under HER account, and nowhere else');
    assert.deepEqual(Object.keys(d.backup()).sort(), Object.keys(d.cloud[OWNER.id]).sort(), 'his backup holds his keys and no more');
    nothingOf(JSON.stringify(d.backup()), 'lena', 'his next backup');
    /* the sync notes say both sides agree, so the first sync pushes nothing old */
    const meta = JSON.parse(d.ls.getItem('lowi.sync.v1')); assert.equal(meta.uid, OWNER.id);
});

test('when the account\'s copy cannot be read, the sign-in is undone and the phone is not touched', async () => {
    const d = device();
    d.session = OWNER; fill(d, ownerData()); d.ls.setItem('lowi.data.owner', OWNER.id); const before = all(d);
    d.session = null; d.cloudDown = true; d.session = PREP;
    await assert.rejects(d.app().restore(), /network/);
    assert.equal(all(d), before, 'nothing was wiped'); assert.equal(d.signedOut, 1); assert.equal(d.session, null, 'and nobody is signed in');
});

test('the start: a session that appears from outside the app (the hand-over page) starts from that account\'s own copy', async () => {
    const d = device();
    /* a guest used this phone; she claimed her page on claim/ and that page signed her in and left the mark */
    d.ls.setItem('lowispike.v2', JSON.stringify({ xp: 5, meals: [{ name: 'GUEST-meal' }] })); d.ls.setItem('lowi.acct.enter', PREP.id);
    d.cloud[PREP.id] = { 'lowispike.v2': JSON.stringify({ user: { name: 'Lena' }, meals: [{ id: 'l1', name: 'Lena pasta' }] }) };
    d.session = Object.assign({}, PREP, { email: 'lena@lena-kocht.example', app_metadata: { lowi_prep: false } });
    assert.equal(await d.app().wallAtStart(d.session), true);
    assert.equal(d.reloads, 1, 'one reload, so the page shows the account'); assert.equal(d.ls.getItem('lowi.acct.enter'), null, 'the mark is used once'); assert.equal(d.ls.getItem('lowi.gate'), 'done');
    assert.deepEqual(JSON.parse(d.ls.getItem('lowispike.v2')).meals, [{ id: 'l1', name: 'Lena pasta' }]); assert.ok(!all(d).includes('GUEST-'));
    assert.equal(await d.app().wallAtStart(d.session), false, 'the next start changes nothing'); assert.equal(d.reloads, 1);
    /* a mark for somebody else changes nothing and goes */
    const e = device(); e.ls.setItem('lowispike.v2', '{"xp":7}'); e.ls.setItem('lowi.acct.enter', PREP.id); e.session = OWNER;
    assert.equal(await e.app().wallAtStart(OWNER), false); assert.equal(e.ls.getItem('lowispike.v2'), '{"xp":7}'); assert.equal(e.ls.getItem('lowi.acct.enter'), null); assert.equal(e.ls.getItem('lowi.data.owner'), OWNER.id, 'and the phone now knows whose data lies here');
    /* a guest is never walled, and never becomes "the owner of the data" */
    const g = device(); g.ls.setItem('lowispike.v2', '{"xp":7}'); assert.equal(await g.app().wallAtStart(GUEST), false); assert.equal(g.ls.getItem('lowi.data.owner'), null); assert.equal(g.app().wallNeeded(GUEST), false);
});

test('everyone else signs in as before: a guest\'s first sign-in to their own account keeps what the phone holds', async () => {
    const d = device();
    d.ls.setItem('lowispike.v2', JSON.stringify({ xp: 5, meals: [{ name: 'guest meal' }], health: { cyc: 'MINE' } }));
    assert.equal(d.app().wallNeeded(OWNER), false, 'no mark on the phone and no prepared account: the old path');
    const s = await d.signIn(OWNER);
    assert.equal(s.r, false, 'the account has no copy yet: the phone\'s data is kept and becomes the account\'s (as before)');
    assert.equal(JSON.parse(d.ls.getItem('lowispike.v2')).xp, 5); assert.deepEqual(s.a.state(), { walled: false, syncFrozen: false });
    assert.equal(d.ls.getItem('lowi.data.owner'), OWNER.id, 'from now on the phone knows whose data this is');
    /* what marks a prepared account is only the part of the account the server writes */
    const a = d.app(); d.ls.removeItem('lowi.data.owner');
    for (const u of [{ id: 'x1', app_metadata: { lowi_prep: 'true' } }, { id: 'x1', user_metadata: { lowi_prep: true } }, { id: 'x1', app_metadata: {} }, { id: 'x1' }, null]) assert.equal(a.wallNeeded(u), false);
    assert.equal(a.wallNeeded({ id: 'x1', app_metadata: { lowi_prep: true } }), true);
});

test('health notes on the ordinary sign-in: the account\'s own notes come back over an empty form, and notes typed since stay', async () => {
    const stash = { cycleOn: true, lastPeriod: '2026-12-01', weight: 'OWNER-HEALTH' };
    const go = async health => { const d = device(); d.cloud[OWNER.id] = { 'lowispike.v2': JSON.stringify({ xp: 4321 }) }; d.ls.setItem('lowi.health.' + OWNER.id, JSON.stringify(stash)); d.ls.setItem('lowispike.v2', JSON.stringify(health === undefined ? { xp: 1 } : { xp: 1, health })); await d.signIn(OWNER); return JSON.parse(d.ls.getItem('lowispike.v2')); };
    assert.deepEqual((await go(BLANK)).health, stash, 'a guest\'s empty form does not win');
    assert.deepEqual((await go({})).health, stash); assert.equal((await go(BLANK)).xp, 4321);
    for (const typed of [{ cycleOn: true }, { lastPeriod: '2026-12-20' }, { weight: '70' }, { manualPhase: 'luteal' }, Object.assign({}, BLANK, { cyc: Object.assign({}, BLANK.cyc, { days: { '2026-12-20': 1 } }) }), Object.assign({}, BLANK, { cyc: Object.assign({}, BLANK.cyc, { setup: true }) })])
        assert.deepEqual((await go(typed)).health, typed, 'notes somebody typed on this phone since stay: ' + JSON.stringify(typed).slice(0, 60));
    /* no notes put by for this account: as before */
    const d = device(); d.cloud[OWNER.id] = { 'lowispike.v2': JSON.stringify({ xp: 4321 }) }; d.ls.setItem('lowi.health.' + PREP.id, JSON.stringify({ weight: 'LENA-HEALTH' })); d.ls.setItem('lowispike.v2', JSON.stringify({ xp: 1, health: BLANK })); await d.signIn(OWNER);
    assert.deepEqual(JSON.parse(d.ls.getItem('lowispike.v2')).health, BLANK, 'another account\'s notes are never given to this one');
});

test('sign-out wipes the account\'s keys outside the two prefixes too', () => {
    assert.ok(SYNC.synced('lowi_fast_v1') && SYNC.synced('lowi_r3w_v1'), 'both are part of the backup');
    assert.match(html, /const acctKey = k => \{ try \{ return !!\(window\.LowiSyncCore && LowiSyncCore\.synced\(k\)\); \} catch\(e\)\{ return false; \} \};/);
    assert.ok(WIPE);
    const d = device(); d.session = OWNER; fill(d, ownerData()); d.ls.setItem('not.ours', 'stays'); d.app().signOut();
    assert.deepEqual(Object.keys(d.ls).sort(), ['lowi.health.' + OWNER.id, 'lowi.theme', 'lowispike.lang', 'not.ours']);
});

test('a guest who signs up owns what lies on this phone: the next app start does not empty it', () => {
    const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
    const at = html.indexOf('async function doSignup(form){'), body = html.slice(at, html.indexOf('async function doSignin(form){', at));
    /* only the guest upgrade claims the phone's data; a sign-up while another real account is signed in does not */
    const up = body.indexOf('updateUser({ email: em, password: pw'), other = body.indexOf('} else {', up), mark = body.indexOf('localStorage.setItem("lowi.data.owner", r.data.user.id)');
    assert.ok(up > 0 && mark > up && mark < other);
    assert.strictEqual(body.split('lowi.data.owner').length - 1, 1);
});
