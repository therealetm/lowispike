/* copied.js (1 Jan 2027, DECISIONS.md "Copied, now paste it"): the one page between a button that copies something for the person's own
   assistant and the assistant itself. The owner: "if you press on something and it just feels like you did nothing ... you don't know
   that you're supposed to [paste]. 8-year-olds and 80-year-olds are very slow."
   Every such button of app and Studio comes here (studio/handoff.js give(), eat-kitchen.js tell()). Four moments, one big thing each:
     go    Copied! Now paste it.      a drawing and three short steps, the button opens the assistant (and copies once more)
     back  Did you send it?           stands here when the person comes back: yes, or open it again
     done  All good!                  nothing to do now, or: answer it over there
     hand  copying did not work       the text itself, to copy by hand. "Copied" is never said when nothing was copied
   Nothing here knows whether it was really sent: only the person says so. The assistant's name comes from outside ({n}).
   show({text, n, lang, href, get, code, copy(text) -> Promise<bool>, open(event, failed), put(html), close(), talk, onOpen, onSent}) */
(function (W, D) {
  'use strict';
  if (!W || W.LowiCopied) return;
  var T = {
    ok: ['Copied!', 'Kopiert!', '¡Copiado!'], now: ['Now paste it in {n}.', 'Jetzt in {n} einfügen.', 'Ahora pégalo en {n}.'],
    s1: ['Hold your finger on the text box', 'Finger auf das Textfeld halten', 'Mantén el dedo en el cuadro de texto'], s2: ['Tap “{p}”', 'Auf „{p}“ tippen', 'Toca «{p}»'], s3: ['Send it', 'Abschicken', 'Envíalo'],
    box: ['Text box', 'Textfeld', 'Cuadro de texto'], go: ['Open {n}', '{n} öffnen', 'Abrir {n}'],
    q: ['Did you send it?', 'Abgeschickt?', '¿Lo has enviado?'], qS: ['Paste it in {n}, then send it.', 'In {n} einfügen, dann abschicken.', 'Pégalo en {n} y envíalo.'], yes: ['Yes, I sent it', 'Ja, abgeschickt', 'Sí, enviado'], no: ['No, open {n} again', 'Nein, {n} nochmal öffnen', 'No, abrir {n} otra vez'],
    all: ['All good!', 'Alles gut!', '¡Todo bien!'], allS: ['You can do something else now. It comes to LOWiSPIKE by itself.', 'Du kannst jetzt etwas anderes machen. Es kommt von selbst in LOWiSPIKE an.', 'Ahora puedes hacer otra cosa. Llega solo a LOWiSPIKE.'],
    talk: ['Now talk with {n}', 'Jetzt mit {n} reden', 'Ahora habla con {n}'], talkS: ['{n} asks you something. Answer there, then come back.', '{n} fragt dich etwas. Antworte dort und komm dann zurück.', '{n} te pregunta algo. Responde ahí y luego vuelve.'], ok2: ['OK', 'OK', 'OK'],
    hand: ['Copy this yourself', 'Bitte selbst kopieren', 'Cópialo tú'], handS: ['Hold your finger on the text and tap “{c}”. Then open {n} and paste it.', 'Halte den Finger auf den Text und tippe auf „{c}“. Dann {n} öffnen und einfügen.', 'Mantén el dedo en el texto y toca «{c}». Luego abre {n} y pégalo.'],
    inv: ['No {n} yet?', 'Noch kein {n}?', '¿Aún sin {n}?'],   /* 2 Jan 2027: the code itself, not a small link (invite.js) */
    get: ['No {n} yet? Get it here', 'Noch kein {n}? Hier holen', '¿Aún sin {n}? Consíguelo aquí'], noApp: ['{n} did not open. Tap once more.', '{n} ging nicht auf. Tipp noch einmal.', '{n} no se abrió. Toca otra vez.']
  };
  var CUR = null, LAST = null, ios = /iPhone|iPad|iPod/.test(navigator.userAgent || '') || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  /* the word that really stands on this phone: a German iPhone says "Einsetzen", everything else "Einfügen" */
  var PASTE = ['Paste', ios ? 'Einsetzen' : 'Einfügen', 'Pegar'], COPY = ['Copy', 'Kopieren', 'Copiar'];
  function li(o) { var l = String(o.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function t(k) { var o = CUR.o, i = li(o); return esc(T[k][i].split('{n}').join(o.n).split('{p}').join(PASTE[i]).split('{c}').join(COPY[i])); }
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">', TICK = SVG + '<path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function link(k) { return '<a class="cpd-btn" data-cpd="open" href="' + esc(CUR.o.href) + '" target="_blank" rel="noopener">' + t(k) + '</a>'; }
  function btn(a, k, cls) { return '<button type="button" class="cpd-btn' + (cls ? ' ' + cls : '') + '" data-cpd="' + a + '">' + t(k) + '</button>'; }
  function head(ok, h, s) { return (ok ? '<i class="cpd-ok" aria-hidden="true">' + TICK + '</i>' : '') + '<h2 tabindex="-1">' + t(h) + '</h2><p class="cpd-s">' + t(s) + '</p>'; }
  /* what it looks like over there: an empty text box with the little word above it. The steps say the same for who reads */
  function steps() {
    return '<div class="cpd-how"><div class="cpd-pic" aria-hidden="true"><b>' + esc(PASTE[li(CUR.o)]) + '</b><span>' + t('box') + '</span><i>' + SVG + '<path d="M12 19V6M6 11.5L12 5.5l6 6"/></svg></i></div>' +
      '<ol>' + ['s1', 's2', 's3'].map(function (k, n) { return '<li><b aria-hidden="true">' + (n + 1) + '</b><span>' + t(k) + '</span></li>'; }).join('') + '</ol></div>';
  }
  function html() {
    var o = CUR.o, s = CUR.step, h;
    if (s === 'wait') h = '';
    else if (s === 'hand') h = head(false, 'hand', 'handS') + '<textarea class="cpd-text" readonly rows="6" aria-label="' + t('hand') + '">' + esc(o.text) + '</textarea>' + link('go');
    else if (s === 'back') h = head(false, 'q', 'qS') + steps() + btn('yes', 'yes') + '<a class="cpd-btn is-ghost" data-cpd="open" href="' + esc(o.href) + '" target="_blank" rel="noopener">' + t('no') + '</a>';
    else if (s === 'done') h = o.talk ? head(true, 'talk', 'talkS') + link('go') + btn('end', 'ok2', 'is-ghost') : head(true, 'all', 'allS') + btn('end', 'ok2');
    else h = head(true, 'ok', 'now') + steps() + link('go');
    return '<div class="cpd cpd--' + s + '" role="status">' + h + '<p class="cpd-msg">' + (CUR.msg ? t(CUR.msg) : '') + '</p>' + (o.get && /^(go|back|hand)$/.test(s) ? W.LowiInvite && !W.LowiInvite.have() && W.StudioPages ? '<div class="cpd-inv"><p>' + t('inv') + '</p>' + W.LowiInvite.card(true) + '</div>' : W.LowiInvite && !W.LowiInvite.have() ? '<button type="button" class="cpd-get" data-mg="open">' + t('get') + '</button>' : W.LowiInvite && !W.StudioPages ? '' : '<a class="cpd-get" data-cpd="get" href="' + esc(o.get) + '" target="_blank" rel="noopener">' + t('get') + '</a>' : '') + '</div>';
  }
  function paint(focus) { if (!CUR) return; CUR.o.put(html()); var h = focus && D.querySelector('.cpd h2'); if (h) try { h.focus({preventScroll: true}); } catch (e) { } }
  function copy() { var me = CUR; return Promise.resolve(me.o.copy(me.o.text)).then(function (ok) { return ok !== false; }, function () { return false; }).then(function (ok) { if (CUR !== me) return; if (!ok) { me.bad = true; if (me.step === 'wait') { me.step = 'hand'; paint(true); } } else { me.bad = false; if (me.step === 'wait' || me.step === 'hand') { me.step = 'go'; paint(true); } } }); }
  function show(o) {
    LAST = D.activeElement; var me = CUR = {o: o, step: 'wait', msg: ''}; copy(); paint();
    /* a browser that never answers: then nobody knows, and the text stands there to copy by hand */
    setTimeout(function () { if (CUR === me && me.step === 'wait') { me.step = 'hand'; paint(true); } }, 1500); return true;
  }
  function tap(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-cpd]') : null; if (!b || !CUR) return; var k = b.getAttribute('data-cpd'), me = CUR, o = me.o;
    if (k === 'open') {
      if (!me.bad) copy(); me.msg = ''; if (o.open) o.open(e, function () { if (CUR === me) { me.msg = 'noApp'; paint(); } });
      if (!me.went && o.onOpen) o.onOpen(); me.went = true; setTimeout(function () { if (CUR === me && me.step !== 'done') { me.step = 'back'; paint(); } }, 400); return;
    }
    if (k === 'get') { if (o.code) { try { o.copy(o.code); } catch (x) { } } return; }
    if (k === 'yes') { me.step = 'done'; me.msg = ''; paint(true); if (o.onSent) o.onSent(); return; }
    if (k === 'end') o.close();
  }
  D.addEventListener('click', tap);
  /* the page around it was closed (its own Back, the phone's Back): nothing of it stays */
  function gone() { var l = LAST; CUR = LAST = null; if (l && l.isConnected && l.focus) try { l.focus({preventScroll: true}); } catch (e) { } }
  W.LowiCopied = {show: show, gone: gone, on: function () { return !!CUR; }, _T: T};
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
