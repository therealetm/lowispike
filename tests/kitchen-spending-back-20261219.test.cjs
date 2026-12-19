const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Kitchen: the Spending overview is not hidden in the redesign (owner, 19 Dec 2026)', () => {
  const c = R('redesign-p1.css');
  assert.doesNotMatch(c, /\[data-kg="spend"\]/);
  assert.doesNotMatch(c, /\[data-kg="spadd"\]/);
  assert.doesNotMatch(c, /\[data-kg="receipt"\]/);
  assert.match(c, /html\.rd-p1 \[data-kg="market"\],\nhtml\.rd-p1 \[data-kg="challenge"\],/);
});
test('Kitchen: the euro pill opens Spending with day, week, month, year and every product', () => {
  const k = R('fridge-kitchen.js');
  assert.match(k, /class="kg-pill" data-kg="spend"/);
  assert.match(k, /PERS = \[\['day', 'pD'\], \['week', 'pW'\], \['month', 'pM'\], \['year', 'pY'\]\]/);
  assert.match(k, /if \(a === 'list' \|\| a === 'spend'\)/);
});
