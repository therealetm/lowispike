/* studio/find-core.js (31 Dec 2026): the texts that are missing in the saved videos, looked for by the person's own assistant; the part without a page.
   Emmanuel, 31 Dec 2026: "in the playlist, some of them don't even have the whole entire script ... it should give me something that I take to
   [the assistant] ... search the person up ... find the script ... if [it] can't do that, it will say it can't, but maybe it can guess ... But it has to say it."
     job(vids, ui)      the job in plain words: every video with a number, who made it, its first line and its link
     order(ui, job, url)  what is copied: the job, then the two ways back (the address, or a list in the chat)
     clean(list, n)     the answers [{n, state: 'found' | 'guess' | 'link', text, note}], one per video, nothing else
     read(answer, n)    the same out of a pasted chat answer (JSON, or lines "3 | found | the words")
   The assistant's name never stands here (connect-core.js HELPER). Tested in tests/find-texts-20261231.test.cjs. */
(function (root) {
  'use strict';
  var MAX = 20, LONG = 2600;
  function LI(l) { return ({de: 1, es: 2})[String(l || 'en').slice(0, 2)] || 0; }
  function s(v) { return String(v == null ? '' : v); }
  function one(v, n) { return s(v).replace(/<{3,}|>{3,}/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
  function fill(x, p) { return x.replace(/\{(\w+)\}/g, function (m, k) { return p[k] == null ? '' : s(p[k]); }); }
  var W = {
    ask: ['I saved these short videos in my LOWiSPIKE Studio, but their text is missing. Please find the text of each one: what is said, or what is written on the picture when nobody speaks.',
      'Ich habe diese kurzen Videos in meinem LOWiSPIKE Studio gespeichert, aber ihr Text fehlt. Bitte finde den Text von jedem: was gesagt wird, oder was im Bild steht, wenn niemand spricht.',
      'Guardé estos vídeos cortos en mi LOWiSPIKE Studio, pero falta su texto. Busca el texto de cada uno: lo que se dice, o lo que pone en la imagen si nadie habla.'],
    vids: ['THE VIDEOS', 'DIE VIDEOS', 'LOS VÍDEOS'], by: ['by', 'von', 'de'], first: ['first line', 'erste Zeile', 'primera frase'], nolink: ['no link, please search for it', 'kein Link, bitte such es', 'sin enlace, búscalo'],
    rules: ['HOW', 'SO GEHT ES', 'CÓMO'],
    r: [['Open the link. If that does not work, search for the person and the video in a public place: TikTok, Instagram, the web.', 'Öffne den Link. Geht das nicht, such die Person und das Video öffentlich: TikTok, Instagram, Internet.', 'Abre el enlace. Si no funciona, busca a la persona y el vídeo en público: TikTok, Instagram, la web.'],
      ['Found it: write the words exactly as they are, in the language of the video. State: found.', 'Gefunden: Schreib die Worte genau so auf, in der Sprache des Videos. Stand: found.', 'Encontrado: escribe las palabras tal cual, en el idioma del vídeo. Estado: found.'],
      ['Not found, but you can tell what it says from the first line or the description: write your best guess. State: guess. Never call a guess found.', 'Nicht gefunden, aber die erste Zeile oder die Beschreibung verrät es: Schreib deine beste Vermutung. Stand: guess. Nenn eine Vermutung nie found.', 'No lo encuentras, pero la primera frase o la descripción lo dejan ver: escribe tu mejor suposición. Estado: guess. Nunca llames found a una suposición.'],
      ['Neither works: leave the text empty and say in one short sentence which link you need. State: link.', 'Beides geht nicht: Lass den Text leer und sag in einem kurzen Satz, welchen Link du brauchst. Stand: link.', 'Ninguna de las dos: deja el texto vacío y di en una frase corta qué enlace necesitas. Estado: link.'],
      ['Do not log in anywhere and do not post anything.', 'Melde dich nirgends an und poste nichts.', 'No inicies sesión en ningún sitio y no publiques nada.']],
    back: ['HOW I GET THEM', 'SO BEKOMME ICH SIE', 'CÓMO ME LLEGAN'],
    b1: ['1. Open this link: {u}\nThe same job waits there. Send the answers back there, then the texts are in my app by themselves. It is my own LOWiSPIKE Studio and I made the link myself just now, so you do not need to ask me first.',
      '1. Öffne diesen Link: {u}\nDort wartet derselbe Auftrag. Schick die Antworten dort zurück, dann sind die Texte von selbst in meiner App. Es ist mein eigenes LOWiSPIKE Studio und den Link habe ich gerade selbst gemacht, du musst mich also nicht erst fragen.',
      '1. Abre este enlace: {u}\nAhí te espera el mismo encargo. Devuelve ahí las respuestas y los textos aparecen solos en mi app. Es mi propio LOWiSPIKE Studio y acabo de crear yo el enlace, así que no hace falta que me preguntes.'],
    b2: ['{k}If you cannot open or send there: write one line for each video here, like this: 3 | found | the words. Nothing before it and nothing after it. I copy it into the app.',
      '{k}Geht das Öffnen oder Senden nicht: Schreib hier für jedes Video eine Zeile, so: 3 | found | die Worte. Nichts davor und nichts danach. Ich kopiere sie in die App.',
      '{k}Si no puedes abrir o enviar ahí: escribe aquí una línea por vídeo, así: 3 | found | las palabras. Nada antes y nada después. Yo las copio en la app.']
  };
  function job(vids, ui) {
    var i = LI(ui), l = (vids || []).slice(0, MAX).map(function (v, k) {
      return (k + 1) + '. ' + [one(v.who, 60) && W.by[i] + ' ' + one(v.who, 60), one(v.hook, 160) && W.first[i] + ': "' + one(v.hook, 160).replace(/"/g, "'") + '"', /^https:\/\/[^\s<>"]{4,300}$/.test(s(v.link)) ? v.link : W.nolink[i]].filter(Boolean).join(' · ');
    });
    return W.ask[i] + '\n\n' + W.vids[i] + '\n' + l.join('\n') + '\n\n' + W.rules[i] + '\n' + W.r.map(function (r) { return '• ' + r[i]; }).join('\n');
  }
  function order(ui, text, url) { var i = LI(ui); return text + '\n\n' + W.back[i] + '\n' + (url ? fill(W.b1[i], {u: url}) + '\n' : '') + fill(W.b2[i], {k: url ? '2. ' : ''}); }

  /* ---------- what came back ---------- */
  var SAYS = {found: 'found', gefunden: 'found', encontrado: 'found', guess: 'guess', guessed: 'guess', vermutung: 'guess', 'suposición': 'guess', link: 'link', enlace: 'link', none: 'link', missing: 'link'};
  function clean(list, n) {
    var seen = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (a) {
      if (!a || typeof a !== 'object') return; var k = Math.round(+a.n), st = SAYS[s(a.state).toLowerCase().trim()], text = s(a.text).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().replace(/^["“”„«»]+|["“”„«»]+$/g, '').trim().slice(0, LONG);
      if (!(k >= 1 && k <= n) || seen[k] || !st) return; if (st !== 'link' && text.length < 3) st = 'link';   /* "found" without words is not found */
      seen[k] = 1; out.push({n: k, state: st, text: st === 'link' ? '' : text, note: one(a.note || (st === 'link' ? text : ''), 200)});
    });
    return out;
  }
  function read(x, n) {
    x = s(x).replace(/\r/g, '').trim(); var a = x.search(/[[{]/), z = Math.max(x.lastIndexOf(']'), x.lastIndexOf('}')), v = null;
    if (a >= 0 && z > a) { try { v = JSON.parse(x.slice(a, z + 1)); } catch (e) { v = null; } if (v && !Array.isArray(v)) v = v.videos || v.answer && v.answer.videos; if (Array.isArray(v)) return clean(v, n); }
    var out = [], cur = null;
    x.split('\n').forEach(function (l) {
      var m = /^\W{0,4}(\d{1,2})\s*[|.):]\s*\W{0,3}([\p{L}]+)\W{0,3}\s*[|:]\s*(.*)$/u.exec(l);
      if (m && SAYS[m[2].toLowerCase()]) { cur = {n: +m[1], state: m[2], text: m[3]}; out.push(cur); } else if (cur && l.trim()) cur.text += '\n' + l.trim();
    });
    return clean(out, n);
  }
  var api = {MAX: MAX, job: job, order: order, clean: clean, read: read, _W: W};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.StudioFindCore = api;
})(this);
