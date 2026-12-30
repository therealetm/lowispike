/* studio/pack.js (30 Dec 2026): "Many texts": one errand to the person's assistant, then only "New text" in the camera.
   Emmanuel, 30 Dec 2026: "you select a number. Then you send it over ... [it] generates everything, sends it back to the app, and now all
   you have to do is stay in the app and click on next ... one-time work, but you get like unlimited".
   This file keeps two things:
     the stack    the texts that wait on this phone, per account and language (localStorage lowi.studio.cam.q.v1). The camera takes from it
                  (studio/cam.js qPop), its own instant runs fill it too, a big batch lies on top.
     the errand   one at a time (localStorage lowi.studio.pack.v1): the job is copied and the assistant opened in ONE tap; at the same
                  moment the job is laid down on the server (studio-ai "pack"), so the address in the copied words finds it. The answer lands
                  here by itself, also when the app was closed in between. Whoever's assistant opens no links copies its list and taps Paste:
                  that way needs no server, no connection and no share of the day.
   Nothing opens by itself: the page comes from the camera's button, or from "New text" when today's free texts are used up.
   Words: below, EN / DE / ES ({n} = connect-core.js HELPER). The job: studio/pack-core.js. Style: studio/connect.css (.pk-). */
(function (W, D) {
  'use strict';
  var C = W.StudioPackCore, S = W.STUDIO; if (!C || !S || W.StudioPack) return;
  var QKEY = 'lowi.studio.cam.q.v1', RKEY = 'lowi.studio.pack.v1', NKEY = 'lowi.studio.pack.n.v1', PG = 'pack';
  var T = {
    title: ['Texts from {n}', 'Texte von {n}', 'Textos de {n}'], lead: ['Fetch many at once. Then you only tap “New text” in the camera.', 'Hol dir viele auf einmal. In der Kamera tippst du dann nur noch auf „Neuer Text“.', 'Trae muchos de una vez. Luego en la cámara solo tocas «Texto nuevo».'],
    many: ['How many?', 'Wie viele?', '¿Cuántos?'], about: ['What about?', 'Worüber?', '¿Sobre qué?'], aboutP: ['Leave it empty: {n} picks', 'Leer lassen: {n} sucht aus', 'Déjalo vacío: elige {n}'],
    withX: ['{n} also gets who you are and {k} hooks from your Swipe file.', '{n} bekommt auch, wer du bist, und {k} Hooks aus deiner Swipe-Datei.', '{n} recibe también quién eres y {k} ganchos de tu archivo de swipe.'], with1: ['{n} also gets who you are and 1 hook from your Swipe file.', '{n} bekommt auch, wer du bist, und 1 Hook aus deiner Swipe-Datei.', '{n} recibe también quién eres y 1 gancho de tu archivo de swipe.'], with0: ['{n} also gets who you are. Save viral videos to your Swipe file and the texts get better.', '{n} bekommt auch, wer du bist. Speicher virale Videos in deiner Swipe-Datei, dann werden die Texte besser.', '{n} recibe también quién eres. Guarda vídeos virales en tu archivo de swipe y los textos mejoran.'],
    go: ['Copy to {n}', 'Zu {n} kopieren', 'Copiar a {n}'], goS: ['Copies the job and opens {n}', 'Kopiert den Auftrag und öffnet {n}', 'Copia el encargo y abre {n}'], wait: ['One moment…', 'Einen Moment…', 'Un momento…'],
    s1: ['Copied, {n} is open', 'Kopiert, {n} ist offen', 'Copiado, {n} está abierto'], s2: ['In {n}: paste it and send', 'In {n}: einfügen und senden', 'En {n}: pégalo y envíalo'], s3: ['The {x} texts come here by themselves', 'Die {x} Texte kommen von selbst hierher', 'Los {x} textos llegan aquí solos'],
    away: ['You can close this page. They land in the camera.', 'Du kannst die Seite schließen. Sie landen in der Kamera.', 'Puedes cerrar esta página. Llegan a la cámara.'], again: ['Copy again', 'Nochmal kopieren', 'Copiar otra vez'], stop: ['Stop', 'Stopp', 'Parar'],
    pasteT: ['{n} wrote them in the chat?', '{n} hat sie in den Chat geschrieben?', '¿{n} los escribió en el chat?'], pasteS: ['Copy its answer there, then tap here.', 'Kopier dort die Antwort, dann tipp hier.', 'Copia allí su respuesta y toca aquí.'], paste: ['Paste', 'Einfügen', 'Pegar'], box: ['Paste the answer here', 'Antwort hier einfügen', 'Pega aquí la respuesta'], take: ['Take them', 'Übernehmen', 'Usar'],
    none: ['There were no texts in it. Copy the whole answer in {n}, then try again.', 'Da waren keine Texte drin. Kopier in {n} die ganze Antwort und versuch es nochmal.', 'No había textos. Copia toda la respuesta en {n} e inténtalo otra vez.'], same: ['That is still your job. Copy the answer of {n}.', 'Das ist noch dein Auftrag. Kopier die Antwort von {n}.', 'Eso es todavía tu encargo. Copia la respuesta de {n}.'],
    got: ['{x} new texts are waiting', '{x} neue Texte warten', '{x} textos nuevos te esperan'], got1: ['1 new text is waiting', '1 neuer Text wartet', '1 texto nuevo te espera'], cam: ['To the camera', 'Zur Kamera', 'A la cámara'], stackT: ['{x} texts wait in the camera', '{x} Texte warten in der Kamera', '{x} textos esperan en la cámara'], stackT1: ['1 text waits in the camera', '1 Text wartet in der Kamera', '1 texto espera en la cámara'], use: ['Use this text', 'Diesen Text nehmen', 'Usar este texto'], del: ['Delete', 'Löschen', 'Borrar'],
    old: ['No answer came back. Tap the button to try again.', 'Es kam keine Antwort. Tipp auf den Knopf und versuch es nochmal.', 'No llegó respuesta. Toca el botón para intentarlo otra vez.'], used: ['Today’s quick texts are used up. This way there is no limit.', 'Die schnellen Texte für heute sind aufgebraucht. So gibt es keine Grenze.', 'Los textos rápidos de hoy se han agotado. Así no hay límite.'], busy: ['The quick texts are busy right now. This way you do not wait.', 'Die schnellen Texte haben gerade viel zu tun. So wartest du nicht.', 'Los textos rápidos están ocupados. Así no esperas.']
  };
  var MSG = '', NEWN = 0, BOX = false, LINK = '', ASKED = false, AC = null, SEND = 0, FROM = '', TICK = 0;
  function H() { var K = W.StudioConnectCore; return K ? K.HELPER : {name: 'AI', open: ''}; }
  function L() { return ['en', 'de', 'es'].indexOf(S.L) >= 0 ? S.L : 'en'; }
  function t(k, o) { o = o || {}; o.n = H().name; var r = T[k]; return r[{de: 1, es: 2}[L()] || 0].replace(/\{(\w+)\}/g, function (m, x) { return o[x] == null ? '' : String(o[x]); }); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function A() { return W.StudioAcc && W.StudioAcc.cur ? W.StudioAcc.cur() : null; }
  function langOf() { var a = A(); return a && ['en', 'de', 'es'].indexOf(a.lang) >= 0 ? a.lang : L(); }
  function ls(k) { try { return W.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, v); } catch (e) { } }
  function tell(what, n) { try { W.dispatchEvent(new CustomEvent('lowi:pack', {detail: {what: what || '', n: n || 0}})); } catch (e) { } }

  /* ---------- the stack ---------- */
  function qAll() { try { var o = JSON.parse(ls(QKEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function qId(lang) { var a = A() || {}; return (a.id || 'me') + '|' + (lang || langOf()); }
  function get(lang, now) {
    var o = qAll()[qId(lang)], a = A() || {}, seen = {}; if (!o || !Array.isArray(o.x) || Date.now() - (o.t || 0) > C.DAYS) return [];
    (a.vmSeen || []).forEach(function (x) { seen[String(x).trim()] = 1; }); if (now) seen[String(now).trim()] = 1;
    return o.x.filter(function (x) { return typeof x === 'string' && x.trim() && !seen[x.trim()]; });
  }
  function set(lang, list) { var all = qAll(), k = qId(lang); if (list.length) all[k] = {t: Date.now(), x: list.slice(0, C.KEEP)}; else delete all[k]; lsSet(QKEY, JSON.stringify(all)); }
  /* front: a batch somebody fetched on purpose lies on top of the few the camera wrote by itself */
  function push(lang, texts, now, front) {
    var l = get(lang, now), have = {}, add = []; l.concat(now ? [now] : []).forEach(function (x) { have[C.key(x)] = 1; });
    (texts || []).forEach(function (x) { x = String(x || '').trim(); var k = C.key(x); if (x && k && !have[k]) { have[k] = 1; add.push(x); } });
    set(lang, front ? add.concat(l) : l.concat(add)); tell('stack', add.length); return add.length;
  }
  function pop(lang, now) { var l = get(lang, now), x = l.shift() || ''; set(lang, l); tell('stack'); return x; }

  /* ---------- the errand ---------- */
  function run() { var r = null; try { r = JSON.parse(ls(RKEY) || 'null'); } catch (e) { } return r && r.body && r.body.job && Date.now() - r.at < 36 * 3600e3 ? r : null; }
  function pool() {
    var sw = S.sw ? S.sw() : [], K = W.StudioLiveCore; return K ? K.poolOf(A(), sw, 'spoken') : [];
  }
  function avoid(lang) { var a = A() || {}; return get(lang).concat((a.vmSeen || []).slice(0, 20)); }
  function make(n, topic) {
    var a = A() || {}, lang = langOf();
    return {action: 'pack', n: C.size(n), lang: lang, job: C.job({n: n, lang: lang, ui: L(), topic: topic, account: {name: a.name, bio: a.bio, about: a.about, angles: a.angles}, pool: pool(), liked: a.liked, avoid: avoid(lang)})};
  }
  /* laid down on the server and watched (studio/helper.js stands in between: 202, look, ask again). The same words again are the same
     errand, so a page that was closed finds its answer. */
  function send() {
    var r = run(); if (!r || AC) return; var my = ++SEND, ac = AC = W.AbortController ? new AbortController() : {signal: undefined, abort: function () { }};
    S.pack(r.body, ac.signal).then(function (j) { if (my !== SEND) return; AC = null; land(j && j.texts, r); }, function (e) {
      if (my !== SEND) return; AC = null; var m = String(e && e.message || '');
      if (e && e.name === 'AbortError') return;
      /* no server or no sign-in: the words are copied all the same, and Paste still works. Only an errand that is really over is forgotten. */
      if (/^(helper_failed|stopped|ai_failed)$/.test(m)) { lsSet(RKEY, null); MSG = m === 'stopped' ? '' : t('old'); tell('end'); if (MSG && !el() && S.toast) S.toast(MSG); } else if (/^(helper_full|helper_day)$/.test(m) && W.StudioHelper) MSG = W.StudioHelper.why(e);
      paint();
    });
  }
  function end() { SEND++; if (AC) { try { AC.abort(); } catch (e) { } AC = null; } lsSet(RKEY, null); }
  function land(texts, r) {
    var l = C.clean(texts, []), n = push(r.body.lang, l, '', true); lsSet(RKEY, null); BOX = false; NEWN = n; MSG = l.length ? '' : t('none');
    tell('got', n); paint(); if (n && !el() && !D.documentElement.classList.contains('st-camone') && S.toast) S.toast(t(n === 1 ? 'got1' : 'got', {x: n})); return n;
  }
  function took(raw) {
    var r = run() || {body: {lang: langOf()}}, s = String(raw || '');
    if (r.body.job && s.indexOf(r.body.job.slice(0, 60)) >= 0) { MSG = t('same'); return paint(); }
    var l = C.read(s, []); if (!l.length) { MSG = t('none'); BOX = true; return paint(); }
    end(); land(l, r);
  }

  /* ---------- the page ---------- */
  function P() { return W.StudioPages; }
  function el() { return P() ? P().get(PG) || null : null; }
  function num() { return C.size(ls(NKEY)); }
  function topic() { var f = D.getElementById('pkAbout'); return f ? f.value.trim() : FROM; }
  function goBtn(label, cls) { var h = H(); return '<a class="ld-btn ld-btn--block ' + cls + '" data-pk="go" href="' + esc(h.open) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span></a>'; }
  function say() { return '<p class="cx-msg pk-msg" role="status">' + esc(MSG) + '</p>'; }
  function html() {
    var r = run(), lang = langOf(), st = get(lang), o = '<p class="pk-lead">' + esc(t('lead')) + '</p>', k = C.examples(pool()).length;
    if (NEWN) o += '<section class="ho-al pk-got" role="status"><b>' + esc(t(NEWN === 1 ? 'got1' : 'got', {x: NEWN})) + '</b><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-pk="cam">' + esc(t('cam')) + '</button></section>';
    if (r) {
      o += '<section class="ho-al pk-run"><ol class="sh-st"><li class="is-ok"><i aria-hidden="true">✓</i><span>' + esc(t('s1')) + '</span></li><li><i aria-hidden="true">2</i><span>' + esc(t('s2')) + '</span></li><li><i aria-hidden="true">3</i><span>' + esc(t('s3', {x: r.body.n})) + '</span></li></ol>' +
        '<p class="pk-note">' + esc(t('away')) + '</p><div class="pk-two">' + goBtn(t('again'), 'ld-btn--glass') + '<button type="button" class="ld-btn ld-btn--glass" data-pk="stop">' + esc(t('stop')) + '</button></div></section>';
      o += '<section class="ho-al pk-paste"><b>' + esc(t('pasteT')) + '</b><p class="pk-note">' + esc(t('pasteS')) + '</p>' + (MSG ? say() : '') + (BOX ? '<textarea id="pkBox" class="ld-field st-area" rows="5" placeholder="' + esc(t('box')) + '" aria-label="' + esc(t('box')) + '"></textarea><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-pk="take">' + esc(t('take')) + '</button>'
        : '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-pk="paste">' + esc(t('paste')) + '</button>') + '</section>';
    } else if (!NEWN) {
      o += '<section class="ho-al"><h2 id="pkMany">' + esc(t('many')) + '</h2><div class="pk-n" role="radiogroup" aria-labelledby="pkMany">' + C.SIZES.map(function (n) { return '<button type="button" role="radio" aria-checked="' + (n === num()) + '" data-pk="n" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
        '<label for="pkAbout">' + esc(t('about')) + '</label><input id="pkAbout" class="ld-field" maxlength="200" autocomplete="off" placeholder="' + esc(t('aboutP')) + '" value="' + esc(FROM) + '"><p class="pk-note">' + esc(t(k > 1 ? 'withX' : k ? 'with1' : 'with0', {k: k})) + '</p>' + goBtn(t('go'), 'ld-btn--primary') + '<p class="pk-note pk-c">' + esc(t('goS')) + '</p></section>';
    }
    if (MSG && !r) o = o.replace('</p>', '</p>' + say());
    if (st.length) o += '<section class="ho-al pk-st"><b>' + esc(t(st.length === 1 ? 'stackT1' : 'stackT', {x: st.length})) + '</b><ul>' + st.map(function (x, i) { return '<li><button type="button" class="pk-t" data-pk="use" data-i="' + i + '" aria-label="' + esc(t('use') + ': ' + x) + '">' + esc(x) + '</button><button type="button" class="pk-x" data-pk="del" data-i="' + i + '" aria-label="' + esc(t('del') + ': ' + x) + '">×</button></li>'; }).join('') + '</ul></section>';
    return '<div class="cx ho pk">' + o + '</div>';
  }
  function paint() {
    var e = el(), b = e && e.querySelector('.pk'); if (!b) return; var f = D.getElementById('pkAbout'), v = D.getElementById('pkBox'), was = v ? v.value : '', act = D.activeElement && b.contains(D.activeElement) ? D.activeElement.id || D.activeElement.getAttribute('data-pk') : '';
    if (f) FROM = f.value; b.outerHTML = html(); v = D.getElementById('pkBox'); if (v && was) v.value = was; if (act) { var x = e.querySelector('#' + act) || e.querySelector('[data-pk="' + act + '"]'); if (x) try { x.focus({preventScroll: true}); } catch (z) { } }
  }
  /* the address of the job, there before the tap: the copy has to happen inside it */
  function link() { if (LINK || ASKED || !W.StudioHelper || !W.StudioHelper.pass) return; ASKED = true; W.StudioHelper.pass().then(function (u) { LINK = u || ''; ASKED = false; }, function () { ASKED = false; }); }
  function xBtn() { return D.documentElement.classList.contains('st-camone') ? '<button type="button" class="sty-x" data-pk="back" aria-label="' + esc({de: 'Zurück', es: 'Atrás'}[L()] || 'Back') + '">×</button>' : ''; }
  function open(o) {
    if (!P()) return false; o = o || {}; NEWN = 0; BOX = false; MSG = o.why === 'share_used' ? t('used') : o.why === 'busy' ? t('busy') : ''; if (MSG && W.StudioHelper && W.StudioHelper.calm) W.StudioHelper.calm(); link(); send();
    P().push(PG, {title: t('title'), cls: 'pk-pg', end: xBtn(), html: html(), onClose: function () { NEWN = 0; MSG = ''; BOX = false; }, render: function (body) { if (!body.__pk) { body.__pk = 1; body.addEventListener('click', tap); } }});
    return true;
  }
  function gate() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return true; } return false; }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-pk]') : null; if (!b) return; var k = b.getAttribute('data-pk'), i = +b.getAttribute('data-i'), lang = langOf(), st;
    if (k === 'n') { lsSet(NKEY, b.getAttribute('data-v')); return paint(); }
    if (k === 'go') {
      if (gate()) return e.preventDefault(); var r = run(); if (!r) { r = {at: Date.now(), body: make(num(), topic())}; lsSet(RKEY, JSON.stringify(r)); }
      if (S.copy) S.copy(C.order(L(), r.body.n, r.body.job, LINK)); MSG = ''; NEWN = 0; send(); tell('go');
      if (W.StudioHandoff && W.StudioHandoff.app) W.StudioHandoff.app(e); setTimeout(paint, 60); return;
    }
    if (k === 'stop') { end(); MSG = ''; BOX = false; tell('end'); return paint(); }
    if (k === 'paste') {
      var c = W.navigator.clipboard, box = function () { BOX = true; paint(); var x = D.getElementById('pkBox'); if (x) try { x.focus(); } catch (z) { } };
      if (!c || !c.readText) return box(); return c.readText().then(function (s) { if (String(s || '').trim()) took(s); else box(); }, box);
    }
    if (k === 'take') { var v = D.getElementById('pkBox'); return took(v ? v.value : ''); }
    if (k === 'back') return P().close(PG);
    if (k === 'cam') return toCam('');
    st = get(lang); if (k === 'del') { st.splice(i, 1); set(lang, st); tell('stack'); return paint(); }
    if (k === 'use' && st[i]) { var x = st.splice(i, 1)[0]; set(lang, st); tell('stack'); return toCam(x); }
  }
  /* back to the camera: it is under this page, or it opens (studio/space.js film) */
  function toCam(text) {
    if (D.documentElement.classList.contains('st-camone')) { P().close(PG); if (W.StudioCam && W.StudioCam.take) W.StudioCam.take(text); return; }
    if (!text) text = pop(langOf()); if (W.StudioSpace && W.StudioSpace.film) W.StudioSpace.film(text); else P().close(PG);
  }
  W.StudioPack = {open: open, get: get, push: push, pop: pop, set: set, running: function () { return !!run(); }, _took: took};
  /* an errand from before the app was closed: its answer may lie there already */
  if (run()) setTimeout(send, 900);
})(window, document);
