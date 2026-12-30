/* studio/school-core.js (20 Dec 2026, Creator School): the plain rules of the School, no page and no network, so tests run them.
   Emmanuel, 19 Dec 2026: "people are always going to buy knowledge ... your own video school ... you buy it once and you own the keys
   forever to everything." / "Creator Studio is for content creation. Creator School is for money making."
   - video(url): how a lesson's media link plays (video, or a voice-note audio file) inside the page (an unlisted YouTube or Vimeo link, or a video file), else a link;
   - modules(lessons): the lessons under their module titles, numbered 1..n over the whole School;
   - progress(lessons, done): how many are done and which one is next (done lives on the phone);
   - button(state): the ONE main button of the front page and the smaller one under it;
   - price(cents, currency, lang), mins(secs), lesson(form): what the owner typed, checked before it is sent. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.StudioSchoolCore = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CUR = ['eur', 'usd', 'gbp', 'chf'];
  function str(v) { return String(v == null ? '' : v); }
  /* {kind: 'youtube' | 'vimeo' | 'file' | 'link' | '', src}. src of youtube/vimeo is the player address for an <iframe>. Only https. */
  function video(url) {
    var u = str(url).trim(), m;
    if (!/^https:\/\/[^\s<>"']+$/i.test(u)) return {kind: '', src: ''};
    m = /^https:\/\/(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/.exec(u) || /^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/.exec(u);
    if (m) return {kind: 'youtube', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&playsinline=1&rel=0&modestbranding=1'};
    m = /^https:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{5,12})(?:\/([0-9a-f]{6,20}))?(?:[?#]([^#]*))?/.exec(u);
    if (m) { var h = m[2] || (/(?:^|&)h=([0-9a-f]{6,20})/.exec(m[3] || '') || [])[1] || ''; return {kind: 'vimeo', src: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&playsinline=1' + (h ? '&h=' + h : '')}; }
    if (/^https:\/\/[^?#]+\.(mp4|m4v|webm|mov)(?:[?#]|$)/i.test(u)) return {kind: 'file', src: u};
    if (/^https:\/\/[^?#]+\.(mp3|m4a|aac|ogg|wav)(?:[?#]|$)/i.test(u)) return {kind: 'audio', src: u};
    return {kind: 'link', src: u};
  }
  /* [{name, lessons: [lesson + {n}]}]: lessons that follow each other with the same module title sit together */
  function modules(lessons) {
    var out = [], cur = null;
    (Array.isArray(lessons) ? lessons : []).forEach(function (l, i) {
      var name = str(l && l.module).trim(), x = {}; for (var k in l) x[k] = l[k]; x.n = i + 1;
      if (!cur || cur.name !== name) { cur = {name: name, lessons: []}; out.push(cur); }
      cur.lessons.push(x);
    });
    return out;
  }
  /* done = {lessonId: time}. next = the first lesson the person may open and has not done; null when there is none */
  function progress(lessons, done) {
    var l = Array.isArray(lessons) ? lessons : [], d = done || {}, n = 0, next = null;
    l.forEach(function (x) { if (d[x.id]) n++; else if (!next && x.open) next = x; });
    return {done: n, total: l.length, next: next};
  }
  /* keep only what belongs to lessons that still exist */
  function prune(done, lessons) { var o = {}, d = done || {}; (lessons || []).forEach(function (x) { if (d[x.id]) o[x.id] = d[x.id]; }); return o; }
  /* s = {lessons, done, member, owner, signed, selling, wished}
     -> {main, second}: add | continue | start | again | free | buy | signin | wish | wished | '' */
  function button(s) {
    s = s || {}; var l = Array.isArray(s.lessons) ? s.lessons : [], p = progress(l, s.done);
    if (!l.length && s.owner) return {main: 'add', second: ''};
    if (s.member || s.owner) return {main: !l.length ? '' : p.next ? (p.done ? 'continue' : 'start') : 'again', second: ''};
    if (!l.length) return {main: '', second: ''};
    if (l[0].open && !(s.done || {})[l[0].id]) return {main: 'free', second: 'join'};
    return {main: 'join', second: ''};   /* 30 Dec 2026: the School is part of the Creator Studio's monthly subscription, never sold on its own */
  }
  function price(cents, currency, lang) {
    var c = str(currency).toLowerCase(), n = (Number(cents) || 0) / 100; if (!(n > 0) || CUR.indexOf(c) < 0) return '';
    try { return n.toLocaleString(lang === 'de' ? 'de-DE' : lang === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: c.toUpperCase(), minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2}); } catch (e) { return c.toUpperCase() + ' ' + n; }
  }
  /* whole minutes, at least 1 when there is any length; 0 = unknown, nothing is shown */
  function mins(secs) { var s = Number(secs) || 0; return s > 0 ? Math.max(1, Math.round(s / 60)) : 0; }
  /* 29 Dec 2026 (the bento box): 42 -> "0:42", '' without a length; the tiles of one chapter on six columns: rows of three, and never a
     single tile left alone in a row (4 = 2 + 2, 5 = 3 + 2, 7 = 3 + 2 + 2); "Module 1 · Start clean" -> "Start clean" */
  function clock(secs) { var s = Math.floor(Number(secs) || 0); return s > 0 ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) : ''; }
  function spans(n) { var o = [], k = Math.max(0, n | 0), halves = k === 1 ? 0 : k % 3 === 1 ? 4 : k % 3 === 2 ? 2 : 0, i; if (k === 1) return [6]; for (i = 0; i < k; i++) o.push(i < k - halves ? 2 : 3); return o; }
  function chapter(name) { return str(name).replace(/^\s*(?:module|modul|m\u00f3dulo)\s*\d+\s*[\u00b7:.\-]?\s*/i, '').trim() || str(name).trim(); }
  /* 30 Dec 2026: the lessons in German and Spanish. The server keeps one text per lesson, the English one; words (studio/school-words.js)
     holds the translations by the English title, with h = the sum of the English text they translate. A lesson is shown translated only
     while it still says that text; one the owner has rewritten shows the owner's own words. A locked lesson comes without its text, then
     the title decides. x.own = the lesson as the server sent it (the owner's form edits that one). The voice note of the language is the
     file next to the English one: school-audio/de/lesson-3.mp3. */
  function sum(s) { var t = str(s).replace(/\s+/g, ' ').trim(), h = 0x811c9dc5, i; for (i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return h; }
  function local(x, words, lang) {
    var w = x && words && Object.prototype.hasOwnProperty.call(words, str(x.title)) ? words[str(x.title)] : null, l = w && w[lang], o = {}, k; if (!l) return x;
    var st = Array.isArray(x.steps) ? x.steps : [], full = !!str(x.body).trim() || st.length > 0;
    if (full && sum(str(x.body) + '\n' + st.join('\n')) !== w.h) return x;
    for (k in x) o[k] = x[k];
    o.own = x; o.title = l.t; if (full) { o.body = l.b; o.steps = l.s.slice(); }
    if (l.secs) { o.secs = l.secs; if (x.video) o.video = str(x.video).replace(/\/school-audio\/(lesson-\d+\.mp3)$/, '/school-audio/' + lang + '/$1'); }
    return o;
  }
  /* the owner's form -> {ok, lesson} or {ok: false, why: 'title' | 'video'} */
  function lesson(f) {
    f = f || {}; var title = str(f.title).replace(/\s+/g, ' ').trim().slice(0, 120); if (!title) return {ok: false, why: 'title'};
    var v = str(f.video).trim().slice(0, 500); if (v && !video(v).kind) return {ok: false, why: 'video'};
    var m = Number(str(f.minutes).replace(',', '.')) || 0, steps = str(f.steps).split(/\n+/).map(function (x) { return x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim().slice(0, 200); }).filter(Boolean).slice(0, 12);
    var o = {module: str(f.module).replace(/\s+/g, ' ').trim().slice(0, 80), title: title, body: str(f.body).replace(/\r\n?/g, '\n').trim().slice(0, 4000), video: v, secs: Math.max(0, Math.min(86400, Math.round(m * 60))), steps: steps};
    if (f.id) o.id = str(f.id);
    return {ok: true, lesson: o};
  }
  /* move one id one place up (-1) or down (+1); the same list back when it cannot move */
  function move(ids, id, by) { var a = (ids || []).slice(), i = a.indexOf(id), j = i + (by < 0 ? -1 : 1); if (i < 0 || j < 0 || j >= a.length) return a; a[i] = a[j]; a[j] = id; return a; }
  return {CUR: CUR, video: video, modules: modules, progress: progress, prune: prune, button: button, price: price, mins: mins, clock: clock, spans: spans, chapter: chapter, sum: sum, local: local, lesson: lesson, move: move};
});
