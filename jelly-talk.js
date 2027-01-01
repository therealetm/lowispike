/* LOWiSPIKE jelly-talk (9 Dec 2026, Emmanuel: "Sometimes the companion will just randomly talk like the viral video. So there will be
   a speech bubble ... not in a human way or smart way ... in the lower level the talking is more like an alien trying to learn
   English or your native language ... as you talk to it, it learns from your words and mirrors your words ... you teach the AI about
   the world ... it's an alien, so it catches on quick"; and: "a 80-year-old grandma ... will still be able to use it".)

   At Home in her aquarium (jelly-home.js, menu hidden) she says a short line in a speech bubble now and then, with her small voice
   (jelly-voice.js):
   - small (levels 1-4, her first form: the Jellybud since 14 Dec 2026) she speaks alien ("Mi lu? Bo!") and tries the words you taught her, broken ("wa... wa-ter?");
   - as she grows (her forms: levels 5, 10, 15) she says them clean, then in short sentences of your language (EN/DE/ES).
   - tap the bubble: one field opens, "Say something" (10 Dec 2026, Emmanuel: "conversation with her makes her do things in the
     world"; until then the field was "Teach a word"). The field is at the top of the screen and so is your line (the keyboard
     covers neither, see css() below); she answers in her bubble and
     does it in her water: come, go far, up, down, left, right, dance, sing, sleep, wake up, bring the pearl, who are you, let's
     go (the stream ride) and a few more, understood in EN, DE and ES (understand() below; her moves are scenes in
     jelly-things.js). What she does not understand she mirrors, and she keeps one new word from every line. Her words stay on
     this phone (localStorage lowi.jelly.words, at most 40, never uploaded, no reward, no XP). Nothing you type leaves the phone.
   She speaks only while she is awake and free in the water (never at night, in the menu, in the ride, during the tour or while a
   sheet is open). Her rhythm (10 Dec 2026, Emmanuel: "the bubbles ... it takes too long for them to appear ... when I'm not
   clicking on it or making it move, when it's just still, it's just yapping ... naturally, in a rhythm of 2 seconds with some
   breaks here and there"): left alone she chatters in short runs. A few seconds after the last touch she starts; inside a run
   the next line comes about two seconds after the last one began (each line stays as long as it takes to read it); after 2 to 5
   lines she takes a breath of 5 to 12 seconds, now and then a longer one; the longer nobody touches the screen the longer her
   breaths get, so a phone left open on the table goes quiet. A touch stops her until it is still again. With reduced motion she
   says single lines with longer breaths. This replaces "every one to two minutes, at most 8 times a visit" (9 Dec 2026) and is
   the one exception to "companion speech is event-driven" (DECISIONS.md); she never speaks on a tap of navigation and never
   says one of her last four lines again.
   No health talk, no guilt, no claims: her own sentences are fixed below. Pure helpers are tested in tests/jelly-talk.test.cjs. */
(function () {
    'use strict';
    const KEY = 'lowi.jelly.words', MAX = 40, LEN = 24, SAY_LEN = 60;
    const K = { SHOW_MS: 3500, HINT: 3, RECENT: 4, LATE_MS: 700, GAP: 30 };   /* GAP: px between her and her bubble, room for the two small bubbles that lead to it */
    /* her rhythm, in seconds: QUIET stillness before she starts, GAP between two lines of a run (the bubble is away), RUN lines
       in a run, REST her breath after a run, one breath in five a LONG one; READ how long a line stays up (ms), CHAR_MS per
       character; her breaths grow by one length every CALM_S seconds she is left alone, up to CALM_MAX lengths */
    const R = { QUIET: [2.2, 4], GAP: [0.35, 0.9], RUN: [2, 5], REST: [5, 12], LONG: [16, 28], LONG_P: 0.2, READ: [1300, 3200], CHAR_MS: 60, CALM_S: 150, CALM_MAX: 4 };
    const span = (r, rnd) => r[0] + (rnd || Math.random)() * (r[1] - r[0]);
    /* how long a line stays up: long enough to read it, short enough to keep her rhythm */
    function readMs(text) { return Math.round(Math.max(R.READ[0], Math.min(R.READ[1], 600 + Array.from(String(text || '')).length * R.CHAR_MS))); }
    /* how long her breaths are after `alone` seconds without a touch: 1 (lively) to CALM_MAX (quiet) */
    function calm(alone) { return Math.max(1, Math.min(R.CALM_MAX, 1 + (+alone > 0 ? +alone : 0) / R.CALM_S)); }
    /* lines in her next run (reduced motion: one) */
    function runLen(rnd, still) { return still ? 1 : Math.round(span(R.RUN, rnd)); }
    /* ms from the moment a line's bubble goes to her next line: a short gap inside a run (left > 0), a breath after it */
    function pause(left, alone, rnd, still) {
        rnd = rnd || Math.random; if (left > 0) return Math.round(span(R.GAP, rnd) * 1000);
        const long = rnd() < R.LONG_P; return Math.round(span(long ? R.LONG : R.REST, rnd) * calm(alone) * (still ? 2 : 1) * 1000);
    }
    const SYL = ['mi', 'lu', 'bo', 'pa', 'ne', 'ki', 'zu', 'wa', 'po', 'ti', 'la', 'mo', 'bu', 'ri', 'nu', 'yu'];
    const pick = (a, rnd) => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
    const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    /* one alien word of 1 to 3 syllables */
    function alien(rnd, n) { rnd = rnd || Math.random; n = n || 1 + Math.floor(rnd() * 3); let w = ''; for (let i = 0; i < n; i++) w += pick(SYL, rnd); return w; }
    /* what you typed, made safe to keep and show: letters, digits, spaces, ' and - only, one line, at most 24 characters */
    function clean(raw) {
        let s = String(raw == null ? '' : raw).replace(/[^\p{L}\p{N} '\-]/gu, ' ').replace(/\s+/g, ' ').trim();
        s = Array.from(s).slice(0, LEN).join('').trim();
        return Array.from(s.replace(/[^\p{L}\p{N}]/gu, '')).length >= 2 ? s : '';
    }
    /* her words: [{ w, n (times taught), t }]. Teaching one she knows counts up; over 40 the least taught, oldest one goes */
    function learn(list, raw, now) {
        const w = clean(raw), out = (Array.isArray(list) ? list : []).filter(x => x && typeof x.w === 'string' && clean(x.w)).map(x => ({ w: clean(x.w), n: Math.max(1, x.n | 0), t: +x.t || 0 }));
        if (!w) return out;
        const hit = out.find(x => x.w.toLocaleLowerCase() === w.toLocaleLowerCase());
        if (hit) { hit.n++; hit.t = +now || 0; } else out.push({ w, n: 1, t: +now || 0 });
        while (out.length > MAX) { let worst = 0; for (let i = 1; i < out.length; i++) if (out[i].n < out[worst].n || (out[i].n === out[worst].n && out[i].t < out[worst].t)) worst = i; out.splice(worst, 1); }
        return out;
    }
    function parse(raw) { try { return learn(JSON.parse(raw || '[]'), '', 0); } catch (e) { return []; } }
    /* how well she speaks: her form (0 = levels 1-4 .. 5) -> 0 alien, 1 single words, 2 short sentences, 3 sentences */
    function skill(form) { return Math.max(0, Math.min(3, form | 0)); }
    /* a word she is still learning: "wa... wa-ter?" */
    function broken(word) {
        const c = Array.from(String(word)), low = c.join('').toLocaleLowerCase();
        if (c.length < 4) return low + '... ' + low + '?';
        const cut = Math.ceil(c.length / 2), lc = Array.from(low);
        return lc.slice(0, 2).join('') + '... ' + lc.slice(0, cut).join('') + '-' + lc.slice(cut).join('') + '?';
    }
    /* her own sentences once she can speak (fixed, EN/DE/ES); {w} = one of your words. 30 Dec 2026 (Emmanuel: "a Spock alien, very logical,
       very firm ... behaves almost like a cat ... they don't really care about humans, just care about themselves ... but ourself is the
       human"): before, she giggled ("Wheee!", "Yum, crumbs."). Small she still speaks alien; grown she observes, concludes and is proud.
       1 Jan 2027 ("It eats pictures ... Imagine a cat or a dog being able to talk ... all they want is food"): a small animal with food on its
       mind. It never says that somebody is back: it cannot know (her-needs-core.js TX). */
    const SAY = {
        en: { two: ['{w}. Acceptable.', '{w} again? Logical.', 'You and {w}. Noted.', 'I allow {w}.', '{w}. Interesting.', 'So this is {w}.'], three: ['You taught me {w}. I kept it.', 'I have studied {w}. Harmless.', 'Is {w} important to you?', 'Explain {w} again. Slowly.', 'I know {w} now. You may be proud.', 'The stars have no {w}. I checked.'], none: ['Teach me one word. I have time.', 'What do humans call this place?'], hi: ['There you are, human.', 'I smell food. Somewhere.'],
            idle: ['I ate a bubble. No taste.', 'This water is mine.', 'I see you.', 'You may stay.', 'Lunch? It feels like lunch.', 'That bubble looked like a pea.', 'I am thinking. About soup.', 'Do humans share? Asking.', 'You blinked.', 'I dreamed of a big sandwich.', 'I could leave. I stay.', 'Warm pictures taste best.', 'Tap the water. I am curious.', 'One lap. Then a snack.', 'I hear a fridge. Far away.', 'My belly says hello.'] },
        de: { two: ['{w}. Annehmbar.', 'Wieder {w}? Logisch.', 'Du und {w}. Notiert.', '{w} ist erlaubt.', '{w}. Interessant.', 'Das ist also {w}.'], three: ['{w} hast du mir beigebracht. Behalten.', 'Ich habe {w} untersucht. Harmlos.', 'Ist {w} wichtig für dich?', 'Erklär {w} nochmal. Langsam.', '{w} kenne ich jetzt. Sei stolz.', 'Die Sterne haben kein {w}. Geprüft.'], none: ['Bring mir ein Wort bei. Ich habe Zeit.', 'Wie nennen Menschen diesen Ort?'], hi: ['Da bist du, Mensch.', 'Ich rieche Essen. Irgendwo.'],
            idle: ['Blase gefressen. Kein Geschmack.', 'Dieses Wasser gehört mir.', 'Ich sehe dich.', 'Du darfst bleiben.', 'Mittag? Es fühlt sich so an.', 'Die Blase war fast eine Erbse.', 'Ich denke nach. Über Suppe.', 'Teilen Menschen? Nur so gefragt.', 'Du hast geblinzelt.', 'Ich träumte von einem Brot.', 'Ich könnte gehen. Ich bleibe.', 'Warme Fotos schmecken besser.', 'Tipp aufs Wasser. Zur Probe.', 'Eine Runde. Dann ein Snack.', 'Ich höre einen Kühlschrank.', 'Mein Bauch sagt Hallo.'] },
        es: { two: ['{w}. Aceptable.', '¿Otra vez {w}? Lógico.', 'Tú y {w}. Anotado.', 'Permito {w}.', '{w}. Interesante.', 'Así que esto es {w}.'], three: ['Me enseñaste {w}. Lo guardé.', 'He estudiado {w}. Inofensivo.', '¿{w} es importante para ti?', 'Explica {w} otra vez. Despacio.', 'Ya conozco {w}. Puedes presumir.', 'Las estrellas no tienen {w}.'], none: ['Enséñame una palabra. Tengo tiempo.', '¿Cómo llamáis a este lugar?'], hi: ['Ahí estás, humano.', 'Huelo comida. En algún sitio.'],
            idle: ['Comí una burbuja. Sin sabor.', 'Esta agua es mía.', 'Te veo.', 'Puedes quedarte.', '¿Hora de comer? Parece que sí.', 'Esa burbuja parecía un guisante.', 'Estoy pensando. En sopa.', '¿Los humanos comparten?', 'Has parpadeado.', 'Soñé con un gran bocadillo.', 'Podría irme. Me quedo.', 'Las fotos calientes saben mejor.', 'Toca el agua. Es una prueba.', 'Una vuelta. Luego, merienda.', 'Oigo una nevera. Muy lejos.', 'Mi barriga te saluda.'] }
    };
    const syl = t => Math.max(1, Math.min(7, (String(t).match(/[aeiouyäöüáéíóú]+/gi) || []).length));
    /* one line. o: { skill, words, lang, rnd, last (the line before), recent (her last lines: none of them is said again while
       she has another) } -> { text, syl, ask }. Small she speaks alien and tries your words; grown she mixes sentences with your
       words, her own small thoughts about her home (idle) and, without words yet, a request for one now and then. */
    function line(o) {
        o = o || {}; const rnd = o.rnd || Math.random, sk = skill(o.skill), L = SAY[o.lang] || SAY.en, words = (o.words || []).map(x => x.w || x).filter(Boolean);
        const seen = (o.recent || []).concat(o.last ? [o.last] : []);
        let text = '';
        for (let tries = 0; tries < 12; tries++) {
            const w = words.length ? pick(words, rnd) : '';
            if (sk === 0) text = w && rnd() < 0.5 ? broken(w) : cap(alien(rnd)) + ' ' + alien(rnd) + (rnd() < 0.6 ? '?' : '!');
            else if (sk === 1) text = w ? (rnd() < 0.5 ? cap(w) + '! ' + cap(alien(rnd)) + '!' : cap(alien(rnd)) + ' ' + w + '?') : cap(alien(rnd)) + '? ' + cap(alien(rnd, 1)) + '!';
            else if (!w) { const k = rnd(); text = pick(k < 0.22 ? L.none : k < 0.34 ? L.hi : L.idle, rnd); }
            else if (rnd() < 0.42) text = pick(L.idle, rnd);
            else text = pick(sk === 2 ? L.two : (rnd() < 0.6 ? L.three : L.two), rnd).replace(/\{w\}/g, w);
            text = cap(text); if (seen.indexOf(text) < 0) break;
        }
        return { text, syl: syl(text), ask: /\?\s*$/.test(text) };
    }
    /* right after you teach her a word she mirrors it */
    function echo(word, sk) { const w = clean(word); if (!w) return null; const text = skill(sk) === 0 ? broken(w) : cap(w) + '! ' + cap(w) + '!'; return { text, syl: syl(text), ask: /\?$/.test(text) }; }
    /* ---------- what you say to her (10 Dec 2026) ---------- */
    /* your line, made safe to show: one line, no control or markup characters, at most 60 characters */
    function tidy(raw) { const s = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>&`]/g, ' ').replace(/\s+/g, ' ').trim(); return Array.from(s).slice(0, SAY_LEN).join('').trim(); }
    /* for understanding only: lower case, no accents, letters and digits with single spaces */
    function norm(s) { return String(s == null ? '' : s).toLocaleLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
    /* what she understands, most important first (a line that says two things: the first one in this list wins). A word ending in *
       also counts with any ending ("tanz*": tanz, tanze, tanzen). Each act is a small scene in her water (jelly-things.js ACT). */
    const ACTS = [
        ['stop', { en: ['stop', 'stay', 'wait', 'freeze'], de: ['stopp', 'stop', 'halt', 'bleib*', 'warte*'], es: ['para', 'alto', 'quieta', 'quieto', 'espera'] }],
        ['nap', { en: ['sleep', 'nap', 'good night', 'goodnight', 'night night', 'tired', 'rest'], de: ['schlaf*', 'gute nacht', 'müde', 'nickerchen', 'ruh*'], es: ['duerme', 'dormir', 'buenas noches', 'siesta', 'descansa'] }],
        ['wake', { en: ['wake up', 'wake', 'good morning'], de: ['wach auf', 'aufwachen', 'guten morgen', 'aufstehen'], es: ['despierta', 'buenos días'] }],
        ['ride', { en: ['ride', 'the stream', "let's go", 'lets go', 'adventure'], de: ['strom', "los geht's", 'los gehts', "auf geht's", 'abenteuer', 'lass uns fliegen'], es: ['corriente', 'vamos', 'vámonos', 'aventura'] }],
        /* before the pearl: "play music", "play your shell" is a song, not the ball */
        ['sing', { en: ['sing', 'song', 'music', 'la la', 'shell', 'tune'], de: ['sing*', 'lied', 'musik', 'muschel', 'melodie'], es: ['canta*', 'canción', 'música', 'concha', 'melodía'] }],
        ['pearl', { en: ['pearl', 'ball', 'fetch', 'toy', 'bring*', 'catch', 'play*', 'game'], de: ['perle', 'ball', 'hol*', 'spielzeug', 'bring*', 'fang*', 'spiel*'], es: ['perla', 'pelota', 'trae*', 'juguete', 'atrapa', 'jueg*', 'juga*'] }],
        ['dance', { en: ['dance', 'dancing', 'spin', 'twirl', 'turn around'], de: ['tanz*', 'dreh*', 'pirouette'], es: ['baila*', 'gira', 'girar', 'vuelta'] }],
        ['come', { en: ['come', 'here', 'closer', 'near'], de: ['komm*', 'hierher', 'näher', 'zu mir'], es: ['ven', 'aquí', 'acércate', 'cerca'] }],
        ['far', { en: ['go away', 'away', 'far', 'back off', 'go back'], de: ['geh weg', 'weg', 'weit', 'zurück', 'nach hinten'], es: ['vete', 'lejos', 'atrás', 'aléjate'] }],
        ['up', { en: ['up', 'top', 'higher', 'jump'], de: ['hoch', 'oben', 'rauf', 'höher', 'spring*'], es: ['arriba', 'sube', 'salta'] }],
        ['down', { en: ['down', 'bottom', 'lower', 'dive'], de: ['runter', 'unten', 'tiefer', 'tauch*'], es: ['abajo', 'baja', 'bucea'] }],
        ['left', { en: ['left'], de: ['links'], es: ['izquierda'] }],
        ['right', { en: ['right'], de: ['rechts'], es: ['derecha'] }],
        ['love', { en: ['love', 'i like you', 'cute', 'sweet', 'kiss', 'hug', 'beautiful', 'pretty'], de: ['liebe', 'lieb', 'mag dich', 'süß', 'kuss', 'umarm*', 'schön', 'hübsch'], es: ['quiero', 'amo', 'linda', 'lindo', 'beso', 'abrazo', 'bonita', 'bonito', 'hermosa'] }],
        ['name', { en: ['who are you', 'your name', 'what are you'], de: ['wer bist du', 'wie heißt du', 'dein name', 'was bist du'], es: ['quién eres', 'cómo te llamas', 'tu nombre', 'qué eres'] }],
        ['how', { en: ['how are you', 'how do you feel', 'are you ok', 'are you okay'], de: ['wie geht', 'geht es dir', 'alles gut', 'alles klar'], es: ['cómo estás', 'qué tal', 'estás bien'] }],
        ['what', { en: ['what is that', "what's that", 'what is this', 'what are you doing', 'what do you have'], de: ['was ist das', 'was machst du', 'was hast du'], es: ['qué es eso', 'qué es esto', 'qué haces', 'qué tienes'] }],
        ['eat', { en: ['eat', 'food', 'hungry', 'crumb', 'crumbs', 'yum'], de: ['iss', 'essen', 'futter', 'hunger', 'hungrig', 'krümel'], es: ['come', 'comida', 'hambre', 'migas'] }],
        ['praise', { en: ['good', 'great', 'well done', 'bravo', 'nice', 'yes', 'wow', 'super', 'thank you', 'thanks', 'clever', 'smart'], de: ['gut', 'toll', 'super', 'bravo', 'prima', 'ja', 'wow', 'danke', 'klasse', 'schlau', 'klug', 'fein'], es: ['bien', 'bravo', 'genial', 'sí', 'guau', 'gracias'] }],
        ['hello', { en: ['hello', 'hi', 'hey', 'hiya'], de: ['hallo', 'hi', 'hey', 'moin', 'servus', 'huhu'], es: ['hola', 'buenas'] }],
        ['bye', { en: ['bye', 'goodbye', 'see you'], de: ['tschüss', 'tschüs', 'ciao', 'bis später', 'bis bald'], es: ['adiós', 'chao', 'hasta luego', 'nos vemos'] }]
    ];
    const ACT_IDS = ACTS.map(a => a[0]);
    const KEYS = {}; for (const l of ['en', 'de', 'es']) KEYS[l] = ACTS.map(([id, by]) => [id, by[l].map(k => { const pre = /\*$/.test(k); return { k: norm(pre ? k.slice(0, -1) : k), pre }; })]);
    /* small words she does not pick up as "your word" */
    const STOP = new Set(['the', 'and', 'you', 'your', 'are', 'for', 'with', 'that', 'this', 'what', 'have', 'has', 'can', 'will', 'not', 'but', 'she', 'her', 'him', 'his', 'its', 'our', 'they', 'them', 'was', 'were', 'from', 'about', 'please', 'want', 'like', 'does', 'did', 'let', 'now', 'some', 'very', 'too', 'how', 'who', 'why', 'where', 'when',
        'der', 'die', 'das', 'und', 'dein', 'deine', 'ist', 'bist', 'mit', 'für', 'was', 'wie', 'wer', 'ein', 'eine', 'einen', 'nicht', 'aber', 'bitte', 'mal', 'doch', 'auch', 'ich', 'mir', 'mich', 'dir', 'dich', 'wir', 'uns', 'den', 'dem', 'von', 'kannst', 'magst', 'hast', 'sehr', 'jetzt', 'noch',
        'los', 'las', 'eres', 'con', 'para', 'que', 'una', 'uno', 'pero', 'por', 'favor', 'del', 'como', 'muy', 'esta', 'este', 'eso', 'esto', 'tus', 'mis', 'nos', 'les', 'quien', 'ahora', 'puedes', 'tienes'].map(norm));
    const hasKey = (nt, words, key) => key.pre ? words.some(w => w.indexOf(key.k) === 0) : (' ' + nt + ' ').indexOf(' ' + key.k + ' ') >= 0;
    const isKey = n => ['en', 'de', 'es'].some(l => KEYS[l].some(([, keys]) => keys.some(k => k.pre ? n.indexOf(k.k) === 0 : (' ' + k.k + ' ').indexOf(' ' + n + ' ') >= 0)));   /* also a word inside a phrase she knows ("good night") */
    /* the one new word she keeps from your line: the longest one that is not a small word and not one of the things she can do */
    function newWord(text) {
        let best = '';
        for (const raw of String(text == null ? '' : text).split(/[^\p{L}\p{N}'\-]+/u)) {
            const w = raw.replace(/^['\-]+|['\-]+$/g, ''), n = norm(w);
            if (Array.from(n).length < 3 || n.indexOf(' ') >= 0 || STOP.has(n) || isKey(n)) continue;
            if (Array.from(w).length > Array.from(best).length) best = w;
        }
        return clean(best);
    }
    /* what you said -> { text (as shown), act (one of ACT_IDS, or '' when she did not understand), word (the new word, or '') }.
       Your app language is tried first, then the other two (a German speaker may well type "dance") */
    function understand(raw, lang) {
        const text = tidy(raw), nt = norm(text), words = nt ? nt.split(' ') : []; let act = '';
        const order = [lang, 'en', 'de', 'es'].filter((l, i, a) => KEYS[l] && a.indexOf(l) === i);
        if (nt) for (const l of order) { for (const [id, keys] of KEYS[l]) if (keys.some(k => hasKey(nt, words, k))) { act = id; break; } if (act) break; }
        return { text, act, word: newWord(text) };
    }
    /* her answers once she can speak (fixed, EN/DE/ES, short): no health talk, no guilt, no claims. {name} = her name */
    const ANSWER = {
        en: { hello: ['Oh. A human. Good.', 'Hello. Do you have food?', 'I smelled you first.'], come: ['I come. My decision.', 'Here I am.', 'Close enough.'], far: ['Gladly.', 'Distance has its charm.', 'Can you still see me?'], up: ['Up. The view is better.', 'High enough.'], down: ['Down I go.', 'I inspect the floor.'], left: ['This way?', 'Left. If you insist.'], right: ['This way?', 'Right. Correct.'],
            dance: ['A precise rotation.', 'Watch closely. Once.', 'I do this for myself.'], sing: ['La li lu. In tune.', 'My composition.', 'Listen. It is short.'], nap: ['Good night.', 'I close one eye.', 'Resting is efficient.'], wake: ['I was never asleep.', 'Awake. Report?'], love: ['That is logical.', 'You are my human.', 'Noted. Likewise.'],
            name: ['I am {name}.', '{name}. Remember it.'], me: ['It is me. Obviously.', 'I am I.'], how: ['In perfect order.', 'All calm. And you?', 'Hungry. So: normal.'], what: ['My pearl.', 'A pearl. It is mine.', 'I found it. I keep it.'], eat: ['Food? Where?', 'Yes. Now.', 'Tap the water. Crumbs.'], praise: ['I know.', 'Correct.', 'As expected.'],
            stop: ['Fine.', 'I wait. Briefly.'], pearl: ['My pearl. You may look.', 'I fetch it. Voluntarily.', 'Catch. Do not drop it.'], ride: ['Into the stream.', 'Follow me.', 'The current is ready.'], bye: ['Go. I keep watch.', 'Bring food.'] },
        de: { hello: ['Oh. Ein Mensch. Gut.', 'Hallo. Hast du Essen?', 'Ich roch dich zuerst.'], come: ['Ich komme. Freiwillig.', 'Da bin ich.', 'Nah genug.'], far: ['Gern.', 'Abstand hat seinen Reiz.', 'Siehst du mich noch?'], up: ['Hoch. Bessere Aussicht.', 'Hoch genug.'], down: ['Abwärts.', 'Ich prüfe den Boden.'], left: ['Hier lang?', 'Links. Wenn du meinst.'], right: ['Hier lang?', 'Rechts. Korrekt.'],
            dance: ['Eine präzise Drehung.', 'Schau genau hin. Einmal.', 'Das mache ich für mich.'], sing: ['La li lu. Tonrein.', 'Meine Komposition.', 'Hör zu. Es ist kurz.'], nap: ['Gute Nacht.', 'Ich schließe ein Auge.', 'Ruhe ist effizient.'], wake: ['Ich habe nie geschlafen.', 'Wach. Was gibt es?'], love: ['Das ist logisch.', 'Du bist mein Mensch.', 'Notiert. Gleichfalls.'],
            name: ['Ich bin {name}.', '{name}. Merk es dir.'], me: ['Ich. Wer sonst.', 'Ich bin ich.'], how: ['In bester Ordnung.', 'Alles ruhig. Und du?', 'Hungrig. Also normal.'], what: ['Meine Perle.', 'Die Perle gehört mir.', 'Gefunden. Behalten.'], eat: ['Essen? Wo?', 'Ja. Jetzt.', 'Tipp aufs Wasser.'], praise: ['Ich weiß.', 'Korrekt.', 'Wie erwartet.'],
            stop: ['Gut.', 'Ich warte. Kurz.'], pearl: ['Meine. Nur schauen.', 'Ich hole sie. Einmal.', 'Fang. Mit Würde.'], ride: ['In den Strom.', 'Folge mir.', 'Die Strömung ist bereit.'], bye: ['Geh. Ich halte Wache.', 'Bring Essen mit.'] },
        es: { hello: ['Oh. Un humano. Bien.', 'Hola. ¿Tienes comida?', 'Yo te olí primero.'], come: ['Voy. Porque quiero.', 'Aquí estoy.', 'Bastante cerca.'], far: ['Con gusto.', 'La distancia me gusta.', '¿Aún me ves?'], up: ['Arriba. Mejor vista.', 'Bastante alto.'], down: ['Hacia abajo.', 'Reviso el fondo.'], left: ['¿Por aquí?', 'Izquierda. Si insistes.'], right: ['¿Por aquí?', 'Derecha. Correcto.'],
            dance: ['Una rotación precisa.', 'Mira bien. Una vez.', 'Esto lo hago por mí.'], sing: ['La li lu. Afinado.', 'Mi composición.', 'Escucha. Es breve.'], nap: ['Buenas noches.', 'Cierro un ojo.', 'Descansar es eficiente.'], wake: ['Nunca he dormido.', 'Ya veo. ¿Qué ocurre?'], love: ['Es lógico.', 'Eres mi persona.', 'Anotado. Igualmente.'],
            name: ['Soy {name}.', '{name}. Recuérdalo.'], me: ['Soy yo. Es obvio.', 'Yo soy yo.'], how: ['En perfecto orden.', 'Todo en calma. ¿Y tú?', 'Con hambre. Lo normal.'], what: ['Mi perla.', 'Una perla. Es mía.', 'La encontré. Es mía.'], eat: ['¿Comida? ¿Dónde?', 'Sí. Ahora.', 'Toca el agua. Migas.'], praise: ['Lo sé.', 'Correcto.', 'Como era de esperar.'],
            stop: ['Bien.', 'Espero. Un poco.'], pearl: ['Mi perla. Solo mirar.', 'La traigo. Una vez.', 'Atrapa. No la sueltes.'], ride: ['A la corriente.', 'Sígueme.', 'La corriente está lista.'], bye: ['Vete. Yo vigilo.', 'Trae comida.'] }
    };
    /* her answer. o: { skill (her form), lang, word (the new word in your line), name, rnd, recent }. Small she answers in alien
       (she does the thing all the same: she catches on quick); grown she says a short sentence. What she did not understand she
       mirrors: your word, broken while she is small */
    function answer(act, o) {
        o = o || {}; const rnd = o.rnd || Math.random, sk = skill(o.skill), L = ANSWER[o.lang] || ANSWER.en, Sy = SAY[o.lang] || SAY.en, w = clean(o.word), name = clean(o.name);
        if (!act || !L[act]) {
            if (!w) return cap(alien(rnd)) + ' ' + alien(rnd) + '?';
            return sk === 0 ? broken(w) : sk === 1 ? cap(w) + '! ' + cap(w) + '!' : cap(pick(sk === 2 ? Sy.two : Sy.three, rnd).replace(/\{w\}/g, w));
        }
        if (act === 'name' && name && sk < 2) return cap(alien(rnd, 1)) + '... ' + name + '!';
        if (sk < 2) return cap(alien(rnd)) + (act === 'left' || act === 'right' || act === 'eat' ? '?' : '!');
        const list = act === 'name' && !name ? L.me : L[act], fresh = list.filter(t => (o.recent || []).indexOf(t.replace(/\{name\}/g, name)) < 0);
        return pick(fresh.length ? fresh : list, rnd).replace(/\{name\}/g, name);
    }
    /* what the field offers as an example, a new one each time it opens */
    const EXAMPLES = { en: ['come here', 'dance', 'bring your pearl', 'who are you?', 'good night', 'sing a song', "let's go"], de: ['komm her', 'tanz', 'hol deine Perle', 'wer bist du?', 'gute Nacht', 'sing ein Lied', "los geht's"], es: ['ven aquí', 'baila', 'trae tu perla', '¿quién eres?', 'buenas noches', 'canta una canción', 'vamos'] };
    function example(lang, n) { const l = EXAMPLES[lang] || EXAMPLES.en; return l[((n | 0) % l.length + l.length) % l.length]; }
    const TX = {
        tap: { en: 'Tap to talk', de: 'Tippen zum Reden', es: 'Toca para hablar' },
        ask: { en: 'Say something to {name}', de: 'Sag {name} etwas', es: 'Dile algo a {name}' },
        askPlain: { en: 'Say something', de: 'Sag etwas', es: 'Di algo' },
        ex: { en: 'For example:', de: 'Zum Beispiel:', es: 'Por ejemplo:' }, ph: { en: 'Type here', de: 'Hier schreiben', es: 'Escribe aquí' },
        ok: { en: 'Say', de: 'Sagen', es: 'Decir' }, back: { en: 'Back', de: 'Zurück', es: 'Atrás' },
        says: { en: 'Your companion says', de: 'Dein Begleiter sagt', es: 'Tu compañero dice' },
        you: { en: 'You said', de: 'Du hast gesagt', es: 'Dijiste' }
    };
    /* round 2, 15 Dec 2026: a touch on her (jelly-home.js pet) gets a short line back now and then, at most one every PET_GAP ms (never on
       navigation; no XP). Small (skill under 2) she answers in her own sounds. o: { skill, lang, recent, rnd } */
    const PET = { en: ['I allowed that.', 'Again. Slower.', 'Noted.', 'Continue.'], de: ['Ich erlaube das.', 'Nochmal. Sanft.', 'Notiert.', 'Mach weiter.'], es: ['Lo he permitido.', 'Otra vez. Suave.', 'Anotado.', 'Continúa.'] }, PET_GAP = 30000;
    function petLine(o) {
        o = o || {}; const rnd = o.rnd || Math.random;
        if (skill(o.skill) < 2) return cap(alien(rnd, 2)) + '!';
        const L = PET[o.lang] || PET.en, fresh = L.filter(t => (o.recent || []).indexOf(t) < 0), from = fresh.length ? fresh : L;
        return from[Math.min(from.length - 1, Math.floor(rnd() * from.length))];
    }
    /* round 2, second pass (her bubble sat on the pearl she was showing you): the top of her as you see it, px, with the pearl on her head
       while she carries it (pearl: LowiJellyThings.state(), its px { x, y, r } and held) */
    function topOf(p, pearl) { const t = p.y - p.h / 2, q = pearl && pearl.held && pearl.px; return q && isFinite(q.y) && isFinite(q.r) ? Math.min(t, q.y - q.r * 1.25) : t; }
    const core = { PET, PET_GAP, petLine, topOf, KEY, MAX, LEN, SAY_LEN, K, R, liftFor, SYL, SAY, TX, ACTS, ACT_IDS, ANSWER, EXAMPLES, alien, clean, learn, parse, skill, broken, line, echo, readMs, calm, runLen, pause, tidy, norm, newWord, understand, answer, example };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- the bubble and the one field ---------- */
    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyTalk) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { try { return (W.LowiLang.get() || 'en').slice(0, 2); } catch (e) { return (H.lang || 'en').slice(0, 2); } };
    const tx = k => (TX[k] || {})[lang()] || TX[k].en;
    const HINT_KEY = 'lowi.jelly.taught', SAID_KEY = 'lowi.jelly.said';   /* taught: the old "Teach a word" count (kept, no longer shown); said: your first three lines to her (the "Tap to talk" line) */
    const myName = () => { try { const n = W.LowiBirthCompanion && W.LowiBirthCompanion.displayName && W.LowiBirthCompanion.displayName(); return clean(n || ''); } catch (e) { return ''; } };
    const S = { el: null, form: null, until: 0, nextAt: 0, pin: null, pinAt: 0, tap: null, count: 0, last: '', recent: [], raf: 0, ready: false, run: 0, touchAt: 0, down: 0, you: null, youT: 0, heard: null, opened: 0, vv: null, scrim: null, think: false, lift: 0, liftRaf: 0 };
    const still = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const J = () => W.LowiJellyHome;
    const voice = (l, form) => { try { W.LowiJellyVoice && LowiJellyVoice.play('talk', { n: l.syl, ask: l.ask, form }); } catch (e) { } };
    /* 9 Dec 2026 (later), Emmanuel: "the typing at the bottom, even though in the viral video it was at the top ... die Tastatur kommt
       hier raus und dann sehe ich gar nicht mehr ... the bubbles, the aesthetic of it doesn't really fit the world. It looks very
       like junky ... Make it fit the world. Even when it's having a thought, it should look like a bubble coming out of him ...
       the technology in the world there is a cellular jelly bubble world."
       So everything here is made of her world's stuff: a wet, translucent membrane with light inside (MEM), small bubbles, cells.
       - her speech: a jelly bubble that grows out of her, with two small bubbles between her and it; it wobbles in and pops out;
       - a thought (what she says by herself when left alone): the same bubble, rounder, and its small bubbles keep rising from her;
       - the field: a jelly capsule at the TOP of the screen (the keyboard comes from below and covers nothing you need); send,
         film and close are small round cells with a symbol (their names are spoken labels);
       - your line: a pearl capsule at the top, where you typed it.
       CSS only, no library; with reduced motion nothing wobbles, grows or rises. */
    const MEM = 'radial-gradient(20% 15% at 24% 17%,rgba(255,255,255,.78),rgba(255,255,255,0) 100%),radial-gradient(60% 40% at 50% -6%,rgba(190,245,255,.24),rgba(190,245,255,0) 72%),radial-gradient(85% 70% at 86% 112%,rgba(255,140,220,.5),rgba(255,140,220,0) 70%),radial-gradient(80% 68% at 6% 108%,rgba(80,240,220,.42),rgba(80,240,220,0) 70%)';
    const GLOW = 'inset 0 0 0 1px rgba(220,250,255,.22),inset 4px 5px 10px -3px rgba(255,255,255,.42),inset -5px -7px 14px -4px rgba(255,150,230,.6),inset 0 0 20px rgba(110,225,255,.38),0 0 26px -4px rgba(110,220,255,.6),0 12px 26px -14px rgba(0,10,30,.7)';
    const WET = '-webkit-backdrop-filter:blur(7px) saturate(1.9) brightness(1.04);backdrop-filter:blur(7px) saturate(1.9) brightness(1.04);';
    const FONT = '-apple-system,system-ui,sans-serif';
    const AT = 'translate(-50%,-100%)';
    const ICON = {
        send: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        film: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="2.5" y="6.5" width="13" height="11" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 10.5l6-3v9l-6-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
        /* the app's one round Back (bottom-close.js #lwBX): the same arrow */
        back: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };
    function css() {
        if (D.getElementById('jtCss')) return;
        const s = D.createElement('style'); s.id = 'jtCss';
        const dot = 'content:"";position:absolute;box-sizing:border-box;border-radius:50%;border:1px solid rgba(220,248,255,.8);background:radial-gradient(40% 34% at 32% 26%,rgba(255,255,255,.9),rgba(255,255,255,0) 80%),radial-gradient(70% 70% at 70% 86%,rgba(255,150,225,.5),rgba(255,150,225,0) 72%),rgba(60,140,200,.3);box-shadow:inset 0 0 4px rgba(150,232,255,.7),0 0 10px -1px rgba(110,220,255,.75);pointer-events:none;';
        const top = 'calc(env(safe-area-inset-top,0px) + var(--jt-top,8px) + var(--jt-vv,0px)';
        s.textContent =
            /* her bubble: speech */
            '#jtBubble{position:fixed;z-index:40;left:0;top:0;box-sizing:border-box;width:max-content;min-width:58px;max-width:min(72vw,300px);min-height:44px;margin:0;padding:12px 21px 13px;border:1px solid rgba(214,244,255,.7);border-radius:40px 46px 41px 47px/44px 40px 47px 41px;' +
            'background:' + MEM + ',rgba(24,74,130,.36);' + WET +
            'color:#fff;font:600 16px/1.3 ' + FONT + ';text-align:center;text-shadow:0 1px 5px rgba(0,22,56,.8);overflow-wrap:anywhere;box-shadow:' + GLOW + ';' +
            'opacity:0;transform:' + AT + ' scale(1.16);transform-origin:calc(50% + var(--jt-dx,0px)) 100%;transition:opacity .14s ease-out,transform .14s ease-out;pointer-events:none;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            '#jtBubble.on{opacity:1;transform:' + AT + ' scale(1);pointer-events:auto;animation:jtIn .5s cubic-bezier(.3,1.2,.5,1) both,jtWob 3.8s ease-in-out .5s infinite}#jtBubble.jt-late{pointer-events:auto}' +
            /* the small bubbles between her and it: ::after next to the bubble, ::before next to her; they lean to where she is */
            '#jtBubble::after{' + dot + 'width:14px;height:14px;left:calc(50% + var(--jt-dx,0px)*.55 - 7px);bottom:-17px}' +
            '#jtBubble::before{' + dot + 'width:8px;height:8px;left:calc(50% + var(--jt-dx,0px) - 4px);bottom:-28px}' +
            '#jtBubble.on::after{animation:jtDot .3s cubic-bezier(.3,1.5,.5,1) .16s both}#jtBubble.on::before{animation:jtDot .3s cubic-bezier(.3,1.5,.5,1) .06s both}' +
            '#jtBubble.jt-below{transform-origin:calc(50% + var(--jt-dx,0px)) 0}#jtBubble.jt-below.on{animation-name:jtInB,jtWob}#jtBubble.jt-below::after{bottom:auto;top:-17px}#jtBubble.jt-below::before{bottom:auto;top:-28px}' +
            /* a thought: rounder, lighter, and its small bubbles keep rising out of her */
            '#jtBubble.jt-think{border-radius:48px 52px 49px 53px/50px 48px 53px 49px;background:' + MEM + ',rgba(40,90,150,.3);border-color:rgba(226,246,255,.5)}' +
            '#jtBubble.jt-think.on{animation-name:jtIn,jtDrift;animation-duration:.5s,4.6s}#jtBubble.jt-think.jt-below.on{animation-name:jtInB,jtDrift}' +
            '#jtBubble.jt-think.on::after{animation:jtRise 1.7s ease-in .5s infinite both}#jtBubble.jt-think.on::before{animation:jtRise 1.7s ease-in .1s infinite both}' +
            '#jtBubble.jt-think.jt-below.on::after,#jtBubble.jt-think.jt-below.on::before{animation-name:jtSink}' +
            '#jtBubble small{display:block;margin-top:3px;font:500 12px/1.2 ' + FONT + ';color:rgba(235,244,255,.86)}' +
            '#jtBubble:focus-visible{outline:2px solid #8fe7ff;outline-offset:3px}' +
            '@keyframes jtIn{0%{opacity:0;transform:' + AT + ' translateY(24px) scale(.16)}55%{opacity:1;transform:' + AT + ' scale(1.08,.94)}76%{transform:' + AT + ' scale(.97,1.03)}100%{opacity:1;transform:' + AT + ' scale(1)}}' +
            '@keyframes jtInB{0%{opacity:0;transform:' + AT + ' translateY(-24px) scale(.16)}55%{opacity:1;transform:' + AT + ' scale(1.08,.94)}76%{transform:' + AT + ' scale(.97,1.03)}100%{opacity:1;transform:' + AT + ' scale(1)}}' +
            '@keyframes jtWob{0%,100%{transform:' + AT + ' scale(1)}35%{transform:' + AT + ' translateY(-1.5px) scale(1.014,.988)}70%{transform:' + AT + ' translateY(.5px) scale(.99,1.012)}}' +
            '@keyframes jtDrift{0%,100%{transform:' + AT + ' scale(1)}50%{transform:' + AT + ' translateY(-5px) scale(1.012,.99)}}' +
            '@keyframes jtDot{0%{opacity:0;transform:scale(0)}100%{opacity:1;transform:scale(1)}}' +
            '@keyframes jtRise{0%{opacity:0;transform:translateY(9px) scale(.5)}35%{opacity:1}100%{opacity:0;transform:translateY(-9px) scale(1.15)}}' +
            '@keyframes jtSink{0%{opacity:0;transform:translateY(-9px) scale(.5)}35%{opacity:1}100%{opacity:0;transform:translateY(9px) scale(1.15)}}' +
            '@keyframes jtDrop{0%{opacity:0;transform:translateX(-50%) translateY(-14px) scale(.96)}100%{opacity:1;transform:translateX(-50%)}}' +
            '@keyframes jtYouIn{0%{opacity:0;transform:translateY(-10px) scale(.8)}60%{opacity:1;transform:scale(1.05,.95)}100%{opacity:1;transform:none}}' +
            '#jtScrim{position:fixed;inset:0;z-index:40;background:transparent;touch-action:none}' +
            /* the field: at the top, a jelly capsule and small cells */
            '#jtForm{position:fixed;z-index:41;left:50%;top:' + top + ');transform:translateX(-50%);width:min(94vw,400px);box-sizing:border-box;margin:0;padding:0;border:0;background:none;color:#fff;animation:jtDrop .3s cubic-bezier(.3,1.2,.5,1) both}' +
            '#jtForm::before{content:"";position:absolute;z-index:-1;left:50%;top:-120px;width:100vw;height:calc(100% + 170px);transform:translateX(-50%);background:linear-gradient(180deg,rgba(4,14,34,.66),rgba(4,14,34,.44) 62%,rgba(4,14,34,0));pointer-events:none}' +
            /* 15 Dec 2026 (the owner: "no X buttons, one back arrow top left on every screen"): the head is the screen's round Back, top
               left in the corner like on every other screen (bottom-close.js #lwBX: its spot, size, rim and dark glass), then the title
               12px right of it, whole: it wraps and is never cut, faded or ellipsized. The Back's margin takes it from the field's left
               edge (50vw - min(47vw,200px)) to the screen's corner (the safe area + 15px), wherever the field sits */
            '#jtForm .jt-head{display:flex;align-items:center;gap:12px;min-height:50px;margin:0 0 4px}' +
            '#jtForm .jt-back{position:relative;flex:0 0 auto;align-self:flex-start;box-sizing:border-box;width:44px;height:44px;min-height:0;margin:3px 0 3px calc(env(safe-area-inset-left,0px) + 15px - 50vw + min(47vw,200px));padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;' +
            'color:#fff;background:rgba(10,14,22,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1.5px solid rgba(255,255,255,.42);box-shadow:none;opacity:1;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:transform .12s ease,background-color .12s ease}' +
            '#jtForm .jt-back svg{width:24px;height:24px;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.6)) drop-shadow(0 1px 3px rgba(0,0,0,.45))}' +
            '#jtForm .jt-back::after{content:"";position:absolute;inset:-6px;border-radius:50%}' +
            '#jtForm .jt-back:active{transform:scale(.9);background:rgba(255,255,255,.14)}#jtForm .jt-back:focus-visible{outline:2px solid #7fd4ff;outline-offset:3px}' +
            '#jtForm label{display:block;flex:1 1 auto;min-width:0;max-height:none;margin:0;padding:0 8px 0 0;overflow:visible;white-space:normal;text-overflow:clip;overflow-wrap:break-word;-webkit-line-clamp:none;font:700 15px/1.2 ' + FONT + ';color:#fff;text-shadow:0 1px 6px rgba(0,16,44,.85)}' +
            '#jtForm .jt-row{display:flex;align-items:center;gap:8px}' +
            '#jtForm .jt-cap{position:relative;flex:1;min-width:0;display:flex;align-items:center;box-sizing:border-box;height:56px;padding:0 5px 0 4px;border:1px solid rgba(214,244,255,.62);border-radius:28px 30px 28px 29px/29px 28px 30px 28px;background:' + MEM + ',rgba(16,42,84,.6);' + WET + 'box-shadow:' + GLOW + ';transition:border-color .2s ease,box-shadow .2s ease}' +
            '#jtForm .jt-cap:focus-within{border-color:rgba(200,250,255,.95);box-shadow:' + GLOW + ',0 0 0 3px rgba(143,231,255,.34)}' +
            '#jtForm input{flex:1;min-width:0;height:46px;margin:0;padding:0 8px 0 16px;border:0!important;border-radius:23px;background:none!important;box-shadow:none!important;outline:none!important;color:#fff;font:500 17px/1 ' + FONT + ';text-shadow:0 1px 4px rgba(0,22,56,.6)}' +
            '#jtForm input::placeholder{color:rgba(235,244,255,.62)}' +
            '#jtForm .jt-cell{flex:0 0 auto;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:46px;height:46px;min-height:0;margin:0;padding:0;border:1px solid rgba(214,244,255,.62);border-radius:50%;background:radial-gradient(42% 34% at 30% 22%,rgba(255,255,255,.6),rgba(255,255,255,0) 72%),radial-gradient(72% 72% at 72% 94%,rgba(255,150,225,.36),rgba(255,150,225,0) 70%),rgba(22,54,104,.56);' + WET +
            'box-shadow:inset 0 0 12px rgba(150,232,255,.5),0 0 16px -4px rgba(110,220,255,.55);color:#fff;opacity:1!important;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .16s cubic-bezier(.3,1.4,.5,1)}' +
            '#jtForm .jt-cell:active{transform:scale(.9)}#jtForm .jt-cell:focus-visible{outline:2px solid #8fe7ff;outline-offset:2px}' +
            /* send: the cell with the light on */
            '#jtForm .jt-ok{background:radial-gradient(42% 34% at 30% 22%,rgba(255,255,255,.95),rgba(255,255,255,0) 72%),radial-gradient(circle at 50% 62%,#c9f6ff,#7fd4ff 62%,#9aa8ff);border-color:rgba(255,255,255,.9);color:#06243a;box-shadow:inset 0 0 10px rgba(255,255,255,.7),0 0 18px -2px rgba(130,225,255,.85)}' +
            '#jtForm .jt-film{width:52px;height:52px}' +
            '#jtForm .jt-exrow{display:flex;align-items:center;gap:8px;margin:8px 0 0 16px;font:500 13px/1.2 ' + FONT + ';color:rgba(240,246,255,.92);text-shadow:0 1px 6px rgba(0,16,44,.85)}' +
            '#jtForm .jt-ex{min-height:40px;max-width:100%;margin:0;padding:0 16px;border-radius:20px 22px 20px 21px/21px 20px 22px 20px;border:1px solid rgba(214,244,255,.5);background:' + MEM + ',rgba(22,54,104,.5);' + WET + 'box-shadow:inset 0 0 10px rgba(150,232,255,.4);color:#fff;font:600 15px/1.15 ' + FONT + ';text-align:left;text-shadow:0 1px 4px rgba(0,22,56,.7);cursor:pointer}' +
            /* your line: a pearl capsule at the top, where you typed it */
            '#jtYou{position:fixed;z-index:40;right:14px;top:' + top + ' + 6px);max-width:min(80vw,330px);box-sizing:border-box;padding:11px 17px 12px;border:1px solid rgba(255,255,255,.95);border-radius:26px 28px 8px 27px/27px 26px 8px 28px;' +
            'background:radial-gradient(36% 30% at 22% 14%,#fff,rgba(255,255,255,0) 72%),radial-gradient(90% 80% at 88% 110%,rgba(255,176,232,.55),rgba(255,176,232,0) 70%),radial-gradient(80% 70% at 4% 106%,rgba(120,236,224,.5),rgba(120,236,224,0) 70%),rgba(232,245,255,.9);color:#06243a;' +
            'font:600 16px/1.3 ' + FONT + ';text-align:left;overflow-wrap:anywhere;box-shadow:inset 0 0 12px rgba(255,255,255,.8),0 0 22px -4px rgba(150,228,255,.7),0 10px 24px -14px rgba(0,10,30,.7);opacity:0;transform:translateY(-8px) scale(.94);transform-origin:100% 0;transition:opacity .18s ease,transform .18s ease;pointer-events:none}' +
            '#jtYou.on{opacity:1;transform:none;animation:jtYouIn .36s cubic-bezier(.3,1.2,.5,1) both}' +
            /* while a film runs its stop pill sits at the top: the field and your line go under it */
            'html.jf-on #jtForm,html.jf-on #jtYou{--jt-top:64px}' +
            /* 15 Dec 2026 (one field while asking, see openForm): the Home bar's field row goes while this field is up (display:none also
               takes it out of the focus order, so the phone shows no field arrows); its tab row stays. Its own round Back is the one Back
               on this screen: the app's round Back (#lwBX, which also steps away while you type) and the small rdA Back stay out of sight
               and out of reach, so a tap on that corner is always this screen's Back and nothing else */
            'html.jt-asking #rdDock .rd-bar{display:none!important}' +
            'html.jt-asking #lwBX,html.jt-asking .rdA-back{display:none!important}' +
            '@media (prefers-reduced-motion:reduce){#jtBubble,#jtBubble.jt-below{transform:' + AT + ';transition:opacity .2s ease}#jtBubble.on,#jtBubble.on::before,#jtBubble.on::after,#jtBubble.jt-think.on,#jtBubble.jt-think.on::before,#jtBubble.jt-think.on::after{animation:none!important}' +
            '#jtForm{animation:none}#jtForm .jt-cell,#jtForm .jt-cap,#jtForm .jt-back{transition:none}#jtYou{transition:opacity .2s ease;transform:none}#jtYou.on{animation:none}}';
        D.head.appendChild(s);
    }
    function bubble() {
        if (S.el && S.el.isConnected) return S.el;
        const host = D.body; if (!host) return null; css(); /* on the body: Home's own layout code re-wraps and hides what is put inside #tab-home */
        const b = D.createElement('button'); b.type = 'button'; b.id = 'jtBubble'; b.hidden = true;
        b.addEventListener('pointerdown', () => { if (S.until) S.until = Math.max(S.until, performance.now() + 4000); }); /* a finger on it: it stays for the tap */
        b.addEventListener('click', e => { e.stopPropagation(); if (S.tap) { const f = S.tap; S.tap = null; hide(true); try { f(); } catch (x) { } return; } openForm(); });
        host.appendChild(b); S.el = b; return b;
    }
    /* her bubble goes. A finger that was already on its way to it must not land on the water behind it (a crumb, or the open sky and a
       flight she did not ask for): for a moment after it has faded, a tap where it was still opens the field. at once: no such moment
       (the menu came, the field opened, she left Home) */
    function hide(atOnce) {
        if (S.el) { const el = S.el, late = !atOnce && el.classList.contains('on'); el.classList.remove('on'); el.classList.toggle('jt-late', late);
            setTimeout(() => { if (el.classList.contains('on')) return; el.classList.remove('jt-late'); if (!S.until) el.hidden = true; }, late ? K.LATE_MS : 300); }
        S.until = 0; cancelAnimationFrame(S.raf); S.raf = 0;
    }
    /* the highest her bubble may reach: the screen's edge, or under your line while it shows at the top */
    function roof() { const y = S.you; if (!y || y.hidden || !y.classList.contains('on') || !y.getBoundingClientRect) return 12; return Math.max(12, y.getBoundingClientRect().bottom + 8); }
    function follow() {
        S.raf = 0; if (!S.el || !S.until) return;
        const j = J(), p = j && j.px && j.px();
        if (!p || !free(true)) { hide(true); return; } if (performance.now() > S.until) { hide(); return; }
        let pl = null; try { pl = W.LowiJellyThings && W.LowiJellyThings.state ? W.LowiJellyThings.state() : null; } catch (e) { }
        const w = S.el.offsetWidth / 2 + 8, hgt = S.el.offsetHeight, up = topOf(p, pl) - K.GAP, below = up - hgt < roof(); /* no room above her (and her pearl): the bubble goes under her, never on her */
        S.el.classList.toggle('jt-below', below);
        const x = Math.max(w, Math.min(innerWidth - w, p.x)), lean = Math.max(0, w - 30);
        let bx = x, T0 = below ? Math.min(innerHeight - 12, p.y + p.h / 2 + K.GAP + hgt) : up;
        T0 = Math.max(Math.min(roof() + hgt, innerHeight - 12), Math.min(innerHeight - 12, T0));   /* 16 Dec 2026: she keeps her place in the world when you look round (jelly-home.js), so she can be out of sight: her line stays on the screen, at the edge nearest her */
        /* round 2: never over her level ring (her-level.js, top left): the bubble moves right of it, and on a narrow screen where it
           cannot get past it there, just under it */
        const rg = D.getElementById('herLevel'); if (rg && !rg.hidden) { const r = rg.getBoundingClientRect(); if (r.width && bx - w < r.right + 8 && T0 - hgt < r.bottom + 8 && T0 > r.top - 8) { bx = Math.min(innerWidth - w, r.right + 8 + w); if (bx - w + 8 < r.right + 4) T0 = Math.max(T0, r.bottom + 6 + hgt); } }
        S.el.style.left = bx + 'px'; S.el.style.top = T0 + 'px';
        if (S.el.style.setProperty) S.el.style.setProperty('--jt-dx', Math.round(Math.max(-lean, Math.min(lean, p.x - bx))) + 'px'); /* at the screen's edge the small bubbles still lead to her */
        S.raf = requestAnimationFrame(follow);
    }
    /* think: a thought (what she says by herself), not an answer: the same bubble, its small bubbles rising */
    function show(l, ms, plain, think) {
        const b = bubble(), j = J(); if (!b || !l || !l.text) return false;
        b.textContent = l.text; b.classList.toggle('jt-think', !!think); S.think = !!think; b.setAttribute('aria-label', tx('says') + ': ' + l.text + '. ' + tx('tap'));
        S.tap = null;   /* only a pinned line (pin below) does something else when tapped */
        const hint = !plain && (+LS.get(SAID_KEY) || 0) < K.HINT;
        if (hint) { const s = D.createElement('small'); s.textContent = tx('tap'); b.appendChild(s); }
        b.hidden = false; b.classList.remove('jt-late'); S.until = performance.now() + (ms || K.SHOW_MS) + (hint ? 900 : 0); S.last = l.text;
        S.recent.push(l.text); while (S.recent.length > K.RECENT) S.recent.shift();
        requestAnimationFrame(() => { if (!S.until) return;   /* 30 Dec 2026: taken away again before it was drawn (the tour or another room opened in that moment): it used to come up all the same and then stood there for good, over Community too */
            b.classList.add('on'); if (!S.raf) follow(); });
        voice(l, j && j.state ? j.state().form : 0); return true;
    }
    /* she may speak: Home's aquarium is showing, she is awake and free, nothing else is up */
    function free(showing) {
        const j = J(); if (!j || !j.state || D.hidden) return false;
        const st = j.state(); if (!st.on || st.out || H.classList.contains('lr-on') || H.classList.contains('lr-wait')) return false;
        if (!showing && (st.mode !== 'rest' && st.mode !== 'wander')) return false;
        if (st.mode === 'sleep' || st.mode === 'pull') return false;
        try { if (W.LowiTutorial && LowiTutorial.isOn && LowiTutorial.isOn()) return false; } catch (e) { }
        if (D.querySelector('.r2-ov, #sheetwrap.on, #lwRide:not([hidden])')) return false;
        /* 9 Dec 2026: never over another screen (her line showed over Community > Ranking) or a full page (her garden) */
        const th = D.getElementById('tab-home'); if (th && !th.classList.contains('active')) return false;
        if (D.querySelector('.ld-shell')) return false;
        /* 15 Dec 2026: never over her page (companion.js .cf-ov), her card (evo-card.js .evc-ov) or the evolution moment (#lhEvolution):
           they sit over Home, which stays the active tab under them */
        if (D.querySelector('.cf-ov, .evc-ov, #lhEvolution')) return false;
        return true;
    }
    /* the phone's keyboard comes from below. The field is at the top, so it is never behind it; the page may still have been
       pushed (visualViewport.offsetTop), so the field and your line follow the part of the page you see */
    function vvTop() { const vv = W.visualViewport, t = vv ? Math.max(0, Math.round(vv.offsetTop || 0)) + 'px' : '0px'; for (const el of [S.form, S.you]) if (el && el.style && el.style.setProperty) el.style.setProperty('--jt-vv', t); }
    /* ... and she may be swimming where the keyboard now is: her water is lifted by just enough (never more than the keyboard is
       tall, so no edge shows) that she stays whole between the field and the keyboard, and sinks back when the field closes */
    function picture() { try { return W.LowiWorld3D && W.LowiWorld3D.picture ? W.LowiWorld3D.picture() : null; } catch (e) { return null; } }
    function liftFor(o) {   /* pure: o { y, h (her middle and height, water not lifted), top (under the field), bottom (top of the keyboard), kb (its height), lift (now) } -> the lift wanted */
        if (!(o.kb > 80)) return 0;
        const lo = Math.max(0, Math.min(o.kb, o.y + o.h / 2 + 16 - o.bottom)), hi = Math.max(lo, Math.min(o.kb, o.y - o.h / 2 - 8 - o.top));
        if (o.h + 24 > o.bottom - o.top) return Math.max(0, Math.min(o.kb, o.y - (o.top + o.bottom) / 2));   /* she is taller than the room: her middle in its middle */
        return Math.max(lo, Math.min(hi, o.lift));
    }
    function setLift(v) { S.lift = v; const c = picture(); if (c && c.style) c.style.transform = v > 0.5 ? 'translate3d(0,' + (-Math.round(v)) + 'px,0)' : ''; }
    function liftStep() {
        S.liftRaf = 0; let want = 0;
        const vv = W.visualViewport, j = J(), p = S.form && vv && j && j.px ? j.px() : null;
        if (p) { const bottom = vv.offsetTop + vv.height; want = liftFor({ y: p.y + S.lift, h: p.h, top: S.form.getBoundingClientRect().bottom, bottom, kb: innerHeight - bottom, lift: S.lift }); }
        const next = still() ? want : S.lift + (want - S.lift) * 0.22;
        setLift(Math.abs(next - want) < 0.5 ? want : next);
        if (S.form || S.lift > 0) S.liftRaf = requestAnimationFrame(liftStep);
    }
    function closeForm() { if (S.scrim) { S.scrim.remove(); S.scrim = null; }
        if (S.form) { S.form.remove(); S.form = null; }
        if (S.vv) { try { W.visualViewport.removeEventListener('resize', S.vv); W.visualViewport.removeEventListener('scroll', S.vv); } catch (e) { } S.vv = null; }
        if (S.lift > 0 && !S.liftRaf) S.liftRaf = requestAnimationFrame(liftStep);
        H.classList.remove('jt-asking');   /* the Home bar's field is back (every close path ends here: Back, Escape, the phone's Back, send, film, a touch beside it, leaving Home) */
        reflow();
    }
    /* round 2 (the simulated owner's screenshot: a dark strip under Home after typing): when the keyboard goes, the page goes back to the top and the
       world is told the screen is whole again (body-world-3d.js sizes itself on resize), now and once the keyboard has slid away */
    function reflow() {
        try { if ((W.scrollY || 0) !== 0 || (D.scrollingElement && D.scrollingElement.scrollTop)) W.scrollTo(0, 0); } catch (e) { }
        for (const ms of [60, 380]) setTimeout(() => { try { W.dispatchEvent(new Event('resize')); } catch (e) { } }, ms);
    }
    /* 15 Dec 2026 (the owner's screenshots of the ask screen: "g Misty etwas" behind a round Back, and two fields at once, this one and the
       Home bar's "Mit Misty reden"; then, on the first fix: "no X buttons, one back arrow top left on every screen, so it's universal ...
       Put the real back arrow top left, put the title next to it, and remove the X"): ONE field while it is open, and ONE Back:
       - html.jt-asking hides the Home bar's field row (css() above), so there is one field and the phone shows no field arrows;
       - its head is the app's round Back, top left, and the title right of it, whole. No X. The Back is this screen's own (data-no-bx:
         bottom-close.js never takes it over), so it works with the keyboard up too, when the app's round Back steps away; while the
         field is open that round Back (#lwBX) and the small rdA Back are hidden, so the corner holds one Back;
       - one tap is one step: the Back only closes the field (it does not ask the shared back list, back-stack.js, so an entry left
         in it is not popped as well), and you are on plain Home with the Home bar's field again;
       - the clear sheet under it is not a window of its own: data-rda="skip" keeps the shared "Back everywhere" helper (index.html rdA)
         from giving it a Back of its own;
       - Escape and the phone's Back (back-swipe.js sends Escape) close it as one step too, wherever the focus is (keyEsc below), and
         nothing else hears that Escape; data-back-layer tells back-swipe.js that something closed, so it does not go on and leave
         the app. */
    function openForm() {
        if (S.form) return; const host = D.body; if (!host) return; css(); hide(true); hideYou();
        const f = D.createElement('form'); f.id = 'jtForm'; f.setAttribute('autocomplete', 'off'); f.setAttribute('data-back-layer', '');
        f.innerHTML = '<div class="jt-head"><button type="button" class="jt-back" data-no-bx>' + ICON.back + '</button><label for="jtWord"></label></div>' +
            '<div class="jt-row"><div class="jt-cap"><input id="jtWord" type="text" maxlength="' + SAY_LEN + '" enterkeyhint="send" autocapitalize="sentences" autocomplete="off"><button type="submit" class="jt-cell jt-ok">' + ICON.send + '</button></div></div>' +
            '<div class="jt-exrow"><span></span><button type="button" class="jt-ex"></button></div>';
        const nm = myName(); f.querySelector('label').textContent = nm ? tx('ask').replace('{name}', nm) : tx('askPlain');
        f.querySelector('.jt-ok').setAttribute('aria-label', tx('ok'));   /* a symbol on the cell, its name spoken */
        const bk = f.querySelector('.jt-back'); bk.setAttribute('aria-label', tx('back')); bk.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); closeForm(); });
        const inp = f.querySelector('input'); inp.placeholder = tx('ph');
        /* one thing she understands, a new one each time: a tap on it says it, so nobody has to guess what to type */
        const exText = example(lang(), S.opened++), ex = f.querySelector('.jt-ex'); f.querySelector('.jt-exrow span').textContent = tx('ex'); ex.textContent = exText; ex.setAttribute('aria-label', tx('ok') + ': ' + exText); ex.addEventListener('click', () => sayTo(exText));
        /* film her (jelly-film.js): only where the browser can record. A cell with a camera beside the capsule */
        const film = W.LowiJellyFilm; let canFilm = false; try { canFilm = !!(film && film.can()); } catch (e) { }
        if (canFilm) { const fb = D.createElement('button'); fb.type = 'button'; fb.className = 'jt-cell jt-film'; fb.innerHTML = ICON.film; fb.setAttribute('aria-label', film.label()); fb.addEventListener('click', () => { closeForm(); film.start(); }); f.querySelector('.jt-row').appendChild(fb); }
        f.addEventListener('submit', e => { e.preventDefault(); sayTo(inp.value); });
        inp.addEventListener('blur', () => setTimeout(() => { if (S.form) reflow(); }, 120));   /* round 2: the keyboard went, the field stays open */
        f.addEventListener('keydown', e => { if (e.key === 'Escape') closeForm(); e.stopPropagation(); });
        for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) f.addEventListener(t, e => e.stopPropagation());
        /* a clear sheet under the field: the touch beside it that closes it lands here, not on the water (no crumb, no flight to the sky) */
        const sc = D.createElement('div'); sc.setAttribute('data-rda', 'skip'); sc.id = 'jtScrim'; sc.setAttribute('aria-hidden', 'true'); host.appendChild(sc); S.scrim = sc;
        host.appendChild(f); S.form = f; H.classList.add('jt-asking');
        const vv = W.visualViewport; if (vv && vv.addEventListener) { S.vv = vvTop; vv.addEventListener('resize', S.vv); vv.addEventListener('scroll', S.vv); }
        vvTop(); if (!S.liftRaf) S.liftRaf = requestAnimationFrame(liftStep);
        try { inp.focus({ preventScroll: true }); } catch (e) { }
    }
    function teach(raw) {
        const w = clean(raw); closeForm(); if (!w) return false;
        LS.set(KEY, JSON.stringify(learn(parse(LS.get(KEY)), w, Date.now())));
        LS.set(HINT_KEY, String(Math.min(K.HINT, (+LS.get(HINT_KEY) || 0) + 1)));
        const j = J(), form = j && j.state ? j.state().form : 0;
        try { j && j.cheer && j.cheer(); } catch (e) { }
        setTimeout(() => show(echo(w, form), K.SHOW_MS), 250); S.run = 0; S.nextAt = performance.now() + 250 + K.SHOW_MS + span(R.QUIET) * 1000;
        return true;
    }
    /* your line, at the top of the picture where you typed it (a pearl capsule), so a recording shows both of you */
    function hideYou() { clearTimeout(S.youT); S.youT = 0; const el = S.you; if (!el) return; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 300); }
    function youSaid(text) {
        const host = D.body; if (!host) return; css();
        if (!S.you || !S.you.isConnected) { const el = D.createElement('div'); el.id = 'jtYou'; el.setAttribute('role', 'status'); el.hidden = true; host.appendChild(el); S.you = el; }
        const el = S.you; el.textContent = text; el.setAttribute('aria-label', tx('you') + ': ' + text); el.hidden = false; vvTop(); clearTimeout(S.youT);
        S.youT = setTimeout(hideYou, Math.max(3400, readMs(text) + 1200));   /* it stays while she starts to answer */
        requestAnimationFrame(() => { if (S.youT) el.classList.add('on'); });   /* not if it was taken away in the same moment (the menu came) */
    }
    /* you say something to her: your line shows, she keeps one new word from it, answers in her bubble and does it in her water
       (jelly-things.js act). Where she cannot act (no world of things) she answers all the same */
    function sayTo(raw) {
        const u = understand(raw, lang()); closeForm(); if (!u.text) return false;
        const j = J(), form = j && j.state ? j.state().form : 0;
        if (u.word) LS.set(KEY, JSON.stringify(learn(parse(LS.get(KEY)), u.word, Date.now())));
        LS.set(SAID_KEY, String(Math.min(K.HINT, (+LS.get(SAID_KEY) || 0) + 1)));
        youSaid(u.text);
        const ans = answer(u.act, { skill: form, lang: lang(), word: u.word, name: myName(), recent: S.recent });
        let acted = false; try { acted = !!(W.LowiJellyThings && W.LowiJellyThings.act && W.LowiJellyThings.act(u.act || 'listen', { line: ans })); } catch (e) { }
        if (!acted) { try { j && j.cheer && j.cheer(); } catch (e) { } setTimeout(() => show({ text: ans, syl: syl(ans), ask: /\?\s*$/.test(ans) }, readMs(ans), true), 600); }
        S.heard = { text: u.text, act: u.act, word: u.word, ans, acted };
        S.run = 0; S.nextAt = performance.now() + 9000 + span(R.QUIET) * 1000;   /* her own chatter waits until she has answered and done it */
        return true;
    }
    /* one line now. ms: how long it stays (her reading time by default); plain: without the "Tap to teach a word" line */
    function speak(ms, plain, think) {
        const j = J(), form = j && j.state ? j.state().form : 0;
        const l = line({ skill: form, words: parse(LS.get(KEY)), lang: lang(), last: S.last, recent: S.recent });
        return show(l, ms || readMs(l.text), plain, think) ? l : null;
    }
    /* a line she is given: a scene with one of her things (jelly-things.js) says what she found. Same bubble, same voice, same
       rules (awake and free in her aquarium); her own chatter waits until it is still again */
    function tell(text, ms) {
        const t = String(text == null ? '' : text).trim(); if (!t || S.form || !free(true)) return false;
        const d = ms || readMs(t); if (!show({ text: t, syl: syl(t), ask: /\?\s*$/.test(t) }, d, true)) return false;
        S.run = 0; S.nextAt = performance.now() + d + span(R.QUIET) * 1000; return true;
    }
    /* 15 Dec 2026 (Emmanuel: "when a new person is entering the world, the bubble that tells them to click on the stream behind them
       should be the bubble coming from the companion. You made it an extra bubble, but it's the companion bubble talking. There's no
       point on having extra bubbles"): a pinned line. While one is pinned (play-first.js: "Tap the stream behind me to start the game")
       she says only that, in her own bubble and voice, about six seconds at a time with a short breath between; a tap on her bubble
       does what the line says (tap) instead of opening the field. pin('') ends it (the ride started, she left Home). */
    const PIN_ON = 6500, PIN_GAP = 2200;
    function pin(text, tap) {
        const t = String(text == null ? '' : text).trim();
        if (!t) { if (S.pin) { S.pin = null; if (S.tap) { S.tap = null; hide(true); } } return false; }
        const same = S.pin && S.pin.text === t; S.pin = { text: t, tap: typeof tap === 'function' ? tap : null }; if (!same) S.pinAt = 0;
        return true;
    }
    function pinTick(now) {
        if (!S.pin || S.form || now < (S.pinAt || 0)) return false;
        /* the invite matters more than her nap: at night she stays awake while it is pinned (she never talks asleep) */
        try { const j = J(); if (j && j.awake && j.state && j.state().mode === 'sleep') j.awake(40); } catch (e) { }
        if (!free(true)) return false;
        const t = S.pin.text; if (!show({ text: t, syl: syl(t), ask: false }, PIN_ON, true)) return false;
        S.tap = S.pin.tap; try { S.el.setAttribute('aria-label', tx('says') + ': ' + t); } catch (e) { }
        S.pinAt = now + PIN_ON + PIN_GAP; S.run = 0; S.nextAt = S.pinAt + span(R.QUIET) * 1000; return true;
    }
    /* it is still again from now: she starts after a few seconds, with a new run, lively */
    function quiet(now) { S.touchAt = now; S.run = 0; S.nextAt = now + span(R.QUIET) * 1000; }
    function tick() {
        const now = performance.now();
        if (S.youT && S.you && !S.you.hidden) { const j = J(), st = j && j.state && j.state(); if (!st || !st.on || D.querySelector('.r2-ov, #sheetwrap.on')) hideYou(); } /* left Home: your line goes */
        if (S.form) { const j = J(), st = j && j.state && j.state(), th = D.getElementById('tab-home'); if (!st || !st.on || H.classList.contains('lr-on') || S.form.isConnected === false || (th && !th.classList.contains('active'))) closeForm(); return; } /* left Home (a tab of the bar, or it was taken away): the field goes */
        if (H.classList.contains('jt-asking')) H.classList.remove('jt-asking');   /* never a Home bar left hidden */
        if (S.until) { if (now > S.until) hide(); else return; } /* her beat does not wait for a slow frame to take the bubble away */
        if (S.pin) { pinTick(now); return; }   /* a pinned line: nothing else, no chatter */
        if (S.down > 0 || !free(false)) { S.ready = false; return; }
        if (!S.ready) { S.ready = true; if (S.nextAt < now + R.QUIET[0] * 1000) quiet(now); return; } /* she is free again (the menu went, she ate, the ride is over) */
        if (now < S.nextAt) return;
        /* 11 Dec redesign: when the new Home sets W.LowiJellyIdle, her own chatter is REPLACED by its rotating food greeting
           (one bubble source at Home, never two voices). No teach hint, no thought run, a calm gap between lines. */
        if (typeof W.LowiJellyIdle === 'function') {
            let t = ''; try { t = String(W.LowiJellyIdle() || '').trim(); } catch (e) { t = ''; }
            const d = readMs(t || 'x'); if (t) show({ text: t, syl: syl(t), ask: /\?\s*$/.test(t) }, d, true);
            S.run = 0; S.nextAt = now + d + 22000 + Math.random() * 14000; return;
        }
        const first = S.run <= 0; if (first) S.run = runLen(null, still());
        const l = speak(0, !first, true); if (!l) return;   /* what she says by herself is a thought: its small bubbles rise */ /* only the first line of a run carries "Tap to teach a word" */
        S.count++; S.run--;
        S.nextAt = now + (S.until - now) + pause(S.run, (now - S.touchAt) / 1000, null, still());
    }
    setInterval(tick, 200);
    /* a touch on Home (feeding, petting, looking round, pulling) stops her chatter until it is still again; a touch beside the field closes it */
    D.addEventListener('pointerdown', e => {
        const t = e.target, on = t && t.closest;
        if (S.form && !(on && t.closest('#jtForm'))) closeForm();
        if (on && t.closest('#jtBubble, #jtForm')) return;
        S.down++; quiet(performance.now());
    }, true);
    for (const up of ['pointerup', 'pointercancel']) D.addEventListener(up, () => { if (S.down > 0) { S.down--; quiet(performance.now()); } }, true);
    D.addEventListener('visibilitychange', () => { S.down = 0; if (!D.hidden) quiet(performance.now()); }); /* back on the screen: lively again */
    /* 15 Dec 2026: Escape (a keyboard, or the phone's Back through back-swipe.js) while the field is open closes the field, one step,
       wherever the focus is (the keyboard may be down), and nothing else hears it: not the shared back list (back-stack.js), not a
       screen under it. First of all listeners (the window, capture) */
    function keyEsc(e) { if (!S.form || !e || (e.key !== 'Escape' && e.key !== 'Esc')) return; closeForm(); e.stopPropagation(); }
    W.addEventListener('keydown', keyEsc, true);
    /* a computer: T opens the field while she is free at Home (the bubble is the way in on a phone) */
    D.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || !(e.key === 't' || e.key === 'T') || S.form) return; const t = e.target; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return; if (!free(true)) return; e.preventDefault(); openForm(); });
    /* round 2: a touch on her (jelly-home.js): a short line back, now and then */
    let petAt = -1e9;
    function pet() {
        const now = performance.now(); if (now - petAt < PET_GAP || S.until || S.pin || S.form) return false;
        const j = J(); let form = 0; try { form = j.state().form; } catch (e) { }
        const text = petLine({ skill: skill(form), lang: lang(), recent: S.recent }); if (!tell(text)) return false;
        petAt = now; return true;
    }
    W.LowiJellyTalk = Object.assign({ say: () => !!speak(), tell, teach, pin, pet, sayTo, muse: () => !!speak(0, true, true), words: () => parse(LS.get(KEY)), open: openForm, state: () => ({ showing: !!S.until, form: !!S.form, count: S.count, last: S.last, run: S.run, next: Math.max(0, Math.round(S.nextAt - performance.now())), alone: Math.round((performance.now() - S.touchAt) / 1000), you: !!(S.you && !S.you.hidden && S.you.classList.contains('on')), heard: S.heard, think: !!(S.until && S.think), lift: Math.round(S.lift) }) }, core);
})();
