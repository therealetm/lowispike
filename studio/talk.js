/* studio/talk.js (31 Dec 2026): "How you talk". Emmanuel, 31 Dec 2026: "a talk like me sheet ... [the assistant] tells us, just have a phone
   call with me, have a chat with me ... a casual 1 minute to 2 minute conversation ... So it learns how the person speaks".
   One tap takes the person to their assistant; it talks with them, writes the sheet, and the sheet comes here by itself (studio-mcp keeps
   it with the person's photos and voice). From then on "Sound like me" is on in "Make a video". Did the assistant only show it in the
   chat, it is pasted here. Style: scan.css (.ys-). Opens only by a tap on data-yt="open". */
(function (W, D) {
  'use strict';
  var K = W.StudioConnectCore, S = W.STUDIO, P = W.StudioPages, ME = W.StudioMe; if (!K || !S || !P || !ME || !ME.kit || W.StudioTalk) return;
  var KIT = ME.kit, PG = 'talk', RKEY = 'lowi.studio.talk.v1', LI = {de: 1, es: 2}[K.langOf(S.L)] || 0, esc = S.esc;
  var T = {
    title: ['How you talk', 'Wie du redest', 'Cómo hablas'], cardN: ['So your videos sound like you', 'Damit deine Videos nach dir klingen', 'Para que tus vídeos suenen a ti'], cardY: ['Learnt. Your videos sound like you.', 'Gelernt. Deine Videos klingen nach dir.', 'Aprendido. Tus vídeos suenan a ti.'], cardW: ['{n} is waiting to talk with you', '{n} wartet auf euer Gespräch', '{n} espera para hablar contigo'],
    lead: ['Chat with {n} for 2 minutes. Then your videos sound like you.', 'Rede 2 Minuten mit {n}. Dann klingen deine Videos nach dir.', 'Habla 2 minutos con {n}. Después tus vídeos suenan a ti.'], how: ['{n} asks you a few easy questions, by voice or in writing. Just talk like you always do.', '{n} stellt dir ein paar leichte Fragen, per Stimme oder geschrieben. Rede einfach wie immer.', '{n} te hace unas preguntas fáciles, por voz o por escrito. Habla como siempre.'],
    go: ['Copy and open {n}', 'Kopieren und {n} öffnen', 'Copiar y abrir {n}'], s1: ['Copied, {n} is open', 'Kopiert, {n} ist offen', 'Copiado, {n} está abierto'], s2: ['In {n}: paste it, send it and chat', 'In {n}: einfügen, senden und reden', 'En {n}: pégalo, envíalo y habla'], s3: ['The result comes here by itself', 'Das Ergebnis kommt von selbst hierher', 'El resultado llega aquí solo'], away: ['You can close this page.', 'Du kannst die Seite schließen.', 'Puedes cerrar esta página.'],
    again: ['Copy again', 'Nochmal kopieren', 'Copiar otra vez'], stop: ['Stop', 'Stopp', 'Parar'], own: ['{n} only showed it in the chat? Copy it there and paste it here:', '{n} hat es nur im Chat gezeigt? Dort kopieren und hier einfügen:', '¿{n} solo lo mostró en el chat? Cópialo allí y pégalo aquí:'], ownB: ['Save it', 'Speichern', 'Guardar'], short: ['That is too short. Paste the whole text.', 'Das ist zu kurz. Füg den ganzen Text ein.', 'Es muy corto. Pega el texto entero.'],
    like: ['This is how you sound', 'So klingst du', 'Así suenas'], sheet: ['What {n} learnt', 'Was {n} gelernt hat', 'Lo que {n} aprendió'], use: ['Every new video text is worded like this. You can turn it off in \u201cMake a video\u201d.', 'Jeder neue Videotext klingt so. In \u201eVideo machen\u201c kannst du es ausschalten.', 'Cada texto nuevo suena así. Puedes apagarlo en \u00abCrear un vídeo\u00bb.'], copy: ['Copy the text', 'Text kopieren', 'Copiar el texto'], copied: ['Copied', 'Kopiert', 'Copiado'], redo: ['Not me? Talk again', 'Nicht ich? Nochmal reden', '¿No soy yo? Hablar otra vez'],
    del: ['Delete', 'Löschen', 'Borrar'], sure: ['Delete? Tap again', 'Löschen? Nochmal tippen', '¿Borrar? Toca otra vez'], busy: ['One moment …', 'Einen Moment …', 'Un momento …'], retry: ['Try again', 'Nochmal versuchen', 'Intentar otra vez'], eLoad: ['This could not be loaded.', 'Das konnte nicht geladen werden.', 'No se pudo cargar.'], eSave: ['This could not be saved. Your text is still here.', 'Das konnte nicht gespeichert werden. Dein Text ist noch da.', 'No se pudo guardar. Tu texto sigue aquí.'], old: ['Nothing came back. Tap the button to try again.', 'Es kam nichts zurück. Tipp auf den Knopf und versuch es nochmal.', 'No llegó nada. Toca el botón para intentarlo otra vez.'], eLink: ['The message was not ready yet. Tap again.', 'Die Nachricht war noch nicht bereit. Tipp nochmal.', 'El mensaje aún no estaba listo. Toca otra vez.'],
    msg: ['Let\u2019s talk for 2 minutes, by voice or here in the chat, so you learn how I talk. Open this first, it says how it works, then ask me your first question: {u}', 'Lass uns 2 Minuten reden, per Stimme oder hier im Chat, damit du lernst, wie ich rede. Öffne zuerst das hier, da steht, wie es geht, und stell mir dann deine erste Frage: {u}', 'Hablemos 2 minutos, por voz o aquí en el chat, para que aprendas cómo hablo. Abre primero esto, ahí dice cómo funciona, y hazme tu primera pregunta: {u}']
  };
  function t(k, o) { o = o || {}; o.n = K.HELPER.name; return T[k][LI].replace(/\{(\w+)\}/g, function (m, x) { return o[x] == null ? '' : String(o[x]); }); }
  function get() { var o = null; try { o = JSON.parse(W.localStorage.getItem(RKEY) || 'null'); } catch (e) { } return o && o.body && Date.now() - o.at < 36 * 3600e3 ? o : null; }
  function keep(v) { try { if (v) W.localStorage.setItem(RKEY, JSON.stringify(v)); else W.localStorage.removeItem(RKEY); } catch (e) { } }
  function sheet() { var m = KIT.state(); return m && m.talk || null; }
  function gate() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return true; } return false; }
  var AC = null, SEND = 0, LINK = '', ASK = null, RED = '', MSG = '', SURE = false, LOADED = false, TEXT = '', DONE = false;
  function send() {
    var r = get(); if (!r || AC) return; var my = ++SEND, ac = AC = W.AbortController ? new AbortController() : {signal: undefined, abort: function () { }};
    S.pack(r.body, ac.signal).then(function () { if (my !== SEND) return; AC = null; keep(null); KIT.load(true).then(paint, paint); }, function (e) {
      if (my !== SEND) return; AC = null; if (e && e.name === 'AbortError') return; var m = String(e && e.message || '');
      if (/^(helper_failed|stopped|ai_failed)$/.test(m)) { keep(null); if (m !== 'stopped') RED = 'old'; } else if (/^(helper_full|helper_day)$/.test(m) && W.StudioHelper) MSG = W.StudioHelper.why(e); paint();
    });
  }
  function end() { SEND++; if (AC) { try { AC.abort(); } catch (e) { } AC = null; } keep(null); }
  function link() { if (LINK) return Promise.resolve(LINK); if (!W.StudioHelper || !W.StudioHelper.pass) return Promise.resolve(''); if (!ASK) ASK = W.StudioHelper.pass().then(function (u) { LINK = u || ''; ASK = null; return LINK; }, function () { ASK = null; return ''; }); return ASK; }
  function go(e) {
    if (gate()) return e.preventDefault(); if (!LINK) { e.preventDefault(); RED = 'eLink'; paint(); return link(); }
    if (!get()) keep({at: Date.now(), body: {action: 'talk', n: Date.now()}}); RED = ''; MSG = '';
    if (S.copy) S.copy(t('msg', {u: LINK})); send(); if (W.StudioHandoff && W.StudioHandoff.app) W.StudioHandoff.app(e); setTimeout(paint, 60);
  }
  function btn(k, label, cls) { return '<button type="button" class="ld-btn ld-btn--block ' + (cls || 'ld-btn--glass') + '" data-yt="' + k + '"><span>' + esc(label) + '</span></button>'; }
  function goBtn(label, cls) { return '<a class="ld-btn ld-btn--block ' + (cls || 'ld-btn--primary') + '" data-yt="go" href="' + esc(K.HELPER.open) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span></a>'; }
  function red(k, again) { return W.LowiNotice && W.LowiNotice.box ? W.LowiNotice.box({text: t(k), button: t('retry'), attr: 'data-yt="' + again + '"'}) : '<p role="alert">' + esc(t(k)) + '</p>' + btn(again, t('retry')); }
  function sec(hue, h, inner) { return '<section class="ys-s bx-t bx-k-' + hue + '">' + (h ? '<h2 class="ys-h">' + esc(h) + '</h2>' : '') + inner + '</section>'; }
  function note(k) { return '<p class="ys-note">' + esc(t(k)) + '</p>'; }
  function html() {
    if (!LOADED) return '<div class="ys">' + (RED === 'eLoad' ? red('eLoad', 'load') : '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('busy')) + '</span></p>') + '</div>';
    var r = get(), s = sheet(), m = MSG ? '<p class="cx-msg is-on" role="status">' + esc(MSG) + '</p>' : '';
    if (r) return '<div class="ys">' + sec('teal', '', '<ol class="sh-st"><li class="is-ok"><i aria-hidden="true">✓</i><span>' + esc(t('s1')) + '</span></li><li><i aria-hidden="true">2</i><span>' + esc(t('s2')) + '</span></li><li><i aria-hidden="true">3</i><span>' + esc(t('s3')) + '</span></li></ol>' + note('away') + m + '<div class="ys-two">' + goBtn(t('again'), 'ld-btn--glass') + btn('stop', t('stop')) + '</div>') +
      sec('violet', '', note('own') + '<textarea class="ys-ta" id="ytText" rows="4" maxlength="3500" aria-label="' + esc(t('own')) + '">' + esc(TEXT) + '</textarea>' + (RED === 'short' || RED === 'eSave' ? '<p class="cx-msg is-on" role="alert">' + esc(t(RED)) + '</p>' : '') + btn('save', t('ownB'))) + '</div>';
    if (s) return '<div class="ys">' + (RED && RED !== 'eLoad' ? red(RED, 'clear') : '') + (s.sample ? sec('teal', t('like'), '<p class="ys-lead ys-q">' + esc(s.sample) + '</p>' + note('use')) : '') + sec('violet', t('sheet'), '<p class="ys-text">' + esc(s.text) + '</p>' + (s.sample ? '' : note('use')) + btn('copy', DONE ? t('copied') : t('copy'))) +
      goBtn(t('redo'), 'ld-btn--glass') + '<p class="ys-c"><button type="button" class="st-quiet' + (SURE ? ' is-sure' : '') + '" data-yt="del">' + esc(t(SURE ? 'sure' : 'del')) + '</button></p></div>';
    return '<div class="ys">' + sec('teal', '', '<p class="ys-lead">' + esc(t('lead')) + '</p>' + note('how') + (RED ? red(RED, 'clear') : m) + goBtn(t('go'))) + '</div>';
  }
  function body() { var el = P.get(PG); return el ? el.querySelector('.st-pg-b') : null; }
  function paint() { var b = body(); if (b) b.innerHTML = html(); tell(); }
  function cardIn() { return '<span class="ys-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.500h16v10.500h-9L6.500 20v-4H4z"/><path d="M8.500 9.300v3M12 8.300v5M15.500 9.300v3"/></svg></span><span class="ys-tx"><b>' + esc(t('title')) + '</b><small>' + esc(t(sheet() ? 'cardY' : get() ? 'cardW' : 'cardN')) + '</small></span><span class="ys-go" aria-hidden="true">›</span>'; }
  function tell() { D.querySelectorAll('.yt-card').forEach(function (e) { e.innerHTML = cardIn(); }); if (W.StudioRemix && W.StudioRemix.paste) W.StudioRemix.paste.paint(); }
  function load() { RED = ''; return KIT.load(true).then(function () { LOADED = true; paint(); }, function (e) { if (e && /members_only|sign_in/.test(e.message)) { P.close(PG); if (W.StudioMember) W.StudioMember.sheet('ai'); return; } RED = 'eLoad'; paint(); }); }
  function open() {
    if (gate()) return; SURE = false; DONE = false; LOADED = false; RED = ''; MSG = '';
    P.push(PG, {title: t('title'), html: html(), render: function (b) { b.addEventListener('click', tap); b.addEventListener('input', function (e) { if (e.target.id === 'ytText') TEXT = e.target.value; }); }, onClose: tell}); link(); load().then(send);
  }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-yt]') : null; if (!b) return; var k = b.getAttribute('data-yt'); if (k === 'open') return; e.stopPropagation(); if (k !== 'del') SURE = false;
    if (k === 'go') return go(e); if (k === 'stop') { end(); return paint(); } if (k === 'load') return load(); if (k === 'clear') { RED = ''; return paint(); }
    if (k === 'copy') { if (S.copy) S.copy(sheet().text); DONE = true; paint(); return setTimeout(function () { DONE = false; paint(); }, 1800); }
    if (k === 'del') { if (!SURE) { SURE = true; return paint(); } SURE = false; return KIT.set({talk: null}).then(paint, function () { RED = 'eLoad'; LOADED = false; paint(); }); }
    if (k === 'save') { if (TEXT.trim().length < K.TALKS.least) { RED = 'short'; return paint(); } return KIT.set({talk: TEXT}).then(function () { TEXT = ''; RED = ''; end(); paint(); }, function () { RED = 'eSave'; paint(); }); }
  }
  D.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-yt="open"]') : null; if (b) { e.preventDefault(); open(); } });
  W.StudioTalk = {open: open, has: function () { return !!sheet(); }, running: function () { return !!get(); }, card: function () { return '<button type="button" class="ys-card yt-card bx-t bx-low bx-k-violet" data-yt="open">' + cardIn() + '</button>'; }, _T: T};
  ME.on(tell); if (get()) setTimeout(send, 1500);
})(window, document);
