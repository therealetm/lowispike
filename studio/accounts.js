/* LOWiSPIKE Studio > Profile (22 Nov 2026, Emmanuel: "add one more thing here, which is profile ... I manage multiple accounts ...
   for each of my accounts I should be able to manage my strategy ... it's just creating a folder that looks like a profile feed ...
   for that specific account, the content creator that I'm trying to emulate ... add inspo from the swipe file ... paste in their
   profile link and it takes the bio and their profile picture ... click on the name and switch from account to account, like TikTok
   or YouTube").
   - Everyone can add their own accounts (only the owner adds to the shared Swipe file). Each account: picture, name, @handle, bio,
     numbers when the profile link gave them, and its own grid of inspo videos picked from the Swipe file.
   - Tap the name at the top to switch accounts or add one (a sheet like TikTok's account switcher).
   - Saved on this phone (lowi.studio.accounts.v1) and, when signed in to the app, in public.studio_accounts (one row per person,
     only they can read it), so the accounts follow them to another phone.
   - The inspo grid opens the usual video view (Transcript, Translate, Copy for agent); its "+ @handle" button adds or removes the
     video for the current account. */
(function () {
  'use strict';
  var S = window.STUDIO; if (!S || window.StudioAcc) return;
  var D = document, KEY = 'lowi.studio.accounts.v1', esc = S.esc, $ = S.$, L = S.L;
  var W = {
    accounts: ['Accounts', 'Accounts', 'Cuentas'], myAcc: ['My account', 'Mein Account', 'Mi cuenta'], makeV: ['Make videos from a clip', 'Videos aus einem Clip machen', 'Crear vídeos de un clip'], makeS: ['Pick a video, it is cut into short posts with text', 'Wähl ein Video, es wird zu kurzen Posts mit Text', 'Elige un vídeo, se corta en posts cortos con texto'], linkW: ['Words from a link', 'Worte aus einem Link', 'Palabras de un enlace'], linkS: ['Paste a TikTok link, get what is said and shown', 'TikTok-Link einfügen, sehen was gesagt und gezeigt wird', 'Pega un enlace de TikTok y ve lo que se dice y se muestra'], switchT: ['Switch account', 'Account wechseln', 'Cambiar de cuenta'], addAcc: ['Add account', 'Account hinzufügen', 'Añadir cuenta'],
    likeA: ['Like this text', 'Text liken', 'Me gusta este texto'], unlikeA: ['Remove like', 'Like entfernen', 'Quitar me gusta'],
    likedT: ['♥ Text kept in your likes', '♥ Text bei deinen Likes gespeichert', '♥ Texto guardado en tus me gusta'], unlikedT: ['Like removed', 'Like entfernt', 'Me gusta quitado'],
    libT: ['Your texts', 'Deine Texte', 'Tus textos'], libLiked: ['Liked', 'Geliked', 'Me gusta'], libSaved: ['Saved', 'Gesichert', 'Guardados'], libAll: ['All users', 'Alle Nutzer', 'Todos'],
    libSavedN: ['saved', 'gesichert', 'guardado'], libDone: ['Done', 'Fertig', 'Listo'], libWait: ['Loading…', 'Lädt…', 'Cargando…'],
    libNoLiked: ['Tap ♡ on a text in Clip or Spoken and it is kept here.', 'Tipp bei einem Text in Clip oder Spoken auf ♡, dann landet er hier.', 'Toca ♡ en un texto de Clip o Spoken y se guarda aquí.'],
    libNoSaved: ['Texts you save to your phone (Clip) or record and save (Spoken) show up here.', 'Texte, die du aufs Handy sicherst (Clip) oder aufnimmst und sicherst (Spoken), stehen hier.', 'Los textos que guardas en el móvil (Clip) o grabas y guardas (Spoken) aparecen aquí.'],
    libNote: ['Only the words are kept. ✨ New texts learns your taste from them. The app owner sees liked and saved texts without names, to make the texts better.', 'Gespeichert werden nur die Worte. ✨ Neue Texte lernt daraus deinen Geschmack. Der App-Betreiber sieht gelikte und gesicherte Texte ohne Namen, um die Texte besser zu machen.', 'Solo se guardan las palabras. ✨ Textos nuevos aprende tu gusto de ellas. El dueño de la app ve los textos con me gusta y guardados sin nombres, para mejorar los textos.'],
    libAllNote: ['Only you see this (app owner). No names. Most liked and saved first. It is not used for anyone\'s texts.', 'Nur du siehst das (App-Betreiber). Ohne Namen. Meist gelikt und gesichert zuerst. Es fließt in niemandes Texte ein.', 'Solo tú lo ves (dueño de la app). Sin nombres. Lo más gustado y guardado primero. No se usa en los textos de nadie.'],
    libNoAll: ['No liked or saved texts yet.', 'Noch keine gelikten oder gesicherten Texte.', 'Aún no hay textos con me gusta o guardados.'],
    libNoTable: ['The database table for this is not set up yet (studio_text_likes).', 'Die Datenbank-Tabelle dafür ist noch nicht eingerichtet (studio_text_likes).', 'La tabla de la base de datos aún no está creada (studio_text_likes).'],
    libFail: ['Could not load. Try again.', 'Konnte nicht laden. Nochmal versuchen.', 'No se pudo cargar. Inténtalo de nuevo.'],
    povL: ['Point of view', 'Blickwinkel', 'Punto de vista'], povMix: ['Mix', 'Mischen', 'Mezclar'], povOne: ['Same for all', 'Für alle gleich', 'Igual para todos'],
    povMixN: ['Each text takes another angle: I, you, general, tip, relatable, funny.', 'Jeder Text nimmt einen anderen Blickwinkel: ich, du, allgemein, Tipp, nachfühlbar, lustig.', 'Cada texto toma otro ángulo: yo, tú, general, consejo, identificable, gracioso.'],
    povOneN: ['Every text keeps one angle: the one your examples use.', 'Jeder Text bleibt bei einem Blickwinkel: dem deiner Beispiele.', 'Cada texto mantiene un solo ángulo: el de tus ejemplos.'],
    topic: ['Topic', 'Thema', 'Tema'], rotate: ['↻ In turn', '↻ Abwechselnd', '↻ Por turnos'], allTopics: ['All', 'Alle', 'Todos'],
    pocketsL: ['Pockets: your topics and pain points, one per line', 'Pockets: deine Themen und Pain Points, eins pro Zeile', 'Pockets: tus temas y puntos de dolor, uno por línea'],
    pocketsPh: ['food\nloneliness\nbeing ambitious', 'Essen\nEinsamkeit\nehrgeizig sein', 'comida\nsoledad\nser ambicioso'],
    cloudLater: ['Saved on this phone. The cloud copy will follow.', 'Auf diesem Handy gespeichert. Die Cloud-Kopie folgt.', 'Guardado en este móvil. La copia en la nube llegará.'],
    trTo: ['Translate into', 'Übersetzen in', 'Traducir a'], trAny: ['Any language', 'Jede Sprache', 'Cualquier idioma'], trGo: ['Translate', 'Übersetzen', 'Traducir'],
    trWait: ['Translating…', 'Übersetze…', 'Traduciendo…'], trFail: ['Could not translate. Try again.', 'Übersetzen ging nicht. Nochmal versuchen.', 'No se pudo traducir. Inténtalo de nuevo.'],
    orig: ['Original', 'Original', 'Original'], other: ['Other', 'Andere', 'Otro'],
    trUndo: ['Back to original', 'Zurück zum Original', 'Volver al original'], copyTx: ['Copy text', 'Text kopieren', 'Copiar texto'], copiedTx: ['Copied ✓', 'Kopiert ✓', 'Copiado ✓'],
    editAcc: ['Edit profile', 'Profil bearbeiten', 'Editar perfil'], delAcc: ['Delete account', 'Account löschen', 'Eliminar cuenta'], delAccQ: ['Delete this account and its inspo list? The Swipe file stays.', 'Diesen Account und seine Inspo-Liste löschen? Die Swipe-Datei bleibt.', '¿Eliminar esta cuenta y su lista? El archivo de swipe se queda.'],
    plink: ['Profile link (TikTok or Instagram, optional)', 'Profil-Link (TikTok oder Instagram, optional)', 'Enlace del perfil (TikTok o Instagram, opcional)'], getP: ['Get profile', 'Profil holen', 'Obtener perfil'], getting: ['Getting…', 'Hole…', 'Obteniendo…'],
    gotP: ['Profile filled in. Check it and save.', 'Profil ausgefüllt. Prüf es und speichere.', 'Perfil rellenado. Revísalo y guarda.'], noP: ['Could not read that profile. Type the name yourself.', 'Profil nicht lesbar. Tipp den Namen selbst ein.', 'No se pudo leer el perfil. Escribe el nombre.'],
    name: ['Name (what this account is for)', 'Name (wofür der Account ist)', 'Nombre (para qué es la cuenta)'], handle: ['@handle', '@Handle', '@usuario'], bio: ['Bio', 'Bio', 'Bio'], needName: ['Give the account a name or @handle.', 'Gib dem Account einen Namen oder @Handle.', 'Pon un nombre o @usuario.'],
    newH: ['New', 'Neu', 'Nuevo'], clipH: ['Clip', 'Clip', 'Clip'], foodH: ['Food', 'Essen', 'Comida'], aiH: ['AI photo', 'KI-Foto', 'Foto IA'], linkH: ['Link', 'Link', 'Enlace'],
    createT: ['Create', 'Erstellen', 'Crear'], menuT: ['Menu', 'Menü', 'Menú'], shareP: ['Share profile', 'Profil teilen', 'Compartir perfil'],
    cMake: ['Videos from a clip', 'Videos aus einem Clip', 'Vídeos de un clip'], cMakeS: ['Pick a video, it is cut into short posts with text', 'Wähl ein Video, es wird in kurze Posts mit Text geschnitten', 'Elige un vídeo y se corta en posts cortos con texto'],
    cSpoken: ['Spoken video', 'Gesprochenes Video', 'Vídeo hablado'], cSpokenS: ['Read a viral text, then talk. The camera keeps the text on top', 'Lies einen viralen Text, dann rede. Die Kamera zeigt den Text oben', 'Lee un texto viral y luego habla. El texto queda arriba'],
    cFood: ['Food video (AI)', 'Essens-Video (KI)', 'Vídeo de comida (IA)'], cFoodS: ['Your meal photo turns into a video', 'Aus deinem Essensfoto wird ein Video', 'Tu foto de comida se vuelve vídeo'],
    cAi: ['AI photo of me', 'KI-Foto von mir', 'Foto IA de mí'], cAiS: ['You in your car, at your desk, new clothes', 'Du im Auto, am Schreibtisch, neue Kleidung', 'Tú en el coche, en tu mesa, ropa nueva'],
    cLink: ['Words from a link', 'Worte aus einem Link', 'Palabras de un enlace'], cLinkS: ['Paste a TikTok link, get what is said and shown', 'TikTok-Link einfügen, Gesagtes und Gezeigtes bekommen', 'Pega un enlace de TikTok y obtén lo que se dice'],
    cIdea: ['New idea', 'Neue Idee', 'Nueva idea'], cIdeaS: ['Type or say it, it becomes a draft', 'Tippen oder sagen, es wird ein Entwurf', 'Escríbelo o dilo y será un borrador'],
    mAi: ['AI use', 'KI-Nutzung', 'Uso de IA'], mRm: ['Remove inspo', 'Inspo entfernen', 'Quitar inspo'], mCred: ['AI credits', 'KI-Credits', 'Créditos IA'], mAcc: ['Accounts', 'Accounts', 'Cuentas'], copied: ['Link copied', 'Link kopiert', 'Enlace copiado'],
    foodV: ['Food video (AI)', 'Essens-Video (KI)', 'Vídeo de comida (IA)'], foodS: ['Your meal photo turns into a video', 'Aus deinem Essensfoto wird ein Video', 'Tu foto de comida se vuelve vídeo'],
    inspo: ['Inspo', 'Inspo', 'Inspo'], spoken: ['Spoken', 'Gesprochen', 'Hablado'], brolls: ['B-rolls', 'B-Rolls', 'B-rolls'], followers: ['Followers', 'Follower', 'Seguidores'], likes: ['Likes', 'Likes', 'Me gusta'], addInspo: ['+ Add inspo', '+ Inspo hinzufügen', '+ Añadir inspo'],
    remove: ['Remove', 'Entfernen', 'Quitar'], done: ['Done', 'Fertig', 'Listo'], openOn: ['Open profile', 'Profil öffnen', 'Abrir perfil'],
    pickT: ['Pick videos to copy for {h}', 'Videos für {h} auswählen', 'Elige vídeos para {h}'], saveN: ['Save ({n})', 'Speichern ({n})', 'Guardar ({n})'], search: ['Search the Swipe file', 'Swipe-Datei durchsuchen', 'Buscar en el archivo'],
    emptyT: ['Your accounts', 'Deine Accounts', 'Tus cuentas'], emptyP: ['Add each account you run. Then pick the videos from the Swipe file you want to copy for it, so every account has its own plan.', 'Füg jeden Account hinzu, den du führst. Dann wähl aus der Swipe-Datei die Videos, die du dafür nachmachen willst. So hat jeder Account seinen eigenen Plan.', 'Añade cada cuenta que llevas. Luego elige del archivo de swipe los vídeos que quieres copiar para ella.'],
    noInspo: ['Inspo = videos you want to sound like. Pick some from the Swipe file and your texts are written in their style.', 'Inspo = Videos, nach denen du klingen willst. Wähl welche aus dem Swipe file, dann werden deine Texte in ihrem Stil geschrieben.', 'Inspo = vídeos a los que quieres sonar. Elige algunos del Swipe file y tus textos se escriben en su estilo.'],
    pickInspo: ['＋ Pick videos', '＋ Videos wählen', '＋ Elegir vídeos'],
    added: ['Added to {h}', 'Zu {h} hinzugefügt', 'Añadido a {h}'], removed: ['Removed from {h}', 'Von {h} entfernt', 'Quitado de {h}'], local: ['Sign in to the app to keep your accounts on every phone.', 'Melde dich in der App an, damit deine Accounts auf jedem Handy da sind.', 'Inicia sesión para tener tus cuentas en cada móvil.'],
    cancel: ['Cancel', 'Abbrechen', 'Cancelar'], drafts: ['Drafts', 'Entwürfe', 'Borradores'], noDrafts: ['Your ideas go here', 'Hier landen deine Ideen', 'Aquí van tus ideas'], idea: ['Idea', 'Idee', 'Idea'],
    newIdea: ['New idea', 'Neue Idee', 'Nueva idea'], editDraft: ['Draft', 'Entwurf', 'Borrador'], ideaPh: ['Type your idea, the text on screen or what you will say…', 'Schreib deine Idee, den Text fürs Video oder was du sagen willst…', 'Escribe tu idea, el texto en pantalla o lo que dirás…'],
    speak: ['Tap and speak your idea', 'Tippen und Idee sagen', 'Toca y di tu idea'], listening: ['Listening… tap to stop', 'Hört zu… tippen zum Stoppen', 'Escuchando… toca para parar'], kbMic: ['Tip: tap the microphone on your keyboard to speak.', 'Tipp: Tippe aufs Mikrofon deiner Tastatur, um zu sprechen.', 'Consejo: toca el micrófono del teclado para hablar.'],
    saveDraft: ['Save draft', 'Als Entwurf speichern', 'Guardar borrador'], delDraft: ['Delete draft', 'Entwurf löschen', 'Borrar borrador'], delDraftQ: ['Delete this draft?', 'Diesen Entwurf löschen?', '¿Borrar este borrador?'], ideaEmpty: ['Write or say your idea first.', 'Schreib oder sag zuerst deine Idee.', 'Escribe o di tu idea primero.'], drafted: ['Saved in Drafts', 'In Entwürfen gespeichert', 'Guardado en borradores'], order: ['Change order', 'Reihenfolge ändern', 'Cambiar orden'], up: ['Move up', 'Nach oben', 'Subir'], down: ['Move down', 'Nach unten', 'Bajar'], pic: ['Change picture', 'Bild ändern', 'Cambiar foto'], save: ['Save', 'Speichern', 'Guardar'], back: ['Back', 'Zurück', 'Atrás']
  };
  var t = function (k, v) { var r = W[k], s = r ? r[L === 'de' ? 1 : L === 'es' ? 2 : 0] : S.t(k); if (v) for (var q in v) s = s.replace('{' + q + '}', v[q]); return s; };
  var DV = false, IDEA = null, recog = null, BIO = false;
  var A = {t: 0, cur: '', list: []}, SB = null, UID = '', RM = false, PT = 'inspo', PICK = null, saveT = 0, signed = false;
  /* 10 Dec 2026 (Emmanuel: "design it so it makes sense for new people seeing it for the first time"): PT0 = nobody picked a section in
     this visit yet. An account with nothing in it then opens on 🎬 Clip (where a video gets made) instead of an empty ⭐ Inspo grid; an
     account with inspo opens on its grid as before. */
  var PT0 = true;
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && Array.isArray(raw.list)) A = raw; } catch (e) {}
  /* 4 Dec 2026 bug (Eman: Studio > Profile > My account showed his whole history for a split second, then an empty "M" account with 0 Inspo
     and 0 Drafts on lowispike.com). Cause: this phone storage is per address, so lowispike.com started empty; render() then made a blank
     "My account" stamped with the current time and saved it, and the cloud copy (older stamp) lost to it, both on load and on push. On the
     old github.io address the newer blank cloud copy then replaced the real one. Now: a blank account is never saved or pushed until the
     person changes something; a copy with content always wins over a blank one, whatever the stamps say; and the richest copy this phone
     has seen is kept in KEY + '.best', so a wipe can never lose it. */
  var BEST = KEY + '.best';
  function weight(d) { var w = 0; if (!d || !Array.isArray(d.list)) return 0; if (d.list.length > 1) w += d.list.length;
    d.list.forEach(function (a) { if (!a) return; w += (a.inspo || []).length + (a.drafts || []).length + ((a.styles || []).length || 0); if (a.handle || a.bio || a.avatar || a.followers) w += 1; }); return w; }
  function keepBest(d) { try { var b = JSON.parse(localStorage.getItem(BEST) || 'null'); if (weight(d) > 0 && weight(d) >= weight(b)) localStorage.setItem(BEST, JSON.stringify(d)); } catch (e) {} }
  /* 4 Dec 2026, evening (Eman: "all of my accounts have disappeared ... It took a lot of time to set them all up" - he saw them for a split
     second in his home-screen app, then only a blank "My account"): copies are no longer chosen by date or weight, they are MERGED by
     account id. Every account in any copy (this phone, the spare copy, the cloud, the old github.io address once it syncs) is kept; only an
     account deleted with "Delete account" (its id goes in A.gone) stays away. An untouched default "My account" is dropped once real
     accounts exist. Nothing can replace the list with a smaller one any more. */
  var MYN = W.myAcc.map(function (x) { return x.toLowerCase(); });
  function blankAcc(a) { if (!a) return true; for (var k in a) { if (k === 'id') continue; var v = a[k];
      if (k === 'name') { if (v && MYN.indexOf(String(v).trim().toLowerCase()) < 0) return false; continue; }
      if (v == null || v === '' || v === false || v === 0) continue; if (Array.isArray(v) && !v.length) continue;
      if (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) continue; return false; } return true; }
  function merge(x, y) { var ds = [x, y].filter(function (d) { return d && Array.isArray(d.list); }); if (!ds.length) return null;
    ds.sort(function (p, q) { return (q.t || 0) - (p.t || 0); });
    var gone = {}; ds.forEach(function (d) { (d.gone || []).forEach(function (id) { gone[id] = 1; }); });
    var at = {}, list = [];
    ds.forEach(function (d) { d.list.forEach(function (a) { if (!a || !a.id || gone[a.id]) return;
      if (at[a.id] != null) { if (blankAcc(list[at[a.id]]) && !blankAcc(a)) list[at[a.id]] = a; return; } at[a.id] = list.length; list.push(a); }); });
    if (list.some(function (a) { return !blankAcc(a); })) list = list.filter(function (a) { return !blankAcc(a); });
    var o = {}; for (var k in ds[0]) if (k !== 'seed') o[k] = ds[0][k];
    o.t = ds[0].t || 0; o.list = list; o.gone = Object.keys(gone);
    o.cur = ds.map(function (d) { return d.cur; }).filter(function (id) { return list.some(function (a) { return a.id === id; }); })[0] || (list[0] ? list[0].id : '');
    return o; }
  function same(p, q) { return !!p && !!q && JSON.stringify(p.list || []) === JSON.stringify(q.list || []) && String(p.gone || []) === String(q.gone || []); }
  function real(d) { return !!d && Array.isArray(d.list) && d.list.some(function (a) { return !blankAcc(a); }); }
  function saveBest(d) { try { var b = JSON.parse(localStorage.getItem(BEST) || 'null'), m = merge(b, d); if (m && real(m)) localStorage.setItem(BEST, JSON.stringify(m)); } catch (e) {} }
  try { var bk = JSON.parse(localStorage.getItem(BEST) || 'null'), m0 = merge(A, bk); if (m0 && !same(m0, A)) { A = m0; localStorage.setItem(KEY, JSON.stringify(A)); } saveBest(A); } catch (e) {}
  try { signed = !!localStorage.getItem('lowi.auth'); } catch (e) {}

  function cur() { for (var i = 0; i < A.list.length; i++) if (A.list[i].id === A.cur) return A.list[i]; return A.list[0] || null; }
  function label(a) { return a ? (a.handle || a.name || '') : ''; }
  function persist() { A.t = Date.now(); delete A.seed; try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} saveBest(A); clearTimeout(saveT); saveT = setTimeout(push, 600); }
  /* 23 Nov 2026 bug (Emmanuel: "Not saved. Check your connection ... keeps appearing even though the things have been saved"): the doc had
     outgrown the database's size check (raised, supabase/proposals/studio_accounts_size_20261123.sql). Everything is always kept on the
     phone first; when the cloud copy fails it says so once and tries again a little later, instead of a scary toast on every save. */
  var failSaid = false, retryT = 0;
  var merged = false;
  function push() { if (!SB || !UID || A.seed || !merged) return; SB.from('studio_accounts').upsert({user_id: UID, doc: A, updated_at: new Date().toISOString()}).then(function (r) {
    if (r && r.error) { if (!failSaid) { failSaid = true; S.toast(t('cloudLater')); } clearTimeout(retryT); retryT = setTimeout(push, 60000); } else { failSaid = false; clearTimeout(retryT); } }, function () { clearTimeout(retryT); retryT = setTimeout(push, 60000); }); }
  function cloud(sb) {
    SB = sb; sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) return; UID = s.user.id; ownCheck();
      return sb.from('studio_accounts').select('doc').eq('user_id', UID).maybeSingle().then(function (q) { if (q && q.error) return; var d = q && q.data && q.data.doc;
        var m = merge(A.seed ? null : A, d); merged = true; if (!m) return;
        if (!same(m, A)) { A = m; try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} saveBest(A); if (S.tab() === 'profile') S.render(); }
        if (real(m) && !same(m, d)) { A.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} push(); } }); }).catch(function () {});
  }
  function avatar(a, size) { var n = (a && (a.name || a.handle) || '?').replace(/^@/, ''), h = S.hue((a && a.id) || 'x');
    return a && a.avatar ? '<span class="av" style="width:' + size + 'px;height:' + size + 'px;background-image:url(&quot;' + esc(a.avatar) + '&quot;)"></span>'
      : '<span class="av" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .42) + 'px;background:linear-gradient(150deg,hsl(' + h + ' 55% 46%),hsl(' + ((h + 50) % 360) + ' 55% 26%))">' + esc(n.charAt(0).toUpperCase()) + '</span>'; }
  function num(n) { return S.fmtViews(n) || '0'; }
  function items(SW) { var a = cur(); if (!a) return []; var by = {}; SW.forEach(function (x) { by[x.id] = x; }); return (a.inspo || []).map(function (id) { return by[id]; }).filter(Boolean); }

  function render(main) {
    var a = cur();
    /* 28 Nov 2026 (Emmanuel: "a lot of things ... take like 3 clicks or 4 clicks to get somewhere, where it should just take 1 click ... design
       logic ... like TikTok or Instagram or Apple"): no "add an account first" wall. A new creator gets "My account" at once (rename it in
       Edit profile, add more from the name at the top), so the two things people come for are right there. */
    if (!a) { var nid = 'a' + Date.now().toString(36); A.list.push({id: nid, name: t('myAcc'), handle: '', bio: '', inspo: [], drafts: []}); A.cur = nid; A.seed = true; a = cur(); }   /* 4 Dec 2026: kept in memory only, never saved over a real copy */
    if (PT0 && !DV && !RM && window.StudioVM && StudioVM.mount) { var bare = !(a.inspo || []).length && !(a.drafts || []).length; if (bare && PT === 'inspo') PT = 'broll'; else if (!bare && PT === 'broll') PT = 'inspo'; }
    var list = items(S.sw()), stats = [[list.length, t('inspo')]];
    if (a.followers) stats.push([num(a.followers), t('followers')]); if (a.likes) stats.push([num(a.likes), t('likes')]);
    /* 30 Nov 2026 (Emmanuel: "I don't like how messy ... too much scrolling ... Use the Instagram and the TikTok UI, so when people open it,
       they for a second might even think they're on their own profile ... organize it smartly ... scroll to the left ... B-rolls, inspo,
       spoken ... click on your profile picture, and it's like you're posting a story ... edit profile ... share profile ... and the other
       button ... discover people"): the profile as people know it. A top bar (＋ create, the account name ▾ to switch, ☰), the picture
       beside the numbers, name and bio, Edit profile · Share profile · discover (find creators to copy = Add inspo), one row of round
       tools like highlights, then icon tabs B-rolls · Inspo · Spoken that also change with a sideways swipe. Tapping the picture (or ＋)
       is "posting a story": every way to make something, in one sheet. */
    var drafts0 = (a.drafts || []);
    /* 1 Dec 2026 (Eman: "draft is the same as the plus button ... you can remove the plus button"): no separate New tile; Drafts opens the + Idea tile */
    /* 1 Dec 2026, late (Eman: "We have two menu bars ... Is that necessary?"): the icon tabs (B-rolls · Inspo · Spoken) under the round tools did
       the same as Clip and Spoken. One row now: the round tools switch what shows below and the open one is lit; ⭐ Inspo took the grid tab's place. */
    var HL = [['drafts', '✎', t('drafts') + (drafts0.length ? ' ' + drafts0.length : ''), DV]]
      .concat(window.StudioVM && StudioVM.mount ? [['make', '🎬', t('clipH'), !DV && PT === 'broll']] : [])
      .concat(window.StudioSpoken ? [['spokenrec', '🎙', t('spoken'), !DV && PT === 'spoken']] : [])
      .concat([['pt', '⭐', t('inspo'), !DV && !RM && PT === 'inspo', 'inspo']])
      .concat(window.StudioAiMedia ? [['food', '🍳', t('foodH')], ['aiphoto', '✨', t('aiH')]] : [])
      /* 5 Dec 2026: "Words from a video" moved to Studio › Knowledge (Emmanuel: "stay in Knowledge to paste in all the stuff") */;
    var h = '<div class="ig">' +
      '<div class="ig-bar"><button class="ig-ib" data-acc="create" aria-label="' + esc(t('createT')) + '">＋</button>' +
        '<button class="ig-name" data-acc="switch" aria-haspopup="dialog" aria-label="' + esc(t('switchT')) + '"><b>' + esc(a.name || a.handle) + '</b><span aria-hidden="true">▾</span>' + (A.list.length > 1 ? '<i>' + A.list.length + '</i>' : '') + '</button>' +
        '<button class="ig-ib" data-acc="menu" aria-label="' + esc(t('menuT')) + '">☰</button></div>' +
      '<div class="ig-row"><button class="ig-av" data-acc="create" aria-label="' + esc(t('createT')) + '">' + avatar(a, 86) + '<span class="ig-plus" aria-hidden="true">＋</span></button>' +
        '<div class="ig-st">' + stats.map(function (q) { return '<span><b>' + esc(String(q[0])) + '</b>' + esc(q[1]) + '</span>'; }).join('') + '</div></div>' +
      '<div class="ig-who">' + (a.handle ? '<b>' + esc(a.handle) + '</b>' : '') + (a.bio ? '<p class="ig-bio' + (BIO ? ' open' : '') + '" data-acc="bio">' + esc(a.bio) + '</p>' : '') + '</div>' +
      '<div class="ig-bt"><button class="ig-b" data-acc="edit">' + esc(t('editAcc')) + '</button><button class="ig-b" data-acc="share">' + esc(t('shareP')) + '</button>' +
        '<button class="ig-b ig-sq" data-acc="pick" aria-label="' + esc(t('addInspo')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="3.6"/><path d="M3.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M18.5 7v6M15.5 10h6"/></svg></button></div>' +
      '<div class="ig-hl">' + HL.map(function (x) { return '<button class="ig-h' + (x[3] ? ' on' : '') + '" data-acc="' + x[0] + '"' + (x[4] ? ' data-v="' + x[4] + '"' : '') + (x.length > 3 ? ' aria-pressed="' + !!x[3] + '"' : '') + '><span>' + x[1] + '</span><small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div>' +
      (PT === 'inspo' && RM ? '<div class="ap-gh"><span>' + esc(t('remove')) + '</span><button class="pill acc" data-acc="rm">' + esc(t('done')) + '</button></div>' : '') + '</div>';
    if (PT === 'spoken' && window.StudioSpoken) { main.innerHTML = h + '<div id="spProf" class="sp-prof"></div>'; StudioSpoken.mount(document.getElementById('spProf'), a); return; }
    if (PT === 'broll' && window.StudioVM && StudioVM.mount) { main.innerHTML = h + '<div id="vmProf" class="vm-prof"></div>'; StudioVM.mount(document.getElementById('vmProf')); return; }
    /* 23 Nov 2026 (Emmanuel: "quickly note down my content ideas ... speak ... it writes it ... click on draft ... like TikTok has
       the drafts on the left ... in the form of that text on screen thingy"): the first tile is Drafts (like TikTok); it opens this
       account's drafts as text-on-screen tiles. "+ Idea" (and the + tile in Drafts) opens a page to type or speak an idea. */
    var drafts = (a.drafts || []);
    if (DV) {
      h += '<div class="ap-gh"><button class="pill" data-acc="dback">‹ ' + esc(t('inspo')) + '</button><span>' + esc(t('drafts')) + ' · ' + drafts.length + '</span></div><div class="grid">' +
        '<button class="tile add" data-acc="idea"><span>+</span>' + esc(t('idea')) + '</button>' + drafts.map(draftTile).join('') + '</div>';
      main.innerHTML = h; return;
    }
    var dTile = '<button class="tile dr dtile" data-acc="drafts" aria-label="' + esc(t('drafts') + ': ' + drafts.length) + '">' + (drafts[0] ? '<div class="cv nf" style="background-image:' + grad(drafts[0].id) + '"><q>' + esc(drafts[0].text) + '</q></div>' : '<div class="cv nf dempty"><q>' + esc(t('noDrafts')) + '</q></div>') + '<span class="dlab">' + esc(t('drafts')) + ': ' + drafts.length + '</span></button>';
    h += '<div class="grid">' + (RM ? '' : dTile) + list.map(function (x) { var v = S.fmtViews(x.views);
      return '<button class="tile" ' + (RM ? 'data-acc="rmone" data-x="' + esc(x.id) + '"' : 'data-id="' + esc(x.id) + '"') + ' aria-label="' + esc((RM ? t('remove') + ': ' : '') + x.creator) + '">' + S.cover(x) + (RM ? '<span class="xb on">✕</span>' : '') + (v ? '<span class="vw">' + S.EYE + esc(v) + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      (list.length ? '' : '<div class="empty">' + esc(t('noInspo')) + (RM ? '' : '<p><button class="btn pri" data-acc="pick">' + esc(t('pickInspo')) + '</button></p>') + '</div>');
    main.innerHTML = h;
  }

  /* "posting a story": every way to make something, one tap each */
  function createSheet() {
    var R = [];
    if (window.StudioVM && StudioVM.mount) R.push(['make', '🎬', t('cMake'), t('cMakeS')]);
    if (window.StudioSpoken) R.push(['spokenrec', '🎙', t('cSpoken'), t('cSpokenS')]);
    if (window.StudioAiMedia) { R.push(['food', '🍳', t('cFood'), t('cFoodS')]); R.push(['aiphoto', '✨', t('cAi'), t('cAiS')]); }
    R.push(['idea', '✎', t('cIdea'), t('cIdeaS')]);
    S.dlg('<h2>' + esc(t('createT')) + '</h2><div class="ig-sheet">' + R.map(function (r) { return '<button class="ig-row2" data-acc="' + r[0] + '"><span>' + r[1] + '</span><b>' + esc(r[2]) + '<small>' + esc(r[3]) + '</small></b></button>'; }).join('') + '</div><div class="btns"><button class="btn" data-acc="cancel">' + esc(t('cancel')) + '</button></div>');
  }
  function menuSheet() {
    var R = [['switch', '👤', t('mAcc')], ['edit', '✎', t('editAcc')], ['mrm', '✕', t('mRm')]];
    if (window.StudioAiMedia && StudioAiMedia.buy) R.push(['mcred', '✨', t('mCred')]);
    var ab = D.getElementById('aib'); if (ab && !ab.hidden && window.StudioAiUse) R.push(['mai', '📊', t('mAi')]);
    S.dlg('<h2>' + esc(t('menuT')) + '</h2><div class="ig-sheet">' + R.map(function (r) { return '<button class="ig-row2" data-acc="' + r[0] + '"><span>' + r[1] + '</span><b>' + esc(r[2]) + '</b></button>'; }).join('') + '</div><div class="btns"><button class="btn" data-acc="cancel">' + esc(t('cancel')) + '</button></div>');
  }
  /* Instagram: swipe sideways on the grid to go to the next tab */
  var swX = 0, swY = 0, swOn = false;
  D.addEventListener('touchstart', function (e) { var m = D.getElementById('main'); swOn = !!(m && e.touches[0] && m.contains(e.target) && S.tab() === 'profile' && !e.target.closest('.vm-shelf,.vm-chips,.ig-hl,input,textarea,.vm-joy')); if (swOn) { swX = e.touches[0].clientX; swY = e.touches[0].clientY; } }, {passive: true});
  D.addEventListener('touchend', function (e) { if (!swOn || !e.changedTouches[0]) return; swOn = false; var dx = e.changedTouches[0].clientX - swX, dy = e.changedTouches[0].clientY - swY;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return; var order = (window.StudioVM && StudioVM.mount ? ['broll'] : []).concat(window.StudioSpoken ? ['spoken'] : []).concat(['inspo']), i = order.indexOf(PT);
    var n = Math.max(0, Math.min(order.length - 1, i + (dx < 0 ? 1 : -1))); if (n !== i) { PT = order[n]; RM = false; DV = false; S.render(); } }, {passive: true});
  function grad(id) { var h = S.hue(String(id || 'd')); return 'linear-gradient(160deg,hsl(' + h + ' 46% 24%),hsl(' + ((h + 40) % 360) + ' 50% 12%))'; }
  function draftTile(d) { return '<button class="tile dr" data-acc="dopen" data-x="' + esc(d.id) + '" aria-label="' + esc(d.text.slice(0, 80)) + '"><div class="cv nf" style="background-image:' + grad(d.id) + '"><q>' + esc(d.text) + '</q></div><span class="vw dt">' + esc(dayTxt(d.ts)) + '</span></button>'; }
  function dayTxt(ts) { try { return new Date(ts).toLocaleDateString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB', {day: 'numeric', month: 'short'}); } catch (e) { return ''; } }
  /* the idea page: a big box to type in, and a big mic that writes what you say (the phone's own speech recognition; where the browser
     has none, the keyboard's mic works in the box). Save draft keeps it on this account. */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  /* 24 Nov 2026 (Emmanuel: "when I add an English text, and I translate it to German, I should be able to still see the English text and
     the German text, and any other text I translate it to ... the interface here looks very inconvenient and scattered"): the original
     stays in the box; every translation is its own card under it (language, the text, Copy, ✕) and is kept with the draft. One row of
     language buttons; "Other" opens a field for any language. Each card's text can be corrected by hand. */
  var LN = {en: 'English', de: 'Deutsch', es: 'Español'};
  function trCards() {
    return (IDEA.tr || []).map(function (r, i) {
      return '<div class="idea-card"><div class="idea-ch"><b>' + esc(LN[r.l] || r.l) + '</b><button type="button" class="pill" data-acc="icopy" data-i="' + i + '">' + esc(t('copyTx')) + '</button><button type="button" class="ib idea-x" data-acc="itrdel" data-i="' + i + '" aria-label="' + esc(t('del')) + '">✕</button></div>' +
        '<textarea class="idea-ct" data-i="' + i + '" rows="3">' + esc(r.text) + '</textarea></div>';
    }).join('');
  }
  function grow(x) { x.style.height = 'auto'; x.style.height = (x.scrollHeight + 2) + 'px'; }
  function paintTr() { var w = $('#ideaCards'); if (w) { w.innerHTML = trCards(); w.querySelectorAll('.idea-ct').forEach(grow); } }
  function ideaPage(d) {
    IDEA = d ? {id: d.id, text: d.text, tr: (d.tr || []).slice()} : {id: '', text: '', tr: []};
    var el = $('#accidea'); if (!el) { el = D.createElement('section'); el.id = 'accidea'; el.className = 'view'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el);
      el.addEventListener('input', function (e) { var x = e.target; if (!IDEA) return; if (x.id === 'ideaTx') IDEA.text = x.value; else if (x.classList.contains('idea-ct') && IDEA.tr[+x.dataset.i]) { IDEA.tr[+x.dataset.i].text = x.value; grow(x); } }); }
    el.innerHTML = '<div class="vtop"><button class="ib" data-acc="iclose" aria-label="' + esc(t('back')) + '">‹</button><span class="cnt">' + esc(d ? t('editDraft') : t('newIdea')) + '</span>' + (d ? '<button class="ib idea-trash" data-acc="idel" aria-label="' + esc(t('delDraft')) + '">🗑</button>' : '<span style="width:46px"></span>') + '</div>' +
      '<div class="vbody"><div class="idea-card idea-orig"><div class="idea-ch"><b>' + esc(t('orig')) + '</b><button type="button" class="pill" data-acc="icopy" data-i="-1">' + esc(t('copyTx')) + '</button></div>' +
      '<textarea id="ideaTx" class="idea-tx" placeholder="' + esc(t('ideaPh')) + '">' + esc(IDEA.text) + '</textarea></div>' +
      (SR ? '<button type="button" class="idea-mic" data-acc="imic"><span class="idea-dot" aria-hidden="true"></span><b>' + esc(t('speak')) + '</b></button>' : '<p class="note">' + esc(t('kbMic')) + '</p>') +
      '<div class="idea-tr"><span>' + esc(t('trTo')) + '</span><button type="button" class="pill" data-acc="itr" data-l="en">English</button><button type="button" class="pill" data-acc="itr" data-l="de">Deutsch</button><button type="button" class="pill" data-acc="itr" data-l="es">Español</button><button type="button" class="pill" data-acc="iother">+ ' + esc(t('other')) + '</button></div>' +
      '<div class="idea-tra" hidden><input id="ideaAny" type="text" autocomplete="off" placeholder="' + esc(t('trAny')) + '"><button type="button" class="btn pri" data-acc="itrany">' + esc(t('trGo')) + '</button></div>' +
      '<div id="ideaCards">' + trCards() + '</div></div>' +
      '<div class="vnav"><button class="btn" data-acc="iclose">' + esc(t('cancel')) + '</button><button class="btn pri" data-acc="isave">' + esc(t('saveDraft')) + '</button></div>';
    el.classList.add('on'); D.body.style.overflow = 'hidden'; el.querySelectorAll('.idea-ct').forEach(grow);
    if (!d) setTimeout(function () { var tx = $('#ideaTx'); try { if (tx) tx.focus(); } catch (e) { } }, 60);
  }
  function micStop() { if (recog) { try { recog.stop(); } catch (e) { } recog = null; } var b = D.querySelector('.idea-mic'); if (b) { b.classList.remove('on'); b.querySelector('b').textContent = t('speak'); } }
  function micToggle() {
    if (recog) return micStop();
    var tx = $('#ideaTx'); if (!SR || !tx) return; var base = tx.value ? tx.value.replace(/\s*$/, ' ') : '';
    var r = new SR(); r.lang = L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-US'; r.continuous = true; r.interimResults = true;
    r.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; tx.value = base + s; IDEA.text = tx.value; };
    r.onerror = function (e) { if (e && /not-allowed|service-not-allowed/.test(e.error)) S.toast(t('kbMic')); micStop(); };
    r.onend = function () { if (recog === r) micStop(); };
    recog = r; try { r.start(); } catch (e) { recog = null; return; }
    var b = D.querySelector('.idea-mic'); if (b) { b.classList.add('on'); b.querySelector('b').textContent = t('listening'); }
  }
  function ideaTr(to, b) {
    to = String(to || '').trim(); var src = String((IDEA && IDEA.text) || '').trim(); if (!to) return; if (!src) return S.toast(t('ideaEmpty'));
    var lab = b.textContent; b.disabled = true; b.textContent = t('trWait');
    S.ai({action: 'translate', text: src.slice(0, 6000), to: to}).then(function (j) {
      if (!IDEA) return; var key = LN[to] ? to : to.slice(0, 40), row = {l: key, text: j.text || ''};
      IDEA.tr = (IDEA.tr || []).filter(function (r) { return r.l.toLowerCase() !== key.toLowerCase(); }).concat([row]); paintTr();
      var w = $('#ideaCards'); if (w && w.lastElementChild) w.lastElementChild.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    }, function () { S.toast(t('trFail')); }).then(function () { b.disabled = false; b.textContent = lab; });
  }
  function ideaCopy(b) { var i = +b.dataset.i, v = i < 0 ? (IDEA && IDEA.text) || '' : ((IDEA.tr || [])[i] || {}).text || '';
    var ok = function () { b.textContent = t('copiedTx'); setTimeout(function () { b.textContent = t('copyTx'); }, 1500); };
    try { navigator.clipboard.writeText(v).then(ok, ok); } catch (e) { ok(); } }
  function ideaClose() { micStop(); var el = $('#accidea'); if (el) el.classList.remove('on'); D.body.style.overflow = ''; IDEA = null; }
  function ideaSave() {
    micStop(); var a = cur(); if (!a || !IDEA) return; var txt = String(IDEA.text || '').trim(); if (!txt) return S.toast(t('ideaEmpty'));
    a.drafts = a.drafts || [];
    var trs = (IDEA.tr || []).filter(function (r) { return String(r.text || '').trim(); }).map(function (r) { return {l: r.l, text: String(r.text).slice(0, 4000)}; });
    if (IDEA.id) a.drafts = a.drafts.map(function (q) { return q.id === IDEA.id ? {id: q.id, text: txt, tr: trs, ts: Date.now()} : q; }).sort(function (x, y) { return y.ts - x.ts; });
    else a.drafts.unshift({id: 'd' + Date.now().toString(36), text: txt.slice(0, 4000), tr: trs, ts: Date.now()});
    persist(); ideaClose(); DV = true; S.render(); S.toast(t('drafted'));
  }

  /* the switcher, like TikTok / YouTube: tap the name, pick an account or add one */
  /* 23 Nov 2026 (Emmanuel: "I want to be able to puzzle my profiles ... manually which profile is first, second, third ... and I don't
     want my @ name in there ... edit the name to a name so I instantly understand what the account is for"): the switcher shows the
     account's name only (the name is free text, Edit profile changes it), and "Change order" gives every row up / down arrows. */
  var ORD = false;
  function switcher() {
    S.dlg('<div class="ac-head"><h2>' + esc(t('switchT')) + '</h2>' + (A.list.length > 1 ? '<button class="pill' + (ORD ? ' acc' : '') + '" data-acc="ord">' + esc(ORD ? t('done') : t('order')) + '</button>' : '') + '</div><div class="ac-list">' + A.list.map(function (a, i) { var on = a.id === (cur() || {}).id, n = A.list.length;
      var inner = avatar(a, 46) + '<span><b>' + esc(a.name || a.handle) + '</b><small>' + esc((a.inspo || []).length + ' ' + t('inspo')) + '</small></span>';
      if (ORD) return '<div class="ac-row ord">' + inner + '<span class="ac-mv"><button class="ac-ar" data-acc="up" data-k="' + esc(a.id) + '"' + (i ? '' : ' disabled') + ' aria-label="' + esc(t('up') + ': ' + (a.name || a.handle)) + '">↑</button><button class="ac-ar" data-acc="down" data-k="' + esc(a.id) + '"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="' + esc(t('down') + ': ' + (a.name || a.handle)) + '">↓</button></span></div>';
      return '<button class="ac-row' + (on ? ' on' : '') + '" data-acc="use" data-k="' + esc(a.id) + '">' + inner + (on ? '<em aria-hidden="true">✓</em>' : '') + '</button>'; }).join('') +
      (ORD ? '' : '<button class="ac-row add" data-acc="add"><span class="av ac-plus">+</span><span><b>' + esc(t('addAcc')) + '</b></span></button>') + '</div>' + (signed ? '' : '<p class="note">' + esc(t('local')) + '</p>') +
      '<div class="btns"><button class="btn" data-acc="cancel">' + esc(t('back')) + '</button></div>');
  }
  function move(id, d) { var i = A.list.findIndex(function (q) { return q.id === id; }), j = i + d; if (i < 0 || j < 0 || j >= A.list.length) return; var x = A.list[i]; A.list[i] = A.list[j]; A.list[j] = x; persist(); switcher(); }
  /* a picture from the phone, made small (192 px JPEG) so it fits the saved accounts */
  function pickPic() {
    var f = D.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = function () { var file = f.files && f.files[0]; if (!file) return; var r = new FileReader();
      r.onload = function () { var img = new Image(); img.onload = function () { var c = D.createElement('canvas'), s0 = Math.min(img.width, img.height); c.width = c.height = 192;
        c.getContext('2d').drawImage(img, (img.width - s0) / 2, (img.height - s0) / 2, s0, s0, 0, 0, 192, 192); var u = c.toDataURL('image/jpeg', 0.82);
        $('#a_av').value = u; $('#acPrev').innerHTML = avatar({id: 'n', name: v('a_nm') || v('a_hd'), avatar: u}, 72); }; img.src = r.result; }; r.readAsDataURL(file); };
    f.click();
  }
  function accDlg(a) {
    a = a || {};
    S.dlg('<h2>' + esc(a.id ? t('editAcc') : t('addAcc')) + '</h2><button type="button" class="ac-prev" id="acPrev" data-acc="pic" aria-label="' + esc(t('pic')) + '">' + avatar(a.id ? a : null, 72) + '</button><button type="button" class="ac-picb" data-acc="pic">' + esc(t('pic')) + '</button>' +
      '<label for="a_ln">' + esc(t('plink')) + '</label><div class="ac-lrow"><input id="a_ln" inputmode="url" autocapitalize="off" placeholder="https://www.tiktok.com/@…" value="' + esc(a.link || '') + '"><button class="btn" data-acc="fetch">' + esc(t('getP')) + '</button></div>' +
      '<label for="a_nm">' + esc(t('name')) + '</label><input id="a_nm" value="' + esc(a.name || '') + '"><label for="a_hd">' + esc(t('handle')) + '</label><input id="a_hd" autocapitalize="off" value="' + esc(a.handle || '') + '">' +
      '<label for="a_bio">' + esc(t('bio')) + '</label><textarea id="a_bio" style="min-height:80px">' + esc(a.bio || '') + '</textarea><input type="hidden" id="a_av" value="' + esc(a.avatar || '') + '"><input type="hidden" id="a_st" value="' + esc(JSON.stringify({f: a.followers || 0, l: a.likes || 0})) + '">' +
      (a.id ? '<div class="btns"><button class="btn ac-del" data-acc="delacc" data-k="' + esc(a.id) + '">' + esc(t('delAcc')) + '</button></div>' : '') +
      '<div class="btns pin"><button class="btn" data-acc="cancel">' + esc(t('cancel')) + '</button><button class="btn pri" data-acc="saveacc" data-k="' + esc(a.id || '') + '">' + esc(t('save')) + '</button></div>');
  }
  function v(id) { var e = $('#' + id); return e ? e.value.trim() : ''; }
  function fetchProfile(b) {
    var link = v('a_ln'); if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com\/@|instagram\.com\/)/i.test(link)) return S.toast(t('noP'));
    var lab = b.textContent; b.disabled = true; b.textContent = t('getting');
    S.ai({action: 'profile', link: link}).then(function (j) { var p = j.profile || {}, set = function (id, val) { var e = $('#' + id); if (e && val) e.value = val; };
      if (!v('a_nm')) set('a_nm', p.name); set('a_hd', p.handle); set('a_bio', p.bio); set('a_av', p.avatar); $('#a_st').value = JSON.stringify({f: p.followers || 0, l: p.likes || 0});
      $('#acPrev').innerHTML = avatar({id: 'n', name: p.name || p.handle, avatar: p.avatar}, 72); S.toast(p.name || p.avatar ? t('gotP') : t('noP')); })
      .catch(function () { S.toast(t('noP')); }).then(function () { b.disabled = false; b.textContent = lab; });
  }
  function saveAcc(id) {
    var name = v('a_nm'), hd = v('a_hd').replace(/^@?/, '@').replace(/^@$/, ''); if (!name && !hd) return S.toast(t('needName'));
    var st = {}; try { st = JSON.parse(v('a_st') || '{}'); } catch (e) {}
    var a = id ? A.list.filter(function (q) { return q.id === id; })[0] : null;
    if (!a) { a = {id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), inspo: [], ts: Date.now()}; A.list.push(a); }
    a.name = name; a.handle = hd; a.bio = v('a_bio'); a.link = v('a_ln'); a.avatar = v('a_av'); a.followers = st.f || 0; a.likes = st.l || 0; A.cur = a.id;
    persist(); S.dlgClose(); S.setTab('profile');
  }

  /* pick inspo from the Swipe file for the current account */
  function picker() {
    var a = cur(); if (!a) return accDlg(); PICK = {}; (a.inspo || []).forEach(function (id) { PICK[id] = 1; });
    var el = $('#accpick'); if (!el) { el = D.createElement('section'); el.id = 'accpick'; el.className = 'view'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); D.body.appendChild(el); }
    el.innerHTML = '<div class="vtop"><button class="ib" data-acc="pclose" aria-label="' + esc(t('back')) + '">‹</button><span class="cnt">' + esc(t('pickT', {h: label(a)})) + '</span><span style="width:46px"></span></div>' +
      '<div class="vbody"><label class="search ap-ps"><input id="apq" type="search" autocomplete="off" placeholder="' + esc(t('search')) + '"></label><div class="grid" id="apgrid"></div></div>' +
      '<div class="vnav"><button class="btn pri" data-acc="psave" id="apsave"></button></div>';
    el.classList.add('on'); D.body.style.overflow = 'hidden'; paintPick();
    $('#apq').addEventListener('input', paintPick);
  }
  function paintPick() {
    var q = ($('#apq') || {}).value || ''; q = q.trim().toLowerCase();
    var list = S.sw().filter(function (x) { return !x.hide && (!q || [x.creator, x.hook, x.transcript].join(' ').toLowerCase().indexOf(q) >= 0); }).slice().sort(function (a, b) { return (b.views || 0) - (a.views || 0); });
    $('#apgrid').innerHTML = list.map(function (x) { var v2 = S.fmtViews(x.views), on = !!PICK[x.id];
      return '<button class="tile' + (on ? ' picked' : '') + '" data-acc="ptog" data-x="' + esc(x.id) + '" role="checkbox" aria-checked="' + on + '" aria-label="' + esc(x.creator) + '">' + S.cover(x) + '<span class="xb' + (on ? ' ok' : '') + '">' + (on ? '✓' : '') + '</span>' + (v2 ? '<span class="vw">' + S.EYE + esc(v2) + '</span>' : '') + '</button>'; }).join('');
    $('#apsave').textContent = t('saveN', {n: Object.keys(PICK).length});
  }
  function pclose() { var el = $('#accpick'); if (el) el.classList.remove('on'); D.body.style.overflow = ''; PICK = null; }

  /* "+ @handle" in the open video */
  function addBtn(x) { var a = cur(); if (!a) return '<button class="btn" data-a="toacc">＋ ' + esc(t('addAcc')) + '</button>'; var on = (a.inspo || []).indexOf(x.id) >= 0;
    return '<button class="btn" data-a="toacc" aria-pressed="' + on + '">' + (on ? '✓ ' : '＋ ') + esc(label(a)) + '</button>'; }
  function addTo(x, b) { var a = cur(); if (!a) { S.setTab('profile'); return accDlg(); } a.inspo = a.inspo || []; var i = a.inspo.indexOf(x.id), on = i < 0;
    if (on) a.inspo.unshift(x.id); else a.inspo.splice(i, 1); persist(); b.setAttribute('aria-pressed', on); b.textContent = (on ? '✓ ' : '＋ ') + label(a); S.toast(t(on ? 'added' : 'removed', {h: label(a)})); }

  D.addEventListener('click', function (e) {
    var b = e.target.closest('[data-acc]'); if (!b) return; var k = b.dataset.acc; e.preventDefault(); e.stopPropagation();
    if (k === 'switch') { ORD = false; return switcher(); }
    if (k === 'ord') { ORD = !ORD; return switcher(); }
    if (k === 'up' || k === 'down') return move(b.dataset.k, k === 'up' ? -1 : 1);
    if (k === 'pic') return pickPic();
    if (k === 'use') { A.cur = b.dataset.k; RM = false; DV = false; persist(); S.dlgClose(); return S.setTab('profile'); }
    if (k === 'add') return accDlg();
    if (k === 'edit') return accDlg(cur());
    if (k === 'cancel') return S.dlgClose();
    if (k === 'fetch') return fetchProfile(b);
    if (k === 'saveacc') return saveAcc(b.dataset.k);
    if (k === 'delacc') { if (!confirm(t('delAccQ'))) return; A.list = A.list.filter(function (q) { return q.id !== b.dataset.k; }); A.gone = (A.gone || []).concat([b.dataset.k]); A.cur = A.list[0] ? A.list[0].id : ''; persist(); S.dlgClose(); return S.setTab('profile'); }
    if (k === 'rm') { RM = !RM; return S.render(); }
    if (k === 'rmone') { var a = cur(); if (a) { a.inspo = (a.inspo || []).filter(function (id) { return id !== b.dataset.x; }); persist(); if (!a.inspo.length) RM = false; } return S.render(); }
    if (k === 'pt' || k === 'make' || k === 'spokenrec' || k === 'drafts' || k === 'mrm') PT0 = false;   /* a section was picked: it stays */
    if (k === 'pick') return picker();
    if (k === 'drafts') { DV = true; PT = 'inspo'; return S.render(); }
    if (k === 'dback') { DV = false; return S.render(); }
    if (k === 'idea') { S.dlgClose(); return ideaPage(null); }
    if (k === 'words') { S.dlgClose(); var kb = document.querySelector('.tabs [data-tab="knowledge"]'); return kb ? kb.click() : window.StudioWords && StudioWords.open(); }
    if (k === 'food') { S.dlgClose(); if (window.StudioAiMedia) StudioAiMedia.openFood(); return; }
    if (k === 'create') return createSheet();
    if (k === 'menu') return menuSheet();
    if (k === 'bio') { BIO = !BIO; b.classList.toggle('open', BIO); return; }
    if (k === 'share') { var ac = cur(), url = (ac && ac.link) || location.href.split('#')[0], txt = (ac && (ac.handle || ac.name)) || '';
      S.dlgClose(); if (navigator.share) { navigator.share({title: txt, url: url}).catch(function () { }); return; } try { navigator.clipboard.writeText(url).then(function () { S.toast(t('copied')); }); } catch (e) { } return; }
    if (k === 'aiphoto') { S.dlgClose(); if (window.StudioAiMedia) StudioAiMedia.openMe({}); return; }
    if (k === 'spokenrec') { S.dlgClose(); PT = 'spoken'; RM = false; DV = false; return S.render(); }
    if (k === 'mai') { S.dlgClose(); if (window.StudioAiUse) StudioAiUse.open(); return; }
    if (k === 'mrm') { S.dlgClose(); PT = 'inspo'; RM = true; DV = false; return S.render(); }
    if (k === 'mcred') { S.dlgClose(); if (window.StudioAiMedia && StudioAiMedia.buy) StudioAiMedia.buy(); return; }
    if (k === 'pt') { PT = b.dataset.v === 'broll' || b.dataset.v === 'spoken' ? b.dataset.v : 'inspo'; RM = false; DV = false; return S.render(); }
    if (k === 'vm') return window.StudioVM && StudioVM.open();
    if (k === 'make') { S.dlgClose(); PT = 'broll'; RM = false; DV = false; S.render(); /* 1 Dec 2026: Clip opens the clips; adding a video stays on ＋ Add B-roll */ var sg = D.querySelector('.ap-seg'); if (sg) sg.scrollIntoView({block: 'start', behavior: 'smooth'}); return; }
    if (k === 'itr') return ideaTr(b.dataset.l, b);
    if (k === 'itrany') return ideaTr(($('#ideaAny') || {}).value, b);
    if (k === 'icopy') return ideaCopy(b);
    if (k === 'iother') { var ow = D.querySelector('.idea-tra'); if (ow) { ow.hidden = !ow.hidden; if (!ow.hidden) { var ai0 = $('#ideaAny'); try { ai0.focus(); } catch (e) { } } } return; }
    if (k === 'itrdel') { if (IDEA) { IDEA.tr.splice(+b.dataset.i, 1); paintTr(); } return; }
    if (k === 'dopen') { var ad = cur(), dd = ad && (ad.drafts || []).filter(function (q) { return q.id === b.dataset.x; })[0]; return dd ? ideaPage(dd) : null; }
    if (k === 'imic') return micToggle();
    if (k === 'iclose') return ideaClose();
    if (k === 'isave') return ideaSave();
    if (k === 'idel') { if (!confirm(t('delDraftQ'))) return; var ax = cur(); if (ax && IDEA) { ax.drafts = (ax.drafts || []).filter(function (q) { return q.id !== IDEA.id; }); persist(); } ideaClose(); return S.render(); }
    if (k === 'pclose') return pclose();
    if (k === 'ptog') { var id = b.dataset.x; if (PICK[id]) delete PICK[id]; else PICK[id] = 1; return paintPick(); }
    if (k === 'psave') { var c = cur(); if (c) { var keep = (c.inspo || []).filter(function (id2) { return PICK[id2]; }), add = Object.keys(PICK).filter(function (id2) { return keep.indexOf(id2) < 0; }); c.inspo = add.concat(keep); persist(); } pclose(); return S.setTab('profile'); }
  }, true);

  /* 23 Nov 2026: Video link -> words (video-words.js) keeps its result as a draft on the current account */
  /* 24 Nov 2026: the Video machine's "Your style" text (the AI's memory) lives on the account, synced like the rest */
  /* 25 Nov 2026 (Emmanuel: "I want to be able to edit my core, my style ... select a new style or type in a new style, and the old style
     is then unselected ... I have different accounts, so I want different styles for my different accounts"): each account keeps
     several named styles; one is picked (a.styleId) and is what the video machine writes with. The first version's single a.style
     becomes the first of them. */
  function styleList(a) { a = a || cur(); if (!a) return []; if (!Array.isArray(a.styles)) { a.styles = a.style ? [{id: 's1', name: 'My style', text: a.style}] : []; if (a.styles.length) a.styleId = 's1'; } return a.styles; }
  function styleCur(a) { a = a || cur(); var l = styleList(a); return l.filter(function (x) { return x.id === a.styleId; })[0] || l[0] || null; }
  function style(v) { var a = cur(); if (!a) return ''; var c = styleCur(a);
    if (v === undefined) return c ? c.text : (a.style || '');
    if (!c) { c = {id: 's' + Date.now().toString(36), name: 'My style', text: ''}; styleList(a).push(c); a.styleId = c.id; }
    c.text = String(v).slice(0, 4000); a.style = c.text; persist(); return c.text; }
  function styles() { var a = cur(); return a ? {list: styleList(a).map(function (x) { return {id: x.id, name: x.name, text: x.text, pockets: (x.pockets || []).slice()}; }), sel: (styleCur(a) || {}).id || ''} : {list: [], sel: ''}; }
  function styleUse(id) { var a = cur(); if (!a) return; if (styleList(a).some(function (x) { return x.id === id; })) { a.styleId = id; a.style = styleCur(a).text; persist(); } }
  function styleSave(o) { var a = cur(); if (!a || !o) return ''; var l = styleList(a), x = o.id && l.filter(function (y) { return y.id === o.id; })[0];
    if (!x) { x = {id: 's' + Date.now().toString(36)}; l.push(x); }
    x.name = String(o.name || '').trim().slice(0, 40) || ('Style ' + l.length); x.text = String(o.text || '').slice(0, 4000); if (o.pockets !== undefined) x.pockets = Array.isArray(o.pockets) ? pocketsIn(o.pockets.join('\n')) : pocketsIn(o.pockets); a.styleId = x.id; a.style = x.text; persist(); return x.id; }
  function styleDel(id) { var a = cur(); if (!a) return; a.styles = styleList(a).filter(function (x) { return x.id !== id; }); if (a.styleId === id) a.styleId = a.styles[0] ? a.styles[0].id : ''; a.style = (styleCur(a) || {}).text || ''; persist(); }
  function addDraft(txt) { var a = cur(); txt = String(txt || '').trim(); if (!a || !txt) return false; a.drafts = a.drafts || []; a.drafts.unshift({id: 'd' + Date.now().toString(36), text: txt.slice(0, 4000), ts: Date.now()}); persist(); DV = true; S.render(); return true; }
  /* the viral examples the AI learns from for this account: its own viral videos and its inspo videos (text on screen first) */
  /* 1 Dec 2026 (Emmanuel: "the more I feed it, the more it learns and actually does these texts really, really good, so that the things
     that are generated have higher potential to go viral ... if you have a smarter way to connect this ... just apply it"): the text
     brain, one path for Clip and Spoken.
     - Patterns, not transcripts: each viral video goes to the AI as its text on screen, its hook and the structure the AI already wrote
       when it was saved to the Swipe file (strategy steps + why it worked), instead of a raw cut of what is said. It copies the
       structure, never the words, and more videos fit.
     - The strongest first: your own viral videos, then the rest by views, so a bigger Swipe file gives better examples, not just more.
     - Pockets: each style keeps its topics / pain points (one per line). Each generation writes about ONE pocket (the one you pick, or
       the next one in turn), so a batch is focused instead of a blur of the whole style.
     - Wins: the texts you actually save (Clip parts, Spoken videos) are kept per account (the last 30) and sent back as "my taste":
       match this voice and level, never repeat. The saved text is your final version, so your edits are learned too. */
  function patOf(x, n) { var s = (Array.isArray(x.strategy) ? x.strategy : []).filter(Boolean).join(' → '), w = String(x.why || '').trim();
    return (s ? '[structure] ' + s + (w ? ' [why it worked] ' + w : '') : String(x.transcript || '')).slice(0, n); }
  function learnSet(own, sw, max, scrN, txN) {
    var seen = {}, ok = function (x) { var k = x && (x.id || x.link || x.hook || x.onscreen); if (!x || !(x.onscreen || x.hook || x.transcript || (Array.isArray(x.strategy) && x.strategy.length)) || seen[k]) return false; seen[k] = 1; return true; };
    var rest = (sw || []).filter(ok).map(function (x, i) { return {x: x, i: i}; }).sort(function (p, q) { return (Number(q.x.views) || 0) - (Number(p.x.views) || 0) || p.i - q.i; }).map(function (p) { return p.x; });
    return (own || []).slice(-10).reverse().filter(ok).concat(rest).slice(0, max || 30).map(function (x) {
      return {screen: String(x.onscreen || '').slice(0, scrN || 400), hook: String(x.hook || '').slice(0, 200), text: patOf(x, txN || 200), views: Number(x.views) || 0}; }); }
  function examplesOf(a, src, max, scrN, txN) { a = a || cur(); if (!a) return []; return learnSet(a.myViral || [], src || items(S.sw()), max || 30, scrN || 400, txN || 200); }
  function pockets(a) { a = a || cur(); var c = a && styleCur(a); return c && Array.isArray(c.pockets) ? c.pockets : []; }
  function pocketsIn(v) { return String(v || '').split(/\n|;/).map(function (x) { return x.replace(/^\s*[-•*·\d.)]+\s*/, '').trim().slice(0, 80); }).filter(Boolean).slice(0, 20); }
  function pocketUse(v) { var a = cur(); if (!a) return; a.pocket = String(v || ''); persist(); }
  function pocketSel(a) { a = a || cur(); var l = pockets(a), p = (a && a.pocket) || ''; return p === '*' || l.indexOf(p) >= 0 ? p : ''; }
  /* '' = take turns through the pockets, '*' = all of the style at once (as before), else that one pocket */
  function pocketNext(peek) { var a = cur(), l = pockets(a), p = pocketSel(a); if (!a || !l.length || p === '*') return ''; if (p) return p;
    var i = (a.pocketI || 0) % l.length; if (!peek) { a.pocketI = i + 1; persist(); } return l[i]; }
  var LASTPK = '';
  /* 3 Dec 2026 (Emmanuel: "this thing where it says I, you, general, funny ... I should be able to turn it on and off, because sometimes
     I just want the same thing for everything"): Point of view, Mix (as before, the default) or Same for all. One switch per account,
     shared by Clip and Spoken. Same for all = every text keeps the point of view and kind of text of the examples (with a locked Swipe
     video, that video's), told to the AI as the first rule of the brief, and Clip stops asking for a different style per part. */
  function mixOn(a) { a = a || cur(); return !a || a.povMix !== false; }
  function mixSet(on) { var a = cur(); if (!a) return; if (on) delete a.povMix; else a.povMix = false; persist(); }
  var POV_RULE = 'ONE POINT OF VIEW FOR THE WHOLE BATCH: every text uses the same point of view and the same kind of text as the viral examples (if they mix, the one most of them use; with no examples, the way I talk below). Never switch between "I", "you" and general statements, or between confessions, tips and jokes, from one text to the next. The texts differ only in their moment or topic.\n\n';
  function povRow(attr) { var on = mixOn();
    var b = function (v, lbl, a) { return '<button class="pill' + (a ? ' acc' : '') + '" ' + attr + '="pov" data-id="' + v + '" aria-pressed="' + a + '">' + (a ? '✓ ' : '') + esc(lbl) + '</button>'; };
    return '<div class="vm-row2"><span class="vm-l2">' + esc(t('povL')) + '</span></div><div class="vm-chips vm-plc vm-pov" role="group" aria-label="' + esc(t('povL')) + '">' + b('mix', t('povMix'), on) + b('one', t('povOne'), !on) + '</div>' +
      '<p class="note vm-povn">' + esc(t(on ? 'povMixN' : 'povOneN')) + '</p>'; }
  function brief(pk) { var a = cur(); if (!a) return ''; var p = pk === undefined ? pocketNext() : pk; LASTPK = p || '';
    var head = (mixOn(a) ? '' : POV_RULE) + (p ? 'TOPIC FOR THIS BATCH: ' + p + '\n(Write every text about this one pocket of my niche. The rest below is who I am and how I sound.)\n\n' : '');
    var body = String(style() || '').slice(0, 2300 - head.length), wins = a.wins || [], room = 2950 - head.length - body.length, tail = '';
    var ws = wins.filter(function (w) { return p && w.p === p; }).concat(wins.filter(function (w) { return !p || w.p !== p; }));
    if (ws.length && room > 160) { tail = '\n\nTexts I already made and kept (my taste: match this voice and level, never repeat or reword them):';
      ws.some(function (w) { var l = '\n- ' + String(w.t).replace(/\s*\n+\s*/g, ' / ').slice(0, 200); if (tail.length + l.length > room) return true; tail += l; return false; }); }
    return head + body + tail; }
  function lastPk() { return LASTPK; }
  function win(text, src, pk) { var a = cur(); text = String(text || '').trim().slice(0, 300); if (!a || !text) return;
    a.wins = (a.wins || []).filter(function (w) { return w.t !== text; }); a.wins.unshift({t: text, s: src || '', p: pk || '', ts: Date.now()}); a.wins = a.wins.slice(0, 30); persist();  if (!/^like/.test(src || '')) sig('save', text, src, true); }
  /* the pocket chips under My style (Clip and Spoken share them); attr is that screen's data attribute */
  function pocketRow(attr) { var a = cur(), l = pockets(a); if (!l.length) return ''; var p = pocketSel(a), nx = pocketNext(true);
    var b = function (v, lbl) { var on = p === v; return '<button class="pill' + (on ? ' acc' : '') + '" ' + attr + '="pk" data-id="' + esc(v) + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(lbl) + '</button>'; };
    return '<div class="vm-row2"><span class="vm-l2">' + esc(t('topic')) + '</span></div><div class="vm-chips vm-plc">' + b('', t('rotate') + (!p && nx ? ' · ' + nx : '')) + b('*', t('allTopics')) + l.map(function (x) { return b(x, x); }).join('') + '</div>'; }
  function pocketField(id, x) { return '<label class="vm-l2" for="' + id + '">' + esc(t('pocketsL')) + '</label><textarea id="' + id + '" class="vm-tx" rows="4" placeholder="' + esc(t('pocketsPh')) + '">' + esc(((x && x.pockets) || []).join('\n')) + '</textarea>'; }
  /* 1 Dec 2026, night (Emmanuel: "so then I can just like stuff, and then it saves it ... I can look at the stuff that I actually liked,
     and saved ... just the text ... everyone who uses my app ... gets saved in our collective knowledge ... just me, the admin"):
     ♥ on a text in Clip and Spoken. Only the words are kept, never a video, photo or thumbnail.
     - Yours: liked texts stay on the account (a.liked, synced with the rest, only you can read it). A like is also a win, so the text
       brain sends it back as your taste next time, like a saved text. Unlike takes it out of both.
     - The app owner's view: each like and each saved text is also one row in studio_text_likes (text, Clip or Spoken, like or save).
       Row Level Security: everyone can add and remove only their own rows; only the app owner (is_app_owner) can read everyone's. The
       owner sees each text with how many people liked or saved it, no names. It never goes into anyone's generation.
       Needs supabase/proposals/studio_text_likes_20261201.sql run once; until then nothing breaks, the owner view says so. */
  function likedL(a) { a = a || cur(); if (!a) return []; if (!Array.isArray(a.liked)) a.liked = []; return a.liked; }
  function likeKey(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 600); }
  function isLiked(text) { var k = likeKey(text); return !!k && likedL().some(function (x) { return x.t === k; }); }
  function sig(kind, text, src, on) { var k = likeKey(text); if (!SB || !UID || !k) return;
    try { var q = on ? SB.from('studio_text_likes').upsert({user_id: UID, kind: kind, src: src === 'spoken' ? 'spoken' : 'clip', text: k}, {onConflict: 'user_id,kind,text_hash', ignoreDuplicates: true})
      : SB.from('studio_text_likes').delete().eq('user_id', UID).eq('kind', kind).eq('text', k);
      q.then(function () { }, function () { }); } catch (e) { } }
  function like(text, src, pk) { var a = cur(), k = likeKey(text); if (!a || !k) return false; var l = likedL(a), on = !l.some(function (x) { return x.t === k; });
    if (on) { l.unshift({t: k, s: src === 'spoken' ? 'spoken' : 'clip', p: pk || '', ts: Date.now()}); a.liked = l.slice(0, 300); win(k, 'like-' + (src || ''), pk); }
    else { a.liked = l.filter(function (x) { return x.t !== k; }); a.wins = (a.wins || []).filter(function (w) { return !(w.t === k.slice(0, 300) && /^like/.test(w.s || '')); }); persist(); }
    sig('like', k, src, on); S.toast(t(on ? 'likedT' : 'unlikedT')); return on; }
  function likeBtn(attr, val, text, extra) { var on = isLiked(text); return '<button class="vm-lk' + (on ? ' on' : '') + '" ' + attr + '="like" ' + val + ' aria-pressed="' + on + '" aria-label="' + esc(t(on ? 'unlikeA' : 'likeA')) + '"' + (extra || '') + '>' + (on ? '♥' : '♡') + '</button>'; }
  function likesPill(attr) { var n = likedL().length; return '<button class="pill vm-lkp" ' + attr + '="liked" aria-label="' + esc(t('libT')) + '">♥' + (n ? ' ' + n : '') + '</button>'; }
  var LIB = 'liked';
  function libOpen(tab) { LIB = tab || LIB || 'liked'; var a = cur(); if (!a) return;
    var row = function (x, i, kind) { return '<div class="lk-row"><p>' + esc(x.t).replace(/ \/ /g, '<br>') + '</p><div class="lk-meta"><small>' + esc((x.s === 'spoken' || /spoken/.test(x.s || '') ? 'Spoken' : 'Clip') + (x.p ? ' · ' + x.p : '')) + '</small>' +
      '<button class="pill" data-lib="copy" data-k="' + kind + '" data-i="' + i + '">' + esc(t('copyTx')) + '</button>' + (kind === 'liked' ? '<button class="pill" data-lib="unlike" data-i="' + i + '" aria-label="' + esc(t('unlikeA')) + '">♥ ✕</button>' : '') + '</div></div>'; };
    var saved = (a.wins || []).filter(function (w) { return !/^like/.test(w.s || ''); });
    var tabs = '<div class="vm-chips lk-tabs" role="group"><button class="pill' + (LIB === 'liked' ? ' acc' : '') + '" data-lib="tab" data-k="liked" aria-pressed="' + (LIB === 'liked') + '">♥ ' + esc(t('libLiked')) + ' · ' + likedL(a).length + '</button>' +
      '<button class="pill' + (LIB === 'saved' ? ' acc' : '') + '" data-lib="tab" data-k="saved" aria-pressed="' + (LIB === 'saved') + '">' + esc(t('libSaved')) + ' · ' + saved.length + '</button>' +
      (OWN ? '<button class="pill' + (LIB === 'all' ? ' acc' : '') + '" data-lib="tab" data-k="all" aria-pressed="' + (LIB === 'all') + '">' + esc(t('libAll')) + '</button>' : '') + '</div>';
    var body = LIB === 'all' ? '<div id="lkAll"><p class="note">' + esc(t('libWait')) + '</p></div>'
      : LIB === 'saved' ? (saved.length ? saved.map(function (x, i) { return row(x, i, 'saved'); }).join('') : '<p class="note">' + esc(t('libNoSaved')) + '</p>')
      : (likedL(a).length ? likedL(a).map(function (x, i) { return row(x, i, 'liked'); }).join('') : '<p class="note">' + esc(t('libNoLiked')) + '</p>');
    S.dlg('<h2>' + esc(t('libT')) + '</h2>' + tabs + '<div class="lk-list">' + body + '</div><p class="note">' + esc(LIB === 'all' ? t('libAllNote') : t('libNote')) + '</p><div class="btns"><button class="btn pri" data-lib="close">' + esc(t('libDone')) + '</button></div>');
    if (LIB === 'all') allLoad(); }
  var OWN = false;
  function ownCheck() { if (!SB || !UID) return; SB.rpc('is_app_owner').then(function (r) { OWN = !!(r && r.data === true); }, function () { }); }
  var ALL = [];
  function allLoad() { var box = D.getElementById('lkAll'); if (!box || !SB) return;
    SB.from('studio_text_likes').select('text,kind,src,user_id,created_at').order('created_at', {ascending: false}).limit(1000).then(function (r) {
      box = D.getElementById('lkAll'); if (!box) return;
      if (r && r.error) { box.innerHTML = '<p class="note">' + esc(t(/does not exist|schema cache|relation/i.test(r.error.message || '') ? 'libNoTable' : 'libFail')) + '</p>'; return; }
      var g = {}, order = []; (r.data || []).forEach(function (x) { var k = x.text; if (!g[k]) { g[k] = {t: k, likes: {}, saves: {}, src: {}, ts: x.created_at}; order.push(k); } (x.kind === 'save' ? g[k].saves : g[k].likes)[x.user_id] = 1; g[k].src[x.src] = 1; });
      ALL = order.map(function (k) { var o = g[k]; return {t: o.t, l: Object.keys(o.likes).length, s: Object.keys(o.saves).length, src: Object.keys(o.src).map(function (s) { return s === 'spoken' ? 'Spoken' : 'Clip'; }).join(' · ')}; })
        .sort(function (p, q) { return (q.l + q.s) - (p.l + p.s); });
      box.innerHTML = ALL.length ? ALL.map(function (x, i) { return '<div class="lk-row"><p>' + esc(x.t) + '</p><div class="lk-meta"><small>' + esc(x.src) + ' · ♥ ' + x.l + ' · ' + esc(t('libSavedN')) + ' ' + x.s + '</small><button class="pill" data-lib="copy" data-k="all" data-i="' + i + '">' + esc(t('copyTx')) + '</button></div></div>'; }).join('') : '<p class="note">' + esc(t('libNoAll')) + '</p>';
    }, function () { var b2 = D.getElementById('lkAll'); if (b2) b2.innerHTML = '<p class="note">' + esc(t('libFail')) + '</p>'; }); }
  D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lib]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    var k = b.dataset.lib, a = cur(), i = +b.dataset.i;
    if (k === 'close') { S.dlgClose(); return; }
    if (k === 'tab') return libOpen(b.dataset.k);
    if (k === 'unlike') { var x = likedL(a)[i]; if (x) { like(x.t, x.s, x.p); W0.forEach(function (f) { try { f(); } catch (e2) { } }); } return libOpen('liked'); }
    if (k === 'copy') { var src = b.dataset.k === 'all' ? ALL : b.dataset.k === 'saved' ? (a.wins || []).filter(function (w) { return !/^like/.test(w.s || ''); }) : likedL(a), y = src[i]; if (!y) return;
      var done = function () { b.textContent = t('copiedTx'); }; try { navigator.clipboard.writeText(y.t.replace(/ \/ /g, '\n')).then(done, function () { }); } catch (e3) { } }
  }, true);
  var W0 = [];   /* screens that draw ♥ (Clip, Spoken) ask to be redrawn when a like is removed in the list */
  function onLikes(f) { if (typeof f === 'function') W0.push(f); }
  window.StudioAcc = {cur: cur, save: persist, examplesOf: examplesOf, brief: brief, lastPk: lastPk, win: win, pockets: pockets, pocketUse: pocketUse, pocketRow: pocketRow, mixOn: mixOn, mixSet: mixSet, povRow: povRow, pocketField: pocketField, like: like, isLiked: isLiked, likeBtn: likeBtn, likesPill: likesPill, libOpen: libOpen, onLikes: onLikes, render: render, items: items, addBtn: addBtn, addTo: addTo, cloud: cloud, addDraft: addDraft, style: style, styles: styles, styleUse: styleUse, styleSave: styleSave, styleDel: styleDel};
  if (S.tab() === 'profile') S.render();
  /* 30 Nov 2026, evening: Home's shortcut bubbles open studio/#rec (the Spoken camera, on the next text not filmed yet) and studio/#broll */
  (function deep() {
    var h = (location.hash || '').slice(1); if (h !== 'rec' && h !== 'broll' && h !== 'spoken' && h !== 'clip') return;   /* 1 Dec 2026: + spoken, clip */
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    /* Studio draws itself once its cards are loaded: wait for that (and for spoken.js), then open the place */
    var go = function (n) { if (document.documentElement.classList.contains('mlocked')) return setTimeout(function () { go(n); }, 300);   /* 3 Dec 2026: members only (member.js): nothing opens behind the lock */
      var ready = cur() && S.sw().length && ((h !== 'rec' && h !== 'spoken') || window.StudioSpoken);
      if (!ready && n < 30) return setTimeout(function () { go(n + 1); }, 150);
      PT0 = false; PT = (h === 'rec' || h === 'spoken') && window.StudioSpoken ? 'spoken' : 'broll'; RM = false; DV = false; S.setTab('profile');
      if (h === 'rec' && PT === 'spoken') setTimeout(function () { if (window.StudioSpoken && StudioSpoken.open) StudioSpoken.open(); }, 250); };
    setTimeout(function () { go(0); }, 0);
  })();
})();
