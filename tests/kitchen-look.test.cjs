'use strict';
/* 9 Dec 2026 (Emmanuel: "the kitchen branding colors doesn't fit our overall thing"): the kitchen uses the app's shared design tokens
   (lowi-design.css) like Water and Gap: frosted blue glass, system type, the kitchen's one accent. Brass, walnut and serif titles are gone. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = R('fridge-kitchen.css'), js = R('fridge-kitchen.js'), ld = R('lowi-design.css'), html = R('index.html');
const at = css.indexOf('9 Dec 2026: the kitchen in the app\'s own look'), layer = css.slice(at);

test('the kitchen root opts into the design system as the kitchen door', () => {
  assert.match(js, /ov\.id = 'kgOv'; ov\.className = 'kg'; ov\.setAttribute\('data-ld-door', 'kitchen'\)/);
  assert.match(ld, /\[data-ld-door="kitchen"\]\s*\{ --ld-accent:/);
  /* changed 1 Jan 2027 (the owner: "nuke it ... simplify it"): the kitchen, its games and the old supermarket are not loaded any more; their files stay, parked */
  for (const x of ['fridge-kitchen.css', 'fridge-kitchen.js']) { assert.ok(require('fs').existsSync(require('path').join(__dirname, '..', x)), x + ' stays in the repository'); assert.ok(!html.includes('"' + x + '?v=') && !require('fs').readFileSync(require('path').join(__dirname, '..', 'sw.js'), 'utf8').includes('"' + x + '"'), x + ' is neither loaded nor cached'); }
});
test('the look layer is last and is built from the shared tokens, with no brass, walnut or serif', () => {
  assert.ok(at > 0, 'the 9 Dec layer exists');
  assert.ok(css.indexOf('/* ----------', at + 10) < 0, 'nothing comes after it that could paint the old colours back');
  assert.match(layer, /^\.kg \{ background: var\(--ld-frost\); background-color: var\(--ld-bg\); color: var\(--ld-ink\); font-family: var\(--ld-font\);/m);
  ['--ld-glass-fill', '--ld-glass-flat', '--ld-rim', '--ld-accent', '--ld-on-accent', '--ld-ink-2'].forEach(t => assert.ok(layer.includes('var(' + t), t));
  const body = layer.slice(layer.indexOf('*/') + 2);
  ['#d9b26a', '#f0d79f', '#c99a4b', '#f3d99c', '#8f6a26', '#2b251c', '#17130e', '#6b4428', '#c9bca5', '#b8ab95', '217, 178, 106', 'serif'].forEach(x =>
    assert.ok(!body.includes(x), 'no ' + x + ' in the new layer'));
});
test('every surface the kitchen opens is covered: top bar, fridge, cupboard, counter, buttons, market, cooking, sheets, challenge', () => {
  ['.kg-x', '.kg-title', '.kg-pill', '.kg-fbody', '.kg-pantry', '.kg-pin', '.kg-counter', '.kg-bar', '.kg-rb span', '.kg-plank', '.kg-cart', '.kg-go',
    '.kg-tray', '.kg-rec', '.kg-ticket', '.kg-cb', '.kg-q', '.kg-sheet', '.kg-sh-h', '.kg-chip.on', '.kg-sp4', '.kg-pop', '.kg-chal .cwk-card', '.kg-chalb', '.kg-find']
    .forEach(s => assert.ok(layer.includes(s), s));
  /* the serif title rules before the layer are all overridden by it */
  ['.kg-title', '.kg-aisle h3', '.kg-q', '.kg-chalb b', '.kg-chal h3'].forEach(s => assert.ok(new RegExp(s.replace(/[.*]/g, '\\$&') + '[^{]*\\{[^}]*var\\(--ld-font\\)').test(layer), s + ' uses the system font'));
  assert.match(layer, /@media \(prefers-reduced-motion: reduce\) \{ \.kg-glow span, \.kg-cb\.kg-glow, \.kg-apb\.kg-want \{ animation: none !important; \} \}/);
});
