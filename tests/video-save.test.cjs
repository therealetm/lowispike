// 11 Dec 2026: Studio · save the video from a link (studio/video-save.js, studio/mp4-mux-core.js, supabase/functions/dl).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const M = require('../studio/mp4-mux-core.js');

function box(type, ...parts) { const len = 8 + parts.reduce((a, p) => a + p.length, 0), o = Buffer.alloc(len); o.writeUInt32BE(len, 0); o.write(type, 4, 'latin1'); let at = 8; for (const p of parts) { Buffer.from(p).copy(o, at); at += p.length; } return o; }
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
/* a tiny fragmented MP4 with one track: n samples of `size` bytes each filled with `fill` */
function frag(kind, ts, n, size, fill) {
  const tkhd = box('tkhd', u32(0, 0, 0, 7, 0, 0), Buffer.alloc(60)), mdhd = box('mdhd', u32(0, 0, 0, ts, 0, 0));
  const hdlr = box('hdlr', u32(0, 0), Buffer.from(kind), Buffer.alloc(13)), stsd = box('stsd', u32(0, 1), box(kind === 'vide' ? 'avc1' : 'mp4a', Buffer.alloc(8)));
  const moov = box('moov', box('mvhd', Buffer.alloc(100)), box('trak', tkhd, box('mdia', mdhd, hdlr, box('minf', box('stbl', stsd)))), box('mvex', box('trex', u32(0, 7, 1, 0, 0, 0))));
  const trun = (off) => box('trun', u32(0x000301, n, off), u32(...Array.from({length: n}, () => [1000, size]).flat()));
  const mk = (off) => box('moof', box('mfhd', u32(0, 1)), box('traf', box('tfhd', u32(0x020000, 7)), trun(off)));
  const moof = mk(mk(0).length + 8), mdat = box('mdat', Buffer.alloc(n * size, fill));
  return new Uint8Array(Buffer.concat([box('ftyp', Buffer.from('isom')), moov, moof, mdat])).buffer;
}

test('mux joins picture and sound into one plain MP4 with every sample', () => {
  const v = frag('vide', 30000, 5, 100, 0xaa), a = frag('soun', 44100, 4, 50, 0xbb), o = Buffer.from(M.mux(v, a));
  assert.strictEqual(o.toString('latin1', 4, 8), 'ftyp');
  assert.ok(o.indexOf('moof') < 0 && o.indexOf('mdat') > 0 && o.indexOf('stco') > 0 && o.indexOf('stsz') > 0);
  const md = o.indexOf('mdat') + 4; assert.strictEqual(o.length - md, 500 + 200);
  assert.ok(o.subarray(md, md + 500).every((x) => x === 0xaa) && o.subarray(md + 500).every((x) => x === 0xbb));
});

test('dl function: owner only, three sites, TikTok asked without compression', () => {
  const f = R('supabase/functions/dl/index.ts');
  assert.match(f, /rpc\/is_app_owner/); assert.match(f, /owner_only/);
  assert.match(f, /youtubei\/v1\/player/); assert.match(f, /__UNIVERSAL_DATA_FOR_REHYDRATION__/); assert.match(f, /PolarisLoggedOutDesktopWWWPostRootContentQuery/);
  assert.match(f, /"Accept-Encoding": "identity"/);
  assert.match(R('supabase/tx-functions.txt'), /^dl$/m);
});

test('Studio: the save box sits under the link box and loads after video-words', () => {
  const h = R('studio/index.html'), w = R('studio/video-words.js'), s = R('studio/video-save.js');
  assert.ok(h.indexOf('video-save.js') > h.indexOf('video-words.js'));
  assert.strictEqual((w.match(/W\.StudioSave \? W\.StudioSave\.html\(\) : ''/g) || []).length, 2);
  assert.match(s, /functions\/v1\/dl/); assert.match(s, /navigator\.share\(\{files/);
});
