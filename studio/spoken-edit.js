/* LOWiSPIKE Studio > Spoken > Edit: the auto-edit brain (1 Dec 2026). Emmanuel: "Since it already can detect everything I said, it should
   already mark all the filler words and all the pauses, so I can automatically remove them ... an auto edit button that I click on and it
   literally just cuts my video perfectly. Cuts out all the mistakes. If I repeat a section but said it badly, it detects that and picks the
   one where I said it better ... Record the video, click edit, click auto-edit, it makes it perfect, then save and move on."
   Pure functions, no screen and no network: the words (with times) come from studio-ai "transcribe" and the speech pieces from the
   phone's own loudness finder (spoken.js islands()). Nothing here calls an AI, so an auto-edit costs nothing extra.
   - fillers: äh/ähm/uh/um ... always; also/halt/like/you know ... only when they stand alone (their own phrase, at a phrase start next to a hard filler,
     or in a phrase the transcriber marked as filler / false start), so a real "also" in a sentence stays.
   - pauses: silence between two speech pieces longer than PAUSE s is shortened to a natural gap (GAP s), never a hard jump cut.
   - stutters: the same word twice in a row ("ich ich"), or a broken word ("ver- verstanden"): the first one goes.
   - retakes: a stretch that is said again right after ("das Problem ist | das Problem ist, dass Leute ..."). The earlier, broken one goes;
     when both are complete, the cleaner take stays (fewer fillers, stutters and long pauses); on a tie the later one, like Descript.
   Times are seconds in the original recording; a cut is [start, end]. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StudioSpokenEdit = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var PAUSE = 0.45, GAP = 0.12, LEAD = 0.15, TAIL = 0.3, WIN = 14;
  var HARD = ' äh ähm ääh ähh äähm öh öhm öhh hm hmm hmmm mhm uh uhh uhm um umm uhum er erm ehm eh em ehh ahm ähem ';
  var SOFT = ' also halt quasi sozusagen irgendwie naja genau eben ja like so well basically literally actually okay ok right este pues bueno ';
  var SOFT2 = ['you know', 'i mean', 'kind of', 'sort of', 'weißt du', 'weisst du', 'o sea', 'ich meine'];
  function norm(w) { return String(w || '').toLowerCase().replace(/[^\p{L}\p{N}'-]+/gu, '').replace(/^[-']+|[-']+$/g, ''); }
  function isHard(w) { var n = norm(w); return !!n && HARD.indexOf(' ' + n + ' ') >= 0; }
  function isSoft(w) { var n = norm(w); return !!n && SOFT.indexOf(' ' + n + ' ') >= 0; }
  function broken(w) { return /[-–—]$/.test(String(w || '').replace(/[.,!?…]+$/, '')) && norm(w).length > 0; }

  /* which words are fillers: index -> true */
  function fillers(words) {
    var out = {}, n = words.length, byG = {};
    words.forEach(function (w, i) { if (w.g != null) (byG[w.g] = byG[w.g] || []).push(i); });
    for (var i = 0; i < n; i++) if (isHard(words[i].t)) out[i] = true;
    /* two-word soft fillers ("you know") */
    for (var j = 0; j + 1 < n; j++) {
      var pair = norm(words[j].t) + ' ' + norm(words[j + 1].t);
      if (SOFT2.indexOf(pair) >= 0) {
        if (alone(j, j + 1)) { out[j] = true; out[j + 1] = true; }
      }
    }
    for (var k = 0; k < n; k++) if (!out[k] && isSoft(words[k].t) && alone(k, k)) out[k] = true;
    return out;
    /* a soft filler counts only when it stands alone: its phrase holds nothing else (but fillers), it touches a hard filler, or the
       transcriber marked its phrase as a filler / false start */
    function alone(a, b) {
      var w = words[a];
      if (w.f) return true;
      var start = a === 0 || w.g !== words[a - 1].g || w.s - words[a - 1].e >= 0.25 || isHard(words[a - 1].t);
      if (start && ((a > 0 && isHard(words[a - 1].t)) || (b + 1 < n && isHard(words[b + 1].t)))) return true;   /* "also äh ...", "äh halt ..."; not "I like uh pizza" */
      var g = w.g != null ? byG[w.g] : null;
      if (g && g.every(function (x) { return (x >= a && x <= b) || isHard(words[x].t) || isSoft(words[x].t); }) && g.length <= (b - a + 1) + 1) return true;
      return false;
    }
  }

  /* long silences between the speech pieces -> the part to cut, leaving GAP s of air on each side (a natural gap, no jump cut) */
  function pauses(pieces, dur, words) {
    var out = [];
    if (pieces && pieces.length) {
      var P = pieces.slice().sort(function (a, b) { return a.s - b.s; });
      if (P[0].s > LEAD + 0.25) out.push({s: 0, e: P[0].s, cut: [0, P[0].s - LEAD], lead: true});
      for (var i = 0; i + 1 < P.length; i++) { var a = P[i].e, b = P[i + 1].s; if (b - a >= PAUSE) out.push({s: a, e: b, cut: [a + GAP, b - GAP]}); }
      var last = P[P.length - 1].e; if (dur && dur - last > TAIL + 0.25) out.push({s: last, e: dur, cut: [last + TAIL, dur], tail: true});
    } else if (words && words.length) {
      /* no sound to measure (rare): the gaps between the words */
      for (var j = 0; j + 1 < words.length; j++) { var x = words[j].e, y = words[j + 1].s; if (y - x >= PAUSE + 0.15) out.push({s: x, e: y, cut: [x + GAP + 0.08, y - GAP - 0.08]}); }
    }
    return out.filter(function (p) { return p.cut[1] - p.cut[0] > 0.04; });
  }

  /* stutters: "ich ich" (the first goes), "ver- verstanden" (the broken one goes). Real doubles ("sehr sehr", "no no") stay. */
  var DOUBLE = ' sehr very no nein ja yes ha haha bye tschüss really so okay ok go come mal ';
  function stutters(words, fil) {
    var out = {};
    var next = function (i) { for (var k = i + 1; k < words.length; k++) if (!fil[k]) return k; return -1; };
    for (var i = 0; i < words.length; i++) {
      if (fil[i]) continue; var j = next(i); if (j < 0) break;
      var a = norm(words[i].t), b = norm(words[j].t); if (!a || !b) continue;
      if (words[j].s - words[i].e > 1.2) continue;
      if (a === b && DOUBLE.indexOf(' ' + a + ' ') < 0) out[i] = true;
      else if (broken(words[i].t) && b.indexOf(a.replace(/-+$/, '')) === 0 && a.replace(/-+$/, '').length < b.length) out[i] = true;
    }
    return out;
  }

  /* retakes on the clean word stream (no fillers, no stutters) */
  function retakes(words, fil, stu, pieces) {
    var idx = [], tok = [];
    words.forEach(function (w, i) { if (!fil[i] && !stu[i] && norm(w.t)) { idx.push(i); tok.push(norm(w.t)); } });
    var gapBefore = function (k) { if (k <= 0) return 9; var a = words[idx[k - 1]], b = words[idx[k]]; return b.s - a.e; };
    var boundary = function (k) {   /* a restart begins a phrase, follows a pause or a filler / stutter */
      if (k <= 0) return true; var i = idx[k], p = idx[k - 1];
      if (words[i].g != null && words[i].g !== words[p].g) return true;
      if (gapBefore(k) >= 0.25) return true;
      for (var x = p + 1; x < i; x++) if (fil[x] || stu[x]) return true;
      return false;
    };
    var runLen = function (k) { var n = 1; while (k + n < tok.length && gapBefore(k + n) < 0.45 && !done(words[idx[k + n - 1]].t)) n++; return n; };
    var done = function (w) { return /[.!?\u2026]['"\u201d\u00bb]?$/.test(String(w || '')); };   /* a finished sentence is no broken take */
    var bad = function (a, b) {   /* how rough the words a..b (indices into words) were said */
      var s = 0; for (var x = a; x <= b; x++) { if (fil[x]) s += 1; if (stu[x]) s += 1.5; if (words[x].f) s += 1; if (x > a && words[x].s - words[x - 1].e >= 0.7) s += 0.5; }
      return s;
    };
    var out = [], p = 0;
    while (p < tok.length) {
      if (!boundary(p)) { p++; continue; }
      var hit = null;
      for (var q = p + 1; q < tok.length && words[idx[q]].s - words[idx[p]].s <= WIN; q++) {
        var A = q - p, L = 0; while (q + L < tok.length && p + L < q && tok[p + L] === tok[q + L]) L++;
        if (L < 2 && !(L === 1 && A === 1 && tok[p].length >= 4)) continue;
        var M = A - L, qb = boundary(q);
        if (!qb && !(M === 0 && A <= 4)) continue;
        var ok = false, why = '';
        if (M === 0) { ok = true; why = 'restart'; }
        else if (M <= 2 && words[idx[q - 1]].f) { ok = true; why = 'false'; }
        else if (M === 1 && !done(words[idx[q - 1]].t) && gapBefore(q) >= 0.3 && runLen(q) >= A + 2) { ok = true; why = 'false'; }
        else if (M === 1 && broken(words[idx[q - 1]].t)) { ok = true; why = 'false'; }
        if (ok) { hit = {p: p, q: q, A: A, L: L, why: why}; break; }
      }
      if (!hit) { p++; continue; }
      var e0 = idx[hit.p], e1 = idx[hit.q] - 1;      /* the earlier take, with the fillers inside it */
      var keepLater = true;
      if (hit.L === hit.A && hit.why === 'restart' && hit.A >= 3) {
        /* both takes complete: compare them; the later take is the same number of clean words from q */
        var l0 = idx[hit.q], l1 = idx[Math.min(tok.length - 1, hit.q + hit.A - 1)];
        var laterEndsHere = hit.q + hit.A >= tok.length || gapBefore(hit.q + hit.A) >= 0.25 || words[idx[hit.q + hit.A]].g !== words[l1].g;
        if (laterEndsHere && bad(l0, l1) > bad(e0, e1)) {
          keepLater = false;
          var lEnd = l1; while (lEnd + 1 < words.length && (fil[lEnd + 1] || stu[lEnd + 1])) lEnd++;
          out.push({from: l0, to: lEnd, keepFrom: e0, keepTo: e1, why: 'worse'});
        }
      }
      if (keepLater) out.push({from: e0, to: e1, keepFrom: idx[hit.q], keepTo: idx[Math.min(tok.length - 1, hit.q + Math.max(hit.L, 1) - 1)], why: hit.why});
      p = keepLater ? hit.q : hit.q + hit.A;
    }
    return out;
  }

  /* move a cut edge to the quietest moment close by (20 ms loudness steps), so a cut never clips a sound in half */
  function snap(tm, rms, step, span) {
    if (!rms || !rms.length) return tm; step = step || 0.02; span = span == null ? 0.1 : span;
    var c = Math.round(tm / step), r = Math.round(span / step), best = c, bv = Infinity;
    for (var k = Math.max(0, c - r); k <= Math.min(rms.length - 1, c + r); k++) { var v = rms[k] + Math.abs(k - c) * 1e-6; if (v < bv) { bv = v; best = k; } }
    return best * step;
  }

  /* the cut for a run of words a..b: from the start of a to the start of the next kept word (the small breath after it goes too),
     but never into a long pause (that one is shortened by the pause rule) */
  function wordCut(words, a, b, rms) {
    var s = words[a].s, n = words[b + 1], e = n && n.s - words[b].e < 0.45 ? n.s : words[b].e + 0.06;
    var p = words[a - 1]; if (p && s - p.e > 0.45) s = Math.max(p.e + 0.06, s - 0.06);
    return [Math.min(words[a].s, snap(s, rms, 0.02, 0.06)), Math.max(words[b].e, snap(e, rms, 0.02, 0.06))];   /* the snapped edge never uncovers the word itself */
  }

  function runs(map, words) { var out = [], a = -1; for (var i = 0; i <= words.length; i++) { if (i < words.length && map[i]) { if (a < 0) a = i; } else if (a >= 0) { out.push([a, i - 1]); a = -1; } } return out; }

  /* everything, for the marks in the transcript and the one-tap buttons */
  function analyze(words, pieces, dur, rms) {
    words = words || []; var fil = fillers(words), stu = stutters(words, fil), rt = retakes(words, fil, stu, pieces), ps = pauses(pieces, dur, words);
    var fCuts = runs(fil, words).map(function (r) { return wordCut(words, r[0], r[1], rms); });
    var sCuts = runs(stu, words).map(function (r) { return wordCut(words, r[0], r[1], rms); });
    var rCuts = rt.map(function (r) { return wordCut(words, r.from, r.to, rms); });
    var retake = {}; rt.forEach(function (r) { for (var x = r.from; x <= r.to; x++) retake[x] = true; });
    return {fil: fil, stu: stu, retake: retake, takes: rt, pauses: ps,
      cuts: {fillers: fCuts, pauses: ps.map(function (p) { return p.cut; }), stutters: sCuts, retakes: rCuts},
      count: {fillers: Object.keys(fil).length, pauses: ps.length, stutters: Object.keys(stu).length, retakes: rt.length}};
  }
  /* auto-edit: all of it at once */
  function autoCuts(an) { return merge([].concat(an.cuts.fillers, an.cuts.pauses, an.cuts.stutters, an.cuts.retakes)); }
  function merge(list) {
    var all = list.filter(function (c) { return c && c[1] - c[0] > 0.04; }).map(function (c) { return [c[0], c[1]]; }).sort(function (a, b) { return a[0] - b[0]; }), m = [];
    all.forEach(function (c) { var l = m[m.length - 1]; if (l && c[0] <= l[1] + 0.02) l[1] = Math.max(l[1], c[1]); else m.push(c); });
    return m;
  }
  return {analyze: analyze, autoCuts: autoCuts, merge: merge, fillers: fillers, stutters: stutters, retakes: retakes, pauses: pauses, snap: snap, norm: norm, PAUSE: PAUSE, GAP: GAP};
});
