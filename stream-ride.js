/* LOWiSPIKE · the stream ride (6 Dec 2026). Emmanuel, on the live Home: "when I click on my companion, it's the old stuff that
   happens. Where's the game?" The ride from the world mockup (app2/js/surf.js), in the real app. On the stream Home (home-stream.js)
   a tap on the companion starts it: the Home bubbles burst into sparkles, the water under the companion rises into a string and
   carries her along his stream and up through the arch into the world's own galaxy, the one Home's openings show (one galaxy:
   skyPass, no painted sky). His home is Home's own panorama in 3D (7 Dec 2026). Since 10 Dec 2026 Home and the ride are one world:
   while Home shows his home this world draws it (paintHome), so the stream and the strings are there the whole time, and the ride
   starts and ends with the camera flying, in Home's own canvas, no flash and no cut (see "Home in the game" below).
   It is a round string you slide all the way round (upside down on the far side);
   more strings braid round it: tap to jump from string to string, steer round them, jump over the bad cells growing out of the
   water, swipe up for speed and down to slow down, hold her to fly fast on the energy you caught. Tap a planet and she is pulled
   into that world and flies free inside it; close to a stream, or with a tap on one, she rides again. Pinch out (or scroll down) for
   the whole galaxy, turning slowly, as long as you like; pinch in or tap to ride on. At the end (7 Dec 2026): fireworks round her, a
   medal and stars, the light counting up, the time (shown, never kept), the bumps, the points for the total and the best rides on
   this phone, Again or Back; left alone, the ride plays itself (autoplay) until a touch. A bump on a red cell costs some light. Holding her still opens her card (world-home.js), dragging from her still flies her (misty-turn.js).
   The rider is the user's own companion (LowiWorldHome.mistyFaceArt), never a second creature. One WebGL context: the ride
   borrows Home's own canvas and renderer (LowiWorld3D.lend / unlend), the world draws nothing while it is lent and takes it back
   exactly as it was. Taps and play earn nothing (AGENTS.md): only a ride to the finish pays a little XP into the total (1 to 10,
   the first three rides a day, one eventId each: DECISIONS.md 7 Dec 2026); no light or other currency is paid.
   No ride where the 3D world is off (reduced motion, no WebGL, Save-Data: Home is the still picture) or in Calm mode.
   Art: Home's panorama, drawn from Home's own textures (home-stream.js pano()), its ripple (home-stream/) and stream-ride/ (the
   ride's own). three.js r160.
   Treadmill (15 Dec 2026, ride-hands-free.js): pace(v) sets her speed from the pace you walk or run at (walking she rides as fast
   as the fastest swipe, running she flies) and her swim beat with it; shield(on), weights held up in front, puts a glowing shield
   in front of her: red cells bounce off it with a spark, nothing lost (paceBy, shieldBy, shieldTick, hit).
   Christmas week and the birthday (15 Dec 2026, festive-core.js; the section "Christmas week in the ride" below): from 24 to 31
   December it snows on the ride (and gently at Home, which is this world's picture), the streams are frosted, and now and then a
   white bubble floats beside the stream: a tap pulls her in, inside is a snowy jelly mountain with gifts to fly into; they go into
   the bag of cave-gifts.js (no XP, no light, no score). On the rider's own birthday her speed has no limit (BDAY below). */
(function () {
'use strict';
const W = window, D = document, H = D.documentElement;
if (W.LowiStreamRide) return;
const me = D.currentScript;
if (!D.getElementById('lrCss')) {
  const l = D.createElement('link'); l.id = 'lrCss'; l.rel = 'stylesheet';
  l.href = me && me.getAttribute('src') ? me.getAttribute('src').replace('stream-ride.js', 'stream-ride.css') : 'stream-ride.css';
  D.head.appendChild(l);
}
const lang = () => { try { return ((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'de').slice(0, 2); } catch (e) { return 'de'; } };
const T = (en, de, es) => ({ de, es })[lang()] || en;
const RMq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const RM = () => !!RMq.matches;
const COARSE = () => { try { return !!(W.matchMedia && W.matchMedia('(pointer: coarse)').matches); } catch (e) { return true; } };   /* a finger (pinch) or a mouse (scroll) */
/* the ride's sound (stream-ride-sound.js, 6 Dec 2026 "My game is on mute. I want sounds"): every call is safe without it */
/* what you feel (7 Dec 2026, Emmanuel: "I also want vibrations ... so the person is also feeling things as he's playing"): every moment
   that has a sound has a buzz (haptics.js LowiHaptic.buzz, Android). An iPhone is felt on every tap of the ride (the label laid over its
   surface in ui()), as iOS lets a web app tick only under the finger */
const BUZZ = { catch: 8, hit: [26, 40, 46], jump: 12, hop: 8, land: 16, pad: [10, 30, 14], portal: [18, 50, 36], pull: 22, finish: [30, 60, 30, 60, 70], zone: 10, start: 14, lose: [18, 30, 18], medal: [20, 40, 20, 40, 60], firework: 6 };
const SND = (k, a, b) => {
  if (BUZZ[k] != null) { try { const h = W.LowiHaptic; if (h && h.buzz) h.buzz(BUZZ[k], k === 'hit' || k === 'finish' || k === 'medal' || k === 'lose'); } catch (e) { } }
  try { const s = W.LowiRideSound; if (s && typeof s[k] === 'function') return s[k](a, b); } catch (e) { } return null; };
function texts() {
  return {
    name: T('Stream ride', 'Stromfahrt', 'Viaje por la corriente'),
    /* through her eyes (10 Dec 2026) */
    povName: T('Through her eyes', 'Durch ihre Augen', 'A través de sus ojos'),
    pov: T('Left stick: swim and turn. Swipe up or down: rise or sink', 'Linker Stick: schwimmen und drehen. Nach oben oder unten wischen: steigen oder sinken', 'Stick izquierdo: nadar y girar. Desliza arriba o abajo: subir o bajar'),
    povKeys: T('Arrows or WASD to swim, Space up, Shift down, Escape to leave', 'Pfeile oder WASD zum Schwimmen, Leertaste hoch, Umschalt runter, Escape zum Verlassen', 'Flechas o WASD para nadar, espacio arriba, mayúsculas abajo, Escape para salir'),
    joy: T('Swim stick', 'Schwimm-Stick', 'Stick para nadar'),
    close: T('Close', 'Schließen', 'Cerrar'),
    sound: T('Sound', 'Ton', 'Sonido'),
    steer: T('Swipe left or right to steer', 'Wisch nach links oder rechts zum Lenken', 'Desliza a la izquierda o a la derecha para girar'),
    speed: T('Swipe up to go faster, down to go slower', 'Nach oben wischen: schneller, nach unten: langsamer', 'Desliza hacia arriba para ir más rápido y hacia abajo para frenar'),
    cell: T('Tap to jump over the red cells', 'Tippen, um über die roten Zellen zu springen', 'Toca para saltar las células rojas'),
    boost: T('Hold me to fly fast', 'Halt mich gedrückt, dann fliege ich schnell', 'Mantén el dedo sobre mí para volar rápido'),
    /* 15 Dec 2026, Treadmill: the weights held up in front are her shield */
    shield: T('Shield up: the red cells bounce off', 'Schild an: die roten Zellen prallen ab', 'Escudo activo: las células rojas rebotan'),
    jump: T('Tap to jump to the other stream', 'Tippen, um auf den anderen Strom zu springen', 'Toca para saltar a la otra corriente'),
    planet: T('Tap a planet to fly there', 'Tippe auf einen Planeten, dann fliegst du hin', 'Toca un planeta para volar hasta él'),
    fly: T('Drag to fly. Tap a stream to ride again', 'Zum Fliegen ziehen. Tippe auf einen Strom, dann fährst du weiter', 'Arrastra para volar. Toca una corriente para seguir el viaje'),
    way: T('Back to the stream', 'Zurück zum Strom', 'Volver a la corriente'),
    galaxy: T('Pinch out to see the whole galaxy', 'Zwei Finger zusammenziehen: die ganze Galaxie', 'Junta dos dedos para ver toda la galaxia'),
    galaxyW: T('Scroll down to see the whole galaxy', 'Nach unten scrollen: die ganze Galaxie', 'Desplázate hacia abajo para ver toda la galaxia'),
    view: T('Tap to ride on', 'Tippe, dann fährst du weiter', 'Toca para seguir el viaje'),
    caught: T('You caught', 'Gefangen', 'Atrapaste'),
    great: T('Wonderful ride!', 'Wunderbare Fahrt!', '¡Qué viaje tan bonito!'),
    good: T('Nice ride!', 'Schöne Fahrt!', '¡Buen viaje!'),
    more: T('Catch more glowing dots next time.', 'Fang beim nächsten Mal mehr Lichtpunkte.', 'La próxima vez atrapa más puntos de luz.'),
    back: T('Back', 'Zurück', 'Volver'),
    again: T('Again', 'Nochmal', 'Otra vez'),
    done: T('Ride finished', 'Fahrt beendet', 'Viaje terminado'),
    stars: n => T(n + ' of 3 stars', n + ' von 3 Sternen', n + ' de 3 estrellas'),
    /* the finish (7 Dec 2026, Emmanuel: "the end needs to be way more grandiose ... Where is the scoring board?") */
    medal: i => [T('Bronze medal', 'Bronzemedaille', 'Medalla de bronce'), T('Silver medal', 'Silbermedaille', 'Medalla de plata'), T('Gold medal', 'Goldmedaille', 'Medalla de oro'), T('Diamond medal', 'Diamantmedaille', 'Medalla de diamante')][i],
    best: T('New best!', 'Neuer Rekord!', '¡Nuevo récord!'),
    bests: T('Your best rides', 'Deine besten Fahrten', 'Tus mejores viajes'),
    now: T('now', 'jetzt', 'ahora'),
    time: T('Time', 'Zeit', 'Tiempo'),
    hits: n => T(n === 1 ? '1 bump' : n + ' bumps', n === 1 ? '1 Stoß' : n + ' Stöße', n === 1 ? '1 choque' : n + ' choques'),
    /* 28 Dec 2026 (Emmanuel: "you should clearly see how many points you got"): the card says XP, the word the Ranking uses. The old
       line named no kind of points, and the old line for a game that paid nothing read as a daily limit: the game pays every time. */
    total: n => T('+' + n + ' XP for this game', '+' + n + ' XP für dieses Spiel', '+' + n + ' XP por esta partida'),
    capped: T('No XP this time', 'Diesmal keine XP', 'Esta vez sin XP'),
    level: (n, m) => T('Level ' + n + ' of ' + m, 'Level ' + n + ' von ' + m, 'Nivel ' + n + ' de ' + m),
    levelUp: n => T('Level ' + n + ' reached!', 'Level ' + n + ' geschafft!', '¡Nivel ' + n + ' alcanzado!'),
    auto: T('Autoplay · tap to see your score', 'Autoplay · tippen für dein Ergebnis', 'Juego automático · toca para ver tu resultado'),
    lostA: n => T(n + ' light lost', n + ' Licht verloren', n + ' de luz perdida'),
    /* 15 Dec 2026, Christmas week: the white bubble, the gifts on its mountain, and the birthday's speed without a limit */
    xbub: T('Tap the white bubble: gifts are inside', 'Tippe auf die weiße Blase: drinnen sind Geschenke', 'Toca la burbuja blanca: dentro hay regalos'),
    xin: T('Fly into the gifts to open them', 'Flieg in die Geschenke, dann gehen sie auf', 'Vuela hacia los regalos para abrirlos'),
    xall: T('All yours! Tap a stream to ride on', 'Alle deine! Tippe auf einen Strom, dann fährst du weiter', '¡Todos tuyos! Toca una corriente para seguir el viaje'),
    xgifts: n => T(n === 1 ? '1 gift for your cave' : n + ' gifts for your cave', n === 1 ? '1 Geschenk für deine Höhle' : n + ' Geschenke für deine Höhle', n === 1 ? '1 regalo para tu cueva' : n + ' regalos para tu cueva'),
    xend: n => T((n === 1 ? '1 gift' : n + ' gifts') + ' for your cave. Put them up at Home: tap the gift bubble.', (n === 1 ? '1 Geschenk' : n + ' Geschenke') + ' für deine Höhle. Stell sie zu Hause auf: tippe auf die Geschenk-Blase.', (n === 1 ? '1 regalo' : n + ' regalos') + ' para tu cueva. Colócalos en casa: toca la burbuja del regalo.'),
    bday: T('Your birthday: no speed limit today', 'Dein Geburtstag: heute ohne Tempolimit', 'Tu cumpleaños: hoy sin límite de velocidad'),
    /* 27 Dec 2026 (a report that the game would not start): a start that cannot happen says so (tap(), WHY) */
    wait: T('Getting the stream ready…', 'Der Strom wird vorbereitet…', 'Preparando la corriente…'),
    later: T('The stream is not ready yet. Tap her again in a moment.', 'Der Strom ist noch nicht bereit. Tipp sie gleich nochmal an.', 'La corriente aún no está lista. Tócala otra vez en un momento.'),
    stopped: T('The game had to stop: the 3D picture went away for a moment. Tap her again to play.', 'Das Spiel musste anhalten: das 3D-Bild war kurz weg. Tipp sie nochmal an, dann geht es weiter.', 'El juego tuvo que parar: la imagen 3D se fue un momento. Tócala otra vez para jugar.'),
    noload: T('The game could not load. Check your internet, then tap her again.', 'Das Spiel konnte nicht laden. Prüf dein Internet und tipp sie nochmal an.', 'El juego no pudo cargarse. Revisa tu internet y tócala otra vez.'),
    noMotion: T('The game is a fast flight, so it is off while "Reduce Motion" is on. Turn it off in your phone\'s settings (Accessibility > Motion), then open the app again.', 'Das Spiel ist ein schneller Flug, darum ist es aus, solange „Bewegung reduzieren“ an ist. Schalt das in den Einstellungen deines Handys aus (Bedienungshilfen > Bewegung) und öffne die App neu.', 'El juego es un vuelo rápido, por eso está apagado mientras «Reducir movimiento» esté activado. Desactívalo en los ajustes del teléfono (Accesibilidad > Movimiento) y abre la app de nuevo.'),
    noCalm: T('The game is off while Calm mode is on. To play, set Calm mode to Off in Settings.', 'Das Spiel ist aus, solange der Ruhemodus an ist. Zum Spielen stell den Ruhemodus in den Einstellungen auf Aus.', 'El juego está apagado mientras el Modo calma esté activado. Para jugar, pon el Modo calma en No en Ajustes.'),
    noWebgl: T('This phone\'s browser cannot draw the 3D game. Update the browser or open the app in another one.', 'Der Browser dieses Handys kann das 3D-Spiel nicht zeichnen. Aktualisier den Browser oder öffne die App in einem anderen.', 'El navegador de este teléfono no puede dibujar el juego en 3D. Actualiza el navegador o abre la app en otro.'),
    noData: T('The game is off while your browser\'s Data Saver is on. Turn Data Saver off, then open the app again.', 'Das Spiel ist aus, solange der Datensparmodus deines Browsers an ist. Schalt ihn aus und öffne die App neu.', 'El juego está apagado mientras el ahorro de datos del navegador esté activado. Desactívalo y abre la app de nuevo.'),
    noLost: T('The 3D picture stopped on this phone. Close the app and open it again, then the game is back.', 'Das 3D-Bild ist auf diesem Handy stehen geblieben. Schließ die App und öffne sie neu, dann ist das Spiel wieder da.', 'La imagen 3D se detuvo en este teléfono. Cierra la app y ábrela de nuevo; así vuelve el juego.'),
    noOff: T('The 3D home is switched off here, so the game cannot start.', 'Das 3D-Zuhause ist hier ausgeschaltet, darum kann das Spiel nicht starten.', 'La casa 3D está apagada aquí, por eso el juego no puede empezar.'),
    withF: T('Play with', 'Spielen mit', 'Jugar con'),
    withA: T('Play with a friend: race this stream together', 'Mit einem Freund spielen: fahrt diesen Strom um die Wette', 'Jugar con un amigo: una carrera por esta corriente')
  };
}
let TX = texts();
const ICON = {
  light: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.7 5.2 3.6 8.4 9.5 9.5-5.9 1.1-8.8 4.3-9.5 9.5-.7-5.2-3.6-8.4-9.5-9.5 5.9-1.1 8.8-4.3 9.5-9.5z"/></svg>',
  star: on => '<svg class="lr-ic' + (on ? ' on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9L3.4 9.5l6-.8z"/></svg>',
  x: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  clock: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
  bump: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
  /* a medal: bronze, silver, gold, or a diamond (all light caught, never bumped) */
  medal: i => { const c = [['#f3b98a', '#b8692d', '#7c3f14'], ['#f6f9fc', '#b9c4cf', '#6e7b88'], ['#fff1b0', '#e7b53c', '#9b6a12'], ['#e8fdff', '#7fe3ff', '#2f8fd8']][i], id = 'lrm' + i;
    return '<svg class="lr-medal-ic" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
      '<path d="M20 2h9l5 16h-9zM44 2h-9l-5 16h9z" fill="#7fe6ff" opacity=".85"/><circle cx="32" cy="38" r="21" fill="url(#' + id + ')" stroke="' + c[0] + '" stroke-width="2"/><circle cx="32" cy="38" r="15.5" fill="none" stroke="' + c[2] + '" stroke-opacity=".45" stroke-width="1.5"/>' +
      (i === 3 ? '<path d="M24 34l4-5h8l4 5-8 11z" fill="#fff" fill-opacity=".9"/><path d="M24 34h16M28 29l4 16 4-16" fill="none" stroke="' + c[2] + '" stroke-width="1.2"/>' : '<path d="M32 27l3.2 6.6 7.2.9-5.3 5 1.3 7.1L32 43.1l-6.4 3.5 1.3-7.1-5.3-5 7.2-.9z" fill="#fff" fill-opacity=".88"/>') + '</svg>'; },
  bolt: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2.5L5.5 13.5h5.5l-1 8 8-11.5h-5.5z"/></svg>',
  way: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  gift: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="1.6"/><rect x="3" y="7" width="18" height="3.4" rx="1"/><path d="M12 7v13M12 7c-1.2-3.4-5.6-3.6-5.2-1.2.3 1.6 3 1.4 5.2 1.2zm0 0c1.2-3.4 5.6-3.6 5.2-1.2-.3 1.6-3 1.4-5.2 1.2z"/></svg>',
  snd: '<svg class="lr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="lr-w" d="M15.5 9a4 4 0 0 1 0 6M18.2 6.4a7.6 7.6 0 0 1 0 11.2"/><path class="lr-m" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
};

/* ---------- the art: decoded on the first touch of the companion, dropped a minute after the ride. No painted sky: far out is the
   world's own galaxy (skyPass). ---------- */
const HS = 'home-stream/', RA = 'stream-ride/';
/* the ride starts in Home's own home (home-stream.js pano(), 7 Dec 2026: his home in 3D): its pictures, already on the GPU as Home's
   textures (one copy, not two, never disposed here), the look of it along a ray (the same GLSL), how high the eye is and Home's view */
function homePano() { try { const h = W.LowiHomeStream, p = h && h.pano ? h.pano() : null, t = p && p.tex; return t && t.front && t.frontAux && t.round && t.roundAux && p.glsl && p.rest ? p : null; } catch (e) { return null; } }
/* a look round may have turned Home's view: it glides back ahead before the ride starts from it (ms to wait) */
function homeMiddle() { try { const h = W.LowiHomeStream; return h && h.center ? Math.max(0, +h.center() || 0) : 0; } catch (e) { return 0; } }
const SRC = { caus: HS + 'ripple.webp', liq: RA + 'liquid.webp', cell: RA + 'cell.webp', b1: RA + 'bub1.webp', b2: RA + 'bub2.webp', b3: RA + 'bub3.webp' };
let IMG = {}, imgsP = null;
function loadImgs() {
  if (imgsP) return imgsP;
  const src = SRC;
  const p = imgsP = Promise.all(Object.keys(src).map(k => new Promise(res => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { const ok = () => { IMG[k] = im; res(true); }; if (im.decode) im.decode().then(ok, ok); else ok(); };
    im.onerror = () => res(false); im.src = src[k];
  }))).then(r => { const ok = r.every(Boolean); if (!ok && imgsP === p) imgsP = null; return ok; });
  return p;
}
/* the rider: the user's own companion as Home draws her right now (face, colours, aura), as one picture */
function jellyArt() {
  return new Promise(res => {
    let art = null; try { const WH = W.LowiWorldHome; art = WH && WH.mistyFaceArt ? WH.mistyFaceArt() : null; } catch (e) { art = null; }
    if (!art || !art.svg) { res(null); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const cv = D.createElement('canvas'); cv.width = 260; cv.height = 310; const x = cv.getContext('2d');
        if (/^#[0-9a-f]{6}$/i.test(art.aura || '')) { const g = x.createRadialGradient(130, 150, 10, 130, 150, 128); g.addColorStop(0, art.aura + '55'); g.addColorStop(1, art.aura + '00'); x.fillStyle = g; x.fillRect(0, 0, 260, 310); }
        x.drawImage(img, 0, 0, 260, 310); res(cv);
      } catch (e) { res(null); }
    };
    img.onerror = () => res(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art.svg);
  });
}

/* ---------- the ride's own layer: the borrowed canvas, the controls, the end card ---------- */
let UI = null;
function ui() {
  if (UI && UI.root.isConnected) return UI;
  const r = D.createElement('div'); r.id = 'lwRide'; r.hidden = true; r.setAttribute('aria-hidden', 'true');
  r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true');
  r.innerHTML = '<div class="lr-gl"></div><div class="lr-hurt"></div>' +
    '<div class="lr-hud"><button type="button" class="lr-x">' + ICON.x + '</button><div class="lr-prog" aria-hidden="true"><i></i></div><div class="lr-chip lr-score"></div><button type="button" class="lr-snd" data-no-bx aria-pressed="true">' + ICON.snd + '</button><div class="lr-loss" aria-hidden="true"></div></div>' +
    '<div class="lr-chip lr-energy" aria-hidden="true">' + ICON.bolt + '<i><b></b></i><span class="lr-inf" hidden>\u221e</span></div><div class="lr-chip lr-time" aria-hidden="true">' + ICON.clock + '<span>0:00.0</span></div><div class="lr-chip lr-gift" role="status" hidden>' + ICON.gift + '<span>0</span></div><div class="lr-chip lr-combo" aria-hidden="true"></div>' +
    '<div class="lr-hint" role="status" aria-live="polite"></div>' +
    '<div class="lr-joy" aria-hidden="true"><i></i></div>' +
    '<button type="button" class="lr-way" data-no-bx hidden>' + ICON.way + '</button>' +
    '<div class="lr-end" role="group"><div class="lr-top"><div class="lr-medal"></div><div class="lr-tr"><div class="lr-stars" role="img"></div><div class="lr-mrow"><span class="lr-mname"></span><span class="lr-new" hidden></span></div></div></div>' +
    '<div class="lr-sub lr-cap"></div><div class="lr-big"></div><p class="lr-sub lr-endt"></p>' +
    '<div class="lr-stats"></div><div class="lr-xp" hidden><div class="lr-xpl"><b></b><span></span></div><div class="lr-xpbar"><i></i></div></div>' +
    '<div class="lr-board"><div class="lr-sub lr-bt"></div><ol></ol></div>' +
    '<p class="lr-sub lr-race" role="status" hidden></p><p class="lr-sub lr-xg" hidden></p>' +
    '<div class="lr-row"><button type="button" class="lr-pill lr-back" data-no-bx></button><button type="button" class="lr-pill lr-with" data-no-bx hidden></button><button type="button" class="lr-pill go lr-again" data-no-bx></button></div></div>' +
    '<div class="lr-auto" hidden><span class="lr-dot"></span><span class="lr-autot"></span></div>' +
    '<div class="lr-flash"></div>';
  D.body.appendChild(r);
  const q = s => r.querySelector(s);
  UI = { root: r, gl: q('.lr-gl'), hurt: q('.lr-hurt'), x: q('.lr-x'), prog: q('.lr-prog i'), score: q('.lr-score'), energy: q('.lr-energy'), combo: q('.lr-combo'),
    hint: q('.lr-hint'), way: q('.lr-way'), end: q('.lr-end'), stars: q('.lr-stars'), cap: q('.lr-cap'), endN: q('.lr-big'), endT: q('.lr-endt'), back: q('.lr-back'), again: q('.lr-again'), flash: q('.lr-flash'), snd: q('.lr-snd'),
    time: q('.lr-time span'), medal: q('.lr-medal'), mname: q('.lr-mname'), isNew: q('.lr-new'), stats: q('.lr-stats'), xp: q('.lr-xp'), xpL: q('.lr-xpl b'), xpT: q('.lr-xpl span'), xpBar: q('.lr-xpbar i'),
    board: q('.lr-board ol'), boardT: q('.lr-bt'), race: q('.lr-race'), withF: q('.lr-with'), auto: q('.lr-auto'), autoT: q('.lr-autot'), loss: q('.lr-loss'), joy: q('.lr-joy'), joyK: q('.lr-joy i'), gift: q('.lr-gift'), giftN: q('.lr-gift span'), inf: q('.lr-inf'), xg: q('.lr-xg') };
  /* the X is the app's one close button (bottom-close.js stands in for it and presses it); the end card keeps its own two pills */
  UI.x.addEventListener('click', e => { e.stopPropagation(); if (R && R.on()) { if (!R.stepBack() && !R.closeX()) exit(); } });   /* 15 Dec 2026: inside the white bubble the X (and Back) is one step: out to the stream */
  UI.back.addEventListener('click', e => { e.stopPropagation(); exit(); });
  UI.again.addEventListener('click', e => { e.stopPropagation(); if (R && R.on()) R.again(); });
  /* 9 Dec 2026 (Emmanuel: "at the finish line when the scoreboard opens ... I can tap on play with"): race a friend (ride-race.js, a full page) */
  UI.withF.addEventListener('click', e => { e.stopPropagation(); try { const r = R && R.state() && R.state().res; if (W.LowiRideRace) W.LowiRideRace.open(r && !r.quit ? { score: r.score, st: r.st, time: +(+r.time || 0).toFixed(1) } : null); } catch (er) { } });
  /* in free flight: the arrow to the nearest stream; a tap on it takes her back there */
  UI.way.addEventListener('click', e => { e.stopPropagation(); if (R && R.on()) R.way(); });
  /* the speaker: sound on or off, remembered (stream-ride-sound.js); a tap, so iOS lets it start the sound right here */
  UI.snd.addEventListener('click', e => { e.stopPropagation(); SND('setOn', !SND('on')); sndPaint(); });
  try { if (W.LowiHaptic && W.LowiHaptic.attach) W.LowiHaptic.attach(q('.lr-gl'), { touch: 'none', z: 1 }); } catch (e) { }   /* an iPhone feels every tap of the ride */
  r.addEventListener('pointerdown', e => { if (R && R.on()) { SND('wake'); R.down(e); } });
  r.addEventListener('pointermove', e => { if (R && R.on()) R.move(e); });
  r.addEventListener('pointerup', e => { if (R && R.on()) R.up(e); });
  r.addEventListener('pointercancel', e => { if (R && R.on()) R.up(e); });
  r.addEventListener('contextmenu', e => e.preventDefault());
  /* the mouse wheel and a trackpad pinch: out to the whole galaxy and back (the pinch out, for a computer) */
  r.addEventListener('wheel', e => { if (R && R.on()) { e.preventDefault(); R.wheel(e); } }, { passive: false });
  return UI;
}
function words() {
  TX = texts(); const u = ui();
  u.root.setAttribute('aria-label', TX.name); u.x.setAttribute('aria-label', TX.close); u.end.setAttribute('aria-label', TX.done);
  u.cap.textContent = TX.caught; u.back.textContent = TX.back; u.again.textContent = TX.again; u.boardT.textContent = TX.bests; u.autoT.textContent = TX.auto;
  u.snd.setAttribute('aria-label', TX.sound); u.way.setAttribute('aria-label', TX.way); sndPaint();
  u.withF.textContent = TX.withF; u.withF.setAttribute('aria-label', TX.withA); u.withF.hidden = !W.LowiRideRace; u.withF.parentNode.classList.toggle('three', !u.withF.hidden);
}
function sndPaint() { if (!UI) return; const on = !!SND('on'); UI.snd.setAttribute('aria-pressed', on ? 'true' : 'false'); UI.snd.classList.toggle('off', !on); }

/* ---------- the ride itself, made once per renderer (the mockup's world, unchanged where it can be) ---------- */
let RACE = null, PEND = null;   /* { code, seed }: the race the next finished ride belongs to (ride-race.js); PEND: the one to start once she is home */
function make(T3, R3, el, hooks, SET) {
const RUN = el.root, END = el.end, HINT = el.hint, WAY = el.way, PROG = el.prog, HURT = el.hurt, COMBO = el.combo, FLASH = el.flash, EN = el.energy;
const TEX = [];
let SIZE = () => { };

/* ---------- small helpers ---------- */
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const ease5 = t => t * t * t * (t * (t * 6 - 15) + 10), TAU = Math.PI * 2, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const V3 = (x, y, z) => new T3.Vector3(x || 0, y || 0, z || 0);
function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; TEX.push(t); return t; }
function tex(k, rep, data) { const t = new T3.Texture(IMG[k]); t.needsUpdate = true; t.colorSpace = data ? T3.NoColorSpace : T3.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T3.MirroredRepeatWrapping; TEX.push(t); return t; }
const tmp = new T3.Vector3(), tmpN = new T3.Vector3(), PV = new T3.Vector3(), SV3 = new T3.Vector3(), UPV = V3(0, 1, 0), X1 = V3(1, 0, 0);
const M4 = new T3.Matrix4(), QQ = new T3.Quaternion(), QR = new T3.Quaternion(), COL = new T3.Color();

/* ---------- his home and the space in it (7 Dec 2026: built in 3D) ----------
   Home's panorama was rendered from an eye 1.6 m over his water, looking along the stream (home3d.py: Blender's x right, y forward,
   z up are the ride's x, -z, y). Every direction from that eye (HC) is pushed out as far as the panorama saw there (its depth
   pass), so the home has its real depth when the camera breathes or flies in; its openings are cut out and the galaxy shows
   through them. His stream runs ahead along its own curve (sx) and falls over the ledge in the arch, za metres ahead, where the
   cosmos begins. She sits over the water a little ahead of you (JHOME), where Home shows her. */
const PIC = { hc: SET.eye, za: 37.6 }, JHH = 2.1, HP = .16;   /* HP: the climb through the arch, out over the ledge */
const HC = V3(0, PIC.hc, 0), HQ0 = new T3.Quaternion(), JHOME = new T3.Vector3(), JBASE = new T3.Vector3();
const sx = y => (.9 * Math.sin(.17 * y + .3) + .4 * Math.sin(.43 * y - .9)) * (1 - sstep(22, 34, y));
/* Home's view on this screen (home-stream.js rest()): the ride's first picture is the same */
function homeView() { const r = SET.rest(vw, vh); HQ0.setFromAxisAngle(X1, r.pitch); return r; }

/* ---------- the course: the string of water, sampled every DS metres ---------- */
const DS = 1.5, RS = 1.7, RJ = RS + 1.25, S0 = 12, V0 = 26, VMIN = 14, VMAX = 46;   /* step, string radius, where the jelly rides, Home spot, speeds */
/* 15 Dec 2026 (the owner: "on their birthday, speed is unlimited ... for 24 hours ... when you're on the stream"): on the rider's own
   birthday (LowiFestive.isBirthday, the local day) nothing holds her speed back. vmax: how fast a swipe (or the keys, or the go
   move) takes her, instead of VMAX; tread: the fastest run on the treadmill, instead of PACE.v1; fly: flying fast in a world,
   instead of 95; and flying fast costs no energy, so it never runs out. top: the one ceiling left, for the picture's sake (the
   camera, the cells ahead and the string's frames are worked out per frame: at 240 she moves 12 m in the longest frame) */
const BDAY = { vmax: 160, tread: 160, fly: 160, top: 240 };
let BD = false;   /* today is the rider's birthday (asked at each start) */
const vMax = () => BD && !(G && G.auto) ? BDAY.vmax : VMAX;
/* the rider's own birthday, as the profile has it (lowispike.v2 user.bday; her companion's own day as a fallback), on LowiFestive's day */
function ownBirthday() {
  try {
    const F = W.LowiFestive; if (!F || !F.isBirthday) return false;
    const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, u = rd('lowispike.v2'), c = rd('lowispike.companion.v1');
    return !!F.isBirthday((u && u.user && u.user.bday) || (c && c.bday) || '');
  } catch (e) { return false; }
}
/* on his stream the water lies flat and wide (half width w, half height h, lifted a hair over the painted water); it rounds out past the window */
const FLAT = { w: 2.1, h: .12, lift: .12, s0: 16 };
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, flatAt = s => 1 - sstep(FLAT.s0, C.sp + 10, s);
let C = null;
function buildCourse() {
  /* it starts under the jelly and runs along his stream's own curve, flat on its water, to the arch; there it climbs through the
     arch, out over the ledge, then winds through the cosmos */
  const pos = [], dir = [], right = [], up = [], h0 = JHOME.y - RJ, yEnd = 30;
  let yb = -JHOME.z - S0 - DS, x = 0, y = h0, z = 0, yaw = 0, fin = 0;
  for (let i = 0; yb < yEnd || i < S0 / DS + 2; i++) {
    const sl = (sx(yb + .25) - sx(yb - .25)) / .5;
    yb += DS / Math.hypot(1, sl); x = sx(yb); z = -yb; yaw = Math.atan(sl);
    const d = V3(Math.sin(yaw), 0, -Math.cos(yaw)), r = V3(Math.cos(yaw), 0, Math.sin(yaw));
    pos.push(V3(x, y, z)); dir.push(d); right.push(r); up.push(new T3.Vector3().crossVectors(r, d).normalize());
  }
  const P = [['rise', 30, -yaw, .22, 0, HP], ['aim', 140, 0, 0, HP, HP], ['calm', 40, 0, 0, HP, 0]], turn = () => (rnd() < .5 ? -1 : 1) * (.3 + rnd() * .85);
  let len = pos.length * DS + 210;
  while (len < 3300) { const l = 70 + rnd() * 90; P.push(['run', l, turn(), rnd() < .3 ? -.42 : (rnd() - .5) * .5]); len += l; }
  P.push(['calm', 50, 0, 0], ['finish', 100, 0, 0]);
  P.forEach(pc => {
    const n = Math.max(2, Math.round(pc[1] / DS)), yaw0 = yaw;
    if (pc[0] === 'finish') fin = pos.length * DS + 22;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n, pitch = lerp(pc[4] || 0, pc[5] || 0, ease(t)) + pc[3] * Math.sin(Math.PI * t);
      yaw = yaw0 + pc[2] * ease(t);
      const d = V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      x += d.x * DS; y += d.y * DS; z += d.z * DS;
      const r = V3(Math.cos(yaw), 0, Math.sin(yaw));
      pos.push(V3(x, y, z)); dir.push(d); right.push(r); up.push(new T3.Vector3().crossVectors(r, d).normalize());
    }
  });
  C = { n: pos.length, len: pos.length * DS, pos: pos, dir: dir, right: right, up: up, finish: fin };
  C.sp = Math.max(0, pos.findIndex(p => p.z < -PIC.za)) * DS;          /* where it passes the portal */
  C.zs = [.27, .53, .8].map(f => f * C.len);
}
function frameAt(s, out) {
  const f = clamp(s / DS, 0, C.n - 1.001), a = Math.floor(f), b = Math.min(C.n - 1, a + 1), t = f - a;
  out.p = (out.p || new T3.Vector3()).lerpVectors(C.pos[a], C.pos[b], t);
  out.d = (out.d || new T3.Vector3()).lerpVectors(C.dir[a], C.dir[b], t).normalize();
  out.r = (out.r || new T3.Vector3()).lerpVectors(C.right[a], C.right[b], t).normalize();
  out.u = (out.u || new T3.Vector3()).lerpVectors(C.up[a], C.up[b], t).normalize();
  return out;
}
/* the direction out from a string at angle th: 0 is up, positive turns to the right */
const nAt = (f, th, out) => out.copy(f.r).multiplyScalar(Math.sin(th)).addScaledVector(f.u, Math.cos(th));

/* more strings: they branch off the main one, braid round it at about ten metres and flow back in */
let STR = [null];
function buildStrings() {
  STR = [null];
  let s = C.sp + 150;
  while (s < C.finish - 420) {
    const len = 360 + rnd() * 300, n = rnd() < .4 ? 3 : 2, ph = rnd() * TAU, tw = (rnd() < .5 ? -1 : 1) * (.003 + rnd() * .004), D = 9.5 + rnd() * 2.5;
    for (let k = 0; k < n; k++) {
      const a = Math.round(s / DS), b = Math.min(C.n - 2, Math.round((s + len) / DS)), m = b - a + 1, ox = new Float32Array(m), oy = new Float32Array(m), rr = new Float32Array(m);
      for (let i = a; i <= b; i++) {
        const u = (i - a) * DS, v = (b - i) * DS, e = ease(clamp(u / 55, 0, 1)) * ease(clamp(v / 55, 0, 1)), phi = ph + k * TAU / n + tw * u, d = lerp(RS * 1.25, D, e);
        ox[i - a] = Math.sin(phi) * d; oy[i - a] = Math.cos(phi) * d; rr[i - a] = RS * (.22 + .78 * e);
      }
      STR.push({ a: a, b: b, s0: a * DS, s1: b * DS, ox: ox, oy: oy, rr: rr });
    }
    s += len + 150 + rnd() * 170;
  }
}
/* where string k runs at s, as an offset in the course's frame (and its radius); offAt says whether it is there at all */
function offC(k, s, o) {
  if (!k) { o.x = o.y = 0; o.r = RS; return o; }
  const g = STR[k], f = clamp(s / DS - g.a, 0, g.b - g.a), i = Math.min(g.b - g.a - 1, Math.floor(f)), t = f - i;
  o.x = lerp(g.ox[i], g.ox[i + 1], t); o.y = lerp(g.oy[i], g.oy[i + 1], t); o.r = lerp(g.rr[i], g.rr[i + 1], t); return o;
}
const offAt = (k, s, o) => { if (k && (s < STR[k].s0 || s > STR[k].s1)) return false; offC(k, s, o); return true; };
const O1 = {}, O2 = {}, O3 = {}, O4 = {}, F2 = {}, F3 = {}, F4 = {};
function cenAt(k, s, out) { const f = frameAt(s, F3); offC(k, s, O3); return out.copy(f.p).addScaledVector(f.r, O3.x).addScaledVector(f.u, O3.y); }

/* ---------- the four parts of the world: the cosmos through the portal, the garden of cells, the golden trail, open space ---------- */
const ZONES = [
  { fog: 0x061026, tint: [.3, .95, .95], mote: [[.5, 1, 1], [1, .8, .42]] },
  { fog: 0x0f0c28, tint: [.4, .78, 1], mote: [[.8, .62, 1], [.5, 1, 1]] },
  { fog: 0x190c16, tint: [.5, .95, .78], mote: [[1, .8, .42], [1, .5, .68]] },
  { fog: 0x040a16, tint: [.45, .9, 1], mote: [[.75, .9, 1], [1, .9, .7]] }
];
const zoneAt = s => s < C.zs[0] ? 0 : s < C.zs[1] ? 1 : s < C.zs[2] ? 2 : 3;
function tintAt0(s) {
  for (let k = 0; k < 3; k++) {
    const d = s - C.zs[k];
    if (Math.abs(d) < 24) { const t = ease((d + 24) / 48), A = ZONES[k].tint, B = ZONES[k + 1].tint; return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; }
  }
  return ZONES[zoneAt(s)].tint;
}

/* Christmas week: the streams are pale and icy */
const tintAt = s => { const t = tintAt0(s); return XM.on ? [lerp(t[0], .86, .6), lerp(t[1], .94, .6), lerp(t[2], 1, .6)] : t; };

/* ---------- shaders ---------- */
/* the strings are his liquid (cut from his pictures): it flows along, light threads and gold veins in see-through water, a soft
   rim, sparkles, slow pulses of light; the surface ripples. vZ is 1 where it still lies flat on his stream. Where it shows:
   from gs to grow (it spreads from under the jelly at the launch) and always from gEnd on (the part seen through the window). */
const SV = 'attribute vec3 tint; attribute float sd; uniform float fogN, fogF, time; uniform vec2 flt; varying vec2 vUv; varying vec3 vT; varying float vS, vF, vFog, vZ;' +
  'void main(){ vUv = uv; vT = tint; vS = sd; vZ = 1. - smoothstep(flt.x, flt.y, sd);' +
  ' float wv = (sin(sd * .9 - time * 2.4 + uv.y * 3.1416) * .07 + sin(sd * .31 + time * 1.7 - uv.y * 1.5708) * .09) * (1. - vZ);' +
  ' vec4 mv = modelViewMatrix * vec4(position + normal * wv, 1.0); vec3 n = normalize(normalMatrix * normal);' +
  ' vF = abs(dot(n, normalize(-mv.xyz))); vFog = smoothstep(fogN, fogF, -mv.z); gl_Position = projectionMatrix * mv; }';
const SHOW = 'float in1 = step(gs, vS) * step(vS, grow), in2 = step(gEnd, vS); if (in1 + in2 < .5) discard;' +
  ' float sh = max(in1 * smoothstep(gs, gs + 2.5, vS) * smoothstep(grow, grow - 4., vS), in2 * smoothstep(gEnd, gEnd + 8., vS)); sh *= smoothstep(' + (S0 + 5).toFixed(1) + ', ' + (S0 + 24).toFixed(1) + ', vS); if (sh < .004) discard;';   /* over his painted stream it is clear: the string rises out of that water */
const SF = 'uniform sampler2D liq; uniform float time, grow, gs, gEnd; uniform vec3 fogC; uniform vec4 uTw; uniform float uSnow; varying vec2 vUv; varying vec3 vT; varying float vS, vF, vFog, vZ;' +
  'float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }' +
  'void main(){ ' + SHOW + ' float rim = pow(1. - vF, 5.);' +
  ' vec2 q = vec2(vUv.x * .17 - time * .3, vUv.y * .25); q.y += sin(q.x * 12.57 + time * 1.3) * .012 + sin(q.x * 31.4 - time * 2.2 + q.y * 6.283) * .005;' +
  ' vec3 Lq = texture2D(liq, q).rgb * .8 + texture2D(liq, vec2(q.x * 1.6 - time * .17, q.y + .37)).rgb * .4; Lq = Lq * Lq * 2.3; float l = dot(Lq, vec3(.3, .55, .15));' +
  ' vec2 cg = vec2(vUv.x * 3. - time * 8.3, vUv.y * 9.), cf = fract(cg) - .5; float r = h21(floor(cg));' +
  ' float fl = step(.86, r) * smoothstep(.3, .0, length(cf)) * (.55 + .45 * sin(time * 7. + r * 50.));' +
  ' float pl = pow(.5 + .5 * sin(vS * .05 - time * 2.6), 14.);' +
  ' vec3 c = Lq * mix(vec3(1.), vT * 1.25, .25) * (1.25 + pl * .45) + vec3(.004, .02, .04) + vT * rim * .6 + mix(vec3(.7, 1., 1.), vec3(1., .8, .45), step(.93, r)) * fl * 1.3;' +
  ' c = mix(c, uTw.rgb * (dot(c, vec3(.3, .55, .15)) * 2.3 + .004), uTw.a * .9);' +   /* 9 Dec 2026: his water's colour drop (jelly-garden.js) is in the ride's water too */
  ' float a = clamp(.16 + smoothstep(.015, .25, l) * .8 + rim * .4 + fl, 0., 1.) * sh;' +
  /* 15 Dec 2026, Christmas week: snow lies on the streams out in the open (never on his own water at Home: vZ): frosted white, with a grain of ice crystals */
  ' if (uSnow > .001) { float sn = uSnow * (1. - vZ), dr = .5 + .5 * sin(vUv.x * 2.1 + sin(vUv.y * 6.283) * 1.3) * sin(vUv.y * 12.566 + vUv.x * .7);' +
  ' c = mix(c, vec3(.62, .8, 1.) * (.2 + l * 1.5 + dr * .16 + rim * .3) + vec3(1.) * fl * .5, sn * .7); a = mix(a, max(a, (.5 + dr * .2) * sh), sn); }' +
  ' a *= 1. - vZ * smoothstep(.26, .6, abs(sin(vUv.y * 1.5708)));' +
  ' gl_FragColor = linearToOutputTexel(vec4(mix(c, fogC, vFog * .6), a * (1. - vFog * .85))); }';   /* far off, the water melts into the sky (no dark cables) */
const HF = 'uniform float grow, gs, gEnd; varying vec3 vT; varying float vS, vF, vFog, vZ; void main(){ ' + SHOW +
  ' float a = pow(vF, 2.4) * .08 * (1. - vFog) * (1. - vZ) * sh; gl_FragColor = linearToOutputTexel(vec4(vT * a, 1.)); }';
/* his home: each point shows what Home's panorama sees in its direction from the eye, with Home's own look (home-stream.js: his water
   flows along the stream, the veins pulse, the lights twinkle); its openings are cut out: windows into the cosmos */
const PVS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/* his water where the panorama has too few pixels for it (10 Dec 2026: the camera flies down his stream now, low over water the
   panorama saw from far): the same ripples in metres on the water, in his water's own colours. Under his whole home lies a pool of
   it (makeHome), so nothing ever opens onto the dark below. */
const POOL = 'vec3 poolC(vec2 xz, float t){ vec2 g = vec2(xz.x * .45, -xz.y * .2 - t * .3); float rip = clamp(texture2D(caus, g).r * texture2D(caus, g * 1.6 + vec2(.31, -t * .15)).r * 2.4, 0., 1.);' +
  ' return vec3(.003, .05, .062) * (.4 + rip * 2.6) + vec3(.25, .85, .9) * pow(rip, 3.) * .3; }';
/* 9 Dec 2026 (Emmanuel: "when I play the game, the water color doesn't even stay ... Whatever watercolor I pick, it has to affect the
   whole world"): the garden's colour drops (jelly-garden.js, home-stream.js tint()) on his home in the ride too, with Home's own
   homeTint (in SET.glsl: the water, the veins, the stones' material). On Home the ride's picture is tinted afterwards instead
   (home-stream.js PAINT_FS), so there the strengths are 0 (homeTints, world3). */
const PFS = SET.glsl + '\nuniform float fade, ex, outK; uniform vec3 hc; varying vec3 vW;\n' + POOL + '\nuniform float keepK;\n' +
  'void main(){ vec3 d = normalize(vW - hc); float dist, wat; vec4 lk = panoLook(d, dist, wat);' +
  ' vec3 gx = dFdx(d), gy = dFdy(d); float xa = dot(gx, gx), xc = dot(gy, gy), xb = dot(gx, gy);' +
  ' float ang = sqrt(max(.5 * (xa + xc - sqrt((xa - xc) * (xa - xc) + 4. * xb * xb)), 1e-12)), st = -log2(ang * mix(489., 1375., bandW(ll(d))));' +   /* screen pixels per pixel of the panorama, along the most stretched way */
  ' float wk = step(.5, wat) * step(d.y, -.01), keep = mix(1. - smoothstep(2., 3.2, st), 1., wk); vec3 col = lk.rgb;' +
  ' keep = max(keep, 1. - smoothstep(2. + keepK, 3.2 + keepK, st));' +   /* through her eyes (keepK > 0) close stones stay, soft */   /* his water is never cut away: stretched, it becomes the pool's own ripples */
  ' if (wk > .5 && st > 1.) col = mix(col, poolC((d * (uEye / -min(d.y, -.01))).xz, uT), smoothstep(1., 2.4, st));' +
  ' if (uTw.a + uTs.a + uTv.a > .001) col = homeTint(col, d, wk, lk.a, dist);' +
  ' float a = lk.a * keep * (1. - outK * smoothstep(52., 66., length(vW - hc))); if (a * fade < .01) discard;' +   /* stretched past about 6 times (low over his water near the arch, in the launch), it melts into the galaxy behind instead of showing its pixels as blocks; Home's own view is never near that */
  ' vec3 eo = cameraPosition - hc, rd = vW - cameraPosition; float rl = length(rd); gl_FragColor = linearToOutputTexel(vec4(panoDrops(col, eo, rd / max(rl, 1e-4), rl, wat) * ex, a * fade)); }';   /* Home's own drops over his water (home-stream.js panoDrops), the same ones in the same places */
/* light drifting in the air of the picture */
const MVS = 'attribute vec3 mc; attribute float sd; uniform float time, px; varying vec3 vC; varying float vA;' +
  'void main(){ vec3 p = position + vec3(sin(time * .37 + sd * 6.) * .3, sin(time * .23 + sd * 9.) * .45, cos(time * .31 + sd * 5.) * .3);' +
  ' vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = px * (.55 + .45 * sd) / -mv.z; vA = .5 + .5 * sin(time * (1. + sd * 1.7) + sd * 40.); vC = mc; gl_Position = projectionMatrix * mv; }';
const MFS = 'uniform sampler2D map; uniform float mk; varying vec3 vC; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = linearToOutputTexel(vec4(vC * a * vA * mk, 1.)); }';
/* bad cells: dark red, a glowing rim, veins, and they breathe and wobble */
const BVS = 'uniform float time, fogN, fogF; varying vec3 vO; varying float vF, vP, vFog;' +
  'void main(){ vec3 ip = instanceMatrix[3].xyz; float ph = fract(sin(dot(ip, vec3(12.9, 78.2, 37.7))) * 4375.5) * 6.283;' +
  ' vec3 p = position * (1. + .07 * sin(time * 3.2 + ph) + .09 * sin(position.x * 4. + time * 2.1 + ph) * sin(position.y * 3.5 - time * 1.6));' +
  ' vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);' +
  ' vF = abs(dot(n, normalize(-mv.xyz))); vO = normal; vP = ph; vFog = smoothstep(fogN, fogF, -mv.z); gl_Position = projectionMatrix * mv; }';
const BFS = 'uniform float time; uniform vec3 fogC; varying vec3 vO; varying float vF, vP, vFog;' +
  'void main(){ float rim = pow(1. - vF, 2.); float v = .5 + .5 * sin(vO.x * 9. + vP) * sin(vO.y * 8. - vP * .7) * sin(vO.z * 10. + time * 1.3);' +
  ' vec3 c = vec3(.3, .02, .1) * (.5 + .7 * v) + vec3(1., .2, .45) * rim * 1.4 + vec3(.85, .25, 1.) * pow(v, 8.) * .9;' +
  ' c *= .8 + .35 * sin(time * 4. + vP);' +
  ' gl_FragColor = linearToOutputTexel(vec4(mix(c, fogC, vFog), 1.)); }';

/* ---------- the scene ---------- */
const BLOOM = .62;
let shS = null;   /* the weights' shield (15 Dec 2026) */
const SHV = new T3.Vector3();
function paintShield(c, w) {
  const m = w / 2, R = w * .45;
  const g = c.createRadialGradient(m, m, R * .3, m, m, R); g.addColorStop(0, 'rgba(140,240,255,0)'); g.addColorStop(.72, 'rgba(140,240,255,.12)'); g.addColorStop(1, 'rgba(170,248,255,.42)');
  c.fillStyle = g; c.beginPath(); c.arc(m, m, R, 0, TAU); c.fill();
  /* a honeycomb of light inside, like armour glass */
  c.save(); c.beginPath(); c.arc(m, m, R * .97, 0, TAU); c.clip(); c.strokeStyle = 'rgba(205,250,255,.26)'; c.lineWidth = 2;
  const r = w * .07, hh = r * Math.sqrt(3);
  for (let i = 0, x = 0; x < w + r; i++, x = i * r * 1.5) for (let y = (i % 2) * hh / 2 - hh; y < w + hh; y += hh) {
    c.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * TAU / 6, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
  }
  c.restore();
  c.strokeStyle = '#effdff'; c.lineWidth = w * .025; c.shadowColor = '#7ef6ff'; c.shadowBlur = w * .07; c.beginPath(); c.arc(m, m, R * .97, 0, TAU); c.stroke();
}
let rvS = null, rvT = null, RV = null; const FRV = {}, ORV = {}, NRV = new T3.Vector3(), CUP = new T3.Vector3(), CRT = new T3.Vector3(), CFW = new T3.Vector3();
let SC, SCJ, CAM, DUM, inner = null, vdots = null, vyou = null, world = null, tubeG = null, homeG = null, jel, pops, popData, fws = null, fwData = [], fogC, glowT, ringT, bt = [], jglow, aimS, warp, SKY = null, MAP = null, VEIL = [];
const mats = {}, U = { time: { value: 0 }, grow: { value: 0 }, gs: { value: 0 }, gEnd: { value: 0 }, flt: { value: new T3.Vector2(16, 50) }, px: { value: 100 }, fogC: { value: new T3.Color() }, fogN: { value: 34 }, fogF: { value: 230 }, uTw: { value: new T3.Vector4(1, 1, 1, 0) }, uTs: { value: new T3.Vector4(1, 1, 1, 0) }, uTv: { value: new T3.Vector4(1, 1, 1, 0) }, uTk: { value: 0 }, uSnow: { value: 0 } };
function makeScene() {
  SC = new T3.Scene(); SC.fog = new T3.Fog(ZONES[0].fog, 34, 230); SCJ = new T3.Scene();
  fogC = ZONES.map(z => new T3.Color(z.fog));
  CAM = new T3.PerspectiveCamera(70, 1, .1, 3000); DUM = new T3.PerspectiveCamera();
  const fogU = { fogC: U.fogC, fogN: U.fogN, fogF: U.fogF };
  const liq = tex('liq'); liq.wrapS = liq.wrapT = T3.RepeatWrapping; liq.anisotropy = Math.min(4, R3.capabilities.getMaxAnisotropy());
  const sU = { time: U.time, grow: U.grow, gs: U.gs, gEnd: U.gEnd, flt: U.flt, uTw: U.uTw, uSnow: U.uSnow };
  mats.spine = new T3.ShaderMaterial({ uniforms: Object.assign({ liq: { value: liq } }, sU, fogU), vertexShader: SV, fragmentShader: SF, transparent: true });
  mats.halo = new T3.ShaderMaterial({ uniforms: Object.assign({ fogN: U.fogN, fogF: U.fogF }, sU), vertexShader: SV, fragmentShader: HF, transparent: true, depthWrite: false, blending: T3.AdditiveBlending });
  mats.bad = new T3.ShaderMaterial({ uniforms: Object.assign({ time: U.time }, fogU), vertexShader: BVS, fragmentShader: BFS });
  mats.cell = new T3.MeshBasicMaterial({ map: tex('cell'), transparent: true, opacity: .38, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  mats.cell.onBeforeCompile = sh => {    /* fades out close to the camera, so flying fast past a cell never whites out the screen */
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCD;').replace('#include <project_vertex>', '#include <project_vertex>\nvCD = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCD;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(6., 26., vCD);');
  };
  mats.crystal = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  mats.nerve = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  mats.ring = new T3.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false });
  mats.ringG = new T3.MeshBasicMaterial({ color: 0xffd89a, transparent: true, opacity: .8, blending: T3.AdditiveBlending, depthWrite: false });
  mats.ringP = new T3.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: .35, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  glowT = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  ringT = canvasTex(64, 64, c => { c.strokeStyle = '#fff'; c.lineWidth = 5; c.shadowColor = '#9ff6ff'; c.shadowBlur = 9; c.beginPath(); c.arc(32, 32, 21, 0, TAU); c.stroke(); });
  const pm = (size, o) => new T3.PointsMaterial(Object.assign({ map: glowT, size: size, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }, o || {}));
  /* the light you catch has the shape of the light you earn: the four-point star */
  const starT = canvasTex(64, 64, (c, w) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(35, 29, 60, 32); c.quadraticCurveTo(35, 35, 32, 60); c.quadraticCurveTo(29, 35, 4, 32); c.quadraticCurveTo(29, 29, 32, 4); c.fill();
  });
  mats.dots = pm(.6); mats.big = pm(2.4); mats.motes = pm(1.9, { map: starT, blending: T3.NormalBlending, alphaTest: .02 }); mats.red = pm(3.2);
  mats.pop = pm(.38, { depthTest: false }); mats.fw = pm(.95, { map: starT, depthTest: false });
  /* gold arrows for speed, drawn once */
  mats.pad = new T3.MeshBasicMaterial({ map: canvasTex(64, 128, c => {
    c.strokeStyle = '#ffd27a'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#ffb347'; c.shadowBlur = 10;
    [26, 62, 98].forEach(y => { c.beginPath(); c.moveTo(10, y + 18); c.lineTo(32, y - 4); c.lineTo(54, y + 18); c.stroke(); });
  }), transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  bt = ['b1', 'b2', 'b3'].map(s => tex(s));
  /* far out: the world's own galaxy, drawn first each frame from the camera's place in it (skyPass), never a painted sky */
  SKY = { rt: new T3.WebGLRenderTarget(2, 2, { depthBuffer: true }), cam: new T3.PerspectiveCamera(70, 1, .5, 2600), k: .75, f: 1 };
  /* the jelly is drawn last, over everything, so its own look is never tinted by the place */
  /* 22 Dec 2026 (the owner: "we want to see the player in our game like super Mario when you play with more ppl"): the friend you race,
     on the same stream where their phone says they are (ride-lobby.js sends it): their companion's picture and their name over it */
  rvS = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 })); rvS.visible = false; rvS.renderOrder = -2; SCJ.add(rvS);
  rvT = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 })); rvT.visible = false; rvT.renderOrder = -1; SCJ.add(rvT);
  jel = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false })); SCJ.add(jel);
  const pg = new T3.BufferGeometry(); popData = Array.from({ length: 320 }, () => ({ l: 0, v: new T3.Vector3() }));
  pg.setAttribute('position', new T3.BufferAttribute(new Float32Array(320 * 3).fill(9999), 3));
  pg.setAttribute('color', new T3.BufferAttribute(new Float32Array(320 * 3), 3));
  pops = new T3.Points(pg, mats.pop); pops.frustumCulled = false; pops.renderOrder = 30; SC.add(pops);
  /* the finish's fireworks: bigger lights that live longer than the bursts and fall a little as they fade */
  const fg = new T3.BufferGeometry(); fwData = Array.from({ length: 720 }, () => ({ l: 0, v: new T3.Vector3(), c: GO0 }));
  fg.setAttribute('position', new T3.BufferAttribute(new Float32Array(720 * 3).fill(9999), 3));
  fg.setAttribute('color', new T3.BufferAttribute(new Float32Array(720 * 3), 3));
  fws = new T3.Points(fg, mats.fw); fws.frustumCulled = false; fws.renderOrder = 31; SC.add(fws);
  /* where a jump will land: a ring on the other string */
  aimS = new T3.Sprite(new T3.SpriteMaterial({ map: ringT, color: 0xaef8ff, transparent: true, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending, fog: false }));
  aimS.visible = false; aimS.renderOrder = 22; SC.add(aimS);
  /* 15 Dec 2026, Treadmill: the shield the weights make, a round of glowing glass in front of her (shieldTick); drawn before her, so she
     is in front of it as the camera follows her */
  shS = new T3.Sprite(new T3.SpriteMaterial({ map: canvasTex(256, 256, paintShield), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending, fog: false }));
  shS.visible = false; shS.renderOrder = 23; SC.add(shS);
  /* inside a world: its glass all round her, faint ahead and bright towards the edges, in the world's own colours (the galaxy draws
     a world's glass only from outside) */
  inner = new T3.Mesh(new T3.SphereGeometry(1, 48, 32), new T3.ShaderMaterial({ uniforms: { cA: { value: new T3.Color() }, cB: { value: new T3.Color() }, o: { value: 0 }, time: U.time },
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 cA, cB; uniform float o, time; varying vec3 vN, vV, vP; void main(){ float rim = pow(1. - abs(dot(vN, vV)), 2.2);' +
      ' float veins = .5 + .5 * sin(vP.x * 7. + time * .4) * sin(vP.y * 6. - time * .3) * sin(vP.z * 6.5 + time * .25);' +
      ' gl_FragColor = vec4(mix(cA, cB, .5 + .5 * vP.y) * (rim * .9 + veins * rim * .35 + .035) * o, 1.); }',
    side: T3.BackSide, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  inner.visible = false; inner.frustumCulled = false; inner.renderOrder = 2; SC.add(inner);
  /* the galaxy view: the streams as a fine line of light through the worlds, and where she is, a warm light */
  vdots = new T3.Points(new T3.BufferGeometry(), new T3.PointsMaterial({ map: glowT, size: 3.5, sizeAttenuation: false, color: 0x8ff2ff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending, fog: false }));
  vdots.visible = false; vdots.frustumCulled = false; vdots.renderOrder = 25; SC.add(vdots);
  vyou = new T3.Sprite(new T3.SpriteMaterial({ map: glowT, color: 0xffe2a0, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending, fog: false }));
  vyou.visible = false; vyou.renderOrder = 27; SC.add(vyou);
  /* speed lines round the lens when you fly fast */
  const wn = 80, wg = new T3.BufferGeometry(), wc = new Float32Array(wn * 6);
  for (let i = 0; i < wn * 6; i += 3) { const g = rnd() < .3; wc[i] = g ? 1 : .6; wc[i + 1] = g ? .85 : 1; wc[i + 2] = g ? .55 : 1; }
  wg.setAttribute('position', new T3.BufferAttribute(new Float32Array(wn * 6), 3)); wg.setAttribute('color', new T3.BufferAttribute(wc, 3));
  warp = new T3.LineSegments(wg, new T3.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
  warp.userData.d = Array.from({ length: wn }, () => ({ a: rnd() * TAU, r: 2.2 + rnd() * 6, z: -rnd() * 64, l: 3 + rnd() * 6 }));
  warp.frustumCulled = false; warp.visible = false; warp.renderOrder = 26; SC.add(warp);
  makeSnow();
  makeHome();
  makeBloom();
}

/* ---------- Home: his home in 3D, the cosmos in its openings, light in the air ---------- */
let picM = null, picS = null, hmotes = null, FARD = null;   /* FARD: Home's depth by direction (panoDepth), kept for her eyes (povTick) */
let DROPS = 1; const HT = { t0: 0, u0: 0 };   /* his water runs on from where Home's was at the tap */
/* how far Home's panorama saw from its eye in a direction (lon, lat in radians, as home-stream.js ll()), in metres: its depth pass,
   the nearest of the points round it, so an edge never tears open; his water lies on its own plane; an opening is far out */
function panoDepth() {
  const read = (im, w, h) => {
    const c = D.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; c.width = c.height = 1; return { d, w, h };
  };
  const B = SET.band, E = SET.eye, FA = read(SET.tex.frontAux.image, 480, 354), RA = read(SET.tex.roundAux.image, 512, 256);
  const at = (m, u, v, wrap) => {   /* u, v as the textures' uv (v up): the nearest code round it, and whether it is his water */
    const X = Math.floor(u * m.w), Y = Math.floor((1 - v) * m.h); let b = 255;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = wrap ? (X + i + m.w) % m.w : clamp(X + i, 0, m.w - 1), yy = clamp(Y + j, 0, m.h - 1);
      b = Math.min(b, m.d[(yy * m.w + xx) * 4 + 2]);
    }
    const o = (clamp(Y, 0, m.h - 1) * m.w + (wrap ? (X + m.w) % m.w : clamp(X, 0, m.w - 1))) * 4;
    return { b, wat: m.d[o] > 127 };
  };
  return (lon, lat, dy) => {
    const inB = lon > B[0] + .02 && lon < B[1] - .02 && lat > B[2] + .02 && lat < B[3] - .02;
    const r = inB ? at(FA, (lon - B[0]) / (B[1] - B[0]), (lat - B[2]) / (B[3] - B[2]), false) : at(RA, lon / TAU + .5, lat / Math.PI + .5, true);
    if (r.wat && dy < -.01) return Math.min(300, E / -dy);
    return r.b >= 255 ? 400 : clamp(.5 * Math.exp(r.b / 255 * 5.7262), .5, 300);
  };
}
function makeHome() {
  homeG = new T3.Group(); SC.add(homeG);
  homeView();
  JBASE.set(sx(9), 0, -9); JHOME.copy(JBASE); JHOME.y += JHH / 2 + .12;   /* she floats over his water, nine metres ahead */
  /* his home: every direction from the eye pushed out to where the panorama saw something there; finest where Home looks */
  const seg = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / n), R = Math.PI / 180;
  const lons = [...seg(-180, -82, 40), ...seg(-82, 82, 220), ...seg(82, 180, 40), 180].map(v => v * R);
  const lats = [...seg(-90, -64, 10), ...seg(-64, 58, 163), ...seg(58, 90, 13), 90].map(v => v * R);
  const far = panoDepth(); FARD = far; const nu = lons.length, nv = lats.length, P = new Float32Array(nu * nv * 3), I = [];
  let k = 0;
  lats.forEach(la => lons.forEach(lo => {
    const c = Math.cos(la), dx = c * Math.sin(lo), dy = Math.sin(la), dz = -c * Math.cos(lo), t = far(lo, la, dy);
    P[k++] = HC.x + dx * t; P[k++] = HC.y + dy * t; P[k++] = HC.z + dz * t;
  }));
  /* 10 Dec: the home stays in the world for the whole ride, so it is also seen from outside. A panorama pushed out to its depth
     has skins stretched between a near thing's edge and what lies behind it (IS): from Home's eye they are what closes the
     picture, from outside they are spikes. They are drawn while the camera is inside the home and melt away as it leaves; the
     things themselves (I) stay, and so his home stands there, seen from wherever she flies. */
  const TD = new Float32Array(nu * nv), IS = [];
  for (let q = 0; q < nu * nv; q++) TD[q] = Math.hypot(P[q * 3] - HC.x, P[q * 3 + 1] - HC.y, P[q * 3 + 2] - HC.z);
  const skin = (a, b, c) => { const mn = Math.min(TD[a], TD[b], TD[c]), mx = Math.max(TD[a], TD[b], TD[c]); return mx > mn * 1.3; };
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + nu; (skin(a, a + 1, b) ? IS : I).push(a, a + 1, b); (skin(a + 1, b + 1, b) ? IS : I).push(a + 1, b + 1, b); }
  const pa = new T3.BufferAttribute(P, 3), g = new T3.BufferGeometry(); g.setAttribute('position', pa); g.setIndex(I);
  const gS = new T3.BufferGeometry(); gS.setAttribute('position', pa); gS.setIndex(IS);
  const ct = tex('caus', true, true), b = SET.band;
  /* Home's own pictures, shared, never freed here: Home keeps them */
  picM = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: { tF: { value: SET.tex.front }, tFA: { value: SET.tex.frontAux }, tR: { value: SET.tex.round }, tRA: { value: SET.tex.roundAux },
    caus: { value: ct }, uT: { value: 0 }, uEye: { value: SET.eye }, uFlow: { value: 1 }, uDrop: { value: 0 }, uBand: { value: new T3.Vector4(b[0], b[1], b[2], b[3]) }, fade: { value: 1 }, outK: { value: 0 }, keepK: { value: 0 }, ex: { value: SET.exp || 1 }, hc: { value: HC }, uTw: U.uTw, uTs: U.uTs, uTv: U.uTv, uTk: U.uTk, uTo: { value: new T3.Vector4(1, 1, 1, 0) }, uTc: { value: new T3.Vector4(0, 0, 0, 0) } },
    vertexShader: PVS, fragmentShader: PFS, transparent: true, side: T3.DoubleSide }));
  picM.renderOrder = 1; picM.frustumCulled = false; homeG.add(picM);
  const sm = picM.material.clone(); Object.keys(picM.material.uniforms).forEach(k => { if (k !== 'fade') sm.uniforms[k] = picM.material.uniforms[k]; });
  picS = new T3.Mesh(gS, sm); picS.renderOrder = 1; picS.frustumCulled = false; homeG.add(picS);
  /* the pool under his home: his water's own ripples wherever the panorama has none to show (behind a stone, or stretched away) */
  const pool = new T3.Mesh(new T3.CircleGeometry(46, 48), new T3.ShaderMaterial({ uniforms: { caus: { value: ct }, uT: picM.material.uniforms.uT, ex: picM.material.uniforms.ex, uTw: U.uTw }, vertexShader: PVS,
    fragmentShader: 'uniform sampler2D caus; uniform float uT, ex; uniform vec4 uTw; varying vec3 vW;\n' + POOL + 'void main(){ float a = 1. - smoothstep(.6, 1., length(vW.xz - vec2(0., -12.)) / 46.); if (a < .01) discard; vec3 c = poolC(vW.xz, uT); c = mix(c, uTw.rgb * (dot(c, vec3(.3, .55, .15)) * 2.3 + .004), uTw.a); gl_FragColor = linearToOutputTexel(vec4(c * ex, a)); }', transparent: true }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, -.06, -12); pool.renderOrder = 0; pool.frustumCulled = false; homeG.add(pool);
  /* light hanging in the air over his stream, between you and the arch */
  const mp = [], mc = [], ms = [];
  for (let i = 0; i < 150; i++) {
    const z = 4 + Math.pow(rnd(), .8) * 29, w = 1.5 + z * .09;
    mp.push(sx(z) + (rnd() * 2 - 1) * w, .3 + rnd() * (1.6 + z * .3), -z);
    const c = rnd() < .28 ? [1, .8, .42] : rnd() < .5 ? [.45, 1, 1] : [.6, .85, 1]; mc.push(c[0], c[1], c[2]); ms.push(rnd());
  }
  const mg = new T3.BufferGeometry(); mg.setAttribute('position', new T3.Float32BufferAttribute(mp, 3)); mg.setAttribute('mc', new T3.Float32BufferAttribute(mc, 3)); mg.setAttribute('sd', new T3.Float32BufferAttribute(ms, 1));
  hmotes = new T3.Points(mg, new T3.ShaderMaterial({ uniforms: { map: { value: glowT }, time: U.time, px: U.px, mk: { value: 1 } }, vertexShader: MVS, fragmentShader: MFS, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  hmotes.renderOrder = 5; hmotes.frustumCulled = false; homeG.add(hmotes);
  /* the jelly lights the water under it */
  jglow = new T3.Mesh(new T3.PlaneGeometry(3.4, 3.4), new T3.MeshBasicMaterial({ map: glowT, color: 0x6ff3ff, transparent: true, opacity: .4, blending: T3.AdditiveBlending, depthWrite: false, fog: false }));
  jglow.rotation.x = -Math.PI / 2; jglow.position.set(JBASE.x, .04, JBASE.z); jglow.renderOrder = 4; homeG.add(jglow);
}
/* ---------- glow, the place's colour and the portal's flash, in one small pass ---------- */
let BL = null;
/* 9 Dec 2026 (Emmanuel: "when you play the game ... everything that you did in your home wasn't really affected"): what you put in
   his home stays in the ride's home too: your plants (jelly-garden.js) and your letter stones (stone-letters.js) stand where they
   stand at Home, in the same pictures. list: [{ x, z (metres on the ground, Home's own: from the eye's foot, -z ahead), h (metres
   tall), w (wide / tall), base (0..1 where the ground is in the picture), cv (a canvas) }]. Seen only while the ride is out (world3). */
let propG = null, propT = [];
function setProps(list) {
  if (!homeG) return 0;
  if (!propG) { propG = new T3.Group(); propG.name = 'lr-home-props'; homeG.add(propG); }
  while (propG.children.length) { const o = propG.children.pop(); try { o.material.dispose(); } catch (e) { } }
  propT.forEach(t => { try { t.dispose(); } catch (e) { } }); propT = [];
  const made = new Map();
  (Array.isArray(list) ? list : []).slice(0, 40).forEach(it => {
    if (!it || !it.cv || !isFinite(it.x) || !isFinite(it.z) || !(it.h > 0)) return;
    let t = made.get(it.cv); if (!t) { t = new T3.CanvasTexture(it.cv); t.colorSpace = T3.SRGBColorSpace; made.set(it.cv, t); propT.push(t); }
    const sp = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
    /* 13 Dec 2026: y = how high its foot is (stone-letters.js stands a stone on the rock the picture shows in front of its ground point) */
    sp.center.set(0.5, it.base > 0 ? it.base : 0.1); sp.scale.set(it.h * (it.w || 1), it.h, 1); sp.position.set(+it.x, isFinite(it.y) ? +it.y : 0, +it.z); sp.renderOrder = 2; sp.frustumCulled = false;
    propG.add(sp);
  });
  return propG.children.length;
}
function makeBloom() {
  const half = R3.capabilities.isWebGL2 && (R3.extensions.has('EXT_color_buffer_float') || R3.extensions.has('EXT_color_buffer_half_float'));
  const rt = (depth, hf) => new T3.WebGLRenderTarget(2, 2, { type: hf ? T3.HalfFloatType : T3.UnsignedByteType, depthBuffer: depth });
  BL = { main: rt(true, half), a: rt(false, false), b: rt(false, false), cam: new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T3.Scene(), k: BLOOM, vg: .55, w: 2, h: 2, d1: new T3.Vector2(), d2: new T3.Vector2() };
  BL.quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)); BL.quad.frustumCulled = false; BL.sc.add(BL.quad);
  const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', o = { depthTest: false, depthWrite: false };
  BL.bright = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.4, 0.95, l), 1.0); }' }, o));
  BL.blur = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, d: { value: null } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' }, o));
  /* the galaxy comes in the colours the screen shows (body-world-3d-scene.js skyDraw): back to linear light, under the ride */
  /* the galaxy, decoded into the ride's linear light; k: how far it has come up out of its deep dark (Home's own #050f2a, as
     Home's picture shows until the galaxy is ready: 10 Dec, so it never appears at a blink when this world takes Home over) */
  BL.dec = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, k: { value: 1 }, bg: { value: new T3.Vector3(.0015, .0048, .0232) } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; uniform float k; uniform vec3 bg; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; gl_FragColor = vec4(mix(bg, mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), k), 1.0); }' }, o));
  BL.comp = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, g: { value: null }, k: { value: 0 }, fl: { value: 0 }, vg: { value: .55 }, enc: { value: 0 }, tm: { value: new T3.Matrix3() } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t, g; uniform float k, fl, vg, enc; uniform mat3 tm; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(g, vUv).rgb * k; vec2 q = vUv - 0.5; c *= 1.0 - vg * dot(q, q); c = mix(max(tm * c, 0.0), vec3(0.85, 1.0, 1.0), fl); gl_FragColor = linearToOutputTexel(vec4(c, 1.0));' +
      /* into Home's buffer (enc): the screen's own colours, written here, as a buffer is never encoded by three */
      ' if (enc > .5) { vec3 s = clamp(c, 0.0, 1.0); gl_FragColor = vec4(mix(s * 12.92, 1.055 * pow(s, vec3(1.0 / 2.4)) - .055, step(.0031308, s)), 1.0); } }' }, o));
}
function bloomSize() {
  const v = R3.getDrawingBufferSize(new T3.Vector2()); BL.w = Math.max(2, v.x >> 2); BL.h = Math.max(2, v.y >> 2);
  BL.main.setSize(v.x, v.y); BL.a.setSize(BL.w, BL.h); BL.b.setSize(BL.w, BL.h);
  SKY.rt.setSize(Math.max(2, Math.round(v.x * SKY.k)), Math.max(2, Math.round(v.y * SKY.k)));
  U.px.value = .16 * v.y / (2 * Math.tan(homeFov() * Math.PI / 360));
}
function pass(m, target) { BL.quad.material = m; R3.setRenderTarget(target); R3.render(BL.sc, BL.cam); }
/* ---------- one galaxy (6 Dec 2026, Emmanuel: "I want it to be one galaxy ... if we look far, it's still the picture background, not
   the actual background"): the ride runs through the world's own galaxy. Home's window looks into it from just outside our bubble
   (home-stream.js skyPose); the ride starts at that same place and its course is laid into the galaxy from there, one ride metre a
   fifth of the galaxy's (scaled a little per course so the strings keep clear of the worlds). Every frame the galaxy is drawn from
   the camera's place in it, then the ride on top: the worlds drift past with their own depth as she rides. ---------- */
function skyMap() {
  MAP = null;
  const A = W.LowiWorld3D, HS = W.LowiHomeStream, p = HS && HS.skyPose ? HS.skyPose() : null;
  if (!p || !A || typeof A.sky !== 'function') return;
  const ws = A.skyWorlds ? A.skyWorlds() : [], q = new T3.Quaternion().setFromAxisAngle(UPV, p.psi), o = V3(p.o[0], p.o[1], p.o[2]);
  let best = null;
  for (let sc = .14; sc < .33; sc += .02) {
    let worst = 60;
    for (let i = 0; i < C.n && worst > -40; i += 5) {
      tmp.copy(C.pos[i]).sub(HC).multiplyScalar(sc).applyQuaternion(q).add(o);
      for (let j = i * DS < 400 ? 1 : 0; j < ws.length; j++) { const w = ws[j], d = Math.hypot(tmp.x - w.x, tmp.y - w.y, tmp.z - w.z) - w.r; if (d < worst) worst = d; }
      worst = Math.min(worst, 900 - tmp.length());
    }
    const score = worst - Math.abs(sc - .2) * 40;   /* clear of the worlds (60 is clear enough), then as near the usual scale as can be */
    if (!best || score > best.score) best = { score, sc };
  }
  MAP = { o, q, s: best.sc };
}
function skyPass() {
  const A = W.LowiWorld3D;
  if (!MAP || !A || typeof A.sky !== 'function') return false;
  const c = SKY.cam;
  c.position.copy(CAM.position).sub(HC).multiplyScalar(MAP.s).applyQuaternion(MAP.q).add(MAP.o);
  c.quaternion.copy(MAP.q).multiply(CAM.quaternion);
  if (c.fov !== CAM.fov || c.aspect !== CAM.aspect) { c.fov = CAM.fov; c.aspect = CAM.aspect; c.updateProjectionMatrix(); }
  return A.sky(c, SKY.rt, performance.now() / 1000);
}
/* the galaxy's worlds where the ride sees them: centre and radius in ride metres (ride = HC + q⁻¹·(galaxy − o) / s); our own bubble
   (0) is left out. The worlds never move, so this is worked out once per course. */
let WLD = [];
function worldsInRide() {
  WLD = []; const A = W.LowiWorld3D;
  if (!MAP || !A || typeof A.skyWorlds !== 'function') return;
  const qi = MAP.q.clone().invert();
  A.skyWorlds().forEach((w, i) => { if (i) WLD.push({ i, c: V3(w.x, w.y, w.z).sub(MAP.o).applyQuaternion(qi).divideScalar(MAP.s).add(HC), r: w.r / MAP.s, col: new T3.Color(w.col || '#7fe6ff'), col2: new T3.Color(w.col2 || w.col || '#a8dcff') }); });
}
/* ---------- Christmas week in the ride (15 Dec 2026, the owner: "The game is gonna be on the snow. It's gonna be snowing, and
   sometimes when you're driving around the galaxy, just playing the game, you can enter like a bubble that is just white, and when
   you're in there, it's like a mountain, almost like entering a planet ... a jelly mountain, planet, full of gifts, that you can
   collect, which you can use to decorate your cave").
   - Snow: one cloud of flakes that stays round the camera (wrapped in its shader: no work per frame, one draw call), the streams
     frosted (uSnow in their shader), the haze a little paler. At Home too, gently, as Home is this world's picture (paintHome).
   - The white bubble: one more world beside the stream (in WLD, so a tap pulls her in and she flies free inside, like every
     planet). Whether a ride has one: cave-gifts.js bubbleFor (the first ride of a day always, then about every other ride).
     Inside: a jelly mountain under snow on a snowfield, little snow trees, and wrapped gifts. Flying into a gift opens it and the
     thing inside is in your bag at once (cave-gifts.js open: kept even if the ride is left). No XP, no light, no score.
   - Out: a tap on a stream, the arrow, flying out, or the X / Back / Escape: one step, back onto the nearest stream (stepBack).
   Nothing of this is made outside Christmas week (xmasDay asks LowiFestive each time a stream is made). ---------- */
const XM = { on: false, fl: null, w: null, g: null, gifts: [], s: 0, tex: null, R: 60 };
const ICE = new T3.Color(0x7f9cc4);
function xmasDay() {
  let x = false; try { x = !!(W.LowiFestive && W.LowiFestive.isChristmasWeek()); } catch (e) { x = false; }
  XM.on = x; U.uSnow.value = x ? 1 : 0; if (XM.fl) XM.fl.visible = x;
  fogC = ZONES.map(z => { const c = new T3.Color(z.fog); return x ? c.lerp(ICE, .22) : c; });
}
function makeSnow() {
  const n = 360, g = new T3.BufferGeometry(), p = new Float32Array(n * 3), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); sd[i] = Math.random(); }
  g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('sd', new T3.BufferAttribute(sd, 1));
  XM.fl = new T3.Points(g, new T3.ShaderMaterial({ uniforms: { time: U.time, px: U.px, box: { value: 30 }, k: { value: 1 }, fall: { value: 1 } },
    vertexShader: 'attribute float sd; uniform float time, px, box, fall; varying float vA;' +
      'void main(){ vec3 p = position * box; p.y -= time * (1.1 + sd * 1.5) * fall; p.x += sin(time * .5 + sd * 40.) * .7; p.z += cos(time * .4 + sd * 31.) * .7;' +
      ' p = mod(p - cameraPosition + box * .5, box) - box * .5 + cameraPosition; vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z;' +
      ' gl_PointSize = clamp(px * (.6 + 1.1 * sd) / max(d, .5), 2., 11.);' +
      ' vA = smoothstep(box * .5, box * .32, length(p - cameraPosition)) * smoothstep(.6, 2.5, d) * (.5 + .5 * sd); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float k; varying float vA; void main(){ float a = smoothstep(.5, .12, length(gl_PointCoord - .5)) * vA * k; gl_FragColor = linearToOutputTexel(vec4(vec3(.9, .96, 1.) * a, 1.)); }',
    transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  XM.fl.frustumCulled = false; XM.fl.renderOrder = 28; XM.fl.visible = false; SC.add(XM.fl);
}
/* the mountain: how wide it is at height y (in the bubble's own measure, its middle at 0) */
const XMT = { y0: -.42, y1: .5, rb: .6 };
function mountR(y) { const t = clamp((y - XMT.y0 * XM.R) / ((XMT.y1 - XMT.y0) * XM.R), 0, 1); return XMT.rb * XM.R * Math.pow(1 - t, 1.15) * (1 + .1 * Math.sin(t * 9)); }
const JVS = 'varying vec3 vN, vP, vV; void main(){ vec4 lp = vec4(position, 1.); vec3 ln = normal;\n#ifdef USE_INSTANCING\n lp = instanceMatrix * lp; ln = mat3(instanceMatrix) * ln;\n#endif\n' +
  ' vP = position; vec4 w = modelMatrix * lp; vN = normalize(mat3(modelMatrix) * ln); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }';
/* jelly under snow: see-through teal low down, white where the snow lies (higher up, and on whatever faces up), a soft rim of light */
const JFS = 'uniform float h0, h1, line; uniform vec3 cA, cB; varying vec3 vN, vP, vV; void main(){ float t = clamp((vP.y - h0) / (h1 - h0), 0., 1.);' +
  ' float n = sin(vP.x * .35 + vP.z * .27) * .5 + sin(vP.z * .5 - vP.x * .21 + 2.) * .5;' +
  ' float snow = smoothstep(line - .08, line + .08, t + n * .09 + max(vN.y, 0.) * .22);' +
  ' float l = clamp(.5 + .5 * dot(vN, normalize(vec3(.45, .75, .35))), 0., 1.), rim = pow(1. - abs(dot(vN, vV)), 2.5);' +
  ' float veins = .5 + .5 * sin(vP.y * .55 + n * 2.6) * sin(atan(vP.z, vP.x) * 9. + vP.y * .2);' +   /* the jelly: soft bands of light under its skin */
  ' float sp = step(.985, fract(sin(dot(floor(vP.xz * 1.7) + floor(vP.y * 1.7), vec2(12.9898, 78.233))) * 43758.5453));' +   /* the snow: a glitter of crystals */
  ' vec3 c = mix(mix(cA, cB, t) * (.5 + .45 * l + veins * .3), mix(vec3(.2, .3, .5), vec3(.56, .64, .76), l) + sp * .3, snow) + vec3(.3, .55, .7) * rim * .35;' +
  ' gl_FragColor = linearToOutputTexel(vec4(c, mix(.84, 1., snow))); }';
function jellyMat(h0, h1, line, a, b) { return new T3.ShaderMaterial({ uniforms: { h0: { value: h0 }, h1: { value: h1 }, line: { value: line }, cA: { value: new T3.Color(a) }, cB: { value: new T3.Color(b) } }, vertexShader: JVS, fragmentShader: JFS, transparent: true }); }
function xmasBubble() {
  const CG = W.LowiCaveGifts; if (!XM.on || !CG || !CG.bubbleFor) return;
  let b = null; try { b = CG.bubbleFor(seed0); } catch (e) { b = null; } if (!b) return;
  const R = XM.R, c = V3(); let ok = false, sB = 0;
  /* beside the stream, clear of every string: a few places are tried, the first one free is it (none free: no bubble this ride) */
  for (let k = 0; k < 10 && !ok; k++) {
    sB = lerp(C.sp + 260, C.finish - 260, clamp(b.f + k * .043, .08, .92)); const f = frameAt(sB, F4); nAt(f, b.a + k * 1.9, tmpN); c.copy(f.p).addScaledVector(tmpN, R + 24);
    ok = c.distanceTo(HC) > PIC.za + R + 80 && !WLD.some(w => w.c.distanceTo(c) < w.r + R + 20);
    for (let j = 0; ok && j < STRP.length; j++) { const P = STRP[j].p; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - c.x, dy = P[i + 1] - c.y, dz = P[i + 2] - c.z; if (dx * dx + dy * dy + dz * dz < (R + 9) * (R + 9)) { ok = false; break; } } }
  }
  if (!ok) return;
  const g = XM.g = new T3.Group(); g.position.copy(c); world.add(g);
  /* its glass from outside: white, brighter towards the edge, the mountain a shadow inside */
  const shell = new T3.Mesh(new T3.SphereGeometry(R, 40, 28), new T3.ShaderMaterial({
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float time; varying vec3 vN, vV, vP; void main(){ float rim = pow(1. - abs(dot(vN, vV)), 1.5), sw = .5 + .5 * sin(vP.x * .09 + time * .3) * sin(vP.y * .11 - time * .2);' +
      ' gl_FragColor = linearToOutputTexel(vec4(vec3(.62, .7, .8) * (.45 + .4 * rim + .1 * sw), .3 + .55 * rim)); }',
    uniforms: { time: U.time }, transparent: true, depthWrite: false }));
  shell.renderOrder = 9; g.add(shell);
  const y0 = XMT.y0 * R, y1 = XMT.y1 * R, pts = [];
  for (let i = 0; i <= 26; i++) { const y = lerp(y0, y1, i / 26); pts.push(new T3.Vector2(Math.max(.01, mountR(y)), y)); }
  const mg = new T3.LatheGeometry(pts, 44), pa = mg.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), a = Math.atan2(z, x), t = (y - y0) / (y1 - y0), k = 1 + .09 * Math.sin(a * 3 + t * 5) + .05 * Math.sin(a * 7 - t * 4); pa.setXYZ(i, x * k, y, z * k); }
  mg.computeVertexNormals();
  const mount = new T3.Mesh(mg, jellyMat(y0, y1, .6, 0x0f5f8a, 0x6fd8ee)); mount.renderOrder = 5; g.add(mount);
  const field = new T3.Mesh(new T3.CircleGeometry(R * .9, 40), new T3.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = linearToOutputTexel(vec4(vec3(.44, .52, .64) * (.86 + .14 * sin(vUv.x * 40.) * sin(vUv.y * 34.)), smoothstep(1., .72, d) * .96)); }',
    transparent: true, depthWrite: false, side: T3.DoubleSide }));
  field.rotation.x = -Math.PI / 2; field.position.y = y0 + .2; field.renderOrder = 4; g.add(field);
  /* little snow trees on the snowfield, one shape drawn many times */
  const tn = 11, th = R * .2, trees = new T3.InstancedMesh(new T3.ConeGeometry(th * .34, th, 9), jellyMat(-th / 2, th / 2, .62, 0x0b6a4c, 0x56d9a4), tn);
  for (let i = 0; i < tn; i++) { const a = i * 2.39996 + .4, rr = R * (.62 + (i % 3) * .08), sc = .7 + (i % 4) * .18; M4.compose(PV.set(Math.cos(a) * rr, y0 + th * sc / 2, Math.sin(a) * rr), QR.identity(), SV3.set(sc, sc, sc)); trees.setMatrixAt(i, M4); }
  trees.renderOrder = 5; trees.frustumCulled = false; g.add(trees);
  /* the gifts: six round the slopes, one on the summit, two on the snowfield */
  if (!XM.tex) XM.tex = [0, 1, 2].map(v => { const t = new T3.CanvasTexture(CG.canvasFor('gift', v)); t.colorSpace = T3.SRGBColorSpace; TEX.push(t); return t; });
  const n = Math.max(1, (CG.X && CG.X.PLANET) || 9);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, p = V3();
    if (i === n - 3) p.set(0, y1 + 4.5, 0);
    else if (i >= n - 2) p.set(Math.cos(a) * R * .52, y0 + 4, Math.sin(a) * R * .52);
    else { const y = lerp(y0, y1, .14 + i * .125), rr = mountR(y) + 5; p.set(Math.cos(a) * rr, y + 2, Math.sin(a) * rr); }
    const sp = new T3.Sprite(new T3.SpriteMaterial({ map: XM.tex[i % 3], transparent: true, depthWrite: false, fog: false }));
    sp.center.set(.5, .3); sp.scale.set(8.5, 8.5, 1); sp.position.copy(p); sp.renderOrder = 8; g.add(sp);
    XM.gifts.push({ i, sp, y: p.y, p: p.clone().add(c), got: false });
  }
  XM.s = sB; XM.w = { i: 99, xmas: true, c: c.clone(), r: R, col: new T3.Color(0x8fa3bd), col2: new T3.Color(0x6f8fb8) }; WLD.push(XM.w);
  veilList();   /* its gifts come up with the rest of the world */
}
/* the white bubble is on the screen, big enough to aim a finger at: the moment to say it can be tapped */
function bubbleInView() {
  CAM.updateMatrixWorld(); const w = XM.w, q = project(w.c);
  return q.d > w.r * 1.2 && q.x > 24 && q.x < vw - 24 && q.y > 96 && q.y < vh - 150 && w.r * q.px > 34;
}
/* inside the white bubble (flyTick): the mountain is solid enough to fly round, and a gift she flies into opens */
function xmasTick(dt) {
  const w = XM.w, c = w.c, lx = G.fp.x - c.x, ly = G.fp.y - c.y, lz = G.fp.z - c.z, rr = Math.hypot(lx, lz), rm = mountR(ly) + 2.2, y0 = XMT.y0 * XM.R;
  if (ly > y0 && ly < XMT.y1 * XM.R + 2 && rr < rm) { const k = rr > .01 ? rm / rr : 0; G.fp.x = c.x + (k ? lx * k : rm); G.fp.z = c.z + lz * k; }
  else if (ly <= y0 + 2.4 && ly > y0 - 6 && rr < XM.R * .86) G.fp.y = c.y + y0 + 2.4;   /* she skims over the snowfield */
  for (const gf of XM.gifts) {
    if (gf.got) continue;
    gf.sp.position.y = gf.y + Math.sin(G.t * 2 + gf.i) * .5;
    if (G.auto || G.fp.distanceToSquared(gf.p) > 49) continue;
    let kind = ''; try { kind = W.LowiCaveGifts.open(seed0, gf.i) || ''; } catch (e) { kind = ''; }
    if (!kind) continue;
    gf.got = true; gf.sp.visible = false; G.xg = (G.xg | 0) + 1; pop(gf.p, 44, GO); shake = Math.max(shake, .16); SND('catch', 'g', 12); giftHud();
    if (!XM.gifts.some(x => !x.got)) { hintsDrop(); hint(TX.xall, 3.4); }
  }
}
function giftHud() {
  if (!el.gift) return;
  const inB = !!(G && XM.w && !G.leaving && ((G.mode === 'fly' && G.inW === XM.w) || (G.mode === 'pull' && G.pl && G.pl.w === XM.w && G.pl.in)));
  if (el.gift.hidden === inB) el.gift.hidden = !inB;
  if (!inB) return;
  const got = XM.gifts.filter(x => x.got).length, txt = got + '/' + XM.gifts.length;
  if (el.giftN.textContent !== txt) { el.giftN.textContent = txt; el.gift.setAttribute('aria-label', TX.xgifts(got)); }
}
/* one step back out of the white bubble: onto the nearest stream (the X, Back, Escape) */
function stepBack() {
  if (!G || G.leaving || !XM.w) return false;
  const fly = G.mode === 'fly' && G.inW === XM.w, pull = G.mode === 'pull' && G.pl && G.pl.w === XM.w;
  if (!fly && !pull) return false;
  const n = nearStream(fly ? G.fp : jel.position, NS); if (!n) return false;
  toStream(n); giftHud(); return true;
}
/* every string's middle every 3 m, worked out once per course, for a tap on a stream and for the nearest stream in flight; only past
   his window (a stream to land on is out in the cosmos, never on his painted water) and before the finish */
let STRP = [];
function stringPts() {
  STRP = STR.map((g, j) => {
    const a = j ? g.a : 0, b = j ? g.b : C.n - 1, n = Math.floor((b - a) / 2) + 1, p = new Float32Array(n * 3);
    let i0 = n, i1 = 0;
    for (let i = 0; i < n; i++) {
      const s = (a + i * 2) * DS; cenAt(j, s, tmp); p[i * 3] = tmp.x; p[i * 3 + 1] = tmp.y; p[i * 3 + 2] = tmp.z;
      if (s >= C.sp + 40 && s <= C.finish - 6) { i0 = Math.min(i0, i); i1 = i + 1; }
    }
    return { a, p, i0, i1 };
  });
}

/* the streams for the galaxy view: every other point of every string's middle */
function viewDots() {
  const a = [];
  STRP.forEach(g => { for (let i = g.i0; i < g.i1; i += 2) a.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); });
  vdots.geometry.dispose(); vdots.geometry = new T3.BufferGeometry(); vdots.geometry.setAttribute('position', new T3.Float32BufferAttribute(a, 3));
}

/* ---------- one galaxy, part two (6 Dec 2026, Emmanuel: "you can click on the planet, and now all of a sudden the companion is being
   pulled over to that world ... they can still fly out of that world, you know, normally ... We still see the strings somewhere down
   below ... the moment you get closer to it, or when you click on it, it pulls you back and now you're riding again", and "when you
   click on the water stream ... you basically jump to the other water stream"). A tap does what is under the finger: a planet pulls
   her into that world, a stream takes her (a jump to one beside her, a flight to one further off), anything else is the jump it
   always was. Inside a world she flies free: drag to steer, hold her to fly fast; a ring shows the nearest stream, and close to one,
   or with a tap on one, the stream takes her and she rides on. ---------- */
const NS = {};
/* the nearest stream to p: which string, where along it, how far, and its middle */
function nearStream(p, out) {
  let bd = Infinity, bj = -1, bi = 0;
  for (let j = 0; j < STRP.length; j++) {
    const g = STRP[j], P = g.p;
    for (let i = g.i0; i < g.i1; i++) { const dx = P[i * 3] - p.x, dy = P[i * 3 + 1] - p.y, dz = P[i * 3 + 2] - p.z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; bj = j; bi = i; } }
  }
  if (bj < 0) return null;
  const P = STRP[bj].p;
  out.k = bj; out.s = (STRP[bj].a + bi * 2) * DS; out.d = Math.sqrt(bd); out.x = P[bi * 3]; out.y = P[bi * 3 + 1]; out.z = P[bi * 3 + 2];
  return out;
}
/* the stream under a finger: the nearest water within a finger of it, where it shows */
function streamAt(x, y) {
  CAM.updateMatrixWorld(); const k = vh / (2 * Math.tan(CAM.fov * Math.PI / 360)), far = SC.fog.far * .8; let best = null;
  for (let j = 0; j < STRP.length; j++) {
    const g = STRP[j], P = g.p;
    for (let i = g.i0; i < g.i1; i++) {
      P1.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(CAM.matrixWorldInverse); const d = -P1.z;
      if (d < 4 || d > far) continue;
      P1.applyMatrix4(CAM.projectionMatrix);
      const e = Math.hypot(x - (P1.x + 1) / 2 * vw, y - (1 - P1.y) / 2 * vh) / (RS * k / d + 18);
      if (e < 1 && (!best || e < best.e)) best = { k: j, s: (g.a + i * 2) * DS, e, d };
    }
  }
  return best;
}
/* the world under a finger: the nearest whose disc on the screen holds it (never the one she is in) */
function worldAt(x, y) {
  CAM.updateMatrixWorld(); let best = null;
  WLD.forEach(w => {
    const dist = CAM.position.distanceTo(w.c); if (dist < w.r * 1.1) return;
    const q = project(w.c); if (q.d <= 0) return;
    const rp = w.r * q.px / Math.sqrt(Math.max(.05, 1 - (w.r / dist) * (w.r / dist)));
    if (rp < 12 || Math.hypot(x - q.x, y - q.y) > rp + 10) return;
    if (!best || dist < best.dist) best = { w, dist };
  });
  return best ? best.w : null;
}
/* a world in good view (on the screen, big enough to aim at): the moment to say planets can be tapped */
function planetInView() {
  CAM.updateMatrixWorld();
  return WLD.some(w => { if (CAM.position.distanceTo(w.c) < w.r * 1.1) return false; const q = project(w.c); return q.d > 0 && q.x > 0 && q.x < vw && q.y > 0 && q.y < vh && w.r * q.px > 36; });
}
/* a bad cell just ahead on her line: then a tap is always the jump over it, whatever is behind it on the screen */
function dangerNear() {
  for (let i = G.ip; i < IT.length && IT[i].s < G.s + G.v * 1.1 + 8; i++) { const it = IT[i]; if (it.t === 'x' && !it.got && it.k === G.k && it.s > G.s - 1 && Math.abs(wrapA(it.th - G.th)) < .6) return true; }
  return false;
}
/* string j runs beside her right now, near enough for a jump across */
function reach(j) {
  if (j) { if (!offAt(j, G.s + 40, O3) || !offAt(j, G.s, O2) || O2.r < RS * .8) return false; } else { O2.x = O2.y = 0; }
  offC(G.k, G.s, O1); const dist = Math.hypot(O2.x - O1.x, O2.y - O1.y);
  return dist >= RS * 3.2 && dist <= 26;
}
function tapAt(x, y) {
  if (!G || G.leaving) return;
  if (G.mode === 'view') { leaveView(); return; }
  if (G.mode === 'pov') return;   /* through her eyes a tap does nothing: the stick and the swipes steer */
  if (G.mode === 'fly') { const w = worldAt(x, y); if (w) { pullIn(w); return; } const t = streamAt(x, y); if (t) toStream(t); return; }
  if (G.mode !== 'ride') return;
  if (!G.portal || G.s < C.sp + 30 || G.air || dangerNear()) { jump(); return; }   /* still in his picture, mid-jump, or a cell ahead */
  /* Christmas week: a finger on the white bubble means the bubble, also where a far part of the streams crosses it on the screen (her own stream just ahead, and one beside her to jump to, still win) */
  if (XM.w && worldAt(x, y) === XM.w) { const near = streamAt(x, y); if (!(near && Math.abs(near.s - G.s) < 120)) { pullIn(XM.w); return; } }
  const t = streamAt(x, y);
  if (t) {
    if (t.k === G.k && t.s > G.s - 20 && t.s < G.s + 120) { jump(); return; }   /* her own stream just ahead */
    if (t.k !== G.k && Math.abs(t.s - G.s) < 90 && reach(t.k)) { startJump(t.k); G.jumps++; SND('jump'); return; }
    toStream(t); return;
  }
  const w = worldAt(x, y); if (w) { pullIn(w); return; }
  jump();
}
const flyDir = out => { const c = Math.cos(G.pitch); return out.set(Math.sin(G.yaw) * c, Math.sin(G.pitch), -Math.cos(G.yaw) * c); };
/* the pull: along a soft curve from where she is to where she goes, the camera carried along behind her */
function startPull(o) {
  if (G.air && !G.air.hop) { G.k = G.air.j; G.th = wrapA(G.air.th1); }
  const p0 = jel.position.clone(), d0 = G.mode === 'fly' ? flyDir(V3()) : frameAt(G.s, F).d.clone(), L = Math.max(1, p0.distanceTo(o.end));
  o.P = [p0, p0.clone().addScaledVector(d0, L * .35), o.end.clone().addScaledVector(o.d1, -L * .35), o.end];
  o.T = clamp(.5 + L / 300, .7, 4.2); o.t = 0; o.tr = 0; o.last = p0.clone(); o.u0 = V3(0, 1, 0).applyQuaternion(CAM.quaternion);
  hintsDrop(); G.pl = o; G.mode = 'pull'; G.air = null; G.boostOn = false; G.jp0 = null; aimS.visible = false;
  pop(p0, 18, CY, tmpN.copy(d0).multiplyScalar(G.v * .5));
}
function pullIn(w) {
  tmp.subVectors(jel.position, w.c); if (tmp.lengthSq() < 1e-6) tmp.set(0, 0, 1); tmp.normalize();
  const o = { w, end: w.c.clone().addScaledVector(tmp, w.r * .45), d1: tmp.clone().negate(), u1: UPV.clone() };
  if (w.xmas) o.end.copy(w.c).addScaledVector(tmp, w.r * .78);   /* the white bubble: she arrives at its edge, the mountain before her */
  startPull(o);
  G.hints.planet = 1; SND('pull');
}
function toStream(t) {
  const f = frameAt(t.s, F4); cenAt(t.k, t.s, SV3);
  tmp.subVectors(jel.position, SV3); const th = Math.atan2(tmp.dot(f.r), tmp.dot(f.u));
  nAt(f, th, NB);
  startPull({ k: t.k, s: t.s, th, end: SV3.clone().addScaledVector(NB, RJ), d1: f.d.clone(), u1: NB.clone() });
  SND('jump');
}
const bez = (P, u, out) => { const a = 1 - u; return out.copy(P[0]).multiplyScalar(a * a * a).addScaledVector(P[1], 3 * a * a * u).addScaledVector(P[2], 3 * a * u * u).addScaledVector(P[3], u * u * u); };
function pullTick(dt) {
  const p = G.pl; p.t += dt;
  const u = clamp(p.t / p.T, 0, 1), e = ease(u);
  bez(p.P, e, JP); bez(p.P, Math.min(1, e + .015), LK);
  if (dt > 0) G.v = lerp(G.v, JP.distanceTo(p.last) / dt, Math.min(1, dt * 8));
  G.camP.add(tmp.subVectors(JP, p.last)); p.last.copy(JP); jel.position.copy(JP);
  tmpN.subVectors(LK, JP); if (tmpN.lengthSq() < 1e-8) tmpN.copy(p.d1); tmpN.normalize();
  NA.copy(p.u0).lerp(p.u1, ease(clamp(u * 1.4, 0, 1))); if (NA.lengthSq() < .01) NA.copy(p.u1); NA.normalize();   /* her string's up turns into the place's */
  CP.copy(JP).addScaledVector(tmpN, -9).addScaledVector(NA, 3);
  G.camP.lerp(CP, 1 - Math.exp(-dt * 6)); CAM.position.copy(G.camP);
  DUM.position.copy(CAM.position); DUM.up.copy(NA); DUM.lookAt(PV.copy(JP).addScaledVector(tmpN, 14)); CAM.quaternion.slerp(DUM.quaternion, 1 - Math.exp(-dt * 8));
  const st = 1 + Math.sin(u * Math.PI) * .18; jel.scale.set(2.3 * JK * JAS / st, 2.3 * JK * st, 1); jel.material.rotation = lerp(G.tilt, 0, e); jel.material.opacity = 1;
  const fov = RM() ? 70 : clamp(62 + G.v * .12, 66, 96); G.fov = lerp(G.fov, fov, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  BL.k = lerp(BL.k, BLOOM + .1, Math.min(1, dt * 2)); BL.vg = .55;
  warpTick(dt, RM() ? 0 : .5 * clamp((G.v - 42) / 60, 0, 1));
  p.tr += dt; if (p.tr > .05) { p.tr = 0; pop(JP, 2, p.w ? GO : CY); }
  if (p.w && !p.in && JP.distanceTo(p.w.c) < p.w.r) { p.in = true; SND('portal'); pop(JP, 30, GO); if (!RM()) BL.comp.uniforms.fl.value = .3; }   /* through its glass */
  if (!G.portal && CAM.position.z < -PIC.za - 2) portal();
  if (u >= 1) arrive();
}
function arrive() {
  const p = G.pl; G.pl = null; G.jp0 = null;
  if (p.w) {   /* inside a world: she flies free from here */
    G.mode = 'fly'; G.fp.copy(p.end); G.yaw = Math.atan2(p.d1.x, -p.d1.z); G.pitch = Math.asin(clamp(p.d1.y, -1, 1)) * .5; G.v = Math.min(G.v, 40); G.flyT = G.t;
    if (p.w.xmas) { G.inW = p.w; giftHud(); if (XM.gifts.some(x => !x.got)) hint(TX.xin, 3.4, 'xin'); }
    else if (!G.hints.fly) { G.hints.fly = 1; hint(TX.fly, 3.6, 'fly'); }
    return;
  }
  /* on a stream again: she rides on from there */
  G.mode = 'ride'; G.inW = null; G.k = p.k; G.s = p.s; G.th = wrapA(p.th); G.air = null; G.ip = 0; G.cg = 0; G.v = clamp(Math.min(G.v, G.cruise + 10), VMIN, vMax());
  giftHud(); hintsDrop(); shake = Math.max(shake, .2); SND('land'); jellyAt(G.s, JP); pop(JP, 20, CY);
}
/* free flight: drag to steer (up and down too), hold her to fly fast; the camera follows behind */
function flyTick(dt) {
  const boost = hold.n > 0 || key.b; G.boostOn = boost;
  G.yaw = wrapA(G.yaw + drag.dx * 3.2 + key.dx * dt * 1.8);
  G.pitch = clamp(G.pitch - drag.dy * 2.6 + key.dy * dt * 1.3, -1.2, 1.2); drag.dx = drag.dy = 0;
  /* 10 Dec: flying free back in through his arch, she is home: the camera settles into Home's own place and the game steps aside */
  if (!G.out && (G.fp.distanceTo(HC) > PIC.za + 14 || (G.out === false && G.t - G.fly0 > 5))) G.out = true;   /* out of his home (or she never left it) */
  if (G.out && !G.leaving && inHome(G.fp)) { hooks.exit(); return; }
  const n = nearStream(G.fp, NS);
  /* heading for his home (it is ahead of her and close): his stream runs out of its arch, and it does not take her on her way in */
  flyDir(tmpN); tmp.set(0, 5, -PIC.za).sub(G.fp); const hd = tmp.length(), homeward = hd < 260 && tmp.dot(tmpN) > hd * .72;
  G.inW = null; for (const v of WLD) if (G.fp.distanceTo(v.c) < v.r * 1.05) { G.inW = v; break; }
  if (n && n.d > 1400 && !G.inW) {   /* far out in the open (not in a world) she turns gently back towards the streams */
    tmp.set(n.x, n.y, n.z).sub(G.fp).normalize(); const k = Math.min(1, dt * .5);
    G.yaw = wrapA(G.yaw + wrapA(Math.atan2(tmp.x, -tmp.z) - G.yaw) * k); G.pitch += (Math.asin(clamp(tmp.y, -1, 1)) - G.pitch) * k;
  }
  const tgt = boost ? 95 : 30; const tgB = boost && BD && !G.auto ? BDAY.fly : tgt;   /* her own birthday: no limit in flight either */
  G.v += (tgB - G.v) * Math.min(1, dt * (G.v < tgB ? 2.2 : 1.2));
  flyDir(tmpN); G.fp.addScaledVector(tmpN, G.v * dt); G.camP.addScaledVector(tmpN, G.v * dt);
  const xin = !!(XM.w && G.inW === XM.w); if (xin) { xmasTick(dt); G.flyT = G.t; } if (xin !== !!G.xin) { G.xin = xin; giftHud(); }   /* 15 Dec 2026: the white bubble's mountain and its gifts; inside it no stream takes her by itself (flyT): she is there for the gifts */
  jel.position.copy(G.fp);
  G.tilt = lerp(G.tilt, clamp((drag.on ? drag.last : 0) + key.dx, -1, 1) * -.32, Math.min(1, dt * 8)); drag.last *= .9;
  const pulse = 1 + Math.sin(G.t * 7) * .04, stretch = boost ? 1.1 : 1; jel.scale.set(2.3 * JK * JAS * pulse / stretch, 2.3 * JK / pulse * stretch, 1); jel.material.rotation = G.tilt; jel.material.opacity = 1;
  CP.copy(G.fp).addScaledVector(tmpN, -8.5).addScaledVector(UPV, 2.6);
  G.camP.lerp(CP, 1 - Math.exp(-dt * 6)); CAM.position.copy(G.camP);
  DUM.position.copy(CAM.position); DUM.up.copy(UPV); DUM.lookAt(LK.copy(G.fp).addScaledVector(tmpN, 12)); CAM.quaternion.slerp(DUM.quaternion, 1 - Math.exp(-dt * 7));
  const fov = RM() ? 70 : clamp(58 + G.v * .3, 66, 90); G.fov = lerp(G.fov, fov, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  BL.k = lerp(BL.k, BLOOM, Math.min(1, dt * 2)); BL.vg = .55;
  warpTick(dt, RM() ? 0 : clamp((G.v - 42) / 40, 0, 1));
  if (!G.portal && CAM.position.z < -PIC.za - 2) portal();
  /* the way back: a ring on the nearest stream; close to one, the stream takes her */
  if (n) {
    aimS.visible = n.d > 30; aimS.position.set(n.x, n.y, n.z);
    const k = clamp(n.d * .045, 2.4, 48) * (1 + Math.sin(G.t * 5) * .08); aimS.scale.set(k, k, 1);
    if (n.d < 24 && G.t - G.flyT > .8 && !homeward) { toStream(n); wayTick(null); return; }
  } else aimS.visible = false;
  wayTick(n);
}
/* ---------- one galaxy, part three (6 Dec 2026, Emmanuel: "when you're playing the game and you pinch out with 2 fingers ... you are
   now seeing the galaxy version ... That can also then become just a background where people like to just see it, look at it").
   Pinch out (or scroll down, or the minus key) and the ride holds still while the camera pulls far back, out of the strings, until
   the whole galaxy turns slowly before you: the worlds, the strings between them, our own bubble at its heart, the ride's streams a
   fine line of light through it and she a warm light on it. Drag to turn it; nothing happens until you come back. Pinch in (or
   scroll up, the plus key, or a tap) and the camera flies back to her, exactly where she was, and she rides on. ---------- */
const VIEW = { d: 560, dMin: 320, dMax: 900, out: 1.8, back: 1.4 };   /* how far out, in the galaxy's own units, and how long the flights take */
function enterView() {
  if (!G || (G.mode !== 'ride' && G.mode !== 'fly') || G.leaving || G.air || !MAP) return false;
  const cg = HC.clone().sub(MAP.o.clone().applyQuaternion(MAP.q.clone().invert()).divideScalar(MAP.s));   /* the galaxy's heart, our bubble, in ride metres */
  tmp.subVectors(CAM.position, cg).normalize();
  G.vw = { ph: 'out', t: 0, from: G.mode, P0: CAM.position.clone(), Q0: CAM.quaternion.clone(), fov0: CAM.fov, v: G.v, cg,
    yaw: Math.atan2(tmp.x, tmp.z), pitch: clamp(Math.asin(clamp(tmp.y, -1, 1)), .22, .7), D: VIEW.d / MAP.s };
  hintsDrop(); G.mode = 'view'; G.v = 0; G.boostOn = false; aimS.visible = false; inner.visible = false; wayTick(null);
  vyou.position.copy(jel.position); RUN.classList.add('lr-view'); SND('portal');
  if (!G.hints.view) { G.hints.view = 1; hint(TX.view, 3, 'view'); }
  return true;
}
function leaveView() { viewAsk = 0; if (G && G.vw && G.vw.ph !== 'in') { G.vw.ph = 'in'; hintsDrop(); SND('land'); } }
/* a pinch or scroll out mid-jump, in the launch or while she is pulled is not lost: it opens the galaxy as soon as it can */
let viewAsk = 0;
function askView() { if (enterView()) { viewAsk = 0; return true; } if (G && !G.leaving && G.mode !== 'end' && G.mode !== 'home') viewAsk = performance.now() + 1600; return false; }
function viewTick(dt) {
  const V = G.vw;
  if (V.ph === 'out') { V.t = Math.min(1, V.t + dt / VIEW.out); if (V.t >= 1) V.ph = 'orbit'; }
  else if (V.ph === 'in') V.t = Math.max(0, V.t - dt / VIEW.back);
  if (V.ph !== 'in') {   /* it turns slowly by itself; a drag or the arrow keys turn it */
    if (!drag.on && !key.dx) V.yaw += dt * .03;
    V.yaw += drag.dx * 2.4 + key.dx * dt * .8; V.pitch = clamp(V.pitch - drag.dy * 1.8 + key.dy * dt * .6, -.9, 1.25);
  }
  drag.dx = drag.dy = 0;
  const e = ease5(V.t), c = Math.cos(V.pitch);
  CP.set(Math.sin(V.yaw) * c, Math.sin(V.pitch), Math.cos(V.yaw) * c).multiplyScalar(V.D).add(V.cg);
  DUM.position.copy(CP); DUM.up.copy(UPV); DUM.lookAt(V.cg); CQ.copy(DUM.quaternion);
  CAM.position.lerpVectors(V.P0, CP, e); CAM.quaternion.copy(V.Q0).slerp(CQ, e);
  CAM.fov = lerp(V.fov0, 55, e); CAM.near = lerp(.1, 1.5, e); CAM.far = lerp(3000, 14000, e); CAM.updateProjectionMatrix();
  const k = ease(clamp((V.t - .3) / .7, 0, 1));
  vdots.visible = vyou.visible = k > .01; vdots.material.opacity = k * .55; vyou.material.opacity = k * (.85 + .15 * Math.sin(G.t * 2.4)); vyou.scale.setScalar(.05);
  BL.k = lerp(BLOOM, .5, e); BL.vg = lerp(.55, .3, e);
  homeG.visible = V.t < .3;   /* his home would be a dark shape from so far away */
  warpTick(dt, 0);
  if (V.ph === 'in' && V.t <= 0) {   /* back with her, exactly as she was */
    G.mode = V.from; G.v = V.v; G.vw = null; G.camP.copy(V.P0); CAM.position.copy(V.P0); CAM.quaternion.copy(V.Q0);
    CAM.near = .1; CAM.far = 3000; CAM.fov = G.fov = V.fov0; CAM.updateProjectionMatrix();
    vdots.visible = vyou.visible = false; RUN.classList.remove('lr-view'); viewAsk = 0;
  }
}
/* two fingers: together for the galaxy, apart to come back */
let pinch = null;
const pinchD = () => { const a = Array.from(ptr.values()); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
function pinchStart() {
  ptr.forEach(q => { q.lock = 'pinch'; clearTimeout(q.tm); if (q.hold) { q.hold = false; hold.n = Math.max(0, hold.n - 1); } });
  drag.dx = drag.dy = 0; pinch = { d0: Math.max(24, pinchD()), done: false };
}
function pinchMove() {
  if (!pinch || pinch.done || ptr.size < 2 || !G) return;
  const r = pinchD() / pinch.d0;
  if (r < .7 && G.mode !== 'view') { pinch.done = true; askView(); }
  else if (r > 1.35 && G.mode === 'view') { pinch.done = true; leaveView(); }
}
/* the wheel: down for the galaxy (further out while it shows), up to come back */
let whS = 0, whT = 0;
function wheel(e) {
  if (!G) return;
  if (AUTO) { AUTO.idle = 0; if (!END.classList.contains('on')) showEnd(true); return; }
  const now = performance.now(), d = clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 3 : 1), -150, 150);   /* ctrlKey: a trackpad pinch, in small steps */
  if (now - whT > 600) whS = 0; whT = now; whS += d;   /* one scroll, even on a slow machine or a slow mouse wheel */
  if (G.mode === 'view' && G.vw.ph === 'orbit') {
    if (d > 0) { G.vw.D = Math.min(VIEW.dMax / MAP.s, G.vw.D * (1 + d * .0012)); whS = 0; }
    else if (G.vw.D > VIEW.dMin / MAP.s + 1) { G.vw.D = Math.max(VIEW.dMin / MAP.s, G.vw.D * (1 + d * .0012)); whS = 0; }
    else if (whS < -140) { whS = 0; leaveView(); }
  } else if (G.mode !== 'view' && whS > 140) { whS = 0; askView(); }
}

/* the glass of the world she is in, or is being pulled into: it shows as she passes through it */
let innerW = null;
function innerTick() {
  const w = G.pl && G.pl.w ? G.pl.w : G.mode === 'fly' ? G.inW : null;
  if (!w) { inner.visible = false; return; }
  if (w !== innerW) { innerW = w; inner.position.copy(w.c); inner.scale.setScalar(w.r * .995); inner.material.uniforms.cA.value.copy(w.col); inner.material.uniforms.cB.value.copy(w.col2); }
  const k = 1 - sstep(w.r * .97, w.r * 1.03, CAM.position.distanceTo(w.c));
  inner.material.uniforms.o.value = k * .8; inner.visible = k > .005;
}
/* the arrow to the nearest stream: at the edge of the screen, pointing at it, while it is off the screen or behind her */
function wayTick(n) {
  if (!WAY) return;
  let show = false;
  if (n && G && G.mode === 'fly') {
    CAM.updateMatrixWorld(); P1.set(n.x, n.y, n.z).applyMatrix4(CAM.matrixWorldInverse);
    const z = -P1.z, tanH = Math.tan(CAM.fov * Math.PI / 360), sx = z > 0 ? P1.x / (z * tanH * CAM.aspect) : 9, sy = z > 0 ? P1.y / (z * tanH) : 9;
    if (Math.abs(sx) > .82 || Math.abs(sy) > .72) {
      show = true;
      const ax = P1.x, ay = Math.hypot(P1.x, P1.y) < 1e-3 ? -1 : P1.y, a = Math.atan2(-ay, ax), hw = vw / 2 - 42 - Math.max(SAFE.l, SAFE.r), hh = vh / 2 - 118;
      const k = Math.min(hw / Math.max(1e-3, Math.abs(Math.cos(a))), hh / Math.max(1e-3, Math.abs(Math.sin(a))));
      const wx = clamp(vw / 2 + Math.cos(a) * k - 26, SAFE.l + 12, vw - SAFE.r - 64);   /* on its side: never under the island */
      WAY.style.transform = 'translate(' + wx.toFixed(1) + 'px,' + (vh / 2 + Math.sin(a) * k - 26).toFixed(1) + 'px)';
      WAY.firstChild.style.transform = 'rotate(' + a.toFixed(3) + 'rad)';
    }
  }
  if (WAY.hidden === show) WAY.hidden = !show;
}
/* the rest of the ride's world (past his window) fades in as her string grows out through it */
function veilList() {
  VEIL = []; const seen = new Set();
  world.traverse(o => { const m = o.material; if (!m || seen.has(m) || m === mats.spine || m.isShaderMaterial) return; seen.add(m); VEIL.push([m, m.opacity]); });
}
function veil(k) { world.visible = k > .01; VEIL.forEach(v => { v[0].opacity = v[1] * k; }); }
function draw(bg) {
  R3.setRenderTarget(BL.main);
  /* the galaxy first, then the ride over it; without the world's galaxy (not ready, or none) its deep dark, and the ride still draws */
  const sky = skyPass(); if (!sky) SKY.f = 0;
  BL.dec.uniforms.t.value = SKY.rt.texture; BL.dec.uniforms.k.value = SKY.f; pass(BL.dec, BL.main); R3.autoClear = false; R3.clearDepth(); R3.render(SC, CAM); R3.autoClear = true;
  BL.bright.uniforms.t.value = BL.main.texture; pass(BL.bright, BL.a);
  [1, 2.2].forEach(r => {
    BL.blur.uniforms.t.value = BL.a.texture; BL.blur.uniforms.d.value = BL.d1.set(r / BL.w, 0); pass(BL.blur, BL.b);
    BL.blur.uniforms.t.value = BL.b.texture; BL.blur.uniforms.d.value = BL.d2.set(0, r / BL.h); pass(BL.blur, BL.a);
  });
  const u = BL.comp.uniforms; u.t.value = BL.main.texture; u.g.value = BL.a.texture; u.k.value = BL.k; u.vg.value = BL.vg; u.enc.value = bg ? 1 : 0; pass(BL.comp, bg ? BL.out : null);
  if (bg) return;   /* Home in the game: the picture goes into a buffer; Home's own world shows it and draws her and its glass over it */
  try { const b = W.LowiRideBody; if (b) b(SCJ, CAM, jel, T3); } catch (e) { }   /* 9 Dec: the same 3D body as at Home takes the painted sprite's place (jelly-home.js) */
  R3.autoClear = false; R3.render(SCJ, CAM); R3.autoClear = true;
}
/* the place (a shop item) recolours the world the way the CSS filter did on the painting */
function tintM(f) {
  const M = new T3.Matrix3();
  (f && f !== 'none' ? f.match(/[a-z-]+\([^)]*\)/g) || [] : []).forEach(fn => {
    const v = parseFloat(fn.slice(fn.indexOf('(') + 1)); let X = null;
    if (fn.indexOf('hue-rotate') === 0) {
      const a = v * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      X = new T3.Matrix3().set(.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928,
        .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283,
        .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072);
    } else if (fn.indexOf('saturate') === 0) X = new T3.Matrix3().set(.213 + .787 * v, .715 - .715 * v, .072 - .072 * v, .213 - .213 * v, .715 + .285 * v, .072 - .072 * v, .213 - .213 * v, .715 - .715 * v, .072 + .928 * v);
    else if (fn.indexOf('brightness') === 0) X = new T3.Matrix3().set(v, 0, 0, 0, v, 0, 0, 0, v);
    if (X) M.premultiply(X);
  });
  return M;
}

/* ---------- the world beyond the portal ---------- */
const newB = () => ({ P: [], N: [], U: [], T: [], S: [], I: [] });
/* a tube along points with frames (right, up): rings of segs+1 vertices */
function tubeInto(B, pts, rs, us, rad, tint, sOf, segs, flat) {
  const base = B.P.length / 3, n = pts.length;
  for (let i = 0; i < n; i++) {
    const R = rad(i), t = tint(i), s = sOf(i), p = pts[i], r = rs[i], u = us[i], z = flat ? flat(i) : 0;
    const Rw = lerp(R, FLAT.w, z), Rh = lerp(R, FLAT.h, z), up = R - Rh + FLAT.lift * z;    /* flat: wide and thin, its top where the round top was */
    for (let j = 0; j <= segs; j++) {
      const a = j / segs * TAU, sa = Math.sin(a), ca = Math.cos(a), ex = sa / Rw, ey = ca / Rh, el = Math.hypot(ex, ey), ns = ex / el, nc = ey / el;
      const ox = sa * Rw, oy = ca * Rh + up;
      B.P.push(p.x + r.x * ox + u.x * oy, p.y + r.y * ox + u.y * oy, p.z + r.z * ox + u.z * oy);
      B.N.push(r.x * ns + u.x * nc, r.y * ns + u.y * nc, r.z * ns + u.z * nc); B.U.push(s / 3.6, j / segs * 4); B.T.push(t[0], t[1], t[2]); B.S.push(s);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = base + i * (segs + 1) + j, b = a + segs + 1; B.I.push(a, a + 1, b, b, a + 1, b + 1); }
}
function meshB(B, mat, order, parent) {
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(B.P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(B.N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(B.U, 2));
  g.setAttribute('tint', new T3.Float32BufferAttribute(B.T, 3)); g.setAttribute('sd', new T3.Float32BufferAttribute(B.S, 1)); g.setIndex(B.I);
  const m = new T3.Mesh(g, mat); m.frustumCulled = false; if (order) m.renderOrder = order; (parent || world).add(m); return m;
}
const points = (p, c, m, order) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); const o = new T3.Points(g, m); if (order) o.renderOrder = order; world.add(o); return o; };
const around = (s, dist, ang, out) => { const f = frameAt(s, F2); return (out || new T3.Vector3()).copy(f.p).addScaledVector(f.r, Math.sin(ang) * dist).addScaledVector(f.u, Math.cos(ang) * dist); };
const pick = a => a[Math.floor(rnd() * a.length)];

function clearWorld() {
  XM.w = null; XM.g = null; XM.gifts = [];
  const shared = Object.keys(mats).map(k => mats[k]);
  [world, tubeG].forEach(g => { if (!g) return; g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && shared.indexOf(o.material) < 0) o.material.dispose(); }); SC.remove(g); });
  world = tubeG = null;
}
function buildWorld() {
  clearWorld(); world = new T3.Group(); tubeG = new T3.Group(); SC.add(world); SC.add(tubeG);
  xmasDay();
  /* the main string and its soft glow: shown from the moment it rises out of his water */
  const B = newB(), H = newB(), sOf = i => i * DS;
  U.flt.value.set(FLAT.s0, C.sp + 10);
  tubeInto(B, C.pos, C.right, C.up, () => RS, i => tintAt(i * DS), sOf, 22, i => flatAt(i * DS));
  const ev = a => a.filter((_, i) => i % 2 === 0 || i === C.n - 1);
  tubeInto(H, ev(C.pos), ev(C.right), ev(C.up), () => RS * 1.6, i => tintAt(Math.min(C.n - 1, i * 2) * DS), i => Math.min(C.n - 1, i * 2) * DS, 16, i => flatAt(Math.min(C.n - 1, i * 2) * DS));
  meshB(B, mats.spine, 2, tubeG); meshB(H, mats.halo, 3, tubeG);
  /* the other strings */
  const SB = newB();
  for (let k = 1; k < STR.length; k++) {
    const g = STR[k], pts = [], rs = [], us = [], rr = [], ss = [];
    for (let i = g.a; i <= g.b; i++) { const o = offC(k, i * DS, O1); pts.push(C.pos[i].clone().addScaledVector(C.right[i], o.x).addScaledVector(C.up[i], o.y)); rs.push(C.right[i]); us.push(C.up[i]); rr.push(o.r); ss.push(i * DS); }
    tubeInto(SB, pts, rs, us, i => rr[i], i => tintAt(ss[i]).map(c => c * .9), i => ss[i], 16);
  }
  if (SB.I.length) meshB(SB, mats.spine);
  filaments(); decor(); content(); gates(); veilList(); skyMap(); stringPts(); worldsInRide(); xmasBubble(); viewDots();
}
/* other strands of the network, winding past in the distance, kept clear of the ride */
function filaments() {
  const B = newB(), T = new T3.Vector3();
  for (let k = 0; k < 14; k++) {
    const s0 = C.sp + (k + rnd()) / 14 * (C.len - C.sp), f = frameAt(s0, F2), ang = rnd() * TAU, dist = 24 + rnd() * 46;
    let p = f.p.clone().addScaledVector(f.r, Math.sin(ang) * dist).addScaledVector(f.u, Math.cos(ang) * dist);
    const dir = f.d.clone().applyAxisAngle(f.u, (rnd() - .5) * 2.2).applyAxisAngle(f.r, (rnd() - .5) * 1.2).normalize();
    p.addScaledVector(dir, -150);
    const pts = [], rr = [], uu = [], n = 90 + Math.floor(rnd() * 50), w = new T3.Vector3();
    for (let i = 0; i < n; i++) {
      dir.add(w.set(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.12)).normalize(); p = p.clone().addScaledVector(dir, 3.4);
      for (let j = Math.round(C.sp / DS); j < C.n; j += 3) { const d = p.distanceTo(C.pos[j]); if (d < 24) p.sub(C.pos[j]).setLength(24).add(C.pos[j]); }
      pts.push(p);
    }
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      const r = new T3.Vector3().crossVectors(T, Math.abs(T.y) > .9 ? X1 : UPV).normalize(); rr.push(r); uu.push(new T3.Vector3().crossVectors(r, T));
    }
    const R = .7 + rnd() * 1.1, tn = ZONES[zoneAt(s0)].tint.map(c => c * .38);
    tubeInto(B, pts, rr, uu, i => R * (.35 + .65 * Math.sin((i + 1) / (n + 1) * Math.PI)), () => tn, i => 1e4 + i * 3.4, 10);
  }
  meshB(B, mats.spine);
}
function decor() {
  const gp = [], gc = [], s1 = C.sp + 12;
  /* cells of the body: big glowing honeycomb spheres, well off the strings */
  const cel = [];
  for (let s = s1; s < C.len; s += 9 + rnd() * 15) {
    const z = zoneAt(s); if ((z === 3 && rnd() < .75) || (z !== 1 && rnd() < .4)) continue;
    const r = 2.5 + rnd() * (z === 1 ? 6 : 4.5); cel.push({ s: s, ang: rnd() * TAU, dist: r + 24 + rnd() * 46, r: r });
  }
  const cells = new T3.InstancedMesh(new T3.SphereGeometry(1, 20, 14), mats.cell, Math.max(1, cel.length)); cells.count = cel.length;
  cel.forEach((c, i) => { around(c.s, c.dist, c.ang, PV); QQ.setFromEuler(new T3.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); M4.compose(PV, QQ, SV3.set(c.r, c.r, c.r)); cells.setMatrixAt(i, M4); });
  cells.renderOrder = 2; world.add(cells);
  /* crystal clusters */
  const cry = [];
  for (let s = s1; s < C.len; s += 7 + rnd() * 12) {
    const z = zoneAt(s); if (!(z === 1 || (z === 0 && rnd() < .35) || (z === 2 && rnd() < .2) || (z === 3 && rnd() < .15))) continue;
    const c0 = around(s, 15 + rnd() * 26, rnd() * TAU), n = 4 + Math.floor(rnd() * 5), big = .8 + rnd() * 1.6, col = pick([0x7ef6ff, 0x8affd0, 0xb9a6ff, 0xcff9ff]);
    for (let i = 0; i < n; i++) cry.push({ p: c0, d: V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), w: (.2 + rnd() * .3) * big, l: (.8 + rnd() * 1.8) * big, c: rnd() < .7 ? col : pick([0x7ef6ff, 0xcff9ff]) });
  }
  const crys = new T3.InstancedMesh(new T3.OctahedronGeometry(1, 0), mats.crystal, Math.max(1, cry.length)); crys.count = cry.length;
  cry.forEach((c, i) => {
    QQ.setFromUnitVectors(UPV, c.d); PV.copy(c.p).addScaledVector(c.d, c.l * .7);
    M4.compose(PV, QQ, SV3.set(c.w, c.l, c.w)); crys.setMatrixAt(i, M4); crys.setColorAt(i, COL.set(c.c));
    if (rnd() < .35) { tmp.copy(c.p).addScaledVector(c.d, c.l * 1.6); gp.push(tmp.x, tmp.y, tmp.z); COL.set(c.c); gc.push(COL.r * .6, COL.g * .6, COL.b * .6); }
  });
  world.add(crys);
  /* the golden trail: nerve cells with branching strands */
  const P = [], CC = [], I = [];
  for (let s = s1; s < C.len - 20; s += 9 + rnd() * 9) {
    const z = zoneAt(s); if (z !== 2 && !(z === 1 && rnd() < .12)) continue;
    const ang = rnd() * TAU, soma = around(s, 18 + rnd() * 30, ang), gold = [.75, .58 + rnd() * .08, .28], rose = rnd() < .5 ? [.75, .3, .46] : [.75, .46, .22];
    for (let d = 0, nd = 5 + Math.floor(rnd() * 4); d < nd; d++) {
      const pts = [soma.clone()], dir = V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
      for (let k = 0; k < 7 + Math.floor(rnd() * 5); k++) { dir.add(V3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.7)).normalize(); pts.push(pts[pts.length - 1].clone().addScaledVector(dir, 2 + rnd() * 3)); }
      strand(pts, .46, gold, rose, P, CC, I);
    }
    gp.push(soma.x, soma.y, soma.z); gc.push(1, .8, .45);
  }
  if (I.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(CC, 3)); g.setIndex(I); const m = new T3.Mesh(g, mats.nerve); m.renderOrder = 3; world.add(m); }
  /* motes: light hanging in the air all round, coloured by the part of the world */
  const mp = [], mc = [];
  for (let i = 0; i < 6400; i++) {
    const s = C.sp + rnd() * (C.len - C.sp), c = pick(ZONES[zoneAt(s)].mote), b = .5 + rnd() * .5;
    around(s, 14 + Math.pow(rnd(), 1.6) * 44, rnd() * TAU, PV); mp.push(PV.x, PV.y, PV.z); mc.push(c[0] * b, c[1] * b, c[2] * b);
  }
  points(mp, mc, mats.dots); if (gp.length) points(gp, gc, mats.big);
  /* glass bubbles drifting by (the planets and galaxies far off are the world's own, drawn behind: skyPass) */
  [0, 1, 2].forEach(v => {
    const p = [], c = [];
    for (let s = s1 + v * 9; s < C.len; s += 24 + rnd() * 30) { around(s, 14 + rnd() * 22, rnd() * TAU, PV); p.push(PV.x, PV.y, PV.z); c.push(.8, .8, .8); }
    points(p, c, new T3.PointsMaterial({ map: bt[v], size: 2.2 + v * .6, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }), 4);
  });
}
/* a glowing strand along points: a thin four-sided tube, merged into one mesh */
function strand(pts, r0, cA, cB, P, CC, I) {
  const n = pts.length, base = P.length / 3, T = new T3.Vector3(), N = new T3.Vector3(), B = new T3.Vector3();
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    N.crossVectors(T, Math.abs(T.y) > .9 ? X1 : UPV).normalize(); B.crossVectors(T, N);
    const f = i / (n - 1), r = r0 * (1 - .75 * f), dim = 1 - .45 * f;
    for (let k = 0; k < 4; k++) { const a = k * 1.5708, c = Math.cos(a) * r, s = Math.sin(a) * r; P.push(pts[i].x + N.x * c + B.x * s, pts[i].y + N.y * c + B.y * s, pts[i].z + N.z * c + B.z * s); CC.push(lerp(cA[0], cB[0], f) * dim, lerp(cA[1], cB[1], f) * dim, lerp(cA[2], cB[2], f) * dim); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = base + i * 4 + k, b = base + i * 4 + (k + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); }
}
/* rings of light: one at each new part of the world, and the way out */
function ringAt(s, R, gold, glow) {
  const f = frameAt(s, F2), q = new T3.Quaternion().setFromRotationMatrix(M4.makeBasis(f.r, f.u, tmp.copy(f.d).negate()));
  const m = new T3.Mesh(new T3.TorusGeometry(R, R * .045 + .08, 8, 64), mats.ring); m.position.copy(f.p); m.quaternion.copy(q); world.add(m);
  if (gold) { const g = new T3.Mesh(new T3.TorusGeometry(R * 1.16, R * .018 + .05, 6, 64), mats.ringG); g.position.copy(f.p); g.quaternion.copy(q); world.add(g); }
  if (glow) { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glowT, color: glow, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false, opacity: .32 })); sp.position.copy(f.p).addScaledVector(f.d, 3); sp.scale.set(R * 2, R * 2, 1); world.add(sp); }
}
function gates() { C.zs.forEach(s => ringAt(s, 7.5, true, 0)); ringAt(C.finish, 9, true, 0x9ff6ff); }

/* ---------- what the ride is made of: light to catch, bad cells to dodge or jump, arrows for speed, glass bubbles ---------- */
let IT = [], motes = null, cellM = null, cellGlow = null, padM = null, bonus = [], CELLD = [];
function content() {
  IT = [];
  const add = (s, th, t, k) => { IT.push({ s: s, th: wrapA(th), t: t, k: k || 0, got: false }); };
  const line = (s, th, n, t) => { for (let i = 0; i < n; i++) add(s + i * 2.4, th, t || 'm'); return s + n * 2.4; };
  const spiral = (s, th, n, turns) => { const dir = rnd() < .5 ? -1 : 1; for (let i = 0; i < n; i++) add(s + i * 2.3, th + dir * i / (n - 1) * turns * TAU, i % 4 === 3 ? 'g' : 'm'); return s + n * 2.3; };
  const wave = (s, th) => { for (let i = 0; i < 12; i++) add(s + i * 2.3, th + .9 * Math.sin(i * .6), 'm'); return s + 28; };
  const cell = (s, th) => { add(s + 9, th, 'x'); for (let i = 0; i < 7; i++) add(s + i * 2.6, th + 1.15, 'm'); return s + 20; };
  const pair = (s, th) => { add(s + 6, th, 'x'); add(s + 6, th + Math.PI, 'x'); add(s + 17, th + Math.PI / 2, 'x'); add(s + 17, th - Math.PI / 2, 'x');
    add(s + 6, th + Math.PI / 2, 'g'); add(s + 11.5, th + Math.PI / 4, 'm'); add(s + 17, th, 'g'); return s + 24; };
  const ring = (s, th) => { for (let k = -3; k <= 3; k++) add(s + 10, th + Math.PI + k * .78, 'x'); for (let i = 0; i < 8; i++) add(s + i * 2.4, th, i === 4 ? 'g' : 'm'); return s + 22; };
  const slalom = (s, th, n) => { for (let k = 0; k < n; k++) { const o = k % 2 ? .7 : -.7; add(s + 6 + k * 11, th + o, 'x'); add(s + 6 + k * 11, th - o, 'm'); add(s + 11.5 + k * 11, th, 'm'); } return s + 6 + n * 11; };
  const helix = (s, th) => { const dir = rnd() < .5 ? -1 : 1; for (let k = 0; k < 8; k++) { add(s + 4 + k * 4, th + dir * k * .45, 'x'); add(s + 4 + k * 4, th + dir * k * .45 + Math.PI, k % 2 ? 'g' : 'm'); } return s + 38; };
  const wall = (s, th) => { for (let k = 0; k < 8; k++) add(s + 12, th + k * TAU / 8, 'x'); for (let i = 0; i < 4; i++) add(s + i * 2.4, th, 'm'); add(s + 20, th, 'g'); return s + 26; };   /* only a jump gets over this one */
  const pad = (s, th) => { add(s + 2, th, 'p'); return line(s + 9, th, 10, 'g'); };
  let s = C.sp + 45, n = 0;
  const end = C.finish - 26;
  while (s < end - 30) {
    const f = (s - S0) / (end - S0), th = (rnd() - .5) * TAU, r = rnd();
    let e;
    if (n++ === 0) e = line(s, 0, 8);
    else if (f < .12) e = r < .45 ? line(s, th, 8) : r < .8 ? spiral(s, th, 14, .5) : cell(s, 0);
    else if (f < .45) e = r < .18 ? spiral(s, th, 16, .7) : r < .38 ? cell(s, th) : r < .54 ? slalom(s, th, 3) : r < .68 ? pad(s, th) : r < .8 ? wave(s, th) : r < .92 ? ring(s, th) : wall(s, th);
    else e = r < .16 ? ring(s, th) : r < .3 ? helix(s, th) : r < .44 ? slalom(s, th, 4) : r < .56 ? spiral(s, th, 20, .85) : r < .68 ? pad(s, th) : r < .8 ? pair(s, th) : r < .9 ? wall(s, th) : cell(s, th);
    if (rnd() < .22 && e < end - 20) { add(e + 6, (rnd() - .5) * TAU, 'b'); e += 10; }
    s = e + 12 + rnd() * 12 * (1.25 - f);
  }
  /* the other strings carry gold and glass bubbles: the reward for jumping across */
  for (let k = 1; k < STR.length; k++) {
    const g = STR[k];
    for (let s2 = g.s0 + 75; s2 < g.s1 - 70; s2 += 46 + rnd() * 40) {
      const th = rnd() * TAU;
      for (let i = 0; i < 9; i++) add(s2 + i * 2.4, th + Math.sin(i * .5) * .4, i % 3 === 1 ? 'g' : 'm', k);
      if (rnd() < .3) add(s2 + 28, th, 'b', k); else if (rnd() < .35) add(s2 + 30, th + Math.PI * (rnd() < .5 ? .5 : -.5), 'x', k);
    }
  }
  IT.sort((a, b) => a.s - b.s);
  const fx = IT.find(it => it.t === 'x'); C.cell1 = fx ? fx.s : 0;
  /* light: one point cloud; caught ones are moved away */
  const mp = [], mc = [], f2 = {}, n2 = new T3.Vector3();
  IT.filter(it => it.t === 'm' || it.t === 'g').forEach((it, i) => {
    it.i = i; frameAt(it.s, f2); offC(it.k, it.s, O1); nAt(f2, it.th, n2);
    tmp.copy(f2.p).addScaledVector(f2.r, O1.x).addScaledVector(f2.u, O1.y).addScaledVector(n2, RJ - .15); mp.push(tmp.x, tmp.y, tmp.z); it.p0 = [tmp.x, tmp.y, tmp.z];
    const gold = zoneAt(it.s) !== 2; mc.push.apply(mc, it.t === 'g' ? [1, 1, .9] : gold ? [1, .78, .3] : [.4, 1, 1]);
  });
  motes = points(mp, mc, mats.motes, 6); motes.frustumCulled = false;
  /* bad cells: they sit in the water and grow out of it as you come near */
  const cl = IT.filter(it => it.t === 'x'), gp = [], gc = [];
  CELLD = cl.map((it, i) => { it.ci = i; return { it: it, r: .85 + rnd() * .4, g: 0, q: new T3.Quaternion().setFromEuler(new T3.Euler(rnd() * 6, rnd() * 6, rnd() * 6)) }; });
  cellM = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 2), mats.bad, Math.max(1, cl.length)); cellM.count = cl.length; cellM.frustumCulled = false;
  CELLD.forEach((c, i) => {
    placeCell(c, i);
    frameAt(c.it.s, f2); offC(c.it.k, c.it.s, O1); nAt(f2, c.it.th, n2);
    tmp.copy(f2.p).addScaledVector(f2.r, O1.x).addScaledVector(f2.u, O1.y).addScaledVector(n2, O1.r + .5); gp.push(tmp.x, tmp.y, tmp.z); gc.push(1, .2, .42); c.it.g0 = [tmp.x, tmp.y, tmp.z];
  });
  world.add(cellM);
  cellGlow = points(gp, gc, mats.red, 5); cellGlow.frustumCulled = false;
  /* gold arrows lying on the main string */
  const pl = IT.filter(it => it.t === 'p');
  padM = new T3.InstancedMesh(new T3.PlaneGeometry(1.5, 3), mats.pad, Math.max(1, pl.length)); padM.count = pl.length; padM.renderOrder = 4;
  pl.forEach((it, i) => {
    frameAt(it.s, f2); nAt(f2, it.th, n2); const tg = tmp.copy(f2.r).multiplyScalar(Math.cos(it.th)).addScaledVector(f2.u, -Math.sin(it.th));
    M4.makeBasis(tg, f2.d, n2).setPosition(PV.copy(f2.p).addScaledVector(n2, RS + .06)); padM.setMatrixAt(i, M4);
  });
  world.add(padM);
  /* glass bubbles worth five */
  bonus = IT.filter(it => it.t === 'b');
  bonus.forEach((it, i) => {
    const sp = new T3.Sprite(new T3.SpriteMaterial({ map: bt[i % 3], transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
    frameAt(it.s, f2); offC(it.k, it.s, O1); nAt(f2, it.th, n2);
    sp.position.copy(f2.p).addScaledVector(f2.r, O1.x).addScaledVector(f2.u, O1.y).addScaledVector(n2, RJ + .1); sp.scale.set(2.1, 2.1, 1); sp.renderOrder = 6; it.sp = sp; world.add(sp);
  });
}
function placeCell(c, i) {
  const it = c.it, f = frameAt(it.s, F4); offC(it.k, it.s, O4); nAt(f, it.th, tmpN);
  const r = c.r * lerp(.3, 1, c.g);
  PV.copy(f.p).addScaledVector(f.r, O4.x).addScaledVector(f.u, O4.y).addScaledVector(tmpN, O4.r + c.r * lerp(-.8, .45, c.g));
  M4.compose(PV, c.q, SV3.set(r, r, r)); cellM.setMatrixAt(i, M4);
}
/* the bad cells ahead of you rise out of the water */
function growCells() {
  while (G.cg < CELLD.length && CELLD[G.cg].it.s < G.s - 5) G.cg++;
  let ch = false;
  for (let i = G.cg; i < CELLD.length && CELLD[i].it.s < G.s + 110; i++) {
    const c = CELLD[i]; if (c.it.got) continue;
    const g = ease(clamp((G.s + 110 - c.it.s) / 50, 0, 1));
    if (Math.abs(g - c.g) > .01) { c.g = g; placeCell(c, i); ch = true; }
  }
  if (ch) cellM.instanceMatrix.needsUpdate = true;
}

/* ---------- the camera at Home: Home's own eye and view, so the ride's first frame is Home ---------- */
const RIDE = { back: 9.5, h: 4.6, ahead: 18, la: .5 }, LEAD = { back: 7.5, h: 2.4, ahead: 14, la: .9 };   /* LEAD.back: the launch, before the camera trails */
const camK = () => ease(clamp((G.s - C.sp - 6) / 45, 0, 1));   /* 0 inside his picture, 1 out in the cosmos */
let vw = 1, vh = 1;
const homeFov = () => 2 * Math.atan(homeView().tanY) * 180 / Math.PI;   /* Home's own view on this screen (home-stream.js rest()) */
const P1 = new T3.Vector3();
function project(v) {
  P1.copy(v).applyMatrix4(CAM.matrixWorldInverse); const depth = -P1.z; P1.applyMatrix4(CAM.projectionMatrix);
  return { x: (P1.x + 1) / 2 * vw, y: (1 - P1.y) / 2 * vh, d: depth, px: vh / (2 * Math.tan(CAM.fov * Math.PI / 360) * Math.max(.01, depth)) };
}
/* the point d metres in front of the camera that shows at x, y on the screen */
function screenAt(x, y, d, out) {
  const tanH = Math.tan(CAM.fov * Math.PI / 360);
  return out.set((x / vw * 2 - 1) * tanH * CAM.aspect, (1 - y / vh * 2) * tanH, -1).applyQuaternion(CAM.quaternion).multiplyScalar(d).add(CAM.position);
}
/* Home's camera is the picture's own camera; it breathes */
function homeCam(t, P, Q) {
  P.copy(HC); Q.copy(HQ0);
  if (!RM()) { P.x += Math.sin(t * .37) * .12; P.y += Math.sin(t * .29) * .05; P.z += Math.sin(t * .23) * .18; }
}


/* ---------- the jelly on the strings ---------- */
const FJ = {}, FA = {}, FB = {}, NA = new T3.Vector3(), NB = new T3.Vector3(), LK = new T3.Vector3(), JA = new T3.Vector3(), JB = new T3.Vector3(), JP = new T3.Vector3();
/* where the jelly is at s: on its string at its angle, up in a hop, or on its way across to another string */
function jellyAt(s, out) {
  const a = G.air, f = frameAt(s, FJ);
  if (a && !a.hop) {
    offC(a.from, s, O1); offC(a.j, s, O2); nAt(f, a.th0, NA); nAt(f, a.th1, NB);
    const u = clamp(a.t / a.T, 0, 1), x = u < .5 ? .5 * (1 - (1 - 2 * u) * (1 - 2 * u)) : .5 + .5 * (2 * u - 1) * (2 * u - 1);   /* fast off, slow at the top, fast in */
    JA.copy(f.p).addScaledVector(f.r, O1.x).addScaledVector(f.u, O1.y).addScaledVector(NA, RJ);
    JB.copy(f.p).addScaledVector(f.r, O2.x).addScaledVector(f.u, O2.y).addScaledVector(NB, RJ);
    return out.lerpVectors(JA, JB, x);
  }
  offC(G.k, s, O1); nAt(f, G.th, NA);
  return out.copy(f.p).addScaledVector(f.r, O1.x).addScaledVector(f.u, O1.y).addScaledVector(NA, RJ + (a ? a.h : 0));
}
/* the camera's up turns with the jelly; across a jump the whole world rolls over so the new string is under you */
const camA = () => { const a = G.air; return a && !a.hop ? a.th0 + a.dl * ease5(clamp(a.t / a.T, 0, 1)) : G.th; };
function rideCam(back, h, ahead, la, P, Q) {
  const phi = camA(), sb = G.s - back, sa = G.s + ahead;
  jellyAt(sb, PV); nAt(frameAt(sb, FA), phi, NB); P.copy(PV).addScaledVector(NB, h - 1.25);
  jellyAt(sa, PV); nAt(frameAt(sa, FB), phi, NA); LK.copy(PV).addScaledVector(NA, la - 1.25);
  DUM.position.copy(P); DUM.up.copy(NB); DUM.lookAt(LK); Q.copy(DUM.quaternion);
}
/* which string a jump would take you to: the one most nearly above you, if it is close enough and stays a while */
function jumpTarget() {
  offC(G.k, G.s, O1); let best = -1, bd = 1.0;
  for (let j = 0; j < STR.length; j++) {
    if (j === G.k) continue;
    if (j) { if (!offAt(j, G.s + 40, O3) || !offAt(j, G.s, O2) || O2.r < RS * .8) continue; } else { O2.x = O2.y = 0; }
    const dx = O2.x - O1.x, dy = O2.y - O1.y, dist = Math.hypot(dx, dy);
    if (dist < RS * 3.2 || dist > 26) continue;
    const da = Math.abs(wrapA(Math.atan2(dx, dy) - G.th));
    if (da < bd) { bd = da; best = j; }
  }
  return best;
}
function startJump(j) {
  offC(G.k, G.s, O1); offC(j, G.s, O2);
  const th1 = Math.atan2(O1.x - O2.x, O1.y - O2.y), dist = Math.hypot(O2.x - O1.x, O2.y - O1.y);
  let dl = wrapA(th1 - G.th); if (Math.abs(dl) > 3.1) dl = (G.tilt > 0 ? -1 : 1) * Math.abs(dl);
  G.air = { j: j, from: G.k, t: 0, T: .42 + dist * .028, th0: G.th, th1: th1, dl: dl };
  pop(jel.position, 14, CY, tmpN.copy(F.d).multiplyScalar(G.v * .8));
}
function jump() {
  if (!G || G.mode !== 'ride' || G.air || G.leaving) return;
  const j = jumpTarget();
  if (j < 0) { G.air = { hop: true, t: 0, h: 0 }; SND('hop'); return; }
  startJump(j); G.jumps++; SND('jump');
}
function airTick(dt) {
  const a = G.air; if (!a) return;
  a.t += dt;
  if (a.hop) { a.h = Math.max(0, 11.5 * a.t - 18 * a.t * a.t); if (a.t > .64) G.air = null; }
  else if (a.t >= a.T) { G.k = a.j; G.th = wrapA(a.th1); G.air = null; shake = Math.max(shake, .18); SND('land'); pop(jel.position, 16, CY, tmpN.copy(F.d).multiplyScalar(G.v * .8)); }
}

/* ---------- state ---------- */
let PR0 = 0, PRK = 0;   /* the sharpness this ride draws at: Home's own while it carries on from Home's frame, the ride's (1.5 at most) once she is out of the arch */
let G = null, raf = 0, last = 0, on = false, shake = 0, FOGW = 0, JAS = 260 / 310, JK = 1.3;   /* the rider's picture: its shape, and how much larger than the mockup's jelly it is drawn (her picture has room round her) */
const SAFE = { l: 0, r: 0 };
let safeEl = null;
function size() {
  const w0 = vw, h0 = vh;
  vw = Math.max(1, RUN.clientWidth || innerWidth); vh = Math.max(1, RUN.clientHeight || innerHeight);
  /* turned on its side mid-flight (7 Dec 2026): a finger lost in the turn (iOS sends no up for it) never stays down, or the next touch
     would count as a second finger, a pinch, and nothing would steer */
  if ((w0 > h0) !== (vw > vh)) { ptr.clear(); drag.on = false; drag.dx = drag.dy = 0; pinch = null; hold.n = 0; }
  try {
    if (!safeEl) { safeEl = D.createElement('div'); safeEl.setAttribute('aria-hidden', 'true'); safeEl.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:0 env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)'; RUN.appendChild(safeEl); }
    const cs = getComputedStyle(safeEl); SAFE.l = parseFloat(cs.paddingLeft) || 0; SAFE.r = parseFloat(cs.paddingRight) || 0;
  } catch (e) { SAFE.l = SAFE.r = 0; }
  SIZE(vw, vh, PRK || Math.min(1.5, devicePixelRatio || 1));
  CAM.aspect = vw / vh; if (!G || G.mode === 'home') CAM.fov = homeFov(); CAM.updateProjectionMatrix(); bloomSize();
  if (G && G.mode === 'end') endSpot();
}
function setHome() {
  G = { mode: 'home', t: 0, s: S0, th: 0, k: 0, air: null, v: 0, ip: 0, cg: 0, score: 0, got: 0, total: IT.filter(it => (it.t === 'm' || it.t === 'g') && !it.k).length, hits: 0, jumps: 0, combo: 0, mult: 1, pad: 0, hitT: 0, tilt: 0,
    cruise: V0, energy: 25, boostOn: false, fov: homeFov(), camP: new T3.Vector3(), pet: 0, portal: false, hints: {}, hl: [], hintT: 0, hintOff: 0,
    pl: null, fp: new T3.Vector3(), yaw: 0, pitch: 0, flyT: 0, pt: 0, inW: null, vw: null,
    time: 0, clock: false, tq: 0, lost: 0, age: 0, auto: false, idleT: 0, res: null, endC: null, ap: null, rsp: 0,
    ph: 0, tread: null, beat: 1, shield: false, shK: 0, shF: 0, shielded: 0 };   /* 15 Dec 2026, Treadmill: her beat, the speed your pace asks, the shield */
  if (el.time) el.time.textContent = fmtT(0);
  fwClear(); FOGW = 0;
  homeG.visible = true; hmotes.visible = true; hmotes.material.uniforms.mk.value = 1; tubeG.visible = true; aimS.visible = false; warp.visible = false; inner.visible = false; vdots.visible = vyou.visible = false; RUN.classList.remove('lr-view'); viewAsk = 0;
  CAM.near = .1; CAM.far = 3000;
  /* his water is one string from the first moment, never cut, and since 10 Dec 2026 all of it is there at Home already, with the
     rest of the ride's world past his window (Home is this world's own picture: paintHome), so the start changes nothing in view */
  picM.material.uniforms.fade.value = 1; jglow.material.opacity = 0; U.gs.value = -10; U.grow.value = C.len + 10; U.gEnd.value = 1e6; veil(1);   /* 10 Dec: the stream and the strings are there the whole time */
  jglow.position.set(JBASE.x, .04, JBASE.z);
  SC.fog.color.copy(fogC[0]); BL.k = .4; BL.vg = .25; BL.comp.uniforms.fl.value = 0; CAM.fov = homeFov(); CAM.updateProjectionMatrix();
  homeCam(0, CAM.position, CAM.quaternion); jelHome(0, 0);
  energyHud(false); giftHud();
  if (shS) shS.visible = false; jel.userData.beat = 1;
}
function jelHome(t, dt) {
  const bob = RM() ? 0 : Math.sin(t * 1.25) * .1, p = G.pet > 0 ? Math.sin((1 - G.pet) * 14) * G.pet * .12 : 0;
  jel.position.copy(JHOME); jel.position.y += bob;
  const pulse = RM() ? 1 : 1 + Math.sin(t * 2.6) * .03, h = JHH * JK * (1 + p);
  jel.scale.set(h * JAS * pulse * (1 - p * .5), h / pulse, 1); jel.material.rotation = RM() ? 0 : Math.sin(t * .7) * .05; jel.material.opacity = 1;
  jglow.material.opacity = .34 + (RM() ? 0 : Math.sin(t * 1.25) * .08) + p * .4;
  if (G.pet > 0) G.pet = Math.max(0, G.pet - dt * 1.4);
}
/* the companion starts where Home showed her: the same spot on the screen and the same size */
function placeStart(x, y, hpx) {
  /* 10 Dec: a real place in his home. Her own height (as she rides) seen as tall as Home showed her says how far away she is:
     small on the screen is far down the stream, so the camera has a real way to go to her */
  CAM.updateMatrixWorld(); const hn = 2.3 * JK, f = vh / (2 * Math.tan(CAM.fov * Math.PI / 360));
  const d = clamp(hn * f / Math.max(8, hpx), 3.5, PIC.za - 5);
  screenAt(x, y, d, jel.position);   /* exactly where Home showed her, even low over the water: the launch lifts her onto the string */
  const q = project(jel.position), h = Math.max(.3, hpx / q.px);
  jel.scale.set(h * JAS, h, 1); jel.material.rotation = 0;
  jglow.position.set(jel.position.x, .04, jel.position.z);
}

/* ---------- the loop ---------- */
/* a frame that lands while the page is hidden ends the loop (nothing draws for a screen that is off); back in the app the page calls
   resume(), so the ride goes on. Without it a ride you left for a moment could stand still, on the way home even with no button to press */
function kick() { if (!raf && on && !D.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function loop(now) {
  raf = 0; if (!on || D.hidden || !G) return;
  if (HOLD) { last = now; raf = requestAnimationFrame(loop); return; }   /* the gesture controller is open over the ride */
  if (!hooks.alive()) { hooks.lost(); return; }
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (G.mode === 'home') { G.t += dt; homeCam(G.t, CAM.position, CAM.quaternion); jelHome(G.t, dt); world3(dt, 0); }
  else step(dt);
  raf = requestAnimationFrame(loop);
}

/* the companion's tap: Home's bubbles burst into sparkles where they were, the water under her rises into a string and carries her
   along his stream, up through the arch into the cosmos */
function launch(spots) {
  G.mode = 'launch'; G.lt = 0; G.th = 0; G.k = 0; G.air = null; G.v = 0; G.ip = 0;
  END.classList.remove('on'); RUN.classList.remove('lr-fin'); HINT.style.opacity = 0; setScore(); PROG.style.width = '0%'; COMBO.classList.remove('on');
  /* the camera is where it was the frame before (Home's own, wherever you were looking); she takes the stream where she is */
  G.hp = CAM.position.clone(); G.hq = CAM.quaternion.clone(); G.fov0 = G.fov = CAM.fov;
  G.j0 = jel.position.clone(); G.h0 = jel.scale.y; G.splash = false;
  G.w0 = G.j0.clone(); G.w0.y = Math.min(G.j0.y, G.h0 * .3);   /* the water right under her (the surface is y 0), half in it */
  /* 27 Dec 2026: a race has one start line on both phones (S0), wherever she floated at Home; alone she takes the stream where she is */
  G.s = clamp(RACE ? S0 : -G.j0.z, 7, C.sp - 6);
  CAM.updateMatrixWorld(); const d = project(JHOME).d;
  (spots || []).forEach(p => pop(screenAt(p.x, p.y, d, PV), 6, CY));
}

const LT = () => RM() ? .8 : 1.5;
/* through the window (10 Dec: nothing is put away or shown: his home stays where it is, behind her, the whole ride). Out here at
   speed the ride takes its own sharpness (1.5 at most), in one frame nobody can see */
function portal() {
  G.portal = true; SND('portal');
  if (PRK > 1.5) { PRK = 1.5; try { size(); } catch (e) { } }
}
const CP = new T3.Vector3(), CQ = new T3.Quaternion(), F = {};
function step(dt) {
  /* 9 Dec 2026 (Emmanuel: "when I tilt my phone as I'm playing the game ... it looks squeezed"): an iPhone turned on its side can
     send its resize before the screen has its new shape (or none at all from the home-screen app), so the picture kept the old
     shape, stretched across the new one. Every frame (here, at the start of each ride frame) the ride's own size is checked against the screen it is drawn on. */
  if (G.mode !== 'home' && !G.leaving && RUN.clientWidth && RUN.clientHeight && (RUN.clientWidth !== vw || RUN.clientHeight !== vh)) size();
  G.t += dt; G.age += dt;
  /* Home was not this world's picture yet (the first tap before it was made, or reduced motion): the stream grows out through the
     arch and the rest comes up as she goes, not at a blink */
  const hg = homeK < 1 ? grown(dt) : 1;
  if (G.clock) clockTick(dt);
  respawnTick(dt);
  if (G.auto) autoTick(dt);
  extTick(dt);
  if (G.mode !== 'ride' && G.mode !== 'end' && shS.visible) { shS.visible = false; G.shK = 0; }   /* the shield is the ride's (never in a world, the galaxy or her eyes) */
  jel.userData.beat = G.beat;   /* her body's swim stroke (jelly-home.js rideBody) */
  if (AUTO && END.classList.contains('on')) { AUTO.idle += dt; if (AUTO.idle > 9) showEnd(false); }
  if (AUTO && !AUTO.gone && (AUTO.sign += dt) > SIGN_S) signGone(true);   /* the sign has said it: from here the picture is only the ride */
  const flu = BL.comp.uniforms.fl; if (flu.value > 0) flu.value = Math.max(0, flu.value - dt * 2.6);
  if (G.mode === 'launch') {
    /* 10 Dec 2026 (Emmanuel: "There's no cut, there's no edit, it's just the camera moving"): she slips onto the stream where she
       is and it carries her off; the camera turns to her, leaves Home's eye and flies after her, down his stream and out through
       the arch. One move: no flash, no jump to another camera, nothing hidden or shown. When the camera is behind her it simply
       is the ride's camera. */
    G.lt += dt; const u = clamp(G.lt / LT(), 0, 1), e = ease5(u);
    G.v = V0 * ease(Math.min(1, u * 1.15)); G.s += G.v * dt;
    /* 13 Dec 2026 (Emmanuel: "it flies off ... and then it gets into the stream ... It should be obviously from the water into the
       stream"): she first dips down into the water right under where Home showed her (a splash), and the water carries her onto the
       string; she never flies through the air to it */
    jellyAt(G.s, JP);
    const dv = ease(clamp(u / .24, 0, 1)), ont = ease(clamp((u - .2) / .36, 0, 1));
    jel.position.lerpVectors(G.j0, G.w0, dv).lerp(JP, ont);
    if (!G.splash && u >= .24) { G.splash = true; pop(G.w0, 16, CY); SND('jump'); }
    const wake = u < .18 ? Math.sin(u / .18 * Math.PI) * .08 : 0, h = lerp(G.h0, 2.3 * JK, ease(clamp(u / .5, 0, 1)));
    jel.scale.set(h * JAS * (1 + wake), h * (1 - wake), 1); jel.material.rotation = 0; jel.material.opacity = 1;
    const k = ease(clamp(G.lt / .5, 0, 1)), go = ease5(clamp((G.lt - .12) / (LT() * .86), 0, 1));
    jellyAt(G.s + 10, LK); tmp.copy(jel.position).lerp(LK, .35); tmp.y += h * .1;
    DUM.position.copy(G.hp); DUM.up.set(0, 1, 0); DUM.lookAt(tmp); QQ.copy(G.hq).slerp(DUM.quaternion, k);
    rideCam(LEAD.back, LEAD.h, LEAD.ahead, LEAD.la, CP, CQ);
    CAM.position.lerpVectors(G.hp, CP, go); CAM.quaternion.copy(QQ).slerp(CQ, go);
    G.fov = lerp(G.fov0, RM() ? 70 : clamp(58 + G.v * .45, 66, 92), go); CAM.fov = G.fov; CAM.updateProjectionMatrix();
    BL.k = lerp(.4, BLOOM, e) * hg; BL.vg = lerp(.25, .55, e) * hg;
    if (go >= 1) {
      G.mode = 'ride'; G.t = 0; G.clock = true; G.jp0 = null; G.camP.copy(CAM.position);
      /* 15 Dec 2026: steered by the camera (Head, Hand, Treadmill...: ride-hands-free.js) nobody swipes, so no swipe hint; its own pill says how */
      if (!ext.on) hint(TX.steer, 2.6);
    }
    rivalTick(dt);   /* 27 Dec 2026: the friend is on the stream from the first second, while the water still carries you to it */
    world3(dt, 0); return;
  }
  if (viewAsk && (G.mode === 'view' || performance.now() > viewAsk || enterView())) viewAsk = 0;
  if (G.mode === 'view') { hintTick(); viewTick(dt); world3(dt, zoneAt(G.s)); return; }
  if (G.mode === 'homing') { homingTick(dt); return; }
  if (G.mode === 'pov') { hintTick(); povTick(dt); return; }
  if (G.mode === 'pull' || G.mode === 'fly') { hintTick(); if (G.mode === 'pull') { wayTick(null); pullTick(dt); } else flyTick(dt); if (G.mode === 'ride') inner.visible = false; else innerTick(); world3(dt, zoneAt(G.s)); return; }
  const fr = frameAt(G.s, F), ride = G.mode === 'ride';
  hintTick();
  if (ride && !G.leaving) {
    const free = sstep(C.sp - 4, C.sp + 22, G.s);   /* on his flat stream you ride straight; past the window, all the way round */
    if (!G.air || G.air.hop) G.th = wrapA(G.th * (1 - (1 - free) * Math.min(1, dt * 6)) + (drag.dx * 5.6 + key.dx * dt * 3.4) * free);
    drag.dx = 0;
    const bfree = BD && !G.auto;   /* her own birthday: no limit (BDAY) */
    G.cruise = clamp(G.cruise + key.dy * dt * (bfree ? 48 : 24), VMIN, bfree ? BDAY.vmax : VMAX);
    const boost = (hold.n > 0 || key.b) && G.energy > .5;
    if (boost && !bfree) G.energy = Math.max(0, G.energy - dt * 20);
    G.boostOn = boost; G.pad = Math.max(0, G.pad - dt); G.hitT = Math.max(0, G.hitT - dt);
    /* your speed: the speed you swiped to (on the treadmill: the speed your pace asks, extTick), more downhill, and on top the boost,
       stronger the more energy you caught */
    const tgt = (G.tread != null ? G.tread : G.cruise) - fr.d.y * 8 + (boost ? 16 + G.energy * .5 : 0) + (G.pad > 0 ? 20 : 0);
    /* her birthday: a full pace on the treadmill reaches BDAY.tread instead of PACE.v1, and nothing goes past BDAY.top (the picture keeps up) */
    const tgB = bfree ? Math.min(tgt + (G.tread != null ? (G.tread - PACE.v0) * (BDAY.tread - PACE.v1) / (PACE.v1 - PACE.v0) : 0), BDAY.top) : tgt;
    G.v += (tgB - G.v) * Math.min(1, dt * (G.v < tgB ? (boost ? 3 : 1.5) : 2)); if (!isFinite(G.v)) G.v = V0;
    const s0 = G.s; G.s += G.v * dt;
    airTick(dt);
    if (!G.air && G.k > 0 && G.s > STR[G.k].s1 - 36) startJump(0);     /* a string flowing back in: the jelly hops home */
    touch(s0, G.s); growCells();
    PROG.style.width = (clamp((G.s - S0) / (C.finish - S0), 0, 1) * 100).toFixed(1) + '%';
    energyHud(boost);
    if (!G.hints.speed && G.t > 6 && G.tread == null) { G.hints.speed = 1; hint(TX.speed, 3, 'speed'); }   /* on the treadmill your pace is the speed: no swipes to tell */
    if (!G.hints.shield && G.shield) { G.hints.shield = 1; hint(TX.shield, 2.6, 'shield'); }
    if (bfree && !G.hints.bday && G.t > 3.4) { G.hints.bday = 1; hint(TX.bday, 3, 'bday'); }
    /* Christmas week: the white bubble is coming up beside the stream: say that it can be tapped (and it was seen: cave-gifts.js reached) */
    if (XM.w && !G.hints.xbub && G.portal && !G.auto && G.s > XM.s - 520 && G.s < XM.s + 30 && G.t > (G.xt || 0)) { G.xt = G.t + .4; if (bubbleInView()) { G.hints.xbub = 1; hintsDrop(); hint(TX.xbub, 3.6, 'xbub'); try { W.LowiCaveGifts.reached(); } catch (e) { } } }
    if (!G.hints.cell && C.cell1 > G.s && C.cell1 - G.s < 80) { G.hints.cell = 1; hint(TX.cell, 2.6, 'cell'); }
    if (!G.hints.boost && G.energy >= 50) { G.hints.boost = 1; hint(TX.boost, 2.6, 'boost'); }
    if (!G.hints.galaxy && G.hints.planet && G.t > 40) { G.hints.galaxy = 1; hint(COARSE() ? TX.galaxy : TX.galaxyW, 3.2, 'galaxy'); }
    if (!G.hints.planet && G.portal && G.s > C.sp + 120 && G.t > G.pt) { G.pt = G.t + .5; if (planetInView()) { G.hints.planet = 1; hint(TX.planet, 3.2, 'planet'); } }
    if (G.s >= C.finish) finish();
  } else if (G.mode === 'end') {
    G.endT += dt; G.s = G.endS + 40 * (1 - Math.exp(-G.endT * .9)); G.v = 0; endTick(dt);
  } else G.s += G.v * dt;
  jellyAt(G.s, JP); jel.position.copy(JP);
  G.tilt = lerp(G.tilt, clamp((drag.on ? drag.last : 0) + key.dx, -1, 1) * -.32, Math.min(1, dt * 8)); drag.last *= .9;
  /* her beat: faster the faster you go on the treadmill (G.beat, extTick), and her body's swim stroke with it (jelly-home.js rideBody reads userData.beat) */
  G.ph = (G.ph + dt * 7 * G.beat) % (TAU * 100);
  const pulse = 1 + Math.sin(G.ph) * .04 * Math.sqrt(G.beat), stretch = G.boostOn ? 1.1 : 1; jel.scale.set(2.3 * JK * JAS * pulse / stretch, 2.3 * JK / pulse * stretch, 1); jel.material.rotation = G.tilt;
  jel.material.opacity = G.hitT > 0 ? .55 + .45 * Math.cos(G.hitT * 40) : 1;
  rivalTick(dt);
  /* the camera rides behind, rolling with you round the string; at the end it settles into a slow turn round her (endCam) */
  const fast = clamp((G.v - V0) / 50, 0, 1), ck = camK(), fin = G.mode === 'end';
  if (fin) endCam(dt, CP, CQ); else rideCam(RIDE.back + fast * 1.2, lerp(LEAD.h, RIDE.h, ck), lerp(LEAD.ahead, RIDE.ahead, ck), lerp(LEAD.la, RIDE.la, ck), CP, CQ);
  if (G.jp0) G.camP.add(tmp.subVectors(JP, G.jp0)); else G.jp0 = new T3.Vector3();   /* carried along with the jelly: no lag that grows with speed */
  G.jp0.copy(JP); G.camP.lerp(CP, 1 - Math.exp(-dt * (fin ? 2.4 : 12))); CAM.position.copy(G.camP);
  if (shake > 0) { CAM.position.addScaledVector(tmp.set(rnd() - .5, rnd() - .5, rnd() - .5), shake * .5); shake = Math.max(0, shake - dt * 2.2); }
  CAM.quaternion.slerp(CQ, 1 - Math.exp(-dt * (fin ? 2.4 : G.air && !G.air.hop ? 9 : 14)));
  const fov = RM() ? 70 : clamp(58 + G.v * .45, 66, 92); G.fov = lerp(G.fov, fov, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  BL.k = lerp(BL.k, fin ? BLOOM * .9 : BLOOM + fast * .1, Math.min(1, dt * 2)); BL.vg = .55;
  shieldTick(dt);
  aimTick(); warpTick(dt, RM() ? 0 : clamp((G.v - 42) / 30, 0, 1));
  if (!G.portal && CAM.position.z < -PIC.za - 2) portal();
  world3(dt, zoneAt(G.s));
}
/* 15 Dec 2026, Treadmill: the shield, while the weights are held up: a little ahead of her, so she is in front of it from the camera
   behind her, a ring of light round her. It rises and falls in a moment and flashes when a red cell bounces off it; it breathes
   gently (still under Reduce Motion) */
function shieldTick(dt) {
  const want = G.shield && G.mode === 'ride' ? 1 : 0;
  G.shK += (want - G.shK) * Math.min(1, dt * (want ? 7 : 5)); G.shF = Math.max(0, G.shF - dt * 2.5);
  const show = G.shK > .02; if (shS.visible !== show) shS.visible = show; if (!show) return;
  SHV.set(0, 0, -1).applyQuaternion(CAM.quaternion);
  shS.position.copy(jel.position).addScaledVector(SHV, 2.4);
  const k = 2.3 * JK * (1.3 + G.shF * .2) * (RM() ? 1 : 1 + Math.sin(G.t * 4) * .025) * (.85 + .15 * G.shK);
  shS.scale.set(k, k, 1); shS.material.opacity = Math.min(1, G.shK * (.8 + G.shF * .6));
}
/* the ring that shows where a jump would land */
function aimTick() {
  const j = G.mode === 'ride' && !G.air ? jumpTarget() : -1;
  aimS.visible = j >= 0; if (j < 0) return;
  if (j && !G.hints.jump) { G.hints.jump = 1; hint(TX.jump, 2.8, 'jump'); }
  offC(G.k, G.s, O1); offC(j, G.s + 6, O2); const f = frameAt(G.s + 6, F2), th1 = Math.atan2(O1.x - O2.x, O1.y - O2.y);
  nAt(f, th1, tmpN); aimS.position.copy(f.p).addScaledVector(f.r, O2.x).addScaledVector(f.u, O2.y).addScaledVector(tmpN, O2.r + .15);
  const k = 2.4 + Math.sin(G.t * 8) * .25; aimS.scale.set(k, k, 1);
}
function warpTick(dt, k) {
  warp.visible = k > .02; if (!warp.visible) return;
  warp.material.opacity = k; warp.position.copy(CAM.position); warp.quaternion.copy(CAM.quaternion);
  const pa = warp.geometry.attributes.position;
  warp.userData.d.forEach((d, i) => {
    d.z += G.v * dt * 1.3; if (d.z > 2) { d.z -= 66; d.a = rnd() * TAU; d.r = 2.2 + rnd() * 6; }
    const x = Math.cos(d.a) * d.r, y = Math.sin(d.a) * d.r; pa.setXYZ(i * 2, x, y, d.z); pa.setXYZ(i * 2 + 1, x, y, d.z - d.l * (.5 + k));
  });
  pa.needsUpdate = true;
}
/* what the jelly touched between two frames: light, bubbles, arrows, bad cells; in a jump across it touches nothing */
function touch(s0, s1) {
  while (G.ip < IT.length && IT[G.ip].s < s0 - 2) G.ip++;
  const h = G.air ? (G.air.hop ? G.air.h : 99) : 0;
  for (let i = G.ip; i < IT.length && IT[i].s <= s1 + 1.2; i++) {
    const it = IT[i]; if (it.got || it.k !== G.k) continue;
    const da = Math.abs(wrapA(it.th - G.th));
    if (it.t === 'x') {
      if (it.s >= s0 - .7 && it.s <= s1 + .7 && da < .38 && h < 1.25 && G.hitT <= 0) hit(it);
    } else if (it.s >= s0 - 1.2 && h < 1.1) {
      if (it.t === 'p') { if (da < .5) { it.got = true; it.gt = G.age; G.pad = 1.8; shake = .25; SND('pad'); pop(jel.position, 22, GO, tmpN.copy(F.d).multiplyScalar(G.v)); } }
      else if (da < .42) catchIt(it);
    }
  }
}
function catchIt(it) {
  it.got = true; it.gt = G.age; G.combo++; SND('catch', it.t, G.combo);
  const m = G.combo >= 24 ? 3 : G.combo >= 10 ? 2 : 1;
  if (m !== G.mult) { G.mult = m; COMBO.textContent = '×' + m; COMBO.classList.toggle('on', m > 1); COMBO.classList.remove('pump'); void COMBO.offsetWidth; COMBO.classList.add('pump'); }
  if (it.t === 'b') { G.score += 5 * m; G.energy = Math.min(100, G.energy + 16); it.sp.visible = false; pop(it.sp.position, 40, GO, tmpN.copy(F.d).multiplyScalar(G.v * .8)); shake = .2; }
  else {
    G.got++; G.score += (it.t === 'g' ? 2 : 1) * m; G.energy = Math.min(100, G.energy + (it.t === 'g' ? 5 : 2.5));
    const a = motes.geometry.attributes.position; pop(tmp.fromBufferAttribute(a, it.i), 7, it.t === 'g' ? GO : [1, .82, .4], tmpN.copy(F.d).multiplyScalar(G.v * .85)); a.setXYZ(it.i, 0, -9999, 0); a.needsUpdate = true;
  }
  setScore();
}
function hit(it) {
  it.got = true; it.gt = G.age;
  cellM.setMatrixAt(it.ci, M4.makeScale(0, 0, 0)); cellM.instanceMatrix.needsUpdate = true;
  const ga = cellGlow.geometry.attributes.position; tmp.fromBufferAttribute(ga, it.ci); ga.setXYZ(it.ci, 0, -9999, 0); ga.needsUpdate = true;
  /* 15 Dec 2026, Treadmill (Emmanuel: "these red things ... don't hurt you as long as you've got the weights in front of you"): with the
     shield up it bounces off with a spark and a flash of the shield: no bump, no light lost, her speed and her run of catches kept */
  if (G.shield) { G.shielded++; G.shF = 1; SND('hit', true); pop(tmp, 30, CY, tmpN.copy(F.d).multiplyScalar(G.v * .4)); shake = Math.max(shake, .12); return; }
  if (G.boostOn || G.pad > 0) { G.score += 1; setScore(); SND('hit', true); pop(tmp, 34, RE, tmpN.copy(F.d).multiplyScalar(G.v * .7)); shake = Math.max(shake, .3); return; }   /* flying fast you smash straight through */
  G.hits++; G.combo = 0; G.v *= .5; G.hitT = .9; shake = RM() ? .15 : .7; SND('hit', false);
  /* like a bump in Mario, some of the light she carries spills out (7 Dec 2026, Emmanuel: "when you hit one of those red stuff, that
     should actually make you lose like a couple of coins"): 3, and one more for every 500 she carries */
  const lose = Math.min(G.score, 3 + Math.floor(G.score / 500));
  if (lose > 0) { G.score -= lose; G.lost += lose; setScore(); spill(lose); }
  if (G.mult > 1) { G.mult = 1; COMBO.classList.remove('on'); }
  pop(tmp, 34, RE);
  HURT.classList.add('on'); setTimeout(() => HURT.classList.remove('on'), 90);
  if (navigator.vibrate && !RM()) try { navigator.vibrate(35); } catch (e) { /* not allowed */ }
}
/* hints come one after another, never on top of each other */
function hint(t, secs, key) { G.hl.push([t, secs, key]); hintTick(); }
/* off on a flight, or back on a stream: what was still waiting is not said now (it comes again when it fits), what shows goes */
function hintsDrop() { G.hl.forEach(h => { if (h[2]) G.hints[h[2]] = 0; }); G.hl = []; if (G.hintT) { G.hintT = 0; G.hintOff = G.t; HINT.style.opacity = 0; } }
function hintTick() {
  if (G.hintT && G.t > G.hintT) { G.hintT = 0; G.hintOff = G.t; HINT.style.opacity = 0; }
  if (!G.hintT && G.hl.length && G.t - G.hintOff > .5) { const h = G.hl.shift(); HINT.textContent = h[0]; HINT.style.opacity = 1; G.hintT = G.t + h[1]; }
}
const setScore = () => { el.score.innerHTML = ICON.light + '<span>' + (G ? G.score : 0) + '</span>'; };
function energyHud(boost) {
  if (!EN) return;
  const e = Math.round(G.energy);
  if (e !== EN._e) { EN._e = e; EN.querySelector('b').style.width = e + '%'; }
  if (boost !== EN._b) { EN._b = boost; EN.classList.toggle('go', boost); }
}
const CY = [.6, 1, 1], GO = [1, .85, .55], RE = [1, .32, .5];
function pop(at, n, c, base) {
  const pa = pops.geometry.attributes.position, ca = pops.geometry.attributes.color;
  for (let k = 0, i = 0; i < popData.length && k < n; i++) {
    const d = popData[i]; if (d.l > 0) continue; k++;
    d.l = 1; d.v.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(3 + rnd() * 7); if (base) d.v.add(base);
    pa.setXYZ(i, at.x, at.y, at.z); const w = rnd() < .25 ? 1 : 0; ca.setXYZ(i, lerp(c[0], 1, w), lerp(c[1], 1, w), lerp(c[2], 1, w));
  }
  pa.needsUpdate = ca.needsUpdate = true;
}
/* the garden's colour drops, every frame from Home's own (home-stream.js tint()); none while the ride draws Home's background (bg) */
function homeTints(bg) {
  let t = null; try { t = !bg && W.LowiHomeStream && W.LowiHomeStream.tint ? W.LowiHomeStream.tint({}) : null; } catch (e) { t = null; }
  const put = (u, v) => { if (v && !bg) u.value.set(v[0], v[1], v[2], v[3]); else u.value.w = 0; };
  put(U.uTw, t && t.water); put(U.uTs, t && t.stone); put(U.uTv, t && t.leaf);
  U.uTk.value = t && !bg ? +t.kind || 0 : 0;
}
/* what lives around you: bursts and the haze of the part you are in (far out is the world's own galaxy: skyPass) */
function world3(dt, z, bg) {
  const pa = pops.geometry.attributes.position; let any = false;
  popData.forEach((d, i) => { if (d.l <= 0) return; any = true; d.l -= dt * 1.8; d.v.multiplyScalar(1 - dt * .8); pa.setXYZ(i, pa.getX(i) + d.v.x * dt, pa.getY(i) + d.v.y * dt, pa.getZ(i) + d.v.z * dt); if (d.l <= 0) pa.setXYZ(i, 0, -9999, 0); });
  if (any) pa.needsUpdate = true;
  fwTick(dt);
  const f = Math.min(1, dt * 1.1), fw = G && (G.mode === 'fly' || G.mode === 'pull' || G.mode === 'view') ? 1 : 0;
  FOGW += (fw - FOGW) * Math.min(1, dt * (fw ? .8 : 1.5)); SC.fog.near = 34 + 146 * FOGW; SC.fog.far = 230 + 1370 * FOGW;   /* out among the worlds the streams show from far off */
  SC.fog.color.lerp(fogC[z], f); U.fogC.value.copy(SC.fog.color); U.fogN.value = SC.fog.near; U.fogF.value = SC.fog.far;
  if (!bg) { SND('zone', z); if (G) SND('tick', G.v, G.boostOn); }
  homeTints(bg); if (propG) propG.visible = !bg;
  if (XM.fl && XM.fl.visible) { XM.fl.geometry.setDrawRange(0, bg ? 150 : 360); const fu = XM.fl.material.uniforms; fu.k.value = bg ? .85 : 1; fu.box.value = bg ? 13 : 30; fu.fall.value = bg ? .4 : 1; }   /* Christmas week: it snows; at Home (bg) gently */
  U.time.value += dt; picM.material.uniforms.uT.value = HT.t0 + U.time.value - HT.u0; SKY.f = Math.min(1, SKY.f + dt * 1.2);
  { const dh = CAM.position.distanceTo(HC), sk = 1 - sstep(PIC.za - 8, PIC.za + 9, dh); picM.material.uniforms.uDrop.value = DROPS * (1 - sstep(1.5, 7, dh));   /* his drops are worked out round Home's eye: they thin out as the camera leaves it */
    picS.visible = sk > .01; picS.material.uniforms.fade.value = sk * picM.material.uniforms.fade.value; picM.material.uniforms.outK.value = sstep(PIC.za - 6, PIC.za + 12, dh);
    /* his stones and plants stand where Home shows them: inside the home they are drawn over its coarse depth picture as Home draws them (else a rock skin hides the script stone), from outside behind it */
    if (propG) { const dtst = sk < .5; for (const o of propG.children) if (o.material.depthTest !== dtst) { o.material.depthTest = dtst; o.material.needsUpdate = true; } } }
  draw(bg);
}
/* ---------- Home in the game (10 Dec 2026, Emmanuel: "the water slide appears from nowhere. But the water slide should be there the
   whole time. Why can't you just make it so that the home and the world are the same? ... I want the interface to be the game ...
   There's no cut, there's no edit, it's just the camera moving"). While Home shows his home, this world draws it, every frame, into
   Home's own canvas (the page's world asks: paintHome): his home in 3D, the stream running out through the arch, the galaxy's
   strings beyond it. The camera is Home's own (where you look, how far you zoomed, its breath). So when she takes the stream nothing
   is swapped in: the world is already there and only the camera moves. ---------- */
const PSZ = new T3.Vector2(), PDB = new T3.Vector2(), PCC = new T3.Color(); let pkey = '', homeK = 0;
function grown(dt) {
  homeK = Math.min(1, homeK + dt / 1.5); const k = ease(homeK); veil(k);
  U.grow.value = homeK >= 1 ? C.len + 10 : lerp(C.sp + 2, Math.min(C.len + 10, C.sp + 700), k * k); hmotes.visible = k > .01; hmotes.material.uniforms.mk.value = k;
  return k;
}
function viewCam(v) {
  const e = v.eo || [0, 0, 0];
  CAM.position.set(HC.x + e[0], HC.y + e[1], HC.z + e[2]);
  CAM.quaternion.setFromAxisAngle(UPV, -v.yaw).multiply(QR.setFromAxisAngle(X1, v.pitch));
  CAM.fov = 2 * Math.atan(v.tanY) * 180 / Math.PI; CAM.updateProjectionMatrix();
}
function paintHome(dt, v) {
  if (on || !G || !v) return false;
  if (G.mode !== 'home') setHome();
  R3.getSize(PSZ); R3.getDrawingBufferSize(PDB);
  const key = PSZ.x + 'x' + PSZ.y + ':' + PDB.x + 'x' + PDB.y;
  if (key !== pkey) { pkey = key; vw = Math.max(1, PSZ.x); vh = Math.max(1, PSZ.y); CAM.aspect = vw / vh; bloomSize(); if (!BL.out) BL.out = new T3.WebGLRenderTarget(2, 2, { depthBuffer: false }); BL.out.setSize(PDB.x, PDB.y); }
  G.t += dt; viewCam(v); jglow.material.opacity = 0;   /* she is Home's own body here: no glow on the water where she is not */
  /* the first second and a half after this world is made (Home opened a moment ago on its own picture of the same home): the
     stream runs out through the arch into the galaxy and the strings and the glow come up, instead of all being there at a blink */
  if (homeK === 0) SKY.f = SET.sky ? clamp(SET.sky(), 0, 1) : 1;   /* the galaxy comes up from where Home's own picture had it */
  DROPS = SET.drops ? SET.drops() : 1;
  if (homeK < 1) { const k = grown(dt); BL.k = .4 * k; BL.vg = .25 * k; }
  HT.t0 = (SET.time ? SET.time() : 0) - dt; HT.u0 = U.time.value;   /* his water is Home's own, to the frame */
  const ca = R3.getClearAlpha(); R3.getClearColor(PCC); R3.setClearColor(0x02060d, 1);
  try { world3(dt, 0, true); } finally { R3.setRenderTarget(null); R3.autoClear = true; R3.setClearColor(PCC, ca); }
  return BL.out.texture;
}
/* ---------- the way home, and the way out (10 Dec 2026, Emmanuel: "the home is in the game, so that when he swims towards the stream,
   there's no interruption. He could even fly out. There's no difference from me being outside of the home or inside of the home ...
   it's just the camera moving") ----------
   Home: from wherever she is (the X, Back, or flying in through the arch herself) the camera draws back to Home's own eye and view
   while she swims to her place in front of it; the last frame is the one Home's own picture carries on from. No light, no cut.
   Out: a touch on the open sky from Home and she flies out of the home there, free, the camera leaving Home's eye to follow her. */
const inHome = p => Math.abs(p.x) < 9 && p.y > -1 && p.y < 15 && p.z < -3 && p.z > -(PIC.za - 6);
const HM_E = new T3.Vector3(), HM_Q = new T3.Quaternion(), HM_P = new T3.Vector3(), HM_I = new T3.Quaternion();
function goHome(v, spot, done, re) {
  if (!G || !on || !v) return false;
  if (G.mode === 'homing') {   /* the X on the way back to the start (Again, the autoplay's next ride): the same flight ends at Home instead */
    const m = G.hm; if (!m || !m.re || re || !done) return false;
    autoOff(); END.classList.remove('on'); m.re = false; m.auto = false; m.done = done; return true;
  }
  if (G.mode === 'view') { RUN.classList.remove('lr-view'); vdots.visible = vyou.visible = false; G.vw = null; }
  if (G.mode === 'pov') { picM.material.uniforms.keepK.value = 0; RUN.classList.remove('lr-pov'); jel.visible = true; jel.material.opacity = 1; joy.id = null; joyPaint(); G.pv = null; }   /* out of her eyes: she is there again, where you were */
  if (!re) autoOff();
  hintsDrop(); END.classList.remove('on'); aimS.visible = false; warp.visible = false; inner.visible = false; if (WAY) WAY.hidden = true; viewAsk = 0; G.air = null; G.boostOn = false; G.clock = false;
  /* where Home will show her and how tall: the same spot on the screen, as far away as her riding height asks */
  const p0 = CAM.position.clone(), q0 = CAM.quaternion.clone(), f0 = CAM.fov;
  viewCam(v); CAM.updateMatrixWorld(); HM_P.copy(CAM.position); HM_Q.copy(CAM.quaternion);
  const f1 = CAM.fov, hn = 2.3 * JK, fpx = vh / (2 * Math.tan(f1 * Math.PI / 360)), hpx = Math.max(8, spot ? spot.h : vh * .2);
  screenAt(spot ? spot.x : vw / 2, spot ? spot.y : vh * .45, clamp(hn * fpx / hpx, 3.5, PIC.za - 5), HM_E);
  CAM.position.copy(p0); CAM.quaternion.copy(q0); CAM.fov = f0; CAM.updateProjectionMatrix();
  const far = p0.distanceTo(HM_P);
  G.hm = { t: 0, T: RM() ? .8 : clamp(1.1 + far / 420, 1.3, 3), p0, q0, f0, f1, n0: CAM.near, r0: CAM.far, j0: jel.position.clone(), h0: jel.scale.y, w0: jel.scale.x, h1: hn, done, re: !!re, auto: false };
  /* she stays in the picture the whole way: her place is kept in the camera's own view, gliding from where she is on the screen to
     where Home shows her, however the camera turns (in the world alone she slid out of sight in the middle of the flight) */
  G.hm.c0 = jel.position.clone().sub(p0).applyQuaternion(HM_I.copy(q0).invert()); G.hm.c1 = HM_E.clone().sub(HM_P).applyQuaternion(HM_I.copy(HM_Q).invert());
  G.hm.cs = G.hm.c0.z < -1.5;   /* (in front of the camera, that is: from behind it she takes the straight way through the world) */
  G.mode = 'homing'; G.leaving = true; G.v = 0; homeG.visible = true;
  if (PR0 && PRK !== PR0) { PRK = PR0; try { size(); } catch (e) { } }   /* Home's own sharpness again now, far out and moving, not in the frame she lands */
  return true;
}
function homingTick(dt) {
  const m = G.hm; m.t += dt; const u = clamp(m.t / m.T, 0, 1), e = ease5(u);
  CAM.position.lerpVectors(m.p0, HM_P, e); CAM.quaternion.copy(m.q0).slerp(HM_Q, ease(clamp(u * 1.35, 0, 1)));
  G.fov = lerp(m.f0, m.f1, e); CAM.fov = G.fov; CAM.near = lerp(m.n0, .1, e); CAM.far = lerp(m.r0, 3000, e); CAM.updateProjectionMatrix();
  if (m.cs && u < 1) jel.position.lerpVectors(m.c0, m.c1, e).applyQuaternion(CAM.quaternion).add(CAM.position); else jel.position.lerpVectors(m.j0, HM_E, e);
  const h = lerp(m.h0, m.h1, e); jel.scale.set(lerp(m.w0, m.h1 * JAS, e), h, 1); jel.material.rotation *= 1 - e; jel.material.opacity = 1;
  BL.k = lerp(BL.k, .4, e); BL.vg = lerp(BL.vg, .25, e); BL.comp.uniforms.fl.value = 0;
  warpTick(dt, 0);
  FOGW = Math.min(FOGW, 1 - e); SC.fog.color.lerp(fogC[0], e * e);   /* the air is Home's again by the time she lands */
  world3(dt, 0);
  if (u >= 1) { const d = m.done; G.hm = null; G.mode = 'home'; G.leaving = false; if (d) d(m); }
}
function flyOut(f) {
  G.mode = 'fly'; G.th = 0; G.k = 0; G.air = null; G.v = 3; G.ip = 0; G.clock = true; G.out = false; G.jp0 = null;
  END.classList.remove('on'); RUN.classList.remove('lr-fin'); HINT.style.opacity = 0; setScore(); PROG.style.width = '0%'; COMBO.classList.remove('on');
  G.fp.copy(jel.position); G.camP.copy(CAM.position); G.fov = CAM.fov;
  const lo = f.lon * Math.PI / 180, la = f.lat * Math.PI / 180;
  tmp.set(Math.cos(la) * Math.sin(lo), Math.sin(la), -Math.cos(la) * Math.cos(lo)).multiplyScalar(170).add(HC).sub(G.fp).normalize();
  G.yaw = Math.atan2(tmp.x, -tmp.z); G.pitch = clamp(Math.asin(clamp(tmp.y, -1, 1)), -1.2, 1.2);
  G.flyT = G.t + 2.4; G.fly0 = G.t;   /* his own stream runs out through the arch beside her: it does not take her until she is well out */
  G.hints.fly = 1; hint(TX.fly, 3.6, 'fly');
}

/* ---------- through her eyes (10 Dec 2026, Emmanuel: "a way where I can change the camera's perspective to POV, so that I am now
   controlling my companion and seeing through its eyes ... move around the cave in every corner, through every pit, to every
   angle"). The camera becomes her eyes where she is and you swim her through his home: the stick at the bottom left (it appears where
   your thumb lands in the lower left) swims forward or back and turns; a swipe anywhere else turns her (sideways) and lifts her or
   lets her sink (up or down); keys: arrows or WASD, Space up, Shift down. Play without hands steers too (left and right turn, the
   fast move swims ahead, the slow move back). His home is Home's panorama pushed out to its depth (makeHome), so she can go
   anywhere inside it: wherever its wall is in a direction (FARD), she stops POV.WALL short of it and slides along, and never goes
   under his water or out through the arch. Your plants and letter stones (setProps) stand where they stand, close enough to see.
   The X, Escape or Back takes her home: the camera draws back out of her eyes to Home's own place, and she is there again.
   No points, no XP (AGENTS.md). ---------- */
const POV = { V: 3.2, TURN: 1.7, LIFT: 2.2, WALL: .55, FLOOR: .32, R: PIC.za - 6, FOV: 72, ACC: 3.5, KEEP: 4 };
const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
/* where she can be: inside his home, POV.WALL short of what the panorama saw in her direction, over his water, before the arch.
   p is moved there; returns the way out (unit, from the eye) when it was outside, else null */
function povKeep(p, out) {
  if (p.y < POV.FLOOR) p.y = POV.FLOOR;
  const rx = p.x - HC.x, ry = p.y - HC.y, rz = p.z - HC.z, r = Math.hypot(rx, ry, rz); if (r < 1e-4 || !FARD) return null;
  const dx = rx / r, dy = ry / r, dz = rz / r, lon = Math.atan2(dx, -dz), lat = Math.asin(clamp(dy, -1, 1));
  const lim = Math.max(.3, Math.min(POV.R, FARD(lon, lat, dy) - POV.WALL));
  if (r <= lim) return null;
  p.set(HC.x + dx * lim, Math.max(POV.FLOOR, HC.y + dy * lim), HC.z + dz * lim);
  return (out || new T3.Vector3()).set(dx, dy, dz);
}
function povIn() {
  G.mode = 'pov'; G.clock = false; G.air = null; G.v = 0;
  END.classList.remove('on'); RUN.classList.remove('lr-fin'); RUN.classList.add('lr-pov'); setScore(); PROG.style.width = '0%'; COMBO.classList.remove('on');
  /* her eyes start where Home shows her, looking where Home looks */
  CAM.updateMatrixWorld(); DUM.quaternion.copy(CAM.quaternion); tmp.set(0, 0, -1).applyQuaternion(CAM.quaternion);
  G.pv = { p: jel.position.clone(), v: new T3.Vector3(), yaw: Math.atan2(tmp.x, -tmp.z), pitch: 0, lift: 0, h0: jel.scale.y, w0: jel.scale.x };
  G.pv.p.y = Math.max(G.pv.p.y, 1.1); povKeep(G.pv.p); G.fov = CAM.fov;   /* her eyes a little over the water, never in it */ jel.visible = false; joy.id = null;
  G.hints.pov = 1; hint(COARSE() ? TX.pov : TX.povKeys, 5, 'pov');
}
function povTick(dt) {
  const g = G.pv, hf = ext.on && !G.leaving;
  /* turning: the stick, the keys, a sideways swipe, the camera's left and right */
  const jx = joy.id != null ? joy.x : 0, jy = joy.id != null ? -joy.y : 0;
  g.yaw = wrapA(g.yaw + (jx * POV.TURN + key.dx * POV.TURN) * dt + drag.dx * 3.2);
  g.lift = clamp(g.lift - drag.dy * 9, -1.5, 1.5); drag.dx = drag.dy = 0;
  const fwd = clamp(jy + key.dy + (hf ? (ext.go ? 1 : ext.slow ? -1 : 0) : 0), -1, 1);
  const upk = (key.up ? 1 : 0) - (key.down ? 1 : 0);
  /* where she swims: ahead (level with the water), up or down; she eases into it and out of it */
  const cy = Math.cos(g.yaw), sy = Math.sin(g.yaw);
  tmp.set(sy * fwd * POV.V, (g.lift + upk) * POV.LIFT, -cy * fwd * POV.V);
  g.v.lerp(tmp, 1 - Math.exp(-dt * POV.ACC)); g.lift *= Math.exp(-dt * 2.2);
  g.p.addScaledVector(g.v, dt);
  const out = povKeep(g.p, tmpN); if (out) { const k = g.v.dot(out); if (k > 0) g.v.addScaledVector(out, -k); }   /* at a wall: she slides along it */
  /* her eyes: they look a little up or down as she rises or sinks, never rolled */
  g.pitch = lerp(g.pitch, clamp(g.v.y / POV.LIFT * .35, -.45, .45), Math.min(1, dt * 3));
  CAM.position.copy(g.p); DUM.position.copy(g.p); DUM.up.copy(UPV);
  DUM.lookAt(LK.set(g.p.x + sy * Math.cos(g.pitch), g.p.y + Math.sin(g.pitch), g.p.z - cy * Math.cos(g.pitch)));
  CAM.quaternion.slerp(DUM.quaternion, RM() ? 1 : 1 - Math.exp(-dt * 10));
  G.fov = lerp(G.fov, POV.FOV, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.near = .05; CAM.updateProjectionMatrix();
  jel.position.copy(g.p);
  /* her eyes go close to his stones: there the panorama's pixels are stretched many times, and his home is kept, soft, instead of melting into the galaxy (PFS keepK) */
  const ku = picM.material.uniforms.keepK; ku.value = lerp(ku.value, POV.KEEP, Math.min(1, dt * 4));
  BL.k = lerp(BL.k, .4, Math.min(1, dt * 2)); BL.vg = .3;
  joyPaint();
  world3(dt, 0);
}
function joyPaint() {
  const u = UI; if (!u || !u.joy) return;
  const on = !!(G && G.mode === 'pov' && joy.id != null); u.joy.classList.toggle('on', on);
  if (on) { u.joy.style.left = joy.x0 + 'px'; u.joy.style.top = joy.y0 + 'px'; u.joyK.style.transform = 'translate(' + (joy.x * 34).toFixed(1) + 'px,' + (joy.y * 34).toFixed(1) + 'px)'; }
}
/* ---------- the finish (7 Dec 2026, Emmanuel: "the end needs to be way more grandiose. Like, what the fuck? Why is this so boring?
   Where is the scoring board? ... ich habe den neuen Level geknackt ... me getting like rewards for that, diamonds or medals ... some of
   the points going into the overall points ... It's also weird ... the camera movement is so weird at the end"). She glides on through
   the gate, fireworks open round her and the camera settles into a slow turn round her (world-up, never rolled); then the card: a medal
   (bronze, silver, gold, or a diamond for all the light and no bump), the stars, the light counting up, a new best, the time (shown,
   never saved), her bumps and what they cost, the points that go to the total (a finished ride pays 1 to 10 XP, the first three rides
   of a day: DECISIONS.md) with the level bar, and the best rides on this phone. Left alone for a few seconds, the card steps aside and
   the ride plays itself (autoplay, below). ---------- */
const PK = [1, .5, .85], BKEY = 'lowi.ride.best.v1';
function fmtT(t) { const d = Math.max(0, Math.floor(t * 10)), m = Math.floor(d / 600), sx = Math.floor(d / 10) % 60; return m + ':' + (sx < 10 ? '0' : '') + sx + '.' + (d % 10); }
function clockTick(dt) { G.time += dt; G.tq += dt; if (G.tq >= .1 && el.time) { G.tq = 0; el.time.textContent = fmtT(G.time); } }
/* light, cells and bubbles come back 45 s after they were caught or bumped, never right before her eyes: flying out and back to an
   earlier stretch of a stream, or riding round again, there is always more to catch (his loophole, kept quiet: "anyone who's smart will
   figure that out") */
function respawnTick(dt) {
  G.rsp += dt; if (G.rsp < 1) return; G.rsp = 0;
  let mo = false, ce = false;
  for (let i = 0; i < IT.length; i++) {
    const it = IT[i];
    if (!it.got || !(it.gt >= 0) || G.age - it.gt < 45 || (it.k === G.k && Math.abs(it.s - G.s) < 70)) continue;
    it.got = false; it.gt = -1;
    if ((it.t === 'm' || it.t === 'g') && it.p0) { motes.geometry.attributes.position.setXYZ(it.i, it.p0[0], it.p0[1], it.p0[2]); mo = true; }
    else if (it.t === 'x' && it.g0) { const c = CELLD[it.ci]; c.g = 0; placeCell(c, it.ci); cellGlow.geometry.attributes.position.setXYZ(it.ci, it.g0[0], it.g0[1], it.g0[2]); ce = true; }
    else if (it.t === 'b' && it.sp) it.sp.visible = true;
  }
  if (mo) motes.geometry.attributes.position.needsUpdate = true;
  if (ce) { cellM.instanceMatrix.needsUpdate = true; cellGlow.geometry.attributes.position.needsUpdate = true; G.cg = 0; }
}
const GO0 = [1, .85, .55];
function firework(at, c) {
  const pa = fws.geometry.attributes.position, ca = fws.geometry.attributes.color, sp = 3.6 + rnd() * 2.6;
  for (let k = 0, i = 0; i < fwData.length && k < 64; i++) {
    const d = fwData[i]; if (d.l > 0) continue; k++;
    d.l = 1; d.c = c; d.v.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(sp * (.8 + rnd() * .2));
    pa.setXYZ(i, at.x, at.y, at.z); ca.setXYZ(i, 1, 1, 1);
  }
  pa.needsUpdate = ca.needsUpdate = true;
}
function fwTick(dt) {
  if (!fws) return;
  const pa = fws.geometry.attributes.position, ca = fws.geometry.attributes.color; let any = false;
  for (let i = 0; i < fwData.length; i++) {
    const d = fwData[i]; if (d.l <= 0) continue; any = true;
    d.l -= dt * .62; d.v.multiplyScalar(1 - Math.min(1, dt * 1.15)); d.v.y -= dt * 1.6;
    if (d.l <= 0) { pa.setXYZ(i, 0, -9999, 0); continue; }
    pa.setXYZ(i, pa.getX(i) + d.v.x * dt, pa.getY(i) + d.v.y * dt, pa.getZ(i) + d.v.z * dt);
    const w = clamp((d.l - .82) / .18, 0, 1), a = Math.min(1, d.l * 1.7) * (.72 + .28 * Math.sin(i * 7.1 + d.l * 40));   /* white at first, then its colour, twinkling out */
    ca.setXYZ(i, lerp(d.c[0], 1, w) * a, lerp(d.c[1], 1, w) * a, lerp(d.c[2], 1, w) * a);
  }
  if (any) pa.needsUpdate = ca.needsUpdate = true;
}
function fwClear() { if (!fws) return; const pa = fws.geometry.attributes.position; fwData.forEach((d, i) => { d.l = 0; pa.setXYZ(i, 0, -9999, 0); }); pa.needsUpdate = true; }
/* where the next one opens: behind her and to a side of her as the camera sees her, a little above */
function fwSpot(out) {
  const r = tmp.set(1, 0, 0).applyQuaternion(CAM.quaternion), u = tmpN.set(0, 1, 0).applyQuaternion(CAM.quaternion), b = PV.subVectors(jel.position, CAM.position).normalize();
  const side = (rnd() < .5 ? -1 : 1) * (1.4 + rnd() * 5.2) * Math.min(1, CAM.aspect * 1.6);
  return out.copy(jel.position).addScaledVector(b, 3 + rnd() * 10).addScaledVector(r, side).addScaledVector(u, .8 + rnd() * 5);
}
/* the light a bump costs spills out of her, and the score shows what went */
function spill(n) {
  pop(jel.position, 10 + n * 3, GO, tmpN.set(0, 5, 0)); SND('lose');
  const l = el.loss; if (!l) return;
  l.textContent = '−' + n; l.classList.remove('on'); void l.offsetWidth; l.classList.add('on');
  el.score.classList.add('hurt'); clearTimeout(spill.t); spill.t = setTimeout(() => el.score.classList.remove('hurt'), 650);
}
function finish(quit) {
  if (G.air && !G.air.hop) { G.k = G.air.j; G.th = wrapA(G.air.th1); }
  G.air = null; G.mode = 'end'; G.endT = 0; G.endS = G.s; G.boostOn = false; G.clock = false; key.dx = key.dy = 0; key.b = false; hold.n = 0;
  if (el.time) el.time.textContent = fmtT(G.time);
  setScore(); pop(jel.position, 90, GO); pop(jel.position, 50, CY); shake = .5; HINT.style.opacity = 0; G.hl = []; aimS.visible = false;
  CAM.updateMatrixWorld();
  const dx = CAM.position.x - jel.position.x, dz = CAM.position.z - jel.position.z;
  G.endC = { a: Math.atan2(dx, dz), r: Math.max(6, Math.hypot(dx, dz)), h: clamp(CAM.position.y - jel.position.y, -4, 9), fw: .45, n: 0, cnt: 0, ct: 0 };
  { const q = project(jel.position); G.endC.x = clamp(q.x, 0, vw); G.endC.y = clamp(q.y, 0, vh); G.endC.d = Math.max(4.5, q.d); G.endC.sx = G.endC.x; G.endC.sy = G.endC.y; G.endC.sd = G.endC.d; }
  const r = G.total ? G.got / G.total : 0, st = 1 + (r >= .5 ? 1 : 0) + (r >= .8 && G.hits <= 2 ? 1 : 0), md = st === 3 && r >= .95 && G.hits === 0 ? 3 : st - 1;
  SND('finish', st);
  if (G.auto) { endSpot(); return; }   /* the autoplay's own finish: the fireworks round her in the middle, then the next ride (endTick) */
  const res = G.res = { score: G.score, st, md, r, time: G.time, hits: G.hits, lost: G.lost, got: G.got, total: G.total, quit: !!quit };
  res.board = bestsAdd(res, !!quit); res.pay = quit ? null : payRide(res);   /* a ride left early shows its card; only a finished one is kept and pays */
  endCard(res); endSpot();
  /* the ride is over (never the autoplay's): ride-race.js keeps a race's result, sends it to the friend and writes its line on the card */
  try { const race = RACE ? RACE.code : null; if (!quit) RACE = null; W.dispatchEvent(new CustomEvent('lowi:ride-finish', { detail: { score: res.score, st: res.st, md: res.md, time: +res.time.toFixed(1), hits: res.hits, quit: !!quit, race } })); } catch (e) { }
  setTimeout(() => { if (on && G && G.mode === 'end' && !G.auto && !G.leaving) { showEnd(true); SND('medal'); } }, 1100);
}
/* the camera at the end (7 Dec 2026, his "the camera movement is so weird at the end"): from where it was it glides into a slow turn
   round her, a little above, the world's up as up (never rolled with the string). She stays whole and in the free room the card leaves
   (above it with the phone upright, beside it on its side, in the middle before it shows), at a size that fits that room. */
const NEGZ = new T3.Vector3(0, 0, -1), QO = new T3.Quaternion();
function endSpot() {
  const E = G && G.endC; if (!E) return;
  const tanH = Math.tan(CAM.fov * Math.PI / 360);
  let x = vw / 2, y = vh * .48, room = vh * .55;
  if ((END.classList.contains('on') || (G.res && !G.auto)) && END.offsetHeight) {
    const L = END.offsetLeft, T = END.offsetTop, top = el.x.getBoundingClientRect().bottom + 10;
    if (L > vw * .28 && vw > vh) { x = (SAFE.l + L) / 2; y = (top + vh) / 2; room = Math.min(vh - top - 10, (L - SAFE.l) * 1.1); }   /* on its side: left of the card */
    else { y = (top + T) / 2; room = T - top; }
  }
  const hpx = clamp(room * .62, 70, 260);   /* her picture (2.3 x JK m with the room round her) on the screen */
  E.sx = x; E.sy = y; E.sd = clamp(2.3 * JK * vh / (2 * tanH * hpx), 4.5, 16);
}
function endCam(dt, P, Q) {
  const E = G.endC, k = ease(clamp(G.endT / 1.2, 0, 1)), z = Math.min(1, dt * 3);
  if (!RM()) E.a += dt * .14 * ease(clamp(G.endT / 2.5, 0, 1));
  E.x = lerp(E.x, E.sx, z); E.y = lerp(E.y, E.sy, z); E.d = lerp(E.d, E.sd, z);
  const r = lerp(E.r, E.d * .96, k), h = lerp(E.h, E.d * .28, k);
  P.set(JP.x + Math.sin(E.a) * r, JP.y + h, JP.z + Math.cos(E.a) * r);
  DUM.position.copy(P); DUM.up.copy(UPV); DUM.lookAt(JP); Q.copy(DUM.quaternion);
  const tanH = Math.tan(CAM.fov * Math.PI / 360);
  tmpN.set((E.x / vw * 2 - 1) * tanH * CAM.aspect, (1 - E.y / vh * 2) * tanH, -1).normalize();
  Q.multiply(QO.setFromUnitVectors(tmpN, NEGZ));   /* turned so she shows at her spot */
}
/* fireworks round her for the first seconds, the light counting up in the card, and a card left alone hands over to the autoplay */
function endTick(dt) {
  const E = G.endC; if (!E) return;
  if (!RM() && G.endT < 6) {
    E.fw -= dt;
    if (E.fw <= 0) {
      E.fw = .3 + rnd() * .35; E.n++;
      firework(fwSpot(SV3), [GO, CY, PK][(rnd() * 3) | 0]); SND('firework');
    }
  }
  if (G.auto) { if (G.endT > 4.5) autoNext(); return; }
  const shown = END.classList.contains('on');
  if (shown && G.res && E.cnt < G.res.score) {
    E.ct += dt; const v = Math.round(G.res.score * ease(clamp((E.ct - .25) / 1.3, 0, 1)));
    if (v !== E.cnt) { E.cnt = v; const sp = el.endN.lastChild; if (sp) sp.textContent = v; }
  }
  if (shown && !G.leaving) { G.idleT += dt; if (G.idleT > 9) autoStart(); }
}
const stat = (ic, v, label, extra) => '<span class="lr-st" role="img" aria-label="' + label + '">' + ic + '<b>' + v + '</b>' + (extra || '') + '</span>';
function endCard(res) {
  if (el.race) { el.race.hidden = true; el.race.textContent = ''; }
  el.medal.innerHTML = ICON.medal(res.md); el.medal.className = 'lr-medal m' + res.md; el.mname.textContent = TX.medal(res.md);
  el.stars.innerHTML = [0, 1, 2].map(i => ICON.star(i < res.st)).join(''); el.stars.setAttribute('aria-label', TX.stars(res.st));
  el.endN.innerHTML = ICON.light + '<span>0</span>'; el.endN.setAttribute('aria-label', TX.caught + ' ' + res.score);
  el.endT.textContent = res.st >= 3 ? TX.great : res.st === 2 ? TX.good : TX.more;
  el.isNew.hidden = !res.board.isBest; el.isNew.textContent = TX.best;
  if (el.xg) { const n = G.xg | 0; el.xg.hidden = !n; el.xg.textContent = n ? TX.xend(n) : ''; }   /* Christmas week: the gifts this ride brought */
  el.stats.innerHTML = stat(ICON.clock, fmtT(res.time), TX.time + ' ' + fmtT(res.time)) + stat(ICON.light, Math.min(res.got, res.total) + '/' + res.total, TX.caught + ' ' + Math.min(res.got, res.total) + '/' + res.total) +
    stat(ICON.bump, res.hits, TX.hits(res.hits) + (res.lost ? ', ' + TX.lostA(res.lost) : ''), res.lost ? '<i>−' + res.lost + '</i>' : '');
  const p = res.pay; el.xp.hidden = !p; el.xp.classList.remove('up');
  if (p) {
    const lv = x => { try { return typeof W.levelOf === 'function' ? W.levelOf(x, true) : null; } catch (e) { return null; } }, a = lv(p.before), b = lv(p.after);
    el.xpL.textContent = p.xp > 0 ? TX.total(p.xp) : TX.capped;
    const top = (W.LowiWorldHomeCore && W.LowiWorldHomeCore.STAGES && W.LowiWorldHomeCore.STAGES.length) || 6;
    el.xpT.textContent = b ? (a && b.L > a.L ? TX.levelUp(b.L) : TX.level(b.L, top)) : '';
    el.xp.classList.toggle('up', !!(a && b && b.L > a.L)); el.xp.classList.toggle('capped', !(p.xp > 0));
    el.xpBar.style.transition = 'none'; el.xpBar.style.width = Math.round((a && b && b.L > a.L ? 0 : a ? a.pct : 0) * 100) + '%'; void el.xpBar.offsetWidth;
    el.xpBar.style.transition = ''; el.xpBar.dataset.to = Math.round((b ? b.pct : 0) * 100) + '%';
  }
  const L = res.board.list, rows = [];
  L.slice(0, 3).forEach((x, i) => rows.push([i, x]));
  if (res.board.rank >= 3) rows.push([res.board.rank, L[res.board.rank]]);
  el.board.parentNode.hidden = !rows.length;
  const day = d => { try { return new Date(d).toLocaleDateString(D.documentElement.lang || undefined, { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };
  el.board.innerHTML = rows.map(([i, x]) => '<li class="' + (x.now ? 'me' : '') + '"><span class="lr-rk r' + Math.min(3, i) + '">' + (i + 1) + '</span><b>' + x.s + '</b><span class="lr-when">' + (x.now ? TX.now : day(x.d)) + '</span></li>').join('');
}
function showEnd(v) {
  END.classList.toggle('on', v); RUN.classList.toggle('lr-fin', !!v); if (G) G.idleT = 0; if (AUTO) AUTO.idle = 0;
  if (el.auto) el.auto.classList.toggle('dim', !!v);
  if (AUTO && !v) signGone(false);   /* your touch called the card up; as it steps aside the sign is back for its seven seconds */
  if (G && G.mode === 'end') { endSpot(); clearTimeout(showEnd.t); showEnd.t = setTimeout(() => { if (G && G.mode === 'end') endSpot(); }, 460); }
  if (v) { try { el.again.focus({ preventScroll: true }); } catch (e) { } if (el.xpBar.dataset.to) requestAnimationFrame(() => { el.xpBar.style.width = el.xpBar.dataset.to; }); }
}
/* the best rides on this phone: the score, the day and the medal (the time is never kept) */
function bestsAdd(res, dry) {
  let L = [];
  try { L = JSON.parse(W.localStorage.getItem(BKEY) || '[]'); if (!Array.isArray(L)) L = []; } catch (e) { L = []; }
  L = L.filter(x => x && Number.isFinite(+x.s)).map(x => ({ s: +x.s, d: +x.d || 0, m: Math.max(0, Math.min(3, x.m | 0)) })).slice(0, 5);
  const prev = L.reduce((m, x) => Math.max(m, x.s), 0);
  if (dry) return { list: L, rank: -1, isBest: false, prev };
  const me = { s: res.score, d: Date.now(), m: res.md, now: true };
  L.push(me); L.sort((a, b) => b.s - a.s); const rank = L.indexOf(me);
  try { W.localStorage.setItem(BKEY, JSON.stringify(L.slice(0, 5).map(x => ({ s: x.s, d: x.d, m: x.m })))); } catch (e) { }
  return { list: L, rank, isBest: res.score > prev && res.score > 0, prev };
}
/* some of the ride's light goes to the total (7 Dec 2026, Emmanuel's decision, DECISIONS.md): a finished ride pays 1 XP per 200 light,
   at least 1 and at most 10, the first three rides of a day (ride:<day>:<n>, so a reload or a retry never pays twice) */
function payRide(res) {
  try {
    const B = W.LowiVitalsBridge, S = B && B.state ? B.state() : null;
    if (!S || !Array.isArray(S.ledger) || typeof B.awardWith !== 'function' || !(res.score > 0)) return null;
    const d0 = new Date(), p2 = n => (n < 10 ? '0' : '') + n, day = d0.getFullYear() + '-' + p2(d0.getMonth() + 1) + '-' + p2(d0.getDate()), before = +S.xp || 0;
    const n = S.ledger.filter(e => e && e.src === 'ride' && e.day === day).length;
    /* 27 Dec 2026 (night, Emmanuel: "I actually don't want any cap ... as much as you want throughout the day ... But I want different
       things to give different amount of points. Because ... looking at a screen and playing the game, that's not healthy. But ...
       using your eyes ... your neck ... your hand or your finger ... give more points ... on the treadmill ... even more"): every
       finished game pays, as many a day as you play. With the finger on the glass it is 1 XP per 200 light, 1 to 10. Played with
       your body for more than half of the game (ride-hands-free.js: head, eyes, hand, finger) it counts twice; on the treadmill,
       where the camera sees your steps, three times. Before: the first three games of a day only. */
    const way = (G.treadT || 0) > res.time * .5 ? 3 : (G.extT || 0) > res.time * .5 ? 2 : 1;
    const xp = clamp(Math.round(res.score / 100), 2, 20) * way;   /* the same night: twice the old rate, so a game is worth about a logged meal */
    let got = +B.awardWith(xp, TX.name + ' · ' + res.score, 'ride', 'ride:' + day + ':' + (n + 1), { score: res.score }, true) || 0;
    /* 28 Dec 2026: the steps the camera saw on the treadmill are minutes moved, on Today and on the Workout page too (MOVE.note, no second XP) */
    try { if ((G.treadT || 0) >= 60 && W.MOVE && W.MOVE.note) W.MOVE.note({ fmt: 'walk', name: TX.name, moved: G.treadT, kind: 'ride' }); } catch (e) { }
    /* 27 Dec 2026 (night, Emmanuel: "every time you ... beat your last score, then you can take those coins with you to the ranking.
       Or whatever small way you think"; "only when they have beaten their own score or anyone else's score in the top three"): a new
       best on this phone takes the light you beat it by home, 1 XP per 50 light, at least 1 and at most 50; a score that lands in
       the game's top three without being the best takes 5. Each time it happens (his word: no cap; ride-best:<day>:<n>). A best
       only goes up and the top three only gets harder, so this cannot be farmed by playing again and again. */
    /* later the same night (Emmanuel: "he could see who's at the top, and I can see who are next to me"): the top three is the one
       everyone shares (ride-board.js, "Best of everyone", as it stood when this game ended); only where that board is not to be had
       (signed out, offline) the phone's own list stands in */
    const bd = res.board, RB = W.LowiRideBoard, all = RB && RB.state ? RB.state().last : null, t3 = all ? all.filter(r => r && r.rank <= 3) : null;
    const top3 = t3 ? (t3.length < 3 || res.score > Math.min.apply(null, t3.map(r => +r.score || 0))) : (bd && bd.rank >= 0 && bd.rank < 3);
    if (bd && (bd.isBest || top3))
      got += +B.awardWith(bd.isBest ? clamp(Math.round((res.score - (+bd.prev || 0)) / 25), 2, 100) : 10, TX.best + ' · ' + res.score, 'ride-best', 'ride-best:' + day + ':' + (n + 1), { score: res.score, prev: +bd.prev || 0 }, true) || 0;
    return { xp: got, before, after: Math.max(+S.xp || 0, before + got) };
  } catch (e) { return null; }
}
/* Again, and the autoplay's next ride (10 Dec 2026, Emmanuel: "There's no cut, there's no edit, it's just the camera moving"). No
   light and no new world: the camera draws back along his stream to Home's own eye (the way home), she swims to the start, and from
   that very frame she takes the stream again. It is the same stream, its light and cells back: a new one would make the worlds and
   strings jump in view. The X on the way ends the same flight at Home. Only where Home's eye is not to be had (restartLight) the
   light still covers a new stream. */
function restart(auto) {
  let h = null; try { h = hooks.home ? hooks.home() : null; } catch (e) { h = null; }
  if (!h || !h.v || !goHome(h.v, h.spot, relaunch, true)) return false;
  G.hm.auto = !!auto; return true;
}
function relaunch(m) {
  if (!on) return;
  const auto = !!(m && m.auto && AUTO), card = END.classList.contains('on'), p = CAM.position.clone(), q = CAM.quaternion.clone(), f = CAM.fov, jp = jel.position.clone(), jw = jel.scale.x, jh = jel.scale.y;
  if (used) renew(); else setHome();   /* the same stream, its light and cells back; the game starts from nothing */
  used = true;
  CAM.position.copy(p); CAM.quaternion.copy(q); CAM.fov = f; CAM.updateProjectionMatrix();
  jel.position.copy(jp); jel.scale.set(jw, jh, 1); jel.material.rotation = 0; jglow.material.opacity = 0;   /* she and the camera are where they were a frame ago */
  if (auto) { G.auto = true; AUTO.n++; }
  launch(null);
  if (auto && card) showEnd(true);   /* the card you called up during the autoplay's flight stays: the ride plays on behind it */
}
function restartLight(auto) {
  G.leaving = true; END.classList.remove('on'); FLASH.classList.toggle('dark', RM()); FLASH.classList.add('on');
  setTimeout(() => { if (!on || (auto && !AUTO)) return; if (RACE) { seed0 = RACE.seed; used = true; renew(); } else fresh(); used = true;   /* a race keeps its stream */ if (auto) { G.auto = true; AUTO.n++; } FLASH.classList.remove('on'); launch(null); kick(); }, 340);
}
function again() {
  if (!G) return;
  if (G.mode === 'homing' && G.hm && G.hm.re) { autoOff(); G.hm.auto = false; END.classList.remove('on'); return; }   /* already on the way back (the autoplay's): this ride is yours */
  if (G.leaving) return;
  autoOff();
  if (!restart(false)) restartLight(false);
}

/* ---------- autoplay (7 Dec 2026, Emmanuel: "sometimes when I finish playing the game, I just like to have it on ... after a few
   seconds of you seeing the scoreboard [it] disappears, and then it auto plays ... the autoplay is also like a little tutorial ... they
   will notice that the companion flew out of the world to fly back into the world ... the autoplay shows every variation of how this
   game can be played, so that someone can pretty much have it on for like an hour or more, like as if it's like the background").
   Nine seconds after the card shows with no touch, it steps aside and she rides by herself, his stream again and again (10 Dec: back to its start with the camera, no light): catching the
   light, jumping the red cells and across to other streams, flying fast, slowing right down, out into a world and back to a stream,
   out to the whole galaxy and back. Its hints are the game's own. A touch brings the card back (the ride plays on behind it), Again
   plays for real, Back or X goes home. It pays nothing and keeps no score. The screen stays on while it plays. ---------- */
/* 9 Dec 2026 (Emmanuel: "in the auto play the scoreboard button should just be there for like five seconds or 10 seconds ... I screen
   record that part ... they don't have to know it's auto"): the sign ("Autoplay · tap to see your score") shows for SIGN_S seconds
   when the autoplay starts and then fades, so a recording looks like someone playing. A touch still brings the card, and when the
   card steps aside again the sign is back for the same seven seconds. Nothing else on the screen says autoplay. */
const SIGN_S = 7;
function signGone(v) { if (!AUTO) return; AUTO.gone = !!v; if (!v) AUTO.sign = 0; if (el.auto) el.auto.classList.toggle('gone', !!v); }
let AUTO = null;
function wake(v) {
  try {
    if (v && AUTO && !AUTO.wake && navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(w => { if (AUTO && !AUTO.wake) AUTO.wake = w; else w.release(); }, () => { });
    if (!v && AUTO && AUTO.wake) { AUTO.wake.release(); AUTO.wake = null; }
  } catch (e) { }
}
/* 27 Dec 2026 (Emmanuel: "after you've played the game, there's autoplay that activates. It's pretty annoying. Turn it off. No
   autoplay."): the ride never plays itself. The end card stays until Again or Back. The code stays; false brings it back. */
const AUTOPLAY_OFF = true;
function autoStart() {
  if (AUTOPLAY_OFF) return;
  if (!G || G.leaving || AUTO || !on) return;
  AUTO = { idle: 0, wake: null, n: 0, sign: 0, gone: false }; wake(true); RUN.classList.add('lr-autoplay');
  showEnd(false); if (el.auto) { el.auto.hidden = false; el.auto.classList.remove('dim'); el.auto.classList.remove('gone'); }
  autoNext();
}
function autoOff() { if (!AUTO) return; wake(false); AUTO = null; RUN.classList.remove('lr-autoplay'); if (el.auto) el.auto.hidden = true; }
function autoNext() {
  if (!AUTO || !G || G.leaving) return;
  if (!restart(true)) restartLight(true);
}
/* a world well in view to fly into */
function autoWorld() {
  CAM.updateMatrixWorld(); let best = null;
  WLD.forEach(w => {
    const d = CAM.position.distanceTo(w.c); if (d < w.r * 1.1 || d > 2600) return;
    const q = project(w.c); if (q.d <= 0 || q.x < 0 || q.x > vw || q.y < 0 || q.y > vh) return;
    const px = w.r * q.px; if (px < 28) return;
    if (!best || px > best.px) best = { w, px };
  });
  return best ? best.w : null;
}
/* her hands in the autoplay: the same controls a player has (steer, jump, fly fast, slow down, a tap on a world or a stream) */
function autoTick(dt) {
  const A = G.ap || (G.ap = { t: 0, fly: 24 + rnd() * 16, view: 75 + rnd() * 35, slow: 34 + rnd() * 20, sEnd: 0, boost: 0, out: 0, vEnd: 0, jcd: 3 });
  A.t += dt; A.jcd -= dt; key.dx = 0; key.dy = 0; key.b = false;
  if (G.leaving) return;
  if (G.mode === 'ride' && !G.air) {
    if (dangerNear()) { jump(); return; }   /* a red cell just ahead on her line: over it */
    if (G.portal && A.t > A.view && G.s > C.sp + 220 && G.s < C.finish - 300) { A.view = A.t + 80 + rnd() * 60; A.vEnd = A.t + 5.5; if (enterView()) return; }
    if (G.portal && A.t > A.fly && G.s > C.sp + 120 && G.s < C.finish - 200) {
      const w = autoWorld(); A.fly = A.t + (w ? 42 + rnd() * 34 : 5);
      if (w) { pullIn(w); A.out = A.t + 3.8 + rnd() * 3; return; }
    }
    let tgt = null;
    for (let i = G.ip; i < IT.length && IT[i].s < G.s + 45; i++) { const it = IT[i]; if (!it.got && it.k === G.k && it.s > G.s + 1 && it.t !== 'x' && it.t !== 'p') { tgt = it; break; } }
    if (tgt) key.dx = clamp(wrapA(tgt.th - G.th) * 2.2, -1, 1);
    if (A.jcd <= 0 && G.portal && rnd() < dt * .3 && jumpTarget() >= 0) { A.jcd = 7 + rnd() * 7; jump(); return; }
    if (A.t > A.slow) { A.slow = A.t + 50 + rnd() * 40; A.sEnd = A.t + 6; }
    if (A.t < A.sEnd) key.dy = -1; else if (G.cruise < V0) key.dy = 1;
    if (A.t > A.sEnd && G.energy > 62 && A.t > A.boost + 1) A.boost = A.t + 2.2;
    key.b = A.t < A.boost && G.energy > 1;
  } else if (G.mode === 'fly') {
    key.dx = Math.sin(A.t * .7) * .45;
    if (A.t > A.out) { const n = nearStream(G.fp, NS); if (n) toStream(n); A.out = A.t + 3; }
  } else if (G.mode === 'view' && A.t > A.vEnd) leaveView();
}

let seed0 = 7, used = false;
function fresh() { seed0 = seed = (Date.now() % 100000) + 7; used = false; buildCourse(); buildStrings(); buildWorld(); setHome(); }
/* the same course made again (its light and its cells are back): from Home nothing of it changes */
function renew() { if (!used) return; seed = seed0; used = false; buildCourse(); buildStrings(); buildWorld(); setHome(); }

/* ---------- controls ----------
   Drag left or right to steer round the string, drag up for more speed and down for less, tap to jump, hold her to fly fast.
   Keys: arrows, space to jump, shift to fly fast, Escape (and Android back, through back-swipe.js) to leave. */
const drag = { on: false, dx: 0, dy: 0, last: 0 }, key = { dx: 0, dy: 0, b: false, up: false, down: false }, hold = { n: 0 }, ptr = new Map();
/* 9 Dec 2026, play without hands (ride-hands-free.js; Emmanuel: "control my companion ... with my eyes, or with my head, or with my
   hands not touching the screen"): the phone's camera steers through the same controls the arrow keys have. x: -1 left .. 1 right,
   go: fly fast (it speeds up, and uses the energy she caught, like holding her). She jumps the red cells by herself, as nobody
   taps. On the score card the go move, held, is Again. Not told anything for 0.6 s (the camera lost you, or was turned off) it
   lets go. The autoplay is never steered. Touch works as always beside it (the arrow keys rest while it steers). */
const ext = { on: false, x: 0, go: false, slow: false, t: 0, hold: 0, pace: null, pt: 0, shield: false, st: 0 };   /* slow (9 Dec 2026, second round: "Backwards is slowing down, forward is speeding"): she eases down to her slowest */
/* 15 Dec 2026, Treadmill (ride-hands-free.js; Emmanuel: "the faster you run, the faster the companion. Obviously, like 10 times faster
   ... walking is already almost like flying"): pace(v), 0 standing .. 1 a fast run (read from the bounce of your head), sets the
   speed she rides at, far beyond her own: standing she barely drifts, walking she rides as fast as the fastest swipe (about 45 to
   60), running she flies (up to 95, the speed of flying fast on her energy). shield(on): the weights held up in front; red cells
   bounce off it (hit) and she does not jump them. Both let go when not told for 0.6 s; never in the autoplay. */
const PACE = { v0: 6, v1: 95, k: .9 };
function paceBy(v) {
  const p = v == null ? NaN : typeof v === 'object' ? +v.v : +v;
  if (!isFinite(p)) { ext.pace = null; return; }
  ext.pace = clamp(p, 0, 1); ext.pt = performance.now();
}
function shieldBy(on) { ext.shield = !!on; ext.st = performance.now(); }
function steerBy(v) {
  if (!v) { if (ext.on) { ext.on = false; ext.hold = 0; key.dx = key.dy = 0; key.b = false; } return; }
  ext.on = true; ext.t = performance.now(); ext.x = clamp(+v.x || 0, -1, 1); ext.go = !!v.go; ext.slow = !ext.go && !!v.slow;
}
function extTick(dt) {
  const now = performance.now(), own = !G.auto && !G.leaving;
  if (ext.pace != null && now - ext.pt > 600) ext.pace = null;
  if (ext.shield && now - ext.st > 600) ext.shield = false;
  G.tread = ext.pace != null && own ? PACE.v0 + (PACE.v1 - PACE.v0) * Math.pow(ext.pace, PACE.k) : null;
  G.beat = G.tread != null ? 1 + 1.5 * ext.pace : 1;
  G.shield = !!ext.shield && own;
  if (own && G.mode === 'ride') { if (ext.on) G.extT = (G.extT || 0) + dt; if (G.tread != null) G.treadT = (G.treadT || 0) + dt; }   /* how the game was played (payRide) */
  if (!ext.on) return;
  if (performance.now() - ext.t > 600) { steerBy(null); return; }
  if (G.mode === 'end') {
    ext.hold = ext.go && END.classList.contains('on') && !G.leaving ? ext.hold + dt : 0;
    if (ext.hold > 1.2) { ext.hold = 0; again(); }
    return;
  }
  ext.hold = 0;
  if (G.auto || G.leaving) return;
  key.dx = ext.x; key.b = ext.go;
  key.dy = G.mode === 'ride' ? (ext.go ? 1 : ext.slow ? -1 : G.cruise > V0 ? -.5 : G.cruise < V0 - .5 ? .5 : 0) : 0;   /* the go move speeds her up, the slow move slows her; let go, she eases back to her own pace */
  if (G.mode === 'ride' && !G.air && !G.shield && dangerNear()) jump();   /* with the shield up she rides straight into them: they bounce off */
}
function onJelly(x, y) {
  if (!G || (G.mode !== 'ride' && G.mode !== 'fly')) return false;
  CAM.updateMatrixWorld(); const q = project(jel.position), h = jel.scale.y * q.px;
  return Math.abs(x - q.x) < Math.max(48, h * .42) && Math.abs(y - q.y) < Math.max(58, h * .6);
}
function down(e) {
  if (G) G.idleT = 0;
  if (AUTO) { AUTO.idle = 0; if (!(e.target.closest && e.target.closest('button,.lr-end'))) showEnd(true); return; }
  if (e.target.closest && e.target.closest('button,.lr-end')) return;
  if (G && G.mode === 'pov' && joy.id == null && e.clientX < vw * .5 && e.clientY > vh * .5) {   /* her eyes: the stick, where the thumb lands */
    joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.x = joy.y = 0; joyPaint(); try { RUN.setPointerCapture(e.pointerId); } catch (er) { } return;
  }
  const p = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), lock: '', hold: false };
  ptr.set(e.pointerId, p); drag.on = true;
  if (ptr.size === 2) { pinchStart(); try { RUN.setPointerCapture(e.pointerId); } catch (er) { } return; }   /* two fingers: a pinch, never a steer, a jump or a hold */
  if (onJelly(e.clientX, e.clientY)) p.tm = setTimeout(() => { if (!p.lock && ptr.get(e.pointerId) === p) { p.hold = true; hold.n++; } }, 200);
  try { RUN.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
}
function move(e) {
  if (joy.id != null && e.pointerId === joy.id) { const r = 56, dx = e.clientX - joy.x0, dy = e.clientY - joy.y0, l = Math.hypot(dx, dy), k = l > r ? r / l : 1; joy.x = dx * k / r; joy.y = dy * k / r; joyPaint(); return; }
  const p = ptr.get(e.pointerId); if (!p || !G) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (p.lock === 'pinch') { pinchMove(); return; }
  if (!p.lock) {
    const ax = Math.abs(e.clientX - p.x0), ay = Math.abs(e.clientY - p.y0);
    if (Math.max(ax, ay) < 12) return;
    p.lock = ax >= ay * .9 ? 'steer' : 'speed';
  }
  if (G.mode === 'pov') { drag.dx += dx / Math.min(vw, 520); drag.dy += dy / Math.min(vh, 760); return; }   /* her eyes: sideways turns, up or down lifts or sinks */
  if (G.mode === 'fly' || G.mode === 'view') { drag.dx += dx / Math.min(vw, 520); drag.dy += dy / Math.min(vh, 760); drag.last = clamp(dx / 6, -1, 1); return; }   /* in flight a drag steers every way; in the galaxy view it turns it */
  if (G.mode !== 'ride') return;
  if (p.lock === 'steer' || p.hold) { drag.dx += dx / Math.min(vw, 520); drag.last = clamp(dx / 6, -1, 1); }
  else G.cruise = clamp(G.cruise - dy / vh * (BD ? 128 : 64), VMIN, vMax());
}
function up(e) {
  if (joy.id != null && e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyPaint(); return; }
  const p = ptr.get(e.pointerId); if (!p) return;
  ptr.delete(e.pointerId); clearTimeout(p.tm); drag.on = ptr.size > 0; if (ptr.size < 2) pinch = null;
  if (p.hold) hold.n = Math.max(0, hold.n - 1);
  else if (!p.lock && e.type === 'pointerup' && performance.now() - p.t0 < 350) { if (!tri(e.clientX, e.clientY)) tapAt(e.clientX, e.clientY); }
}
/* 13 Dec 2026 (Emmanuel: "when I was playing the game and I 3 times tapped on my companion, it did not open the gesture thingy"):
   three quick taps on her in the ride open the hands-free controller (ride-hands-free.js) over the ride; the ride holds still
   (HOLD) until it closes, then goes on where it was */
const taps3 = []; let HOLD = false;
function tri(x, y) {
  /* the first tap lands on her; each tap makes her hop, so the next two count near the first, wherever she is by then */
  const n = performance.now();
  if (taps3.length && (n - taps3[0].t > 1000 || Math.hypot(x - taps3[0].x, y - taps3[0].y) > 170)) taps3.length = 0;
  if (!G || G.leaving || (!taps3.length && !onJelly(x, y))) { taps3.length = 0; return false; }
  taps3.push({ t: n, x, y });
  if (taps3.length < 3) return false;
  taps3.length = 0;
  try { if (W.LowiHandsFree && W.LowiHandsFree.open && W.LowiHandsFree.open({ ride: true })) { HOLD = true; return true; } } catch (er) { console.error(er); }
  return false;
}
W.addEventListener('lowi:hf-closed', () => { if (!HOLD) return; HOLD = false; last = performance.now(); kick(); });
function keyDown(e) {
  const k = e.key;
  if (k === 'Escape' && stepBack()) { e.preventDefault(); e.stopPropagation(); return; }   /* inside the white bubble Back is one step: out to the stream */
  if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); hooks.exit(); return; }
  if (G) G.idleT = 0;
  if (AUTO) { AUTO.idle = 0; if (!END.classList.contains('on')) { e.preventDefault(); showEnd(true); } return; }
  if (G && G.mode === 'pov') {
    let u2 = true;
    if (k === 'ArrowLeft' || k === 'a') key.dx = -1; else if (k === 'ArrowRight' || k === 'd') key.dx = 1;
    else if (k === 'ArrowUp' || k === 'w') key.dy = 1; else if (k === 'ArrowDown' || k === 's') key.dy = -1;
    else if (k === ' ') key.up = true; else if (k === 'Shift') key.down = true; else u2 = false;
    if (u2) { e.preventDefault(); e.stopPropagation(); } return;
  }
  if (!G || (G.mode !== 'ride' && G.mode !== 'fly' && G.mode !== 'view')) return;
  if (k === '-' || k === '_') { e.preventDefault(); e.stopPropagation(); if (G.mode === 'view') wheel({ deltaY: 120, deltaMode: 0 }); else askView(); return; }
  if (k === '+' || k === '=' || (G.mode === 'view' && (k === ' ' || k === 'Enter'))) { e.preventDefault(); e.stopPropagation(); leaveView(); return; }
  let used = true;
  if (k === 'ArrowLeft' || k === 'a') key.dx = -1; else if (k === 'ArrowRight' || k === 'd') key.dx = 1;
  else if (k === 'ArrowUp' || k === 'w') key.dy = 1; else if (k === 'ArrowDown' || k === 's') key.dy = -1;
  else if (k === ' ') { if (!e.repeat && G.mode === 'ride') jump(); } else if (k === 'Shift') key.b = true; else used = false;
  if (used) { e.preventDefault(); e.stopPropagation(); }
}
function keyUp(e) {
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'a', 'd'].indexOf(k) >= 0) key.dx = 0; else if (['ArrowUp', 'ArrowDown', 'w', 's'].indexOf(k) >= 0) key.dy = 0; else if (k === 'Shift') { key.b = false; key.down = false; } else if (k === ' ') key.up = false;
}

/* ---------- start, stop, hand back ---------- */
let cc0 = null, ca0 = 1;
function start(from) {
  cc0 = R3.getClearColor(new T3.Color()); ca0 = R3.getClearAlpha(); R3.setClearColor(0x02060d, 1);
  drag.dx = drag.dy = 0; drag.on = false; key.dx = key.dy = 0; key.b = false; hold.n = 0; ptr.clear();
  END.classList.remove('on'); FLASH.classList.remove('on', 'dark'); HURT.classList.remove('on'); HINT.style.opacity = 0;
  /* 10 Dec: Home was this world's own picture a frame ago (paintHome): the ride carries on from that very camera, at Home's own
     sharpness. Otherwise (the first tap of a visit, before the world was made) it starts from Home's rest view. */
  const cont = !!(G && G.mode === 'home' && pkey), c0 = cont ? { p: CAM.position.clone(), q: CAM.quaternion.clone(), f: CAM.fov } : null;
  if (!cont) { HT.t0 = SET.time ? SET.time() : 0; HT.u0 = U.time.value; homeK = 0; SKY.f = SET.sky ? clamp(SET.sky(), 0, 1) : 1; DROPS = SET.drops ? SET.drops() : 1; }   /* his water runs on from where Home's was (painted by this world a frame ago: it already is) */
  if (used) renew();   /* the last ride's light and cells are back (made again in a quiet moment after it; here only if that never came) */
  used = true;
  PRK = PR0 = cont ? Math.max(1, R3.getPixelRatio()) : 0;
  BD = ownBirthday(); if (el.inf) { el.inf.hidden = !BD; EN.classList.toggle('inf', BD); EN.setAttribute('aria-label', BD ? TX.bday : ''); if (BD) EN.removeAttribute('aria-hidden'); else EN.setAttribute('aria-hidden', 'true'); }
  size(); setHome();
  if (c0) { CAM.position.copy(c0.p); CAM.quaternion.copy(c0.q); CAM.fov = c0.f; CAM.updateProjectionMatrix(); }
  jglow.material.opacity = 0;   /* nothing lights up that Home was not showing */
  if (from) placeStart(from.x, from.y, from.h);
  if (from && from.pov) povIn(); else if (from && from.fly) flyOut(from.fly); else launch(from && from.spots);
  on = true; step(0);   /* the first picture is drawn now, before the layer shows: never a blank frame */
  kick();
}
function stop(keep) {
  autoOff();
  on = false; if (raf) cancelAnimationFrame(raf); raf = 0; ptr.clear(); hold.n = 0; drag.on = false; key.dx = key.dy = 0; key.b = false;
  END.classList.remove('on'); RUN.classList.remove('lr-fin'); HINT.style.opacity = 0; aimS.visible = false; if (shS) shS.visible = false; if (WAY) WAY.hidden = true; RUN.classList.remove('lr-pov'); if (picM) picM.material.uniforms.keepK.value = 0; jel.visible = true; joy.id = null; key.up = key.down = false; RUN.classList.remove('lr-view'); pinch = null; viewAsk = 0;
  try { R3.setRenderTarget(null); R3.autoClear = true; if (cc0) R3.setClearColor(cc0, ca0); } catch (e) { }
  if (BL && !keep) { BL.main.setSize(2, 2); BL.a.setSize(2, 2); BL.b.setSize(2, 2); SKY.rt.setSize(2, 2); if (BL.out) BL.out.setSize(2, 2); }   /* the big glow and galaxy buffers are not kept while Home is back (keep: Home is this world's picture and draws with them in this very frame) */
  pkey = '';   /* Home's painter sizes them for Home's own canvas again */
}
function dispose() {
  stop(); clearWorld();
  [SC, SCJ].forEach(sc => sc && sc.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => x.dispose()); }));
  Object.keys(mats).forEach(k => mats[k].dispose());
  if (BL) { [BL.main, BL.a, BL.b, SKY.rt, BL.out].forEach(t => t && t.dispose()); [BL.bright, BL.blur, BL.comp, BL.dec].forEach(m => m.dispose()); BL.quad.geometry.dispose(); }
  TEX.forEach(t => t.dispose()); if (jel && jel.material.map) jel.material.map.dispose();
  ['pic', 'stand', 'tag'].forEach(k => { if (RVX[k]) { RVX[k].dispose(); RVX[k] = null; } }); RV = null;
  propT.forEach(t => { try { t.dispose(); } catch (e) { } }); propT = []; propG = null;
}
/* the friend in a race (22 Dec 2026; made again 27 Dec 2026 after two real phones: "we still don't see the other playing").
   o: null (gone), or any of { img: canvas (their own picture), name, col (their colour), d (metres along the stream), k (string),
   th (angle round it), h (height of a hop), v (speed), start (true: a race begins, they are at the start line) }.
   - There is someone to see from the first call: until their picture is here a stand-in jelly in their colour is drawn (standIn).
   - Nothing is made per message: the name tag is drawn when the name changes, a picture is taken when a new one is given, the
     stand-in when the colour changes; each into the one canvas and the one texture kept for it. A place only moves numbers.
   - They are always in your picture (rivalSpot): where they really are while that is in view ahead of you, beside you when you are
     level, at your shoulder when they are behind, never further off than the stream can be seen. The chip says the real distance.
   Between two messages the friend keeps moving at their last speed; 3 s after the last one they fade out */
/* rivalSpot: pure. gap: their metres minus yours; dth: their angle round the string minus yours (-PI..PI); side: the side they were
   last drawn on (1 or -1). Written into out (nothing is made per frame): [metres ahead of you they are drawn, angle away from
   yours, side] */
function rivalSpot(gap, dth, side, out) {
  const g = gap > 70 ? 70 : gap < -2.5 ? -2.5 : gap, min = .85 * (1 - Math.min(1, Math.abs(g) / 6));
  const sd = Math.abs(dth) > .15 ? (dth < 0 ? -1 : 1) : (side < 0 ? -1 : 1);
  out[0] = g; out[1] = Math.abs(dth) < min ? sd * min : dth; out[2] = sd; return out;
}
/* end rivalSpot */
/* inView: pure (28 Dec 2026: beside you on a narrow phone the friend stood half outside the picture and the name was cut off).
   x: how far right of the middle of your view a thing is, z: how far in front of your eye (metres), half: half its width,
   tanA: tan(half the view angle) * width / height, so z * tanA is half the picture's width there. Returns how far to move it
   sideways so that it is whole inside the picture; 0 when it already is, or when it is not in front of you. */
function inView(x, z, half, tanA) {
  if (!(z > 1) || !(tanA > 0)) return 0;
  const lim = z * tanA - half; if (lim <= 0) return -x;
  return x > lim ? lim - x : x < -lim ? -lim - x : 0;
}
/* end inView */
const SPOT = [0, 0, 1];
const COL_OK = /^[#a-z0-9(),.% -]{3,40}$/i;
/* a plain glass jelly in the friend's colour: who you see until their own picture is here */
function standIn(cv, col) {
  cv.width = 160; cv.height = 200; const c = cv.getContext('2d'); c.clearRect(0, 0, 160, 200); c.lineCap = 'round';
  c.strokeStyle = col; c.globalAlpha = .7; c.lineWidth = 9;
  for (let i = 0; i < 4; i++) { const x = 44 + i * 24; c.beginPath(); c.moveTo(x, 104); c.quadraticCurveTo(x + (i % 2 ? 11 : -11), 140, x, 172 - (i % 3) * 9); c.stroke(); }
  c.globalAlpha = 1;
  const g = c.createRadialGradient(62, 58, 4, 80, 86, 82); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col); g.addColorStop(1, col);
  c.beginPath(); c.moveTo(16, 110); c.bezierCurveTo(16, 16, 144, 16, 144, 110); c.quadraticCurveTo(80, 128, 16, 110); c.closePath();
  c.fillStyle = g; c.fill(); c.fillStyle = 'rgba(4,20,34,.22)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#0c2238'; c.beginPath(); c.arc(60, 84, 7, 0, TAU); c.fill(); c.beginPath(); c.arc(100, 84, 7, 0, TAU); c.fill();
  c.strokeStyle = '#0c2238'; c.lineWidth = 3; c.beginPath(); c.arc(80, 91, 9, .2 * Math.PI, .8 * Math.PI); c.stroke();
}
function nameTag(cv, name) {
  cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.clearRect(0, 0, 256, 64);
  c.font = '700 30px -apple-system,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = Math.min(244, c.measureText(name).width + 36); c.fillStyle = 'rgba(8,30,38,.72)'; c.beginPath(); (c.roundRect ? c.roundRect((256 - w) / 2, 8, w, 48, 24) : c.rect((256 - w) / 2, 8, w, 48)); c.fill();
  c.fillStyle = '#eaffff'; c.fillText(name, 128, 33);
  return w / 256;   /* how much of the tag's width the name takes (for inView) */
}
const RVX = { made: 0 };   /* how many pictures were drawn or taken for the friend (the probe's count: it stays small for a whole race) */
function rivalTex(key, cv) { let t = RVX[key]; if (!t) { t = RVX[key] = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace; } t.needsUpdate = true; RVX.made++; return t; }
function setRival(o) {
  if (!o) { RV = null; if (rvS) { rvS.visible = false; rvT.visible = false; } if (RVX.pic) { RVX.pic.dispose(); RVX.pic = null; } return false; }
  if (!RV) RV = { s: -1, ts: -1, k: 0, th: 0, tth: 0, h: 0, tht: 0, v: 0, at: -1e9, age: 9, as: 1, a: 0, g: 0, da: 0, side: 1, pic: false, img: null, name: '', col: '', tag: false, tw: 1 };
  const col = typeof o.col === 'string' && COL_OK.test(o.col) ? o.col : RV.col || '#7ef6ff';
  if (o.img && o.img.width > 0) {
    if (o.img !== RV.img) {   /* their own picture: taken once */
      if (RVX.pic) RVX.pic.dispose(); const t = RVX.pic = new T3.CanvasTexture(o.img); t.colorSpace = T3.SRGBColorSpace; RVX.made++;
      rvS.material.map = t; rvS.material.needsUpdate = true; RV.as = o.img.width / o.img.height; RV.img = o.img; RV.pic = true;
    }
  } else if (!RV.pic && col !== RV.col) {   /* nobody's picture yet: the stand-in, drawn once for this colour */
    if (!RVX.cs) RVX.cs = D.createElement('canvas'); standIn(RVX.cs, col);
    rvS.material.map = rivalTex('stand', RVX.cs); rvS.material.needsUpdate = true; RV.as = 160 / 200; RV.col = col;
  }
  if (typeof o.name === 'string' && o.name) {
    const n = o.name.slice(0, 14);
    if (n !== RV.name) {   /* the name tag: drawn once per name */
      if (!RVX.cn) RVX.cn = D.createElement('canvas'); RV.tw = nameTag(RVX.cn, n) || 1;
      rvT.material.map = rivalTex('tag', RVX.cn); rvT.material.needsUpdate = true; RV.name = n; RV.tag = true;
    }
  }
  if (o.d >= 0 && isFinite(o.d)) rivalAt(+o.d, o.k, o.th, o.h, o.v);
  /* a race is starting: they are at the start line, beside where you will be, there on the very first frame */
  else if (o.start) { rivalAt(clamp(S0, 7, C.sp - 6), 0, 0, 0, 0); RV.s = RV.ts; RV.th = 0; RV.h = 0; RV.a = 1; RV.g = 0; RV.side = 1; RV.da = .85; }
  return true;
}
/* where the friend's phone says they are: numbers only, five times a second for a whole race (ride-lobby.js) */
function rivalAt(d, k, th, h, v) {
  if (!RV || !(d >= 0) || !isFinite(d)) return false;
  k = k | 0; RV.k = k > 0 && STR[k] ? k : 0; RV.ts = Math.min(d, C.finish + 40); RV.tth = isFinite(+th) ? +th : 0; RV.tht = clamp(+h || 0, 0, 12); RV.v = clamp(+v || 0, 0, 140); RV.at = performance.now(); RV.age = 0;
  if (RV.s < 0 || Math.abs(RV.s - RV.ts) > 60) { RV.s = RV.ts; RV.th = RV.tth; RV.h = RV.tht; }
  return true;
}
function rivalTick(dt) {
  if (!RV || !rvS) return;
  RV.age = (performance.now() - RV.at) / 1000;   /* real seconds since their phone last said where they are */
  const live = RV.ts >= 0 && (G.mode === 'ride' || G.mode === 'end' || G.mode === 'launch') && RV.age < 3;
  RV.a = lerp(RV.a, live ? 1 : 0, Math.min(1, dt * 5));
  if (RV.a < .02) { rvS.visible = false; rvT.visible = false; return; }
  if (RV.age < 1.2) RV.ts = Math.min(RV.ts + RV.v * dt, C.finish + 40);
  RV.s = lerp(RV.s, RV.ts, Math.min(1, dt * 6)); RV.th = lerp(RV.th, RV.tth, Math.min(1, dt * 8)); RV.h = lerp(RV.h, RV.tht, Math.min(1, dt * 10));
  /* where they are drawn: on their own string where they are, but always in your picture and never inside your own companion */
  const same = RV.k === (G.k | 0), q = rivalSpot(RV.s - G.s, same ? wrapA(RV.th - G.th) : 9, RV.side, SPOT); RV.side = q[2];
  RV.g = lerp(RV.g, q[0], Math.min(1, dt * 8)); RV.da = same ? lerp(RV.da, q[1], Math.min(1, dt * 8)) : 0;
  const sd = clamp(G.s + RV.g, 0, C.finish + 40), th = same ? G.th + RV.da : RV.th;
  const f = frameAt(sd, FRV); if (RV.k && !offAt(RV.k, sd, ORV)) offC(0, sd, ORV); else offC(RV.k, sd, ORV); nAt(f, th, NRV);
  rvS.position.copy(f.p).addScaledVector(f.r, ORV.x).addScaledVector(f.u, ORV.y).addScaledVector(NRV, RJ + RV.h);
  const sc = 2.1 * JK, pu = RM() ? 1 : 1 + Math.sin(G.ph + 1.7) * .04; rvS.scale.set(sc * RV.as * pu, sc / pu, 1); rvS.material.opacity = .92 * RV.a; rvS.visible = true;
  /* whole inside the picture, body and name (inView) */
  const tanA = Math.tan(CAM.fov * Math.PI / 360) * CAM.aspect; CRT.set(1, 0, 0).applyQuaternion(CAM.quaternion); CFW.set(0, 0, -1).applyQuaternion(CAM.quaternion);
  NRV.copy(rvS.position).sub(CAM.position); rvS.position.addScaledVector(CRT, inView(NRV.dot(CRT), NRV.dot(CFW), sc * RV.as * .5, tanA));
  /* their name: over their head as YOU see it (the camera's up, not the string's: beside you the string's leans away), and larger
     the further off they are, so it can still be read */
  rvT.visible = RV.tag; if (RV.tag) { const far = clamp(CAM.position.distanceTo(rvS.position) / 14, 1, 3); CUP.set(0, 1, 0).applyQuaternion(CAM.quaternion); rvT.position.copy(rvS.position).addScaledVector(CUP, sc * .5 + .6 * far); rvT.scale.set(3.4 * far, .85 * far, 1); rvT.material.opacity = RV.a;
    NRV.copy(rvT.position).sub(CAM.position); rvT.position.addScaledVector(CRT, inView(NRV.dot(CRT), NRV.dot(CFW), 1.7 * far * RV.tw, tanA)); }
}
/* the rider's picture: the user's companion, drawn into a canvas by the page */
function setJelly(cv) {
  const old = jel.material.map, t = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace;
  jel.material.map = t; jel.material.needsUpdate = true; if (old) old.dispose();
  JAS = cv.width / cv.height;
}

/* ---------- build ---------- */
seed0 = seed = 7; makeScene(); buildCourse(); buildStrings(); buildWorld();
BL.comp.uniforms.tm.value = tintM(null);
setHome();
try { TEX.forEach(t => R3.initTexture(t)); } catch (e) { }   /* every picture on the graphics card now: no stall when the next part of the world comes into view */
return {
  R3, set: SET.name, src: SET.tex.front, props: setProps, on: () => on, paint: paintHome, goHome, time: () => picM.material.uniforms.uT.value, renew: () => { if (!on) renew(); }, fresh: () => { if (!on) fresh(); }, used: () => used, lendTo: l => { SIZE = l.size; }, setJelly, rival: setRival, rivalAt, rivalLook: () => (RV ? { on: !!(rvS && rvS.visible), pic: RV.pic, name: RV.name, s: +RV.s.toFixed(1), gap: +(RV.s - (G ? G.s : 0)).toFixed(1), drawn: +RV.g.toFixed(1), k: RV.k, a: +RV.a.toFixed(2), made: RVX.made, at: (() => { CAM.updateMatrixWorld(); const q = project(rvS.position); return [Math.round(q.x), Math.round(q.y)]; })() } : null),
  pos: () => (G ? { mode: G.mode, d: +G.s.toFixed(1), k: G.k | 0, th: +G.th.toFixed(2), h: +(G.air && G.air.hop ? G.air.h || 0 : 0).toFixed(2), v: +G.v.toFixed(1), score: G.score } : null), start, stop, dispose, again, keyDown, keyUp, down, move, up, size, resume: kick,
  steer: steerBy, steered: () => ext.on, pace: paceBy, shield: shieldBy,
  /* a race (ride-race.js): both phones make this stream from the same number, the same way (renew), so its light and cells are the same */
  /* 27 Dec 2026: made again only when it is another stream or this one was ridden; untouched it is already the race's (no stall at the start) */
  raceCourse: n => { n = +n || 7; if (on) return seed0 === n; if (seed0 !== n || used) { seed0 = n; used = true; renew(); } return true; },
  stepBack,
  closeX: () => { if (G && G.mode === 'ride' && G.score && !G.leaving && !G.auto) { finish(true); return true; } return false; },   /* the X with light caught shows the end card first (never the autoplay's) */
  compile: () => { try { R3.compile(SC, CAM); R3.compile(SCJ, CAM); } catch (e) { } },
  /* 13 Dec 2026 (Emmanuel: "going back to the home ... has this weird restart game transition ... It was chilling the whole time as you
     were gone"): made again after Home was away (freed a minute later, freeLater), the world is there at once as Home left it: the
     stream does not grow out through the arch again, the glow is at Home's own */
  grownNow: () => { if (on || homeK >= 1) return; grown(9); BL.k = .4; BL.vg = .25; },
  state: () => G, course: () => C, items: () => IT, strings: () => STR, jump: jump, target: () => G && G.mode === 'ride' ? jumpTarget() : -1,
  worlds: () => WLD.map(w => ({ i: w.i, x: +w.c.x.toFixed(1), y: +w.c.y.toFixed(1), z: +w.c.z.toFixed(1), r: +w.r.toFixed(1) })),
  pull: i => { const w = WLD.find(v => v.i === i); if (!w || !G || (G.mode !== 'ride' && G.mode !== 'fly') || G.leaving) return false; pullIn(w); return true; },
  tapAt: (x, y) => tapAt(x, y),
  way: () => { if (G && G.mode === 'fly' && !G.leaving) { const n = nearStream(G.fp, NS); if (n) toStream(n); } },
  pointOf: (k, s) => { const v = cenAt(k, s, V3()); return { x: v.x, y: v.y, z: v.z }; },
  wheel, view: on => (on ? enterView() : (leaveView(), true)),
  povKeep: (x, y, z) => { const v = V3(x, y, z), o = povKeep(v); return { x: v.x, y: v.y, z: v.z, hit: !!o }; },
  screenOf: v => { CAM.updateMatrixWorld(); const q = project(V3(v.x, v.y, v.z)); return { x: +q.x.toFixed(1), y: +q.y.toFixed(1), d: +q.d.toFixed(1), px: q.px }; },
  look: () => G ? { mode: G.mode, hold: HOLD, jx: (() => { CAM.updateMatrixWorld(); const q = project(jel.position); return [Math.round(q.x), Math.round(q.y)]; })(), s: +G.s.toFixed(1), v: +G.v.toFixed(1), score: G.score, got: G.got, total: G.total, k: G.k, th: +G.th.toFixed(2), portal: G.portal, fin: C.finish, set: SET.name,
    time: +G.time.toFixed(1), hits: G.hits, lost: G.lost, auto: !!G.auto, tread: G.tread != null ? +G.tread.toFixed(1) : null, beat: +G.beat.toFixed(2), shield: !!G.shield, shieldShown: !!(shS && shS.visible), shielded: G.shielded, autoplay: AUTO ? AUTO.n : 0, sign: !!(AUTO && !AUTO.gone), card: END.classList.contains('on'), res: G.res ? { score: G.res.score, md: G.res.md, st: G.res.st, best: G.res.board.isBest, rank: G.res.board.rank, xp: G.res.pay ? G.res.pay.xp : null } : null,
    xmas: XM.on ? { bubble: XM.w ? { s: +XM.s.toFixed(1), x: +XM.w.c.x.toFixed(1), y: +XM.w.c.y.toFixed(1), z: +XM.w.c.z.toFixed(1), r: XM.w.r } : null, gifts: XM.gifts.map(g => ({ i: g.i, got: g.got, x: +g.p.x.toFixed(1), y: +g.p.y.toFixed(1), z: +g.p.z.toFixed(1) })), got: G.xg | 0, flakes: !!(XM.fl && XM.fl.visible) } : null,
    bday: BD, vmax: vMax(), cruise: +G.cruise.toFixed(1), energy: +G.energy.toFixed(1),
    fly: G.mode === 'fly' ? [+G.fp.x.toFixed(1), +G.fp.y.toFixed(1), +G.fp.z.toFixed(1)] : null, inW: G.mode === 'fly' && G.inW ? G.inW.i : -1,
    view: G.vw ? G.vw.ph : null,
    pov: G.mode === 'pov' && G.pv ? { p: [+G.pv.p.x.toFixed(2), +G.pv.p.y.toFixed(2), +G.pv.p.z.toFixed(2)], yaw: +G.pv.yaw.toFixed(2), joy: joy.id != null } : null,
    near: G.mode === 'fly' && NS.d !== undefined ? { k: NS.k, s: NS.s, d: +NS.d.toFixed(1), x: +NS.x.toFixed(1), y: +NS.y.toFixed(1), z: +NS.z.toFixed(1) } : null } : null
};
}


/* ---------- the page side: when a tap rides, borrowing and giving back the canvas ---------- */
let R = null, busy = false, leaving = false, freeT = 0, jelCv = null, POVN = false;   /* POVN: the tap being made is through her eyes (pov) */
const w3 = () => W.LowiWorld3D;
const hooks = {
  alive: () => { const a = w3(); return !!(a && R && a.renderer === R.R3 && a.state === 'ready' && !a.lost); },
  lost: () => lostIt(),
  exit: () => exit(),
  home: () => homeEye()
};
/* Home's own eye (looking straight ahead) and her place in it: where the way home ends, for the X and for Again */
function homeEye() {
  const hs = W.LowiHomeStream, jh = W.LowiJellyHome; let v = null, spot = null;
  try { if (hs && hs.ahead && hs.view) { hs.ahead(); v = hs.view(); } } catch (e) { v = null; }
  try { spot = jh && jh.homeSpot ? jh.homeSpot() : null; } catch (e) { spot = null; }
  return { v, spot };
}
/* the stream Home is up and settled, the 3D world is free to lend, nothing else is going on.
   27 Dec 2026 (a report from an iPhone that the game would not start): the answer is no longer only yes or no.
   why() says which thing is in the way, in one word; '' = the ride can start. whyOf is pure (tests): the first that applies, in
   this order. Three kinds:
   - it does not pass by itself: motion (the phone's Reduce Motion), calm (Calm mode), nowebgl, savedata, lost (the 3D picture gave
     up for good), off. A start says these in words, with what to do (CANT).
   - it passes in a moment and a tap on her waits for it, then the ride begins by itself (TAPW): loading (the 3D world or Home's
     picture is still coming, the first seconds after the app opens), restoring (the 3D picture is coming back), leaving (she is
     flying home from a ride), busy (a start is under way), making (ready()).
   - it passes, but the person is doing something else, so a tap on her stays hers (a pet, as before): on (a ride is running), lent
     (something else is drawing with the 3D picture), nohome (this Home is not the stream Home), away (the stream is not showing),
     water (pinched out, or the view is still settling after another tab). A race waits for these too (WAITS).
   canRide() is the same yes or no as before, plus Home's picture being whole. */
function whyOf(e) {
  if (e.on) return 'on'; if (e.leaving) return 'leaving'; if (e.busy) return 'busy';
  if (e.rm) return 'motion'; if (e.calm) return 'calm';
  if (e.state === 'fallback') return ({ 'no-webgl': 'nowebgl', 'save-data': 'savedata', 'context-lost': 'lost', 'reduced-motion': 'motion' })[e.fall] || 'off';
  if (!e.home) return 'nohome';
  if (e.state !== 'ready' || !e.gl) return 'loading';
  if (e.lost) return 'restoring'; if (e.lent) return 'lent';
  if (!e.stream) return 'away'; if (!e.water) return 'water';
  return e.pano ? '' : 'loading';
}
/* end whyOf */
const CANT = { motion: 'noMotion', calm: 'noCalm', nowebgl: 'noWebgl', savedata: 'noData', lost: 'noLost', off: 'noOff' };   /* the sentence (TX) for each thing that does not pass */
const cantText = y => { const t = texts(); return t[CANT[y]] || ''; };
const WAITS = { on: 1, leaving: 1, busy: 1, loading: 1, restoring: 1, lent: 1, nohome: 1, away: 1, water: 1, making: 1 };
const TAPW = { leaving: 1, busy: 1, loading: 1, restoring: 1, making: 1 };
function why(ignoreBusy) {
  const a = w3(); let calm = false, l = null;
  try { const S = W.LowiGalaxyStill; calm = !!(S && S.navOff && S.navOff()); } catch (e) { }
  try { l = W.LowiHomeStream && W.LowiHomeStream.look(); } catch (e) { l = null; }
  return whyOf({ on: !!(R && R.on()), leaving, busy: busy && !ignoreBusy, rm: RM(), calm, state: a ? a.state : '', fall: a ? a.why : '',
    home: H.classList.contains('wh-on'), gl: !!(a && a.renderer && a.THREE && a.lend), lost: !!(a && a.lost), lent: !!(a && a.lent && a.lent()),
    stream: !!(l && l.on), water: !!(l && l.k > .9), pano: !!homePano() });
}
function canRide(ignoreBusy) { return !why(ignoreBusy); }
function prepare() { return Promise.all([loadImgs(), jellyArt()]).then(r => { jelCv = r[1]; return !!(r[0] && r[1]); }); }
/* where Home's bubbles are right now: each bursts into sparkles there when the ride takes over */
function spots() {
  const out = [], vw = innerWidth, vh = innerHeight;
  if (H.classList.contains('aq-on') && !H.classList.contains('aq-holo')) return out;   /* her aquarium: no bubbles are showing, so none burst */
  D.querySelectorAll('#spHome button, #spHome [role="button"], #tabbar .tb').forEach(e => {
    if (out.length >= 16 || e.closest('#spBubble')) return;
    const r = e.getBoundingClientRect(); if (r.width < 24 || r.width > 170 || r.height < 24 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
    out.push({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });
  return out;
}
/* what you put in his home (your plants, your letter stones): the same pictures in the same places in the ride's home (setProps) */
function homeProps() {
  let out = [];
  for (const m of [W.LowiJellyGarden, W.LowiStoneLetters, W.LowiCaveGifts]) { try { if (m && m.ridePics) out = out.concat(m.ridePics() || []); } catch (e) { } }
  return out;
}
/* the start itself, when nothing is in the way: true = it began, or begins as soon as the ride's pictures are here */
let tapN = 0, BERR = false;
function tapNow(at, fly) {   /* at: { x, y, h } on screen, where her 3D body is (jelly-home.js): the ride begins from there, not from her bubble. fly: { lon, lat } = she flies out of the home that way, free (a touch on the open sky) */
  if (!canRide()) return false;
  if (!at) { try { at = (W.LowiJellyHome && W.LowiJellyHome.rideFrom && W.LowiJellyHome.rideFrom()) || null; } catch (e) { at = null; } }   /* her 3D body, wherever it is */
  const b = D.querySelector('#spBubble .tmg-plant') || D.getElementById('spBubble'), r = b && b.getBoundingClientRect();
  const S = homePano(), okAt = !!(at && isFinite(at.x) && isFinite(at.y)); if (!S || (!okAt && (!r || r.width < 4 || r.height < 4))) return false;
  busy = true; H.classList.add('lr-wait');
  SND('prime');   /* inside the tap: iOS lets the ride's sound start */
  const from = { x: okAt ? at.x : r.left + r.width / 2, y: okAt ? at.y : r.top + r.height / 2, h: okAt && at.h > 8 ? at.h : r && r.height > 4 ? Math.max(r.height, r.width / (260 / 310)) : Math.max(90, innerHeight * .16), spots: spots(), fly: fly && isFinite(fly.lon) && isFinite(fly.lat) ? { lon: +fly.lon, lat: +fly.lat } : null, pov: POVN }, mid = R ? 0 : homeMiddle();   /* 10 Dec: made already (Home is its picture): it starts from wherever you look, at once */
  if (R && jelCv && !R.on()) { H.classList.remove('lr-wait'); begin(from, S); return true; }   /* the world is made: it begins in this very frame */
  /* 27 Dec 2026: the pictures get START.wait ms (a request that never answers no longer keeps "busy" for good, with no way to
     start again), and only the newest tap may begin the ride (never one that gave up, seconds later, on another screen) */
  const tok = ++tapN;
  Promise.all([Promise.race([prepare(), new Promise(res => setTimeout(() => res(false), START.wait))]), new Promise(res => setTimeout(res, mid))]).then(([ok]) => {
    if (tok !== tapN) return;
    H.classList.remove('lr-wait');
    if (!ok || !canRide(true)) { busy = false; RACE = null; return; }
    begin(from, S);
  }, () => { if (tok !== tapN) return; busy = false; RACE = null; H.classList.remove('lr-wait'); });
  return true;
}
/* 27 Dec 2026: a tap that asks for the game never ends in silence (the owner's rule: nothing sits still without saying why).
   - Nothing in the way: it begins (tapNow).
   - Something a tap waits for (TAPW: the world is still loading in the first seconds after the app opens, the 3D picture is
     coming back, she is flying home, the ride's pictures are on their way): after START.say ms she says "Getting the stream
     ready…" in her own bubble (the toast where she has none), and the ride begins by itself as soon as it can, for up to
     START.wait ms. Then: "not ready yet, tap again", or "could not load" when the pictures never came. If the person goes on to
     another screen meanwhile, nothing starts behind their back.
   - Something that does not pass (reduced motion, Calm mode, no WebGL, Data Saver, the 3D picture gone for good): one plain
     sentence saying why and what to do (CANT), at most once every START.again ms; in between the tap is hers again (a pet).
   - Anything else (a ride is on, pinched out, not the stream Home): the tap is hers, as before.
   true = the ride took the tap (it began, it is on its way, or it said why not). */
const START = { wait: 8000, say: 600, again: 60000 };
let PW = 0, saidWhy = '', saidAt = -1e9, mkAt = 0;
function tell(text, hers) {
  if (!text) return false;
  try { if (hers && W.LowiJellyTalk && W.LowiJellyTalk.tell && W.LowiJellyTalk.tell(text)) return true; } catch (e) { }
  try { const f = (W.LowiR2 && W.LowiR2.toast) || W.toast; if (typeof f === 'function') { f(text); return true; } } catch (e) { }
  return false;
}
function sayWhy(y, force) {
  const now = performance.now(); if (!force && y === saidWhy && now - saidAt < START.again) return false;
  if (!tell(cantText(y) || texts().later)) return false;
  saidWhy = y; saidAt = now; return true;
}
function stopWait() { if (PW) { clearTimeout(PW); PW = 0; } }
/* Home is what the person is looking at: its tab, with no page, sheet or card over it (a start that waits ends when they went on) */
const OVER = '.r2-ov, #sheetwrap.on, .ld-shell, .cf-ov, .evc-ov, #lhEvolution, #rrPage, #rlPage';
function front() {
  try { const th = D.getElementById('tab-home'); if (D.hidden || (th && !th.classList.contains('active'))) return false;
    return !Array.prototype.some.call(D.querySelectorAll(OVER), e => e.getClientRects().length > 0); } catch (e) { return true; }
}
function tap(at) {
  if (PW) return true;   /* a start is already on its way */
  const y0 = why();
  if (y0 && !WAITS[y0]) return sayWhy(y0);
  if (y0 ? !TAPW[y0] : !tapNow(at)) return false;
  if (R && R.on()) return true;   /* it began in this very frame */
  if (y0) SND('prime');   /* inside the tap: iOS lets the ride's sound start, also when the start has to wait */
  BERR = false; const t0 = performance.now(); let said = false, n = 0;
  const loop = () => {
    PW = 0; if (R && R.on()) return;
    const drop = () => { tapN++; if (busy) { busy = false; H.classList.remove('lr-wait'); } };
    if (!front()) { drop(); return; }   /* they went on: nothing starts behind their back */
    const t = performance.now() - t0, y = why();
    if (y && !WAITS[y]) { sayWhy(y, true); return; }
    if (BERR) { BERR = false; tell(texts().later); return; }
    if (!said && t >= START.say) said = tell(texts().wait, true);   /* 28 Dec 2026: if nothing could say it yet (the first second of the app), it is tried again at the next look */
    if (!y) { tapNow(null); if (R && R.on()) return; }
    if (t >= START.wait || ++n > 80) { const load = busy; drop(); tell(load ? texts().noload : texts().later); return; }
    PW = setTimeout(loop, 200);
  };
  PW = setTimeout(loop, 200);
  return true;
}
function begin(from, S) {
  const a = w3(), u = ui(); words();
  /* 10 Dec: on Home her aquarium fills the screen, so the canvas stays where it is, under Home's own look, and the ride's layer is
     only its controls (see body-world-3d.js lend). Anywhere else (the tour, a canvas that does not fill the screen) it moves into
     the ride's own layer as before. */
  let stay = false;
  try { const cv = a.renderer.domElement, r = cv.getBoundingClientRect(), tour = !!(W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn());
    stay = !tour && H.classList.contains('aq-on') && Math.abs(r.left) < 1 && Math.abs(r.top) < 1 && Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2; } catch (e) { stay = false; }
  const l = a.lend(u.gl, { stay }); if (!l) { busy = false; return; }
  u.root.classList.toggle('lr-stay', stay);
  try {
    /* a new renderer, or Home made its pictures again: the ride is made again */
    if (R && (R.R3 !== l.renderer || R.src !== S.tex.front)) { try { R.dispose(); } catch (e) { } R = null; }
    if (!R) { R = make(l.THREE, l.renderer, u, hooks, S); R.lendTo(l); R.size(); R.compile(); }
    R.lendTo(l); clearTimeout(freeT);
    if (jelCv) R.setJelly(jelCv);
    try { R.props(homeProps()); } catch (e) { }
    if (RACE) R.raceCourse(RACE.seed);
    u.root.hidden = false; u.root.removeAttribute('aria-hidden'); u.root.classList.remove('lr-out'); H.classList.add('lr-on');
    R.start(from); SND('start', 0); sndPaint();
    try { u.x.focus({ preventScroll: true }); } catch (e) { }
  } catch (e) {
    try { console.warn('stream ride', e); } catch (x) { }
    try { if (R) R.stop(); } catch (x) { }
    u.root.hidden = true; u.root.setAttribute('aria-hidden', 'true'); H.classList.remove('lr-on');
    try { a.unlend(); } catch (x) { }
    BERR = true; RACE = null;   /* a start that broke is not tried again and again (tap() says so once) */
  }
  busy = false;
}
/* 10 Dec 2026: back Home with the camera. She swims home, the camera draws back to Home's own eye, and on the frame it gets there
   the canvas goes back to Home, whose picture is this same world from this same camera: nothing to see but the game's controls
   leaving. (Where that cannot be: the light, below.) */
function exit() {
  if (!R || !R.on() || leaving) return;
  const u = ui(), h = homeEye(), v = h.v, spot = h.spot;
  let going = false;
  try { going = !!(v && R.goHome(v, spot, landed)); } catch (e) { going = false; }
  if (!going) { exitLight(); return; }
  leaving = true; RACE = null; SND('stop'); u.end.classList.remove('on'); u.root.classList.add('lr-home');
}
function landed() {
  const u = ui(), a = w3();
  leaving = false;
  /* Home's water, veins and lights carry on from the ride's own last frame (Home's clock stood still while she was out) */
  try { const hs = W.LowiHomeStream; if (hs && hs.time && R.time) hs.time(R.time()); } catch (e) { }
  try { R.stop(true); } catch (e) { }
  try { const jh = W.LowiJellyHome; if (jh && jh.arrive) jh.arrive(); } catch (e) { }
  try { if (a && a.unlend) a.unlend(); } catch (e) { }
  u.root.hidden = true; u.root.setAttribute('aria-hidden', 'true'); u.root.classList.remove('lr-home', 'lr-out'); H.classList.remove('lr-on');
  freeLater();
  /* the ride's light and cells are made again in a quiet moment (the same course: from Home nothing of it changes) */
  const again = () => { try { if (R && !R.on() && !busy && R.used()) R.renew(); } catch (e) { } };
  if (W.requestIdleCallback) W.requestIdleCallback(again, { timeout: 2500 }); else setTimeout(again, 900);
  if (PEND) { const pd = PEND; PEND = null; setTimeout(() => { try { W.LowiStreamRide.race(pd.code, pd.seed); } catch (e) { } }, 600); }
}
/* back Home through the light: the canvas goes home first, then the light fades and Home is there as it was */
function exitLight() {
  if (!R || !R.on() || leaving) return;
  leaving = true; RACE = null; const u = ui(); SND('stop');
  u.root.setAttribute('aria-hidden', 'true'); u.end.classList.remove('on');
  u.flash.classList.toggle('dark', RM()); u.flash.classList.add('on');
  setTimeout(() => {
    try { R.stop(); } catch (e) { }
    try { const a = w3(); if (a && a.unlend) a.unlend(); } catch (e) { }
    u.root.classList.add('lr-out'); H.classList.remove('lr-on');
    requestAnimationFrame(() => u.flash.classList.remove('on'));
    setTimeout(() => { u.root.hidden = true; u.root.classList.remove('lr-out'); u.flash.classList.remove('dark'); leaving = false; freeLater();
      if (PEND) { const pd = PEND; PEND = null; setTimeout(() => { try { W.LowiStreamRide.race(pd.code, pd.seed); } catch (e) { } }, 600); } }, 800);
  }, 340);
}
/* the graphics context went away mid-ride: no goodbye, Home takes over at once and the ride is built again next time */
function lostIt() {
  const u = ui(); SND('stop');
  /* 27 Dec 2026: it never just ends without a word, and a race that was on is over for this phone (the next ride is not its) */
  const race = RACE ? RACE.code : null; RACE = null; PEND = null; tell(texts().stopped);
  try { W.dispatchEvent(new CustomEvent('lowi:ride-lost', { detail: { race } })); } catch (e) { }
  try { R.stop(); } catch (e) { }
  try { const a = w3(); if (a && a.unlend) a.unlend(); } catch (e) { }
  u.root.hidden = true; u.root.setAttribute('aria-hidden', 'true'); u.root.classList.remove('lr-out'); H.classList.remove('lr-on');
  try { R.dispose(); } catch (e) { } R = null; leaving = false;
}
/* a while after Home last drew with it nothing of it is kept (pictures, models, glow buffers): Home has the memory again.
   13 Dec 2026 (Emmanuel: "going back to the home ... has this weird restart game transition ... It was chilling the whole time as you
   were gone"): kept for KEEP_MS (it was 45 s), so a visit to Community, the Studio or the widgets comes back to the same world, its
   stream through the arch still there, never made and grown again */
const KEEP_MS = 600000;
function freeLater(ms) {
  clearTimeout(freeT);
  freeT = setTimeout(() => { freeT = 0;
    if (!R || R.on() || leaving) return;
    if (performance.now() - paintT < KEEP_MS) { freeLater(60000); return; }   /* Home is drawing with it, or was not long ago: kept */
    try { R.dispose(); } catch (e) { } R = null; IMG = {}; imgsP = null; SND('dispose'); }, ms || 60000);
}
D.addEventListener('pointerdown', e => { const t = e.target; if (t && t.closest && t.closest('#spBubble') && canRide()) prepare(); }, { capture: true, passive: true });

/* ---------- Home in the game: the page's world asks this on every frame it draws (body-world-3d-scene.js setPainter) ----------
   true = the ride's world drew his home as this frame's background. It does while Home shows his home whole (home-stream.js
   inHome), the 3D world is live and the ride is made (made in a quiet moment after Home first shows, kept while Home is up). */
let making = false, paintT = 0, homeShown = false;   /* homeShown: this world has drawn Home once already (its first growing is over) */
function homeOk() {
  if (leaving || busy || RM() || !H.classList.contains('wh-on')) return false;
  const a = w3(), hs = W.LowiHomeStream; if (!a || a.state !== 'ready' || a.lost || !a.renderer || !a.THREE || (a.lent && a.lent()) || !hs || !hs.inHome || !hs.inHome()) return false;
  try { const S = W.LowiGalaxyStill; if (S && ((S.navOff && S.navOff()) || (S.level && S.level() >= 2))) return false; } catch (e) { }
  return true;
}
function homeMake() {
  if (making || R) return; making = true;
  const go = () => prepare().then(ok => {
    making = false; if (!ok || R || !homeOk()) return;
    const S = homePano(), a = w3(); if (!S) return;
    try { const u = ui(); words(); R = make(a.THREE, a.renderer, u, hooks, S); if (jelCv) R.setJelly(jelCv); R.compile(); if (homeShown) R.grownNow(); paintT = performance.now(); freeLater(); } catch (e) { try { console.warn('stream ride', e); } catch (x) { } R = null; }
  }, () => { making = false; });
  if (W.requestIdleCallback) W.requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 300);
}
function homePaint(dt) {
  const hs = W.LowiHomeStream; let ok = false;
  if (homeOk()) {
    const S = homePano(), a = w3();
    if (R && S && (R.R3 !== a.renderer || R.src !== S.tex.front)) { try { R.dispose(); } catch (e) { } R = null; }
    if (!R) homeMake();
    else if (S && !R.on()) { try { ok = R.paint(dt, hs.view()) || false; } catch (e) { ok = false; } }
  }
  if (ok) { paintT = performance.now(); homeShown = true; } else if (R && !R.on() && !freeT && !leaving && !busy) freeLater();   /* Home is away: about a minute later the ride's world is freed */
  try { if (hs && hs.painted) hs.painted(ok || null); } catch (e) { }
  return !!ok;
}
function hookPainter(a) { a = a || w3(); try { if (a && a.setPainter) a.setPainter(homePaint); } catch (e) { } }
hookPainter(); W.addEventListener('lowi:world3d-ready', e => hookPainter(e && e.detail));
W.addEventListener('keydown', e => { if (R && R.on() && !leaving) R.keyDown(e); }, true);
W.addEventListener('keyup', e => { if (R && R.on()) R.keyUp(e); }, true);
W.addEventListener('resize', () => { if (R && R.on() && !leaving) R.size(); });
/* turned on its side: again once the turn is over (the first resize can come with the old shape) */
const turned = () => { [60, 250, 600].forEach(ms => setTimeout(() => { if (R && R.on() && !leaving) R.size(); }, ms)); };
W.addEventListener('orientationchange', turned);
try { if (W.screen && W.screen.orientation && W.screen.orientation.addEventListener) W.screen.orientation.addEventListener('change', turned); } catch (e) { }
D.addEventListener('visibilitychange', () => { if (!D.hidden && R && R.on()) { R.size(); R.resume(); } });   /* back in the app: the ride goes on */
W.addEventListener('lowi:lang', () => { if (UI) words(); });

W.LowiStreamRide = {
  /* 13 Dec 2026 (Emmanuel: "When I tap the world, the companion flies not through the stream, it flies off"): every start from Home is
     the launch into the stream (she dips into the water, the stream carries her); fly(at, dir) is kept for old callers and launches too.
     Flying free (flyOut) is only reached inside the ride itself. */
  tap: at => tap(at), fly: at => tap(at), exit, canRide: () => canRide(),
  /* 27 Dec 2026: why() = the one word for what is in the way ('' = it can start); waits(y) = it passes by itself; words(y) = the
     sentence for a reason that does not pass (or for 'wait' / 'later' / 'noload'); say(k) = that sentence said now (her bubble for
     'wait', else the toast); ready(seed) = a race is about to start: what its start needs is made now (the stream from that seed,
     her picture), so that at zero it begins in that very frame on both phones; '' = it can and all is made, 'making' = in a
     moment; START the times */
  why: () => why(), waits: y => !!WAITS[y], words: y => { const t = texts(); return cantText(y) || (y === 'wait' ? t.wait : y === 'noload' ? t.noload : t.later); },
  say: k => tell(k === 'wait' ? texts().wait : cantText(k) || (k === 'noload' ? texts().noload : texts().later), k === 'wait'),
  ready: n => {
    const y = why(); if (y) { mkAt = 0; return y; }
    let made = false; try { if (!R) homeMake(); else { if (!R.on()) R.raceCourse(+n || 7); if (jelCv) made = true; else prepare(); } } catch (e) { }
    if (made) { mkAt = 0; return ''; }
    if (!mkAt) mkAt = performance.now();
    return performance.now() - mkAt < 4000 ? 'making' : '';   /* not made here in a quiet moment: the start makes it, as it always did */
  },
  START,
  /* through her eyes (10 Dec 2026): the camera becomes her eyes at Home and you swim her through his home; false = not now */
  pov: at => { POVN = true; try { return tapNow(at); } finally { POVN = false; } },
  povKeep: (x, y, z) => (R && R.povKeep ? R.povKeep(x, y, z) : null),
  look: () => { const a = w3(); return { on: !!(R && R.on()), built: !!R, busy, leaving, lent: !!(a && a.lent && a.lent()), ride: R ? R.look() : null }; },
  /* the friend you race, drawn on your stream (ride-lobby.js): rival(null) takes them away; pos() is what your phone sends */
  rival: o => !!(R && R.rival && R.rival(o)), rivalAt: (d, k, th, h, v) => !!(R && R.rivalAt && R.rivalAt(d, k, th, h, v)), rivalLook: () => (R && R.rivalLook ? R.rivalLook() : null), pos: () => (R && R.on() && R.pos ? R.pos() : null),
  state: () => (R ? R.state() : null), course: () => (R ? R.course() : null), items: () => (R ? R.items() : null), strings: () => (R ? R.strings() : null),
  jump: () => { if (R) R.jump(); }, target: () => (R ? R.target() : -1),
  worlds: () => (R ? R.worlds() : []), pull: i => !!(R && R.pull(i)), tapAt: (x, y) => { if (R) R.tapAt(x, y); }, screenOf: v => (R ? R.screenOf(v) : null), pointOf: (k, s) => (R ? R.pointOf(k, s) : null),
  view: on => !!(R && R.view(on)),
  steer: v => { if (R && R.on()) R.steer(v); },   /* play without hands (ride-hands-free.js): { x, go } every frame, null lets go */
  /* 15 Dec 2026, Treadmill (ride-hands-free.js): every frame the pace (0..1, or { v }; null lets go) and whether the weights' shield is up */
  pace: v => { if (R && R.on()) R.pace(v); }, shield: on => { if (R && R.on()) R.shield(on); },
  /* race(code, seed): the next ride is this race's, on the stream made from seed. From the score card it is Again; from Home it starts
     the ride. false = it cannot start now. raceOn(): the race the running ride belongs to */
  race: (code, n) => {
    n = +n || 7; if (!code || leaving) return false;
    if (R && R.on()) {
      if (R.raceCourse(n)) { RACE = { code: String(code), seed: n }; R.again(); return true; }
      PEND = { code: String(code), seed: n }; exit(); return true;   /* another stream is out: she flies home, then takes the race's (landed) */
    }
    if (!canRide()) return false;
    RACE = { code: String(code), seed: n }; if (!tapNow()) { RACE = null; return false; } return true;
  },
  raceOn: () => (RACE ? RACE.code : null)
};
})();
