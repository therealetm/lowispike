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

test('every Workout Lab page plays in the stage of its widget: the same element moved in, given back when it ends', () => {
  assert.match(WARD, /const PLAYER_IN = true;/);
  for (const k of ['player', 'mirror', 'coach', 'finish']) assert.match(WARD, new RegExp("\\['" + k + "', \\(\\) => "), k + ' is on the stage');
  assert.match(WARD, /n\.setAttribute\('data-w3emb', k\); ps\.appendChild\(n\);/, 'moved in, listeners, camera and timers stay');
  assert.match(WARD, /function unstage\(k, n\) \{/);
  assert.match(WARD, /const hosts = \(\) => PLAYER_IN && isOpen\(\) && embOn\('move'\) && !!\(body && body\.querySelector\('\[data-slot="player"\]'\)\);/);
  assert.match(WARD, /if \(rs\.some\(r => Array\.prototype\.some\.call\(r\.addedNodes, n => n\.nodeType === 1 && n\.matches && n\.matches\(STAGE_SEL\)\)\)\) dock\(\);/, 'a page that was just made is docked at once');
  assert.match(WARD, /W\.LowiWardV3 = \{[^}]*dock, hosts,/);
  /* the widget room closed: a coach page or a celebration still there goes back on full screen */
  assert.match(WARD, /for \(const n of \[D\.querySelector\('\.co-ov'\), D\.querySelector\('\.mf-celebrate'\)\]\) if \(n && el && el\.contains\(n\)\)/);
});

test('the player opened from the widget room does not hide the app or fly the world', () => {
  assert.match(MP, /inline = !!\(W\.LowiWardV3 && W\.LowiWardV3\.hosts && W\.LowiWardV3\.hosts\(\)\); if \(inline\) W\.LowiWardV3\.dock\(\);/);
  assert.match(MP, /if \(!inline\) \{ H\.classList\.add\('mp-on'\); worldEnter\(\); \}/, 'full screen stays as it was outside the widget room');
});

test('one step back: Escape and the phone\'s Back close the page on the stage, not the widget room', () => {
  assert.match(WARD, /if \(\(ps && ps\.children\.length\) \|\| el\.querySelector\('\.gy-card'\) \|\| D\.querySelector\('\.mf-celebrate'\)\) return;/);
  assert.match(WARD, /Date\.now\(\) - \(stage\.off \|\| 0\) < 1500\) return;/, 'the Back that closed the page is that one step');
  assert.match(WARD, /if \(e\.key === 'Escape' && isOpen\(\)\) soon\(\);/);
  assert.match(WARD, /W\.addEventListener\('popstate', \(\) => \{ if \(isOpen\(\)\) soon\(\); \}\);/);
  assert.match(WARD, /const st = emb\.stageK && body\.querySelector\('\.gy-st\[data-k="' \+ emb\.stageK \+ '"\]'\);/, 'back to the machine that was tapped');
  assert.match(WARD, /if \(now && key !== emb\.pageKey\)/, 'each new page starts at the top of the window');
});

test('the player\'s look reaches inside the widget room: every #app #mv-player rule has a #rdWard3 twin', () => {
  for (const f of ['move-player.css', 'gym-player.css']) {
    const css = R(f).replace(/\/\*[\s\S]*?\*\//g, '');
    const sels = [];
    css.replace(/([^{}]+)\{/g, (m, s) => { sels.push(s.trim()); return m; });
    let n = 0;
    for (const s of sels) {
      if (!s.includes('#app #mv-player')) continue;
      n++;
      for (const part of parts(s).filter(x => x.includes('#app #mv-player'))) {
        assert(s.includes(part.replace('#app #mv-player', '#rdWard3 #mv-player')), f + ': no twin for ' + part);
      }
    }
    assert(n > 20, f + ' has its player rules');
  }
});

test('the stage is a window in the widget room\'s teal glass, sized to the screen, with 44 px touch targets', () => {
  const b = stageBlock();
  assert(b.length > 2000, 'the stage block is there');
  assert.match(b, /#rdWard3\{--w3-stage-h:clamp\(340px,calc\(100dvh - env\(safe-area-inset-top,0px\) - env\(safe-area-inset-bottom,0px\) - 150px\),720px\)\}/);
  assert.match(b, /#mv-player\.mp\[data-w3emb\]\{[^}]*height:var\(--w3-stage-h\)!important/);
  assert.match(b, /#mmOv\[data-w3emb\]:has\(>\.mm-stage\[hidden\]\)\{height:auto!important\}/, 'the chooser and the set-up are as tall as they are');
  assert.match(b, /\.mf-celebrate\[data-w3emb\]\{position:absolute!important;inset:0!important/, 'the celebration lies over the page it ends');
  assert.match(b, /\.co-ov\[data-w3emb\] \.co-foot\{position:static!important/, 'no sticky footer under the tabs');
  assert.match(b, /\.gy-card \.gy-x\{width:44px!important;height:44px!important/);
  assert.match(b, /\.co-ov\[data-w3emb\] \.co-x\{[^}]*width:44px;height:44px/);
  assert.match(b, /\.kg-sheet\.kg-sheet>\.kg-sh-h\{background:#0f3844!important/, 'the fridge pages lose the old black bar');
  /* every rule is scoped to the widget room; every colour rule is left alone by the Dark look's rewriter */
  const rules = b.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '').match(/[^{}]+\{[^}]*\}/g) || [];
  assert(rules.length > 60);
  for (const r of rules) {
    const sel = r.slice(0, r.indexOf('{')).trim(), body = r.slice(r.indexOf('{'));
    assert(parts(sel).every(s => s.includes('#rdWard3')), 'scoped: ' + sel.slice(0, 80));
    if (/(^|[;{])(background|color|border-color)\s*:/.test(body)) assert(parts(sel).every(s => s.includes(':not([data-tb-keep])')), 'kept teal under Dark: ' + sel.slice(0, 80));
  }
  assert.match(b, /--nm-|#6FE2D2|#1A3D4A/, 'the norm\'s accent and active colours');
});

test('reduced motion: the stage adds no animation of its own', () => {
  const b = stageBlock().replace(/\/\*[\s\S]*?\*\//g, '');
  assert(!/animation\s*:\s*(?!none)/.test(b), 'no new animation');
  assert(!/@keyframes/.test(b));
});

/* 14 Dec 2026, integration review: Mirror's "Camera on, stays on this device" wrapped onto the camera picture inside the widget, the
   camera's instruction showed half a third line at 320 px, and the done panel said "About 1 minutes" */
test('Mirror in the widget: one-line status under the title, a whole two-line instruction on small phones, "1 minute"', () => {
  const css = CSSW;
  assert.match(css, /#rdWard3 #mmOv\[data-w3emb\] \.mm-title small\{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;font-size:12px!important/);
  assert.match(css, /@media \(max-width:360px\)\{html\.mm-cam:not\(\[data-tb-keep\]\) #rdWard3 #mmOv\[data-w3emb\] \.mm-pill\{font-size:13px!important/);
  const js = MM;
  assert.match(js, /\+mins === 1 \? T\('About 1 minute of moving\. Your camera is off again\.', 'Etwa 1 Minute Bewegung\.[^']*', 'Más o menos 1 minuto de movimiento\.[^']*'\)/);
});
