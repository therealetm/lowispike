'use strict';
/* 29 Dec 2026: Food video, one tap, made on the phone (DECISIONS.md "Food video: one tap, made on the phone").
   The owner: "make AI video generation actually work, end to end, for a normal person, in ONE tap ... every tap produces either a
   working generation or an honest, human error with a retry. Never a raw provider error, never a toast into the void." */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../studio/food-video-core.js');
const STEPS = ['Shredded lettuce', 'Cucumber cubes', 'Tomato', 'Red onion', 'Grilled chicken', 'Yoghurt sauce'];

test('food-video: the words: an opener, every part once in order, the whole plate, the close; in EN, DE and ES', () => {
  for (const l of C.LANGS) {
    const s = C.script('Chicken salad bowl', STEPS, l);
    assert.deepEqual(s.parts.map(p => p.k), ['hook', 'step', 'step', 'step', 'step', 'step', 'step', 'all', 'end']);
    s.parts.filter(p => p.k === 'step').forEach((p, i) => { assert.equal(p.i, i); assert.ok(p.say.toLowerCase().includes(STEPS[i].toLowerCase()), l + i); });
    assert.equal(s.text, s.parts.map(p => p.say).join(' ')); assert.ok(!/[{}]/.test(s.text), 'nothing left unfilled');
    assert.ok(!/healthy|gesund|saludable|blood sugar|Blutzucker|azúcar|%|kcal/i.test(s.text), 'no health claim, no rating, no number that was not counted');
  }
  assert.equal(C.script('x', [], 'en'), null, 'no parts, no video');
  /* one part only (the plate could not be read): no counting, no "first", no "all of it" */
  assert.equal(C.script('', ['My meal'], 'en').text, 'This is on my plate today. Here it is: my meal. That is my plate. Save it for later.'); assert.equal(C.script('', ['Rice'], 'en').parts.length, 3); assert.ok(!/undefined/.test(C.script('', ['Rice'], 'de').text));
  assert.equal(C.script('A', STEPS, 'en').text, C.script('A', STEPS, 'en').text, 'the same meal opens the same way');
  assert.equal(C.script('A', STEPS, 'fr').lang, 'en', 'an unknown language falls back to English');
  assert.equal(C.stepsOf(STEPS.concat(['Seven', 'Eight'])).length, 6); assert.deepEqual(C.stepsOf(['a', 'a', ' ', '<b>x</b>']), ['a', 'b x /b']);
});
test('food-video: the video is exactly as long as the voice, and every shot starts where the one before ends', () => {
  const s = C.script('Chicken salad bowl', STEPS, 'en');
  for (const secs of [9, 17.43, 31]) {
    const sh = C.timeline(s.parts, secs);
    assert.equal(sh[0].t0, 0); assert.equal(sh[sh.length - 1].t1, secs);
    sh.forEach((x, i) => { assert.ok(x.t1 > x.t0); if (i) assert.ok(Math.abs(x.t0 - sh[i - 1].t1) < 1e-9); });
  }
  const quiet = C.timeline(s.parts, 0); assert.equal(quiet[quiet.length - 1].t1, C.silentSecs(s.parts)); assert.ok(quiet.every(x => x.t1 - x.t0 >= 1.2), 'without a voice every shot can still be read');
  const sh = C.timeline(s.parts, 10); assert.equal(C.shotAt(sh, 0), 0); assert.equal(C.shotAt(sh, 9.999), sh.length - 1); assert.equal(C.shotAt(sh, 99), sh.length - 1);
});
/* updated 29 Dec 2026 (the food fills the frame): the board has a title band and label zones now, so the photo's room is no longer one
   fixed box (C.BOX is gone); what still holds: without a food box nothing is cut, and the photo is never stretched. */
test('food-video: the photo is whole on the board, never cut or stretched', () => {
  for (const [w, h] of [[1024, 1024], [1024, 768], [768, 1024], [600, 1600], [1600, 500]]) {
    assert.deepEqual(C.crop(w, h, null), { sx: 0, sy: 0, sw: w, sh: h }, 'no box: the whole photo');
    for (let n = 1; n <= 6; n++) {
      const f = C.place(w, h, n, null).fr;
      assert.ok(f.x >= 0 && f.x + f.w <= C.W && f.y >= C.TOP && f.y + f.h <= C.H - C.BOT, w + 'x' + h + ' ' + n);
      assert.ok(Math.abs(f.w / f.h - w / h) < 0.01, 'its own shape');
    }
  }
});
/* updated 29 Dec 2026: C.layout(n, frame, spots) became C.place(pw, ph, steps, spots), which also places the photo; the middle label
   sits over the gap between the two in front of it, wherever that gap is (they share the row by the length of their words). */
test('food-video: each label has its own place on the board; an arrow ends on its part; a wrong place means no arrows at all', () => {
  const sp = [{ x: .78, y: .3 }, { x: .4, y: .72 }, { x: .68, y: .62 }, { x: .8, y: .45 }, { x: .5, y: .4 }, { x: .32, y: .42 }];
  const pl = C.place(1024, 1024, STEPS, C.spots(sp, 6)), fr = pl.fr, lay = pl.lay;
  assert.equal(new Set(lay.map(l => l.x + ',' + l.y)).size, 6);
  lay.forEach((l, i) => { assert.ok(l.y < fr.y || l.y > fr.y + fr.h, 'on the board, not on the food'); assert.ok(l.y > C.TOP && l.y < C.H - C.BOT);
    assert.ok(Math.abs(l.tip.x - (fr.x + sp[i].x * fr.w)) < 1e-9 && Math.abs(l.tip.y - (fr.y + sp[i].y * fr.h)) < 1e-9, 'the tip is on that part'); });
  /* the middle label's arrow first runs through the gap between the two in front of it */
  const mids = lay.filter(l => l.via); assert.ok(mids.length >= 1);
  mids.forEach(l => { assert.equal(l.via.x, l.x); const front = lay.filter(o => !o.via && o.top === l.top); assert.equal(front.length, 2); front.forEach(o => assert.ok(Math.abs(o.x - l.via.x) - o.max / 2 >= 28, 'room for the arrow')); });
  assert.equal(C.spots(sp.slice(0, 5), 6), null); assert.equal(C.spots(sp.slice(0, 5).concat([{ x: 1.4, y: .2 }]), 6), null); assert.equal(C.spots(null, 3), null);
  C.place(1024, 1024, STEPS, null).lay.forEach(l => { assert.equal(l.tip, null); assert.equal(l.via, null); });
});
test('food-video: stages only go forward; a stop says why; only a retry starts again; a finished video stays finished', () => {
  let j = C.job('a', { title: 'T', steps: STEPS }); assert.equal(j.stage, 'words');
  j = C.step(j, { to: 'film' }); j = C.step(j, { to: 'voice' }); assert.equal(j.stage, 'film', 'never back');
  j = C.step(j, { pct: .5 }); j = C.step(j, { pct: .2 }); assert.equal(j.pct, .5);
  const bad = C.step(j, { fail: 'nonsense' }); assert.equal(bad.err, 'stopped'); assert.equal(C.step(bad, { to: 'ready' }).stage, 'film', 'a stopped one takes nothing');
  assert.equal(C.step(bad, { retry: true }).err, ''); assert.equal(C.step(bad, { retry: true }).stage, 'words');
  const done = C.step(j, { to: 'ready' }); assert.equal(done.pct, 1); assert.equal(C.step(done, { fail: 'device' }).err, ''); assert.equal(C.step(done, { retry: true }).stage, 'ready');
  let last = -1; for (const st of C.STAGES) for (const p of [0, .5, 1]) { const v = C.progress({ stage: st, pct: p }); assert.ok(v >= last, st); last = v; } assert.equal(last, 1);
  /* the app was closed while it filmed: it is shown as stopped, in words, with nothing charged */
  assert.equal(C.revive({ id: 'x', stage: 'film', pct: .3, err: '' }).err, 'stopped'); assert.equal(C.revive(done).err, ''); assert.equal(C.revive(null), null);
});
test('food-video: every word in three languages; errors are plain and say what to do; no tech words reach the person', () => {
  for (const k of Object.keys(C.T)) { assert.equal(C.T[k].length, 3, k); C.T[k].forEach(s => { assert.ok(s && s.trim(), k); assert.ok(!/—/.test(s), k);
    assert.ok(!/\b(MCP|queue|billing|quota|API|provider|server|Google|Gemini)\b/i.test(s), k + ': ' + s); }); }
  for (const r of C.REASONS) for (const l of C.LANGS) assert.ok(C.why(r, l).length > 20, r + l);
  assert.match(C.why('stopped', 'en'), /Nothing was charged\. Tap to make it again\./);
  assert.equal(C.why('whatever', 'en'), C.why('stopped', 'en'));
});
test('food-video: "Make the video" films on the phone at once: no link, no credits, no key asked; a missing voice is said, not a dead end', () => {
  const UI = R('studio/ai-media.js'), FV = R('studio/food-video.js'), HTML = R('studio/index.html');
  const make = UI.slice(UI.indexOf('  function makeFood()'), UI.indexOf('  function openMade('));
  /* updated 29 Dec 2026 (the food fills the frame): the film gets the sharper copy of the photo, the food's box and whether the plate was read */
  assert.match(make, /FV\.make\(\{food: fd\.big \|\| fd\.food, title: fd\.title, steps: fd\.steps, spots: fd\.spots, box: fd\.box, read: fd\.read !== false, lang: L\}/);
  assert.doesNotMatch(make, /jobCreate|credits|call\(|toast/, 'nothing is asked of anyone and nothing goes into a void');
  assert.match(FV, /It never rejects/); assert.match(FV, /if \(!recMime\(\)\) \{ tell\(\{fail: 'device'\}\)/);
  assert.match(FV, /var shots = C\.timeline\(sc\.parts, buf \? buf\.duration : 0\)/, 'as long as the voice');
  assert.match(FV, /Promise\.race\(\[ask, stop\]\)/, 'a voice that does not come cannot hold the video up');
  assert.match(UI, /\(j\.voiced \? '' : '<p class="note">' \+ esc\(ft\(j\.signIn \? 'noVoiceIn' : 'noVoice'\)\) \+ '<\/p>'\)/);
  assert.doesNotMatch(FV, /functions\/v1\/ai-media|storage\/v1|\.from\(/, 'the video and the photo stay on the phone');
  assert.ok(HTML.indexOf('food-video-core.js?v=') < HTML.indexOf('food-video.js?v=') && HTML.indexOf('food-video.js?v=') < HTML.indexOf('ai-media.js?v='));
  /* the ready page: the video, Save, Post (the person's own taps), every picture, the sheet, again, delete */
  for (const k of ['vsave', 'vpost', 'vpic', 'vsheet', 'vagain', 'vdel', 'vopen']) assert.ok(UI.includes('data-am="' + k + '"') && UI.includes("k === '" + k + "'"), k);
  assert.match(UI, /role="status"><b>' \+ esc\(ft\(j\.stage\)\)/, 'the stage is said while it is made');
});
test('food-video: one door in the Studio menu; nobody reads a provider\'s billing or key any more', () => {
  const HOME = R('studio/home.js'), RC = require('../studio/remix-core.js');
  /* 29 Dec 2026, later: the Studio's two main rows. The talking video (remix) left "More AI" and stands first, then the cooking
     video, then "More AI" (icon credits). Before: row('pfood', ...) + row('aimore', 'remix', ...). */
  /* 1 Jan 2027: the overnight video's row stands after it, only while there is an engine */
  assert.match(HOME, /var R = W\.StudioRemix, rows = \(R && RC \? row\('remix', 'remix', R\.title\(\), R\.sub\(\)\) : ''\) \+ row\('pfood', 'food', FC\.t\('rowT', L\), FC\.t\('rowS', L\)\) \+ \(W\.StudioAxiom && W\.StudioAxiom\.on\(\) \? row\('axiom', 'film', W\.StudioAxiom\.title\(\), W\.StudioAxiom\.sub\(\)\) : ''\) \+ \(more \? row\('aimore', 'credits', FC\.t\('moreT', L\), FC\.t\('moreS', L\)\) : ''\);/);
  for (const o of [true, false]) for (const c of ['off', 'offv', 'nokey']) for (const p of [undefined, 'fal']) assert.ok(!/Google|key|Schlüssel|clave|billing|Abrechnung|facturación|FAL/.test(['en', 'de', 'es'].map(l => RC.failLine(c, l, o, p)).join(' ')), c);
  assert.doesNotMatch(R('studio/remix.js'), /rx-why/);
});
test('food-video: the server\'s meal reader says where each part is only when asked, and only places that fit the parts', () => {
  const FN = R('supabase/functions/ai-media/index.ts');
  assert.match(FN, /schema: withPlaces \? PLAN_SPOTS : PLAN/);
  /* updated 29 Dec 2026, afternoon (DECISIONS.md "Food video", "asked a second time"). Before: one reading with places, then at once without them. */
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the person's own assistant looks. A person waits for it, so places that cannot be used are left out instead of asked for a second time; only a reading that names no part is asked once more. Before: up to three readings. */
  assert.match(FN, /if \(b\.spots === true\) p = await read\(true\);\n\s+if \(!Array\.isArray\(p\.steps\) \|\| !p\.steps\.length\) p = await read\(false\);/, 'asked once more without places when it named no part');
  assert.match(FN, /const spots = b\.spots === true && steps\.length === rawSteps\.length \? planSpots\(p\.places, steps\.length\) : null;/);
  assert.match(FN, /one to three words and at most 24 letters each, one food per part/);
  assert.match(FN, /b\.lang === "de" \? " Write the title and the parts in German\."/); /* 30 Dec 2026: places counted from 0 to 1 or 0 to 100 are understood too (upTo). Before: 0 to 1000 only. */ assert.match(FN, /x: Math\.round\(Number\(p\?\.x\) \/ of \* 1000\) \/ 1000/);
  assert.match(FN, /if \(!Array\.isArray\(places\) \|\| places\.length !== n \|\| !n\) return null;/);
  assert.match(FN, /p\.x >= 0 && p\.x <= 1 && p\.y >= 0 && p\.y <= 1\) \? out : null/);
  assert.match(R('studio/ai-media.js'), /return ensure\(\)\.then\(function \(ok\) \{ if \(FD\) FD\.guest = !ok; if \(free\(\)\) throw new Error\('members_only'\); return call\(\{action: 'plan', room: 'studio', food: d, spots: true, lang: L\}, FD\.ac \? FD\.ac\.signal : undefined\); \}\)/);
  assert.match(R('studio/ai-media.js'), /\(FD\.unread && FD\.busy !== 'plan' \? '<p class="note">' \+ esc\(ft\('unread'\)\) \+ '<\/p>' : ''\) \+ plateBox\(\)/, 'and the plate can always be written by hand');
});
test('food-video: the voice is spoken by the member\'s own assistant; nobody else\'s voice, no app-wide counter, the video is made without one too', () => {
  const FN = R('supabase/functions/knowledge-voice/index.ts'), a = FN.indexOf('if (body.action === "voice")'), b = FN.indexOf('if (w.level === "none")');
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"). Before: the app's own computer voice for everyone signed in, 4 a day (PLATE_DAY), 300 for the whole app, FOOD_VOICE_OFF. Now the words are spoken by the person's own assistant, so it is a members' tool; everyone else gets the video with a label and no sound. */
  assert.ok(a > 0 && b > 0 && b < a && FN.indexOf('if (w.level === "out")') < b, 'after the sign-in check and after the members check');
  assert.match(FN, /if \(\["plate", "note", "hear"\]\.includes\(String\(body\.action\)\)\) return out\(req, 409, \{ error: "app_old" \}\);/, 'an app from before that day is told so, and no other voice steps in');
  assert.match(FN, /kind: "voice"/); assert.doesNotMatch(FN, /PLATE_DAY|ai_take|generativelanguage/);
  assert.match(R('studio/food-video.js'), /body: JSON\.stringify\(\{action: 'voice', text:/);
});
test('food-video: no members\' door in front of it: not in the paywall\'s list, and the page opens without asking', () => {
  const PW = R('studio/paywall.js'), UI = R('studio/ai-media.js'), a = PW.indexOf('var USE = ['), use = PW.slice(a, PW.indexOf('];', a)).replace(/\/\*[^]*?\*\//g, '');
  assert.ok(!use.includes('pfood')); assert.ok(use.includes('[data-h="pme"]'), 'the picture of you stays a members\' tool');
  const open = UI.slice(UI.indexOf('  function openFood('), UI.indexOf('  function jobCard(')); assert.ok(open.length > 100); assert.doesNotMatch(open, /StudioPaywall|decide\(/);
});
test('food-video: not signed in: the page says what signing in adds and offers it; the video can still be made', () => {
  const UI = R('studio/ai-media.js');
  assert.match(UI, /signed\(\)\.then\(function \(ok\) \{ if \(FD === fd && !ok\) \{ fd\.guest = true; paintFood\(\); \} \}\);/);
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the note is for everyone who is not in the Creator Studio, and its button shows what the Creator Studio is. Before: "Sign in (free)", the sign-in page. */
  assert.match(UI, /\(free\(\) && \(FD\.food \|\| FD\.bare\) && !busy \? '<p class="note">' \+ esc\(ft\('guest'\)\) \+ '<\/p><button class="btn" data-am="vin">'/);
  assert.match(UI, /if \(k === 'vin'\) return W\.StudioMember && W\.StudioMember\.sheet \? W\.StudioMember\.sheet\('ai'\) : door\(\);/); assert.match(R('studio/food-video.js'), /if \(!sb\) \{ noIn = true; return Promise\.resolve\(null\); \}/);
  assert.match(C.t('guest', 'en', { n: 'Ana' }), /^In the Creator Studio, Ana reads the photo and speaks the words for you\.$/); for (const l of C.LANGS) assert.ok(C.t('plateQ', l).endsWith('?'), 'without it the question is asked: ' + l);
});
test('food-video: nothing to set up: the Studio opened on its own signs a new person in as a guest when a meal photo is chosen, as the app does', () => {
  const UI = R('studio/ai-media.js'), a = UI.indexOf('  function ensure() {'), fn = UI.slice(a, UI.indexOf('  function door() {', a));
  assert.match(fn, /if \(r && r\.data && r\.data\.session\) return true;/, 'whoever is signed in stays who they are');
  assert.match(fn, /navigator\.webdriver === true \? \{options: \{data: \{lowi_test: true\}\}\} : undefined/, 'test browsers are marked, like index.html lowiAnonOpts');
  assert.match(fn, /\.catch\(function \(\) \{ return false; \}\)/);
  assert.match(R('index.html'), /function lowiAnonOpts\(\)\{ try \{ return navigator\.webdriver === true \? \{options:\{data:\{lowi_test:true\}\}\} : undefined;/);
});
test('food-video: a guest\'s meal photo is read: the Studio\'s request guard lets "plan" through, and a visitor without a session gets a client', () => {
  const M = R('studio/member.js'), H = R('studio/index.html'), UI = R('studio/ai-media.js');
  assert.match(M, /return a !== 'profile' && a !== 'credits' && a !== 'plan'; \}/);
  assert.match(H, /function sbMake\(\) \{ if \(SB\) return Promise\.resolve\(SB\);/); assert.match(H, /sb: function \(\) \{ return SB; \}, sbMake: sbMake,/);
  assert.match(UI, /got = sb \? Promise\.resolve\(sb\) : S\.sbMake \? S\.sbMake\(\) : Promise\.resolve\(null\);/);
  /* the server's own rule for "plan": signed in (a guest is), counted per person and per day; no members check */
  const FN = R('supabase/functions/ai-media/index.ts'), a = FN.indexOf('if (b.action === "plan") {'), blk = FN.slice(a, FN.indexOf('return out(req, 200', a));
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the photo is read by the member's own assistant, so this is a members' tool now; a free person writes what is on the plate. Before: everyone signed in, counted with ai_take (media-plan). */
  assert.ok(blk.length > 200); assert.match(blk, /if \(!me\.owner && !\(await member\(me\.uid\)\)\) return out\(req, 403, \{ error: "members_only" \}\);/); assert.match(blk, /if \(b\.room !== "studio"\) return out\(req, 409, \{ error: "app_old" \}\);/); assert.doesNotMatch(blk, /take\(/);
});

/* ---- 29 Dec 2026, the same evening. Emmanuel made one from a tall phone screenshot of a kitchen: the picture sat small in the middle
   with wide black sides, the screenshot's own bars were in it, the title lay on a label, and nothing said who made the voice or what
   it cost ("the design is bad ... Who even generated this voiceover ... How many credits did that even spend? It should say"). ---- */
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const SHAPES = { square: [1000, 1000], wide: [1200, 900], tall: [900, 1200], strip: [1600, 600], tower: [600, 1600] };
const someSpots = (n, seed) => Array.from({ length: n }, (_, i) => ({ x: ((i * 37 + seed * 13) % 101) / 100, y: ((i * 53 + seed * 29) % 101) / 100 }));

test('food-video: the food fills the frame: a screenshot is cut to the box that holds the food, with a small margin, inside the picture', () => {
  /* a tall phone screenshot, the food in its lower part */
  const c = C.crop(1170, 2532, { x0: 0, y0: 0.41, x1: 1, y1: 0.87 });
  assert.ok(c.sy > 2532 * 0.35 && c.sy < 2532 * 0.41 && c.sy + c.sh > 2532 * 0.87 && c.sy + c.sh < 2532 * 0.93, 'the phone bars at the top and bottom are gone, a small margin stays');
  assert.deepEqual([c.sx, c.sw], [0, 1170]);
  for (const [pw, ph, box] of [[1170, 2532, { x0: 0, y0: 0.41, x1: 1, y1: 0.87 }], [1000, 1000, { x0: 0.1, y0: 0.2, x1: 0.9, y1: 0.8 }], [2000, 1000, { x0: 0.3, y0: 0.05, x1: 0.7, y1: 0.95 }], [900, 1600, { x0: 0.05, y0: 0.3, x1: 0.95, y1: 0.7 }]]) {
    const k = C.crop(pw, ph, box);
    assert.ok([k.sx, k.sy, k.sw, k.sh].every(Number.isInteger) && k.sx >= 0 && k.sy >= 0 && k.sx + k.sw <= pw && k.sy + k.sh <= ph, 'whole pixels inside the picture');
    assert.ok(k.sx <= box.x0 * pw + 1 && k.sy <= box.y0 * ph + 1 && k.sx + k.sw >= box.x1 * pw - 1 && k.sy + k.sh >= box.y1 * ph - 1, 'all of the food is in it');
    assert.ok(k.sw / k.sh >= 0.74 && k.sw / k.sh <= 1.34, 'between 3:4 and 4:3: ' + pw + 'x' + ph + ' ' + (k.sw / k.sh).toFixed(2));
  }
  /* a thin box is widened inside the picture, to both sides where there is room */
  const thin = C.crop(2000, 1000, { x0: 0.45, y0: 0.05, x1: 0.6, y1: 0.95 }); assert.ok(thin.sw / thin.sh >= 0.74 && thin.sx < 900 && thin.sx + thin.sw > 1200);
  /* where the picture has no more room the cut stays as it is: food is never cut away to reach a shape */
  const flat = C.crop(1024, 683, { x0: 0.02, y0: 0.01, x1: 0.99, y1: 1 }); assert.deepEqual([flat.sy, flat.sh], [0, 683]); assert.ok(flat.sw >= 990);
  /* a box that would leave less than a third of a side is not believed; neither is one that is not a box */
  assert.deepEqual(C.crop(1000, 1000, { x0: 0.4, y0: 0.4, x1: 0.6, y1: 0.9 }), { sx: 0, sy: 0, sw: 1000, sh: 1000 });
  assert.deepEqual(C.crop(1000, 2000, { x0: 0, y0: 0.5, x1: 1, y1: 0.7 }), { sx: 0, sy: 0, sw: 1000, sh: 2000 });
  for (const bad of [undefined, {}, { x0: 0.5, y0: 0, x1: 0.2, y1: 1 }, { x0: 0, y0: 0, x1: 1.2, y1: 1 }, { x0: '0', y0: '0', x1: '1', y1: '1' }, { x0: NaN, y0: 0, x1: 1, y1: 1 }, 'box']) assert.deepEqual(C.crop(800, 600, bad), { sx: 0, sy: 0, sw: 800, sh: 600 });
});

test('food-video: after the cut every arrow still ends on its food; a place that is not on the cut photo means no arrows, never a wrong one', () => {
  const pw = 1170, ph = 2532, box = { x0: 0, y0: 0.41, x1: 1, y1: 0.87 }, sp = [{ x: 0.3, y: 0.5 }, { x: 0.7, y: 0.6 }, { x: 0.5, y: 0.8 }], c = C.crop(pw, ph, box, sp), on = C.spotsIn(sp, c, pw, ph);
  on.forEach((s, i) => { assert.ok(Math.abs(c.sx + s.x * c.sw - sp[i].x * pw) < 1e-6 && Math.abs(c.sy + s.y * c.sh - sp[i].y * ph) < 1e-6, 'the same point of the photo'); });
  /* a named part outside the box: the cut grows to hold it (with room around it), so it keeps its arrow */
  const out = [{ x: 0.5, y: 0.6 }, { x: 0.5, y: 0.3 }], c2 = C.crop(pw, ph, box, out); assert.ok(c2.sy < 0.3 * ph - 40); assert.ok(C.spotsIn(out, c2, pw, ph));
  /* measured against a cut that does not hold it: no arrows at all */
  assert.equal(C.spotsIn(out, C.crop(pw, ph, box), pw, ph), null); assert.equal(C.spotsIn(null, c, pw, ph), null); assert.equal(C.spotsIn([{ x: 2, y: 0 }], c, pw, ph), null);
  /* no box: the places are what they were */
  assert.deepEqual(C.spotsIn(sp, C.crop(pw, ph, null), pw, ph).map(s => [+s.x.toFixed(6), +s.y.toFixed(6)]), sp.map(s => [s.x, s.y]));
  const FV = R('studio/food-video.js');
  assert.match(FV, /cr = C\.crop\(pw, ph, box, sp\), mx = /); assert.match(FV, /pl = C\.place\(cr\.sw, cr\.sh, wide, C\.spotsIn\(sp, cr, pw, ph\)\)/);
  assert.match(FV, /x\.drawImage\(sn\.im, sn\.cr\.sx, sn\.cr\.sy, sn\.cr\.sw, sn\.cr\.sh, fr\.x, fr\.y, fr\.w, fr\.h\)/, 'only the cut is drawn');
  assert.match(FV, /sn = scene\(im, sc, C\.spots\(meal\.spots, sc\.steps\.length\), meal\.box\)/);
});

test('food-video: nothing overlaps: the title has its own band, and no label touches it, the photo or another label (1 to 6 labels, with and without places, every shape)', () => {
  let seen = 0;
  for (const name of Object.keys(SHAPES)) for (let n = 1; n <= 6; n++) for (let seed = 0; seed < 25; seed++) for (const steps of [n, STEPS.slice(0, n), ['Gegrilltes Hähnchen mit Kräutern', 'Ei', 'Rote Zwiebel', 'Joghurtsauce', 'Reis', 'Tomate'].slice(0, n)]) {
    const [pw, ph] = SHAPES[name], sp = seed ? someSpots(n, seed) : null, pl = C.place(pw, ph, steps, sp), boxes = pl.lay.map(C.box), tag = name + ' ' + n + ' ' + seed;
    assert.equal(pl.lay.filter(Boolean).length, n, tag); seen++;
    boxes.forEach((b, i) => {
      assert.ok(!hit(b, C.TITLE), 'label and title: ' + tag); assert.ok(b.y >= C.TOP, 'under the title band: ' + tag);
      assert.ok(!hit(b, pl.fr), 'nothing covers the food: ' + tag);
      assert.ok(b.x >= 0 && b.x + b.w <= C.W && b.y + b.h <= C.H - C.BOT + 1, 'on the board: ' + tag);
      boxes.forEach((o, j) => { if (j > i) assert.ok(!hit(b, o), 'two labels: ' + tag); });
      const l = pl.lay[i]; assert.ok(Math.abs(l.x - (b.x + b.w / 2)) < 1e-9 && l.y > b.y && l.y < b.y + b.h && l.px >= 68 && l.max >= 366, 'big enough to read on a phone: ' + tag);
      if (sp) assert.ok(Math.abs(l.tip.x - (pl.fr.x + sp[i].x * pl.fr.w)) < 1e-9 && Math.abs(l.tip.y - (pl.fr.y + sp[i].y * pl.fr.h)) < 1e-9, 'tip on its part: ' + tag); else assert.equal(l.tip, null);
    });
    assert.ok(!hit(pl.fr, C.TITLE) && pl.fr.y >= C.TOP, 'photo under the title band: ' + tag);
  }
  assert.ok(seen > 2000);
  assert.ok(C.TITLE.y >= 0 && C.TITLE.y + C.TITLE.h <= C.TOP && C.TITLE.x >= 0 && C.TITLE.x + C.TITLE.w <= C.W);
  /* the title is written inside its band, on every shot, in one line or two */
  const FV = R('studio/food-video.js');
  assert.match(FV, /var tl = C\.titleLines\(sn\.title\), TB = C\.TITLE, tq = si === 0 \? clamp\(p \/ 0\.6\) : 1, ty = TB\.y \+ TB\.h \/ 2;/);
  assert.match(FV, /written\(x, tl\[0\], C\.W \/ 2, ty, fit\(x, tl\[0\], TB\.w, 78, 40\), WHITE, tq\)/); assert.match(FV, /ty - tp \* 0\.57, tp, WHITE/); assert.match(FV, /ty \+ tp \* 0\.57, tp, WHITE/);
  assert.doesNotMatch(FV, /sh\.k === 'end' && sn\.title/, 'not only at the end, and never at a place a label can have');
  /* the tallest letters fit the band: one line of 78, or two of 60 */
  assert.ok(78 * 1.2 <= C.TITLE.h && 60 * (0.57 * 2 + 1.2) <= C.TITLE.h);
});

test('food-video: the space is used: the photo is as wide as the board allows, an empty zone gives its room to the photo, the block sits in the middle', () => {
  for (const name of ['square', 'wide', 'strip']) for (let n = 1; n <= 6; n++) for (const sp of [null, someSpots(n, 3)]) {
    const [pw, ph] = SHAPES[name], fr = C.place(pw, ph, n, sp).fr;
    assert.deepEqual([fr.x, fr.w], [30, 1020], name + ' ' + n + ': the full width but a small margin');
  }
  /* a tall cut (3:4, the tallest a cut can be) is at least three quarters of the board wide, and nearly all of it with up to four labels */
  for (let n = 1; n <= 6; n++) { const fr = C.place(900, 1200, n, null).fr; assert.ok(fr.w >= (n > 4 ? 810 : 990), n + ': ' + fr.w); }
  /* one or two labels without places sit above the photo: no empty label zone is kept below it */
  const two = C.place(900, 1200, 2, null); assert.ok(two.lay.every(l => l.top)); assert.equal(two.fr.w, 1020); assert.ok(C.H - C.BOT - (two.fr.y + two.fr.h) < 100);
  /* the block of labels and photo is in the middle of the room under the title */
  for (const name of Object.keys(SHAPES)) for (let n = 1; n <= 6; n++) {
    const [pw, ph] = SHAPES[name], pl = C.place(pw, ph, n, someSpots(n, 5)); let t0 = pl.fr.y, t1 = pl.fr.y + pl.fr.h;
    pl.lay.map(C.box).forEach(b => { t0 = Math.min(t0, b.y); t1 = Math.max(t1, b.y + b.h); });
    assert.ok(Math.abs((t0 - C.TOP) - (C.H - C.BOT - t1)) <= 12, name + ' ' + n);
  }
  /* a wide photo leaves room: the labels grow into it */
  assert.ok(C.place(1600, 600, 4, null).lay[0].px > C.place(900, 1200, 4, null).lay[0].px);
});

test('food-video: two labels side by side share the row by their words, so a long name is not written smaller; one label alone sits in the middle', () => {
  const pl = C.place(1000, 1000, ['Gegrilltes Hähnchen', 'Rote Zwiebel'], null), [a, b] = pl.lay;
  assert.ok(a.max > b.max && a.max + b.max === 964 && a.x - a.max / 2 === 30 && b.x + b.max / 2 === 1050, 'the row from margin to margin, a gap of 56 between them');
  assert.ok(Math.abs(a.max / 19 - b.max / 12) < 12, 'about the same room for every letter');
  /* the film measures the written names and hands their widths in: the same share, by what is really written */
  assert.deepEqual(C.place(1000, 1000, [600, 300], null).lay.map(l => l.max), [598, 366]); assert.deepEqual(C.place(1000, 1000, [500, 400], null).lay.map(l => l.max), [536, 428]);
  assert.match(R('studio/food-video.js'), /var wide = sc\.steps\.map\(function \(s\) \{ return Math\.max\(60, mx\.measureText\(s\)\.width\); \}\)/);
  const even = C.place(1000, 1000, ['Tomato', 'Tomate'], null).lay; assert.deepEqual(even.map(l => [l.x, l.max]), [[271, 482], [809, 482]]);
  const lone = C.place(1000, 1000, ['My meal'], null).lay; assert.deepEqual([lone[0].x, lone[0].max, lone[0].top], [540, 940, true]);
  const three = C.place(1000, 1000, STEPS.slice(0, 3), null).lay; assert.deepEqual(three.map(l => l.top), [true, true, false]); assert.equal(three[2].x, 540);
  /* one size for the whole board; names too long for it share one smaller size (never more than two sizes) */
  const FVS = R('studio/food-video.js'); assert.match(FVS, /long = own\.map\(function \(o, i\) \{ return o < Math\.round\(sn\.lay\[i\]\.px \* 0\.8\); \}\);/);
  assert.match(FVS, /return own\.map\(function \(o, i\) \{ return long\[i\] \? small : big; \}\);/); assert.match(FVS, /if \(!sn\.px\) sn\.px = sizes\(x, sn\);/);
  /* a long title goes on two lines, split near its middle; a short one stays on one */
  assert.deepEqual(C.titleLines('Chicken salad bowl'), ['Chicken salad bowl']); assert.deepEqual(C.titleLines('Hähnchen-Salat-Bowl mit Joghurtsauce'), ['Hähnchen-Salat-Bowl', 'mit Joghurtsauce']);
  assert.deepEqual(C.titleLines(''), []); assert.deepEqual(C.titleLines('Supercalifragilisticexpialidocious'), ['Supercalifragilisticexpialidocious']);
});

test('food-video: the server\'s reader also says which box holds the food, and only a box that can be believed is answered', () => {
  const FN = R('supabase/functions/ai-media/index.ts');
  assert.match(FN, /box: \{ type: "OBJECT", properties: \{ left: \{ type: "INTEGER" \}, top: \{ type: "INTEGER" \}, right: \{ type: "INTEGER" \}, bottom: \{ type: "INTEGER" \} \}, required: \["left", "top", "right", "bottom"\] \}/);
  assert.match(FN, /Also give the box that holds all the food and its dishes \(`box`: left, top, right, bottom, on the same 0 to 1000 scale\); leave out phone bars, app buttons, borders, walls and empty counter\./);
  assert.match(FN, /const box = b\.spots === true \? planBox\(p\.box\) : null;/); assert.match(FN, /\.\.\.\(spots \? \{ spots \} : \{\}\), \.\.\.\(box \? \{ box \} : \{\}\) \}\);/);
  /* the check itself, run as written (its type notes taken off) */
  const a = FN.indexOf('function planBox('), src = FN.slice(a, FN.indexOf('\n}\n', a) + 2).replace('(v: unknown)', '(v)').replace(' as Record<string, unknown>', '').replace('(k: string)', '(k)');
  const up = /const upTo = \(l: number\[\]\) => (\{[^\n]*\});/.exec(FN); assert.ok(up, 'the scale is read off the numbers (30 Dec 2026)');
  const planBox = new Function('const upTo = (l) => ' + up[1] + ';' + src + '; return planBox;')();
  assert.deepEqual(planBox({ left: 0, top: 41, right: 100, bottom: 87 }), { x0: 0, y0: 0.41, x1: 1, y1: 0.87 }, 'counted in percent'); assert.deepEqual(planBox({ left: 0, top: 0.41, right: 1, bottom: 0.87 }), { x0: 0, y0: 0.41, x1: 1, y1: 0.87 }, 'counted as parts of one');
  assert.deepEqual(planBox({ left: 0, top: 410, right: 1000, bottom: 870 }), { x0: 0, y0: 0.41, x1: 1, y1: 0.87 });
  assert.equal(planBox({ left: 400, top: 100, right: 600, bottom: 900 }), null, 'less than a quarter of the width');
  assert.equal(planBox({ left: 0, top: 500, right: 1000, bottom: 700 }), null, 'less than a quarter of the height');
  assert.equal(planBox({ left: -20, top: 0, right: 1000, bottom: 1000 }), null); assert.equal(planBox({ left: 0, top: 0, right: 1200, bottom: 1000 }), null);
  assert.equal(planBox({ left: 900, top: 0, right: 100, bottom: 1000 }), null); assert.equal(planBox({ left: 0, top: 0, right: 1000 }), null);
  for (const bad of [null, undefined, 'box', 7, [], {}]) assert.equal(planBox(bad), null);
  /* the phone keeps it and hands it to the film; a new photo forgets the old one's box */
  const UI = R('studio/ai-media.js');
  assert.match(UI, /FD\.box = j\.box && typeof j\.box === 'object' \? j\.box : null;/); assert.match(UI, /FD\.spots = null; FD\.box = null; FD\.out = null;/);
  assert.match(UI, /b64\(f, 2048\)\.then\(function \(g\) \{ if \(FD && FD\.food === d\) FD\.big = g; \}\)/, 'the cut is shown large, so the film gets a sharper copy');
  assert.deepEqual(C.crop(1000, 1000, planBox({ left: 100, top: 200, right: 900, bottom: 800 })), C.crop(1000, 1000, { x0: 0.1, y0: 0.2, x1: 0.9, y1: 0.8 }));
});

test('food-video: it says what it cost and who made it, before the tap and on the ready page, in three languages and plain words', () => {
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the voice is the person's own assistant's ({n}), and says so. Before: the app's computer voice. */
  for (const k of ['cost', 'costMore', 'who', 'whoWords', 'whoVoice']) { assert.equal(C.T[k].length, 3, k); C.T[k].forEach(s => assert.ok(s.length > 14 && s.length < 100 && !/Google|Gemini|server|API|token|model|Modell|modelo/i.test(s), k + ': ' + s)); }
  [/^Free, no credits used\./, /^Kostenlos, keine Credits verbraucht\./, /^Gratis, sin gastar créditos\./].forEach((re, i) => { assert.match(C.T.cost[i], re); assert.match(C.T.who[i], re); });
  [/on this phone from your photo/, /auf diesem Handy aus deinem Foto/, /en este móvil con tu foto/].forEach((re, i) => { assert.match(C.T.cost[i], re); assert.match(C.T.who[i], re); });
  for (const k of ['costMore', 'whoVoice']) C.T[k].forEach(s => assert.ok(s.includes('{n}') && !/computer|ordenador/i.test(s), k + ': ' + s));
  [/is on your plate/, /auf deinem Teller ist/, /hay en tu plato/].forEach((re, i) => assert.match(C.T.whoWords[i], re));
  const UI = R('studio/ai-media.js'), FV = R('studio/food-video.js');
  /* before the tap: one quiet line under the button (a guest's video has one label and no sound, so it does not promise a voice) */
  /* 29 Dec 2026, later: the on-phone video is the SECOND button now (the storyboard, word 'board'; 'boardOnly' = the old
     "Make the video" when the hand-off is not there); its cost line stays right under it. Before: data-am="vmake">' + esc(t('makeV')). */
  assert.match(UI, /'<button class="btn' \+ \(HO\(\) \? '' : ' pri'\) \+ '" data-am="vmake">' \+ esc\(ft\(HO\(\) \? 'board' : 'boardOnly'\)\) \+ '<\/button><p class="note am-who">' \+ esc\(ft\('cost', \{more: free\(\) \? '' : ft\('costMore'\)\}\)\) \+ '<\/p>'/);
  /* and the first button hands the plate to the person's own assistant, with its own honest line: no credits here */
  /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): it rests while the page looks for the person's photo, and the row "You in the video" stands under its line. */
  /* 30 Dec 2026, later (DECISIONS.md "the maths of the free plan"): what the finished video uses of the week stands right under its line. */
  assert.match(UI, /\(HO\(\) \? '<button class="btn pri" data-am="vmuse"' \+ \(FD\.asking \? ' disabled' : ''\) \+ '>' \+ esc\(ft\('withHelper', \{n: HO\(\)\.name\(\)\}\)\) \+ '<\/button><p class="note am-who">' \+ esc\(ft\('withHelperS', \{n: HO\(\)\.name\(\)\}\)\) \+ '<\/p>' \+ \(W\.StudioPlan \? W\.StudioPlan\.lineHTML\([^\n]*?\) : ''\) \+ \(W\.StudioMe \? W\.StudioMe\.card\(\) : ''\) : ''\)/);
  for (const k of ['withHelper', 'withHelperS', 'board', 'boardOnly']) { assert.equal(C.T[k].length, 3, k); C.T[k].forEach(s => assert.ok(s.length > 8 && s.length < 100 && !/Google|Gemini|server|API|token|model|Modell|modelo/i.test(s), k + ': ' + s)); }
  [/costs no credits here/, /kostet es keine Credits/, /no cuesta créditos/].forEach((re, i) => assert.match(C.T.withHelperS[i], re));
  assert.deepEqual(C.T.boardOnly, ['Make the video', 'Video machen', 'Hacer el vídeo']);
  for (const l of C.LANGS) { const full = C.t('cost', l, { more: C.t('costMore', l, { n: 'Ana' }) }), bare = C.t('cost', l, { more: '' }); assert.ok(!/[{}]/.test(full + bare) && /\.$/.test(full) && /\.$/.test(bare) && full.length <= 135, full); }
  /* ready: one quiet line under the video; the words only when the plate was read, the voice only when there is one */
  assert.match(UI, /'<p class="note am-who">' \+ esc\(ft\('who'\) \+ \(j\.read !== false \? ' ' \+ ft\('whoWords'\) : ''\) \+ \(j\.voiced \? ' ' \+ ft\('whoVoice'\) : ''\)\) \+ '<\/p>'/);
  assert.ok(UI.indexOf('class="note am-who">\' + esc(ft(\'who\')') > UI.indexOf('<video class="am-vid"') && UI.indexOf('class="note am-who">\' + esc(ft(\'who\')') < UI.indexOf('data-am="vsave"'));
  /* 30 Dec 2026: unread is for members (their own assistant did not read it); the plate is then written by hand (typed(''): read is false). Before: FD.unread = !FD.guest. */ assert.match(UI, /FD\.unread = !free\(\); FD\.hand = true; if \(!FD\.plate\) typed\(''\);/); assert.match(UI, /fd\.read = l\.length > 0;/); assert.match(FV, /j\.read = meal\.read !== false;/, 'kept with the video, so a reopened one says the same');
  /* 29 Dec 2026, later: three places now (under the hand-off button, under the storyboard button, under the ready video). Before: 2. */
  assert.equal(UI.split('am-who').length - 1, 3, 'one line each place, not a paragraph');
  /* and the picture shown before the tap is the cut that will be filmed, not the screenshot with its bars */
  assert.match(UI, /'<img class="am-src" alt="" src="' \+ \(FD\.cut \|\| asUrl\(FD\.food\)\) \+ '">'/); assert.match(UI, /\}\)\.then\(cutFood\)\.then\(function \(\) \{ if \(!FD\) return; FD\.busy = '';[^\n]*paintFood\(\);/);
  assert.match(UI, /var cr = C\.crop\(im\.naturalWidth, im\.naturalHeight, fd\.box, C\.spots\(fd\.spots, fd\.steps\.length\)\)/, 'the same cut as the film');
});

test('food-video: a name too long for its place is written by its first part, never off the edge (found using the live app, 29 Dec 2026)', () => {
  const C = require('../studio/food-video-core.js'), UI = R('studio/food-video.js');
  assert.equal(C.shortName('Paprikastreifen und Frühlingszwiebeln'), 'Paprikastreifen'); assert.equal(C.shortName('Rührei und Sauce'), 'Rührei'); assert.equal(C.shortName('Arroz con pollo, limón'), 'Arroz');
  assert.equal(C.shortName('Hähnchen (gegrillt)'), 'Hähnchen'); assert.equal(C.shortName('steamed broccoli florets'), 'steamed broccoli'); assert.equal(C.shortName('Gebratene Hähnchenstreifen'), 'Gebratene Hähnchenstreifen');
  assert.equal(C.shortName('Tomate'), 'Tomate'); assert.equal(C.shortName(''), ''); assert.equal(C.shortName(null), '');
  /* only a name that does not fit at the smallest size is shortened; the voice keeps the whole name (the sentences are made from steps) */
  assert.match(UI, /sn\.names = sn\.steps\.map\(function \(s, i\) \{ var L = sn\.lay\[i\], wide = function \(t, px\) \{[^}]*return x\.measureText\(t\)\.width > L\.max; \}; return wide\(s, 40\) \? C\.shortName\(s\) : s; \}\);/);
  assert.match(UI, /text = \(sn\.names \|\| sn\.steps\)\[i\]/); assert.match(UI, /fit\(x, sn\.names\[i\], sn\.lay\[i\]\.max, 40, 26\)/);
  assert.match(UI, /if \(big && small && big > Math\.round\(small \* 1\.5\)\) big = Math\.round\(small \* 1\.5\);/, 'the two sizes stay close');
  /* 29 Dec 2026, later: food-video-core.js?v=7 (the hand-off's words: withHelper, board, fromHelper, jobReady, jobWait). Before: v=6. */
  assert.match(R('studio/index.html'), /food-video-core\.js\?v=12/); assert.match(R('studio/index.html'), /food-video\.js\?v=7/);
});
