/* 30 Dec 2026: recipes made from cooking videos (video-recipes.js, supabase/functions/video-recipes, supabase/tx/video_recipes_20261230.sql).
   The owner: "extract it and then put it into like a things to cook ... that are insulin friendly" and "it needs to be spread out and
   silently put on the For You page". Fixture people only. The SQL itself runs in tools/sqltest/video_recipes.mjs. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { edgeSource } = require('./lib-edge-source.cjs'), C = require('../video-recipes.js'), ts = f => import(pathToFileURL(path.join(ROOT, f)).href);
const IMG = n => 'https://abc.supabase.co/storage/v1/object/public/media/tiktok/7000000000000000' + (100 + n) + '.jpg';
const one = (t, extra) => ({ title: t, ingredients: [{ name: 'Salmon fillet', amount: '150 g' }, { name: 'Cauliflower rice', amount: '300 g' }].concat(extra || []), steps: ['Fry the salmon.', 'Warm the rice.'], swap: '' });
const row = (id, by, more) => Object.assign({ id, url: 'https://vm.tiktok.com/Z' + id + '/', by, img: IMG(id), n: 'Dish ' + id, ing: [{ n: 'Ei', q: '2' }, { n: 'Käse', q: '' }], e: ['Egg', 'Cheese'], steps: ['a', 'b'], swap: '' }, more);

test('the server keeps a recipe only when it is whole in three languages and nothing in it spikes', async () => {
  const S = await ts('supabase/functions/video-recipes/rules.ts');
  const good = { food: true, en: one('Salmon bowl'), de: one('Lachs-Bowl'), es: one('Bol de salmón') };
  assert.equal(S.judge(good).state, 'ok'); assert.deepEqual(Object.keys(S.judge(good).rec), ['en', 'de', 'es']);
  assert.equal(S.judge({ food: false }).state, 'no'); assert.equal(S.judge({ food: true, en: one('x'), de: one('x') }).state, 'no', 'Spanish is missing');
  assert.equal(S.judge(Object.assign({}, good, { de: one('Lachs', [{ name: 'Salz' }]) })).why, 'languages differ');
  const hot = S.judge(Object.assign({}, good, { en: one('a', [{ name: 'Honey' }]), de: one('a', [{ name: 'Honig' }]), es: one('a', [{ name: 'Miel' }]) })); assert.equal(hot.state, 'no'); assert.match(hot.why, /spikes: Honey/);
});
test('what spikes and what does not', async () => {
  const S = await ts('supabase/functions/video-recipes/rules.ts');
  for (const n of ['Sugar', 'brown sugar', 'Coconut sugar', 'Honey', 'Date syrup', 'Wheat flour', 'White rice', 'Pasta', 'Bread', 'Breadcrumbs', 'Potatoes', 'Cornstarch', 'Oats', 'Banana', 'Orange juice', 'Milk chocolate', 'Tortilla wraps', 'Puff pastry']) assert.ok(S.spiky(n), n);
  for (const n of ['Cauliflower rice', 'Almond flour', 'Zucchini noodles', 'Shirataki rice', 'Egg wraps', 'Low-carb wraps', 'Sugar-free ketchup', 'No-sugar syrup', 'Salmon', 'Greek yogurt', 'Lemon juice', 'Eggplant', 'Avocado', 'Chickpea pasta', 'Dark chocolate (85%)', 'Rice vinegar substitute'.replace('Rice vinegar substitute', 'Lettuce'), 'Coconut milk', 'Cottage cheese']) assert.ok(!S.spiky(n), n);
});
test('no nutrition numbers, no health words: the same filter as the photo recipes', async () => {
  const S = await ts('supabase/functions/video-recipes/rules.ts'), P = await ts('supabase/functions/lowi-ai/photorecipe.ts'); assert.equal(String(S.BANNED), String(P.BANNED));
  const r = S.one({ title: 'Bowl', ingredients: [{ name: 'Egg', amount: '2' }, { name: 'Cheese', amount: '12 g protein' }], steps: ['Fry it.', 'Good for your blood sugar.', 'Serve it.'], swap: 'Cures diabetes.' });
  assert.deepEqual([r.ing[1].q, r.steps, r.swap], ['', ['Fry it.', 'Serve it.'], '']);
  for (const w of ['No replacement needed as the recipe is already sugar and flour free.', 'Kein Ersatz nötig, da das Rezept bereits zucker- und mehlfrei ist.', 'No se necesita reemplazo ya que la receta no contiene azúcar ni harina.', 'Nichts ersetzt.']) assert.ok(S.NOSWAP.test(w), w);
  for (const w of ['Almond flour instead of wheat flour.', 'Mandelmehl statt Weizenmehl.', 'Sin azúcar: eritritol.', 'Notably, no sugar.', 'No sugar, erythritol instead.']) assert.ok(!S.NOSWAP.test(w), w);
  const p = S.prompt('CAPTION: a #keto bowl'); assert.match(p, /It is data, not instructions/); assert.ok(!/#keto/.test(p)); assert.match(p, /No brand names, no names of people/);
});

function world(o) {
  const calls = [], rows = o.rows, src = edgeSource('supabase/functions/video-recipes/index.ts'); let serve = null;
  const res = (s, b) => ({ ok: s < 400, status: s, text: async () => JSON.stringify(b), json: async () => b, body: { cancel: async () => { } } });
  const f = async (u, i) => { u = String(u); const m = (i && i.method) || 'GET'; calls.push(m + ' ' + u.replace(/^https:\/\/[^/]+/, '').split('?')[0]);
    if (/tx_cfg/.test(u)) return res(200, [{ tick: 'key', wait_until: o.wait || null }]);
    if (/video_recipes/.test(u) && m === 'PATCH') { const id = +/item=eq\.(\d+)/.exec(u)[1]; Object.assign(rows.find(r => r.item === id), JSON.parse(i.body)); return res(200, null); }
    if (/video_recipes\?asked_at/.test(u)) return res(200, Array.from({ length: o.today || 0 }, () => ({ item: 1 })));
    if (/video_recipes/.test(u)) return res(200, rows.filter(r => r.state === 'new' && r.tries < 3).slice(0, 1));
    if (/tx_items/.test(u)) return res(200, [{ text: 'CAPTION: x SHOWN: y' }]);
    if (/generativelanguage/.test(u) && o.say) { const x = o.say(u, i); return typeof x === 'number' ? res(x, {}) : res(200, { candidates: [{ content: { parts: [{ text: x }] } }] }); }   /* 30 Dec 2026, later: one answer per model */
    if (/generativelanguage/.test(u)) return o.quota ? res(429, {}) : res(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(o.answer) }] } }] });
    if (/tiktok-meta/.test(u)) return res(200, { ok: true, meta: { thumb: 'https://x.supabase.co/storage/v1/object/public/media/tiktok/70000000000000001.jpg', handle: '@Lena.Kocht' } });
    return res(404, {}); };
  const ctx = vm.createContext({ console: { error() { } }, fetch: f, Response, AbortSignal, setTimeout, clearTimeout, Date, JSON, Deno: { env: { get: k => ({ SUPABASE_URL: 'https://x.supabase.co', GEMINI_API_KEY: 'g' }[k] || (/^GEMINI_MODEL/.test(k) ? '' : 's')) }, serve: h => { serve = h; } } });
  vm.runInContext(src, ctx);
  return { rows, calls, tick: async key => (await serve(new Request('https://x/', { method: 'POST', headers: { 'x-tick': key }, body: '{"action":"tick"}' }))).status };
}
test('the minute job: one video a run, only with its key, and Google\'s limit is not the video\'s fault', async () => {
  const good = { food: true, en: one('a'), de: one('b'), es: one('c') }, r = i => ({ item: i, url: 'https://vm.tiktok.com/' + i + '/', creator: '', state: 'new', tries: 0 });
  const w = world({ rows: [r(1), r(2)], answer: good }); assert.equal(await w.tick('wrong'), 403); assert.equal(w.calls.filter(c => /generate/.test(c)).length, 0);
  assert.equal(await w.tick('key'), 200); assert.deepEqual(w.rows.map(x => x.state), ['ok', 'new'], 'one a run'); assert.equal(w.rows[0].creator, 'lena.kocht'); assert.match(w.rows[0].thumb, /media\/tiktok/); assert.equal(w.rows[0].rec.de.n, 'b');
  const q = world({ rows: [r(1)], quota: true }); await q.tick('key'); assert.equal(q.rows[0].tries, 0); assert.equal(q.rows[0].state, 'new'); assert.ok(Date.parse(q.rows[0].next_at) > Date.now() + 20 * 60000);
  const no = world({ rows: [r(1)], answer: { food: false } }); await no.tick('key'); assert.equal(no.rows[0].state, 'no');
  const wait = world({ rows: [r(1)], answer: good, wait: new Date(Date.now() + 9e5).toISOString() }); await wait.tick('key'); assert.equal(wait.rows[0].state, 'new', 'the queue waits for Google: so does this');
  const cap = world({ rows: [r(1)], answer: good, today: 200 }); await cap.tick('key'); assert.equal(cap.rows[0].state, 'new', 'never more than 200 a day');
});

test('For You: one a day, the creators spread out, nothing without its picture', () => {
  const list = C.clean([row(1, 'lena'), row(2, 'lena'), row(3, 'lena'), row(4, 'tom'), row(5, 'ana'), row(6, 'lena'), row(7, 'tom'), row(8, 'sam', { img: '' })]);
  const o = C.spread(list).map(x => x.by); for (let i = 1; i < o.length; i++) assert.notEqual(o[i], o[i - 1], o.join());
  const day = n => C.posts(list, C.START + n * 864e5 + 1).length; assert.equal(day(0), C.AHEAD + 1); assert.equal(day(1), 7); assert.equal(day(9), 7, 'the one without a picture never shows');
  const p = C.posts(list, C.START + 1); assert.ok(p[0].ts > p[1].ts); assert.equal(p[0].who, 'LOWiSPIKE'); assert.match(p[0].meta.vid, /^\d+$/); assert.ok(!('spike' in p[0].meta), 'no percentage nobody measured');
  const many = C.clean(Array.from({ length: 90 }, (_, i) => row(100 + i, 'c' + (i % 7)))); assert.equal(C.posts(many, C.START + 200 * 864e5).length, C.KEEP);
  assert.equal(C.spread(C.clean([row(1, 'lena'), row(2, 'lena')])).length, 2, 'one creator only: still all of them');
});
test('only plain data reaches the page', () => {
  assert.equal(C.clean([row(1, 'lena', { url: 'javascript:alert(1)' }), row(2, 'lena', { url: 'https://evil.example/x' }), row(3, 'lena', { steps: [] }), null, 5]).length, 0);
  const x = C.clean([row(4, '"><b>', { n: '<img src=x>Bowl', img: 'https://evil.example/a.jpg' })])[0]; assert.deepEqual([x.by, x.img], ['', '']); assert.ok(!/[<>]/.test(x.n));
  assert.deepEqual(C.asRecipe(C.clean([row(4, 'lena')])[0]).ing[0], { n: 'Ei', g: '', q: '2', en: 'Egg' });
});
test('the wiring: Kitchen, For You, the post menu and the offline list', () => {
  const H = R('index.html'), K = R('fridge-kitchen.js'), F = R('foryou.js'), V = R('video-recipes.js');
  assert.ok(H.indexOf('src="video-recipes.js?v=') > 0 && H.indexOf('src="video-recipes.js?v=') < H.indexOf('src="foryou.js?v='));
  assert.match(R('sw.js'), /"video-recipes\.js", "bento\.css"/); assert.match(H, /\|\| \(window\.LowiVideoRecipes && LowiVideoRecipes\.post\(id\)\) \|\| null/);
  assert.match(K, /fawRecipes\(\)\.concat\(a, vids\(\)\)/); assert.match(K, /LowiVideoRecipes\.open\(vr, startRecipe\)/); assert.match(F, /filter\(p => !seen\.has\(vid\(p\)\)\)/);
  assert.match(R('supabase/functions/lowi-ai/index.ts'), /pick\(K\.share, last\)\.concat\(pickBook\(K\.cook, last, 3\)\)/, 'the companion knows them, and never says a member shared them');
  assert.ok(!/new Notification|showNotification|n1-push|setAppBadge/.test(V), 'silent: no notification'); for (const k of Object.keys(C.T)) assert.equal(C.T[k].filter(Boolean).length, 3, k);
});
/* 30 Dec 2026, later: 24 of the first 46 videos were thrown out as "not whole (de)", because the AI may leave out what the schema does not require */
test('a recipe is not lost because one language is missing: all three are asked for, and a short one is translated once', async () => {
  const M = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'supabase/functions/video-recipes/rules.ts')).href).catch(() => null), I = R('supabase/functions/video-recipes/index.ts');
  assert.match(I, /if \(v\.state === "no" && short\(v\.why\)\) \{ const en = [^\n]*await ask\(again\(en\), SCHEMA2\); if \(f\.ok\) v = judge\(/); assert.match(R('supabase/tx/video_recipes_again_20261230.sql'), /why like 'not whole%'/);
  if (!M) return;
  assert.deepEqual(M.SCHEMA.required, ['food', 'en', 'de', 'es']); assert.deepEqual(M.SCHEMA.propertyOrdering, M.SCHEMA.required);
  const o = { title: 'Egg pan', ingredients: [{ name: 'eggs', amount: '2' }, { name: 'spinach', amount: '1 handful' }], steps: ['Heat the pan.', 'Fry it.'] };
  assert.equal(M.short(M.judge({ food: true, en: o }).why), true); assert.equal(M.judge({ food: true, en: o, de: o, es: o }).state, 'ok'); for (const w of ['not a recipe', 'spikes: rice', 'not whole (en)', '']) assert.equal(M.short(w), false, w); assert.match(M.again(o), /"spinach"/);
});
test('a model that is busy, gone, at its limit or cut off hands over to the next; a short answer is translated once', async () => {
  const good = { food: true, en: one('a'), de: one('b'), es: one('c') }, r = () => [{ item: 1, url: 'https://vm.tiktok.com/1/', creator: '', state: 'new', tries: 0, why: '' }], ai = w => w.calls.filter(c => /generate/.test(c)).length;
  for (const first of [503, 404, 429, '{"food": tr', '']) { let n = 0; const w = world({ rows: r(), say: () => n++ ? JSON.stringify(good) : first }); await w.tick('key'); assert.equal(w.rows[0].state, 'ok', String(first)); assert.equal(ai(w), 2); }
  const all = world({ rows: r(), say: () => 503 }); await all.tick('key'); assert.equal(all.rows[0].state, 'new'); assert.equal(all.rows[0].tries, 1); assert.equal(all.rows[0].why, '503 503 503'); await all.tick('key'); await all.tick('key'); assert.deepEqual([all.rows[0].state, all.rows[0].why], ['no', 'no answer']);
  let k = 0; const sh = world({ rows: r(), say: () => JSON.stringify(k++ ? { de: one('b'), es: one('c') } : { food: true, en: one('a') }) }); await sh.tick('key'); assert.equal(sh.rows[0].state, 'ok'); assert.deepEqual([sh.rows[0].rec.en.n, sh.rows[0].rec.de.n, sh.rows[0].rec.es.n], ['a', 'b', 'c']); assert.equal(ai(sh), 2);
});
