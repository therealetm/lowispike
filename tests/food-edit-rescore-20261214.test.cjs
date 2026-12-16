/* 14 Dec 2026 (Emmanuel, iPhone: "When I scan my food and it tells me what I'm eating, sometimes it's wrong. But now I have no option to
   edit it ... to the point where it will reanalyze it accordingly or rescore it. Because even the rescoring process never really works,
   not in the chat nor in the main camera."). The camera sheet's result card (cam-sheet.js, also opened by the chat bar's camera) has
   an editable dish name; Update scores the meal again from the words (LowiFoodAI.rescore: lowi-ai mealfix with the photo's foods,
   else the food-photo name read, never a photo check), ↻ checks again for real (the corrected words, or the same photo read fresh,
   never the read remembered from before), and Log it logs the corrected meal once under the same meal id. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CAM = rd('cam-sheet.js'), CAMCSS = rd('cam-sheet.css'), FAI = rd('food-photo-ai.js');
const loadAI = () => { delete require.cache[require.resolve(path.join(ROOT, 'food-photo-ai.js'))]; return require(path.join(ROOT, 'food-photo-ai.js')); };
const json = (status, body) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) });
async function withEnv(fn, fetchImpl, ask) {
    const old = { fetch: globalThis.fetch, cfg: globalThis.LOWI_CFG, ask: globalThis.LowiAsk };
    globalThis.fetch = fetchImpl; globalThis.LOWI_CFG = { url: 'https://example.supabase.co', key: 'sb_publishable_test' }; globalThis.LowiAsk = ask;
    try { return await fn(); } finally { globalThis.fetch = old.fetch; globalThis.LOWI_CFG = old.cfg; globalThis.LowiAsk = old.ask; }
}
const PLATE = [
    { name: 'Edamame spaghetti', portion: '1 bowl', grams: 180, kcal: 300, protein: 25, carbs: 29, sugar: 2, fiber: 19, fat: 5 },
    { name: 'Ground beef and vegetable stew', portion: '1 serving', grams: 200, kcal: 320, protein: 24, carbs: 10, sugar: 4, fiber: 3, fat: 20 }
];

test('rescore: the words go to lowi-ai mealfix with the photo\'s foods and portions; the answer is a normal read with no verdict block', async () => {
    const A = loadAI();
    const calls = [], fetches = [];
    const out = await withEnv(() => A.rescore('  Zucchini noodles,  beef stew ', PLATE, { lang: 'de' }),
        (u, o) => { fetches.push([u, o]); return json(500, {}); },
        { call: async b => { calls.push(b); return { ok: true, note: 'Pasta swapped for zucchini.', dishes: [{ name: 'Zucchini noodles', portion: 'about 200 g', grams: 200, kcal: 40, protein: 3, carbs: 6, sugar: 4, fiber: 2, fat: 0.6 }, { name: 'Beef stew', portion: '1 serving', grams: 200, kcal: 320, protein: 24, carbs: 10, sugar: 4, fiber: 3, fat: 20 }] }; } });
    assert.strictEqual(calls.length, 1);
    assert.deepStrictEqual(Object.keys(calls[0]).sort(), ['action', 'dishes', 'lang', 'text']);
    assert.strictEqual(calls[0].action, 'mealfix');
    assert.strictEqual(calls[0].text, 'Zucchini noodles, beef stew', 'spaces tidied');
    assert.strictEqual(calls[0].lang, 'de');
    assert.deepStrictEqual(calls[0].dishes[0], { name: 'Edamame spaghetti', portion: '1 bowl', grams: 180, kcal: 300, protein: 25, carbs: 29, fiber: 19 }, 'the plate the photo showed goes along');
    assert.strictEqual(fetches.length, 0, 'no photo is sent again, no photo check is used');
    assert.strictEqual(out.isFood, true);
    assert.strictEqual(out.mode, 'fix');
    assert.strictEqual(out.verdictBlock, null, 'no model verdict: the app\'s own rules decide');
    assert.strictEqual(out.dishes.length, 2);
    assert.deepStrictEqual(out.total, { kcal: 360, protein: 27, carbs: 16, sugar: 8, fiber: 5, fat: 20.6 });
    assert.strictEqual(out.note, 'Pasta swapped for zucchini.');
});

test('rescore: without the fix it uses the food-photo name read (text only, never an image); errors keep their most useful reason', async () => {
    const A = loadAI();
    const posts = [];
    const fetchOk = (u, o) => {
        if (!o || o.method === 'GET') return json(200, { ok: true, configured: true, name: true });
        posts.push(JSON.parse(o.body));
        return json(200, { is_food: true, confidence: 'high', note: '', dishes: [{ name: 'Zucchini noodles', portion: '1 bowl', grams: 200, kcal: 40, protein_g: 3, carbs_g: 6, sugar_g: 4, fiber_g: 2, fat_g: 0.6, verdict: 'JA' }], lowispike: { verdict: 'JA', light: 'green', score: 5, spike: 'low', counted: [], confidence: 'medium' } });
    };
    A._reset();
    const out = await withEnv(() => A.rescore('Zucchini noodles', PLATE, { lang: 'en', token: 't' }), fetchOk, { call: async () => { const e = new Error('limit'); e.code = 'limit'; throw e; } });
    assert.strictEqual(out.isFood, true); assert.strictEqual(out.mode, 'name');
    assert.strictEqual(out.confidence, 'medium', 'a name alone is never high');
    assert.strictEqual(posts.length, 1); assert.deepStrictEqual(Object.keys(posts[0]).sort(), ['lang', 'text', 'tz']); assert.strictEqual(posts[0].text, 'Zucchini noodles');
    /* both paths down: the fix's own limit is what the person needs to hear */
    A._reset();
    await withEnv(() => assert.rejects(A.rescore('Zucchini noodles', PLATE, { token: 't' }), e => e.code === 'limit'), () => json(404, {}), { call: async () => { const e = new Error('limit'); e.code = 'limit'; throw e; } });
    A._reset();
    await withEnv(() => assert.rejects(A.rescore('Zucchini noodles', PLATE, { token: 't' }), e => e.code === 'net'), () => Promise.reject(new Error('offline')), undefined);
    A._reset();
    await withEnv(() => assert.rejects(A.rescore('Zucchini noodles', PLATE, { token: 't' }), e => e.code === 'failed'), () => json(404, {}), { call: async () => { const e = new Error('ai_failed'); e.code = 'ai_failed'; throw e; } });
    await assert.rejects(A.rescore(' x ', PLATE), e => e.code === 'failed', 'one letter is not a meal');
});

/* ---------- the camera sheet in a tiny fake page ---------- */
function fakePage(opts) {
    opts = opts || {};
    const listeners = {}, nodes = {}, events = [], made = [];
    const cl = () => { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), contains: x => s.has(x), toggle: (x, v) => { v = v === undefined ? !s.has(x) : !!v; if (v) s.add(x); else s.delete(x); return v; } }; };
    const mk = (sel) => ({ sel, classList: cl(), style: { setProperty() { } }, dataset: {}, attrs: {}, innerHTML: '', textContent: '', value: '', focused: 0,
        setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, addEventListener(n, f) { (this['on_' + n] = this['on_' + n] || []).push(f); },
        querySelector(q) { return nodes[q] || (nodes[q] = mk(q)); }, querySelectorAll(q) { return q === '[data-csh="m"]' ? [0, 1, 2].map(i => this.querySelector('m' + i)) : []; },
        appendChild() { }, remove() { }, focus() { this.focused++; }, setSelectionRange(x, y) { this.sel = [x, y]; }, click() { } });
    const H = mk('html'); H.lang = opts.lang || 'en';
    const D = { readyState: 'complete', documentElement: H, body: mk('body'), createElement: t => { const e = mk(t); made.push(e); return e; }, getElementById: () => null, addEventListener: (n, f) => { (listeners['d' + n] = listeners['d' + n] || []).push(f); } };
    const logs = [];
    const W = { document: D, innerHeight: 844, addEventListener: (n, f) => { (listeners['w' + n] = listeners['w' + n] || []).push(f); }, dispatchEvent: e => { events.push(e); return true; },
        LowiMealResult: require(path.join(ROOT, 'meal-result.js')),
        LowiVitalsBridge: { logMeal: seed => { const dup = logs.some(l => l.id === seed.id); if (!dup) logs.push(seed); return dup ? { dup: true, reason: 'Already logged.' } : { log: { id: seed.id }, xp: 15 }; } },
        LowiMealSnap: { left: () => ({ left: opts.left == null ? 5 : opts.left }), remember: (u, m) => { W._remembered = m; }, meal: m => m },
        LowiFoodAI: opts.ai };
    const ctx = { window: W, document: D, localStorage: { getItem: () => null, setItem() { } }, location: { search: '' }, URLSearchParams, navigator: {}, console, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout, setInterval: () => 0, clearInterval() { },
        CustomEvent: function (n, o) { this.type = n; this.detail = o && o.detail; }, innerHeight: 844 };
    vm.createContext(ctx); vm.runInContext(CAM, ctx);
    return { W, D, H, nodes, events, logs, made };
}
function clickOn(el, key, extra) { const b = Object.assign({ dataset: { csh: key }, disabled: false }, extra || {}); for (const f of el.on_click || []) f({ target: { closest: q => q === '[data-csh]' ? b : null } }); return b; }
const tick = (n) => new Promise(r => setTimeout(r, n || 20));
function aiStub(over) {
    const real = loadAI(), st = { analyse: [], rescore: [] };
    return Object.assign({
        strings: real.strings, title: real.title, totals: real.totals, prep: async u => u,
        analyse: async (u, o) => { st.analyse.push(o); return { isFood: true, confidence: 'medium', note: '', verdictBlock: null, dishes: PLATE.map(d => Object.assign({}, d, { carbs: d.name.startsWith('Edamame') ? 70 : 10, fiber: 3 })) }; },
        rescore: async (t, plate, o) => { st.rescore.push([t, plate, o]); return { isFood: true, confidence: 'medium', note: 'Swapped.', verdictBlock: null, mode: 'fix', dishes: [{ name: 'Zucchini noodles', portion: '200 g', grams: 200, kcal: 40, protein: 3, carbs: 6, sugar: 4, fiber: 2, fat: 0.6 }, { name: 'Beef stew', portion: '1 serving', grams: 200, kcal: 320, protein: 24, carbs: 10, sugar: 4, fiber: 3, fat: 20 }] }; },
        _st: st
    }, over || {});
}
function bootSheet(opts) { const P = fakePage(opts); P.W.LowiCamSheet.open(); return P; }
/* the sheet's own element: the first element the module made that listens for clicks */
const findSheet = P => P.made.find(e => e.on_click);

test('camera sheet: the dish name is a button with a pencil; it turns into a field in place; Update re-scores from the words', async () => {
    const ai = aiStub(), P = bootSheet({ ai });
    await P.W.LowiCamSheet._run('data:image/jpeg;base64,QUJD', null);
    const res = P.nodes['.csh-res'];
    assert.match(res.innerHTML, /<button type="button" class="csh-name" data-csh="edit" aria-label="Change the name: Edamame spaghetti and Ground beef and vegetable stew"><b class="csh-nm">Edamame spaghetti and Ground beef and vegetable stew<\/b><span class="csh-pen"/);
    assert.match(res.innerHTML, /class="csh-pill v-high">Not insulin-friendly</, 'the photo read: 74 g net carbs');
    assert.match(res.innerHTML, /data-csh="redo" aria-label="Check again"/, '↻ is Check again, not Retake');
    /* 14 Dec 2026: a new photo stays one tap away, on its own camera button next to ↻ */
    assert.match(res.innerHTML, /data-csh="redo" aria-label="Check again">↺<\/button><button type="button" class="csh-b csh-again" data-csh="again" aria-label="Retake"><svg/, 'Retake is its own camera button');
    assert.strictEqual(ai._st.analyse.length, 1); assert.strictEqual(ai._st.analyse[0].reuse, true, 'the first read may reuse this session\'s read of the same photo');
    const sheet = P.W.LowiCamSheet._cur && P.W.LowiCamSheet._cur();
    assert.ok(sheet && sheet.name.startsWith('Edamame'));
    const host = findSheet(P);
    clickOn(host, 'edit');
    assert.match(res.innerHTML, /<label class="csh-q" for="cshIn">What is it really\?<\/label>/);
    assert.match(res.innerHTML, /<input id="cshIn" class="csh-in" type="text" maxlength="100" enterkeyhint="done"[^>]*value="Edamame spaghetti and Ground beef and vegetable stew">/);
    assert.ok(P.nodes['.csh-in'].focused >= 1, 'the field gets the focus inside the tap (the iPhone keyboard opens)');
    assert.deepStrictEqual(P.nodes['.csh-in'].sel, [0, P.nodes['.csh-in'].value.length], 'the whole name is selected: typing or the mic replaces it');
    assert.match(res.innerHTML, /data-csh="fix">Update<\/button><button type="button" class="csh-b" data-csh="nofix">Cancel</);
    assert.doesNotMatch(res.innerHTML, /data-csh="log"/, 'no Log it while the name is being changed');
    P.nodes['.csh-in'].value = 'Zucchini noodles with beef stew';
    clickOn(host, 'fix');
    assert.match(res.innerHTML, /csh-pill-wait" role="status"><i class="lw-spin" aria-hidden="true"><\/i> Checking…/, 'a loading sign while it scores again');
    assert.match(res.innerHTML, /data-csh="log" disabled/);
    await tick();
    assert.strictEqual(ai._st.rescore.length, 1);
    assert.strictEqual(ai._st.rescore[0][0], 'Zucchini noodles with beef stew');
    assert.strictEqual(ai._st.rescore[0][1][0].name, 'Edamame spaghetti', 'the photo\'s own foods go along');
    assert.match(res.innerHTML, /<b class="csh-nm">Zucchini noodles with beef stew<\/b>/, 'the card shows the corrected name');
    assert.match(res.innerHTML, /class="csh-pill v-low">Insulin-friendly</, 'and the new verdict');
    assert.match(res.innerHTML, /about 11 g net carbs|About 11 g net carbs/, 'and the new carbs line');
    assert.match(res.innerHTML, /<p class="csh-note" role="status">Updated from your words\.<\/p>/);
    assert.strictEqual(P.W._remembered.name, 'Zucchini noodles with beef stew', 'Share uses the corrected read');
    const ev = P.events.filter(e => e.type === 'lowi:scan-verdict').map(e => e.detail.verdict);
    assert.deepStrictEqual(ev, ['spike', 'ok'], 'Misty reacts to the new verdict');
    /* ↻ after a correction scores the corrected words again; it never goes back to the old photo read */
    clickOn(host, 'redo'); await tick();
    assert.strictEqual(ai._st.rescore.length, 2); assert.strictEqual(ai._st.analyse.length, 1);
    assert.match(res.innerHTML, /<b class="csh-nm">Zucchini noodles with beef stew<\/b>/);
    /* Log it: the corrected name and verdict, once */
    clickOn(host, 'log'); await tick(30);
    assert.strictEqual(P.logs.length, 1);
    assert.strictEqual(P.logs[0].t, 'Zucchini noodles with beef stew');
    assert.strictEqual(P.logs[0].lvl, 'low');
    assert.match(P.logs[0].id, /^cam:/);
    assert.strictEqual(P.logs[0].macros.carbs, 16);
});

test('camera sheet: ↻ without a correction reads the same photo fresh (never the remembered read) and keeps the card and its meal id', async () => {
    let n = 0;
    const ai = aiStub({ analyse: async (u, o) => { ai._st.analyse.push(o); n++; return { isFood: true, confidence: 'medium', note: '', verdictBlock: null, dishes: [{ name: n === 1 ? 'Spaghetti' : 'Konjac noodles', portion: '1 bowl', grams: 200, kcal: n === 1 ? 300 : 20, protein: 5, carbs: n === 1 ? 60 : 3, sugar: 1, fiber: n === 1 ? 3 : 2, fat: 1 }] }; } });
    const P = bootSheet({ ai }), host = () => findSheet(P);
    await P.W.LowiCamSheet._run('data:image/jpeg;base64,QUJD', null);
    const res = P.nodes['.csh-res'], first = P.W.LowiCamSheet._cur();
    first.id = 'cam:test';
    clickOn(host(), 'redo');
    assert.match(res.innerHTML, /Looking again…/);
    await tick();
    assert.strictEqual(ai._st.analyse.length, 2);
    assert.ok(!ai._st.analyse[1].reuse, 'no reuse: a real second look');
    assert.strictEqual(ai._st.analyse[1].askConsent, true);
    assert.match(res.innerHTML, /<b class="csh-nm">Konjac noodles<\/b>/);
    assert.match(res.innerHTML, /Checked again\./);
    assert.strictEqual(P.W.LowiCamSheet._cur(), first, 'the same card');
    assert.strictEqual(P.W.LowiCamSheet._cur().id, 'cam:test', 'the same meal id: one log, one XP');
});

test('camera sheet: a failed re-score keeps the old result and the typed words, says why, and never logs anything', async () => {
    const ai = aiStub({ rescore: async () => { const e = new Error('limit'); e.code = 'limit'; throw e; } });
    const P = bootSheet({ ai, lang: 'de' });
    await P.W.LowiCamSheet._run('data:image/jpeg;base64,QUJD', null);
    const res = P.nodes['.csh-res'], host = findSheet(P);
    clickOn(host, 'edit'); P.nodes['.csh-in'].value = 'Zucchininudeln';
    clickOn(host, 'fix'); await tick();
    assert.match(res.innerHTML, /Was ist es wirklich\?/);
    assert.match(res.innerHTML, /value="Zucchininudeln"/, 'the words stay in the field');
    assert.match(res.innerHTML, /<p class="csh-note bad" role="status">Heute waren es viele Prüfungen\. Morgen wieder\.<\/p>/);
    assert.match(P.W.LowiCamSheet._cur().name, /^Edamame/, 'the old result stays');
    assert.strictEqual(P.logs.length, 0);
    clickOn(host, 'nofix');
    assert.match(res.innerHTML, /data-csh="edit"/); assert.match(res.innerHTML, /data-csh="log"/);
});

test('camera sheet: an unchanged name changes nothing and costs nothing', async () => {
    const ai = aiStub(), P = bootSheet({ ai });
    await P.W.LowiCamSheet._run('data:image/jpeg;base64,QUJD', null);
    const host = findSheet(P);
    clickOn(host, 'edit'); P.nodes['.csh-in'].value = P.W.LowiCamSheet._cur().name;
    clickOn(host, 'fix'); await tick();
    assert.strictEqual(ai._st.rescore.length, 0);
    assert.match(P.nodes['.csh-res'].innerHTML, /data-csh="edit"/);
});

test('camera sheet source: Enter updates, Escape only leaves the field, no swipe closes it while typing, the card rides on the keyboard', () => {
    assert.match(CAM, /if \(e\.key === 'Enter' && !e\.isComposing && e\.keyCode !== 229\) \{ e\.preventDefault\(\); fixName\(e\.target\.value\); \}/);
    assert.match(CAM, /else if \(e\.key === 'Escape'\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); noEdit\(\); \}/);
    assert.match(CAM, /if \(cur && cur\.edit\) return;   \/\* typing the name: a swipe never closes the sheet \*\//);
    assert.match(CAM, /innerHeight - vv\.height - vv\.offsetTop/);
    assert.match(CAMCSS, /#cshWrap \.csh-sheet\{bottom:var\(--csh-kb,0px\)\}/);
    assert.match(CAMCSS, /\.csh-name\{[^}]*min-height:44px/, '44 px touch target');
    /* the field has no x of its own: the app's dictation mic (mic-dictate.js) sits inside its right edge, so the field keeps room for it */
    assert.doesNotMatch(CAM, /csh-clr|data-csh="clr"/);
    assert.match(CAMCSS, /\.csh-in\{[^}]*padding:10px 46px 10px 12px/);
    assert.match(CAM, /i\.setSelectionRange\(c\.pick \? 0 : n, n\)/);
    assert.match(CAMCSS, /\.csh-in\{[^}]*font-size:17px/, '16 px or more: iPhone does not zoom into the field');
    for (const w of ['What is it really?', 'Was ist es wirklich?', '¿Qué es en realidad?', 'Update', 'Übernehmen', 'Actualizar', 'Check again', 'Nochmal prüfen', 'Revisar otra vez',
        'Updated from your words.', 'Nach deinen Worten neu berechnet.', 'Actualizado con tus palabras.', 'Change the name', 'Namen ändern', 'Cambiar el nombre']) assert.ok(CAM.includes(w), w);
    assert.match(FAI, /rescore, translateNames/, 'LowiFoodAI.rescore is exported');
});
