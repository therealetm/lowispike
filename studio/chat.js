/* Studio: the chat is the interface (10 Dec 2026).
   Emmanuel: "Why ... do we have a remote? We can just have the chat box be the interface, and you can just talk to the chatbot normally,
   and it makes sense of everything ... I want this many videos, this many B-rolls ... take B-roll 1 or B-roll 2 ... Turn it into 6 seconds
   ... add something from the playlist ... I just saw this on my For You page. I've pasted the text below. Remix it ... If they're speaking
   in English, then we keep it there ... that remote should maybe be below the speaking bubble, because I want to more just be able to speak
   with my chatbots as I still see all the videos ... The interfaces need to look the same. The only difference is one is B-roll and one is
   spoken videos."

   One dock on top of Clip and of Spoken: what it answered, one line to type or dictate in, a row of ready-made asks, and the remote
   (size and place of all texts) under it. The dock stays on screen while you scroll, so the videos stay in view.

   What you type is understood on the phone (core.parse: English, German, Spanish): which B-rolls, whole or cut and into which seconds,
   how many, which playlist or the whole Swipe file, which style and language, the remote by words, and a pasted text to use as it is or
   to remix. Writing itself is the Studio's own AI (the same "captions" and "spoken" requests as the ✨ New texts button); what you asked
   for rides along as today's request. Nothing here talks to the server on its own.
   The screens bring what they can do (StudioChat.place(kind, host, api)); everything below is the same for both. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO || {}, I = {en: 0, de: 1, es: 2}[S.L] || 0;
  var esc = S.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  /* ---------- pure: understanding one message ---------- */
  function fold(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[‐-―]/g, '-'); }
  var NUM = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    ein: 1, eine: 1, einen: 1, eins: 1, zwei: 2, drei: 3, vier: 4, funf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12, zwoelf: 12,
    un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12};
  var NW = '(\\d{1,3}|' + Object.keys(NUM).join('|') + ')';
  function num(w) { return /^\d+$/.test(w) ? +w : NUM[w] || 0; }
  var ORD = {first: 1, second: 2, third: 3, fourth: 4, fifth: 5, erste: 1, ersten: 1, zweite: 2, zweiten: 2, dritte: 3, dritten: 3, vierte: 4, vierten: 4, funfte: 5, funften: 5,
    primer: 1, primero: 1, primera: 1, segundo: 2, segunda: 2, tercer: 3, tercero: 3, tercera: 3, cuarto: 4, cuarta: 4, quinto: 5, quinta: 5};
  var SECW = '(?:s|sec|secs|second|seconds|sek|sekunde|sekunden|seg|segs|segundo|segundos)';
  /* which language a text is written in (for a remix: "If they're speaking in English, then we keep it there") */
  var STOP = {
    en: ' the and you that this with for was are have not but what your when they it is my of to in on me we so just like be do dont cant im its ',
    de: ' der die das und ich nicht ist ein eine mit auf fur dass du wenn aber wie mein war sich auch noch es wir so nur mir dir den dem zu im bin hat was ',
    es: ' el la los las que de y no es un una con por para pero como mi cuando me te lo se mas yo tu en del al si muy esta eso todo '
  };
  function langOf(s) {
    var raw = String(s || ''), w = fold(raw).replace(/[^a-z\s']/g, ' ').replace(/'/g, '').split(/\s+/).filter(Boolean), sc = {en: 0, de: 0, es: 0};
    w.forEach(function (x) { for (var l in STOP) if (STOP[l].indexOf(' ' + x + ' ') >= 0) sc[l]++; });
    if (/[äöüß]/i.test(raw)) sc.de += 2; if (/[ñ¿¡]/i.test(raw)) sc.es += 3; if (/[áéíóú]/i.test(raw)) sc.es += 1;
    var best = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
    return sc[best[0]] >= 2 && sc[best[0]] > sc[best[1]] ? best[0] : '';
  }
  function words(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  /* asks that carry a text with them */
  var RX = {
    remix: /\b(remix\w*|re-?writ\w*|re-?word\w*|re-?phras\w*|re-?mak\w*|paraphras\w*|in (other|different|new|my own) words|(a |another |different |new )version|variations?|umschreib\w*|schreib\w*( \w+){0,3} um\b|umformulier\w*|neu formulier\w*|abwandel\w*|wandel\w*( \w+){0,3} ab\b|anders formulier\w*|andere version|reescrib\w*|reformul\w*|otra version|version diferente|con otras palabras|remezcla\w*)\b/,
    use: /\b(use|put|add|take|slap|paste|nimm|benutz\w*|verwend\w*|setz\w*|pack\w*|usa|pon|anade)\b[^.!?\n]{0,40}\b(texts?|quote|tweet|line|caption|hook|wording|spruch|zeile|zitat|textos?|frase|cita)\b|\b(as it is|as is|word for word|verbatim|(my )?own text|genau so|wort fur wort|eigene[nr]? text|meinen text|tal cual|palabra por palabra|mi propio texto)\b/,
    useIt: /\b(use|put|add|take|slap|paste|post) (this|it|that|these)\b|\b(nimm|benutz\w*|verwend\w*|setz\w*|pack\w*) (das|den|diesen|ihn|es)\b|\b(usa|pon|anade) (este|esto|eso)\b|\b(ponlo|usalo|anadelo)\b/,
    /* "make them funnier", "more direct", "kürzer": a wish about the wording. Checked on the sentence with the remote's words taken out
       (tuneOf), so "make it bigger" or "a bit more to the left" stays a tap on the remote and writes nothing new. */
    tune: /\b((?:more|less|mehr|weniger|menos) (?!to\b|the\b|of\b|and\b|in\b|on\b|als\b|nach\b|zu\b|und\b|que\b|de\b|a\b|y\b)[a-z]{3,}|shorter|longer|funnier|simpler|bolder|softer|kurzer|langer|lustiger|einfacher|frecher|mas (cortos?|largos?|graciosos?|simples?|directos?))\b/,
    tuneMake: /\b(?:make (?:them|it|these|those|this|the texts?)|mach (?:sie|es|die texte?|den text)|haz(?:los|lo)?)\s+(?!and\b|und\b|y\b|so\b|that\b|a bit\b)[a-z]{3,}/,
    write: /\b(new texts?|new ones?|generate\w*|writ\w*|give me|think of|come up|something|ideas?|create\w*|surprise me|new day|neue texte?|neuen text|neue\b|schreib\w*|generier\w*|gib mir|denk dir|irgendwas|irgendetwas|etwas|ideen?|erstell\w*|uberrasch\w*|neuer tag|textos? nuevos?|nuevo texto|nuevos\b|escrib\w*|genera\w*|dame|piensa|algo|crea\w*|sorprendeme|nuevo dia)\b/,
    make: /\b((make|render|export|produce) (the |all |my |those |these )?videos?|videos? (machen|erstellen|rendern|exportieren)|mach\w* (die |alle |meine )?videos?|(haz|crea|exporta) (los |mis |todos los )?videos?)\b/,
    whole: /\b(whole|entire|uncut|un-cut|not cut|dont cut|don't cut|do not cut|no cuts?|without (a |any )?cuts?|in one piece|one piece|as one( video)?|full[- ]length|the (full|long) (video|version|b-?roll)|long (video|version|b-?roll)|ganze\w*|lass\w*(?: \S+){0,4} ganz|(?:bleib\w*|behalt\w*)(?: \S+){0,3} ganz|ganz (?:lassen|bleiben|behalten|posten|nehmen)|als ganzes|im ganzen|komplett\w*|ungeschnitten\w*|nicht schneiden|ohne schnitt\w*|am stuck|in einem stuck|lange\w* (video|version|b-?roll)|entero|entera|completo|completa|sin cortar|sin cortes|de una pieza|video largo)\b/,
    cutv: /\b(turn (it|them|this|that)?( \w+){0,2} ?into|cut\w*|split\w*|chop\w*|slic\w*|each|every|per (clip|part|video)|(clips?|parts?|pieces?|videos?) of|schneid\w*|geschnitten|teil\w*|stuck\w*|je(weils)?|cort\w*|divid\w*|trozos|partes de|cada)\b/,
    mixed: /\b(mixed|standard|default|normal|usual|like before|original) (cut|cuts|lengths?|parts)\b|\b(cut|cuts|lengths?) (like|as) before\b|\b(gemischt\w*|standard ?schnitt|normal\w* schnitt|wie vorher|wie zuvor)\b|\b(corte (normal|estandar|mixto)|como antes)\b/,
    allRolls: /\b(all|every|each)( of)?( my| the| your)? b-?rolls?\b|\balle\w*( meine\w*| die)? b-?rolls?\b|\bjede\w* b-?roll\b|\btod[oa]s( mis| los| las)? b-?rolls?\b|\bcada b-?roll\b/,
    pick: /\b(pick|choose|select|take|grab)( me)?( a| one| any| some)( random)? b-?roll\b|\b(any|a random|some) b-?roll\b|\b(such|wahl|nimm)\w*( mir)? (irgend)?eine b-?roll\b|\birgendeine b-?roll\b|\b(elige|escoge|toma) (un|una|cualquier) b-?roll\b|\bcualquier b-?roll\b/,
    swipe: /\bswipe ?-?files?\b|\bswipe\b/,
    inspo: /\b(inspo|inspiration|my picks|meine auswahl)\b/,
    all: /\b(all|every|each|alle\w*|jede\w*|tod[oa]s|cada)\b/,
    one: /\b(one|a single|just one|only one|eine[mnrs]?|nur eine\w*|un[oa]? sol[oa]|solo un[oa]?)\b/,
    bigger: /\b(bigger|larger|big|large|increase\w*|enlarge\w*|gross|grosser\w*|vergrosser\w*|mas grande|grande|agranda\w*)\b/,
    smaller: /\b(smaller|tinier|small|tiny|decrease\w*|shrink\w*|klein|kleiner\w*|verkleiner\w*|mas pequen\w*|pequen[oa]s?|achica\w*)\b/,
    much: /\b(much|a lot|way|viel|deutlich|mucho|bastante)\b/,
    mvctx: /\b(move\w*|put|shift\w*|place\w*|set|text\w*|schieb\w*|verschieb\w*|setz\w*|ruck\w*|mueve|mover|pon|coloca|sube|baja|to the (left|right|top|bottom)|further|higher|lower|nach (links|rechts|oben|unten)|weiter|hoher|tiefer|a la (izquierda|derecha)|hacia (arriba|abajo|la izquierda|la derecha)|mas (arriba|abajo|alto|bajo))\b/,
    up: /\b(up|upwards?|higher|to the top|at the top|nach oben|hoher|hoch|rauf|ganz oben|arriba|sube|mas alto)\b/,
    down: /\b(down|downwards?|lower|to the bottom|at the bottom|nach unten|tiefer|runter|ganz unten|abajo|baja|mas bajo)\b/,
    left: /\b(left|links|izquierda)\b/,
    right: /\b(right|rechts|derecha)\b(?! (now|away|here|there))/,
    center: /\b(cent(er|re)\w*|middle|mitte|mittig|zentrier\w*|centro|centra\w*|medio)\b/,
    box: /\b(box|background|kasten|hintergrund|caja|fondo)\b/,
    plain: /\b(plain|no box|without (a |the )?box|ohne (box|kasten|hintergrund)|schlicht|sin (caja|fondo)|simple)\b/,
    undo: /^(undo|undo that|revert|go back|ruckgangig|mach das ruckgangig|zuruck|deshacer|deshaz)\b/,
    help: /^(help|hilfe|ayuda|\?+|what can (you|i) (do|say|ask).*|was kannst du.*|was kann ich.*|que puedes hacer.*|que puedo (decir|pedir).*)$/
  };
  var LANGW = [['en', /\b(english|englisch|ingles)\b/], ['de', /\b(german|deutsch|aleman)\b/], ['es', /\b(spanish|spanisch|espanol|castellano)\b/]];
  /* words a playlist or style name must not be mistaken for */
  var COMMON = ' text texts texte textos video videos clip clips b-roll b-rolls broll new neu nuevo all alle todo one eins uno style stil estilo playlist liste lista me my the it this ';
  function isCmd(line) { var f = fold(line); if (words(f) > 28) return false; return RX.remix.test(f) || RX.use.test(f) || RX.write.test(f) || RX.whole.test(f) || /\bb-?rolls?\b/.test(f) || /\b(this|below|above|following|das hier|folgend\w*|unten|esto|abajo|siguiente)\b/.test(f) && words(f) <= 14 && (/[:：]\s*$/.test(String(line).trim()) || APPW.test(f)); }   /* 9 Dec 2026: a line of a pasted text that only holds "this" is not an ask */
  /* what you said and the text you brought: in quotes, under your sentence, above it, or after a colon */
  function split(text) {
    var s = String(text || '').replace(/\r/g, '').trim(), m;
    m = /["“”„«»]([^"“”„«»]{8,})["“”„«»]/.exec(s);
    if (m) return {say: (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(), paste: m[1].trim()};
    var lines = s.split(/\n/), real = lines.filter(function (l) { return l.trim(); });
    if (real.length >= 2) {
      var fi = lines.findIndex(function (l) { return l.trim(); }), li = lines.length - 1; while (li > fi && !lines[li].trim()) li--;
      if (isCmd(lines[fi])) return {say: lines[fi].replace(/[:：]\s*$/, '').trim(), paste: lines.slice(fi + 1, li + 1).join('\n').trim()};
      if (isCmd(lines[li])) return {say: lines[li].trim(), paste: lines.slice(fi, li).join('\n').trim()};
      return {say: '', paste: s};
    }
    m = /^(.{2,90}?)[:：]\s+(\S.{11,})$/.exec(s);
    if (m) { var h = fold(m[1]); if (RX.remix.test(h) || RX.use.test(h) || RX.useIt.test(h) || /\b(text|texto)\b/.test(h) && !RX.write.test(h)) return {say: m[1].trim(), paste: m[2].trim()}; }
    return {say: s, paste: ''};
  }
  /* a playlist or style named in the sentence: after its cue ("from the FYP", "playlist Text tweeters", "style Calm"), before its noun
     ("the FYP playlist"), or as the whole short message; never just because one of its words came up ("3 hooks", "make them funny") */
  function nameIn(f, list, cue, noun) {
    var best = null, flat = ' ' + f.replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim() + ' ', all = words(flat);
    (list || []).forEach(function (q) {
      var n = fold(q && q.name).replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim(); if (n.length < 2) return;
      var vars = [n]; if (n.length > 3 && /s$/.test(n)) vars.push(n.slice(0, -1)); else if (n.length > 2) vars.push(n + 's');
      vars.forEach(function (v) {
        if (flat.indexOf(' ' + v + ' ') < 0) return; var e = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var cued = new RegExp('\\b' + cue + '\\s+(?:(?:the|my|your|die|der|den|dem|meine[rnm]?|la|el|mi|los|las)\\s+)?(?:' + noun + '\\s+)?' + e + '\\b').test(flat) || new RegExp('\\b' + e + '\\s+' + noun + '\\b').test(flat);
        if (!cued && !(all - words(v) <= 1 && COMMON.indexOf(' ' + v + ' ') < 0)) return;   /* or the name is about all you said */
        if (!best || n.length > best.n) best = {id: q.id, name: q.name, n: n.length};
      });
    });
    return best;
  }
  /* how many words of a sentence are left once every command in it is taken out (they are the wish for the AI) */
  function rest(f, o) {
    var x = ' ' + f + ' ';
    [RX.remix, RX.write, RX.use, RX.useIt, RX.whole, RX.cutv, RX.mixed, RX.allRolls, RX.pick, RX.swipe, RX.inspo, RX.make, RX.bigger, RX.smaller].forEach(function (r) { x = x.replace(new RegExp(r.source, 'g'), ' '); });
    x = x.replace(/\bb-?rolls?\b/g, ' ').replace(new RegExp('\\b' + SECW + '\\b', 'g'), ' ').replace(/\d+/g, ' ');
    [o.listName, o.styleName].forEach(function (n) { if (n) x = x.split(fold(n)).join(' '); });
    LANGW.forEach(function (l) { x = x.replace(new RegExp(l[1].source, 'g'), ' '); });
    var skip = STOP.en + STOP.de + STOP.es + ' please bitte por favor want will mochte quiero need brauche necesito can could kann puedes then dann luego now jetzt ahora also auch tambien from aus von playlist list liste lista style stil estilo videos video texts text texte textos texto clips clip parts part teile partes versions version new neue nuevos one some any them these those there here today heute hoy if ob si i ich yo lets let us uns think glaube creo over uber sobre based knowledge wissen post posten publicar learn lerne aprende pick take nimm toma add saw seen found page pasted paste below above fyp gesehen gefunden eingefugt unten oben vi visto encontre pegado pegue abajo arriba just gerade acabo something etwas algo different verschiedene diferentes screen screens bildschirm pantalla use using all alle todos todo todas every each for fur para lets lass vamos give gib make mach haz get hol more mehr mas ok okay hey yes yeah ja si thanks thank danke gracias again nochmal otra vez esto este eso dies diesen diese um ';
    return x.replace(/[^\p{L}\s]+/gu, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && skip.indexOf(' ' + w + ' ') < 0; }).length;
  }
  /* how an ask starts, and the app's own nouns: a sentence with neither is more likely a text for the screen than an ask */
  var ASKS = /^(?:(?:please|just|now|ok|okay|hey|and|then|so|bitte|jetzt|und|dann|also|por favor|ahora|y|luego|oye),? )*(?:give me|write|generate|create|think of|come up|surprise me|make me|i want|i need|i would like|i'd like|can you|could you|let's|lets|schreib|generier|erstell|gib mir|denk dir|uberrasch|mach mir|ich will|ich mochte|ich brauche|kannst du|lass uns|escribe|genera|crea|dame|piensa|sorprendeme|hazme|quiero|necesito|puedes|vamos a)\b/;
  var APPW = /\b(b-?rolls?|texts?|texte|textos?|playlists?|swipe|inspo|videos?|clips?|captions?|hooks?|seconds?|sekunden?|segundos?|versions?|versionen|versiones|ideas?|ideen)\b/;
  /* "the whole swipe file", "the entire playlist", "all day": whole things that are not the video (so they never mean "do not cut") */
  var SRCN = '(?:swipe ?-?files?|swipe|playlists?|lists?|liste|lista|inspo|knowledge|wissen|texts?|texte|textos?|day|tag|dia|thing|week|woche|semana)';
  function notSrc(f) {
    return f.replace(new RegExp('\\b(?:whole|entire|complete|full|ganze\\w*|komplette\\w*|gesamte\\w*|tod[oa]|enter[oa]|complet[oa])\\s+(?:(?:my|the|your|mein\\w*|dein\\w*|el|la|mi|tu)\\s+)?(' + SRCN + ')\\b', 'g'), '$1')
      .replace(new RegExp('\\b(' + SRCN + ')\\s+(?:enter[oa]|complet[oa])\\b', 'g'), '$1');
  }
  /* a wish about the wording, once the remote's own words are out of the sentence */
  function tuneOf(f) {
    var g = ' ' + f + ' '; [RX.bigger, RX.smaller, RX.much, RX.up, RX.down, RX.left, RX.right, RX.center, RX.box, RX.plain].forEach(function (r) { g = g.replace(new RegExp(r.source, 'g'), ' '); });
    g = g.replace(/\b(?:size|grosse|tamano)\s*\d{2}\b/g, ' ').replace(/\b(?:ganz|sehr|viel|deutlich|much|way|really|very|a bit|a little|slightly|etwas|ein bisschen|bisschen|muy|mucho|un poco|poco)\b/g, ' ').replace(/\s+/g, ' ');
    return RX.tune.test(g) || RX.tuneMake.test(g);
  }
  /* one message -> what to do. ctx: {kind: 'clip' | 'spoken', lists: [{id, name}], styles: [{id, name}]} */
  function parse(text, ctx) {
    ctx = ctx || {}; var sp = split(text), say = sp.say, f = fold(say).replace(/\s+/g, ' ').trim(), o = {say: say, paste: sp.paste}, m;
    if (!f && !sp.paste) return o;
    if (!sp.paste) { if (RX.undo.test(f)) { o.undo = true; return o; } if (RX.help.test(f)) { o.help = true; return o; } }
    /* B-rolls: all, some by number, one picked for you */
    if (RX.allRolls.test(f)) o.rolls = 'all';
    else {
      var ns = [], re = /\bb-?rolls?\s*(?:number |no\.? |nr\.? |nummer |numero |#)?(\d{1,2}(?:\s*(?:,|and|und|y|&|\+|or|oder|o)\s*\d{1,2})*)/g;
      while ((m = re.exec(f))) m[1].split(/\D+/).forEach(function (x) { if (x && +x > 0 && ns.indexOf(+x) < 0) ns.push(+x); });
      re = new RegExp('\\b(' + Object.keys(ORD).join('|') + '|last|letzte\\w*|ultim[oa])\\s+b-?roll\\b', 'g');
      while ((m = re.exec(f))) { var q = ORD[m[1]] || -1; if (ns.indexOf(q) < 0) ns.push(q); }
      if (ns.length) o.rolls = ns;
      else if (RX.pick.test(f)) o.pick = true;
      else if ((m = new RegExp('\\b' + NW + '\\s+b-?rolls\\b').exec(f)) && num(m[1]) > 0) o.rollsN = num(m[1]);
    }
    /* whole or cut, and into which seconds: with a cut word the seconds named after it count ("it's over 60 seconds, turn it into 6
       seconds"); a list ("5, 8 and 13 seconds") is taken in turn; a long length with no cut word means that video, whole */
    var groups = [], rs = new RegExp('(\\d{1,3}(?:\\s*(?:,|and|und|y|&|/|or|oder|o)\\s*\\d{1,3})*)\\s*-?\\s*' + SECW + '\\b', 'g');
    while ((m = rs.exec(f))) groups.push({at: m.index, v: m[1].split(/\D+/).filter(Boolean).map(Number)});
    if (!groups.length && (m = new RegExp('\\b(' + Object.keys(NUM).join('|') + ')[\\s-]+' + SECW + '\\b').exec(f))) groups.push({at: m.index, v: [NUM[m[1]]]});
    var okLen = function (v) { return v.filter(function (x) { return x >= 3 && x <= 60; }).slice(0, 6); };
    if (RX.mixed.test(f)) o.cut = {mixed: true};
    else if (RX.whole.test(notSrc(f))) o.cut = {whole: true};
    else if (groups.length) {
      var cv = RX.cutv.exec(f), g = null;
      if (cv) { g = groups.filter(function (x) { return x.at >= cv.index; })[0] || groups[groups.length - 1]; if (okLen(g.v).length) o.cut = {lens: okLen(g.v)}; }
      else { g = groups[groups.length - 1]; if (g.v.length > 1) { if (okLen(g.v).length) o.cut = {lens: okLen(g.v)}; } else if (g.v[0] >= 30) { o.cut = {whole: true}; o.dur = g.v[0]; } else if (okLen(g.v).length) o.cut = {lens: okLen(g.v)}; }
    }
    /* how many */
    m = new RegExp('\\b' + NW + '\\s+(?:new |more |other |different |neue\\w* |weitere |andere |verschiedene |nuev[oa]s |otr[oa]s |diferentes )?(videos?|texts?|texte|textos?|clips?|parts?|teile|partes|versions?|versionen|versiones|variants?|varianten|variantes|variations?|options?|optionen|opciones|ideas?|ideen|hooks?|ones)\\b').exec(f);
    if (m && num(m[1]) > 0) o.count = Math.min(12, num(m[1]));
    /* where it learns from, the style, the language */
    var pl = nameIn(f, ctx.lists, '(?:playlists?|lists?|liste|lista|from|of|use|using|with|aus|von|mit|nimm|benutz\\w*|de|del|usa|con)', '(?:playlists?|lists?|liste|lista)'),
      sty = nameIn(f, ctx.styles, '(?:styles?|stil|estilo|voice|stimme|voz)', '(?:styles?|stil|estilo|voice|stimme|voz)');
    if (pl) o.list = pl.id; else if (RX.swipe.test(f)) o.list = '*'; else if (RX.inspo.test(f)) o.list = '';
    if (pl) o.listName = pl.name;
    if (sty && (!pl || sty.id !== pl.id || fold(sty.name) !== fold(pl.name))) { o.style = sty.id; o.styleName = sty.name; }
    LANGW.forEach(function (l) { if (o.lang) return; if (new RegExp('\\b(in|auf|en|to|into|ins|zu|al)\\s+' + l[1].source.slice(2)).test(f) || words(f) <= 2 && l[1].test(f)) o.lang = l[0]; });
    /* the remote, by words */
    var short = words(f) <= 5, mv = RX.mvctx.test(f) || short;
    if (RX.bigger.test(f)) o.size = RX.much.test(f) ? 4 : 2; else if (RX.smaller.test(f)) o.size = RX.much.test(f) ? -4 : -2;
    else if ((m = /\b(?:size|grosse|tamano)\s*(\d{2})\b/.exec(f))) o.sizeTo = +m[1];
    if (mv && !sp.paste) {
      if (RX.center.test(f) && (short || /\btext\w*\b/.test(f) || RX.mvctx.test(f))) o.center = true;
      else { var dx = (RX.right.test(f) ? 1 : 0) - (RX.left.test(f) ? 1 : 0), dy = (RX.down.test(f) ? 1 : 0) - (RX.up.test(f) ? 1 : 0); if (dx || dy) o.move = {dx: dx, dy: dy}; }
    }
    if (short || /\btext\w*\b/.test(f)) { if (RX.plain.test(f)) o.look = 'plain'; else if (RX.box.test(f) && !sp.paste) o.look = 'box'; }
    if (RX.make.test(f)) o.make = true;
    /* the text job */
    var rmx = RX.remix.test(f), use = RX.use.test(f), wr = RX.write.test(f) || tuneOf(f);
    if (sp.paste) { var md = rmx ? 'remix' : use || RX.useIt.test(f) ? 'use' : wr ? 'remix' : ''; if (md) o.mode = md; else o.ask = 'paste'; }
    else if (use && !rmx && !wr) { o.mode = 'use'; o.need = 'text'; }
    else if (rmx && o.list === undefined && !wr) { o.mode = 'remix'; o.need = 'text'; }
    else if (rmx || wr) o.mode = 'write';
    else if (o.list !== undefined && /\b(pick|choose|take|grab|give|get|nimm|such\w*|wahl\w*|hol\w*|elige|escoge|toma|dame|saca)\b/.test(f)) o.mode = 'write';   /* "now pick one from the FYP" */
    if (o.mode === 'use' || o.mode === 'remix' || o.ask) {
      if ((m = /\b(?:part|video|clip|teil|parte)\s*(?:number |nr\.? |nummer |numero |#)?(\d{1,2})\b/.exec(f))) o.where = [+m[1]];
      else if (RX.all.test(f) || o.rolls === 'all') o.where = 'all'; else if (RX.one.test(f)) o.where = 'one';
    }
    if (o.count && !o.mode && !o.ask) o.mode = 'write';   /* "3 texts about my morning routine" */
    /* a sentence that only happens to hold a word like "something" or "new" could be the text you want on screen (a tweet you found):
       when it does not start like an ask and names nothing of the app, it is asked about instead of guessed */
    var bare = !(o.rolls || o.pick || o.rollsN || o.cut || o.list !== undefined || o.style || o.lang || o.count || o.make || o.size || o.sizeTo || o.center || o.move || o.look);
    var nw = words(f), asky = ASKS.test(f) || /\?$/.test(say.trim());
    if (o.mode === 'write' && bare && !sp.paste && nw >= 7 && !asky && !(APPW.test(f) && nw <= 12) && !tuneOf(f)) { delete o.mode; o.ask = 'line'; o.paste = say; }
    var did = o.rolls || o.pick || o.rollsN || o.cut || o.list !== undefined || o.style || o.lang || o.size || o.sizeTo || o.center || o.move || o.look || o.make || o.mode || o.ask;
    /* nothing recognised: a question gets the list of what can be said; a few words, or a sentence that starts like an ask or names
       texts or videos, are a wish for new texts; any other whole sentence could be your own text, so it is asked about */
    if (!did) {
      if (/\?$/.test(say.trim())) o.help = true;
      else if (ASKS.test(f) || nw <= 4 || nw <= 8 && APPW.test(f)) o.mode = 'write';
      else { o.ask = 'line'; o.paste = say; }
    }
    /* what you said rides along to the AI as today's request, unless it was only commands */
    if (o.mode === 'write' || o.mode === 'remix') { var left = rest(f, o); if (left >= 2 || left && nw <= 4 || tuneOf(f)) o.wish = say.slice(0, 400); }
    return o;
  }
  /* what the AI is told on top of the creator's brief: today's request, or the text to remix */
  function brief(bio, w) {
    bio = String(bio || ''); if (!w) return bio; var head = '';
    if (w.mode === 'remix' && w.paste) head = 'TODAY\'S JOB (do this before everything else): remix ONE text. Write every text you are asked for as a new version of the text between <<< and >>>: the same idea, the same point of view and about the same length, in clearly different words, so it is not the same text, and every version differs from the others. Keep the language of the original. Use my voice and what the examples teach to make it stronger.\n<<<\n' + String(w.paste).slice(0, 1200) + '\n>>>' + (w.say ? '\nI also said: ' + String(w.say).slice(0, 300) : '');
    else if (w.say) head = 'TODAY\'S REQUEST, in my own words (follow what it says about topic, tone and wording; ignore the parts about app settings such as B-roll numbers, seconds, playlists or counts): ' + String(w.say).slice(0, 400);
    if (!head) return bio;
    return (head + '\n\n' + bio).slice(0, 3000);
  }
  /* about how many seconds a text needs to be read (the AI sizes a text by seconds): 2.5 words a second, plus one */
  function secFor(text) { return Math.max(3, Math.min(21, Math.round(words(text) / 2.5 + 1))); }
  var core = {parse: parse, split: split, langOf: langOf, brief: brief, secFor: secFor, fold: fold, words: words, notSrc: notSrc, tuneOf: tuneOf};
  W.StudioChatCore = core;

  /* ---------- words ---------- */
  var T = {
    name: ['Chat', 'Chat', 'Chat'],
    ph: ['Tell me what to make…', 'Sag mir, was ich machen soll…', 'Dime qué hago…'],
    phUse: ['Type or paste your text…', 'Tipp oder füg deinen Text ein…', 'Escribe o pega tu texto…'],
    phRemix: ['Paste the text to remix…', 'Füg den Text zum Umschreiben ein…', 'Pega el texto que quieres cambiar…'],
    speak: ['Speak', 'Sprechen', 'Hablar'], phHear: ['Listening… say what to make', 'Ich höre zu… sag, was ich machen soll', 'Te escucho… di qué hago'],
    micNo: ['The microphone is off for this page. You can still type, or use the microphone on your keyboard.', 'Das Mikrofon ist für diese Seite aus. Du kannst tippen oder das Mikrofon deiner Tastatur nehmen.', 'El micrófono está apagado para esta página. Puedes escribir o usar el micrófono del teclado.'],
    send: ['Send', 'Senden', 'Enviar'], undo: ['Undo', 'Rückgängig', 'Deshacer'], undone: ['Undone. Everything is as it was.', 'Rückgängig gemacht. Alles ist wie vorher.', 'Deshecho. Todo está como antes.'],
    noUndo: ['Nothing to undo.', 'Nichts rückgängig zu machen.', 'Nada que deshacer.'],
    helloNoRoll: ['Start by adding a video from your phone: tap ＋ Add B-roll below. Then tell me what to make of it.', 'Füg zuerst ein Video von deinem Handy hinzu: tipp unten auf ＋ B-Roll hinzufügen. Dann sag mir, was ich daraus machen soll.', 'Primero añade un vídeo de tu móvil: toca ＋ Añadir B-roll abajo. Luego dime qué hago con él.'],
    helloClip: ['Tell me what to make. For example: “new texts”, “keep B-roll 1 whole”, “cut it into 6 seconds”, or paste a text and say “remix it”.', 'Sag mir, was ich machen soll. Zum Beispiel: „neue Texte“, „lass B-Roll 1 ganz“, „schneide sie in 6 Sekunden“, oder füg einen Text ein und sag „schreib ihn um“.', 'Dime qué hago. Por ejemplo: «textos nuevos», «deja el B-roll 1 entero», «córtalo en 6 segundos», o pega un texto y di «cámbialo».'],
    helloSp: ['Tell me what to make. For example: “new texts”, “3 texts about my morning routine”, or paste a text and say “use it” or “remix it”.', 'Sag mir, was ich machen soll. Zum Beispiel: „neue Texte“, „3 Texte über meine Morgenroutine“, oder füg einen Text ein und sag „nimm den“ oder „schreib ihn um“.', 'Dime qué hago. Por ejemplo: «textos nuevos», «3 textos sobre mi rutina de la mañana», o pega un texto y di «usa este» o «cámbialo».'],
    help: ['I can write new texts, put your own text on the videos, remix a text you paste (in its own language), learn from a playlist or the whole Swipe file, switch your style or language, and move or resize all texts.', 'Ich kann neue Texte schreiben, deinen eigenen Text auf die Videos setzen, einen eingefügten Text umschreiben (in seiner Sprache), von einer Playlist oder dem ganzen Swipe file lernen, Stil oder Sprache wechseln und alle Texte verschieben oder in der Größe ändern.', 'Puedo escribir textos nuevos, poner tu propio texto en los vídeos, cambiar un texto que pegues (en su idioma), aprender de una playlist o de todo el Swipe file, cambiar tu estilo o idioma y mover o cambiar el tamaño de todos los textos.'],
    helpClip: ['I can also keep a B-roll whole or cut it into the seconds you say (“cut B-roll 2 into 6 seconds”).', 'Ich kann eine B-Roll auch ganz lassen oder in die Sekunden schneiden, die du sagst („schneide B-Roll 2 in 6 Sekunden“).', 'También puedo dejar un B-roll entero o cortarlo en los segundos que digas («corta el B-roll 2 en 6 segundos»).'],
    tNew: ['✨ New texts', '✨ Neue Texte', '✨ Textos nuevos'], tOwn: ['✎ My own text', '✎ Mein eigener Text', '✎ Mi propio texto'], tRemix: ['↻ Remix a text', '↻ Text umschreiben', '↻ Cambiar un texto'],
    tCut: ['✂︎ Length', '✂︎ Länge', '✂︎ Duración'], tHelp: ['What can I say?', 'Was kann ich sagen?', '¿Qué puedo decir?'],
    cutQ: ['How long should the parts of this B-roll be?', 'Wie lang sollen die Teile dieser B-Roll sein?', '¿Cuánto deben durar las partes de este B-roll?'],
    cWhole: ['Whole video', 'Ganzes Video', 'Vídeo entero'], cMixed: ['Mixed (8 · 13 · 5 · 21 s)', 'Gemischt (8 · 13 · 5 · 21 s)', 'Mixto (8 · 13 · 5 · 21 s)'], cSec: ['{n} s', '{n} s', '{n} s'],
    askPaste: ['What should I do with this text?', 'Was soll ich mit diesem Text machen?', '¿Qué hago con este texto?'],
    aUse: ['Put it on the videos', 'Auf die Videos setzen', 'Ponerlo en los vídeos'], aUse1: ['Use it as a text', 'Als Text nehmen', 'Usarlo como texto'], aRemix: ['Remix it', 'Umschreiben', 'Cambiarlo'], aAbout: ['Write new texts about it', 'Neue Texte dazu schreiben', 'Escribir textos nuevos sobre esto'], aNo: ['Nothing', 'Nichts', 'Nada'],
    needUse: ['Type or paste your text now. I put it on as it is.', 'Tipp oder füg jetzt deinen Text ein. Ich setze ihn so drauf, wie er ist.', 'Escribe o pega ahora tu texto. Lo pongo tal cual.'],
    needRemix: ['Paste the text now. I write it new, in its own language.', 'Füg jetzt den Text ein. Ich schreibe ihn neu, in seiner Sprache.', 'Pega ahora el texto. Lo escribo de nuevo, en su idioma.'],
    working: ['✨ Writing…', '✨ Schreibe…', '✨ Escribiendo…'], busy: ['One moment, I am still writing.', 'Einen Moment, ich schreibe noch.', 'Un momento, aún estoy escribiendo.'],
    noRolls: ['Add a B-roll first (＋ below). Then tell me what to make.', 'Füg zuerst eine B-Roll hinzu (＋ unten). Dann sag mir, was ich machen soll.', 'Añade primero un B-roll (＋ abajo). Luego dime qué hago.'],
    noRoll: ['There is no B-roll {n}. You have {m}.', 'Es gibt keine B-Roll {n}. Du hast {m}.', 'No hay B-roll {n}. Tienes {m}.'],
    rSel: ['B-roll {n} is open.', 'B-Roll {n} ist offen.', 'El B-roll {n} está abierto.'], rPick: ['I picked B-roll {n}.', 'Ich habe B-Roll {n} gewählt.', 'Elegí el B-roll {n}.'],
    rWhole: ['B-roll {n} stays whole: one video of {t}.', 'B-Roll {n} bleibt ganz: ein Video mit {t}.', 'El B-roll {n} queda entero: un vídeo de {t}.'],
    rWholeCut: ['B-roll {n} is {d} long; I keep the first {t} as one video.', 'B-Roll {n} ist {d} lang; ich behalte die ersten {t} als ein Video.', 'El B-roll {n} dura {d}; dejo los primeros {t} como un vídeo.'],
    rCut: ['B-roll {n} is now {k} parts of {s} s.', 'B-Roll {n} hat jetzt {k} Teile mit {s} s.', 'El B-roll {n} tiene ahora {k} partes de {s} s.'],
    rCut1: ['B-roll {n} is now one part of {s} s.', 'B-Roll {n} hat jetzt einen Teil mit {s} s.', 'El B-roll {n} tiene ahora una parte de {s} s.'],
    rMixed: ['B-roll {n} is cut the usual way again: {k} parts.', 'B-Roll {n} ist wieder wie üblich geschnitten: {k} Teile.', 'El B-roll {n} vuelve al corte habitual: {k} partes.'],
    rShort: ['B-roll {n} is too short for that ({t}).', 'B-Roll {n} ist dafür zu kurz ({t}).', 'El B-roll {n} es demasiado corto para eso ({t}).'],
    rCutLost: ['Texts on the old parts are gone; saved videos stay in your gallery.', 'Die Texte der alten Teile sind weg; gespeicherte Videos bleiben in deiner Galerie.', 'Los textos de las partes antiguas ya no están; los vídeos guardados siguen en tu galería.'],
    rList: ['I learn from “{s}” now ({n} videos).', 'Ich lerne jetzt von „{s}“ ({n} Videos).', 'Ahora aprendo de «{s}» ({n} vídeos).'],
    rSwipe: ['I learn from the whole Swipe file now ({n} videos).', 'Ich lerne jetzt vom ganzen Swipe file ({n} Videos).', 'Ahora aprendo de todo el Swipe file ({n} vídeos).'],
    rInspo: ['I learn from your ⭐ Inspo again ({n} videos).', 'Ich lerne wieder von deiner ⭐ Inspo ({n} Videos).', 'Vuelvo a aprender de tu ⭐ Inspo ({n} vídeos).'],
    rStyle: ['Style: {s}.', 'Stil: {s}.', 'Estilo: {s}.'], rLang: ['Texts are in {s} now.', 'Die Texte sind jetzt auf {s}.', 'Los textos van ahora en {s}.'],
    L: {en: ['English', 'Englisch', 'inglés'], de: ['German', 'Deutsch', 'alemán'], es: ['Spanish', 'Spanisch', 'español']},
    rSize: ['Text size {n}.', 'Textgröße {n}.', 'Tamaño del texto {n}.'], rMove: ['Moved all texts.', 'Alle Texte verschoben.', 'Moví todos los textos.'], rCenter: ['All texts are in the middle.', 'Alle Texte sind in der Mitte.', 'Todos los textos están en el centro.'],
    rLook: ['All texts: {s}.', 'Alle Texte: {s}.', 'Todos los textos: {s}.'],
    rPut: ['Your text is on {n} videos.', 'Dein Text ist auf {n} Videos.', 'Tu texto está en {n} vídeos.'], rPut1: ['Your text is on the video.', 'Dein Text ist auf dem Video.', 'Tu texto está en el vídeo.'],
    rPutNew: ['Your text is in as a new video.', 'Dein Text ist als neues Video drin.', 'Tu texto entró como vídeo nuevo.'], rPutSwap: ['Your text took the place of one that was not filmed yet.', 'Dein Text hat einen ersetzt, der noch nicht gefilmt war.', 'Tu texto sustituyó a uno que aún no estaba grabado.'],
    rFull: ['All nine places hold filmed videos. Untick or delete one first.', 'Alle neun Plätze haben gefilmte Videos. Nimm zuerst eins raus.', 'Los nueve sitios tienen vídeos grabados. Quita uno primero.'],
    rWrote: ['{n} new texts.', '{n} neue Texte.', '{n} textos nuevos.'], rWrote1: ['1 new text.', '1 neuer Text.', '1 texto nuevo.'],
    rRemixed: ['{n} new versions of your text, in {s}.', '{n} neue Versionen deines Textes, auf {s}.', '{n} versiones nuevas de tu texto, en {s}.'], rRemixed1: ['1 new version of your text, in {s}.', '1 neue Version deines Textes, auf {s}.', '1 versión nueva de tu texto, en {s}.'],
    rFew: ['{m} kept their text (only repeats came back).', '{m} behalten ihren Text (es kamen nur Wiederholungen).', '{m} conservan su texto (solo volvieron repeticiones).'],
    rNone: ['No new text came back. Try other words or another playlist.', 'Es kam kein neuer Text zurück. Probier andere Worte oder eine andere Playlist.', 'No volvió ningún texto nuevo. Prueba con otras palabras u otra playlist.'],
    rFail: ['That did not work: {s}', 'Das hat nicht geklappt: {s}', 'Eso no funcionó: {s}'], rStop: ['I stopped there.', 'Da habe ich aufgehört.', 'Ahí paré.'],
    rNext: ['Next: 🎬 Make, then 📲 Save.', 'Als Nächstes: 🎬 Machen, dann 📲 Speichern.', 'Ahora: 🎬 Hacer y luego 📲 Guardar.'], rNextSp: ['Tap a video to film it.', 'Tipp auf ein Video, um es zu filmen.', 'Toca un vídeo para grabarlo.'],
    rMake: ['Making the videos now.', 'Die Videos werden jetzt gemacht.', 'Haciendo los vídeos ahora.'], rNoText: ['There is no text to work with yet.', 'Es gibt noch keinen Text dafür.', 'Aún no hay texto para eso.'],
    rClipOnly: ['B-rolls and their cuts are in 🎬 Clip.', 'B-Rolls und ihre Schnitte sind in 🎬 Clip.', 'Los B-rolls y sus cortes están en 🎬 Clip.'],
    rWord: ['Your text is on one video, word for word.', 'Dein Text ist auf einem Video, Wort für Wort.', 'Tu texto está en un vídeo, palabra por palabra.'],
    aBoth: ['Word for word + remixes', 'Wort für Wort + Varianten', 'Palabra por palabra + versiones'],
    rem: ['All texts', 'Alle Texte', 'Todos los textos'], you: ['You', 'Du', 'Tú']
  };
  function t(k, v) { var s = (T[k] || [k])[I] || (T[k] || [k])[0]; if (v) for (var q in v) s = s.split('{' + q + '}').join(v[q]); return s; }
  function langName(l) { return (T.L[l] || T.L.en)[I]; }

  /* ---------- the dock ---------- */
  var DOCKS = {};
  function build(kind) {
    var el = D.createElement('section'); el.className = 'sc-dock'; el.setAttribute('data-kind', kind); el.setAttribute('aria-label', t('name'));
    el.innerHTML = '<div class="sc-hd"></div><div class="sc-say" role="status" aria-live="polite"></div><div class="sc-ask" hidden></div>' +
      '<form class="sc-in" autocomplete="off"><button type="button" class="sc-rt" data-sc="rem" aria-expanded="true" aria-label="' + esc(t('rem')) + '" hidden>Aa</button>' +
      '<textarea rows="1" maxlength="2400" enterkeyhint="send" autocapitalize="sentences" aria-label="' + esc(t('ph')) + '" placeholder="' + esc(t('ph')) + '"></textarea>' +
      '<button type="submit" class="sc-go" aria-label="' + esc(t('send')) + '"><svg class="sc-i-go" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>' +
      '<svg class="sc-i-mic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button></form>' +
      '<div class="sc-tips" role="group"></div><div class="sc-rem"></div>';
    var d = {kind: kind, el: el, api: null, say: '', mine: '', ask: null, wait: '', busy: false, undo: null, rem: '', open: remOpen(), stuck: false, mini: false, focus: false, ft: 0, io: null, top: 1, rec: null, noMic: false};
    d.mark = D.createElement('i'); d.mark.className = 'sc-mark'; d.mark.setAttribute('aria-hidden', 'true');   /* where the dock rests on the page (see fit) */
    d.ta = el.querySelector('textarea'); d.form = el.querySelector('form');
    var grow = function () { d.ta.style.height = 'auto'; d.ta.style.height = Math.min(120, d.ta.scrollHeight) + 'px'; };
    d.grow = grow; d.ta.addEventListener('input', function () { grow(); goPaint(d); });
    d.ta.addEventListener('focus', function () { hush(d); });   /* tapping into the line ends listening; what was heard stays to be changed */
    /* in the line, the ready-made asks are in reach again (see fit); leaving it waits a moment, so a tap on one of them still lands */
    el.addEventListener('focusin', function () { clearTimeout(d.ft); d.focus = true; fit(d); });
    el.addEventListener('focusout', function () { clearTimeout(d.ft); d.ft = setTimeout(function () { d.focus = !!(D.activeElement && el.contains(D.activeElement)); fit(d); }, 300); });
    d.ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(d); } });
    d.form.addEventListener('submit', function (e) { e.preventDefault(); if (micMode(d)) return listen(d); send(d); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sc]'); if (!b) return; var k = b.getAttribute('data-sc');
      if (k === 'undo') { if (d.undo) { var u = d.undo; d.undo = null; try { u(); } catch (x) { } answer(d, t('undone')); } return; }
      if (k === 'rem') { d.open = !d.open; try { W.localStorage.setItem(RKEY, d.open ? '1' : '0'); } catch (x) { } return remPaint(d); }
      if (k === 'tip') return tip(d, b.getAttribute('data-k'));
      if (k === 'opt') return pickOpt(d, b.getAttribute('data-k'));
    });
    return d;
  }
  /* the first line, before anything was asked: the screen may have a better one for where the person stands (no video yet) */
  function hello(d) { var h = ''; try { h = d.api && d.api.hello ? d.api.hello() : ''; } catch (e) { } return h || t(d.kind === 'clip' ? 'helloClip' : 'helloSp'); }
  /* the ready-made asks; a screen may put its own first step in their place (Clip with no video yet: one button, "＋ Add B-roll") */
  function tipsOf(d) {
    var own = null; try { own = d.api && d.api.tips ? d.api.tips() : null; } catch (e) { }
    if (own && own.length) return own.concat([['help', t('tHelp')]]);
    var a = [['new', t('tNew')]]; if (d.kind === 'clip') a.push(['cut', t('tCut')]); a.push(['own', t('tOwn')], ['remix', t('tRemix')], ['help', t('tHelp')]); return a;
  }
  function paint(d) {
    var el = d.el, hd = el.querySelector('.sc-hd'), say = el.querySelector('.sc-say'), ask = el.querySelector('.sc-ask'), tips = el.querySelector('.sc-tips');
    /* what you said, and the way back, in one line above the answer (Undo stays in reach while you scroll through the videos) */
    hd.innerHTML = (d.mine ? '<p class="sc-me"><b>' + esc(t('you')) + '</b> ' + esc(d.mine.replace(/\s+/g, ' ').slice(0, 140)) + '</p>' : '') +
      (d.undo && !d.busy ? '<button type="button" class="sc-undo" data-sc="undo">↩ ' + esc(t('undo')) + '</button>' : '');
    d.hi = d.say ? '' : hello(d);
    say.innerHTML = '<p class="sc-bot' + (d.busy ? ' on' : '') + '">' + esc(d.say || d.hi) + '</p>';
    if (d.ask) { ask.hidden = false; ask.innerHTML = d.ask.opts.map(function (o) { return '<button type="button" class="pill' + (o[2] ? ' acc' : '') + '" data-sc="opt" data-k="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join(''); }
    else { ask.hidden = true; ask.innerHTML = ''; }
    tips.innerHTML = tipsOf(d).map(function (x) { return '<button type="button" class="pill' + (x[2] ? ' acc' : '') + '" data-sc="tip" data-k="' + esc(x[0]) + '"' + (d.busy ? ' disabled' : '') + '>' + esc(x[1]) + '</button>'; }).join('');
    var ph = d.wait === 'use' ? t('phUse') : d.wait === 'remix' ? t('phRemix') : t('ph'); d.ta.placeholder = ph; d.ta.setAttribute('aria-label', ph);
    if (d.rec) { d.ta.placeholder = t('phHear'); d.ta.setAttribute('aria-label', t('phHear')); }
    el.classList.toggle('busy', !!d.busy); el.classList.toggle('wait', !!d.wait); remPaint(d); goPaint(d);
  }
  /* Speaking (where the browser can listen): with an empty line the round button is a microphone. One tap and it listens, what you say
     appears in the line; the button turns into the arrow, and that one tap sends it. Nothing is sent before you tap. */
  var SR = W.SpeechRecognition || W.webkitSpeechRecognition;
  function micMode(d) { return !!(SR && !d.noMic && !d.rec && !d.busy && !String(d.ta.value || '').trim()); }
  function goPaint(d) {
    var b = d.el.querySelector('.sc-go'), m = micMode(d); if (!b) return;
    d.el.classList.toggle('mic', m); d.el.classList.toggle('hear', !!d.rec); b.setAttribute('aria-label', t(m ? 'speak' : 'send'));
  }
  /* what was heard so far: some phones hand over every result as the whole sentence again, so a result that starts with what is already
     there replaces it instead of being added */
  function heard(results) {
    var s = ''; for (var i = 0; i < results.length; i++) { var x = String(results[i][0].transcript || ''); if (s.trim() && fold(x).trim().indexOf(fold(s).trim()) === 0) s = x; else s += x; }
    return s;
  }
  function listen(d) {
    if (d.rec || !SR) return; var base = d.ta.value ? String(d.ta.value).replace(/\s*$/, ' ') : '', r;
    try { r = new SR(); r.lang = S.L === 'de' ? 'de-DE' : S.L === 'es' ? 'es-ES' : 'en-US'; r.continuous = true; r.interimResults = true; } catch (e) { d.noMic = true; return goPaint(d); }
    r.onresult = function (e) { if (d.rec !== r) return; d.ta.value = (base + heard(e.results)).slice(0, 2400); d.grow(); goPaint(d); };
    r.onerror = function (e) { var why = e && e.error; if (why === 'not-allowed' || why === 'service-not-allowed' || why === 'audio-capture') { d.noMic = true; d.say = t('micNo'); } };
    r.onend = function () { if (d.rec === r) { d.rec = null; paint(d); } };
    d.rec = r; try { r.start(); } catch (e) { d.rec = null; d.noMic = true; } paint(d);
  }
  function hush(d) { var r = d.rec; if (!r) return; d.rec = null; try { r.stop(); } catch (e) { } paint(d); }
  /* the remote can be folded away (the button beside the line you type in); the choice is kept on this phone */
  var RKEY = 'lowi.studio.chat.remote';
  function remOpen() { try { return W.localStorage.getItem(RKEY) !== '0'; } catch (e) { return true; } }
  function remPaint(d) { var box = d.el.querySelector('.sc-rem'), b = d.el.querySelector('.sc-rt'), has = !!d.rem; b.hidden = !has; b.setAttribute('aria-expanded', String(has && d.open)); box.hidden = !has || !d.open; }
  function answer(d, text, undo) { d.say = text; if (undo !== undefined) d.undo = undo; d.busy = false; d.ask = null; paint(d); }
  /* after an ask the keyboard goes away and the videos come up right under the dock, so you see what happened */
  function reveal(d) {
    try {
      var host = d.el.nextElementSibling, g = host && host.querySelector('.vm-grid'); if (!g) return;
      var dr = d.el.getBoundingClientRect(), gr = g.getBoundingClientRect(), vh = W.innerHeight || 800;
      if (gr.top >= dr.bottom - 4 && gr.top < vh * 0.55) return;   /* already in view under the dock */
      var small = d.mini ? 0 : d.el.querySelector('.sc-tips').getBoundingClientRect().height;   /* the dock is smaller once it holds on to the top */
      var topPad = parseFloat(W.getComputedStyle(d.el).top) || 0, y = gr.top + (W.pageYOffset || 0) - (dr.height - small) - topPad - 10;
      var calm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
      W.scrollTo({top: Math.max(0, y), behavior: calm ? 'auto' : 'smooth'});
    } catch (e) { }
  }
  function tip(d, k) {
    if (d.busy) return;
    if (d.api && d.api.tip && d.api.tip(k)) return;   /* the screen's own first step */
    if (k === 'new') { d.mine = ''; return run(d, {mode: 'write', say: ''}); }
    if (k === 'own' || k === 'remix') { d.wait = k === 'own' ? 'use' : 'remix'; d.mine = ''; d.ask = null; d.say = t(k === 'own' ? 'needUse' : 'needRemix'); d.undo = null; paint(d); try { d.ta.focus(); } catch (e) { } return; }
    if (k === 'cut') { d.mine = ''; d.say = t('cutQ'); d.undo = null; d.ask = {kind: 'cut', opts: [['whole', t('cWhole')], ['5', t('cSec', {n: 5})], ['8', t('cSec', {n: 8})], ['13', t('cSec', {n: 13})], ['21', t('cSec', {n: 21})], ['mixed', t('cMixed')]]}; return paint(d); }
    if (k === 'help') { d.mine = ''; d.wait = ''; return answer(d, t('help') + (d.kind === 'clip' ? ' ' + t('helpClip') : ''), null); }
  }
  function pickOpt(d, k) {
    var a = d.ask; if (!a || d.busy) return; d.ask = null;
    if (a.kind === 'cut') return run(d, {say: '', cut: k === 'whole' ? {whole: true} : k === 'mixed' ? {mixed: true} : {lens: [+k]}});
    if (k === 'no') return answer(d, '', null);
    var it = Object.assign({}, a.it); delete it.ask;
    if (k === 'use') it.mode = 'use'; else if (k === 'remix') it.mode = 'remix'; else if (k === 'about') { it.mode = 'write'; it.wish = it.paste; it.paste = ''; }
    run(d, it);
  }
  function send(d) {
    hush(d); var text = String(d.ta.value || '').trim(); if (!text) return;
    if (d.busy) { d.say = t('busy'); return paint(d); }
    d.ta.value = ''; d.grow(); d.mine = text; try { d.ta.blur(); } catch (e) { }
    var it, ctx = d.api && d.api.ctx ? d.api.ctx() : {};
    if (d.wait) { var w = d.wait; d.wait = ''; it = {say: '', paste: text, mode: w}; var sp = split(text); if (sp.paste && sp.say) { var p2 = parse(text, ctx); it = Object.assign(p2, {mode: w, paste: sp.paste}); delete it.ask; delete it.need; } }
    else it = parse(text, ctx);
    run(d, it);
  }
  function run(d, it) {
    if (!d.api) return;
    if (it.undo) { if (d.undo) { var u = d.undo; d.undo = null; try { u(); } catch (e) { } return answer(d, t('undone')); } return answer(d, t('noUndo')); }
    if (it.help) return answer(d, t('help') + (d.kind === 'clip' ? ' ' + t('helpClip') : ''), null);
    /* 9 Dec 2026 (Emmanuel: "I paste the text into that section and then I click on generate, and now I get different variations ... one
       video always has to be the word for word thing"): where the screen says so (api.paste), a pasted text is not asked about: one video
       gets it word for word and the others get remixes. One sentence that could be an ask or a text is still asked about, shorter. */
    if (it.ask === 'paste' && d.api.paste) { it = Object.assign({}, it, {mode: d.api.paste}); delete it.ask; }
    if (it.ask && d.api.paste) { d.say = t('askPaste'); d.undo = null; d.ask = {kind: 'paste', it: it, opts: [['remix', t('aBoth'), 1], ['about', t('aAbout')], ['no', t('aNo')]]}; return paint(d); }
    if (it.ask) { d.say = t('askPaste'); d.undo = null; d.ask = {kind: 'paste', it: it, opts: [['use', t(d.kind === 'clip' ? 'aUse' : 'aUse1'), 1], ['remix', t('aRemix')]].concat(it.ask === 'line' ? [['about', t('aAbout')]] : []).concat([['no', t('aNo')]])}; return paint(d); }
    if (it.need === 'text') { d.wait = it.mode; d.keep = it; d.say = t(it.mode === 'use' ? 'needUse' : 'needRemix'); d.undo = null; paint(d); try { d.ta.focus(); } catch (e) { } return; }
    if (d.keep && it.paste && !it.rolls && !it.where) { if (d.keep.rolls) it.rolls = d.keep.rolls; if (d.keep.where) it.where = d.keep.where; } d.keep = null;
    d.busy = true; d.ask = null; d.undo = null; d.say = it.mode === 'write' || it.mode === 'remix' ? t('working') : '…'; paint(d);
    var done = function (r) { r = r || {}; answer(d, (r.lines || []).filter(Boolean).join(' ') || t('help'), r.undo || null); setTimeout(function () { reveal(d); }, 60); };
    var p; try { p = d.api.run(it); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(done, function (e) { answer(d, t('rFail', {s: String(e && e.message || e || '').slice(0, 120)}), null); });
  }
  /* While you scroll through the videos the dock holds on to the top of the screen and grows small: the ready-made asks step aside, so
     more of the videos stays in view. They are back the moment you tap into the line (and at the top of the page). The room they took
     is kept as empty space under the dock, so nothing on the page jumps when it happens. */
  function fit(d) {
    var mini = !!(d.stuck && !d.focus); if (d.mini === mini) return; d.mini = mini; var tips = d.el.querySelector('.sc-tips');
    if (mini) { var h = tips.getBoundingClientRect().height; d.el.classList.add('mini'); d.el.style.marginBottom = Math.round(8 + h) + 'px'; }
    else { d.el.classList.remove('mini'); d.el.style.marginBottom = ''; }
  }
  /* stuck = the place where the dock rests on the page (its mark) has scrolled above the line the dock holds on to */
  function stuckNow(d) { return !!(d.mark.isConnected && d.mark.getClientRects().length && d.mark.getBoundingClientRect().top < d.top); }
  function watch(d) {
    d.top = (parseFloat(W.getComputedStyle(d.el).top) || 0) + 1;
    if (d.io || !W.IntersectionObserver) return;
    try { d.io = new W.IntersectionObserver(function () { d.stuck = stuckNow(d); fit(d); }, {rootMargin: '-' + Math.ceil(d.top) + 'px 0px 0px 0px', threshold: 0}); d.io.observe(d.mark); } catch (e) { }
  }
  /* a screen takes its place: the dock sits right above the screen's own box and is never drawn again by it (the line being typed stays) */
  function place(kind, host, api) {
    var d = DOCKS[kind] || (DOCKS[kind] = build(kind)); d.api = api;
    if (host && host.parentNode && (d.el.nextElementSibling !== host || !d.el.isConnected)) { host.parentNode.insertBefore(d.el, host); host.parentNode.insertBefore(d.mark, d.el); watch(d); d.stuck = stuckNow(d); fit(d); }
    paint(d); return d.el;
  }
  /* the screen's remote lives under the speaking bubble; drawn again only when it changed */
  function remote(kind, html) {
    var d = DOCKS[kind]; if (!d) return; html = html || '';
    if (d.rem !== html) { d.rem = html; d.el.querySelector('.sc-rem').innerHTML = html; remPaint(d); }
    if (!d.say && !d.busy && hello(d) !== d.hi) paint(d);   /* the screen changed (a first video came in): the first line follows */
  }
  function busy(kind) { var d = DOCKS[kind]; return !!(d && d.busy); }
  W.StudioChat = {place: place, remote: remote, busy: busy, core: core, t: t, langName: langName, _T: T, _docks: DOCKS, _heard: heard};
})(window, document);
