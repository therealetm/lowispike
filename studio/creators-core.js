/* LOWiSPIKE Studio · creators, the pure part (19 Dec 2026). No DOM and no network here, so tests/creator-chat-20261219.test.cjs runs
   it in node. studio/creators.js draws with it.
   Emmanuel: "I want to be able to click on the creator's face, which then opens their profile, that looks like YouTube, but instead of
   the videos, there's a chat ... I should still maintain the chat history ... I can scroll up to see what I already asked it." */
(function (root, make) {
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StudioCreatorsCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var KEEP = 80, TURNS = 8, CLIP = 1200, STORE = 'lowi.studio.crchat.v1', MAX_STORE = 700000;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }

  /* ---- an answer as formatted text. Everything is escaped first; only the few tags made here reach the page. ---- */
  function inline(s) {
    s = esc(s);
    s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<b>$1</b>').replace(/__([^_\n]+?)__/g, '<b>$1</b>');
    s = s.replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
    s = s.replace(/`([^`\n]+?)`/g, '$1');
    /* the little source numbers: [2] or [1, 4] */
    s = s.replace(/\s*\[(\d{1,3}(?:\s*,\s*\d{1,3})*)\]/g, function (m, n) { return '<sup class="cr-n">' + n.replace(/\s+/g, '') + '</sup>'; });
    return s.replace(/\*\*/g, '').replace(/(^|\s)#{1,6}(?=\s|$)/g, '$1');   /* a star or hash left over never shows */
  }
  function md(text) {
    var lines = String(text == null ? '' : text).replace(/\r/g, '').split('\n'), out = [], list = '', para = [];
    var flushP = function () { if (para.length) { out.push('<p>' + para.join('<br>') + '</p>'); para = []; } };
    var flushL = function () { if (list) { out.push('</' + list + '>'); list = ''; } };
    lines.forEach(function (raw) {
      var l = raw.trim(), m;
      if (!l) { flushP(); flushL(); return; }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(l)) { flushP(); flushL(); return; }
      if ((m = /^#{1,6}\s+(.*)$/.exec(l))) { flushP(); flushL(); out.push('<p class="cr-h"><b>' + inline(m[1].replace(/\*\*/g, '')) + '</b></p>'); return; }
      if ((m = /^[-*•]\s+(.*)$/.exec(l))) { flushP(); if (list !== 'ul') { flushL(); out.push('<ul>'); list = 'ul'; } out.push('<li>' + inline(m[1]) + '</li>'); return; }
      if ((m = /^(\d{1,3})[.)]\s+(.*)$/.exec(l))) { flushP(); if (list !== 'ol') { flushL(); out.push('<ol start="' + Number(m[1]) + '">'); list = 'ol'; } out.push('<li>' + inline(m[2]) + '</li>'); return; }
      if ((m = /^>\s?(.*)$/.exec(l))) l = m[1];
      if (list && /^\s{2,}\S/.test(raw)) { var last = out.length - 1; out[last] = out[last].replace(/<\/li>$/, '<br>' + inline(l) + '</li>'); return; }   /* a line that belongs to the point above it */
      flushL(); para.push(inline(l));
    });
    flushP(); flushL();
    return out.join('');
  }
  /* the same answer as plain words (for the spoken label and for copying) */
  function plain(text) { return String(text == null ? '' : text).replace(/\*\*|__|`/g, '').replace(/^#{1,6}\s+/gm, '').replace(/\s*\[\d{1,3}(?:\s*,\s*\d{1,3})*\]/g, '').trim(); }

  /* ---- faces ---- */
  function initials(name) {
    var w = String(name || '').replace(/^@/, '').split(/[\s._\-]+/).filter(Boolean);
    var a = w[0] ? Array.from(w[0])[0] : '', b = w.length > 1 ? Array.from(w[w.length - 1])[0] : (w[0] ? Array.from(w[0])[1] || '' : '');
    return (a + b).toUpperCase() || '?';
  }
  function hue(key) { var h = 0, s = String(key || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  /* a picture the page may show: https on Google's picture hosts only (the server checks the same) */
  function avatarOk(u) { u = String(u || ''); return /^https:\/\/[a-z0-9-]+\.(googleusercontent\.com|ggpht\.com)\/[^\s"'<>]{4,400}$/i.test(u) ? u : ''; }
  function linkOk(u) { u = String(u || ''); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; }

  /* ---- the chat ---- */
  function scopeOf(c) { return !c || c.key === 'all' ? 'all' : c.old ? c.old : 'cr:' + c.key; }
  /* what goes with a new question: the last turns, each trimmed. Context only; the server still answers from the transcripts. */
  function turns(msgs) {
    return (msgs || []).filter(function (m) { return m && m.text && !m.pending && !m.err; }).slice(-TURNS).map(function (m) { return {role: m.role === 'me' ? 'me' : 'misty', text: String(m.text).slice(0, CLIP)}; });
  }
  function clean(msgs) {
    return (Array.isArray(msgs) ? msgs : []).filter(function (m) { return m && typeof m.text === 'string' && m.text; }).slice(-KEEP).map(function (m) {
      var o = {role: m.role === 'me' ? 'me' : 'misty', text: m.text.slice(0, 20000), at: String(m.at || '')};
      if (o.role !== 'me' && Array.isArray(m.cites)) o.cites = m.cites.slice(0, 40).map(function (c) { return {n: Number(c && c.n) || 0, title: String(c && c.title || '').slice(0, 200), sub: String(c && c.sub || '').slice(0, 300), url: linkOk(c && c.url)}; }).filter(function (c) { return c.n > 0; });
      return o;
    });
  }
  /* the phone's copy and the account's copy of one chat: the one that goes on longer, or was written later, wins */
  function newer(local, server) {
    local = clean(local); server = clean(server);
    if (!server.length) return local; if (!local.length) return server;
    var la = local[local.length - 1].at, sa = server[server.length - 1].at;
    if (la && sa && la !== sa) return la > sa ? local : server;
    return server.length >= local.length ? server : local;
  }
  function readAll(ls) { try { var o = JSON.parse(ls.getItem(STORE) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function load(ls, scope) { var a = readAll(ls)[scope]; return clean(a && a.m); }
  function save(ls, scope, msgs) {
    var all = readAll(ls); msgs = clean(msgs);
    if (msgs.length) all[scope] = {t: Date.now(), m: msgs}; else delete all[scope];
    var s = JSON.stringify(all);
    /* the phone keeps what fits: the chats not opened for the longest time go first (the account still has them) */
    while (s.length > MAX_STORE) { var ks = Object.keys(all).filter(function (k) { return k !== scope; }).sort(function (a, b) { return (all[a].t || 0) - (all[b].t || 0); }); if (!ks.length) break; delete all[ks[0]]; s = JSON.stringify(all); }
    try { ls.setItem(STORE, s); return true; } catch (e) { return false; }
  }

  /* ---- an older server (no "creators" yet): the saved downloads become creators here, by the channel link they came from ---- */
  /* a link is never shown as a name: its @name, or the site */
  function nice(t) {
    t = String(t || ''); if (!/^https?:\/\//i.test(t)) return t;
    var m = /\/(@[\w.\-]+)/.exec(t); if (m) return m[1];
    return t.replace(/^https?:\/\/(www\.)?/i, '').split(/[\/?#]/)[0];
  }
  function groupOld(tx) {
    var by = {}, out = [];
    (tx || []).forEach(function (s) {
      var src = String(s.source || ''), m = /youtube\.com\/(@[\w.\-%]+)/i.exec(src), h = '';
      if (m) { h = m[1]; try { h = decodeURIComponent(h); } catch (e) { } }
      var key = s.kind === 'channel' && h ? 'yt:' + h.toLowerCase() : String(s.id || '');
      var c = by[key];
      if (!c) { c = by[key] = {key: key, platform: /youtu/.test(src) ? 'youtube' : '', name: (s.kind === 'channel' && h) || nice(s.title || src), handle: s.kind === 'channel' ? h : '', avatar: '', url: /^https:/.test(src) ? src : '', videos: 0, failed: 0, running: false, jobs: [], old: String(s.id || ''), oldN: 0}; out.push(c); }
      c.videos += Number(s.count) || 0; c.failed += Number(s.failed) || 0; c.running = c.running || !!s.running;
      if ((Number(s.count) || 0) > c.oldN) { c.oldN = Number(s.count) || 0; c.old = String(s.id || ''); }   /* its chat reads its biggest download */
    });
    return out;
  }
  /* the compact progress of a creator's running work: {done, total, pct, finding} */
  function progress(c) {
    var js = (c && c.jobs || []).filter(function (j) { return j.running; }); if (!js.length) return null;
    var done = 0, seen = 0, total = 0, finding = false;
    js.forEach(function (j) { done += Number(j.done) || 0; seen += (Number(j.done) || 0) + (Number(j.failed) || 0); total += Number(j.total) || 0; if (j.status === 'listing') finding = true; });
    return {done: done, total: total, pct: total ? Math.min(100, Math.round(seen / total * 100)) : 0, finding: finding && !total, ids: js.map(function (j) { return j.id; })};
  }
  return {esc: esc, md: md, plain: plain, initials: initials, hue: hue, avatarOk: avatarOk, linkOk: linkOk, scopeOf: scopeOf, turns: turns, clean: clean, newer: newer, load: load, save: save, groupOld: groupOld, progress: progress, KEEP: KEEP, TURNS: TURNS, CLIP: CLIP, STORE: STORE};
});
