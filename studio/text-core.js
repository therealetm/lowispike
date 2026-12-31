/* studio/text-core.js (30 Dec 2026, night, Emmanuel, side chat): the text picker, the part that needs no screen
   (studio/handoff.js draws it inside the job page; tests/studio-text-20261230-picker.test.cjs runs this):
   - a spoken text as numbered segments (one sentence or line each): what the picker shows, and what "Copy one by
     one" walks through, in order, never skipping;
   - how long the words take spoken (the picker's seconds, an estimate and named as one);
   - which text is the current one: the locked pick first, then the words of the preview that is here, then the
     source script Muse would use — and who it is copied from. The user always sees this before a preview is
     made from it; Muse's first pick is a suggestion, not a silent decision. */
(function (W) {
  'use strict';
  if (W.StudioTextCore) return;
  function s(v) { return String(v == null ? '' : v); }
  /* one segment per line: line breaks first, then sentences */
  function segments(text) {
    var out = [];
    s(text).replace(/\r/g, '').split('\n').forEach(function (line) {
      line = line.trim(); if (!line) return;
      var parts = line.match(/[^.!?…]+[.!?…]+["”']?|[^.!?…]+$/g) || [line];
      parts.forEach(function (p) { p = p.trim(); if (p) out.push(p); });
    });
    return out;
  }
  function words(text) { var m = s(text).trim().match(/\S+/g); return m ? m.length : 0; }
  /* spoken at the Studio's own pace (connect-core PICK.perSec = 2.5 words a second) */
  function seconds(text) { var n = words(text); return n ? Math.max(3, Math.round(n / 2.5)) : 0; }
  /* the copy-one-by-one walk: tap i times -> segment i; past the end it starts again */
  function copyStep(step, total) { total = Math.max(0, Math.round(+total) || 0); if (!total) return {i: 0, done: true}; var i = Math.max(0, Math.round(+step) || 0); return i >= total ? {i: 0, done: true, next: 0} : {i: i, done: false, next: i + 1}; }
  /* who a script is: "Name @handle", the name alone, or the handle alone */
  function who(x) { x = x || {}; var n = s(x.creator).replace(/@[\w.]+/g, '').trim(), h = s(x.handle) || (/@[\w.]+/.exec(s(x.creator)) || [''])[0]; return n && h && n.toLowerCase().indexOf(h.slice(1).toLowerCase()) < 0 ? n + ' ' + h : n || h || s(x.creator); }
  function platform(link) { return /instagram/i.test(s(link)) ? 'Instagram' : /tiktok/i.test(s(link)) ? 'TikTok' : /youtu/i.test(s(link)) ? 'YouTube' : ''; }
  /* are these the same words? six of ten different words of the shorter text stand in the other one */
  function same(a, b) {
    var set = function (v) { var o = {}; (s(v).toLowerCase().match(/[\p{L}\p{N}']+/gu) || []).forEach(function (w) { o[w] = 1; }); return o; }, x = set(a), y = set(b), kx = Object.keys(x), ky = Object.keys(y);
    if (kx.length > ky.length) { var z = kx; kx = ky; ky = z; y = x; } return kx.length > 2 && kx.filter(function (w) { return y[w]; }).length >= kx.length * .6;
  }
  /* the current text of a job, and its source: pick (locked) > the preview's own words > the source script.
     job: the page's job (payload.scripts in full, payload.pick, words = the preview's words, reports for the script id) */
  function current(job) {
    var p = (job && job.payload) || {}, reps = (job && job.reports) || {}, scripts = Array.isArray(p.scripts) ? p.scripts : [];
    var pick = p.pick && s(p.pick.words) ? p.pick : null;
    var usedId = pick ? s(pick.script_id) : s((reps.preview || {}).script || (reps.official || {}).script || '');
    var text = pick ? s(pick.words) : s(job && job.words), named = usedId ? scripts.filter(function (x) { return x && s(x.id) === usedId; })[0] || null : null;
    /* 31 Dec 2026 (Emmanuel: "the video that it wants me to watch is not even from the script"): before, the first script of the job stood
       here whenever nobody had said which one was used. Now a source is named only when it is one: the video the person picked, the script
       whose words these are, or the one the assistant named. Otherwise nobody is named. */
    var src = pick && pick.source && s(pick.source.id) === usedId ? pick.source : !text ? named || scripts[0] || null : scripts.filter(function (x) { return x && same(text, x.script); })[0] || named;
    if (!text && src) text = s(src.script);
    return {text: text, source: src, locked: !!pick, script_id: src ? s(src.id) : (pick ? s(pick.script_id) : ''),
      fromPreview: !pick && !!s(job && job.words), voice: s((reps.preview || {}).voice || (reps.official || {}).voice || '')};
  }
  W.StudioTextCore = {segments: segments, words: words, seconds: seconds, copyStep: copyStep, who: who, same: same, platform: platform, current: current};
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.StudioTextCore;
