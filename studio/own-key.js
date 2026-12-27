/* studio/own-key.js (27 Dec 2026, night): the page "Your own key" (Studio > You > AI, the row under "AI credits").
   Emmanuel, 27 Dec 2026, about a creator app he had seen: "within the app they were able to use whatever video model they want. I
   want to do that too ... and I don't know if he did it in a way where he would profit from it, or where it's just somehow you use
   your API key or whatever." The answer (DECISIONS.md "which model makes it, and your own key"): credits by default, and for
   members their own key, so their pictures and videos run on their own account at the model company and take no credits here.
   The page says, in this order: what it is, who pays whom, three steps to get a key, and per provider (the model marketplace, and
   Google's AI key) one field with Paste, Save and Remove right under it and what stands for it now: On (with the key's last four
   signs) / Not set / Refused by the provider. Someone who is not a member reads the same and gets the membership sheet.
   The key itself is not kept or sent by this file: it goes from the field straight into StudioAiMedia.own.set (studio/ai-media.js:
   localStorage lowi.studio.ownkey.v1, this phone only, in no backup, gone at sign-out) and the field is emptied at once. The page
   never shows a saved key again, only its last four signs. Nothing here asks a server: whether a key is a real one is seen the
   first time something is made with it (the provider's "no" comes back as own_key and the page then says "Refused").
   Nothing opens by itself; Back goes one step. Words (EN / DE / ES): studio/remix-core.js. Look: studio/remix.css (.ok-*). */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioRemixCore, P = W.StudioPages; if (!S || !C || !P || W.StudioOwnKey) return;
  var L = C.langOf(S.L), esc = S.esc, PID = 'rx-key', SURE = '', MSG = {}, sureT = 0, CHANGED = null;   /* MSG: what the last tap did, per provider; CHANGED: told when a key was saved or removed */
  function t(k, o) { return C.t(k, L, o); }
  function own() { var a = W.StudioAiMedia; return a && a.own ? a.own : null; }
  function shut() { var m = W.StudioMember; return !!(m && m.ok && m.ok() === false); }   /* known not to be a member; the server decides in any case */
  function label(p) { return t(p === 'fal' ? 'keyFal' : 'keyGoogle'); }
  /* the models that provider makes, as the person reads them on the video screen */
  function names(p) { return C.MODELS.filter(function (m) { return m.provider === p; }).map(function (m) { return m.name; }).join(', '); }
  function stateHTML(p) {
    var o = own(), st = o ? o.state(p) : 'off', tail = o ? o.tail(p) : '';
    return '<span class="ok-state' + (st === 'on' ? ' is-on' : st === 'bad' ? ' is-bad' : '') + '">' + esc(st === 'on' ? t('keyOn') + ' · ' + t('keyEnds', {x: tail}) : st === 'bad' ? t('keyBad') + ' · ' + t('keyEnds', {x: tail}) : t('keyOff')) + '</span>';
  }
  function cardHTML(p) {
    var o = own(), has = !!(o && o.has(p)), sure = SURE === p, lock = shut(), m = MSG[p] || {};
    return '<section class="ok-card" data-p="' + p + '" aria-label="' + esc(label(p)) + '"><p class="ok-head"><b>' + esc(label(p)) + '</b>' + stateHTML(p) + '</p>' +
      '<p class="rx-fine">' + esc(t('keyFor', {l: names(p)})) + '</p>' +
      (lock ? '' : '<div class="ok-row"><input class="ok-field" id="okField-' + p + '" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="220" data-ok="field" aria-label="' + esc(t('keyFieldA', {p: label(p)})) + '" placeholder="' + esc(t('keyField')) + '">' +
        '<button type="button" class="ld-btn ld-btn--glass ok-paste" data-ok="paste">' + esc(t('keyPaste')) + '</button></div>') +
      '<p class="rx-fine' + (m.bad ? ' rx-err' : '') + ' ok-msg" role="status">' + esc(m.text || '') + '</p>' +
      (lock && !has ? '' : '<div class="rx-two">' + (lock ? '' : '<button type="button" class="ld-btn ld-btn--primary" data-ok="save" data-kb-send aria-disabled="true">' + esc(t('keySave')) + '</button>') +
        (has ? '<button type="button" class="ld-btn ld-btn--glass ok-del' + (sure ? ' is-sure' : '') + '" data-ok="drop">' + esc(t(sure ? 'keyRemoveQ' : 'keyRemove')) + '</button>' : '') + '</div>') + '</section>';
  }
  function html() {
    return '<p class="ok-lead">' + esc(t('keyLead')) + '</p><p class="ok-money">' + esc(t('keyMoney')) + '</p>' +
      '<p class="ld-label">' + esc(t('keyHow')) + '</p><ol class="ok-steps">' + ['keyStep1', 'keyStep2', 'keyStep3'].map(function (k) { return '<li><span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ol>' +
      (shut() ? '<p class="rx-fine ok-member">' + esc(t('keyMember')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block ok-join" data-ok="join">' + esc(t('keyJoin')) + '</button>' : '') +
      C.OWN.map(cardHTML).join('') + '<p class="rx-fine ok-safe">' + esc(t('keySafe')) + '</p>';
  }
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  /* one provider's card is drawn again; what is typed in the other one stays */
  function paintCard(p) { var b = body(), old = b && b.querySelector('.ok-card[data-p="' + p + '"]'); if (!old) return; var w = D.createElement('div'); w.innerHTML = cardHTML(p); old.replaceWith(w.firstChild); }
  function say(p, text, bad) { MSG[p] = {text: text, bad: !!bad}; paintCard(p); }
  /* changed: the screen the page was opened from learns that a key was saved or removed (which models are on has changed) */
  function open(changed) { SURE = ''; MSG = {}; CHANGED = typeof changed === 'function' ? changed : null; P.push(PID, {title: t('keyTop'), html: html(), cls: 'rx-page ok-page', onClose: function () { CHANGED = null; }}); }
  function told() { if (CHANGED) try { CHANGED(); } catch (e) { } }
  function field(p) { return D.getElementById('okField-' + p); }
  /* Save: the field's text becomes the key for that provider, on this phone; the field is empty again at once */
  function save(p) {
    var f = field(p), o = own(); if (!f || !o) return;
    if (shut()) return W.StudioMember.sheet('ai');
    /* nothing in the field yet: said in the card, the field keeps (or gets) the keyboard; the card is not drawn again */
    if (!String(f.value || '').trim()) { MSG[p] = {text: t('keyEmpty')}; var m0 = f.closest('.ok-card').querySelector('.ok-msg'); if (m0) { m0.textContent = t('keyEmpty'); m0.classList.remove('rx-err'); } f.focus(); return; }
    if (!C.ownKey(p, f.value)) { say(p, t('keyShape'), true); var f2 = field(p); if (f2) { f2.value = f.value; f2.focus(); sync(f2); } return; }
    var ok = o.set(p, f.value); f.value = ''; f.blur(); SURE = '';
    say(p, t(ok ? 'keySaved' : 'keyNoStore'), !ok); if (ok) told();
  }
  /* Remove: the first tap asks in the button itself, the second takes the key off this phone */
  function drop(p) {
    var o = own(); if (!o) return;
    if (SURE !== p) { SURE = p; MSG[p] = null; paintCard(p); clearTimeout(sureT); sureT = setTimeout(function () { if (SURE === p) { SURE = ''; paintCard(p); } }, 5000); return; }
    clearTimeout(sureT); SURE = ''; o.drop(p); say(p, t('keyGone')); told();
  }
  /* Paste: what is on the clipboard goes into the field (only there); a phone that does not allow it says how to do it by hand */
  function paste(p) {
    var f = field(p), no = function () { say(p, t('keyNoPaste')); var f2 = field(p); if (f2) f2.focus(); };
    if (!f) return;
    if (!(navigator.clipboard && navigator.clipboard.readText)) return no();
    navigator.clipboard.readText().then(function (v) { var f2 = field(p); if (!f2) return; v = String(v || '').trim().slice(0, 220); if (!v) return no(); f2.value = v; MSG[p] = null; var m = f2.closest('.ok-card').querySelector('.ok-msg'); if (m) m.textContent = ''; sync(f2); }, no);
  }
  /* Save looks ready once there is something in its field. It is never switched off for real: the keyboard helper brings a field
     and its Save above the keyboard together only when Save can be tapped, and a tap on it with nothing in the field says what to do */
  function sync(f) { var card = f.closest('.ok-card'), b = card && card.querySelector('[data-ok="save"]'); if (b) b.setAttribute('aria-disabled', String(!String(f.value || '').trim())); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ok]') : null; if (!b || !b.closest('.ok-page') || b.disabled) return;
    var k = b.getAttribute('data-ok'), card = b.closest('.ok-card'), p = card ? card.getAttribute('data-p') : '';
    if (k === 'join') return W.StudioMember && W.StudioMember.sheet('ai');
    if (C.OWN.indexOf(p) < 0) return;
    if (k === 'save') return save(p);
    if (k === 'drop') return drop(p);
    if (k === 'paste') return paste(p);
  });
  D.addEventListener('input', function (e) { var f = e.target; if (f && f.getAttribute && f.getAttribute('data-ok') === 'field') sync(f); });
  /* Enter in the field saves, like the button */
  D.addEventListener('keydown', function (e) { var f = e.target; if (e.key !== 'Enter' || !f || !f.getAttribute || f.getAttribute('data-ok') !== 'field') return; e.preventDefault(); var card = f.closest('.ok-card'); if (card && String(f.value || '').trim()) save(card.getAttribute('data-p')); });
  /* a key was refused or taken while the page is open (something was made with it): the page says so */
  W.addEventListener('lowi:ownkey', function () { var b = body(); if (!b) return; C.OWN.forEach(function (p) { var card = b.querySelector('.ok-card[data-p="' + p + '"] .ok-state'); if (card) card.outerHTML = stateHTML(p); }); });

  W.StudioOwnKey = {open: open, title: function () { return t('keyT'); }, sub: function () { return t('keyS'); }};
})(window, document);
