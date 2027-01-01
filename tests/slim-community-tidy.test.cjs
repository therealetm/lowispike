'use strict';
/* Oct 28 2026 slim structure batch 7 (Emmanuel: "Ich möchte, dass du jetzt alles umsetzt"): Community clean-up, conservative.
   C-08: welcome and the community rules are one card (4 steps, "I agree" under the rules).
   C-06: chat settings live in Profile only (Profil › Dein Auftritt), the Community menu has no second Chat settings row.
   Kept: the tabs, the galaxy and Affiliates. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const js = fs.readFileSync(path.join(__dirname, '..', 'community-rooms-ui.js'), 'utf8');
const me = fs.readFileSync(path.join(__dirname, '..', 'community-me.js'), 'utf8');

test('C-08: the rules are one page (since 1 Jan 2027 without any step or question)', () => {
    assert.match(js, /<ol class="rm-ob-rules">/);
    assert.match(js, /\['obR1','obR2','obR3','obR4','obR5'\]/);
    assert.doesNotMatch(js, /aria-valuemax="4"|data-ob="next"|data-q=/);
});

test('C-06: no Chat settings row in the Community menu, Profile keeps the way in', () => {
    const m = js.slice(js.indexOf('function menuItems()'), js.indexOf('function paintMenu()'));
    assert.doesNotMatch(m, /it\.push\(\['settings'/);
    assert.match(m, /it\.push\(\['welcome'/, 'Welcome & rules stays in the menu');
    /* Oct 29 2026 settings hub: the Community name opens the one settings page instead of this menu; its Your presence row is the
       one way into LowiCommunity.settings, and with #pfBtn gone the menu would list no Profile row either */
    assert.match(js, /a==='menu'[\s\S]{0,900}LowiCommunityMe\.open\(\)/, 'the Community name opens the settings page');
    assert.match(me, /\{ key: 'circle', ids: \['presence'/, 'the settings page has the presence row that opens LowiCommunity.settings');
});
