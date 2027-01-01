/* studio/paywall.js (20 Dec 2026, Emmanuel: "make it so creator studio can be viewed but only used by members who pay (let me set the
   price)"). The Studio's one paywall sheet.
   - Everyone looks around the whole Studio: its tabs, the Swipe file, the Download cards, the School, every page that only shows
     things. Nothing opens by itself: a background request the server refuses (for example a check whether the server knows a
     feature) never brings up a sheet. Before 20 Dec 2026 such a check opened the full-page "Members only" wall the moment a
     non-member opened the Studio tab, so they saw a lock instead of the Studio.
   - The moment someone USES a tool (record, the gold Write, upload, AI pictures, the knowledge chat, a download, adding a video
     by link) this sheet comes up instead, in the app's teal glass: what members get, the price the owner set (cents and
     currency from the member function's status, which reads public.studio_settings), one "Become a member" (the existing Stripe
     checkout, studio/member.js buy) and "Not now". Members, the owner and everyone while the owner's payment lock is open never
     see it (decide() below; the server checks again in every Studio function).
   - Someone without an account gets the app's one sign-up sheet first (LowiOneDoor in the app around the Studio tab, else the
     Studio's own "Sign in or register" sheet with door-return.js). Once the account is there the paywall follows.
   - Before leaving for the door or for Stripe the wish is kept on the phone (localStorage lowi.studio.want, 2 hours): after
     paying they land back in the Studio on the same tab with "You're a member"; when the checkout was started from the app's
     Studio tab, the Studio page sends them back to the app (lowi.studio.reopen tells the app to open the Studio tab).
   1 Jan 2027 (the owner: "it should be like a mini landing page"): the sheet is a whole page now: headline, a short film, real examples, a box
   with a little picture per tool, the price, what is free and what is not, questions. Price and button stand in a bar that stays.
   The sheet lives in #mlock, so studio/pages.js closes it with the round Back, the phone's Back and Escape (one step). */
(function () {
  'use strict';
  var CUR = ['eur', 'usd', 'gbp', 'chf'];
  var WANT = 'lowi.studio.want', REOPEN = 'lowi.studio.reopen', WANT_MS = 2 * 3600e3;
  /* the tools: a tap on one of these is "using" the Studio. Everything else (tabs, rows that open pages, tiles, Back) is looking. */
  var USE = ['[data-h="go"]', '[data-h="camgo"]', '[data-h="film"]', '[data-h="rec"]', '[data-h="add"]', '[data-h="mUp"]', '[data-h="mic"]',
    '[data-h="pme"]', /* 29 Dec 2026: not the food video (pfood): it is made on the phone, costs nothing and is for everyone */ '[data-h="talkGo"]', '[data-h="dlTalk"]', '[data-h="dlCh"]', '[data-h="dlTx"]', '[data-h="dlVid"]',
    '[data-p="rec"]', '[data-p="new"]', '[data-sw="plus"]', '#cmShut'];
  var TX = {
    title: ['Members use the Studio', 'Mitglieder nutzen das Studio', 'Los miembros usan el Studio'],
    subAi: ['Looking around is free. To make videos with it, become a member.', 'Umschauen ist gratis. Um damit Videos zu machen, werde Mitglied.', 'Mirar es gratis. Para crear vídeos con él, hazte miembro.'],
    subView: ['Members see the full strategy and the transcript of every video.', 'Mitglieder sehen die ganze Strategie und das Transkript jedes Videos.', 'Los miembros ven la estrategia completa y la transcripción de cada vídeo.'],
    gets: ['What you get', 'Das bekommst du', 'Lo que obtienes'],
    g1: ['Your AI writes the text for every video', 'Deine KI schreibt den Text für jedes Video', 'Tu IA escribe el texto de cada vídeo'],
    g2: ['Film once for TikTok and YouTube', 'Einmal filmen für TikTok und YouTube', 'Graba una vez para TikTok y YouTube'],   /* 31 Dec 2026: the companion left the camera on 13 Dec */
    g6: ['Your own AI makes videos with your face', 'Deine eigene KI macht Videos mit deinem Gesicht', 'Tu propia IA hace vídeos con tu cara'],
    g7: ['The Creator Community', 'Die Creator Community', 'La comunidad Creator'],
    g3: ['The full strategy of every viral video', 'Die ganze Strategie jedes viralen Videos', 'La estrategia completa de cada vídeo viral'],
    g4: ['Ask your channels and PDFs anything', 'Frag deine Kanäle und PDFs alles', 'Pregunta lo que quieras a tus canales y PDFs'],
    g5: ['Every lesson of the Creator School', 'Alle Lektionen der Creator School', 'Todas las lecciones de la Creator School'],   /* 30 Dec 2026: one subscription for everything in here */
    month: ['a month', 'im Monat', 'al mes'],
    /* 1 Jan 2027 (the owner: "remove ... saying that we're going to give them 21 euros ... Let's just set our price ... you can use our studio
       for free with the free account. But obviously, you get your best by upgrading separately"): no credit inside the price any more */
    muse1: ['Muse is optional. A free Muse account is enough to start.', 'Muse ist freiwillig. Zum Anfangen reicht ein kostenloses Muse-Konto.', 'Muse es opcional. Para empezar basta una cuenta gratis de Muse.'],
    muse2: ['You get the most out of it with a Muse upgrade. You pay that at Muse.', 'Am meisten holst du mit einem Muse-Upgrade raus. Das zahlst du bei Muse.', 'Le sacas más partido con una mejora de Muse. Esa la pagas en Muse.'],
    see: ['See what you can make', 'Sieh, was du machen kannst', 'Mira lo que puedes crear'],
    orig: ['The original', 'Das Original', 'El original'],
    remake: ['Made with the Studio', 'Mit dem Studio gemacht', 'Hecho con el Studio'],
    talkLine: ['Talk video, copied from {c}', 'Talkvideo, kopiert von {c}', 'Vídeo hablado, copiado de {c}'],
    foodLine: ['Food video, copied from {c}', 'Essensvideo, kopiert von {c}', 'Vídeo de comida, copiado de {c}'],
    views: ['{v} views', '{v} Aufrufe', '{v} visualizaciones'],
    end: ['Pay month by month. End it any time, right here in the Studio.', 'Du zahlst Monat für Monat. Kündigen geht jederzeit, direkt hier im Studio.', 'Pagas mes a mes. Puedes cancelar cuando quieras, aquí mismo en el Studio.'],   /* 30 Dec 2026: true since member.js mine() */
    /* 1 Jan 2027: the pay page (DECISIONS.md "The pay page is a small landing page") */
    hero: ['One phone. One person. A whole video team.', 'Ein Handy. Ein Mensch. Ein ganzes Videoteam.', 'Un móvil. Una persona. Todo un equipo de vídeo.'],
    heroS: ['You cook and you talk. The Studio helps with everything else.', 'Du kochst und redest. Das Studio hilft dir bei allem anderen.', 'Tú cocinas y hablas. El Studio te ayuda con todo lo demás.'],
    film: ['Watch the 24-second film', 'Film ansehen (24 Sekunden)', 'Ver el vídeo: 24 segundos'],
    filmS: ['It has no sound', 'Er hat keinen Ton', 'No tiene sonido'],
    again: ['Watch again', 'Nochmal ansehen', 'Ver otra vez'],
    pause: ['Pause the film', 'Film anhalten', 'Parar el vídeo'],
    f1: ['You see a video that millions watched.', 'Du siehst ein Video, das Millionen gesehen haben.', 'Ves un vídeo que han visto millones.'],
    f2: ['Paste the link. The Studio reads every word.', 'Link einfügen. Das Studio liest jedes Wort.', 'Pega el enlace. El Studio lee cada palabra.'],
    f3: ['You get a text that fits you.', 'Du bekommst einen Text, der zu dir passt.', 'Recibes un texto hecho a tu medida.'],
    f4: ['Film it yourself. Or let the AI you say it.', 'Film es selbst. Oder lass dein KI-Ich sprechen.', 'Grábalo tú. O deja que hable tu yo de IA.'],
    f5: ['Film once. Get two videos.', 'Einmal filmen. Zwei Videos bekommen.', 'Graba una vez. Obtén dos vídeos.'],
    f6: ['You check it. You post it. Nobody else does.', 'Du prüfst es. Du postest es. Sonst niemand.', 'Tú lo revisas. Tú lo publicas. Nadie más.'],
    three: ['One app for your whole day', 'Eine App für deinen ganzen Tag', 'Una app para todo tu día'],
    p1: ['Eat well', 'Gut essen', 'Come bien'],
    p1s: ['Scan, cook, move', 'Scannen, kochen, bewegen', 'Escanea, cocina, muévete'],
    p2: ['Belong', 'Dazugehören', 'Ten tu grupo'],
    p2s: ['Chat, friends, ranking', 'Chat, Freunde, Rangliste', 'Chat, amigos, ranking'],
    p3: ['Be seen', 'Gesehen werden', 'Haz que te vean'],
    p3s: ['The Creator Studio', 'Das Creator Studio', 'El Creator Studio'],
    freeT: ['Free', 'Gratis', 'Gratis'],
    memT: ['Members', 'Mitglieder', 'Miembros'],
    take: ['What a good video usually takes', 'Was ein gutes Video sonst braucht', 'Lo que suele pedir un buen vídeo'],
    w1: ['Someone who films', 'Jemand, der filmt', 'Alguien que graba'],
    w2: ['Someone who cuts', 'Jemand, der schneidet', 'Alguien que edita'],
    w3: ['Someone who writes', 'Jemand, der schreibt', 'Alguien que escribe'],
    w4: ['Someone who teaches you', 'Jemand, der es dir beibringt', 'Alguien que te enseña'],
    now: ['With the Studio: you and your phone.', 'Mit dem Studio: du und dein Handy.', 'Con el Studio: tú y tu móvil.'],
    day: ['That is about {p} a day.', 'Das sind etwa {p} am Tag.', 'Son unos {p} al día.'],
    cmp: ['What is free, what is for members', 'Was gratis ist, was für Mitglieder ist', 'Qué es gratis, qué es para miembros'],
    a0: ['Without an account', 'Ohne Konto', 'Sin cuenta'],
    a1: ['Play the game with the companion', 'Das Spiel mit dem Begleiter spielen', 'Jugar con el compañero'],
    a2: ['Look around in the rooms', 'Dich in den Räumen umschauen', 'Mirar por las salas'],
    a3: ['Open people’s link pages', 'Linkseiten von anderen öffnen', 'Abrir páginas de enlaces de otros'],
    b0: ['Free account', 'Kostenloses Konto', 'Cuenta gratis'],
    b1: ['Food photos and the barcode scanner', 'Essensfotos und der Barcode-Scanner', 'Fotos de comida y escáner de códigos'],
    b2: ['The Kitchen with your next meal, and the Gym', 'Die Küche mit deiner nächsten Mahlzeit und das Gym', 'La Cocina con tu próxima comida y el Gym'],
    b3: ['Chat, For You and the ranking', 'Chat, Für dich und die Rangliste', 'Chat, Para ti y el ranking'],
    b4: ['Your own link page', 'Deine eigene Linkseite', 'Tu propia página de enlaces'],
    b5: ['The food video made on your phone', 'Das Essensvideo, gemacht auf deinem Handy', 'El vídeo de comida hecho en tu móvil'],
    b6: ['Lesson 1 of the School, and a look at the Studio', 'Lektion 1 der School und ein Blick ins Studio', 'La lección 1 de la School y ver el Studio'],
    c0: ['Member', 'Mitglied', 'Miembro'],
    c1: ['Everything that is free', 'Alles, was gratis ist', 'Todo lo que es gratis'],
    c2: ['Every tool of the Studio', 'Jedes Werkzeug im Studio', 'Todas las herramientas del Studio'],
    c3: ['Every lesson and the Creator Community', 'Alle Lektionen und die Creator Community', 'Todas las lecciones y la comunidad Creator'],
    c4: ['Four times as much AI every day', 'Viermal so viel KI jeden Tag', 'Cuatro veces más IA cada día'],
    c5: ['Works with a free Muse account', 'Geht mit einem kostenlosen Muse-Konto', 'Funciona con una cuenta gratis de Muse'],
    faq: ['Good to know', 'Gut zu wissen', 'Bueno saberlo'],
    q1: ['Can I stop?', 'Kann ich aufhören?', '¿Puedo dejarlo?'],
    q2: ['Who makes the videos with my face?', 'Wer macht die Videos mit meinem Gesicht?', '¿Quién hace los vídeos con mi cara?'],
    r2: ['Your own Muse app. You see pictures first and say yes before it starts.', 'Deine eigene Muse-App. Du siehst erst Bilder und sagst Ja, bevor es losgeht.', 'Tu propia app Muse. Primero ves imágenes y dices sí antes de empezar.'],
    q5: ['Do I have to pay for Muse too?', 'Muss ich Muse auch bezahlen?', '¿Tengo que pagar Muse también?'],
    r5: ['No. An upgrade at Muse is your choice and is not part of this price.', 'Nein. Ein Upgrade bei Muse ist freiwillig und nicht Teil dieses Preises.', 'No. Mejorar Muse es decisión tuya y no está en este precio.'],
    q3: ['Does it post by itself?', 'Postet es von allein?', '¿Publica solo?'],
    r3: ['No. Posting is always your tap.', 'Nein. Posten tust immer nur du.', 'No. Publicar siempre es un toque tuyo.'],
    q4: ['Is it hard to use?', 'Ist es schwer zu bedienen?', '¿Es difícil de usar?'],
    r4: ['No. It asks you one thing at a time.', 'Nein. Es fragt dich immer nur eine Sache.', 'No. Te pregunta una cosa cada vez.'],
    welcome: ['You’re a member. Go ahead.', 'Du bist Mitglied. Leg los.', 'Ya eres miembro. Adelante.'],
    preview: ['Preview: this is what people see', 'Vorschau: Das sehen die Leute', 'Vista previa: esto es lo que ve la gente']
  };
  function lang(l) { return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
  function tx(k, l) { var a = TX[k]; return a ? a[lang(l)] : k; }
  /* 1200 + 'eur' + 'de' -> "12 €"; nothing for an unknown currency or no price */
  function price(cents, currency, l) {
    var c = String(currency || 'eur').toLowerCase(), n = (Number(cents) || 0) / 100; if (!(n > 0) || CUR.indexOf(c) < 0) return '';
    try { return n.toLocaleString(l === 'de' ? 'de-DE' : l === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: c.toUpperCase(), minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2}); } catch (e) { return c.toUpperCase() + ' ' + n; }
  }
  /* s = {signed, member: true | false | null (not known yet), owner, open} -> 'none' | 'door' | 'pay'
     'none' also while membership is not known yet: the server checks every Studio request itself and answers members_only. */
  function decide(s) {
    s = s || {};
    if (s.owner || s.member === true) return 'none';
    if (!s.signed) return 'door';
    if (s.open) return 'none';
    return s.member === false ? 'pay' : 'none';
  }
  /* the wish kept on the phone: {k: 'ai' | 'view', step: 'door' | 'pay', hub, at}; null when there is none or it is too old */
  function fresh(j, now) { return j && typeof j === 'object' && (j.step === 'door' || j.step === 'pay') && (now - (+j.at || 0)) >= 0 && (now - (+j.at || 0)) < WANT_MS ? j : null; }
  /* is this element (or one of its parents) a tool? */
  function tool(el) { return !!(el && el.closest && el.closest(USE.join(','))); }
  /* a crossed-out price only shows when the owner set one and it stands above the price (1 Jan 2027: no opening pair of its own any more) */
  function framing(cents, listCents) {
    var c = Number(cents) || 0, l = Number(listCents) || 0;
    return {member: c, list: l > c ? l : 0};
  }
  /* what a month costs on a day, to the whole euro and never rounded down */
  function perDay(cents) { var c = Number(cents) || 0; return c > 0 ? Math.ceil(c / 3000) * 100 : 0; }
  var core = {perDay: perDay, CUR: CUR, USE: USE, TX: TX, WANT: WANT, REOPEN: REOPEN, WANT_MS: WANT_MS, price: price, decide: decide, fresh: fresh, tx: tx, framing: framing};
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }

  var W = window, D = document, H = D.documentElement;
  if (W.StudioPaywall) return;
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var HUB = /[?&]hub=1/.test(W.location.search);
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  function M() { return W.StudioMember || null; }
  function state() { var m = M(); return m && m.state ? m.state() : {signed: false, member: null, owner: false, open: false, done: false}; }
  function now() { return Date.now(); }
  function want() { try { return fresh(JSON.parse(localStorage.getItem(WANT) || 'null'), now()); } catch (e) { return null; } }
  function keep(k, step) { try { localStorage.setItem(WANT, JSON.stringify({k: k === 'view' ? 'view' : 'ai', step: step, hub: HUB, at: now()})); } catch (e) { } }
  function drop() { try { localStorage.removeItem(WANT); } catch (e) { } }

  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    cam: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/>',
    map: '<path d="M4 19V10M10 19V5M16 19v-7M22 19H2"/>',
    ask: '<path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z"/>',
    face: '<circle cx="12" cy="9" r="4.5"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>',
    chat: '<path d="M3 5h12v8H8l-3 3v-3H3zM18 9h3v8h-2v3l-3-3h-5v-1"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    cap: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.6V16c1.4 1.3 3.3 2 5.5 2s4.1-.7 5.5-2v-4.4"/>'
  };
  function ic(n) { return '<svg ' + SVG + '>' + IC[n] + '</svg>'; }
  var KIND = 'ai', PREVIEW = false, LAST_TAP = 0;

  /* the examples: real pairs from the member function's "examples" answer, asked for once per sheet opening */
  var PAIRS = null, PAIRS_ASKED = false;
  function pairsHTML() {
    if (!PAIRS || !PAIRS.length) return '';
    return '<p class="pw-lab">' + esc(tx('see', L)) + '</p><div class="pw-pairs">' + PAIRS.map(function (x) {
      var who = (x.creator || '') + (x.handle && x.handle !== x.creator ? ' ' + x.handle : ''), line = tx(x.kind === 'talk_video' ? 'talkLine' : 'foodLine', L).replace('{c}', who || x.handle || '') + (x.views ? ' · ' + tx('views', L).replace('{v}', Number(x.views).toLocaleString(L === 'de' ? 'de-DE' : 'en-US')) : '');
      return '<figure class="pw-pair"><div class="pw-dual"><a class="pw-orig" href="' + esc(x.link) + '" target="_blank" rel="noopener"><span>' + esc(tx('orig', L)) + '</span><b>' + esc(x.hook || who) + '</b></a>' +
        '<video class="pw-remake" src="' + esc(x.url) + '" playsinline preload="metadata" aria-label="' + esc(tx('remake', L)) + '"></video></div>' +
        '<figcaption>' + esc(line) + '</figcaption></figure>';
    }).join('') + '</div>';
  }
  function askPairs() {
    if (PAIRS_ASKED) return; PAIRS_ASKED = true;
    var sb = W.__studioSB; if (!sb || !sb.auth || !sb.auth.getSession) return;
    sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) return null;
      return fetch('https://vnfwmifmsfecascwaody.supabase.co/functions/v1/member', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd', Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify({action: 'examples'})});
    }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (j) { if (j && Array.isArray(j.pairs)) { PAIRS = j.pairs; paint(); } }).catch(function () {});
  }
  /* the price, clean: the struck list price stands in its own element, the member price's sign in its own span (30 Dec 2026:
     in Emmanuel's screenshot the euro sign of the member price rendered struck/overlapped) */
  function priceHTML(s, day) {
    var f = framing(s.cents, s.listCents), cur = s.currency, mp = price(f.member, cur, L); if (!mp) return '';
    var lp = f.list ? price(f.list, cur, L) : '';
    return (lp ? '<p class="pw-was"><s>' + esc(lp) + '</s></p>' : '') +
      '<p class="pw-price"><b>' + esc(mp) + '</b> <span>' + esc(tx('month', L)) + '</span></p>' +
      (day ? '<p class="pw-day">' + esc(tx('day', L).replace('{p}', day)) + '</p>' : '') + '<p class="pw-sep">' + esc(tx('muse1', L)) + '</p><p class="pw-sep">' + esc(tx('muse2', L)) + '</p>';
  }
  /* the School teacher and five dishes, each a different one (1 Jan 2027, night: "why are there so many images repeating?"): the app's own new
     food photos (../eat-pics.js). A photo that does not load leaves the coloured ground. The real film comes from docs/STUDIO-FILM.md */
  var PIC = {me: 'school-teacher.webp', a: '../fy-img/doenerbox.webp', b: '../fy-img/pizza.webp', c: '../fy-img/salmon.webp', d: '../fy-img/burger.webp', e: '../fy-img/pudding.webp'};
  function pic(k) { return '<span class="pp-d d-' + k + '"><img src="' + PIC[k] + '" alt="" decoding="async" onerror="this.remove()"></span>'; }
  /* ---- the little pictures, drawn here: they show what each tool does, no person and no stranger's video in them ---- */
  function shot(k) {
    var bars = '<i></i><i></i><i></i>', ph = function (c, x) { return '<span class="pp ' + c + '">' + (x || '') + '</span>'; };
    return '<span class="pw-sh sh-' + k + '" aria-hidden="true">' + ({
      g1: ph('pp-t', bars + '<i></i>') + ph('pp-t', bars),
      g2: ph('pp-v', pic('me')) + ph('pp-w', pic('me')),
      g6: ph('pp-v pp-a', pic('a')) + '<em>' + ic('link') + '</em>' + ph('pp-v pp-b', pic('me')),
      g3: ph('pp-c', '<i></i><i></i><i></i><i></i><i></i>'),
      g4: ph('pp-q', bars) + ph('pp-r', bars + '<i></i>'),
      g5: ph('pp-l', pic('c')) + ph('pp-l', pic('me')) + ph('pp-l', pic('d')),
      g7: ph('pp-f', pic('b')) + ph('pp-f', pic('c')) + ph('pp-f', pic('d')) + ph('pp-f', pic('e'))
    }[k] || '') + '</span>';
  }
  /* ---- the film: six scenes of four seconds, drawn by the page itself. It plays after a tap, never by itself ---- */
  var SCENES = 6, SCENE_MS = 4000, FILM = -1, FT = 0, SEEN = false;
  function scene(n) {
    var bars = '<i></i><i></i><i></i><i></i>', f = pic('me'), b = pic('a');
    return '<span class="fs fs' + n + '">' + ['',
      '<span class="pp pp-v pp-a big">' + b + '</span><b class="fs-n">1.2M</b>',
      '<span class="fs-link">' + ic('link') + '<i></i></span><span class="pp pp-t big">' + bars + '</span>',
      '<span class="pp pp-t big">' + bars + bars + '</span><em>' + ic('pen') + '</em>',
      '<span class="pp pp-v big">' + pic('d') + '<u>' + ic('cam') + '</u></span><span class="pp pp-v pp-b big">' + f + '</span>',
      '<span class="pp pp-v big">' + f + '</span><span class="pp pp-w big">' + f + '</span>',
      '<span class="pp pp-v pp-b big">' + f + '</span><em>' + ic('ok') + '</em>'][n] + '</span>';
  }
  function filmHTML() {
    var on = FILM >= 0;
    return '<button type="button" class="pw-film' + (on ? ' on' : '') + '" data-pw="film" aria-label="' + esc(tx(on ? 'pause' : 'film', L)) + '">' +
      '<span class="pw-stage" aria-hidden="true">' + (on ? scene(FILM + 1) : '<span class="fs fs0">' + ['b', 'me', 'e'].map(function (k) { return '<span class="pp pp-v big">' + pic(k) + '</span>'; }).join('') + '</span>') + '</span>' +
      (on ? '<span class="pw-cap" role="status">' + esc(tx('f' + (FILM + 1), L)) + '</span><span class="pw-prog" aria-hidden="true">' + Array.apply(null, Array(SCENES)).map(function (_, k) { return '<i class="' + (k < FILM ? 'was' : k === FILM ? 'is' : '') + '"></i>'; }).join('') + '</span>'
        : '<span class="pw-play"><i aria-hidden="true">' + ic('play') + '</i><b>' + esc(tx(SEEN ? 'again' : 'film', L)) + '</b><small>' + esc(tx('filmS', L)) + '</small></span>') + '</button>';
  }
  function filmPaint() { var m = D.getElementById('mlock'), b = m && m.querySelector('.pw-film'); if (!b) return; var w = D.createElement('div'), f = D.activeElement === b; w.innerHTML = filmHTML(); b.replaceWith(w.firstChild); if (f) { b = m.querySelector('.pw-film'); try { b.focus({preventScroll: true}); } catch (e) { } } }
  function filmStop() { clearTimeout(FT); FILM = -1; }
  function filmStep() { clearTimeout(FT); var m = D.getElementById('mlock'); if (!m || m.hidden) { FILM = -1; return; } FILM++; if (FILM >= SCENES) { FILM = -1; SEEN = true; } else FT = setTimeout(filmStep, SCENE_MS); filmPaint(); }
  function filmTap() { if (FILM >= 0) { filmStop(); filmPaint(); } else filmStep(); }

  function box(c, h, rows, tag) { return '<section class="pw-box ' + c + '"><h3>' + esc(tx(h, L)) + (tag ? '<em>' + esc(tx(tag, L)) + '</em>' : '') + '</h3><ul>' + rows.map(function (k) { return '<li>' + ic('ok') + '<span>' + esc(tx(k, L)) + '</span></li>'; }).join('') + '</ul></section>'; }
  function html() {
    var s = state(), p = price(s.cents, s.currency, L), m = M(), shared = !PREVIEW && KIND !== 'ai' && W.StudioShared && W.StudioShared();
    var sub = shared && m && m.text ? m.text('pBody') : tx(KIND === 'view' ? 'subView' : 'subAi', L);
    var go = m && m.text ? (s.busy ? m.text('opening') : s.done || PREVIEW ? m.text('go') : m.text('checking')) : 'Become a member';
    var no = m && m.text ? m.text('notNow') : 'Not now', day = price(perDay(s.cents), s.currency, L), lab = function (k) { return '<h2 class="pw-lab">' + esc(tx(k, L)) + '</h2>'; };
    /* the bar at the bottom stands still while the page scrolls: price and button are always in view */
    var bar = '<div class="pw-bar">' + (s.msg && !PREVIEW ? '<p class="pw-note" role="status">' + esc(s.msg) + '</p>' : '') +
      (p ? '<p class="pw-bp">' + (framing(s.cents, s.listCents).list ? '<s>' + esc(price(s.listCents, s.currency, L)) + '</s> ' : '') + '<b>' + esc(p) + '</b> <span>' + esc(tx('month', L)) + '</span></p>' : '') +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block pw-go"' + (PREVIEW ? ' data-pw="x"' : ' data-mg="buy"') + (!PREVIEW && (s.busy || !s.done) ? ' disabled' : '') + '>' + esc(go) + '</button></div>';
    return '<div class="pw-card" role="dialog" aria-modal="true" aria-labelledby="pwh" aria-describedby="pws"><div class="pw-scroll">' +
      '<div class="pw-top"><button type="button" class="ld-btn ld-btn--glass pw-no" data-pw="x">' + esc(no) + '</button></div>' +
      (PREVIEW ? '<p class="pw-pv">' + esc(tx('preview', L)) + '</p>' : '') +
      '<p class="pw-kick">' + ic('star') + '<span>' + esc(tx('title', L)) + '</span></p>' +
      '<h1 id="pwh" class="pw-h">' + tx('hero', L).replace(/\. /g, '.\n').split('\n').map(function (x) { return '<span>' + esc(x) + '</span>'; }).join(' ') + '</h1><p class="pw-sub">' + esc(tx('heroS', L)) + '</p>' + filmHTML() +
      '<p id="pws" class="pw-sub pw-free">' + esc(sub) + '</p>' +
      pairsHTML() +
      lab('gets') + '<ul class="pw-gets">' +
      [['pen', 'g1'], ['cam', 'g2'], ['ask', 'g6'], ['map', 'g3'], ['ask', 'g4'], ['cap', 'g5'], ['ask', 'g7']].map(function (g) { return '<li class="t-' + g[1] + '">' + shot(g[1]) + '<span>' + esc(tx(g[1], L)) + '</span></li>'; }).join('') + '</ul>' +
      lab('take') + '<div class="pw-take"><ul>' + [['cam', 'w1'], ['map', 'w2'], ['pen', 'w3'], ['cap', 'w4']].map(function (w) { return '<li>' + ic(w[0]) + '<span>' + esc(tx(w[1], L)) + '</span></li>'; }).join('') + '</ul><p>' + esc(tx('now', L)) + '</p></div>' +
      (p ? '<div class="pw-offer">' + priceHTML(s, day) + '</div>' : '') +
      lab('three') + '<ul class="pw-three">' + [['bowl', 'p1', 'freeT'], ['chat', 'p2', 'freeT'], ['cam', 'p3', 'memT']].map(function (x) { return '<li class="t-' + x[1] + '">' + ic(x[0]) + '<b>' + esc(tx(x[1], L)) + '</b><small>' + esc(tx(x[1] + 's', L)) + '</small><em>' + esc(tx(x[2], L)) + '</em></li>'; }).join('') + '</ul>' +
      lab('cmp') + '<div class="pw-cmp">' + box('b-a', 'a0', ['a1', 'a2', 'a3'], 'freeT') + box('b-b', 'b0', ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'], 'freeT') + box('b-c', 'c0', ['c1', 'c2', 'c3', 'c4', 'c5']) + '</div>' +
      lab('faq') + '<dl class="pw-faq">' + [['q1', 'end'], ['q2', 'r2'], ['q5', 'r5'], ['q3', 'r3'], ['q4', 'r4']].map(function (x) { return '<div><dt>' + esc(tx(x[0], L)) + '</dt><dd>' + esc(tx(x[1], L)) + '</dd></div>'; }).join('') + '</dl>' +
      '</div>' + bar + '</div>';
  }
  function el() {
    var m = D.getElementById('mlock');
    if (!m) { m = D.createElement('section'); m.id = 'mlock'; m.hidden = true; D.body.appendChild(m); }
    m.className = 'pw'; m.removeAttribute('data-ld-door');   /* a door's own ground would cover the Studio under the sheet */
    return m;
  }
  function paint() { var m = D.getElementById('mlock'); if (!m || m.hidden || !m.classList.contains('pw')) return false; var f = D.activeElement && m.contains(D.activeElement) ? (D.activeElement.classList.contains('pw-no') ? '.pw-no' : '.pw-go') : ''; var sc = m.querySelector('.pw-scroll'), y = sc ? sc.scrollTop : 0, fl = FILM >= 0 && m.querySelector('.pw-film'); m.innerHTML = html(); if (fl) m.querySelector('.pw-film').replaceWith(fl); sc = m.querySelector('.pw-scroll'); if (sc) sc.scrollTop = y; if (f) { var b = m.querySelector(f); if (b) try { b.focus({preventScroll: true}); } catch (e) { } } return true; }
  function open(kind, preview) {
    KIND = kind === 'view' ? 'view' : 'ai'; PREVIEW = !!preview; filmStop();
    var m = el(); m.innerHTML = html(); m.hidden = false; askPairs();
    var b = m.querySelector('.pw-card'); b.tabIndex = -1; try { b.focus({preventScroll: true}); } catch (e) { }   /* the page itself: a ring around a button looked like a mistake */
    return true;
  }
  function close() { var m = D.getElementById('mlock'); if (m && !m.hidden) m.hidden = true; PREVIEW = false; filmStop(); }
  /* the app's one sign-up sheet (one-door.js) lives in the app around the Studio tab: same site, so it can be asked directly */
  function appDoor() {
    try { var P = W.parent; if (!HUB || P === W || !P.LowiOneDoor || !P.LowiOneDoor.open) return false; if (!(P.LowiOneDoor.isOpen && P.LowiOneDoor.isOpen())) P.LowiOneDoor.open({why: 'studio'}); return true; } catch (e) { return false; }
  }
  /* show(kind): what a tap on a tool (or the server's members_only) leads to. Returns false when nothing is in the way. */
  function show(kind, o) {
    o = o || {};
    if (o.preview) return open(kind, true);
    var s = state(), d = decide(s);
    if (d === 'none' && !o.force) return false;
    if (d === 'door' || (!s.signed && o.force)) { keep(kind, 'door'); if (appDoor()) return true; var m = M(); return m && m.doorSheet ? (m.doorSheet(kind), true) : false; }
    return open(kind, false);
  }
  /* member.js buy() calls this right before it leaves for Stripe */
  function leaving() { keep(KIND, 'pay'); }

  /* a tap on a tool: the sheet instead of the tool, before the tool's own handler runs */
  D.addEventListener('click', function (e) {
    LAST_TAP = now();
    if (!tool(e.target)) return;
    var d = decide(state()); if (d === 'none') return;
    e.preventDefault(); e.stopImmediatePropagation();
    show('ai');
  }, true);
  D.addEventListener('pointerdown', function () { LAST_TAP = now(); }, true);
  D.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') LAST_TAP = now(); }, true);
  D.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('#mlock.pw [data-pw="film"]'); if (!x) return; e.preventDefault(); filmTap(); }, false);
  /* "Not now" */
  D.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('#mlock.pw [data-pw="x"]'); if (!x) return; e.preventDefault(); close(); }, false);
  /* a tap on a remake in the examples plays it here; a second tap pauses */
  D.addEventListener('click', function (e) { var v = e.target.closest && e.target.closest('#mlock.pw video.pw-remake'); if (!v) return; e.preventDefault(); if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }, false);
  /* did a person just tap inside the Studio? (a server "members_only" answer opens the sheet only then). Not the browser's own
     "user activation": a tap on the app's tab around the frame counts for the frame too, and the Studio's background checks run then. */
  function tapped() { return now() - LAST_TAP < 8000; }

  /* ---- after the door or the checkout: continue where they were ---- */
  var greeted = false;
  function toast(m) { if (W.LowiNotice) W.LowiNotice.show(m); }
  var tries = 0;
  function settle() {
    var w = want(), s = state(); if (!w || !s.done) return;
    var d = decide(s), back = /^#member-ok$/.test(W.location.hash || '') || w.step === 'pay';
    if (d === 'none') {
      drop();
      if (w.step === 'pay' && w.hub && !HUB && W.top === W) { try { localStorage.setItem(REOPEN, String(now())); } catch (e) { } W.location.replace('../'); return; }
      if (w.step === 'pay' && !greeted && (s.member === true || s.owner)) { greeted = true; toast(tx('welcome', L)); }
      return;
    }
    if (d === 'pay' && w.step === 'door') { drop(); open(w.k, false); return; }   /* just made an account: the paywall follows the sign-up */
    if (d === 'pay' && back && tries < 3) { tries++; setTimeout(function () { var m = M(); if (m && m.check) m.check(); }, 4000 * tries); return; }   /* Stripe tells about a new payment a moment late */
    if (d === 'pay' && tries >= 3) drop();
  }
  W.StudioPaywall = {show: show, close: close, redraw: paint, leaving: leaving, settle: settle, tapped: tapped, decide: function () { return decide(state()); }, isOpen: function () { var m = D.getElementById('mlock'); return !!(m && !m.hidden && m.classList.contains('pw')); }, core: core};
})();
