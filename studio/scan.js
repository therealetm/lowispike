/* studio/scan.js (31 Dec 2026): "Scan yourself". One tap, then the phone takes the pictures by itself while the person turns the head:
   face from five sides, teeth, eyes, skin; if they like also the whole body, a hand, scars and tattoos. Emmanuel, 31 Dec 2026: "They click on
   once and then it just takes a picture, and then you just move it around the body, almost like a 3D scan, and then afterwards they can just
   copy, you know, to [the assistant] ... They don't even have to save the picture."
   - The pictures lie with the person's other photos (studio-mcp me_add / me_set scan) and go along with every AI video at once.
   - One more tap takes them to the person's assistant, which draws a character sheet from them (studio-ai "sheet"). It comes back by
     itself and counts only after "That is me"; "Something is wrong" sends it back with what is wrong.
   - 31 Dec 2026, night (Emmanuel: "it's not getting right. So let the person also be able to do it manually"): every picture is a tile of its
     own. A tap opens it: take it by hand, pick one from the phone, or delete it. The automatic scan offers the same when it gets stuck.
   Rules: scan-core.js. Face finder, store: studio/me.js (StudioMe.kit). Style: scan.css (.ys-). Opens only by a tap on data-ys="open". */
(function (W, D) {
  'use strict';
  var C = W.StudioScanCore, K = W.StudioConnectCore, S = W.STUDIO, P = W.StudioPages, ME = W.StudioMe; if (!C || !K || !S || !P || !ME || !ME.kit || W.StudioScan) return;
  var KIT = ME.kit, PG = 'scan', ONE = 'scanone', CAM = 'scancam', RKEY = 'lowi.studio.scan.v1', LI = {de: 1, es: 2}[K.langOf(S.L)] || 0, esc = S.esc;
  var T = {
    title: ['Scan yourself', 'Scann dich', 'Escanéate'],
    lead: ['So your teeth, eyes and skin are really yours.', 'Damit Zähne, Augen und Haut wirklich deine sind.', 'Para que tus dientes, ojos y piel sean de verdad los tuyos.'],
    how: ['Tap once and turn your head. The phone takes every picture by itself, in about a minute.', 'Einmal tippen und den Kopf drehen. Das Handy macht jedes Bild von selbst, in etwa einer Minute.', 'Toca una vez y gira la cabeza. El móvil hace cada foto solo, en más o menos un minuto.'],
    start: ['Start the scan', 'Scan starten', 'Empezar'], priv: ['Only you, no filter, by a window. The pictures are private and go only into your own videos. You can delete them here at any time.', 'Nur du, ohne Filter, am Fenster. Die Bilder sind privat und nur für deine eigenen Videos. Du kannst sie hier jederzeit löschen.', 'Solo tú, sin filtro, junto a una ventana. Las fotos son privadas y solo sirven para tus propios vídeos. Puedes borrarlas aquí cuando quieras.'],
    from18: ['The scan works from 18.', 'Der Scan geht ab 18.', 'El escaneo funciona a partir de los 18.'],
    cardN: ['Real teeth, eyes and skin in your videos', 'Echte Zähne, Augen und Haut in deinen Videos', 'Dientes, ojos y piel reales en tus vídeos'], cardS: ['Scanned. Your videos use it.', 'Gescannt. Deine Videos nutzen es.', 'Escaneado. Tus vídeos lo usan.'], cardY: ['Your character sheet is here. Is it you?', 'Dein Charakterblatt ist da. Bist du das?', 'Tu hoja de personaje está aquí. ¿Eres tú?'], cardOk: ['Character sheet ready', 'Charakterblatt fertig', 'Hoja de personaje lista'],
    pics: ['Your pictures', 'Deine Bilder', 'Tus fotos'], tapDel: ['Tap a picture to change it.', 'Tippe ein Bild an, um es zu ändern.', 'Toca una foto para cambiarla.'], sure: ['Delete?', 'Löschen?', '¿Borrar?'], again: ['Scan again', 'Neu scannen', 'Escanear otra vez'],
    more: ['Even more like you', 'Noch mehr wie du', 'Aún más como tú'], body: ['Whole body', 'Ganzer Körper', 'Cuerpo entero'], hands: ['Your hand', 'Deine Hand', 'Tu mano'], marks: ['Scars, moles, tattoos', 'Narben, Muttermale, Tattoos', 'Cicatrices, lunares, tatuajes'],
    sheet: ['Your character sheet', 'Dein Charakterblatt', 'Tu hoja de personaje'], sheetL: ['{n} draws one picture that shows you from every side. Every video is made from it.', '{n} zeichnet ein Bild, das dich von allen Seiten zeigt. Daraus entsteht jedes Video.', '{n} dibuja una imagen que te muestra por todos los lados. Cada vídeo sale de ella.'],
    go: ['Copy to {n}', 'Zu {n} kopieren', 'Copiar a {n}'], goS: ['Copies the job and opens {n}. Your pictures are in it.', 'Kopiert den Auftrag und öffnet {n}. Deine Bilder sind schon drin.', 'Copia el encargo y abre {n}. Tus fotos ya van dentro.'],
    s1: ['Copied, {n} is open', 'Kopiert, {n} ist offen', 'Copiado, {n} está abierto'], s2: ['In {n}: paste it and send', 'In {n}: einfügen und senden', 'En {n}: pégalo y envíalo'], s3: ['The sheet comes here by itself', 'Das Blatt kommt von selbst hierher', 'La hoja llega aquí sola'], away: ['You can close this page.', 'Du kannst die Seite schließen.', 'Puedes cerrar esta página.'],
    copy2: ['Copy again', 'Nochmal kopieren', 'Copiar otra vez'], stop: ['Stop', 'Stopp', 'Parar'], own: ['{n} only showed it in the chat? Save it there, then add it:', '{n} hat es nur im Chat gezeigt? Dort sichern, dann hier dazu:', '¿{n} solo la mostró en el chat? Guárdala allí y añádela:'], ownB: ['Add the picture', 'Bild hinzufügen', 'Añadir la imagen'],
    isYou: ['Is this you?', 'Bist du das?', '¿Eres tú?'], cmp: ['Look at the teeth and the eyes first. Below are your real ones.', 'Schau zuerst auf Zähne und Augen. Darunter sind deine echten.', 'Mira primero los dientes y los ojos. Debajo están los tuyos de verdad.'], yes: ['That is me', 'Das bin ich', 'Soy yo'], no: ['Something is wrong', 'Etwas stimmt nicht', 'Algo está mal'],
    what: ['What is wrong?', 'Was stimmt nicht?', '¿Qué está mal?'], back: ['Send it back to {n}', 'Zurück zu {n}', 'Devolver a {n}'], wTeeth: ['Teeth', 'Zähne', 'Dientes'], wEyes: ['Eyes', 'Augen', 'Ojos'], wSkin: ['Skin', 'Haut', 'Piel'], wHair: ['Hair, beard', 'Haare, Bart', 'Pelo, barba'], wEars: ['Ears', 'Ohren', 'Orejas'], wFace: ['Face', 'Gesicht', 'Cara'], wBody: ['Body', 'Körper', 'Cuerpo'],
    using: ['Every new video uses it, together with your real close pictures.', 'Jedes neue Video nutzt es, zusammen mit deinen echten Nahbildern.', 'Cada vídeo nuevo la usa, junto con tus primeros planos reales.'], redo: ['Make a new one', 'Neu machen', 'Hacer otra'], delSh: ['Delete the sheet', 'Blatt löschen', 'Borrar la hoja'], delAll: ['Delete the whole scan', 'Ganzen Scan löschen', 'Borrar todo el escaneo'],
    saving: ['Saving your pictures …', 'Deine Bilder werden gespeichert …', 'Guardando tus fotos …'], busy: ['One moment …', 'Einen Moment …', 'Un momento …'],
    eSave: ['The pictures could not be saved. They are still here.', 'Die Bilder konnten nicht gespeichert werden. Sie sind noch da.', 'No se pudieron guardar las fotos. Siguen aquí.'], eLoad: ['Your pictures could not be loaded.', 'Deine Bilder konnten nicht geladen werden.', 'No se pudieron cargar tus fotos.'], retry: ['Try again', 'Nochmal versuchen', 'Intentar otra vez'],
    eCam: ['The camera is off for this app. Allow it in the phone\u2019s settings, then try again.', 'Die Kamera ist für diese App aus. Erlaube sie in den Einstellungen vom Handy, dann nochmal.', 'La cámara está desactivada para esta app. Actívala en los ajustes del móvil e inténtalo otra vez.'], old: ['No sheet came back. Tap the button to try again.', 'Es kam kein Blatt zurück. Tipp auf den Knopf und versuch es nochmal.', 'No llegó ninguna hoja. Toca el botón para intentarlo otra vez.'], eLink: ['The job could not be made ready. Tap again.', 'Der Auftrag war noch nicht bereit. Tipp nochmal.', 'El encargo aún no estaba listo. Toca otra vez.'],
    msg: ['Please make my character sheet. My photos and everything you need are here: {u}', 'Bitte mach mein Charakterblatt. Meine Fotos und alles, was du brauchst, sind hier: {u}', 'Haz mi hoja de personaje, por favor. Mis fotos y todo lo que necesitas están aquí: {u}'],
    /* in the camera */
    wait: ['Getting ready …', 'Gleich geht es los …', 'Preparando …'], noface: ['Look into the camera', 'Schau in die Kamera', 'Mira a la cámara'], dark: ['Too dark. Go to a window.', 'Zu dunkel. Geh ans Fenster.', 'Muy oscuro. Ve junto a una ventana.'], near: ['Come closer', 'Komm näher', 'Acércate'], nearer: ['Even closer', 'Noch näher', 'Más cerca'], farther: ['A little back', 'Etwas zurück', 'Un poco atrás'], front: ['Look straight ahead', 'Schau geradeaus', 'Mira de frente'], still: ['Hold still', 'Stillhalten', 'No te muevas'],
    turnL: ['Turn your head slowly to the left', 'Dreh den Kopf langsam nach links', 'Gira la cabeza despacio a la izquierda'], turnR: ['Now slowly to the right', 'Jetzt langsam nach rechts', 'Ahora despacio a la derecha'], smile: ['Smile and show your teeth', 'Lächle und zeig die Zähne', 'Sonríe y enseña los dientes'], open: ['Open your mouth wide', 'Mund weit auf', 'Abre mucho la boca'], eyes: ['Eyes wide open', 'Augen weit auf', 'Abre bien los ojos'],
    ding: ['It dings with every picture.', 'Bei jedem Bild macht es Ding.', 'Suena con cada foto.'], take: ['Take it myself', 'Selbst aufnehmen', 'La hago yo'], skip: ['Skip', 'Überspringen', 'Saltar'], fin: ['Done', 'Fertig', 'Listo'],
    lost: ['Turn back a little', 'Ein Stück zurückdrehen', 'Vuelve un poco'],
    /* by hand */
    hand: ['Take each picture myself', 'Jedes Bild selbst machen', 'Hacer cada foto yo'], rest: ['Take the missing ones ({x})', 'Fehlende aufnehmen ({x})', 'Hacer las que faltan ({x})'], fromPh: ['Choose from my photos', 'Aus meinen Fotos wählen', 'Elegir de mis fotos'], del: ['Delete this picture', 'Dieses Bild löschen', 'Borrar esta foto'],
    need: ['Still missing for your character sheet: {x}', 'Für dein Charakterblatt fehlt noch: {x}', 'Para tu hoja de personaje falta: {x}'], use: ['Use it', 'Nehmen', 'Usarla'], once: ['Once more', 'Nochmal', 'Otra vez'], flip: ['Other camera', 'Andere Kamera', 'Otra cámara'], good: ['Is it good?', 'Ist es gut?', '¿Está bien?'],
    cnt: ['It counts down first, so you have time to turn.', 'Es zählt erst runter, damit du dich drehen kannst.', 'Primero cuenta atrás, para que puedas girarte.'], big: ['Exactly what you see is kept.', 'Genau das, was du siehst, bleibt.', 'Se guarda justo lo que ves.'], eShot: ['That picture stayed dark. Once more, please.', 'Das Bild blieb dunkel. Bitte nochmal.', 'La foto salió oscura. Otra vez, por favor.'],
    'x-half-left': ['Turn your head a little to your left', 'Dreh den Kopf etwas nach links', 'Gira un poco la cabeza a tu izquierda'], 'x-side-left': ['Turn your head all the way to your left', 'Dreh den Kopf ganz nach links', 'Gira toda la cabeza a tu izquierda'], 'x-half-right': ['Turn your head a little to your right', 'Dreh den Kopf etwas nach rechts', 'Gira un poco la cabeza a tu derecha'], 'x-side-right': ['Turn your head all the way to your right', 'Dreh den Kopf ganz nach rechts', 'Gira toda la cabeza a tu derecha'],
    'x-teeth': ['Smile wide and go close to your teeth', 'Lächle breit und geh nah an die Zähne', 'Sonríe mucho y acércate a los dientes'], 'x-teeth-open': ['Open your mouth wide and go close', 'Mund weit auf und nah ran', 'Abre mucho la boca y acércate'], 'x-eyes': ['Go close, both eyes in the picture', 'Geh nah ran, beide Augen im Bild', 'Acércate, con los dos ojos en la foto'], 'x-skin-left': ['Your left cheek, close', 'Deine linke Wange, ganz nah', 'Tu mejilla izquierda, de cerca'], 'x-skin-right': ['Your right cheek, close', 'Deine rechte Wange, ganz nah', 'Tu mejilla derecha, de cerca'],
    b0: ['Lean the phone against something and step back until your feet are in the picture. Normal clothes.', 'Lehn das Handy an und geh zurück, bis deine Füße im Bild sind. Normale Kleidung.', 'Apoya el móvil y aléjate hasta que se vean tus pies. Ropa normal.'], b1: ['Face the phone', 'Schau zum Handy', 'Mira al móvil'], b2: ['Turn sideways', 'Dreh dich zur Seite', 'Ponte de lado'], b3: ['Turn your back', 'Dreh dich um', 'Ponte de espaldas'],
    h1: ['Hold the back of your hand in front of the camera', 'Halt deinen Handrücken vor die Kamera', 'Pon el dorso de la mano ante la cámara'], h2: ['Now the palm', 'Jetzt die Innenseite', 'Ahora la palma'], m1: ['Go close to it, then tap.', 'Geh nah ran, dann tippen.', 'Acércate y toca.'], mBtn: ['Take the picture', 'Bild machen', 'Hacer la foto'], count: ['{i} of {x}', '{i} von {x}', '{i} de {x}']
  };
  var NAME = {front: ['Front', 'Vorne', 'De frente'], 'half-left': ['Left', 'Links', 'Izquierda'], 'side-left': ['Left side', 'Linke Seite', 'Lado izquierdo'], 'half-right': ['Right', 'Rechts', 'Derecha'], 'side-right': ['Right side', 'Rechte Seite', 'Lado derecho'], smile: ['Smile', 'Lächeln', 'Sonrisa'], teeth: ['Teeth', 'Zähne', 'Dientes'], 'teeth-open': ['Mouth open', 'Mund auf', 'Boca abierta'], eyes: ['Eyes', 'Augen', 'Ojos'],
    'skin-left': ['Skin, left', 'Haut links', 'Piel izq.'], 'skin-right': ['Skin, right', 'Haut rechts', 'Piel der.'], 'body-front': ['Body, front', 'Körper vorne', 'Cuerpo'], 'body-side': ['Body, side', 'Körper Seite', 'De lado'], 'body-back': ['Body, back', 'Körper hinten', 'Espalda'], 'hand-back': ['Hand', 'Hand', 'Mano'], 'hand-palm': ['Palm', 'Handfläche', 'Palma'], 'mark-1': ['Mark 1', 'Merkmal 1', 'Marca 1'], 'mark-2': ['Mark 2', 'Merkmal 2', 'Marca 2'], 'mark-3': ['Mark 3', 'Merkmal 3', 'Marca 3'], 'mark-4': ['Mark 4', 'Merkmal 4', 'Marca 4']};
  function t(k, o) { o = o || {}; o.n = K.HELPER.name; return T[k][LI].replace(/\{(\w+)\}/g, function (m, x) { return o[x] == null ? '' : String(o[x]); }); }
  /* what to do for one picture taken by hand */
  var DO = {front: 'front', smile: 'smile', 'body-front': 'b1', 'body-side': 'b2', 'body-back': 'b3', 'hand-back': 'h1', 'hand-palm': 'h2'};
  function todo(k) { return DO[k] || (T['x-' + k] ? 'x-' + k : 'm1'); }
  function nm(k) { return (NAME[k] || [k, k, k])[LI]; }
  function get() { var o = null; try { o = JSON.parse(W.localStorage.getItem(RKEY) || 'null'); } catch (e) { } return o && o.body && Date.now() - o.at < 36 * 3600e3 ? o : null; }
  function keep(v) { try { if (v) W.localStorage.setItem(RKEY, JSON.stringify(v)); else W.localStorage.removeItem(RKEY); } catch (e) { } }
  function scan() { var m = KIT.state(); return m && m.scan || {shots: [], sheet: null, draft: null}; }
  function gate() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return true; } return false; }

  /* ---------- the errand: the sheet ---------- */
  var AC = null, SEND = 0, LINK = '', ASK = null, MSG = '', RED = '', SURE = '', WRONG = null, NEW = [], ONLY = false, KEY = '', SAVING = false, LOADED = false;
  function send() {
    var r = get(); if (!r || AC) return; var my = ++SEND, ac = AC = W.AbortController ? new AbortController() : {signal: undefined, abort: function () { }};
    S.pack(r.body, ac.signal).then(function () { if (my !== SEND) return; AC = null; keep(null); MSG = ''; KIT.load(true).then(paint, paint); }, function (e) {
      if (my !== SEND) return; AC = null; if (e && e.name === 'AbortError') return; var m = String(e && e.message || '');
      if (/^(helper_failed|stopped|ai_failed)$/.test(m)) { keep(null); if (m !== 'stopped') RED = 'old'; } else if (/^(helper_full|helper_day)$/.test(m) && W.StudioHelper) MSG = W.StudioHelper.why(e); paint();
    });
  }
  function end() { SEND++; if (AC) { try { AC.abort(); } catch (e) { } AC = null; } keep(null); }
  function link() { if (LINK) return Promise.resolve(LINK); if (!W.StudioHelper || !W.StudioHelper.pass) return Promise.resolve(''); if (!ASK) ASK = W.StudioHelper.pass().then(function (u) { LINK = u || ''; ASK = null; return LINK; }, function () { ASK = null; return ''; }); return ASK; }
  function go(e, wrong) {
    if (gate()) return e.preventDefault(); if (!LINK) { e.preventDefault(); RED = 'eLink'; paint(); return link(); }
    if (!get()) { keep({at: Date.now(), body: {action: 'sheet', wrong: wrong || '', n: Date.now()}}); }
    RED = ''; MSG = ''; WRONG = null; if (S.copy) S.copy(t('msg', {u: LINK})); send(); if (W.StudioHandoff && W.StudioHandoff.app) W.StudioHandoff.app(e); setTimeout(paint, 60);
  }

  /* ---------- the page ---------- */
  function body(id) { var el = P.get(id); return el ? el.querySelector('.st-pg-b') : null; }
  function btn(k, label, cls, extra) { return '<button type="button" class="ld-btn ld-btn--block ' + (cls || 'ld-btn--glass') + '" data-ys="' + k + '"' + (extra || '') + '><span>' + esc(label) + '</span></button>'; }
  function goBtn(label, k, cls) { return '<a class="ld-btn ld-btn--block ' + (cls || 'ld-btn--primary') + '" data-ys="' + (k || 'go') + '" href="' + esc(K.HELPER.open) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span></a>'; }
  function quiet(k, label) { return '<button type="button" class="st-quiet' + (SURE === k ? ' is-sure' : '') + '" data-ys="' + k + '">' + esc(SURE === k ? t('sure') : label) + '</button>'; }
  function red(k, again) { return W.LowiNotice && W.LowiNotice.box ? W.LowiNotice.box({text: t(k), button: t('retry'), attr: 'data-ys="' + again + '"'}) : '<p role="alert">' + esc(t(k)) + '</p>' + btn(again, t('retry')); }
  function sec(hue, h, inner) { return '<section class="ys-s bx-t bx-k-' + hue + '">' + (h ? '<h2 class="ys-h">' + esc(h) + '</h2>' : '') + inner + '</section>'; }
  function img(x) { return '<img alt="" src="' + esc(x.url) + '"' + (C.CUT.indexOf(x.k) >= 0 ? ' class="is-cut"' : '') + '>'; }
  function grid(l) { return '<div class="ys-grid">' + l.map(function (x) { return '<figure class="ys-pic">' + img(x) + '<span>' + esc(nm(x.k)) + '</span></figure>'; }).join('') + '</div>'; }
  /* every picture of the face has its place, also the one that is not there yet */
  function slots(l, tap) {
    var by = {}; l.forEach(function (x) { by[x.k] = x; }); return '<div class="ys-grid">' + C.ALL.filter(function (k) { return by[k] || C.FACE.indexOf(k) >= 0; }).map(function (k) { var x = by[k];
      return '<button type="button" class="ys-pic' + (x ? '' : ' is-none') + '" data-ys="pic" data-k="' + k + '"' + (tap ? '' : ' disabled') + '>' + (x ? img(x) : '') + '<i aria-hidden="true">+</i><span>' + esc(nm(k)) + '</span></button>'; }).join('') + '</div>';
  }
  function closeUps(c) { return c.shots.filter(function (x) { return /^(teeth|teeth-open|eyes)$/.test(x.k); }); }
  function shown(c) { return NEW.length ? C.merge(c.shots, NEW.map(function (x) { return {k: x.k, name: x.name || 'new', url: x.url}; }), ONLY) : C.clean(c.shots); }
  function sheetHTML(c, l) {
    var r = get(), d = c.draft, o = MSG ? '<p class="cx-msg is-on" role="status">' + esc(MSG) + '</p>' : '';
    if (d && !r) {
      var W1 = ['Teeth', 'Eyes', 'Skin', 'Hair', 'Ears', 'Face', 'Body'];
      o = '<img class="ys-sheet" alt="' + esc(t('sheet')) + '" src="' + esc(d.url) + '">' + (WRONG ? '<p class="ys-lead">' + esc(t('what')) + '</p><div class="ys-chips">' + W1.map(function (k) { var on = WRONG.indexOf(k) >= 0; return '<button type="button" data-ys="w" data-k="' + k + '" class="' + (on ? 'is-on' : '') + '" aria-pressed="' + on + '">' + esc(t('w' + k)) + '</button>'; }).join('') + '</div>' + (WRONG.length ? goBtn(t('back'), 'back') : '')
        : '<p class="ys-note">' + esc(t('cmp')) + '</p>' + grid(closeUps(c)) + btn('yes', t('yes'), 'ld-btn--primary') + btn('no', t('no')));
      return sec('teal', t('isYou'), o);
    }
    if (r) return sec('teal', t('sheet'), '<ol class="sh-st"><li class="is-ok"><i aria-hidden="true">✓</i><span>' + esc(t('s1')) + '</span></li><li><i aria-hidden="true">2</i><span>' + esc(t('s2')) + '</span></li><li><i aria-hidden="true">3</i><span>' + esc(t('s3')) + '</span></li></ol><p class="ys-note">' + esc(t('away')) + '</p>' + o +
      '<div class="ys-two">' + goBtn(t('copy2'), 'go', 'ld-btn--glass') + btn('stop', t('stop')) + '</div><p class="ys-note">' + esc(t('own')) + '</p>' + btn('own', t('ownB')));
    if (c.sheet) return sec('teal', t('sheet'), '<img class="ys-sheet" alt="' + esc(t('sheet')) + '" src="' + esc(c.sheet.url) + '"><p class="ys-note">' + esc(t('using')) + '</p>' + (RED === 'old' ? red('old', 'clear') : '') + goBtn(t('redo'), 'go', 'ld-btn--glass') + quiet('delSh', t('delSh')));
    if (!C.ready(l)) return '';
    return sec('teal', t('sheet'), '<p class="ys-lead">' + esc(t('sheetL')) + '</p>' + (RED === 'old' || RED === 'eLink' ? red(RED, 'clear') : o) + goBtn(t('go')) + '<p class="ys-note ys-c">' + esc(t('goS')) + '</p>');
  }
  function html() {
    if (!LOADED && !NEW.length) return '<div class="ys">' + (RED === 'eLoad' ? red('eLoad', 'load') : '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('busy')) + '</span></p>') + '</div>';
    var c = scan(), l = shown(c), o = '';
    if (!l.length && !c.sheet && !c.draft) return '<div class="ys">' + sec('teal', '', '<div class="ys-hero" aria-hidden="true">' + HERO + '</div><p class="ys-lead">' + esc(t('lead')) + '</p><p class="ys-note">' + esc(t('how')) + '</p>' + (RED === 'eCam' ? red('eCam', 'face') : btn('face', t('start'), 'ld-btn--primary')) + btn('hand', t('hand')) + '<p class="ys-note">' + esc(t('priv')) + '</p>') + '</div>';
    if (SAVING) o += '<p class="ho-state" role="status"><span class="st-spin ho-spin" aria-hidden="true"></span><span>' + esc(t('saving')) + '</span></p>'; else if (RED === 'eSave') o += red('eSave', 'save'); else if (RED === 'eCam') o += red('eCam', 'clear'); else if (!NEW.length) o += sheetHTML(c, l);
    if (l.length) {
      var mis = C.missing(l), nd = mis.filter(function (k) { return k === 'front' || k === 'teeth'; }), free = !SAVING && !NEW.length;
      o += sec('violet', t('pics'), slots(l, free) + (SAVING ? '' : '<p class="ys-note">' + esc((nd.length ? t('need', {x: nd.map(nm).join(', ')}) + ' ' : '') + t('tapDel')) + '</p>' + (free && mis.length ? btn('hand', t('rest', {x: mis.length}), nd.length ? 'ld-btn--primary' : '') : '') + btn('face', t('again'))));
    }
    if (!SAVING && !NEW.length && C.ready(l)) o += sec('amber', t('more'), '<div class="ys-more">' + ['body', 'hands', 'marks'].map(function (k) { var n = l.filter(function (x) { return C.EXTRA[k].indexOf(x.k) >= 0; }).length; return '<button type="button" class="ys-x' + (n ? ' has' : '') + '" data-ys="' + k + '"><i aria-hidden="true">' + (n ? '✓' : '+') + '</i><span>' + esc(t(k)) + '</span></button>'; }).join('') + '</div>');
    if (!SAVING) o += '<p class="ys-c">' + quiet('delAll', t('delAll')) + '</p>'; return '<div class="ys">' + o + '</div>';
  }
  var HERO = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M14 34V22a8 8 0 0 1 8-8h12M86 14h12a8 8 0 0 1 8 8v12M106 86v12a8 8 0 0 1-8 8H86M34 106H22a8 8 0 0 1-8-8V86"/><ellipse cx="60" cy="58" rx="23" ry="29"/><path d="M51 53v3M69 53v3M50 69c3 5 17 5 20 0M50 69h20"/></svg>';
  /* one picture: what it is, and the three things that can be done with it */
  function oneHTML() {
    var x = shown(scan()).filter(function (y) { return y.k === KEY; })[0];
    return '<div class="ys">' + sec('violet', '', (x ? '<div class="ys-one">' + img(x) + '</div>' : '') + '<p class="ys-lead">' + esc(t(todo(KEY))) + '</p>' + (RED === 'eShot' ? '<p class="ys-note" role="alert">' + esc(t('eShot')) + '</p>' : '') + btn('mine', t('take'), 'ld-btn--primary') + btn('ph', t('fromPh')) + (x ? '<p class="ys-c">' + quiet('del', t('del')) + '</p>' : '')) + '</div>';
  }
  function one(k) { KEY = k; SURE = ''; RED = ''; P.push(ONE, {title: nm(k), cls: 'ys-pg', html: oneHTML(), render: function (b) { b.addEventListener('click', tap); }, onClose: function () { SURE = ''; if (RED === 'eShot') RED = ''; }}); }
  function paint() { var b = body(PG), c = body(ONE); if (b) b.innerHTML = html(); if (c) c.innerHTML = oneHTML(); tell(); }
  function tell() { D.querySelectorAll('.ys-card').forEach(function (e) { e.innerHTML = cardIn(); }); }
  function load() { RED = ''; return KIT.load(true).then(function () { LOADED = true; if (scan().draft && get() && Date.now() - get().at > 6e4 && !AC) keep(null); paint(); }, function (e) { if (e && /members_only|sign_in/.test(e.message)) { P.close(PG); if (W.StudioMember) W.StudioMember.sheet('ai'); return; } RED = 'eLoad'; paint(); }); }
  function open() {
    if (gate()) return; if (KIT.minor()) return S.toast && S.toast(t('from18')); MSG = ''; SURE = ''; WRONG = null; LOADED = false; if (!NEW.length) RED = '';
    P.push(PG, {title: t('title'), cls: 'ys-pg', html: html(), render: function (b) { b.addEventListener('click', tap); /* a picture that does not load is a picture that is missing, not a black box */ b.addEventListener('error', function (e) { var p = e.target.closest && e.target.closest('.ys-pic'); if (p) p.classList.add('is-none'); }, true); }, onClose: function () { SURE = ''; WRONG = null; tell(); }});
    link(); load().then(send);
  }

  /* ---------- keeping ---------- */
  /* an iPhone gives every picture surface back only when it is told to; without that the later pictures came out black */
  function free(c) { if (c) { c.width = 0; c.height = 0; } }
  function black(c) { var k = D.createElement('canvas'), d, i, s = 0; k.width = k.height = 16; var x = k.getContext('2d', {willReadFrequently: true}); x.drawImage(c, 0, 0, 16, 16); d = x.getImageData(0, 0, 16, 16).data; free(k); for (i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / 768 < 5; }
  /* any picture or part of one, at most 1600 wide -> a canvas, null when it came out black */
  function cutOf(src, p) { var z = Math.min(1, 1600 / Math.max(p.w, p.h)), o = D.createElement('canvas'); o.width = Math.max(1, Math.round(p.w * z)); o.height = Math.max(1, Math.round(p.h * z)); o.getContext('2d').drawImage(src, p.x, p.y, p.w, p.h, 0, 0, o.width, o.height); if (black(o)) { free(o); return null; } return o; }
  function shotOf(k, o) { return jpgOf(o).then(function (b) { free(o); return {k: k, blob: b, url: URL.createObjectURL(b)}; }); }
  function jpgOf(c) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error('img')); }, 'image/jpeg', 0.92); }); }
  function save() {
    if (SAVING || !NEW.length) return; SAVING = true; RED = ''; paint(); var l = NEW.slice(), i = 0, one = function () { var x = l[i++]; if (!x) return Promise.resolve(); return (x.name ? Promise.resolve() : KIT.call({action: 'me_add', what: 'scan'}).then(function (r) { return KIT.put(r.url, x.blob, 'image/jpeg').then(function () { x.name = r.name; }); })).then(one); };
    Promise.all([one(), one(), one()]).then(function () { return KIT.set({scan: C.merge(scan().shots, l, ONLY).map(function (x) { return {k: x.k, name: x.name}; })}); }).then(function () {
      var f = l.filter(function (x) { return x.k === 'front'; })[0], AM = W.StudioAiMedia; NEW = []; SAVING = false; LOADED = true; paint(); setTimeout(function () { l.forEach(function (x) { URL.revokeObjectURL(x.url); }); }, 8000); if (!f) return;
      /* the front picture is also "you" for the rooms, when there is none yet: nobody takes a selfie twice */
      var fr = new FileReader(); fr.onload = function () { if (AM && AM.b64 && AM.faces && !AM.faces().length) AM.b64(fr.result, 900).then(function (b) { if (b && !AM.faces().length) AM.setFaces([b]); }).catch(function () { }); }; fr.readAsDataURL(f.blob);
      var m = KIT.state(); if (m && !m.photos.length) KIT.call({action: 'me_add', what: 'photo'}).then(function (r) { return KIT.put(r.url, f.blob, 'image/jpeg').then(function () { return KIT.set({photos: [r.name]}); }); }).then(tell, function () { });
    }).catch(function () { SAVING = false; RED = 'eSave'; paint(); });
  }
  /* a picture that is on the phone already */
  function fromPhone(k) {
    var AM = W.StudioAiMedia; if (!AM || !AM.pick) return; AM.pick('image/*', '').then(function (f) {
      if (!f) return; var u = URL.createObjectURL(f), i = new Image(); return new Promise(function (ok, no) { i.onload = ok; i.onerror = no; i.src = u; }).then(function () { var o = cutOf(i, {x: 0, y: 0, w: i.naturalWidth, h: i.naturalHeight}); URL.revokeObjectURL(u); if (!o) throw new Error('img'); return shotOf(k, o); }).then(function (x) { if (SAVING) return; P.close(ONE); NEW = [x]; ONLY = true; save(); });
    }).catch(function () { RED = 'eShot'; paint(); });
  }
  function put(patch) { SURE = ''; return KIT.set(patch).then(paint, function () { RED = 'eLoad'; LOADED = false; paint(); }); }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-ys]') : null; if (!b) return; var k = b.getAttribute('data-ys'), v = b.getAttribute('data-k'), c = scan(), two = function (id) { if (SURE === id) return true; SURE = id; paint(); return false; };
    if (k === 'open') return; e.stopPropagation(); if (k !== 'del' && k !== 'delSh' && k !== 'delAll') SURE = '';
    if (k === 'go') return go(e); if (k === 'back') return go(e, WRONG.map(function (x) { return x.toLowerCase(); }).join(', '));
    if (k === 'face' || k === 'body' || k === 'hands' || k === 'marks') return cam(k); if (k === 'save') return save(); if (k === 'load') return load(); if (k === 'clear') { RED = ''; return paint(); }
    if (k === 'stop') { end(); return paint(); } if (k === 'yes') return put({sheet_ok: true}); if (k === 'no') { WRONG = []; return paint(); } if (k === 'w') { var i = WRONG.indexOf(v); if (i < 0) WRONG.push(v); else WRONG.splice(i, 1); return paint(); }
    if (k === 'pic') return one(v); if (k === 'hand') return cam('hand', C.missing(c.shots)); if (k === 'mine') return cam('hand', [KEY]); if (k === 'ph') return fromPhone(KEY);
    if (k === 'del') { if (two('del')) { P.close(ONE); put({scan: c.shots.filter(function (x) { return x.k !== KEY; }).map(function (x) { return {k: x.k, name: x.name}; })}); } return; }
    if (k === 'delSh') { if (two('delSh')) put({sheet_ok: false}); return; } if (k === 'delAll') { if (two('delAll')) { end(); NEW = []; put({scan: [], sheet_ok: false}); } return; }
    if (k === 'own') { var AM = W.StudioAiMedia; if (AM && AM.pick) AM.pick('image/*', '').then(function (f) { if (!f) return; return KIT.call({action: 'me_add', what: 'sheet'}).then(function (r) { return KIT.put(r.url, f, f.type || 'image/png').then(function () { return KIT.set({draft: r.name}); }); }).then(function () { end(); paint(); }); }).catch(function () { MSG = t('eSave'); paint(); }); }
  }

  /* ---------- the camera ---------- */
  var R = null;   /* the running scan: {mode, video, stream, i, had, shots, ...} */
  function ding(hi) { try { var a = R && R.ac; if (!a) return; var o = a.createOscillator(), g = a.createGain(), n = a.currentTime; o.type = 'sine'; o.frequency.value = hi ? 1320 : 660; g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(hi ? 0.35 : 0.18, n + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, n + (hi ? 0.45 : 0.15)); o.connect(g); g.connect(a.destination); o.start(n); o.stop(n + 0.5); } catch (e) { } }
  /* which camera a picture starts with; by hand it can be changed */
  function mine(k) { return !/^(hand|mark)/.test(k); }
  function camHTML(k, l) {
    var ring = k === 'face' ? '<div class="ys-ring" aria-hidden="true">' + ['side-left', 'half-left', 'front', 'half-right', 'side-right'].map(function (x) { return '<i data-r="' + x + '"></i>'; }).join('') + '</div>' : '';
    return '<div class="ys-view' + (k === 'hands' || k === 'marks' || k === 'hand' && !mine(l[0]) ? '' : ' is-me') + '"><video playsinline muted autoplay></video><b class="ys-n" aria-hidden="true"></b><span class="ys-ar" aria-hidden="true"></span></div>' + ring + '<div class="ys-say"><p class="ys-do" role="status" aria-live="assertive">' + esc(t('wait')) + '</p><p class="ys-sub">' + esc(t(k === 'body' ? 'b0' : k === 'marks' ? 'm1' : 'ding')) + '</p><div class="ys-acts"></div></div>';
  }
  function q(s) { var b = body(CAM); return b ? b.querySelector(s) : null; }
  function say(k, turn) { var p = q('.ys-do'), v = t(k), a = q('.ys-ar'); if (p && p.textContent !== v) p.textContent = v; if (a) a.className = 'ys-ar' + (turn > 0 ? ' is-l' : turn < 0 ? ' is-r' : ''); }
  function acts(h) { var a = q('.ys-acts'); if (a && a.innerHTML !== h) a.innerHTML = h; }
  function ask(face) {
    var md = W.navigator.mediaDevices, f = {facingMode: face}; if (!md || !md.getUserMedia) return Promise.reject(new Error('none'));
    /* as sharp as the phone gives it: the teeth are cut out of this picture */
    return md.getUserMedia({audio: false, video: {facingMode: face, width: {ideal: 3840}, height: {ideal: 2880}}}).catch(function (e) { if (e && e.name === 'NotAllowedError') throw e; return md.getUserMedia({audio: false, video: {facingMode: face, width: {ideal: 1920}, height: {ideal: 1440}}}); }).catch(function (e) { if (e && e.name === 'NotAllowedError') throw e; return md.getUserMedia({audio: false, video: f}); });
  }
  function cam(mode, list) {
    if (R || SAVING || mode === 'hand' && !list.length) return; var me = R = {mode: mode, list: list || [], keys: [], had: [], shots: [], i: 0, t0: 0, last: null, best: [], back: mode === 'hands' || mode === 'marks' || mode === 'hand' && !mine(list[0])};
    try { var A = W.AudioContext || W.webkitAudioContext; if (A) { me.ac = new A(); if (me.ac.resume) me.ac.resume(); } } catch (e) { }
    P.push(CAM, {title: t('title'), cls: 'ys-cam', tray: true, html: camHTML(mode, list), onClose: stop, render: function (b) { b.addEventListener('click', camTap); }});
    me.video = q('video'); var stream = ask(me.back ? 'environment' : 'user'), find = mode === 'face' ? Promise.race([KIT.finder(), new Promise(function (ok, no) { setTimeout(function () { no(new Error('late')); }, 20000); })]).catch(function () { return null; }) : Promise.resolve(null);
    stream.then(function (s) {
      if (R !== me) { s.getTracks().forEach(function (x) { x.stop(); }); return; } me.stream = s; me.video.srcObject = s; var p = me.video.play(); if (p && p.catch) p.catch(function () { });
      s.getVideoTracks().forEach(function (x) { x.addEventListener('ended', function () { if (R === me) finish(); }); });
      return Promise.all([find, new Promise(function (ok) { if (me.video.videoWidth) ok(); else me.video.onloadeddata = ok; })]).then(function (r) {
        if (R !== me) return; me.f = r[0]; me.t0 = Date.now();
        if (mode === 'face') { if (me.f) loop(); else byHand(C.FACE); }        /* a phone whose face finder does not start: by hand, with the right words */
        else if (mode === 'hand') hand();
        else if (mode === 'body') timed([{k: 'body-front', say: 'b1', sec: 10}, {k: 'body-side', say: 'b2', sec: 5}, {k: 'body-back', say: 'b3', sec: 5}]);
        else if (mode === 'hands') timed([{k: 'hand-back', say: 'h1', sec: 5}, {k: 'hand-palm', say: 'h2', sec: 4}]);
        else { say('marks'); markActs(); }
      });
    }).catch(function () { if (R === me) { P.close(CAM); RED = 'eCam'; paint(); } });
  }
  function grab() { var v = R.video, c = D.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); return c; }
  function small(src, w, h) { var c = D.createElement('canvas'), k = 480 / Math.max(w, h); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d', {willReadFrequently: true}).drawImage(src, 0, 0, c.width, c.height); return c; }
  function points(c) { var r = R.f.detect(c), l = r && r.faceLandmarks || []; return l.length === 1 ? l[0] : l.length ? l.slice().sort(function (a, b) { return Math.abs(b[454].x - b[234].x) - Math.abs(a[454].x - a[234].x); })[0] : null; }
  function light(c, m) { var x = c.getContext('2d'), w = Math.round(c.width * 0.24), d = x.getImageData(Math.max(0, Math.round(m.x * c.width - w / 2)), Math.max(0, Math.round(m.y * c.height - w / 2)), w, w).data, i, s = 0, n = 0; for (i = 0; i < d.length; i += 16) { s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; } return n ? s / n : 255; }
  function sharp(c, p) { var k = D.createElement('canvas'), n = 200, x, d, i, o = 0; k.width = n; k.height = n; x = k.getContext('2d', {willReadFrequently: true}); x.drawImage(c, p.x + Math.max(0, p.w - n) / 2, p.y + Math.max(0, p.h - n) / 2, n, n, 0, 0, n, n); d = x.getImageData(0, 0, n, n).data; free(k); for (i = 0; i + 4 * n + 6 < d.length; i += 4) o += Math.abs(d[i + 1] - d[i + 5]) + Math.abs(d[i + 1] - d[i + 4 * n + 1]); return o; }
  function step() { return C.STEPS[R.i]; }
  function loop() {
    var me = R; if (!me || me.over || me.mode === 'hand') return; var v = me.video, next = function (ms) { setTimeout(function () { if (R === me) loop(); }, ms); };
    if (D.hidden) return finish(); if (!v.videoWidth) return next(200);
    var c = small(v, v.videoWidth, v.videoHeight), l = null, m = null, j, lum = null; try { l = points(c); m = l && C.look(l, c.width, c.height); lum = m ? light(c, m) : null; } catch (e) { } free(c);
    j = C.judge(step(), m, {had: me.had, light: lum, wide: me.wide});
    var stuck = Date.now() - me.t0 > 7000; acts(stuck ? '<button type="button" class="ld-btn ld-btn--glass" data-ys="now"><span>' + esc(t('take')) + '</span></button>' + (step().id === 'ring' && me.had.length === 0 ? '' : '<button type="button" class="ld-btn ld-btn--glass" data-ys="skip"><span>' + esc(t('skip')) + '</span></button>') : '');
    if (j.done) return on(); if (!j.take) { drop(me); me.want = ''; me.last = m; say(j.say === 'back' ? 'farther' : j.say, j.turn || 0); return next(70); }
    /* three pictures of a held moment, the sharpest one stays */
    if (me.want !== j.take) { me.want = j.take; drop(me); } var ok = C.still(m, me.last, step().id === 'ring' && j.take !== 'front' ? 0.05 : 0); me.last = m; if (!ok) { say('still'); return next(50); }
    var full = grab(), lm = null, sm = small(full, full.width, full.height); try { lm = points(sm); } catch (e) { } free(sm); if (!lm) free(full); else { var kk = C.KEEP[j.take], p = C.part(kk[kk.length - 1], lm, full.width, full.height); me.best.push({c: full, l: lm, s: sharp(full, p)}); }
    if (me.best.length < (step().id === 'ring' ? 2 : 3)) return next(40);
    var b = me.best.sort(function (x, y) { return y.s - x.s; })[0]; me.want = ''; if (j.take === 'front') me.wide = m.wide; keepShot(j.take, b.c, b.l); drop(me); if (step().id === 'ring') { me.had.push(j.take); me.t0 = Date.now(); if (me.had.length < C.RING.length) return next(250); } on();
  }
  function drop(me) { me.best.forEach(function (x) { free(x.c); }); me.best = []; }
  function on() { var me = R; me.i++; me.t0 = Date.now(); me.last = null; if (me.i >= C.STEPS.length) return finish(); setTimeout(function () { if (R === me) loop(); }, 500); }
  /* one moment becomes its pictures: the whole one, and what is cut out of it at full sharpness */
  function keepShot(key, c, l) {
    var me = R, got = 0; (C.KEEP[key] || [key]).forEach(function (k) {
      if (!l && C.CUT.indexOf(k) >= 0) return; var o = cutOf(c, C.part(k, l, c.width, c.height)); if (!o) return; got++; me.keys.push(k); me.shots.push(shotOf(k, o));
    });
    if (!got) return;
    ding(true); var v = q('.ys-view'), r = q('[data-r="' + key + '"]'); if (r) r.className = 'is-on'; if (v) { v.classList.remove('is-shot'); void v.offsetWidth; v.classList.add('is-shot'); }
  }
  /* by the clock: for the body and the hand, and on a phone whose face finder does not start */
  function timed(l) {
    var me = R, i = 0, n = 0; say(l[0].say, 0); n = l[0].sec; var beat = function () {
      if (R !== me || me.over) return; if (D.hidden) return finish(); var x = l[i], b = q('.ys-n'); if (!x) return finish(); say(x.say, /^turnL/.test(x.say) ? 1 : /^turnR/.test(x.say) ? -1 : 0);
      if (n > 0) { if (b) b.textContent = n; if (n <= 3) ding(false); n--; return setTimeout(beat, 1000); }
      if (b) b.textContent = ''; var g = grab(); keepShot(x.k, g, null); free(g); i++; n = l[i] ? l[i].sec : 0; setTimeout(beat, 900); }; beat();
  }
  function markActs() { var n = R.had.length, mx = C.EXTRA.marks.length; acts('<button type="button" class="ld-btn ld-btn--primary" data-ys="mark"><span>' + esc(t('mBtn')) + '</span></button>' + (n ? '<button type="button" class="ld-btn ld-btn--glass" data-ys="fin"><span>' + esc(t('fin') + ' · ' + t('count', {i: n, x: mx})) + '</span></button>' : '')); }
  function camTap(e) {
    var b = e.target.closest ? e.target.closest('[data-ys]') : null, me = R; if (!b || !me || me.over) return; var k = b.getAttribute('data-ys'); e.stopPropagation();
    if (k === 'fin') return finish(); if (k === 'mark') { if (!me.video.videoWidth) return; var id = C.EXTRA.marks[me.had.length]; me.had.push(id); var g = grab(); keepShot(id, g, null); free(g); if (me.had.length >= C.EXTRA.marks.length) return finish(); return markActs(); }
    if (me.mode === 'hand') return handTap(k); if (k === 'now') return byHand(C.FACE.filter(function (x) { return me.keys.indexOf(x) < 0; }));
    if (k !== 'skip') return; var s = step(), key = s.id === 'ring' ? C.RING.filter(function (x) { return me.had.indexOf(x) < 0; })[0] : s.id; acts(''); me.t0 = Date.now();
    if (s.id === 'ring') { if (key) me.had.push(key); } else { me.i++; if (me.i >= C.STEPS.length) finish(); }
  }

  /* ---------- by hand: one picture after the other, taken only by a tap, kept only after a look at it ---------- */
  function byHand(l) { var me = R; drop(me); me.mode = 'hand'; me.byHand = true; me.list = l; me.i = 0; var g = q('.ys-ring'); if (g) g.remove(); if (!l.length) return finish(); hand(); }
  function hand() {
    var me = R, k = me.list[me.i], n = me.list.length, b = q('.ys-n'), p = q('.ys-sub'), g = q('.ys-prev'); if (!k) return finish(); clearTimeout(me.cd); me.cd = 0; if (me.cut) free(me.cut); me.cut = null; if (b) b.textContent = ''; if (g) g.remove();
    say(todo(k), /left$/.test(k) && !/^skin/.test(k) ? 1 : /right$/.test(k) && !/^skin/.test(k) ? -1 : 0);
    if (p) p.textContent = (n > 1 ? nm(k) + ' · ' + t('count', {i: me.i + 1, x: n}) + '. ' : '') + t(me.oops ? 'eShot' : C.waitOf(k) ? 'cnt' : 'big'); me.oops = false;
    var x = function (id, label, cls) { return '<button type="button" class="ld-btn ' + (cls || 'ld-btn--glass') + '" data-ys="' + id + '"><span>' + esc(label) + '</span></button>'; };
    acts(x('snap', t('mBtn'), 'ld-btn--primary') + x('flip', t('flip')) + (n > 1 ? x('skip', t('skip')) : '') + (me.shots.length ? x('fin', t('fin')) : ''));
  }
  function snap() {
    var me = R, g = grab(), o = cutOf(g, {x: 0, y: 0, w: g.width, h: g.height}), v = q('.ys-view'), i = D.createElement('img'); free(g); if (!o) { me.oops = true; return hand(); }
    ding(true); me.cut = o; i.className = 'ys-prev'; i.alt = ''; i.src = o.toDataURL('image/jpeg', 0.8); if (v) v.appendChild(i); say('good', 0);
    acts('<button type="button" class="ld-btn ld-btn--primary" data-ys="use"><span>' + esc(t('use')) + '</span></button><button type="button" class="ld-btn ld-btn--glass" data-ys="once"><span>' + esc(t('once')) + '</span></button>');
  }
  function handTap(k) {
    var me = R; if (k === 'once') return hand(); if (k === 'skip') { me.i++; return hand(); }
    if (k === 'use') { if (!me.cut) return; var key = me.list[me.i], o = me.cut; me.cut = null; me.keys.push(key); me.shots.push(shotOf(key, o)); me.i++; return hand(); }
    if (k === 'snap') { if (!me.video.videoWidth || me.cd) return; var n = C.waitOf(me.list[me.i]), b = q('.ys-n'), beat = function () { if (R !== me || me.over) return; if (!n) { me.cd = 0; if (b) b.textContent = ''; return snap(); } if (b) b.textContent = n; ding(false); n--; me.cd = setTimeout(beat, 1000); }; if (n) acts('<button type="button" class="ld-btn ld-btn--glass" data-ys="once"><span>' + esc(t('stop')) + '</span></button>'); return beat(); }
    if (k === 'flip') {
      acts(''); me.back = !me.back; me.stream.getTracks().forEach(function (x) { x.stop(); }); ask(me.back ? 'environment' : 'user').then(function (s) {
        if (R !== me) return s.getTracks().forEach(function (x) { x.stop(); }); me.stream = s; me.video.srcObject = s; var p = me.video.play(), v = q('.ys-view'); if (p && p.catch) p.catch(function () { }); if (v) v.classList.toggle('is-me', !me.back); hand();
      }).catch(function () { if (R === me) finish(); });
    }
  }
  /* everything is there: the camera goes off, the pictures are saved by themselves */
  function finish() { var me = R; if (!me || me.over) return; me.over = true; Promise.all(me.shots).then(function (l) { me.done = l; P.close(CAM); }); }
  function stop() {
    var me = R; R = null; if (!me) return; clearTimeout(me.cd); drop(me); free(me.cut); if (me.stream) me.stream.getTracks().forEach(function (x) { x.stop(); }); try { if (me.ac) setTimeout(function () { me.ac.close(); }, 600); } catch (e) { }
    /* gone back in the middle: what is enough stays, half a face does not */
    Promise.all(me.shots).then(function (l) { if (!l.length || (me.mode === 'face' && !me.done && !C.ready(l) && !me.byHand)) return l.forEach(function (x) { URL.revokeObjectURL(x.url); }); NEW = l; ONLY = me.mode !== 'face'; if (P.get(ONE)) P.close(ONE); save(); });
  }

  /* ---------- the way in, for the rooms ---------- */
  function cardIn() { var m = KIT.state(), c = m && m.scan, s = !c || !c.shots.length && !c.sheet ? 'cardN' : c.draft ? 'cardY' : c.sheet ? 'cardOk' : 'cardS', f = c && c.shots.filter(function (x) { return x.k === 'front'; })[0]; return '<span class="ys-ic"' + (f ? ' style="background-image:url(&quot;' + esc(f.url) + '&quot;)"' : '') + ' aria-hidden="true">' + (f ? '' : HERO) + '</span><span class="ys-tx"><b>' + esc(t('title')) + '</b><small>' + esc(t(s)) + '</small></span><span class="ys-go" aria-hidden="true">›</span>'; }
  function card() { return '<button type="button" class="ys-card bx-t bx-low bx-k-teal" data-ys="open">' + cardIn() + '</button>'; }
  function has() { var m = KIT.state(); return !!(m && m.scan && m.scan.shots.length); }
  D.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-ys="open"]') : null; if (b) { e.preventDefault(); open(); } });
  ME.on(tell);
  W.StudioScan = {open: open, card: card, has: has, running: function () { return !!get(); }, _T: T, _name: NAME};
  if (get()) setTimeout(send, 1300);
})(window, document);
