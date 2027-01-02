// 29 Nov 2026 (Emmanuel: "He even send his food in the group but it didn't update the gap"): a food photo you send in the chat is also
// your meal, through the one meal path, so the Home gap and the meal count move.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const js = fs.readFileSync(path.join(__dirname, '..', 'community-chat.js'), 'utf8');
test('a food photo sent in the chat logs the meal once (not for a bot, not a plain photo)', () => {
  /* 27 Dec 2026 (night): the day's first picture in the room also pays its XP right after (payPhoto) */
/* 28 Dec 2026: the meal is logged when you send it (you ate it, whatever the network does; one id, so once); the XP comes from the outbox when the photo is really out */
  /* 29 Dec 2026 (the owner: "if you have 100%, you should be getting ... 500 points ... depending on your percentage, you get the percentage of that 500"): the note that travels with the photo says its percent. Before: {pay:!sel} */
  assert.match(js, /else\{if\(food\)logChatMeal\(food,body,pin\.id\);store\.tag\(pin\.id,\{pay:sel\?false:pinPay\(pin\)\}\);await store\.submitPhoto\(name,body,pin\.id,ds\.draft\.reply\|\|null,md\);/ /* changed 2 Jan 2027: the recipe they edited is saved right after */);
  assert.match(js, /const seed=\{id:'chat:'\+pid,t:title,macros:Object\.keys\(mac\)\.length\?mac:null,photo:'',via:'chat'\};/, 'one stable id per photo, so it is logged once');
  assert.match(js, /return V\.logMeal\(seed\);/);
  assert.match(js, /\{low:'low',mid:'medium',medium:'medium',high:'high'\}\[food\.lvl\]/, 'the spike label the chat showed is the one the log keeps');
});
