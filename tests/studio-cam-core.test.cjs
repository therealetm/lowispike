/* 12 Dec 2026: the Studio camera's pure parts (studio/cam-core.js). The owner's first real take said "No voice in this take" although
   he spoke: a raw microphone is quiet and the older finder used a fixed floor. Pauses, fillers and repeats are three switches. */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const C = require(path.join(__dirname, '..', 'studio', 'cam-core.js'));
const SE = require(path.join(__dirname, '..', 'studio', 'spoken-edit.js'));

const SR = 48000;
/* a take: [seconds, amplitude] stretches of a 180 Hz tone over a hiss */
function take(parts, hiss) {
  const n = Math.round(parts.reduce((a, p) => a + p[0], 0) * SR), d = new Float32Array(n);
  let o = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (const [sec, amp] of parts) { const m = Math.round(sec * SR); for (let i = 0; i < m && o < n; i++, o++) d[o] = amp * Math.sin(2 * Math.PI * 180 * o / SR) + (hiss || 0) * 2 * rnd(); }
  return d;
}
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, (msg || '') + ' ' + a + ' vs ' + b);

test('a quiet raw microphone still has a voice: the line comes from the take, not from a fixed floor', () => {
  /* speech at about -52 dB, the hiss 26 dB lower: the older finder (fixed floor 0.008) found nothing here */
  const d = take([[0.6, 0], [1.4, 0.0035], [0.7, 0], [1.2, 0.004], [0.5, 0]], 0.00012);
  const r = C.rms([d], SR), sp = C.speech(r, d.length / SR);
  assert.strictEqual(sp.kind, 'quiet');
  assert.strictEqual(sp.raw.length, 2);
  near(sp.raw[0].s, 0.6, 0.06, 'first piece starts'); near(sp.raw[0].e, 2.0, 0.06, 'first piece ends');
  near(sp.raw[1].s, 2.7, 0.06); near(sp.raw[1].e, 3.9, 0.06);
  assert.ok(sp.list[0].s < sp.raw[0].s && sp.list[0].e > sp.raw[0].e, 'the pieces sent to the transcriber have air around them');
  assert.ok(sp.gain > 20 && sp.gain <= 300, 'a quiet take is made louder for the transcriber: ' + sp.gain);
  near(sp.level * sp.gain, 0.12, 0.01, 'to about -18 dB');
});

test('a normal take is found the same way, and is not made louder than it should be', () => {
  const d = take([[0.5, 0], [2, 0.2], [0.8, 0], [1, 0.25], [0.4, 0]], 0.001);
  const sp = C.speech(C.rms([d], SR), d.length / SR);
  assert.strictEqual(sp.kind, 'ok');
  assert.strictEqual(sp.raw.length, 2);
  assert.ok(sp.gain >= 0.5 && sp.gain < 1.2, 'gain ' + sp.gain);
});

test('a steady hiss is no voice, and a dead microphone is silent', () => {
  const hiss = take([[4, 0]], 0.002);
  assert.strictEqual(C.speech(C.rms([hiss], SR), 4).kind, 'none');
  assert.strictEqual(C.speech(C.rms([hiss], SR), 4).list.length, 0);
  const dead = new Float32Array(SR * 3);
  assert.strictEqual(C.speech(C.rms([dead], SR), 3).kind, 'silent');
  assert.strictEqual(C.speech(new Float32Array(0), 0).kind, 'silent');
});

test('a short pause inside a sentence does not split it; two channels are mixed', () => {
  const d = take([[0.3, 0], [1, 0.1], [0.15, 0], [1, 0.1], [0.5, 0]], 0.0005);
  const sp = C.speech(C.rms([d, d], SR), d.length / SR);
  assert.strictEqual(sp.raw.length, 1, 'a 0.15 s gap is breathing, not a pause');
  near(sp.raw[0].e - sp.raw[0].s, 2.15, 0.08);
});

test('the WAV for the transcriber: 16 kHz mono, the asked stretch, louder by the gain, never clipped past full scale', () => {
  const d = take([[1, 0.01], [1, 0.3]], 0);
  const raw = Buffer.from(C.wav([d], SR, 0.25, 0.75, 10), 'base64');
  assert.strictEqual(raw.toString('latin1', 0, 4), 'RIFF'); assert.strictEqual(raw.toString('latin1', 8, 12), 'WAVE');
  assert.strictEqual(raw.readUInt32LE(24), 16000); assert.strictEqual(raw.readUInt16LE(22), 1);
  assert.strictEqual(raw.readUInt32LE(40), 8000 * 2, 'half a second');
  let pk = 0; for (let i = 44; i < raw.length; i += 2) pk = Math.max(pk, Math.abs(raw.readInt16LE(i)));
  near(pk / 32767, 0.1, 0.01, 'ten times 0.01');
  const loud = Buffer.from(C.wav([d], SR, 1.1, 1.6, 10), 'base64'); let pk2 = 0; for (let i = 44; i < loud.length; i += 2) pk2 = Math.max(pk2, Math.abs(loud.readInt16LE(i)));
  assert.strictEqual(pk2, 32767, 'clamped at full scale');
});

/* "so äh I think | I think this is good. [1.2 s] It it works." */
const WORDS = [
  {s: 0.50, e: 0.70, t: 'so', g: 0}, {s: 0.75, e: 1.00, t: 'äh', g: 0}, {s: 1.05, e: 1.20, t: 'I', g: 0}, {s: 1.22, e: 1.50, t: 'think', g: 0},
  {s: 1.90, e: 2.00, t: 'I', g: 1}, {s: 2.02, e: 2.30, t: 'think', g: 1}, {s: 2.32, e: 2.50, t: 'this', g: 1}, {s: 2.52, e: 2.65, t: 'is', g: 1}, {s: 2.67, e: 3.00, t: 'good.', g: 1},
  {s: 4.20, e: 4.35, t: 'It', g: 2}, {s: 4.40, e: 4.55, t: 'it', g: 2}, {s: 4.57, e: 4.90, t: 'works.', g: 2}];
const PIECES = [{s: 0.5, e: 1.5}, {s: 1.9, e: 3.0}, {s: 4.2, e: 4.9}];
const AN = SE.analyze(WORDS, PIECES, 5.4, null);

test('pauses, fillers and repeats are three switches', () => {
  const n = C.counts(AN);
  assert.ok(n.fillers >= 1 && n.pauses >= 1 && n.repeats >= 2, JSON.stringify(n));
  const all = C.cuts(AN, {}, null), none = C.cuts(AN, {pauses: false, fillers: false, repeats: false}, null);
  assert.strictEqual(none.length, 0);
  const cutAt = (list, t) => C.isCut(list, t, t);
  assert.ok(cutAt(all, 0.87), 'the äh'); assert.ok(cutAt(all, 3.6), 'the long pause'); assert.ok(cutAt(all, 1.3), 'the first "I think"'); assert.ok(cutAt(all, 4.27), 'the first "It"');
  assert.ok(!cutAt(all, 2.8), '"good." stays'); assert.ok(!cutAt(all, 4.7), '"works." stays');
  const noP = C.cuts(AN, {pauses: false}, null);
  assert.ok(!cutAt(noP, 3.6), 'pauses kept when the switch is off'); assert.ok(cutAt(noP, 0.87), 'fillers still cut');
  const noF = C.cuts(AN, {fillers: false, repeats: false}, null);
  assert.ok(!cutAt(noF, 0.87) && !cutAt(noF, 4.27) && cutAt(noF, 3.6), 'only the pauses');
  const onlyR = C.cuts(AN, {fillers: false, pauses: false}, null);
  assert.ok(cutAt(onlyR, 4.27) && cutAt(onlyR, 1.3) && !cutAt(onlyR, 3.6));
});

test('what the creator tapped always wins over the switches', () => {
  let man = {cut: [], keep: []};
  const w = WORDS[1];                                              /* the äh: keep it */
  man = C.toggle(man, w.s, w.e, true);
  assert.ok(!C.isCut(C.cuts(AN, {}, man), w.s, w.e), 'kept by hand');
  man = C.toggle(man, w.s, w.e, false);                            /* cut it again */
  assert.ok(C.isCut(C.cuts(AN, {}, man), w.s, w.e));
  const g = WORDS[8];                                              /* "good.": cut by hand even with every switch off */
  man = C.toggle({cut: [], keep: []}, g.s, g.e, false);
  const l = C.cuts(AN, {pauses: false, fillers: false, repeats: false}, man);
  assert.ok(C.isCut(l, g.s, g.e)); assert.strictEqual(l.length, 1);
  man = C.toggle(man, g.s, g.e, true);
  assert.strictEqual(C.cuts(AN, {pauses: false, fillers: false, repeats: false}, man).length, 0);
});

test('what stays: the kept stretches in order, never empty', () => {
  const r = C.ranges([[1, 2], [3, 3.5]], 5);
  assert.deepStrictEqual(r, [{s: 0, e: 1}, {s: 2, e: 3}, {s: 3.5, e: 5}]);
  assert.deepStrictEqual(C.ranges([], 4), [{s: 0, e: 4}]);
  assert.deepStrictEqual(C.ranges([[0, 4]], 4), [{s: 0, e: 4}], 'cutting everything keeps everything');
  assert.deepStrictEqual(C.subtract([[0, 10]], [[2, 3], [5, 6]]), [[0, 2], [3, 5], [6, 10]]);
  assert.deepStrictEqual(C.merge([[1, 2], [2.01, 3], [5, 5.01]]), [[1, 3]]);
});

test('the transcript marks: which words are fillers or repeats, and where the long pauses sit', () => {
  const mk = C.marks(AN, WORDS);
  assert.strictEqual(mk.kind[1], 'fillers');
  assert.strictEqual(mk.kind[9], 'repeats', 'the doubled "It"');
  assert.strictEqual(mk.kind[2], 'repeats', 'the take that was said again'); assert.strictEqual(mk.kind[8], undefined);
  const p = mk.pauses.filter((x) => x.len > 1)[0];
  assert.ok(p, 'the 1.2 s pause'); assert.strictEqual(p.at, 9, 'it stands before "It"'); near(p.len, 1.2, 0.01);
  assert.ok(p.e - p.s < p.len, 'a little air stays on both sides');
  assert.deepStrictEqual(C.marks(null, WORDS), {kind: {}, pauses: []});
});

test('the camera: the whole 4:3 picture, the bigger one only where the phone has it', () => {
  const a = C.ask('user', 'hd'), b = C.ask('environment', 'max');
  assert.deepStrictEqual([a.width.ideal, a.height.ideal, a.facingMode], [1920, 1440, 'user']);
  assert.deepStrictEqual([b.width.ideal, b.height.ideal, b.facingMode], [2560, 1920, 'environment']);
  assert.strictEqual(a.frameRate.max, 30);
  assert.strictEqual(C.canMax({width: {max: 4032}, height: {max: 3024}}), true);
  assert.strictEqual(C.canMax({width: {max: 3024}, height: {max: 4032}}), true, 'reported the upright way');
  assert.strictEqual(C.canMax({width: {max: 1920}, height: {max: 1440}}), false);
  assert.strictEqual(C.canMax({width: {max: 3840}, height: {max: 2160}}), true);
  assert.strictEqual(C.canMax({width: {max: 2560}, height: {max: 1440}}), false, 'wide but not tall enough');
  assert.strictEqual(C.canMax(null), false); assert.strictEqual(C.canMax({}), false);
  assert.strictEqual(C.tierName(1440, 1920), 'HD'); assert.strictEqual(C.tierName(1920, 2560), 'HD+'); assert.strictEqual(C.tierName(1080, 1920), 'HD'); assert.strictEqual(C.tierName(720, 1280), 'SD');
});

test('the recorder bitrate follows the picture, within what a phone can hold for three minutes', () => {
  assert.strictEqual(C.recBits(1440, 1920), 16e6);
  assert.strictEqual(C.recBits(1920, 2560), 20e6);
  assert.ok(C.recBits(1080, 1920) > 12e6 && C.recBits(1080, 1920) < 14e6);
  assert.strictEqual(C.recBits(480, 640), 8e6);
  assert.ok(C.recBits(1920, 2560) * 180 / 8 < 480e6, 'three minutes stay under 480 MB');
  assert.strictEqual(C.smooth(36, 1200), true); assert.strictEqual(C.smooth(20, 1200), false); assert.strictEqual(C.smooth(10, 0), false);
});

test('the wide picture moves up and down inside the picture and stops at its edges', () => {
  const camH = 1920, bandH = 810;
  near(C.pan(0.5, 192, camH, bandH), 0.6, 1e-9);
  near(C.pan(0.5, -5000, camH, bandH), bandH / 2 / camH, 1e-9, 'stops at the top');
  near(C.pan(0.5, 5000, camH, bandH), 1 - bandH / 2 / camH, 1e-9, 'stops at the bottom');
  assert.strictEqual(C.pan(0.3, 100, 1080, 1080), 0.5, 'a wide picture has nothing to move');
  near(C.pan(null, 0, camH, bandH), 0.5, 1e-9);
});
