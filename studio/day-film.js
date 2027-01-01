/* studio/day-film.js (1 Jan 2027, DECISIONS.md "What I eat in a day"): the page that turns the Kitchen's "Your day, two ways" into ONE
   video: the day as it is, then the same day in the same places with another plate, with both totals at the end.
   Opened only by a tap in the Kitchen (studio-frame.js day(o, {from})), over the page it came from; Back goes there again.
   o = {day: [{slot, u: {n, kcal, carbs, eur, min}, f: {...}}], key} (eat-core.js film()) or {job: id}: the page of that video.
   Nothing is sent before the button: it says what goes along. The rest is the same way as every other video here (handoff.js):
   free preview first, the finished video only after the person's yes. The rules of the film: connect-core.js dayJobOf. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages; if (!S || !C || !C.dayRows || !P || W.StudioDayFilm) return;
  var L = C.langOf(S.L), i = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc, PID = 'dayfilm', ST = null;
  var T = {
    t: ['What I eat in a day', 'Was ich an einem Tag esse', 'Lo que como en un día'],
    lead: ['One day with the meals you eat most: first as usual, then with the other plate.', 'Ein Tag mit dem, was du am häufigsten isst: erst wie immer, dann mit dem anderen Teller.', 'Un día con lo que más comes: primero como siempre, luego con el otro plato.'],
    un: ['Usual day', 'Tag wie immer', 'Día de siempre'], fr: ['Friendly day', 'Besserer Tag', 'Día mejor'], carbs: ['{x} g carbs', '{x} g Kohlenhydrate', '{x} g de hidratos'],
    list: ['In the video', 'Im Video', 'En el vídeo'], est: ['All numbers are estimates. The video says so too.', 'Alle Zahlen sind geschätzt. Das steht auch im Video.', 'Todos los números son estimaciones. El vídeo también lo dice.'],
    go: ['Make it with {n}', 'Mit {n} machen', 'Hacerlo con {n}'], goS: ['You see a free preview first. Nothing is posted by itself.', 'Du siehst zuerst eine kostenlose Vorschau. Nichts wird von selbst gepostet.', 'Primero ves una vista previa gratis. Nada se publica solo.'],
    priv: ['These meals and numbers go to your Studio and to {n}. Until now they were only on this phone.', 'Diese Mahlzeiten und Zahlen gehen an dein Studio und an {n}. Bisher waren sie nur auf diesem Handy.', 'Estas comidas y números van a tu Studio y a {n}. Hasta ahora solo estaban en este móvil.'],
    mute: ['Nobody speaks in it. Add a sound when you post it.', 'Niemand spricht darin. Den Ton wählst du beim Posten.', 'Nadie habla en él. El sonido lo eliges al publicar.'],
    guest: ['Making this video belongs to the Creator Studio.', 'Dieses Video gehört zum Creator Studio.', 'Este vídeo es parte del Creator Studio.'], join: ['See the Creator Studio', 'Creator Studio ansehen', 'Ver el Creator Studio']
  };
  function t(k, o) { var x = T[k][i]; o = o || {}; o.n = C.HELPER.name; return x.replace(/\{(\w+)\}/g, function (m, a) { return o[a] == null ? m : o[a]; }); }
  function HO() { return W.StudioHandoff && W.StudioHandoff.open ? W.StudioHandoff : null; }
  function out() { try { if (W.parent !== W) W.parent.postMessage({lowiStudio: 'close'}, W.location.origin); } catch (e) { } }
  function guest() { var m = W.StudioMember; return !!(m && m.ok && m.ok() === false); }
  function sum(k) { var x = C.daySum(ST.rows, k); return '<div class="df-sum df-' + k + '"><b>' + esc(t(k === 'u' ? 'un' : 'fr')) + '</b>' + C.dayNums(x, L).map(function (y, n) { return n ? '<span>' + esc(y).replace('Kohlenhydrate', 'Kohlen&shy;hydrate') + '</span>' : '<strong>' + esc(y) + '</strong>'; }).join('') + '</div>'; }
  function html() {
    var no = guest(), PL = W.StudioPlan, all = C.daySec(ST.rows.length);
    return '<div class="bx df-box"><p class="df-lead">' + esc(t('lead')) + '</p><div class="df-two bx-t bx-top bx-k-violet">' + sum('u') + sum('f') + '</div>' +
      '<section class="bx-t bx-k-amber df-list"><h2>' + esc(t('list')) + '</h2><ul>' + ST.rows.map(function (x) { return '<li><span>' + esc(x.u.n) + '</span><i aria-hidden="true">→</i><b>' + esc(x.f.n) + '</b></li>'; }).join('') + '</ul><p>' + esc(t('est')) + '</p></section>' +
      (no ? '<p class="df-note">' + esc(t('guest')) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="join"><span>' + esc(t('join')) + '</span></button>'
        : '<button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="go"' + (ST.busy ? ' disabled' : '') + '><span>' + esc(t('go')) + '</span></button><p class="df-note">' + esc(t('goS')) + ' ' + esc(t('mute')) + '</p>' + (PL ? PL.lineHTML(PL.get().more ? all : C.PLAN.sec) : '') + '<p class="df-note">' + esc(t('priv')) + '</p>' + (W.StudioMe ? W.StudioMe.card() : '')) + '</div>';
  }
  function paint() { var el = P.get(PID), b = el && el.querySelector('.st-pg-b'); if (b && ST) b.innerHTML = html(); }
  function open(o) {
    o = o || {}; if (o.job) return show(o.job); var rows = C.dayRows(o.day); if (rows.length < C.DAY.min) { out(); return false; }
    ST = {rows: rows, key: String(o.key || ''), busy: false};
    P.push(PID, {title: t('t'), html: html(), onClose: function () { ST = null; out(); }}); watch(ST, guest(), 0); return true;
  }
  /* whether the person is a member comes from the server a moment later: then the right button stands there */
  function watch(st, was, n) { if (n < 12) setTimeout(function () { if (ST !== st) return; var g = guest(); if (g !== was) paint(); watch(st, g, n + 1); }, 700); }
  function show(id) { var ho = HO(); if (!ho) { out(); return false; } ho.open({job: String(id), onClose: out, onGone: out}); return true; }
  function go() {
    var st = ST, ho = HO(), me = W.StudioMe; if (!st || st.busy || !ho) return; st.busy = true; paint();
    (me ? me.ready({place: false, voice: false}) : Promise.resolve({alone: false})).then(function (r) {
      st.busy = false; if (ST !== st) return; paint(); if (!r) return; var sent = false, done = function () { if (sent && ST === st) P.close(PID); };
      ho.open({make: function () { var b = {kind: 'day_film', title: t('t'), lang: L, day: st.rows, key: st.key}; if (r.alone) b.me = false; return W.StudioConnect.jobSend(b, {}).then(function (id) { sent = true; return id; }); }, onClose: done, onGone: done});
    }, function () { st.busy = false; if (ST === st) paint(); });
  }
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-df]'); if (!b) return; e.preventDefault();
    if (b.getAttribute('data-df') === 'go') go(); else if (W.StudioMember && W.StudioMember.sheet) W.StudioMember.sheet('ai');
  });
  W.StudioDayFilm = {open: open, show: show, _T: T};
})();
