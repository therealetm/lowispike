'use strict';
/* 14 Dec 2026: found by a German/Spanish walk of the main screens (not reported by a user). Since 1 Dec your profile (Feed) is drawn
   inside the Community panel, which is marked data-noi18n so people's own posts are never machine-swapped; that also kept the
   profile's own buttons and labels English in German and Spanish ("Edit profile", "Next birthday", "Same sign in the community" ...).
   Now the nearest marker wins: #fyProf opts back in (data-i18n) and the people's own words in it (name, bio, post grid) opt out. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const H = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the dictionary walker lets the nearest marker decide (data-i18n inside data-noi18n is translated)', () => {
  const i = H.indexOf('function doNode(n){');
  const body = H.slice(i, i + 900);
  assert.match(body, /closest\("script,style,textarea,\[data-noi18n\],\[data-i18n\]"\)/);
  assert.match(body, /\(mk && !mk\.hasAttribute\("data-i18n"\)\)\) return;/);
  /* the same rule, run on a tiny tree of markers */
  const decide = chain => { const mk = chain.find(m => m); return !(mk && mk !== 'i18n'); };
  assert.strictEqual(decide([null, 'i18n', 'noi18n']), true, 'profile label inside the Community panel is translated');
  assert.strictEqual(decide(['noi18n', 'i18n', 'noi18n']), false, 'a name inside the profile stays as written');
  assert.strictEqual(decide([null, null, 'noi18n']), false, 'the rest of the panel stays as before');
  assert.strictEqual(decide([null, null]), true, 'everything else as before');
});

test('your Feed profile opts in, and the people\'s own words in it opt out', () => {
  assert.ok(H.includes('\'<div id="fyProf" class="fy-ig" data-i18n>\''), 'Instagram-style Feed profile');
  assert.ok(H.includes('\'<div id="fyProf" data-i18n>\''), 'fallback profile');
  assert.strictEqual((H.match(/<div class="fy-pgrid" data-noi18n>/g) || []).length, 3, 'the post grid in every layout (changed 20 Dec 2026, profile-one: + the Feed tab as the person page)');
  assert.ok(H.includes('\'<div id="fyProf" class="fy-ig pp-own" data-i18n><div data-pp-feed="head"></div>\''), 'the Feed tab as the person page opts in too');
  assert.ok(H.includes("name: '<span data-noi18n>' + esc(p.n) + '</span>'"), 'the member name');
  assert.ok(H.includes('<p class="r3-bio" data-noi18n>'), 'the bio');
  assert.ok(!/'<div id="fyProf"( class="fy-ig")?>'/.test(H), 'no profile root without the opt-in');
});

test('the option buttons under your profile speak Spanish too, and the level card label all three', () => {
  const m = H.match(/const FOPTS = (\[\[.*?\]\]);/);
  assert.ok(m, 'FOPTS');
  const rows = JSON.parse(m[1]);
  assert.strictEqual(rows.length, 7);
  rows.forEach(r => { assert.strictEqual(r.length, 4, r[0]); r.forEach(x => assert.ok(x && typeof x === 'string')); });
  assert.match(H, /const c = l === "de" \? 2 : l === "es" \? 3 : 1;/);
  assert.ok(!H.includes('tapable(c, "Open Misty\'s growth");'), 'no English-only label');
  assert.ok(H.includes('tapable(c, pk(["Open Misty\'s growth", "Mistys Wachstum öffnen", "Abrir el crecimiento de Misty"]));'));
});

test('the sign card lines have German and Spanish', () => {
  assert.ok(H.includes('both(/^(Fire|Earth|Air|Water) sign · (.+)$/, (c, m, e, d) => pick(EL, e, c) + " · " + mon(d, c)),'));
  assert.ok(H.includes('" Mitglied · " : " Mitglieder · "') && H.includes('" miembro · " : " miembros · "'));
  /* the more specific "... · colour: ..." pattern still comes first */
  assert.ok(H.indexOf('sign · (.+?) · colou?r: (.+)$/i') < H.indexOf('sign · (.+)$/, (c, m, e, d)'));
});

test('the workout room reads its equipment names in the app language', () => {
  const G = fs.readFileSync(path.join(__dirname, '..', 'gym-room.js'), 'utf8');
  /* 24 Dec 2026 (the rooms redesign): the room has its own names in the three languages (its table S, every entry EN/DE/ES, checked
     in tests/gym-room.test.cjs), so nothing on the page waits for the dictionary any more */
  assert.ok(/const t = \(k, v\) =>/.test(G) || /function t\(k/.test(G), 'the room words its own page');
  assert.ok(G.includes("walk: ['") && G.includes("lift: ['"), 'with a name for every workout');
  assert.ok(H.includes('["Walk and Lift", "Gehen mit Gewichten", "Camina y levanta"]'), 'and the dictionary has the names');
});
