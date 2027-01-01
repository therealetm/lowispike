/* LOWiSPIKE Studio: AI pictures (30 Nov 2026), the first part of Emmanuel's "own Higgsfield":
   - "AI photo of me" (Spoken > ✨ AI photo): "generate the image of me sitting in the car, looking into the camera, always slightly
     different clothes": a new 9:16 photo of the person from their own photos (kept on this phone), in the place they choose. Use it as
     the Spoken photo or save it.
   - "Food video" (Profile > 🍳 Food video): "it cuts to a plate, and then you just see each food appearing almost like a still image,
     going picture to picture ... you see the sweet potato on it, then you see the cheddar on it ... and then it ends with the person
     taking a bite": the AI reads the meal photo (which parts, in which order), draws the plate filling up step by step and, if the
     person wants, them taking the first bite; the phone puts the pictures together into a short vertical video (no upload of it).
   The pictures come from supabase/functions/ai-media (Gemini image models). The owner uses it free; everyone else needs AI credits
   (public.ai_credits, bought with Stripe in "Buy credits").
   27 Dec 2026 (night): a member may also run pictures and videos on their OWN key (the page is studio/own-key.js; the key's store
   and the one place it leaves the phone are here, "your own key" below). */
(function () {
  'use strict';
  var S = window.STUDIO; if (!S || window.StudioAiMedia) return;
  var W = window, D = document, esc = S.esc, L = S.L, li = L === 'de' ? 1 : L === 'es' ? 2 : 0;
  var T = {
    meT: ['AI photo of me', 'KI-Foto von mir', 'Foto IA de mí'], faces: ['Your photos (the AI keeps your face)', 'Deine Fotos (die KI behält dein Gesicht)', 'Tus fotos (la IA mantiene tu cara)'],
    addFace: ['＋ Photo of me', '＋ Foto von mir', '＋ Foto mía'], where: ['Where?', 'Wo?', '¿Dónde?'], own: ['Or describe it (place, clothes, light)', 'Oder beschreib es (Ort, Kleidung, Licht)', 'O descríbelo (lugar, ropa, luz)'],
    make: ['Make my photo', 'Foto machen', 'Hacer mi foto'], making: ['Making… (about 10 s)', 'Mache… (etwa 10 s)', 'Creando… (unos 10 s)'], again: ['Again', 'Nochmal', 'Otra vez'],
    use: ['Use for Spoken', 'Für Gesprochen nutzen', 'Usar en Hablado'], save: ['Save', 'Speichern', 'Guardar'], close: ['Close', 'Schließen', 'Cerrar'],
    car: ['In my car', 'In meinem Auto', 'En mi coche'], desk: ['At my desk', 'Am Schreibtisch', 'En mi escritorio'], kitchen: ['In my kitchen', 'In meiner Küche', 'En mi cocina'], out: ['Outside, golden hour', 'Draußen, goldene Stunde', 'Fuera, hora dorada'], gym: ['At the gym', 'Im Gym', 'En el gimnasio'],
    needFace: ['Add at least one photo of yourself first.', 'Füg zuerst mindestens ein Foto von dir hinzu.', 'Primero añade al menos una foto tuya.'],
    foodT: ['Food video', 'Essens-Video', 'Vídeo de comida'], foodS: ['Your assistant makes this video and sends it back here. No credits.', 'Dein Assistent macht dieses Video und sendet es hierher zurück. Keine Credits.', 'Tu asistente crea este vídeo y lo devuelve aquí. Sin créditos.'],
    pickFood: ['Choose the meal photo', 'Essensfoto wählen', 'Elegir foto de la comida'], otherFood: ['Another photo', 'Anderes Foto', 'Otra foto'], reading: ['Looking at your meal…', 'Schaue mir dein Essen an…', 'Mirando tu comida…'],
    order: ['The plate fills up in this order (tap ✕ to leave one out):', 'Der Teller füllt sich in dieser Reihenfolge (✕ lässt eins weg):', 'El plato se llena en este orden (✕ quita uno):'],
    bite: ['End with me taking a bite', 'Am Ende beiße ich ab', 'Al final doy un bocado'], makeV: ['Make the video', 'Video machen', 'Hacer el vídeo'],
    step: ['Picture {a} of {b}…', 'Bild {a} von {b}…', 'Imagen {a} de {b}…'], cutting: ['Putting it together…', 'Setze es zusammen…', 'Montándolo…'], saveV: ['Save video', 'Video speichern', 'Guardar vídeo'],
    offAll: ['AI pictures are not switched on yet. Nothing was taken.', 'KI-Bilder sind noch nicht eingeschaltet. Es wurde nichts abgezogen.', 'Las imágenes con IA aún no están activadas. No se cobró nada.'],
    noCredits: ['You have no AI credits yet.', 'Du hast noch keine KI-Credits.', 'Aún no tienes créditos de IA.'], fail: ['The AI could not make it. Try again.', 'Die KI konnte es nicht machen. Nochmal versuchen.', 'La IA no pudo hacerlo. Inténtalo de nuevo.'],
    credits: ['AI credits: {n}', 'KI-Credits: {n}', 'Créditos IA: {n}'], free: ['AI: free for you (admin)', 'KI: für dich kostenlos (Admin)', 'IA: gratis para ti (admin)'],
    buy: ['Buy credits', 'Credits kaufen', 'Comprar créditos'], buyT: ['AI credits', 'KI-Credits', 'Créditos IA'], buySub: ['A picture costs 1 or 2 credits, an 8-second video from 20, depending on the model. You pay safely with Stripe (card, Apple Pay, Google Pay).', 'Ein Bild kostet 1 oder 2 Credits, ein 8-Sekunden-Video ab 20, je nach Modell. Du zahlst sicher mit Stripe (Karte, Apple Pay, Google Pay).', 'Una imagen cuesta 1 o 2 créditos, un vídeo de 8 segundos desde 20, según el modelo. Pagas seguro con Stripe.'],
    pack: ['{c} credits · {p}', '{c} Credits · {p}', '{c} créditos · {p}'], payOff: ['Payments are not switched on yet.', 'Bezahlen ist noch nicht eingeschaltet.', 'Los pagos aún no están activos.'], thanks: ['Thank you! Your credits are added.', 'Danke! Deine Credits sind da.', '¡Gracias! Tus créditos ya están.'],
    move: ['🎬 Make it move ({c})', '🎬 Bewegen lassen ({c})', '🎬 Darle movimiento ({c})'], talk: ['🗣 Make it talk ({c})', '🗣 Sprechen lassen ({c})', '🗣 Hacerlo hablar ({c})'], sayWhat: ['What should you say? (about 8 seconds)', 'Was sollst du sagen? (etwa 8 Sekunden)', '¿Qué debes decir? (unos 8 segundos)'],
    vWait: ['Making your video… about 1 to 2 minutes. You can keep this open.', 'Dein Video entsteht… etwa 1 bis 2 Minuten. Lass das offen.', 'Creando tu vídeo… 1 o 2 minutos. Déjalo abierto.'], vFail: ['The video could not be made. Your credits are back.', 'Das Video ging nicht. Deine Credits sind zurück.', 'No se pudo crear el vídeo. Tus créditos han vuelto.'],
    viaG: ['Read in the app by Gemini: a small, quick lookup, like a photo read in Scan.', 'In der App von Gemini gelesen: eine kleine, schnelle Abfrage, wie ein Foto in Scan.', 'Leído en la app por Gemini: una consulta pequeña y rápida, como una foto en Scan.'],
    queued: ['Sent to your assistant. It appears under Connect your AI > Ready when finished.', 'An deinen Assistenten gesendet. Fertig erscheint es unter Deine KI verbinden.', 'Enviado a tu asistente. Aparecerá en Conecta tu IA cuando esté listo.'], needConnect: ['Connect your AI first (Studio > Connect your AI), then tap Make again.', 'Verbinde zuerst deine KI (Studio > Deine KI verbinden), dann nochmal tippen.', 'Conecta primero tu IA y vuelve a tocar.'], signIn: ['Sign in to the app to use the AI.', 'Melde dich in der App an, um die KI zu nutzen.', 'Inicia sesión en la app para usar la IA.'], noRec: ['This phone cannot make videos here.', 'Dieses Handy kann hier keine Videos machen.', 'Este móvil no puede crear vídeos aquí.']
  };
  var t = function (k, v) { var s = (T[k] || [k])[li] || T[k][0]; if (v) for (var q in v) s = s.split('{' + q + '}').join(v[q]); return s; };

  /* ---------- the server ---------- */
  var SBURL = 'https://vnfwmifmsfecascwaody.supabase.co', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';   /* the app's public client key (studio/index.html), never a secret */
  function call(body, signal) {
    var sb = S.sb && S.sb(); if (!sb) return Promise.reject(new Error('sign_in'));
    var sent, prov; try { sent = withOwn(body); } catch (e) { return Promise.reject(e); }   /* the tap said "your key" and the key is not on this phone any more: nothing is sent */
    prov = sent.own && sent.action !== 'models' ? Object.keys(sent.own)[0] : '';
    return sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(SBURL + '/functions/v1/ai-media', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: PUBKEY}, body: JSON.stringify(sent), signal: signal}); })
      .then(function (r) { return r.json().then(function (j) { if (prov && j && (j.ok || j.error === 'own_key')) ownMark(prov, !j.ok); if (!r.ok || !j.ok) { var er = new Error(j && j.error || 'ai'); er.detail = String(j && j.detail || '').slice(0, 240); throw er; }   /* 27 Dec 2026 (evening): the owner's answers carry what Google said (studio/remix.js) */ return j; }); });
  }
  /* ---------- your own key (27 Dec 2026, night; DECISIONS.md "which model makes it, and your own key"; the page: studio/own-key.js) ----------
     A member's own key for a model provider lives on THIS PHONE ONLY, in localStorage 'lowi.studio.ownkey.v1':
       {fal: '...', google: '...', bad: ['fal']}      bad: the provider refused that key the last time it was used
     It is in no backup (account-sync-core.js syncs lowispike.* and a fixed list of lowi.* keys; this is neither), signing out takes
     it away with the rest of lowi.*, and it leaves the phone only inside the one request that needs it, to this app's own ai-media
     function and nowhere else: `own: {fal: '...'}` for a marketplace model, `own: {google: '...'}` for Google's. It is never put
     into an entry, an error or a log. A request says what it wants with body.own:
       true   it must run on the person's key (the tap said "your key"): no key here any more -> own_key, and nothing is sent
       false  it must not (the tap said credits): the key stays on the phone
       unset  the key is used when there is one (the older screens: AI photo of me, Food video) */
  var OWNKEY = 'lowi.studio.ownkey.v1';
  function core() { return W.StudioRemixCore || null; }
  function ownRaw() { var o = null; try { o = JSON.parse(localStorage.getItem(OWNKEY) || 'null'); } catch (e) { o = null; } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function ownBadList(o) { return (Array.isArray(o.bad) ? o.bad : []).filter(function (p) { return typeof p === 'string'; }); }
  function ownKeys() { var c = core(), o = ownRaw(), r = {}; if (c) c.OWN.forEach(function (p) { var k = c.ownKey(p, o[p]); if (k) r[p] = k; }); return r; }
  function ownWrite(keys, bad) {
    var o = {}, n = 0, p; for (p in keys) { o[p] = keys[p]; n++; } bad = bad.filter(function (x) { return !!keys[x]; }); if (bad.length) o.bad = bad;
    try { if (n) localStorage.setItem(OWNKEY, JSON.stringify(o)); else localStorage.removeItem(OWNKEY); } catch (e) { return false; }
    try { W.dispatchEvent(new Event('lowi:ownkey')); } catch (e) { }   /* the video screen asks again which models are on */
    return true;
  }
  /* keep a key ('' = not one, nothing changes) / take it off this phone / what the page says about it: 'on' | 'off' | 'bad' */
  function ownSet(p, v) { var c = core(), k = c ? c.ownKey(p, v) : '', keys = ownKeys(); if (!k) return false; keys[p] = k; return ownWrite(keys, ownBadList(ownRaw()).filter(function (x) { return x !== p; })); }
  function ownDrop(p) { var keys = ownKeys(); delete keys[p]; return ownWrite(keys, ownBadList(ownRaw())); }
  function ownState(p) { var k = ownKeys()[p]; return !k ? 'off' : ownBadList(ownRaw()).indexOf(p) >= 0 ? 'bad' : 'on'; }
  function ownTail(p) { var k = ownKeys()[p] || ''; return k ? k.slice(-4) : ''; }   /* its last four signs, so the person can tell which key it is */
  /* the provider answered about the key: refused (said on the key page until another key is saved) or taken */
  function ownMark(p, bad) { var o = ownRaw(), l = ownBadList(o), was = l.indexOf(p) >= 0; if (was === bad || !ownKeys()[p]) return; ownWrite(ownKeys(), bad ? l.concat(p) : l.filter(function (x) { return x !== p; })); }
  /* the provider a request goes to: a picture or video goes where its model is made (none named: Google's), a job where it was started */
  function provOf(b) {
    var c = core(), a = b.action, m; if (!c) return '';
    if (a === 'image' || a === 'video') { m = c.modelOf(a === 'image' && b.kind !== 'scene' ? '' : b.model); return m ? m.provider : ''; }
    return a === 'video_status' ? (/^fal\//.test(String(b.op || '')) ? 'fal' : 'google') : '';
  }
  function withOwn(body) {
    var want = body ? body.own : undefined, o = {}, k, keys, p; for (k in body) if (k !== 'own') o[k] = body[k];
    if (want === false) return o;
    keys = ownKeys();
    if (o.action === 'models') { if (keys.fal || keys.google) o.own = keys; return o; }
    p = provOf(o); if (!p) return o;
    if (!keys[p]) { if (want === true) throw new Error('own_key'); return o; }
    o.own = {}; o.own[p] = keys[p]; return o;
  }
  /* what "Make it move" / "Make it talk" take here: 20, or nothing of the person's credits with their own Google key */
  function vCost() { var c = core(); return ownKeys().google && c ? c.t('mOwn', L) : '20'; }
  function why(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && window.StudioMember) return StudioMember.sheet('ai');   /* 3 Dec 2026: the full sheet, not a toast */ if (m === 'credits') { S.toast(t('noCredits')); return buyDlg(); }
    /* 27 Dec 2026 (night): the person's own key was refused, or their account at the provider is empty: said in plain words, and
       for a refused key the page where it is kept opens */
    if ((m === 'own_key' || m === 'own_money') && core()) { S.toast(core().t(m === 'own_key' ? 'fOwnKey' : 'fOwnMoney', L)); if (m === 'own_key' && W.StudioOwnKey) W.StudioOwnKey.open(); return; }
    /* 27 Dec 2026 (evening): Google refusing the app's key (no billing, no model, no key) is the owner's to switch on; everyone else
       reads that it is not on yet and that nothing was taken (the server gave the credit back), not a word about keys */
    /* 30 Dec 2026: the app has no maker of its own (DECISIONS.md "the Creator Studio has no AI of its own"): one sentence for everybody */
    S.toast(/^(not_configured|no_quota|no_model)$/.test(m) ? t('offAll') : m === 'sign_in' ? t('signIn') : t('fail')); }
  /* ---------- credits (Stripe) ---------- */
  var CR = null;   /* {owner, credits} */
  function credits() { return call({action: 'credits'}).then(function (j) { CR = j; if (ME) paintMe(); if (FD) paintFood(); return j; }, function () { return null; }); }
  function crLine() { return CR ? '<p class="note am-cr">' + esc(CR.owner ? t('free') : t('credits', {n: CR.credits})) + (CR.owner ? '' : ' <button class="pill" data-am="buy">' + esc(t('buy')) + '</button>') + '</p>' : ''; }
  var PK = [['s', 50, '4,99 €'], ['m', 120, '9,99 €'], ['l', 260, '19,99 €']];
  function buyDlg() { S.dlg('<h2>' + esc(t('buyT')) + '</h2><p class="note">' + esc(t('buySub')) + '</p><div class="am-packs">' + PK.map(function (k) { return '<button class="btn" data-am="pack" data-k="' + k[0] + '">' + esc(t('pack', {c: k[1], p: k[2]})) + '</button>'; }).join('') + '</div><div class="btns"><button class="btn" data-am="close">' + esc(t('close')) + '</button></div>'); }
  function buy(k, btn) {
    var sb = S.sb && S.sb(); if (!sb) return window.StudioMember ? StudioMember.sheet('ai') : S.toast(t('signIn')); btn.disabled = true;
    sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(SBURL + '/functions/v1/credits-buy', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: PUBKEY}, body: JSON.stringify({pack: k})}); })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.url) location.href = j.url; else { btn.disabled = false; S.toast(j && j.error === 'not_configured' ? t('payOff') : t('fail')); } })
      .catch(function (e) { btn.disabled = false; why(e); });
  }
  if (/^#credits-ok/.test(location.hash)) { setTimeout(function () { S.toast(t('thanks')); try { history.replaceState(null, '', location.pathname); } catch (e) { } }, 1200); }
  /* ---------- AI video: start, then ask every 6 s (at most 8 minutes) ---------- */
  function video(body, onDone) {
    return call(Object.assign({action: 'video'}, body)).then(function (j) {
      var op = j.op, n = 0;
      return new Promise(function (ok, no) { (function poll() { n++; if (n > 80) return no(new Error('ai'));
        call({action: 'video_status', op: op}).then(function (s) { if (!s.done) return setTimeout(poll, 6000); if (s.failed) { S.toast(t('vFail')); return no(new Error('failed')); }
          toBlob('data:video/mp4;base64,' + s.video).then(ok); }, function () { setTimeout(poll, 8000); }); })(); });
    }).then(function (blob) { credits(); onDone(blob); return blob; });
  }
  /* any picture -> JPEG base64, at most 1024 px on its long side */
  function b64(src, max) {
    max = max || 1024;
    return new Promise(function (ok, no) {
      var im = new Image(); im.onload = function () { var s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.86).split(',')[1]); if (typeof src !== 'string') URL.revokeObjectURL(im.src); };
      im.onerror = no; im.src = typeof src === 'string' ? src : URL.createObjectURL(src);
    });
  }
  var asUrl = function (b, m) { return 'data:' + (m || 'image/jpeg') + ';base64,' + b; };
  function toBlob(dataUrl) { return fetch(dataUrl).then(function (r) { return r.blob(); }); }
  /* 27 Dec 2026 (Emmanuel: "I uploaded a selfie, it didn't work. I took a selfie, it didn't work."): the file field is in the page while
     the phone's camera or library is open. A field that is in no page can lose its answer on an iPhone, so nothing came back. */
  function pick(accept, capture) { return new Promise(function (ok) { var f = D.createElement('input'); f.type = 'file'; f.accept = accept || 'image/*'; if (capture) f.setAttribute('capture', capture);
    f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0';
    var done = function () { var fl = f.files && f.files[0] || null; if (f.parentNode) f.parentNode.removeChild(f); ok(fl); };
    f.onchange = done; f.addEventListener('cancel', done); (D.body || D.documentElement).appendChild(f); f.click(); }); }

  /* ---------- your face photos, on this phone only ---------- */
  var FK = 'lowi.ai.faces';
  /* 27 Dec 2026 (same message): a photo is never lost because the phone's small store is full. The photos are held here (FMEM) and
     kept in the phone's big store (IndexedDB lowi-ai / kv / faces); the small store (localStorage) gets a copy when it has room and
     is emptied of an old one when it has not. Still on this phone only. onFaces: told when the kept photos arrive after a start. */
  var FMEM = null, FLIS = [];
  function fdb(mode, fn) {
    return new Promise(function (ok) { try { var r = indexedDB.open('lowi-ai', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { var d = r.result; try { var tx = d.transaction('kv', mode), q = fn(tx.objectStore('kv')); tx.oncomplete = function () { d.close(); ok(q && q.result); }; tx.onerror = tx.onabort = function () { d.close(); ok(null); }; } catch (e) { ok(null); } };
      r.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
  }
  function faces() { if (!FMEM) { try { FMEM = JSON.parse(localStorage.getItem(FK) || '[]').slice(0, 3); } catch (e) { FMEM = []; } if (!Array.isArray(FMEM)) FMEM = []; } return FMEM.slice(); }
  function setFaces(a) {
    FMEM = a.slice(0, 3); fdb('readwrite', function (s) { return s.put(FMEM, 'faces'); });
    try { localStorage.setItem(FK, JSON.stringify(FMEM)); } catch (e) { try { localStorage.removeItem(FK); } catch (e2) { } }
  }
  faces(); fdb('readonly', function (s) { return s.get('faces'); }).then(function (v) {
    if (!Array.isArray(v) || !v.length || FMEM.length) return; FMEM = v.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 3);
    FLIS.forEach(function (f) { try { f(); } catch (e) { } }); });

  /* ---------- AI photo of me ---------- */
  var ME = null;
  function openMe(o) {
    ME = {o: o || {}, place: 'car', own: '', img: '', busy: false, vid: null, vbusy: false}; paintMe(); credits();
  }
  function paintMe() {
    var fs = faces(), places = ['car', 'desk', 'kitchen', 'out', 'gym'];
    S.dlg('<h2>' + esc(t('meT')) + '</h2>' + crLine() + '<label>' + esc(t('faces')) + '</label><div class="am-faces">' + fs.map(function (f, i) { return '<button class="am-face" data-am="fdel" data-i="' + i + '" style="background-image:url(&quot;' + asUrl(f) + '&quot;)" aria-label="✕"><b>✕</b></button>'; }).join('') +
      (fs.length < 3 ? '<button class="am-face am-add" data-am="fadd">' + esc(t('addFace')) + '</button>' : '') + '</div>' +
      '<label>' + esc(t('where')) + '</label><div class="f-pls">' + places.map(function (p) { return '<button type="button" class="pl-chip" data-am="place" data-p="' + p + '" aria-pressed="' + (ME.place === p && !ME.own) + '">' + esc(t(p)) + '</button>'; }).join('') + '</div>' +
      '<input id="amOwn" placeholder="' + esc(t('own')) + '" value="' + esc(ME.own) + '">' +
      (ME.vid ? '<video class="am-out" src="' + ME.vid.url + '" playsinline controls autoplay loop></video><div class="btns"><button class="btn pri" data-am="vsave2">' + esc(t('saveV')) + '</button></div>' : '') +
      (ME.vbusy ? '<p class="note">' + esc(t('vWait')) + '</p>' : '') +
      (ME.img ? '<img class="am-out" alt="" src="' + ME.img + '"><div class="btns">' + (ME.o.onUse ? '<button class="btn pri" data-am="use">' + esc(t('use')) + '</button>' : '') + '<button class="btn" data-am="msave">' + esc(t('save')) + '</button><button class="btn" data-am="mmake">' + esc(t('again')) + '</button></div>' +
        (ME.vbusy ? '' : '<div class="btns"><button class="btn" data-am="vmove">' + esc(t('move', {c: vCost()})) + '</button><button class="btn" data-am="vtalk">' + esc(t('talk', {c: vCost()})) + '</button></div><input id="amSay" placeholder="' + esc(t('sayWhat')) + '" value="' + esc(ME.o.lines || '') + '">') :
        '<div class="btns"><button class="btn" data-am="close">' + esc(t('close')) + '</button><button class="btn pri" data-am="mmake"' + (ME.busy ? ' disabled' : '') + '>' + esc(ME.busy ? t('making') : t('make')) + '</button></div>'));
  }
  var PLACES = {car: 'sitting in the driver\'s seat of their parked car, daylight through the windows', desk: 'sitting at their desk in a calm home office', kitchen: 'standing in a bright home kitchen', out: 'outside on a quiet street at golden hour', gym: 'in a gym between sets'};
  function makeMe(btn) {
    var fs = faces(); if (!fs.length) return S.toast(t('needFace'));
    var own = String((D.getElementById('amOwn') || {}).value || '').trim(); ME.own = own; ME.busy = true; ME.img = ''; paintMe();
    call({action: 'image', kind: 'me', refs: fs, place: own || PLACES[ME.place]}).then(function (j) { ME.img = asUrl(j.image, j.mime); }).catch(why).then(function () { if (ME) { ME.busy = false; paintMe(); } });
  }

  /* ---------- food video ---------- */
  var FD = null;
  /* o (28 Dec 2026, from the stats popup in the chat): {photo: Blob, title, steps} is already in it, so "Make the video" is the next
     tap. Someone who may not use the tool sees the Studio's own page about that first, as with a tap on the tool itself. */
  /* 29 Dec 2026 (one tap; DECISIONS.md "Food video: one tap, made on the phone"): "Make the video" films it here and now from the
     person's own photo (studio/food-video.js; the words and rules: studio/food-video-core.js). No link, no credits, no key, no
     second app. The road through the person's own assistant stays as one quiet line under the button. */
  function FC() { return W.StudioFoodCore; }
  function ft(k, v) { var c = W.StudioConnectCore; v = v || {}; if (v.n == null) v.n = c && c.HELPER ? c.HELPER.name : ''; return FC().t(k, L, v); }   /* {n}: the assistant's one name (connect-core HELPER) */
  function freeUrls(fd) { if (fd.urls) { [fd.urls.video].concat(fd.urls.stills).forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { } }); fd.urls = null; } }
  function urlsOf(fd) { if (!fd.urls && fd.out) fd.urls = {video: URL.createObjectURL(fd.out.video), stills: (fd.out.stills || []).map(function (b) { return URL.createObjectURL(b); })}; return fd.urls; }
  function loadMade() {
    var FV = W.StudioFoodVideo, fd = FD; if (!FV || !fd) return;
    FV.list().then(function (a) {
      if (FD !== fd) return;
      fd.stopped = a.some(function (j) { return j.err === 'stopped'; }) && !(fd.job && !fd.job.err);
      a.forEach(function (j) { if (j.err) FV.drop(j.id); });   /* said once, then gone: a half-made video holds nothing worth keeping */
      fd.made = a.filter(function (j) { return j.stage === 'ready' && !j.err; }); paintFood();
    });
  }
  /* is somebody signed in? (the meal reader and the voice need it; the video itself does not) */
  function signed() { var sb = S.sb && S.sb(); if (!sb) return Promise.resolve(false); return sb.auth.getSession().then(function (r) { return !!(r && r.data && r.data.session); }, function () { return false; }); }
  /* the app signs every new person in as a guest when it opens (index.html boot); the Studio opened on its own does the same here,
     at the moment a meal photo is chosen, so the meal reader and the voice work with nothing to set up. Test browsers are marked. */
  function ensure() {
    var sb = S.sb && S.sb(), got = sb ? Promise.resolve(sb) : S.sbMake ? S.sbMake() : Promise.resolve(null);
    return got.then(function (c) { sb = c; if (!sb) return null; return sb.auth.getSession(); }).then(function (r) {
      if (!sb) return false; if (r && r.data && r.data.session) return true; if (!sb.auth.signInAnonymously) return false;
      var o; try { o = navigator.webdriver === true ? {options: {data: {lowi_test: true}}} : undefined; } catch (e) { }
      return sb.auth.signInAnonymously(o).then(function (x) { return !!(x && x.data && x.data.session); });
    }).catch(function () { return false; });
  }
  function door() { try { var P = W.parent; if (P !== W && P.LowiOneDoor && P.LowiOneDoor.open) return P.LowiOneDoor.open({why: 'studio'}); } catch (e) { } if (W.StudioMember && W.StudioMember.doorSheet) W.StudioMember.doorSheet('view'); }
  function openFood(o) {
    /* 29 Dec 2026: no members' door in front of it any more: the food video is made on the phone and is for everyone */
    var el = D.getElementById('amFood'); if (!el) { el = D.createElement('section'); el.id = 'amFood'; el.className = 'view'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el); }
    FD = {el: el, food: '', title: '', steps: [], spots: null, busy: '', job: null, out: null, urls: null, made: [], stopped: false};
    el.classList.add('on'); SHOW = 6; paintFood(); loadMade(); loadJobs(); loadMeals(); var fd = FD;
    signed().then(function (ok) { if (FD === fd && !ok) { fd.guest = true; paintFood(); } });
    /* 30 Dec 2026 (cook-film.js in the app): a dish from anywhere, o = {photo: Blob} or {src: its address}, title, steps, back: true when this
       page lies over the dish's own page (its Back then closes the Studio and the dish is there again). It takes the same way as one of
       your own meals: with its foods known nothing is read, without them the photo is read */
    if (o && (o.photo || o.src)) { fd.back = !!o.back; bring(o); }
    /* 1 Jan 2027: a recipe without a picture: its name and its foods are enough, the assistant makes the pictures of it */
    else if (o && o.title && (o.steps || []).length) { fd.back = !!o.back; fd.bare = true; fd.title = String(o.title).slice(0, 80); fd.steps = o.steps.slice(0, 6).map(String); paintFood(); }
  }
  function free() { var m = W.StudioMember; return !!(m && m.ok && m.ok() === false); }   /* known to be no member of the Creator Studio */
  /* what is on the plate, written by hand: while the photo is being read, when it could not be read, and for everyone without the Creator Studio */
  function plateBox() {
    return '<section class="am-parts bx-t bx-k-green"><label class="am-pq" for="amPlate">' + esc(ft(FD.busy === 'plan' ? 'plateOr' : 'plateQ')) + '</label><input id="amPlate" class="am-pin" type="text" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="' + esc(ft('plateP')) + '" value="' + esc(FD.plate || '') + '"></section>';
  }
  function typed(v) {
    var fd = FD; if (!fd) return; fd.plate = v; if (fd.ac) { fd.ac.abort(); fd.ac = null; }
    var l = v.split(/[,;\n]+/).map(function (x) { return x.replace(/\s+/g, ' ').trim().slice(0, 40); }).filter(Boolean).slice(0, 6);
    fd.title = ''; fd.steps = l.length ? l : [[ 'My meal', 'Mein Essen', 'Mi comida' ][li]]; fd.read = l.length > 0; fd.spots = null; fd.box = null;
  }
  function jobCard(j) {
    var C = FC(); return '<div class="am-job" role="status"><b>' + esc(ft(j.stage)) + '</b><div class="am-bar"><i style="width:' + Math.round(C.progress(j) * 100) + '%"></i></div><small>' + esc(ft('keep')) + '</small>' + (j.stage === 'voice' && !free() ? '<button type="button" class="btn" data-am="vhush">' + esc(ft('noVoiceGo')) + '</button>' : '') + '</div>';
  }
  function paintBar() { var i = FD && FD.el.querySelector('.am-bar i'); if (i && FD.job) i.style.width = Math.round(FC().progress(FD.job) * 100) + '%'; }
  /* 30 Dec 2026 (the bento box; Emmanuel, with a screenshot of this page: "apply this bento box style also inside here"): the meal photo,
     what is on the plate and every video are compartments with their own colour. The words and the order of the page stayed. */
  var SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    DISH = SV + '<path d="M3 12h18a9 9 0 0 1-6 7.5V21H9v-1.5A9 9 0 0 1 3 12z"/><path d="M8 8c0-2 1.5-2 1.5-4M12.5 8c0-2 1.5-2 1.5-4"/></svg>', FILM = SV + '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/></svg>',
    CAM = SV + '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.4" r="3.4"/></svg>',
    WAIT = SV + '<path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 5.5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 5.5-8 8.5s8 3.5 8 8.5"/></svg>';
  function row(am, id, title, sub, on, k) { return '<button type="button" class="am-row bx-t bx-low bx-k-' + k + '" ' + am + ' data-id="' + esc(id) + '"><i class="bx-i" aria-hidden="true">' + (on ? FILM : WAIT) + '</i><span><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><em aria-hidden="true">›</em></button>'; }
  function paintFood() {
    if (!FD) return; var el = FD.el, j = FD.job, busy = !!(j && !j.err && j.stage !== 'ready'), ready = !!(j && j.stage === 'ready' && FD.out), h = '';
    h += '<div class="vtop"><button class="ib" data-am="fclose" aria-label="' + esc(t('close')) + '">‹</button><span class="cnt">' + esc(t('foodT')) + '</span><span style="width:46px"></span></div><div class="vbody am-food">';
    if (ready) {
      var u = urlsOf(FD), name = function (i) { return (i + 1) + ' / ' + u.stills.length; };
      h += '<p class="am-ok" role="status">' + esc(ft('ready')) + '</p>' +
        '<video class="am-vid" src="' + u.video + '"' + (u.stills.length ? ' poster="' + u.stills[u.stills.length - 2 < 0 ? 0 : u.stills.length - 2] + '"' : '') + ' playsinline controls loop></video>' +
        '<p class="note am-who">' + esc(ft('who') + (j.read !== false ? ' ' + ft('whoWords') : '') + (j.voiced ? ' ' + ft('whoVoice') : '')) + '</p>' +
        (j.voiced ? '' : '<p class="note">' + esc(ft(j.signIn ? 'noVoiceIn' : 'noVoice')) + '</p>') + (j.kept === false ? '<p class="am-err">' + esc(ft('eSpace')) + '</p>' : '') +
        '<button class="btn pri" data-am="vsave">' + esc(ft('save')) + '</button><button class="btn" data-am="vpost">' + esc(ft('post')) + '</button>' +
        (u.stills.length ? '<p class="note">' + esc(ft('pics')) + '</p><div class="am-strip">' + u.stills.map(function (s, i) { return '<button type="button" class="am-pic" data-am="vpic" data-i="' + i + '" aria-label="' + esc(name(i)) + '"><img alt="" src="' + s + '"></button>'; }).join('') + '</div>' : '') +
        (FD.out.sheet ? '<button class="btn" data-am="vsheet">' + esc(ft('sheet')) + '</button>' : '') +
        (FD.out.text ? '<label>' + esc(ft('said')) + '</label><p class="note">' + esc(FD.out.text) + '</p>' : '') +
        '<div class="am-two"><button class="btn" data-am="vagain">' + esc(ft('again')) + '</button><button class="btn" data-am="vdel">' + esc(ft('del')) + '</button></div>';
    } else if (FD.bring && !FD.food) {
      h += '<div class="am-plate bx-t bx-top bx-k-amber">' + (FD.wait ? '<img class="am-src" alt="" src="' + esc(FD.wait) + '">' : '') + '</div><p class="note" role="status">' + esc(ft('taking')) + '</p>';
    } else {
      h += (FD.food ? '<div class="am-plate bx-t bx-top bx-k-amber">' + '<img class="am-src" alt="" src="' + (FD.cut || asUrl(FD.food)) + '">' + (busy ? '' : '<button class="btn" data-am="ffood">' + esc(MEALS && MEALS.length ? ft('otherM') : t('otherFood')) + '</button>') + '</div>'
          : busy || FD.bare ? '' : MEALS && MEALS.length ? mealsBox() : '<button type="button" class="am-pickf bx-t bx-top bx-high bx-k-amber" data-am="ffood"><i class="bx-i" aria-hidden="true">' + DISH + '</i><b>' + esc(t('pickFood')) + '</b><small>' + esc(ft('sub')) + '</small></button>') +
        (FD.busy === 'plan' ? '<p class="note" role="status">' + esc(t('reading')) + '</p>' : '') +
        (FD.food && !busy && (FD.busy === 'plan' || FD.hand) ? (FD.unread && FD.busy !== 'plan' ? '<p class="note">' + esc(ft('unread')) + '</p>' : '') + plateBox() : FD.steps.length && !busy ? '<section class="am-parts bx-t bx-k-green"><h2>' + esc(FD.title) + '</h2><p class="note">' + esc(ft('order')) + '</p><div class="f-pls">' + FD.steps.map(function (s, i) { return '<button type="button" class="pl-chip" data-am="sdel" data-i="' + i + '" aria-pressed="true">' + (i + 1) + '. ' + esc(s) + '\u00a0✕</button>'; }).join('') + '</div>' + (FD.via === 'gemini' ? '<p class="note">' + esc(t('viaG')) + '</p>' : '') + '</section>' : '') +
        (busy ? jobCard(j) : '') +
        (j && j.err ? '<p class="am-err" role="alert">' + esc(FC().why(j.err, L)) + '</p>' : FD.stopped ? '<p class="am-err" role="alert">' + esc(ft('eStopped')) + '</p>' : '') +
        /* 29 Dec 2026, later (Emmanuel: the on-phone video "is like a storyboard", the real one is made by the person's own assistant):
           the first button hands the plate to the assistant in two taps (studio/handoff.js), the storyboard is the second button */
        ((FD.food || FD.bare) && FD.steps.length && !busy && FD.busy !== 'plan' ? (HO() ? '<button class="btn pri" data-am="vmuse"' + (FD.asking ? ' disabled' : '') + '>' + esc(ft('withHelper', {n: HO().name()})) + '</button><p class="note am-who">' + esc(ft('withHelperS', {n: HO().name()})) + '</p>' + (W.StudioPlan ? W.StudioPlan.lineHTML(W.StudioPlan.get().more ? W.StudioConnectCore.PLAN.food : W.StudioConnectCore.PLAN.sec) : '') + (W.StudioMe ? W.StudioMe.card() : '') : '') +
          (FD.bare ? '' : '<button class="btn' + (HO() ? '' : ' pri') + '" data-am="vmake">' + esc(ft(HO() ? 'board' : 'boardOnly')) + '</button><p class="note am-who">' + esc(ft('cost', {more: free() ? '' : ft('costMore')})) + '</p>') : '') +
        /* 30 Dec 2026: the button that makes the video comes first, what the Creator Studio adds stands under it */
        (free() && (FD.food || FD.bare) && !busy ? '<p class="note">' + esc(ft('guest')) + '</p><button class="btn" data-am="vin">' + esc(ft('signIn')) + '</button>' : '');
    }
    /* what the assistant has or sent back: one row each, the same page as the hand-off */
    var asked = (FD.jobs || []).filter(function (x) { return x.kind === 'food_video' && x.state !== 'posted'; });
    if (asked.length && !busy && HO()) h += '<div class="bx-h"><h2>' + esc(ft('fromHelper', {n: HO().name()})) + '</h2></div><div class="am-made">' + asked.map(function (x) {
      var m = Math.max(0, Math.round((Date.now() - new Date(W.StudioConnectCore ? W.StudioConnectCore.bornOf(x) : x.created_at).getTime()) / 60000));
      var on = x.state === 'ready' || x.state === 'preview_ready' || x.state === 'official_ready';
      return row('data-am="vjob"', x.id, x.title || t('foodT'), HO().line(x) || (x.state === 'ready' ? ft('jobReady') : ft('jobWait', {m: m})), on, on ? 'teal' : 'violet'); }).join('') + '</div>';
    var others = (FD.made || []).filter(function (x) { return !(ready && j && x.id === j.id); });
    if (others.length && !busy) h += '<div class="bx-h"><h2>' + esc(ft('made')) + '</h2></div><div class="am-made">' + others.map(function (x) { return row('data-am="vopen"', x.id, x.title || t('foodT'), x.secs ? Math.round(x.secs) + ' s' : '', true, 'amber'); }).join('') + '</div>';
    el.innerHTML = h + '</div>';
  }
  /* 30 Dec 2026: the meals the person already posted, as pictures to tap (three in a row, six first). A tap takes the photo, its name and what
     the photo check saw on the plate, so the next thing on the screen is the button that makes the video. */
  var MEALS = null, SHOW = 6;
  function loadMeals() {
    var fd = FD, C = FC(), sb = S.sb && S.sb(); if (!sb || !C || !C.meals) return;
    sb.auth.getSession().then(function (r) { var u = r && r.data && r.data.session && r.data.session.user; if (!u) return null;
      return sb.from('messages').select('id,user_id,body,meal,created_at').eq('room', 'all').eq('user_id', u.id).like('body', '\u{1F37D} %').order('created_at', {ascending: false}).limit(60); })
      .then(function (r) { if (!r || r.error) return; MEALS = C.meals(r.data, L, W.LowiFoodNames); if (FD === fd && !fd.food && !fd.out) paintFood(); }).catch(function () { });
  }
  function mealsBox() {
    var l = MEALS || [], up = '<button type="button" class="am-up" data-am="ffood"><i class="bx-i" aria-hidden="true">' + CAM + '</i><span><b>' + esc(ft('upT')) + '</b><small>' + esc(ft('upS')) + '</small></span></button>';
    return '<section class="am-meals bx-t bx-top bx-k-amber"><h2>' + esc(ft('pickQ')) + '</h2>' + up + '<div class="am-grid">' + l.slice(0, SHOW).map(function (m, i) {
      return '<button type="button" class="am-meal" data-am="fmeal" data-i="' + i + '" aria-label="' + esc(ft('mealA', {d: m.name})) + '"' + (FD.taking ? ' disabled' : '') + '><span class="am-mp' + (FD.taking === m.src ? ' is-on' : '') + '"><img alt="" loading="lazy" decoding="async" src="' + esc(m.src) + '"></span><b>' + esc(m.name) + '</b></button>'; }).join('') + '</div>' +
      (l.length > SHOW ? '<button type="button" class="btn" data-am="fmore">' + esc(ft('moreM')) + '</button>' : '') + '</section>';
  }
  function takeMeal(i) {
    var fd = FD, m = (MEALS || [])[i]; if (!fd || !m || fd.taking) return; fd.taking = m.src; paintFood();
    fetch(m.src).then(function (r) { if (!r.ok) throw new Error('photo'); return r.blob(); }).then(function (bl) { if (FD !== fd) return; fd.taking = ''; return takeFood(bl, m); })
      .catch(function () { if (FD !== fd) return; fd.taking = ''; paintFood(); S.toast(ft('mealNo'), {kind: 'err'}); });
  }
  function bring(o) {
    var fd = FD, m = {name: String(o.title || '').slice(0, 80), steps: (o.steps || []).slice(0, 6).map(String)}; fd.wait = o.photo ? '' : String(o.src || ''); fd.bring = true; paintFood();
    (o.photo ? Promise.resolve(o.photo) : fetch(o.src).then(function (r) { if (!r.ok) throw new Error('photo'); return r.blob(); })).then(function (bl) { if (FD !== fd) return; return takeFood(bl, m).then(function () { fd.bring = false; fd.wait = ''; if (FD === fd) paintFood(); }); })
      .catch(function () { if (FD !== fd) return; fd.bring = false; fd.wait = ''; paintFood(); S.toast(ft('mealNo'), {kind: 'err'}); });
  }
  function chooser() { var fd = FD; if (fd.ac) { fd.ac.abort(); fd.ac = null; } freeUrls(fd); fd.bare = false; fd.food = ''; fd.big = ''; fd.cut = ''; fd.title = ''; fd.steps = []; fd.spots = null; fd.box = null; fd.job = null; fd.out = null; fd.busy = ''; fd.plate = ''; fd.hand = false; fd.unread = false; fd.stopped = false; paintFood(); fd.el.querySelector('.vbody').scrollTop = 0; }
  function pickFood() { pick().then(function (f) { if (f) return takeFood(f); }); }
  /* m: a posted meal. With its foods known there is nothing left to read; with only its name, the name stands in the field */
  function takeFood(f, m) {
    if (m && m.steps.length) return b64(f, 1024).then(function (d) { if (!FD) return; freeUrls(FD); FD.food = d; FD.big = ''; FD.cut = ''; FD.title = m.name; FD.steps = m.steps.slice(); FD.spots = null; FD.box = null; FD.out = null; FD.job = null; FD.stopped = false; FD.plate = ''; FD.hand = false; FD.unread = false; FD.read = true; FD.busy = ''; paintFood(); FD.el.querySelector('.vbody').scrollTop = 0;
      return b64(f, 2048).then(function (g) { if (FD && FD.food === d) FD.big = g; }).catch(function () { }); });
    return b64(f, 1024).then(function (d) { freeUrls(FD); FD.food = d; FD.big = ''; FD.cut = ''; FD.steps = []; FD.spots = null; FD.box = null; FD.out = null; FD.job = null; FD.stopped = false; FD.plate = m ? m.name : ''; FD.hand = false; FD.unread = false; FD.busy = free() ? '' : 'plan'; FD.ac = W.AbortController ? new AbortController() : null; paintFood();
      b64(f, 2048).then(function (g) { if (FD && FD.food === d) FD.big = g; }).catch(function () { });   /* a sharper copy for the film: the food is cut out of the photo and shown large */
      return ensure().then(function (ok) { if (FD) FD.guest = !ok; if (free()) throw new Error('members_only'); return call({action: 'plan', room: 'studio', food: d, spots: true, lang: L}, FD.ac ? FD.ac.signal : undefined); }).then(function (j) { FD.ac = null; FD.hand = false; FD.unread = false; FD.read = true; FD.via = j.via || ''; FD.title = j.title || ''; FD.steps = (j.steps || []).slice(0, 6); FD.spots = Array.isArray(j.spots) ? j.spots : null; FD.box = j.box && typeof j.box === 'object' ? j.box : null; if (!FD.steps.length) throw new Error('empty'); }).catch(function () { if (!FD || FD.food !== d) return; FD.ac = null; FD.unread = !free(); FD.hand = true; if (!FD.plate) typed(''); else if (m && FD.plate === m.name) { typed(m.name); FD.title = m.name; } }); }).then(cutFood).then(function () { if (!FD) return; FD.busy = ''; var f = D.activeElement, on = f && f.id === 'amPlate', at = on ? f.selectionStart : 0; paintFood(); if (on && (f = D.getElementById('amPlate'))) { f.focus({preventScroll: true}); try { f.setSelectionRange(at, at); } catch (e) { } } });
  }
  /* the picture shown before the tap is the cut that will be filmed (the food, without a screenshot's bars), so nothing surprises in the video */
  function cutFood() {
    var fd = FD, C = FC(); if (!fd || !fd.food || !C) return Promise.resolve();
    if (!fd.box) { fd.cut = ''; return Promise.resolve(); }
    return new Promise(function (ok) {
      var im = new Image(); im.onerror = function () { ok(); };
      im.onload = function () {
        try { var cr = C.crop(im.naturalWidth, im.naturalHeight, fd.box, C.spots(fd.spots, fd.steps.length)), c = D.createElement('canvas'); c.width = cr.sw; c.height = cr.sh; c.getContext('2d').drawImage(im, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, cr.sw, cr.sh);
          fd.cut = cr.sw === im.naturalWidth && cr.sh === im.naturalHeight ? '' : c.toDataURL('image/jpeg', 0.86); } catch (e) { fd.cut = ''; }
        ok();
      };
      im.src = asUrl(fd.food);
    });
  }
  function makeFood() {
    var FV = W.StudioFoodVideo, fd = FD; if (!FV || !fd || !fd.food || !fd.steps.length) return;
    freeUrls(fd); fd.out = null; fd.stopped = false; fd.job = {stage: 'words', pct: 0, err: ''}; paintFood();
    FV.make({food: fd.big || fd.food, title: fd.title, steps: fd.steps, spots: fd.spots, box: fd.box, read: fd.read !== false, lang: L}, function (j) { var was = fd.job ? fd.job.stage + '|' + fd.job.err : ''; fd.job = j; if (FD !== fd) return; if (was !== j.stage + '|' + j.err) paintFood(); else paintBar(); })
      .then(function (r) { fd.job = r.job; fd.out = r.out; if (FD !== fd) return; paintFood(); loadMade(); var v = fd.el.querySelector('video'); if (v) { try { var p = v.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } } });
  }
  function openMade(id) {
    var FV = W.StudioFoodVideo, fd = FD, meta = (fd.made || []).filter(function (x) { return x.id === id; })[0]; if (!FV || !meta) return;
    FV.files(id).then(function (out) { if (FD !== fd || !out || !out.video) return; freeUrls(fd); fd.job = meta; fd.out = out; paintFood(); fd.el.scrollTop = 0; fd.el.querySelector('.vbody').scrollTop = 0; });
  }
  /* 29 Dec 2026, later: the plate goes to the person's own assistant. The job (title, parts, the photo itself) is made at the tap
     and the hand-off page takes over: copy, open, and the finished video comes back to that page and to the rows below. */
  function HO() { return W.StudioHandoff && W.StudioConnect && W.StudioConnect.jobSend ? W.StudioHandoff : null; }
  function loadJobs() { var CN = W.StudioConnect, fd = FD; if (!CN || !CN.jobList || !fd) return; CN.jobList().then(function (r) { if (FD !== fd || !r.ok) return; fd.jobs = r.jobs; paintFood(); }); }
  function askFood() {
    var fd = FD, ho = HO(), me = W.StudioMe; if (!ho || !(fd.food || fd.bare) || !fd.steps.length || fd.asking) return;
    /* 29 Dec 2026, night: the person's own photos and voice go along (studio/me.js). It asks only for what is missing; null = they went back */
    fd.asking = true; paintFood();
    (me ? me.ready() : Promise.resolve({alone: false})).then(function (r) {
      fd.asking = false; if (FD !== fd) return; paintFood(); if (!r) return;
      ho.open({make: function () { if (fd.bare) { var n = {kind: 'food_video', title: fd.title, steps: fd.steps, bite: false, photo: false}; if (r.alone) n.me = false; return W.StudioConnect.jobSend(n, {}); } return toBlob(fd.cut || asUrl(fd.food)).then(function (bl) { var b = {kind: 'food_video', title: fd.title, steps: fd.steps, bite: false, photo: true}; if (r.alone) b.me = false; return W.StudioConnect.jobSend(b, {'food.jpg': bl}); }); },
        onClose: loadJobs, onGone: loadJobs});
    });
  }
  function openJob(id) { var ho = HO(); if (ho) ho.open({job: String(id || ''), onClose: loadJobs, onGone: loadJobs}); }
  /* picture to picture: each step 1.1 s with a slow push-in and a quick pop, the last picture (the bite) 2.6 s; 1080x1920, 30 fps */
  function recMime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  function assemble(urls, bite) {
    var mt = recMime(); if (!mt) return Promise.reject(new Error('norec'));
    return Promise.all(urls.map(function (u) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = u; }); })).then(function (ims) {
      return new Promise(function (ok) {
        var cv = D.createElement('canvas'); cv.width = 1080; cv.height = 1920; var x = cv.getContext('2d');
        var durs = ims.map(function (_im, i) { return i === ims.length - 1 ? (bite ? 2.6 : 2.0) : 1.1; }), total = durs.reduce(function (a, b) { return a + b; }, 0);
        var rec = new MediaRecorder(cv.captureStream(30), {mimeType: mt, videoBitsPerSecond: 8e6}), parts = [], t0 = 0;
        rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
        rec.onstop = function () { ok(new Blob(parts, {type: mt.split(';')[0]})); };
        var frame = function (now) {
          if (!t0) t0 = now; var tt = (now - t0) / 1000; if (tt >= total) { rec.stop(); return; }
          var i = 0, acc = 0; while (i < durs.length - 1 && tt >= acc + durs[i]) { acc += durs[i]; i++; }
          var p = (tt - acc) / durs[i], im = ims[i], z = 1.04 + 0.05 * p - (p < 0.08 ? (0.08 - p) * 0.9 : 0), s = Math.max(1080 / im.naturalWidth, 1920 / im.naturalHeight) * z;
          x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1920); x.drawImage(im, (1080 - im.naturalWidth * s) / 2, (1920 - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
          if (p < 0.06 && i) { x.fillStyle = 'rgba(255,255,255,' + (0.35 * (1 - p / 0.06)).toFixed(2) + ')'; x.fillRect(0, 0, 1080, 1920); }
          W.requestAnimationFrame(frame);
        };
        rec.start(500); W.requestAnimationFrame(frame);
      });
    });
  }
  function saveFile(blob, name) { var a = D.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) { } }, 60000); }
  function share(blob, name) {
    var f = new File([blob], name, {type: blob.type});
    if (navigator.canShare && navigator.canShare({files: [f]})) return navigator.share({files: [f]}).catch(function () { });
    var a = D.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); return Promise.resolve();
  }

  D.addEventListener('click', function (e) {
    var b = e.target.closest('[data-am]'); if (!b) return; var k = b.dataset.am;
    if (k === 'close') { ME = null; return S.dlgClose(); }
    if (k === 'fadd' || k === 'fadd2') return pick().then(function (f) { if (!f) return; return b64(f, 900).then(function (d) { var a = faces(); a.push(d); setFaces(a); if (ME) paintMe(); if (FD) paintFood(); }); });
    if (k === 'fdel') { var a = faces(); a.splice(+b.dataset.i, 1); setFaces(a); return paintMe(); }
    if (k === 'place') { ME.place = b.dataset.p; ME.own = ''; var o = D.getElementById('amOwn'); if (o) o.value = ''; return paintMe(); }
    if (k === 'mmake') return makeMe(b);
    if (k === 'buy') return buyDlg();
    if (k === 'pack') return buy(b.dataset.k, b);
    if (k === 'vmove' || k === 'vtalk') {
      var say = String((D.getElementById('amSay') || {}).value || '').trim(); if (k === 'vtalk' && !say) { var x0 = D.getElementById('amSay'); if (x0) x0.focus(); return; }
      ME.vbusy = true; ME.vid = null; paintMe(); var me0 = ME;
      return b64(ME.img, 1024).then(function (img) { return video({kind: k === 'vtalk' ? 'talk' : 'broll', image: img, lines: say}, function (bl) { me0.vid = {blob: bl, url: URL.createObjectURL(bl)}; }); })
        .catch(function (e) { if (!/failed/.test(String(e && e.message))) why(e); }).then(function () { me0.vbusy = false; if (ME === me0) paintMe(); });
    }
    if (k === 'vsave2') return share(ME.vid.blob, 'lowispike-ai-video.mp4');
    if (k === 'use') { var u = ME.img, cb = ME.o.onUse; ME = null; S.dlgClose(); return toBlob(u).then(function (bl) { cb(bl); }); }
    if (k === 'msave') return toBlob(ME.img).then(function (bl) { share(bl, 'lowispike-me.' + (/png/.test(bl.type) ? 'png' : 'jpg')); });
    if (k === 'fclose' && FD && FD.back) {   /* opened over a dish in the app: one step back is that dish */
      freeUrls(FD); FD.el.classList.remove('on'); FD = null; try { if (W.parent !== W) W.parent.postMessage({lowiStudio: 'close'}, W.location.origin); } catch (x) { } return; }
    if (k === 'fclose') { var jb = FD && FD.job; if (FD && FD.food && MEALS && MEALS.length && !(jb && !jb.err)) return chooser();   /* Back is one step: to the meals */
      if (FD) { freeUrls(FD); FD.el.classList.remove('on'); FD = null; } return; }
    if (k === 'ffood') return FD.food && MEALS && MEALS.length ? chooser() : pickFood();
    if (k === 'fmeal') return takeMeal(+b.dataset.i);
    if (k === 'fmore') { SHOW += 12; return paintFood(); }
    if (k === 'sdel') { var di = +b.dataset.i; FD.steps.splice(di, 1); if (FD.spots) FD.spots.splice(di, 1); paintFood(); var was = FD.cut, fdc = FD; return cutFood().then(function () { if (FD === fdc && fdc.cut !== was) paintFood(); }); }
    if (k === 'vmake') return makeFood();
    if (k === 'vin') return W.StudioMember && W.StudioMember.sheet ? W.StudioMember.sheet('ai') : door();
    if (k === 'vhush') return W.StudioFoodVideo && W.StudioFoodVideo.hush && W.StudioFoodVideo.hush();
    if (k === 'vmuse') return askFood();
    if (k === 'vjob') return openJob(b.dataset.id);
    if (k === 'vopen') return openMade(b.dataset.id);
    if (k === 'vagain') { freeUrls(FD); FD.out = null; FD.job = null; if (FD.food && FD.steps.length) return makeFood(); return paintFood(); }
    if (k === 'vdel') { var did = FD.job && FD.job.id; freeUrls(FD); FD.out = null; FD.job = null; paintFood(); return did && W.StudioFoodVideo ? W.StudioFoodVideo.drop(did).then(loadMade) : null; }
    if (k === 'vsave' || k === 'vpost') { var vb = FD.out && FD.out.video; if (!vb) return; var vn = 'lowispike-food.' + (/mp4/.test(vb.type) ? 'mp4' : 'webm'); return k === 'vpost' ? share(vb, vn) : saveFile(vb, vn); }
    if (k === 'vpic') { var pb = FD.out && FD.out.stills[+b.dataset.i]; return pb ? share(pb, 'lowispike-food-' + (+b.dataset.i + 1) + '.jpg') : null; }
    if (k === 'vsheet') return FD.out && FD.out.sheet ? share(FD.out.sheet, 'lowispike-food-all.jpg') : null;
  });

  /* a photo that was deleted since: its tile goes, never an empty box */
  D.addEventListener('error', function (e) { var b = e.target && e.target.closest && e.target.closest('.am-meal'); if (b) b.hidden = true; }, true);
  D.addEventListener('input', function (e) { if (e.target && e.target.id === 'amPlate') typed(e.target.value); });

  var css = D.createElement('style');
  css.textContent = '.am-pq{display:block;margin:0 0 8px;font-size:17px;font-weight:700}.am-pin{box-sizing:border-box;width:100%;min-height:48px;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:16px}.am-pin::placeholder{color:rgba(255,255,255,.62)}.am-pin:focus-visible{outline:2px solid #5eead4;outline-offset:1px}' +
    '.am-faces{display:flex;gap:8px;margin:6px 0 10px}.am-face{position:relative;width:74px;height:98px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#1b2233 center/cover;color:#fff;font:600 13px system-ui}.am-face b{position:absolute;top:3px;right:5px;text-shadow:0 1px 3px #000}.am-add{display:grid;place-items:center;padding:6px;border-style:dashed}' +
    '.am-out{display:block;width:62%;margin:12px auto 0;aspect-ratio:9/16;object-fit:cover;border-radius:16px}.am-food{display:flex;flex-direction:column;gap:6px}.am-food>.note{margin:4px 4px 8px}.am-src{width:38%;max-height:132px;object-fit:cover;align-self:center;border-radius:14px}.am-plate{display:flex;align-items:center;gap:12px;padding:8px}.am-plate .btn{flex:1;min-width:0}.am-plate .am-src:only-child{margin:0 auto}.am-parts .f-pls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0}.am-parts .f-pls .pl-chip[aria-pressed=true]{min-height:44px;padding:6px 10px;border-radius:11px;border:1px solid rgba(155,227,138,.5);background:#10180f;color:#fff;font-size:15px;line-height:1.2;text-align:left;overflow-wrap:anywhere}.am-parts h2{margin:2px 4px 2px;font-size:18px;font-weight:800;line-height:1.2;overflow-wrap:anywhere}.am-parts .note{margin:0 4px 8px}' +
    '.am-pickf{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:190px;padding:20px 16px;text-align:center}.am-pickf .bx-i{width:72px;height:72px;border-radius:20px;margin-bottom:6px}.am-pickf b{font-size:21px;line-height:1.2;font-weight:800}.am-pickf small{font-size:15px;line-height:1.35;color:rgba(255,255,255,.86)}' +
    '.am-meals{padding:14px 12px 12px}.am-meals h2{margin:0 2px 12px;font-size:20px;line-height:1.2;font-weight:800}.am-up{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;padding:10px 12px;margin:0 0 12px;border-radius:14px;border:1.5px dashed rgba(255,190,110,.7);background:rgba(255,190,110,.1);color:#fff;font:inherit;text-align:left}.am-up .bx-i{flex:none;width:46px;height:46px}.am-up span{display:grid;gap:2px}.am-up b{font-size:17px;font-weight:800}.am-up small{font-size:14px;color:rgba(255,255,255,.84)}' +
    '.am-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px}.am-meal{display:grid;gap:6px;align-content:start;min-width:0;padding:0;border:0;background:none;color:#fff;font:inherit;text-align:left}.am-meal[hidden]{display:none}.am-mp{display:block;aspect-ratio:1;border-radius:14px;overflow:hidden;border:1.5px solid rgba(255,190,110,.5);background:#1a1510}.am-mp img{display:block;width:100%;height:100%;object-fit:cover}.am-mp.is-on{border-color:#5eead4;box-shadow:0 0 0 2px #5eead4,0 0 18px rgba(94,234,212,.6)}.am-meal:disabled .am-mp:not(.is-on){opacity:.45}.am-meal b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;padding:0 2px;font-size:14px;line-height:1.25;font-weight:650;overflow-wrap:break-word;hyphens:auto}.am-meals>.btn{width:100%;margin-top:12px}' +
    '.am-strip{display:flex;gap:6px;overflow-x:auto}.am-strip img{flex:none;width:70px;aspect-ratio:9/16;object-fit:cover;border-radius:8px}.am-vid{width:62%;align-self:center;aspect-ratio:9/16;object-fit:cover;border-radius:16px;background:#000}.am-bite{display:flex;gap:8px;align-items:center;font-size:16px}.am-packs{display:flex;flex-direction:column;gap:8px;margin:10px 0}.am-cr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.am-job{display:flex;flex-direction:column;gap:8px;padding:14px 16px;border-radius:16px;border:1px solid rgba(94,234,212,.35);background:rgba(94,234,212,.08)}.am-job b{font-size:17px}.am-job small{opacity:.75;font-size:13px}.am-bar{height:8px;border-radius:8px;background:rgba(255,255,255,.14);overflow:hidden}.am-bar i{display:block;height:100%;width:0;border-radius:8px;background:#5eead4}' +
    '.am-ok{margin:0;font-size:19px;font-weight:800;text-align:center}.am-err{margin:0;padding:12px 14px;border-radius:14px;background:rgba(255,120,150,.12);border:1px solid rgba(255,120,150,.4);font-size:15px;line-height:1.35}.am-link{align-self:center;min-height:44px;padding:8px 10px;border:0;background:none;color:#8fd8e6;font:600 14px system-ui;text-decoration:underline}' +
    '.am-food>*{flex:none}.am-pic{flex:none;padding:0;border:0;background:none;width:76px;height:135px}.am-strip .am-pic img{display:block;width:76px;height:135px;aspect-ratio:auto}.am-two{display:flex;gap:10px}.am-two .btn{flex:1}.am-made{display:flex;flex-direction:column;gap:6px}.am-row{display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 12px}.am-row>span{flex:1;min-width:0;display:grid;gap:2px}.am-row b{font-size:16px;line-height:1.25;font-weight:750;overflow-wrap:anywhere}.am-row small{font-size:14px;line-height:1.3;color:rgba(255,255,255,.82)}.am-row em{flex:none;font-style:normal;font-size:22px;color:rgba(255,255,255,.7)}';
  D.head.appendChild(css);
  /* 27 Dec 2026 (Remix, studio/remix.js): the same server call, the same answers to "no credits" / "not a member", the same credits
     and the same photos of the person, so there is one store of them on the phone and one place that talks to ai-media. */
  W.StudioAiMedia = {openMe: openMe, openFood: openFood, buy: buyDlg, _assemble: assemble,
    call: call, why: why, credits: credits, b64: b64, pick: pick, faces: faces, setFaces: setFaces, onFaces: function (f) { if (typeof f === 'function') FLIS.push(f); }};
  /* 27 Dec 2026 (night): your own key. has(p): is there one for that provider; the key itself is handed to nobody */
  W.StudioAiMedia.own = {has: function (p) { return !!ownKeys()[p]; }, set: ownSet, drop: ownDrop, state: ownState, tail: ownTail, KEY: OWNKEY};
})();
