'use strict';
/* 30 Dec 2026 (night, Emmanuel, voice call): the Tinder-style picture check. The official video is image-to-video from
   the approved stills, so the stills are swiped through inside the job screen before Approve: right = keep, down =
   wrong. Retry sends exactly the wrong slots to the assistant, which remakes only those under the same names; the
   kept/wrong history becomes the person's saved content signature and rides with every new job. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js'), RV = require('../studio/review-core.js');
const files = ['still-2.png', 'still-1.png', 'still-3.png', 'collage.png', 'source-card.png'].map((name) => ({ name, kind: 'image', url: 'https://x/' + name }));
const job = (extra) => Object.assign({ id: '11111111-1111-4111-8111-111111111111', state: 'preview_ready', kind: 'food_video', payload: { workflow: 'viral-words-over-food', flow: 'preview_first', title: 'Wraps', steps: ['a'] }, files: files, reports: {} }, extra || {});

test('swipe keep/reject state: slots in video order, marks counted, unmarked stay open', () => {
  assert.deepStrictEqual(RV.slots(files).map((f) => f.name), ['still-1.png', 'still-2.png', 'still-3.png', 'collage.png', 'source-card.png'].filter((n) => n.startsWith('still-')));
  const st = RV.state(files, { 'still-1.png': 'keep', 'still-3.png': 'wrong' });
  assert.deepStrictEqual(st.kept, ['still-1.png']); assert.deepStrictEqual(st.wrong, ['still-3.png']);
  assert.deepStrictEqual(st.open, ['still-2.png']); assert.strictEqual(st.allMarked, false);
  assert.strictEqual(st.canRetry, true); assert.strictEqual(st.approveBlocked, true, 'a wrong picture blocks Approve');
  const ok = RV.state(files, { 'still-1.png': 'keep', 'still-2.png': 'keep', 'still-3.png': 'keep' });
  assert.strictEqual(ok.allMarked, true); assert.strictEqual(ok.approveBlocked, false);
});

test('retry request payload contains exactly the rejected slots, in order, with their positions', () => {
  const marks = { 'still-3.png': 'wrong', 'still-1.png': 'keep', 'still-2.png': 'wrong' };
  assert.deepStrictEqual(RV.retrySlots(files, marks), ['still-2.png', 'still-3.png'], 'the client sends exactly the wrong ones');
  const rt = C.retryFrom({ slots: RV.retrySlots(files, marks) }, job());
  assert.deepStrictEqual(rt, { slots: [{ slot: 'still-2.png', position: 2 }, { slot: 'still-3.png', position: 3 }] });
  /* a name that is not a still of this job is refused, and a kept picture can never be in it */
  assert.strictEqual(C.retryFrom({ slots: ['still-9.png'] }, job()), null);
  assert.strictEqual(C.retryFrom({ slots: [] }, job()), null);
  assert.ok(!rt.slots.some((x) => x.slot === 'still-1.png'), 'kept pictures are never regenerated');
});

test('the assistant is told the protocol: judge the rejected pictures itself, remake only those, same names, no video', () => {
  const j = job({ state: 'queued', reports: { retry: { n: 1, slots: [{ slot: 'still-2.png', position: 2 }] } } });
  j.payload = C.fullOf(Object.assign({}, j.payload, { steps: ['a', 'b'] }), null);
  const say = C.retrySay(j);
  assert.deepStrictEqual(say.slots.map((x) => x.slot), ['still-2.png']);
  assert.match(say.do, /marked exactly these slots WRONG/);
  assert.match(say.do, /regenerate ONLY these slots/);
  assert.match(say.do, /SAME file name/);
  assert.match(say.do, /NO video generation/);
  assert.match(say.keep, /is right \(kept\)/);   /* 31 Dec 2026: a tap marks the wrong ones, nobody swipes any more */
  const doc = C.statusDoc('https://x.test/fn/studio-mcp', 'tok', j, [], Date.now());
  assert.ok(doc.retry_images, 'the status answer carries the retry');
  assert.match(doc.now, /MARKED SOME WRONG/);
  /* and once the new preview is here, the retry no longer drives the job */
  assert.strictEqual(C.retrySay(job({ reports: { retry: { n: 1, slots: [{ slot: 'still-2.png', position: 2 }] } } })), null);
});

test('replacements land in the same slots: a file sent again under its name takes the place of the old one', () => {
  const doc = C.passDoc('https://x.test/fn/studio-mcp', 'tok', { minutes: 60, jobs: [C.jobItem(job({ state: 'queued' }))] });
  assert.match(JSON.stringify(doc), /takes the place of the old one/);
  const hand = R('studio/handoff.js');
  /* 31 Dec 2026: the assistant looks at them itself; the page keeps the wish with the job. Before: reps.retry with the marked ones. */ assert.match(hand, /reps\.change = Object\.assign\(\{n:/, 'the page keeps the wish with the job after sending it');
  assert.match(hand, /function retried\(j\)/, 'the page can tell the retried preview from the first one');
  assert.match(hand, /rvDone/, 'and says "Retried and finished"');
});

/* 31 Dec 2026: the check is behind "Change something"; nobody has to skip it any more. Before: a button for it and one to skip it beside Approve. */
test('nobody marks pictures any more: one tap on Approve is enough, and one button lets the assistant check them all', () => {
  const hand = R('studio/handoff.js');
  /* 31 Dec 2026, later (Emmanuel: having to do it manually is tedious). Before: a wrong mark blocked Approve. */ assert.doesNotMatch(hand, /approveBlocked|rvBlock|data-rv=\"mark\"/); assert.match(hand, /\['pics'\], note: r\.note/, 'one wish: look at all of them');
  assert.match(hand, /\['review', 'chPics'\]/, 'the review opens from Change something'); assert.match(hand, /if \(k === 'review'\) return review\(\)/);
  assert.doesNotMatch(hand, /rvSkip|skiprev/); assert.strictEqual(C ? C.TX.rvSkip : undefined, undefined);
  /* 31 Dec 2026 (Emmanuel: "Nothing there works ... Let me just see all the pictures in one view. Click on the one that looks wrong"). Before: one by one with a swipe. */
  assert.match(hand, /data-rv="big"/, 'a tap shows one large');
});

test('the signature is saved from kept and wrong, and included in the next job payload', () => {
  let sig = RV.sigNew();
  sig = RV.sigAdd(sig, ['still-1.png', 'still-2.png'], ['still-3.png']);
  sig = RV.sigAdd(sig, ['still-1.png'], []);
  assert.strictEqual(sig.jobs, 2); assert.strictEqual(RV.sigCount(sig, 'kept'), 3); assert.strictEqual(RV.sigCount(sig, 'wrong'), 1);
  const txt = RV.sigText(sig);
  assert.match(txt, /still-1\.png \(2x\)/); assert.match(txt, /still-3\.png \(1x\)/);
  /* the next food job carries it, in the payload and in the rules the assistant reads */
  const p = C.foodJobOf({ title: 'Soup', steps: ['lentils'], sig: txt }, { lang: 'en', scripts: [] });
  assert.strictEqual(p.signature, txt);
  assert.ok(p.rules.some((r) => r.indexOf('SAVED STYLE') >= 0 && r.indexOf('still-3.png') >= 0), 'the rules carry the signature');
  const lean = C.leanOf(p); assert.strictEqual(lean.signature, txt, 'it survives what is stored');
  const full = C.fullOf(lean, null); assert.strictEqual(full.signature, txt, 'and the rebuild when the assistant reads the job');
  /* the phone sends it with every job, and the app shows the one honest line with view/reset */
  assert.match(R('studio/connect.js'), /sigTextStored/, 'jobCreate attaches the saved style');
  const hand = R('studio/handoff.js');
  assert.match(hand, /rvSig/, 'the "Using your saved style" line');
  assert.match(hand, /sigSave\(RV\.sigNew\(\)\)/, 'forgetting the style is there');
  assert.match(hand, /sigAdd\(RV\.sigLoad\(\), shots\(j\)/, 'an approved set flows into the signature');
});
