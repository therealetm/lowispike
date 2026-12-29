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
test('food-video: the photo is whole on the board, never cut or stretched', () => {
  for (const [w, h] of [[1024, 1024], [1024, 768], [768, 1024], [600, 1600], [1600, 500]]) {
    const f = C.frame(w, h);
    assert.ok(f.x >= C.BOX.x && f.x + f.w <= C.BOX.x + C.BOX.w && f.y >= C.BOX.y && f.y + f.h <= C.BOX.y + C.BOX.h, w + 'x' + h);
    assert.ok(Math.abs(f.w / f.h - w / h) < 0.01, 'its own shape');
  }
});
test('food-video: each label has its own place on the board; an arrow ends on its part; a wrong place means no arrows at all', () => {
  const fr = C.frame(1024, 1024), sp = [{ x: .78, y: .3 }, { x: .4, y: .72 }, { x: .68, y: .62 }, { x: .8, y: .45 }, { x: .5, y: .4 }, { x: .32, y: .42 }];
  const lay = C.layout(6, fr, C.spots(sp, 6));
  assert.equal(new Set(lay.map(l => l.x + ',' + l.y)).size, 6);
  lay.forEach((l, i) => { assert.ok(l.y < fr.y || l.y > fr.y + fr.h, 'on the board, not on the food'); assert.ok(l.y > 40 && l.y < C.H - 40);
    assert.ok(Math.abs(l.tip.x - (fr.x + sp[i].x * fr.w)) < 1e-9 && Math.abs(l.tip.y - (fr.y + sp[i].y * fr.h)) < 1e-9, 'the tip is on that part'); });
  /* the middle label's arrow first runs through the gap between the two in front of it */
  lay.filter(l => l.via).forEach(l => { assert.equal(l.x, 540); const front = lay.filter(o => !o.via && o.top === l.top); front.forEach(o => assert.ok(Math.abs(o.x - 540) - o.max / 2 >= 15)); });
  assert.equal(C.spots(sp.slice(0, 5), 6), null); assert.equal(C.spots(sp.slice(0, 5).concat([{ x: 1.4, y: .2 }]), 6), null); assert.equal(C.spots(null, 3), null);
  C.layout(6, fr, null).forEach(l => { assert.equal(l.tip, null); assert.equal(l.via, null); });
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
  assert.match(make, /FV\.make\(\{food: fd\.food, title: fd\.title, steps: fd\.steps, spots: fd\.spots, lang: L\}/);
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
  assert.match(HOME, /var rows = row\('pfood', 'food', FC\.t\('rowT', L\), FC\.t\('rowS', L\)\) \+ \(more \? row\('aimore', 'remix'/);
  for (const o of [true, false]) for (const c of ['off', 'offv', 'nokey']) for (const p of [undefined, 'fal']) assert.ok(!/Google|key|Schlüssel|clave|billing|Abrechnung|facturación|FAL/.test(['en', 'de', 'es'].map(l => RC.failLine(c, l, o, p)).join(' ')), c);
  assert.doesNotMatch(R('studio/remix.js'), /rx-why/);
});
test('food-video: the server\'s meal reader says where each part is only when asked, and only places that fit the parts', () => {
  const FN = R('supabase/functions/ai-media/index.ts');
  assert.match(FN, /responseSchema: withPlaces \? PLAN_SPOTS : PLAN/);
  assert.match(FN, /if \(b\.spots === true\) \{ try \{ p = await read\(true\); \} catch \(_e\) \{ p = \{\}; \} if \(!Array\.isArray\(p\.steps\) \|\| !p\.steps\.length\) p = await read\(false\); \}/, 'a broken reading with places is asked once more without them');
  assert.match(FN, /b\.lang === "de" \? " Write the title and the parts in German\."/); assert.match(FN, /x: Math\.round\(Number\(p\?\.x\)\) \/ 1000/);
  assert.match(FN, /if \(!Array\.isArray\(places\) \|\| places\.length !== n \|\| !n\) return null;/);
  assert.match(FN, /p\.x >= 0 && p\.x <= 1 && p\.y >= 0 && p\.y <= 1\) \? out : null/);
  assert.match(R('studio/ai-media.js'), /return ensure\(\)\.then\(function \(ok\) \{ if \(FD\) FD\.guest = !ok; return call\(\{action: 'plan', food: d, spots: true, lang: L\}\); \}\)/);
  assert.match(R('studio/ai-media.js'), /\(FD\.unread && FD\.food && !busy && FD\.busy !== 'plan' \? '<p class="note">' \+ esc\(ft\('unread'\)\)/);
});
test('food-video: the voice is for everyone signed in, not only members: a few a day each, a stop for the whole app, an off switch', () => {
  const FN = R('supabase/functions/knowledge-voice/index.ts'), a = FN.indexOf('if (body.action === "plate")'), b = FN.indexOf('if (w.level === "none")');
  assert.ok(a > 0 && a < b && FN.indexOf('if (w.level === "out")') < a, 'after the sign-in check, before the members check');
  assert.match(FN, /const PLATE_DAY = 4, PLATE_ALL = 300, PLATE_MAX = 700;/);
  assert.match(FN, /if \(Deno\.env\.get\("FOOD_VOICE_OFF"\) === "1"\) return out\(req, 503, \{ error: "off" \}\);/);
  assert.match(FN, /take\(w\.level === "owner" \? "owner" : w\.uid, "food-voice", PLATE_DAY, PLATE_ALL\)/);
  assert.match(R('studio/food-video.js'), /body: JSON\.stringify\(\{action: 'plate', text:/);
});
test('food-video: no members\' door in front of it: not in the paywall\'s list, and the page opens without asking', () => {
  const PW = R('studio/paywall.js'), UI = R('studio/ai-media.js'), a = PW.indexOf('var USE = ['), use = PW.slice(a, PW.indexOf('];', a)).replace(/\/\*[^]*?\*\//g, '');
  assert.ok(!use.includes('pfood')); assert.ok(use.includes('[data-h="pme"]'), 'the picture of you stays a members\' tool');
  const open = UI.slice(UI.indexOf('  function openFood('), UI.indexOf('  function jobCard(')); assert.ok(open.length > 100); assert.doesNotMatch(open, /StudioPaywall|decide\(/);
});
test('food-video: not signed in: the page says what signing in adds and offers it; the video can still be made', () => {
  const UI = R('studio/ai-media.js');
  assert.match(UI, /signed\(\)\.then\(function \(ok\) \{ if \(FD === fd && !ok\) \{ fd\.guest = true; paintFood\(\); \} \}\);/);
  assert.match(UI, /\(FD\.guest && !busy \? '<p class="note">' \+ esc\(ft\('guest'\)\) \+ '<\/p><button class="btn" data-am="vin">'/);
  assert.match(UI, /if \(k === 'vin'\) return door\(\);/); assert.match(R('studio/food-video.js'), /if \(!sb\) \{ noIn = true; return Promise\.resolve\(null\); \}/);
  assert.match(C.t('guest', 'en'), /Without it you get the photo with one label and no sound\./);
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
  assert.ok(blk.length > 200); assert.match(blk, /take\(me\.uid, "media-plan", PLAN_DAY\)/); assert.doesNotMatch(blk, /member\(/);
});
