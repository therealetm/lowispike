'use strict';
/* 1 Jan 2027, the owner: "The wall that you need to pay needs to be way better and way more impressive ... like a mini landing page ... with VSL section and
   so many previews and examples", and "a card of everything you can use for free". DECISIONS.md "The pay page is a small landing page". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PW = require('../studio/paywall.js'), js = R('studio/paywall.js'), css = R('studio/paywall.css');
test('every word of the page in three languages, short, without a promise nobody can keep', () => {
  for (const [k, a] of Object.entries(PW.TX)) { assert.strictEqual(a.length, 3, k); assert.ok(a.every(s => s && s.length <= 80), k + ': short'); }
  assert.doesNotMatch(JSON.stringify(PW.TX), /guarantee|go viral|get rich|followers|passive income/i);
});
test('the price of a day is rounded up, never down', () => {
  assert.strictEqual(PW.perDay(27700), 1000); assert.strictEqual(PW.perDay(9900), 400); assert.strictEqual(PW.perDay(3000), 100); assert.strictEqual(PW.perDay(0), 0);
});
test('the film plays after a tap only, can be paused, and stops with the page', () => {
  assert.match(js, /data-pw="film"/); assert.match(js, /function filmTap\(\) \{ if \(FILM >= 0\) \{ filmStop\(\);/);
  assert.match(js, /PREVIEW = !!preview; filmStop\(\);/); assert.match(js, /PREVIEW = false; filmStop\(\); \}/); assert.doesNotMatch(js, /autoplay/);
  for (let i = 1; i <= 6; i++) assert.ok(PW.TX['f' + i], 'scene ' + i);
});
test('price and button stand in a bar that never scrolls away; Not now is at the top', () => {
  assert.match(css, /\.pw-bar\{flex:none;/); assert.match(css, /\.pw-scroll\{flex:1 1 auto;min-height:0;overflow:auto;/);
  assert.ok(js.indexOf('pw-no" data-pw="x"') < js.indexOf('id="pwh"'));
});
test('the card says what is free and what is for members, and it is true', () => {
  assert.match(js, /box\('b-a', 'a0', \['a1', 'a2', 'a3'\], 'freeT'\)/); assert.match(js, /box\('b-c', 'c0'/);
  /* the food video, the School's first lesson and a look at the Studio are free for real */
  assert.ok(!PW.USE.some(x => /pfood/.test(x))); assert.ok(!PW.USE.includes('[data-h="school"]'));
  assert.match(R('DECISIONS.md'), /Members get four shares/);
});
test('only the app\'s own pictures, and they exist', () => {
  const pics = [...js.matchAll(/'((?:\.\.\/fy-img\/)?[a-z_-]+\.webp)'/g)].map(m => m[1]); /* later that day: the painted dishes are out (the owner: "Don't use them ever again") */ /* night: five different real food photos instead of five times the same bowl sign (the owner: "why are there so many images repeating?") */ assert.strictEqual(pics[0], 'school-teacher.webp'); assert.strictEqual(pics.length, 6); assert.strictEqual(new Set(pics).size, 6); for (const f of pics.slice(1)) assert.ok(require('../eat-pics.js').HAVE.includes(f.replace(/^.*\/|\.webp$/g, '')), f);
  for (const f of pics) assert.ok(fs.existsSync(path.join(__dirname, '..', 'studio', f)), f);
});
