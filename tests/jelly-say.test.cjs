/* "Say something" (10 Dec 2026, Emmanuel: "conversation with her makes her do things in the world"): the one field at Home takes a
   whole line. She understands a small set of things in EN, DE and ES, answers in her bubble and does them in her water
   (jelly-things.js ACT). What she does not understand she mirrors, and she keeps one new word from every line. Nothing is sent. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const T = require('../jelly-talk.js'); const HOME = require('../jelly-home.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const act = (t, l) => T.understand(t, l).act;

test('your line is made safe to show: one line, no control or markup characters, at most 60 characters', () => {
    assert.strictEqual(T.tidy('  come   here \n now '), 'come here now');
    assert.ok(!/[<>&`]/.test(T.tidy('<img src=x onerror=alert(1)> & `x`')));
    assert.strictEqual(T.tidy('¿Quién eres?'), '¿Quién eres?', 'your punctuation and accents stay');
    assert.strictEqual(Array.from(T.tidy('x'.repeat(300))).length, T.SAY_LEN); assert.strictEqual(T.SAY_LEN, 60);
    assert.strictEqual(T.tidy(null), ''); assert.strictEqual(T.tidy('\u0000\u0007'), '');
    assert.strictEqual(T.norm('¿Cómo ESTÁS, Süße?'), 'como estas susse');
});
test('she understands the same things in English, German and Spanish', () => {
    const rows = [
        ['come', 'come here', 'Komm her!', 'ven aquí'], ['far', 'go far away', 'geh weit weg', 'vete lejos'], ['up', 'swim up', 'schwimm nach oben', 'sube'], ['down', 'dive down', 'tauch runter', 'baja'],
        ['left', 'to the left', 'nach links', 'a la izquierda'], ['right', 'go right', 'nach rechts', 'a la derecha'], ['dance', 'dance for me', 'Tanz für mich', 'baila'], ['sing', 'sing a song', 'sing ein Lied', 'canta una canción'],
        ['nap', 'good night', 'Gute Nacht', 'buenas noches'], ['wake', 'wake up', 'wach auf', 'despierta'], ['pearl', 'bring your pearl', 'Hol deine Perle', 'trae tu perla'], ['name', 'who are you?', 'Wer bist du?', '¿Quién eres?'],
        ['how', 'how are you', 'wie geht es dir', '¿cómo estás?'], ['what', 'what is that', 'was ist das', '¿qué es eso?'], ['eat', 'are you hungry', 'hast du Hunger', 'tienes hambre'], ['praise', 'well done', 'gut gemacht', 'muy bien'],
        ['love', 'I love you', 'ich hab dich lieb', 'te quiero'], ['hello', 'hello', 'Hallo', '¡Hola!'], ['bye', 'bye bye', 'tschüss', 'adiós'], ['stop', 'stop', 'halt', 'espera'], ['ride', "let's go", "Los geht's", 'vamos']
    ];
    for (const [id, en, de, es] of rows) { assert.strictEqual(act(en, 'en'), id, en); assert.strictEqual(act(de, 'de'), id, de); assert.strictEqual(act(es, 'es'), id, es); }
    assert.deepStrictEqual(rows.map(r => r[0]).sort(), T.ACT_IDS.slice().sort(), 'every thing she can do is in this table');
    /* 10 Dec 2026: her music shell is asked for like a song */
    for (const [en, de, es] of [['play your shell', 'spiel deine Muschel', 'toca tu concha'], ['play a tune', 'spiel eine Melodie', 'toca una melodía'], ['music!', 'Musik!', '¡música!']]) { assert.strictEqual(act(en, 'en'), 'sing', en); assert.strictEqual(act(de, 'de'), 'sing', de); assert.strictEqual(act(es, 'es'), 'sing', es); }
});
test('a line that says two things: the more important one wins; your language first, then the other two', () => {
    assert.strictEqual(act('good night', 'en'), 'nap', 'not praise for "good"');
    assert.strictEqual(act('good morning', 'en'), 'wake'); assert.strictEqual(act('good girl', 'en'), 'praise');
    assert.strictEqual(act('bring the pearl here', 'en'), 'pearl', 'not "come" for "here"');
    assert.strictEqual(act('stop dancing', 'en'), 'stop');
    assert.strictEqual(act('come', 'en'), 'come'); assert.strictEqual(act('come', 'es'), 'eat', 'the Spanish "come" is eating');
    assert.strictEqual(act('dance', 'de'), 'dance', 'English typed in the German app'); assert.strictEqual(act('tanzen', 'en'), 'dance'); assert.strictEqual(act('baila', 'de'), 'dance');
    assert.strictEqual(act('Tanzt du?', 'de'), 'dance', 'any ending of a word she knows'); assert.strictEqual(act('holst du sie', 'de'), 'pearl');
    assert.strictEqual(act('uphill', 'en'), '', 'only whole words'); assert.strictEqual(act('therapist', 'en'), ''); assert.strictEqual(act('I like bananas', 'en'), '');
    assert.strictEqual(act('', 'en'), ''); assert.strictEqual(act('???', 'en'), ''); assert.strictEqual(act('come here', 'xx'), 'come', 'an unknown language falls back');
});
test('she keeps one new word from your line: the longest one she does not know as a thing to do, cleaned', () => {
    assert.strictEqual(T.understand('do you like bananas', 'en').word, 'bananas');
    assert.strictEqual(T.understand('Magst du Süßkartoffeln?', 'de').word, 'Süßkartoffeln');
    assert.strictEqual(T.understand('come here', 'en').word, '', 'only things she knows: nothing new');
    assert.strictEqual(T.understand('good night', 'en').word, '', 'a word inside a phrase she knows is not new either');
    assert.strictEqual(T.understand('bring the pearl to grandma', 'en').word, 'grandma', 'she does it and learns the new word');
    assert.strictEqual(T.understand('<script>alert(1)</script>', 'en').word, 'script');
    assert.ok(!/[<>&"=()]/.test(T.understand('<b onclick="x()">kiwi</b>', 'en').word));
    assert.strictEqual(T.understand('a an to', 'en').word, '', 'too short'); assert.ok(Array.from(T.understand('x'.repeat(59), 'en').word).length <= T.LEN);
    const u = T.understand('  Hol   die Perle  ', 'de'); assert.deepStrictEqual(u, { text: 'Hol die Perle', act: 'pearl', word: '' });
});
test('grown she answers with a short sentence in EN, DE and ES; never one of her last lines while she has another', () => {
    for (const lang of ['en', 'de', 'es']) {
        for (const id of T.ACT_IDS) {
            const list = T.ANSWER[lang][id]; assert.ok(Array.isArray(list) && list.length >= 2, lang + ' ' + id);
            for (const t of list) { assert.ok(Array.from(t).length <= 24, 'short: ' + t); assert.ok(!/[<>&]/.test(t)); }
            const said = T.answer(id, { skill: 3, lang, name: 'Miso', rnd: rng(7) }); assert.ok(list.map(t => t.replace('{name}', 'Miso')).includes(said), said);
            assert.ok(!/\{/.test(said));
        }
        assert.ok(T.ANSWER[lang].me.length >= 2);
        assert.deepStrictEqual(Object.keys(T.ANSWER[lang]).sort(), Object.keys(T.ANSWER.en).sort());
    }
    /* 30 Dec 2026 (who the companion is: calm, firm, no exclamation marks). Before: 'I am Miso!' */
    assert.strictEqual(T.answer('name', { skill: 3, lang: 'en', name: 'Miso', rnd: () => 0 }), 'I am Miso.');
    assert.ok(T.ANSWER.de.me.includes(T.answer('name', { skill: 3, lang: 'de', name: '', rnd: rng(3) })), 'without a name she says it is her');
    const r = rng(5); let recent = [];
    for (let i = 0; i < 40; i++) { const t = T.answer('dance', { skill: 2, lang: 'en', rnd: r, recent }); assert.ok(recent.indexOf(t) < 0 || recent.length >= T.ANSWER.en.dance.length, t); recent.push(t); if (recent.length > 2) recent.shift(); }
    assert.ok(T.ANSWER.en.come.includes(T.answer('come', { skill: 2, lang: 'xx', rnd: rng(2) })), 'an unknown language answers in English');
});
test('small she answers in alien (she does it all the same), and says her name when asked', () => {
    for (const id of T.ACT_IDS) for (const sk of [0, 1]) {
        const t = T.answer(id, { skill: sk, lang: 'de', name: 'Miso', rnd: rng(9) });
        if (id === 'name') assert.match(t, /^\p{Lu}\p{L}+\.\.\. Miso!$/u, t); else assert.match(t, /^\p{Lu}\p{L}+[!?]$/u, id + ': ' + t);
    }
    assert.match(T.answer('left', { skill: 0, rnd: rng(2) }), /\?$/, 'a way she is not sure of ends as a question');
});
test('what she does not understand she mirrors: your word, broken while she is small, in a sentence once she can speak', () => {
    assert.strictEqual(T.answer('', { skill: 0, word: 'water', rnd: rng(1) }), 'wa... wat-er?');
    assert.strictEqual(T.answer('', { skill: 1, word: 'water', rnd: rng(1) }), 'Water! Water!');
    const two = T.answer('', { skill: 2, lang: 'de', word: 'Wasser', rnd: rng(1) }); assert.ok(/Wasser/.test(two) && !/\{w\}/.test(two), two);
    assert.match(T.answer('', { skill: 3, rnd: rng(1) }), /^\p{Lu}\p{L}+ \p{L}+\?$/u, 'no word caught: an alien question');
    assert.match(T.answer('nonsense-act', { skill: 3, word: 'kiwi', rnd: rng(1) }), /kiwi/i);
});
test('every example the field offers is something she really does, in its own language', () => {
    for (const lang of ['en', 'de', 'es']) {
        assert.ok(T.EXAMPLES[lang].length >= 6 && T.EXAMPLES[lang].length === T.EXAMPLES.en.length, lang);
        for (const x of T.EXAMPLES[lang]) assert.ok(act(x, lang), lang + ': ' + x);
        assert.strictEqual(T.example(lang, 0), T.EXAMPLES[lang][0]); assert.strictEqual(T.example(lang, T.EXAMPLES[lang].length), T.EXAMPLES[lang][0], 'a new one each time, then round again');
    }
    assert.strictEqual(T.example('xx', 1), T.EXAMPLES.en[1]);
});
test('every thing she understands has words in all three languages, and no word means two things in one language', () => {
    for (const [id, by] of T.ACTS) for (const lang of ['en', 'de', 'es']) assert.ok(by[lang] && by[lang].length >= 1, id + ' ' + lang);
    for (const lang of ['en', 'de', 'es']) { const seen = new Map(); for (const [id, by] of T.ACTS) for (const k of by[lang]) { const n = T.norm(k.replace(/\*$/, '')) + (/\*$/.test(k) ? '*' : ''); assert.ok(!seen.has(n) || seen.get(n) === id, lang + ': "' + k + '" is ' + seen.get(n) + ' and ' + id); seen.set(n, id); } }
    assert.ok(new Set(T.ACT_IDS).size === T.ACT_IDS.length && T.ACT_IDS.length >= 20);
});
test('no health talk, no guilt, no reward in her answers or the examples', () => {
    const all = ['en', 'de', 'es'].flatMap(l => Object.values(T.ANSWER[l]).flat().concat(T.EXAMPLES[l])).join(' ').toLowerCase();
    for (const w of ['xp', 'point', 'punkt', 'punto', 'calor', 'kalor', 'fasting', 'fasten', 'ayun', 'gluc', 'gluk', 'sugar', 'zucker', 'azúcar', 'weight', 'gewicht', 'peso', 'must', 'musst', 'debes', 'should', 'solltest', 'sad', 'traurig', 'triste', 'lonely', 'einsam', 'missed', 'vermiss', 'finally', 'endlich'])
        assert.ok(!new RegExp('(^|[^\\p{L}])' + w, 'u').test(all), w);
});
test('the field: its question is visible, it takes a whole line, and what you say is shown as text and never sent', () => {
    const src = read('jelly-talk.js'), code = src.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const l of ['en', 'de', 'es']) { for (const k of Object.keys(T.TX)) assert.ok(T.TX[k][l], k + ' ' + l); assert.ok(T.TX.ask[l].includes('{name}') && !T.TX.askPlain[l].includes('{')); }
    assert.strictEqual(T.TX.ask.en, 'Say something to {name}'); assert.strictEqual(T.TX.ok.de, 'Sagen'); assert.strictEqual(T.TX.askPlain.es, 'Di algo');
    assert.match(src, /maxlength="' \+ SAY_LEN \+ '"/);
    assert.match(src, /ex\.textContent = exText; ex\.setAttribute\('aria-label', tx\('ok'\) \+ ': ' \+ exText\); ex\.addEventListener\('click', \(\) => sayTo\(exText\)\)/, 'the example is a button: a tap on it says it');
    assert.match(src, /#jtForm \.jt-ex\{min-height:40px/); assert.strictEqual(T.TX.ex.de, 'Zum Beispiel:'); assert.match(src, /f\.addEventListener\('submit', e => \{ e\.preventDefault\(\); sayTo\(inp\.value\); \}\)/);
    assert.match(src, /el\.textContent = text; el\.setAttribute\('aria-label', tx\('you'\) \+ ': ' \+ text\)/, 'your line is text, with a spoken label');
    assert.match(src, /W\.LowiJellyThings\.act\(u\.act \|\| 'listen', \{ line: ans \}\)/, 'her world is asked to do it, with her answer');
    assert.match(src, /visualViewport/, 'the field stays above the phone keyboard');
    assert.match(src, /#jtScrim\{position:fixed;inset:0;z-index:40;background:transparent/); assert.match(src, /sc\.id = 'jtScrim'; sc\.setAttribute\('aria-hidden', 'true'\); host\.appendChild\(sc\); S\.scrim = sc;\s+host\.appendChild\(f\)/, 'the touch beside the field that closes it lands on a clear sheet, not on the water');
    assert.match(src, /function closeForm\(\) \{ if \(S\.scrim\) \{ S\.scrim\.remove\(\); S\.scrim = null; \}/);
    assert.match(src, /e\.key === 't' \|\| e\.key === 'T'/, 'a computer: T opens the field');
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|supabase|WebSocket|navigator\.share|award\(|\bxp\b/i.test(code), 'never uploaded, never rewarded');
    assert.deepStrictEqual([...new Set(code.match(/'lowi\.jelly\.[a-z]+'/g))].sort(), ["'lowi.jelly.said'", "'lowi.jelly.taught'", "'lowi.jelly.words'"]);
});
test('her aquarium: a nap is sleep by day until it is over or you touch the water; "let\'s go" is the long press on the water', () => {
    assert.deepStrictEqual(HOME.decide({ mode: 'rest', food: 0, nap: 12 }), { mode: 'sleep', left: 12 });
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 0, nap: 90 }).left, 30);
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 2, nap: 12 }).mode, 'sleep', 'plankton drifting by does not wake her');
    assert.strictEqual(HOME.decide({ mode: 'rest', food: 0, nap: 12, holo: true }).mode, 'sleep', 'no menu comes before her nap (30 Dec 2026)');
    assert.strictEqual(HOME.decide({ mode: 'sleep', food: 0, nap: 0 }).mode, 'wander', 'the nap is over: she swims on');
    const home = read('jelly-home.js');
    assert.match(home, /nap: s => \{ if \(!S\.on \|\| S\.pull\) return false; S\.nap = clamp\(\+s \|\| 20, 3, 120\);/, 'a nap has an end');
    assert.match(home, /if \(S\.on && S\.nap > 0 && water\(e\.target\)\) wake\(25\);/, 'a touch on the water wakes her');
    assert.match(home, /ride: \(\) => \{ if \(!S\.on \|\| S\.pull \|\| !S\.jelly\) return false; wake\(25\); S\.pull = \{ p: \[0, -0\.3, 0\], t: 0 \};/);
    assert.match(home, /awake: !\(night && !\(S\.woke > 0\)\) && !\(S\.nap > 0\)/, 'asleep in a nap, her things and her chatter rest too');
    assert.match(home, /S\.nextFood <= 0 && !night && !\(S\.nap > 0\)/);
});
