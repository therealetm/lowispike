/* 22 Dec 2026, the owner: "We have to make it easier for people to play against someone. When they double tap on the companion ...
   somewhere there I should have to play against friend." The race page had one door before: the score card after a ride. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const co = read('companion.js'), rr = read('ride-race.js');

test('her card page has Play against a friend above the Cave shop, in three languages', () => {
  assert.match(co, /L\('Play against a friend', 'Gegen einen Freund spielen', 'Jugar contra un amigo'\)/);
  assert.ok(co.indexOf('playHTML() +   /*') > 0 && co.indexOf('playHTML() +   /*') < co.indexOf('shopHTML() +   /*'));
  assert.match(co, /a === 'play'\) \{ try \{ W\.LowiRideRace\.open\(\); playOver\(\);/);
});

test('Back is one step: room, race page, card page; the ride closes the card page', () => {
  assert.match(co, /getElementById\('rrPage'\) \|\| D\.getElementById\('rlPage'\)\); \}/, 'Escape closes the page on top first');
  assert.match(rr, /back: \(\) => \{ if \(from\) open\(\); else askSoon\(\); \}/);
  assert.match(rr.slice(rr.indexOf('function rideNow(r)')), /^function rideNow\(r\) \{\n\s+try \{ const co = W\.LowiCompanion; if \(co && co\.close\) co\.close\(\);/);
});

test('the round Back presses these pages own Back: the shared rdA helper leaves them alone', () => {
  assert.match(rr, /p\.id = 'rrPage'; p\.setAttribute\('data-rda', 'skip'\)/);
  assert.match(read('ride-lobby.js'), /p\.id = 'rlPage'; p\.setAttribute\('data-rda', 'skip'\)/);
});
