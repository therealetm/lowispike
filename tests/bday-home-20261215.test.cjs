/* 15 Dec 2026, the owner: "When they open the app ... the companion should go happy birthday, and there should be like a very big
   obviously jelly, starfish, star sign, thingy. They get a present ... they get leveled up ... if they're very close to leveling up
   either way, then it should give them the bigger one ... on their tree it should say happy birthday also engraved ... That only
   disappears when it's not their birthday month anymore ... you can also get something to decorate your cave ... a finished garden".
   birthday.js (the moment, her greeting, the present), jelly-garden.js gift(), stone-carve.js 'wish', stone-letters(-core).js. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const B = require('../birthday.js');
const F = require('../festive-core.js');
const G = require('../jelly-garden.js');
const K = require('../stone-carve.js');
const C = require('../stone-letters-core.js');
const WH = require('../world-home-core.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const STEPS = WH.STAGES.map(s => s.xp);

test('the present uses the real level table: the next level, or the one after when half way or more', () => {
  assert.strictEqual(STEPS.length, 25);
  assert.deepStrictEqual(B.plan(1600, STEPS, 5, F), { from: 5, level: 6, to: 3000, add: 1400 });       /* level 5, just started */
  assert.deepStrictEqual(B.plan(2700, STEPS, 5, F), { from: 5, level: 7, to: 5000, add: 2300 });       /* 80% there: the bigger one */
  assert.deepStrictEqual(B.plan(2250, STEPS, 5, F), { from: 5, level: 7, to: 5000, add: 2750 });       /* exactly half way */
  assert.deepStrictEqual(B.plan(0, STEPS, 1, F), { from: 1, level: 2, to: 100, add: 100 });
  assert.deepStrictEqual(B.plan(81200, STEPS, 24, F), { from: 24, level: 25, to: 87500, add: 6300 });
  assert.deepStrictEqual(B.plan(86000, STEPS, 24, F), { from: 24, level: 25, to: 87500, add: 1500 });  /* near the top: never past the last level */
});
test('at the top level there is no XP to give, and the box still counts as a present', () => {
  const p = B.plan(90000, STEPS, 25, F); assert.strictEqual(p.add, 0); assert.strictEqual(p.level, 25);
});
test('the level they SEE goes up, also when the fair-play floor shows a level above their XP', () => {
  /* 4,600 XP is level 6 by XP; the old curve's floor shows level 7 */
  const p = B.plan(4600, STEPS, 7, F); assert.strictEqual(p.from, 7); assert.strictEqual(p.level, 8); assert.strictEqual(p.to, 7500); assert.strictEqual(p.add, 2900);
  assert.strictEqual(B.plan(90000, STEPS, 25, F).add, 0);
});
test('once per birthday: the ledger entry with the event id, or this phone\'s own note (top level)', () => {
  assert.strictEqual(B.eventId('2026'), 'birthday:2026');
  assert.strictEqual(B.opened([], B.parse(null), '2026'), false);
  assert.strictEqual(B.opened([{ eventId: 'birthday:2026', amt: 1400 }], B.parse(null), '2026'), true);   /* came with the cloud sync */
  assert.strictEqual(B.opened([{ eventId: 'birthday:2025', amt: 100 }], B.parse(null), '2026'), false);   /* last year's does not count */
  assert.strictEqual(B.opened([], B.parse('{"open":["2026"]}'), '2026'), true);
  assert.deepStrictEqual(B.parse('{"sky":"2026-12-15","open":["2026","2026","x"],"junk":1}'), { sky: '2026-12-15', open: ['2026'] });
  assert.deepStrictEqual(B.parse('nonsense'), { sky: '', open: [] });
});
test('the XP goes through the app\'s one ledger with a stable event id, and nothing else writes XP', () => {
  const src = read('birthday.js');
  assert.match(src, /awardWith\(p\.add, t\('label'\), SRC, core\.eventId\(year\)/);
  assert.strictEqual((src.match(/awardWith\(/g) || []).length, 1);
  assert.doesNotMatch(src, /\.xp\s*(\+=|=[^=])/);          /* never touches the XP total itself */
  assert.doesNotMatch(src, /ledger\.push/);
  assert.doesNotMatch(src, /new Date\(\)|Date\.now\(\)/);    /* today comes from festive-core, so a walk can pin it */
  assert.match(read('index.html'), /function award\(amt, label, el, src, eventId\)\{\s*(?:if \(src && [^\n]*\/\* NO_XP \*\/\s*)?if \(!Number\.isFinite\(\+amt\) \|\| \+amt <= 0 \|\| eventId && S\.ledger\.some\(e => e\.eventId === eventId\)\) return 0;/);
});
test('it uses the app\'s own evolution moment and her own bubble: no second level-up screen, no new bubble', () => {
  const src = read('birthday.js');
  assert.doesNotMatch(src, /lhEvolution['"]?\s*\)\s*\.\s*(append|innerHTML)|LowiHerbTamagotchi\.evolve/);
  assert.match(src, /tk\.tell\(core\.greet\(/);
  assert.doesNotMatch(src, /jtBubble/);
  assert.match(read('herb-tamagotchi.js'), /if\(m\.index>prior\)\{p\.lastSeenStage=m\.index;p\.evoFrom=Math\.max\(0,prior\);savePrefs\(p\);evolve\(m,p\.evoFrom\);\}/);
});
test('an ordinary day: no timer, nothing built', () => {
  const src = read('birthday.js');
  assert.match(src, /if \(!f\.isBirthday\(bday\(\)\)\) return;[^\n]*\n\s*S\.on = true;[\s\S]{0,260}setInterval\(tick, 400\)/);
  assert.strictEqual((src.match(/setInterval\(/g) || []).length, 1);
});
test('the moment is shown once a day and her greeting once per app open, never on a tab switch', () => {
  const src = read('birthday.js');
  assert.match(src, /if \(free && S\.st\.sky !== S\.day && !S\.after\) \{ if \(worldUp\(now\)\) showSky\(false\); return; \}/);
  assert.match(src, /if \(!force\) \{ S\.st\.sky = S\.day; save\(\); \}/);
  assert.match(src, /if \(now > S\.greetUntil\) S\.greeted = true;/);
  assert.match(src, /prefers-reduced-motion:reduce\)\{.*#bdSky \*,#bdOpen \*[^}]*animation:none!important/);
});
test('her greeting: small she is still learning it, grown she says it with your name, in three languages', () => {
  assert.strictEqual(B.greet('en', 3, 'Ada'), 'Happy birthday, Ada!');
  assert.strictEqual(B.greet('en', 3, ''), 'Happy birthday!');
  assert.strictEqual(B.greet('de', 2, 'Ada'), 'Alles Gute zum Geburtstag, Ada!');
  assert.strictEqual(B.greet('es', 9, ''), '¡Feliz cumpleaños!');
  assert.match(B.greet('en', 0, 'Ada'), /^Hap-py\.\.\. birth-day!/);
  assert.notStrictEqual(B.greet('de', 0, 'Ada'), B.greet('de', 3, 'Ada'));
  for (const l of ['en', 'de', 'es']) { for (const k of Object.keys(B.TX.en)) assert.ok(B.TX[l][k] != null, l + '.' + k); assert.strictEqual(B.TX[l].say.length, 4); }
});
test('the constellation is the sign\'s real star line, fitted into the ring, each star once', () => {
  const CON = require('../herb-tamagotchi-core.js').CONSTELLATIONS, S = require('../companion-birth-core.js');
  for (const k of S.SIGN_KEYS) {
    const pts = CON[k.charAt(0).toUpperCase() + k.slice(1)]; assert.ok(pts && pts.length >= 4, k);
    const s = B.sky(pts, 180, 186, 196, 150);
    assert.strictEqual(s.path.length, pts.length);
    assert.strictEqual(new Set(s.stars.map(p => p.join(','))).size, s.stars.length);
    for (const p of s.path) { assert.ok(Math.hypot(p[0] - 180, p[1] - 186) <= 124, k + ' inside the inner ring'); }
    const xs = s.path.map(p => p[0]), ys = s.path.map(p => p[1]);
    assert.ok(Math.max(...xs) - Math.min(...xs) > 195 || Math.max(...ys) - Math.min(...ys) > 149, k + ' fills the box');
  }
  assert.deepStrictEqual(B.sky(null, 0, 0, 1, 1), { path: [], stars: [] });
});
test('the birthday garden: full grown, on both banks, butterflies, once per birthday, kept', () => {
  const st = G.blank(), r = G.gift(st, 'bday:2026', '2026-12-15');
  assert.strictEqual(r.plants.length, G.GIFT.SPOTS.length); assert.ok(r.plants.length >= 8);
  assert.ok(st.plants.every(p => G.stage(p) === 3 && p.gift === 'bday:2026' && p.s === 3));
  assert.ok(st.plants.some(p => p.x < 0) && st.plants.some(p => p.x > 0));
  assert.ok(st.plants.every(p => { const d = Math.hypot(p.x, p.z); return d >= G.G.NEAR && d <= G.G.FAR && p.z < 0; }));
  assert.ok(st.flies >= 4); assert.strictEqual(G.balance(st), 0); assert.strictEqual(st.spent, 0);     /* a gift: nothing is paid */
  assert.strictEqual(G.gift(st, 'bday:2026', '2026-12-15'), null);                                   /* never twice */
  assert.strictEqual(G.gift(st, 'nope', '2026-12-15'), null);
  const back = G.parse(JSON.stringify(st));                                                          /* it stays: it survives a reload */
  assert.strictEqual(back.plants.length, st.plants.length); assert.deepStrictEqual(back.gifts, ['bday:2026']); assert.ok(back.plants.every(p => p.gift === 'bday:2026'));
  G.tend(back, '2027-01-20'); assert.ok(back.plants.every(p => G.stage(p) === 3));                    /* and stays full grown */
});
test('the birthday garden takes none of your 24 places and never stands on your plants', () => {
  const st = G.blank(); st.bag.flower = 30;
  const first = G.GIFT.SPOTS[0], x0 = first[1] * first[3] * first[2], z0 = -Math.sqrt(first[2] * first[2] - x0 * x0);
  assert.ok(G.plant(st, 'flower', x0, z0, '2026-12-01').id);
  for (let i = 0; i < 23; i++) assert.ok(G.plant(st, 'flower', -5.5 + i * 0.5, 8, '2026-12-01').id, 'own plant ' + i);
  assert.strictEqual(G.plant(st, 'flower', 0, 5, '2026-12-01').why, 'full');
  const r = G.gift(st, 'bday:2026', '2026-12-15'); assert.strictEqual(r.plants.length, G.GIFT.SPOTS.length);
  for (const a of st.plants) for (const b of st.plants) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.15, a.id + ' ' + b.id);
  assert.strictEqual(G.parse(JSON.stringify(st)).plants.length, 24 + G.GIFT.SPOTS.length);
  /* a gift plant taken out leaves room for nothing new of yours beyond 24 */
  assert.strictEqual(G.plant(st, 'flower', 0, 5, '2026-12-16').why, 'full');
  /* next year: more, up to GIFT.MAX gift plants in all */
  const r2 = G.gift(st, 'bday:2027', '2027-12-15'); assert.ok(r2 && r2.plants.length === G.GIFT.MAX - G.GIFT.SPOTS.length);
  assert.strictEqual(st.plants.filter(p => p.gift).length, G.GIFT.MAX);
});
test('the wish on the tree: along the trunk, big, and a letter still fits under it', () => {
  const p = K.page('arch'), L = K.layout(p, ['wish', 'letter']);
  assert.strictEqual(L[0].kind, 'wish'); assert.ok(L[0].h >= p.h * K.PPD * 0.6);
  assert.strictEqual(K.layout(p, ['letter', 'letter', 'letter', 'wish']).filter(r => r.kind === 'wish').length, 0, 'no room: left off, never squeezed');
  assert.deepStrictEqual(K.layout(K.page('door'), ['script', 'letter']).map(r => r.kind), ['script', 'letter']);   /* letters are laid out as before */
  for (const l of ['en', 'de', 'es']) {
    const w = C.wish('Nami', l); assert.strictEqual(w.lines.length, 2); assert.match(w.lines[1], /Nami/); assert.ok(w.lines.every(s => s.length <= 16), l);
    assert.match(w.aria, /Nami/); assert.ok(w.say.length <= 60);
    const n = C.wish('', l); assert.strictEqual(n.lines.length, 1); assert.doesNotMatch(n.aria + n.lines[0], /\{c\}|undefined|,\s*\./);
  }
  assert.match(C.wish('Nami', 'en').lines[0], /^Happy birthday$/);
});
test('the wish is there the whole birthday month and gone after, and it is not a letter', () => {
  const src = read('stone-letters.js');
  assert.match(src, /F\.isBirthdayMonth\(bd\)\) return null;/);
  assert.strictEqual(F.isBirthdayMonth('1990-12-15', '2026-12-15'), true);
  assert.strictEqual(F.isBirthdayMonth('1990-12-15', '2026-12-01'), true);
  assert.strictEqual(F.isBirthdayMonth('1990-12-15', '2026-12-31'), true);
  assert.strictEqual(F.isBirthdayMonth('1990-12-15', '2027-01-01'), false);
  assert.strictEqual(F.isBirthdayMonth('1990-12-15', '2026-11-30'), false);
  /* it is put on the bark before the sign-in check and never into the inbox; a tap makes her say it instead of opening a letter */
  assert.match(src, /const w = wish\(\); if \(w\) out\.arch\.push\(w\);\s*\n\s*if \(!me\(\) \|\| S\.off\) return out;/);
  assert.doesNotMatch(src, /S\.inbox\.push\([^)]*wish/);
  assert.match(src, /if \(isWish\(b\.id\)\) return sayWish\(\);/);
  assert.match(src, /kind: 'wish', id: 'bday-' \+ F\.yearKey\(\)/);
});
test('birthday.js is loaded, precached and keeps to the house rules', () => {
  const html = read('index.html'), m = /<script src="birthday\.js\?v=([\w-]+)"><\/script>\n<script src="festive-core\.js\?v=([\w-]+)"><\/script>/.exec(html);
  assert.ok(m, 'loaded next to festive-core.js (it waits for LowiFestive, so the order does not matter)'); assert.strictEqual(m[1], m[2]);
  assert.match(read('sw.js'), /STATIC\.push\("birthday\.js"\)/);
  const src = read('birthday.js');
  assert.match(src, /b\.setAttribute\('aria-label', t\('box'/);                       /* the box is a symbol: its name is spoken */
  assert.doesNotMatch(src.split("function boxSVG")[1].split('const paint')[0], /<text/);   /* no words on it */
  assert.match(src, /el\.type = 'button'; el\.id = 'bdSky'/);                          /* one tap anywhere ends the moment */
  assert.match(src, /S\.skyT = setTimeout\(hideSky/);                                  /* and it ends by itself */
});
