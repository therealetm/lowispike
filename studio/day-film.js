/* studio/day-film.js (1 Jan 2027, DECISIONS.md "What I eat in a day"): the page that turns the Kitchen's "Your day, two ways" into ONE
   video: the day as it is, then the same day in the same places with another plate, with both totals at the end.
   Opened only by a tap in the Kitchen (studio-frame.js day(o, {from})), over the page it came from; Back goes there again.
   o = {day: [{slot, u: {n, kcal, carbs, eur, min}, f: {...}}], key} (eat-core.js film()) or {job: id}: the page of that video.
   Nothing is sent before the button: it says what goes along. The rest is the same way as every other video here (handoff.js):
   free preview first, the finished video only after the person's yes. The rules of the film: connect-core.js dayJobOf.
   1 Jan 2027, night (the owner: "some people have a different profile picture, not of themselves ... they specifically have to select a
   picture of themselves ... front, side, and body if they want to. Face is enough, but more is better"): the first box asks for these three.
   Only they go along (me.js vlog), nothing is taken by itself, and a photo the app already had is asked about: is this you? */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages; if (!S || !C || !C.dayRows || !P || W.StudioDayFilm) return;
  var L = C.langOf(S.L), i = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc, PID = 'dayfilm', LID = 'daylook', ST = null, KEYS = ['front', 'side', 'body'];
  var T = {
    t: ['Your food vlog', 'Dein Essens-Vlog', 'Tu vlog de comida'], film: ['What I eat in a day', 'Was ich an einem Tag esse', 'Lo que como en un día'],
    h1: ['What do you look like?', 'Wie siehst du aus?', '¿Cómo eres tú?'], h2: ['Your day: before and after', 'Dein Tag: vorher und nachher', 'Tu día: antes y después'],
    front: ['Face', 'Gesicht', 'Cara'], side: ['Side', 'Seite', 'Perfil'], body: ['Body', 'Körper', 'Cuerpo'], must: ['Needed', 'Nötig', 'Necesaria'], may: ['If you like', 'Wenn du magst', 'Si quieres'],
    only: ['Only these photos show you in the vlog. Face is enough, more is better.', 'Nur diese Fotos zeigen dich im Vlog. Gesicht reicht, mehr ist besser.', 'Solo estas fotos te muestran en el vlog. Con la cara basta, más es mejor.'],
    isQ: ['Is this you?', 'Bist das du?', '¿Eres tú?'], isY: ['Yes, that is me', 'Ja, das bin ich', 'Sí, soy yo'], isN: ['No, take another photo', 'Nein, anderes Foto', 'No, otra foto'],
    frontT: ['Your face', 'Dein Gesicht', 'Tu cara'], sideT: ['From the side', 'Von der Seite', 'De perfil'], bodyT: ['Your whole body', 'Dein ganzer Körper', 'Tu cuerpo entero'],
    frontS: ['Look straight into the camera. Only you, in daylight.', 'Schau gerade in die Kamera. Nur du, bei Tageslicht.', 'Mira de frente a la cámara. Solo tú, con luz de día.'], sideS: ['Turn your head to the side.', 'Dreh den Kopf zur Seite.', 'Gira la cabeza de lado.'], bodyS: ['From head to feet.', 'Von Kopf bis Fuß.', 'De la cabeza a los pies.'],
    take: ['Take a photo', 'Foto machen', 'Hacer una foto'], pick: ['Choose a photo', 'Foto auswählen', 'Elegir una foto'], had: ['Or tap one from your app', 'Oder tipp eins aus deiner App an', 'O toca una de tu app'], out: ['Take this photo out', 'Dieses Foto rausnehmen', 'Quitar esta foto'],
    first: ['First a photo of your face.', 'Zuerst ein Foto von deinem Gesicht.', 'Primero una foto de tu cara.'], full: ['You have 5 photos saved already. Delete one, then add this one.', 'Du hast schon 5 Fotos gespeichert. Lösch eins, dann passt dieses dazu.', 'Ya tienes 5 fotos guardadas. Borra una y añade esta.'], fullB: ['See my photos', 'Meine Fotos ansehen', 'Ver mis fotos'], again: ['Try again', 'Nochmal versuchen', 'Reintentar'], look: ['One moment', 'Einen Moment', 'Un momento'],
    alone: ['Without me, only the food', 'Ohne mich, nur das Essen', 'Sin mí, solo la comida'],
    un: ['Usual day', 'Tag wie immer', 'Día de siempre'], fr: ['Friendly day', 'Besserer Tag', 'Día mejor'], carbs: ['{x} g carbs', '{x} g Kohlenhydrate', '{x} g de hidratos'],
    list: ['In the video', 'Im Video', 'En el vídeo'], est: ['All numbers are estimates. The video says so too.', 'Alle Zahlen sind geschätzt. Das steht auch im Video.', 'Todos los números son estimaciones. El vídeo también lo dice.'],
    go: ['Make my vlog', 'Meinen Vlog machen', 'Hacer mi vlog'], goS: ['First {n} makes a preview with pictures. You tap Approve. Then you get the real video. Nothing is posted by itself.', 'Zuerst macht {n} eine Vorschau mit Bildern. Du tippst auf Freigeben. Dann kommt das richtige Video. Nichts wird von selbst gepostet.', 'Primero {n} hace una vista previa con imágenes. Tú tocas Aprobar. Después llega el vídeo de verdad. Nada se publica solo.'],
    priv: ['These meals, numbers and photos go to your Studio and to {n}. Until now the meals were only on this phone.', 'Diese Mahlzeiten, Zahlen und Fotos gehen an dein Studio und an {n}. Bisher waren die Mahlzeiten nur auf diesem Handy.', 'Estas comidas, números y fotos van a tu Studio y a {n}. Hasta ahora las comidas solo estaban en este móvil.'],
    mute: ['Nobody speaks in it. Add a sound when you post it.', 'Niemand spricht darin. Den Ton wählst du beim Posten.', 'Nadie habla en él. El sonido lo eliges al publicar.'],
    guest: ['Making this video belongs to the Creator Studio.', 'Dieses Video gehört zum Creator Studio.', 'Este vídeo es parte del Creator Studio.'], join: ['See the Creator Studio', 'Creator Studio ansehen', 'Ver el Creator Studio']
  };
  function t(k, o) { var x = T[k][i]; o = o || {}; o.n = C.HELPER.name; return x.replace(/\{(\w+)\}/g, function (m, a) { return o[a] == null ? m : o[a]; }); }
  function HO() { return W.StudioHandoff && W.StudioHandoff.open ? W.StudioHandoff : null; }
  function out() { try { if (W.parent !== W) W.parent.postMessage({lowiStudio: 'close'}, W.location.origin); } catch (e) { } }
  function guest() { var m = W.StudioMember; return !!(m && m.ok && m.ok() === false); }
  function sum(k) { var x = C.daySum(ST.rows, k); return '<div class="df-sum df-' + k + '"><b>' + esc(t(k === 'u' ? 'un' : 'fr')) + '</b>' + C.dayNums(x, L).map(function (y, n) { return n ? '<span>' + esc(y).replace('Kohlenhydrate', 'Kohlen&shy;hydrate') + '</span>' : '<strong>' + esc(y) + '</strong>'; }).join('') + '</div>'; }
  /* ---------- the person ---------- */
  var SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    ICO = {front: SVG + '<path d="M24 6c8 0 12 6 12 14s-5 16-12 16-12-8-12-16S16 6 24 6z"/><path d="M19 20h.1M29 20h.1M20 27c2.5 2 5.5 2 8 0"/></svg>', side: SVG + '<path d="M18 40v-6c-5-3-7-8-7-14C11 11 17 6 25 6s11 6 11 12l3 6-3 1v5c0 3-2 4-5 4h-2v6"/><path d="M30 19h.1"/></svg>', body: SVG + '<circle cx="24" cy="9" r="5"/><path d="M24 15c-6 0-8 3-8 8v6h3l1 14h8l1-14h3v-6c0-5-2-8-8-8z"/></svg>'};
  function V() { var M = W.StudioMe; return M && M.vlog && !M.kit.minor() ? M.vlog : null; }      /* under 18 nobody is put into a film: only the food */
  function red(m, k, label) { return W.LowiNotice && W.LowiNotice.box ? W.LowiNotice.box({text: m, button: t(label), attr: 'data-df="' + k + '"'}) : '<p role="alert">' + esc(m) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="' + k + '"><span>' + esc(t(label)) + '</span></button>'; }
  function spin() { return '<p class="df-wait" role="status"><span class="st-spin" aria-hidden="true"></span><span>' + esc(t('look')) + '</span></p>'; }
  function meBox() {
    var v = V(), g = v && ST.me === 'on' ? v.get() : null, o = '<section class="bx-t bx-high bx-top bx-k-violet df-me" id="dfMe"><h2>' + esc(t('h1')) + '</h2>'; if (!v) return '';
    if (ST.me === 'busy' || ST.put) return o + spin() + '</section>'; if (!g) return o + red(ST.msg, 'load', 'again') + '</section>';
    if (!g.have.front && g.old.length && !ST.noOld) return o + '<figure class="df-is"><img alt="" src="' + esc(g.old[0].url) + '"></figure><p class="df-q">' + esc(t('isQ')) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="isy"><span>' + esc(t('isY')) + '</span></button><button type="button" class="ld-btn ld-btn--block ld-btn--glass" data-df="isn"><span>' + esc(t('isN')) + '</span></button>' + (ST.msg ? '<p class="df-msg" role="alert">' + esc(ST.msg) + '</p>' : '') + '</section>';
    return o + '<div class="df-looks">' + KEYS.map(function (k) { var u = g.have[k]; return '<button type="button" class="df-look' + (u ? ' is-on' : k === 'front' ? ' is-must' : '') + '" data-df="look" data-k="' + k + '" aria-label="' + esc(t(k + 'T')) + '">' + (u ? '<img alt="" src="' + esc(u) + '">' : '<i>' + ICO[k] + '<b>+</b></i>') + '<span>' + esc(t(k)) + '</span><small>' + (u ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : esc(t(k === 'front' ? 'must' : 'may'))) + '</small></button>'; }).join('') + '</div>' +
      (ST.msg ? '<p class="df-msg" role="alert">' + esc(ST.msg) + '</p>' : '') + '<p class="df-sub">' + esc(t('only')) + '</p></section>';
  }
  function html() {
    var no = guest(), PL = W.StudioPlan, all = C.needOf({payload: {workflow: 'day-two-ways', day: ST.rows}}).need, g = !no && ST.me === 'on' && V() ? V().get() : null, ok = !!(g && g.have.front) || !V(), ask = !!(g && !g.have.front && g.old.length && !ST.noOld);   /* "Is this you?" is answered first */
    /* the person, the button, then what it is about: the button is never below the fold */
    return '<div class="bx df-box">' + (no ? '<p class="df-note">' + esc(t('guest')) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="join"><span>' + esc(t('join')) + '</span></button>'
        : meBox() + (ask ? '' : '<button type="button" class="ld-btn ld-btn--block ' + (ok ? 'ld-btn--primary' : 'ld-btn--glass') + '" data-df="go"' + (ST.busy || ST.put || ST.me === 'busy' ? ' disabled' : '') + '><span>' + esc(t('go')) + '</span></button>' + (ok && V() ? '' : '<button type="button" class="st-quiet" data-df="alone">' + esc(t('alone')) + '</button>') + '<p class="df-note">' + esc(t('goS')) + '</p>')) +
      '<section class="bx-t bx-k-amber df-list"><h2>' + esc(t('h2')) + '</h2><div class="df-two">' + sum('u') + sum('f') + '</div><ul>' + ST.rows.map(function (x) { return '<li><span>' + esc(x.u.n) + '</span><i aria-hidden="true">→</i><b>' + esc(x.f.n) + '</b></li>'; }).join('') + '</ul><p>' + esc(t('est')) + '</p></section>' +
      (no ? '' : (PL ? PL.lineHTML(all) : '') + '<p class="df-note">' + esc(t('mute')) + ' ' + esc(t('priv')) + '</p>') + '</div>';
  }
  function paint() { var el = P.get(PID), b = el && el.querySelector('.st-pg-b'); if (b && ST) b.innerHTML = html(); }
  function open(o) {
    o = o || {}; if (o.job) return show(o.job); var rows = C.dayRows(o.day); if (rows.length < C.DAY.min) { out(); return false; }
    ST = {rows: rows, key: String(o.key || ''), busy: false, me: 'busy', msg: '', put: false, k: ''};
    P.push(PID, {title: t('t'), html: html(), onClose: function () { ST = null; out(); }}); load(0); watch(ST, guest(), 0); return true;
  }
  /* the saved photos. Right after the start the sign-in is not ready yet: asked again before anything is called wrong */
  function load(n) {
    var st = ST, v = V(); if (!v) { st.me = 'on'; return paint(); } st.me = 'busy'; paint();
    v.load(true).then(function () { if (ST !== st) return; st.me = 'on'; st.msg = ''; paint(); }, function (e) { if (ST !== st) return; if (n < 3) return setTimeout(function () { if (ST === st) load(n + 1); }, [700, 1500, 3000][n]); st.me = 'no'; st.msg = v.err(e); if (st.msg === 'gate') st.msg = v.err(null); paint(); });
  }
  /* one picture: taken, chosen or tapped */
  function lookHTML() {
    var v = V(), k = ST.k, g = v.get(), l = g.old.map(function (x, n) { return {u: x.url, a: 'old', n: n}; }).concat(v.haves().map(function (x, n) { return {u: x.img, a: 'have', n: n, l: x.label}; }));
    return '<div class="df-take"><p class="df-lead">' + esc(t(k + 'S')) + '</p>' + (ST.put ? spin() : (ST.msg ? (ST.full ? red(t('full'), 'mine', 'fullB') : '<p class="df-msg" role="alert">' + esc(ST.msg) + '</p>') : '') + '<div class="df-hero" aria-hidden="true">' + (g.have[k] ? '<img alt="" src="' + esc(g.have[k]) + '">' : ICO[k]) + '</div>' +
      '<button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="cam"><span>' + esc(t('take')) + '</span></button><button type="button" class="ld-btn ld-btn--block ld-btn--glass" data-df="pick"><span>' + esc(t('pick')) + '</span></button>' +
      (l.length ? '<p class="df-note">' + esc(t('had')) + '</p><div class="df-had">' + l.map(function (x) { return '<button type="button" data-df="' + x.a + '" data-i="' + x.n + '" aria-label="' + esc(x.l || t('had')) + '"><img alt="" loading="lazy" src="' + esc(x.u) + '">' + (x.l ? '<small>' + esc(x.l) + '</small>' : '') + '</button>'; }).join('') + '</div>' : '') +
      (g.have[k] ? '<button type="button" class="st-quiet" data-df="out">' + esc(t('out')) + '</button>' : '')) + '</div>';
  }
  function lookPaint() { var el = P.get(LID), b = el && el.querySelector('.st-pg-b'); if (b && ST && ST.k) b.innerHTML = lookHTML(); paint(); }
  function lookOpen(k) { ST.k = k; ST.msg = ''; ST.full = false; P.push(LID, {title: t(k + 'T'), html: lookHTML(), onClose: function () { if (ST) { ST.k = ''; ST.msg = ''; ST.full = false; paint(); } }}); }
  function keep(k, p) {
    var st = ST, v = V(); st.put = true; st.msg = ''; st.full = false; lookPaint();
    return Promise.resolve(p).then(function (x) { return v.put(k, x); }).then(function () { if (ST !== st) return false; st.put = false; st.noOld = false; if (P.get(LID)) P.close(LID); paint(); return true; }, function (e) {
      if (ST !== st) return false; st.put = false; st.full = String(e && e.message) === 'full'; st.msg = st.full ? t('full') : v.err(e); if (st.msg === 'gate') { st.msg = ''; if (W.StudioMember) W.StudioMember.sheet('ai'); } lookPaint(); return false; });
  }
  /* whether the person is a member comes from the server a moment later: then the right button stands there */
  function watch(st, was, n) { if (n < 12) setTimeout(function () { if (ST !== st) return; var g = guest(); if (g !== was) paint(); watch(st, g, n + 1); }, 700); }
  function show(id) { var ho = HO(); if (!ho) { out(); return false; } ho.open({job: String(id), onClose: out, onGone: out}); return true; }
  function go(alone) {
    var st = ST, ho = HO(), v = V(), g = v && st && st.me === 'on' ? v.get() : null; if (!st || st.busy || st.put || !ho) return;
    if (!alone && v && !(g && g.have.front)) { st.msg = t('first'); paint(); var x = D.getElementById('dfMe'); if (x) x.scrollIntoView({block: 'start'}); return; }
    var sent = false, looks = g && !alone ? g.keys : [], done = function () { if (sent && ST === st) P.close(PID); };
    ho.open({make: function () { var b = {kind: 'day_film', title: t('film'), lang: L, day: st.rows, key: st.key}; if (looks.length) b.looks = looks; else b.me = false; return W.StudioConnect.jobSend(b, {}).then(function (id) { sent = true; return id; }); }, onClose: done, onGone: done});
  }
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-df]'); if (!b) return; e.preventDefault(); var k = b.getAttribute('data-df'), v = V(), i = +b.getAttribute('data-i');
    if (k === 'join') return W.StudioMember && W.StudioMember.sheet && W.StudioMember.sheet('ai'); if (!ST) return;
    if (k === 'go') return go(false); if (k === 'alone') return go(true); if (ST.put || !v) return;
    if (k === 'load') return load(0); if (k === 'look') return lookOpen(b.getAttribute('data-k')); if (k === 'mine') { P.close(LID); return W.StudioMe.open(); }
    if (k === 'isy') return keep('front', v.get().old[0]); if (k === 'isn') { ST.noOld = true; paint(); return lookOpen('front'); }
    if (k === 'cam' || k === 'pick') { var at = ST.k, me = ST; return v.choose('image/*', k === 'cam', false, at === 'body' ? 'environment' : 'user').then(function (l) { if (l[0] && ST === me) keep(at, l[0]); }); }
    if (k === 'old') return keep(ST.k, v.get().old[i]);
    if (k === 'have') { var h = v.haves()[i]; return h && keep(ST.k, h.get()); }
    if (k === 'out') { var st = ST, n = v.name(ST.k); st.put = true; lookPaint(); return v.drop(n).then(function () { if (ST !== st) return; st.put = false; P.close(LID); paint(); }, function (x) { if (ST !== st) return; st.put = false; st.msg = v.err(x); lookPaint(); }); }
  });
  W.StudioDayFilm = {open: open, show: show, _T: T};
})();
