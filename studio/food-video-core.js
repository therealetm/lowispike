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

  /* ---- place (29 Dec 2026, second go; Emmanuel on a video made from a phone screenshot: "the design is bad"). The board from top to
     bottom: the title's own band, a zone of chalk labels, the photo as wide as the board allows, a second zone of labels. Nothing
     shares a place: no label reaches into the title's band, into the photo or into another label (tests prove it for every count).
     The photo is first cut to the box that holds the food (crop), so a screenshot's phone bars, a wall or an empty counter are gone
     and the food fills the frame; the labels grow when a wide photo leaves room. */
  var TITLE = {x: 50, y: 26, w: 980, h: 146};
  var TOP = 180, BOT = 60, SIDE = 30, ROW = 112, RUN = 66, GAP = 56, HALF = (W - 2 * SIDE - GAP) / 2;
  function rows(n) { return n > 4 ? 2 : 1; }
  /* the room a zone of r label rows takes above or below the photo (none: a small margin), and where the photo may sit between
     two zones: all of the board's width but a small margin */
  function zone(r) { return r ? RUN + r * ROW : 24; }
  function areaFor(rt, rb) { return {x: SIDE, y: TOP + zone(rt), w: W - 2 * SIDE, h: H - BOT - TOP - zone(rt) - zone(rb)}; }
  function area(n) { var r = rows(n == null ? 6 : n); return areaFor(r, r); }
  function frameIn(a, pw, ph) {
    pw = +pw > 0 ? +pw : 1; ph = +ph > 0 ? +ph : 1;
    var s = Math.min(a.w / pw, a.h / ph), w = Math.round(pw * s), h = Math.round(ph * s);
    return {x: Math.round((W - w) / 2), y: Math.round(a.y + (a.h - h) / 2), w: w, h: h};
  }
  function frame(pw, ph, n) { return frameIn(area(n), pw, ph); }
  function spotOf(p) { var x = +(p && p.x), y = +(p && p.y); return isFinite(x) && isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1 ? {x: x, y: y} : null; }
  /* spots(list, n): n places or null. One bad place makes the whole list unusable: an arrow on the wrong food is worse than none. */
  function spots(list, n) {
    if (!Array.isArray(list) || list.length < n) return null; var out = [];
    for (var i = 0; i < n; i++) { var s = spotOf(list[i]); if (!s) return null; out.push(s); }
    return out;
  }
  function boxOf(b) {
    var v = [b && b.x0, b && b.y0, b && b.x1, b && b.y1].map(function (q) { return typeof q === 'number' ? q : NaN; });
    return v.every(function (q) { return isFinite(q) && q >= 0 && q <= 1; }) && v[2] > v[0] && v[3] > v[1] ? {x0: v[0], y0: v[1], x1: v[2], y1: v[3]} : null;
  }
  /* crop(pw, ph, box, sp) -> {sx, sy, sw, sh}: the part of the photo that is shown, in the photo's own pixels. The food's box plus a
     small margin, grown so every named part is inside it, kept inside the picture, and widened inside the picture until its shape
     is between 3:4 and 4:3 (a thin strip would be tiny on the board). A box that would leave less than a third of the picture's
     width or height is not believed, and no box means the whole picture, as before. */
  function crop(pw, ph, box, sp) {
    pw = +pw > 0 ? +pw : 1; ph = +ph > 0 ? +ph : 1;
    var full = {sx: 0, sy: 0, sw: Math.round(pw), sh: Math.round(ph)}, b = boxOf(box); if (!b) return full;
    var x0 = b.x0 * pw, y0 = b.y0 * ph, x1 = b.x1 * pw, y1 = b.y1 * ph, pad = 0.06 * Math.min(pw, ph);
    (Array.isArray(sp) ? sp : []).forEach(function (s) { s = spotOf(s); if (!s) return; x0 = Math.min(x0, s.x * pw - pad); x1 = Math.max(x1, s.x * pw + pad); y0 = Math.min(y0, s.y * ph - pad); y1 = Math.max(y1, s.y * ph + pad); });
    var m = 0.02 * Math.max(x1 - x0, y1 - y0);
    x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(pw, x1 + m); y1 = Math.min(ph, y1 + m);
    var w = x1 - x0, h = y1 - y0, nw, nh;
    if (w < pw / 3 || h < ph / 3) return full;
    if (w / h < 0.75) { nw = Math.min(pw, h * 0.75); x0 = Math.max(0, Math.min(pw - nw, x0 - (nw - w) / 2)); w = nw; }
    else if (w / h > 4 / 3) { nh = Math.min(ph, w * 0.75); y0 = Math.max(0, Math.min(ph - nh, y0 - (nh - h) / 2)); h = nh; }
    var sx = Math.round(x0), sy = Math.round(y0);
    return {sx: sx, sy: sy, sw: Math.max(1, Math.min(Math.round(w), Math.round(pw) - sx)), sh: Math.max(1, Math.min(Math.round(h), Math.round(ph) - sy))};
  }
  /* spotsIn(sp, crop, pw, ph): the places measured on the cut photo, or null when one of them is not on it (no arrow rather than a wrong one) */
  function spotsIn(sp, cr, pw, ph) {
    if (!Array.isArray(sp) || !cr) return null; var out = [];
    for (var i = 0; i < sp.length; i++) {
      var s = spotOf(sp[i]); if (!s) return null;
      var x = (s.x * pw - cr.sx) / cr.sw, y = (s.y * ph - cr.sy) / cr.sh; if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null;
      out.push({x: x, y: y});
    }
    return out;
  }
  /* a wide photo leaves room above and below it: the labels and their rows grow into it (up to a third bigger) */
  function grow(fr, a) { return 1 + Math.min(0.35, Math.max(0, a.h - fr.h) / 1600); }
  /* the label slots of one zone (above the photo or below it) that holds c labels: one in the middle or at a side, two side by
     side, three with the third in the middle one row further out. The third one's arrow first runs straight through the gap
     between the two (via), so no arrow crosses a label. */
  function zoneSlots(fr, g, top, c, tips) {
    var px = Math.round(68 * g), y = top ? fr.y - Math.round(92 * g) : fr.y + fr.h + Math.round(100 * g), d = Math.round(ROW * g) * (top ? -1 : 1);
    var mid = {x: 540, y: y, top: top, max: 940, px: px, via: null}, l = {x: SIDE + HALF / 2, y: y, top: top, max: HALF, px: px, via: null}, r = {x: W - SIDE - HALF / 2, y: y, top: top, max: HALF, px: px, via: null};
    if (c === 1) return tips ? [l, mid, r] : [mid];
    return c === 2 ? [l, r] : [l, r, {x: 540, y: y + d, top: top, max: 900, px: px, via: {x: 540, y: y + Math.round(50 * g) * (top ? 1 : -1)}}];
  }
  /* which label takes which slot: with places, the choice that makes all arrows together shortest (short arrows do not cross);
     without, in order */
  function assign(tips, free) {
    var n = tips.length, best = null, bd = Infinity, pick = [], used = [], i;
    if (tips[0]) (function go(k, sum) {
      if (sum >= bd) return; if (k === n) { bd = sum; best = pick.slice(); return; }
      for (var q = 0; q < free.length; q++) { if (used[q]) continue; used[q] = true; pick[k] = q; go(k + 1, sum + Math.abs(free[q].x - tips[k].x) * 0.6 + Math.abs(free[q].y - tips[k].y)); used[q] = false; }
    })(0, 0);
    if (!best) { best = []; for (i = 0; i < n; i++) best.push(i); }
    return best;
  }
  function tipsOf(fr, sp, n) { var out = []; for (var i = 0; i < n; i++) out.push(sp ? {x: fr.x + sp[i].x * fr.w, y: fr.y + sp[i].y * fr.h} : null); return out; }
  /* place(pw, ph, steps, sp) -> {fr: the photo's place, lay: [{x, y (the label's middle), top, max (its widest), px (its tallest
     letters), via, tip: {x, y} | null}] in the parts' order}. pw x ph is the cut photo, steps the labels (their words, or how wide
     each one is when written, or just how many), sp their places on the cut photo or null.
     First it is decided which labels go above the photo and which below (with places: nearest; without: the first ones above).
     A zone without labels gives its room to the photo; two labels side by side share the width by the length of their words, so
     a long name is not written smaller than a short one; and the whole block sits in the middle between the title and the bottom. */
  function place(pw, ph, steps, sp) {
    var n = typeof steps === 'number' ? steps : steps.length, lens = typeof steps === 'number' ? null : steps.map(function (s) { return typeof s === 'number' && s > 0 ? s : Math.max(4, String(s).length); });
    var r = rows(n), a1 = areaFor(r, r), f1 = frameIn(a1, pw, ph), g1 = grow(f1, a1), up = [], i;
    if (sp) { var s1 = (n === 1 ? zoneSlots(f1, g1, true, 1, null).concat(zoneSlots(f1, g1, false, 1, null)) : zoneSlots(f1, g1, true, r + 1, null).concat(zoneSlots(f1, g1, false, r + 1, null))), b1 = assign(tipsOf(f1, sp, n), s1); for (i = 0; i < n; i++) up.push(s1[b1[i]].top); }
    else { var ct = n < 3 ? n : n < 5 ? 2 : 3; for (i = 0; i < n; i++) up.push(i < ct); }
    var nt = up.filter(Boolean).length, nb = n - nt, a = areaFor(nt > 2 ? 2 : nt ? 1 : 0, nb > 2 ? 2 : nb ? 1 : 0), fr = frameIn(a, pw, ph), g = grow(fr, a), tips = tipsOf(fr, sp, n), lay = [];
    [true, false].forEach(function (top) {
      var ids = []; for (i = 0; i < n; i++) if (up[i] === top) ids.push(i); if (!ids.length) return;
      var free = zoneSlots(fr, g, top, ids.length, sp), b = assign(ids.map(function (k) { return tips[k]; }), free), row = [];
      ids.forEach(function (k, q) { var s = free[b[q]]; lay[k] = {x: s.x, y: s.y, top: s.top, max: s.max, px: s.px, via: tips[k] ? s.via : null, tip: tips[k]}; if (ids.length > 1 && s.max === HALF) row[s.x < 540 ? 0 : 1] = k; });
      if (lens && row[0] != null && row[1] != null) {   /* the two side by side: the longer name gets more of the row */
        var wl = Math.round(2 * HALF * Math.max(0.38, Math.min(0.62, lens[row[0]] / (lens[row[0]] + lens[row[1]])))), wr = 2 * HALF - wl, gx = SIDE + wl + GAP / 2;
        lay[row[0]].x = SIDE + wl / 2; lay[row[0]].max = wl; lay[row[1]].x = W - SIDE - wr / 2; lay[row[1]].max = wr;
        ids.forEach(function (k) { var L = lay[k]; if (L.max === 900) { L.x = gx; L.max = 2 * Math.min(gx - SIDE, W - SIDE - gx); if (L.via) L.via = {x: gx, y: L.via.y}; } });
      }
    });
    /* the block (labels, photo, labels) in the middle of the room under the title */
    var t0 = fr.y, t1 = fr.y + fr.h; lay.forEach(function (l) { var bx = box(l); t0 = Math.min(t0, bx.y); t1 = Math.max(t1, bx.y + bx.h); });
    var dy = Math.round((TOP + 10 + H - BOT - t0 - t1) / 2);
    fr.y += dy; lay.forEach(function (l) { l.y += dy; if (l.via) l.via.y += dy; if (l.tip) l.tip.y += dy; });
    return {fr: fr, lay: lay};
  }
  /* the title on one line, or on two when it is long (it is never written tiny) */
  function titleLines(t) {
    t = clean(t, 60); if (t.length <= 24 || t.indexOf(' ') < 0) return t ? [t] : [];
    var best = -1, mid = t.length / 2; for (var i = 0; i < t.length; i++) if (t.charAt(i) === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return [t.slice(0, best), t.slice(best + 1)];
  }
  /* the room a label may take (its letters, its underline) and the title's band: what the tests hold apart */
  /* 29 Dec 2026 (found using the live app): a name that does not fit its place even in the smallest writing ("Paprikastreifen und
     Frühlingszwiebeln") ran off both edges and over its neighbour. Such a name is written by its first part; the voice still says all of it. */
  function shortName(s) {
    var t = String(s == null ? '' : s).trim(), cut = t.split(/\s+(?:und|and|y|e|mit|with|con|in|auf|on|en)\s+|\s*[,&+(\/]\s*/i)[0].trim();
    if (cut && cut.length >= 3 && cut.length < t.length) return cut;
    var w = t.split(/\s+/); return w.length > 2 ? w.slice(0, 2).join(' ') : t;
  }
  function box(l) { return {x: l.x - l.max / 2, y: Math.round(l.y - l.px * 0.6), w: l.max, h: Math.round(l.px * 1.22) + 8}; }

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
    pickQ: ['Which meal becomes a video?', 'Welches Essen wird ein Video?', '¿Qué comida se convierte en vídeo?'], upT: ['New photo', 'Neues Foto', 'Foto nueva'], upS: ['Take one or pick one from your phone', 'Aufnehmen oder vom Handy wählen', 'Hazla o elígela del móvil'],
    otherM: ['Another meal', 'Anderes Essen', 'Otra comida'],
    taking: ['One moment, the dish is coming.', 'Moment, das Gericht kommt.', 'Un momento, el plato ya viene.'],
    moreM: ['Show more', 'Mehr zeigen', 'Ver más'], mealA: ['Make a video of: {d}', 'Video machen aus: {d}', 'Hacer un vídeo de: {d}'], mealNo: ['This photo did not open. Try another one.', 'Dieses Foto ging nicht auf. Nimm ein anderes.', 'Esta foto no se abrió. Prueba con otra.'],
    sub: ['Your meal photo becomes a short video.', 'Aus deinem Essensfoto wird ein kurzes Video.', 'Tu foto de comida se convierte en un vídeo corto.'],
    order: ['This is on the plate, in this order (tap ✕ to leave one out):', 'Das ist auf dem Teller, in dieser Reihenfolge (✕ lässt eins weg):', 'Esto hay en el plato, en este orden (✕ quita uno):'],
    words: ['Writing the words…', 'Schreibe den Text…', 'Escribiendo el texto…'], voice: ['{n} is speaking the words…', '{n} spricht den Text…', '{n} está leyendo el texto…'],
    film: ['Putting your video together…', 'Setze dein Video zusammen…', 'Montando tu vídeo…'], ready: ['Your video is ready', 'Dein Video ist fertig', 'Tu vídeo está listo'],
    keep: ['Keep this page open. It takes about as long as the video is.', 'Lass diese Seite offen. Es dauert etwa so lang wie das Video.', 'Deja esta página abierta. Tarda lo que dura el vídeo.'],
    /* 30 Dec 2026: the plate is read, and the words are spoken, by the person's own assistant ({n}); the app has no AI of its own here */
    guest: ['In the Creator Studio, {n} reads the photo and speaks the words for you.', 'Im Creator Studio liest {n} das Foto und spricht den Text für dich.', 'En el Creator Studio, {n} lee la foto y dice el texto por ti.'],
    signIn: ['See the Creator Studio', 'Creator Studio ansehen', 'Ver el Creator Studio'],
    plateQ: ['What is on the plate?', 'Was ist auf dem Teller?', '¿Qué hay en el plato?'], plateP: ['Rice, salmon, avocado', 'Reis, Lachs, Avocado', 'Arroz, salmón, aguacate'],
    plateOr: ['Or write it yourself:', 'Oder schreib es selbst:', 'O escríbelo tú:'], noVoiceGo: ['Go on without a voice', 'Ohne Stimme weiter', 'Seguir sin voz'],
    unread: ['{n} did not read this photo. Write down what is on it, with a comma in between.', '{n} hat dieses Foto nicht gelesen. Schreib auf, was drauf ist, mit Komma dazwischen.', '{n} no ha leído esta foto. Escribe lo que hay, separado por comas.'],
    noVoiceIn: ['This one has no sound. The voice comes from {n}: connect it in the Creator Studio, then tap Make it again.', 'Dieses Video ist ohne Ton. Die Stimme kommt von {n}: Verbinde es im Creator Studio und tippe dann auf Nochmal machen.', 'Este no tiene sonido. La voz viene de {n}: conéctalo en el Creator Studio y toca Hacerlo otra vez.'],
    noVoice: ['No voice came back from {n}, so this one has no sound. Tap Make it again to try with a voice.', 'Von {n} kam keine Stimme zurück, deshalb ist dieses Video ohne Ton. Tippe auf Nochmal machen für einen Versuch mit Stimme.', 'No llegó la voz de {n}, así que este no tiene sonido. Toca Hacerlo otra vez para probar con voz.'],
    save: ['Save video', 'Video speichern', 'Guardar vídeo'], post: ['Post it', 'Posten', 'Publicar'], pics: ['The pictures, one by one (tap to save):', 'Die Bilder einzeln (antippen zum Speichern):', 'Las imágenes, una a una (toca para guardar):'],
    sheet: ['All pictures on one sheet', 'Alle Bilder auf einem Blatt', 'Todas las imágenes en una hoja'], again: ['Make it again', 'Nochmal machen', 'Hacerlo otra vez'], del: ['Delete', 'Löschen', 'Borrar'],
    said: ['What the voice says', 'Was die Stimme sagt', 'Lo que dice la voz'], made: ['Your food videos', 'Deine Essens-Videos', 'Tus vídeos de comida'],
    ePhoto: ['This photo could not be read. Choose another photo and tap Make the video.', 'Dieses Foto ließ sich nicht lesen. Wähle ein anderes Foto und tippe auf Video machen.', 'No se pudo leer esta foto. Elige otra y toca Hacer el vídeo.'],
    eDevice: ['This browser cannot film videos. Open LOWiSPIKE in Safari or Chrome and tap Make the video.', 'Dieser Browser kann keine Videos filmen. Öffne LOWiSPIKE in Safari oder Chrome und tippe auf Video machen.', 'Este navegador no puede grabar vídeos. Abre LOWiSPIKE en Safari o Chrome y toca Hacer el vídeo.'],
    eSpace: ['The video is made. This phone cannot keep it in the app, so save it now.', 'Das Video ist fertig. Das Handy kann es nicht in der App behalten, also speichere es jetzt.', 'El vídeo está hecho. El móvil no puede guardarlo en la app, así que guárdalo ahora.'],
    eStopped: ['The video stopped half way because the page was closed. Nothing was charged. Tap to make it again.', 'Das Video hat mittendrin aufgehört, weil die Seite zu war. Es wurde nichts berechnet. Tippe, um es nochmal zu machen.', 'El vídeo se paró a medias porque la página se cerró. No se cobró nada. Toca para hacerlo otra vez.'],
    /* 29 Dec 2026, later: the real AI video is made by the person's own assistant ({n}); the on-phone one is the storyboard */
    withHelper: ['Make it with {n}', 'Mit {n} machen', 'Hacerlo con {n}'],
    withHelperS: ['You cook your meal, as a real AI video. {n} makes it; it costs no credits here.', 'Du kochst dein Essen, als echtes KI-Video. {n} macht es; hier kostet es keine Credits.', 'Tú cocinas tu plato, en un vídeo de IA de verdad. Lo hace {n}; aquí no cuesta créditos.'],
    board: ['Quick storyboard on this phone', 'Schnelles Storyboard auf diesem Handy', 'Storyboard rápido en este móvil'],
    boardOnly: ['Make the video', 'Video machen', 'Hacer el vídeo'],
    fromHelper: ['From {n}', 'Von {n}', 'De {n}'],
    jobReady: ['Ready', 'Fertig', 'Listo'],
    jobWait: ['Waiting · {m} min', 'Wartet · {m} Min.', 'Esperando · {m} min'],
    ask: ['Or let your own AI assistant make a longer one', 'Oder lass deinen eigenen KI-Assistenten ein längeres machen', 'O deja que tu propio asistente de IA haga uno más largo'],
    askWait: ['Waiting for your assistant · {m} min. Open your assistant and tell it to check LOWiSPIKE.', 'Warte auf deinen Assistenten · {m} Min. Öffne deinen Assistenten und sag ihm, er soll bei LOWiSPIKE nachsehen.', 'Esperando a tu asistente · {m} min. Abre tu asistente y dile que mire en LOWiSPIKE.'],
    askSent: ['Sent. Open your assistant and tell it to check LOWiSPIKE. The finished video appears here.', 'Gesendet. Öffne deinen Assistenten und sag ihm, er soll bei LOWiSPIKE nachsehen. Das fertige Video erscheint hier.', 'Enviado. Abre tu asistente y dile que mire en LOWiSPIKE. El vídeo terminado aparece aquí.'],
    rowT: ['Cooking video', 'Kochvideo', 'Vídeo de cocina'], rowS: ['From a photo of your meal', 'Aus einem Foto deines Essens', 'Con una foto de tu comida'],
    /* 29 Dec 2026 (Emmanuel: "Who even generated this voiceover and just added these words on top? ... How many credits did that even
       spend? It should say, you know, or was that free?"): what it cost and who made it, one quiet line before the tap and one on the ready page */
    cost: ['Free, no credits used. The app makes it on this phone from your photo{more}.', 'Kostenlos, keine Credits verbraucht. Die App macht es auf diesem Handy aus deinem Foto{more}.', 'Gratis, sin gastar créditos. La app lo hace en este móvil con tu foto{more}.'],
    costMore: [', and {n} speaks the words', ', und {n} spricht den Text', ', y {n} lee el texto'],
    who: ['Free, no credits used. The app made it on this phone from your photo.', 'Kostenlos, keine Credits verbraucht. Die App hat es auf diesem Handy aus deinem Foto gemacht.', 'Gratis, sin gastar créditos. La app lo hizo en este móvil con tu foto.'],
    whoWords: ['The words come from what is on your plate.', 'Der Text kommt von dem, was auf deinem Teller ist.', 'El texto sale de lo que hay en tu plato.'],
    whoVoice: ['The voice is from {n}.', 'Die Stimme ist von {n}.', 'La voz es de {n}.'],
    moreT: ['More AI', 'Mehr KI', 'Más IA'], moreS: ['Your AI assistant, your own key', 'Dein KI-Assistent, dein eigener Schlüssel', 'Tu asistente de IA, tu propia clave']
  };
  function t(k, lang, v) { var a = T[k] || [k], s = a[li(lang)] || a[0]; if (v) for (var q in v) s = s.split('{' + q + '}').join(String(v[q])); return s; }
  function why(reason, lang) { return t({photo: 'ePhoto', device: 'eDevice', space: 'eSpace', stopped: 'eStopped'}[reason] || 'eStopped', lang); }

  /* 30 Dec 2026 (Emmanuel: "People have already uploaded their food ... so they can click on the food, and that then is basically them
     selecting a food image to turn into AI video, or they can upload"). One posted meal, read from its message (the format is
     community-chat-core.js mealBody / meal(); tests/food-video-meals-20261230.test.cjs keeps the two equal). names = LowiFoodNames.
     steps: what the photo check saw on the plate, so nobody has to write it down and no AI has to read the photo again. */
  var MEAL = /(?:^|\s)\u{1F37D}\uFE0F? (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png))#l=(?:low|mid|high)&n=([A-Za-z0-9%._~!*'()-]{1,400})(?=\s|$)/u;
  function mealOf(row, lang, names) {
    var m = MEAL.exec(String((row && row.body) || '')), name = '', md = row && row.meal; if (!m || (row.user_id && m[2] !== row.user_id)) return null;
    try { name = decodeURIComponent(m[3]).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); } catch (e) { }
    if (!name) return null;
    var steps = (md && Array.isArray(md.items) ? md.items : []).map(function (x) { var n = clean(x && x.name, 40); return n && names && names.say ? names.say(n, lang) : n; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 6);
    return {id: String(row.id || ''), src: m[1], name: name, steps: steps};
  }
  /* newest first, every picture once */
  function meals(rows, lang, names) { var seen = {}; return (rows || []).map(function (r) { return mealOf(r, lang, names); }).filter(function (x) { if (!x || seen[x.src]) return false; seen[x.src] = 1; return true; }); }

  var api = {W: W, H: H, mealOf: mealOf, meals: meals, LANGS: LANGS, STAGES: STAGES, REASONS: REASONS, TITLE: TITLE, TOP: TOP, BOT: BOT, area: area, WORDS: WORDS, T: T, clean: clean, stepsOf: stepsOf, script: script, weight: weight, silentSecs: silentSecs,
    timeline: timeline, shotAt: shotAt, frame: frame, spots: spots, boxOf: boxOf, crop: crop, spotsIn: spotsIn, place: place, box: box, shortName: shortName, titleLines: titleLines, job: job, step: step, progress: progress, revive: revive, t: t, why: why};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StudioFoodCore = api;
})(typeof window !== 'undefined' ? window : this);
