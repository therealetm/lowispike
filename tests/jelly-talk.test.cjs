/* jelly-talk.js (9 Dec 2026): she says a short line now and then, alien at first, and learns the words you teach her. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const T = require('../jelly-talk.js'); const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
test('what you type is made safe: letters, digits, spaces, apostrophe and hyphen, at most 24 characters, at least 2 letters', () => {
    assert.strictEqual(T.clean('  Water '), 'Water');
    assert.strictEqual(T.clean('<img src=x onerror=alert(1)>'), 'img src x onerror alert');
    assert.ok(!/[<>&"=()]/.test(T.clean('<b>"hi" & (you)=</b>')));
    assert.strictEqual(T.clean("mom's tea"), "mom's tea");
    assert.strictEqual(T.clean('Süßkartoffel-Pommes mit extra viel Salz'), 'Süßkartoffel-Pommes mit');
    assert.strictEqual(T.clean('a'), ''); assert.strictEqual(T.clean('!!!'), ''); assert.strictEqual(T.clean(null), '');
    assert.ok(Array.from(T.clean('x'.repeat(200))).length <= T.LEN);
});
test('she keeps at most 40 words; a word taught again counts up instead of doubling', () => {
    let l = []; l = T.learn(l, 'water', 1); l = T.learn(l, 'WATER', 2);
    assert.strictEqual(l.length, 1); assert.strictEqual(l[0].n, 2);
    for (let i = 0; i < 60; i++) l = T.learn(l, 'word' + i, 10 + i);
    assert.strictEqual(l.length, T.MAX); assert.ok(l.some(x => x.w === 'water'), 'the word taught twice stays');
    assert.deepStrictEqual(T.parse('not json'), []); assert.deepStrictEqual(T.parse('[{"w":"<x>"},{"w":"ok word","n":2}]').map(x => x.w), ['x'].filter(w => T.clean(w)).concat(['ok word']));
});
test('small she speaks alien and breaks your words; grown she says them in short sentences of your language', () => {
    const words = [{ w: 'water' }];
    for (let i = 0; i < 40; i++) {
        const a = T.line({ skill: 0, words, rnd: rng(i + 1) }).text;
        assert.ok(a === 'Wa... wat-er?' || /^[A-Z][a-z]+ [a-z]+[?!]$/.test(a), a);
        const c = T.line({ skill: 3, words, lang: 'de', rnd: rng(i + 1) }).text;
        assert.ok(/water/i.test(c) && !/\{w\}/.test(c), c);
    }
    assert.strictEqual(T.broken('water'), 'wa... wat-er?'); assert.strictEqual(T.broken('tea'), 'tea... tea?');
    assert.strictEqual(T.skill(0), 0); assert.strictEqual(T.skill(5), 3);
    assert.deepStrictEqual(T.echo('Water', 0).text, 'wa... wat-er?'); assert.strictEqual(T.echo('water', 2).text, 'Water! Water!'); assert.strictEqual(T.echo('!', 2), null);
});
test('with no words yet she speaks alien, or (grown) asks for a word; never the same line twice in a row', () => {
    assert.match(T.line({ skill: 0, words: [], rnd: rng(4) }).text, /^[A-Z][a-z]+ [a-z]+[?!]$/);
    for (const l of ['en', 'de', 'es']) { const t = T.line({ skill: 2, words: [], lang: l, rnd: rng(2) }).text; assert.ok(T.SAY[l].none.includes(t) || T.SAY[l].hi.includes(t), t); }
    let last = ''; const r = rng(11);
    for (let i = 0; i < 30; i++) { const t = T.line({ skill: 2, words: [], lang: 'en', rnd: r, last }).text; assert.notStrictEqual(t, last); last = t; }
});
test('her alien words never read as real words of guilt or alarm, and every text exists in EN, DE and ES', () => {
    for (const s of T.SYL) assert.ok(!['no', 'bad', 'die', 'fat'].includes(s), s);
    for (const k of Object.keys(T.TX)) for (const l of ['en', 'de', 'es']) assert.ok(T.TX[k][l], k + ' ' + l);
    for (const l of ['en', 'de', 'es']) for (const k of ['two', 'three', 'none', 'hi']) assert.ok(T.SAY[l][k].length >= 2, l + ' ' + k);
    const all = JSON.stringify(T.SAY).toLowerCase();
    for (const bad of ['sugar', 'glucose', 'zucker', 'azúcar', 'weight', 'gewicht', 'diet', 'should', 'must', 'calor']) assert.ok(!all.includes(bad), bad);
});
test('rules: only while she is free at Home, never at night, in the menu, the ride or the tour; a few times a visit; words stay on the phone', () => {
    const src = read('jelly-talk.js');
    assert.ok(T.K.CAP <= 8 && T.K.NEXT[0] >= 60 && T.K.FIRST[0] >= 20);
    for (const k of ['st.holo', "'sleep'", "'pull'", 'lr-on', 'LowiTutorial', 'D.hidden', '.r2-ov']) assert.ok(src.includes(k), k);
    assert.ok(!/fetch\(|XMLHttpRequest|supabase|award\(|\bxp\b/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'never uploaded, never rewarded');
    assert.match(src, /textContent = l\.text/, 'shown as text, never as markup');
    assert.ok(read('sw.js').includes('"jelly-talk.js"'));
    assert.ok(read('jelly-home.js').includes('px: () =>') && read('jelly-home.js').includes('cheer: () =>'));
});
