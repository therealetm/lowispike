'use strict';
/* 10 Dec 2026 (owner message 13: "I was hoping that it was able to analyze that and then creatively recreate new text based on the viral
   structure ... Sometimes the punchline is missing ... too concise or too short, so it then misses the point ... There needs to be
   something that checks for logic"). The PURE half of the Studio's text engine (supabase/functions/studio-ai/engine.ts): request caps,
   keys, the wish parser, the plan, the prompts, the code checks, the Editor's pass rule and score, and the pick. No network. */
const test = require('node:test'), assert = require('node:assert'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const NAMES = ['engMax', 'engKey', 'engDnaKey', 'engReq', 'engTrimEx', 'engPool', 'engParseWish', 'engKnowledge', 'engNormBp', 'engNormDna', 'engPlan', 'engPlanEvent', 'engGroups', 'engSpares',
  'engPrompts', 'engChecks', 'engCopy5', 'engPass', 'engScore', 'engFails', 'engVerdict', 'engPick', 'engThought', 'engSay', 'engFrame', 'ENG_STOP', 'ENG_PATTERNS', 'ENG_CALIBRATION', 'ENG_CALIBRATION_PASS', 'engDiverse'];
const E = {};
vm.runInNewContext(edgeSource('supabase/functions/studio-ai/engine.ts') + '\n' + NAMES.map(n => 'OUT.' + n + '=' + n + ';').join(''), { OUT: E, crypto: require('node:crypto').webcrypto, TextEncoder, console });
const J = x => JSON.parse(JSON.stringify(x));
const say = n => Array.from({ length: n }, (_v, i) => ['we', 'eat', 'slow', 'meals', 'at', 'home', 'every', 'night', 'with', 'family'][i % 10] + (i >= 10 ? i : '')).join(' ');
const bp = (lines, o = {}) => E.engNormBp({ lines, pattern: o.pattern || 'reframe', lang: o.lang || 'en', beats: [{ role: 'hook', text: lines[0] }, { role: 'payoff', text: lines[lines.length - 1] }],
  template: o.template || '', skeleton: o.skel || [], point: o.point || 'a point', mechanism: 'a mechanism', topic: o.topic || [], transferable: o.transferable !== false }, { fmt: 'text', screen: lines.join('\n'), hook: '', transcript: '' });
const ex = (id, who, views, lines, o = {}) => Object.assign(E.engTrimEx({ id, who, views, fmt: 'text', screen: lines.join('\n'), own: !!o.own, inspo: !!o.inspo, pl: o.pl || [] }), { bp: o.unstudied ? null : bp(lines, o) });
const DNA = { niche: 'losing weight with type 2 diabetes', pains: ['evening cravings'], angles: ['eating out', 'family dinners', 'evening cravings', 'the supermarket', 'breakfast'] };
const T = secs => secs.map((sec, i) => ({ id: 't' + (i + 1), sec }));

test('engMax: the reading ceiling is floor(seconds x 3) + 2', () => {
  assert.deepStrictEqual([5, 7, 10, 15].map(E.engMax), [17, 23, 32, 47]);
  assert.deepStrictEqual([1, 3, 6, 7, 9, 10, 12, 13].map(E.engSpares), [2, 2, 0, 2, 2, 2, 0, 2], '30 Dec 2026, evening: a big batch (13 to 30, one job for the assistant) gets two; before: none. Spares keep a run at one Writer group (n <= 6) or two (n <= 12)');
  assert.deepStrictEqual(J(E.engGroups(Array.from({ length: 11 }, (_v, i) => ({ slot: i + 1 }))).map(g => g.length)), [6, 5]);
});

test('engKey: stable over whitespace, case and accents; changes when the text changes; DNA keys too', async () => {
  const a = await E.engKey({ screen: 'Ich esse  Brötchen\nam Abend', hook: '', transcript: '' });
  assert.strictEqual(a, await E.engKey({ screen: 'ich esse brotchen am abend!', hook: '', transcript: '' }));
  assert.match(a, /^bp1:[0-9a-f]{64}$/);
  assert.notStrictEqual(a, await E.engKey({ screen: 'ich esse brotchen am morgen', hook: '', transcript: '' }));
  assert.notStrictEqual(a, await E.engKey({ screen: 'ich esse brotchen am abend', hook: 'x', transcript: '' }), 'the hook is part of the key');
  const d1 = await E.engDnaKey({ name: 'A', handle: '@a', bio: 'b', about: 'c', angles: ['x'] }, ['l'], ['o'], 'en');
  assert.match(d1, /^dna1:[0-9a-f]{64}$/); assert.notStrictEqual(d1, await E.engDnaKey({ name: 'A', handle: '@a', bio: 'b', about: 'c', angles: ['x'] }, ['l'], ['o'], 'de'));
});

test('engReq: a write request is trimmed to its caps; bad ids, kinds and empty B-rolls are refused', () => {
  const run = '00000000-0000-4000-8000-0000000000ab';
  assert.strictEqual(E.engReq({ run: 'x', kind: 'broll', targets: [{ id: 'a', sec: 5 }] }), null);
  assert.strictEqual(E.engReq({ run, kind: 'poem', targets: [{ id: 'a', sec: 5 }] }), null);
  assert.strictEqual(E.engReq({ run, kind: 'broll', targets: [] }), null);
  const r = E.engReq({ run, kind: 'broll', lang: 'xx', ui: 'de', targets: Array.from({ length: 20 }, (_v, i) => ({ id: 'r:' + (i % 15), sec: 99, text: 'x'.repeat(900) })),
    liked: Array(30).fill('l'.repeat(500)), avoid: Array(90).fill('a'), ask: 'w'.repeat(900), paste: 'p'.repeat(2000), account: { about: 'z'.repeat(9000), angles: Array(30).fill('q'.repeat(100)) },
    pool: Array.from({ length: 80 }, (_v, i) => ({ id: 'V' + i, screen: 's' + i + ' '.repeat(5) + 'x'.repeat(900), transcript: 't'.repeat(2000), strategy: Array(9).fill('s'.repeat(300)) })) });
  assert.strictEqual(r.lang, 'en'); assert.strictEqual(r.ui, 'de'); assert.strictEqual(r.targets.length, 12); assert.strictEqual(r.targets[0].sec, 60); assert.strictEqual(r.targets[0].text.length, 600);
  assert.strictEqual(r.liked.length, 20); assert.strictEqual(r.liked[0].length, 300); assert.strictEqual(r.avoid.length, 60); assert.strictEqual(r.ask.length, 500); assert.strictEqual(r.paste.length, 1200);
  assert.strictEqual(r.account.about.length, 4000); assert.strictEqual(r.account.angles.length, 20); assert.strictEqual(r.account.angles[0].length, 80);
  assert.strictEqual(r.pool.length, 60); assert.strictEqual(r.pool[0].screen.length, 600); assert.strictEqual(r.pool[0].transcript.length, 800); assert.strictEqual(r.pool[0].strategy.length, 6);
  const s = E.engReq({ run, kind: 'spoken', n: 40 }); assert.strictEqual(s.n, 12); assert.strictEqual(s.targets.length, 0);
  const dup = E.engPool([{ id: 'A', screen: 'Same text here' }, { id: 'A', screen: 'other text here' }, { id: 'B', screen: 'same   TEXT here!' }]);
  assert.deepStrictEqual(J(dup.map(e => e.id)), ['A'], 'de-duplicated by id, then by normalised text');
});

test('engParseWish: language words override, @handle with 3+ videos filters (fewer: warn), playlists, tone words, stop words, the topic gate', () => {
  const pool = [{ id: '1', who: '@fit.mom', pl: ['text tweet'] }, { id: '2', who: '@fit.mom', pl: ['text tweet'] }, { id: '3', who: '@fit.mom', pl: ['text tweet'] }, { id: '4', who: '@solo', pl: [] }];
  assert.strictEqual(E.engParseWish('write 10 texts in German', pool).lang, 'de');
  assert.strictEqual(E.engParseWish('schreib es auf englisch bitte', pool).lang, 'en');
  assert.strictEqual(E.engParseWish('escríbelos en español', pool).lang, 'es');
  assert.strictEqual(E.engParseWish('auf Deutsch', pool).lang, 'de');
  const h = E.engParseWish('like @fit.mom please', pool); assert.strictEqual(h.only.ok, true); assert.deepStrictEqual(J(h.only.ids), ['1', '2', '3']); assert.strictEqual(h.topic, '');
  const few = E.engParseWish('like @solo', pool); assert.strictEqual(few.only.ok, false); assert.strictEqual(few.only.n, 1);
  const pl = E.engParseWish('from my text tweet playlist', pool); assert.strictEqual(pl.only.who, 'text tweet'); assert.strictEqual(pl.only.ok, true);
  const tone = E.engParseWish('make them funnier and shorter, in I form', pool);
  assert.deepStrictEqual(J(tone.tone).sort(), ['funnier', 'in i form', 'shorter'].sort()); assert.strictEqual(tone.know, false, 'tone words never trigger Knowledge'); assert.strictEqual(tone.topic, '');
  const de = E.engParseWish('mach sie lustiger und kürzer', pool); assert.strictEqual(de.know, false); assert.ok(de.tone.includes('lustiger') && de.tone.includes('kurzer'));
  const es = E.engParseWish('más gracioso y más corto', pool); assert.strictEqual(es.know, false);
  const t = E.engParseWish('Write about what I have with my evening cravings when the kids are asleep', pool);
  assert.deepStrictEqual(J(t.words), ['evening', 'cravings', 'kids', 'asleep']); assert.strictEqual(t.know, true); assert.strictEqual(t.and, 'evening & cravings & kids');
  const one = E.engParseWish('about breakfast', pool); assert.strictEqual(one.topic, 'breakfast'); assert.strictEqual(one.know, false, 'one content word: a topic, but no Knowledge');
  assert.ok(E.ENG_STOP.size >= 150); for (const w of ['that', 'this', 'with', 'about', 'what', 'from', 'have', 'your', 'they', 'would', 'which', 'when', 'then', 'dass', 'nicht', 'eine', 'sind', 'haben', 'wird', 'wenn', 'auch', 'oder', 'aber', 'uber', 'para', 'como', 'pero', 'este', 'porque', 'cuando', 'sobre', 'tiene', 'hacer']) assert.ok(E.ENG_STOP.has(w), w);
});

test('engKnowledge: AND first; else OR, kept only when a passage shares 2+ content words with the niche; never for a tone wish', async () => {
  const calls = [];
  const search = async (tsq) => { calls.push(tsq); return tsq.includes('&') ? [] : ['Evening cravings often follow a skipped lunch and low protein meals.', 'Stock market cravings for growth.']; };
  const w = E.engParseWish('evening cravings after work', []);
  const got = await E.engKnowledge(w, { niche: 'weight loss', pains: ['evening cravings', 'skipped meals'] }, search);
  assert.deepStrictEqual(calls, ['evening & cravings & work', 'evening | cravings | work']);
  assert.deepStrictEqual(J(got), ['Evening cravings often follow a skipped lunch and low protein meals.']);
  calls.length = 0; assert.deepStrictEqual(J(await E.engKnowledge(E.engParseWish('funnier please', []), {}, search)), []); assert.strictEqual(calls.length, 0);
});

test('engPlan: fit (5 s parts only get donors that fit 17 words) and long donors go to long parts', () => {
  const pool = [ex('L1', '@a', 900000, [say(28)]), ex('L2', '@b', 800000, [say(26)], { pattern: 'confession' }), ex('M1', '@c', 700000, [say(20)], { pattern: 'question' }),
    ex('S1', '@d', 600000, [say(9)], { pattern: 'contrast' }), ex('S2', '@e', 500000, [say(12)], { pattern: 'nobody' }), ex('S3', '@f', 400000, [say(15)], { pattern: 'pov' }),
    ex('S4', '@g', 300000, [say(10)], { pattern: 'list' }), ex('S5', '@h', 200000, [say(14)], { pattern: 'story' })];
  const p = E.engPlan({ kind: 'broll', lang: 'en', targets: T([5, 10, 5, 10, 7]), n: 5, pool, dna: DNA, run: '00000000-0000-4000-8000-000000000001' });
  const by = k => p.slots.find(s => s.slot === k);
  for (const k of [1, 3]) assert.ok(by(k).donor.words <= 17, 'slot ' + k + ' has ' + by(k).donor.words + ' words');
  for (const s of p.slots) assert.ok(s.donor.words <= s.max, 'every donor fits its part');
  const tens = [by(2), by(4)].map(s => s.donor.words).sort((a, b) => b - a), fives = [by(1), by(3)].map(s => s.donor.words);
  assert.ok(Math.min(...tens) >= Math.max(...fives), 'the longest donors sit on the 10 s parts');
  assert.strictEqual(p.spares, 1); assert.strictEqual(p.slots.filter(s => s.spare).length, 1); assert.strictEqual(p.slots[5].target, null);
  assert.strictEqual(p.short, null);
  for (const s of p.slots) { assert.strictEqual(s.want, Math.min(s.donor.words, s.max)); assert.strictEqual(s.floor, Math.max(4, Math.round(0.6 * s.want))); }
  const ev = J(E.engPlanEvent(p)); assert.deepStrictEqual(Object.keys(ev.slots[0]), ['slot', 'target', 'sec', 'max', 'pattern', 'donor', 'angle']); assert.strictEqual(ev.spares, 1);
});

test('engPlan: one pattern at most ceil(n/3) times and one creator at most ceil(n/2) times (relaxed only when the pool is small)', () => {
  const pool = [];
  for (let i = 0; i < 6; i++) pool.push(ex('R' + i, '@same', 2000000 - i * 1000, [say(10 + i)], { pattern: 'reframe' }));
  for (let i = 0; i < 6; i++) pool.push(ex('O' + i, '@o' + i, 100000 - i * 1000, [say(10 + i)], { pattern: ['question', 'confession', 'contrast', 'list', 'pov', 'story'][i] }));
  const p = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10, 10]), n: 4, pool, dna: DNA, run: '00000000-0000-4000-8000-000000000002' });
  const K = p.slots.length, pats = {}, whos = {};
  for (const s of p.slots) { pats[s.donor.pattern] = (pats[s.donor.pattern] || 0) + 1; whos[s.donor.who] = (whos[s.donor.who] || 0) + 1; }
  assert.ok(pats.reframe <= Math.ceil(K / 3), JSON.stringify(pats)); assert.ok(whos['@same'] <= Math.ceil(K / 2), JSON.stringify(whos));
  const small = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool: pool.slice(0, 2), dna: DNA, run: '00000000-0000-4000-8000-000000000003' });
  assert.ok(small.slots.every(s => s.donor), 'a small pool still gives every part a donor (reused, different angle)');
});

test('engPlan: untransferable and unstudied donors come last; a donor used in the last 3 runs is pushed back', () => {
  const pool = [ex('U1', '@u', 9000000, [say(10)], { transferable: false }), ex('N1', '@n', 8000000, [say(11)], { unstudied: true }), ex('G1', '@g', 50000, [say(12)], { pattern: 'question' }),
    ex('G2', '@h', 40000, [say(13)], { pattern: 'confession' }), ex('G3', '@i', 30000, [say(9)], { pattern: 'contrast' })];
  const p = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool, dna: DNA, run: '00000000-0000-4000-8000-000000000004' });
  const tgt = p.slots.filter(s => !s.spare).map(s => s.donor.id).sort();
  assert.deepStrictEqual(tgt, ['G1', 'G2', 'G3'], 'millions of views do not beat a structure that cannot travel or was never studied');
  const unst = p.slots.find(s => s.donor.id === 'N1'); if (unst) assert.strictEqual(unst.donor.pattern, 'other');
  const r = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10]), n: 1, pool: pool.slice(2), dna: DNA, recentDonors: ['G1'], run: '00000000-0000-4000-8000-000000000005' });
  assert.notStrictEqual(r.slots[0].donor.id, 'G1', 'the donor the last runs used is not first in line');
  const w = E.engPrompts.write({ kind: 'broll', lang: 'en', ui: 'en', dna: E.engNormDna(DNA, 'en'), liked: [], ask: '', paste: '', knowledge: [] }, [{ slot: 1, target: 't1', sec: 10, max: 32, spare: false, angle: 'x', moment: '', squeeze: false, want: 11, floor: 7, donor: { id: 'N1', who: '@n', views: 1, text: say(11), words: 11, pattern: 'other', bp: null, studied: false } }]);
  assert.match(w, /Not studied yet: find the hook, the turn and the punchline yourself/);   // changed 10 Dec 2026 (review of owner message 13)
});

test('engPlan: angles rotate away from the last runs; a topic wish gives every part the topic and a different moment', () => {
  const pool = Array.from({ length: 6 }, (_v, i) => ex('P' + i, '@p' + i, 100000, [say(10)], { pattern: ['reframe', 'question', 'confession', 'contrast', 'list', 'pov'][i] }));
  const recent = ['eating out', 'family dinners'];
  const p = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool, dna: DNA, recentAngles: recent, run: '00000000-0000-4000-8000-000000000006' });
  for (const s of p.slots.slice(0, 3)) assert.ok(!recent.includes(s.angle), s.angle);
  const w = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool, dna: DNA, wish: E.engParseWish('my evening cravings', []), run: '00000000-0000-4000-8000-000000000006' });
  assert.ok(w.slots.every(s => s.angle === 'evening cravings'));
  assert.strictEqual(new Set(w.slots.map(s => s.moment)).size, w.slots.length, 'a different moment for each part');
  const again = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool, dna: DNA, run: '00000000-0000-4000-8000-000000000006' });
  assert.deepStrictEqual(J(again.slots.map(s => s.angle)), J(E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool, dna: DNA, run: '00000000-0000-4000-8000-000000000006' }).slots.map(s => s.angle)), 'the same run id plans the same way');
});

test('engPlan: parts too short for the structures warn "short" and keep every beat with fewer words; paste mode uses one donor with varied angles', () => {
  const pool = [ex('A', '@a', 1, [say(30)]), ex('B', '@b', 1, [say(29)], { pattern: 'question' }), ex('C', '@c', 1, [say(28)], { pattern: 'list' })];
  const p = E.engPlan({ kind: 'broll', lang: 'en', targets: T([5, 5, 5, 5]), n: 4, pool, dna: DNA, run: '00000000-0000-4000-8000-000000000007' });
  assert.deepStrictEqual(J(p.short), { s: 5 });
  assert.ok(p.slots.some(s => s.squeeze));
  const sq = p.slots.find(s => s.squeeze); assert.ok(sq.floor < sq.max, 'the floor never exceeds the room');
  assert.match(E.engPrompts.write({ kind: 'broll', lang: 'en', ui: 'en', dna: E.engNormDna(DNA, 'en'), liked: [], ask: '', paste: '', knowledge: [] }, [sq]), /keep every beat, use fewer words per beat/);
  const paste = ex('paste', 'you', 0, ['nobody tells you the hardest part of changing', 'is that the old you still has your phone number']);
  const m = E.engPlan({ kind: 'broll', lang: 'en', targets: T([10, 10, 10]), n: 3, pool, dna: DNA, paste, run: '00000000-0000-4000-8000-000000000008' });
  assert.ok(m.slots.every(s => s.donor.id === 'paste')); assert.strictEqual(new Set(m.slots.map(s => s.angle)).size, m.slots.length, 'each remix gets its own angle');
  assert.ok(m.slots.every(s => s.max === 18 + 4), 'the paste\'s length (18 words) sets the room: ' + m.slots.map(s => s.max));
  assert.strictEqual(J(E.engPlanEvent(m)).slots[0].donor, 'paste');
});

test('Writer prompt: every donor\'s beats, template, point and skeleton; "Its topic does not matter"; no ALREADY USED, no avoid texts; liked yes, saved never; Knowledge only for a topic wish', () => {
  const pool = [ex('V1', '@creator_a', 2100000, ['i\'m not on a diet', 'i just stopped eating like i hate myself'], { template: 'i\'m not {label}\ni just {honest reason}', skel: ['i\'m not', 'i just'], point: 'it is self-respect' }),
    ex('V2', '@creator_b', 870000, ['what if you\'re not weak at night', 'you just skipped lunch'], { pattern: 'question', template: 'what if {x}\n{y}', skel: ['what if'], point: 'cravings have a cause' })];
  const body = { run: '00000000-0000-4000-8000-000000000009', kind: 'broll', targets: [{ id: 'a', sec: 10, text: 'OLD TEXT ON THE PART' }, { id: 'b', sec: 7 }], liked: ['LIKED ONE'], avoid: ['AVOID THIS ONE'], saved: ['SAVED ONE'], wins: ['WIN ONE'] };
  const R = E.engReq(body), plan = E.engPlan({ kind: 'broll', lang: 'en', targets: R.targets, n: 2, pool, dna: DNA, run: R.run });
  const ctx = { kind: 'broll', lang: 'de', ui: 'en', dna: E.engNormDna(DNA, 'de'), liked: R.liked, ask: '', paste: '', knowledge: [] };
  const p = E.engPrompts.write(ctx, plan.slots);
  for (const d of pool) { assert.ok(p.includes(d.bp.template), 'template ' + d.id); assert.ok(p.includes(d.bp.point), 'point ' + d.id); assert.ok(p.includes('hook "' + d.bp.beats[0].text.replace(/"/g, "'") + '"'), 'beats ' + d.id); for (const k of d.bp.skeleton) assert.ok(p.includes(k)); }
  /* changed 10 Dec 2026 (review of owner message 13): the original's author and the Study's notes sit inside the "data" fence */
  assert.match(p, /Its topic does not matter, only how it is built/); assert.match(p, /Original \(2\.1M views\)[^\n]*\n  <<<by @creator_a\n/); assert.match(p, /Language: German\./);
  assert.match(p, /Study notes <<<Beats: hook "/); assert.match(p, /exactly 2 lines, the break where the original breaks/); assert.match(p, /"lines":\["…","…"\]/); assert.match(p, /first write `map`/);
  assert.match(p, /TEXTS THEY LIKED[\s\S]*LIKED ONE/); assert.doesNotMatch(p, /SAVED ONE|WIN ONE/); assert.doesNotMatch(p, /ALREADY USED|AVOID THIS ONE|OLD TEXT ON THE PART/);
  assert.match(p, /A text that stops at the setup is wrong/); assert.match(p, /never say food, weight or habits\n\s+cause, cure, reverse or prevent a disease/);
  assert.ok(p.indexOf('HOW') < p.indexOf('SLOTS'), 'the shared prefix (role, creator, liked, rules) first, the slots last');
  assert.doesNotMatch(p, /OPTIONAL BACKGROUND/);
  const k = E.engPrompts.write(Object.assign({}, ctx, { knowledge: ['A PASSAGE'], ask: 'evening cravings at work' }), plan.slots);
  assert.match(k, /OPTIONAL BACKGROUND \(never change the topic because of it\):\n<<<A PASSAGE>>>/); assert.match(k, /TODAY'S WISH \(follow it; it wins over the angles\): <<<evening cravings at work>>>/);
  const sp = E.engPrompts.write(Object.assign({}, ctx, { kind: 'spoken' }), plan.slots); assert.match(sp, /`outline`: 3 to 5 short beats/); assert.match(sp, /"outline":\["…"\]/);
  const fx = E.engPrompts.fix(ctx, [{ slot: plan.slots[0], failed: [{ text: 'a draft', reason: 'No punchline', fix: 'land the point' }] }]);
  assert.match(fx, /REWRITE exactly these\. Keep the same structure and point unless the Editor says the point itself is the problem/); assert.match(fx, /<<<a draft>>> · Why it failed: No punchline · Fix: land the point/);
  const fx2 = E.engPrompts.fix(ctx, [{ slot: plan.slots[0], failed: [{ text: 'a draft', reason: 'Copies the original\'s words.', fix: '' }] }]); assert.doesNotMatch(fx2, /Fix: -/, 'never "Fix: -" (changed 10 Dec 2026)');
});

test('Editor prompt: every calibration line, the creator\'s "never", the wish, the point it understood ("got"), reasons in the phone\'s language', () => {
  const d = E.engNormDna(Object.assign({}, DNA, { never: ['dating', 'crypto'], proof: 'lost weight at home' }), 'en');
  const p = E.engPrompts.editor({ kind: 'broll', lang: 'en', ui: 'es', dna: d, liked: ['L1'], ask: 'about pizza', paste: '', knowledge: [] },
    [{ slot: 2, cand: 1, text: 'a text', point: 'the point', pattern: 'reframe', beats: 'hook "x" → payoff "y"', origPoint: 'orig' }]);
  for (const l of E.ENG_CALIBRATION.concat(E.ENG_CALIBRATION_PASS)) assert.ok(p.includes(l), l);
  assert.match(p, /being chosen by a cat" → niche 1, sense 2/); assert.match(p, /crowded market/); assert.match(p, /doctors are expensive/); assert.match(p, /magic pill/);
  /* changed 10 Dec 2026 (review of owner message 13): the evidence comes before any score, and the writer's point is never shown */
  assert.match(p, /never dating, crypto/); assert.match(p, /TODAY'S WISH: <<<about pizza>>>/); assert.match(p, /BEFORE any score, write the evidence/); assert.match(p, /"got": the point you understood from the text alone/);
  for (const k of ['"punchline"', '"twist"', '"because"', '"roles_ok"', '"blame"']) assert.ok(p.includes('- ' + k), k);
  assert.doesNotMatch(p, /intended point|the point<|: the point\n/, 'the writer\'s intended point never reaches the Editor');
  assert.match(p, /both in Spanish\./); assert.match(p, /Draft 2\.1 · structure: reframe · notes <<<beats hook "x" → payoff "y" · the original's point: orig>>>\n  Text: <<<a text>>>/);
  assert.match(p, /strictest editor/); assert.match(p, /you did\nnot write them/);
});

test('engPass / engScore: the edges; unsafe fails; a lite Editor needs one 5 (changed 10 Dec 2026: "same" no longer counts, the Editor never sees the writer\'s point)', () => {
  const s = { hook: 3, sense: 4, payoff: 4, complete: 4, niche: 4, voice: 1, fresh: 3 };
  assert.strictEqual(E.engPass({ same: true, safe: true, s }), true, 'exactly at every threshold passes; voice has none');
  for (const [k, v] of [['hook', 2], ['sense', 3], ['payoff', 3], ['complete', 3], ['niche', 3], ['fresh', 2]]) assert.strictEqual(E.engPass({ same: true, safe: true, s: Object.assign({}, s, { [k]: v }) }), false, k);
  /* changed 10 Dec 2026 (review of owner message 13): the Editor reads the text without the writer's point, so "same" is gone from the pass */
  assert.strictEqual(E.engPass({ same: false, safe: true, s }), true); assert.deepStrictEqual(J(E.engFails({ same: false, safe: true, s })), []);
  assert.strictEqual(E.engPass({ safe: true, s, lite: true }), false, 'a lite Editor: all 4s is not enough'); assert.deepStrictEqual(J(E.engFails({ safe: true, s, lite: true })), ['payoff']);
  assert.strictEqual(E.engPass({ safe: true, s: Object.assign({}, s, { payoff: 5 }), lite: true }), true);
  assert.strictEqual(E.engPass({ same: true, safe: false, s }), false); assert.deepStrictEqual(J(E.engFails({ same: true, safe: false, s })), ['safe']);
  assert.strictEqual(E.engPass({ same: true, safe: true, s, code: ['fit'] }), false, 'a code fail is never a pass');
  assert.strictEqual(E.engScore({ hook: 5, sense: 5, payoff: 5, complete: 5, niche: 5, voice: 5, fresh: 5 }), 47.5);
  assert.strictEqual(E.engScore({ hook: 4, sense: 5, payoff: 5, complete: 5, niche: 5, voice: 4, fresh: 4 }), 44.5);
  const v = J(E.engVerdict({ slot: 2, cand: 1, got: 'walking is good', same: false, hook: 4, sense: 4, payoff: 1, complete: 3, niche: 5, voice: 4, fresh: 3, safe: true, reason: 'Stops at the setup', fix: 'land it' }, { slot: 2, cand: 1 }));
  assert.strictEqual(v.pass, false); assert.deepStrictEqual(v.fails, ['payoff', 'complete']); assert.strictEqual(v.score, 31.5); assert.strictEqual(v.by, 'editor');
  assert.strictEqual(J(E.engVerdict(null, { slot: 1, cand: 1 })).pass, false, 'a draft the Editor skipped does not pass');
  assert.strictEqual(J(E.engVerdict({ hook: 9, sense: 9, payoff: 9, complete: 9, niche: 9, voice: 9, fresh: 9, same: true, safe: true }, { slot: 1, cand: 1 })).score, 47.5, 'scores are clamped to 1..5');
});

test('engChecks: fit, short (the point needs room), copy5 (skeleton words allowed), and the problems() mapping', () => {
  const donor = { text: 'i\'m not on a diet\ni just stopped eating like i hate myself', bp: { skeleton: ['i\'m not', 'i just'] } };
  const slot = { max: 17, floor: 6, donor };
  assert.deepStrictEqual(J(E.engChecks('i\'m not lazy about dinner\ni just stopped cooking for people who never say thanks', slot).fails), []);
  assert.deepStrictEqual(J(E.engChecks(say(20), slot).fails), ['fit']);
  const sh = E.engChecks('eat eggs', slot); assert.ok(sh.fails.includes('short')); assert.match(sh.reason, /Too short to make its point: 2 words, needs 6\./);
  assert.ok(E.engChecks('i just stopped eating like i hate my body', slot).fails.includes('fresh'), 'five words in a row from the original');
  assert.strictEqual(E.engCopy5('so i\'m not on a big diet', donor.text, ['i\'m not on a']), false, 'skeleton and stop words may repeat');
  assert.deepStrictEqual(J(E.engChecks('the kitchen is closed — and so am i at night', { max: 17, floor: 4 }).fails), [], 'a dash is cleaned to a comma first');
  assert.ok(E.engChecks('dinner at six changed how i sleep and', { max: 17, floor: 4 }).fails.includes('fragment'));
  assert.ok(E.engChecks('dinner at six changed how i sleep', { max: 17, floor: 4 }, { have: ['Dinner at six changed how I sleep!'] }).fails.includes('repeat'));
  assert.ok(E.engChecks('see www.example.com for the plan tonight', { max: 17, floor: 4 }).fails.includes('marks'));
  assert.ok(E.engChecks('text 1 nobody tells you about soup', { max: 17, floor: 4 }).fails.includes('marks'), 'labels map to marks');
  assert.match(E.engChecks(say(20), slot, { ui: 'de' }).reason, /Zu lang: 20 Wörter, dieser Teil fasst 17\./);
});

test('engPick: only passing texts; spares fill holes; diversity swaps in the next pass; alts; kept', () => {
  const slot = (k, o = {}) => Object.assign({ slot: k, target: o.spare ? null : 't' + k, sec: 10, max: o.max || 32, spare: !!o.spare, donor: { id: 'D' + k, who: '@d' + k, views: 1000 * k, pattern: 'reframe' } }, o);
  const slots = [slot(1), slot(2), slot(3, { max: 17 }), slot(4, { spare: true }), slot(5, { spare: true })];
  const c = (s, k, text, pass, score) => ({ slot: s, cand: k, text, point: 'p' + s + k, pass, score, s: {}, checked: true, words: text.split(' ').length });
  const cands = [c(1, 1, 'i stopped buying bread and started baking it', true, 44), c(1, 2, 'nobody warns you about the bakery smell', true, 40),
    c(2, 1, 'i stopped buying cookies for the kids', true, 45), c(2, 2, 'my kids eat vegetables when they cook them', true, 39), c(2, 3, 'failed text here', false, 20),
    c(3, 1, 'a failed one for part three', false, 30), c(3, 2, 'another failed one here', false, 10),
    c(4, 1, 'the scale lies on mondays and tells the truth on fridays', true, 43), c(5, 1, 'a short spare that fits five seconds', true, 41)];
  const r = E.engPick(slots, cands, { kind: 'broll', spares: true });
  const got = J(r.texts);
  assert.strictEqual(got.length, 3); assert.deepStrictEqual(J(r.kept), []);
  assert.strictEqual(got[0].text, 'i stopped buying bread and started baking it');
  assert.strictEqual(got[1].text, 'my kids eat vegetables when they cook them', 'part 2\'s best starts like part 1\'s pick ("i stopped"): its next pass is swapped in');
  assert.strictEqual(got[2].slot, 3); assert.strictEqual(got[2].target, 't3'); assert.ok(got[2].text.split(' ').length <= 17, 'a spare fills the hole only when it fits');
  assert.ok(got.every(t => cands.find(x => x.text === t.text).pass), 'never a failing text');
  assert.deepStrictEqual(Object.keys(got[0]).slice(0, 4), ['slot', 'target', 'text', 'point']);
  assert.ok(got[0].alts.some(a => a.text === 'nobody warns you about the bakery smell'), 'the other pass is an alternative');
  const none = E.engPick(slots, cands.filter(x => x.slot !== 3 && x.slot < 4), { kind: 'broll' });
  assert.deepStrictEqual(J(none.kept), ['t3'], 'nothing good for part 3: it keeps its old text');
  const sp = E.engPick([slot(1), slot(2, { spare: true })], [c(1, 1, 'a b c d', false, 0), c(2, 1, Array(40).fill('w').join(' '), true, 47)], { kind: 'broll', spares: true });
  assert.deepStrictEqual(J(sp.kept), ['t1'], 'a spare longer than the part does not fill it');
});

test('engPick with a paste: every remix keeps the pasted frame, so only the words it added must differ (live self-test, 10 Dec 2026: 6 passing remixes, 1 used); the Editor is told the frame is expected', () => {
  const P = 'nobody tells you the hardest part of changing\nis that the old you still has your phone number';
  const slot = k => ({ slot: k, target: 'p' + k, sec: 10, max: 22, spare: false, donor: { id: 'paste', who: 'you', views: 0, pattern: 'nobody' } });
  const c = (s, text) => ({ slot: s, cand: 1, text, point: 'p', pass: true, score: 40, s: {}, checked: true, words: text.split(/\s+/).length });
  const cands = [c(1, 'nobody tells you the hardest part of walking after dinner\nis that the couch still calls you'), c(2, 'nobody tells you the hardest part of family dinners\nis that everyone has an opinion on your plate'),
    c(3, 'nobody tells you the hardest part of eating out\nis that the bread basket still knows your name')];
  assert.ok(E.engPick([slot(1), slot(2), slot(3)], cands, { kind: 'broll' }).texts.length < 3, 'without the paste they read alike: some would be left out');
  const r = E.engPick([slot(1), slot(2), slot(3)], cands, { kind: 'broll', paste: P });
  assert.strictEqual(r.texts.length, 3); assert.deepStrictEqual(J(r.kept), []);
  assert.strictEqual(E.engPick([slot(1), slot(2)], [c(1, cands[0].text), c(2, cands[0].text)], { kind: 'broll', paste: P }).texts.length, 1, 'the same remix twice is still one');
  const d = E.engNormDna({ niche: 'losing weight with type 2 diabetes', voice: 'blunt' }, 'en');
  const ep = E.engPrompts.editor({ kind: 'broll', lang: 'en', ui: 'en', dna: d, liked: [], ask: '', paste: P, knowledge: [] }, [{ slot: 1, cand: 1, text: cands[0].text, point: 'p', pattern: 'nobody', beats: '', origPoint: '' }]);
  assert.match(ep, /REMIX one pasted viral text on purpose/); assert.match(ep, /not a lack of freshness/);
  assert.doesNotMatch(E.engPrompts.editor({ kind: 'broll', lang: 'en', ui: 'en', dna: d, liked: [], ask: '', paste: '', knowledge: [] }, []), /REMIX one pasted/);
});

test('engThought, engSay and engFrame: a grey line, an English fallback, one SSE frame with one-line data', () => {
  assert.strictEqual(E.engThought('**Planning the punchline**\n\nSlot 1: the last line has to *flip* the diet shame.'), 'Planning the punchline: Slot 1: the last line has to flip the diet shame.');
  assert.ok(E.engThought('x '.repeat(400)).length <= 241);
  assert.strictEqual(E.engSay('check', 'ok', { ok: 7, bad: 3 }), 'Checked: 7 passed, 3 failed'); assert.strictEqual(E.engSay('write', 'run', { n: 10 }), 'Writing 10 drafts');
  assert.strictEqual(E.engSay('kept', 'warn', { parts: [2, 5] }), 'Parts 2, 5 keep their text'); assert.strictEqual(E.engSay('light', 'warn', {}), 'Busy: using the lighter model');
  const f = E.engFrame('draft', { seq: 3, t: 10, text: 'a\nb' }); assert.strictEqual(f, 'event: draft\ndata: {"seq":3,"t":10,"text":"a\\nb"}\n\n'); assert.strictEqual(f.split('\n').length, 4);
});
