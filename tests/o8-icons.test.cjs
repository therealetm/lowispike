// 29 Nov 2026 (Emmanuel, his dad's Xiaomi: "The symbols are still black? ... make them all white like on iPhone"): the cart, drop, runner
// and timer were a white box cut out by a CSS mask, which that phone's own dark mode darkened; they are now inline SVG lines like the
// chat, moon and camera icons.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('every Home ring icon is an inline line drawing in white, not a masked white box', () => {
  const js = R('o8-icons.js'), h = R('index.html');
  for (const k of ['fuel', 'water', 'move', 'gap']) assert.match(js, new RegExp("'" + k + "'\\]"), k);
  assert.match(js, /replace\(\/stroke='black'\/g, "stroke='currentColor'"\)/);
  assert.match(js, /\.o8-has-l::before\{content:none!important;display:none!important\}/);
  assert.match(h, /<script src="home-orbit-v2\.js\?v=[^"]+"><\/script>\n<script src="o8-icons\.js\?v=/);
  assert.match(R('sw.js'), /"o8-icons\.js"/);
});
