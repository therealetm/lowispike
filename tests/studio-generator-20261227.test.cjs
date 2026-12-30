'use strict';
/* 27 Dec 2026 (evening): "Make a video (AI)" is ONE screen, a generator (DECISIONS.md "27 Dec 2026 (evening): one screen, a generator").
   The owner, about the row of question pages that shipped that morning: "Dude, I'm so confused. What did you even do? I wanted our
   own image AI video generator. That's all I wanted, to be honest. I wanted to be able to take a selfie of mine, prompt it, and then
   a video is generated ... take a selfie of mine, then click one of the videos in my swipe files, and then it will ... remix it. So
   it will put me in a similar situation ... the way he talks, the way his gestures, everything. But it's just my face and my text."
   What is pinned here (tests/studio-remix-20261227.test.cjs pins the rules and the screen itself):
   - Google having AI pictures and videos switched off for the app's key cannot be misread: nothing is taken, the card stops, the
     owner reads what to switch on (with Google's own words), everyone else that it is not on yet and that nothing was taken;
   - "the way he talks, his gestures": the moves of the "Like this" video, in words, from the look at it to every clip;
   - only the person's own face: no picture of the other video ever leaves the phone or reaches the picture model;
   - ONE tap spends exactly the number beside send; a reload at any step goes on, and never spends by itself after a pause.
   Fixture people only (Lena, Ana) with .example names. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/remix-core.js');
const UI = R('studio/remix.js'), CSS = R('studio/remix.css'), HOME = R('studio/home.js'), AM = R('studio/ai-media.js'), FN = R('supabase/functions/ai-media/index.ts'), SAI = R('supabase/functions/studio-ai/index.ts');
const fnBody = (src, name) => { const a = src.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = src.indexOf('\n  function ', a + 10); return src.slice(a, b < 0 ? undefined : b); };
const LANGS = ['en', 'de', 'es'];

const WORDS = { transcript: 'Stop what you are doing for ten seconds. I used to leave the house without breakfast every single day. Then I started doing this one thing in the car before work. Look at how simple it is. Try it tomorrow and tell me how it went.', onscreen: 'POV: mornings in the car', caption: 'my car routine' };
const RAW = { hook: 'Stop what you are doing for ten seconds.', hookKind: 'callout', why: 'It asks for a short moment and then shows a routine.',
  beats: [{ k: 'hook', what: 'Asks for a short moment' }, { k: 'problem', what: 'Admits an everyday problem' }, { k: 'show', what: 'Shows the routine' }, { k: 'ask', what: 'Dares the viewer to try it' }],
  voice: { pace: 'fast', tone: ['direct', 'warm'], how: 'Short sentences, like telling a friend.' }, look: 'car', lookSay: 'In a parked car, daylight.' };
const SEEN = { sec: 16, timed: [], cuts: [], energy: 'lively', frame: 'Close shot in the driver seat of a parked car, one hand on the wheel. She has long blonde hair.',
  moves: [{ t: 0.5, what: 'leans toward the lens' }, { t: 2, what: 'points at the lens' }, { t: 1, what: 'out of order' }, { t: 5, what: 'She flips her hair' }, { t: 7, what: 'counts on the fingers' }, { t: 9, what: 'This cures everything' },
    { t: 10, what: 'shrugs and smiles' }, { t: 15, what: 'nods twice' }, { t: 40, what: 'after the end' }, { t: 'x', what: 'no second' }, { t: 12, what: '' }] };
const SRC = { id: 'v7', link: 'https://www.tiktok.com/@ana.moves.example/video/7', creator: 'Ana', views: 2400000 };
const gen = (o = {}, at = 1700000000000) => {
  const like = !!o.like, text = o.text === undefined ? 'I walk through a market and pick up an orange' : o.text;
  const plan = C.genPlan({ text, like, mode: o.mode || 'video', n: o.n || C.genDefaultN(like), faces: 1 });
  assert.equal(plan.err, '', 'the fixture is a request that can be made');
  return C.genNew({ plan, text, src: like ? SRC : null, words: like ? WORDS : null, read: o.read || null, look: o.look }, at);
};
const back = d => C.revive(JSON.parse(JSON.stringify(d)));

/* ---------------- Google has it switched off ---------------- */
test('Google has AI pictures and videos switched off for the app\'s key: one plain line; the owner reads what to switch on, everyone else that nothing was taken (EN, DE, ES)', () => {
  /* the lead, 27 Dec 2026 (evening): "a read-only count on the live backend shows that no AI picture and no AI video has ever been
     asked for (0 and 0), so the first real try will be the owner's, and Google billing for the key may be off. Make that case
     impossible to misread on the one screen". */
  /* rewritten 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone"; the owner: "No user ever sees a provider quota/billing error again"). Before: the owner read a line of his own that named Google, the key and its billing (fOffOwner, fKeyOwner and the marketplace's two), and what the provider answered under the button (fSays, fSaysM). Now everyone reads the same plain line and those words are gone. */
  for (const k of ['fOffOwner', 'fKeyOwner', 'fSays', 'fOffOwnerM', 'fKeyOwnerM', 'fSaysM']) assert.equal(C.TX[k], undefined, k);
  assert.deepEqual(C.TX.fOff, ['AI videos are not switched on yet. Nothing was taken.', 'KI-Videos sind noch nicht eingeschaltet. Es wurde nichts abgezogen.', 'Los vídeos con IA aún no están activados. No se cobró nada.']);
  /* the words of the button the owner's line names are the button's own words */
  /* (29 Dec 2026: the owner's line that named the button is gone) */
  /* whatever was being made when Google said no, the line is this one: never "busy", never "try again later" */
  for (const m of ['no_quota', 'no_model']) for (const st of ['watch', 'write', 'pics', 'join']) assert.equal(C.failOf(m, st), 'off', m + ' at ' + st);
  for (const m of ['no_quota', 'no_model']) assert.equal(C.failOf(m, 'clips'), 'offv', m);
  for (const l of LANGS) { const i = LANGS.indexOf(l);
    assert.equal(C.failLine('off', l, true), C.TX.fOff[i]); assert.equal(C.failLine('offv', l, true), C.TX.fOffV[i], 'the owner reads what everyone reads');
    assert.equal(C.failLine('off', l, false), C.TX.fOff[i]); assert.equal(C.failLine('off', l), C.TX.fOff[i], 'whoever is not known to be the owner reads nothing about keys');
    assert.ok(!/Google|key|Schlüssel|clave|billing|Abrechnung|facturación/.test(C.failLine('off', l, false) + C.failLine('offv', l, false) + C.failLine('nokey', l, false)), l); }
  /* a video refused after its picture was made and paid: "nothing was taken" would not be true, so it says what is */
  assert.deepEqual(C.TX.fOffV, ['AI videos are not switched on yet. Nothing was taken for the video.', 'KI-Videos sind noch nicht eingeschaltet. Für das Video wurde nichts abgezogen.', 'Los vídeos con IA aún no están activados. No se cobró nada por el vídeo.']);
  assert.equal(C.failLine('offv', 'en', false), C.TX.fOffV[0]);
  /* no key on the server at all: the owner reads that, everyone else the same plain line */
  for (const st of C.STAGES) assert.equal(C.failOf('not_configured', st), 'nokey', st);
  /* (29 Dec 2026: no line of the owner's own for a missing key either) */
  assert.equal(C.failLine('nokey', 'de', true), C.TX.fOff[1]); assert.equal(C.failLine('nokey', 'es', false), C.TX.fOff[2]);
  /* a real busy minute is still a busy minute, and says that nothing was taken */
  assert.equal(C.failOf('busy', 'pics'), 'busy'); assert.equal(C.failLine('busy', 'en', true), 'The AI is busy right now. Nothing was taken. Try again in a minute.');
  for (const k of ['off', 'offv', 'nokey', 'busy']) assert.ok(C.FAILS.includes(k), k);
  /* it is kept across a reload, with what Google said (for the owner's eyes), and what stopped is not running */
  const d = gen({ n: 1 }); d.fail = 'off'; d.why = 'You exceeded your current quota, please check your plan and billing details.'; d.run = true;
  assert.deepEqual([back(d).fail, back(d).run, back(d).why, back(d).stage], ['off', false, 'You exceeded your current quota, please check your plan and billing details.', 'write']);
  d.why = 'x'.repeat(900); assert.equal(back(d).why.length, 240); d.fail = ''; assert.equal('why' in back(d), false, 'nothing failed: nothing to quote');
});

/* the server's own rule, run here: its three small functions are plain JavaScript once their type notes are taken off */
const serverRule = () => {
  const a = FN.indexOf('function off('), z = FN.indexOf('async function gemini('); assert.ok(a > 0 && z > a);
  const js = FN.slice(a, z).replace(/(\w+): (?:number|string|unknown)/g, '$1').replace(/\): (?:string|Error) \{/g, ') {');
  return new Function('const clip = (s, n) => String(s == null ? "" : s).replace(/\\u0000/g, "").trim().slice(0, n);\n' + js + '\nreturn { off, said, refused };')();
};

test('the server: ONE rule reads Google\'s refusal, for pictures and videos alike (run here on answers shaped like Google\'s)', () => {
  const { off, said, refused } = serverRule();
  const quota = JSON.stringify({ error: { code: 429, message: 'You exceeded your current quota, please check your plan and billing details. Quota exceeded for metric: free_tier_requests, limit: 0', status: 'RESOURCE_EXHAUSTED' } });
  const pre = JSON.stringify({ error: { code: 400, message: 'This model is only available on a paid plan. Enable billing for the project.', status: 'FAILED_PRECONDITION' } });
  assert.equal(off(429, quota), 'no_quota'); assert.equal(off(400, pre), 'no_quota'); assert.equal(off(403, pre), 'no_quota', 'not only as 429');
  assert.equal(off(403, '{"error":{"message":"Not available on the free tier."}}'), 'no_quota'); assert.equal(off(400, '{"error":{"status":"FAILED_PRECONDITION"}}'), 'no_quota');
  assert.equal(off(429, '{"error":{"message":"The model is overloaded. Please try again later."}}'), 'busy', 'a busy minute is not "switched off"');
  assert.equal(off(400, '{"error":{"message":"Invalid argument: image too small"}}'), '', 'an ordinary mistake is neither'); assert.equal(off(500, quota), ''); assert.equal(off(403, '{"error":{"message":"API key not valid."}}'), '');
  /* Google's own sentence, short, for the owner's screen; never more than that */
  assert.equal(said(quota), 'You exceeded your current quota, please check your plan and billing details. Quota exceeded for metric: free_tier_requests, limit: 0');
  assert.equal(said('plain text, not JSON'), 'plain text, not JSON'); assert.equal(said(JSON.stringify({ error: { message: 'm'.repeat(900) } })).length, 240);
  const e = refused('no_quota', quota); assert.equal(e.message, 'no_quota'); assert.match(e.detail, /^You exceeded your current quota/); assert.equal(refused('busy', quota).detail, '', 'only a refusal of the key is quoted'); assert.equal(refused('ai_failed', '').detail, '');
  /* both paths use it: the picture (and every text) request ... */
  const g = FN.slice(FN.indexOf('async function gemini('), FN.indexOf('\n}', FN.indexOf('async function gemini(')));
  /* rewritten 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"). Before: the key was always the app's,
     `const key = Deno.env.get("GEMINI_API_KEY") || ""; ...`. A picture can now run on a member's own Google key, so the request
     says which key it runs on (way); without one it is the app's, as for every text request. */
  assert.match(g, /const key = way \? way\.key : Deno\.env\.get\("GEMINI_API_KEY"\) \|\| ""; if \(!key\) throw new Error\("not_configured"\);/);
  assert.match(g, /const no = r\.ok \? "" : off\(r\.status, await r\.clone\(\)\.text\(\)\); if \(no\) throw refused\(no, await r\.text\(\)\);/); assert.match(g, /throw new Error\("no_model"\);/);
  /* ... and the video request, which had its own copy of the old rule */
  /* rewritten 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"). Before: these two lines stood inside
     the `video` action. A video can now be started at a second provider, so asking Google is its own function (veoStart); the rule
     it reads Google's refusal with is the same one. */
  const v = FN.slice(FN.indexOf('async function veoStart('), FN.indexOf('async function veoEnd('));
  assert.match(v, /const no = r\.ok \? "" : off\(r\.status, t\); if \(no\) \{ lastErr = no; lastWhy = t; break; \}/); assert.match(v, /if \(!op\) throw refused\(lastErr \|\| "ai_failed", lastWhy\);/);
  assert.match(FN.slice(FN.indexOf('if (b.action === "video")'), FN.indexOf('if (b.action === "video_find")')), /await veoStart\(prompt, String\(b\.image\), way\)/);
  assert.equal((FN.match(/\/quota\|billing/g) || []).length, 1, 'one place decides what "switched off" is');
});

test('the server: when Google refuses, nothing is taken, the answer is 503 with the reason, and only the owner reads Google\'s words', () => {
  const c = FN.slice(FN.lastIndexOf('} catch (e) {'));
  assert.match(c, /await refund\(me\.uid, paid\);\s+const msg = String\(\(e as Error\)\.message \|\| e\), offKey = msg === "not_configured" \|\| msg === "no_quota" \|\| msg === "no_model";/, 'what was taken for this request is given back first');
  assert.match(c, /const detail = me\.owner && offKey \? String\(\(e as \{ detail\?: string \}\)\.detail \|\| ""\) : "";/, 'Google\'s words are for the owner only');
  assert.match(c, /return out\(req, msg === "busy" \? 429 : offKey \? 503 : 502, detail \? \{ error: msg, detail \} : \{ error: msg \}\);/);
  /* a video without a key on the server is refused before a credit is taken */
  const v = FN.slice(FN.indexOf('if (b.action === "video")'), FN.indexOf('if (b.action === "video_find")'));
  /* rewritten 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"). Before: the action looked for the
     app's Google key itself and then took VIDEO_PRICE. Which key the request runs on is now decided in one place (wayFor: the
     person's own, or the app's for that model's provider; none: 503 not_configured), still before anything is taken, and what is
     taken is that model's price. */
  const way = 'const way = await wayFor(b, m.provider, me, m.id); if ("stop" in way) return out(req, way.status, { error: way.stop });';
  assert.ok(v.indexOf(way) > 0 && v.indexOf(way) < v.indexOf('await pay(me.uid, price)'), 'no key: said before paying');
  assert.match(FN.slice(FN.indexOf('async function wayFor('), FN.indexOf('function off(')), /const key = appKey\(provider\); if \(!key \|\| \(modelId && modelsOff\(\)\.includes\(modelId\)\)\) return \{ stop: "not_configured", status: 503 \};/);
  /* the phone's one caller keeps the reason and Google's words on the error it throws */
  assert.match(AM, /var er = new Error\(j && j\.error \|\| 'ai'\); er\.detail = String\(j && j\.detail \|\| ''\)\.slice\(0, 240\); throw er;/);
});

test('the phone: the card stops with that line and "Try again"; nothing more is asked or spent until that tap', () => {
  const st = fnBody(UI, 'stop');
  assert.match(st, /d\.run = false; d\.stage = C\.stageOf\(d\);/, 'the progress card stops');
  assert.match(st, /C\.failOf\(m, d\.stage\);/); assert.match(st, /if \(owner\(\) && e && e\.detail\) d\.why = String\(e\.detail\);/, 'only the owner keeps what Google said');
  assert.ok(!/go\(d\)|makePic|makeClip|call\(/.test(st.replace(/c\.cont = d\.id;[^\n]*\n[^\n]*go\(d\);/, '')), 'a refusal is never tried again by itself (the one go(d) here only ends a "Continue" that did not come)');
  /* a step that says no ends the run at once: the steps after it are not asked */
  /* updated 29 Dec 2026 (DECISIONS.md "29 Dec 2026: Make a video: always a way that works"). Before: the same line without `if (d.stage === 'done' && !d.own) offClear();` (a video the app's own maker finished means it is on: what was remembered of an "off" is forgotten) */
  assert.match(fnBody(UI, 'go'), /step\(\)\.then\(function \(\) \{ delete GOING\[d\.id\]; d\.run = false; d\.stage = C\.stageOf\(d\); save\(d\); if \(d\.stage === 'done' && !d\.own\) offClear\(\); paint\(\); loadCR\(\); \}, function \(e\) \{ delete GOING\[d\.id\]; stop\(d, e\); \}\);/);
  assert.match(fnBody(UI, 'pics'), /function next\(\) \{ if \(at >= todo\.length \|\| bad\) return Promise\.resolve\(\);/, 'after a refused picture no further picture is asked for');
  assert.match(fnBody(UI, 'settle'), /if \(w\.err\) return w\.no\(w\.err\);/, 'the server\'s own reason for a refused video reaches the line');
  /* the card: the line, then the button, then (for the owner) Google's words under it, so the button stays in view */
  /* 27 Dec 2026 (evening, the lead's wiring of Connect your AI): a script from the assistant has its own branch with its own button
     before this one, so the button is looked for after the line */
  /* rewritten 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"). Before: `C.failLine(code, L, owner())`
     and `t('fSays', {d: d.why})`. A video can now stop at the model marketplace, so the owner's line and the words quoted under the
     button follow the provider the run went to (d.prov); for Google they are what they were. */
  const card = fnBody(UI, 'cardHTML'), a = card.indexOf('C.failLine(code, L, owner(), d.prov)'), b = card.indexOf('data-rx="retry"', a), c = card.indexOf('t(d.prov === \'fal\' ? \'fSaysM\' : \'fSays\', {d: d.why})');
  assert.ok(a > 0 && b > a && c < 0, 'line, button; the provider\'s words are shown to nobody (29 Dec 2026)'); assert.doesNotMatch(card, /rx-why|fSays/);
  assert.equal(C.failLine('off', 'en', true, undefined), C.TX.fOff[0]); assert.equal(C.failLine('off', 'en', true, 'fal'), C.TX.fOff[0]);
  /* it stopped before any picture came: no tall empty frame above the line, so the line, the button and the small actions stand above the composer */
  assert.match(UI, /function bare\(d\) \{ return !d\.run && !\(d\.scenes\[0\] && d\.scenes\[0\]\.pic === 'ok'\) && !\(d\.stage === 'done' && d\.mode === 'video'\); \}/);
  /* updated 29 Dec 2026 (DECISIONS.md "29 Dec 2026: Make a video: always a way that works"). Before: '<div class="rx-box' + (d.run ? ' is-busy' : bare(d) ? ' is-bare' : '') + '">': a small empty frame with a play sign stood over the line that said why nothing came. Now there is no frame at all when there is nothing in it. */
  assert.match(fnBody(UI, 'boxHTML'), /if \(bare\(d\)\) return '';\n\s+return '<div class="rx-box' \+ \(d\.run \? ' is-busy' : ''\) \+ '">'/);
  assert.match(fnBody(UI, 'cardHTML'), /'<article class="rx-card' \+ \(bare\(d\) \? ' is-bare' : ''\) \+ '" data-id="' \+ d\.id \+ '">'/);
  assert.match(CSS, /\.rx-box\.is-bare\{height:112px\}/); assert.match(CSS, /\.rx-card\.is-bare>\.rx-box\{display:none\}/, 'on a low screen the empty frame is not there at all');
  /* "Try again" goes on from the step that stopped, and clears the old line first */
  assert.match(fnBody(UI, 'retry'), /verify\(d\)\.then\(function \(\) \{ go\(d\); \}\);/); assert.match(fnBody(UI, 'go'), /d\.run = true; d\.fail = ''; delete d\.why; save\(d\);/);
  /* what the button would take: nothing was made, so everything; the owner sees no price */
  const d = gen({ n: 1 }); d.scenes = [C.sceneNew({ beat: 'hook', act: 'You walk.', say: 'Look at this orange.' })]; d.fail = 'off';
  assert.deepEqual(C.genLeft(back(d), null, false), { pictures: 1, videos: 20, total: 21 }); assert.equal(C.genLeft(back(d), null, true).total, 0);
  d.scenes[0].pic = 'ok'; d.fail = 'offv'; assert.deepEqual(C.genLeft(back(d), null, false), { pictures: 0, videos: 20, total: 20 }, 'the picture that was paid is not bought again');
  /* who the owner is: the server's answer to "credits", else the Studio's own knowledge */
  assert.match(fnBody(UI, 'owner'), /return CR \? !!CR\.owner : !!\(S\.owner && S\.owner\(\)\);/);
  /* the older picture tools of the Studio (studio/ai-media.js) say it the same way instead of a line about keys for everyone */
  assert.match(AM, /S\.toast\(m === 'not_configured' \? t\(own \? 'noKey' : 'offAll'\) : offKey \? t\(own \? 'noQuota' : 'offAll'\) :/);
});

/* ---------------- "the way he talks, the way his gestures" ---------------- */
test('the moves of the "Like this" video: what the body does, in words, in order, without a word about who made them', () => {
  const sn = C.seenOf(SEEN);
  assert.deepEqual(sn.moves, [{ t: 0.5, what: 'leans toward the lens' }, { t: 2, what: 'points at the lens' }, { t: 7, what: 'counts on the fingers' }, { t: 10, what: 'shrugs and smiles' }, { t: 15, what: 'nods twice' }],
    'out of order, about who it is, a claim, after the end, without its second or empty: dropped');
  assert.equal(sn.frame, 'Close shot in the driver seat of a parked car, one hand on the wheel.', 'the sentence about who sits there is dropped from the set-up too');
  assert.equal(C.moveSay('leans toward the lens'), 'leans toward the lens'); for (const who of ['The woman waves', 'He points at it', 'flips her hair', 'Der Mann winkt', 'La mujer saluda']) assert.equal(C.moveSay(who), '', who);
  const many = C.seenOf({ sec: 60, moves: Array.from({ length: 20 }, (_, i) => ({ t: i, what: 'move number ' + i + ' ' + 'x'.repeat(200) })) });
  assert.equal(many.moves.length, C.LIMITS.moves); assert.equal(C.LIMITS.moves, 12); assert.equal(many.moves[0].what.length, C.LIMITS.move); assert.equal(C.LIMITS.move, 90);
  assert.deepEqual(C.seenOf({}).moves, []); assert.deepEqual(C.seenOf({ moves: 'nonsense' }).moves, []);
  /* they are part of what was read, and stay across a reload */
  const r = C.cleanRead(RAW, WORDS, sn); assert.deepEqual(r.moves, sn.moves); assert.deepEqual(C.cleanRead(r).moves, sn.moves); assert.deepEqual(C.cleanRead(RAW, WORDS).moves, [], 'not watched: none invented');
  const d = gen({ like: true, text: '', read: r }); assert.deepEqual(back(d).read.moves, sn.moves); assert.equal(C.inRead({ words: WORDS, seen: SEEN }).seen.moves.length, 5, 'the server cleans them the same way');
  /* which moves belong to which clip: by the second they happened; by their order when the length is not known */
  assert.deepEqual([0, 1].map(i => C.movesFor(r, i, 2)), [['leans toward the lens', 'points at the lens', 'counts on the fingers'], ['shrugs and smiles', 'nods twice']]);
  assert.deepEqual([0, 1, 2, 3].map(i => C.movesFor(r, i, 4)), [['leans toward the lens', 'points at the lens'], ['counts on the fingers'], ['shrugs and smiles'], ['nods twice']]);
  assert.deepEqual(C.movesFor(r, 0, 1), ['leans toward the lens', 'points at the lens', 'counts on the fingers', 'shrugs and smiles'], 'at most four in one clip of 8 seconds'); assert.equal(C.LIMITS.movesClip, 4);
  assert.deepEqual([0, 1].map(i => C.movesFor(Object.assign({}, r, { sec: 0 }), i, 2)), [['leans toward the lens', 'points at the lens', 'counts on the fingers'], ['shrugs and smiles', 'nods twice']]);
  assert.deepEqual(C.movesFor(null, 0, 2), []); assert.deepEqual(C.movesFor(C.cleanRead(RAW, WORDS), 0, 2), []);
  /* the same look at the video that writes its words down notes them: nothing else is fetched (supabase/functions/studio-ai) */
  assert.match(SAI, /moves: \{ type: "ARRAY", items: \{ type: "OBJECT", properties: \{ t: \{ type: "NUMBER" \}, what: \{ type: "STRING" \} \}, required: \["t", "what"\] \} \} \}, required: \["transcript", "onscreen", "sec", "timed", "cuts", "energy", "frame", "moves"\]/);
  assert.match(SAI, /"`moves`: what the body, the hands and the head DO over the video, in order: at most 12 entries, each with `t` \(the second it starts\) and `what` in English in at most 8 words, without a subject and without pronouns/);
  assert.match(SAI, /Only movement\. Nothing about who is in it: no gender, age, looks, hair, skin, clothes or name\./);
  assert.match(SAI, /moves: \(Array\.isArray\(r\.moves\) \? r\.moves : \[\]\)\.slice\(0, 12\)\.map\(\(q: any\) => \(\{ t: Math\.max\(0, Math\.min\(600, \+q\?\.t \|\| 0\)\), what: clip\(q\?\.what, 90\) \}\)\)/);
});

test('the moves reach the script and every clip, with the pace, the tone and the energy; the video model gets a first picture and words, never another video', () => {
  const r = C.cleanRead(RAW, WORDS, C.seenOf(SEEN));
  const sp = C.scriptPrompt({ read: r, thing: { none: true, name: 'My mornings' }, me: {}, lang: 'en', n: 2 });
  assert.match(sp, /HOW THE BODY MOVED in that video, scene by scene \(what the hands, the head and the body did; nothing about who it was\):\nScene 1: leans toward the lens; points at the lens; counts on the fingers\nScene 2: shrugs and smiles; nods twice\n/);
  assert.match(sp, /Put each scene's moves into that scene's `act`, as things the creator does \("You lean in and point at the lens"\)\. Leave out a move that needs a thing the creator does not have\./);
  assert.ok(!C.scriptPrompt({ read: C.cleanRead(RAW, WORDS), thing: { none: true, name: 'My mornings' }, me: {}, lang: 'en', n: 2 }).includes('HOW THE BODY'), 'nothing noted: nothing said');
  assert.ok(!/blonde|She has/.test(sp), 'nothing about who was in it');
  const cp = C.clipPrompt({ say: 'Give me ten seconds.', act: 'You lean in.', pace: 'fast', tone: ['direct', 'warm'], lang: 'en', moves: C.movesFor(r, 0, 2), energy: 'lively' });
  assert.match(cp, /HOW THE BODY MOVES, in this order, each move small and natural, on the words it fits: leans toward the lens; points at the lens; counts on the fingers\.\n/);
  assert.match(cp, /HOW THEY TALK: fast, the sentences close together, direct and plain, warm and friendly; lively, the hands often in the picture\./);
  assert.ok(!C.clipPrompt({ say: 'Give me ten seconds.', pace: 'fast', tone: ['direct'], lang: 'en' }).includes('HOW THE BODY MOVES'));
  /* the phone sends each clip its own moves; the server cleans them once more before they go into the prompt */
  assert.match(fnBody(UI, 'makeClip'), /var mv = liked\(d\) \? C\.movesFor\(d\.read, i, d\.scenes\.length\) : \[\], act = x\.act \|\| d\.idea \|\| '', quiet = !C\.words\(x\.say\);/);
  assert.deepEqual(C.inClip({ say: 'Hi there.', moves: ['leans toward the lens', 'her hair falls', 'points at the lens', 'a', 'b', 'c', 'd'], energy: 'wild' }),
    { ok: { say: 'Hi there.', act: '', pace: 'medium', tone: [], lang: 'en', moves: ['leans toward the lens', 'points at the lens', 'a', 'b'] } }, 'who-words dropped, four at most, an energy from the list or none');
  assert.equal(C.inClip({ say: 'Hi there.', energy: 'lively' }).ok.energy, 'lively');
  assert.match(FN, /const prompt = scene \? RC\.clipPrompt\(scene\.ok\) :/);
  /* a video request carries ONE picture (this video's own first picture) and text; there is no field for another video */
  const call = fnBody(UI, 'makeClip').match(/call\(\{action: 'video'[\s\S]*?\}\); \}\)/)[0];
  /* rewritten 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"). Before: the same list without `model`
     and `own`. The request now also names the video model the tap chose and says whether it runs on the person's own key (yes or
     no: the key itself is not in this file). Still ONE picture and text, and no field for another video. */
  assert.deepEqual([...call.matchAll(/\b(\w+):/g)].map(m => m[1]), ['action', 'kind', 'rid', 'model', 'own', 'image', 'say', 'act', 'pace', 'tone', 'lang', 'energy', 'moves', 'silent']);
  assert.match(call, /model: d\.model \|\| undefined, own: ownOf\(d\),/); assert.match(fnBody(UI, 'ownOf'), /return d\.own === true;/);
  assert.match(fnBody(UI, 'makeClip'), /return url\('pic:' \+ d\.id \+ ':' \+ i\)\.then\(function \(u\) \{ return AM\(\)\.b64\(u, 1024\); \}\)/, 'the picture is the one made for this clip');
  /* the progress card says what was taken over */
  assert.equal(C.t('gLearn', 'de', { v: 'Schnell · direkt und warm', n: 5 }), 'Davon gelernt: Schnell · direkt und warm · 5 Bewegungen'); assert.equal(C.t('gLearn0', 'es', { v: 'x' }), 'Aprendido de él: x');
});

test('only your face: no picture, frame or cover of the other video is ever sent; its set-up travels as words', () => {
  /* every picture request: the person's own photos, and for the later clips this video's own first picture */
  const mp = fnBody(UI, 'makePic');
  assert.match(mp, /refs: f\.concat\(first \? \[first\] : clothes \? \[clothes\] : \[\]\), nMe: f\.length,/);   /* updated 29 Dec 2026 (DECISIONS.md "29 Dec 2026: Make a video: always a way that works"). Before: refs: f.concat(first ? [first] : []); the clothes photo the person chose themselves may follow their own photos */ assert.match(mp, /f = faces\(\)\.slice\(0, LIM\.faces\)/);
  /* updated 29 Dec 2026 (DECISIONS.md "29 Dec 2026: Make a video: always a way that works"). Before: … : Promise.resolve('')) right after the first picture; for the first clip the clothes photo the person chose stands there now */
  assert.match(mp, /\(i > 0 \? url\('pic:' \+ d\.id \+ ':0'\)\.then\(function \(u\) \{ return u \? AM\(\)\.b64\(u, 1024\) : ''; \}\) : d\.wearPic \? /, '"first" is this entry\'s own first picture'); assert.match(mp, /var first = i > 0 \? extra : '', clothes = i > 0 \? '' : extra;/);
  assert.ok(!/cover|thumb|src\.|sw\(\)|card/.test(mp), 'nothing of the Swipe file is in a picture request');
  /* the Swipe file's cover is only DRAWN (in the slot and in the grid), never read into a request */
  for (const fn of ['watch', 'script', 'write', 'makePic', 'makeClip', 'pics', 'clips', 'contGo', 'move', 'again']) assert.ok(!/S\.cover/.test(fnBody(UI, fn)), fn);
  assert.equal((UI.match(/S\.cover\(/g) || []).length, 3, 'the slot, the grid and the choice "like in the video"');   /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"). Before: 2 */
  /* watching the video is the Studio's own "words" request with the link: the answer is text */
  assert.match(fnBody(UI, 'watch'), /S\.ai\(\{action: 'words', link: d\.src\.link, watch: true\}\)/); assert.ok(!/refs|image|b64/.test(fnBody(UI, 'watch')));
  /* the server counts the photos: the person's, plus this video's own first picture when it is named as that, and no more */
  assert.ok(C.inFrame({ look: 'own', nMe: 2, act: 'You wave.', show: false }, 2)); assert.equal(C.inFrame({ look: 'own', nMe: 2, act: 'You wave.', show: false }, 3), null);
  assert.ok(C.inFrame({ look: 'own', nMe: 1, act: 'You wave.', show: false, prev: true }, 2)); assert.equal(C.inFrame({ look: 'own', nMe: 1, act: 'You wave.', show: false, prev: true }, 3), null);
  assert.equal(C.inFrame({ look: 'car', nMe: 1, act: 'You wave.', thing: 'x', prev: true }, 3), null, 'a picture with a thing has no "earlier moment" photo');
  assert.match(FN, /const frame = kind === "scene" \? RC\.inFrame\(b, refs\.length\) : null; if \(kind === "scene" && !frame\) return out\(req, 400, \{ error: "bad_request" \}\);/);
  /* the prompt says whose face it is, in every case */
  for (const o of [{ look: 'own', show: false }, { look: 'own', show: false, frame: 'Close shot in a parked car.', same: true }, { look: 'own', show: false, prev: true }, { look: 'car', show: false }])
    assert.match(C.framePrompt(Object.assign({ act: 'You wave.', thing: '', nMe: 1 }, o)), /WHO: only the person in the first reference photo: the same face, skin tone, hair, body and age, clearly the same person\. Nobody else is in the picture/);
  /* and the set-up of the other video reaches the prompt without the sentence about who was in it */
  const fr = C.inFrame({ look: 'own', nMe: 1, act: 'You wave.', show: false, frame: SEEN.frame, same: true }, 1); assert.equal(fr.frame, 'Close shot in the driver seat of a parked car, one hand on the wheel.'); assert.ok(!C.framePrompt(fr).includes('blonde'));
  assert.match(C.t('onlyYou', 'en'), /Only you are in the video\. Never another real person\./); assert.equal(C.t('likeS', 'de'), 'Es behält den Ort, die Art zu reden und die Bewegungen. Gesicht und Worte sind deine.');
});

/* ---------------- one tap ---------------- */
test('ONE tap: the number beside send is exactly what a fresh video needs, for every length, with and without "Like this", typed or written for you', () => {
  const typed = 'Stop what you are doing. This changed my mornings. Try it once and tell me. It takes one minute. You need nothing for it. Start tomorrow.';
  for (const like of [false, true]) for (const n of [1, 2, 3, 4]) for (const text of like ? ['', typed] : ['I walk through a market and pick up an orange', 'I sit in my car "' + typed + '"']) {
    const plan = C.genPlan({ text, like, mode: 'video', n, faces: 1 }); assert.equal(plan.err, '');
    const d = C.genNew({ plan, text, src: like ? SRC : null, words: like ? WORDS : null }, 1700000000000 + n);
    assert.deepEqual(C.genLeft(d, null, false), C.genCost(plan, null, false), 'what the entry needs is what the tap said: ' + JSON.stringify({ like, n, typed: !!plan.say }));
    assert.equal(C.genCost(plan, null, false).total, plan.n * 21); assert.equal(d.n, plan.n);
    if (plan.say) { assert.equal(d.scenes.length, plan.n); assert.equal(d.scenes.map(x => x.say).join(' '), typed, 'typed words are used exactly as typed'); for (const x of d.scenes) assert.ok(C.words(x.say) <= C.LIMITS.sayWords); }
    else assert.equal(d.scenes.length, 0, 'the words are written first, never longer than the length that was paid');
  }
  /* the script that comes back is cut to the length that was asked for: never more clips than the number said */
  assert.match(fnBody(UI, 'script'), /got\.scenes = got\.scenes\.slice\(0, C\.sceneCount\(n\)\); return got;/); assert.match(fnBody(UI, 'write'), /return script\(d, d\.n\)\.then\(function \(got\) \{/);
  /* the owner: nothing, and the bar says so in a word */
  assert.deepEqual(C.genCost(C.genPlan({ text: 'I walk through a market', mode: 'video', n: 4, faces: 1 }), null, true), { pictures: 0, videos: 0, total: 0 }); assert.deepEqual(C.TX.gFree, ['Free', 'Gratis', 'Gratis']);
  /* the length: 8 s alone, 15 s with a video to go by; the chip says seconds */
  assert.equal(C.genDefaultN(false), 1); assert.equal(C.genDefaultN(true), 2); assert.match(fnBody(UI, 'planNow'), /n: c\.n \|\| C\.genDefaultN\(like\)/); assert.equal(C.t('gLen', 'en', { s: C.secOf(2) }), '15 s');
  /* a word the app does not allow is said under the box before anything is asked or spent */
  for (const [text, err, line] of [['I show how "this cures my cold in one day"', 'health', 'No health promises. Say what it is and how you use it.'], ['My day "five stars from my customers"', 'review', 'No ratings or customer voices. Show it instead.']]) {
    assert.equal(C.genPlan({ text, mode: 'video', n: 1, faces: 1 }).err, err); assert.equal(C.t(err === 'health' ? 'eHealth' : 'eReview', 'en'), line); }
  const sd = fnBody(UI, 'send'); assert.ok(sd.indexOf('if (plan.err)') < sd.indexOf('C.genNew(') && sd.indexOf('if (plan.err)') < sd.indexOf('lack('));
  assert.match(fnBody(UI, 'errText'), /return e === 'face' \? t\('needFace'\) : e === 'idea' \? t\('needIdea'\) : e === 'next' \? t\('eNext'\) : e === 'long' && !contOf\(\) \? t\('eLongAll', \{n: LIM\.sayWords \* LIM\.scenesMax\}\) : problemText\(e\);/);
  assert.equal(C.t('eLongAll', 'en', { n: 80 }), 'Too many words: at most 80 fit into 30 seconds.');
});

test('the order of the one tap: watch, write, first picture(s), clip(s), join; each step only when the one before is there', () => {
  const r = C.cleanRead(RAW, WORDS), ok = { pic: 'ok', vid: 'ok' };
  assert.deepEqual([{ src: SRC, scenes: [] }, { src: SRC, read: { free: true }, scenes: [] }, { src: SRC, read: r, scenes: [] }, { scenes: [] }, { scenes: [{ pic: 'none' }] }, { scenes: [{ pic: 'ok', vid: 'none' }] },
    { scenes: [ok, { pic: 'ok', vid: 'busy' }] }, { scenes: [ok] }, { scenes: [ok], joined: 'yes' }, { scenes: [ok], joined: 'no' }, { mode: 'photo', scenes: [{ pic: 'none' }] }, { mode: 'photo', scenes: [{ pic: 'ok' }] }].map(C.stageOf),
  ['watch', 'watch', 'write', 'write', 'pics', 'clips', 'clips', 'join', 'done', 'done', 'pics', 'done']);
  assert.match(UI, /var STEP = \{watch: watch, write: write, pics: pics, clips: clips, join: join\};/);
  /* the first picture first: the others are made to match it */
  assert.match(fnBody(UI, 'pics'), /return \(todo\[0\] === 0 \? makePic\(d, todo\[at\+\+\]\) : Promise\.resolve\(\)\)\.then\(function \(\) \{ return Promise\.all\(\[next\(\), next\(\)\]\); \}\)/);
  /* the one line that changes */
  const d = gen({ like: true, text: '', n: 2 }); const line = () => LANGS.map(l => C.genLine(back(d), l));
  assert.deepEqual(line(), ['Watching the video', 'Schaue das Video an', 'Viendo el vídeo']);
  d.read = r; assert.deepEqual(line(), ['Writing your words', 'Schreibe deine Worte', 'Escribiendo tus palabras']);
  d.scenes = [C.sceneNew({ beat: 'hook', act: 'You lean in.', say: 'Give me ten seconds.' }), C.sceneNew({ beat: 'ask', act: 'You point.', say: 'Try it tomorrow.' })]; assert.deepEqual(line(), ['Your first picture', 'Dein erstes Bild', 'Tu primera imagen']);
  d.scenes[0].pic = 'ok'; assert.deepEqual(line(), ['Picture 2 of 2', 'Bild 2 von 2', 'Imagen 2 de 2']);
  d.scenes[1].pic = 'ok'; assert.deepEqual(line(), ['Video 1 of 2', 'Video 1 von 2', 'Vídeo 1 de 2']);
  d.scenes[0].vid = 'ok'; assert.deepEqual(line(), ['Video 2 of 2', 'Video 2 von 2', 'Vídeo 2 de 2']);
  d.scenes[1].vid = 'ok'; assert.deepEqual(line(), ['Putting it together', 'Setze es zusammen', 'Montándolo']);
  d.joined = 'yes'; assert.deepEqual(line(), ['Your video', 'Dein Video', 'Tu vídeo']);
  const one = gen({ n: 1, text: 'I sit in my car "Hello there my friends."' }); one.scenes[0].pic = 'ok'; assert.equal(C.genLine(back(one), 'en'), 'Making your video', 'one clip is "your video", not "1 of 1"');
});

test('Photo mode: one picture for 1 credit; "Make it move" turns exactly that picture into a video, with the text as what happens', () => {
  const plan = C.genPlan({ text: 'Me at the beach at sunset', mode: 'photo', n: 3, faces: 1 });
  assert.deepEqual([plan.mode, plan.n, plan.pics, plan.vids, plan.say, plan.idea, plan.err], ['photo', 1, 1, 0, null, 'Me at the beach at sunset', '']); assert.deepEqual(C.genCost(plan, null, false), { pictures: 1, videos: 0, total: 1 });
  const like = C.genPlan({ text: '', like: true, mode: 'photo', faces: 1 }); assert.deepEqual([like.err, like.pics, like.vids], ['', 1, 0], 'with a video to go by an empty box is enough: its set-up, with you');
  assert.equal(C.t('phPhotoLike', 'en'), 'Anything to add? Empty: the same set-up, with you.'); assert.equal(C.t('phPhoto', 'de'), 'Was ist auf dem Bild?');
  const ph = gen({ mode: 'photo', text: 'Me at the beach at sunset' }); assert.deepEqual([ph.stage, ph.scenes.length, ph.scenes[0].act, ph.scenes[0].say], ['pics', 1, 'Me at the beach at sunset', '']);
  assert.equal(C.genLine(ph, 'en'), 'Making your photo'); ph.scenes[0].pic = 'ok'; assert.equal(back(ph).stage, 'done'); assert.equal(C.genLine(back(ph), 'es'), 'Tu foto'); assert.equal(back(ph).run, false);
  /* a photo that goes by a video is watched first (for its set-up), but nothing is written and no clip is made */
  const pl = gen({ mode: 'photo', like: true, text: '' }); assert.equal(pl.stage, 'watch'); pl.read = C.cleanRead(RAW, WORDS, C.seenOf(SEEN)); assert.equal(back(pl).stage, 'pics');
  /* "Make it move": a new entry beside the photo, its picture a copy of exactly that file, one video and nothing else */
  const mv = fnBody(UI, 'move');
  assert.match(mv, /if \(lack\(C\.price\(CR\)\.video\)\) return;/); assert.match(mv, /copy\('pic:' \+ d\.id \+ ':0', 'pic:' \+ n\.id \+ ':0'\)\.then\(function \(\) \{ start\(n\); \}\);/); assert.ok(!/makePic|action: 'image'/.test(mv), 'no new picture');
  assert.match(mv, /var p = C\.genParse\(d\.prompt, false\), sy = say0 == null \? p\.say : say0, bad = sy \? C\.sayProblem\(sy\) : '';/, 'words in quotes in its text are spoken');
  const n = C.genMove(back(ph), '', 1700000002000); assert.deepEqual([n.stage, n.still, n.scenes[0].pic, n.scenes[0].act, n.scenes[0].say], ['clips', true, 'ok', 'Me at the beach at sunset', '']);
  /* without words nobody speaks: the clip says what happens instead of what is said */
  assert.deepEqual(C.inClip({ say: '', silent: true, act: 'Me at the beach at sunset' }), { ok: { say: '', act: 'Me at the beach at sunset', pace: 'medium', tone: [], lang: 'en' } });
  assert.deepEqual(C.inClip({ say: '' }), { error: 'bad_request' }, 'only when asked for');
  assert.equal(C.inClip({ say: '', silent: true }).ok.act, 'breathes, blinks and moves a little, looking into the lens', 'nothing said about what happens: the picture only comes alive');
  const q = C.clipPrompt({ say: '', act: 'Me at the beach at sunset', lang: 'en' });
  assert.match(q, /THE PERSON in the picture does not speak\. No speech and no voice-over: only the quiet sound of the place\.\nWHAT THEY DO \(written to them as "you"\): Me at the beach at sunset/); assert.ok(!q.includes('HOW THEY TALK'));
  /* "Again" on such a video moves the same photo once more */
  assert.match(UI, /if \(k === 'again'\) return d\.still \? move\(d, d\.scenes\[0\]\.say\) : again\(d\);/);
  assert.deepEqual(C.TX.gMove, ['Make it move', 'In Bewegung bringen', 'Darle movimiento']);
});

test('leaving, coming back and a reload at every step: what a tap asked for goes on; what would spend again waits for a tap', () => {
  /* every stage comes back as itself and still "running" (the screen goes on with it when it is opened) */
  const r = C.cleanRead(RAW, WORDS), sc = () => [C.sceneNew({ beat: 'hook', act: 'You lean in.', say: 'Give me ten seconds.' }), C.sceneNew({ beat: 'ask', act: 'You point.', say: 'Try it tomorrow.' })];
  const d = gen({ like: true, text: '', n: 2 }); assert.deepEqual([back(d).stage, back(d).run], ['watch', true]);
  d.read = r; assert.deepEqual([back(d).stage, back(d).run], ['write', true]);
  d.scenes = sc(); d.scenes[0].pic = 'busy'; assert.deepEqual([back(d).stage, back(d).run, back(d).scenes[0].pic], ['pics', true, 'none']);
  d.scenes.forEach(x => { x.pic = 'ok'; }); d.scenes[0].vid = 'busy'; d.scenes[0].op = 'models/v/operations/abc'; assert.deepEqual([back(d).stage, back(d).run, back(d).scenes[0].vid], ['clips', true, 'busy']);
  d.scenes.forEach(x => { x.vid = 'ok'; x.op = ''; }); assert.deepEqual([back(d).stage, back(d).run], ['join', true]);
  d.joined = 'yes'; assert.deepEqual([back(d).stage, back(d).run], ['done', false]);
  /* opening the screen: the credits are asked first (who is the owner, what is there), then every run is looked at */
  assert.match(fnBody(UI, 'open'), /loadCR\(\)\.then\(resumeAll, resumeAll\);/);
  const ra = fnBody(UI, 'resumeAll');
  assert.match(ra, /verify\(d\)\.then\(function \(\) \{/, 'first: are its pictures and videos still on this phone?');
  assert.match(ra, /var paid = d\.stage === 'pics' \|\| \(d\.stage === 'clips' && d\.scenes\.some\(function \(x\) \{ return x\.vid !== 'ok' && x\.vid !== 'busy'; \}\)\);/, 'watching, writing, a video that is being made and joining cost nothing more');
  assert.match(ra, /var cut = d\.stage === 'pics' && !owner\(\) && d\.scenes\.some\(function \(x\) \{ return x\.pask; \}\);/, 'a picture whose answer never came may be paid: never made again silently');
  assert.match(ra, /if \(!cut && !\(paid && Date\.now\(\) - d\.up > FRESH\)\) return go\(d\);/); assert.match(UI, /var FRESH = 30 \* 60000;/);
  assert.match(ra, /d\.run = false; d\.fail = cut \? 'picLost' : 'paused'; save\(d\); resume\(d\); paint\(\);/, 'a video that is already being made is still fetched');
  assert.deepEqual(LANGS.map(l => C.failLine('paused', l)), ['This one is not finished. Nothing more was taken.', 'Dieses hier ist nicht fertig. Mehr wurde nicht abgezogen.', 'Este no está terminado. No se cobró nada más.']);
  assert.match(fnBody(UI, 'cardHTML'), /var code = d\.fail \|\| \(!d\.run && d\.stage !== 'done' \? 'paused' : ''\)/, 'an entry that neither runs nor is done says so, with "Go on" and its price');
  assert.deepEqual(C.TX.gGoOn, ['Go on', 'Weitermachen', 'Seguir']);
  /* a paid video job is found again by its request's name (the lead's rid / video_find path, kept as it was) */
  assert.match(fnBody(UI, 'resume'), /if \(x\.op\) poll\(d, i\); else if \(x\.rid\) find\(d, i, 0\); else \{ x\.vid = 'none'; save\(d\); \}/); assert.match(fnBody(UI, 'find'), /call\(\{action: 'video_find', rid: x\.rid\}\)/);
  /* files that went missing on the phone: what is gone is made again, the rest is kept */
  assert.match(fnBody(UI, 'verify'), /if \(r\[1\] == null\) \{ x\.vid = 'none'; lost = true; \} if \(r\[0\] == null\) \{ x\.pic = 'none';/);
  /* the composer too: the text, the chosen video, the mode and the length */
  assert.match(fnBody(UI, 'comp'), /COMP = \{text: C\.text\(o\.text, LIM\.prompt\), like: String\(o\.like \|\| ''\)\.slice\(0, 80\), mode: o\.mode === 'photo' \? 'photo' : 'video', n: \+o\.n >= 1 && \+o\.n <= LIM\.scenesMax \? Math\.round\(\+o\.n\) : 0, cont:/);
  assert.match(UI, /if \(el\.id === 'rxText'\) \{ comp\(\)\.text = el\.value; saveComp\(true\); grow\(\);/, 'what is typed is kept as it is typed');
  /* a phone that cannot keep files says so instead of taking credits for pictures it would lose */
  assert.match(fnBody(UI, 'send'), /if \(noStore\) return say\(t\('noStore'\)\);/); assert.ok(fnBody(UI, 'send').indexOf('if (noStore)') < fnBody(UI, 'send').indexOf('C.genNew('));
});

/* ---------------- the door and the composer ---------------- */
test('the door: Studio > You > AI > "Make a video (AI)" opens the screen itself; the Swipe file\'s "Remake this video" opens it with that video in the slot', () => {
  assert.match(HOME, /if \(k === 'remix'\) return W\.StudioRemix && W\.StudioRemix\.open\(\{format: 'talk'\}\);/ /* 30 Dec 2026: the door says which sort. Before: open() */); assert.match(HOME, /row\('remix', 'remix', R\.title\(\), R\.sub\(\)\)/);
  assert.match(UI, /W\.StudioRemix = \{open: open, from: from, count: function \(\) \{ return drafts\(\)\.length; \}, title: function \(\) \{ return t\('rowT'\); \}, sub: function \(\) \{ return t\('rowS'\); \},/);
  const op = fnBody(UI, 'open');
  assert.ok(!/P\.push\(|page\('(?!gen')/.test(op), 'one page, no page before it'); assert.ok(!/call\(|S\.ai\(|go\(|start\(|makePic|makeClip/.test(op), 'opening asks for nothing and starts nothing new');
  assert.match(fnBody(UI, 'from'), /c\.like = String\(id\)\.slice\(0, 80\); c\.cont = ''; c\.mode = 'video'; saveComp\(\); open\(\);/);
  assert.deepEqual(C.TX.swRemake, ['Remake this video', 'Dieses Video nachbauen', 'Rehacer este vídeo']); assert.deepEqual(C.TX.swRemakeS, ['Its shape, your words, you in it', 'Seine Form, deine Worte, du darin', 'Su forma, tus palabras, tú dentro']);
  assert.deepEqual(C.TX.title, ['Make a video', 'Video machen', 'Crear un vídeo']);
});

test('the composer in three languages: two slots, one text box whose hint follows the slots, Video | Photo, the length, the price, send', () => {
  assert.deepEqual(C.TX.gYou, ['You', 'Du', 'Tú']); assert.deepEqual(C.TX.gSelfie, ['Selfie', 'Selfie', 'Selfi']); assert.deepEqual(C.TX.gLike, ['Like this', 'Wie dieses', 'Como este']); assert.deepEqual(C.TX.gSwipe, ['Swipe file', 'Swipe-Datei', 'Archivo de swipe']);
  assert.deepEqual(C.TX.gVideo, ['Video', 'Video', 'Vídeo']); assert.deepEqual(C.TX.gPhotoM, ['Photo', 'Foto', 'Foto']); assert.deepEqual(C.TX.phCont, ['What do you say next?', 'Was sagst du als Nächstes?', '¿Qué dices después?']);
  assert.deepEqual(C.TX.gSendV, ['Make the video', 'Video machen', 'Crear el vídeo']); assert.deepEqual(C.TX.gSendP, ['Make the photo', 'Foto machen', 'Crear la foto']); assert.deepEqual(C.TX.gSendC, ['Make the next 8 seconds', 'Die nächsten 8 Sekunden machen', 'Crear los 8 segundos siguientes']);
  /* symbols and numbers on the controls, their meaning in the spoken label (the grandma test) */
  const sl = fnBody(UI, 'slotsHTML'), bar = fnBody(UI, 'barHTML');
  assert.match(sl, /aria-label="' \+ esc\(t\(f\.length \? 'gYouA2' : 'gYouA'\)\) \+ '"/); assert.match(sl, /aria-label="' \+ esc\(t\('gLikeA'\)\) \+ '"/); assert.match(sl, /aria-label="' \+ esc\(t\('gLikeOut'\)\) \+ '"/);
  /* rewritten 27 Dec 2026 (night; DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key"). Before: `{s: C.secOf(plan.n)}`. The
     length is what the chosen model makes (C.secsOf: every model on the list makes 8 seconds a clip, so the numbers are the same). */
  assert.match(bar, /secs = C\.secsOf\(plan\.n, m\)/); assert.match(bar, /aria-label="' \+ esc\(t\('gLenA', \{s: secs\}\)\) \+ '"/); for (const n of [1, 2, 3, 4]) assert.equal(C.secsOf(n, null), C.secOf(n)); assert.match(bar, /aria-label="' \+ esc\(t\(cont \? 'gSendC' : photo \? 'gSendP' : 'gSendV'\)\) \+ '"/);
  assert.match(bar, /aria-label="' \+ esc\(CR \? t\('gPriceA', \{n: cost\.total, c: CR\.credits\}\) : t\('gPriceA0', \{n: cost\.total\}\)\) \+ '"/);
  assert.equal(C.t('gPriceA', 'en', { n: 21, c: 40 }), 'This costs 21 credits. You have 40. Tap to get credits.'); assert.equal(C.t('gLenA', 'de', { s: 15 }), 'Länge: etwa 15 Sekunden. Tippen zum Ändern.');
  assert.match(bar, /var len = cont \|\| photo \? '' :/, 'a photo and "the next 8 seconds" have no length to choose');
  /* the price is a button to the page where credits are bought; the owner's "Free" is no button */
  assert.match(bar, /'<button type="button" class="rx-price" data-am="buy"/); assert.match(bar, /owner\(\) \? '<span class="rx-price is-free" role="img"/);
  /* a selfie that is missing: said under the box, and the slot it means is marked */
  assert.match(sl, /\(NEED === 'you' \? ' is-need' : ''\)/); assert.match(CSS, /\.rx-slot\.is-need \.rx-sq\{/); assert.deepEqual(C.TX.needFace, ['Add a selfie first.', 'Füg zuerst ein Selfie hinzu.', 'Primero añade un selfi.']);
  /* the text box is never drawn again while the screen is open: the keyboard and what is being typed stay */
  assert.match(fnBody(UI, 'paintComp'), /sl\.innerHTML = slotsHTML\(\); fillAll\(sl\); paintBar\(\);/); assert.ok(!/rxText[^;]*innerHTML|compHTML\(\)/.test(fnBody(UI, 'paintComp') + fnBody(UI, 'paintBar')));
  assert.match(fnBody(UI, 'grow'), /f\.style\.height = Math\.min\(Math\.max\(f\.scrollHeight, 52\), 116\) \+ 'px';/, 'it grows with the text, and stops before it pushes the row off the screen');
});

test('one at a time, earlier ones in a strip, and deleting asks twice', () => {
  assert.deepEqual(C.TX.gOne, ['One at a time. This one first.', 'Eins nach dem anderen. Erst dieses.', 'De uno en uno. Primero este.']);
  for (const fn of ['send', 'again']) assert.match(fnBody(UI, fn), /if \(running\(\)\) return (say|tell)\(t\('gOne'\)\);/, fn);
  assert.match(fnBody(UI, 'retry'), /var r = running\(\); if \(r && r !== d\) return tell\(t\('gOne'\)\);/); assert.match(fnBody(UI, 'actsHTML'), /chip\('again', [^\n]*\{off: busy\}\)/);
  /* the strip: every earlier one as its first picture; one that stopped is marked, one that runs turns */
  const sp = fnBody(UI, 'stripHTML'); assert.match(sp, /bad = !d\.run && d\.stage !== 'done'/); assert.match(sp, /\(d\.run \? SPIN : '<i class="rx-kind' \+ \(bad \? ' is-bad' : ''\) \+ '" aria-hidden="true">'/); assert.match(sp, /aria-label="' \+ esc\(t\(waits\(d\) \? 'gItemQ' : photo \? 'gItemP' : 'gItemV'\)\) \+ '"/);
  assert.equal(C.LIMITS.drafts, 20); assert.match(fnBody(UI, 'save'), /DR\.splice\(LIM\.drafts\)\.forEach\(function \(x\) \{ wipe\(x\.id\); \}\);/, 'the oldest falls off the list with its files');
  /* deleting: the chip asks "Delete?" first; the second tap deletes the entry, its files, and what waited for it */
  const dr = fnBody(UI, 'drop'); assert.match(dr, /if \(!twice\('drop:' \+ d\.id, function \(\) \{ paintActs\(d\); \}\)\) return;/); assert.match(dr, /delete WAIT\[d\.id\]; delete GOING\[d\.id\]; dropDraft\(d\); CUR = ''; SURE = ''; paint\(\);/);
  assert.match(fnBody(UI, 'twice'), /setTimeout\(function \(\) \{ if \(SURE === key\) \{ SURE = ''; repaint\(\); \} \}, 4000\);/, 'the question goes away again by itself');
  assert.match(fnBody(UI, 'actsHTML'), /l\.push\(chip\('drop', sure \? t\('delQ'\) : t\('del'\), \{cls: 'rx-del' \+ \(sure \? ' is-sure' : ''\)\}\)\);/); assert.deepEqual(C.TX.delQ, ['Delete?', 'Löschen?', '¿Eliminar?']);
  /* a run that was deleted while a step was on its way writes nothing back */
  assert.match(fnBody(UI, 'go'), /if \(st === 'done' \|\| byId\(d\.id\) !== d\) return Promise\.resolve\(\);/); assert.match(fnBody(UI, 'stop'), /if \(byId\(d\.id\) !== d\) return;/);
});

test('the docs say it: the decision, the screen, the contracts and this test are written down', () => {
  const DEC = R('DECISIONS.md'), MAP = R('SCREEN_MAP.md'), DATA = R('DATA_CONTRACTS.md'), ARCH = R('ARCHITECTURE.md'), TST = R('TESTING.md');
  assert.match(DEC, /27 Dec 2026 \(evening\): one screen, a generator/); assert.match(DEC, /I wanted our own image AI video generator\. That's all I wanted/);
  assert.match(MAP, /one screen, a generator/i); assert.match(MAP, /Like this/); assert.ok(!/Which video worked\?/.test(MAP.slice(MAP.indexOf('one screen, a generator'))), 'the pages that are gone are not described as there');
  assert.match(DATA, /lowi\.studio\.remix\.comp\.v1/); assert.match(DATA, /kind: 'gen'|kind `gen`|`kind: 'gen'`/); assert.match(DATA, /moves/); assert.match(DATA, /no_quota/);
  assert.match(ARCH, /studio\/remix\.js/); assert.match(ARCH, /one screen/i);
  assert.match(TST, /studio-generator-20261227\.test\.cjs/);
});
