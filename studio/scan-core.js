/* studio/scan-core.js (31 Dec 2026): the rules of "Scan yourself" (studio/scan.js): which pictures there are, when the phone takes one by
   itself, and which part of a picture is kept. Emmanuel, 31 Dec 2026: "it gets my teeth wrong. So we needed mouth, teeth, eyes, eye color
   ... skin ... They click on once and then it just takes a picture, and then you just move it around".
   Everything here is counted on the phone. Points: the 468 of vendor/mediapipe (0 to 1 of the picture, never mirrored); left and right are
   always the person's own. No page, no camera: tests/scan-20261231.test.cjs. */
(function (root) {
  'use strict';
  var RING = ['front', 'half-left', 'side-left', 'half-right', 'side-right'];
  /* the face, one tap: the ring, then three close ones */
  var STEPS = [{id: 'ring'}, {id: 'smile', near: true}, {id: 'open', near: true}, {id: 'eyes', near: true}];
  /* what a step leaves behind: whole = the picture, the others are cut out of it at full sharpness. The cheek is the one the camera sees: with
     the head turned to the left that is the right one (31 Dec 2026, night: it was the wrong way round, so half a nose and the wall were kept) */
  var KEEP = {front: ['front'], 'half-left': ['half-left', 'skin-right'], 'side-left': ['side-left'], 'half-right': ['half-right', 'skin-left'], 'side-right': ['side-right'], smile: ['smile', 'teeth'], open: ['teeth-open'], eyes: ['eyes']};
  var EXTRA = {body: ['body-front', 'body-side', 'body-back'], hands: ['hand-back', 'hand-palm'], marks: ['mark-1', 'mark-2', 'mark-3', 'mark-4']};
  var FACE = [].concat.apply([], RING.concat(['smile', 'open', 'eyes']).map(function (k) { return KEEP[k]; }));
  var ALL = FACE.concat(EXTRA.body, EXTRA.hands, EXTRA.marks);
  var MIN = {far: 0.3, near: 0.46, half: [20, 40], side: 46, front: 8, dark: 60, move: 0.02};
  function dist(a, b, w, h) { return Math.hypot((a.x - b.x) * w, (a.y - b.y) * h); }
  /* what the points say. yaw in degrees, plus = turned to the person's own left */
  function look(l, w, h) {
    if (!l || l.length < 468) return null;
    var r = l[234], f = l[454], x0 = 1, x1 = 0, y0 = 1, y1 = 0; l.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    var eye = function (a, b, c, d) { return dist(l[a], l[b], w, h) / Math.max(1, dist(l[c], l[d], w, h)); }, mw = Math.max(1, dist(l[61], l[291], w, h));
    return {yaw: Math.atan2((f.z || 0) - (r.z || 0), f.x - r.x) * 180 / Math.PI, gap: dist(l[13], l[14], w, h) / mw, wide: mw / Math.max(1, dist(r, f, w, h)), eyes: Math.min(eye(159, 145, 33, 133), eye(386, 374, 362, 263)),
      size: (y1 - y0) * h / Math.max(1, Math.min(w, h) * 1.25), x: (x0 + x1) / 2, y: (y0 + y1) / 2, nose: {x: l[1].x, y: l[1].y}, cut: x0 < 0.005 || x1 > 0.995 || y0 < 0.005 || y1 > 0.995};
  }
  /* which picture of the ring this pose is, '' = none */
  function bin(m) { var a = Math.abs(m.yaw), side = m.yaw > 0 ? 'left' : 'right'; return a <= MIN.front ? 'front' : a >= MIN.half[0] && a <= MIN.half[1] ? 'half-' + side : a >= MIN.side ? 'side-' + side : ''; }
  /* a moment of the live picture against the step -> {take: key} or {say: what to do, turn: -1|0|1}. had: the ring's pictures so far */
  function judge(step, m, o) {
    o = o || {}; if (!m) return {say: step.id === 'ring' && (o.had || []).indexOf('front') >= 0 ? 'lost' : 'noface'};
    if (o.light != null && o.light < MIN.dark) return {say: 'dark'};
    if (m.size < (step.near ? MIN.near : MIN.far)) return {say: step.near ? 'nearer' : 'near'};
    if (step.id === 'ring') {
      var had = o.had || [], k = bin(m), left = RING.filter(function (x) { return had.indexOf(x) < 0; }); if (!left.length) return {done: true};
      if (k && had.indexOf(k) < 0 && (k !== 'front' || (m.gap < 0.12 && m.eyes > 0.16))) return {take: k};
      if (left[0] === 'front') return {say: 'front', turn: 0};
      return /left$/.test(left[0]) ? {say: 'turnL', turn: 1} : {say: 'turnR', turn: -1};
    }
    if (Math.abs(m.yaw) > 14) return {say: 'front', turn: 0};
    if (m.cut) return {say: 'back'};
    /* a smile makes the mouth wider than it was in the front picture (o.wide); lips a little apart are no smile */
    if (step.id === 'smile') return m.gap >= 0.1 && m.gap <= 0.4 && !(o.wide > 0 && m.wide < o.wide * 1.1) ? {take: 'smile'} : {say: 'smile'};
    if (step.id === 'open') return m.gap >= 0.42 ? {take: 'open'} : {say: 'open'};
    return m.eyes >= 0.2 ? {take: 'eyes'} : {say: 'eyes'};
  }
  function still(a, b, much) { return !!a && !!b && Math.hypot(a.nose.x - b.nose.x, a.nose.y - b.nose.y) <= (much || MIN.move); }
  /* the part of the picture that is kept, in its own pixels -> {x, y, w, h}; the whole one for everything else */
  function part(k, l, w, h) {
    var all = {x: 0, y: 0, w: w, h: h}, box = function (cx, cy, bw, bh) { bw = Math.min(bw, w); bh = Math.min(bh, h); return {x: Math.round(Math.max(0, Math.min(w - bw, cx - bw / 2))), y: Math.round(Math.max(0, Math.min(h - bh, cy - bh / 2))), w: Math.round(bw), h: Math.round(bh)}; };
    if (!l || l.length < 468) return all; var mid = function (a, b) { return {x: (l[a].x + l[b].x) / 2 * w, y: (l[a].y + l[b].y) / 2 * h}; }, c, s, face = Math.abs(l[152].y - l[10].y) * h;
    if (k === 'teeth' || k === 'teeth-open') { c = mid(13, 14); s = dist(l[61], l[291], w, h) * 1.7; return box(c.x, c.y, s, Math.max(s * 0.62, dist(l[13], l[14], w, h) * 1.8)); }
    if (k === 'eyes') { c = mid(33, 263); s = dist(l[33], l[263], w, h) * 1.45; return box(c.x, c.y, s, s * 0.42); }
    if (k === 'skin-left' || k === 'skin-right') { c = l[k === 'skin-left' ? 425 : 205]; s = face * 0.36; return box(c.x * w, c.y * h, s, s); }
    return all;
  }
  /* a list as it is stored: known pictures only, each once, in the order of ALL */
  function clean(list) { var by = {}; (Array.isArray(list) ? list : []).forEach(function (x) { if (x && ALL.indexOf(x.k) >= 0 && x.name) by[x.k] = x; }); return ALL.filter(function (k) { return by[k]; }).map(function (k) { return by[k]; }); }
  /* new pictures over the old ones: a new face scan replaces the whole face, body or hands their own. only: pictures taken one by one replace
     just themselves */
  function merge(old, now, only) { var ks = now.map(function (x) { return x.k; }), face = !only && ks.indexOf('front') >= 0; return clean((old || []).filter(function (x) { return ks.indexOf(x.k) < 0 && !(face && FACE.indexOf(x.k) >= 0); }).concat(now)); }
  /* a cut-out is only worth keeping with the points of the face; without them it would be the whole picture under a wrong name */
  var CUT = ['teeth', 'teeth-open', 'eyes', 'skin-left', 'skin-right'];
  function missing(list) { var ks = (list || []).map(function (x) { return x.k; }); return FACE.filter(function (k) { return ks.indexOf(k) < 0; }); }
  /* by hand: seconds until the picture, for everything where the person cannot see the screen */
  function waitOf(k) { return /^body/.test(k) ? 10 : /left$|right$/.test(k) ? 3 : 0; }
  function ready(list) { var ks = (list || []).map(function (x) { return x.k; }); return ['front', 'teeth'].every(function (k) { return ks.indexOf(k) >= 0; }); }
  var api = {RING: RING, STEPS: STEPS, KEEP: KEEP, EXTRA: EXTRA, FACE: FACE, ALL: ALL, MIN: MIN, look: look, bin: bin, judge: judge, still: still, part: part, clean: clean, merge: merge, ready: ready, CUT: CUT, missing: missing, waitOf: waitOf};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.StudioScanCore = api;
})(this);
