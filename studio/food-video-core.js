/* LOWiSPIKE Studio · Food video, the part without a screen (29 Dec 2026).
   Emmanuel: "make AI video generation actually work, end to end, for a normal person, in ONE tap. No brainer ... Most people will never
   paste a link, never open a second app ... every tap produces either a working generation or an honest, human error with a retry."
   The road that needs nothing from the person and costs nothing: their own meal photo, the parts the app read from it, each part
   written on in chalk with an arrow whose tip sits on that part, a voice that says it, put together on the phone (studio/food-video.js).
   This file is the rules: the words that are said, how long each shot is (the video is exactly as long as the voice), where the
   photo and the chalk labels sit on the 1080 x 1920 picture, and the stages a video goes through. Browser: window.StudioFoodCore;
   tests: require(). */
(function (root) {
  'use strict';
  var W = 1080, H = 1920;
  var LANGS = ['en', 'de', 'es'];
  function li(l) { var i = LANGS.indexOf(String(l || '').slice(0, 2).toLowerCase()); return i < 0 ? 0 : i; }
  function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function stepsOf(a) { var out = []; (Array.isArray(a) ? a : []).forEach(function (s) { s = clean(s, 40); if (s && out.indexOf(s) < 0 && out.length < 6) out.push(s); }); return out; }

  /* ---- the words. Three openers per language, picked by the title so the same meal always opens the same way; nothing about health,
     no numbers that were not counted, no rating. */
  var WORDS = {
    hook: [['You only need {n} things for this plate.', 'Stop for a second. You can copy this plate tonight.', 'This is on my plate today.'],
      ['Für diesen Teller brauchst du nur {n} Dinge.', 'Stopp kurz. Diesen Teller kannst du heute Abend nachmachen.', 'Das liegt heute auf meinem Teller.'],
      ['Para este plato solo necesitas {n} cosas.', 'Para un momento. Este plato lo puedes copiar esta noche.', 'Esto es lo que hay hoy en mi plato.']],
    first: ['First, {s}.', 'Zuerst: {s}.', 'Primero, {s}.'], then: [['Then {s}.', 'Next, {s}.', 'After that, {s}.'], ['Dann: {s}.', 'Danach: {s}.', 'Als Nächstes: {s}.'], ['Luego, {s}.', 'Después, {s}.', 'A continuación, {s}.']], last: ['And on top, {s}.', 'Und obendrauf: {s}.', 'Y encima, {s}.'],
    one: ['Here it is: {s}.', 'Hier ist es: {s}.', 'Aquí está: {s}.'],
    all: ['All of it on one plate.', 'Alles auf einem Teller.', 'Todo en un solo plato.'],
    end: ['That is my {t}. Save it for later.', 'Das ist mein Teller: {t}. Speicher ihn dir für später.', 'Este es mi plato: {t}. Guárdalo para luego.'],
    endBare: ['That is my plate. Save it for later.', 'Das ist mein Teller. Speicher ihn dir für später.', 'Este es mi plato. Guárdalo para luego.']
  };
  function seedOf(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function low(s, l) { return l === 1 ? s : s.charAt(0).toLowerCase() + s.slice(1); }   /* German keeps its capital nouns */
  /* script(title, steps, lang) -> {parts: [{k: 'hook' | 'step' | 'all' | 'end', i, say}], text} */
  function script(title, steps, lang) {
    var l = li(lang), st = stepsOf(steps), t = clean(title, 60), parts = [];
    if (!st.length) return null;
    var solo = st.length === 1, hk = WORDS.hook[l][solo ? 2 : seedOf(t + '|' + st.join('|')) % 3];   /* one part: no counting, no "first", no "all of it" */
    parts.push({k: 'hook', i: -1, say: hk.split('{n}').join(String(st.length))});
    st.forEach(function (s, i) { var f = solo ? WORDS.one[l] : i === 0 ? WORDS.first[l] : i === st.length - 1 && st.length > 1 ? WORDS.last[l] : WORDS.then[l][(i - 1) % 3]; parts.push({k: 'step', i: i, say: f.split('{s}').join(low(s, l))}); });
    if (!solo) parts.push({k: 'all', i: -1, say: WORDS.all[l]});
    parts.push({k: 'end', i: -1, say: t ? WORDS.end[l].split('{t}').join(low(t, l)) : WORDS.endBare[l]});
    return {parts: parts, text: parts.map(function (p) { return p.say; }).join(' '), steps: st, title: t, lang: LANGS[l]};
  }

  /* ---- time. Each part gets its share of the voice by its words (a sentence end counts as a breath), so the picture changes when
     the voice gets there. timeline(parts, secs): secs is the voice's length; without a voice the parts get a calm reading speed. The
     last shot ends exactly at `secs` (plus nothing): video length = voice length. */
  function weight(say) { return String(say).split(/\s+/).filter(Boolean).length + 1.4; }
  function silentSecs(parts) { return Math.round(parts.reduce(function (a, p) { return a + Math.max(1.5, weight(p.say) * 0.36); }, 0) * 100) / 100; }
  function timeline(parts, secs) {
    var w = parts.map(function (p) { return weight(p.say); }), sum = w.reduce(function (a, b) { return a + b; }, 0);
    var total = secs > 0 ? +secs : silentSecs(parts), t = 0;
    return parts.map(function (p, i) { var d = total * w[i] / sum, a = t; t += d; return {k: p.k, i: p.i, say: p.say, t0: a, t1: i === parts.length - 1 ? total : t}; });
  }
  function shotAt(shots, t) { for (var i = 0; i < shots.length; i++) if (t < shots[i].t1) return i; return shots.length - 1; }

  /* ---- place. The photo sits whole in the middle of a dark board (never cut, never stretched); the chalk labels sit on the board
     above and below it, two to a row, and each one's arrow ends on its part of the plate. */
  var BOX = {x: 40, y: 330, w: 1000, h: 1260};
  function frame(pw, ph) {
    pw = +pw > 0 ? +pw : 1; ph = +ph > 0 ? +ph : 1;
    var s = Math.min(BOX.w / pw, BOX.h / ph), w = Math.round(pw * s), h = Math.round(ph * s);
    return {x: Math.round((W - w) / 2), y: Math.round(BOX.y + (BOX.h - h) / 2), w: w, h: h};
  }
  function spotOf(p) { var x = +(p && p.x), y = +(p && p.y); return isFinite(x) && isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1 ? {x: x, y: y} : null; }
  /* spots(list, n): n places or null. One bad place makes the whole list unusable: an arrow on the wrong food is worse than none. */
  function spots(list, n) {
    if (!Array.isArray(list) || list.length < n) return null; var out = [];
    for (var i = 0; i < n; i++) { var s = spotOf(list[i]); if (!s) return null; out.push(s); }
    return out;
  }
  /* the label slots: above the photo and below it, two side by side next to the photo and one in the middle behind them. The middle
     one's arrow first runs straight through the gap between the two (via), so no arrow ever crosses another label. */
  function slots(fr) {
    var out = [];
    [true, false].forEach(function (top) {
      var y = top ? fr.y - 70 : fr.y + fr.h + 96, d = top ? -104 : 104;
      out.push({x: 285, y: y, top: top, max: 450, via: null}, {x: 795, y: y, top: top, max: 450, via: null}, {x: 540, y: y + d, top: top, max: 900, via: {x: 540, y: y + (top ? 46 : -46)}});
    });
    return out;
  }
  /* layout(n, fr, sp) -> [{x, y (the label's middle), top, max (its widest), via, tip: {x, y} | null}] in the parts' order */
  function layout(n, fr, sp) {
    var free = slots(fr), out = [];
    for (var i = 0; i < n; i++) {
      var tip = sp ? {x: fr.x + sp[i].x * fr.w, y: fr.y + sp[i].y * fr.h} : null, best = 0, bd = Infinity;
      for (var k = 0; k < free.length; k++) {
        var f = free[k], d = tip ? Math.abs(f.x - tip.x) * 0.6 + Math.abs(f.y - tip.y) : k;
        if (d < bd) { bd = d; best = k; }
      }
      var s = free.splice(best, 1)[0]; out.push({x: s.x, y: s.y, top: s.top, max: s.max, via: tip ? s.via : null, tip: tip});
    }
    return out;
  }

  /* ---- stages. One line of them, in order; a video is either on one of them, ready, or stopped with a reason the person can read. */
  var STAGES = ['words', 'voice', 'film', 'ready'];
  var REASONS = ['photo', 'device', 'space', 'stopped'];
  function job(id, meal) { return {id: String(id), stage: 'words', pct: 0, err: '', voiced: false, title: clean(meal && meal.title, 60), steps: stepsOf(meal && meal.steps), ts: 0}; }
  /* step(job, event) -> a new job. Events: {to: stage} moves forward only; {pct}; {voiced}; {fail: reason}; {retry: true}. */
  function step(j, ev) {
    var n = {}; for (var k in j) n[k] = j[k]; ev = ev || {};
    if (ev.retry) { if (n.stage !== 'ready') { n.stage = 'words'; n.pct = 0; n.err = ''; n.voiced = false; } return n; }
    if (n.err || n.stage === 'ready') return n;   /* a stopped or finished video takes nothing but a retry */
    if (ev.fail) { n.err = REASONS.indexOf(ev.fail) >= 0 ? ev.fail : 'stopped'; return n; }
    if (ev.to && STAGES.indexOf(ev.to) > STAGES.indexOf(n.stage)) { n.stage = ev.to; n.pct = ev.to === 'ready' ? 1 : 0; }
    if (typeof ev.pct === 'number' && n.stage !== 'ready') n.pct = Math.max(n.pct, Math.min(1, ev.pct));
    if (ev.voiced === true) n.voiced = true;
    return n;
  }
  /* how far along the whole thing is, 0..1, for one bar: the words and the voice are short, the filming is the long part */
  function progress(j) { var at = {words: 0, voice: 0.08, film: 0.25, ready: 1}[j.stage] || 0, span = {words: 0.08, voice: 0.17, film: 0.75, ready: 0}[j.stage] || 0; return Math.min(1, at + span * (j.pct || 0)); }
  /* a job that was still being made when the app closed cannot go on by itself (the phone films it): it is shown as stopped */
  function revive(j) { if (!j || typeof j !== 'object' || !j.id) return null; return j.stage !== 'ready' && !j.err ? step(j, {fail: 'stopped'}) : j; }

  var T = {
    sub: ['Your meal photo becomes a short video with chalk labels and a voice. Free, ready in about half a minute.', 'Aus deinem Essensfoto wird ein kurzes Video mit Kreide-Beschriftung und Stimme. Kostenlos, in etwa einer halben Minute fertig.', 'Tu foto de comida se convierte en un vídeo corto con rótulos de tiza y voz. Gratis, listo en medio minuto.'],
    order: ['These get a chalk label, in this order (tap ✕ to leave one out):', 'Diese bekommen eine Kreide-Beschriftung, in dieser Reihenfolge (✕ lässt eins weg):', 'Estos llevan rótulo de tiza, en este orden (✕ quita uno):'],
    words: ['Writing the words…', 'Schreibe den Text…', 'Escribiendo el texto…'], voice: ['Recording the voice…', 'Nehme die Stimme auf…', 'Grabando la voz…'],
    film: ['Putting your video together…', 'Setze dein Video zusammen…', 'Montando tu vídeo…'], ready: ['Your video is ready', 'Dein Video ist fertig', 'Tu vídeo está listo'],
    keep: ['Keep this page open. It takes about as long as the video is.', 'Lass diese Seite offen. Es dauert etwa so lang wie das Video.', 'Deja esta página abierta. Tarda lo que dura el vídeo.'],
    guest: ['Sign in (free) and the app names every part of your plate and gives the video a voice. Without it you get the photo with one label and no sound.', 'Melde dich an (kostenlos), dann benennt die App jeden Teil deines Tellers und das Video bekommt eine Stimme. Ohne Anmeldung gibt es das Foto mit einer Beschriftung und ohne Ton.', 'Inicia sesión (gratis) y la app nombra cada parte de tu plato y le pone voz al vídeo. Sin sesión sale la foto con una etiqueta y sin sonido.'],
    signIn: ['Sign in', 'Anmelden', 'Iniciar sesión'],
    unread: ['The app could not read this plate just now. Choose the photo again in a moment, or make the video with one label.', 'Die App konnte diesen Teller gerade nicht lesen. Wähle das Foto gleich nochmal, oder mach das Video mit einer Beschriftung.', 'La app no pudo leer este plato ahora. Elige la foto otra vez en un momento, o haz el vídeo con una sola etiqueta.'],
    noVoiceIn: ['This one has no sound: the voice needs you to be signed in. Sign in, then tap Make again.', 'Dieses Video ist ohne Ton: Für die Stimme musst du angemeldet sein. Melde dich an und tippe dann auf Nochmal.', 'Este no tiene sonido: para la voz tienes que iniciar sesión. Inicia sesión y toca Otra vez.'],
    noVoice: ['The voice could not be recorded this time, so this one has no sound. Tap Make again to try with voice.', 'Die Stimme ging diesmal nicht, deshalb ist dieses Video ohne Ton. Tippe auf Nochmal für einen Versuch mit Stimme.', 'La voz no se pudo grabar esta vez, así que este no tiene sonido. Toca Otra vez para probar con voz.'],
    save: ['Save video', 'Video speichern', 'Guardar vídeo'], post: ['Post it', 'Posten', 'Publicar'], pics: ['The pictures, one by one (tap to save):', 'Die Bilder einzeln (antippen zum Speichern):', 'Las imágenes, una a una (toca para guardar):'],
    sheet: ['All pictures on one sheet', 'Alle Bilder auf einem Blatt', 'Todas las imágenes en una hoja'], again: ['Make it again', 'Nochmal machen', 'Hacerlo otra vez'], del: ['Delete', 'Löschen', 'Borrar'],
    said: ['What the voice says', 'Was die Stimme sagt', 'Lo que dice la voz'], made: ['Your food videos', 'Deine Essens-Videos', 'Tus vídeos de comida'],
    ePhoto: ['This photo could not be read. Choose another photo and tap Make the video.', 'Dieses Foto ließ sich nicht lesen. Wähle ein anderes Foto und tippe auf Video machen.', 'No se pudo leer esta foto. Elige otra y toca Hacer el vídeo.'],
    eDevice: ['This browser cannot film videos. Open LOWiSPIKE in Safari or Chrome and tap Make the video.', 'Dieser Browser kann keine Videos filmen. Öffne LOWiSPIKE in Safari oder Chrome und tippe auf Video machen.', 'Este navegador no puede grabar vídeos. Abre LOWiSPIKE en Safari o Chrome y toca Hacer el vídeo.'],
    eSpace: ['The video is made, but this phone is too full to keep it. Save it now.', 'Das Video ist fertig, aber auf dem Handy ist kein Platz, um es zu behalten. Speichere es jetzt.', 'El vídeo está hecho, pero el móvil está lleno. Guárdalo ahora.'],
    eStopped: ['The video stopped half way because the page was closed. Nothing was charged. Tap to make it again.', 'Das Video hat mittendrin aufgehört, weil die Seite zu war. Es wurde nichts berechnet. Tippe, um es nochmal zu machen.', 'El vídeo se paró a medias porque la página se cerró. No se cobró nada. Toca para hacerlo otra vez.'],
    ask: ['Or let your own AI assistant make a longer one', 'Oder lass deinen eigenen KI-Assistenten ein längeres machen', 'O deja que tu propio asistente de IA haga uno más largo'],
    askWait: ['Waiting for your assistant · {m} min. Open your assistant and tell it to check LOWiSPIKE.', 'Warte auf deinen Assistenten · {m} Min. Öffne deinen Assistenten und sag ihm, er soll bei LOWiSPIKE nachsehen.', 'Esperando a tu asistente · {m} min. Abre tu asistente y dile que mire en LOWiSPIKE.'],
    askSent: ['Sent. Open your assistant and tell it to check LOWiSPIKE. The finished video appears here.', 'Gesendet. Öffne deinen Assistenten und sag ihm, er soll bei LOWiSPIKE nachsehen. Das fertige Video erscheint hier.', 'Enviado. Abre tu asistente y dile que mire en LOWiSPIKE. El vídeo terminado aparece aquí.'],
    rowT: ['Make a food video', 'Essens-Video machen', 'Hacer un vídeo de comida'], rowS: ['From your meal photo. Free, one tap', 'Aus deinem Essensfoto. Kostenlos, ein Tipp', 'Con tu foto de comida. Gratis, un toque'],
    moreT: ['More AI', 'Mehr KI', 'Más IA'], moreS: ['A video of you, your own assistant, credits', 'Ein Video von dir, dein eigener Assistent, Credits', 'Un vídeo tuyo, tu propio asistente, créditos']
  };
  function t(k, lang, v) { var a = T[k] || [k], s = a[li(lang)] || a[0]; if (v) for (var q in v) s = s.split('{' + q + '}').join(String(v[q])); return s; }
  function why(reason, lang) { return t({photo: 'ePhoto', device: 'eDevice', space: 'eSpace', stopped: 'eStopped'}[reason] || 'eStopped', lang); }

  var api = {W: W, H: H, LANGS: LANGS, STAGES: STAGES, REASONS: REASONS, BOX: BOX, WORDS: WORDS, T: T, clean: clean, stepsOf: stepsOf, script: script, weight: weight, silentSecs: silentSecs,
    timeline: timeline, shotAt: shotAt, frame: frame, spots: spots, slots: slots, layout: layout, job: job, step: step, progress: progress, revive: revive, t: t, why: why};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StudioFoodCore = api;
})(typeof window !== 'undefined' ? window : this);
