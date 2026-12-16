/* 14 Dec 2026, LS-CAM-LONG (TICKETS.md): the camera's TikTok and YouTube videos are made from the take with WebCodecs
   (studio/spoken.js bakeDec). The whole take used to be read into memory (blob.arrayBuffer() into mp4box, every sample's bytes copied
   out) and each video was built in memory (mp4-muxer ArrayBufferTarget, fastStart 'in-memory'): a take of ten minutes or more is
   several hundred MB and may run an iPhone out of memory; the page reloads and the take is lost. Now the take is read in pieces and
   each video is written in pieces, so the memory the page needs does not grow with the length of the take.
   These tests run the real demux / reader / writer / join code from spoken.js on MP4 files built here (fragmented like a phone's
   recorder, index at the end like an iPhone video, index first), with the vendored mp4box and mp4-muxer. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SP = fs.readFileSync(path.join(ROOT, 'studio', 'spoken.js'), 'utf8');
const HTML = fs.readFileSync(path.join(ROOT, 'studio', 'index.html'), 'utf8');

vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'vendor', 'mp4box-0.5.3.min.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'vendor', 'mp4-muxer-5.1.3.js'), 'utf8'));
const M = globalThis.Mp4Muxer;

function between(a, b) { const i = SP.indexOf(a), j = SP.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a + ' … ' + b); return SP.slice(i, j); }
function fnOf(name) {
  const i = SP.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name);
  let d = 0, j = SP.indexOf('{', i);
  for (; j < SP.length; j++) { if (SP[j] === '{') d++; else if (SP[j] === '}' && --d === 0) break; }
  return SP.slice(i, j + 1);
}
/* the functions as spoken.js has them, with the libraries already there (loadBox / loadMux resolve at once) */
function load(box) {
  const W = { MP4Box: box || globalThis.MP4Box, Mp4Muxer: M, DataStream: globalThis.DataStream };
  const src = between('var muxP = null;', '/* the recording\'s sound as numbers') + between('var boxP = null;', 'var BLUR = null;') + fnOf('joinParts');
  return new Function('W', 'D', src + '\nreturn {demux: demux, rdr: rdr, eachS: eachS, sink: sink, joinParts: joinParts, PIECE: PIECE, WIN: WIN};')(W, {});
}
/* a blob that counts what is read from it */
function counted(blob) {
  const log = { reads: [], max: 0, total: 0 };
  const b = { size: blob.size, type: blob.type, log, slice(a, e) { const s = blob.slice(a, e); log.reads.push([a, e]); log.max = Math.max(log.max, s.size); log.total += s.size; return s; } };
  return b;
}
function pat(seed, n) { const u = new Uint8Array(n); for (let k = 0; k < n; k++) u[k] = (seed * 131 + k * 7 + (k >> 8)) & 255; return u; }
const AVCC = new Uint8Array([1, 0x64, 0, 0x32, 0xff, 0xe1, 0, 4, 0x67, 0x64, 0, 0x32, 1, 0, 2, 0x68, 0xee]);
const ASC = new Uint8Array([0x11, 0x88]);   /* AAC LC, 48 kHz, mono */
/* a take: 30 pictures a second (a key picture every second) and AAC sound, fastStart as asked ('fragmented' = a phone's recorder,
   false = index at the end like an iPhone video, 'in-memory' = index first) */
function take(fast, nV, seed) {
  const tgt = new M.ArrayBufferTarget();
  const mux = new M.Muxer({ target: tgt, video: { codec: 'avc', width: 1440, height: 1920 }, audio: { codec: 'aac', numberOfChannels: 1, sampleRate: 48000 }, fastStart: fast, firstTimestampBehavior: 'offset' });
  const vids = [], auds = []; let ai = 0;
  for (let i = 0; i < nV; i++) {
    const t = i * 1e6 / 30;
    for (; ai * 1024e6 / 48000 <= t; ai++) { const d = pat(seed * 7 + 100000 + ai, 300 + (ai % 5)); auds.push(d); mux.addAudioChunkRaw(d, 'key', Math.round(ai * 1024e6 / 48000), Math.round(1024e6 / 48000), ai === 0 ? { decoderConfig: { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 1, description: ASC } } : undefined); }
    const d = pat(seed * 7 + i, i % 30 === 0 ? 90000 : 30000 + (i % 7) * 100); vids.push(d);
    mux.addVideoChunkRaw(d, i % 30 === 0 ? 'key' : 'delta', Math.round(t), Math.round(1e6 / 30), i === 0 ? { decoderConfig: { codec: 'avc1.640032', codedWidth: 1440, codedHeight: 1920, description: AVCC } } : undefined);
  }
  mux.finalize();
  return { blob: new Blob([tgt.buffer], { type: 'video/mp4' }), vids, auds };
}
function boxes(u8) { const out = []; const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let o = 0; while (o + 8 <= u8.length) { let s = dv.getUint32(o); const t = String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]); if (s === 1) s = Number(dv.getBigUint64(o + 8)); if (s < 8) break; out.push([t, o, s]); o += s; } return out; }
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
/* every sample's bytes, read the way the maker reads them */
async function bytesOf(F, blob, list) { const out = []; await F.eachS(blob, list, (sm) => { out.push(Uint8Array.from(sm.data)); }); return out; }

test('the source: read in pieces, no whole-take read, written in pieces, queues bounded', () => {
  const dm = fnOf('demux');
  assert.doesNotMatch(dm, /blob\.arrayBuffer\(\)/, 'never the whole take at once');
  assert.match(dm, /blob\.slice\(p0, end\)\.arrayBuffer\(\)/);
  assert.match(dm, /f\.discardMdatData = true;/, 'mp4box keeps no sample bytes');
  assert.match(dm, /ab\.fileStart = p0; nx = f\.appendBuffer\(ab\);/, 'each piece given with its place in the file');
  assert.doesNotMatch(dm, /setExtractionOptions|f\.start\(\)/, 'no sample bytes copied out');
  assert.match(dm, /if \(f\.moov && !f\.moov\.mvex && ready\) return fin\(\);/, 'an index up front: nothing more to read');
  assert.match(SP, /var PIECE = 4 << 20, WIN = 4 << 20, GAP = 64 << 10;/);
  assert.doesNotMatch(SP, /ArrayBufferTarget/, 'no video is built in memory any more');
  assert.doesNotMatch(SP, /fastStart: 'in-memory'/);
  const dec = fnOf('bakeDec');
  assert.match(dec, /out = sink\('video\/mp4'\), mo = \{target: out\.target, video: \{codec: 'avc', width: OWx, height: OHx\}, fastStart: false, firstTimestampBehavior: 'cross-track-offset'\};/);
  assert.match(dec, /if \(!vr\.has\(sm\)\) return vr\.load\(vs, j\)\.then\(step, fail\);/, 'the pictures\' bytes come a piece at a time');
  assert.match(dec, /dec\.decodeQueueSize > 8 \|\| enc\.encodeQueueSize > 8/, 'at most 8 pictures wait in the decoder and in the encoder');
  assert.match(dec, /aP\.then\(function \(\) \{ run\(0\); \}, fail\);/, 'all the sound first, as before (the same file layout and times)');
  assert.match(dec, /res\(out\.blob\(\)\);/);
  const wc = fnOf('bakeWC');
  assert.match(wc, /fastStart: false, firstTimestampBehavior: 'offset'/);
  assert.match(wc, /if \(aenc\.encodeQueueSize > 32\) return setTimeout\(pump, 5\);/, 'the fallback feeds its sound in steps');
  assert.match(SP, /var BIG = 3\.6e8;\n  function bakeOld\(R, rs, onP, bg, txt\) \{\n    if \(R\.blob && R\.blob\.size > BIG\) return Promise\.reject\(new Error\('big'\)\);/, 'the way that reads the whole take never runs on a very big one');
  assert.match(HTML, /spoken\.js\?v=3[1-9]/, 'the changed file is asked for again');   /* 16 Dec 2026 (space-delete): v31 */
});

test('the writer: pieces in order, the muxer\'s write back near the start patched in, a gap filled', async () => {
  const F = load(), s = F.sink('video/mp4'), put = s.target.options.onData;
  assert.equal(put.length, 2, 'mp4-muxer needs the position');
  put(new Uint8Array([1, 2, 3]), 0); put(new Uint8Array([4, 5]), 3); put(new Uint8Array(F.WIN), 5); put(new Uint8Array([6]), 5 + F.WIN);
  put(new Uint8Array([9]), 1);
  let b = s.blob(); assert.equal(b.type, 'video/mp4'); let u = new Uint8Array(await b.arrayBuffer());
  assert.equal(u.length, 6 + F.WIN); assert.deepEqual([...u.subarray(0, 5)], [1, 9, 3, 4, 5]); assert.equal(u[5 + F.WIN], 6);
  const s2 = F.sink('video/mp4'), p2 = s2.target.options.onData;
  p2(new Uint8Array([1, 2]), 0); p2(new Uint8Array([7, 7, 7]), 1); p2(new Uint8Array([8]), 6);
  u = new Uint8Array(await s2.blob().arrayBuffer());
  assert.deepEqual([...u], [1, 7, 7, 7, 0, 0, 8], 'over the end, then past it with zeros between');
});

for (const [name, fast] of [['a phone recorder\'s take (fragmented)', 'fragmented'], ['an iPhone video (index at the end)', false], ['a file with its index first', 'in-memory']]) {
  test('demux in pieces: ' + name + ': every sample found, its bytes exact, never more than one piece read at a time', async () => {
    const F = load(), t = take(fast, 360, fast === false ? 2 : fast ? 1 : 3), cb = counted(t.blob);
    assert.ok(t.blob.size > 2.5 * F.PIECE, 'the test take is several pieces long');
    const d = await F.demux(cb);
    assert.ok(d.vt && d.at, 'both tracks');
    assert.equal(d.vt.codec, 'avc1.640032'); assert.equal(d.at.audio.sample_rate, 48000);
    assert.equal(d.vs.length, 360); assert.equal(d.as.length, t.auds.length);
    assert.ok(d.vs.every((sm) => !sm.data), 'no sample bytes kept by the demuxer');
    assert.ok(d.vs.every((sm, i) => sm.is_sync === (i % 30 === 0)), 'key pictures');
    assert.ok(d.vs.every((sm, i) => i === 0 || sm.dts > d.vs[i - 1].dts), 'in order');
    assert.ok(cb.log.max <= F.PIECE, 'one piece at a time: ' + cb.log.max);
    if (fast === 'fragmented') assert.ok(cb.log.reads.length >= 3, 'read through in pieces');
    if (fast === false) assert.ok(cb.log.total < t.blob.size / 2, 'the index at the end: the picture data is jumped over (' + cb.log.total + ' of ' + t.blob.size + ')');
    if (fast === 'in-memory') assert.equal(cb.log.reads.length, 1, 'the index first: one piece is enough');
    const rb = counted(t.blob), vb = await bytesOf(F, rb, d.vs), ab = await bytesOf(F, rb, d.as);
    assert.ok(vb.every((u, i) => same(u, t.vids[i])), 'every picture\'s bytes');
    assert.ok(ab.every((u, i) => same(u, t.auds[i])), 'every sound sample\'s bytes');
    assert.ok(rb.log.max <= F.WIN + 100000, 'the reader holds one piece of a few MB: ' + rb.log.max);
    assert.ok(d.vs.every((sm) => sm.data === null), 'let go after use');
  });
}

test('the sound alone is read sample run by sample run, not through the pictures between them', async () => {
  const F = load(), t = take('fragmented', 360, 4), d = await F.demux(t.blob), cb = counted(t.blob);
  await bytesOf(F, cb, d.as);
  assert.ok(cb.log.total < t.blob.size / 10, 'only the sound runs: ' + cb.log.total + ' of ' + t.blob.size);
});

test('a recording cut short: only the samples whose bytes are in the file', async () => {
  const F = load(), t = take('fragmented', 120, 5), cut = t.blob.slice(0, t.blob.size - 20000, 'video/mp4');
  const d = await F.demux(cut);
  assert.ok(d.vs.length < 120 && d.vs.length > 60, String(d.vs.length));
  assert.ok(d.vs.every((sm) => sm.offset + sm.size <= cut.size));
  const vb = await bytesOf(F, cut, d.vs); assert.ok(vb.every((u, i) => same(u, t.vids[i])));
});

test('not an MP4: refused as before (the other way takes it)', async () => {
  const F = load();
  await assert.rejects(F.demux(new Blob([new Uint8Array(5000).fill(7)])), /demux/);
});

test('parts joined: read and written in pieces, a valid file (index at the end), every byte and time kept', async () => {
  const F = load(), a = take('fragmented', 90, 6), b = take('fragmented', 60, 7);
  const out = await F.joinParts([a.blob, b.blob]);
  assert.equal(out.type, 'video/mp4');
  const u = new Uint8Array(await out.arrayBuffer()), bx = boxes(u);
  assert.deepEqual(bx.map((x) => x[0]), ['ftyp', 'mdat', 'moov'], 'the index at the end, as a phone camera writes it');
  assert.equal(bx[2][1] + bx[2][2], u.length, 'the boxes cover the file exactly (the picture data\'s size was written back)');
  const d = await F.demux(out);
  assert.equal(d.vs.length, 150); assert.equal(d.as.length, a.auds.length + b.auds.length);
  const vb = await bytesOf(F, out, d.vs); assert.ok(vb.every((x, i) => same(x, i < 90 ? a.vids[i] : b.vids[i - 90])), 'every picture copied');
  const ab = await bytesOf(F, out, d.as); assert.ok(ab.every((x, i) => same(x, i < a.auds.length ? a.auds[i] : b.auds[i - a.auds.length])), 'every sound sample copied');
  assert.ok(Math.abs(d.vs[90].dts / d.vt.timescale - 3) < 0.05, 'the second part starts where the first ended: ' + d.vs[90].dts / d.vt.timescale);
});

test('a long take: the demuxer\'s and reader\'s memory do not grow with the length (only the sample list does)', async () => {
  /* what mp4box holds each time a new piece comes */
  let most = 0, n = 0; const box = { createFile() { const f = globalThis.MP4Box.createFile(), ap = f.appendBuffer.bind(f); f.appendBuffer = (ab, last) => { n++; most = Math.max(most, f.stream.buffers.reduce((s, x) => s + x.byteLength, 0)); return ap(ab, last); }; return f; } };
  const F = load(box), t = take('fragmented', 1800, 8), cb = counted(t.blob);   /* one minute, about 55 MB */
  const d = await F.demux(cb);
  assert.equal(d.vs.length, 1800);
  assert.ok(n >= 10, 'many pieces: ' + n);
  assert.ok(most <= 2 * F.PIECE, 'mp4box holds at most a couple of pieces while it reads: ' + most);
  assert.ok(cb.log.max <= F.PIECE);
  let held = 0; const rb = counted(t.blob);
  await F.eachS(rb, d.vs, (sm, i) => { if (i % 300 === 0) held = Math.max(held, d.vs.filter((x) => x.data).length); });
  assert.equal(held, 1, 'one sample\'s bytes at a time');
  assert.ok(rb.log.max <= F.WIN + 100000);
});
