/* studio/axiom.js (1 Jan 2027, DECISIONS.md "The overnight 3D video"): "Code animation" (the owner's name for it since that night). A figure and a world made of code; the person's
   assistant renders the video on its own machine, for hours, and it uses no video seconds.
   Here since 1 Jan 2027 (night), when the engine came (studio/axiom/). With an empty connect-core.js AX.pack on() is false and no door is drawn anywhere.
   - The figure and the world are chosen once, here, and kept in the person's account (studio-mcp me_set axiom). The drawing on this page is
     a quick sketch of the same settings; the first pictures of a video show the real thing. A photo stays on this phone: only three
     colours are taken out of it.
   - Then the same way as every other video (handoff.js): free pictures first, the person's yes, the finished video. prev(), make() and
     note() are the parts of that page that differ: a plan instead of a preview film, frames instead of steps, hours instead of minutes.
   Nothing opens by itself. The words never name the assistant ({n}). */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages, CN = W.StudioConnect; if (!S || !C || !C.AX || !P || !CN || W.StudioAxiom) return;
  var L = C.langOf(S.L), I = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc, AX = C.AX, PID = 'axiom', FID = 'axfig', VID = 'axpick', ST = null, LOOK = null, GOT = false, FIG = null;
  var T = {
    hrs: ['{h} hours', '{h} Stunden', '{h} horas'],
    t: ['Code animation', 'Code-Animation', 'Animación con código'], sub: ['AI builds it from code — no video credits used', 'KI baut sie aus Code, ohne Video-Guthaben', 'La IA la crea con código, sin créditos de vídeo'], night: ['Set it going, wake up to it.', 'Starte es am Abend, am Morgen ist es da.', 'Ponlo en marcha y despierta con él.'],
    lead: ['A 3D figure tells your text. {n} builds it in code. No video credits used.', 'Eine 3D-Figur erzählt deinen Text. {n} baut sie mit Code. Es kostet kein Video-Guthaben.', 'Una figura 3D cuenta tu texto. {n} la crea con código. No gasta créditos de vídeo.'],
    look: ['Your figure and your world', 'Deine Figur und deine Welt', 'Tu figura y tu mundo'], lookS: ['The same in every video.', 'In jedem Video gleich.', 'Igual en todos los vídeos.'],
    chF: ['Change figure', 'Figur ändern', 'Cambiar figura'], old: ['Videos you already made keep the old one.', 'Videos, die schon fertig sind, behalten die alte.', 'Los vídeos ya hechos conservan la anterior.'],
    text: ['What should it say?', 'Was soll sie sagen?', '¿Qué debe decir?'], ph: ['One thought, in two or three short sentences.', 'Ein Gedanke, in zwei oder drei kurzen Sätzen.', 'Una idea, en dos o tres frases cortas.'], saved: ['Take the text of a saved video', 'Text aus einem gespeicherten Video', 'Usar el texto de un vídeo guardado'],
    len: ['About {s} of {m} seconds', 'Etwa {s} von {m} Sekunden', 'Unos {s} de {m} segundos'], long: ['Too long: about {s} seconds, {m} fit. Shorten it a little.', 'Zu lang: etwa {s} Sekunden, {m} passen. Kürze es etwas.', 'Demasiado largo: unos {s} segundos, caben {m}. Acórtalo un poco.'],
    mine: ['Speak it with my own voice', 'Mit meiner eigenen Stimme sprechen', 'Decirlo con mi propia voz'], mineNo: ['{n} speaks it with its own voice.', '{n} spricht es mit eigener Stimme.', '{n} lo dice con su propia voz.'],
    cost: ['What it takes', 'Was es braucht', 'Lo que necesita'],
    c1: ['No video credits used. Your video limit does not count here.', 'Kostet kein Video-Guthaben. Dein Videolimit zählt hier nicht.', 'No gasta créditos de vídeo. Tu límite de vídeo no cuenta aquí.'],
    c2: ['It uses {n}\u2019s normal tokens and a lot of its computer time: about {t} for {s} seconds.', 'Es braucht normale Tokens von {n} und viel Rechenzeit: etwa {t} für {s} Sekunden.', 'Usa los tokens normales de {n} y mucho tiempo de cálculo: unas {t} para {s} segundos.'],
    c3: ['It takes hours, so start it in the evening.', 'Es dauert Stunden, starte es also am Abend.', 'Tarda horas: empiézalo por la noche.'],
    free: ['On the free plan about one short video a week fits. The tokens are the limit, not the seconds.', 'Mit dem Gratis-Plan passt etwa ein kurzes Video pro Woche. Die Tokens sind die Grenze, nicht die Sekunden.', 'Con el plan gratis cabe un vídeo corto por semana. El límite son los tokens, no los segundos.'],
    pro: ['On your plan you can run several a week.', 'Mit deinem Plan gehen mehrere pro Woche.', 'Con tu plan puedes hacer varios por semana.'],
    go: ['Make it with {n}', 'Mit {n} machen', 'Hacerlo con {n}'], goS: ['You see pictures first. Nothing is rendered before your yes.', 'Du siehst zuerst Bilder. Vor deinem Ja wird nichts gerendert.', 'Primero ves imágenes. Nada se renderiza sin tu sí.'], fail: ['That did not work. Try once more.', 'Das hat nicht geklappt. Versuch es noch einmal.', 'No ha funcionado. Prueba otra vez.'],
    figT: ['Your figure', 'Deine Figur', 'Tu figura'], q0: ['How do you want to start?', 'Wie möchtest du anfangen?', '¿Cómo quieres empezar?'],
    w1: ['A new one', 'Eine neue', 'Una nueva'], w2: ['My colours', 'Meine Farben', 'Mis colores'], w3: ['Somebody else\u2019s', 'Von jemand anderem', 'De otra persona'],
    w2s: ['A photo of you gives it your colours. It is a figure, not your face. The photo stays on this phone.', 'Ein Foto von dir gibt ihr deine Farben. Es ist eine Figur, nicht dein Gesicht. Das Foto bleibt auf diesem Handy.', 'Una foto tuya le da tus colores. Es una figura, no tu cara. La foto se queda en este móvil.'],
    w3s: ['A photo of them gives it their colours. It is a figure, not their face. The photo stays on this phone.', 'Ein Foto der Person gibt ihr deren Farben. Es ist eine Figur, nicht das Gesicht. Das Foto bleibt auf diesem Handy.', 'Una foto de esa persona le da sus colores. Es una figura, no su cara. La foto se queda en este móvil.'],
    perm: ['I asked this person and they said yes.', 'Ich habe die Person gefragt und sie hat Ja gesagt.', 'Pregunté a esa persona y dijo que sí.'], photo: ['Choose a photo', 'Foto auswählen', 'Elegir una foto'], photo2: ['Another photo', 'Anderes Foto', 'Otra foto'], photoNo: ['This picture could not be read. Take another one.', 'Dieses Bild ließ sich nicht lesen. Nimm ein anderes.', 'No se pudo leer esa imagen. Elige otra.'],
    q1: ['How should it feel?', 'Wie soll sie wirken?', '¿Cómo debe ser?'], strong: ['Strong', 'Stark', 'Fuerte'], cosy: ['Cosy', 'Gemütlich', 'Tierna'], quick: ['Lively', 'Lebhaft', 'Alegre'],
    q2: ['Which colour?', 'Welche Farbe?', '¿Qué color?'], warm: ['Warm', 'Warm', 'Cálido'], cool: ['Blue', 'Blau', 'Azul'], green: ['Green', 'Grün', 'Verde'], dark: ['Dark', 'Dunkel', 'Oscuro'], pink: ['Pink', 'Pink', 'Rosa'],
    q3: ['What is on its head?', 'Was ist auf dem Kopf?', '¿Qué lleva en la cabeza?'], leaf: ['Leaf', 'Blatt', 'Hoja'], flame: ['Flame', 'Flamme', 'Llama'], horns: ['Horns', 'Hörner', 'Cuernos'], fin: ['Fin', 'Flosse', 'Aleta'], none: ['Nothing', 'Nichts', 'Nada'],
    q4: ['Tap the one you want', 'Tipp auf deine Figur', 'Toca la que quieras'], sk: ['This is a sketch. In the video it is 3D. You see it there before anything is rendered.', 'Das ist eine Skizze. Im Video ist sie 3D. Du siehst sie, bevor etwas gerendert wird.', 'Es un boceto. En el vídeo es 3D. La ves antes de renderizar nada.'], keep: ['Keep this figure', 'Diese Figur nehmen', 'Quedarme con esta'], one: ['Figure {i}', 'Figur {i}', 'Figura {i}'],
    qw: ['Where does it live?', 'Wo lebt sie?', '¿Dónde vive?'], 'gold-sand': ['Gold sand', 'Goldsand', 'Arena dorada'], 'deep-ocean': ['Deep ocean', 'Tiefer Ozean', 'Océano profundo'], 'snow-night': ['Snow night', 'Schnee\u00adnacht', 'Noche de nieve'], candy: ['Candy', 'Zuckerland', 'Dulces'], 'neon-roof': ['City at night', 'Stadt bei Nacht', 'Ciudad de noche'],
    own: ['Describe your own', 'Selbst beschreiben', 'Describe el tuyo'], ownP: ['For example: a garden after rain, soft light', 'Zum Beispiel: ein Garten nach dem Regen, weiches Licht', 'Por ejemplo: un jardín tras la lluvia, luz suave'], ownS: ['{n} builds it from your sentence. You see it in the first pictures.', '{n} baut sie aus deinem Satz. Du siehst sie auf den ersten Bildern.', '{n} lo crea con tu frase. Lo ves en las primeras imágenes.'],
    pickT: ['Saved videos', 'Gespeicherte Videos', 'Vídeos guardados'], noText: ['This video has no text yet. Pick another one.', 'Dieses Video hat noch keinen Text. Nimm ein anderes.', 'Este vídeo aún no tiene texto. Elige otro.'], cut: ['Only the beginning fits. Shorten it as you like.', 'Nur der Anfang passt. Kürze ihn, wie du magst.', 'Solo cabe el principio. Acórtalo a tu gusto.'],
    pLead: ['Your pictures are ready. Look at them.', 'Deine Bilder sind da. Schau sie dir an.', 'Tus imágenes están listas. Míralas.'], pPlan: ['{s} seconds, {f} frames', '{s} Sekunden, {f} Einzelbilder', '{s} segundos, {f} fotogramas'], pTime: ['About {t} of rendering on {n}', 'Etwa {t} Rechenzeit bei {n}', 'Unas {t} de render en {n}'], pTok: ['No video seconds. In tokens it is a large job for {n}.', 'Keine Videosekunden. In Tokens ist es ein großer Auftrag für {n}.', 'Ningún segundo de vídeo. En tokens es un trabajo grande para {n}.'],
    yes: ['Render overnight', 'Über Nacht rendern', 'Renderizar de noche'], yesS: ['You can close the app. The video appears here when it is done.', 'Du kannst die App schließen. Das Video erscheint hier, wenn es fertig ist.', 'Puedes cerrar la app. El vídeo aparece aquí cuando esté listo.'], bad: ['A picture is wrong', 'Ein Bild stimmt nicht', 'Una imagen está mal'],
    zT: ['The 3D video is too much for {n} right now.', 'Das 3D-Video ist {n} gerade zu viel.', 'El vídeo 3D es demasiado para {n} ahora.'], zS: ['It offers the simple version: these pictures with a slow zoom and the voice. It does not move in 3D.', 'Möglich ist die einfache Version: diese Bilder mit langsamem Zoom und der Stimme. Sie bewegt sich nicht in 3D.', 'Puede hacer la versión simple: estas imágenes con zoom lento y la voz. No se mueve en 3D.'], zGo: ['Make the simple version', 'Einfache Version machen', 'Hacer la versión simple'], zS2: ['If it cannot be finished: these pictures with a slow zoom and the voice. Not in 3D.', 'Falls es nicht fertig wird: diese Bilder mit langsamem Zoom und der Stimme. Nicht in 3D.', 'Si no se puede terminar: estas imágenes con zoom lento y la voz. No en 3D.'],
    busyT: ['Another code animation is being rendered. One at a time.', 'Eine andere Code-Animation wird gerade gerendert. Es geht nur eins auf einmal.', 'Ya se está renderizando otra animación con código. Solo uno a la vez.'],
    rT: ['{n} is rendering', '{n} rendert', '{n} está renderizando'], rZ: ['{n} makes the simple version', '{n} macht die einfache Version', '{n} hace la versión simple'], rF: ['{d} of {a} frames', '{d} von {a} Einzelbildern', '{d} de {a} fotogramas'], r0: ['No frame finished yet', 'Noch kein Bild fertig', 'Aún ningún fotograma listo'], rS: ['Started {t}. About {h} for {s} seconds.', 'Gestartet {t}. Etwa {h} für {s} Sekunden.', 'Empezó a las {t}. Unas {h} para {s} segundos.'], rL: ['Last heard from {n} at {t}', 'Zuletzt von {n} gehört um {t}', 'Última noticia de {n}: {t}'],
    rN: ['No news from {n}', 'Nichts Neues von {n}', 'Sin noticias de {n}'], rZS: ['It goes on when {n} is back.', 'Es geht weiter, wenn {n} wieder da ist.', 'Sigue cuando {n} vuelva.'],
    rP: ['Paused at frame {d} of {a}', 'Pausiert bei Bild {d} von {a}', 'En pausa en el fotograma {d} de {a}'], rP0: ['Paused', 'Pausiert', 'En pausa'], rPS: ['It goes on from there when {n} is back. Nothing is lost.', 'Es geht dort weiter, wenn {n} wieder da ist. Nichts geht verloren.', 'Sigue desde ahí cuando {n} vuelva. No se pierde nada.'],
    label: ['When you post it, switch on \u201cAI-generated\u201d in TikTok or Instagram. The voice is made by AI.', 'Schalte beim Posten in TikTok oder Instagram \u201eKI-generiert\u201c ein. Die Stimme ist von einer KI.', 'Al publicarlo, activa \u00abGenerado con IA\u00bb en TikTok o Instagram. La voz es de una IA.']
  };
  function t(k, o) { o = o || {}; o.n = C.HELPER.name; return T[k][I].replace(/\{(\w+)\}/g, function (m, a) { return o[a] == null ? m : o[a]; }); }
  /* an estimate is said like one: three hours, not 3 h 8 min */
  function hours(m) { var h = Math.round(m / 30) / 2; return m < 75 ? C.timeOf(m * 60, L, true) : t('hrs', {h: String(h).replace('.', I ? ',' : '.')}); }
  function on() { return !!AX.pack; }
  function btn(k, label, cls, off, v) { return '<button type="button" class="ld-btn ld-btn--block ' + (cls || 'ld-btn--primary') + '" data-ax="' + k + '"' + (v ? ' data-v="' + esc(v) + '"' : '') + (off ? ' disabled' : '') + '><span>' + esc(label) + '</span></button>'; }
  function more() { var x = W.StudioPlan && W.StudioPlan.get(); return !!(x && x.more); }
  function plain(k) { return '<p class="ax-note">' + esc(t(k)) + '</p>'; }

  /* ---------- the sketch: the same settings as the 3D figure, drawn flat ---------- */
  var SCENE = {'gold-sand': 1, 'deep-ocean': 1, 'snow-night': 1, candy: 1, 'neon-roof': 1, own: ['#1a2430', '#55616d', '#dfe7ee']}, UID = 0;
  /* 1 Jan 2027 (night): drawn like the engine's figure (a head with a dark glass face, a neck, a pointed body, two rings under it) and standing in the
     engine's own picture of the world (studio/axiom/worlds), so nobody is promised another one */
  function sketch(f, w, label) {
    var set = w && w.set, k = w && SCENE[w.id] && w.id !== 'own' ? w.id : '', c = set ? [set.sky, set.ground, set.light] : SCENE.own, id = 'ax' + (++UID), z = f ? f.size : 1, o = '', e = f && {calm: [5, 7], bright: [6, 9], sleepy: [6, 3.5]}[f.eyes];
    if (f) {
      var hx = {round: 37, tall: 33, drop: 38, bean: 36}[f.shape], hy = f.shape === 'tall' ? 36 : 31, by = f.shape === 'tall' ? 50 : 42, g = 'url(#' + id + 'b)', top = 84 - hy;
      o = '<g transform="translate(100 104) scale(' + z + ') translate(-100 -104)">' + (f.ring ? '<g fill="none" stroke="' + f.second + '"><ellipse cx="100" cy="181" rx="17" ry="4" stroke-width="3"/><ellipse cx="100" cy="186" rx="24" ry="5" stroke-width="2"/></g>' : '') +
        {leaf: '<path d="M100 ' + (top + 3) + 'c-11-10-8-20 1-33 9 13 11 23-1 33z" fill="' + g + '"/>', flame: '<path d="M100 ' + (top + 3) + 'c-8-14-3-27 5-42 3 16 7 29-5 42z" fill="' + g + '"/>', horns: '<path d="M80 ' + (top + 7) + 'q-15-10-16-29 15 9 22 25zM120 ' + (top + 7) + 'q15-10 16-29-15 9-22 25z" fill="' + g + '"/>', fin: '<path d="M100 ' + (top + 2) + 'l-6-10 6-20 6 20zM86 ' + (top + 5) + 'l-11-8-3-16 13 10zM114 ' + (top + 5) + 'l11-8 3-16-13 10z" fill="' + g + '"/>', none: ''}[f.crest] +
        '<rect x="96" y="110" width="8" height="16" rx="4" fill="#dfe5ea"/><path d="M100 ' + (122 + by + 8) + 'C88 ' + (122 + by) + ' 78 152 79 139c1-12 10-17 21-17s20 5 21 17c1 13-9 ' + (by - 22) + '-21 ' + (by - 9) + 'z" fill="' + g + '"/><path d="M79.500 142q20.500 7 41 0" fill="none" stroke="' + f.second + '" stroke-width="2.500"/><circle cx="100" cy="153" r="5" fill="' + f.core + '"/>' +
        (f.shape === 'drop' ? '<path d="M100 ' + (top - 5) + 'C118 ' + (top - 3) + ' ' + (100 + hx) + ' 70 ' + (100 + hx) + ' 90a' + hx + ' 26 0 0 1-' + hx * 2 + ' 0C' + (100 - hx) + ' 70 82 ' + (top - 3) + ' 100 ' + (top - 5) + 'z" fill="' + g + '"/>' : '<ellipse cx="100" cy="84" rx="' + hx + '" ry="' + hy + '" fill="' + g + '"' + (f.shape === 'bean' ? ' transform="rotate(-9 100 84)"' : '') + '/>') +
        '<rect x="74" y="69" width="52" height="33" rx="14" fill="#07120f" stroke="' + f.second + '" stroke-opacity=".5"/>' + [-1, 1].map(function (s) { return '<ellipse cx="' + (100 + s * 11) + '" cy="83" rx="' + e[0] + '" ry="' + e[1] + '" fill="' + f.second + '"/><ellipse cx="' + (100 + s * 11) + '" cy="83" rx="' + e[0] * .6 + '" ry="' + e[1] * .7 + '" fill="#fff"/>'; }).join('') + '<path d="M95 95q5 4 10 0" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/></g>';
    }
    return '<svg class="ax-sk" viewBox="0 0 200 200" role="img" aria-label="' + esc(label || t('look')) + '"><defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' + (f ? '<radialGradient id="' + id + 'b" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".22" stop-color="' + f.main + '"/><stop offset="1" stop-color="' + f.main + '"/></radialGradient>' : '') + '</defs><rect width="200" height="200" fill="url(#' + id + 'a)"/>' +
      (k ? '<image href="axiom/worlds/' + k + '.webp" width="200" height="200"/>' : '<path d="M0 150q50-16 100-4t100-6v60H0z" fill="' + c[1] + '"/>') + o + '</svg>';
  }

  /* ---------- the page ---------- */
  function costHTML(sec) { var e = C.axEst(sec || AX.free); return '<section class="bx-t bx-k-amber ax-cost"><h2>' + esc(t('cost')) + '</h2><p><b>' + esc(t('c1')) + '</b></p><p>' + esc(t('c2', {t: hours(e.minutes), s: e.seconds})) + '</p><p>' + esc(t(more() ? 'pro' : 'free')) + '</p><p>' + esc(t('c3')) + '</p></section>'; }
  function lenLine() { var n = C.axSec(ST.text), m = C.axMax(more()); return '<p class="ax-len' + (n > m ? ' is-long' : '') + '" id="axLen" role="status">' + (n ? esc(t(n > m ? 'long' : 'len', {s: n, m: m})) : '') + '</p>'; }
  function off() { var n = C.axSec(ST.text); return ST.busy || !GOT || !now() || !n || n > C.axMax(more()); }
  /* what this video gets: the figure of the account, or a new plain one until somebody chose theirs; the world that is tapped on this page */
  function fig() { return LOOK ? LOOK.figure : C.axThree({mood: 'quick', colour: 'cool', crest: 'leaf'})[1]; }
  function now() { var o = LOOK && LOOK.world, w = ST && ST.w; if (!w) return o || {id: 'gold-sand'}; w = C.axWorld(w); if (w && w.id === 'own' && o && o.id === 'own' && o.set && o.say === w.say) w.set = o.set; return w; }      /* the same sentence keeps the world that was built from it */
  /* 1 Jan 2027 (night): figure, world, text, what it takes: one page, in this order. The world is chosen right here (before: two pages further) */
  function worldsHTML() {
    var cur = ST.w ? ST.w.id : now().id, say = ST.w ? ST.w.say : LOOK && LOOK.world.say; return '<section class="bx-t bx-k-amber ax-worb"><h2>' + esc(t('qw')) + '</h2><div class="ax-wor">' + AX.worlds.map(function (k) { return '<button type="button" data-ax="world" data-v="' + k + '" aria-pressed="' + (cur === k) + '">' + sketch(null, {id: k}, t(k)) + '<b>' + esc(t(k)) + '</b></button>'; }).join('') + '<button type="button" class="ax-own" data-ax="world" data-v="own" aria-pressed="' + (cur === 'own') + '"><b>' + esc(t('own')) + '</b></button></div>' +
      (cur === 'own' ? '<textarea id="axOwn" class="cx-in" rows="2" maxlength="' + AX.own + '" aria-label="' + esc(t('own')) + '" placeholder="' + esc(t('ownP')) + '">' + esc(say || '') + '</textarea>' + plain('ownS') : '') + '</section>';
  }
  function html() {
    return '<div class="cx ax"><p class="cx-lead"><b>' + esc(t('night')) + '</b> ' + esc(t('lead')) + '</p>' +
      '<section class="bx-t bx-top bx-k-violet ax-look">' + sketch(fig(), now() || {id: 'own'}) + '<div><h2>' + esc(t('figT')) + '</h2><p>' + esc(t('lookS')) + '</p>' + btn('fig', t('chF'), 'ld-btn--glass', !GOT) + '</div></section>' + worldsHTML() +
      '<section class="bx-t bx-k-teal ax-text"><h2><label for="axText">' + esc(t('text')) + '</label></h2><textarea id="axText" class="cx-in" rows="4" maxlength="' + AX.text + '" placeholder="' + esc(t('ph')) + '">' + esc(ST.text) + '</textarea>' + lenLine() + (W.StudioPickVideo ? btn('pick', t('saved'), 'ld-btn--glass') : '') +
        (ST.sample ? '<label class="ax-tick"><input type="checkbox" data-ax="mine"' + (ST.mine ? ' checked' : '') + '><span>' + esc(t('mine')) + '</span></label>' : plain('mineNo')) + '</section>' + costHTML(Math.min(C.axSec(ST.text), C.axMax(more()))) + btn('go', t('go'), '', off()) + '<p class="cx-msg' + (ST.msg ? ' is-on' : '') + '" role="status">' + esc(ST.msg) + '</p>' + plain('goS') + '</div>';
  }
  function body(id) { var el = P.get(id); return el ? el.querySelector('.st-pg-b') : null; }
  function paint() { var b = body(PID); if (b && ST) { var y = b.scrollTop; b.innerHTML = html(); b.scrollTop = y; } }
  function typed(e) { if (ST && e.target.id === 'axOwn') { ST.w = {id: 'own', say: e.target.value}; var g0 = body(PID).querySelector('[data-ax="go"]'); if (g0) g0.disabled = off(); return; } if (!ST || e.target.id !== 'axText') return; ST.text = e.target.value; ST.msg = ''; var b = body(PID), l = b.querySelector('#axLen'), g = b.querySelector('[data-ax="go"]'), c = b.querySelector('.ax-cost'); if (l) l.outerHTML = lenLine(); if (c) c.outerHTML = costHTML(Math.min(C.axSec(ST.text), C.axMax(more()))); if (g) g.disabled = off(); }
  function gate(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { W.StudioMember.sheet('ai'); return true; } return false; }
  function load() { return CN.call({action: 'me_get'}).then(function (r) { GOT = true; var m = r.me || {}; LOOK = C.axLook(m.axiom); if (ST) { ST.sample = !!m.sample; paint(); } }, function (e) { GOT = true; if (!gate(e) && ST) ST.msg = t('fail'); paint(); }); }
  function open() {
    if (!on()) return false; if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return false; }
    ST = {text: '', busy: false, msg: '', mine: false, sample: false, w: null}; P.push(PID, {title: t('t'), html: html(), cls: 'cx-page', onClose: function () { ST = null; }, render: function (b) { b.addEventListener('input', typed); }}); load(); return true;
  }
  function go() {
    var st = ST, ho = W.StudioHandoff, w = now(), same = LOOK && JSON.stringify(LOOK.world) === JSON.stringify(w); if (!st || off() || !ho) return; var sent = false, done = function () { if (sent && ST === st) P.close(PID); };
    /* the look is kept in the account first: the job takes it from there */
    ho.open({make: function () { return (same ? Promise.resolve() : save({figure: fig(), world: w})).then(function () { return CN.jobSend({kind: AX.kind, title: t('t'), lang: L, text: st.text, mine: st.mine}, {}); }).then(function (id) { sent = true; return id; }); }, onClose: done, onGone: done});
  }
  function save(look) { return CN.call({action: 'me_set', axiom: look}).then(function (r) { LOOK = C.axLook(r.me && r.me.axiom); paint(); }); }

  /* ---------- the figure ---------- */
  function seg(name, list, cur) { return '<div class="ax-seg" role="group">' + list.map(function (k) { return '<button type="button" data-ax="' + name + '" data-v="' + k + '" aria-pressed="' + (k === cur) + '">' + (name === 'colour' ? '<i class="ax-dot ax-' + k + '" aria-hidden="true"></i>' : '') + esc(t(k)) + '</button>'; }).join('') + '</div>'; }
  function figHTML() {
    var f = FIG, pic = f.way !== 'w1', ready = !pic || f.colours, three = ready ? C.axThree({mood: f.mood, colour: f.colour, crest: f.crest, colours: pic ? f.colours : null}) : [];
    return '<div class="cx ax">' + (LOOK ? plain('old') : '') + '<section class="bx-t bx-k-violet"><h2>' + esc(t('q0')) + '</h2>' + seg('way', ['w1', 'w2', 'w3'], f.way) + (pic ? plain(f.way + 's') + (f.way === 'w3' ? '<label class="ax-tick"><input type="checkbox" data-ax="perm"' + (f.perm ? ' checked' : '') + '><span>' + esc(t('perm')) + '</span></label>' : '') +
        '<label class="ld-btn ld-btn--block ld-btn--glass ax-file' + (f.way === 'w3' && !f.perm ? ' is-off' : '') + '"><span>' + esc(t(f.colours ? 'photo2' : 'photo')) + '</span><input type="file" accept="image/*" data-ax="photo"' + (f.way === 'w3' && !f.perm ? ' disabled' : '') + '></label>' + (f.msg ? '<p class="cx-msg is-on" role="status">' + esc(f.msg) + '</p>' : '') : '') + '</section>' +
      (ready ? '<section class="bx-t bx-k-teal"><h2>' + esc(t('q1')) + '</h2>' + seg('mood', ['strong', 'cosy', 'quick'], f.mood) + (pic ? '' : '<h2>' + esc(t('q2')) + '</h2>' + seg('colour', ['warm', 'cool', 'green', 'dark', 'pink'], f.colour)) + '<h2>' + esc(t('q3')) + '</h2>' + seg('crest', AX.crest, f.crest) + '</section>' +
        '<section class="bx-t bx-k-amber"><h2>' + esc(t('q4')) + '</h2><div class="ax-three">' + three.map(function (x, i) { return '<button type="button" data-ax="cand" data-v="' + i + '" aria-pressed="' + (f.n === i) + '">' + sketch(x, now() || {id: 'own'}, t('one', {i: i + 1})) + '</button>'; }).join('') + '</div>' + plain('sk') + '</section>' + btn('keepF', t('keep'), '', f.n < 0 || f.busy) : '') + '</div>';
  }
  function figPaint() { var b = body(FID); if (b && FIG) { var y = b.scrollTop; b.innerHTML = figHTML(); b.scrollTop = y; } }
  function figOpen() { FIG = {way: 'w1', mood: 'quick', colour: 'dark', crest: 'leaf', n: -1, perm: false, colours: null, msg: '', busy: false}; P.push(FID, {title: t('figT'), html: figHTML(), cls: 'cx-page', onClose: function () { FIG = null; }}); }
  function figKeep() {
    var f = FIG, fig = C.axThree({mood: f.mood, colour: f.colour, crest: f.crest, colours: f.way !== 'w1' ? f.colours : null})[f.n]; if (!fig || f.busy) return;
    f.busy = true; figPaint(); save({figure: fig, world: now() || LOOK && LOOK.world || {id: 'gold-sand'}}).then(function () { P.close(FID); }, function (e) { if (FIG !== f) return; f.busy = false; f.msg = t('fail'); if (!gate(e)) figPaint(); });
  }
  /* three colours of a photo: above the middle (hair), the middle (skin), the foot (clothes). Only here, in this page */
  function colours(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image(); im.onerror = function () { URL.revokeObjectURL(u); no(new Error('pic')); };
      im.onload = function () {
        try {
          var c = D.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}), q = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = 60; x.drawImage(im, (im.naturalWidth - q) / 2, (im.naturalHeight - q) / 2, q, q, 0, 0, 60, 60); URL.revokeObjectURL(u);
          ok([[22, 4, 16, 9], [24, 24, 12, 12], [18, 50, 24, 9]].map(function (r) { var d = x.getImageData(r[0], r[1], r[2], r[3]).data, a = [[], [], []], i; for (i = 0; i < d.length; i += 4) { a[0].push(d[i]); a[1].push(d[i + 1]); a[2].push(d[i + 2]); } return '#' + a.map(function (l) { l.sort(function (m, n) { return m - n; }); return ('0' + l[l.length >> 1].toString(16)).slice(-2); }).join(''); }));
        } catch (e) { no(e); }
      }; im.src = u;
    });
  }

  /* ---------- a text out of a saved video ---------- */
  var PK = {pl: '', n: 0};
  function pickHTML() { var LV = W.StudioPasteVideo; return '<div class="cx ax">' + (PK.msg ? '<p class="cx-msg is-on" role="status">' + esc(PK.msg) + '</p>' : '') + (LV ? LV.html(null) : '') + W.StudioPickVideo.html({pl: PK.pl, n: PK.n, badge: true}) + '</div>'; }
  function pickPaint() { var b = body(VID); if (b) b.innerHTML = pickHTML(); }
  function pickOpen() {
    var LV = W.StudioPasteVideo; PK = {pl: '', n: 0, msg: ''}; P.push(VID, {title: t('pickT'), html: pickHTML(), cls: 'cx-page', onClose: function () { if (LV) LV.at(null); }, render: function (b) { b.addEventListener('click', function (e) {
      var x = e.target.closest && e.target.closest('[data-pv]'); if (!x) return; var k = x.getAttribute('data-pv'), v = x.getAttribute('data-v'); if (k === 'pl') { PK.pl = v; PK.n = 0; } else if (k === 'more') PK.n = +v; else if (k === 'pick') return take(v); pickPaint(); }); }});
    if (LV) { LV.at({paint: pickPaint, pick: take}); pickPaint(); }
  }
  function take(id) {
    var x = W.StudioPickVideo.find(id), v = x ? W.StudioPickVideo.textOf(x) : '', max = C.axMax(more()), l, o = ''; if (!v) { PK.msg = t('noText'); return pickPaint(); } if (!ST) return;
    v = v.replace(/\s+/g, ' ').trim(); l = v.match(/[^.!?]+[.!?]*\s*/g) || [v]; while (l.length && C.axSec(o + l[0]) <= max && (o + l[0]).length <= AX.text) o += l.shift(); if (!o.trim()) { o = v.split(' ').slice(0, Math.floor((max - 1) * 2.4)).join(' ').slice(0, AX.text); l = [1]; }
    ST.text = o.trim(); ST.msg = l.length ? t('cut') : ''; P.close(VID); paint();
  }

  /* ---------- the parts of the video's own page (handoff.js) ---------- */
  function is(j) { return !!j && C.isAx(j.payload); }
  function planOf(j) { var r = (j.reports || {}).preview || {}; return r.ax || {seconds: 0, frames: 0, minutes: 0}; }
  function prev(j, h) {
    var p = planOf(j), z = C.axZoom(j);
    return '<p class="cx-lead ho-lead">' + esc(t('pLead')) + '</p>' + h.pics + '<section class="ax-plan">' + (z ? '<p><b>' + esc(t('zT')) + '</b></p><p>' + esc(t('zS')) + '</p>' : '<p><b>' + esc(t('pTime', {t: hours(p.minutes)})) + '</b></p><p>' + esc(t('pPlan', {s: Math.round(p.seconds), f: p.frames})) + '</p><p>' + esc(t('pTok')) + '</p>') + '</section>' +
      h.btn('yes', t(z ? 'zGo' : 'yes'), 'ld-btn--primary', '', {off: h.busy}) + h.msg + (z ? '' : '<p class="ho-fine ho-near">' + esc(t('yesS')) + '</p>') + (h.again ? h.btn('review', t('bad'), 'ld-btn--glass') : '') + h.del;
  }
  /* the render: frames that are really done, when it began, the last word. Nothing moves that does not move over there */
  function make(j, b, h) {
    var p = planOf(j), z = C.axZoom(j), a = b.of || p.frames, hm = function (x) { return C.hmOf(x, L, h.now); }, still = b.stopped || b.silent;
    return '<p class="cx-lead ho-lead">' + esc(b.stopped && b.why ? z || !b.done ? t('rP0') : t('rP', {d: b.done, a: a}) : still ? t('rN') : t(z ? 'rZ' : 'rT')) + '</p>' + (z ? '' : '<div class="ho-bar' + (still ? ' is-still' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + b.pct + '" aria-label="' + esc(t('rT')) + '"><i style="width:' + b.pct + '%"></i></div>' + (b.stopped && b.why && b.done ? '' : '<p class="ax-fr"><b>' + esc(b.done ? t('rF', {d: b.done, a: a}) : t('r0')) + '</b></p>')) +
      (b.stopped ? '<p class="ho-then">' + esc(b.why ? C.whySay(b.why, L) : t('rL', {t: hm(b.last)})) + '</p><p class="ho-fine">' + esc(t(z ? 'rZS' : 'rPS')) + '</p>' + h.go : '<p class="ho-then">' + esc(z ? '' : t('rS', {t: hm(b.from), h: hours(p.minutes), s: Math.round(p.seconds)})) + '</p><p class="ho-fine">' + esc(t('rL', {t: hm(b.last)})) + '</p><p class="ho-fine">' + esc(t('yesS')) + '</p>' + (b.silent ? h.go : h.msg)) +
      (b.stopped && !z ? '<section class="ax-plan"><p>' + esc(t('zS2')) + '</p>' + h.btn('simple', t('zGo'), 'ld-btn--glass', '', {off: h.busy}) + '</section>' : '') + h.pics + h.del;
  }
  function note() { return '<p class="ho-then ax-label">' + esc(t('label')) + '</p>'; }

  if (on()) D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-ax]'); if (!b || b.disabled || b.tagName === 'INPUT') return; var k = b.getAttribute('data-ax'), v = b.getAttribute('data-v'); e.preventDefault();
    if (k === 'fig') return figOpen(); if (k === 'pick') return pickOpen(); if (k === 'go') return go(); if (k === 'keepF') return figKeep();
    if (k === 'world' && ST) { ST.w = {id: v, say: ST.w && ST.w.say || LOOK && LOOK.world.say || ''}; ST.msg = ''; paint(); if (v === 'own') { var o = D.getElementById('axOwn'); if (o) o.focus(); } return; }
    if (!FIG) return; if (k === 'cand') FIG.n = +v; else if (k === 'way') { if (FIG.way !== v) { FIG.way = v; FIG.colours = null; FIG.msg = ''; FIG.n = -1; } } else FIG[k] = v; figPaint();
  });
  if (on()) D.addEventListener('change', function (e) {
    var b = e.target, k = b && b.getAttribute && b.getAttribute('data-ax'); if (k === 'mine' && ST) { ST.mine = b.checked; return; } if (!FIG) return; if (k === 'perm') { FIG.perm = b.checked; return figPaint(); }
    if (k !== 'photo' || !b.files || !b.files[0]) return; var f = FIG; colours(b.files[0]).then(function (c) { if (FIG !== f) return; f.colours = c; f.msg = ''; figPaint(); }, function () { if (FIG !== f) return; f.msg = t('photoNo'); figPaint(); });
  });
  W.StudioAxiom = {on: on, open: open, is: is, prev: prev, make: make, note: note, word: t, title: function () { return t('t'); }, sub: function () { return t('sub'); }, _T: T, _sketch: sketch};
})();
