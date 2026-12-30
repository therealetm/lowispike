/* LOWiSPIKE Studio · the Live window, pure part (10 Dec 2026, owner message 13: "I should be able to see what it's doing in the back
   end ... when Claude ... I can see this like a little window that basically shows me what's happening ... the internal conversation").
   No DOM. Tested in tests/studio-live.test.cjs and tests/studio-chat.test.cjs. studio/live.js draws what this computes.
     sseFeed(state, chunk)       the server-sent events of studio-ai "write" (DATA_CONTRACTS.md, studio-ai write), chunk by chunk
     liveReduce(vm, ev)          one event into the window's model: rows per step, Writer / Editor / Check lines, the tiles' new texts
     stepText(id, p, lang, say)  a step row's title in EN / DE / ES (an unknown step shows the server's own English "say")
     intentOf(text, ctx)         what the one field asks for: write (a wish or nothing), remix (a pasted viral text) or ask (a question)
     goLabel(intent, ctx, lang)  the gold button's title and sub line for that intent
     poolOf(account, swipe, kind)  the viral videos sent with a run (own best videos, Inspo pins, then the Swipe file by real views)
     payloadOf(o)                the request body of a run, every field trimmed to its cap
   Taste is ♥ likes only (a saved video is not a like); old texts go only into "avoid" (checked in code on the server, never in a
   prompt). */
(function (root) {
  'use strict';
  var LI = function (lang) { return ({de: 1, es: 2})[String(lang || 'en').slice(0, 2)] || 0; };
  /* every word the Live window and the dock show, EN / DE / ES */
  var WORDS = {
    live: ['Live', 'Live', 'En directo'], writer: ['Writer', 'Autor', 'Redactor'], editor: ['Editor', 'Lektor', 'Editor'], check: ['Check', 'Prüfung', 'Revisión'], thinking: ['Thinking', 'Denkt nach', 'Pensando'],
    doneRow: ['{n} new texts · {r} rewritten · {s}\u00a0s', '{n} neue Texte · {r} neu geschrieben · {s}\u00a0s', '{n} textos nuevos · {r} reescritos · {s}\u00a0s'],
    doneStop: ['Stopped · {n} new texts · {s}\u00a0s', 'Gestoppt · {n} neue Texte · {s}\u00a0s', 'Detenido · {n} textos nuevos · {s}\u00a0s'],
    doneStop1: ['Stopped · 1 new text · {s}\u00a0s', 'Gestoppt · 1 neuer Text · {s}\u00a0s', 'Detenido · 1 texto nuevo · {s}\u00a0s'],
    doneRow1: ['1 new text · {r} rewritten · {s}\u00a0s', '1 neuer Text · {r} neu geschrieben · {s}\u00a0s', '1 texto nuevo · {r} reescritos · {s}\u00a0s'],
    goW1: ['Write 1 text', '1 Text schreiben', 'Escribir 1 texto'], goR1: ['Remix into 1 text', 'In 1 Text umschreiben', 'Convertir en 1 texto'], goS1: ['Write 1 text to say', '1 Text zum Sprechen schreiben', 'Escribir 1 texto para decir'],
    start1: ['Writing 1 text for {handle}', 'Schreibe 1 Text für {handle}', 'Escribiendo 1 texto para {handle}'], plan1: ['Plan: 1 text · {mix}', 'Plan: 1 Text · {mix}', 'Plan: 1 texto · {mix}'],
    write1: ['Writing 1 draft', 'Schreibe 1 Entwurf', 'Escribiendo 1 borrador'], writeOk1: ['Wrote 1 draft', '1 Entwurf geschrieben', '1 borrador escrito'],
    study1: ['Studying 1 new one (only the first time)', 'Lerne 1 neues kennen (nur beim ersten Mal)', 'Estudiando 1 nuevo (solo la primera vez)'], studyOk1: ['Studied 1 new one', '1 neues kennengelernt', '1 nuevo estudiado'],
    read1: ['Reading 1 viral video', 'Lese 1 virales Video', 'Leyendo 1 vídeo viral'], kept1: ['1 part kept its text: nothing good enough', '1 Teil behält seinen Text: nichts war gut genug', '1 parte mantiene su texto: nada fue lo bastante bueno'],
    runOf: ['Run {i} of {k}', 'Lauf {i} von {k}', 'Ronda {i} de {k}'],
    oldSrv: ['Live details need the newest server', 'Live-Details brauchen den neuesten Server', 'Los detalles en vivo necesitan el servidor más nuevo'],
    lost: ['Connection lost. Getting your texts…', 'Verbindung weg. Hole deine Texte…', 'Se perdió la conexión. Recuperando tus textos…'],
    cutChanged: ['The parts changed, texts not applied', 'Die Teile haben sich geändert, Texte nicht übernommen', 'Las partes cambiaron, textos no aplicados'],
    askAbout: ['Write texts about this', 'Texte darüber schreiben', 'Escribir textos sobre esto'],
    notChecked: ['Not checked by the Editor', 'Nicht vom Lektor geprüft', 'Sin revisar por el editor'],
    goW: ['Write {n} texts', '{n} Texte schreiben', 'Escribir {n} textos'], subW: ['From your Swipe file · in {language}', 'Aus deiner Swipe-Datei · auf {language}', 'De tu archivo de swipe · en {language}'],
    goR: ['Remix into {n} texts', 'In {n} Texte umschreiben', 'Convertir en {n} textos'], subR: ['Same structure, your niche', 'Gleicher Aufbau, deine Nische', 'Misma estructura, tu nicho'],
    goA: ['Ask your Knowledge', 'Frag dein Wissen', 'Pregunta a tu Conocimiento'], subA: ['Answers with sources', 'Antwortet mit Quellen', 'Responde con fuentes'],
    goS: ['Write {n} texts to say', '{n} Texte zum Sprechen schreiben', 'Escribir {n} textos para decir'], subS: ['Read the first line, then talk', 'Lies die erste Zeile, dann sprich frei', 'Lee la primera línea y luego habla'],
    goAdd: ['Add a B-roll video', 'B-Roll-Video hinzufügen', 'Añadir un vídeo B-roll'], subAdd: ['It writes a text on every part', 'Es schreibt auf jeden Teil einen Text', 'Escribe un texto en cada parte'],
    stop: ['Stop', 'Stopp', 'Parar'], subRun: ['{k} of {n} ready · {s}\u00a0s', '{k} von {n} fertig · {s}\u00a0s', '{k} de {n} listos · {s}\u00a0s'],
    limitT: ['More texts tomorrow', 'Morgen gibt es neue Texte', 'Mañana hay más textos'], limitS: ['Today\'s runs are used up', 'Die Läufe für heute sind aufgebraucht', 'Se acabaron los usos de hoy'],
    offT: ['You\'re offline', 'Du bist offline', 'Estás sin conexión'], offS: ['Nothing was changed', 'Nichts wurde geändert', 'No cambió nada'],
    en: ['English', 'Englisch', 'inglés'], de: ['German', 'Deutsch', 'alemán'], es: ['Spanish', 'Spanisch', 'español'],
    sources: ['Sources', 'Quellen', 'Fuentes'],
    /* 10 Dec 2026 (review): the dock's override chips, the Ask state on the button, kept parts in the summary */
    fTopic: ['Topic', 'Thema', 'Tema'], fViral: ['Viral text', 'Viraler Text', 'Texto viral'], fAsk: ['Question', 'Frage', 'Pregunta'], fWhat: ['What is this?', 'Was ist das?', '¿Qué es esto?'],
    subAsk: ['Reading your Knowledge · {s}\u00a0s', 'Lese dein Wissen · {s}\u00a0s', 'Leyendo tu Conocimiento · {s}\u00a0s'], askQ: ['Your question', 'Deine Frage', 'Tu pregunta'],
    keptRow: ['{k} kept their old text', '{k} behalten ihren alten Text', '{k} mantienen su texto anterior'], keptRow1: ['1 kept its old text', '1 behält seinen alten Text', '1 mantiene su texto anterior'],
    rewRow: ['{r} on the second try', '{r} im zweiten Anlauf', '{r} al segundo intento'],
    keptWhy: ['Nothing passed the Editor for this part, so it kept its text. Most common reason: {why}. Tap New text to try again.', 'Für diesen Teil kam nichts durch den Lektor, er behält seinen Text. Häufigster Grund: {why}. Tippe auf Neuer Text für einen neuen Versuch.', 'Nada pasó el editor para esta parte, así que mantiene su texto. Motivo más común: {why}. Toca Texto nuevo para intentarlo de nuevo.'],
    /* 10 Dec 2026 (phase 6, owner screenshot "Most common reason: ."): without a known reason the sentence leaves it out */
    keptWhy0: ['Nothing passed the Editor for this part, so it kept its text. Tap New text to try again.', 'Für diesen Teil kam nichts durch den Lektor, er behält seinen Text. Tippe auf Neuer Text für einen neuen Versuch.', 'Nada pasó el editor para esta parte, así que mantiene su texto. Toca Texto nuevo para intentarlo de nuevo.'],
    keptTile: ['Nothing good enough yet', 'Noch nichts gut genug', 'Aún nada lo bastante bueno']
  };
  var STEPS = {
    start: ['Writing {n} texts for {handle}', 'Schreibe {n} Texte für {handle}', 'Escribiendo {n} textos para {handle}'],
    read: ['Reading {n} viral videos', 'Lese {n} virale Videos', 'Leyendo {n} vídeos virales'],
    study: ['Studying {n} new ones (only the first time)', 'Lerne {n} neue kennen (nur beim ersten Mal)', 'Estudiando {n} nuevos (solo la primera vez)'],
    studyOk: ['Studied {n} new ones', '{n} neue kennengelernt', '{n} nuevos estudiados'],
    you: ['Your niche: {niche}', 'Deine Nische: {niche}', 'Tu nicho: {niche}'],
    thin: ['Guessed from your bio. Tell it more in About you.', 'Aus deiner Bio geraten. Erzähl mehr unter Über dich.', 'Deducido de tu bio. Cuéntale más en Sobre ti.'],
    wish: ['Your wish: {wish}', 'Dein Wunsch: {wish}', 'Tu deseo: {wish}'],
    only: ['Learning only from {who} ({n} videos)', 'Lerne nur von {who} ({n} Videos)', 'Aprendo solo de {who} ({n} vídeos)'],
    onlyWarn: ['Too few videos from {who} ({n}): learning from all', 'Zu wenige Videos von {who} ({n}): lerne von allen', 'Muy pocos vídeos de {who} ({n}): aprendo de todos'],
    know: ['Knowledge: {n} passages about {topic}', 'Wissen: {n} Stellen zu {topic}', 'Conocimiento: {n} pasajes sobre {topic}'],
    plan: ['Plan: {n} texts · {mix}', 'Plan: {n} Texte · {mix}', 'Plan: {n} textos · {mix}'],
    short: ['Your parts are {s} s, so only short structures fit. 7 or 10 s gives longer texts room.', 'Deine Teile sind {s} s lang, da passen nur kurze Strukturen. Mit 7 oder 10 s haben längere Texte Platz.', 'Tus partes duran {s} s, así que solo caben estructuras cortas. Con 7 o 10 s caben textos más largos.'],
    write: ['Writing {n} drafts', 'Schreibe {n} Entwürfe', 'Escribiendo {n} borradores'], writeOk: ['Wrote {n} drafts', '{n} Entwürfe geschrieben', '{n} borradores escritos'],
    check: ['Checking sense, punchline and niche', 'Prüfe Sinn, Pointe und Nische', 'Revisando sentido, remate y nicho'], checkOk: ['Checked: {ok} passed, {bad} failed', 'Geprüft: {ok} gut, {bad} durchgefallen', 'Revisado: {ok} pasan, {bad} fallan'],
    checkSkip: ['Not checked: the Editor is busy. Read these carefully.', 'Nicht geprüft: der Lektor ist ausgelastet. Lies sie genau.', 'Sin revisar: el editor está ocupado. Léelos con cuidado.'],
    fix: ['Rewriting {n}', 'Schreibe {n} neu', 'Reescribiendo {n}'], fixOk: ['Rewrote {n}, dropped {d}', '{n} neu geschrieben, {d} verworfen', '{n} reescritos, {d} descartados'],
    pick: ['Picked the best {n}', 'Die besten {n} gewählt', 'Elegidos los {n} mejores'],
    kept: ['{k} parts kept their text: nothing good enough', '{k} Teile behalten ihren Text: nichts war gut genug', '{k} partes mantienen su texto: nada fue lo bastante bueno'],
    light: ['Busy: using the lighter model', 'Viel los: nehme das leichtere Modell', 'Mucha demanda: uso el modelo ligero'],
    misty: ['Reading your Knowledge', 'Lese dein Wissen', 'Leyendo tu Conocimiento']
  };
  var REASONS = {
    sense: ['Doesn\'t make sense', 'Ergibt keinen Sinn', 'No tiene sentido'], payoff: ['No punchline', 'Keine Pointe', 'Sin remate'], complete: ['Unfinished', 'Unfertig', 'Incompleto'],
    niche: ['Off your niche', 'Nicht deine Nische', 'Fuera de tu nicho'], voice: ['Not your voice', 'Nicht deine Stimme', 'No es tu voz'], fresh: ['Too close to the original', 'Zu nah am Original', 'Demasiado parecido al original'],
    safe: ['Health claim', 'Gesundheitsversprechen', 'Afirmación de salud'], hook: ['Weak hook', 'Schwacher Einstieg', 'Gancho débil'], fit: ['Too long for {s} s', 'Zu lang für {s} s', 'Demasiado largo para {s} s'],
    short: ['Too short to make its point', 'Zu kurz für seine Pointe', 'Demasiado corto para su remate'], marks: ['Odd marks', 'Komische Zeichen', 'Signos raros'],
    repeat: ['You had this before', 'Hattest du schon', 'Ya lo tenías'], fragment: ['Stops mid-thought', 'Bricht mitten ab', 'Se corta a medias'],
    lines: ['One line: the punchline needs its own line', 'Eine Zeile: die Pointe braucht ihre eigene Zeile', 'Una línea: el remate necesita su propia línea'],
    beat: ['A talking beat is too long', 'Ein Sprech-Abschnitt ist zu lang', 'Un tramo hablado es demasiado largo']
  };
  var PATTERNS = {
    confession: ['confession', 'Geständnis', 'confesión'], realization: ['realization', 'Erkenntnis', 'revelación'], reframe: ['reframe', 'Umdeutung', 'otra mirada'],
    contrast: ['before and after', 'vorher-nachher', 'antes y después'], hot_take: ['hot take', 'steile These', 'opinión polémica'], question: ['question', 'Frage', 'pregunta'],
    pov: ['POV', 'POV', 'POV'], list: ['list', 'Liste', 'lista'], story: ['mini story', 'Mini-Geschichte', 'mini historia'], instruction: ['do this, not that', 'mach das, nicht das', 'haz esto, no aquello'],
    callout: ['callout', 'Ansage', 'llamada directa'], nobody: ['nobody tells you', 'keiner sagt dir', 'nadie te dice'], comparison: ['comparison', 'Vergleich', 'comparación'],
    identity: ['identity', 'Identität', 'identidad'], other: ['other', 'anderes', 'otro']
  };
  var BEATS = {hook: ['hook', 'Hook', 'gancho'], setup: ['setup', 'Aufbau', 'contexto'], tension: ['tension', 'Spannung', 'tensión'], turn: ['twist', 'Wendung', 'giro'], payoff: ['punchline', 'Pointe', 'remate'], cta: ['call to action', 'Aufruf', 'llamada a la acción']};
  var ERRORS = {
    busy: ['The AI is busy. Your texts are unchanged. Try again in a minute.', 'Die KI ist gerade voll. Deine Texte bleiben. Versuch es gleich nochmal.', 'La IA está ocupada. Tus textos no cambian. Prueba en un minuto.'],
    share_used: ['Today\'s free AI is used up. Your texts are unchanged.', 'Die freie KI für heute ist aufgebraucht. Deine Texte bleiben.', 'La IA gratis de hoy se ha agotado. Tus textos no cambian.'],
    ai_failed: ['Something went wrong. Your texts are unchanged. Try again.', 'Etwas ist schiefgelaufen. Deine Texte bleiben. Versuch es nochmal.', 'Algo salió mal. Tus textos no cambian. Inténtalo de nuevo.'],
    timeout: ['That took too long. Finished texts stay.', 'Das hat zu lange gedauert. Fertige Texte bleiben.', 'Tardó demasiado. Los textos terminados se quedan.'],
    limit: ['That was today\'s last run. More tomorrow.', 'Das war der letzte Lauf für heute. Morgen geht\'s weiter.', 'Fue la última de hoy. Mañana hay más.'],
    askDaily: ['That was today\'s last question. More tomorrow.', 'Das war die letzte Frage für heute. Morgen geht\'s weiter.', 'Fue la última pregunta de hoy. Mañana hay más.'],
    offline: ['No connection. Nothing was changed.', 'Keine Verbindung. Nichts wurde geändert.', 'Sin conexión. No cambió nada.'],
    /* 30 Dec 2026: the texts come from the person's own assistant (studio/helper.js). Its name stands in the line at the bottom, not here. */
    connect_first: ['Connect your AI once, then your texts come from it. Your texts are unchanged.', 'Verbinde einmal deine KI, dann kommen deine Texte von ihr. Deine Texte bleiben.', 'Conecta tu IA una vez y tus textos vendrán de ella. Tus textos no cambian.'],
    helper_failed: ['Your AI could not do this one. Your texts are unchanged. Try again.', 'Das hat deine KI nicht geschafft. Deine Texte bleiben. Versuch es nochmal.', 'Tu IA no pudo con esto. Tus textos no cambian. Inténtalo de nuevo.'],
    helper_full: ['Your AI already has a lot to do. Let it finish first, then tap again.', 'Deine KI hat schon viel zu tun. Lass sie erst fertig werden, dann tipp nochmal.', 'Tu IA ya tiene mucho que hacer. Deja que termine y toca otra vez.'],
    helper_day: ['That is all your AI takes from here today. More tomorrow.', 'Mehr nimmt deine KI heute von hier nicht an. Morgen geht\'s weiter.', 'Tu IA no acepta más desde aquí por hoy. Mañana hay más.'],
    app_old: ['Close the app and open it again, then it works.', 'Schließ die App und öffne sie neu, dann geht es.', 'Cierra la app y ábrela de nuevo, así funciona.'],
    /* the same for a question (Ask): there are no texts to speak of */
    askOff: ['Connect your AI once, then it answers here.', 'Verbinde einmal deine KI, dann antwortet sie hier.', 'Conecta tu IA una vez y te responde aquí.'],
    askFail: ['Your AI could not answer this one. Ask again.', 'Darauf konnte deine KI nicht antworten. Frag nochmal.', 'Tu IA no pudo responder a esto. Pregunta otra vez.'],
    askStop: ['Stopped. Ask again whenever you like.', 'Gestoppt. Frag einfach nochmal, wann du willst.', 'Detenido. Pregunta otra vez cuando quieras.'],
    stopped: ['Stopped. Finished texts stay.', 'Gestoppt. Fertige Texte bleiben.', 'Detenido. Los textos terminados se quedan.']
  };
  function fill(s, p) { s = String(s == null ? '' : s); p = p || {}; return s.replace(/\{(\w+)\}/g, function (m, k) { return p[k] == null ? '' : String(p[k]); }); }
  /* one text, not "1 texts": a key with a "1" twin uses it when n is 1 */
  function w(k, lang, p) { var r = (p && +p.n === 1 && WORDS[k + '1']) || WORDS[k]; return r ? fill(r[LI(lang)] || r[0], p) : k; }
  function fmtViews(n) { n = +n || 0; return n >= 1e6 ? (Math.round(n / 1e5) / 10 + '').replace(/\.0$/, '') + 'M' : n >= 1e3 ? (Math.round(n / 100) / 10 + '').replace(/\.0$/, '') + 'K' : n ? String(n) : ''; }
  function patternText(code, lang) { var r = PATTERNS[code] || PATTERNS.other; return r[LI(lang)]; }
  function beatText(code, lang) { var r = BEATS[code]; return r ? r[LI(lang)] : String(code || ''); }
  function reasonText(code, lang, p) { var r = REASONS[code]; return r ? fill(r[LI(lang)], p) : String(code || ''); }
  function errorText(code, lang) { var r = ERRORS[code] || ERRORS.ai_failed; return r[LI(lang)]; }
  function mixText(mix, lang) { return Object.keys(mix || {}).map(function (k) { return mix[k] + ' ' + patternText(k, lang); }).join(', '); }
  /* a step row's title; the same id twice ("run" then "ok") changes its words where the server's do (write, check, fix) */
  function stepText(id, p, lang, say, state) {
    p = Object.assign({}, p || {}); var i = LI(lang);
    if (id === 'plan') p.mix = mixText(p.mix, lang);
    if (id === 'kept') { p.k = (p.parts || []).length; p.n = p.k; }
    if (id === 'start' && !p.handle) p.handle = '';
    var key = id;
    if ((id === 'write' || id === 'check' || id === 'fix' || id === 'study') && state && state !== 'run') key = id + 'Ok';
    if (id === 'only' && state === 'warn') key = 'onlyWarn';   /* "like @x" with fewer than 3 of its videos: the server learns from all (integration, 10 Dec 2026) */
    var r = STEPS[key]; if (!r) return String(say || id || '');
    if (+p.n === 1 && WORDS[key + '1']) r = WORDS[key + '1'];   /* "Plan: 1 text", not "1 texts" (walk, 10 Dec 2026) */
    var s = fill(r[i], p).replace(/\s+·\s*$/, '').replace(/ für $| for $| para $/, '').trim();
    return s;
  }
  /* ---------- the stream ---------- */
  /* split on a blank line (\n\n or \r\n\r\n), lines starting with ":" are pings, several data lines join with \n, a partial frame
     waits for the next chunk; returns the complete events of this chunk as {type, data} (data parsed, or null) */
  function sseFeed(state, chunk) {
    state.buf = (state.buf || '') + String(chunk || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var out = [], at;
    while ((at = state.buf.indexOf('\n\n')) >= 0) {
      var frame = state.buf.slice(0, at); state.buf = state.buf.slice(at + 2);
      var type = 'message', data = [], any = false;
      frame.split('\n').forEach(function (ln) {
        if (!ln || ln.charAt(0) === ':') return;
        var c = ln.indexOf(':'), k = c < 0 ? ln : ln.slice(0, c), v = c < 0 ? '' : ln.slice(c + 1).replace(/^ /, '');
        if (k === 'event') type = v; else if (k === 'data') { data.push(v); any = true; }
      });
      if (!any) continue;
      var d = null; try { d = JSON.parse(data.join('\n')); } catch (e) { d = null; }
      out.push({type: type, data: d});
    }
    return out;
  }
  var TYPES = ['start', 'step', 'example', 'plan', 'thought', 'draft', 'verdict', 'repair', 'text', 'done', 'error'];
  /* one stored event as the stream gives it, {type, data}. The server keeps its events flat, {type, seq, t, ...payload}: in the JSON
     answer (stream:false), the 200 replay of a finished run id and the "run" answer (DATA_CONTRACTS "Studio text engine", as
     implemented). The phone's own store keeps {type, data}. Both come in here; anything else is null (integration, 10 Dec 2026). */
  function evOf(e) {
    if (!e || typeof e !== 'object') return null;
    if (e.type && e.data && typeof e.data === 'object' && !Array.isArray(e.data)) return {type: String(e.type), data: e.data};
    var type = e.type || e.event; if (!type) return null;
    var d = {}; for (var k in e) if (Object.prototype.hasOwnProperty.call(e, k) && k !== 'type' && k !== 'event') d[k] = e[k];
    return {type: String(type), data: d};
  }
  function blank() { return {run: '', state: 'idle', t0: 0, t: 0, kind: '', n: 0, lang: 'en', steps: [], tiles: {}, final: null, ready: 0, error: '', note: '', fixing: {}, last: '', ex: {}}; }
  function step(vm, id) { for (var i = 0; i < vm.steps.length; i++) if (vm.steps[i].id === id) return vm.steps[i]; var s = {id: id, state: 'run', title: '', detail: '', kids: [], thoughts: []}; vm.steps.push(s); return s; }
  function cut(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function oneLine(s) { return String(s || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).join(' / '); }
  /* the reason a failed draft shows first: the most telling one (the Editor marks "sense" too whenever it got another point than the
     Writer meant, so "No punchline" would hide behind "Doesn't make sense") */
  var PRI = ['safe', 'niche', 'payoff', 'complete', 'sense', 'fit', 'beat', 'short', 'lines', 'fragment', 'repeat', 'fresh', 'marks', 'hook', 'voice'];   /* the server counts the same way (engine.ts ENG_PRI) */
  function mainFail(f) { for (var i = 0; i < PRI.length; i++) if (f.indexOf(PRI[i]) >= 0) return PRI[i]; return f[0]; }
  /* "Too short to make its point: Too short to make its point: 12 words" said the same thing twice: the label goes when the reason
     already starts with it, or its first words name the same fault ("Off niche: ..." after "Off your niche") */
  function joinWhy(label, reason) {
    if (!reason) return label; if (!label) return reason;
    var lw = nk(label).split(' ').filter(function (x) { return x.length >= 3; }), hw = nk(reason.split(':')[0]).split(' ');
    if (nk(reason).indexOf(nk(label)) === 0 || (lw.length && lw.filter(function (x) { return hw.indexOf(x) >= 0; }).length >= Math.ceil(lw.length * 0.6))) return reason;
    return label + ': ' + reason;
  }
  /* one event into the model (a copy is not made: the model is the window's own state) */
  function liveReduce(vm, ev, lang) {
    vm = vm || blank(); if (!ev || !ev.type || TYPES.indexOf(ev.type) < 0) return vm;
    var d = ev.data || {}; lang = lang || vm.lang || 'en';
    if (typeof d.t === 'number') vm.t = d.t;
    switch (ev.type) {
      case 'start':
        vm.run = d.run || vm.run; vm.kind = d.kind || vm.kind; vm.n = +d.n || vm.n; vm.state = 'run'; vm.writer = d.writer || ''; vm.editorModel = d.editor || ''; break;
      case 'step': {
        var s = step(vm, String(d.id || '?'));
        s.state = d.state || 'run'; s.p = d.p || {}; s.say = d.say || '';
        s.title = stepText(s.id, s.p, lang, s.say, s.state);
        if (s.id === 'check' && s.state !== 'run' && s.p.why) s.detail = Object.keys(s.p.why).map(function (k) { return s.p.why[k] + ' × ' + reasonText(k, lang, {}); }).join(' · ');
        if (s.id === 'checkSkip') vm.unchecked = true;
        if (s.id === 'light') vm.light = true;
        vm.last = s.id;
        break;
      }
      case 'example': {
        var host = step(vm, vm.last === 'plan' ? 'plan' : 'read'); if (!host.title) { host.title = stepText(host.id, {n: 0}, lang, '', 'run'); }
        var beats = (d.beats || []).map(function (b) { return beatText(b, lang); }).join(' → ');
        if (d.id) (vm.ex = vm.ex || {})[d.id] = {who: d.who || '', views: +d.views || 0, pattern: d.pattern || '', beats: d.beats || []};   /* for the Part page's "Why this text" */
        host.kids.push({role: 'example', text: '#' + (d.i || host.kids.length + 1) + ' ' + (d.who || '') + (d.views ? ' · ' + fmtViews(d.views) : '') + (d.pattern ? ' · ' + patternText(d.pattern, lang) + (beats ? ': ' + beats : '') : '')});
        break;
      }
      case 'plan': vm.plan = d; var pl = step(vm, 'plan'); pl.detail = (d.slots || []).filter(function (x) { return x.target; }).map(function (x) { return x.slot + ' · ' + patternText(x.pattern, lang) + (x.angle ? ' · ' + x.angle : ''); }).join('\n'); break;
      case 'thought': {
        /* changed 10 Dec 2026 (review of the live window: "Planning the punchlines: Slot 1 ..." twice): two Writer calls of one step
           (the two groups written side by side, a retried stream) can summarise their thinking in the same words; a line already in
           the step is not shown again */
        var th = step(vm, d.step || vm.last || 'write'), tx = cut(d.text, 240), tk = nk(tx);
        if (tk && !th.thoughts.some(function (x) { return nk(x) === tk; })) { th.thoughts.push(tx); if (th.thoughts.length > 40) th.thoughts.shift(); }
        break;
      }
      case 'draft': case 'repair': {
        var ws = step(vm, ev.type === 'repair' ? 'fix' : 'write'); if (ev.type === 'repair') vm.fixing[d.slot + '.' + d.cand] = 1;
        ws.kids.push({role: 'writer', slot: d.slot, cand: d.cand, text: d.slot + '.' + d.cand + ' · ' + cut(oneLine(d.text), 120), ok: null}); break;
      }
      case 'verdict': {
        /* a check by code comes the moment its draft is written, before the Editor's row exists: it sits in the row of its draft
           (integration, 10 Dec 2026: it used to open a nameless "check" row while the Writer was still writing) */
        var key = d.slot + '.' + d.cand, home = '';
        if (d.by === 'code') vm.steps.forEach(function (s0) { s0.kids.forEach(function (k) { if (k.role === 'writer' && k.slot === d.slot && k.cand === d.cand) home = s0.id; }); });
        var vs = step(vm, home || (vm.fixing[key] ? 'fix' : 'check'));
        var sl = vm.plan && (vm.plan.slots || []).filter(function (x) { return x.slot === d.slot; })[0];
        var why = d.pass ? cut(d.reason || '', 140) : joinWhy(d.fails && d.fails.length ? reasonText(mainFail(d.fails), lang, {s: sl ? sl.sec : '?'}) : '', cut(d.reason || '', 140));
        vs.kids.push({role: d.by === 'code' ? 'check' : 'editor', slot: d.slot, cand: d.cand, ok: !!d.pass, why: why, code: d.pass ? '' : (d.fails && d.fails.length ? mainFail(d.fails) : ''), text: (d.pass ? '✓ ' : '✕ ') + key + ' · ' + why});
        /* the Writer's line of that draft is struck through when it failed */
        vm.steps.forEach(function (s0) { s0.kids.forEach(function (k) { if (k.role === 'writer' && k.slot === d.slot && k.cand === d.cand) k.ok = !!d.pass; }); });
        break;
      }
      case 'text': {
        var key2 = d.target != null ? String(d.target) : 'slot' + d.slot;
        if (!vm.tiles[key2]) vm.ready++;
        vm.tiles[key2] = {text: d.text, slot: d.slot, outline: d.outline || null, alts: d.alts || [], why: {donor: d.donor || null, pattern: d.pattern || '', point: d.point || '', s: d.s || {}, score: d.score, checked: d.checked !== false}};
        break;
      }
      case 'done': {
        vm.final = d; vm.state = vm.error ? vm.state : (d.kept && d.kept.length) || vm.unchecked ? 'warn' : 'ok';
        (d.texts || []).forEach(function (x) { liveReduce(vm, {type: 'text', data: x}, lang); });
        vm.ready = Object.keys(vm.tiles).length;
        /* a run whose worker died still hands back what it made (error "timeout", then done with texts): that is a warning, not a failure */
        if (vm.state === 'fail' && vm.ready) vm.state = 'warn';
        break;
      }
      case 'error': vm.error = d.error || 'ai_failed'; vm.state = d.error === 'stopped' ? 'warn' : 'fail'; var es = step(vm, 'error'); es.state = d.error === 'stopped' ? 'warn' : 'fail'; es.title = errorText(vm.error, lang); break;
    }
    /* a row opened by its lines before its own step event still has a name */
    vm.steps.forEach(function (s0) { if (!s0.title) s0.title = stepText(s0.id, s0.p || {}, lang, s0.say, s0.state).replace(/\s{2,}/g, ' ').trim(); });
    return vm;
  }
  /* the most common reason a slot's drafts failed (for a part the run kept: the Part page says why), '' when none */
  function slotFail(vm, slot) {
    var n = {}, best = '', k = 0;
    ((vm && vm.steps) || []).forEach(function (s0) { s0.kids.forEach(function (x) { if ((x.role === 'editor' || x.role === 'check') && x.slot === slot && !x.ok && x.code) { n[x.code] = (n[x.code] || 0) + 1; if (n[x.code] > k) { k = n[x.code]; best = x.code; } } }); });
    return best;
  }
  /* the folded summary row: "✓ 9 new texts · 1 rewritten · 41 s" */
  /* add = the earlier runs of the same Write ({n, r, ms}), so the last run's row sums the whole Write */
  /* changed 10 Dec 2026 (review): "11 new texts · 2 rewritten" beside 2 empty tiles read as if those 2 were rewritten, and the bare "!"
     said nothing. Now: "11 new texts · 2 kept their old text · 1 on the second try · 41 s" (the kept and second-try parts only when
     there are any); add.kept = parts kept by the earlier runs of the same Write (add.k is the number of runs) */
  function doneRow(vm, lang, add) {
    add = add || {};
    var f = vm.final || {}, n = Object.keys(vm.tiles || {}).length + (add.n || 0), ms = (f.ms || vm.t || 0) + (add.ms || 0), s = ms > 0 ? Math.max(1, Math.round(ms / 1000)) : 0;
    if (vm.state === 'fail' && !n) return '✕ ' + errorText(vm.error, lang);
    if (vm.error === 'stopped') return '! ' + w('doneStop', lang, {n: n, s: s});
    var k = (f.kept || []).length + (add.kept || 0), r = (f.rewritten || 0) + (add.r || 0), L0 = LI(lang);
    var head = n === 1 ? fill(WORDS.doneRow1[L0], {r: r, s: s}) : fill(WORDS.doneRow[L0], {n: n, r: r, s: s});
    var bits = [head.split(' · ')[0]];
    if (k) bits.push(k === 1 ? WORDS.keptRow1[L0] : fill(WORDS.keptRow[L0], {k: k}));
    if (r) bits.push(fill(WORDS.rewRow[L0], {r: r}));
    bits.push(s + '\u00a0s');
    return (vm.state === 'ok' && !add.w && !k ? '✓ ' : '! ') + bits.join(' · ');   /* add.w: an earlier run of the same Write kept a part */
  }
  /* ---------- the one field ---------- */
  /* changed 10 Dec 2026 (review of owner message 13): a copied viral text often starts with what / how / why / is, and a long topic
     wish has no "?": the old order (question test first, 14 words = a paste) sent "how i lost 20 kilos\nwithout giving up bread" to
     Knowledge and "texts about eating out with friends when ..." to Remix. Now, in this order:
     - a wish marker (a write verb, "texts about", "like @x", any @handle) is a wish;
     - two lines or more (5+ words) are a pasted text: questions to the Knowledge are one line;
     - one line with "?" (or ¿), or a short line (at most 7 words) that starts with a question word, is a question;
     - one line of 12+ words, or 8+ that reads like a post (I / you / my / nobody / POV ...), is a pasted text; anything else is a topic.
     The dock's three chips (Topic · Viral text · Question) override the guess (ctx.force). */
  var WRITE_V = /^(write|make|give|schreib|schreibe|mach|mache|gib|escribe|haz|dame|crea)\b/i, WRITE_ANY = /\b(write|make|schreib\w*|mach\w*|escrib\w*|haz)\b/i;
  var WISH = /^(texts?|ideas?|hooks?|captions?|something|some|more|about|topic|theme|texte?|ideen|etwas|mehr|über|ueber|thema|textos?|ideas|algo|más|mas|sobre|tema)(?![\p{L}\p{N}])/iu, HANDLE = /(^|\s)@[A-Za-z0-9._]{2,30}/;
  var QWORDS = /^(what|why|how|which|when|is|are|can|does|do|who|was|warum|wie|welche|welcher|welches|wann|ist|kann|gibt|wer|qu[eé]|por qu[eé]|c[oó]mo|cu[aá]l|cu[aá]ndo|es|puede|qui[eé]n|d[oó]nde)(?![\p{L}\p{N}])/iu;   /* not \b: "qué" ends in a letter \b does not know */
  var POSTY = /(^|[^\p{L}])(i|i'm|im|i've|my|me|you|you're|your|we|our|us|she|he|they|nobody|everyone|everybody|pov|ich|mich|mir|mein\w*|du|dich|dir|dein\w*|wir|uns|niemand|alle|yo|mi|mis|tu|tus|te|nadie|todos|nosotros)(?![\p{L}])/iu;
  function wordsOf(s) { var m = String(s || '').trim().match(/\S+/g); return m ? m.length : 0; }
  var INTENTS = ['write', 'remix', 'ask'];
  function intentOf(text, ctx) {
    var s = String(text || '').trim(); if (!s) return 'write';
    if (ctx && INTENTS.indexOf(ctx.force) >= 0) return ctx.force;
    var n = wordsOf(s), lines = s.split(/\n+/).filter(function (x) { return x.trim(); }).length, one = s.replace(/^¿\s*/, ''), mark = /\?\s*$/.test(s) || /^¿/.test(s);
    if (WRITE_V.test(s) || HANDLE.test(s) || (WISH.test(one) && !(mark && lines < 2))) return 'write';   /* "about mornings?" is still a question */
    if (lines >= 2 && n >= 5) return 'remix';
    if (!WRITE_ANY.test(s) && n <= 40 && (mark || (n <= 7 && QWORDS.test(one)))) return 'ask';
    if (!mark && (n >= 12 || (n >= 8 && (POSTY.test(s) || /^pov\b/i.test(s))))) return 'remix';
    return 'write';
  }
  function langName(code, lang) { return w(String(code || 'en').slice(0, 2), lang); }
  function goLabel(intent, ctx, lang) {
    ctx = ctx || {}; var n = ctx.n || 0;
    if (ctx.noRoll) return {title: w('goAdd', lang), sub: w('subAdd', lang), glyph: '＋'};
    if (ctx.running && ctx.kind === 'ask') return {title: w('stop', lang), sub: w('subAsk', lang, {s: ctx.secs || 0}), glyph: '■'};   /* a question writes no texts: no "0 of 13 ready" (review, 10 Dec 2026) */
    if (ctx.running) return {title: w('stop', lang), sub: w('subRun', lang, {k: ctx.ready || 0, n: n, s: ctx.secs || 0}), glyph: '■'};
    if (intent === 'ask') return {title: w('goA', lang), sub: w('subA', lang), glyph: '?'};
    if (intent === 'remix') return {title: w('goR', lang, {n: n}), sub: w('subR', lang), glyph: '↻'};
    if (ctx.kind === 'spoken') return {title: w('goS', lang, {n: n}), sub: w('subS', lang), glyph: '✦'};
    return {title: w('goW', lang, {n: n}), sub: w('subW', lang, {language: langName(ctx.textLang || lang, lang)}), glyph: '✦'};
  }
  /* ---------- the request ---------- */
  function trim(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }
  /* the Ask answer: escaped, line breaks kept, and a [n] only when n is one of the listed sources (as a small number after the punctuation) */
  function answerHTML(text, cites) {
    var ok = {}; (cites || []).forEach(function (c, i) { ok[(c && c.n) || i + 1] = 1; });
    var e = String(text || '').replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; });
    e = e.replace(/((?:\s*\[\d+(?:\s*[,;]\s*\d+)*\])+)([.,!?;:]?)/g, function (_m, ns, p) {
      var l = (ns.match(/\d+/g) || []).map(Number).filter(function (n, i, a) { return ok[n] && a.indexOf(n) === i; });
      return p + (l.length ? '<sup class="st-n">' + l.join(',') + '</sup>' : '');
    });
    return e.replace(/\n/g, '<br>');
  }
  function nk(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  function exOf(x, extra) {
    /* who = the @handle when the creator line has one ("Name @handle" from Fill): the server's "like @handle" matches who on its
       own, so the whole line never matched (integration, 10 Dec 2026) */
    var cr = String(x.creator || x.who || ''), hm = cr.match(/@[A-Za-z0-9._]{2,30}/);
    var e = {id: trim(x.id || '', 80), who: trim(hm ? hm[0].replace(/[.]+$/, '') : cr, 80), views: +x.views || 0, pl: (x.pl || []).slice(0, 5).map(function (p) { return trim(p, 60); }),
      fmt: String(x.onscreen || x.screen || '').trim() ? 'text' : 'talk', screen: trim(x.onscreen || x.screen || '', 600), hook: trim(x.hook || '', 300), transcript: trim(x.transcript || '', 800),
      strategy: (Array.isArray(x.strategy) ? x.strategy : []).slice(0, 6).map(function (s) { return trim(s, 160); }), why: trim(x.why || '', 300)};
    if (extra) for (var k in extra) e[k] = extra[k];
    return e;
  }
  /* own best videos first, then Inspo pins, then the Swipe file by real views (the matching format first), at most 60, no doubles */
  function poolOf(a, swipe, kind) {
    a = a || {}; swipe = Array.isArray(swipe) ? swipe : [];
    var out = [], ids = {}, keys = {};
    var add = function (e) { var k = nk(e.screen + ' ' + e.hook + ' ' + e.transcript.slice(0, 200)); if (!k || (e.id && ids[e.id]) || keys[k] || out.length >= 60) return; if (e.id) ids[e.id] = 1; keys[k] = 1; out.push(e); };
    (Array.isArray(a.myViral) ? a.myViral : []).slice(-10).reverse().forEach(function (x, i) { if (x) add(exOf(Object.assign({id: x.id || 'own' + i}, x), {own: true})); });
    var pins = {}; (a.inspo || []).forEach(function (id) { pins[id] = 1; });
    swipe.filter(function (x) { return x && pins[x.id]; }).forEach(function (x) { add(exOf(x, {inspo: true})); });
    var byViews = function (p, q) { return (+q.views || 0) - (+p.views || 0); };
    var fits = function (x) { return kind === 'spoken' ? !!(String(x.hook || '').trim() || String(x.transcript || '').trim()) : !!String(x.onscreen || x.screen || '').trim(); };
    var rest = swipe.filter(function (x) { return x && !pins[x.id] && !x.hide; });
    rest.filter(fits).sort(byViews).forEach(function (x) { add(exOf(x)); });
    rest.filter(function (x) { return !fits(x); }).sort(byViews).forEach(function (x) { add(exOf(x)); });
    return out;
  }
  function uuid(rnd) {
    rnd = rnd || Math.random; var h = '0123456789abcdef', s = '';
    for (var i = 0; i < 32; i++) s += h[Math.floor(rnd() * 16)];
    return s.slice(0, 8) + '-' + s.slice(8, 12) + '-4' + s.slice(13, 16) + '-' + h[8 + Math.floor(rnd() * 4)] + s.slice(17, 20) + '-' + s.slice(20, 32);
  }
  /* the body of one run: liked = ♥ texts only (never saves), avoid = the texts now on the targets + the last ones replaced (≤60) */
  function payloadOf(o) {
    o = o || {}; var a = o.account || {}, kind = o.kind === 'spoken' ? 'spoken' : 'broll';
    var liked = (Array.isArray(a.liked) ? a.liked : []).map(function (x) { return typeof x === 'string' ? x : x && x.t; }).filter(Boolean).slice(0, 20).map(function (s) { return trim(s, 300); });
    var avoid = [], seenA = {};
    var onT = kind === 'broll' ? (o.targets || []).map(function (x) { return x && x.text; }) : [];   /* the texts now on the targets first */
    onT.concat(o.avoid || []).forEach(function (s) { s = String(s || '').replace(/\s+/g, ' ').trim(); var k = nk(s); if (!s || seenA[k] || avoid.length >= 60) return; seenA[k] = 1; avoid.push(trim(s, 300)); });
    var p = {action: 'write', v: 1, stream: o.stream !== false, run: o.run || uuid(), kind: kind, lang: ['en', 'de', 'es'].indexOf(o.lang) >= 0 ? o.lang : 'en', ui: ['en', 'de', 'es'].indexOf(o.ui) >= 0 ? o.ui : 'en',
      account: {id: trim(a.id || '', 60), name: trim(a.name || '', 80), handle: trim(a.handle || '', 60), bio: trim(a.bio || '', 400), about: trim(a.about || '', 4000),
        angles: (Array.isArray(a.angles) ? a.angles : []).slice(0, 20).map(function (s) { return trim(s, 80); }), followers: +a.followers || 0},
      liked: liked, avoid: avoid, pool: (o.pool || []).slice(0, 60)};
    if (kind === 'broll') p.targets = (o.targets || []).slice(0, 12).map(function (x) { return {id: trim(x.id, 40), sec: +x.sec || 7, text: trim(x.text || '', 600)}; });
    else p.n = Math.max(1, Math.min(12, +o.n || 6));
    if (o.ask) p.ask = trim(o.ask, 500);
    if (o.paste) p.paste = trim(o.paste, 1200);
    return p;
  }
  /* the cut a run was started on: a text lands only while the B-roll's parts are still the same */
  function cutSig(rollId, sec, n) { return String(rollId || '') + '|' + (+sec || 0) + '|' + (+n || 0); }
  /* old server (400 bad_action): the steps the phone can tell itself */
  function synthetic(o, lang) {
    var ev = [{type: 'start', data: {seq: 1, t: 0, run: o.run, kind: o.kind, n: o.n}}, {type: 'step', data: {seq: 2, t: 0, id: 'read', state: 'ok', p: {n: o.pool || 0}, say: ''}}, {type: 'step', data: {seq: 3, t: 0, id: 'write', state: 'run', p: {n: o.n}, say: ''}}];
    return ev;
  }
  var api = {WORDS: WORDS, STEPS: STEPS, REASONS: REASONS, PATTERNS: PATTERNS, BEATS: BEATS, ERRORS: ERRORS, w: w, fill: fill, sseFeed: sseFeed, liveReduce: liveReduce, blank: blank, stepText: stepText, reasonText: reasonText,
    TYPES: TYPES, INTENTS: INTENTS, mainFail: mainFail, slotFail: slotFail, exOf: exOf, evOf: evOf, answerHTML: answerHTML, patternText: patternText, beatText: beatText, errorText: errorText, doneRow: doneRow, intentOf: intentOf, goLabel: goLabel, poolOf: poolOf, payloadOf: payloadOf, cutSig: cutSig, uuid: uuid, fmtViews: fmtViews, synthetic: synthetic, nk: nk, wordsOf: wordsOf, LI: LI};
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StudioLiveCore = api;
})(typeof window === 'object' ? window : null);
