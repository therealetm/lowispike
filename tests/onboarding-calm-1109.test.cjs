'use strict';
/* Nov 9 2026 (Emmanuel, from people who tried it: "wenn man das öffnet, ist man direkt overwhelmed ... a bit confused. But the goal of the
   onboarding was not to overwhelm them"; the video is out of date). One thing per screen. Browser check (Chromium 393 x 852, German):
   iPhone Safari first screen: walkthrough, one line, heading, "Hab ich hinzugefügt" on the first view (no device chooser, no "Gezeigt",
   no video pill, no long reason); app start: companion, headline, one line, Loslegen; name: bubble, field, button; Create account has
   its back button again; setup: birthday with "Mehr (optional)" folded, companion reveal, then goals with "Mehr über dich (optional)". */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = read('onboarding-calm.css'), html = read('index.html'), hs = read('herb-start.js');

test('first screens: one headline, one line, the next step; the rest is hidden, the outdated video pill too', () => {
  /* test changed, why (Nov 9 2026, later the same day): the video was remade from today's app (37 s, German + English), so the app's
     first screen shows it again as one small pill (tests/tour-video-1109); the browser's install screen keeps it hidden */
  for (const sel of ['.r2-start.a1-first .ig-pick', '.r2-start.a1-first .ig-sel', '.r2-start.a1 .a1-qt', '.r2-start.a1-first .a1-why', '.r2-start.hs[data-hs-step="0"] .hs-over', '.r2-start.hs[data-hs-step="0"] .hs-habits'])
    assert.ok(css.includes(sel), sel);
  assert.ok(!/\.r2-start\.hs \.hs-qt \{ display: none/.test(css), 'the step 0 pill is not hidden any more');
  assert.match(css, /\.r2-start\.a1-first \.ig-stage \{ min-height: 0; max-height: 46vh; \}/, 'the button stays on the first view');
  assert.match(hs, /plantP:'Jede gesunde Gewohnheit l\\u00e4dt deinen Begleiter auf\.'/);
  assert.match(hs, /ask:'Hi! Ich bin dein Begleiter\. Wie hei\\u00dft du\?'/, 'Begleiter, not Lichtwesen');
  assert.match(html, /<link rel="stylesheet" href="install-guide\.css\?v=[^"]+">\n<link rel="stylesheet" href="onboarding-calm\.css\?v=/);
  assert.ok(read('sw.js').includes('"onboarding-calm.css"'));
});

test('Create account keeps its own back button (the round bottom button never takes controls inside the start gate)', () => {
  assert.match(read('bottom-close.js'), /const NEVER = '#r2gate \*,/);
});

/* rewritten 30 Dec 2026 (DECISIONS.md "one page to get in"): the switch between the long and the calm setup is gone, only the calm one is
   left and it stands on the page the person is on already. Time of birth and personality type are not asked at all any more. */
test('setup after the account: birthday, the companion, what you want; extras fold; photo and shopping rhythm are not asked', () => {
  assert.doesNotMatch(html, /OB_CALM|obShop\(|data-r2o="shop|data-r2o="photo|r2ob-btime/, 'no second setup hides in the code');
  const a = html.indexOf('function paintOb(){'), paint = html.slice(a, html.indexOf('function saveOb(final){', a));
  assert.ok(a > 0);
  assert.match(paint, /if \(!ob\.step\) \{ bdayPage\(el, /, 'first the birthday');
  assert.match(paint, /if \(n\) ob\.name = n; obBorn\(\); \} \}\); obHead\("bday"\); return; \}/, 'then the companion is born');
  assert.match(paint, /\+ obW \+ '<details class="r2-more"' \+ \(ob\.moreOpen \? ' open' : ''\) \+ '><summary>More about you \(optional\)<\/summary>/, 'then what you want, the rest folded');
  assert.equal((paint.match(/data-r2o="/g) || []).length, 1, 'one button: Next');
  assert.ok(html.includes('["More about you (optional)", "Mehr über dich (optional)", "Más sobre ti (opcional)"]'));
  assert.match(html, /'<button type="button" class="od-btn pri od-bdgo" id="r2obGo">' \+ esc\(bdx\("go"\)\) \+ '<\/button><p class="od-fine">' \+ esc\(o\.note \|\| bdx\("card"\) \+ " " \+ bdx\("med"\)\)/, 'what is shared on the Community card is said on the birthday page, outside any fold');
  assert.match(html, /card: "Auf deiner Karte stehen nur Tag und Monat, nie das Jahr\."/);
  assert.match(css, /\.r2-ob \.r2-sign\.empty \{ display: none; \}/);
});

test('the "Eigenes, z. B. ..." fields are round like every other field and chip in the setup (they had square corners)', () => {
  assert.match(html, /\.r2-ownadd input\{flex:1;min-width:0;height:46px;font-size:16px;border-radius:16px;padding-left:14px;box-sizing:border-box\}/);
  assert.match(html, /\.r2-fl input\{width:100%;box-sizing:border-box;height:52px;border-radius:16px;/, 'the same 16 px as the other fields');
});
