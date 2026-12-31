'use strict';
/* 30 Dec 2026 (night, Emmanuel, side chat): the text picker. The person sees WHICH creator was copied and the WHOLE
   text before a preview is made from it, inside the job screen, as bento tiles: copy one by one, copy all, translate,
   remix, another text from the swipe file, another video of the same creator, and "Use this text", which locks the
   words on the job (payload.pick) — the only text a preview may then use. "Text or voice is wrong" opens this picker
   instead of going straight to a new preview. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js'), X = require('../studio/text-core.js');
const S1 = { id: 's1', creator: 'Davi', handle: '@ddp8792', link: 'https://www.tiktok.com/@ddp8792/video/1', views: 40100000, hook: 'My parents raised a complainer, not a quitter', spoken_seconds: 47, script: 'My parents raised a complainer, not a quitter. I complain about everything. But I never quit.' };
const S2 = { id: 's2', creator: 'Anna', handle: '@anna', link: 'https://www.instagram.com/reel/2', views: 19000000, hook: 'Nobody is coming to save you', spoken_seconds: 30, script: 'Nobody is coming to save you. So I got up. And I did it tired.' };
const job = (extra) => Object.assign({ id: '11111111-1111-4111-8111-111111111111', state: 'queued', kind: 'food_video', payload: { workflow: 'viral-words-over-food', flow: 'preview_first', title: 'Wraps', steps: ['a'], lang: 'en', scripts: [S1, S2] }, files: [], reports: {} }, extra || {});

/* 31 Dec 2026 (DECISIONS.md "The Studio asks one thing at a time"): the text, one button, three other ways, and who it is from in one quiet line. Before: numbered rows and eight tiles. */
test('the picker shows the full text first, one button, and who it is copied from', () => {
  const cur = X.current(job());
  assert.strictEqual(cur.source.id, 's1'); assert.strictEqual(X.who(cur.source), 'Davi @ddp8792');
  assert.strictEqual(X.platform(cur.source.link), 'TikTok');
  assert.deepStrictEqual(X.segments(cur.text), ['My parents raised a complainer, not a quitter.', 'I complain about everything.', 'But I never quit.']);
  assert.strictEqual(X.seconds(cur.text), Math.max(3, Math.round(X.words(cur.text) / 2.5)));
  /* the preview's own words win over the source once a preview is here, and its script id names the creator */
  const j2 = job({ state: 'preview_ready', words: 'The remixed words. Spoken here.', reports: { preview: { script: 's2', voice: 'Boomy Mountain' } } });
  const c2 = X.current(j2);
  assert.strictEqual(c2.text, 'The remixed words. Spoken here.'); assert.strictEqual(c2.source.id, 's2'); assert.strictEqual(c2.voice, 'Boomy Mountain');
  const hand = R('studio/handoff.js');
  assert.match(hand, /<textarea class="ho-tx-box/, 'the whole text in one box (31 Dec 2026: one that can be typed in)'); assert.match(hand, /ld-btn--primary" data-tx="tuse"/, 'the one filled button uses it');
  assert.match(hand, /txFrom/, 'and who it is copied from');
  assert.match(hand, /function textLine\(j\)/, 'the preview screen carries the one line: Text: creator — hook, seconds');
});

test('copy one by one advances in order and starts again at the end', () => {
  let st = X.copyStep(0, 3); assert.deepStrictEqual([st.i, st.next], [0, 1]);
  st = X.copyStep(st.next, 3); assert.deepStrictEqual([st.i, st.next], [1, 2]);
  st = X.copyStep(st.next, 3); assert.deepStrictEqual([st.i, st.next], [2, 3]);
  st = X.copyStep(st.next, 3); assert.strictEqual(st.done, true, 'past the last line it is done and begins again');
  const hand = R('studio/handoff.js');
  assert.match(hand, /row1\('copy1'/, 'the button is there, folded under Copy the words');
  assert.match(hand, /S\.copy\(segs\[stp\.i\]\)/, 'each tap copies exactly that segment');
  assert.match(hand, /row1\('copyall'/, 'and a copy-all tile beside it');
});

test('translate replaces the current text and keeps the original one tap away', () => {
  const back = C.textbackFrom({ words: 'Meine Eltern haben einen Meckerer großgezogen, keinen Aufgeber.', lang: 'de' });
  assert.strictEqual(back.words.indexOf('Meine Eltern'), 0);
  const hand = R('studio/handoff.js');
  /* 31 Dec 2026: at once, by the app's own AI. Before: an ask the assistant never heard of. */ assert.match(hand, /quick\(\{kind: 'translate', lang: v\}\)/); assert.match(hand, /S\.ai\(b2\.kind === 'translate' \? \{action: 'translate', text: src\.text\.slice\(0, 6000\), to: b2\.lang\} : \{action: 'remix'/); assert.match(hand, /if \(x\.was == null\) x\.was = src\.text; x\.words = v;/, 'the answer goes into the box');
  assert.match(hand, /words: back && back\.words \|\| null/, 'an answer of the assistant from before 31 Dec 2026 is the shown text');
  assert.match(hand, /row1\('orig'/, 'the original stays one tap away');
  assert.match(hand, /x\.words = x\.was; x\.was = null/, 'and that tap puts it back');
});

test('switching in the swipe file changes the job script id, through the one lock', () => {
  const pk = C.pickFrom({ script_id: 's2', words: S2.script }, job());
  assert.strictEqual(pk.script_id, 's2');
  assert.strictEqual(C.pickFrom({ script_id: 'nope', words: 'x y z' }, job()), null, 'a script that is not on this job is refused');
  assert.strictEqual(C.pickFrom({ script_id: 's2', words: '  ' }, job()), null, 'no words, no lock');
  const p = C.foodJobOf({ title: 'Wraps', steps: ['a'], pick: { script_id: 's2', words: S2.script, lang: 'en' } }, { lang: 'en', scripts: [S1, S2] });
  assert.strictEqual(p.pick.script_id, 's2');
  assert.ok(p.rules.some((r) => r.indexOf('CHOSE THE TEXT THEMSELVES') >= 0), 'the rules bind the preview to the locked words');
});

test("the creator's other videos land as cards, each with its whole text", () => {
  const back = C.textbackFrom({ candidates: [{ id: 'c9', creator: 'Davi', handle: '@ddp8792', link: 'https://www.tiktok.com/@ddp8792/video/9', views: 3000000, hook: 'I was late again', script: 'I was late again. Traffic, honestly.' }, { id: 'bad', link: 'http://nope', script: 'x' }] });
  assert.strictEqual(back.candidates.length, 1, 'a candidate without an https link and words is refused');
  assert.strictEqual(back.candidates[0].script, 'I was late again. Traffic, honestly.');
  const hand = R('studio/handoff.js');
  /* 31 Dec 2026 (Emmanuel: "why can't I just go through the playlist ... to go pick a different script?"): they stand below the box with every saved video. Before: a page with two cards and a message for the assistant. */
  assert.match(hand, /extra: extras\(j\), badge: true/, 'they come first in the list below the box'); assert.match(hand, /function sub\(m\)[^\n]*P\.push\(TSID/, 'the languages are a page of their own: Back is one step');
  assert.match(hand, /if \(a === 'pick'\) return take\(z\)/, 'a tap on a picture takes that video\u2019s text');
  assert.match(C.textaskSay(job({ reports: { textask: { kind: 'creator' } } })).do, /Look them up where they post \(Instagram, TikTok/, 'the assistant is told to look the creator up');
});

test('confirm locks the words and the preview uses exactly them', () => {
  const j = job({ payload: Object.assign({}, job().payload, { pick: { script_id: 's1', words: S1.script, lang: 'en' } }) });
  const doc = C.statusDoc('https://x.test/fn/studio-mcp', 'tok', j, [], Date.now());
  assert.strictEqual(doc.chosen_text.words, S1.script);
  assert.match(doc.chosen_text.rule, /exactly these words/);
  assert.match(doc.now, /CHOSE THE TEXT THEMSELVES/);
  const hand = R('studio/handoff.js');
  assert.match(hand, /action: 'job_pick'/, 'Use this text locks through the bridge');
  assert.match(hand, /stale: was === 'preview_ready'/, 'a text change after a preview marks the old one old');
});

test('rejecting the text opens the picker and blocks a new preview until a text is confirmed', () => {
  const hand = R('studio/handoff.js');
  assert.match(hand, /w\.why\.indexOf\('sound'\) >= 0 && XC && ST\.can\.pick\) \{ me\.wrong = null; P\.close\(WID\); return openText\(\); \}/,
    '"Text or voice is wrong" opens the picker instead of making a new preview');
  assert.match(hand, /function openText\(\)/, 'the picker opens inside the same job screen');
  assert.match(hand, /data-ho="text2"|btn\('text2'/, 'and it is reachable from the job page before and after a preview');
  /* the server side: a text ask is answered only through the text-back, and a pick is the only lock */
  assert.ok(C.textaskFrom({ kind: 'remix' })); assert.strictEqual(C.textaskFrom({ kind: 'bogus' }), null);
  assert.strictEqual(C.textbackFrom({ words: '' }), null);
  const idx = R('supabase/functions/studio-mcp/index.ts');
  assert.match(idx, /b\.action === "job_pick"/); assert.match(idx, /b\.action === "job_textask"/); assert.match(idx, /act === "text"/);
});
