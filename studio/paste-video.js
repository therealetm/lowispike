/* studio/paste-video.js (31 Dec 2026): paste a link, the video is read, and the person's own video is made like it.
   Emmanuel, 31 Dec 2026: "when, for example, I have a video that I just saw on TikTok, or even YouTube, or even Instagram, and I want to
   copy it, and just let my avatar, speak it. It should be an easy copy the link, paste it in there, and then, the rest is taken care of."
   and: "if the video has B-rolls ... then those B-rolls are also extracted".
   One button in step 2 of "Make a video" (studio/remix.js), and the same one above the saved videos. The clipboard is read inside the tap;
   when the phone says no, a field opens. Then, without another tap: link -> studio-ai "words" with `watch` (its words, its length, how it
   is set up, its B-rolls) -> a card in the Swipe file -> chosen, with "the same words, in my language".
   A video the app cannot read is chosen all the same: its card keeps the link, and the person's assistant watches it when it makes the video.
     html(card)   what stands in step 2: the button, "watching", the red box, or what was found in the chosen video
     its host: StudioRemix.paste {pick(id), paint()} (studio/remix.js)
     busy()       a video is being read */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioRemixCore; if (!S || !C || W.StudioPasteVideo) return;
  var T = {
    go: ['Paste a link', 'Link einfügen', 'Pegar un enlace'], goS: ['TikTok, YouTube or Instagram. The rest happens by itself.', 'TikTok, YouTube oder Instagram. Der Rest passiert von selbst.', 'TikTok, YouTube o Instagram. El resto se hace solo.'],
    wait: ['Watching the video. That takes up to a minute.', 'Das Video wird angeschaut. Das dauert bis zu einer Minute.', 'Viendo el vídeo. Tarda hasta un minuto.'],
    field: ['Paste the link here', 'Link hier einfügen', 'Pega el enlace aquí'], use: ['Use this video', 'Dieses Video nehmen', 'Usar este vídeo'], other: ['Paste another link', 'Anderen Link einfügen', 'Pegar otro enlace'], again: ['Try again', 'Nochmal versuchen', 'Intentar de nuevo'],
    none: ['There is no video link in it. In TikTok, YouTube or Instagram tap Share, then Copy link.', 'Da ist kein Video-Link drin. Tipp in TikTok, YouTube oder Instagram auf Teilen, dann auf Link kopieren.', 'No hay ningún enlace de vídeo. En TikTok, YouTube o Instagram toca Compartir y luego Copiar enlace.'],
    profile: ['That link opens a page, not one video. Open the video itself, tap Share, then Copy link.', 'Dieser Link führt zu einer Seite, nicht zu einem Video. Öffne das Video selbst, tipp auf Teilen, dann auf Link kopieren.', 'Ese enlace lleva a una página, no a un vídeo. Abre el vídeo, toca Compartir y luego Copiar enlace.'],
    net: ['No internet right now. The link is still here.', 'Gerade kein Internet. Der Link ist noch da.', 'Ahora no hay internet. El enlace sigue aquí.'], save: ['The video could not be saved. Try it once more.', 'Das Video ließ sich nicht speichern. Versuch es noch einmal.', 'No se pudo guardar el vídeo. Prueba otra vez.'],
    read: ['Got every word.', 'Jedes Wort ist da.', 'Todas las palabras están.'], silent: ['Nobody talks in it, so yours says it with text too.', 'Darin spricht niemand, also sagt es deins auch mit Text.', 'Nadie habla en él, así que el tuyo también lo dice con texto.'],
    later: ['The app could not hear this one. {n} listens to it when making your video.', 'Dieses Video konnte die App nicht hören. {n} hört es sich an, wenn dein Video gemacht wird.', 'La app no pudo oír este vídeo. {n} lo escucha al hacer el tuyo.'],
    b1: ['It has 1 B-roll. Yours gets a new one that shows what you talk about.', 'Es hat 1 B-Roll. Deins bekommt eine neue, die zeigt, worüber du redest.', 'Tiene 1 B-roll. El tuyo tendrá uno nuevo que muestra de lo que hablas.'],
    bn: ['It has {b} B-rolls. Yours gets new ones that show what you talk about.', 'Es hat {b} B-Rolls. Deins bekommt neue, die zeigen, worüber du redest.', 'Tiene {b} B-rolls. El tuyo tendrá otros nuevos que muestran de lo que hablas.'],
    long: ['It is long. Yours keeps the beginning and the end, 90 seconds at most.', 'Es ist lang. Deins behält Anfang und Ende, höchstens 90 Sekunden.', 'Es largo. El tuyo conserva el principio y el final, 90 segundos como máximo.'],
    busy: ['The video is still being read. One moment.', 'Das Video wird noch gelesen. Einen Moment.', 'El vídeo aún se está leyendo. Un momento.']
  };
  function t(k, o) { var i = {de: 1, es: 2}[S.L] || 0; return T[k][i].replace(/\{(\w+)\}/g, function (m, x) { return o && o[x] != null ? String(o[x]) : ''; }); }
  var esc = S.esc, BUSY = false, FIELD = false, ERR = '', LINK = '', LAST = '', TURN = 0;
  function name() { var c = W.StudioConnectCore; return c && c.HELPER && c.HELPER.name || ''; }
  /* who gets the video: "Make a video", or the page of the words while that is open (studio/handoff.js) */
  var AT = null, TO = null;
  function host() { return AT || W.StudioRemix && W.StudioRemix.paste; }
  function paint() { var h = host(); if (h) h.paint(); }
  /* what was found, in one or two short sentences */
  function found(card) {
    var k = C.tookOf(card), l = [], now = String(card.id) === LAST; if (now) l.push(k.k === 'none' ? t('later', {n: name()}) : t(k.k));
    if (k.b) l.push(t(k.b === 1 ? 'b1' : 'bn', {b: k.b})); if (k.long && now) l.push(t('long')); return l.join(' ');
  }
  function html(card) {
    if (BUSY) return '<p class="rx-lv-now" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(t('wait')) + '</p>';
    if (card) { var f = found(card); return f ? '<p class="rx-lv-ok" role="status">' + esc(f) + '</p>' : ''; }
    var N = W.LowiNotice, bad = ERR && N ? N.box({text: t(ERR), button: t(ERR === 'net' || ERR === 'save' ? 'again' : 'other'), attr: 'data-lv="' + (ERR === 'net' || ERR === 'save' ? 'again' : 'paste') + '"'}) : '';
    return (bad || '<button type="button" class="ld-btn ld-btn--primary ld-btn--block rx-lv-go" data-lv="paste">' + esc(t('go')) + '</button><p class="rx-lv-s">' + esc(t('goS')) + '</p>') +
      (FIELD ? '<div class="rx-lv-in"><input class="ld-field" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('field')) + '" aria-label="' + esc(t('field')) + '"><button type="button" class="ld-btn ld-btn--glass" data-lv="use">' + esc(t('use')) + '</button></div>' : '');
  }
  function openField(el, why) {
    ERR = why || ''; FIELD = true; paint();
    setTimeout(function () { var pg = el && el.closest && el.closest('.st-page'), i = (pg && pg.isConnected ? pg : D).querySelector('.rx-lv-in input'); try { if (i) i.focus(); } catch (e) { } }, 40);
  }
  /* inside the tap: the phone may ask with its own small "Paste" */
  function paste(el) {
    if (BUSY) return; var cb = W.navigator && navigator.clipboard, p; if (!cb || !cb.readText) return openField(el, '');
    try { p = cb.readText(); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function (v) { var x = C.pasted(v); if (x.link) take(x.link); else openField(el, x.why); }, function () { openField(el, ''); });
  }
  function done(id) { BUSY = false; FIELD = false; ERR = ''; LINK = ''; LAST = String(id); (TO || host()).pick(String(id)); TO = null; }
  function take(link) {
    if (BUSY || !host()) return; if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) return W.StudioMember.sheet('ai');
    var have = S.byLink ? S.byLink(link) : null; LINK = link;
    if (have && have.seen && C.enough(C.wordsOf(have))) return done(have.id);
    BUSY = true; TO = host(); ERR = ''; FIELD = false; paint(); var my = ++TURN;
    /* `now`: only the app's own AI, at once. Busy or used up? Then nobody waits for a second answer: the assistant watches the link with the job */
    S.ai1({action: 'words', link: link, watch: true, now: true}, {quiet: true}).then(function (j) { return j; }, function (e) {
      var m = String(e && e.message || ''); if (m === 'members_only' || m === 'sign_in') throw e;
      if (W.navigator.onLine === false || e instanceof TypeError) throw new Error('net'); return null;      /* could not be read here: the link goes on, and the assistant watches it */
    }).then(function (j) {
      if (my !== TURN) return; var o = C.linkCard(j, link, Date.now());
      if (!have) return S.shareAdd(o).then(function () { done(o.id); }, function () { throw new Error('save'); });
      var p = {transcript: o.transcript, onscreen: o.onscreen, caption: o.caption, seen: o.seen, transcribed: o.transcribed || null}, fin = function () { done(have.id); };
      return j && S.cardWords ? Promise.resolve(S.cardWords([{id: have.id, p: p}])).then(fin, fin) : fin();
    }).catch(function (e) {
      if (my !== TURN) return; BUSY = false; var m = String(e && e.message || '');
      if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { paint(); return W.StudioMember.sheet('ai'); }
      ERR = m === 'save' ? 'save' : 'net'; paint();
    });
  }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lv]'); if (!b) return; var k = b.getAttribute('data-lv');
    if (k === 'paste') return paste(b); if (k === 'again') return LINK ? take(LINK) : paste(b);
    if (k === 'use') { var i = b.parentNode.querySelector('input'), x = C.pasted(i && i.value); if (x.link) take(x.link); else openField(b, x.why); }
  });
  /* pasted into the field by hand: a whole link starts by itself */
  D.addEventListener('paste', function (e) { var i = e.target; if (!i || !i.closest || !i.closest('.rx-lv-in')) return; setTimeout(function () { var x = C.pasted(i.value); if (x.link) take(x.link); }, 0); });
  D.addEventListener('keydown', function (e) { var i = e.target; if (e.key !== 'Enter' || !i || !i.closest || !i.closest('.rx-lv-in')) return; e.preventDefault(); var b = i.closest('.rx-lv-in').querySelector('[data-lv="use"]'); if (b) b.click(); });
  W.StudioPasteVideo = {at: function (h) { AT = h || null; FIELD = false; ERR = ''; }, html: html, take: take, busy: function () { return BUSY; }, wait: function () { return t('busy'); }};
})(window, document);
