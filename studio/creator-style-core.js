/* studio/creator-style-core.js (16 Dec 2026, Emmanuel: "There's one creator in the swipe file. I want to be able to select him so that
   now when I paste in my text, doesn't matter what it is, it will convert it into something he would write ... it will look at the
   swipe ... extract all of his videos ... so now when it does create a text for us, it's more of in his style").
   The part of "Write like" that needs no screen (studio/creator-style.js draws it; tests/creator-style-20261216.test.cjs runs it):
   - who is in the Swipe file: creators grouped by @handle (a card without one: by its creator name), and the playlists;
   - the real examples sent with a text: text on screen first, then hooks, then how a video opens when spoken, each tier most-viewed
     first, trimmed, never the same line twice, at most 25;
   - which saved videos have no words yet, the queue that fetches them one after the other (studio-ai "words"), and the one text made
     of everything that was read (for Copy and the PDF);
   - the three options that come back, cleaned: no empty one, no double, never a sentence copied from an example.
   Later the same day (Emmanuel, after the first live try: "some of the text didn't even make sense ... where can I past link to his
   channel ... all of this upload on the background you know I can see like the loading thingy and how many"):
   - `near`: when a creator has fewer than 3 texts, the texts of the other creators in the playlist(s) that creator is saved in can go
     along as weaker background (only when the person switches it on);
   - "Add more videos": every video link in whatever was pasted (TikTok, Instagram; one per line or in the middle of other text), the
     profile links in it (a channel cannot be listed: the @name is kept so the videos are filed under that creator), and the queue of
     one creator's links that is worked off in the background (creator-style.js keeps it on the phone and runs it). */
(function (W) {
  'use strict';
  if (W.StudioStyleCore) return;
  var MAX_EX = 25, EX_LEN = 280, EX_ALL = 6000, NOTES = 2400, TRIED_MS = 7 * 864e5;
  function s(v) { return String(v == null ? '' : v); }
  function norm(v) { return s(v).replace(/\s+/g, ' ').trim(); }
  function low(v) { return norm(v).toLowerCase(); }
  /* line breaks are part of how somebody writes on screen: keep them, drop only the noise around them */
  function tidy(v) { return s(v).replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }
  function cut(v, n) { v = tidy(v); if (v.length <= n) return v; var c = v.slice(0, n), e = Math.max(c.lastIndexOf('\n'), c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); return (e > n * 0.5 ? c.slice(0, e + 1) : c.replace(/\s+\S*$/, '')).trim(); }
  function handleOf(x) {
    var h = norm(x && x.handle), m;
    if (!h) { m = /@[\w.]+/.exec(s(x && x.creator)); if (m) h = m[0]; }
    if (!h) { m = /tiktok\.com\/(@[\w.]+)/i.exec(s(x && x.link)); if (m) h = m[1]; }
    if (!h) return '';
    return ('@' + h.replace(/^@+/, '')).replace(/\.+$/, '');
  }
  function nameOf(x) { return norm(s(x && x.creator).replace(/@[\w.]+/g, '').replace(/[()]/g, ' ')); }
  function keyOf(x) { var h = handleOf(x); if (h) return 'h:' + h.toLowerCase(); var n = nameOf(x); return n ? 'n:' + n.toLowerCase() : ''; }
  function shown(sw) { return (Array.isArray(sw) ? sw : []).filter(function (x) { return x && x.id && !x.hide && !x.gone; }); }
  /* what is known about one video: the card's own fields first, then what "Get the words" read (kept on this phone) */
  function wordsOf(x, store) {
    var w = (store && store[x.id]) || {};
    return {o: tidy(x.onscreen || w.o), t: tidy(x.transcript || w.t), c: tidy(x.caption || w.c), h: tidy(x.hook)};
  }
  function hasWords(x, store) { var w = wordsOf(x, store); return !!(w.o || w.t); }
  function byViews(a, b) { return (+b.views || 0) - (+a.views || 0) || (+b.ts || 0) - (+a.ts || 0); }

  /* ---------- who can be chosen ---------- */
  function creators(sw, store) {
    var by = {}, out = [];
    shown(sw).forEach(function (x) {
      var k = keyOf(x); if (!k) return;
      var g = by[k]; if (!g) { g = by[k] = {key: k, k: k.charAt(0), id: k.slice(2), handle: handleOf(x), name: '', n: 0, top: 0, words: 0}; out.push(g); }
      g.n++; g.top = Math.max(g.top, +x.views || 0); if (hasWords(x, store)) g.words++;
      if (!g.name) g.name = nameOf(x);
    });
    out.forEach(function (g) { g.label = g.handle || g.name; });
    return out.sort(function (a, b) { return b.n - a.n || b.top - a.top || (a.label < b.label ? -1 : 1); });
  }
  function playlists(lists, sw, store) {
    var by = {}; shown(sw).forEach(function (x) { by[x.id] = x; });
    return (Array.isArray(lists) ? lists : []).filter(function (q) { return q && q.id && q.name; }).map(function (q) {
      var cs = (q.items || []).map(function (id) { return by[id]; }).filter(Boolean), top = 0, w = 0;
      cs.forEach(function (x) { top = Math.max(top, +x.views || 0); if (hasWords(x, store)) w++; });
      return {key: 'pl:' + q.id, k: 'pl', id: String(q.id), handle: '', name: norm(q.name), label: norm(q.name), n: cs.length, top: top, words: w};
    }).filter(function (g) { return g.n > 0; });
  }
  /* a kept choice {k: 'h' | 'n' | 'pl', id, name} -> its videos, most viewed first */
  function cardsOf(sel, sw, lists) {
    if (!sel || !sel.k || !sel.id) return [];
    var all = shown(sw), id = String(sel.id).toLowerCase();
    if (sel.k === 'pl') { var q = (Array.isArray(lists) ? lists : []).filter(function (z) { return z && String(z.id) === String(sel.id); })[0], ids = {}; if (!q) return []; (q.items || []).forEach(function (i) { ids[i] = 1; }); all = all.filter(function (x) { return ids[x.id]; }); }
    else all = all.filter(function (x) { return keyOf(x) === sel.k + ':' + id; });
    return all.slice().sort(byViews);
  }
  function selOf(g) { return g ? {k: g.k, id: g.id, name: g.label} : null; }
  function sameSel(a, b) { return !!a && !!b && a.k === b.k && String(a.id).toLowerCase() === String(b.id).toLowerCase(); }

  /* ---------- the real examples that go with a text ---------- */
  function exampleSet(cards, store, max) {
    max = Math.max(1, Math.min(MAX_EX, +max || MAX_EX));
    var list = [], seen = [], n = {screen: 0, hook: 0, said: 0}, len = 0, cs = (cards || []).slice().sort(byViews);
    var add = function (txt, tier) {
      txt = cut(txt, EX_LEN); var k = low(txt); if (!k || k.length < 4 || list.length >= max || len + txt.length > EX_ALL) return;
      for (var i = 0; i < seen.length; i++) if (seen[i] === k || seen[i].indexOf(k) >= 0 || (tier === 'screen' && k.indexOf(seen[i]) >= 0)) return;
      seen.push(k); list.push(txt); n[tier]++; len += txt.length;
    };
    cs.forEach(function (x) { add(wordsOf(x, store).o, 'screen'); });
    cs.forEach(function (x) { add(wordsOf(x, store).h, 'hook'); });
    cs.forEach(function (x) { var t = wordsOf(x, store).t; if (t) add(cut(t, 160), 'said'); });
    return {list: list, n: n, videos: cs.length};
  }
  function examples(cards, store, max) { return exampleSet(cards, store, max).list; }
  /* how the creator talks: the start of what is said in the most viewed videos (only when words were read) */
  function notes(cards, store, cap) {
    cap = +cap || NOTES; var out = [], len = 0;
    (cards || []).slice().sort(byViews).forEach(function (x) { var t = cut(wordsOf(x, store).t, 400); if (!t || t.length < 40 || len + t.length > cap) return; out.push(t); len += t.length + 5; });
    return out.join('\n---\n');
  }

  /* ---------- the videos of a creator that have no words yet ---------- */
  function linkKey(u) { return s(u).split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase(); }
  function videoLink(x) { var all = [x.link].concat(x.links || []); for (var i = 0; i < all.length; i++) if (/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(s(all[i]))) return s(all[i]); return ''; }
  function missing(cards, store, now) {
    now = now || Date.now(); var seen = {}, out = [];
    (cards || []).slice().sort(byViews).forEach(function (x) {
      var l = videoLink(x), k = linkKey(l), w = store && store[x.id];
      if (!l || seen[k] || hasWords(x, store)) return;
      if (w && w.none && now - (w.at || 0) < TRIED_MS) return;   /* read already: this video gave no words (a caption only) */
      seen[k] = 1; out.push({id: x.id, link: l});
    });
    return out;
  }
  /* reads the queue one video after the other. d.ai(link) -> Promise of studio-ai "words"; d.put(id, entry) keeps it at once, so a
     run that stops (the day's limit, the app closed) goes on later with what is still missing; d.step(done, n); d.stop() -> true ends it */
  function extract(queue, d) {
    var r = {n: queue.length, done: 0, got: 0, fail: 0, stop: ''}, i = 0;
    function next() {
      if (i >= queue.length || r.stop) return Promise.resolve(r);
      if (d.stop && d.stop()) { r.stop = 'stopped'; return Promise.resolve(r); }
      var q = queue[i++];
      return Promise.resolve().then(function () { return d.ai(q.link); }).then(function (j) {
        var e = {o: cut(j && j.onscreen, 1500), t: cut(j && j.transcript, 2000), c: cut(j && j.caption, 500), at: Date.now()};
        if (!e.o && !e.t) e.none = 1; else r.got++;
        r.done++; d.put(q.id, e, j || {}); if (d.step) d.step(r.done, r.n);
      }, function (er) {
        var m = s(er && er.message);
        if (m === 'connect_first') r.stop = 'connect'; else if (m === 'stopped') r.stop = 'stopped';   /* 30 Dec 2026: the person's own assistant (studio/helper.js) */
        else if (m === 'limit') r.stop = 'limit'; else if (m === 'members_only' || m === 'sign_in') r.stop = 'gate';
        else { r.fail++; r.done++; if (d.step) d.step(r.done, r.n); }
      }).then(next);
    }
    return next();
  }
  /* everything that is known about these videos as one text (Copy, PDF): [{title, url, text}] and the whole as a string */
  function doc(cards, store, lab) {
    lab = lab || {screen: 'Text on screen', said: 'What is said', cap: 'Caption', views: 'views'};
    var items = [];
    (cards || []).slice().sort(byViews).forEach(function (x) {
      var w = wordsOf(x, store), parts = [];
      if (w.o) parts.push(lab.screen + ':\n' + w.o); if (w.t) parts.push(lab.said + ':\n' + w.t); if (w.c) parts.push(lab.cap + ':\n' + w.c);
      if (!parts.length && w.h) parts.push(w.h);
      if (!parts.length) return;
      items.push({title: norm((x.creator || handleOf(x) || '') + (x.views ? ' · ' + fmt(+x.views) + ' ' + lab.views : '')), url: videoLink(x) || s(x.link), text: parts.join('\n\n')});
    });
    return {items: items, text: items.map(function (it, i) { return (i + 1) + '. ' + it.title + (it.url ? '\n' + it.url : '') + '\n\n' + it.text; }).join('\n\n\n')};
  }
  function fmt(n) { return n >= 1e6 ? (Math.round(n / 1e5) / 10 + '').replace(/\.0$/, '') + 'M' : n >= 1e3 ? (Math.round(n / 100) / 10 + '').replace(/\.0$/, '') + 'K' : n ? String(n) : ''; }

  /* ---------- what comes back ---------- */
  function options(j, ex, orig) {
    var raw = j ? (Array.isArray(j.options) ? j.options : Array.isArray(j.texts) ? j.texts : []) : [], out = [], seen = {}, exk = (ex || []).map(low), o = low(orig);
    raw.forEach(function (v) {
      v = tidy(typeof v === 'string' ? v : v && v.text).replace(/^["“„”']+|["“”']+$/g, '').trim().slice(0, 600); var k = low(v);
      if (!k || seen[k] || k === o || exk.indexOf(k) >= 0 || out.length >= 3) return;
      seen[k] = 1; out.push(v);
    });
    return out;
  }
  /* ---------- fewer than 3 texts: the same playlist as weaker background ---------- */
  var FEW = 3, MAX_NEAR = 10;
  /* the other creators' videos in every playlist this creator is saved in -> {cards, names: the playlists' names} */
  function nearOf(sel, sw, lists) {
    var out = {cards: [], names: []}; if (!sel || sel.k === 'pl') return out;
    var own = {}, seen = {}, all = {}; cardsOf(sel, sw, lists).forEach(function (x) { own[x.id] = 1; }); shown(sw).forEach(function (x) { all[x.id] = x; });
    (Array.isArray(lists) ? lists : []).forEach(function (q) {
      var it = (q && q.items) || []; if (!q || !q.name || !it.some(function (id) { return own[id]; })) return;
      var n = 0; it.forEach(function (id) { var x = all[id]; if (!x || own[id] || seen[id]) return; seen[id] = 1; out.cards.push(x); n++; });
      if (n) out.names.push(norm(q.name));
    });
    out.cards.sort(byViews); return out;
  }
  function nearTexts(cards, store) { return exampleSet(cards, store, MAX_NEAR).list.map(function (e) { return cut(e, 200); }); }
  /* the body of studio-ai "style"; `near` (texts of the same playlist) only when given */
  function request(text, sel, cards, store, to, near) {
    var b = {action: 'style', text: tidy(text).slice(0, 2000), examples: examples(cards, store, MAX_EX), who: sel ? s(sel.name).slice(0, 60) : ''};
    var nt = notes(cards, store); if (nt) b.notes = nt;
    if (to) b.to = to;
    if (near && near.length) { var k = b.examples.map(low); near = near.filter(function (e) { return k.indexOf(low(e)) < 0; }).slice(0, MAX_NEAR); if (near.length) b.near = near; }
    return b;
  }
  /* how the creator writes, as the server wrote it down: at most 5 short lines */
  function voice(j) { return tidy(j && j.voice).split('\n').filter(Boolean).slice(0, 5).map(function (l) { return l.slice(0, 220); }).join('\n'); }

  /* ---------- "Add more videos": many links pasted at once ---------- */
  var IG_NOT = /^(explore|reels?|p|tv|stories|accounts|direct|about|legal|developer|web|share|s)$/i;
  /* everything pasted -> {videos: [https links, each once], profiles: ['@name'], other: how many TikTok / Instagram links are neither} */
  function pasted(text) {
    var out = {videos: [], profiles: [], other: 0}, seen = {}, sp = {}, m, re = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(tiktok\.com|instagram\.com)(\/[^\s<>"'`\\,;]*)/gi;
    while ((m = re.exec(s(text)))) {
      if (m.index > 0 && /[\w.@-]/.test(s(text).charAt(m.index - 1))) continue;   /* the tail of another word or address */
      var raw = m[0].replace(/[)\].!?:*]+$/, ''), url = 'https://' + raw.replace(/^https?:\/\//i, ''), tt = /tiktok/i.test(m[1]);
      var host = url.slice(8).split('/')[0].toLowerCase(), path = url.slice(8 + host.length).split(/[?#]/)[0].replace(/\/+$/, ''), seg = path.split('/').filter(Boolean), kind = '', h = '';
      if (tt) {
        if (/^(vm|vt)\./.test(host) && seg.length === 1) kind = 'v';
        else if (seg[0] === 't' && seg.length === 2) kind = 'v';
        else if (/^@[\w.]+$/.test(seg[0] || '')) { if (seg.length === 1) { kind = 'p'; h = seg[0]; } else if ((seg[1] === 'video' || seg[1] === 'photo') && /^\d+$/.test(seg[2] || '')) kind = 'v'; }
      } else {
        var i = seg.length > 2 ? 1 : 0;
        if (/^(reel|reels|p|tv)$/i.test(seg[i] || '') && seg[i + 1]) kind = 'v';
        else if (seg.length === 1 && /^[\w.]+$/.test(seg[0]) && !IG_NOT.test(seg[0])) { kind = 'p'; h = '@' + seg[0]; }
      }
      if (kind === 'v') { var k = linkKey(url); if (!seen[k]) { seen[k] = 1; out.videos.push(url); } }
      else if (kind === 'p') { h = h.replace(/\.+$/, ''); if (!sp[h.toLowerCase()]) { sp[h.toLowerCase()] = 1; out.profiles.push(h); } }
      else out.other++;
    }
    return out;
  }
  function linkHandle(u) { var m = /tiktok\.com\/(@[\w.]+)\//i.exec(s(u)); return m ? m[1].replace(/\.+$/, '') : ''; }
  /* the queue: {v: 1, jobs: [{key, h, name, at, items: [{l, s, f, id}], wait, why, stop, netN}]}
     item.s: 0 waits | 1 saved as a card | 2 was in the Swipe file already | 3 could not be read (given up after 2 tries) */
  function fillState(v) {
    var st = v && typeof v === 'object' && Array.isArray(v.jobs) ? v : {v: 1, jobs: []};
    st.v = 1; st.jobs = st.jobs.filter(function (j) { return j && j.key && Array.isArray(j.items) && j.items.length; });
    return st;
  }
  function fillJob(st, key) { key = low(key); return fillState(st).jobs.filter(function (j) { return low(j.key) === key; })[0] || null; }
  /* who the pasted videos are filed under: the pasted profile's @name, else the creator whose page it is, else whoever the links name */
  function fillWho(g, p) {
    var h = (p && p.profiles[0]) || (g && g.handle) || '', i;
    if (!h && p) for (i = 0; i < p.videos.length && !h; i++) h = linkHandle(p.videos[i]);
    return {key: h ? 'h:' + h.toLowerCase() : g && g.key ? g.key : 'new', h: h, name: h || (g && g.label) || ''};
  }
  /* adds the links to that creator's job (a new job when there is none); the same link is never queued twice. have(link) -> true when
     the Swipe file has it already: counted and left out. -> {job, added, dup} */
  function fillAdd(st, who, links, have, now) {
    st = fillState(st); var job = fillJob(st, who.key), seen = {}, r = {job: null, added: 0, dup: 0};
    if (job) job.items.forEach(function (it) { seen[linkKey(it.l)] = 1; });
    (links || []).forEach(function (l) {
      var k = linkKey(l); if (!k || seen[k]) { if (seen[k]) r.dup++; return; } seen[k] = 1;
      if (have && have(l)) { r.dup++; return; }
      if (!job) { job = {key: who.key, h: who.h || '', name: who.name || who.h || '', at: now || Date.now(), items: [], wait: 0, why: '', stop: 0, netN: 0}; st.jobs.push(job); }
      job.items.push({l: l, s: 0, f: 0}); r.added++;
    });
    if (job && r.added) { job.stop = 0; if (job.why !== 'limit') { job.wait = 0; job.why = ''; } job.seen = 0; }
    r.job = job; return r;
  }
  function fillCount(job) {
    var c = {n: 0, done: 0, saved: 0, dup: 0, fail: 0, left: 0};
    ((job && job.items) || []).forEach(function (it) { c.n++; if (it.s === 1) c.saved++; else if (it.s === 2) c.dup++; else if (it.s === 3) c.fail++; else c.left++; });
    c.done = c.n - c.left; return c;
  }
  /* what is read next: the oldest job that may run now; in it the link tried least often -> {job, it} | null */
  function fillNext(st, now) {
    var jobs = fillState(st).jobs, i, j, best;
    for (i = 0; i < jobs.length; i++) {
      j = jobs[i]; if (j.stop || (j.wait || 0) > now) continue;
      best = null; j.items.forEach(function (it) { if (it.s === 0 && (!best || (it.f || 0) < (best.f || 0))) best = it; });
      if (best) return {job: j, it: best};
    }
    return null;
  }
  /* the job the small bar shows: the one being read, else one that waits (tomorrow, paused), else one that just finished */
  function fillShown(st, now) {
    var nx = fillNext(st, now), jobs = fillState(st).jobs, i;
    if (nx) return nx.job;
    for (i = 0; i < jobs.length; i++) if (fillCount(jobs[i]).left) return jobs[i];
    for (i = 0; i < jobs.length; i++) if (!jobs[i].seen) return jobs[i];
    return null;
  }
  /* the day's count on the server turns at midnight UTC (public.ai_usage): a few minutes after it the queue goes on */
  function nextDay(now) { var d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 5, 0); }
  /* what happened to one link -> the job's new state. kind: 'saved' (id) | 'dup' | 'limit' | 'gate' | 'save' | 'net' | 'fail' (bad: no second try) */
  function fillMark(job, it, kind, o) {
    o = o || {}; var now = o.now || Date.now();
    if (kind === 'saved') { it.s = 1; if (o.id) it.id = o.id; job.netN = 0; job.why = ''; }
    else if (kind === 'dup') { it.s = 2; }
    else if (kind === 'limit') { job.wait = nextDay(now); job.why = 'limit'; }
    else if (kind === 'gate' || kind === 'save' || kind === 'connect' || kind === 'pause') { job.stop = 1; job.why = kind; }
    else if (kind === 'net') { job.netN = (job.netN || 0) + 1; if (job.netN > 5) { job.stop = 1; job.why = 'net'; job.netN = 0; } else { job.wait = now + 60000; job.why = 'net'; } }
    else { it.f = (it.f || 0) + 1; if (o.bad || it.f >= 2) it.s = 3; }
    return job;
  }
  /* one read video as a card of the Swipe file: the same fields as a pasted link (studio/swipe-share.js run()). It is filed under the
     creator the video itself names; a link that names nobody (a short link, Instagram) under the creator of the job */
  function fillCard(j, link, job, now, n) {
    j = j || {}; now = now || Date.now();
    var h = norm(j.handle) || linkHandle(link) || (job && job.h) || ''; if (h) h = ('@' + h.replace(/^@+/, '')).replace(/\.+$/, '');
    var au = norm(j.author), same = au.replace(/^@/, '').toLowerCase() === h.replace(/^@/, '').toLowerCase(), first = function (v) { return s(v).split('\n').map(function (x) { return x.trim(); }).filter(Boolean)[0] || ''; };
    var o = {id: 'V' + now.toString(36).toUpperCase() + (n ? (+n).toString(36).toUpperCase() : '') + 'S', ts: now, src: 'share', link: link,
      creator: [au, h && !same ? h : ''].filter(Boolean).join(' ') || h, handle: h, views: Math.max(0, Math.round(+j.views || 0)),
      caption: s(j.caption).slice(0, 2200), transcript: s(j.transcript).slice(0, 6000), onscreen: s(j.onscreen).slice(0, 2000),
      transcribed: !!j.transcribed, thumb: s(j.thumb), strategy: [], why: ''};
    o.hook = first(o.onscreen) || first(o.caption) || first(o.transcript);
    return o;
  }
  W.StudioStyleCore = {MAX_EX: MAX_EX, handleOf: handleOf, nameOf: nameOf, keyOf: keyOf, creators: creators, playlists: playlists, cardsOf: cardsOf, selOf: selOf, sameSel: sameSel,
    wordsOf: wordsOf, hasWords: hasWords, exampleSet: exampleSet, examples: examples, notes: notes, missing: missing, extract: extract, doc: doc, options: options, request: request, fmt: fmt, cut: cut, tidy: tidy, videoLink: videoLink,
    FEW: FEW, nearOf: nearOf, nearTexts: nearTexts, voice: voice, pasted: pasted, linkKey: linkKey, linkHandle: linkHandle, fillState: fillState, fillJob: fillJob, fillWho: fillWho, fillAdd: fillAdd,
    fillCount: fillCount, fillNext: fillNext, fillShown: fillShown, fillMark: fillMark, fillCard: fillCard, nextDay: nextDay};
})(typeof window !== 'undefined' ? window : globalThis);
