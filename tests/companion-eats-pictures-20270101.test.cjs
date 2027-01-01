'use strict';
/* 1 Jan 2027, the owner as a new member: "just made an account and it's saying ... welcome back ... It eats pictures. So, it shouldn't be a
   show me". One voice everywhere: a small animal that can talk. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const H = require('../her-needs-core.js'), J = require('../jelly-talk.js');
const BACK = /you are back|du bist zurück|has vuelto|missed you|du hast mir gefehlt|te eché de menos|te ech\\u00e9|show me your plate|zeigst du mir|zeig mir deinen teller|ens\\u00e9\\u00f1ame tu plato|enséñame tu plato/i;

test('no line anywhere claims a return or orders a photo', () => {
  for (const f of ['redesign-p2.js', 'jelly-talk.js', 'world-home.js', 'lowi-ask.js']) {
    const code = R(f).replace(/\/\*[\s\S]*?\*\//g, ''); assert.ok(!BACK.test(code), f + ': ' + (BACK.exec(code) || [''])[0]);
  }
  const ai = R('supabase/functions/lowi-ai/index.ts'), tone = ai.slice(ai.indexOf('const TONE'), ai.indexOf('function mistyRules'));
  assert.ok(!BACK.test(tone)); assert.match(ai, /never say they are back, welcome them back/); assert.match(ai, /you eat pictures of food/);
});
/* 1 Jan 2027, later: no second list any more; the page that knows what is true speaks, else she is quiet */
test('the greeting comes from her-needs.js alone; after a meal both places say the same lines', () => {
  const src = R('redesign-p2.js'); assert.doesNotMatch(src, /const GREET/); assert.match(src, /function greetLine\(\) \{ try \{ const N = W\.LowiHerNeeds;/);
  const C = new Function('return ' + /const CHEER = (\[\[[\s\S]*?\]\]);/.exec(src)[1])(); ['en', 'de', 'es'].forEach((l, i) => assert.deepEqual(C.map(r => r[i]), H.TX[l].ate, l));
});
test('no water is asked for (water logging is gone)', () => {
  const s = R('world-home.js'), pet = s.slice(s.indexOf('const PET = {'), s.indexOf('function petLine()'));
  assert.doesNotMatch(pet, /water|Wasser|agua/i); assert.doesNotMatch(pet, /That meal made me/);
});
test('her own small thoughts stay short enough for the bubble, in three languages', () => {
  const s = R('jelly-talk.js'); let n = 0;
  for (const m of s.matchAll(/\n {12}idle: (\[.*\]) \}/g)) { const l = new Function('return ' + m[1])(); n++; assert.equal(l.length, 8); assert.equal(new Set(l).size, 8);   /* 1 Jan 2027, later: fewer, and each one true */ l.forEach(x => assert.ok(Array.from(x).length <= 32, x)); }
  assert.equal(n, 3); assert.ok(J);
});
