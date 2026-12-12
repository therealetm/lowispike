/* studio/cam.js (10 Dec 2026, redesign phase 6, handoff PDF section 5 and "Mockups 3: Studio (Apple camera style)").
   The Studio is ONE camera screen. The creator's hook text is the constant; only the background changes:
   - modes swiped under the shutter: PHOTO (a still + the text, saved as a picture) · B-ROLL (a silent clip: picked from the phone with
     a gold frame for the seconds, or filmed) · TALK (the front camera with the text; the user reads the hook, then freestyles).
   - right rail: New text (one hook from the existing studio-ai write run, studio/live.js; New text replaces it, ♥ and Save keep it) ·
     Edit · 3D (the user's own companion as a 2D sticker: drag and pinch; real 3D/AR is a TODO) · Dual (one take, TikTok 9:16 + a 16:9
     centre crop, with a 16:9 safe frame while recording) · Flip.
   - text editing like Instagram: tap the text and type in place; Classic / Bold / Neon / Typewriter and colours on top; New text,
     Shorter and the language above the keyboard.
   - after a TALK take: the words come from studio-ai "transcribe", studio/spoken-edit.js cuts fillers and pauses (cut words red, tap a
     word to keep or cut it, Edit manually opens them big), then Save / Post. The 9:16 video is made by spoken.js's maker (its exact
     WebCodecs way where the phone has it); the 16:9 one is drawn here from the same take.
   - nothing heavy starts before the user acts: the camera starts at open only when the phone already allowed it, else on a tap; no
     B-roll, recording or made video is read from the phone at open (video-machine.js is dormant while this screen is on).
   The old Studio screen (home.js) and the owner's private tools (Swipe file, Agent file, accounts, Knowledge, About you) are the owner
   page: studio/owner.html (= studio/?owner), only for the owner. Flag: localStorage lowi.redesign.studioCam = "0" brings the old
   screen back for everyone (hide, don't delete). */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioCam) return;
  var FLAG = 'lowi.redesign.studioCam', SKEY = 'lowi.studio.cam.v1';
  function flagOn() { try { if (W.localStorage.getItem(FLAG) === '0') return false; } catch (e) { } return true; }
  /* the owner page and a shared Swipe-file link (?s=) keep the old screen */
  var OLD_ROUTE = /[?&](owner|s=)/.test(W.location.search || '');
  var ON = flagOn() && !OLD_ROUTE;
  var API = W.StudioCam = {on: function () { return ON; }, flag: FLAG};
  if (OLD_ROUTE && /[?&]owner/.test(W.location.search) && flagOn()) ownerGuard();
  if (!ON) return;

  var L = S.L, I = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc;
  var T = {
    close: ['Close', 'Schließen', 'Cerrar'], done: ['Done', 'Fertig', 'Listo'],
    photo: ['PHOTO', 'FOTO', 'FOTO'], broll: ['B-ROLL', 'B-ROLL', 'B-ROLL'], talk: ['TALK', 'SPRECHEN', 'HABLAR'], modes: ['What you make', 'Was du machst', 'Qué haces'],
    newT: ['New text', 'Neuer Text', 'Texto nuevo'], edit: ['Edit', 'Bearbeiten', 'Editar'], d3: ['3D', '3D', '3D'], dual: ['Dual', 'Dual', 'Dual'], flip: ['Flip', 'Drehen', 'Girar'],
    newTA: ['Write a new hook', 'Neuen Hook schreiben', 'Escribir un gancho nuevo'], editA: ['Change the text', 'Text ändern', 'Cambiar el texto'],
    d3A: ['Put {name} in your video', '{name} ins Video setzen', 'Poner a {name} en tu vídeo'], dualA: ['Record TikTok 9:16 and YouTube 16:9 at once', 'TikTok 9:16 und YouTube 16:9 zugleich aufnehmen', 'Grabar TikTok 9:16 y YouTube 16:9 a la vez'],
    flipA: ['Switch camera', 'Kamera wechseln', 'Cambiar cámara'],
    textA: ['Your hook. Tap to change it', 'Dein Hook. Tippen zum Ändern', 'Tu gancho. Toca para cambiarlo'],
    empty: ['Tap ✦ for a hook, or tap here and type', 'Tippe ✦ für einen Hook, oder tippe hier und schreib', 'Toca ✦ para un gancho, o toca aquí y escribe'],
    writing: ['Writing a hook…', 'Schreibe einen Hook…', 'Escribiendo un gancho…'], noText: ['No new text this time. Try again.', 'Diesmal kein neuer Text. Versuch es nochmal.', 'Esta vez no hay texto nuevo. Inténtalo otra vez.'],
    shorter: ['Shorter', 'Kürzer', 'Más corto'], like: ['Like', 'Gefällt mir', 'Me gusta'], save: ['Save', 'Sichern', 'Guardar'], savedT: ['Saved to Your texts', 'In Deine Texte gesichert', 'Guardado en Tus textos'],
    lang: ['English', 'Deutsch', 'Español'],
    classic: ['Classic', 'Klassisch', 'Clásico'], bold: ['Bold', 'Fett', 'Negrita'], neon: ['Neon', 'Neon', 'Neón'], type: ['Typewriter', 'Schreibmaschine', 'Máquina'],
    colA: ['Text colour', 'Textfarbe', 'Color del texto'], styleA: ['Text style', 'Schriftstil', 'Estilo del texto'],
    camOff: ['Turn on the camera', 'Kamera einschalten', 'Encender la cámara'], camOffS: ['Or pick a photo or video from your phone', 'Oder nimm ein Foto oder Video vom Handy', 'O elige una foto o vídeo de tu móvil'],
    camErr: ['The camera did not start. Allow it in your browser, or pick from your phone.', 'Die Kamera startete nicht. Erlaube sie im Browser, oder nimm etwas vom Handy.', 'La cámara no arrancó. Permítela en el navegador o elige algo de tu móvil.'],
    gallery: ['Pick from your phone', 'Vom Handy wählen', 'Elegir del móvil'],
    shoot: ['Take the photo', 'Foto machen', 'Hacer la foto'], recA: ['Record', 'Aufnehmen', 'Grabar'], stopA: ['Stop', 'Stopp', 'Parar'], makeA: ['Make the video', 'Video machen', 'Hacer el vídeo'],
    rec: ['REC', 'REC', 'REC'], dualPill: ['Dual 9:16 + 16:9', 'Dual 9:16 + 16:9', 'Dual 9:16 + 16:9'], ytFrame: ['YouTube 16:9 frame', 'YouTube-16:9-Rahmen', 'Marco YouTube 16:9'],
    stkPill: ['3D {name} is in your video', '3D {name} ist in deinem Video', '3D {name} está en tu vídeo'], stkHint: ['Drag · pinch · tap 3D to take {name} out', 'Ziehen · zwei Finger · 3D nimmt {name} raus', 'Arrastra · pellizca · 3D quita a {name}'],
    noDual: ['This phone makes the 9:16 video only.', 'Dieses Handy macht nur das 9:16-Video.', 'Este móvil solo hace el vídeo 9:16.'],
    noRec: ['This browser cannot record video here.', 'Dieser Browser kann hier kein Video aufnehmen.', 'Este navegador no puede grabar vídeo aquí.'],
    noMic: ['No microphone: this take has no sound.', 'Kein Mikrofon: diese Aufnahme hat keinen Ton.', 'Sin micrófono: esta toma no tiene sonido.'],
    secs: ['{s} s', '{s} s', '{s} s'], secsA: ['Seconds of the clip. Tap to change', 'Sekunden des Clips. Tippen zum Ändern', 'Segundos del clip. Toca para cambiar'], frameA: ['Drag the gold frame to choose the part', 'Zieh den goldenen Rahmen auf den Teil, den du willst', 'Arrastra el marco dorado a la parte que quieres'],
    auto: ['Auto-edited by AI', 'Automatisch geschnitten (KI)', 'Editado por la IA'], listen: ['Reading your words… {p}\u00a0%', 'Lese deine Worte… {p}\u00a0%', 'Leyendo tus palabras… {p}\u00a0%'],
    cutHelp: ['Red = cut by AI. Tap a word to cut or keep it.', 'Rot = von der KI geschnitten. Tippe ein Wort, um es zu schneiden oder zu behalten.', 'Rojo = cortado por la IA. Toca una palabra para cortarla o mantenerla.'],
    noWords: ['The words could not be read. Save keeps the whole take.', 'Die Worte ließen sich nicht lesen. Sichern behält die ganze Aufnahme.', 'No se pudieron leer las palabras. Guardar mantiene toda la toma.'],
    noSound: ['No voice in this take. Save keeps all of it.', 'Keine Stimme in dieser Aufnahme. Sichern behält alles.', 'No hay voz en esta toma. Guardar la mantiene entera.'],
    tiktok: ['TikTok 9:16', 'TikTok 9:16', 'TikTok 9:16'], youtube: ['YouTube 16:9', 'YouTube 16:9', 'YouTube 16:9'],
    manual: ['Edit manually', 'Selbst schneiden', 'Editar a mano'], keepAll: ['Keep every word', 'Alle Wörter behalten', 'Mantener todo'], autoAgain: ['Cut fillers and pauses', 'Füllwörter und Pausen schneiden', 'Cortar muletillas y pausas'],
    post: ['Post', 'Posten', 'Publicar'], making: ['Making {p}\u00a0%', 'Mache {p}\u00a0%', 'Creando {p}\u00a0%'], ready: ['Save to phone', 'Aufs Handy', 'Al móvil'], postNow: ['Post now', 'Jetzt posten', 'Publicar ya'],
    madeFail: ['The video could not be made. Try again.', 'Das Video ließ sich nicht machen. Versuch es nochmal.', 'No se pudo hacer el vídeo. Inténtalo otra vez.'],
    retake: ['Retake', 'Nochmal', 'Repetir'], again: ['Tap again to throw it away', 'Nochmal tippen zum Verwerfen', 'Toca otra vez para descartarla'],
    play: ['Play or pause with sound', 'Mit Ton abspielen oder anhalten', 'Reproducir o pausar con sonido'],
    shared: ['Done ✓', 'Fertig ✓', 'Listo ✓'], words: ['Your words', 'Deine Worte', 'Tus palabras'], wave: ['Sound of the take', 'Ton der Aufnahme', 'Sonido de la toma'],
    shorterAsk: ['Say this in fewer words, same meaning and voice: ', 'Sag das mit weniger Worten, gleiche Aussage und Stimme: ', 'Dilo con menos palabras, mismo sentido y voz: ']
  };
  function t(k, o) { var a = T[k], s = a ? a[I] : k; if (o) s = s.replace(/\{(\w+)\}/g, function (m, n) { return o[n] != null ? o[n] : m; }); return s; }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    aa: '<path d="M3 18l4.5-12L12 18M4.6 14h5.8"/><path d="M14.5 11.5a3 3 0 0 1 5.5 1.5V18M20 15.2c-3.4-.6-5.6.2-5.6 1.6 0 1.6 2.6 1.9 5.6-.2"/>',
    cube: '<path d="M12 2.8l8 4.5v9.4l-8 4.5-8-4.5V7.3z"/><path d="M4 7.3l8 4.5 8-4.5M12 11.8v9.4"/>',
    dual: '<rect x="3" y="4.5" width="7" height="15" rx="1.8"/><rect x="12.5" y="8" width="8.5" height="8" rx="1.5"/>',
    flip: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5"/>',
    pics: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>', save: '<path d="M7 4h10v16l-5-3.5L7 20z"/>',
    cam: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', play: '<path d="M8 5l11 7-11 7z"/>', down: '<path d="M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14"/>'
  };
  function ic(n) { return '<svg ' + SVG + '>' + (IC[n] || '') + '</svg>'; }

  /* ---------- state (this phone only) ---------- */
  var LOOKS = ['classic', 'bold', 'neon', 'type'], COLS = ['#ffffff', '#111111', '#e8bf5e', '#8fe7ff', '#ff6fa8', '#8fa8ff'], MODES = ['photo', 'broll', 'talk'], SECS = [5, 7, 10, 15];
  var ST = {mode: 'talk', text: '', look: 'classic', color: '#ffffff', dual: false, face: 'user', stk: {on: false, x: 0.74, y: 0.6, s: 1}};
  try { var o0 = JSON.parse(W.localStorage.getItem(SKEY) || 'null'); if (o0 && typeof o0 === 'object') { ST = Object.assign(ST, o0); ST.stk = Object.assign({on: false, x: 0.74, y: 0.6, s: 1}, o0.stk || {}); } } catch (e) { }
  if (MODES.indexOf(ST.mode) < 0) ST.mode = 'talk'; if (LOOKS.indexOf(ST.look) < 0) ST.look = 'classic';
  function keep() { try { W.localStorage.setItem(SKEY, JSON.stringify(ST)); } catch (e) { } }
  function A() { return W.StudioAcc ? W.StudioAcc.cur() : null; }
  function accLang() { var a = A(); return a && ['en', 'de', 'es'].indexOf(a.lang) >= 0 ? a.lang : L; }
  function herName() { try { var m = W.LowiCompanionCam && W.LowiCompanionCam.me && W.LowiCompanionCam.me(); if (m && m.name) return m.name; } catch (e) { } try { return (W.LowiDefaultName && W.LowiDefaultName()) || ''; } catch (e) { return ''; } }
  /* the first hook: the one kept here, else the account's first spoken text (a member who already wrote texts in the old screen) */
  if (!ST.text) { var a0 = A(), sp0 = a0 && Array.isArray(a0.spoken) && a0.spoken[0]; if (sp0 && sp0.text) ST.text = String(sp0.text); }

  /* ---------- the screen ---------- */
  var EL = null, STAGE = null, CAMV = null, CLIPV = null, STILL = null, TXT = null, FILE = null, STK = null;
  var RT = {stream: null, starting: false, camErr: '', rec: null, clip: null, still: '', take: null, edit: false, busy: false, review: null, stkImg: null, made: null};
  function html() {
    var name = herName() || '';
    return '<div class="cm-stage" id="cmStage">' +
      '<video class="cm-v' + (ST.face === 'user' ? ' mir' : '') + '" id="cmV" playsinline muted autoplay aria-hidden="true"></video>' +
      '<video class="cm-clip" id="cmClip" playsinline muted loop hidden aria-hidden="true"></video>' +
      '<img class="cm-still" id="cmStill" alt="" hidden>' +
      '<div class="cm-off" id="cmOff" hidden><button type="button" class="cm-on" data-cm="camon">' + ic('cam') + '<b>' + esc(t('camOff')) + '</b></button><small>' + esc(t('camOffS')) + '</small><p class="cm-err" id="cmErr" hidden></p></div>' +
      '<div class="cm-safe" id="cmSafe" hidden aria-hidden="true"><span>' + esc(t('ytFrame')) + '</span></div>' +
      '<div class="cm-stk" id="cmStk" hidden><img alt="" draggable="false"></div>' +
      '<div class="cm-text" id="cmText"><div class="cm-tx" id="cmTx" role="textbox" tabindex="0" aria-label="' + esc(t('textA')) + '"></div></div>' +
      '</div>' +
      '<div class="cm-top"><button type="button" class="cm-ib" data-cm="close" aria-label="' + esc(t('close')) + '">' + ic('x') + '</button><span class="cm-pill" id="cmPill" hidden></span><button type="button" class="cm-done" data-cm="done" hidden>' + esc(t('done')) + '</button></div>' +
      '<div class="cm-tools" id="cmTools" hidden><div class="cm-looks" role="radiogroup" aria-label="' + esc(t('styleA')) + '">' + LOOKS.map(function (k) { return '<button type="button" class="cm-look cm-l-' + k + '" data-cm="look" data-v="' + k + '" role="radio">' + esc(t(k === 'type' ? 'type' : k)) + '</button>'; }).join('') + '</div>' +
      '<div class="cm-cols" role="radiogroup" aria-label="' + esc(t('colA')) + '">' + COLS.map(function (c) { return '<button type="button" class="cm-col" data-cm="col" data-v="' + c + '" role="radio" aria-label="' + c + '" style="--c:' + c + '"></button>'; }).join('') + '</div></div>' +
      '<div class="cm-rail" id="cmRail">' +
      rb('new', 'spark', 'newT', 'newTA') + rb('edit', 'aa', 'edit', 'editA') + rb('d3', 'cube', 'd3', 'd3A', {name: name || '3D'}) + rb('dual', 'dual', 'dual', 'dualA') + rb('flip', 'flip', 'flip', 'flipA') + '</div>' +
      '<div class="cm-pick" id="cmPick" hidden><div class="cm-strip" id="cmStrip" aria-label="' + esc(t('frameA')) + '"><div class="cm-frames" id="cmFrames"></div><div class="cm-frame" id="cmFrame" role="slider" tabindex="0" aria-label="' + esc(t('frameA')) + '"></div></div><button type="button" class="cm-secs" data-cm="secs" aria-label="' + esc(t('secsA')) + '"></button></div>' +
      '<div class="cm-bottom" id="cmBottom"><div class="cm-modes" role="tablist" aria-label="' + esc(t('modes')) + '">' + MODES.map(function (m) { return '<button type="button" role="tab" class="cm-mode" data-cm="mode" data-v="' + m + '">' + esc(t(m)) + '</button>'; }).join('') + '</div>' +
      '<div class="cm-row"><button type="button" class="cm-side" data-cm="gallery" aria-label="' + esc(t('gallery')) + '">' + ic('pics') + '</button><button type="button" class="cm-shutter" data-cm="shutter" id="cmShut"><i></i><span class="cm-prog" id="cmProg" hidden></span></button><button type="button" class="cm-side cm-heart" data-cm="like" aria-label="' + esc(t('like')) + '">' + ic('heart') + '</button></div></div>' +
      '<div class="cm-kb" id="cmKb" hidden><button type="button" class="cm-chip is-gold" data-cm="new">' + ic('spark') + esc(t('newT')) + '</button><button type="button" class="cm-chip" data-cm="shorter">' + esc(t('shorter')) + '</button><button type="button" class="cm-chip" data-cm="lang" id="cmLang"></button><button type="button" class="cm-chip cm-ichip" data-cm="like" aria-label="' + esc(t('like')) + '">' + ic('heart') + '</button><button type="button" class="cm-chip cm-ichip" data-cm="savetext" aria-label="' + esc(t('save')) + '">' + ic('save') + '</button></div>' +
      '<section class="cm-after" id="cmAfter" hidden aria-label="' + esc(t('auto')) + '"></section>' +
      '<div class="cm-review" id="cmReview" hidden></div>' +
      '<p class="cm-toast" id="cmHint" role="status" aria-live="polite" hidden></p>' +
      '<input type="file" id="cmFile" hidden>';
  }
  function rb(k, icon, lbl, aria, o) { return '<button type="button" class="cm-rb cm-rb-' + k + '" data-cm="' + k + '" aria-label="' + esc(t(aria, o)) + '"><span class="cm-rbi">' + ic(icon) + '</span><small>' + esc(t(lbl, o)) + '</small></button>'; }
  function $(id) { return D.getElementById(id); }

  function mount() {
    if (EL) return;
    D.documentElement.classList.add('st-camone');
    EL = D.createElement('main'); EL.id = 'cam'; EL.className = 'cm'; EL.setAttribute('data-ld-door', 'studio'); EL.innerHTML = html();
    D.body.appendChild(EL);
    STAGE = $('cmStage'); CAMV = $('cmV'); CLIPV = $('cmClip'); STILL = $('cmStill'); TXT = $('cmTx'); FILE = $('cmFile'); STK = $('cmStk');
    try { if ((W.navigator.standalone || (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches)) && !D.referrer) EL.classList.add('is-solo'); } catch (e) { }
    EL.addEventListener('click', onTap);
    TXT.addEventListener('click', function () { if (!RT.edit && !RT.take && !RT.review) editOn(); });
    TXT.addEventListener('keydown', function (e) { if (!RT.edit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); editOn(); } else if (RT.edit && e.key === 'Escape') { e.preventDefault(); editOff(); } });
    TXT.addEventListener('input', function () { if (RT.edit) { ST.text = plain(TXT); keep(); } });
    FILE.addEventListener('change', onFile);
    CLIPV.addEventListener('timeupdate', clipTime); CLIPV.addEventListener('ended', function () { if (RT.take) takeLoop(); });
    wireSwipe(); wireSticker(); wirePick();
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !RT.edit) { if (backOne()) e.preventDefault(); } });
    W.addEventListener('popstate', function () { if (HIST > 0) { HIST--; backOne(true); } });
    D.addEventListener('visibilitychange', function () { if (D.hidden) { if (RT.rec) stopRec(); if (RT.stream) { stopCam(); RT.wasOn = true; } } else if (RT.wasOn) { RT.wasOn = false; startCam(); } });
    if (W.visualViewport) { var vv = W.visualViewport, kb = function () { var k = $('cmKb'); if (!k) return; var off = Math.max(0, W.innerHeight - (vv.height + vv.offsetTop)); k.style.bottom = 'calc(' + Math.round(off) + 'px + ' + (off > 40 ? '8px' : 'env(safe-area-inset-bottom,0px) + 14px') + ')'; }; vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
    if (W.StudioLive) W.StudioLive.hook({text: onText, done: onDone, gate: function () { if (W.StudioMember) W.StudioMember.sheet('ai'); }, sig: function () { return ''; }});
    paint();
    if (ST.stk.on) stickerOn(true);
    /* the camera at open only when the phone already said yes (no prompt, no heavy start); else the user taps "Turn on the camera" */
    allowed().then(function (yes) { if (yes) startCam(); else paint(); });
  }

  /* ---------- paint ---------- */
  function plain(el) { return String(el.innerText || el.textContent || '').replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
  function paintText() {
    var tx = ST.text, ed = RT.edit;
    TXT.className = 'cm-tx cm-l-' + ST.look + (!tx && !ed ? ' is-empty' : '') + (RT.writing ? ' is-writing' : '');
    TXT.style.setProperty('--c', ST.color);
    TXT.style.setProperty('--ink', isLight(ST.color) ? '#111' : '#fff');
    if (!ed) TXT.textContent = RT.writing ? t('writing') : (tx || t('empty'));
  }
  function paint() {
    if (!EL) return;
    var m = ST.mode, live = !!RT.rec, after = !!RT.take, rev = !!RT.review, ed = RT.edit;
    EL.dataset.mode = m; EL.classList.toggle('is-rec', live); EL.classList.toggle('is-edit', ed); EL.classList.toggle('is-after', after); EL.classList.toggle('is-review', rev);
    EL.classList.toggle('is-big', !!(after && RT.take.big));
    paintText();
    EL.querySelectorAll('[data-cm=mode]').forEach(function (b) { var on = b.dataset.v === m; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    EL.querySelectorAll('[data-cm=look]').forEach(function (b) { var on = b.dataset.v === ST.look; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    EL.querySelectorAll('[data-cm=col]').forEach(function (b) { var on = b.dataset.v === ST.color; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
    var liked = !!(ST.text && W.StudioAcc && W.StudioAcc.isLiked && W.StudioAcc.isLiked(ST.text));
    EL.querySelectorAll('[data-cm=like]').forEach(function (b) { b.classList.toggle('is-on', liked); b.setAttribute('aria-pressed', liked); b.disabled = !ST.text; });
    var d3 = EL.querySelector('.cm-rb-d3'); d3.classList.toggle('is-on', !!ST.stk.on); d3.setAttribute('aria-pressed', !!ST.stk.on);
    var du = EL.querySelector('.cm-rb-dual'); du.classList.toggle('is-on', dualOn()); du.setAttribute('aria-pressed', dualOn()); du.disabled = m === 'photo';
    var nw = EL.querySelector('.cm-rb-new'); nw.classList.toggle('is-busy', !!RT.writing); nw.setAttribute('aria-busy', !!RT.writing);
    $('cmLang').textContent = T.lang[(['en', 'de', 'es'].indexOf(accLang()) + 1) % 3];   /* the chip names the language it writes in next */
    /* the background: a picked photo or clip, the camera, or the way to turn it on */
    var hasClip = m === 'broll' && RT.clip, hasStill = m === 'photo' && RT.still;
    STILL.hidden = !hasStill; if (hasStill && STILL.getAttribute('src') !== RT.still) STILL.src = RT.still;
    CLIPV.hidden = !(hasClip || after);
    CAMV.hidden = !!(hasClip || hasStill || after || rev);
    $('cmOff').hidden = !!(RT.stream || RT.starting || hasClip || hasStill || after || rev);
    var er = $('cmErr'); er.hidden = !RT.camErr; er.textContent = RT.camErr ? t('camErr') : '';
    $('cmSafe').hidden = !(dualOn() && m !== 'photo' && !rev);
    $('cmPick').hidden = !(hasClip && !after && !rev); EL.classList.toggle('is-pick', !$('cmPick').hidden);
    $('cmTools').hidden = !ed; $('cmKb').hidden = !ed; EL.querySelector('[data-cm=done]').hidden = !ed;
    $('cmAfter').hidden = !after; $('cmReview').hidden = !rev;
    STK.hidden = !ST.stk.on;
    var sh = $('cmShut'); sh.className = 'cm-shutter cm-s-' + (m === 'photo' ? 'photo' : hasClip ? 'make' : 'rec') + (live ? ' is-live' : '');
    sh.setAttribute('aria-label', t(m === 'photo' ? 'shoot' : hasClip ? 'makeA' : live ? 'stopA' : 'recA'));
    sh.disabled = !!RT.busy;
    pill();
    if (hasClip) paintPick();
  }
  function pill() {
    var p = $('cmPill'); if (!p) return; var s = '';
    if (RT.rec) s = '<b class="cm-dot"></b>' + esc(t('rec')) + ' <span id="cmClock">' + clock(Date.now() - RT.rec.t0) + '</span>' + (RT.rec.dual ? ' <span class="cm-pd">' + esc(t('dualPill')) + '</span>' : '');
    else if (RT.take || RT.review || RT.edit) s = '';
    else if (dualOn() && ST.mode !== 'photo') s = esc(t('dualPill'));
    else if (ST.stk.on) s = '<span class="cm-p3">3D</span>' + esc(t('stkPill', {name: herName() || '3D'}).replace(/^3D\s*/, ''));
    p.innerHTML = s; p.hidden = !s; p.classList.toggle('is-rec', !!RT.rec);
  }
  function clock(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function isLight(c) { var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return true; var n = parseInt(m[1], 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150; }
  var HINT_T = 0;
  function hint(s, ms) { var h = $('cmHint'); if (!h) return; h.textContent = s; h.hidden = !s; clearTimeout(HINT_T); if (s) HINT_T = setTimeout(function () { h.hidden = true; }, ms || 2600); }

  /* ---------- one step back: edit -> camera, after/review -> camera (twice to throw a take away), camera -> leave ---------- */
  var HIST = 0;
  function pushStep() { try { W.history.pushState({cam: 1}, '', W.location.href); HIST++; } catch (e) { } }
  function dropStep() { if (HIST > 0) { HIST--; SKIPPOP++; try { W.history.back(); } catch (e) { SKIPPOP--; } } }
  var SKIPPOP = 0;
  W.addEventListener('popstate', function (e) { if (SKIPPOP > 0) { SKIPPOP--; e.stopImmediatePropagation(); } }, true);
  function backOne(fromPop) {
    if (RT.edit) { editOff(fromPop); return true; }
    if (RT.take) { if (RT.take.big) { RT.take.big = false; paintAfter(); paint(); if (fromPop) pushStep(); return true; } closeTake(fromPop); return true; }
    if (RT.review) { closeReview(fromPop); return true; }
    if (RT.clip && ST.mode === 'broll') { dropClip(); return true; }
    if (RT.still && ST.mode === 'photo') { RT.still = ''; paint(); return true; }
    return false;
  }
  function leave() {
    stopCam();
    try { if (D.referrer && new URL(D.referrer).origin === W.location.origin && W.history.length > 1) { W.history.go(-(HIST + 1)); return; } } catch (e) { }
    W.location.href = '../';
  }

  /* ---------- taps ---------- */
  function onTap(e) {
    var b = e.target.closest('[data-cm]'); if (!b || !EL.contains(b) || b.disabled) return;
    var k = b.dataset.cm;
    if (k === 'close') { if (!backOne()) leave(); return; }
    if (k === 'done') return editOff();
    if (k === 'camon') return startCam(true);
    if (k === 'mode') return setMode(b.dataset.v);
    if (k === 'new') return newText();
    if (k === 'shorter') return newText({shorter: true});
    if (k === 'lang') { var ls = ['en', 'de', 'es'], nx = ls[(ls.indexOf(accLang()) + 1) % 3], a = A(); if (a && W.StudioAcc) { W.StudioAcc.update(a.id, {lang: nx}); } paint(); return newText({lang: nx}); }
    if (k === 'edit') return editOn();
    if (k === 'look') { ST.look = b.dataset.v; keep(); paint(); return; }
    if (k === 'col') { ST.color = b.dataset.v; keep(); paint(); return; }
    if (k === 'like') { if (!ST.text || !W.StudioAcc) return; if (RT.edit) ST.text = plain(TXT) || ST.text; W.StudioAcc.like(ST.text, 'spoken'); paint(); return; }
    if (k === 'savetext') { if (!ST.text || !W.StudioAcc) return; ST.text = plain(TXT) || ST.text; keep(); W.StudioAcc.win(ST.text, 'spoken'); hint(t('savedT')); return; }
    if (k === 'd3') return stickerOn(!ST.stk.on);
    if (k === 'dual') { if (!dualOK()) { hint(t('noDual')); return; } ST.dual = !ST.dual; keep(); return paint(); }
    if (k === 'flip') { ST.face = ST.face === 'user' ? 'environment' : 'user'; keep(); CAMV.classList.toggle('mir', ST.face === 'user'); if (RT.stream && !RT.rec) startCam(); return; }
    if (k === 'gallery') { FILE.accept = ST.mode === 'photo' ? 'image/*' : 'video/*'; FILE.value = ''; FILE.click(); return; }
    if (k === 'shutter') return shutter();
    if (k === 'secs') { var c = RT.clip; if (!c) return; var opts = SECS.filter(function (s) { return s <= Math.max(5, c.dur); }); c.sec = opts[(opts.indexOf(c.sec) + 1) % opts.length] || 5; c.start = Math.max(0, Math.min(c.start, c.dur - c.sec)); paintPick(); return; }
    if (k === 'word') return toggleWord(+b.dataset.i);
    if (k === 'fmt') { var tk = RT.take; if (!tk) return; if (b.dataset.v === 'h' && !dualOK()) { hint(t('noDual')); return; } tk.fmt[b.dataset.v] = !tk.fmt[b.dataset.v]; if (!tk.fmt.v && !tk.fmt.h) tk.fmt.v = true; tk.made = null; paintAfter(); return; }
    if (k === 'manual') { if (!RT.take) return; RT.take.big = !RT.take.big; if (RT.take.big) pushStep(); paintAfter(); paint(); return; }
    if (k === 'keepall') { if (!RT.take) return; RT.take.cuts = []; RT.take.made = null; paintAfter(); return; }
    if (k === 'autocut') { var tk2 = RT.take; if (!tk2 || !tk2.an) return; tk2.cuts = W.StudioSpokenEdit.autoCuts(tk2.an); tk2.made = null; paintAfter(); return; }
    if (k === 'tsave' || k === 'tpost') return takeOut(k === 'tpost', b);
    if (k === 'retake') { if (!sure(b)) return; if (RT.take) closeTake(); else closeReview(); return; }
    if (k === 'rsave' || k === 'rpost') return reviewOut(k === 'rpost', b);
    if (k === 'pp') return playPause();
  }
  function sure(b) { if (b.dataset.sure === '1') { b.dataset.sure = ''; return true; } b.dataset.sure = '1'; var o = b.innerHTML; b.textContent = t('again'); setTimeout(function () { if (b.dataset.sure === '1') { b.dataset.sure = ''; b.innerHTML = o; } }, 4000); return false; }
  function setMode(m) {
    if (MODES.indexOf(m) < 0 || m === ST.mode || RT.rec || RT.take || RT.review || RT.busy) return;
    ST.mode = m; keep();
    if (m === 'talk' && RT.stream && !RT.stream.getAudioTracks().length) addMic();
    paint();
  }
  /* swipe sideways on the picture = the next mode, like the iPhone camera */
  function wireSwipe() {
    var sx = 0, sy = 0, st = 0;
    STAGE.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { sx = -1; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, {passive: true});
    STAGE.addEventListener('touchend', function (e) {
      if (sx < 0 || RT.edit || RT.take || RT.review || RT.rec || DRAG) return; var p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st < 700) { var i = MODES.indexOf(ST.mode) + (dx < 0 ? 1 : -1); if (i >= 0 && i < MODES.length) setMode(MODES[i]); }
    }, {passive: true});
  }

  /* ---------- text editing in place ---------- */
  function editOn() {
    if (RT.edit || RT.rec || RT.take || RT.review) return;
    RT.edit = true; paint();
    TXT.textContent = ST.text || '';
    try { TXT.setAttribute('contenteditable', 'plaintext-only'); if (TXT.contentEditable !== 'plaintext-only') TXT.setAttribute('contenteditable', 'true'); } catch (e) { TXT.setAttribute('contenteditable', 'true'); }
    TXT.focus();
    try { var r = D.createRange(); r.selectNodeContents(TXT); r.collapse(false); var s = W.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { }
    pushStep();
  }
  function editOff(fromPop) {
    if (!RT.edit) return;
    var v = plain(TXT); if (v !== ST.text) { ST.text = v; keep(); }
    RT.edit = false; TXT.removeAttribute('contenteditable'); try { TXT.blur(); } catch (e) { }
    if (!fromPop) dropStep();
    paint();
  }

  /* ---------- New text: one hook from the existing studio-ai write run (studio/live.js) ---------- */
  function swipePool() {
    var sw = S.sw ? S.sw() : [], pls = S.lists ? S.lists() : [], by = {};
    pls.forEach(function (q) { (q.items || []).forEach(function (id) { (by[id] = by[id] || []).push(q.name); }); });
    return sw.map(function (x) { return by[x.id] ? Object.assign({}, x, {pl: by[x.id]}) : x; });
  }
  function gateOk() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return false; } return true; }
  function newText(o) {
    o = o || {}; var LV = W.StudioLive, C = W.StudioLiveCore; if (!LV || !C || RT.writing) return;
    if (RT.edit) { var v = plain(TXT); if (v) ST.text = v; }
    if (!gateOk()) return;
    var a = A() || {}, cur = ST.text, avoid = (a.vmSeen || []).slice(0, 40); if (cur) avoid.unshift(cur);
    var run = {kind: 'spoken', n: 1, account: a, pool: C.poolOf(a, swipePool(), 'spoken'), avoid: avoid, lang: o.lang || accLang()};
    if (o.shorter && cur) run.ask = t('shorterAsk') + cur;
    if (!LV.run(run)) return;
    RT.writing = {from: cur, got: false};
    if (RT.edit) { RT.edit = false; TXT.removeAttribute('contenteditable'); try { TXT.blur(); } catch (e) { } dropStep(); }
    paint();
  }
  function onText(d, run) {
    if (!RT.writing || run.kind !== 'spoken' || RT.writing.got) return;
    var s = String(d && d.text || '').trim(); if (!s) return;
    var old = ST.text; RT.writing.got = true;
    /* New text replaces it; a liked or saved text stays in Your texts, every other one only teaches the next run to avoid it */
    if (old && W.StudioAcc && W.StudioAcc.seen && !(W.StudioAcc.isLiked && W.StudioAcc.isLiked(old))) W.StudioAcc.seen(old);
    ST.text = s; keep(); RT.writing = null; paint();
    if (!REDUCED) { TXT.classList.remove('is-new'); void TXT.offsetWidth; TXT.classList.add('is-new'); }
  }
  function onDone(fin, run) {
    if (!RT.writing) return;
    var got = RT.writing.got; RT.writing = null; paint();
    if (!got && run && run.state !== 'gate') hint(t('noText'));
  }
  var REDUCED = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- the camera ---------- */
  function allowed() {
    try { if (W.navigator.permissions && W.navigator.permissions.query) return W.navigator.permissions.query({name: 'camera'}).then(function (p) { return p && p.state === 'granted'; }, function () { return false; }); } catch (e) { }
    return Promise.resolve(false);
  }
  function micSess(ty) { try { var as = W.navigator.audioSession; if (as) as.type = ty || 'auto'; } catch (e) { } }
  function startCam() {
    var md = W.navigator.mediaDevices; if (!md || !md.getUserMedia) { RT.camErr = 'none'; return paint(); }
    stopCam(); RT.starting = true; RT.camErr = ''; paint();
    var vid = {facingMode: ST.face, width: {ideal: 1920}, height: {ideal: 1080}, frameRate: {ideal: 30}};
    var wantMic = ST.mode === 'talk';
    if (wantMic) micSess('play-and-record');
    var aud = wantMic ? {echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: {ideal: 1}} : false;
    md.getUserMedia({video: vid, audio: aud}).catch(function () { return md.getUserMedia({video: {facingMode: ST.face}, audio: !!wantMic}); })
      .catch(function () { return md.getUserMedia({video: {facingMode: ST.face}}); })
      .then(function (s) {
        RT.starting = false;
        if (!EL || D.hidden) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
        RT.stream = s; CAMV.srcObject = s; var pr = CAMV.play(); if (pr && pr.catch) pr.catch(function () { });
        if (wantMic && !s.getAudioTracks().length) addMic();
        paint();
      }, function (e) { RT.starting = false; RT.camErr = (e && e.name) || 'err'; paint(); });
  }
  function addMic() {
    var md = W.navigator.mediaDevices; if (!md || !RT.stream) return Promise.resolve(false);
    micSess('play-and-record');
    return md.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}).then(function (ms) { if (!RT.stream) { ms.getTracks().forEach(function (k) { k.stop(); }); return false; } ms.getAudioTracks().forEach(function (k) { RT.stream.addTrack(k); }); return true; }, function () { return false; });
  }
  function stopCam() { if (RT.stream) { RT.stream.getTracks().forEach(function (k) { try { k.stop(); } catch (e) { } }); RT.stream = null; } if (CAMV) CAMV.srcObject = null; micSess('auto'); }
  function recMime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  /* Dual needs a recorder and a canvas stream (iOS Safari 14.5+ has both) and a phone with some room; else 9:16 only */
  function dualOK() {
    var C = W.LowiCompanionCamCore, o = {recorder: !!W.MediaRecorder && !!recMime(), capture: !!(W.HTMLCanvasElement && W.HTMLCanvasElement.prototype.captureStream), cores: W.navigator.hardwareConcurrency || 0, memory: W.navigator.deviceMemory || 0};
    return C && C.dualOK ? C.dualOK(o) : !!(o.recorder && o.capture);
  }
  function dualOn() { return !!ST.dual && dualOK(); }

  /* ---------- the shutter ---------- */
  function shutter() {
    if (RT.busy || RT.edit) return;
    var m = ST.mode;
    if (m === 'photo') return photo();
    if (m === 'broll' && RT.clip) return makeClip();
    if (RT.rec) return stopRec();
    if (!RT.stream) return startCam(true);
    startRec();
  }
  function startRec() {
    var mt = recMime(); if (!mt) { hint(t('noRec')); return; }
    var talk = ST.mode === 'talk', tracks = RT.stream.getVideoTracks().slice();
    if (talk) tracks = tracks.concat(RT.stream.getAudioTracks());
    if (talk && !RT.stream.getAudioTracks().length) hint(t('noMic'));
    var rec; try { rec = new MediaRecorder(new MediaStream(tracks), {mimeType: mt, videoBitsPerSecond: 10e6, audioBitsPerSecond: 160000}); } catch (e) { try { rec = new MediaRecorder(new MediaStream(tracks)); } catch (x) { hint(t('noRec')); return; } }
    var R = RT.rec = {r: rec, parts: [], t0: Date.now(), mt: String(rec.mimeType || mt).split(';')[0], talk: talk, dual: talk && dualOn(), mir: ST.face === 'user', max: talk ? 180 : 15};
    rec.ondataavailable = function (e) { if (e.data && e.data.size) R.parts.push(e.data); };
    rec.onstop = function () { var blob = new Blob(R.parts, {type: R.mt}), ms = Date.now() - R.t0; if (RT.rec === R) RT.rec = null; clearInterval(R.tick); paint(); if (!blob.size) return; if (R.talk) openTake({blob: blob, ms: ms, mir: R.mir, dual: R.dual}); else openBrollTake({blob: blob, ms: ms, mir: R.mir}); };
    try { rec.start(1000); } catch (e) { RT.rec = null; hint(t('noRec')); return; }
    R.tick = setInterval(function () { var c = $('cmClock'); if (c) c.textContent = clock(Date.now() - R.t0); if (Date.now() - R.t0 > R.max * 1000) stopRec(); }, 250);
    paint();
  }
  function stopRec() { var R = RT.rec; if (!R) return; try { if (R.r.state !== 'inactive') R.r.stop(); } catch (e) { } }

  /* ---------- what is drawn into every photo and video: the hook in its look, and her sticker ---------- */
  var FONT = '-apple-system, "SF Pro Display", system-ui, "Helvetica Neue", sans-serif', MONO = '"Courier New", ui-monospace, Menlo, monospace';
  var SIZE = 21, TY = 0.22, TXW = 0.78;
  function wrapL(x, s, maxW) { var out = []; String(s || '').split('\n').forEach(function (para) { var line = ''; para.split(/\s+/).filter(Boolean).forEach(function (w) { var tr = line ? line + ' ' + w : w; if (x.measureText(tr).width > maxW && line) { out.push(line); line = w; } else line = tr; }); out.push(line); }); return out; }
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  /* o: {text, look, color, cx, cy (0..1 of the frame), fs (px)} */
  function drawHook(x, w, h, o) {
    var s = String(o.text || '').trim(); if (!s) return;
    var look = o.look || 'classic', col = o.color || '#ffffff', fs = o.fs, lh = fs * 1.24, mono = look === 'type';
    x.save(); x.font = (look === 'neon' ? '800 ' : '700 ') + fs + 'px ' + (mono ? MONO : FONT); x.textAlign = 'center'; x.textBaseline = 'middle';
    var ls = wrapL(x, s, w * TXW), cx = o.cx * w, y0 = o.cy * h - (ls.length - 1) * lh / 2 + lh / 2;
    ls.forEach(function (l, i) {
      var y = y0 + i * lh; if (!l) return;
      if (look === 'bold' || look === 'type') {
        var tw = x.measureText(l).width, px = fs * 0.32, bg = look === 'bold' ? col : '#ffffff', ink = look === 'bold' ? (isLight(col) ? '#111111' : '#ffffff') : (col === '#ffffff' ? '#111111' : col);
        x.fillStyle = bg; rrect(x, cx - tw / 2 - px, y - lh / 2 + fs * 0.04, tw + px * 2, lh, fs * 0.24); x.fill(); x.fillStyle = ink; x.fillText(l, cx, y);
      } else if (look === 'neon') {
        x.shadowColor = col; x.shadowBlur = fs * 0.7; x.fillStyle = col; x.fillText(l, cx, y); x.shadowBlur = fs * 0.25; x.fillStyle = '#ffffff'; x.globalAlpha = 0.55; x.fillText(l, cx, y); x.globalAlpha = 1; x.shadowBlur = 0;
      } else {
        x.lineJoin = 'round'; x.lineWidth = fs * 0.14; x.strokeStyle = isLight(col) ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)'; x.shadowColor = isLight(col) ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.4)'; x.shadowBlur = fs * 0.35; x.strokeText(l, cx, y); x.shadowBlur = 0; x.fillStyle = col; x.fillText(l, cx, y);
      }
    });
    x.restore();
  }
  function drawStk(x, w, h, box) {
    var im = RT.stkImg; if (!ST.stk.on || !im || !im.complete || !im.naturalWidth) return;
    box = box || {x: 0, y: 0, w: w, h: h};
    var sw = box.w * 0.3 * ST.stk.s, sh = sw * im.naturalHeight / im.naturalWidth, cx = box.x + ST.stk.x * box.w, cy = box.y + ST.stk.y * box.h;
    x.save(); if (RT.stkHue && 'filter' in x) x.filter = 'hue-rotate(' + RT.stkHue + 'deg)'; x.drawImage(im, cx - sw / 2, cy - sh / 2, sw, sh); x.restore();
  }
  /* the 9:16 frame (1080 x 1920 or what the maker uses): text where it is on screen, her where she is on screen */
  function drawOver916(text) { var look = ST.look, color = ST.color; return function (x, s, w, h) { drawStk(x, w, h); drawHook(x, w, h, {text: text != null ? text : s, look: look, color: color, cx: 0.5, cy: TY, fs: SIZE * w / 390}); }; }
  /* the 16:9 centre crop of the same frame: she keeps her place in the 9:16 picture; the hook sits at the top of the wide picture */
  function drawOver169(text) { var look = ST.look, color = ST.color; return function (x, w, h) { var fw = w, fh = w * 16 / 9; drawStk(x, w, h, {x: 0, y: (h - fh) / 2, w: fw, h: fh}); drawHook(x, w, h, {text: text, look: look, color: color, cx: 0.5, cy: 0.16, fs: h * 0.062}); }; }
  function cover(x, src, w, h, mirror, sw0, sh0) { var vw = sw0 || src.videoWidth || src.naturalWidth || w, vh = sh0 || src.videoHeight || src.naturalHeight || h, s = Math.max(w / vw, h / vh); x.save(); if (mirror) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s); x.restore(); }

  /* ---------- PHOTO: the still + the text, saved as a picture ---------- */
  function photo() {
    var src = null, mir = false;
    if (RT.still && STILL.complete && STILL.naturalWidth) src = STILL;
    else if (RT.stream && CAMV.videoWidth) { src = CAMV; mir = ST.face === 'user'; }
    if (!src) { if (!RT.stream) startCam(true); return; }
    var cv = D.createElement('canvas'); cv.width = 1080; cv.height = 1920; var x = cv.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1920); cover(x, src, 1080, 1920, mir); drawOver916(ST.text)(x, ST.text, 1080, 1920);
    if (!REDUCED) { EL.classList.remove('is-flash'); void EL.offsetWidth; EL.classList.add('is-flash'); }
    cv.toBlob(function (b) { if (!b) return hint(t('madeFail')); openReview({kind: 'photo', blob: b, url: URL.createObjectURL(b)}); }, 'image/jpeg', 0.92);
  }

  /* ---------- the gallery ---------- */
  function onFile() {
    var f = FILE.files && FILE.files[0]; if (!f) return;
    if (ST.mode === 'photo' && /^image\//.test(f.type)) { if (RT.still) try { URL.revokeObjectURL(RT.still); } catch (e) { } RT.still = URL.createObjectURL(f); return paint(); }
    if (!/^video\//.test(f.type) && !/\.(mov|mp4|webm|m4v)$/i.test(f.name || '')) return;
    if (ST.mode === 'talk') { var u = URL.createObjectURL(f), v = D.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = u; v.onloadedmetadata = function () { openTake({blob: f, ms: (v.duration || 0) * 1000, mir: false, dual: dualOn(), url: u, picked: true}); }; v.onerror = function () { hint(t('madeFail')); }; return; }
    pickClip(f);
  }

  /* ---------- B-ROLL: a silent clip with the gold frame for the seconds (the one-clip picker of video-machine.js, on the camera) ---------- */
  function pickClip(f) {
    dropClip(true);
    var u = URL.createObjectURL(f), c = RT.clip = {file: f, url: u, dur: 0, start: 0, sec: 7, mir: false, frames: []};
    CLIPV.src = u; CLIPV.muted = true;
    CLIPV.onloadedmetadata = function () { if (RT.clip !== c) return; c.dur = CLIPV.duration || 0; var opts = SECS.filter(function (s) { return s <= Math.max(5, c.dur); }); if (opts.indexOf(c.sec) < 0) c.sec = opts[opts.length - 1] || 5; c.sec = Math.min(c.sec, Math.max(1, Math.floor(c.dur)) || c.sec); paint(); loopClip(); stripFrames(c); };
    CLIPV.onerror = function () { if (RT.clip === c) { dropClip(); hint(t('madeFail')); } };
    paint();
  }
  function loopClip() { var c = RT.clip; if (!c || RT.take) return; try { CLIPV.currentTime = c.start; var p = CLIPV.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  function clipTime() { var c = RT.clip; if (RT.take) return takeLoop(); if (!c || ST.mode !== 'broll') return; if (CLIPV.currentTime >= c.start + c.sec - 0.05 || CLIPV.currentTime < c.start - 0.3) CLIPV.currentTime = c.start; }
  function dropClip(quiet) { var c = RT.clip; if (!c) return; RT.clip = null; try { CLIPV.pause(); CLIPV.removeAttribute('src'); CLIPV.load(); } catch (e) { } try { URL.revokeObjectURL(c.url); } catch (e) { } if (!quiet) paint(); }
  /* eight small pictures of the clip, read once after the user picked it (one hidden reader, then freed) */
  function stripFrames(c) {
    var v = D.createElement('video'), n = 8, i = 0; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = c.url;
    var done = function () { try { v.removeAttribute('src'); v.load(); } catch (e) { } };
    v.onloadedmetadata = function () { next(); };
    var next = function () { if (RT.clip !== c || i >= n) return done(); v.currentTime = Math.min((i + 0.5) * c.dur / n, Math.max(0, c.dur - 0.05)); };
    v.onseeked = function () { try { var cv = D.createElement('canvas'); cv.width = 54; cv.height = 96; cover(cv.getContext('2d'), v, 54, 96); c.frames[i] = cv.toDataURL('image/jpeg', 0.6); } catch (e) { } i++; paintPick(); next(); };
    v.onerror = done; setTimeout(done, 20000);
  }
  function paintPick() {
    var c = RT.clip, fr = $('cmFrame'), st = $('cmStrip'); if (!c || !fr || !st) return;
    $('cmFrames').innerHTML = (c.frames.length ? c.frames : [0, 0, 0, 0, 0, 0, 0, 0]).map(function (u) { return '<i' + (u ? ' style="background-image:url(' + u + ')"' : '') + '></i>'; }).join('');
    var d = c.dur || c.sec, w = Math.max(0.08, Math.min(1, c.sec / d)), l = d ? c.start / d : 0;
    fr.style.left = (l * 100) + '%'; fr.style.width = (w * 100) + '%';
    fr.setAttribute('aria-valuemin', '0'); fr.setAttribute('aria-valuemax', String(Math.round(Math.max(0, d - c.sec)))); fr.setAttribute('aria-valuenow', String(Math.round(c.start)));
    EL.querySelector('[data-cm=secs]').textContent = t('secs', {s: c.sec});
  }
  function wirePick() {
    var st = $('cmStrip'), fr = $('cmFrame'), drag = null;
    var at = function (e) { var c = RT.clip, r = st.getBoundingClientRect(); if (!c || !c.dur) return; var p = (e.clientX - r.left) / r.width - (drag ? drag.off : 0); c.start = Math.max(0, Math.min(c.dur - c.sec, p * c.dur)); paintPick(); };
    st.addEventListener('pointerdown', function (e) { var c = RT.clip; if (!c || !c.dur) return; var r = st.getBoundingClientRect(), fl = c.start / c.dur, fw = c.sec / c.dur, p = (e.clientX - r.left) / r.width; drag = {off: p >= fl && p <= fl + fw ? p - fl : fw / 2}; try { st.setPointerCapture(e.pointerId); } catch (x) { } at(e); e.preventDefault(); });
    st.addEventListener('pointermove', function (e) { if (drag) at(e); });
    var end = function () { if (!drag) return; drag = null; loopClip(); }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    fr.addEventListener('keydown', function (e) { var c = RT.clip; if (!c) return; var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return; e.preventDefault(); c.start = Math.max(0, Math.min(c.dur - c.sec, c.start + d)); paintPick(); loopClip(); });
  }
  function makeClip() {
    var c = RT.clip; if (!c || RT.busy) return;
    var unlocked = prime(c.url, true);
    busy(0);
    renderTo({url: c.url, mir: c.mir, ranges: [{s: c.start, e: Math.min(c.dur || c.start + c.sec, c.start + c.sec)}], w: 1080, h: 1920, sound: false, v: unlocked, draw: function (x, w, h) { drawOver916(ST.text)(x, ST.text, w, h); }, onP: busy})
      .then(function (b) { busy(-1); openReview({kind: 'video', blob: b, url: URL.createObjectURL(b)}); }, function () { busy(-1); hint(t('madeFail')); });
  }
  /* a filmed B-roll: no sound, the whole take (at most 15 s) with the text */
  function openBrollTake(tk) {
    var url = URL.createObjectURL(tk.blob), v = prime(url, true); busy(0);
    var go = function (dur) { renderTo({url: url, mir: tk.mir, ranges: [{s: 0, e: dur}], w: 1080, h: 1920, sound: false, v: v, draw: function (x, w, h) { drawOver916(ST.text)(x, ST.text, w, h); }, onP: busy})
      .then(function (b) { busy(-1); try { URL.revokeObjectURL(url); } catch (e) { } openReview({kind: 'video', blob: b, url: URL.createObjectURL(b)}); }, function () { busy(-1); hint(t('madeFail')); }); };
    durOf(url, tk.ms / 1000).then(go);
  }
  function durOf(url, guess) { return new Promise(function (ok) { var v = D.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = url; var d = function () { var x = v.duration; if (!isFinite(x) || !x) x = guess; try { v.removeAttribute('src'); v.load(); } catch (e) { } ok(Math.max(0.5, x || guess || 1)); }; v.onloadedmetadata = function () { if (isFinite(v.duration) && v.duration) return d(); v.currentTime = 1e6; v.ontimeupdate = function () { v.ontimeupdate = null; d(); }; }; v.onerror = function () { ok(guess || 1); }; setTimeout(function () { ok(guess || 1); }, 5000); }); }
  function busy(p) {
    RT.busy = p >= 0; var pr = $('cmProg'); if (pr) { pr.hidden = !(p >= 0); pr.textContent = p >= 0 ? t('making', {p: Math.round(p || 0)}) : ''; }
    var sh = $('cmShut'); if (sh) sh.disabled = !!RT.busy; if (p < 0) paint();
  }
  /* a video element unlocked inside the user's tap (iPhones refuse play() with sound later) */
  function prime(url, muted) { var v = D.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.muted = !!muted; v.src = url; try { var p = v.play(); if (p && p.catch) p.catch(function () { }); v.pause(); } catch (e) { } return v; }

  /* the maker for B-roll videos and the 16:9 picture: the take plays its kept parts into a canvas that a MediaRecorder films */
  function renderTo(o) {
    return new Promise(function (res, rej) {
      var mt = recMime(), cv = D.createElement('canvas'); if (!mt || !cv.captureStream) return rej(new Error('norec'));
      cv.width = o.w; cv.height = o.h; var x = cv.getContext('2d'), v = o.v || prime(o.url, !o.sound);
      v.muted = !o.sound; v.loop = false;
      var stream = cv.captureStream(30), ac = null;
      if (o.sound) { try { var AC = W.AudioContext || W.webkitAudioContext; ac = o.ac || new AC(); var src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach(function (k) { stream.addTrack(k); }); } catch (e) { ac = null; } }
      var rec; try { rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: o.w >= 1080 ? 9e6 : 6e6}); } catch (e) { return rej(e); }
      var parts = [], k = 0, raf = 0, all = o.ranges.reduce(function (a, r) { return a + r.e - r.s; }, 0) || 1, doneS = 0;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      rec.onstop = function () { W.cancelAnimationFrame(raf); try { if (ac && !o.ac) ac.close(); } catch (e) { } try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } res(new Blob(parts, {type: mt.split(';')[0]})); };
      var frame = function () { if (v.readyState < 2) return; x.fillStyle = '#000'; x.fillRect(0, 0, o.w, o.h);
        if (o.wide) { var fh = o.w * 16 / 9; x.save(); x.translate(0, (o.h - fh) / 2); cover(x, v, o.w, fh, o.mir); x.restore(); } else cover(x, v, o.w, o.h, o.mir);
        if (o.draw) o.draw(x, o.w, o.h); };
      var tick = function () { frame(); var r = o.ranges[k]; if (r && o.onP) o.onP(Math.min(99, (doneS + Math.max(0, v.currentTime - r.s)) / all * 100));
        if (r && (v.currentTime >= r.e - 0.02 || v.ended)) { v.pause(); doneS += r.e - r.s; k++; if (rec.state === 'recording') try { rec.pause(); } catch (e) { } return next(); } raf = W.requestAnimationFrame(tick); };
      var next = function () { if (k >= o.ranges.length) { if (rec.state !== 'inactive') rec.stop(); return; }
        v.onseeked = function () { v.onseeked = null; frame(); if (rec.state === 'inactive') rec.start(500); else if (rec.state === 'paused') rec.resume(); var p = v.play(); (p && p.then ? p : Promise.resolve()).then(function () { raf = W.requestAnimationFrame(tick); }, function (e) { try { rec.stop(); } catch (x2) { } rej(e); }); };
        v.currentTime = Math.max(0, o.ranges[k].s); };
      v.onerror = function () { rej(new Error('video')); };
      var go = function () { (ac && ac.resume ? ac.resume() : Promise.resolve()).then(next, next); };
      if (v.readyState >= 1) go(); else v.onloadedmetadata = function () { v.onloadedmetadata = null; go(); };
    });
  }

  /* ---------- review (a photo or a B-roll video): Retake · Save · Post ---------- */
  function openReview(r) {
    RT.review = r; var el = $('cmReview');
    el.innerHTML = (r.kind === 'photo' ? '<img class="cm-rv" src="' + r.url + '" alt="">' : '<video class="cm-rv" src="' + r.url + '" playsinline muted loop autoplay></video>') +
      '<div class="cm-acts"><button type="button" class="cm-btn" data-cm="retake">' + esc(t('retake')) + '</button><button type="button" class="cm-btn" data-cm="rsave">' + ic('down') + esc(t('save')) + '</button><button type="button" class="cm-btn is-gold" data-cm="rpost">' + esc(t('post')) + '</button></div>';
    var v = el.querySelector('video'); if (v) { var p = v.play(); if (p && p.catch) p.catch(function () { }); }
    pushStep(); paint();
  }
  function closeReview(fromPop) { var r = RT.review; if (!r) return; RT.review = null; $('cmReview').innerHTML = ''; try { URL.revokeObjectURL(r.url); } catch (e) { } if (!fromPop) dropStep(); paint(); if (ST.mode === 'photo' && RT.still) { /* keep the picked photo for another try */ } }
  function reviewOut(post, b) {
    var r = RT.review; if (!r) return;
    var ext = r.kind === 'photo' ? 'jpg' : /mp4/.test(r.blob.type) ? 'mp4' : 'webm';
    var f = new File([r.blob], 'lowispike-' + (r.kind === 'photo' ? 'photo' : 'broll') + '-' + Date.now().toString(36) + '.' + ext, {type: r.blob.type || (r.kind === 'photo' ? 'image/jpeg' : 'video/mp4')});
    share([f], post).then(function (ok) { if (ok) { hint(t('shared')); if (ST.text && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); } });
    void b;
  }
  /* the phone's share sheet (iPhone: Save Video / Save Image, TikTok, Instagram); a computer downloads */
  function share(files, post) {
    var nav = W.navigator, o = {files: files}; if (post && ST.text) o.text = ST.text;
    var can = false; try { can = !!(nav.canShare && nav.canShare({files: files}) && nav.share); } catch (e) { can = false; }
    if (can) return nav.share(o).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return false; return dl(); });
    return Promise.resolve(dl());
    function dl() { files.forEach(function (f) { var u = URL.createObjectURL(f), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }); return true; }
  }

  /* ---------- TALK, after recording: transcription auto-cuts fillers and pauses (studio/spoken-edit.js) ---------- */
  function openTake(tk) {
    var url = tk.url || URL.createObjectURL(tk.blob);
    RT.take = {blob: tk.blob, url: url, ms: tk.ms, mir: tk.mir, dur: tk.ms / 1000, words: [], cuts: [], an: null, st: 'listen', p: 0, fmt: {v: true, h: !!tk.dual}, made: null, big: false, picked: !!tk.picked};
    CLIPV.src = url; CLIPV.muted = true; CLIPV.loop = false; CLIPV.classList.toggle('mir', !!tk.mir);
    var p = CLIPV.play(); if (p && p.catch) p.catch(function () { });
    pushStep(); paintAfter(); paint();
    listen(RT.take);
  }
  function closeTake(fromPop) {
    var tk = RT.take; if (!tk) return; RT.take = null;
    try { CLIPV.pause(); CLIPV.removeAttribute('src'); CLIPV.load(); } catch (e) { } CLIPV.classList.remove('mir');
    try { URL.revokeObjectURL(tk.url); } catch (e) { } if (tk.made) tk.made.forEach(function (f) { f.url && URL.revokeObjectURL(f.url); });
    $('cmAfter').innerHTML = ''; if (!fromPop) dropStep(); paint();
  }
  function audioOf(blob) {
    return blob.arrayBuffer().then(function (ab) { return new Promise(function (ok, no) { var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return no(new Error('noac')); var ac = new AC(), end = function () { try { ac.close(); } catch (e) { } }; var pr = ac.decodeAudioData(ab, function (b) { end(); ok(b); }, function (e) { end(); no(e || new Error('decode')); }); if (pr && pr.catch) pr.catch(function () { }); }); })
      .then(function (b) { return b && b.length ? b : null; }, function () { return null; });
  }
  function wordsOf(segs) {
    var out = [];
    segs.sort(function (a, b) { return a.s - b.s; }).forEach(function (g, gi) {
      var ws = String(g.t || '').trim().split(/\s+/).filter(Boolean); if (!ws.length) return;
      var n = ws.reduce(function (a, w) { return a + w.length + 1; }, 0), d = g.e - g.s, at = g.s;
      ws.forEach(function (w) { var e = at + d * (w.length + 1) / n; out.push({s: at, e: e, t: w, f: !!g.f, g: gi}); at = e; });
    });
    return out;
  }
  function listen(tk) {
    var SP = W.StudioSpoken, SE = W.StudioSpokenEdit;
    audioOf(tk.blob).then(function (buf) {
      if (RT.take !== tk) return;
      if (!buf || !SP || !SP._islands || !SP._wav) { tk.st = 'nosound'; return paintAfter(); }
      tk.buf = buf; tk.dur = buf.duration; var Iq = SP._islands(buf); tk.rms = Iq.rms; tk.pcs = Iq.list.map(function (p) { return {s: p.s + 0.08, e: p.e - 0.1}; });
      if (!Iq.list.length) { tk.st = 'nosound'; return paintAfter(); }
      if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { tk.st = 'nowords'; paintAfter(); W.StudioMember.sheet('ai'); return; }
      paintAfter();
      /* parts of at most ~60 s, cut at pauses, two at a time (as spoken.js reads a take) */
      var parts = [], st0 = 0, P = Iq.list;
      P.forEach(function (p, k) { if (p.e - st0 > 58 && k) { parts.push([st0, P[k - 1].e]); st0 = p.s; } });
      parts.push([st0, buf.duration]);
      var done = 0, ok = 0, segs = [];
      var one = function (pt) { return S.ai({action: 'transcribe', audio: SP._wav(buf, pt[0], pt[1])}).then(function (j) { ok++; (j.segs || []).forEach(function (g) { segs.push({s: g.s + pt[0], e: g.e + pt[0], t: g.t, f: g.f}); }); }, function (e) { if (/members_only|sign_in/.test(String(e && e.message)) && W.StudioMember) W.StudioMember.sheet('ai'); })
        .then(function () { done++; if (RT.take === tk) { tk.p = Math.round(done / parts.length * 100); paintAfter(true); } }); };
      var q = parts.slice(), run = function () { var p = q.shift(); return p ? one(p).then(run) : Promise.resolve(); };
      return Promise.all([run(), run()]).then(function () {
        if (RT.take !== tk) return;
        tk.words = wordsOf(segs);
        if (tk.words.length && SE) { tk.an = SE.analyze(tk.words, tk.pcs, tk.dur, tk.rms); tk.cuts = SE.autoCuts(tk.an); }
        else if (SE && tk.pcs.length) { tk.an = SE.analyze([], tk.pcs, tk.dur, tk.rms); tk.cuts = SE.autoCuts(tk.an); }
        tk.st = tk.words.length ? 'ok' : 'nowords'; paintAfter();
      });
    });
  }
  function isCut(tk, a, b) { var m = (a + b) / 2; return tk.cuts.some(function (c) { return m >= c[0] && m < c[1]; }); }
  function ranges(tk) {
    var out = [], at = 0, d = tk.dur || 0;
    tk.cuts.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (c) { if (c[0] > at) out.push({s: at, e: Math.min(c[0], d)}); at = Math.max(at, c[1]); });
    if (at < d) out.push({s: at, e: d});
    out = out.filter(function (r) { return r.e - r.s > 0.05; });
    return out.length ? out : [{s: 0, e: d || 0.1}];
  }
  function kept(tk) { return ranges(tk).reduce(function (a, r) { return a + r.e - r.s; }, 0); }
  function toggleWord(i) {
    var tk = RT.take, w = tk && tk.words[i]; if (!w) return;
    if (isCut(tk, w.s, w.e)) {   /* keep it: take its time out of every cut */
      var next = []; tk.cuts.forEach(function (c) { if (c[1] <= w.s || c[0] >= w.e) return next.push(c); if (c[0] < w.s) next.push([c[0], w.s]); if (c[1] > w.e) next.push([w.e, c[1]]); });
      tk.cuts = next.filter(function (c) { return c[1] - c[0] > 0.02; });
    } else tk.cuts = (W.StudioSpokenEdit ? W.StudioSpokenEdit.merge : function (l) { return l; })(tk.cuts.concat([[w.s, w.e]]));
    tk.made = null; paintAfter();
  }
  function paintAfter(light) {
    var tk = RT.take, el = $('cmAfter'); if (!tk || !el) return;
    if (light && tk.st === 'listen') { var s0 = el.querySelector('.cm-ast'); if (s0) { s0.textContent = t('listen', {p: tk.p}); return; } }
    var head = tk.st === 'ok' ? '<b class="cm-ah">✓ ' + esc(t('auto')) + '</b>' : '<b class="cm-ah">' + esc(t('words')) + '</b>';
    var dur = '<span class="cm-adur">' + clock(tk.dur * 1000) + (tk.st === 'ok' || tk.cuts.length ? ' → ' + clock(kept(tk) * 1000) : '') + '</span>';
    var body;
    if (tk.st === 'listen') body = '<p class="cm-ast" role="status">' + esc(t('listen', {p: tk.p})) + '</p><p class="cm-words cm-shim" aria-hidden="true"><i></i><i></i><i></i></p>';
    else if (tk.st === 'nosound') body = '<p class="cm-ast">' + esc(t('noSound')) + '</p>';
    else if (tk.st === 'nowords') body = '<p class="cm-ast">' + esc(t('noWords')) + '</p>';
    else body = '<p class="cm-words" role="group" aria-label="' + esc(t('words')) + '">' + tk.words.map(function (w, i) { var c = isCut(tk, w.s, w.e); return '<button type="button" class="cm-w' + (c ? ' is-cut' : '') + '" data-cm="word" data-i="' + i + '" aria-pressed="' + c + '">' + esc(w.t) + '</button>'; }).join(' ') + '</p><p class="cm-ahelp">' + esc(t('cutHelp')) + '</p>';
    var fm = '<div class="cm-fmt">' + [['v', 'tiktok'], ['h', 'youtube']].map(function (x) { var on = !!tk.fmt[x[0]]; return '<button type="button" class="cm-chip' + (on ? ' is-on' : '') + '" data-cm="fmt" data-v="' + x[0] + '" aria-pressed="' + on + '">' + esc(t(x[1])) + (on ? ' ✓' : '') + '</button>'; }).join('') + '</div>';
    var big = tk.big ? '<div class="cm-fmt"><button type="button" class="cm-chip" data-cm="pp">' + ic('play') + esc(t('play')) + '</button><button type="button" class="cm-chip" data-cm="keepall">' + esc(t('keepAll')) + '</button>' + (tk.an ? '<button type="button" class="cm-chip" data-cm="autocut">' + esc(t('autoAgain')) + '</button>' : '') + '</div>' : '';
    var mk = tk.making, ready = tk.made && tk.made.length;
    var lab = function (post) { return mk ? t('making', {p: Math.round(mk.p || 0)}) : ready ? t(post ? 'postNow' : 'ready') : t(post ? 'post' : 'save'); };
    el.innerHTML = '<div class="cm-agrab" aria-hidden="true"></div><header class="cm-ahead">' + head + dur + '</header>' + body +
      (tk.buf ? '<canvas class="cm-wave" id="cmWave" aria-label="' + esc(t('wave')) + '" role="img"></canvas>' : '') + fm + big +
      '<div class="cm-acts"><button type="button" class="cm-btn" data-cm="manual" aria-pressed="' + !!tk.big + '">' + esc(t(tk.big ? 'done' : 'manual')) + '</button><button type="button" class="cm-btn" data-cm="tsave"' + (mk ? ' disabled' : '') + '>' + esc(lab(false)) + '</button><button type="button" class="cm-btn is-gold" data-cm="tpost"' + (mk ? ' disabled' : '') + '>' + esc(lab(true)) + '</button></div>' +
      '<button type="button" class="cm-link" data-cm="retake">' + esc(t('retake')) + '</button>';
    wave(tk);
  }
  function wave(tk) {
    var cv = $('cmWave'); if (!cv || !tk.rms) return; var r = cv.getBoundingClientRect(), dpr = Math.min(2, W.devicePixelRatio || 1), w = Math.max(10, Math.round(r.width * dpr)), h = Math.max(10, Math.round(r.height * dpr));
    cv.width = w; cv.height = h; var x = cv.getContext('2d'), n = Math.min(160, Math.max(40, Math.round(r.width / 3))), rms = tk.rms, per = rms.length / n, mx = 0;
    for (var i = 0; i < rms.length; i++) if (rms[i] > mx) mx = rms[i];
    for (var k = 0; k < n; k++) { var a = 0, j0 = Math.floor(k * per), j1 = Math.max(j0 + 1, Math.floor((k + 1) * per)); for (var j = j0; j < j1 && j < rms.length; j++) a = Math.max(a, rms[j]); var bh = Math.max(2 * dpr, (mx ? a / mx : 0) * h * 0.9), tm = (k + 0.5) / n * tk.dur;
      x.fillStyle = isCut(tk, tm, tm) ? 'rgba(255,90,90,.75)' : '#e8bf5e'; x.fillRect(k * w / n + 0.5, (h - bh) / 2, Math.max(1, w / n - 1.5 * dpr), bh); }
  }
  /* the preview plays only what stays */
  function takeLoop() {
    var tk = RT.take; if (!tk) return; var tm = CLIPV.currentTime, rs = ranges(tk);
    for (var i = 0; i < rs.length; i++) { if (tm < rs[i].s - 0.05) { CLIPV.currentTime = rs[i].s; return; } if (tm < rs[i].e) return; }
    CLIPV.currentTime = rs[0].s; if (CLIPV.paused) { var p = CLIPV.play(); if (p && p.catch) p.catch(function () { }); }
  }
  function playPause() { if (!RT.take) return; if (CLIPV.paused || CLIPV.muted) { CLIPV.muted = false; var p = CLIPV.play(); if (p && p.catch) p.catch(function () { }); } else CLIPV.pause(); }
  /* Save / Post: the 9:16 video by spoken.js's maker (exact where the phone can), the 16:9 centre crop here; a second tap shares them
     (phones open the share sheet only right after a tap) */
  function takeOut(post, b) {
    var tk = RT.take; if (!tk || tk.making) return;
    if (tk.made && tk.made.length) { var fs = tk.made.map(function (m) { return m.file; }); return share(fs, post).then(function (ok) { if (ok) { hint(t('shared')); if (ST.text && W.StudioAcc) W.StudioAcc.win(ST.text, 'spoken'); } }); }
    var rs = ranges(tk), SP = W.StudioSpoken, text = ST.text, out = [];
    var AC = W.AudioContext || W.webkitAudioContext, ac = null; if (tk.fmt.h && AC) { try { ac = new AC(); ac.resume(); } catch (e) { ac = null; } }
    var v169 = tk.fmt.h ? prime(tk.url, false) : null;
    tk.making = {p: 0}; paintAfter();
    var prog = function (base, part) { return function (p) { if (!tk.making) return; tk.making.p = base + p * part; var btns = $('cmAfter').querySelectorAll('[data-cm=tsave],[data-cm=tpost]'); btns.forEach(function (x, k) { x.textContent = t('making', {p: Math.round(tk.making.p)}); void k; }); }; };
    var two = tk.fmt.v && tk.fmt.h;
    var p916 = !tk.fmt.v ? Promise.resolve() : (SP && SP._bake ? SP._bake({blob: tk.blob, url: tk.url, mir: tk.mir, ms: tk.ms, text: text, pos: {x: 0.5, y: TY, s: SIZE, draw: drawOver916(text)}}, rs, prog(0, two ? 0.6 : 1), false)
      : renderTo({url: tk.url, mir: tk.mir, ranges: rs, w: 1080, h: 1920, sound: true, draw: function (x, w, h) { drawOver916(text)(x, text, w, h); }, onP: prog(0, two ? 0.6 : 1)}))
      .then(function (blob) { if (blob) out.push({file: new File([blob], 'lowispike-tiktok-' + Date.now().toString(36) + '.' + (/mp4/.test(blob.type) ? 'mp4' : 'webm'), {type: blob.type || 'video/mp4'})}); });
    p916.then(function () {
      if (!tk.fmt.h) return;
      return renderTo({url: tk.url, mir: tk.mir, ranges: rs, w: 1280, h: 720, wide: true, sound: true, ac: ac, v: v169, draw: drawOver169(text), onP: prog(two ? 60 : 0, two ? 0.4 : 1)})
        .then(function (blob) { out.push({file: new File([blob], 'lowispike-youtube-' + Date.now().toString(36) + '.' + (/mp4/.test(blob.type) ? 'mp4' : 'webm'), {type: blob.type || 'video/mp4'})}); });
    }).then(function () { if (RT.take !== tk) return; tk.making = null; tk.made = out; if (!out.length) hint(t('madeFail')); paintAfter(); },
      function () { if (RT.take !== tk) return; tk.making = null; tk.made = out.length ? out : null; hint(t('madeFail')); paintAfter(); })
      .then(function () { try { if (ac) ac.close(); } catch (e) { } });
    void b;
  }

  /* ---------- 3D (phase 1): her as a 2D sticker, drag and pinch. TODO (handoff section 10, not decided): real 3D / AR. ---------- */
  var DRAG = null;
  function stickerOn(on) {
    ST.stk.on = !!on; keep();
    if (on) loadSticker().then(function () { paint(); placeStk(); });
    if (on && !RT.stkHinted) { RT.stkHinted = true; hint(t('stkHint', {name: herName() || '3D'}), 3200); }
    paint(); placeStk();
  }
  /* her picture: the 3D portrait the app already drew on this phone (companion-portrait.js keeps it), else his painted form in her
     sign's colour (cell-medusa.js, loaded only now) */
  var STK_P = null;
  function loadSticker() {
    if (STK_P) return STK_P;
    var me = {}; try { me = (W.LowiCompanionCam && W.LowiCompanionCam.me && W.LowiCompanionCam.me()) || {}; } catch (e) { }
    var form = Math.max(0, Math.min(5, +me.form || 0)), sign = String(me.sign || '').toLowerCase(), key = form + ':' + (sign || 'pisces');
    var snap = ''; try { var st = JSON.parse(W.localStorage.getItem('lowi.portrait.v1') || 'null'); snap = st && st.k && (st.k[key] || ''); } catch (e) { }
    var use = function (src, hue) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { RT.stkImg = im; RT.stkHue = hue || 0; var i2 = STK.querySelector('img'); i2.src = src; i2.style.filter = hue ? 'hue-rotate(' + hue + 'deg)' : ''; ok(); }; im.onerror = function () { ok(); }; im.src = src; }); };
    STK_P = snap ? use(snap, 0) : new Promise(function (ok) {
      if (W.LowiCellMedusa && W.LowiCellMedusa.art) return ok();
      var sc = D.createElement('script'); sc.src = '../cell-medusa.js'; sc.onload = ok; sc.onerror = ok; D.head.appendChild(sc);
    }).then(function () { var M = W.LowiCellMedusa, a = M && M.art ? M.art(form) : null; if (a) return use(a[2], M.hueFor ? M.hueFor(sign) : 0); });
    return STK_P;
  }
  function placeStk() { if (!STK || STK.hidden) return; var w = STAGE.clientWidth; STK.style.left = (ST.stk.x * 100) + '%'; STK.style.top = (ST.stk.y * 100) + '%'; STK.style.width = Math.round(w * 0.3 * ST.stk.s) + 'px'; }
  function wireSticker() {
    var pts = {}, base = null;
    var rect = function () { return STAGE.getBoundingClientRect(); };
    STK.addEventListener('pointerdown', function (e) { if (RT.take || RT.review) return; pts[e.pointerId] = {x: e.clientX, y: e.clientY}; try { STK.setPointerCapture(e.pointerId); } catch (x) { } start(); e.preventDefault(); e.stopPropagation(); });
    STK.addEventListener('pointermove', function (e) { if (!pts[e.pointerId] || !base) return; pts[e.pointerId] = {x: e.clientX, y: e.clientY}; move(); });
    var up = function (e) { if (!pts[e.pointerId]) return; delete pts[e.pointerId]; if (Object.keys(pts).length) start(); else { base = null; DRAG = null; keep(); } };
    STK.addEventListener('pointerup', up); STK.addEventListener('pointercancel', up);
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function mid(l) { var x = 0, y = 0; l.forEach(function (p) { x += p.x; y += p.y; }); return {x: x / l.length, y: y / l.length}; }
    function dist(l) { return l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0; }
    function start() { var l = list(); base = {m: mid(l), d: dist(l), x: ST.stk.x, y: ST.stk.y, s: ST.stk.s}; DRAG = true; }
    function move() { var l = list(), r = rect(), m = mid(l); ST.stk.x = Math.max(0.05, Math.min(0.95, base.x + (m.x - base.m.x) / r.width)); ST.stk.y = Math.max(0.08, Math.min(0.92, base.y + (m.y - base.m.y) / r.height));
      if (l.length > 1 && base.d) ST.stk.s = Math.max(0.4, Math.min(2.6, base.s * dist(l) / base.d)); placeStk(); }
    /* a trackpad or mouse wheel resizes too */
    STK.addEventListener('wheel', function (e) { e.preventDefault(); ST.stk.s = Math.max(0.4, Math.min(2.6, ST.stk.s * (e.deltaY < 0 ? 1.06 : 0.94))); placeStk(); keep(); }, {passive: false});
    W.addEventListener('resize', placeStk);
  }

  /* ---------- the owner page (?owner): only the owner stays; anyone else goes to the camera ---------- */
  function ownerGuard() {
    var hint0 = false; try { hint0 = !!(W.localStorage.getItem('lowi.studio.own') && W.localStorage.getItem('lowi.auth')); } catch (e) { }
    var tries = 0;
    var away = function () { try { W.location.replace('./'); } catch (e) { } };
    if (!hint0) { try { if (!W.localStorage.getItem('lowi.auth')) return away(); } catch (e) { return away(); } }
    (function check() { if (S.owner && S.owner()) return; if (++tries > 24) return away(); setTimeout(check, 500); })();
  }

  API.mount = mount; API.state = function () { return {mode: ST.mode, text: ST.text, look: ST.look, color: ST.color, dual: dualOn(), stk: Object.assign({}, ST.stk), cam: !!RT.stream, rec: !!RT.rec, take: RT.take ? {st: RT.take.st, words: RT.take.words.length, cuts: RT.take.cuts.length, kept: kept(RT.take), dur: RT.take.dur} : null, review: RT.review ? RT.review.kind : '', edit: RT.edit}; };
  API.setText = function (s) { ST.text = String(s || ''); keep(); paint(); };
  API._draw = {hook: drawHook, over916: drawOver916, over169: drawOver169, ranges: ranges};
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
})(window, document);
