/* LOWiSPIKE review ask (23 Nov 2026, Emmanuel: "send out a notification to everyone that already is using the app ... that they
   should rate the app ... these ratings will be automatically added to the website ... they can even make a voice note ... so it
   really is like a verified human ... they get a lot of XP ... a notification that pops up inside of the world, in front of [their
   companion] ... with their speak button ... the same voice from the tutorial ... if they only did a voice note, that voice note also
   gets transcribed ... their profile picture is also in there ... a review about the app itself, not about the results").
   - Who: signed-in people who use the app and have not reviewed yet. Once a session at most, on Home with nothing else open.
     "Later" asks again in 3 days, "No thanks" never again.
   - The card sits in the lower half of the world so the person's companion stays visible above it. 🔊 plays the recorded message
     (review-voice/<lang>.mp3, the tutorial's voices, tools/review-voice.py; never the device voice).
   - The review: 1 to 5 stars, words (dictation mic in the box), and/or a voice note (up to 90 s). Voice notes go to Storage
     media/<uid>/review-<ts>.*, are transcribed by lowi-ai (action transcribe), and saved with the review in public.app_reviews (one
     per person, editable). The website (store-page.js) lists app_reviews_public: first name, profile picture, stars, words, a play
     button and the transcript.
   - XP: REVIEW_XP once per person (eventId review-app-v1), paid when the review is saved. Changing it later pays nothing.
   5 Dec 2026 (Emmanuel: a member said the review notification doesn't work; "It should just be a pop up ... very simple for an
   80-year-old or a 10-year-old ... either with text or a voice note. Very important that when it doesn't save, it drafts ... for
   me to then see it and approve it"):
   - Cause: sending used upsert on app_reviews; members have no UPDATE right on user_id, so every send failed (42501) and no review
     was ever saved. Now saved through the server function submit_app_review (supabase/proposals/app_reviews_submit_20261205.sql).
   - One big pop-up card (the whole card is the button) opens a simple screen: big stars, a big text box, one big record button with
     play-back and record again, one big Send button.
   - Draft: stars and words are kept in localStorage (lowi.review.draft) on every change, the voice note in IndexedDB (lowi-review),
     also while recording. If sending fails or the app closes, the draft comes back with a clear "Try again". The draft is cleared
     only after the server confirms the review was saved. An uploaded voice note is kept in the draft so a retry doesn't upload again.
   - Ask state moved to lowi.review.v2, so everyone who saw the broken card and never sent is asked again (their old "Later"/"No
     thanks" was about a form that couldn't save). Someone whose review is already on the server is never asked.
   - New members: asked once their account is 3 days old. Approval stays with the owner (Settings → Feedback inbox → Reviews). */
(function (root) {
  'use strict';
  const REVIEW_XP = 1000, KEY = 'lowi.review.v2', OLD = 'lowi.review.v1', DKEY = 'lowi.review.draft', MAX_S = 120, SETTLE = 3 * 864e5;
  const SAY = {
    en: 'Hi! Eman, who makes LOWiSPIKE, needs your support. Please tell him what you like about the app, and what could be better. It would be really nice if you send a short voice note. Your review appears on the LOWiSPIKE website, and your companion gets 1000 XP.',
    de: 'Hallo! Eman, der LOWiSPIKE macht, braucht deine Unterstützung. Sag ihm bitte, was dir an der App gefällt und was besser sein könnte. Am schönsten wäre eine kurze Sprachnachricht. Deine Bewertung erscheint auf der LOWiSPIKE-Webseite, und dein Begleiter bekommt 1000 XP.',
    es: '¡Hola! Eman, quien hace LOWiSPIKE, necesita tu apoyo. Cuéntale qué te gusta de la app y qué podría mejorar. Sería genial si envías una nota de voz corta. Tu reseña aparece en la web de LOWiSPIKE y tu compañero recibe 1000 XP.'
  };
  if (typeof module === 'object' && module.exports && typeof window === 'undefined') { module.exports = { SAY, REVIEW_XP, KEY, DKEY }; return; }
  const W = root, D = W.document; if (!D || W.LowiReviewAsk) return;
  const TX = {
    en: { title: 'Eman needs your support', tap: 'Tap here to rate the app', draftT: 'Your review is not sent yet', draftTap: 'Tap here to finish and send', later: 'Later', no: 'No thanks', listen: 'Listen', stop: 'Stop',
      h: 'Rate LOWiSPIKE', s1: '1. How many stars?', s2: '2. Write or speak', ph: 'What do you like? What could be better?', about: 'About the app itself, not about your results.',
      rec: 'Tap to record', recing: 'Recording… tap to stop', again: 'Record again', del: 'Delete', play: 'Your voice note', send: 'Send', retry: 'Try again', busy: 'Sending…',
      needS: 'Tap the stars first.', needT: 'Write a few words or record a voice note.', thanks: 'Thank you!', thanksT: 'Your companion got the XP. Your review shows once Eman has read it.', thanksAgain: 'Thank you! Your review is updated.', done: 'Done',
      err: 'Not sent yet. No problem: your review is saved on this phone. Tap "Try again".', signin: 'Please sign in first. Your review is saved on this phone.', mic: 'The microphone is off. Allow it in your phone settings, or just write.',
      saved: 'Saved on this phone', back: 'Welcome back! Your review is still here.', shows: 'Shows with your first name and profile picture.' },
    de: { title: 'Eman braucht deine Unterstützung', tap: 'Hier tippen und die App bewerten', draftT: 'Deine Bewertung ist noch nicht gesendet', draftTap: 'Hier tippen, fertig machen und senden', later: 'Später', no: 'Nein danke', listen: 'Anhören', stop: 'Stopp',
      h: 'LOWiSPIKE bewerten', s1: '1. Wie viele Sterne?', s2: '2. Schreiben oder sprechen', ph: 'Was gefällt dir? Was könnte besser sein?', about: 'Über die App selbst, nicht über deine Ergebnisse.',
      rec: 'Tippen und sprechen', recing: 'Nimmt auf… tippen zum Stoppen', again: 'Neu aufnehmen', del: 'Löschen', play: 'Deine Sprachnachricht', send: 'Senden', retry: 'Nochmal senden', busy: 'Wird gesendet…',
      needS: 'Tipp zuerst auf die Sterne.', needT: 'Schreib ein paar Worte oder nimm eine Sprachnachricht auf.', thanks: 'Danke!', thanksT: 'Dein Begleiter hat die XP bekommen. Deine Bewertung erscheint, sobald Eman sie gelesen hat.', thanksAgain: 'Danke! Deine Bewertung ist aktualisiert.', done: 'Fertig',
      err: 'Noch nicht gesendet. Kein Problem: deine Bewertung ist auf diesem Handy gespeichert. Tipp auf „Nochmal senden“.', signin: 'Bitte melde dich zuerst an. Deine Bewertung ist auf diesem Handy gespeichert.', mic: 'Das Mikrofon ist aus. Erlaub es in den Handy-Einstellungen oder schreib einfach.',
      saved: 'Auf diesem Handy gespeichert', back: 'Willkommen zurück! Deine Bewertung ist noch da.', shows: 'Erscheint mit deinem Vornamen und Profilbild.' },
    es: { title: 'Eman necesita tu apoyo', tap: 'Toca aquí para valorar la app', draftT: 'Tu reseña aún no se ha enviado', draftTap: 'Toca aquí para terminar y enviar', later: 'Más tarde', no: 'No, gracias', listen: 'Escuchar', stop: 'Parar',
      h: 'Valora LOWiSPIKE', s1: '1. ¿Cuántas estrellas?', s2: '2. Escribe o habla', ph: '¿Qué te gusta? ¿Qué podría mejorar?', about: 'Sobre la app en sí, no sobre tus resultados.',
      rec: 'Toca para grabar', recing: 'Grabando… toca para parar', again: 'Grabar otra vez', del: 'Borrar', play: 'Tu nota de voz', send: 'Enviar', retry: 'Intentar otra vez', busy: 'Enviando…',
      needS: 'Toca primero las estrellas.', needT: 'Escribe unas palabras o graba una nota de voz.', thanks: '¡Gracias!', thanksT: 'Tu compañero recibió los XP. Tu reseña aparece cuando Eman la haya leído.', thanksAgain: '¡Gracias! Tu reseña está actualizada.', done: 'Listo',
      err: 'Aún no enviada. No pasa nada: tu reseña está guardada en este teléfono. Toca «Intentar otra vez».', signin: 'Inicia sesión primero. Tu reseña está guardada en este teléfono.', mic: 'El micrófono está desactivado. Actívalo en los ajustes o escribe.',
      saved: 'Guardado en este teléfono', back: '¡Hola de nuevo! Tu reseña sigue aquí.', shows: 'Aparece con tu nombre y foto de perfil.' }
  };
  const lang = () => { try { const l = (localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en').slice(0, 2); return TX[l] ? l : 'en'; } catch (e) { return 'en'; } };
  const t = k => TX[lang()][k];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const jget = k => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
  const st = () => jget(KEY) || {};
  const put = o => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(st(), o))); } catch (e) { } };
  const live = () => { try { return !!(W.LOWI_CLOUD && W.LOWI_CLOUD.live && W.LOWI_CLOUD.live()); } catch (e) { return false; } };
  async function client() { const x = W.LOWI_CLOUD_X; if (!x || !live()) return null; try { return await x.client(); } catch (e) { return null; } }
  async function me(c) { try { const s = c && await c.auth.getSession(), u = s && s.data && s.data.session && s.data.session.user; return u || null; } catch (e) { return null; } }

  /* ---------- the draft: words and stars in localStorage, the voice note in IndexedDB ---------- */
  const draft = () => jget(DKEY);
  const saveDraft = o => { try { localStorage.setItem(DKEY, JSON.stringify(Object.assign(draft() || {}, o, { at: Date.now() }))); } catch (e) { } };
  const hasDraft = () => { const d = draft(); return !!(d && (d.stars || (d.body || '').trim() || d.voice || d.voiceUrl)); };
  function idb() { return new Promise(ok => { try { const r = W.indexedDB.open('lowi-review', 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }); }
  async function idbDo(mode, fn) { const db = await idb(); if (!db) return null; return new Promise(ok => { try { const tx = db.transaction('v', mode), r = fn(tx.objectStore('v')); tx.oncomplete = () => { ok(r && r.result); db.close(); }; tx.onerror = tx.onabort = () => { ok(null); db.close(); }; } catch (e) { ok(null); } }); }
  const saveBlob = b => idbDo('readwrite', s => s.put(b, 'voice'));
  const loadBlob = () => idbDo('readonly', s => s.get('voice'));
  const dropBlob = () => idbDo('readwrite', s => s.delete('voice'));
  async function clearDraft() { try { localStorage.removeItem(DKEY); } catch (e) { } await dropBlob(); }

  /* ---------- the pop-up card in the world ---------- */
  function compName() { try { const B = W.LowiBirthCompanion, n = B && B.displayName ? String(B.displayName() || '').trim() : ''; if (n) return n; } catch (e) { } return ''; }
  let asked = false, card = null, page = null, audio = null, checked = false;
  function quiet() { return !D.querySelector('.r2-ov:not(.off), #sheetwrap.open, #ltTour, .lt-tour, #lspStore, #lwAsk, .cs-overlay, #r2gate .a1, #mistyHub, .rvp'); }
  function onHome() { const h = D.getElementById('tab-home'); return !!(h && h.classList.contains('active')) && D.visibilityState === 'visible'; }
  function want() {
    if (asked || !live()) return false; const s = st(); if (s.done) return false;
    if (hasDraft()) return !(s.later && Date.now() - s.later < 864e5);
    if (s.never) return false; if (s.later && Date.now() - s.later < 3 * 864e5) return false;
    return true;
  }
  /* Before the first ask: someone whose review is already saved is never asked; a new account waits 3 days, unless the old (broken)
     card was already shown to them. */
  async function allowed() {
    const c = await client(), u = await me(c); if (!u) return false;
    try { const r = await c.from('app_reviews').select('user_id').eq('user_id', u.id).maybeSingle(); if (r && r.error) return false; if (r && r.data) { put({ done: Date.now() }); return false; } } catch (e) { return false; }
    if (hasDraft() || jget(OLD)) return true;
    const born = Date.parse(u.created_at || ''); return !born || Date.now() - born >= SETTLE;
  }
  function speak(b) {
    if (audio && !audio.paused) { audio.pause(); audio = null; b.classList.remove('on'); b.querySelector('span').textContent = t('listen'); return; }
    audio = new Audio('review-voice/' + lang() + '.mp3'); b.classList.add('on'); b.querySelector('span').textContent = t('stop');
    const end = () => { b.classList.remove('on'); const s = b.querySelector('span'); if (s) s.textContent = t('listen'); };
    audio.onended = end; audio.onerror = end; audio.play().catch(end);
  }
  function hush() { if (audio) { try { audio.pause(); } catch (e) { } audio = null; } }
  function showCard() {
    if (card) return; asked = true;
    const n = compName(), dr = hasDraft(), L = lang(), yc = L === 'de' ? 'dein Begleiter' : L === 'es' ? 'tu compañero' : 'your companion';
    card = D.createElement('div'); card.className = 'rva'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'rvaT'); card.setAttribute('data-noi18n', '');
    card.innerHTML = '<div class="rva-card"><div class="rva-top"><b id="rvaT">' + esc(dr ? t('draftT') : t('title')) + '</b>' + (dr ? '' : '<button type="button" class="rva-say" data-rva="say" aria-label="' + esc(t('listen')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg><span>' + esc(t('listen')) + '</span></button>') + '</div>' +
      '<button type="button" class="rva-go" data-rva="go">' + (dr ? '' : '<span class="rva-msg">' + esc(SAY[L].replace(yc, n || yc)) + '</span>') +
      '<span class="rva-stars" aria-hidden="true">★★★★★</span><span class="rva-tap">' + esc(dr ? t('draftTap') : t('tap')) + '</span><span class="rva-xp">+' + REVIEW_XP + ' XP' + (n ? ' · ' + esc(n) : '') + '</span></button>' +
      '<div class="rva-row"><button type="button" data-rva="later">' + esc(t('later')) + '</button>' + (dr ? '' : '<button type="button" data-rva="no">' + esc(t('no')) + '</button>') + '</div></div>';
    card.addEventListener('click', e => { const b = e.target.closest('[data-rva]'); if (!b) return; const k = b.dataset.rva;
      if (k === 'say') return speak(b);
      hush(); closeCard();
      if (k === 'go') open(); else if (k === 'later') put({ later: Date.now() }); else if (k === 'no') put({ never: Date.now() }); });
    D.body.appendChild(card);
    try { card.querySelector('.rva-go').focus({ preventScroll: true }); } catch (e) { }
  }
  function closeCard() { if (!card) return; const c = card; card = null; c.classList.add('out'); setTimeout(() => c.remove(), 250); }

  /* ---------- the review screen ---------- */
  let stars = 0, body = '', rec = null, chunks = [], blob = null, blobUrl = '', voiceUrl = '', recT = 0, recStart = 0, had = null, msg = '', bad = false, busy = false;
  function pickMime() { const M = W.MediaRecorder; if (!M || !M.isTypeSupported) return ''; for (const m of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/aac', 'audio/ogg;codecs=opus']) if (M.isTypeSupported(m)) return m; return ''; }
  const hasVoice = () => !!(blob || voiceUrl);
const MIC = '<svg class="rvp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';
  const AGAIN = '<svg class="rvp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  const BIN = '<svg class="rvp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  const PLAY = '<svg class="rvp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  let player = null;
  function play(btn) {
    const lb = btn.querySelector('.rvp-pl');
    if (player && !player.paused) { player.pause(); player = null; lb.textContent = t('listen'); return; }
    player = new Audio(blobUrl || voiceUrl); lb.textContent = t('stop');
    const end = () => { const b = page && page.querySelector('.rvp-play .rvp-pl'); if (b) b.textContent = t('listen'); };
    player.onended = end; player.onerror = end; player.play().catch(end);
  }
  function paint() {
    if (!page) return; const box = page.querySelector('.rvp-in'); const recing = !!rec;
    const sec = recing ? Math.floor((Date.now() - recStart) / 1000) : 0;
    box.innerHTML = '<button type="button" class="rvp-x" data-rvp="close" aria-label="' + esc(t('later')) + '">✕</button>' +
      '<h2>' + esc(t('h')) + '</h2>' +
      (page.__back ? '<p class="rvp-back">' + esc(t('back')) + '</p>' : '') +
      '<p class="rvp-q">' + esc(t('s1')) + '</p><div class="rvp-stars" role="radiogroup">' + [1, 2, 3, 4, 5].map(i => '<button type="button" role="radio" aria-checked="' + (i === stars) + '" aria-label="' + i + '" data-rvp-s="' + i + '" class="' + (i <= stars ? 'on' : '') + '">★</button>').join('') + '</div>' +
      '<p class="rvp-q">' + esc(t('s2')) + '</p><textarea class="rvp-ta" data-mic maxlength="1000" placeholder="' + esc(t('ph')) + '">' + esc(body) + '</textarea><p class="rvp-about">' + esc(t('about')) + '</p>' +
      (hasVoice() && !recing ? '<div class="rvp-voice"><span>' + MIC + esc(t('play')) + '</span><button type="button" class="rvp-play" data-rvp="play">' + PLAY + '<span class="rvp-pl">' + esc(t('listen')) + '</span></button><div class="rvp-vrow"><button type="button" data-rvp="rec">' + AGAIN + esc(t('again')) + '</button><button type="button" data-rvp="del">' + BIN + esc(t('del')) + '</button></div></div>'
        : '<button type="button" class="rvp-rec' + (recing ? ' on' : '') + '" data-rvp="rec"><span class="rvp-dot"></span>' + (recing ? '' : MIC) + '<span class="rvp-rl">' + esc(recing ? t('recing') + ' ' + sec + 's' : t('rec')) + '</span></button>') +
      (msg ? '<p class="rvp-msg' + (bad ? ' bad' : '') + '" role="alert">' + esc(msg) + '</p>' : '') +
      '<button type="button" class="rvp-send" data-rvp="send"' + (busy || recing ? ' disabled' : '') + '>' + esc(busy ? t('busy') : page.__failed ? t('retry') : t('send')) + '</button>' +
      '<p class="rvp-saved">' + (hasDraft() ? '✓ ' + esc(t('saved')) + ' · ' : '') + esc(t('shows')) + '</p>';
    const ta = box.querySelector('.rvp-ta'); if (ta) ta.addEventListener('input', () => { body = ta.value; saveDraft({ body }); const s = box.querySelector('.rvp-saved'); if (s) s.textContent = '✓ ' + t('saved') + ' · ' + t('shows'); });
  }
  async function startRec() {
    const mime = pickMime(); if (!mime || !navigator.mediaDevices) { msg = t('mic'); bad = true; return paint(); }
    const MS = window.LowiMicSession; if (MS) MS.begin(); let ended = false; const sessEnd = () => { if (MS && !ended) { ended = true; MS.end(); } };
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { sessEnd(); msg = t('mic'); bad = true; return paint(); }
    chunks = []; msg = ''; rec = new MediaRecorder(s, { mimeType: mime });
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => { s.getTracks().forEach(x => x.stop()); sessEnd(); clearInterval(recT); rec = null;
      if (chunks.length) { if (blobUrl) URL.revokeObjectURL(blobUrl); blob = new Blob(chunks, { type: mime }); blob.__mime = mime; blobUrl = URL.createObjectURL(blob); voiceUrl = ''; saveBlob(blob); saveDraft({ voice: mime, voiceUrl: '' }); }
      paint(); };
    rec.start(1000); recStart = Date.now();
    recT = setInterval(() => { if (Date.now() - recStart > MAX_S * 1000 && rec) { rec.stop(); return; }
      if (chunks.length) { const part = new Blob(chunks, { type: mime }); saveBlob(part); saveDraft({ voice: mime, voiceUrl: '' }); }
      const b = page && page.querySelector('.rvp-rec .rvp-rl'); if (b) b.textContent = t('recing') + ' ' + Math.floor((Date.now() - recStart) / 1000) + 's'; }, 1000);
    paint();
  }
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(b); });
  async function send() {
    if (busy) return; body = String(body || '').trim();
    if (!stars) { msg = t('needS'); bad = true; return paint(); }
    if (!body && !hasVoice()) { msg = t('needT'); bad = true; return paint(); }
    saveDraft({ stars, body }); busy = true; msg = ''; paint();
    let fresh = null;
    try {
      const c = await client(), u = await me(c); if (!u) throw new Error('signin');
      if (blob && !voiceUrl) {
        const mime = blob.__mime || blob.type || 'audio/mp4', ext = /mp4|aac/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm', path = u.id + '/review-' + Date.now() + '.' + ext;
        const up = await c.storage.from('media').upload(path, blob, { contentType: mime, upsert: true, cacheControl: '31536000' }); if (up && up.error) throw up.error;
        voiceUrl = c.storage.from('media').getPublicUrl(path).data.publicUrl; saveDraft({ voiceUrl }); fresh = { blob, mime };
      }
      const keepTx = had && had.voice_url && had.voice_url === voiceUrl ? had.transcript || '' : '';
      const args = { p_stars: stars, p_body: body, p_voice_url: voiceUrl || null, p_transcript: keepTx, p_lang: lang() };
      const r = await c.rpc('submit_app_review', args); if (r && r.error) throw r.error;
      if (!r || !r.data || !r.data.ok) throw new Error('nosave');
      await clearDraft();
      const first = !st().done; put({ done: Date.now() });
      let got = 0; if (first) { try { got = W.award ? W.award(REVIEW_XP, 'Thank you for your review', null, 'review', 'review-app-v1') || 0 : 0; } catch (e) { got = 0; } }
      busy = false; page.__failed = false;
      page.querySelector('.rvp-in').innerHTML = '<div class="rvp-done"><div class="rvp-big">' + (got ? '+' + got + ' XP' : '★') + '</div><h2>' + esc(t('thanks')) + '</h2><p>' + esc(got ? t('thanksT') : t('thanksAgain')) + '</p><button type="button" class="rvp-send" data-rvp="close">' + esc(t('done')) + '</button></div>';
      if (fresh && W.LowiAsk && W.LowiAsk.call) { /* the transcript is added after the review is safe; it doesn't reset the approval */
        try { const j = await W.LowiAsk.call({ action: 'transcribe', mime: fresh.mime, audio: await b64(fresh.blob) }), tx = String(j && j.text || '').trim(); if (tx) await c.rpc('submit_app_review', Object.assign({}, args, { p_transcript: tx })); } catch (e) { }
      }
    } catch (e) { busy = false; saveDraft({ failed: true }); page && (page.__failed = true); msg = String(e && e.message) === 'signin' ? t('signin') : t('err'); bad = true; paint(); }
  }
  async function open() {
    if (page) return;
    const d = draft() || {}; stars = d.stars || 0; body = d.body || ''; voiceUrl = d.voiceUrl || ''; blob = null; blobUrl = ''; had = null; msg = ''; bad = false; busy = false;
    page = D.createElement('div'); page.className = 'rvp'; page.setAttribute('role', 'dialog'); page.setAttribute('aria-modal', 'true'); page.setAttribute('data-noi18n', '');
    page.__back = hasDraft(); page.__failed = !!d.failed;
    page.innerHTML = '<div class="rvp-in"></div>';
    page.addEventListener('click', e => { const s = e.target.closest('[data-rvp-s]'); if (s) { stars = +s.dataset.rvpS; saveDraft({ stars }); if (msg === t('needS')) msg = ''; return paint(); }
      const b = e.target.closest('[data-rvp]'); if (!b) return; const k = b.dataset.rvp;
      if (k !== 'play' && player) { try { player.pause(); } catch (x) { } player = null; }
      if (k === 'rec') { if (rec) rec.stop(); else startRec(); }
      else if (k === 'del') { blob = null; if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = ''; voiceUrl = ''; dropBlob(); saveDraft({ voice: '', voiceUrl: '' }); paint(); }
      else if (k === 'play') play(b); else if (k === 'send') send(); else if (k === 'close') close(); });
    D.body.appendChild(page); paint();
    if (d.voice && !voiceUrl) { const b = await loadBlob(); if (b && page) { blob = b; blob.__mime = d.voice; blobUrl = URL.createObjectURL(b); paint(); } }
    if (!page.__back) { try { const c = await client(), u = await me(c);
      if (u) { const r = await c.from('app_reviews').select('stars,body,voice_url,transcript').eq('user_id', u.id).maybeSingle(); if (r && r.data && page && !hasDraft()) { had = r.data; stars = r.data.stars; body = r.data.body || ''; voiceUrl = r.data.voice_url || ''; paint(); } } } catch (e) { } }
  }
  function close() { if (rec) { try { rec.stop(); } catch (e) { } } clearInterval(recT); if (!page) return; const p = page; page = null; p.classList.add('out'); setTimeout(() => p.remove(), 250); }

  let checking = false;
  async function tick() {
    if (card || page || checking || !want() || !onHome() || !quiet()) return;
    if (!checked) { checking = true; const ok = await allowed(); checking = false; checked = true; if (!ok) { asked = true; return; } if (!want() || !onHome() || !quiet()) { checked = false; return; } }
    showCard();
  }
  setTimeout(() => { tick(); setInterval(tick, 5000); }, 12000);
  W.LowiReviewAsk = { open, show: showCard, SAY, REVIEW_XP, _draft: draft };
})(typeof window !== 'undefined' ? window : globalThis);
