'use strict';
/* Oct 22 2026 (Emmanuel: "remove the explore things and have the more important things in there"): the profile hub (community-me.js)
   drops Explore, carries the Settings (Day/night, Look & sound, Language, Tutorial, Account, Delete account at the bottom, version),
   leaves World sound out (it lives inside Look & sound), and every way to the old Settings sheet opens the hub. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const SS = require('../home-settings-sleep-v2.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'community-me.js'), 'utf8');
const SSJS = fs.readFileSync(path.join(__dirname, '..', 'home-settings-sleep-v2.js'), 'utf8');
globalThis.LowiHomeSettingsSleepV2 = SS;
delete require.cache[require.resolve('../community-me.js')];
const M = require('../community-me.js');

/* Oct 29 2026 settings hub (Emmanuel: "alles bei Community ... sinngemäß, richtig sortiert ... so wie Apple iOS", "doppelt gemappt ...
   alles in einer Seite"): ONE settings page, iOS style. Your picture card on top opens Your details (so Profile, Weight & BMI and
   Account are no rows of their own), then You, Circle, App, Help & info, Delete account alone at the bottom. Each id once. */
test('settings page groups: You, Circle, App, Help & info, then Delete account alone at the bottom; no Explore', () => {
    const g = M.groups(() => true);
    assert.deepStrictEqual(g.map(x => x.key), ['you', 'circle', 'settings', 'help', 'danger']);
    /* Dec 3 2026 (test changed, why): owner "nobody uses My day": Support LOWiSPIKE (Stripe pay what you want) takes its place, My day is hidden */
    assert.deepStrictEqual(g[0].ids, ['support', 'swaps', 'glow', 'cycle', 'todo']);
    /* 23 Dec 2026 (test changed, why): owner "jetzt brauche ich das ja nicht mehr in der App drin": the Secret Santa row is gone again */
    assert.deepStrictEqual(g[1].ids, ['presence', 'people', 'posts', 'invite']);
    /* Nov 5 2026 (test changed, why): owner Phase B item 4, Körperklang (World sound panel) and VR stay reachable from Settings */
    /* Nov 5 2026 (test changed, why): Still galaxy battery-save row (galaxy-still.js) sits right under the theme row */
    /* Nov 5 2026 (test changed, why): owner "can't even turn off the aura": Aura on/off row (world-home.js setAuraOn) under Still galaxy */
    /* Nov 5 2026 (test changed, why): owner "just have the app theme be inside of the time of day and weather": one look row 'sky' first */
    /* 27 Dec 2026 (test changed, why): owner "the menu bar below, I want to be able to move things": 'tabOrder' is the last app setting (how to move a tab, and put every bar back) */
    assert.deepStrictEqual(g[2].ids, ['sky', 'galaxyStill', 'aura', 'language', 'notifications', 'look', 'worldSound', 'vr', 'tabOrder']);
    assert.deepStrictEqual(g[3].ids, ['tutorial', 'feedback', 'feedbackInbox', 'rules', 'about']); /* Dec 3 2026 (test changed, why): support moved up to You */ /* Nov 5 2026 (test changed, why): Emmanuel asked for a feedback form in Settings + an owner-only Feedback inbox (feedback.js) */
    assert.deepStrictEqual(g[4].ids, ['deleteAccount'], 'Delete account is last, on its own');
    const all = g.flatMap(x => x.ids); assert.strictEqual(new Set(all).size, all.length, 'every row once');
    for (const id of ['me', 'body', 'account', 'catchUp', 'foryou', 'care', 'workouts', 'map', 'gift', 'hunt']) assert.ok(!all.includes(id), id + ' is not a row');
    assert.deepStrictEqual(M.groups(id => id !== 'presence')[1].ids, ['people', 'posts', 'invite'], 'no presence row without the Community sheet');
    assert.deepStrictEqual(SS.COMMUNITY_PLACES.places, [], 'no Explore section');
    assert.deepStrictEqual(M.groups(id => id === 'about').map(x => x.key), ['help'], 'empty groups drop');
});

test('every former Explore place says where it is reached now; no More places row', () => {
    for (const id of ['foryou', 'care', 'workouts', 'gift', 'hunt']) assert.ok(typeof SS.EXPLORE_MOVED[id] === 'string' && SS.EXPLORE_MOVED[id].length > 3, id);
    assert.deepStrictEqual(SS.EXPLORE_LIGHT, [], 'no folded More places row');
    assert.ok(!/data-cme="more"/.test(SRC), 'no More places row in the settings page');
});

test('the old Settings sheet is a fallback: show(page) opens the hub first', () => {
    assert.match(SSJS, /if \(kind === 'page'\) \{ const M = root\.LowiCommunityMe; if \(M && fn\(M, 'open'\)\)/);
    assert.ok(!/data-cme="settings"/.test(SRC), 'no gear in the hub that would open itself');
});

test('the hub renders Settings rows: Day/Dark/Night/Auto choice, EN/DE/ES, red Delete account that asks first, version line', () => {
    /* Nov 5 2026 (test changed, why): the Day/Dark/Night/Auto choice lives in the sheet the look row opens (atmosphere.js) */
    assert.match(SRC, /data-cme="sky" aria-haspopup="dialog"/); assert.match(SRC, /data-cme-look/); assert.doesNotMatch(SRC, /cme-themerow/);
    /* changed 24 Dec 2026 (frame, the owner: "the settings buttons and all that weird buttons"): the languages are written out
       (English, Deutsch, Espa\u00f1ol), each button in its own language */
    assert.match(SRC, /data-lang="' \+ x\[0\] \+ '" lang="' \+ x\[0\] \+ '"/);
    assert.match(SRC, /const LANG_NAMES = \[\['en', 'English'\], \['de', 'Deutsch'\], \['es', 'Espa\\u00f1ol'\]\];/);
    assert.match(SRC, /cme-row cme-danger" data-cme="deleteAccount" aria-haspopup="dialog"/);
    assert.match(SRC, /data-cme="delGo"/); assert.match(SRC, /data-cme="delCancel"/);
    /* Oct 25: deleteAccount() returns true, 'owner' or false; only true (the server's ok) clears the phone */
    assert.match(SRC, /const r = await s\.deleteAccount\(\); if \(r === true\) return;/, 'only the server ok clears the phone');
    assert.match(SRC, /cme-ver/);
    assert.match(SSJS, /deleteAccount: \(\) => serverDelete\(\)/);
});

test('a hold that opened the hub cannot close it or press a row when the finger lifts', () => {
    /* 9 Dec 2026: the backdrop that closed on a click is gone (Settings is a full page, no scrim); the guard stays on the page */
    assert.match(SRC, /pg\.addEventListener\('pointerdown', arm, true\)/);
    assert.match(SRC, /if \(!armed && e\.detail !== 0\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); return; \}/);
});

test('EN, DE and ES carry every label; no footer tip about holding the bubble (the hold does nothing now)', () => {
    for (const l of ['en', 'de', 'es']) for (const k of Object.keys(M.TX.en)) assert.ok(k in M.TX[l], l + ' ' + k);
    assert.ok(!/cme-tip/.test(SRC), 'no hold tip');
});

/* Dec 3 2026 (Emmanuel: support link where people see it, in place of My day): a real link to the live Stripe page, honest words */
test('Support LOWiSPIKE: first row of You, real Stripe link, says it buys no credits, hidden in store builds', () => {
    assert.strictEqual(M.SUPPORT_URL, 'https://donate.stripe.com/14A7sMe8CchU9e23Gb4ZG05');
    assert.ok(/<a class="cme-row cme-support" data-cme="support" href="' \+ SUPPORT_URL \+ '" target="_blank" rel="noopener">/.test(SRC));
    assert.ok(/if \(b\.getAttribute\('data-cme'\) === 'support'\) return;/.test(SRC), 'the tap is not swallowed');
    assert.ok(/if \(id === 'support'\) return !root\.LIS_NATIVE;/.test(SRC));
    assert.match(M.SUP.en.s, /no credits or features/); assert.match(M.SUP.de.s, /keine Credits/); assert.match(M.SUP.es.s, /sin cr/);
    assert.ok(!M.GROUPS.some(g => g.ids.includes('myday')), 'My day is hidden from Settings');
});
