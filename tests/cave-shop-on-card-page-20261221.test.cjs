/* 21 Dec 2026, the owner: "where is the Cava shop. It should be where the lvl of cards are. You know? The double tap on companion." */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const co = read('companion.js'), hub = read('misty-hub.js');

test('her card page (double tap on her) has the Cave shop under her forms, in three languages', () => {
  assert.match(co, /shopHTML\(\) \+ {3}\/\* 21 Dec 2026/);
  assert.match(co, /L\('Cave shop', 'Höhlen-Shop', 'Tienda de la cueva'\)/);
  assert.match(co, /L\('Plants for her cave', 'Pflanzen für ihre Höhle', 'Plantas para su cueva'\)/);
  assert.ok(co.indexOf("'<p class=\"cf-cardhint\">'") < co.indexOf('shopHTML() +   /*'), 'after the forms row');
});

test('each row opens its shop; Back from a shop comes back to the card page', () => {
  assert.match(co, /if \(k === 'garden'\) W\.LowiJellyGarden\.open\(\); else if \(k === 'aura'\) W\.LowiMistyHub\.openAura\(\);/);
  assert.match(co, /if \(shopUp\(\)\) return;/, 'Escape closes the shop first');
  assert.match(hub, /function openAura\(\) \{ if \(sheet\(\)\) close\(\); onlyNext = true; return openSec\('aura'\); \}/);
  assert.match(co, /if \(planting\) close\(\); else \{ V\.ov\.style\.display = '';/, 'planting frees Home, else the page is back');
});

test('the Aura shop can open alone, and a section asked for really opens', () => {
  assert.match(hub, /if \(only && sec\) return '<div class="mh mh2 cme cme-in mh-only" id="mistyHub"/);
  assert.match(hub, /const back = only \? '' : /);
  assert.match(hub, /else \{ const keep = sec; open\(\); sec = keep; repaint\(\); \}/);
});
