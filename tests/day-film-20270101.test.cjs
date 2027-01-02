/* 1 Jan 2027: "What I eat in a day", one film of a day two ways (DECISIONS.md). eat-core.js film() picks one real day, connect-core.js
   dayJobOf() makes the job of it, studio/day-film.js is the page, eat-kitchen.js shows where it stands. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(R, f), 'utf8'), E = require('../eat-core.js'), C = require('../studio/connect-core.js');
const P = (n, kcal, carbs, eur, min) => ({ n, kcal, carbs, eur, min });
const DAY = [{ slot: 'b', u: P('Croissant', 420, 48, 1.9, 5), f: P('Cottage cheese rolls', 320, 6, 1.4, 5) }, { slot: 'l', u: P('Doener', 950, 88, 7.5, 8), f: P('Doener box', 640, 14, 7.9, 8) }, { slot: 'd', u: P('Burger', 1100, 105, 9.5, 10), f: P('Burger bowl', 620, 12, 4.1, 20) }];
const MEALS = [['Filled rolls and a cola', 'rollsmeal', 'b', 820, 120, 4.9, 6], ['Snacks from the bakery', 'snackbag', 's', 760, 95, 4.6, 5], ['Doener with bread', 'doener', 'l', 950, 88, 7.5, 8], ['Instant noodles', 'ramen', 's', 520, 70, 1.2, 7], ['Fried rice with chicken', 'friedrice', 'd', 1015, 135, 6.5, 20], ['Iced tea', 'juice', 'x', 180, 44, 1.9, 1], ['Fruit yoghurt with cereal', 'fruityog', 's', 440, 82, 2.6, 4]];
const prof = (l, more) => E.merge(null, Object.assign({ meals: l.map(x => ({ name: x[0], k: x[1], slot: x[2], week: x[7] || 7, kcal: x[3], carbs: x[4], eur: x[5], min: x[6] })) }, more), 1), adult = { age: 35 };

test('the worked example comes out to the gram: both totals, and they are the sums of the meals in the film', () => {
    const f = E.film(prof(MEALS), { way: 'strict', who: adult }); assert.equal(f.day.length, 7);
    assert.deepEqual([f.usual.kcal, f.usual.carbs, f.usual.eur], [4685, 634, 29.2]); assert.deepEqual([f.friendly.kcal, f.friendly.carbs, f.friendly.eur], [2310, 66, 15.5]);
    const j = C.dayJobOf({ day: f.day, key: f.key }, {}); assert.deepEqual(j.usual, f.usual); assert.deepEqual(j.friendly, f.friendly);
});
test('one real day: the meal that comes most often at each time, no halves, seven at most', () => {
    const f = E.film(prof([...MEALS.slice(0, 1), ['Doener with bread', 'doener', 'l', 950, 88, 7.5, 8, 5], ['Pizza', 'pizza', 'l', 900, 100, 9, 5, 2], ['Burger', 'burger', 'd', 1100, 105, 9.5, 10, 4], ['Cola', 'cola', 'x', 140, 35, 1.2, 1, 14]]), { way: 'strict', who: adult });
    assert.deepEqual(f.day.map(d => d.u.n), ['Filled rolls and a cola', 'Doener with bread', 'Burger', 'Cola', 'Cola']);
    const many = E.film(prof(MEALS.concat([['Cola', 'cola', 'x', 140, 35, 1.2, 1, 60]])), { way: 'strict', who: adult }); assert.ok(many.day.length <= 7);
    assert.ok(new Set(many.day.map(d => d.u.n)).has('Fruit yoghurt with cereal') || many.day.length === 7);
});
test('never for somebody who is growing or pregnant, never without an age, never for too little food', () => {
    const p = prof(MEALS); assert.equal(E.film(p, { who: { age: 15 } }).why, 'young'); assert.equal(E.film(p, { who: {} }).why, 'age'); assert.ok(E.film(prof(MEALS, { care: ['pregnant'] }), { who: adult }).why);
    assert.equal(E.film(prof([MEALS[0], MEALS[5]]), { way: 'strict', who: adult }).why, 'little'); assert.equal(E.film(prof([MEALS[2]]), { way: 'strict', who: adult }).why, 'few');
});
test('another day has another key, the same day the same', () => {
    const a = E.film(prof(MEALS), { way: 'strict', who: adult }).key; assert.equal(E.film(prof(MEALS), { way: 'strict', who: adult }).key, a); assert.match(a, /^d[a-z0-9]+$/);
    const m = MEALS.map(x => x.slice()); m[0][3] = 700; assert.notEqual(E.film(prof(m), { way: 'strict', who: adult }).key, a);
});
test('the server takes only meals with numbers, cleans the names and adds up by itself', () => {
    const rows = C.dayRows([{ slot: 'zz', u: P('<b>Bread</b>\n{x}', 99999, 50, 2, 1), f: P('Egg', 90, 1, .3, 5) }, { slot: 'b', u: P('', 1, 1, 1, 1), f: P('x', 1, 1, 1, 1) }, { slot: 'b', u: P('A', -5, 1, 1, 1), f: P('B', 1, 1, 1, 1) }, null, 'x']);
    assert.equal(rows.length, 1); assert.equal(rows[0].slot, 'x'); assert.equal(rows[0].u.kcal, 6000); assert.doesNotMatch(rows[0].u.n, /[<>{}\n]/);
    assert.equal(C.dayJobOf({ day: DAY.slice(0, 1) }, {}), null); assert.equal(C.dayJobOf({ day: 'x' }, {}), null); assert.equal(C.dayRows(Array(30).fill(DAY[0])).length, 7);
    const j = C.dayJobOf({ day: DAY, usual: { kcal: 1 }, friendly: { kcal: 1 } }, {}); assert.equal(j.usual.kcal, 2470); assert.equal(j.friendly.carbs, 32);
});
test('the second half is the first half again with another plate, in every language, and nobody speaks', () => {
    for (const lang of ['en', 'de', 'es']) {
        const j = C.dayJobOf({ day: DAY }, { lang }); assert.ok(C.isDay(j) && C.isMute(j)); assert.equal(j.shots.length, 6); /* 2 Jan 2027: the words and sums go to our own program as one file (before: payload.lines, laid on by the assistant) */ assert.equal(j.film.meals.length, 3); assert.ok(!('lines' in j));
        assert.match(j.shots[3].picture, /^The very picture still-1\.png again, only the food is another one: Cottage cheese rolls/); assert.equal(C.daySec(3), Math.round(9.5 + 6 * 3));
        assert.equal(j.film.sum.u.kcal, 2470); assert.equal(j.film.sum.f.carbs, 32); assert.ok(j.film.words.est); assert.deepEqual(j.film.sep, lang === 'en' ? [',', '.'] : ['.', ',']); assert.doesNotMatch(JSON.stringify(j.film), /undefined|null|NaN/);
        assert.match(j.rules.join(' '), /never scolds/); assert.match(j.rules.join(' '), /no health sentence/); assert.match(j.rules.join(' '), /looks the same in both/);
    }
});
test('stored are the facts only, and the whole job comes back from them', () => {
    const j = C.dayJobOf({ day: DAY, key: 'dabc', loop: 15, me: false }, { lang: 'de' }), l = C.leanOf(j), f = C.fullOf(l, null);
    for (const k of ['rules', 'shots', 'film', 'check', 'encode', 'usual']) assert.ok(!(k in l), k); assert.ok(JSON.stringify(l).length < 2000); assert.deepEqual(f, j);
});
test('a preview needs every picture, every check and the word of our program; every meal moves, on the free plan too', () => {
    const j = C.dayJobOf({ day: DAY, loop: 15 }, {}), keys = C.checksOf(j, null).map(c => c.key), w = C.dayWord(j, 'preview'), st = n => Array.from({ length: n }, (_, i) => 'still-' + (i + 1) + '.png');
    /* 1 Jan 2027, night: one home, never the car */ assert.deepEqual(keys, ['person', 'home', 'pairs', 'food', 'text', 'row', 'real']); assert.ok(C.gateOf(j, null, st(5), keys, 'preview', {})); assert.ok(C.gateOf(j, null, st(6), keys.slice(1), 'preview', {})); assert.ok(C.gateOf(j, null, st(6), keys, 'preview', {}).cut); assert.equal(C.gateOf(j, null, st(6), keys.concat(w), 'preview', {}), null);
    const n = C.needOf({ payload: j, reports: {} }); /* 2 Jan 2027: before, 15 seconds moved and the rest stayed pictures ("that's not even the video. That's just pictures") */ assert.equal(n.all, 28); assert.equal(n.need, 18); assert.equal(n.loop, 0); assert.ok(C.needOf({ payload: C.dayJobOf({ day: Array(7).fill(DAY[0]) }, {}) }).need <= C.PLAN.week, 'the longest day fits the week of the free plan');
});
test('the newest film is the one that counts, its cut before the plain file, and a deleted one is none', () => {
    const p = C.leanOf(C.dayJobOf({ day: DAY, key: 'dk' }, {})), f = (of) => ({ kind: 'video', of, path: 'u/' + of + '.mp4' });
    assert.equal(C.dayFilmOf([{ id: '1', state: 'queued', payload: { workflow: 'viral-words-over-food' } }]), null);
    const l = [{ id: 'a', state: 'official_ready', created_at: '2027-01-01T10:00:00Z', payload: p, files: [f('preview'), f('official'), f('edited')] }, { id: 'b', state: 'deleted', created_at: '2027-01-02T10:00:00Z', payload: p, files: [] }];
    assert.deepEqual(C.dayFilmOf(l), { id: 'a', state: 'official_ready', key: 'dk', path: 'u/edited.mp4', done: true, pics: true }); /* 2 Jan 2027: pics = taken before every meal had to move */ l[0].reports = { official: { cut: 1 } }; assert.ok(!('pics' in C.dayFilmOf(l)));
    l.push({ id: 'c', state: 'working', created_at: '2027-01-03T10:00:00Z', payload: p, files: [] }); assert.deepEqual(C.dayFilmOf(l), { id: 'c', state: 'working', key: 'dk', path: '', done: false });
});
test('the pages: made only after a tap, says what goes along, plays in place without autoplay, three languages', () => {
    const k = read('eat-kitchen.js'), d = read('studio/day-film.js'), fr = read('studio-frame.js'), sv = read('supabase/functions/studio-mcp/index.ts');
    assert.match(k, /<video controls playsinline preload="metadata"/); assert.doesNotMatch(k.slice(k.indexOf('function filmHTML')), /<video[^>]*autoplay/); assert.match(k, /f\.key !== v\.key/); assert.match(k, /F\.day\(\{ day: f\.day, key: f\.key, life: f\.life, body: bodyNow\(\) \}/);
    /* 2 Jan 2027: the last of five pages */ assert.match(d, /nextBtn\('end', !ST\.busy, 'go'\)/); assert.match(d, /t\('priv'\)/); /* 1 Jan 2027, night: its own three pictures, no voice question (before: StudioMe.ready({voice: false})) */ assert.doesNotMatch(d, /StudioMe\.ready\(/); assert.match(d, /b\.looks = looks; if \(x\.goal\) b\.goal = x\.goal; \} else b\.me = false/); assert.match(fr, /function day\(o, how\)/); assert.match(sv, /b\.action === "day_film"/); assert.match(sv, /b\.kind === "day_film"/);
    const T = d.slice(d.indexOf('var T = {'), d.indexOf('function t(k')); const rows = T.match(/\['(?:[^'\\]|\\.)*', '(?:[^'\\]|\\.)*', '(?:[^'\\]|\\.)*'\]/g); assert.ok(rows.length >= 13);
    assert.match(read('privacy.html'), /What I eat in a day/);
});
