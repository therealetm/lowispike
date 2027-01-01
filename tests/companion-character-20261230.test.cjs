'use strict';
/* 30 Dec 2026 (DECISIONS.md "who the companion is: logical, proud, no emojis"). Emmanuel: "I don't like how our AI is talking ... very
   annoying. It's using emojis that ... doesn't even make sense ... a Spock alien, very logical, very firm ... highly intelligent ... Behaves
   almost like a cat". The server's rules and the filter behind them run here for real, and every line of her own is read. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs'), R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), T = require('../jelly-talk.js');
const SRC = edgeSource('supabase/functions/lowi-ai/index.ts'), cut = (a, b) => SRC.slice(SRC.indexOf(a), SRC.indexOf(b, SRC.indexOf(a)));
const ctx = vm.createContext({ LANG: { en: 'English', de: 'German', es: 'Spanish' } }); vm.runInContext(cut('const TONE', 'Deno.serve(').replace(/^export /gm, '') + '\nglobalThis.X = {mistyRules, plainWords, TONE};', ctx); const { mistyRules, plainWords, TONE } = ctx.X;
const PIC = /(?![#*0-9©®™])\p{Extended_Pictographic}/u;
test('no emoji reaches the person, whatever the model wrote; everything that means something stays', () => {
  assert.strictEqual(plainWords('Huhu! ✨ Schön 🎉, dass du da bist 👩‍🍳👍🏽 🇩🇪!'), 'Huhu! Schön, dass du da bist!'); assert.strictEqual(plainWords('Ja ❤️. Nein ☺️'), 'Ja. Nein');
  for (const s of ['1. Eier\n2. Brot, 180 °C\n- ½ TL Salz', '#5 * 3 © ™', 'Mañana, ¿vale?', 'a\n\nb']) assert.strictEqual(plainWords(s), s);
  assert.match(SRC, /text = plainWords\(text\) \|\| text;\s*return out\(req, 200, \{ ok: true, text, links, share: await talks\(subject, own\) \}\);/);
});
/* 1 Jan 2027: the character of COMPANION.md replaces the logical alien (the owner: "so useless and random"); the same day, later: "This is not
   an AI ... literally like a Digimon or a Pokemon or a cat. It's not about the person. It's about them ... Human, feed me" */
test('the rules: a hungry animal that talks about itself and never asks about the day; true about what it ate; kind when somebody hurts; the health rules as before', () => {
  for (const l of ['en', 'de', 'es']) {
    const r = mistyRules('Miso', 'Leo', l); for (const x of ['You are Miso', 'not an assistant and not a chatbot', 'you eat pictures of food', 'EVERYTHING IS ABOUT YOU', 'Never ask how they are, how their day was', 'name ONE real dish you want now', 'from what you were fed lately', 'the notes of the community', 'about this you never make anything up', 'never a word about the person'.replace('never', 'Never').replace('about the person', "about the person's body, weight"), 'under 18 or pregnant: never ask them to leave food out', 'accept it at once', 'the emergency number', 'no emojis'.replace('no', 'No'), 'no exclamation marks', 'eight-year-old', 'be quiet, kind and short', 'never give blood sugar or glucose numbers', 'never diagnose', 'everyday name', TONE[l][0]]) assert.ok(r.includes(x), l + ': ' + x);
    assert.doesNotMatch(r, /warm, playful/); assert.strictEqual(TONE[l].length, 7); assert.ok(TONE[l].filter((x) => /\?$/.test(x.split(' => ')[1])).length === 0, 'no example ends with a question'); assert.ok(!PIC.test(TONE[l].join('')) && !/!/.test(TONE[l].join('')));
  }
  assert.match(mistyRules('', '', 'de'), /You are the creature that lives in the LOWiSPIKE app/); assert.doesNotMatch(mistyRules('', '', 'de'), /star sign/);
});
test('her own lines at Home speak the same way: no emoji, no giggling, hardly an exclamation mark, the same number in every language', () => {
  for (const l of ['en', 'de', 'es']) {
    const all = [T.SAY[l], T.ANSWER[l]].flatMap((o) => Object.values(o).flat()).concat(T.PET[l]); assert.ok(all.length > 55);
    for (const t of all) assert.ok(!PIC.test(t) && !/[!¡]/.test(t) && !/\b(wh?ee+|hehe|hihi|jiji|yay|juhu|yuju|yupi|hui)\b/i.test(t), l + ': ' + t);
    for (const k of Object.keys(T.SAY.en)) assert.strictEqual(T.SAY[l][k].length, T.SAY.en[k].length, l + ' ' + k);
  }
  const ask = R('lowi-ask.js'); assert.match(ask, /'Ich bin \{n\}\. Ich fresse Essensfotos, und ich habe Hunger/);
});
test('a food gets a word that exists: the photo, the typed name and the translation all carry the same rule', () => {
  const F = edgeSource('supabase/functions/food-photo/index.ts'), c = vm.createContext({ LANGS: { de: 'German' }, MASTER: 'M', AbortSignal }); const part = (a, b) => F.slice(F.indexOf(a), F.indexOf(b, F.indexOf(a)));
  vm.runInContext(part('const WORDS', 'const NUM') + part('function trPrompt', '\n}\n') + '\n}\nglobalThis.X = [prompt("de"), namePrompt("de", "Gyoza"), trPrompt(["eggs"], ["2"])];', c);
  for (const t of c.X) { assert.match(t, /Never translate word by word and never join words into a new one/); assert.match(t, /keeps it in every language/); assert.doesNotMatch(t, /undefined/); }
});
