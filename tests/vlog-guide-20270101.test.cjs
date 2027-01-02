/* 1 Jan 2027, night (DECISIONS.md "The vlog first, your own pictures, and Copied! Now paste it"): the food vlog stands first in the Kitchen, only
   pictures the person chose of themselves go along, one home, every copy for the assistant is said out loud, and the assistant writes big and short. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), P = require('../eat-pics.js');
const DAY = [{ slot: 'b', u: { n: 'Toast', kcal: 320, carbs: 40, eur: 0.8, min: 5 }, f: { n: 'Eggs', kcal: 400, carbs: 4, eur: 1.5, min: 8 } }, { slot: 'x', u: { n: 'Cola', kcal: 140, carbs: 35, eur: 1, min: 0 }, f: { n: 'Water', kcal: 0, carbs: 0, eur: 0.2, min: 0 } }, { slot: 'd', u: { n: 'Pizza', kcal: 980, carbs: 115, eur: 9, min: 5 }, f: { n: 'Aubergine pizza', kcal: 620, carbs: 20, eur: 4, min: 25 } }];
const ID = 'p-0f0e0d0c', ph = (n) => (n > 3 ? 'place' : 'photo') + '-0f0e0d0' + n + '.jpg';

test('only the chosen pictures go along, in their order, and the job says what each one shows', () => {
  const me = { photos: [ph(1), ph(2), ph(3)] }, j = C.dayJobOf({ day: DAY, looks: ['side', 'front', 'nonsense'] }, { me });
  assert.deepStrictEqual(j.looks, ['front', 'side']); const t = JSON.stringify(j.rules || j); assert.match(t, /THEY CHOSE THESE PICTURES OF THEMSELVES/); assert.match(t, /the face from the side/); assert.match(t, /no profile picture, no guess/);
  assert.strictEqual(C.meFor(me, { workflow: j.workflow, looks: ['front', 'side'] }).photos.length, 2, 'a third saved photo stays at home'); assert.strictEqual(C.meFor(me, { workflow: 'viral-words-over-food', looks: ['front'] }).photos.length, 3, 'every other video as before');
  assert.deepStrictEqual(C.selfOf(['side', 'body']), [], 'without the face there is no person'); assert.ok(!('looks' in C.dayJobOf({ day: DAY, looks: ['front'], me: false }, { me })));
  assert.deepStrictEqual(C.dayJobOf({ day: DAY, looks: C.leanOf(j).looks }, { me }).looks, j.looks, 'there and back');
});
test('one home: no car, no street; their own kitchen when its photos are saved', () => {
  const j = C.dayJobOf({ day: DAY }, {}), t = JSON.stringify(j); assert.match(t, /Never in a car, a street, a shop, an office, a gym or a restaurant/); assert.doesNotMatch(t, /outdoors or in|at a desk|on the go/); assert.ok(C.checksOf(j, null).some((c) => c.key === 'home'));
  const k = { id: ID, kind: 'kitchen', style: '', photos: [ph(4)] }, car = { id: 'p-1f0e0d0c', kind: 'car', style: '', photos: [ph(5)] };
  assert.strictEqual(C.homeOf({ places: [car, k] }), ID); assert.strictEqual(C.homeOf({ places: [car] }), '', 'a saved car is never the home'); assert.match(R('supabase/functions/studio-mcp/index.ts'), /if \(day\) b\.place = CC\.homeOf\(/);
  const mine = C.dayJobOf({ day: DAY, place: ID }, { me: { photos: [ph(1)], places: [k] } }); assert.strictEqual(mine.place, ID); assert.match(JSON.stringify(mine), /It is the kitchen in /);
});
test('the profile picture is never taken by itself, anywhere; the vlog asks for the face, and for side and body if you like', () => {
  const m = R('studio/me.js'), d = R('studio/day-film.js'); assert.doesNotMatch(m, /step\.then\([^\n]*firstOf\(pr\)|cP:/); assert.match(m, /n === 0 && k === 'front'\) throw new Error\('noFace'\)/); assert.match(m, /if \(n > 1\) throw new Error\('many'\)/);
  assert.match(d, /KEYS = \['front', 'side', 'body'\]/); assert.match(d, /if \(!st\.alone && v && !\(g && g\.have\.front\)\) \{ st\.msg = t\('first'\)/); assert.match(d, /data-df="isy"/); assert.match(d, /M\.kit\.minor\(\)/, 'nobody under 18 is put into a film');
});
test('the vlog box: always first for an adult, in every state, each with one next thing', () => {
  const k = R('eat-kitchen.js'), f = k.slice(k.indexOf('function filmHTML'), k.indexOf('function filmLoad'));
  for (const s of ["'film', 'vid', 'vidS', 'vidGo'", "'mine', 'vid', 'vidF', 'vidFG'", "'vidQ', 'vidQS', 'vidQG'", "'vidW', 'vidWS', 'vidWG'", "'vidP', 'vidPS', 'vidLook'", "t('vidO')"]) assert.ok(f.includes(s), s);
  assert.match(k, /return wrap\(fh \+/); assert.match(k, /hint\(p\) \+ tellHTML\(\)/); assert.deepStrictEqual(P.USUAL.filter((x) => !fs.existsSync(path.join(__dirname, '..', 'fy-img/usual', x + '.webp'))), []); assert.strictEqual(P.usual('pizza'), P.USUAL.includes('pizza') ? 'fy-img/usual/pizza.webp' : '');
  assert.match(R('docs/COOK-PICTURES.md'), /usual-pizza\.jpg|already/);
});

/* ---------- a pretend page for copied.js ---------- */
function room(o = {}) {
  let tap, html = '', closed = 0; const timers = [], calls = [], D = { activeElement: null, addEventListener: (k, f) => { if (k === 'click') tap = f; }, querySelector: () => null }, W = {};
  vm.runInNewContext(R('copied.js'), { window: W, document: D, navigator: { userAgent: o.ua || '', platform: '', maxTouchPoints: 0 }, setTimeout: (f) => timers.push(f), Promise, String });
  W.LowiCopied.show({ text: 'THE MESSAGE', n: 'Helper', lang: o.lang || 'en', href: 'https://x.example', get: 'https://y.example', code: 'CODE', talk: o.talk, copy: (x) => { calls.push('copy:' + x); return Promise.resolve(o.ok !== false); }, open: (e, no) => { calls.push('open'); o.no = no; }, onOpen: () => calls.push('told'), onSent: () => calls.push('sent'), put: (h) => { html = h; }, close: () => { closed++; } });
  return { html: () => html, calls, timers, closed: () => closed, tick: () => new Promise((r) => setImmediate(r)), run: () => timers.splice(0).forEach((f) => f()), tap: (k) => tap({ target: { closest: () => ({ getAttribute: () => k }) }, preventDefault() { } }), no: () => o.no() };
}
test('Copied! Now paste it: said before the assistant opens, still there on the way back, and it says when there is nothing to do', async () => {
  const p = room(); assert.doesNotMatch(p.html(), /Copied!/, 'not before it is true'); await p.tick(); assert.match(p.html(), /Copied!/); assert.match(p.html(), /Now paste it in Helper\./); assert.match(p.html(), /Hold your finger on the text box/); assert.ok(!p.calls.includes('open'), 'nothing opens by itself');
  p.tap('open'); assert.deepStrictEqual(p.calls, ['copy:THE MESSAGE', 'copy:THE MESSAGE', 'open', 'told']); await p.tick(); p.run(); assert.match(p.html(), /Did you send it\?/); p.tap('open'); assert.strictEqual(p.calls.filter((x) => x === 'told').length, 1, 'told once');
  p.tap('yes'); assert.match(p.html(), /All good!/); assert.ok(p.calls.includes('sent')); p.run(); assert.match(p.html(), /All good!/); p.tap('end'); assert.strictEqual(p.closed(), 1);
  const q = room({ talk: true }); await q.tick(); q.tap('open'); q.tap('yes'); assert.match(q.html(), /Now talk with Helper/);
});
test('copying did not work: never "Copied", the text stands there to copy by hand; no app: said in words; the word on the phone is the right one', async () => {
  const p = room({ ok: false }); await p.tick(); assert.doesNotMatch(p.html(), /Copied!/); assert.match(p.html(), /<textarea[^>]*>THE MESSAGE/); p.tap('open'); assert.strictEqual(p.calls.filter((x) => x.startsWith('copy')).length, 1, 'what the person copied by hand is not overwritten'); p.no(); assert.match(p.html(), /Helper did not open/);
  const d = room({ lang: 'de', ua: 'iPhone' }); await d.tick(); assert.match(d.html(), /Auf „Einsetzen“ tippen/); const a = room({ lang: 'de' }); await a.tick(); assert.match(a.html(), /Auf „Einfügen“ tippen/); const e = room({ lang: 'es' }); await e.tick(); assert.match(e.html(), /Toca «Pegar»/);
});
test('every button that copies for the assistant goes through that page, app and Studio', () => {
  for (const f of ['find', 'pack', 'scan', 'talk', 'helper', 'connect']) assert.match(R('studio/' + f + '.js'), /StudioHandoff\.give\(/, f); for (const f of fs.readdirSync(path.join(__dirname, '../studio')).filter((x) => /\.js$/.test(x))) assert.doesNotMatch(R('studio/' + f), /StudioHandoff\.app\(/, f + ' opens the assistant without a word');
  assert.match(R('eat-kitchen.js'), /W\.LowiCopied\.show\(/); assert.match(R('index.html'), /copied\.js\?v=/); assert.match(R('studio/index.html'), /\.\.\/copied\.js\?v=/); assert.match(R('sw.js'), /"copied\.js", "copied\.css"/); assert.doesNotMatch(R('copied.js'), /Muse/);
  const T = vm.runInNewContext('(' + R('copied.js').match(/var T = (\{[\s\S]*?\n  \});/)[1] + ')'); for (const k in T) { assert.strictEqual(T[k].length, 3, k); T[k].forEach((x) => assert.doesNotMatch(x, /\u2014/)); }
});
test('the assistant writes big and short: on every page it opens, in every message people paste', () => {
  const U = 'https://db.example', K = 'a'.repeat(43), one = C.passDoc(U, K, {}), T = JSON.stringify;
  for (const d of [one, C.packDoc(U, K, 1), C.packDoc(U, K, 1, 'talk')]) { assert.ok(T(d).indexOf('HOW YOU WRITE TO YOUR PERSON') < 900, 'near the top'); assert.match(d.write_to_them, /8 or 80 year old/); }
  assert.match(one.write_to_them, /All good!/); assert.match(one.write_to_them, /do something else/); assert.match(C.packDoc(U, K, 1, 'talk').write_to_them, /One question/, 'a talk starts with the question');
  for (const l of ['en', 'de', 'es']) assert.ok(R('eat-kitchen.js').includes(C.bigSay(l)), 'the Kitchen says the same: ' + l); assert.ok(R('supabase/functions/eat-in/index.ts').includes("export const TALK = '" + C.TALKTO + "'")); assert.match(C.INSTRUCTIONS, /big and short/);
});
