/* studio/review-core.js (30 Dec 2026, night, Emmanuel, voice call): the Tinder-style picture check, the part that needs
   no screen (studio/handoff.js draws it inside the job page; tests/studio-review-20261230.test.cjs runs this):
   - the preview's stills in the order of the video, and the person's marks on them: right = keep, down = wrong;
   - what may happen from the marks: Retry sends exactly the wrong slots (never a kept one), Approve is blocked while
     a marked-wrong picture is still in the set, and skipping the check is the plain Approve with no marks at all;
   - the content signature: everything kept and everything marked wrong, per picture slot, counted across videos and
     summed into one short text. It is kept on the phone, shown in the app ("Using your saved style"), sent with every
     new job (connect-core puts it into the payload and its rules), and can be viewed and forgotten there.
   The official video is image-to-video from these very pictures: a wrong picture here is a wrong video later, and the
   video step does not fix it. That is why the check stands before Approve, and why Retry remakes pictures only. */
(function (W) {
  'use strict';
  if (W.StudioReviewCore) return;
  function s(v) { return String(v == null ? '' : v); }
  function rank(n) { var m = /^still-(\d{1,2})\./.exec(s(n)); return m ? +m[1] : /^still-/.test(s(n)) ? 50 : 60; }
  function isStill(n) { return /^still-/.test(s(n)); }
  /* the stills of a job's files, in the order of the video */
  function slots(files) {
    return (Array.isArray(files) ? files : []).filter(function (f) { return f && isStill(f.name); })
      .map(function (f, i) { return [rank(f.name), i, f]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  /* marks: {file name: 'keep' | 'wrong'} -> the state of the check */
  function state(files, marks) {
    var l = slots(files), m = marks || {}, kept = [], wrong = [], open = [];
    l.forEach(function (f) { (m[f.name] === 'keep' ? kept : m[f.name] === 'wrong' ? wrong : open).push(f.name); });
    return {total: l.length, kept: kept, wrong: wrong, open: open, allMarked: l.length > 0 && !open.length,
      canRetry: wrong.length > 0, approveBlocked: wrong.length > 0};
  }
  /* what Retry sends: exactly the wrong slots, in the order of the video, nothing else */
  function retrySlots(files, marks) { return state(files, marks).wrong; }
  function mark(marks, name, what) { var m = Object.assign({}, marks || {}); if (what === 'keep' || what === 'wrong') m[name] = what; else delete m[name]; return m; }

  /* ---------- the content signature: kept vs wrong, counted per picture slot ---------- */
  var SIG_MAX = 600;
  function sigNew() { return {jobs: 0, kept: {}, wrong: {}}; }
  function sigOf(x) {
    var o = sigNew(); if (!x || typeof x !== 'object') return o; o.jobs = Math.max(0, Math.round(+x.jobs) || 0);
    ['kept', 'wrong'].forEach(function (k) { var src = x[k] && typeof x[k] === 'object' ? x[k] : {}; Object.keys(src).forEach(function (n) { if (isStill(n)) { var v = Math.round(+src[n]) || 0; if (v > 0) o[k][n] = Math.min(v, 999); } }); });
    return o;
  }
  /* one finished check flows in: the kept pictures of an approved set, the wrong ones of a retry */
  function sigAdd(sig, kept, wrong) {
    var o = sigOf(sig);
    (kept || []).forEach(function (n) { if (isStill(n)) o.kept[n] = Math.min(999, (o.kept[n] || 0) + 1); });
    (wrong || []).forEach(function (n) { if (isStill(n)) o.wrong[n] = Math.min(999, (o.wrong[n] || 0) + 1); });
    if ((kept || []).length || (wrong || []).length) o.jobs++;
    return o;
  }
  function sigCount(sig, k) { var o = sigOf(sig); return Object.keys(o[k]).reduce(function (a, n) { return a + o[k][n]; }, 0); }
  function topOf(map, n) { return Object.keys(map).sort(function (a, b) { return map[b] - map[a] || rank(a) - rank(b); }).slice(0, n); }
  /* the one short text that goes with every new job: what this person's pictures are, slot by slot */
  function sigText(sig) {
    var o = sigOf(sig); if (!o.jobs) return '';
    var parts = ['From ' + o.jobs + (o.jobs === 1 ? ' earlier video' : ' earlier videos') + ' this person checked picture by picture.'];
    var k = topOf(o.kept, 4); if (k.length) parts.push('Kept again and again: ' + k.map(function (n) { return n + ' (' + o.kept[n] + 'x)'; }).join(', ') + '.');
    var w = topOf(o.wrong, 4); if (w.length) parts.push('Marked wrong: ' + w.map(function (n) { return n + ' (' + o.wrong[n] + 'x)'; }).join(', ') + ': in the next job, look hardest at exactly these places (the same places in the order of the pictures) and make them right the first time.');
    return parts.join(' ').slice(0, SIG_MAX);
  }
  /* the signature lives on this phone (like the marks): read and written here, nowhere else */
  var SIGKEY = 'lowi.studio.sig.v1';
  function store() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; } }
  function sigLoad() { var st = store(); try { return sigOf(st ? JSON.parse(st.getItem(SIGKEY) || 'null') : null); } catch (e) { return sigNew(); } }
  function sigSave(sig) { var st = store(); try { if (st) st.setItem(SIGKEY, JSON.stringify(sigOf(sig))); } catch (e) { } return sigOf(sig); }
  function sigTextStored() { return sigText(sigLoad()); }
  W.StudioReviewCore = {slots: slots, state: state, retrySlots: retrySlots, mark: mark, isStill: isStill,
    sigNew: sigNew, sigOf: sigOf, sigAdd: sigAdd, sigCount: sigCount, sigText: sigText,
    sigLoad: sigLoad, sigSave: sigSave, sigTextStored: sigTextStored, SIGKEY: SIGKEY};
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.StudioReviewCore;
