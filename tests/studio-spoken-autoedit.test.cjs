/* 1 Dec 2026 (Emmanuel: "it should already mark all the filler words and all the pauses ... an auto edit button ... If I repeat a section
   but said it badly, it detects that and picks the one where I said it better ... But you can also manually click on words and remove them"):
   the auto-edit brain (studio/spoken-edit.js) and the cut / undo bookkeeping of the Spoken edit screen. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const E = require('../studio/spoken-edit.js');
const SP = fs.readFileSync(path.join(__dirname, '../studio/spoken.js'), 'utf8');
const IDX = fs.readFileSync(path.join(__dirname, '../studio/index.html'), 'utf8');

/* phrases -> words with times: [text, pause before, filler-flag] ; 0.3 s a word, 0.02 s between words */
function W(ph) { let t = 0; const out = []; ph.forEach((p, g) => { t += p[1] || 0; p[0].split(' ').forEach(w => { out.push({s: t, e: t + 0.3, t: w, f: !!p[2], g}); t += 0.32; }); }); return out; }
function kept(ph) { const w = W(ph), a = E.analyze(w); return w.filter((x, i) => !a.fil[i] && !a.stu[i] && !a.retake[i]).map(x => x.t).join(' '); }

test('filler words: German and English hard fillers always, soft ones only when they stand alone', () => {
  assert.strictEqual(kept([['Das ist äh wirklich ähm wichtig']]), 'Das ist wirklich wichtig');
  assert.strictEqual(kept([['So uh I think um it works']]), 'I think it works');
  assert.strictEqual(kept([['I like uh pizza']]), 'I like pizza');                              /* a real "like" stays */
  assert.strictEqual(kept([['Das ist also der beste Weg']]), 'Das ist also der beste Weg');       /* a real "also" stays */
  assert.strictEqual(kept([['Ich esse'], ['also', 0.4], ['weniger Zucker', 0.4]]), 'Ich esse weniger Zucker');
  assert.strictEqual(kept([['you know what I mean'], ['like', 0.4], ['it works', 0.4]]), 'you know what I mean it works');
  assert.strictEqual(kept([['it works'], ['you know', 0.4, true]]), 'it works');               /* marked filler by the transcriber */
  assert.strictEqual(kept([['Also äh das ist so']]), 'das ist so');                              /* soft filler next to a hard one, at the start */
});

test('stutters: a doubled word or a broken word goes, a real double stays', () => {
  assert.strictEqual(kept([['ich ich glaube das']]), 'ich glaube das');
  assert.strictEqual(kept([['Der Blutz- Blutzucker steigt']]), 'Der Blutzucker steigt');
  assert.strictEqual(kept([['das ist sehr sehr wichtig']]), 'das ist sehr sehr wichtig');
});

test('pauses: long silences are shortened to a natural gap, never cut to zero', () => {
  const p = E.pauses([{s: 0.5, e: 2}, {s: 3, e: 4}, {s: 4.2, e: 6}], 8);
  assert.strictEqual(p.length, 3);                                    /* the start, the 1 s pause, the end; not the 0.2 s breath */
  const mid = p.find(x => x.s === 2);
  assert.ok(Math.abs(mid.cut[0] - (2 + E.GAP)) < 1e-9 && Math.abs(mid.cut[1] - (3 - E.GAP)) < 1e-9);
  assert.ok(p[0].cut[1] < 0.5 && p[2].cut[0] > 6);                   /* a little air stays before the first and after the last word */
  assert.strictEqual(E.pauses([{s: 0, e: 2}, {s: 2.3, e: 4}], 4).length, 0);
});

test('repeated takes: a broken start goes, the complete take stays', () => {
  assert.strictEqual(kept([['Das Problem ist dass die'], ['Das Problem ist dass Leute einfach nicht wissen was sie essen', 0.6]]), 'Das Problem ist dass Leute einfach nicht wissen was sie essen');
  assert.strictEqual(kept([['Mein größter Fehler war'], ['Mein größter Fehler war Zucker zu essen', 0.7]]), 'Mein größter Fehler war Zucker zu essen');
  assert.strictEqual(kept([['Ich hab ich hab gesagt das geht']]), 'ich hab gesagt das geht');
});

test('repeated takes: when both are complete, the cleaner take stays', () => {
  const a = W([['Heute zeige ich euch äh ähm drei Tipps'], ['Heute zeige ich euch drei Tipps', 0.8]]), A = E.analyze(a);
  assert.strictEqual(A.takes.length, 1); assert.ok(A.retake[0] && !A.retake[8]);         /* first (rough) take goes */
  const b = W([['Heute zeige ich euch drei Tipps'], ['Heute zeige ich euch äh drei ähm Tipps', 0.8]]), B = E.analyze(b);
  assert.strictEqual(B.takes.length, 1); assert.strictEqual(B.takes[0].why, 'worse');
  assert.ok(!B.retake[0] && B.retake[6] && B.retake[13]);                                   /* second (rough) take goes, fillers with it */
});

test('different sentences that start alike are not retakes', () => {
  assert.strictEqual(kept([['Eat less sugar.'], ['Eat less bread.', 0.5], ['That is it.', 0.5]]), 'Eat less sugar. Eat less bread. That is it.');
  assert.strictEqual(kept([['Ich liebe Eier'], ['und ich liebe Fleisch', 0.5]]), 'Ich liebe Eier und ich liebe Fleisch');
});

test('auto-edit cuts are merged, sorted and inside the video', () => {
  const w = W([['Heute äh zeige'], ['Heute zeige ich euch drei Tipps', 1.2]]);
  const an = E.analyze(w, [{s: 0, e: 1}, {s: 2.2, e: 4.2}], 4.6), c = E.autoCuts(an);
  assert.ok(c.length >= 1);
  for (let i = 0; i < c.length; i++) { assert.ok(c[i][0] >= 0 && c[i][1] <= 4.6 && c[i][1] > c[i][0]); if (i) assert.ok(c[i][0] > c[i - 1][1]); }
  assert.ok(c.some(x => x[0] <= w[0].s + 0.01 && x[1] >= w[2].e - 0.01));                  /* the false start is gone */
  assert.ok(!c.some(x => x[0] < w[4].e && x[1] > w[4].s + 0.05));                           /* the kept take is untouched */
});

test('a cut edge snaps to the quietest moment close by', () => {
  const rms = new Float32Array(100).fill(0.5); rms[52] = 0.01;
  assert.ok(Math.abs(E.snap(1.0, rms, 0.02, 0.1) - 1.04) < 1e-9);
  assert.strictEqual(E.snap(1.0, null), 1.0);
});

/* the edit screen's own cut bookkeeping, taken out of spoken.js and run on a fake state */
function book() {
  const pick = name => { const m = SP.match(new RegExp('  function ' + name + '\\([^]*?\\n  \\}\\n|  function ' + name + '\\([^\\n]*\\n')); assert.ok(m, name); return m[0]; };
  const src = ['addCut', 'addCuts', 'covered', 'ranges', 'total', 'srcT', 'outT'].map(pick).join('\n');
  return new Function('ED', src + '; return {addCut, addCuts, ranges, total, srcT, outT, undo: function () { ED.cuts = ED.hist.pop(); }};');
}
test('cuts and undo: many cuts are one step, undo restores exactly, the timeline maps both ways', () => {
  const ED = {cuts: [], hist: [], dur: 10, J: 1}, B = book()(ED);
  assert.strictEqual(B.addCuts([[1, 2], [1.5, 3], [6, 7], [9.99, 9.995]]), 3);
  assert.deepStrictEqual(ED.cuts, [[1, 3], [6, 7]]); assert.strictEqual(ED.hist.length, 1); assert.strictEqual(ED.J, null);
  assert.ok(Math.abs(B.total() - 7) < 1e-9);
  assert.strictEqual(B.addCuts([[1.2, 2.5]]), 0); assert.strictEqual(ED.hist.length, 1);      /* already cut: no empty undo step */
  assert.ok(B.addCut(8, 8.5)); assert.strictEqual(ED.hist.length, 2);
  for (const o of [0, 0.5, 1, 2.5, 4, 5.9, 6.5]) assert.ok(Math.abs(B.outT(B.srcT(o)) - o) < 1e-9);
  assert.strictEqual(B.srcT(1), 1); assert.strictEqual(B.srcT(1.01).toFixed(2), '3.01');
  B.undo(); assert.deepStrictEqual(ED.cuts, [[1, 3], [6, 7]]);
  B.undo(); assert.deepStrictEqual(ED.cuts, []); assert.ok(Math.abs(B.total() - 10) < 1e-9);
  assert.deepStrictEqual(B.ranges(), [{s: 0, e: 10}]);
});

test('the edit screen: bigger word panel, auto-edit and the two one-tap buttons, recording and export untouched', () => {
  assert.match(IDX, /<script src="spoken-edit\.js\?v=\d+"><\/script>\s*<script src="spoken\.js\?v=\d+"><\/script>/);
  assert.match(SP, /data-sp="edbig"/); assert.match(SP, /data-sp="edauto"/); assert.match(SP, /data-sp="edfil"/); assert.match(SP, /data-sp="edpau"/);
  assert.match(SP, /\^ed\(cut\|undo\|word\|gap\|del\|big\|auto\|fil\|pau\)\$/);
  assert.match(SP, /\.sp-ed\.big \.sp-edvw\{height:/);                 /* the video gets smaller, it does not disappear */
  assert.match(SP, /if \(!ED\.big\) ED\.big = true;/);                   /* tapping the words opens the big view */
  assert.match(SP, /ED\.words = wordsOf\(segs\); edAnalyze\(\);/);
  for (const k of ['auto', 'fillersN', 'pausesN', 'autoDone', 'autoNone', 'filDone', 'pauDone', 'bigger', 'smaller']) assert.match(SP, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"));
  assert.doesNotMatch(SP, /action: 'autoedit'/);                        /* auto-edit runs on the phone: no extra AI call */
});
