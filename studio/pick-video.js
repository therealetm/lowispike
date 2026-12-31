/* studio/pick-video.js (31 Dec 2026): pick one of the saved videos, wherever a video or its text is chosen.
   Emmanuel, 31 Dec 2026: "Why can't I just go through the playlist to go pick someone else? To go pick a different script? ... I'm not
   seeing my whole playlist. I'm just seeing a few of them. That's wrong."
   One look and one rule for "The text" (studio/handoff.js) and "Like which video?" (studio/remix.js): All and the playlists as chips, below
   them the videos as pictures, the strongest first, nine at a time with "Show more". Nothing is left out.
     html(o)   o: {pl: the chosen chip ('' = all), n: how many are shown, on: the chosen id, extra: scripts that belong to the job, badge: say
               which have no text yet, only: a test a video has to pass}. Taps carry data-pv="pl" | "more" | "pick" and data-v
     find(id)  the saved video
     textOf / srcOf(card)   its spoken words (else the words on its screen), and who and where it is from
     read(card, link)   the words are not there yet: the app reads them from the link and keeps them with the video */
(function (W) {
  'use strict';
  var K = W.StudioStyleCore, S = W.STUDIO; if (!K || !S || W.StudioPickVideo) return;
  var FIRST = 9, STEP = 30;
  var T = {all: ['All', 'Alle', 'Todos'], more: ['Show more ({n})', 'Mehr zeigen ({n})', 'Ver más ({n})'], none: ['No text yet', 'Noch kein Text', 'Aún sin texto'], guess: ['Only a guess', 'Nur geraten', 'Solo supuesto'], lists: ['Your playlists', 'Deine Playlists', 'Tus listas'],
    empty: ['No saved videos yet. Save some in your Swipe file first.', 'Noch keine gespeicherten Videos. Speichere erst welche in deiner Swipe-Datei.', 'Aún no hay vídeos guardados. Guarda primero algunos en tu archivo de swipe.']};
  function t(k, o) { var i = {de: 1, es: 2}[S.L] || 0; return T[k][i].replace(/\{(\w+)\}/g, function (m, x) { return o && o[x] != null ? String(o[x]) : ''; }); }
  function s(v) { return String(v == null ? '' : v); }
  function esc(x) { return s(x).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function sw() { return (S.sw ? S.sw() : []).filter(function (x) { return x && x.id && !x.hide && !x.gone; }); }
  function pls() { return S.lists ? S.lists() : []; }
  function store() { return W.StudioStyle && W.StudioStyle.store ? W.StudioStyle.store() : {}; }
  function find(id) { return sw().filter(function (x) { return s(x.id) === s(id); })[0] || null; }
  function textOf(x) { var w = store()[x.id] || {}; return (s(x.transcript).trim() || s(w.t).trim() || s(x.onscreen).trim() || s(w.o).trim()); }
  function srcOf(x) { return {id: s(x.id), creator: s(x.creator), handle: s(x.handle), link: K.videoLink(x), views: Math.max(0, Math.round(+x.views || 0)), hook: s(x.hook).slice(0, 160)}; }
  function strong(a, b) { return (+b.views || 0) - (+a.views || 0) || (+b.ts || 0) - (+a.ts || 0); }
  function cards(pl) { var c = /^([hn]):(.+)$/.exec(s(pl)); if (c) return K.cardsOf({k: c[1], id: c[2]}, sw(), pls());   /* one creator (creator-style.js) */
    var g = groups().filter(function (x) { return x.id === pl; })[0]; return g ? K.cardsOf(K.selOf(g), sw(), pls()) : sw().sort(strong); }
  function groups() { return K.playlists(pls(), sw(), store()); }
  function html(o) {
    var g = groups(), all = o.only ? cards(o.pl).filter(o.only) : cards(o.pl), extra = o.pl ? [] : (o.extra || []).filter(function (x) { return x && !find(x.id); }), n = Math.max(FIRST, o.n || 0);
    var l = extra.concat(all), chip = function (id, label) { var on = s(o.pl) === id; return '<button type="button" class="pv-c" data-pv="pl" data-v="' + esc(id) + '" aria-pressed="' + on + '">' + esc(label) + '</button>'; };
    var h = g.length ? '<div class="pv-chips" role="group" aria-label="' + esc(t('lists')) + '">' + chip('', t('all')) + g.map(function (x) { return chip(x.id, x.label); }).join('') + '</div>' : '';
    if (o.badge && W.StudioFind) h += W.StudioFind.line(all, o.pl);   /* 31 Dec 2026: videos without a text: the person's own assistant looks for it (studio/find.js) */
    if (!l.length) return h + '<p class="pv-none">' + esc(t('empty')) + '</p>';
    h += '<div class="grid pv-grid">' + l.slice(0, n).map(function (x) {
      var no = o.badge && !s(x.script) && !textOf(x), g = no && W.StudioFind && W.StudioFind.guess(x.id), on = s(o.on) === s(x.id), who = s(x.handle || x.creator);
      return '<button type="button" class="tile' + (on ? ' is-on' : '') + '" data-pv="pick" data-v="' + esc(x.id) + '" aria-pressed="' + on + '" aria-label="' + esc([who, x.hook].filter(Boolean).join(': ') + (no ? '. ' + t(g ? 'guess' : 'none') : '')) + '">' + (S.cover ? S.cover(x) : '') +
        '<span class="pv-w">' + (no ? '<i>' + esc(t(g ? 'guess' : 'none')) + '</i>' : '') + '<b>' + esc(who) + '</b>' + (x.views ? '<small>' + esc(S.fmtViews ? S.fmtViews(x.views) : s(x.views)) + '</small>' : '') + '</span></button>'; }).join('') + '</div>';
    return h + (l.length > n ? '<button type="button" class="ld-btn ld-btn--block ld-btn--glass" data-pv="more" data-v="' + (n === FIRST ? STEP : n + STEP) + '"><span>' + esc(t('more', {n: l.length - n})) + '</span></button>' : '');
  }
  /* found somewhere else (studio/find.js): kept like words the app read itself; one save for all */
  function keep(l) {
    l.forEach(function (a) { if (W.StudioStyle && W.StudioStyle.keep) W.StudioStyle.keep(a.x.id, {o: '', t: a.t.slice(0, 2600), c: '', at: Date.now()}); });
    return l.length && S.cardWords ? Promise.resolve(S.cardWords(l.map(function (a) { return {id: a.x.id, p: {transcript: a.t, transcribed: true}}; }))) : Promise.resolve([]);
  }
  function read(x, other) {
    var link = other || K.videoLink(x); if (!link || !S.ai) return Promise.resolve('');
    return S.ai({action: 'words', link: link}).then(function (j) {
      var said = s(j && j.transcript).trim(), scr = s(j && j.onscreen).trim(); if (!said && !scr) return '';
      var done = function () { return said || scr; };
      if (W.StudioStyle && W.StudioStyle.keep) W.StudioStyle.keep(x.id, {o: scr.slice(0, 1500), t: said.slice(0, 2600), c: s(j.caption).slice(0, 500), at: Date.now()});
      return S.cardWords ? Promise.resolve(S.cardWords([{id: x.id, p: {onscreen: scr || undefined, transcript: said || undefined, caption: s(j.caption).slice(0, 2200) || undefined, transcribed: true}}])).then(done, done) : done();
    });
  }
  W.StudioPickVideo = {html: html, find: find, textOf: textOf, srcOf: srcOf, read: read, keep: keep, cards: cards};
})(window);
