'use strict';
/* Redesign A (11 Dec 2026, Mockup 1): slim frosted Talk bar, light tab row, one bubble at Home, Back everywhere + two-finger tap home. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const p1 = fs.readFileSync(path.join(root, 'redesign-p1.js'), 'utf8');
const p2 = fs.readFileSync(path.join(root, 'redesign-p2.js'), 'utf8');
const jt = fs.readFileSync(path.join(root, 'jelly-talk.js'), 'utf8');

test('rdA block loads after redesign-p2 and only styles the redesign (html.rd-p1)', () => {
  const a = html.indexOf('id="rdA-css"'), b = html.indexOf('redesign-p2.js?v=');
  assert.ok(a > b && b > 0, 'rdA after redesign-p2');
  const css = html.slice(a, html.indexOf('</style>', a));
  css.split('\n').filter(l => /\{/.test(l) && !/^\s*\.rdA-back/.test(l) && !/^\s*-webkit|^\s*border|^\s*box-shadow|^\s*<style/.test(l))
    .forEach(l => assert.match(l, /html\.rd-p1/, 'scoped: ' + l.slice(0, 60)));
});

test('the bar is slim and frosted, only voice is lit, tabs are a light row', () => {
  assert.match(html, /\.rd-bar\{[^}]*backdrop-filter:blur/);
  assert.match(html, /\.rd-i,html\.rd-p1 \.rd-i\.rd-cam\{[^}]*background:transparent/);
  assert.match(html, /\.rd-i\[data-rd="voice"\]\{[^}]*background:rgba\(255,255,255/);
  assert.match(html, /\.rd-tabs\{[^}]*background:transparent/);
});

test('one microphone in the bar: the field opts out of speak-to-type', () => {
  /* 12 Dec 2026: the field is a textarea now (it grows line by line, Mockup 2); still opted out of speak-to-type */
  assert.match(p1, /class="rd-f"><textarea class="rd-in" rows="1" data-mic="off"/);
});

test('one bubble source at Home: the greeting replaces her own chatter', () => {
  assert.match(p2, /W\.LowiJellyIdle = /);
  assert.match(jt, /typeof W\.LowiJellyIdle === 'function'/);
});

test('Back everywhere is one shared helper with a two-finger tap home', () => {
  const a = html.indexOf('id="rdA-js"'); const js = html.slice(a, html.indexOf('</script>', a));
  assert.match(js, /W\.LowiBackAll = /);
  assert.match(js, /e\.touches\.length === 2/);
  assert.match(js, /c\.contains\('rd-p1'\)/, 'only while the redesign is on');
  assert.match(js, /gate-up/, 'never over the sign-in gate');
  assert.match(js, /Zur\\u00fcck/); assert.match(js, /Atr\\u00e1s/);
  assert.doesNotThrow(() => new Function(js.replace(/^[^>]*>/, '')));
});
