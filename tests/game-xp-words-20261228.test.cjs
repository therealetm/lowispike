'use strict';
/* 28 Dec 2026 (Emmanuel: "you should clearly see how many points you got"): the game's end card names its XP as XP, and nothing on it
   reads as a daily limit (the game pays every time since 27 Dec 2026). */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const JS = fs.readFileSync(path.join(__dirname, '..', 'stream-ride.js'), 'utf8');

test('the game\'s end card says "+N XP for this game" in three languages', () => {
  assert.match(JS, /total: n => T\('\+' \+ n \+ ' XP for this game', '\+' \+ n \+ ' XP für dieses Spiel', '\+' \+ n \+ ' XP por esta partida'\)/);
  assert.match(JS, /el\.xpL\.textContent = p\.xp > 0 \? TX\.total\(p\.xp\) : TX\.capped;/, 'the same line on the card');
});

test('no line of the game reads as a daily limit', () => {
  assert.doesNotMatch(JS, /More tomorrow|Morgen gibt es mehr|Mañana hay más|to your total|für dein Gesamtkonto/);
  assert.match(JS, /capped: T\('No XP this time', 'Diesmal keine XP', 'Esta vez sin XP'\)/);
});
