'use strict';
/* 30 Nov 2026, Emmanuel: "I would like a shortcut to get to the For You, the chat, the post, the feed, the create, the circle ... right
   now when you click on the community bubble, it takes you to that place. But what if it would open those bubbles? ... so that it's
   still ... circle ... how fitting it looks like when you click on the bubble. That's important to me." */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HB = read('home-blooms-v2.js'), SS = read('home-settings-sleep-v2.js');

test('the Community bubble blooms on the same circle as the others, with the shortcuts in order, labels in three languages', () => {
    /* changed 30 Nov 2026, evening: Record and B-roll joined (Emmanuel: "shortcut bubbles in the main page") */
    /* changed 1 Dec 2026 (Emmanuel): Chat opens For You, Circle, Settings; Record / B-roll / Studio are the Create bubble (water slot) */
    assert.match(HB, /settings: 'bloom', drink: 'bloom', joy: 'bloom' \}\);/);
    const ids = [...HB.matchAll(/A\.push\(\{ id: '(c-\w+)', label: T\('([^']+)', '([^']+)', '([^']+)'\)/g)].map(m => m[1]);
    assert.deepStrictEqual(ids, ['c-create', 'c-spoken', 'c-clip', 'c-rec', 'c-room', 'c-foryou', 'c-circle', 'c-settings']); /* 1 Dec 2026, 11:30 */
    for (const k of ['foryou', 'chat', 'post', 'feed', 'rec', 'broll', 'create', 'circle']) assert.match(HB, new RegExp('\\n\\s+' + k + ": '<"), 'drawn icon ' + k);
    assert.match(HB, /const TITLES = \{ settings: \(\) => T\('Community', 'Community', 'Comunidad'\)/);
});

test('each shortcut opens the same place as its button inside Community', () => {
    assert.match(HB, /id: 'c-settings'[^\n]*LowiHomeSettingsSleepV2\.openSettings\(\)/);
    assert.match(HB, /id: 'c-circle'[^\n]*U\(\)\.setTab\(false\)/);
    assert.match(HB, /id: 'c-foryou'[^\n]*U\(\)\.showView\('fy'\)/);
    assert.doesNotMatch(HB, /id: 'c-post'|id: 'c-feed'|id: 'c-chat'/);
    assert.match(HB, /id: 'c-create'[^\n]*W\.location\.href = 'studio\/'/);
});

test('a tap on Community opens its bubbles, a second tap folds them; without the ring it opens Community as before', () => {
    assert.match(SS, /if \(k === 'settings' && !open\) \{ const B = ringBlooms\(\); if \(B\) \{ if \(B\.isOpen\(\) === 'settings'\) \{ B\.close\(\); return; \} if \(B\.open\('settings'\)\) return; \} \}/);
    assert.match(SS, /else if \(i === 'community'\) \{ close\(false\); try \{ ROUTES\.community\.run\(\); \}/, 'the fallback');
});

test('Record and B-roll on Home go straight into Studio: the Spoken camera on the next text not filmed yet, and the B-rolls', () => {
    /* 30 Nov 2026, evening, Emmanuel: "it takes too long to get to the creator bubble to record either content or post the B-roll" */
    const ACC = read('studio/accounts.js'), SP = read('studio/spoken.js');
    assert.match(HB, /id: 'c-rec'[^\n]*W\.location\.href = 'studio\/#rec'/);
    assert.match(HB, /id: 'c-spoken'[^\n]*W\.location\.href = 'studio\/#spoken'/);
    assert.match(HB, /id: 'c-clip'[^\n]*W\.location\.href = 'studio\/#clip'/);
    assert.match(ACC, /if \(h !== 'rec' && h !== 'broll' && h !== 'spoken' && h !== 'clip'\) return;/);
    /* updated 9 Dec 2026 (DECISIONS.md "9 Dec 2026: the Studio is one profile"): no Spoken section any more; #rec lands on the profile and
       opens the camera on the first part with a text not saved yet (its hook on screen, the rest as notes) */
    assert.match(ACC, /S\.setTab\('profile'\);[^\n]*\n\s*if \(h === 'rec'\) setTimeout\(function \(\) \{ if \(window\.StudioVM && StudioVM\.recNext\) StudioVM\.recNext\(\); \}, 600\);/);
    assert.match(SP, /function openNext\(\) \{ if \(!A\) return false; var l = (texts|vis)\(\); if \(!l\.length\) return false; var i = 0; for \(var k = 0; k < l\.length; k\+\+\) if \(!l\[k\]\.done\)/);
});
