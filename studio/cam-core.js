/* studio/cam-core.js (12 Dec 2026, owner after his first real takes: "No voice in this take" although he spoke, "the video quality is
   extremely bad", "the editing should be smart ... some people don't want to cut out the pauses so that should be an option").
   The Studio camera's pure parts (no screen, no network), so node can test them:
   - the camera: what to ask it for (its whole 4:3 picture, never a 9:16 slice), the bigger picture where the phone has it, the
     recorder's bitrate for a picture size;
   - the sound: loudness in 20 ms steps, where somebody speaks (measured against the take's own quiet, never against a fixed number:
     a raw microphone without auto volume is quiet, and the fixed floor of the older finder called that "no voice"), the WAV the
     transcriber gets (made loud enough to read);
   - the cuts: pauses, fillers and repeats are three switches; what the creator cut or kept by hand always wins;
   - the wide picture's place (the 16:9 band of an upright picture) when it is dragged. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && !root.StudioCamCore) root.StudioCamCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- the camera ---------- */
  /* hd: the size every phone camera has and the companion camera proved on the owner's iPhone (held upright: 1440 x 1920).
     max: the same shape, bigger (upright 1920 x 2560): the 16:9 video is then cut 1920 x 1080 without enlarging. */
  var TIERS = {hd: {w: 1920, h: 1440, name: 'HD'}, max: {w: 2560, h: 1920, name: 'HD+'}};
  /* upright (16 Dec 2026): the same wish with its numbers the upright way, only for a camera that says its own frames are upright
     (a browser that is asked the landscape way there cuts a square out of the picture: less of it, the "zoomed in" picture).
     Never on an iPhone: Safari wants the landscape numbers and turns the picture itself. */
  function ask(face, tier, upright) { var q = TIERS[tier] || TIERS.hd; return {facingMode: face || 'user', width: {ideal: upright ? q.h : q.w}, height: {ideal: upright ? q.w : q.h}, frameRate: {ideal: 30, max: 30}}; }
  /* the step between the wished size and "any picture at all" (which is 640 x 480 on an iPhone): still 4:3, still sharp */
  function askLow(face) { return {facingMode: face || 'user', width: {ideal: 1280}, height: {ideal: 960}}; }
  /* does this camera say its own frames are upright (taller than wide by more than a rounding) */
  function uprightCam(caps) { var w = caps && caps.width && caps.width.max, h = caps && caps.height && caps.height.max; return w > 0 && h > 0 && h > w * 1.1; }
  /* 16 Dec 2026 (owner: "it then zooms in ... I have no button that can zoom out again"; WebKit's source, RealtimeVideoCaptureSource
     bestSupportedSizeFrameRateAndZoom: a size with another shape than every frame the camera has is CUT out of a bigger frame).
     The bigger picture is only asked for when the camera's largest frame has the 4:3 shape (or is squarer): from a 16:9 frame
     (3840 x 2160) the 4:3 picture would be a cut, so less of the room, larger. */
  function maxWhole(caps) {
    if (!canMax(caps)) return false;
    var w = caps.width.max, h = caps.height.max; return Math.min(w, h) / Math.max(w, h) >= 0.74;
  }
  /* does this camera have the bigger picture (its capabilities; phones report them the landscape or the upright way) */
  function canMax(caps) {
    var w = caps && caps.width && caps.width.max, h = caps && caps.height && caps.height.max; if (!(w > 0) || !(h > 0)) return false;
    return Math.max(w, h) >= TIERS.max.w && Math.min(w, h) >= TIERS.max.h;
  }
  /* Dual (13 Dec 2026, owner: "the YouTube video is just a zoomed crop of the TikTok one"; the iPhone's own Dual shows a much wider
     16:9 picture). While Dual is on, the camera is asked for its widest, largest frame first: a square one (new iPhones have a square
     front sensor and give it while the phone is held upright), as big as the camera says it can (at most WIDE_MAX). It is kept only
     when it is wider than what the camera gave before (wideBetter); else the normal request comes back. resizeMode 'none': a browser
     must not cut a square out of a 4:3 picture to please the wish (that would be narrower, not wider). */
  var WIDE_MAX = 2160;
  function askWide(face, caps) {
    var w = caps && caps.width && caps.width.max, h = caps && caps.height && caps.height.max, s = WIDE_MAX;
    if (w > 0 && h > 0) s = Math.min(WIDE_MAX, Math.max(w, h));
    s = Math.max(2, Math.floor(s / 2) * 2);
    return {facingMode: face || 'user', width: {ideal: s}, height: {ideal: s}, aspectRatio: {ideal: 1}, resizeMode: {ideal: 'none'}, frameRate: {ideal: 30, max: 30}};
  }
  /* closer to square than 3:4 (the short side over the long one) */
  function squareish(w, h) { var a = Math.max(w || 0, h || 0), b = Math.min(w || 0, h || 0); return a > 0 && b / a > 0.8; }
  /* is the new frame worth keeping for Dual: closer to square than 3:4, and its short side (the upright width, the YouTube video's
     width) larger than before, so the 16:9 picture is both wider and sharper; the 9:16 one keeps at least its height (or full HD) */
  function wideBetter(before, now) {
    if (!now || !squareish(now.w, now.h)) return false;
    var b0 = Math.min(before && before.w || 0, before && before.h || 0), a0 = Math.max(before && before.w || 0, before && before.h || 0);
    var b1 = Math.min(now.w, now.h), a1 = Math.max(now.w, now.h);
    return b1 > b0 && a1 >= Math.min(a0, 1920);
  }
  /* 16 Dec 2026: is the square frame really WIDER, or only a square cut out of the picture the camera gave before? The sizes cannot
     tell (a cut square is scaled up), so the pictures themselves are compared. a: the picture before, grey, aw x ah (its own shape,
     e.g. 24 x 32); b: the square after, grey, n x n with n = the longer of aw, ah (the same moment, a second apart).
     'cut': the square shows the middle of the old picture's long side (less of the room: never keep it, it is the zoom).
     'wider': the old picture is the middle of the square along its short side (more of the room: keep it).
     'unknown': the two do not match either way (a blank wall, a fast move). */
  function ncc(a, b) {
    var n = Math.min(a.length, b.length), ma = 0, mb = 0, i; if (!n) return 0;
    for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    var sab = 0, saa = 0, sbb = 0; for (i = 0; i < n; i++) { var x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
    return saa > 1e-9 && sbb > 1e-9 ? sab / Math.sqrt(saa * sbb) : 0;
  }
  function squareKind(a, aw, ah, b, n) {
    if (!a || !b || !(aw > 0) || !(ah > 0) || aw === ah || n !== Math.max(aw, ah) || a.length < aw * ah || b.length < n * n) return 'unknown';
    var up = ah > aw, s = Math.min(aw, ah), o = Math.floor((n - s) / 2), x, y;
    /* wider: the old picture against the square's middle (the square's long-side strip of the old shape) */
    var w1 = [], w2 = [];
    for (y = 0; y < ah; y++) for (x = 0; x < aw; x++) { w1.push(a[y * aw + x]); w2.push(up ? b[y * n + x + o] : b[(y + o) * n + x]); }
    /* cut: the old picture's middle square against the whole square, read at the old picture's step (s x s points) */
    var c1 = [], c2 = [];
    for (y = 0; y < s; y++) for (x = 0; x < s; x++) {
      c1.push(up ? a[(y + o) * aw + x] : a[y * aw + x + o]);
      var bx = Math.min(n - 1, Math.floor((x + 0.5) * n / s)), by = Math.min(n - 1, Math.floor((y + 0.5) * n / s)); c2.push(b[by * n + bx]);
    }
    var kw = ncc(w1, w2), kc = ncc(c1, c2);
    if (kw > 0.5 && kw > kc + 0.08) return 'wider';
    if (kc > 0.5 && kc > kw + 0.08) return 'cut';
    return 'unknown';
  }
  /* does the camera itself have square frames (its largest frame is square-ish) */
  function squareCam(caps) { var w = caps && caps.width && caps.width.max, h = caps && caps.height && caps.height.max; return w > 0 && h > 0 && squareish(w, h); }
  /* keep Dual's square frame? Only when it is wider and sharper by its size (wideBetter) AND the pictures say that it shows more.
     31 Dec 2026 (Emmanuel: "The thing is zoomed into my face too much ... it shouldn't be zooming into my face either way"): when the
     pictures cannot tell (he moved, a plain wall), the camera's word that it has square frames is not enough any more: the picture stays. */
  function keepSquare(before, now, kind) { return wideBetter(before, now) && kind === 'wider'; }

  /* ---------- the 9:16 picture (16 Dec 2026, owner: "the TikTok format needs to be ... look at TikTok's camera") ----------
     The camera's upright 4:3 picture covers the 9:16 frame: its whole height, the middle of its width. That is the same view the
     iPhone's own video mode and TikTok's camera show (a phone's 16:9 video is that cut of the sensor), and from 1440 x 1920 it is
     exactly 1080 x 1920: no scaling at all. The photo's size: the cut's own pixels, 1080 to 2160 wide, even. */
  function cut916(w, h) {
    w = Math.max(2, w || 0); h = Math.max(2, h || 0);
    var cw = Math.min(w, h * 9 / 16), ch = cw * 16 / 9; if (ch > h) { ch = h; cw = h * 9 / 16; }
    cw = Math.max(2, Math.floor(cw / 2) * 2); ch = Math.max(2, Math.floor(ch / 2) * 2);
    return {x: Math.round((w - cw) / 2), y: Math.round((h - ch) / 2), w: cw, h: ch};
  }
  function photoSize(cw) { var pw = Math.max(1080, Math.min(2160, Math.round(cw || 1080))); pw -= pw % 2; var ph = Math.round(pw * 16 / 9); ph -= ph % 2; return {w: pw, h: ph}; }
  /* the hook's place: TikTok and Reels lay their own buttons over a video (the top bar, the caption and sound line at the bottom,
     the buttons on the right). Kept free: the top 8 %, the bottom 20 %, the right 12 % of the frame. The hook's middle sits at 22 %
     of the height; a long hook starts at the 8 % line and grows downwards instead of climbing to the top edge. */
  var SAFE = {top: 0.08, bottom: 0.2, right: 0.12, left: 0.05, mid: 0.22};
  function hookMid(h, textH, mid) { var m = (mid == null ? SAFE.mid : mid) * h; return Math.max(m, SAFE.top * h + textH / 2); }

  /* what a picture size is called on the badge */
  function tierOf(w, h) { var a = Math.max(w || 0, h || 0), b = Math.min(w || 0, h || 0); return a >= 2400 && b >= 1800 ? 'max' : b >= 1080 ? 'hd' : 'sd'; }
  function tierName(w, h) { var k = tierOf(w, h); return k === 'sd' ? 'SD' : TIERS[k].name; }
  /* the recorder's bitrate: 16 Mbit/s for 1440 x 1920, a little less than linear with the pixels, 8 to 20 (a 3 minute take stays a
     file a phone can hold) */
  function recBits(w, h) { var px = Math.max(1, (w || 1080) * (h || 1920)); return Math.round(clamp(16e6 * Math.pow(px / (1440 * 1920), 0.75), 8e6, 20e6) / 1e5) * 1e5; }
  /* frames counted over some milliseconds: is the camera still smooth */
  function smooth(frames, ms) { return ms > 0 && frames / (ms / 1000) >= 24; }

  /* ---------- the sound ---------- */
  var STEP = 0.02;
  /* loudness in 20 ms steps, all channels mixed */
  function rms(chans, sr) {
    var ch = chans.length, n = ch ? chans[0].length : 0, step = Math.max(1, Math.round(sr * STEP)), m = Math.floor(n / step), out = new Float32Array(m);
    for (var i = 0; i < m; i++) { var s = 0, c = 0; for (var j = i * step; j < (i + 1) * step; j += 2) { var v = 0; for (var k = 0; k < ch; k++) v += chans[k][j]; v /= ch; s += v * v; c++; } out[i] = Math.sqrt(s / (c || 1)); }
    return out;
  }
  function pct(sorted, p) { return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0; }
  /* where somebody speaks. Quiet for 0.25 s or more is a pause; pieces shorter than 0.15 s are noise. The line between speech and
     quiet comes from the take itself (its quiet 12 % and its loud 5 %), so a quiet microphone is read as well as a loud one.
     kind: 'ok', 'quiet' (speech found, but the microphone was quiet: the saved video is made louder), 'none' (sound, but no voice),
     'silent' (the microphone gave nothing at all).
     list: the pieces with a little air around them (what is sent to the transcriber); raw: the pieces as measured (for the cuts);
     level: how loud the speech is (the 90 % mark inside the pieces); gain: what makes it comfortable to read (about -18 dB). */
  function speech(r, dur) {
    var m = r ? r.length : 0, out = {list: [], raw: [], th: 0, floor: 0, peak: 0, top: 0, level: 0, gain: 1, kind: 'silent'}; if (!m) return out;
    var sorted = Array.prototype.slice.call(r).sort(function (a, b) { return a - b; });
    var floor = out.floor = pct(sorted, 0.12), peak = out.peak = pct(sorted, 0.95), top = out.top = sorted[m - 1];
    if (top < 1e-4) return out;
    var th = out.th = Math.max(1e-4, floor * 2.2, floor + (peak - floor) * 0.12), on = -1, quiet = 0, segs = [];
    for (var k = 0; k < m; k++) {
      if (r[k] > th) { if (on < 0) on = k; quiet = 0; }
      else if (on >= 0) { quiet++; if (quiet >= 13) { segs.push([on, k - quiet + 1]); on = -1; quiet = 0; } }
    }
    if (on >= 0) segs.push([on, m]);
    segs = segs.filter(function (q) { return (q[1] - q[0]) * STEP >= 0.15; });
    if (!segs.length) { out.kind = 'none'; return out; }
    var end = dur || m * STEP, inside = [];
    segs.forEach(function (q) { for (var i = q[0]; i < q[1]; i++) inside.push(r[i]); });
    inside.sort(function (a, b) { return a - b; });
    out.level = pct(inside, 0.9);
    out.gain = clamp(0.12 / Math.max(out.level, 1e-5), 0.5, 300);
    out.raw = segs.map(function (q) { return {s: q[0] * STEP, e: Math.min(end, q[1] * STEP)}; });
    out.list = segs.map(function (q) { return {s: Math.max(0, q[0] * STEP - 0.08), e: Math.min(end, q[1] * STEP + 0.1)}; });
    out.kind = out.level < 0.02 ? 'quiet' : 'ok';
    return out;
  }
  function b64(bytes) {
    if (typeof btoa === 'function') { var bin = ''; for (var q = 0; q < bytes.length; q += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(q, q + 0x8000)); return btoa(bin); }
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  /* 16 kHz mono WAV, base64 (what studio-ai "transcribe" takes) for one stretch of the sound, made g times louder */
  function wav(chans, sr, s, e, g) {
    var out = 16000, n = Math.max(1, Math.floor((e - s) * out)), ch = chans.length, r = sr / out, dv = new DataView(new ArrayBuffer(44 + n * 2));
    var str = function (o, x) { for (var i = 0; i < x.length; i++) dv.setUint8(o + i, x.charCodeAt(i)); };
    str(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, out, true); dv.setUint32(28, out * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * 2, true);
    var o0 = Math.floor(s * sr); g = g > 0 ? g : 1;
    for (var i = 0; i < n; i++) { var k = o0 + Math.floor(i * r), v = 0; for (var c = 0; c < ch; c++) v += (chans[c][k] || 0); v = v / (ch || 1) * g; dv.setInt16(44 + i * 2, Math.round(clamp(v, -1, 1) * 32767), true); }
    return b64(new Uint8Array(dv.buffer));
  }

  /* ---------- the cuts ---------- */
  function merge(list) {
    var all = (list || []).filter(function (c) { return c && c[1] - c[0] > 0.04; }).map(function (c) { return [c[0], c[1]]; }).sort(function (a, b) { return a[0] - b[0]; }), m = [];
    all.forEach(function (c) { var l = m[m.length - 1]; if (l && c[0] <= l[1] + 0.02) l[1] = Math.max(l[1], c[1]); else m.push(c); });
    return m;
  }
  /* the cuts without the stretches somebody wants to keep */
  function subtract(cuts, keeps) {
    var out = (cuts || []).map(function (c) { return [c[0], c[1]]; });
    (keeps || []).forEach(function (k) { var next = []; out.forEach(function (c) { if (c[1] <= k[0] || c[0] >= k[1]) return next.push(c); if (c[0] < k[0]) next.push([c[0], k[0]]); if (c[1] > k[1]) next.push([k[1], c[1]]); }); out = next; });
    return out.filter(function (c) { return c[1] - c[0] > 0.02; });
  }
  /* an: what studio/spoken-edit.js analyze() found. opt: {pauses, fillers, repeats} (a kind is cut unless it is false).
     man: {cut: [[s, e]], keep: [[s, e]]}, what the creator tapped; a keep always wins. */
  function cuts(an, opt, man) {
    var l = [], c = an && an.cuts; opt = opt || {}; man = man || {};
    if (c) {
      if (opt.fillers !== false) l = l.concat(c.fillers || []);
      if (opt.pauses !== false) l = l.concat(c.pauses || []);
      if (opt.repeats !== false) l = l.concat(c.stutters || [], c.retakes || []);
    }
    return subtract(merge(l.concat(man.cut || [])), man.keep || []);
  }
  /* a tap on a word or a pause: cut -> keep, kept -> cut */
  function toggle(man, s, e, isCut) {
    man = {cut: (man && man.cut || []).slice(), keep: (man && man.keep || []).slice()};
    if (isCut) { man.cut = subtract(man.cut, [[s, e]]); man.keep = merge(man.keep.concat([[s, e]])); }
    else { man.keep = subtract(man.keep, [[s, e]]); man.cut = merge(man.cut.concat([[s, e]])); }
    return man;
  }
  function isCut(list, a, b) { var m = (a + b) / 2; return (list || []).some(function (c) { return m >= c[0] && m < c[1]; }); }
  /* what stays, in the take's seconds */
  function ranges(list, dur) {
    var out = [], at = 0, d = dur || 0;
    (list || []).slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (c) { if (c[0] > at) out.push({s: at, e: Math.min(c[0], d)}); at = Math.max(at, c[1]); });
    if (at < d) out.push({s: at, e: d});
    out = out.filter(function (r) { return r.e - r.s > 0.05; });
    return out.length ? out : [{s: 0, e: d || 0.1}];
  }
  function counts(an) { var c = (an && an.count) || {}; return {pauses: c.pauses || 0, fillers: c.fillers || 0, repeats: (c.stutters || 0) + (c.retakes || 0)}; }
  /* what the transcript shows: the kind of a word (filler, repeat), and the long pauses with the word they stand before */
  function marks(an, words) {
    var kind = {}, pz = []; words = words || [];
    if (!an) return {kind: kind, pauses: pz};
    words.forEach(function (w, i) { if (an.fil && an.fil[i]) kind[i] = 'fillers'; else if ((an.stu && an.stu[i]) || (an.retake && an.retake[i])) kind[i] = 'repeats'; });
    (an.pauses || []).forEach(function (p) { var at = words.length; for (var i = 0; i < words.length; i++) if (words[i].s >= p.e - 0.06) { at = i; break; } pz.push({at: at, s: p.cut[0], e: p.cut[1], len: p.e - p.s}); });
    return {kind: kind, pauses: pz};
  }

  /* ---------- the wide picture's place ---------- */
  /* hy: the middle of the 16:9 band, 0..1 of the picture's height. Moved by dy camera pixels, never past the picture's edge. */
  function pan(hy, dy, camH, bandH) { var lo = bandH / 2 / camH, hi = 1 - lo; if (!(camH > 0) || hi < lo) return 0.5; return clamp((hy == null ? 0.5 : hy) + dy / camH, lo, hi); }

  return {TIERS: TIERS, ask: ask, askLow: askLow, uprightCam: uprightCam, canMax: canMax, maxWhole: maxWhole, WIDE_MAX: WIDE_MAX, askWide: askWide, squareish: squareish, wideBetter: wideBetter,
    squareKind: squareKind, squareCam: squareCam, keepSquare: keepSquare, cut916: cut916, photoSize: photoSize, SAFE: SAFE, hookMid: hookMid, tierOf: tierOf, tierName: tierName, recBits: recBits, smooth: smooth,
    STEP: STEP, rms: rms, speech: speech, wav: wav, merge: merge, subtract: subtract, cuts: cuts, toggle: toggle, isCut: isCut, ranges: ranges, counts: counts, marks: marks, pan: pan};
});
