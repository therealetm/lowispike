'use strict';
/* 2 Jan 2027, the owner: the assistant should offer a call, ask the right small questions, and stay on the line while the person goes through the app */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), src = R('supabase/functions/eat-in/index.ts');
const SEE = (() => { const m = /export const SEE[^=]*= (\{[\s\S]*?\n\});/.exec(src); return Function('return ' + m[1])(); })();
test('a call comes first, then a voice message, and one small question at a time', () => {
  assert.match(src, /Call me/); assert.match(src, /offer the call first, then a voice message, then typing/); assert.match(src, /one question per turn/); assert.ok(/ask: \["What is your normal day like\? Work, school, at home\?", "How do you get there\? Train, bus, car, on foot\?", "What do you eat in the morning\?/.test(src) /* 2 Jan 2027, later: the day first, for the vlog */);
});
test('receipts are an offer, and a password is never asked for or used', () => {
  assert.match(src, /Only if you feel like it, you do not have to/); assert.match(src, /Never ask for a password and never take one in the chat/); assert.match(src, /let them sign in there themselves/); assert.match(src, /buy, order and change nothing/);
});
test('it stays on the line and knows the words on the screen', () => {
  const k = R('eat-kitchen.js') + R('eat-shop.js') + R('redesign-ward.js');
  for (const l of ['en', 'de', 'es']) { assert.strictEqual(SEE[l].length, 7); for (const w of SEE[l]) assert.ok(k.includes("'" + w + "'"), l + ': ' + w); }
  assert.match(src, /then_guide_them: stay\(lang\)/); assert.match(src, /You cannot see their screen/);
});
test('the app says the same: call it, or a voice message', () => {
  const k = R('eat-kitchen.js'); assert.match(k, /Tap the phone at the top of \{n\} and just talk/); assert.match(k, /Ask me one small question after the other/); assert.match(k, /Ich rufe dich an/); assert.match(k, /Te llamo/);
});
