/* LOWiSPIKE Studio · mp4 join (27 Dec 2026, Remix: "a video that worked, remade with you and your thing"). The AI makes one short
   clip per scene, each a normal MP4 with its picture and its sound. This puts the clips one after the other into ONE MP4 on the
   phone, without re-encoding: it reads every clip's sample table (stbl), keeps each clip's own codec boxes (stsd) untouched, copies
   the samples as they are and writes one fresh sample table per track. So it takes a moment, not the length of the video, the
   quality stays exactly what the AI made, and the sound stays in.
   - Picture is the clock: clip k starts where clip k-1's picture ends. Each clip's sound is laid so that its first real sample
     (after the encoder's lead-in) starts with its first picture; a sound frame that would reach into the next clip is left out.
   - Clips made by the same encoder differ only in their bitrate notes (btrt, the esds bitrates): those count as the same codec and
     share ONE entry in stsd. Clips whose codec really differs (another size or profile) get their own entry, as the format
     allows, and each H.264 key frame of such a clip also carries its own parameter sets, for players that read only the first entry.
   - A clip without sound leaves a quiet stretch; if no clip has sound, the result has no sound track.
   studio/mp4-mux-core.js is the other direction (one picture file + one sound file of a fragmented download -> one MP4).
   Written for LOWiSPIKE (no outside code); the box layouts follow ISO/IEC 14496-12. Browser: window.Mp4Join; tests: require(). */
(function (root) {
  'use strict';
  function u32(b, o) { return ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]; }
  function u64(b, o) { return u32(b, o) * 4294967296 + u32(b, o + 4); }
  function i32(b, o) { return (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]; }
  function i64(b, o) { var hi = i32(b, o), lo = u32(b, o + 4); return hi * 4294967296 + lo; }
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
  function find(list, type) { for (var i = 0; i < list.length; i++) if (list[i].type === type) return list[i]; return null; }
  function kids(b, box) { return boxes(b, box.body, box.end); }
  function path(b, box, types) { var cur = box; for (var i = 0; i < types.length && cur; i++) cur = find(kids(b, cur), types[i]); return cur; }

  /* ---- reading: one normal (not fragmented) MP4 -> its first picture track and its first sound track ---- */
  function track(b, trak) {
    var mdia = find(kids(b, trak), 'mdia'); if (!mdia) return null;
    var hdlr = find(kids(b, mdia), 'hdlr'), mdhd = find(kids(b, mdia), 'mdhd'), minf = find(kids(b, mdia), 'minf'), tkhd = find(kids(b, trak), 'tkhd');
    if (!hdlr || !mdhd || !minf || !tkhd) return null;
    var kind = str(b, hdlr.body + 8); if (kind !== 'vide' && kind !== 'soun') return null;
    var stbl = find(kids(b, minf), 'stbl'); if (!stbl) return null;
    var sk = kids(b, stbl), stsd = find(sk, 'stsd'), stts = find(sk, 'stts'), stsz = find(sk, 'stsz'), stsc = find(sk, 'stsc'), stco = find(sk, 'stco'), co64 = find(sk, 'co64'), ctts = find(sk, 'ctts'), stss = find(sk, 'stss');
    if (!stsd || !stts || !stsz || !stsc || !(stco || co64)) return null;
    var ts = u32(b, mdhd.body + (b[mdhd.body] === 1 ? 20 : 12)); if (!ts) return null;
    var i, k, p, n;
    /* the codec boxes, one byte string per entry */
    var entries = boxes(b, stsd.body + 8, stsd.end).map(function (e) { return b.slice(e.start, e.end); }); if (!entries.length) return null;
    /* sizes */
    var uni = u32(b, stsz.body + 4), count = u32(b, stsz.body + 8), sizes = new Array(count);
    for (i = 0; i < count; i++) sizes[i] = uni || u32(b, stsz.body + 12 + i * 4);
    /* durations */
    var durs = new Array(count), at = 0; n = u32(b, stts.body + 4);
    for (i = 0; i < n && at < count; i++) { var c = u32(b, stts.body + 8 + i * 8), d = u32(b, stts.body + 12 + i * 8); for (k = 0; k < c && at < count; k++) durs[at++] = d; }
    for (; at < count; at++) durs[at] = durs[at - 1] || 1;
    /* composition offsets */
    var ctos = null;
    if (ctts) { ctos = new Array(count); at = 0; n = u32(b, ctts.body + 4); var v1 = b[ctts.body] === 1;
      for (i = 0; i < n && at < count; i++) { var cc = u32(b, ctts.body + 8 + i * 8), co = v1 ? i32(b, ctts.body + 12 + i * 8) : u32(b, ctts.body + 12 + i * 8); for (k = 0; k < cc && at < count; k++) ctos[at++] = co; }
      for (; at < count; at++) ctos[at] = 0; }
    /* key frames */
    var sync = null; if (stss) { sync = {}; n = u32(b, stss.body + 4); for (i = 0; i < n; i++) sync[u32(b, stss.body + 8 + i * 4) - 1] = 1; }
    /* where each sample lies: chunk offsets + how many samples a chunk holds */
    var nch = u32(b, (stco || co64).body + 4), choff = new Array(nch);
    for (i = 0; i < nch; i++) choff[i] = stco ? u32(b, stco.body + 8 + i * 4) : u64(b, co64.body + 8 + i * 8);
    var runs = []; n = u32(b, stsc.body + 4);
    for (i = 0; i < n; i++) { p = stsc.body + 8 + i * 12; runs.push([u32(b, p), u32(b, p + 4), u32(b, p + 8)]); }
    var S = [], si = 0, r = 0;
    for (i = 0; i < nch && si < count; i++) {
      while (r + 1 < runs.length && runs[r + 1][0] <= i + 1) r++;
      var per = runs[r] ? runs[r][1] : 0, sdi = runs[r] ? runs[r][2] : 1, off = choff[i];
      for (k = 0; k < per && si < count; k++, si++) {
        if (off + sizes[si] > b.length) throw new Error('cut off');
        S.push({off: off, size: sizes[si], dur: durs[si], cto: ctos ? ctos[si] : 0, sync: sync ? !!sync[si] : true, sdi: Math.max(1, Math.min(entries.length, sdi))}); off += sizes[si];
      }
    }
    if (!S.length) return null;
    /* the edit list: where the track really starts (the picture's first frame, the sound after its lead-in) */
    var mt = 0, elst = path(b, trak, ['edts', 'elst']);
    if (elst) { var ev1 = b[elst.body] === 1; n = u32(b, elst.body + 4); p = elst.body + 8;
      for (i = 0; i < n; i++) { var m = ev1 ? i64(b, p + 8) : i32(b, p + 4); p += ev1 ? 20 : 12; if (m >= 0) { mt = m; break; } } }
    else if (kind === 'vide' && ctos) { var lo = Infinity, dts = 0; for (i = 0; i < S.length; i++) { lo = Math.min(lo, dts + S[i].cto); dts += S[i].dur; } mt = lo === Infinity ? 0 : Math.max(0, lo); }
    var other = kids(b, minf).filter(function (x) { return x.type !== 'stbl'; }).map(function (x) { return b.slice(x.start, x.end); });
    return {kind: kind, ts: ts, entries: entries, samples: S, mt: mt, tkhd: b.slice(tkhd.start, tkhd.end), mdhd: b.slice(mdhd.start, mdhd.end), hdlr: b.slice(hdlr.start, hdlr.end), minf: other};
  }
  function read(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), top = boxes(b, 0, b.length), moov = find(top, 'moov');
    if (!moov) throw new Error('no moov');
    var v = null, a = null;
    kids(b, moov).forEach(function (x) { if (x.type !== 'trak') return; var t = track(b, x); if (!t) return; if (t.kind === 'vide' && !v) v = t; if (t.kind === 'soun' && !a) a = t; });
    if (!v) throw new Error(find(top, 'moof') ? 'fragmented' : 'no picture');
    return {b: b, v: v, a: a};
  }

  /* ---- writing ---- */
  function w32(o, at, v) { o[at] = (v >>> 24) & 255; o[at + 1] = (v >>> 16) & 255; o[at + 2] = (v >>> 8) & 255; o[at + 3] = v & 255; }
  function w64(o, at, v) { w32(o, at, Math.floor(v / 4294967296)); w32(o, at + 4, v >>> 0); }
  function box(type, parts) {
    var len = 8; parts.forEach(function (p) { len += p.length; });
    var o = new Uint8Array(len); w32(o, 0, len); for (var i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
    var at = 8; parts.forEach(function (p) { o.set(p, at); at += p.length; }); return o;
  }
  function ints(arr) { var o = new Uint8Array(arr.length * 4); for (var i = 0; i < arr.length; i++) w32(o, i * 4, arr[i] >>> 0); return o; }
  function full(ver, flags) { var o = new Uint8Array(4); w32(o, 0, ((ver << 24) | flags) >>> 0); return o; }
  function rle(vals) { var out = []; for (var i = 0; i < vals.length; i++) { var l = out[out.length - 1]; if (l && l[1] === vals[i]) l[0]++; else out.push([1, vals[i]]); } return out; }
  function flat(pairs) { return [].concat.apply([], pairs); }
  function same(x, y) { if (x.length !== y.length) return false; for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; }
  /* a codec entry without what only describes the one clip: the bitrate box and the bitrates inside esds */
  function canon(raw, kind) {
    var o = new Uint8Array(raw), at = kind === 'vide' ? 86 : 36 + (kind === 'soun' && raw.length > 17 ? (raw[17] === 1 ? 16 : raw[17] === 2 ? 36 : 0) : 0);
    if (at >= o.length) return o;
    var keep = [o.subarray(0, at)], n = at;
    boxes(o, at, o.length).forEach(function (x) {
      n = x.end; if (x.type === 'btrt') return;
      var part = o.slice(x.start, x.end);
      if (x.type === 'esds') {   /* ES_Descriptor (03) > DecoderConfigDescriptor (04): type, stream, 3 bytes buffer, 4 max, 4 average */
        var p = 12, len = function () { while (p < part.length && (part[p++] & 0x80)) { /* a length in up to four bytes */ } };
        if (part[p] === 3) { p++; len(); p += 3; if (part[p] === 4) { p++; len(); for (var i = p + 2; i < p + 13 && i < part.length; i++) part[i] = 0; } }
      }
      keep.push(part);
    });
    if (n < o.length) keep.push(o.subarray(n));
    var size = 0; keep.forEach(function (k) { size += k.length; });
    var out = new Uint8Array(size), w = 0; keep.forEach(function (k) { out.set(k, w); w += k.length; });
    return out;
  }
  /* the parameter sets of an H.264 entry (avcC), each with its length in front as the samples carry their units; null for other codecs */
  function avcSets(raw) {
    var t = str(raw, 4); if (t !== 'avc1' && t !== 'avc3') return null;
    var c = find(boxes(raw, 86, raw.length), 'avcC'); if (!c) return null;
    var p = c.body, ls = (raw[p + 4] & 3) + 1, out = [], i, n, l;
    function add() { l = (raw[p] << 8) | raw[p + 1]; p += 2; if (p + l > c.end) throw new Error('bad avcC'); var u = new Uint8Array(ls + l); for (var k = 0; k < ls; k++) u[k] = (l >>> (8 * (ls - 1 - k))) & 255; u.set(raw.subarray(p, p + l), ls); out.push(u); p += l; }
    n = raw[p + 5] & 31; p += 6; for (i = 0; i < n; i++) add();
    n = raw[p]; p += 1; for (i = 0; i < n; i++) add();
    var size = 0; out.forEach(function (u) { size += u.length; });
    var one = new Uint8Array(size), w = 0; out.forEach(function (u) { one.set(u, w); w += u.length; });
    return one;
  }
  function setDur(raw, at32, at64, v) { var x = raw[8] === 1; if (x) w64(raw, 8 + at64, v); else w32(raw, 8 + at32, Math.min(v, 4294967295)); return raw; }

  /* the clips' tracks of one kind -> one track: samples in order with their new times, the merged codec entries, the chunks */
  var CHUNK = 1;   /* seconds of one track in a row before the other track gets its turn */
  function lay(clips) {
    var V = {kind: 'vide', ts: clips[0].v.ts, entries: [], samples: [], first: clips[0].v, mt: clips[0].v.mt, gap: 0}, A = null, starts = [];
    function entry(T, raw) { var c = canon(raw, T.kind); T.keys = T.keys || []; for (var i = 0; i < T.keys.length; i++) if (same(T.keys[i], c)) return i + 1; T.keys.push(c); T.entries.push(raw); return T.entries.length; }
    var vpos = 0, prevMt = 0, sets = {};
    clips.forEach(function (c, k) {
      var t = c.v, f = V.ts / t.ts, mtK = Math.round(t.mt * f);
      if (k) {   /* this clip's first frame follows the last clip's last frame, whatever each clip's own lead-in is */
        var last = V.samples[V.samples.length - 1], d = prevMt - mtK, nd = Math.max(1, last.dur + d); vpos += nd - last.dur; last.dur = nd;
      }
      starts.push((vpos + mtK - V.mt) / V.ts);
      var acc = 0, done = 0;
      t.samples.forEach(function (s) {
        acc += s.dur; var end = Math.round(acc * f), dur = Math.max(1, end - done); done += dur;
        V.samples.push({b: c.b, off: s.off, len: s.size, pre: null, size: s.size, dur: dur, cto: Math.round(s.cto * f), sync: s.sync, sdi: entry(V, t.entries[s.sdi - 1]), clip: k, at: vpos}); vpos += dur;
      });
      prevMt = mtK;
    });
    V.dur = vpos; V.end = (vpos + prevMt - V.mt) / V.ts;   /* seconds of picture */
    /* more than one codec: every key frame carries its clip's own parameter sets, so a player that only reads the first entry still decodes each clip */
    if (V.entries.length > 1) V.samples.forEach(function (s) { if (!s.sync) return; if (sets[s.sdi] === undefined) sets[s.sdi] = avcSets(V.entries[s.sdi - 1]); if (sets[s.sdi]) { s.pre = sets[s.sdi]; s.size = s.len + s.pre.length; } });
    var apos = 0, pa0 = 0;
    clips.forEach(function (c, k) {
      var t = c.a; if (!t) return;
      if (!A) { A = {kind: 'soun', ts: t.ts, entries: [], samples: [], first: t, mt: Math.max(0, t.mt), gap: starts[k]}; pa0 = A.mt; }
      var f = A.ts / t.ts, want = Math.round((starts[k] - A.gap) * A.ts) + pa0 - Math.round(Math.max(0, t.mt) * f);
      if (A.samples.length) {
        var last = A.samples[A.samples.length - 1];
        /* a frame of the clip before that would start after this clip's sound begins is left out; the last one kept ends where this begins */
        while (A.samples.length > 1 && apos - want >= last.dur / 2) { apos -= last.dur; A.samples.pop(); last = A.samples[A.samples.length - 1]; }
        var nd = Math.max(1, last.dur + (want - apos)); apos += nd - last.dur; last.dur = nd;
      }
      var acc = 0, done = 0;
      t.samples.forEach(function (s) {
        acc += s.dur; var end = Math.round(acc * f), dur = Math.max(1, end - done); done += dur;
        A.samples.push({b: c.b, off: s.off, len: s.size, pre: null, size: s.size, dur: dur, cto: 0, sync: true, sdi: entry(A, t.entries[s.sdi - 1]), clip: k, at: apos}); apos += dur;
      });
    });
    if (A) {   /* sound that would run on after the last picture is left out */
      var endA = function () { return A.gap + (apos - pa0) / A.ts; };
      while (A.samples.length > 1 && endA() - V.end > A.samples[A.samples.length - 1].dur / A.ts) { apos -= A.samples.pop().dur; }
      A.dur = apos; A.end = endA();
    }
    return {v: V, a: A, starts: starts};
  }
  function chunksOf(T) {
    var out = [], cur = null;
    T.samples.forEach(function (s) {
      if (!cur || cur.sdi !== s.sdi || cur.clip !== s.clip || (s.at - cur.at) / T.ts >= CHUNK) { cur = {T: T, sdi: s.sdi, clip: s.clip, at: s.at, t: s.at / T.ts + (T.gap || 0), samples: [], bytes: 0}; out.push(cur); }
      cur.samples.push(s); cur.bytes += s.size;
    });
    return out;
  }
  function stbl(T, chunks, big) {
    var S = T.samples, i;
    var stsd = box('stsd', [full(0, 0), ints([T.entries.length])].concat(T.entries));
    var tt = rle(S.map(function (s) { return s.dur; }));
    var parts = [stsd, box('stts', [full(0, 0), ints([tt.length].concat(flat(tt)))])];
    if (S.some(function (s) { return s.cto; })) {
      var neg = S.some(function (s) { return s.cto < 0; }), cr = rle(S.map(function (s) { return s.cto; }));
      parts.push(box('ctts', [full(neg ? 1 : 0, 0), ints([cr.length].concat(flat(cr)))]));
    }
    var sc = []; chunks.forEach(function (c, n) { var l = sc[sc.length - 1]; if (!l || l[1] !== c.samples.length || l[2] !== c.sdi) sc.push([n + 1, c.samples.length, c.sdi]); });
    parts.push(box('stsc', [full(0, 0), ints([sc.length].concat(flat(sc)))]));
    parts.push(box('stsz', [full(0, 0), ints([0, S.length].concat(S.map(function (s) { return s.size; })))]));
    if (big) { var c64 = new Uint8Array(4 + chunks.length * 8); w32(c64, 0, chunks.length); chunks.forEach(function (c, n) { w64(c64, 4 + n * 8, c.off); }); parts.push(box('co64', [full(0, 0), c64])); }
    else parts.push(box('stco', [full(0, 0), ints([chunks.length].concat(chunks.map(function (c) { return c.off; })))]));
    if (T.kind === 'vide') { var sy = []; for (i = 0; i < S.length; i++) if (S[i].sync) sy.push(i + 1); if (sy.length && sy.length < S.length) parts.push(box('stss', [full(0, 0), ints([sy.length].concat(sy))])); }
    return box('stbl', parts);
  }
  function trak(T, id, chunks, big, movTs) {
    var f = T.first, tk = new Uint8Array(f.tkhd), md = new Uint8Array(f.mdhd), v1 = tk[8] === 1;
    var gap = Math.round((T.gap || 0) * movTs), shown = Math.max(1, Math.round(T.end * movTs) - gap);
    w32(tk, 8 + (v1 ? 20 : 12), id); setDur(tk, 20, 28, shown + gap); setDur(md, 16, 24, T.dur);
    var mdia = box('mdia', [md, new Uint8Array(f.hdlr), box('minf', f.minf.map(function (x) { return new Uint8Array(x); }).concat([stbl(T, chunks, big)]))]);
    var parts = [tk];
    if (T.mt || gap) {   /* where the track starts: a quiet stretch first when the first clips have no sound, then from its first real sample */
      var es = []; if (gap) es.push([gap, 0xffffffff, 0x00010000]); es.push([shown, T.mt, 0x00010000]);
      parts.push(box('edts', [box('elst', [full(0, 0), ints([es.length].concat(flat(es)))])]));
    }
    parts.push(mdia);
    return box('trak', parts);
  }

  /* clips (ArrayBuffers or Uint8Arrays of normal MP4 files), in order -> one MP4 (Uint8Array) */
  function join(bufs) {
    var clips = (bufs || []).map(read); if (!clips.length) throw new Error('no clips');
    var L = lay(clips), tracks = [L.v].concat(L.a ? [L.a] : []), movTs = 1000;
    var all = []; tracks.forEach(function (T) { T.chunks = chunksOf(T); all = all.concat(T.chunks); });
    all.sort(function (x, y) { return x.t - y.t || (x.T.kind === 'vide' ? -1 : 1) - (y.T.kind === 'vide' ? -1 : 1); });
    var total = 0; all.forEach(function (c) { total += c.bytes; });
    var big = total > 4000000000;
    var moov = function (base) {
      var at = base; all.forEach(function (c) { c.off = at; at += c.bytes; });
      var mv = new Uint8Array(108); w32(mv, 0, 108); mv.set([109, 118, 104, 100], 4); w32(mv, 20, movTs);
      w32(mv, 24, Math.round(Math.max.apply(null, tracks.map(function (T) { return T.end; })) * movTs));
      w32(mv, 28, 0x00010000); mv[32] = 1; [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].forEach(function (v, i) { w32(mv, 44 + i * 4, v); }); w32(mv, 104, tracks.length + 1);
      return box('moov', [mv].concat(tracks.map(function (T, n) { return trak(T, n + 1, T.chunks, big, movTs); })));
    };
    var ftyp = box('ftyp', [new Uint8Array([105, 115, 111, 109, 0, 0, 2, 0, 105, 115, 111, 109, 105, 115, 111, 50, 97, 118, 99, 49, 109, 112, 52, 49])]);
    var mdHdr = big ? 16 : 8, size = moov(0).length, base = ftyp.length + size + mdHdr, mo = moov(base);
    var out = new Uint8Array(ftyp.length + mo.length + mdHdr + total), at = 0;
    out.set(ftyp, at); at += ftyp.length; out.set(mo, at); at += mo.length;
    if (big) { w32(out, at, 1); out.set([109, 100, 97, 116], at + 4); w64(out, at + 8, mdHdr + total); }
    else { w32(out, at, mdHdr + total); out.set([109, 100, 97, 116], at + 4); }
    at += mdHdr;
    all.forEach(function (c) { c.samples.forEach(function (s) { if (s.pre) { out.set(s.pre, at); at += s.pre.length; } out.set(s.b.subarray(s.off, s.off + s.len), at); at += s.len; }); });
    return out;
  }
  /* what a joined (or any normal) MP4 holds, for checks: {seconds, picture: {samples, seconds}, sound: {samples, seconds} | null} */
  function info(buf) {
    var c = read(buf), sum = function (t) { var d = 0; t.samples.forEach(function (s) { d += s.dur; }); return d; };
    return {picture: {samples: c.v.samples.length, seconds: (sum(c.v)) / c.v.ts, entries: c.v.entries.length}, sound: c.a ? {samples: c.a.samples.length, seconds: (sum(c.a) - c.a.mt) / c.a.ts, entries: c.a.entries.length} : null};
  }
  var api = {join: join, read: read, info: info};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Mp4Join = api;
})(this);
