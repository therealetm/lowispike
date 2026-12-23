'use strict';
/* 13 Dec 2026 (Emmanuel: "when I set my profile from male to female, I should be able to see the period thingy. Because right now I don't
   see it anywhere"): Gender is chosen right under its row in Your details (it used to jump into the Community profile, where the choice
   sat far down), through the profile's own handler; Period then shows in the Fasting widget (cycle-door.js canUse: everyone but "m"). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Gender is picked in place in Your details, four choices, written by the profile handler', () => {
  const js = R('your-details.js');
  assert.match(js, /case 'gender': gOpen = !gOpen; sig = ''; render\(\); return;/, 'a tap opens the choice under the row, no jump to another page');
  assert.match(js, /\['f', 'm', 'n', 'x'\]\.map\(k => '<button type="button" class="yd-gchip/);
  assert.match(js, /b\.setAttribute\('data-r3a', 'gender'\); b\.setAttribute\('data-v', k\);/, 'the same handler as the profile writes it');
  assert.match(js, /LowiCycleDoor\.paint\(\)/, 'the Fasting widget learns at once');
  assert.match(js, /case 'bp': fake\('data-r3a', 'bpon'\);/, 'the blood pressure switch flips in place too');
  assert.match(R('index.html'), /H\.gender = b => \{ S\.user\.gender = b\.getAttribute\("data-v"\);/);
  assert.match(R('your-details.css'), /\.yd-gchip \{ min-height: 44px;/, 'touch targets 44 high');
});

test('Period shows for everyone but a man, and the switch is in the Fasting widget', () => {
  const cy = R('cycle-door.js');
  assert.match(cy, /function canUse\(st\) \{[^}]*return genderOf\(st\) !== 'm'; \}/);
  /* changed 24 Dec 2026 (frame, the owner: "make it an interface ... a little menu bar where you can switch"): Fasting left the fourth
     tab on 19 Dec; the cycle has its own room in the bar, listed for whom it is for (cycle-widget.js canShow: not for a man) */
  assert.match(R('redesign-ward.js'), /const rooms = \(\) => ROOMS\.filter\(k => k !== 'cycle' \|\| cycleOn\(\)\);/);
  assert.ok(!/fstDoor|LowiFastDoor/.test(R('redesign-ward.js')), 'no Fasting widget in the fourth tab');
});
