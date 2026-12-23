'use strict';
/* 14 Dec 2026 (Emmanuel: "When it comes to the widget, the mirroring doesn't work. The mirroring workouts don't work. It breaks or
   something ... And most of the stuff in the workout lab takes you to a different window, which I specifically said I don't want.
   Everything happens in the same window, which is the widget"):
   - the Mirror break: adopt() put the new Mirror mode overlay into a popwrap inside the machine card that was tapped; the card removes
     itself on Start (gym-room.js setTimeout(closeCard, 0)) and threw Mirror mode away; mirror-move.js kept showing that lost node, so
     every later Start opened nothing until the app reloaded.
   - every page of the Workout Lab (the player and its done screen, Mirror mode, the coach, the finish celebration) now plays inside the
     Workout Lab widget, in the stage at its top, in the widget room's teal; X / Back / Done / Escape is one step back to the machines. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const WARD = R('redesign-ward.js'), CSSW = R('redesign-ward.css'), MM = R('mirror-move.js'), MP = R('move-player.js');
/* split a selector list at its top-level commas (not the ones inside :is() / :not()) */
const parts = sel => { const out = []; let d = 0, cur = ''; for (const c of sel) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += c; } out.push(cur.trim()); return out.filter(Boolean); };
const stageBlock = () => { const i = CSSW.indexOf('14 Dec 2026: the Workout Lab\'s stage'), j = CSSW.indexOf('end of the Workout Lab\'s stage'); return CSSW.slice(CSSW.lastIndexOf('/*', i), CSSW.lastIndexOf('/*', j)); };

test('the Mirror break: a Workout Lab page never goes into a popwrap, and a lost Mirror overlay is put back', () => {
  /* changed 24 Dec 2026 (frame, the owner: "redesign it so it works"): nothing is "adopted" under a widget any more (no adopt(), no
     popwrap), so no page can land in a machine card; a page a room opens is its own full page over the room */
  assert.ok(!/function adopt\(|const POP_NEVER|className = 'w3-popwrap'/.test(WARD), 'never adopted into a machine card: nothing is adopted');
  assert.match(WARD, /const STAGE_SEL = '#mv-player,#mmOv,\.co-ov,\.mf-celebrate';/);
  assert.ok(!/pop\.els|function unpop\(/.test(WARD), 'no popwrap list left that could send a staged page back');
  assert.match(MM, /if \(ov\) \{ if \(!ov\.isConnected\) D\.body\.appendChild\(ov\); return ov; \}/, 'mirror-move.js build() re-attaches a lost overlay');
  assert.match(MM, /function open\(\) \{ build\(\); H\.classList\.add\('mm-open'\); ov\.hidden = false; stage\.hidden = true; chooser\(\); D\.addEventListener\('keydown', onKey\); wardDock\(\); \}/, 'docked at once on open');
  assert.match(MM, /hushVoice\(\);\n\s*wardDock\(\);/, 'and given back at once on close');
});

/* ===== 24 Dec 2026, the rooms redesign. The owner: "when doing the gym workouts, you don't see yourself. It doesn't really work
   accordingly. It's all very broken ... redesign it so it works. An 80-year-old person would know how to use it, and an 8-year-old."
   The 14 Dec window ("everything plays in the widget") is what made the camera picture and the figure small, so the tests below, which
   pinned that window, now pin its replacement: a page of the Workout room takes the WHOLE screen (stage() lifts the same element to
   <body>, workout-room.css lays it over everything), and its own X / Back / Done / Escape is still ONE step back to the room. The
   14 Dec repairs that still matter (the lost Mirror overlay, the same element moved, one step back) are kept and still checked. ===== */
const WK = R('workout-room.css');
test('every Workout Lab page plays in the stage of its widget: the same element moved in, given back when it ends', () => {
  assert.match(WARD, /const PLAYER_IN = false;/, '24 Dec 2026: full screen, not a window in the room');
  for (const k of ['player', 'mirror', 'coach', 'finish']) assert.match(WARD, new RegExp("\\['" + k + "', \\(\\) => "), k + ' is a staged page');
  assert.match(WARD, /if \(n\.parentNode !== D\.body\) D\.body\.appendChild\(n\);\n\s+if \(n\.getAttribute\('data-wk-full'\) !== k\) n\.setAttribute\('data-wk-full', k\);/, 'the same element is lifted to <body>: listeners, camera and timers stay');
  assert.match(WARD, /function unstage\(k, n\) \{\n\s+n\.removeAttribute\('data-w3emb'\); n\.removeAttribute\('data-wk-full'\);/);
  assert.match(WARD, /const hosts = \(\) => PLAYER_IN && isOpen\(\) && embOn\('move'\) && !!\(body && body\.querySelector\('\[data-slot="player"\]'\)\);/);
  assert.match(WARD, /if \(rs\.some\(r => Array\.prototype\.some\.call\(r\.addedNodes, n => n\.nodeType === 1 && n\.matches && n\.matches\(STAGE_SEL\)\)\)\) dock\(\);/, 'a page that was just made is staged at once');
  assert.match(WARD, /W\.LowiWardV3 = \{[^}]*dock, hosts,/);
  assert.match(WARD, /const on = isOpen\(\) && STAGE\.some\(s => \{ const n = s\[1\]\(\); return !!n && !\(el && el\.contains\(n\)\); \}\);/, 'the room and the tab bar step aside under every staged page (coach and done screen too)');
  /* the widget room closed: a coach page or a celebration still there goes back on full screen */
  assert.match(WARD, /for \(const n of \[D\.querySelector\('\.co-ov'\), D\.querySelector\('\.mf-celebrate'\)\]\) if \(n && el && el\.contains\(n\)\)/);
});

test('the player opened from the widget room does not hide the app or fly the world', () => {
  /* 24 Dec 2026: asked of isOpen() now (hosts() is false since the player is no longer hosted in the room); the player is its own
     opaque page there, so the world still does not fly and the app is not hidden under it */
  assert.match(MP, /inline = !!\(W\.LowiWardV3 && W\.LowiWardV3\.isOpen && W\.LowiWardV3\.isOpen\(\)\); if \(inline\) W\.LowiWardV3\.dock\(\);/);
  assert.match(MP, /if \(!inline\) \{ H\.classList\.add\('mp-on'\); worldEnter\(\); \}/, 'full screen stays as it was outside the widget room');
});

test('one step back: Escape and the phone\'s Back close the page on the stage, not the widget room', () => {
  assert.match(WARD, /if \(H\.classList\.contains\('w3-cover'\) \|\| Date\.now\(\) - \(cover\.off \|\| 0\) < 1500 \|\| Date\.now\(\) - \(stage\.off \|\| 0\) < 1500\) return;/, 'while a page covers the room, and just after it closed, Escape is not the room\'s');
  assert.match(WARD, /if \(!keys\.length && was\) stage\.off = Date\.now\(\);/, 'the Back that closed the page is that one step');
  assert.match(WARD, /if \(e\.key === 'Escape' && isOpen\(\)\) soon\(\);/);
  assert.match(WARD, /W\.addEventListener\('popstate', \(\) => \{ if \(isOpen\(\)\) soon\(\); \}\);/);
  /* 24 Dec 2026: the room is only hidden under the page (html.w3-cover, visibility), never rebuilt or scrolled, so it stands exactly
     where it was when the page closes; the pages inside the room and the coach's questions take Escape themselves, one step each */
  assert.match(CSSW, /html\.w3-cover #rdWard3\{visibility:hidden!important;pointer-events:none!important\}/);
  assert.match(R('gym-room.js'), /e\.preventDefault\(\); e\.stopImmediatePropagation\(\); closeCard\(\);/);
  assert.match(R('coach.js'), /if \(OB && OV\.classList\.contains\('co-onb'\) && OB\.i > 0\) \{ obRead\(\); OB\.i--; obPaint\(\); \} else ovClose\(\); \}, true\);/);
  assert.match(MM, /if \(force !== true && asking\) return keepGoing\(\);/, 'Back on "End this workout?" is one step: keep going');
});

test('the player\'s look reaches inside the widget room: every #app #mv-player rule has a #rdWard3 twin', () => {
  /* 24 Dec 2026: there are no twins any more. The player is never inside #rdWard3; ONE sheet dresses it wherever it was opened from
     (workout-room.css, cascade layer "wkfull" with !important, which beats every older sheet), and the brass sheet holds no rules. */
  assert.ok(!/\{/.test(R('gym-player.css').replace(/\/\*[\s\S]*?\*\//g, '')), 'gym-player.css holds no rules');
  assert.match(WK, /^@layer wkfull \{/m);
  const rules = WK.replace(/\/\*[\s\S]*?\*\//g, '').match(/#mv-player[^{}]*\{[^}]*\}/g) || [];
  assert(rules.length > 60, 'the player is dressed in workout-room.css');
  for (const r of rules) { const body = r.slice(r.indexOf('{') + 1, -1).trim(); if (!body || /^(-webkit-overflow-scrolling|overscroll-behavior|cursor|-webkit-tap-highlight-color|touch-action|color-scheme|-webkit-text-size-adjust)/.test(body) && !body.includes('!important')) continue; assert(/!important/.test(body), 'wins over the old sheets: ' + r.slice(0, 70)); }
  assert.ok(!/#rdWard3/.test(WK.replace(/\/\*[\s\S]*?\*\//g, '')), 'nothing here depends on being inside the room');
});

test('the stage is a window in the widget room\'s teal glass, sized to the screen, with 44 px touch targets', () => {
  /* 24 Dec 2026: the stage is the whole screen. Fixed, edge to edge, above the room's bar and the tab bar; 48 px targets; and the
     fridge's teal bar (which lived in the old stage block) is still in redesign-ward.css. */
  assert.ok(!CSSW.includes('--w3-stage-h') || /gone \(24 Dec 2026\)/.test(CSSW), 'no window height left');
  assert.ok(!/#mv-player\.mp\[data-w3emb\]|#mmOv\[data-w3emb\]|\.co-ov\[data-w3emb\]|\.mf-celebrate\[data-w3emb\]/.test(CSSW), 'no window rules left');
  assert.match(WK, /#mv-player \{ position: fixed !important; inset: 0 !important; z-index: 2147482000 !important;/);
  assert.match(WK, /#mmOv \{ position: fixed !important; inset: 0 !important; z-index: 2147483000 !important;/);
  assert.match(R('coach.css'), /\.co-ov \{ position: fixed; inset: 0; z-index: 2147482500;/);
  assert.match(R('move-finish.css'), /\.mf-celebrate \{[^}]*position: fixed; inset: 0; z-index: 2147483300;/);
  assert.match(WK, /#mv-player \.wkp-x \{ width: 48px !important; height: 48px !important;/);
  assert.match(WK, /#mmOv \.mm-ic \{[^}]*width: 48px !important; height: 48px !important;/);
  assert.match(R('coach.css'), /\.co-x \{[^}]*width: 48px; height: 48px;/);
  assert.match(CSSW, /\.kg-sheet\.kg-sheet>\.kg-sh-h\{background:#0f3844!important/, 'the fridge pages keep their teal bar');
  for (const f of ['workout-room.css', 'coach.css', 'move-finish.css']) assert.ok(!/#2a2219|#17130e|#d9b26a|#f3d99c|#ffc456|#ffe6a0/i.test(R(f)), f + ': no brown or gold');
});

test('reduced motion: the stage adds no animation of its own', () => {
  /* 24 Dec 2026: the full-screen pages switch their motion off under Reduce Motion */
  assert.match(WK, /@media \(prefers-reduced-motion: reduce\) \{ #mv-player \*, #mv-player \*::before, #mv-player \*::after \{ transition: none !important; animation: none !important; \} \}/);
  assert.match(WK, /@media \(prefers-reduced-motion: reduce\) \{ #mmOv \*/);
  assert.match(R('coach.css'), /@media \(prefers-reduced-motion: reduce\) \{ \.co-ov, \.co-avs, \.co-fig, \.co-fig2 \.m\.p \{ animation: none !important; \}/);
  assert.match(R('move-finish.css'), /@media \(prefers-reduced-motion: reduce\) \{/);
  assert(!/@keyframes/.test(WK), 'no new animation in the full-screen sheet');
});

/* 14 Dec 2026, integration review: Mirror's "Camera on, stays on this device" wrapped onto the camera picture inside the widget, the
   camera's instruction showed half a third line at 320 px, and the done panel said "About 1 minutes" */
test('Mirror in the widget: one-line status under the title, a whole two-line instruction on small phones, "1 minute"', () => {
  /* 24 Dec 2026: full screen now; the status still stays on one line under the title, and the instruction has its own row above the
     picture (never on it), tall enough for two lines */
  assert.match(WK, /#mmOv \.mm-title small \{[^}]*white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; \}/);
  assert.match(WK, /#mmOv \.mm-pill \{ grid-row: 2 !important;[^}]*position: static !important;[^}]*min-height: 44px !important;/);
  const js = MM;
  assert.match(js, /\+mins === 1 \? T\('About 1 minute of moving\. Your camera is off again\.', 'Etwa 1 Minute Bewegung\.[^']*', 'Más o menos 1 minuto de movimiento\.[^']*'\)/);
});
