'use strict';
/* Nov 8 2026 night (Emmanuel: "dieses Teilen verdeckt irgendwie diese Punkte" and "wenn ich die App öffne, dann erscheint das erstmal blau
   und dann erst Dark Mode"). Browser check: with Dark saved, <html data-black="1"> is set while the page is still loading. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Dark is on from the first paint when Dark is saved', () => {
  const tb = read('true-black.js');
  /* 30 Dec 2026 (DECISIONS.md "one readable look in every mode"): the black boxes are on in every mode, so sync() turns them on without
     asking which look is saved, and it runs at once, at the end of this script in <head>. */
  assert.match(tb, /if \(!on\) \{ on = true; H\.setAttribute\('data-black', '1'\); cache\.clear\(\); sweep\(\); \}/);
  assert.match(tb, /\n    sync\(\);\n\}\)\(\);\s*$/, 'runs right away, before the boot code');
});

test('carousel dots sit on the picture edge, not under the share button', () => {
  assert.match(read('foryou-rail.css'), /\.fy-meta \.fy-car-dots\{position:absolute;top:-82px;left:50%;right:auto;transform:translateX\(-50%\);/);
});

/* Emmanuel: "the galaxy ... rauszoomen, reinzoomen ... das stürzt ab". The 3D world no longer re-allocates its canvas during and right
   after a pinch, and stays at the floor sharpness out in the cosmos (less graphics memory on iPhone). */
test('no canvas re-allocation while zooming; floor sharpness in the cosmos', () => {
  const sc = read('body-world-3d-scene.js');
  assert.match(sc, /function zoom\(f, sx, sy\) \{\n\s+rig\.zoomAt = performance\.now\(\);[^\n]*\n\s+if \(!\(f > 0\) \|\| !isFinite\(f\)\) return;/);
  assert.match(sc, /const top = rig\.dist > rig\.maxD \* 1\.2 \? dprFloor : topNow\(\);/);
});

/* "füge mal so Vibrationen hinzu ... in the appropriate spot": a 10 ms tick (Android) or the iOS 18 switch tick on tabs, main actions,
   switches, Speichern / Teilen; lowi.haptics = '0' turns it off. */
test('haptics: where, how, and off', () => {
  const h = read('haptics.js');
  assert.match(h, /navigator\.vibrate\(10\)/);
  assert.match(h, /inp\.setAttribute\('switch', ''\)/);
  assert.match(h, /getItem\('lowi\.haptics'\) === '0'/);
  assert.match(h, /if \(!t \|\| !t\.closest \|\| !e\.isTrusted\) return;/, 'its own label click never loops');
  assert.ok(read('sw.js').includes('"share-sheet.js", "haptics.js"'));
});

/* Nibblo's swap cards in the same order as member posts: the picture whole on top, actions, then the card (nothing on the picture) */
test('Nibblo cards: picture whole, actions and card under it', () => {
  const css = read('foryou-rail.css');
  assert.match(css, /#fyFeed \.fy-slide\.fyb-slide>img\.fy-bg\{object-fit:contain!important\}/);
  assert.match(css, /#fyFeed \.fy-slide\.fyb-slide \.fy-meta\{top:calc\(100% - var\(--fyp\) \+ 58px\);/);
  assert.match(css, /#fyFeed \.fy-slide\.fyb-slide \.fy-shade\{display:none\}/);
});

/* Emmanuel: "so many pages don't have a back button. You just click on X and then it just takes [you out], and you have to start
   again". Browser check (Profile > So sehen dich andere > Profil bearbeiten): the round button says Zurück with an arrow and returns
   to the card; on the card alone it says Schließen. */
test('Back instead of closing everything', () => {
  const wh = read('world-home.js'), bc = read('bottom-close.js'), html = read('index.html');
  assert.match(wh, /if \(r\.querySelector && r\.querySelector\('\.r2-pback'\) && W\.LowiR2\.back\) W\.LowiR2\.back\(r\); else W\.LowiR2\.close\(r\);/);
  assert.match(wh, /lab = back \? T\('Back', 'Zurück', 'Atrás'\) : T\('Close', 'Schließen', 'Cerrar'\)/);
  assert.match(bc, /const KNOWN = '\.r2-pback,#secX,/);
  assert.match(bc, /\(z === topZ && \(kindOf\(el\) === 'back' \|\| !top \|\| kindOf\(top\) !== 'back'\)\)/);
  /* changed 24 Dec 2026 (one profile editor; Emmanuel: "This whole thing is still messy ... We need to unify everything"): every "Edit profile" opens
     the one list right over the screen you are on, so there is no trip to the Profile tab to come back from */
  assert.match(html, /if \(v === "edit"\) \{ editHere\(b\.getAttribute\("data-view"\) \|\| ""\); return; \}/);
  assert.match(html, /function editHere\(view\)\{ R2\.editProfile\(typeof view === "string" \? view : ""\); \}/);
});

/* Nov 8 2026 crawl (Chromium, German, every visible button on Home, Kochen, Community, Profile, and two levels deep on Profile; 0 JS
   errors): two English example chips under "Etwas anderes gegessen?" and the "you" tag next to your own name were not translated */
test('crawl finds: example chips and the "you" tag are German', () => {
  const html = read('index.html');
  assert.ok(html.includes('["Döner with fries", "Döner mit Pommes", "Kebab con patatas"]'));
  assert.ok(html.includes('["cola zero", "Cola Zero", "Coca-Cola Zero"]'));
  assert.ok(html.includes('["you", "du", "tú"]'));
});
