/* LOWiSPIKE jelly-talk (9 Dec 2026, Emmanuel: "Sometimes the companion will just randomly talk like the viral video. So there will be
   a speech bubble ... not in a human way or smart way ... in the lower level the talking is more like an alien trying to learn
   English or your native language ... as you talk to it, it learns from your words and mirrors your words ... you teach the AI about
   the world ... it's an alien, so it catches on quick"; and: "a 80-year-old grandma ... will still be able to use it".)

   At Home in her aquarium (jelly-home.js, menu hidden) she says a short line in a speech bubble now and then, with her small voice
   (jelly-voice.js):
   - small (Puffcell, levels 1-4) she speaks alien ("Mi lu? Bo!") and tries the words you taught her, broken ("wa... wa-ter?");
   - as she grows (her forms: levels 5, 10, 15) she says them clean, then in short sentences of your language (EN/DE/ES).
   - tap the bubble: one field opens, "Say something" (10 Dec 2026, Emmanuel: "conversation with her makes her do things in the
     world"; until then the field was "Teach a word"). Your line shows at the bottom of the picture, she answers in her bubble and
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
    const K = { SHOW_MS: 3500, HINT: 3, RECENT: 4, LATE_MS: 700 };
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
    /* how well she speaks: her form (0 Puffcell .. 5) -> 0 alien, 1 single words, 2 short sentences, 3 sentences */
    function skill(form) { return Math.max(0, Math.min(3, form | 0)); }
    /* a word she is still learning: "wa... wa-ter?" */
    function broken(word) {
        const c = Array.from(String(word)), low = c.join('').toLocaleLowerCase();
        if (c.length < 4) return low + '... ' + low + '?';
        const cut = Math.ceil(c.length / 2), lc = Array.from(low);
        return lc.slice(0, 2).join('') + '... ' + lc.slice(0, cut).join('') + '-' + lc.slice(cut).join('') + '?';
    }
    /* her own sentences once she can speak (fixed, EN/DE/ES); {w} = one of your words */
    const SAY = {
        en: { two: ['I like {w}!', '{w}... more {w}?', 'You and {w}.', '{w} is nice.', '{w}, {w}, {w}!', 'Mmm, {w}.'], three: ['You taught me {w}. Thank you!', 'I think about {w} a lot.', 'Is {w} your favourite?', 'Tell me more about {w}?', 'I know {w} now!', 'Do stars like {w} too?'], none: ['Teach me a word?', 'What is this place called?'], hi: ['Hello you!', 'I am here.'],
            idle: ['Blub blub.', 'The water is nice.', 'So many stars!', 'I see you!', 'La la la.', 'Hmm hmm hmm.', 'I like it here.', 'Look, bubbles!', 'Wheee!', 'What shall we do?', 'Tap the water for me?', 'Yum, crumbs.', 'Swim, swim, swim.', 'It glows!', 'Hello, home.', 'One more lap!'] },
        de: { two: ['Ich mag {w}!', '{w}... mehr {w}?', 'Du und {w}.', '{w} ist schön.', '{w}, {w}, {w}!', 'Mmm, {w}.'], three: ['Du hast mir {w} gezeigt. Danke!', 'Ich denke oft an {w}.', 'Ist {w} dein Liebling?', 'Erzählst du mir mehr von {w}?', 'Jetzt kenne ich {w}!', 'Mögen Sterne auch {w}?'], none: ['Bringst du mir ein Wort bei?', 'Wie heißt das hier?'], hi: ['Hallo du!', 'Ich bin da.'],
            idle: ['Blub blub.', 'Das Wasser ist schön.', 'So viele Sterne!', 'Ich sehe dich!', 'La la la.', 'Hm hm hm.', 'Hier gefällt es mir.', 'Schau, Blasen!', 'Hui!', 'Was machen wir?', 'Tippst du für mich aufs Wasser?', 'Mjam, Krümel.', 'Schwimm, schwimm, schwimm.', 'Es leuchtet!', 'Hallo, Zuhause.', 'Noch eine Runde!'] },
        es: { two: ['¡Me gusta {w}!', '{w}... ¿más {w}?', 'Tú y {w}.', '{w} es bonito.', '¡{w}, {w}, {w}!', 'Mmm, {w}.'], three: ['Me enseñaste {w}. ¡Gracias!', 'Pienso mucho en {w}.', '¿{w} es tu favorito?', '¿Me cuentas más de {w}?', '¡Ya conozco {w}!', '¿A las estrellas les gusta {w}?'], none: ['¿Me enseñas una palabra?', '¿Cómo se llama este lugar?'], hi: ['¡Hola, tú!', 'Estoy aquí.'],
            idle: ['Blub blub.', 'Qué bien el agua.', '¡Cuántas estrellas!', '¡Te veo!', 'La la la.', 'Mmm mmm mmm.', 'Me gusta estar aquí.', '¡Mira, burbujas!', '¡Yupi!', '¿Qué hacemos?', '¿Tocas el agua para mí?', 'Ñam, migas.', 'Nado, nado, nado.', '¡Brilla!', 'Hola, casa.', '¡Otra vuelta!'] }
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
        en: { hello: ['Hello you!', 'Hi! Hi!', 'You are here!'], come: ['Coming!', 'Here I am!', 'Close to you.'], far: ['Okay, far away!', 'So far!', 'Can you see me?'], up: ['Up, up, up!', 'So high!'], down: ['Down I go.', 'Diving!'], left: ['This way?', 'Left!'], right: ['This way?', 'Right!'],
            dance: ['Look, I dance!', 'Round and round!', 'Wheee!'], sing: ['La la laaa!', 'La li lu.', 'My song!'], nap: ['Good night.', 'So sleepy...', 'A little nap.'], wake: ['I am awake!', 'Good morning!'], love: ['I like you too!', 'You are my person.', 'Aww!'],
            name: ['I am {name}!', '{name}. That is me!'], me: ['It is me!', 'Me! Me!'], how: ['Happy!', 'I feel bubbly!', 'Good! And you?'], what: ['My pearl!', 'It is my pearl.', 'I found it!'], eat: ['Tap the water for me?', 'Crumbs, please!'], praise: ['Yay!', 'Thank you!', 'I did it!'],
            stop: ['Okay.', 'I wait.'], pearl: ['My pearl! Here!', 'I bring it!', 'Catch!'], ride: ['Let us go!', 'To the stream!', 'Wheee!'], bye: ['Bye bye!', 'See you!'] },
        de: { hello: ['Hallo du!', 'Hi! Hi!', 'Du bist da!'], come: ['Ich komme!', 'Da bin ich!', 'Ganz nah bei dir.'], far: ['Okay, weit weg!', 'So weit!', 'Siehst du mich?'], up: ['Hoch, hoch, hoch!', 'So hoch!'], down: ['Runter geht’s.', 'Ich tauche!'], left: ['Hier lang?', 'Links!'], right: ['Hier lang?', 'Rechts!'],
            dance: ['Schau, ich tanze!', 'Rundherum!', 'Hui!'], sing: ['La la laaa!', 'La li lu.', 'Mein Lied!'], nap: ['Gute Nacht.', 'So müde...', 'Ein Nickerchen.'], wake: ['Ich bin wach!', 'Guten Morgen!'], love: ['Ich mag dich auch!', 'Du bist mein Mensch.', 'Oooh!'],
            name: ['Ich bin {name}!', '{name}. Das bin ich!'], me: ['Ich bin ich!', 'Ich! Ich!'], how: ['Fröhlich!', 'Mir geht’s blubbrig!', 'Gut! Und dir?'], what: ['Meine Perle!', 'Das ist meine Perle.', 'Die hab ich gefunden!'], eat: ['Tippst du aufs Wasser?', 'Krümel, bitte!'], praise: ['Juhu!', 'Danke!', 'Geschafft!'],
            stop: ['Okay.', 'Ich warte.'], pearl: ['Meine Perle! Hier!', 'Ich bring sie!', 'Fang!'], ride: ['Los geht’s!', 'Zum Strom!', 'Hui!'], bye: ['Tschüss!', 'Bis bald!'] },
        es: { hello: ['¡Hola, tú!', '¡Hola! ¡Hola!', '¡Estás aquí!'], come: ['¡Ya voy!', '¡Aquí estoy!', 'Cerquita de ti.'], far: ['¡Vale, lejos!', '¡Qué lejos!', '¿Me ves?'], up: ['¡Arriba, arriba!', '¡Qué alto!'], down: ['Para abajo.', '¡Me zambullo!'], left: ['¿Por aquí?', '¡Izquierda!'], right: ['¿Por aquí?', '¡Derecha!'],
            dance: ['¡Mira, bailo!', '¡Vueltas y vueltas!', '¡Yupi!'], sing: ['¡La la laaa!', 'La li lu.', '¡Mi canción!'], nap: ['Buenas noches.', 'Qué sueño...', 'Una siestecita.'], wake: ['¡Ya desperté!', '¡Buenos días!'], love: ['¡Yo también te quiero!', 'Eres mi persona.', '¡Ay!'],
            name: ['¡Soy {name}!', '{name}. ¡Así me llamo!'], me: ['¡Soy yo!', '¡Yo! ¡Yo!'], how: ['¡Feliz!', '¡Burbujeante!', '¡Bien! ¿Y tú?'], what: ['¡Mi perla!', 'Es mi perla.', '¡La encontré!'], eat: ['¿Tocas el agua?', '¡Migas, por favor!'], praise: ['¡Yuju!', '¡Gracias!', '¡Lo logré!'],
            stop: ['Vale.', 'Espero.'], pearl: ['¡Mi perla! ¡Toma!', '¡Te la traigo!', '¡Atrapa!'], ride: ['¡Vamos!', '¡A la corriente!', '¡Yupi!'], bye: ['¡Adiós!', '¡Hasta pronto!'] }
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
        ok: { en: 'Say', de: 'Sagen', es: 'Decir' }, x: { en: 'Close', de: 'Schließen', es: 'Cerrar' },
        says: { en: 'Your companion says', de: 'Dein Begleiter sagt', es: 'Tu compañero dice' },
        you: { en: 'You said', de: 'Du hast gesagt', es: 'Dijiste' }
    };
    const core = { KEY, MAX, LEN, SAY_LEN, K, R, SYL, SAY, TX, ACTS, ACT_IDS, ANSWER, EXAMPLES, alien, clean, learn, parse, skill, broken, line, echo, readMs, calm, runLen, pause, tidy, norm, newWord, understand, answer, example };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- the bubble and the one field ---------- */
    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyTalk) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { try { return (W.LowiLang.get() || 'en').slice(0, 2); } catch (e) { return (H.lang || 'en').slice(0, 2); } };
    const tx = k => (TX[k] || {})[lang()] || TX[k].en;
    const HINT_KEY = 'lowi.jelly.taught', SAID_KEY = 'lowi.jelly.said';   /* taught: the old "Teach a word" count (kept, no longer shown); said: your first three lines to her (the "Tap to talk" line) */
    const myName = () => { try { const n = W.LowiBirthCompanion && W.LowiBirthCompanion.displayName && W.LowiBirthCompanion.displayName(); return clean(n || ''); } catch (e) { return ''; } };
    const S = { el: null, form: null, until: 0, nextAt: 0, count: 0, last: '', recent: [], raf: 0, ready: false, run: 0, touchAt: 0, down: 0, you: null, youT: 0, heard: null, opened: 0, vv: null, scrim: null };
    const still = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const J = () => W.LowiJellyHome;
    const voice = (l, form) => { try { W.LowiJellyVoice && LowiJellyVoice.play('talk', { n: l.syl, ask: l.ask, form }); } catch (e) { } };
    function css() {
        if (D.getElementById('jtCss')) return;
        const s = D.createElement('style'); s.id = 'jtCss';
        s.textContent = '#jtBubble{position:fixed;z-index:40;left:0;top:0;max-width:min(72vw,300px);padding:10px 14px;border-radius:20px;border:1px solid rgba(214,232,255,.34);' +
            'background:radial-gradient(130% 95% at 20% -8%,rgba(255,255,255,.22),rgba(255,255,255,0) 50%),rgba(24,40,72,.62);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);' +
            'color:#fff;font:600 16px/1.3 -apple-system,system-ui,sans-serif;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 10px 26px -12px rgba(0,10,30,.6);' +
            'opacity:0;transform:translate(-50%,-100%) scale(.9);transform-origin:50% 100%;transition:opacity .25s ease,transform .25s cubic-bezier(.2,.9,.3,1.2);pointer-events:none;cursor:pointer;-webkit-tap-highlight-color:transparent;min-height:44px}' +
            '#jtBubble.on{opacity:1;transform:translate(-50%,-100%) scale(1);pointer-events:auto}#jtBubble.jt-late{pointer-events:auto}' +
            '#jtBubble::after{content:"";position:absolute;left:50%;bottom:-7px;width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);background:rgba(24,40,72,.62);border-right:1px solid rgba(214,232,255,.34);border-bottom:1px solid rgba(214,232,255,.34)}' +
            '#jtBubble.jt-below{transform-origin:50% 0}#jtBubble.jt-below::after{bottom:auto;top:-7px;transform:rotate(225deg)}' +
            '#jtBubble small{display:block;margin-top:3px;font:500 12px/1.2 -apple-system,system-ui,sans-serif;color:rgba(235,240,250,.78)}' +
            '#jtBubble:focus-visible{outline:2px solid #8fe7ff;outline-offset:2px}' +
            '#jtScrim{position:fixed;inset:0;z-index:40;background:transparent;touch-action:none}' +
            '#jtForm{position:fixed;z-index:41;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);transform:translateX(-50%);width:min(92vw,380px);box-sizing:border-box;padding:12px;border-radius:24px;border:1px solid rgba(214,232,255,.34);' +
            'background:rgba(20,34,62,.82);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);color:#fff;box-shadow:0 16px 36px -14px rgba(0,10,30,.7)}' +
            '#jtForm label{display:block;font:700 15px/1.2 -apple-system,system-ui,sans-serif;margin:0 44px 8px 4px}' +
            '#jtForm .jt-exrow{display:flex;align-items:center;gap:8px;margin:0 4px 8px;font:500 13px/1.2 -apple-system,system-ui,sans-serif;color:rgba(235,240,250,.8)}' +
            '#jtForm .jt-film{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:8px;border-radius:999px;border:1px solid rgba(214,232,255,.4);background:rgba(190,214,255,.16);color:#fff;font:600 15px/1 -apple-system,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}' +
            '#jtForm .jt-ex{min-height:40px;max-width:100%;padding:0 14px;border-radius:999px;border:1px solid rgba(214,232,255,.4);background:rgba(190,214,255,.16);color:#fff;font:600 15px/1.15 -apple-system,system-ui,sans-serif;text-align:left}' +
            '#jtForm .jt-row{display:flex;gap:8px}#jtForm input{flex:1;min-width:0;height:46px;border-radius:14px;border:1px solid rgba(214,232,255,.34);background:rgba(190,214,255,.14);color:#fff;font:500 17px/1 -apple-system,system-ui,sans-serif;padding:0 12px}' +
            '#jtForm input::placeholder{color:rgba(235,240,250,.55)}' +
            '#jtForm .jt-ok{height:46px;padding:0 16px;border:0;border-radius:14px;background:linear-gradient(180deg,#fff,#c9e6ff);color:#06243a;font:700 16px/1 -apple-system,system-ui,sans-serif}' +
            '#jtForm .jt-x{position:absolute;right:6px;top:4px;width:40px;height:40px;border:0;background:none;color:#fff;opacity:1!important;font:400 22px/1 -apple-system,system-ui,sans-serif}' +
            '#jtYou{position:fixed;z-index:40;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);max-width:min(78vw,320px);box-sizing:border-box;padding:10px 14px;border-radius:20px 20px 6px 20px;background:linear-gradient(180deg,#fff,#d3eaff);color:#06243a;' +
            'font:600 16px/1.3 -apple-system,system-ui,sans-serif;text-align:left;overflow-wrap:anywhere;box-shadow:0 10px 26px -12px rgba(0,10,30,.7);opacity:0;transform:translateY(10px) scale(.94);transform-origin:100% 100%;transition:opacity .22s ease,transform .25s cubic-bezier(.2,.9,.3,1.2);pointer-events:none}' +
            '#jtYou.on{opacity:1;transform:none}' +
            '@media (prefers-reduced-motion:reduce){#jtBubble{transition:opacity .2s ease}#jtYou{transition:opacity .2s ease;transform:none}}';
        D.head.appendChild(s);
    }
    function bubble() {
        if (S.el && S.el.isConnected) return S.el;
        const host = D.body; if (!host) return null; css(); /* on the body: Home's own layout code re-wraps and hides what is put inside #tab-home */
        const b = D.createElement('button'); b.type = 'button'; b.id = 'jtBubble'; b.hidden = true;
        b.addEventListener('pointerdown', () => { if (S.until) S.until = Math.max(S.until, performance.now() + 4000); }); /* a finger on it: it stays for the tap */
        b.addEventListener('click', e => { e.stopPropagation(); openForm(); });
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
    function follow() {
        S.raf = 0; if (!S.el || !S.until) return;
        const j = J(), p = j && j.px && j.px();
        if (!p || !free(true)) { hide(true); return; } if (performance.now() > S.until) { hide(); return; }
        const w = S.el.offsetWidth / 2 + 8, hgt = S.el.offsetHeight, up = p.y - p.h / 2 - 14, below = up - hgt < 12; /* no room above her: the bubble goes under her, never on her */
        S.el.classList.toggle('jt-below', below);
        S.el.style.left = Math.max(w, Math.min(innerWidth - w, p.x)) + 'px'; S.el.style.top = (below ? Math.min(innerHeight - 12, p.y + p.h / 2 + 14 + hgt) : up) + 'px';
        S.raf = requestAnimationFrame(follow);
    }
    function show(l, ms, plain) {
        const b = bubble(), j = J(); if (!b || !l || !l.text) return false;
        b.textContent = l.text; b.setAttribute('aria-label', tx('says') + ': ' + l.text + '. ' + tx('tap'));
        const hint = !plain && (+LS.get(SAID_KEY) || 0) < K.HINT;
        if (hint) { const s = D.createElement('small'); s.textContent = tx('tap'); b.appendChild(s); }
        b.hidden = false; b.classList.remove('jt-late'); S.until = performance.now() + (ms || K.SHOW_MS) + (hint ? 900 : 0); S.last = l.text;
        S.recent.push(l.text); while (S.recent.length > K.RECENT) S.recent.shift();
        requestAnimationFrame(() => { b.classList.add('on'); if (!S.raf) follow(); });
        voice(l, j && j.state ? j.state().form : 0); return true;
    }
    /* she may speak: Home's aquarium is showing, she is awake and free, nothing else is up */
    function free(showing) {
        const j = J(); if (!j || !j.state || D.hidden) return false;
        const st = j.state(); if (!st.on || st.holo || st.out || H.classList.contains('lr-on') || H.classList.contains('lr-wait')) return false;
        if (!showing && (st.mode !== 'rest' && st.mode !== 'wander')) return false;
        if (st.mode === 'sleep' || st.mode === 'pull') return false;
        try { if (W.LowiTutorial && LowiTutorial.isOn && LowiTutorial.isOn()) return false; } catch (e) { }
        if (D.querySelector('.r2-ov, #sheetwrap.on, #lwRide:not([hidden])')) return false;
        return true;
    }
    function closeForm() { if (S.scrim) { S.scrim.remove(); S.scrim = null; } if (S.form) { S.form.remove(); S.form = null; } if (S.vv) { try { W.visualViewport.removeEventListener('resize', S.vv); W.visualViewport.removeEventListener('scroll', S.vv); } catch (e) { } S.vv = null; } }
    function openForm() {
        if (S.form) return; const host = D.body; if (!host) return; css(); hide(true);
        const f = D.createElement('form'); f.id = 'jtForm'; f.setAttribute('autocomplete', 'off');
        f.innerHTML = '<label for="jtWord"></label><button type="button" class="jt-x" aria-label=""></button><div class="jt-exrow"><span></span><button type="button" class="jt-ex"></button></div><div class="jt-row"><input id="jtWord" type="text" maxlength="' + SAY_LEN + '" enterkeyhint="send" autocapitalize="sentences" autocomplete="off"><button type="submit" class="jt-ok"></button></div>';
        const nm = myName(); f.querySelector('label').textContent = nm ? tx('ask').replace('{name}', nm) : tx('askPlain'); f.querySelector('.jt-ok').textContent = tx('ok');
        const x = f.querySelector('.jt-x'); x.textContent = '×'; x.setAttribute('aria-label', tx('x')); x.addEventListener('click', closeForm);
        const inp = f.querySelector('input'); inp.placeholder = tx('ph');
        /* one thing she understands, a new one each time: a tap on it says it, so nobody has to guess what to type */
        const exText = example(lang(), S.opened++), ex = f.querySelector('.jt-ex'); f.querySelector('.jt-exrow span').textContent = tx('ex'); ex.textContent = exText; ex.setAttribute('aria-label', tx('ok') + ': ' + exText); ex.addEventListener('click', () => sayTo(exText));
        /* film her (jelly-film.js): only where the browser can record */
        const film = W.LowiJellyFilm; let canFilm = false; try { canFilm = !!(film && film.can()); } catch (e) { }
        if (canFilm) { const fb = D.createElement('button'); fb.type = 'button'; fb.className = 'jt-film'; fb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2.5" y="6.5" width="13" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 10.5l6-3v9l-6-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span></span>'; fb.lastChild.textContent = film.label(); fb.addEventListener('click', () => { closeForm(); film.start(); }); f.appendChild(fb); }
        f.addEventListener('submit', e => { e.preventDefault(); sayTo(inp.value); });
        f.addEventListener('keydown', e => { if (e.key === 'Escape') closeForm(); e.stopPropagation(); });
        for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) f.addEventListener(t, e => e.stopPropagation());
        /* a clear sheet under the field: the touch beside it that closes it lands here, not on the water (no crumb, no flight to the sky) */
        const sc = D.createElement('div'); sc.id = 'jtScrim'; sc.setAttribute('aria-hidden', 'true'); host.appendChild(sc); S.scrim = sc;
        host.appendChild(f); S.form = f;
        /* the phone's keyboard: the field stays just above it (a fixed box would sit behind it) */
        const vv = W.visualViewport; if (vv && vv.addEventListener) { S.vv = () => { if (S.form) S.form.style.bottom = Math.max(24, Math.round(innerHeight - vv.height - vv.offsetTop + 12)) + 'px'; }; vv.addEventListener('resize', S.vv); vv.addEventListener('scroll', S.vv); }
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
    /* your line, at the bottom of the picture like your side of a chat, so a recording shows both of you */
    function hideYou() { clearTimeout(S.youT); S.youT = 0; const el = S.you; if (!el) return; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 300); }
    function youSaid(text) {
        const host = D.body; if (!host) return; css();
        if (!S.you || !S.you.isConnected) { const el = D.createElement('div'); el.id = 'jtYou'; el.setAttribute('role', 'status'); el.hidden = true; host.appendChild(el); S.you = el; }
        const el = S.you; el.textContent = text; el.setAttribute('aria-label', tx('you') + ': ' + text); el.hidden = false; clearTimeout(S.youT);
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
    function speak(ms, plain) {
        const j = J(), form = j && j.state ? j.state().form : 0;
        const l = line({ skill: form, words: parse(LS.get(KEY)), lang: lang(), last: S.last, recent: S.recent });
        return show(l, ms || readMs(l.text), plain) ? l : null;
    }
    /* a line she is given: a scene with one of her things (jelly-things.js) says what she found. Same bubble, same voice, same
       rules (awake and free in her aquarium); her own chatter waits until it is still again */
    function tell(text, ms) {
        const t = String(text == null ? '' : text).trim(); if (!t || S.form || !free(true)) return false;
        const d = ms || readMs(t); if (!show({ text: t, syl: syl(t), ask: /\?\s*$/.test(t) }, d, true)) return false;
        S.run = 0; S.nextAt = performance.now() + d + span(R.QUIET) * 1000; return true;
    }
    /* it is still again from now: she starts after a few seconds, with a new run, lively */
    function quiet(now) { S.touchAt = now; S.run = 0; S.nextAt = now + span(R.QUIET) * 1000; }
    function tick() {
        const now = performance.now();
        if (S.youT && S.you && !S.you.hidden) { const j = J(), st = j && j.state && j.state(); if (!st || !st.on || st.holo || D.querySelector('.r2-ov, #sheetwrap.on')) hideYou(); } /* left Home or the menu came: your line goes */
        if (S.form) { const j = J(), st = j && j.state && j.state(); if (!st || !st.on || H.classList.contains('lr-on')) closeForm(); return; } /* left Home: the field goes */
        if (S.until) { if (now > S.until) hide(); else return; } /* her beat does not wait for a slow frame to take the bubble away */
        if (S.down > 0 || !free(false)) { S.ready = false; return; }
        if (!S.ready) { S.ready = true; if (S.nextAt < now + R.QUIET[0] * 1000) quiet(now); return; } /* she is free again (the menu went, she ate, the ride is over) */
        if (now < S.nextAt) return;
        const first = S.run <= 0; if (first) S.run = runLen(null, still());
        const l = speak(0, !first); if (!l) return; /* only the first line of a run carries "Tap to teach a word" */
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
    W.addEventListener('lowi:aq-holo', e => { if (e.detail && e.detail.on) { hide(true); closeForm(); hideYou(); } });
    /* a computer: T opens the field while she is free at Home (the bubble is the way in on a phone) */
    D.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || !(e.key === 't' || e.key === 'T') || S.form) return; const t = e.target; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return; if (!free(true)) return; e.preventDefault(); openForm(); });
    W.LowiJellyTalk = Object.assign({ say: () => !!speak(), tell, teach, sayTo, words: () => parse(LS.get(KEY)), open: openForm, state: () => ({ showing: !!S.until, form: !!S.form, count: S.count, last: S.last, run: S.run, next: Math.max(0, Math.round(S.nextAt - performance.now())), alone: Math.round((performance.now() - S.touchAt) / 1000), you: !!(S.you && !S.you.hidden && S.you.classList.contains('on')), heard: S.heard }) }, core);
})();
