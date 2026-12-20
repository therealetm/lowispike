// 24 Nov 2026 (Emmanuel): photo posts show the poster's sign, personality type and birthday countdown (never the age), a react
// button under the picture, and a long press on the picture opens the reactions.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const c = R('community-chat.js');
test('the info line: sign, type, birthday countdown within 30 days else the date; never a year or an age', () => {
  assert.match(c, /function postWho\(uid\)\{/);
  assert.match(c, /nx\.days<=30\?P\.countdown\(nx\.days,l\):P\.dayMonth\(pub\.md,l\)/);
  const fn = c.slice(c.indexOf('function postWho('), c.indexOf('function time(ts){'));
  assert.doesNotMatch(fn, /age|getFullYear/);
  /* changed 20 Dec 2026 (the owner: "since their birthday is already in their profile, we remove it from the chat"): no chat card
     carries the line any more (text, voice or photo); postWho stays for the person's page (LowiCommunity.whoLine) */
  assert.strictEqual((c.match(/postWho\(mine\?scope:m\.uid\)/g) || []).length, 0, 'no chat card');
  assert.match(c, /LowiCommunity\.whoLine=uid=>uid\?postWho\(String\(uid\)\):''/);
});
/* changed 13 Dec 2026 (Emmanuel: "Simply you click on the heart, it is always there"): the ☺+ button is gone; every photo post carries
   one heart on the picture (heartHTML), and holding the photo still opens the menu */
test('a heart on every photo post and a long press on the photo opens the menu', () => {
  assert.doesNotMatch(c, /button\('more','<span aria-hidden="true">☺<\/span>\+'/);
  assert.match(c, /reacts=heartHTML\(m,hearts,!voiceOf\(m\)&&!albumOf\(m\)&&!!photoOf\(m\)\)/);
  assert.match(c, /lp=\{x:e\.clientX,y:e\.clientY,t:setTimeout\(\(\)=>\{lp=null;lpSwallow=Date\.now\(\);try\{openMenu\(id\);\}/);
  assert.match(R('chat-meal-post.css'), /\.cs-photo img\{-webkit-touch-callout:none/);
});
test('your own posts show your own line too (24 Nov 2026)', () => {
  assert.match(c, /if\(uid===scope\)\{const me=own\(\)\|\|\{\},md=P\.monthDay\(me\.bday\);pub=\{md,s:md\?P\.signOf\(md\):''/);
});
