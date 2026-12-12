/* LOWiSPIKE Studio · mp4 mux (11 Dec 2026, Emmanuel: "I need there to be able to download YouTube videos and Instagram videos and
   TikTok videos, by simply sending in a link"). YouTube only hands out the picture and the sound as two separate files (fragmented MP4,
   the way its own apps stream). This joins one picture file and one sound file into one normal MP4 that the iPhone saves to Photos:
   it reads the samples from each file's moof/trun boxes, keeps each file's own codec box (stsd) untouched, writes a fresh sample table
   and puts all bytes in one mdat. No re-encoding, so it is fast and the quality stays exactly as YouTube sent it.
   Written for LOWiSPIKE (no outside code); the box layouts follow ISO/IEC 14496-12. Browser: window.Mp4Mux; tests: require(). */
(function (root) {
  'use strict';
  function u32(b, o) { return ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]; }
  function u64(b, o) { return u32(b, o) * 4294967296 + u32(b, o + 4); }
  function i32(b, o) { return (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]; }
  function str(b, o) { return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]); }
  function boxes(b, s, e) {
    var out = [], o = s;
    while (o + 8 <= e) {
      var size = u32(b, o), type = str(b, o + 4), hdr = 8;
      if (size === 1) { size = u64(b, o + 8); hdr = 16; } else if (size === 0) size = e - o;
      if (size < hdr || o + size > e) break;
      out.push({type: type, start: o, end: o + size, body: o + hdr}); o += size;
    }
    return out;
  }
  function find(b, list, type) { for (var i = 0; i < list.length; i++) if (list[i].type === type) return list[i]; return null; }
  function kids(b, box) { return boxes(b, box.body, box.end); }
  function path(b, box, types) { var cur = box; for (var i = 0; i < types.length && cur; i++) cur = find(b, kids(b, cur), types[i]); return cur; }

  /* one fragmented MP4 with one track -> its trak box, timescale and every sample */
  function read(buf) {
    var b = new Uint8Array(buf), top = boxes(b, 0, b.length), moov = find(b, top, 'moov');
    if (!moov) throw new Error('no moov');
    var mk = kids(b, moov), trak = find(b, mk, 'trak'), mvhd = find(b, mk, 'mvhd');
    if (!trak) throw new Error('no trak');
    var tkhd = find(b, kids(b, trak), 'tkhd'), tid = u32(b, tkhd.body + (b[tkhd.body] === 1 ? 20 : 12));
    var mdhd = path(b, trak, ['mdia', 'mdhd']), ts = u32(b, mdhd.body + (b[mdhd.body] === 1 ? 20 : 12));
    var hdlr = path(b, trak, ['mdia', 'hdlr']), kind = str(b, hdlr.body + 8);
    var trex = {dur: 0, size: 0, flags: 0}, mvex = find(b, mk, 'mvex');
    if (mvex) kids(b, mvex).forEach(function (x) { if (x.type === 'trex' && u32(b, x.body + 4) === tid) trex = {dur: u32(b, x.body + 12), size: u32(b, x.body + 16), flags: u32(b, x.body + 20)}; });
    var S = [];
    top.forEach(function (moof) {
      if (moof.type !== 'moof') return;
      kids(b, moof).forEach(function (traf) {
        if (traf.type !== 'traf') return;
        var tk = kids(b, traf), tfhd = find(b, tk, 'tfhd'); if (!tfhd) return;
        var p = tfhd.body, fl = u32(b, p) & 0xffffff, q = p + 8, base = moof.start, dd = trex.dur, ds = trex.size, df = trex.flags;
        if (u32(b, p + 4) !== tid && tk.length) { /* a file with one track: take it anyway */ }
        if (fl & 1) { base = u64(b, q); q += 8; }
        if (fl & 2) q += 4;
        if (fl & 8) { dd = u32(b, q); q += 4; }
        if (fl & 0x10) { ds = u32(b, q); q += 4; }
        if (fl & 0x20) { df = u32(b, q); q += 4; }
        var next = null;   /* the data of a run without its own offset follows the previous run */
        tk.forEach(function (tr) {
          if (tr.type !== 'trun') return;
          var r = tr.body, ver = b[r], tf = u32(b, r) & 0xffffff, n = u32(b, r + 4), x = r + 8, off = next == null ? base : next, ff = null;
          if (tf & 1) { off = base + i32(b, x); x += 4; }
          if (tf & 4) { ff = u32(b, x); x += 4; }
          for (var i = 0; i < n; i++) {
            var s = {dur: dd, size: ds, flags: df, cto: 0};
            if (tf & 0x100) { s.dur = u32(b, x); x += 4; }
            if (tf & 0x200) { s.size = u32(b, x); x += 4; }
            if (tf & 0x400) { s.flags = u32(b, x); x += 4; } else if (i === 0 && ff != null) s.flags = ff;
            if (tf & 0x800) { s.cto = ver ? i32(b, x) : u32(b, x); x += 4; }
            s.off = off; off += s.size; S.push(s);
          }
          next = off;
        });
      });
    });
    if (!S.length) throw new Error('no samples');
    return {b: b, trak: trak, mvhd: mvhd, ts: ts, kind: kind, samples: S};
  }

  /* ---- writing ---- */
  function box(type, parts) {
    var len = 8; parts.forEach(function (p) { len += p.length; });
    var o = new Uint8Array(len); w32(o, 0, len); for (var i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
    var at = 8; parts.forEach(function (p) { o.set(p, at); at += p.length; }); return o;
  }
  function w32(o, at, v) { o[at] = (v >>> 24) & 255; o[at + 1] = (v >>> 16) & 255; o[at + 2] = (v >>> 8) & 255; o[at + 3] = v & 255; }
  function w64(o, at, v) { w32(o, at, Math.floor(v / 4294967296)); w32(o, at + 4, v >>> 0); }
  function ints(arr, first) { var o = new Uint8Array((arr.length + (first ? 1 : 0)) * 4), k = 0; if (first) { w32(o, 0, first.v); k = 1; } for (var i = 0; i < arr.length; i++) w32(o, (i + k) * 4, arr[i]); return o; }
  function full(ver, flags) { var o = new Uint8Array(4); w32(o, 0, (ver << 24) | flags); return o; }
  function stbl(t, chunkOff, big) {
    var S = t.samples, b = t.b, stsd = path(b, t.trak, ['mdia', 'minf', 'stbl', 'stsd']);
    var parts = [b.slice(stsd.start, stsd.end)];
    var runs = [], i; for (i = 0; i < S.length; i++) { var l = runs[runs.length - 1]; if (l && l[1] === S[i].dur) l[0]++; else runs.push([1, S[i].dur]); }
    parts.push(box('stts', [full(0, 0), ints([runs.length].concat([].concat.apply([], runs)))]));
    var anyCto = S.some(function (s) { return s.cto; });
    if (anyCto) {
      var cr = [], neg = false; for (i = 0; i < S.length; i++) { if (S[i].cto < 0) neg = true; var c = cr[cr.length - 1]; if (c && c[1] === S[i].cto) c[0]++; else cr.push([1, S[i].cto]); }
      parts.push(box('ctts', [full(neg ? 1 : 0, 0), ints([cr.length].concat([].concat.apply([], cr)).map(function (v) { return v >>> 0; }))]));
    }
    parts.push(box('stsc', [full(0, 0), ints([1, 1, S.length, 1])]));
    parts.push(box('stsz', [full(0, 0), ints([0, S.length].concat(S.map(function (s) { return s.size; })))]));
    if (big) { var c64 = new Uint8Array(12); w32(c64, 0, 1); w64(c64, 4, chunkOff); parts.push(box('co64', [full(0, 0), c64])); }
    else parts.push(box('stco', [full(0, 0), ints([1, chunkOff])]));
    if (t.kind === 'vide') {
      var sync = []; for (i = 0; i < S.length; i++) if (!(S[i].flags & 0x10000)) sync.push(i + 1);
      if (sync.length && sync.length < S.length) parts.push(box('stss', [full(0, 0), ints([sync.length].concat(sync))]));
    }
    return box('stbl', parts);
  }
  /* copy a box, swapping chosen children (by type) and dropping others; recursion along the path to stbl */
  function copy(b, bx, fix) {
    var CONT = {trak: 1, mdia: 1, minf: 1};
    if (!CONT[bx.type]) { var raw = b.slice(bx.start, bx.end); return fix[bx.type] ? fix[bx.type](raw) : raw; }
    var parts = [];
    kids(b, bx).forEach(function (k) { if (k.type === 'edts') return; if (k.type === 'stbl') { parts.push(fix.stbl()); return; } parts.push(copy(b, k, fix)); });
    return box(bx.type, parts);
  }
  function setDur(raw, at32, at64, v) { var x = raw[8] === 1; if (x) w64(raw, 8 + at64, v); else w32(raw, 8 + at32, Math.min(v, 4294967295)); return raw; }

  /* video + audio (ArrayBuffers of fragmented MP4) -> one MP4 (Uint8Array) */
  function mux(vbuf, abuf) {
    var tracks = [vbuf, abuf].filter(Boolean).map(read), movTs = 1000;   /* sound only: mux(null, sound) */
    var total = 0; tracks.forEach(function (t) { t.bytes = 0; t.samples.forEach(function (s) { t.bytes += s.size; }); total += t.bytes; t.dur = t.samples.reduce(function (a, s) { return a + s.dur; }, 0); });
    var big = total > 4000000000, moov = function (base) {
      var at = base, traks = tracks.map(function (t, n) {
        var off = at, mdur = Math.round(t.dur / t.ts * movTs); at += t.bytes;
        return copy(t.b, t.trak, {
          tkhd: function (raw) { var v1 = raw[8] === 1; w32(raw, 8 + (v1 ? 20 : 12), n + 1); return setDur(raw, 20, 28, mdur); },
          mdhd: function (raw) { return setDur(raw, 16, 24, t.dur); },
          stbl: function () { return stbl(t, off, big); }
        });
      });
      var mv = new Uint8Array(108); w32(mv, 0, 108); mv.set([109, 118, 104, 100], 4); w32(mv, 20, movTs);
      w32(mv, 24, Math.max.apply(null, tracks.map(function (t) { return Math.round(t.dur / t.ts * movTs); })));
      w32(mv, 28, 0x00010000); mv[32] = 1; [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].forEach(function (v, i) { w32(mv, 44 + i * 4, v); }); w32(mv, 104, 3);
      return box('moov', [mv].concat(traks));
    };
    var ftyp = box('ftyp', [new Uint8Array([105, 115, 111, 109, 0, 0, 2, 0, 105, 115, 111, 109, 105, 115, 111, 50, 97, 118, 99, 49, 109, 112, 52, 49])]);
    var mdHdr = big ? 16 : 8, size = moov(0).length, base = ftyp.length + size + mdHdr, mo = moov(base);
    var out = new Uint8Array(ftyp.length + mo.length + mdHdr + total), at = 0;
    out.set(ftyp, at); at += ftyp.length; out.set(mo, at); at += mo.length;
    if (big) { w32(out, at, 1); out.set([109, 100, 97, 116], at + 4); w64(out, at + 8, mdHdr + total); }
    else { w32(out, at, mdHdr + total); out.set([109, 100, 97, 116], at + 4); }
    at += mdHdr;
    tracks.forEach(function (t) { t.samples.forEach(function (s) { out.set(t.b.subarray(s.off, s.off + s.size), at); at += s.size; }); });
    return out;
  }
  var api = {mux: mux, read: read};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Mp4Mux = api;
})(this);
