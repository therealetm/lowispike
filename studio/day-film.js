/* studio/day-film.js (1 Jan 2027, DECISIONS.md "What I eat in a day"): the page that turns the Kitchen's "Your day, two ways" into ONE
   video: the day as it is, then the same day in the same places with another plate, with both totals at the end.
   Opened only by a tap in the Kitchen (studio-frame.js day(o, {from})), over the page it came from; Back goes there again.
   o = {day: [{slot, u: {n, kcal, carbs, eur, min}, f: {...}}], key} (eat-core.js film()) or {job: id}: the page of that video.
   Nothing is sent before the button: it says what goes along. The rest is the same way as every other video here (handoff.js):
   free preview first, the finished video only after the person's yes. The rules of the film: connect-core.js dayJobOf.
   1 Jan 2027, night (the owner: "some people have a different profile picture, not of themselves ... they specifically have to select a
   picture of themselves ... front, side, and body if they want to. Face is enough, but more is better"): the first box asks for these three.
   Only they go along (me.js vlog), nothing is taken by itself, and a photo the app already had is asked about: is this you?
   2 Jan 2027 (DECISIONS.md "The vlog goes through the person's real day"): "you should have asked: what do you usually do? Do you work? Do you
   take the train, bus?" One question a page, each a real step of Back: you, your day, where you eat, how you want to look, the sound.
   The weights stay on this phone (KEEP): only the percent between them goes along. o.again = {id, ...}: "This is wrong, start again" from the
   page that waits (handoff.js): first what was wrong, then the same pages filled in; the old one is deleted when the new one is there. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages; if (!S || !C || !C.dayRows || !P || W.StudioDayFilm) return;
  var L = C.langOf(S.L), i = {en: 0, de: 1, es: 2}[L] || 0, esc = S.esc, PID = 'dayfilm', LID = 'daylook', ST = null, KEYS = ['front', 'side', 'body'];
  var T = {
    t: ['Your food vlog', 'Dein Essens-Vlog', 'Tu vlog de comida'], film: ['What I eat in a day', 'Was ich an einem Tag esse', 'Lo que como en un día'],
    h1: ['What do you look like?', 'Wie siehst du aus?', '¿Cómo eres tú?'], h2: ['Your day: before and after', 'Dein Tag: vorher und nachher', 'Tu día: antes y después'],
    front: ['Face', 'Gesicht', 'Cara'], side: ['Side', 'Seite', 'Perfil'], body: ['Body', 'Körper', 'Cuerpo'], must: ['Needed', 'Nötig', 'Necesaria'], may: ['If you like', 'Wenn du magst', 'Si quieres'],
    only: ['Only these photos show you in the vlog. Face is enough, more is better. Take photos from today, or from when you weighed the most.', 'Nur diese Fotos zeigen dich im Vlog. Gesicht reicht, mehr ist besser. Nimm Fotos von heute oder aus der Zeit, als du am meisten gewogen hast.', 'Solo estas fotos te muestran en el vlog. Con la cara basta, más es mejor. Usa fotos de hoy o de cuando más pesabas.'],
    step: ['Step {a} of {b}', 'Schritt {a} von {b}', 'Paso {a} de {b}'], next: ['Next', 'Weiter', 'Siguiente'],
    fixT: ['Start again', 'Neu anfangen', 'Empezar de nuevo'], fixQ: ['What was wrong?', 'Was war falsch?', '¿Qué estaba mal?'], fixS: ['Write it in your own words. Or just tap Next.', 'Schreib es in deinen Worten. Oder tipp einfach auf Weiter.', 'Escríbelo con tus palabras. O toca Siguiente.'], fixP: ['For example: I was sitting at the same table all day.', 'Zum Beispiel: Ich saß den ganzen Tag am selben Tisch.', 'Por ejemplo: estaba todo el día en la misma mesa.'], fixF: ['This is free. A preview uses no video credits.', 'Das ist kostenlos. Eine Vorschau braucht keine Video-Credits.', 'Es gratis. Una vista previa no gasta créditos de vídeo.'],
    dayT: ['Your day', 'Dein Tag', 'Tu día'], dayQ: ['What is your normal day like?', 'Wie sieht dein normaler Tag aus?', '¿Cómo es tu día normal?'], dayS: ['Then the vlog shows your real day.', 'Dann zeigt der Vlog deinen echten Tag.', 'Así el vlog muestra tu día de verdad.'],
    w_desk: ['At a desk', 'Am Schreibtisch', 'En un escritorio'], w_feet: ['On my feet', 'Auf den Beinen', 'De pie'], w_school: ['School or studies', 'Schule oder Studium', 'Clase o estudios'], w_home: ['At home', 'Zu Hause', 'En casa'],
    wayQ: ['How do you get there?', 'Wie kommst du dahin?', '¿Cómo vas hasta allí?'], y_train: ['Train', 'Zug', 'Tren'], y_bus: ['Bus', 'Bus', 'Bus'], y_car: ['Car', 'Auto', 'Coche'], y_walk: ['On foot', 'Zu Fuß', 'A pie'], y_bike: ['Bike', 'Fahrrad', 'Bici'],
    noteQ: ['Tell more, if you like', 'Erzähl mehr, wenn du magst', 'Cuenta más, si quieres'], noteP: ['For example: I get up at 5 and work in a hospital.', 'Zum Beispiel: Ich stehe um 5 auf und arbeite im Krankenhaus.', 'Por ejemplo: me levanto a las 5 y trabajo en un hospital.'],
    eatT: ['Where you eat', 'Wo du isst', 'Dónde comes'], eatQ: ['Where do you eat it?', 'Wo isst du das?', '¿Dónde te lo comes?'], eatS: ['Is a place wrong? Tap it.', 'Stimmt ein Ort nicht? Tipp ihn an.', '¿Un sitio no es correcto? Tócalo.'],
    goalT: ['After', 'Nachher', 'Después'], goalQ: ['How do you want to look in the After?', 'Wie willst du im Nachher aussehen?', '¿Cómo quieres verte en el Después?'], g_goal: ['At my goal', 'An meinem Ziel', 'En mi meta'], g_same: ['Like today', 'So wie heute', 'Como hoy'],
    goalS: ['{n} shows you fit and rested, with clear skin and a haircut that suits you. It is still you.', '{n} zeigt dich fit und erholt, mit reiner Haut und einer Frisur, die zu dir passt. Du bleibst du.', '{n} te muestra en forma y con buena cara, con la piel limpia y un corte de pelo que te queda bien. Sigues siendo tú.'],
    kgN: ['Your weight in the photos', 'Dein Gewicht auf den Fotos', 'Tu peso en las fotos'], kgG: ['The weight you want', 'Dein Wunschgewicht', 'El peso que quieres'], cm: ['Your height', 'Deine Größe', 'Tu altura'],
    goalP: ['Your weight stays on this phone. {n} only gets the difference. The video says: made with AI.', 'Dein Gewicht bleibt auf diesem Handy. {n} bekommt nur den Unterschied. Im Video steht: mit KI gemacht.', 'Tu peso se queda en este móvil. {n} solo recibe la diferencia. En el vídeo pone: hecho con IA.'],
    eKg: ['Write the three numbers first.', 'Schreib zuerst die drei Zahlen.', 'Escribe primero los tres números.'], eLow: ['That is too light for your height. Take at least {x} kg.', 'Das ist zu leicht für deine Größe. Nimm mindestens {x} kg.', 'Es demasiado poco para tu altura. Pon al menos {x} kg.'], eFar: ['That is too far for one video. Take {x} kg.', 'Das ist zu weit für ein Video. Nimm {x} kg.', 'Es demasiado para un solo vídeo. Pon {x} kg.'],
    sndT: ['Sound', 'Ton', 'Sonido'], sndQ: ['What should people hear?', 'Was soll man hören?', '¿Qué se debe oír?'], s_real: ['Only real sounds', 'Nur echte Geräusche', 'Solo sonidos reales'], s_realS: ['The first bite, the paper, the street', 'Der erste Biss, das Papier, die Straße', 'El primer bocado, el papel, la calle'], s_music: ['Sounds and soft music', 'Geräusche und leise Musik', 'Sonidos y música suave'], s_musicS: ['{n} makes the music', '{n} macht die Musik', '{n} hace la música'],
    isQ: ['Is this you?', 'Bist das du?', '¿Eres tú?'], isY: ['Yes, that is me', 'Ja, das bin ich', 'Sí, soy yo'], isN: ['No, take another photo', 'Nein, anderes Foto', 'No, otra foto'],
    frontT: ['Your face', 'Dein Gesicht', 'Tu cara'], sideT: ['From the side', 'Von der Seite', 'De perfil'], bodyT: ['Your whole body', 'Dein ganzer Körper', 'Tu cuerpo entero'],
    frontS: ['Look straight into the camera. Only you, in daylight.', 'Schau gerade in die Kamera. Nur du, bei Tageslicht.', 'Mira de frente a la cámara. Solo tú, con luz de día.'], sideS: ['Turn your head to the side.', 'Dreh den Kopf zur Seite.', 'Gira la cabeza de lado.'], bodyS: ['From head to feet.', 'Von Kopf bis Fuß.', 'De la cabeza a los pies.'],
    take: ['Take a photo', 'Foto machen', 'Hacer una foto'], pick: ['Choose a photo', 'Foto auswählen', 'Elegir una foto'], had: ['Or tap one from your app', 'Oder tipp eins aus deiner App an', 'O toca una de tu app'], out: ['Take this photo out', 'Dieses Foto rausnehmen', 'Quitar esta foto'],
    first: ['First a photo of your face.', 'Zuerst ein Foto von deinem Gesicht.', 'Primero una foto de tu cara.'], full: ['You have 5 photos saved already. Delete one, then add this one.', 'Du hast schon 5 Fotos gespeichert. Lösch eins, dann passt dieses dazu.', 'Ya tienes 5 fotos guardadas. Borra una y añade esta.'], fullB: ['See my photos', 'Meine Fotos ansehen', 'Ver mis fotos'], again: ['Try again', 'Nochmal versuchen', 'Reintentar'], look: ['One moment', 'Einen Moment', 'Un momento'],
    alone: ['Without me, only the food', 'Ohne mich, nur das Essen', 'Sin mí, solo la comida'],
    un: ['Usual day', 'Tag wie immer', 'Día de siempre'], fr: ['Friendly day', 'Besserer Tag', 'Día mejor'], carbs: ['{x} g carbs', '{x} g Kohlenhydrate', '{x} g de hidratos'],
    list: ['In the video', 'Im Video', 'En el vídeo'], est: ['All numbers are estimates. The video says so too.', 'Alle Zahlen sind geschätzt. Das steht auch im Video.', 'Todos los números son estimaciones. El vídeo también lo dice.'],
    go: ['Make my vlog', 'Meinen Vlog machen', 'Hacer mi vlog'], goS: ['First {n} makes a preview with pictures. You tap Approve. Then you get the real video. Nothing is posted by itself.', 'Zuerst macht {n} eine Vorschau mit Bildern. Du tippst auf Freigeben. Dann kommt das richtige Video. Nichts wird von selbst gepostet.', 'Primero {n} hace una vista previa con imágenes. Tú tocas Aprobar. Después llega el vídeo de verdad. Nada se publica solo.'],
    priv: ['These meals, numbers and photos go to your Studio and to {n}. Until now the meals were only on this phone.', 'Diese Mahlzeiten, Zahlen und Fotos gehen an dein Studio und an {n}. Bisher waren die Mahlzeiten nur auf diesem Handy.', 'Estas comidas, números y fotos van a tu Studio y a {n}. Hasta ahora las comidas solo estaban en este móvil.'],
    mute: ['Nobody speaks in it.', 'Niemand spricht darin.', 'Nadie habla en él.'],
    guest: ['Making this video belongs to the Creator Studio.', 'Dieses Video gehört zum Creator Studio.', 'Este vídeo es parte del Creator Studio.'], join: ['See the Creator Studio', 'Creator Studio ansehen', 'Ver el Creator Studio']
  };
  function t(k, o) { var x = T[k][i]; o = o || {}; o.n = C.HELPER.name; return x.replace(/\{(\w+)\}/g, function (m, a) { return o[a] == null ? m : o[a]; }); }
  function HO() { return W.StudioHandoff && W.StudioHandoff.open ? W.StudioHandoff : null; }
  function out() { try { if (W.parent !== W) W.parent.postMessage({lowiStudio: 'close'}, W.location.origin); } catch (e) { } }
  function guest() { var m = W.StudioMember; return !!(m && m.ok && m.ok() === false); }
  function sum(k) { var x = C.daySum(ST.rows, k); return '<div class="df-sum df-' + k + '"><b>' + esc(t(k === 'u' ? 'un' : 'fr')) + '</b>' + C.dayNums(x, L).map(function (y, n) { return n ? '<span>' + esc(y).replace('Kohlenhydrate', 'Kohlen&shy;hydrate') + '</span>' : '<strong>' + esc(y) + '</strong>'; }).join('') + '</div>'; }
  /* ---------- the person ---------- */
  var SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    ICO = {front: SVG + '<path d="M24 6c8 0 12 6 12 14s-5 16-12 16-12-8-12-16S16 6 24 6z"/><path d="M19 20h.1M29 20h.1M20 27c2.5 2 5.5 2 8 0"/></svg>', side: SVG + '<path d="M18 40v-6c-5-3-7-8-7-14C11 11 17 6 25 6s11 6 11 12l3 6-3 1v5c0 3-2 4-5 4h-2v6"/><path d="M30 19h.1"/></svg>', body: SVG + '<circle cx="24" cy="9" r="5"/><path d="M24 15c-6 0-8 3-8 8v6h3l1 14h8l1-14h3v-6c0-5-2-8-8-8z"/></svg>'};
  function V() { var M = W.StudioMe; return M && M.vlog && !M.kit.minor() ? M.vlog : null; }      /* under 18 nobody is put into a film: only the food */
  function red(m, k, label) { return W.LowiNotice && W.LowiNotice.box ? W.LowiNotice.box({text: m, button: t(label), attr: 'data-df="' + k + '"'}) : '<p role="alert">' + esc(m) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="' + k + '"><span>' + esc(t(label)) + '</span></button>'; }
  function spin() { return '<p class="df-wait" role="status"><span class="st-spin" aria-hidden="true"></span><span>' + esc(t('look')) + '</span></p>'; }
  function meBox() {
    var v = V(), g = v && ST.me === 'on' ? v.get() : null, o = '<section class="bx-t bx-high bx-top bx-k-violet df-me" id="dfMe"><h2>' + esc(t('h1')) + '</h2>'; if (!v) return '';
    if (ST.me === 'busy' || ST.put) return o + spin() + '</section>'; if (!g) return o + red(ST.msg, 'load', 'again') + '</section>';
    if (!g.have.front && g.old.length && !ST.noOld) return o + '<figure class="df-is"><img alt="" src="' + esc(g.old[0].url) + '"></figure><p class="df-q">' + esc(t('isQ')) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="isy"><span>' + esc(t('isY')) + '</span></button><button type="button" class="ld-btn ld-btn--block ld-btn--glass" data-df="isn"><span>' + esc(t('isN')) + '</span></button>' + (ST.msg ? '<p class="df-msg" role="alert">' + esc(ST.msg) + '</p>' : '') + '</section>';
    return o + '<div class="df-looks">' + KEYS.map(function (k) { var u = g.have[k]; return '<button type="button" class="df-look' + (u ? ' is-on' : k === 'front' ? ' is-must' : '') + '" data-df="look" data-k="' + k + '" aria-label="' + esc(t(k + 'T')) + '">' + (u ? '<img alt="" src="' + esc(u) + '">' : '<i>' + ICO[k] + '<b>+</b></i>') + '<span>' + esc(t(k)) + '</span><small>' + (u ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : esc(t(k === 'front' ? 'must' : 'may'))) + '</small></button>'; }).join('') + '</div>' +
      (ST.msg ? '<p class="df-msg" role="alert">' + esc(ST.msg) + '</p>' : '') + '<p class="df-sub">' + esc(t('only')) + '</p></section>';
  }
  /* ---------- one question a page ---------- */
  var KEEP = 'lowi.dayfilm.v1', WAYS = C.LIFE.way.filter(function (x) { return x !== 'none'; });
  function kept() { try { var x = JSON.parse(localStorage.getItem(KEEP) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } }
  function keepIt() { var at = {}; ST.rows.forEach(function (x) { if (x.at) at[x.u.n] = x.at; }); try { localStorage.setItem(KEEP, JSON.stringify({life: ST.life, at: at, look: ST.look, kg: ST.kg, want: ST.want, cm: ST.cm, sound: ST.sound})); } catch (e) { } }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function steps() { var l = ['me', 'day', 'eat']; if (ST.again) l.unshift('fix'); if (V() && !ST.alone) l.push('goal'); l.push('end'); return l; }
  function pid(k) { return k === steps()[0] ? PID : 'dayfilm-' + k; }
  function pathHTML(k) { var l = steps(), a = l.indexOf(k), o = ''; for (var x = 0; x < l.length; x++) o += '<i class="' + (x < a ? 'is-was' : x === a ? 'is-now' : '') + '"></i>'; return '<div class="df-path" role="img" aria-label="' + esc(t('step', {a: a + 1, b: l.length})) + '"><span>' + o + '</span><small>' + esc(t('step', {a: a + 1, b: l.length})) + '</small></div>'; }
  function nextBtn(k, ok, go) { return '<button type="button" class="ld-btn ld-btn--block ' + (ok ? 'ld-btn--primary' : 'ld-btn--glass') + '" data-df="' + (go || 'next') + '" data-k="' + k + '"' + (ok || go ? '' : ' disabled') + '><span>' + esc(t(go ? 'go' : 'next')) + '</span></button>'; }
  function tile(a, v, on, label, sub) { return '<button type="button" class="df-tile' + (on ? ' is-on' : '') + '" data-df="' + a + '" data-v="' + v + '" aria-pressed="' + on + '"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; }
  function askBox(k, kind, inner) { return '<section class="bx-t bx-high bx-top bx-k-' + kind + ' df-ask"><h2>' + esc(t(k + 'Q')) + '</h2>' + inner + '</section>'; }
  function area(id, v, p, l) { return '<textarea class="df-in" id="' + id + '" rows="3" maxlength="' + C.LIFE.note + '" aria-label="' + esc(l) + '" placeholder="' + esc(p) + '">' + esc(v) + '</textarea>'; }
  function field(id, l, v, u) { return '<label class="df-fd"><span>' + esc(l) + '</span><span><input id="' + id + '" type="text" inputmode="decimal" autocomplete="off" maxlength="6" value="' + esc(v || '') + '"><i>' + u + '</i></span></label>'; }
  /* the goal in percent, or what is missing. Never lighter than healthy for the height (BMI 18.5), never further than one film can show */
  function goalNow() {
    if (!V() || ST.alone || ST.look !== 'goal') return {goal: null}; var a = num(ST.kg), b = num(ST.want), h = num(ST.cm); if (h > 0 && h < 3) h *= 100;
    if (a < 25 || a > 350 || b < 25 || b > 350 || h < 100 || h > 250) return {err: t('eKg')}; var low = Math.ceil(18.5 * h * h / 1e4), pct = Math.round((b - a) / a * 100);
    if (b < low && b < a) return {err: t('eLow', {x: low})}; if (pct < C.GOAL.least) return {err: t('eFar', {x: Math.ceil(a * (1 + C.GOAL.least / 100))})}; if (pct > C.GOAL.most) return {err: t('eFar', {x: Math.floor(a * (1 + C.GOAL.most / 100))})};
    return {goal: {pct: pct}};
  }
  function jobNow() { var g = goalNow().goal; return {workflow: 'day-two-ways', day: ST.rows, life: ST.life && ST.life.work ? ST.life : null, goal: g, me: ST.alone || !V() ? false : undefined}; }
  var PAGE = {
    fix: function () { return askBox('fix', 'pink', '<p class="df-sub">' + esc(t('fixS')) + '</p>' + area('dfFix', ST.fix, t('fixP'), t('fixQ'))) + nextBtn('fix', true) + '<p class="df-note">' + esc(t('fixF')) + '</p>'; },
    me: function () {
      var g = ST.me === 'on' && V() ? V().get() : null, ok = !!(g && g.have.front) || !V(), ask = !!(g && !g.have.front && g.old.length && !ST.noOld);   /* "Is this you?" is answered first */
      return meBox() + (ask ? '' : nextBtn('me', ok && !ST.put && (ST.me !== 'busy' || !V())) + (ok && V() ? '' : '<button type="button" class="st-quiet" data-df="alone">' + esc(t('alone')) + '</button>'));
    },
    day: function () {
      var l = ST.life || {}; return askBox('day', 'amber', '<p class="df-sub">' + esc(t('dayS')) + '</p><div class="df-tiles">' + C.LIFE.work.map(function (k) { return tile('work', k, l.work === k, t('w_' + k)); }).join('') + '</div>' +
        (l.work && l.work !== 'home' ? '<h3>' + esc(t('wayQ')) + '</h3><div class="df-tiles df-3">' + WAYS.map(function (k) { return tile('way', k, l.way === k, t('y_' + k)); }).join('') + '</div>' : '') +
        (l.work ? '<h3>' + esc(t('noteQ')) + '</h3>' + area('dfNote', l.note || '', t('noteP'), t('noteQ')) : '')) + nextBtn('day', !!(l.work && (l.work === 'home' || l.way)));
    },
    eat: function () {
      return askBox('eat', 'green', '<p class="df-sub">' + esc(t('eatS')) + '</p><div class="df-eat">' + ST.rows.map(function (x, n) { return '<label><b>' + esc(x.u.n) + '</b><span><select data-eat="' + n + '" aria-label="' + esc(x.u.n + ': ' + t('eatQ')) + '">' + C.LIFE.at.map(function (k) { return '<option value="' + k + '"' + (x.at === k ? ' selected' : '') + '>' + esc(C.DAYAT[k][i]) + '</option>'; }).join('') + '</select><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></label>'; }).join('') + '</div>') + nextBtn('eat', true);
    },
    goal: function () {
      var on = ST.look === 'goal'; return askBox('goal', 'violet', '<div class="df-tiles">' + tile('aim', 'goal', on, t('g_goal')) + tile('aim', 'same', ST.look === 'same', t('g_same')) + '</div>' + (on ? '<p class="df-sub">' + esc(t('goalS')) + '</p>' + field('dfKg', t('kgN'), ST.kg, 'kg') + field('dfWant', t('kgG'), ST.want, 'kg') + field('dfCm', t('cm'), ST.cm, 'cm') + (ST.gmsg ? '<p class="df-msg" role="alert">' + esc(ST.gmsg) + '</p>' : '') + '<p class="df-sub">' + esc(t('goalP')) + '</p>' : '')) + nextBtn('goal', !!ST.look);
    },
    end: function () {
      var PL = W.StudioPlan, j = jobNow(); return askBox('snd', 'pink', '<div class="df-tiles">' + tile('sound', 'real', ST.sound !== 'music', t('s_real'), t('s_realS')) + tile('sound', 'music', ST.sound === 'music', t('s_music'), t('s_musicS')) + '</div>') +
        nextBtn('end', !ST.busy, 'go') + '<p class="df-note">' + esc(t('goS')) + '</p>' +
        '<section class="bx-t bx-k-amber df-list"><h2>' + esc(t('h2')) + '</h2><div class="df-two">' + sum('u') + sum('f') + '</div><ul>' + ST.rows.map(function (x) { return '<li><span>' + esc(x.u.n) + '</span><i aria-hidden="true">→</i><b>' + esc(x.f.n) + '</b></li>'; }).join('') + '</ul><p>' + esc(t('est')) + '</p></section>' +
        (PL ? PL.lineHTML(C.needOf({payload: j}).need) : '') + '<p class="df-note">' + esc(t('mute')) + ' ' + esc(t('priv')) + '</p>';
    }
  };
  function html(k) {
    k = k || steps()[0]; if (guest()) return '<div class="bx df-box"><p class="df-note">' + esc(t('guest')) + '</p><button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="join"><span>' + esc(t('join')) + '</span></button>' +
      '<section class="bx-t bx-k-amber df-list"><h2>' + esc(t('h2')) + '</h2><div class="df-two">' + sum('u') + sum('f') + '</div></section></div>';
    return '<div class="bx df-box">' + pathHTML(k) + PAGE[k]() + '</div>';
  }
  function paint(only) { if (!ST) return; steps().forEach(function (k) { if (only && only !== k) return; var el = P.get(pid(k)), b = el && el.querySelector('.st-pg-b'); if (b) b.innerHTML = html(k); }); }
  function say(k) { return k === 'me' ? t('t') : k === 'end' ? t('sndT') : t(k + 'T'); }
  function forward(k) {
    if (k === 'day') ST.rows.forEach(function (x) { if (!x.own) x.at = C.atFor(x.slot, ST.life) || 'table'; });      /* what most likely is right stands there; a place the person chose stays */
    if (k === 'goal') { var g = goalNow(); ST.gmsg = g.err || ''; if (g.err) { paint('goal'); return; } }
    keepIt(); var l = steps(), n = l[l.indexOf(k) + 1]; if (!n) return; var a = D.activeElement; if (a && a.blur) a.blur(); P.push(pid(n), {title: say(n), html: html(n)}); var el = P.get(pid(n)), b = el && el.querySelector('.st-pg-b'); if (b) b.scrollTop = 0;
  }
  var HOLD = false;
  function endAll() { steps().slice(1).reverse().forEach(function (k) { if (P.get(pid(k))) P.close(pid(k)); }); P.close(PID); }
  function open(o) {
    o = o || {}; if (o.job) return show(o.job); var A = o.again || null, rows = C.dayRows(A ? A.day : o.day); if (rows.length < C.DAY.min) { out(); return false; }
    var m = kept(), at = m.at || {}, b = o.body || {}, life = C.lifeOf(A && A.life) || C.lifeOf(o.life) || C.lifeOf(m.life); rows.forEach(function (x) { if (!x.at && at[x.u.n] && C.DAYAT[at[x.u.n]]) x.at = at[x.u.n]; x.own = !!x.at; });
    if (life && life.work !== 'home' && life.way === 'none') life.way = '';
    /* started from the page of a film that was ordered right here: those pages lie under it still. They go, and the way back out of the Studio is kept */
    if (A && P.get(PID)) { HOLD = true; endAll(); HOLD = false; A.onClose = out; A.onGone = out; }
    ST = {rows: rows, key: String((A || o).key || ''), again: A, fix: '', alone: !!(A && A.me === false), life: life, look: A ? (A.goal ? 'goal' : m.look || '') : m.look || '', kg: m.kg || b.kg || '', want: m.want || '', cm: m.cm || b.cm || '', sound: A ? A.sound || 'real' : m.sound || 'real', gmsg: '', busy: false, me: 'busy', msg: '', put: false, k: ''};
    P.push(PID, {title: say(steps()[0]), html: html(), onClose: function () { var w = ST && ST.again; ST = null; if (!w && !HOLD) out(); }}); load(0); watch(ST, guest(), 0); return true;
  }
  /* the saved photos. Right after the start the sign-in is not ready yet: asked again before anything is called wrong */
  function load(n) {
    var st = ST, v = V(); if (!v) { st.me = 'on'; return paint(); } st.me = 'busy'; paint();
    v.load(true).then(function () { if (ST !== st) return; st.me = 'on'; st.msg = ''; paint(); }, function (e) { if (ST !== st) return; if (n < 3) return setTimeout(function () { if (ST === st) load(n + 1); }, [700, 1500, 3000][n]); st.me = 'no'; st.msg = v.err(e); if (st.msg === 'gate') st.msg = v.err(null); paint(); });
  }
  /* one picture: taken, chosen or tapped */
  function lookHTML() {
    var v = V(), k = ST.k, g = v.get(), l = g.old.map(function (x, n) { return {u: x.url, a: 'old', n: n}; }).concat(v.haves().map(function (x, n) { return {u: x.img, a: 'have', n: n, l: x.label}; }));
    return '<div class="df-take"><p class="df-lead">' + esc(t(k + 'S')) + '</p>' + (ST.put ? spin() : (ST.msg ? (ST.full ? red(t('full'), 'mine', 'fullB') : '<p class="df-msg" role="alert">' + esc(ST.msg) + '</p>') : '') + '<div class="df-hero" aria-hidden="true">' + (g.have[k] ? '<img alt="" src="' + esc(g.have[k]) + '">' : ICO[k]) + '</div>' +
      '<button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-df="cam"><span>' + esc(t('take')) + '</span></button><button type="button" class="ld-btn ld-btn--block ld-btn--glass" data-df="pick"><span>' + esc(t('pick')) + '</span></button>' +
      (l.length ? '<p class="df-note">' + esc(t('had')) + '</p><div class="df-had">' + l.map(function (x) { return '<button type="button" data-df="' + x.a + '" data-i="' + x.n + '" aria-label="' + esc(x.l || t('had')) + '"><img alt="" loading="lazy" src="' + esc(x.u) + '">' + (x.l ? '<small>' + esc(x.l) + '</small>' : '') + '</button>'; }).join('') + '</div>' : '') +
      (g.have[k] ? '<button type="button" class="st-quiet" data-df="out">' + esc(t('out')) + '</button>' : '')) + '</div>';
  }
  function lookPaint() { var el = P.get(LID), b = el && el.querySelector('.st-pg-b'); if (b && ST && ST.k) b.innerHTML = lookHTML(); paint(); }
  function lookOpen(k) { ST.k = k; ST.msg = ''; ST.full = false; P.push(LID, {title: t(k + 'T'), html: lookHTML(), onClose: function () { if (ST) { ST.k = ''; ST.msg = ''; ST.full = false; paint(); } }}); }
  function keep(k, p) {
    var st = ST, v = V(); st.put = true; st.msg = ''; st.full = false; lookPaint();
    return Promise.resolve(p).then(function (x) { return v.put(k, x); }).then(function () { if (ST !== st) return false; st.put = false; st.noOld = false; if (P.get(LID)) P.close(LID); paint(); return true; }, function (e) {
      if (ST !== st) return false; st.put = false; st.full = String(e && e.message) === 'full'; st.msg = st.full ? t('full') : v.err(e); if (st.msg === 'gate') { st.msg = ''; if (W.StudioMember) W.StudioMember.sheet('ai'); } lookPaint(); return false; });
  }
  /* whether the person is a member comes from the server a moment later: then the right button stands there */
  function watch(st, was, n) { if (n < 12) setTimeout(function () { if (ST !== st) return; var g = guest(); if (g !== was) paint(); watch(st, g, n + 1); }, 700); }
  function show(id) { var ho = HO(); if (!ho) { out(); return false; } ho.open({job: String(id), onClose: out, onGone: out}); return true; }
  function go() {
    var st = ST, ho = HO(), v = V(), g = v && st && st.me === 'on' ? v.get() : null; if (!st || st.busy || st.put || !ho) return; if (goalNow().err) { ST.gmsg = goalNow().err; P.close(pid('end')); paint('goal'); return; } keepIt();
    if (!st.alone && v && !(g && g.have.front)) { st.msg = t('first'); steps().slice(steps().indexOf('me') + 1).reverse().forEach(function (k) { P.close(pid(k)); }); paint('me'); return; }
    var sent = false, looks = g && !st.alone ? g.keys : [], A = st.again, x = jobNow(), b = {kind: 'day_film', title: t('film'), lang: L, day: st.rows.map(function (r) { return {slot: r.slot, at: r.at, u: r.u, f: r.f}; }), key: st.key, life: x.life, sound: st.sound};
    if (looks.length) { b.looks = looks; if (x.goal) b.goal = x.goal; } else b.me = false; if (st.fix.trim()) b.fix = st.fix;
    var done = function () { if (sent && ST === st) { ST.again = null; endAll(); } }, make = function () { return W.StudioConnect.jobSend(b, {}).then(function (id) { sent = true;
      /* the old one goes only when the new one is there: its link answers "deleted" from now on, so nobody works on it any more */
      if (A && A.id) W.StudioConnect.jobDelete(A.id).then(function () { }, function () { }); return id; }); };
    if (A) { endAll(); sent = true; return ho.open({make: make, onClose: A.onClose || null, onGone: A.onGone || null}); }
    ho.open({make: make, onClose: done, onGone: done});
  }
  D.addEventListener('input', function (e) {
    var x = e.target, id = x && x.id; if (!ST || !id) return; if (id === 'dfFix') ST.fix = x.value; if (id === 'dfNote' && ST.life) ST.life.note = x.value; if (id === 'dfKg') ST.kg = x.value; if (id === 'dfWant') ST.want = x.value; if (id === 'dfCm') ST.cm = x.value;
  });
  D.addEventListener('change', function (e) { var x = e.target, n = x && x.getAttribute && x.getAttribute('data-eat'); if (!ST || n == null || !ST.rows[+n]) return; ST.rows[+n].at = x.value; ST.rows[+n].own = true; keepIt(); });
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-df]'); if (!b) return; e.preventDefault(); var k = b.getAttribute('data-df'), v = V(), i = +b.getAttribute('data-i');
    if (k === 'join') return W.StudioMember && W.StudioMember.sheet && W.StudioMember.sheet('ai'); if (!ST) return;
    if (k === 'go') return go(); if (k === 'next') { var f = b.getAttribute('data-k'); if (f === 'me') ST.alone = !v; return forward(f); } if (k === 'alone') { ST.alone = true; return forward('me'); }
    var w = b.getAttribute('data-v'); if (k === 'work') { var was = ST.life || {}; ST.life = {work: w, way: w === 'home' ? 'none' : was.way && was.way !== 'none' ? was.way : '', note: was.note || ''}; paint('day'); return focus(k, w); }
    if (k === 'way') { ST.life.way = w; paint('day'); return focus(k, w); } if (k === 'aim') { ST.look = w; ST.gmsg = ''; paint('goal'); return focus(k, w); } if (k === 'sound') { ST.sound = w; paint('end'); return focus(k, w); }
    if (ST.put || !v) return;
    if (k === 'load') return load(0); if (k === 'look') return lookOpen(b.getAttribute('data-k')); if (k === 'mine') { P.close(LID); return W.StudioMe.open(); }
    if (k === 'isy') return keep('front', v.get().old[0]); if (k === 'isn') { ST.noOld = true; paint(); return lookOpen('front'); }
    if (k === 'cam' || k === 'pick') { var at = ST.k, me = ST; return v.choose('image/*', k === 'cam', false, at === 'body' ? 'environment' : 'user').then(function (l) { if (l[0] && ST === me) keep(at, l[0]); }); }
    if (k === 'old') return keep(ST.k, v.get().old[i]);
    if (k === 'have') { var h = v.haves()[i]; return h && keep(ST.k, h.get()); }
    if (k === 'out') { var st = ST, n = v.name(ST.k); st.put = true; lookPaint(); return v.drop(n).then(function () { if (ST !== st) return; st.put = false; P.close(LID); paint(); }, function (x) { if (ST !== st) return; st.put = false; st.msg = v.err(x); lookPaint(); }); }
  });
  function focus(k, v) { var x = D.querySelector('[data-df="' + k + '"][data-v="' + v + '"]'); if (x) try { x.focus({preventScroll: true}); } catch (e) { } }
  W.StudioDayFilm = {open: open, show: show, _T: T};
})();
