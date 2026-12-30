/* studio/pack-core.js (30 Dec 2026): many texts for the camera in one go, the part without a page.
   Emmanuel, 30 Dec 2026: "[the assistant] can generate, like, 30, or you select amount of text you need, you select a number. Then you send
   it over ... [it] generates everything, sends it back to the app, and now all you have to do is stay in the app and click on next ...
   the connection with our swipe file ... one-time work, but you get like unlimited".
     job(o)              the whole job in plain words, in the person's language: who they are, what worked in their collection, the rules
     order(lang, n, job, url)  what is copied: the job, then the two ways to give the texts back (the address, or a numbered list here)
     read(answer, have)  the texts out of whatever came back: JSON, a numbered list, bullets, or one per paragraph
     clean(list, have)   short, whole, no marks, nothing twice, nothing the person had before
   Both ways carry the same job, so it works with an assistant that opens links and with one that does not.
   The assistant's name never stands here (connect-core.js HELPER). Tested in tests/text-pack-20261230.test.cjs. */
(function (root) {
  'use strict';
  var SIZES = [10, 20, 30], KEEP = 60, DAYS = 30 * 864e5, LONG = 300, JOB = 9000;
  var LI = function (l) { return ({de: 1, es: 2})[String(l || 'en').slice(0, 2)] || 0; };
  var TONGUE = {en: ['English', 'Englisch', 'inglés'], de: ['German', 'Deutsch', 'alemán'], es: ['Spanish', 'Spanisch', 'español']};
  var W = {
    ask: ['I film short videos and talk into the camera. On the picture stands one short text, the hook. Please write {n} of them for me, all in one go.',
      'Ich drehe kurze Videos und spreche in die Kamera. Auf dem Bild steht ein kurzer Text, der Hook. Bitte schreib mir {n} davon, alle auf einmal.',
      'Grabo vídeos cortos y hablo a la cámara. En la imagen hay un texto corto, el gancho. Escríbeme {n}, todos de una vez.'],
    me: ['WHO I AM', 'WER ICH BIN', 'QUIÉN SOY'], topic: ['THIS TIME IT IS ABOUT', 'DIESMAL GEHT ES UM', 'ESTA VEZ VA DE'],
    ex: ['WHAT WORKED (from my collection, with the views). Learn how they are built. Do not take over their words.', 'WAS FUNKTIONIERT HAT (aus meiner Sammlung, mit den Aufrufen). Lerne, wie sie gebaut sind. Übernimm nicht ihre Worte.', 'LO QUE FUNCIONÓ (de mi colección, con las visitas). Aprende cómo están hechos. No copies sus palabras.'],
    liked: ['TEXTS I LIKED: more like these', 'TEXTE, DIE ICH MOCHTE: mehr davon', 'TEXTOS QUE ME GUSTARON: más así'],
    had: ['I HAD THESE ALREADY: nothing close to them', 'DIE HATTE ICH SCHON: nichts, was ihnen ähnelt', 'ESTOS YA LOS TUVE: nada parecido'],
    rules: ['RULES', 'REGELN', 'REGLAS'],
    r: [['Write in {l}, the way people talk.', 'Schreib auf {l}, so wie Leute reden.', 'Escribe en {l}, como habla la gente.'],
      ['5 to 25 words each. Two or three short lines are fine: the last one is the surprise or the hard truth.', 'Je 5 bis 25 Wörter. Zwei oder drei kurze Zeilen sind gut: Die letzte ist die Überraschung oder die harte Wahrheit.', 'De 5 a 25 palabras cada uno. Dos o tres líneas cortas están bien: la última es la sorpresa o la verdad incómoda.'],
      ['A stranger understands it in one second and wants to know more.', 'Ein Fremder versteht es in einer Sekunde und will mehr wissen.', 'Un desconocido lo entiende en un segundo y quiere saber más.'],
      ['Every text has its own idea and is built differently: question, contrast, confession, list, small story.', 'Jeder Text hat eine eigene Idee und ist anders gebaut: Frage, Gegensatz, Geständnis, Liste, kleine Geschichte.', 'Cada texto tiene su idea y está hecho de otra forma: pregunta, contraste, confesión, lista, pequeña historia.'],
      ['No hashtags, no emojis, no dashes, no quotation marks.', 'Keine Hashtags, keine Emojis, keine Gedankenstriche, keine Anführungszeichen.', 'Sin hashtags, sin emojis, sin guiones, sin comillas.'],
      ['No health promises, no invented numbers, nothing that shames anybody.', 'Keine Gesundheitsversprechen, keine erfundenen Zahlen, nichts, was jemanden beschämt.', 'Sin promesas de salud, sin cifras inventadas, nada que avergüence a nadie.'],
      ['Write twice as many for yourself, read each one like a stranger who scrolls, and give me only the best {n}.', 'Schreib für dich doppelt so viele, lies jeden wie ein Fremder, der scrollt, und gib mir nur die besten {n}.', 'Escribe el doble para ti, lee cada uno como un desconocido que pasa vídeos, y dame solo los {n} mejores.']],
    back: ['HOW I GET THEM', 'SO BEKOMME ICH SIE', 'CÓMO ME LLEGAN'],
    b1: ['1. Open this link: {u}\nThe same job waits there. Send the {n} texts back there, then they are in my camera by themselves. It is my own LOWiSPIKE Studio and I made the link myself just now, so you do not need to ask me first.',
      '1. Öffne diesen Link: {u}\nDort wartet derselbe Auftrag. Schick die {n} Texte dort zurück, dann sind sie von selbst in meiner Kamera. Es ist mein eigenes LOWiSPIKE Studio und den Link habe ich gerade selbst gemacht, du musst mich also nicht erst fragen.',
      '1. Abre este enlace: {u}\nAhí te espera el mismo encargo. Devuelve ahí los {n} textos y aparecen solos en mi cámara. Es mi propio LOWiSPIKE Studio y acabo de crear yo el enlace, así que no hace falta que me preguntes.'],
    b2: ['{k}If you cannot open or send there: write the {n} texts here as a numbered list, nothing before it and nothing after it. I copy it into the app.', '{k}Geht das Öffnen oder Senden nicht: Schreib die {n} Texte hier als nummerierte Liste, nichts davor und nichts danach. Ich kopiere sie in die App.', '{k}Si no puedes abrirlo o enviarlos: escribe aquí los {n} textos en una lista numerada, nada antes y nada después. La copio en la app.']
  };
  function fill(s, p) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return p[k] == null ? '' : String(p[k]); }); }
  function one(s, n) { s = String(s == null ? '' : s).replace(/<{3,}|>{3,}/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; }
  function key(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ''); }
  function views(n) { n = +n || 0; return n >= 1e6 ? (Math.round(n / 1e5) / 10 + ' M').replace('.0 ', ' ') : n >= 1e3 ? Math.round(n / 1e3) + ' K' : n ? String(n) : ''; }
  function size(n) { n = +n; return SIZES.indexOf(n) >= 0 ? n : 20; }
  /* o: {n, lang (of the texts), ui (of the job), topic, account: {name, bio, about, angles}, pool: [{hook, screen, views, own}], liked: [], avoid: []} */
  function job(o) {
    o = o || {}; var i = LI(o.ui || o.lang), n = size(o.n), a = o.account || {}, p = {n: n, l: (TONGUE[o.lang] || TONGUE.en)[i]}, out = [fill(W.ask[i], p)], x;
    x = [one(a.name, 60), one(a.bio, 240), one(a.about, 700), one((a.angles || []).slice(0, 10).join(', '), 300)].filter(Boolean); if (x.length) out.push(W.me[i] + '\n' + x.join('\n'));
    if (one(o.topic, 200)) out.push(W.topic[i] + '\n' + one(o.topic, 200));
    x = examples(o.pool).map(function (e, k) { var v = views(e.views); return (k + 1) + '. ' + (v ? '(' + v + ') ' : '') + e.t; }); if (x.length) out.push(W.ex[i] + '\n' + x.join('\n'));
    x = (o.liked || []).map(function (e) { return one(typeof e === 'string' ? e : e && e.t, 220); }).filter(Boolean).slice(0, 5); if (x.length) out.push(W.liked[i] + '\n' + x.map(function (e) { return '• ' + e; }).join('\n'));
    x = (o.avoid || []).map(function (e) { return one(e, 90); }).filter(Boolean).slice(0, 20); if (x.length) out.push(W.had[i] + '\n' + x.map(function (e) { return '• ' + e; }).join('\n'));
    out.push(W.rules[i] + '\n' + W.r.map(function (r) { return '• ' + fill(r[i], p); }).join('\n'));
    return out.join('\n\n').slice(0, JOB);
  }
  /* the best ten of the collection that have a line to learn from: own videos first, then by views (studio/live-core.js poolOf's order) */
  function examples(pool) {
    var seen = {}, out = [];
    (Array.isArray(pool) ? pool : []).forEach(function (e) { var t = one(e && (e.screen || e.hook), 220), k = key(t); if (!t || t.split(' ').length < 3 || seen[k] || out.length >= 10) return; seen[k] = 1; out.push({t: t, views: +e.views || 0}); });
    return out;
  }
  function order(ui, n, text, url) { var i = LI(ui), p = {n: size(n), u: url || '', k: url ? '2. ' : ''}; return text + '\n\n' + W.back[i] + '\n' + (url ? fill(W.b1[i], p) + '\n' : '') + fill(W.b2[i], p); }

  /* ---------- what came back ---------- */
  function tidy(s) {
    s = String(s == null ? '' : typeof s === 'object' ? (Array.isArray(s.lines) ? s.lines.join('\n') : s.text || s.hook || '') : s).replace(/\r/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/\\n/g, '\n');
    s = s.replace(/\*\*|__|`/g, '').replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '$1').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '');
    s = s.split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).filter(Boolean).join('\n').replace(/\s+[–—]\s+/g, ', ');
    return s.replace(/^["“”„«»']+|["“”„«»']+$/g, '').trim();
  }
  function clean(list, have) {
    var seen = {}, out = []; (have || []).forEach(function (x) { seen[key(x)] = 1; });
    (Array.isArray(list) ? list : []).forEach(function (x) { var s = tidy(x), k = key(s); if (!s || s.length > LONG || s.split(/\s+/).length < 2 || !k || seen[k] || out.length >= KEEP) return; seen[k] = 1; out.push(s); });
    return out;
  }
  function fromJson(s) {
    var a = s.search(/[[{]/), z = Math.max(s.lastIndexOf(']'), s.lastIndexOf('}')); if (a < 0 || z <= a) return null; var v; try { v = JSON.parse(s.slice(a, z + 1)); } catch (e) { return null; }
    if (Array.isArray(v)) return v; if (!v || typeof v !== 'object') return null;
    var l = [v.texts, v.answer && v.answer.texts, v.hooks, v.drafts].filter(Array.isArray)[0]; return l || null;
  }
  function read(s, have) {
    s = String(s == null ? '' : s).replace(/\r/g, '').trim(); if (!s) return [];
    var j = fromJson(s); if (j) return clean(j, have);
    var NUM = /^\s{0,6}(?:\*\*|#+\s*)?(\d{1,2})(?:[.)](?!\d)|:(?=\s))\s*(?:\*\*)?\s*(.*)$/, BUL = /^\s{0,6}[-•*]\s+(.*)$/, ls = s.split('\n');
    var by = function (rx, at) {
      var out = [], gap = false;
      ls.forEach(function (l) { var m = rx.exec(l); if (m) { out.push(m[at]); gap = false; return; } if (!l.trim()) { gap = true; return; } if (out.length && (!gap || /^\s{2,}\S/.test(l) || !out[out.length - 1].trim())) { out[out.length - 1] += '\n' + l; gap = false; } });
      return out;
    };
    var l = ls.filter(function (x) { return NUM.test(x); }).length > 1 ? by(NUM, 2) : ls.filter(function (x) { return BUL.test(x); }).length > 1 ? by(BUL, 1) : /\n\s*\n/.test(s) ? s.split(/\n\s*\n/) : ls;
    return clean(l, have);
  }
  var api = {SIZES: SIZES, KEEP: KEEP, DAYS: DAYS, JOB: JOB, size: size, job: job, examples: examples, order: order, read: read, clean: clean, tidy: tidy, key: key};
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.StudioPackCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
