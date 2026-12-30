// 20 Dec 2026, r20 food design (builder FOOD): the meal label on chat photo cards, the LOWiSCORE strip (lowi-ampel.js), the meal page
// (meal-detail.js LowiMeal, markup in meal-detail-core.js), the share picture (chat-post-save.js LowiMealShare) and the companion on
// each person's newest card only (chat-card-companion.js lastOf).
// The owner's words: "the recipe button and the follow button shouldn't even be on there. Everything should be when they click on
// their picture"; "instead of it saying insulin friendly, I would rather have a scoreboard ... using an Ampel"; "only have them swim
// around everyone's last message"; "their picture gets a tattoo ... the name, the Ampel, the score color, and then the auto-generated
// name for the food ... and maybe an estimate of kilocalories"; "since their birthday is already in their profile, we remove it from
// the chat".
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const A = require('../lowi-ampel.js');
const MD = require('../meal-detail-core.js');
const CC = require('../chat-card-companion.js');
const PS = require('../chat-post-save.js');

/* a stub for the app's blood sugar score, so the band edges are tested exactly */
function withScore(score, fn) {
    const had = globalThis.LowiMealSnap; globalThis.LowiMealSnap = { bloodSugar: () => ({ score }) };
    try { return fn(); } finally { if (had) globalThis.LowiMealSnap = had; else delete globalThis.LowiMealSnap; }
}
const T = { kcal: 500, carbs: 30, protein: 30, fiber: 5, fat: 20 };

// changed 20 Dec 2026 (score-pct; the owner, later the same day: "let's not rate something red - insulin spike. Only % wise"): the four
// tests below pinned the A to E strip; they now pin the percent that replaced it (more in tests/score-pct-20261220.test.cjs).
test('LOWiSCORE: a percent, named, three calm tones, a spoken label in English, German and Spanish', () => {
    assert.equal(A.NAME, 'LOWiSCORE');
    for (const k of ['STEPS', 'WORDS', 'step', 'word', 'wordHTML']) assert.equal(A[k], undefined, 'the A to E strip is gone: ' + k);
    for (const l of ['en', 'de', 'es']) assert.match(A.label(86, l), /^LOWiSCORE 86 /);
    assert.equal(A.label(86, 'xx'), A.label(86, 'en'), 'an unknown language falls back to English');
    for (const k of ['hi', 'mid', 'lo']) assert.match(A.COLORS[k], /^#[0-9a-f]{6}$/i);
    assert.equal(A.tone(100), 'hi'); assert.equal(A.tone(80), 'hi'); assert.equal(A.tone(79), 'mid'); assert.equal(A.tone(50), 'mid'); assert.equal(A.tone(49), 'lo'); assert.equal(A.tone(0), 'lo');
});

test('the bands of the percent: low 80 to 100, mid 50 to 79, high 10 to 49 (inside the label everyone saw)', () => {
    const at = (score, lvl) => withScore(score, () => A.pct({ total: T, items: [] }, lvl));
    assert.equal(at(0, 'low'), 100); assert.equal(at(10, 'low'), 90); assert.equal(at(20, 'low'), 80);
    assert.equal(at(55, 'low'), 80, 'a low label never shows under 80');
    assert.equal(at(3, 'mid'), 79, 'a mid label never shows over 79'); assert.equal(at(30, 'mid'), 65); assert.equal(at(60, 'mid'), 50);
    assert.equal(at(0, 'high'), 49); assert.equal(at(60, 'high'), 30); assert.equal(at(200, 'high'), 10);
});

test('the plate moves it inside the band; a sugary drink is the bottom; old posts and plain photos', () => {
    const s = md => withScore(0, () => A.pct(Object.assign({ total: T }, md), 'low'));
    assert.equal(s({ verdict: 'JA' }), 100);
    assert.equal(s({ verdict: 'SELTEN' }), 95);
    assert.equal(s({ verdict: 'NEIN' }), 90);
    assert.equal(s({ drink: true }), 10);
    assert.equal(A.pct(null, 'low'), 90); assert.equal(A.pct(null, 'mid'), 65); assert.equal(A.pct(null, 'high'), 30);
    assert.equal(A.pct(null, 'medium'), 65, 'the old word medium');
    assert.equal(A.pct({ lvl: 'high' }, ''), 30, 'the label from the detail when the post has none');
    assert.equal(A.pct(null, ''), null, 'a plain photo: no score'); assert.equal(A.pct(null, 'nonsense'), null);
    assert.equal(A.pct([1, 2], 'mid'), 65, 'a broken detail is ignored'); assert.equal(A.pct('x', 'low'), 90);
});

test('with the real blood sugar score (meal-photo.js): a lean plate is near the top, a sweet bowl inside a high label is low', () => {
    assert.ok(A.pct({ total: { kcal: 520, carbs: 6, protein: 58, fiber: 3, fat: 38 }, items: [] }, 'low') >= 92);
    assert.ok(A.pct({ total: { kcal: 420, carbs: 90, protein: 4, fiber: 4, fat: 2, sugar: 70 }, items: [] }, 'high') <= 30);
});

test('about kcal: rounded to 10 from 100, nothing when unknown', () => {
    assert.equal(A.kcal({ total: { kcal: 617 } }), 620); assert.equal(A.kcal({ total: { kcal: 534 } }), 530); assert.equal(A.kcal({ total: { kcal: 95 } }), 95);
    assert.equal(A.kcal({ total: { kcal: 0 } }), 0); assert.equal(A.kcal({ total: { kcal: -5 } }), 0); assert.equal(A.kcal({ total: { kcal: 'x' } }), 0);
    assert.equal(A.kcal({}), 0); assert.equal(A.kcal(null), 0);
});

// changed 20 Dec 2026 (score-pct): the mark is a ring and the number, no letters, no word, nothing red
test('the mark: a ring and the number, a spoken label, escaped, never translated by the page translator', () => {
    const h = A.html(86, { size: 's', l: 'en' });
    assert.equal(h, '<span class="la la-s la-hi" role="img" aria-label="LOWiSCORE 86 percent: how much of this plate is insulin-friendly" data-noi18n data-pct="86" style="--p:86"><i class="la-ring" aria-hidden="true"></i><b class="la-n" aria-hidden="true">86\u202f%</b></span>');
    assert.match(A.html(65, { size: 'xs' }), /^<span class="la la-xs la-mid"/);
    assert.match(A.html(30, { size: 'm', l: 'de' }), /^<span class="la la-m la-lo" role="img" aria-label="LOWiSCORE 30 Prozent: [^"]+"[^>]*><b class="la-n" aria-hidden="true">30<small>\u202f%<\/small><\/b><span class="la-bar" aria-hidden="true"><i><\/i><\/span><\/span>$/);
    assert.match(A.label(12, 'es'), /^LOWiSCORE 12 por ciento: /);
    assert.equal(A.html(null), ''); assert.equal(A.html('Z'), ''); assert.equal(A.html('B'), '', 'a letter is no score any more'); assert.equal(A.html({ md: null, lvl: '' }), '');
    assert.match(A.html({ md: null, lvl: 'mid' }), /data-pct="65"/);
    assert.ok(A.html(90, { size: 'huge' }).includes('la la-s '), 'an unknown size is the small one');
    const css = R('lowi-ampel.css');
    for (const s of ['hi', 'mid', 'lo']) assert.match(css, new RegExp('--ls-' + s + ':'));
    assert.ok(!/--amp-|la-seg|la-w\b/.test(css), 'no style of the A to E strip is left');
});

test('the companion lives on each person\'s newest card only (lastOf)', () => {
    const L = list => Object.fromEntries(CC.lastOf(list));
    assert.deepEqual(L([{ id: '1', uid: 'a' }, { id: '2', uid: 'a' }]), { a: '2' }, 'two in a row: only the second');
    assert.deepEqual(L([{ id: '1', uid: 'a' }, { id: '2', uid: 'b' }, { id: '3', uid: 'a' }, { id: '4', uid: 'b' }]), { a: '3', b: '4' }, 'interleaved');
    assert.deepEqual(L([{ id: 't', uid: 'a' }, { id: 'photo', uid: 'a' }]), { a: 'photo' }, 'a photo as the newest');
    assert.deepEqual(L([{ id: '1' }, { uid: 'a' }, null, { id: '5', uid: 'c' }]), { c: '5' }, 'rows without a sender or an id are skipped');
    assert.deepEqual(L([]), {}); assert.deepEqual(L(null), {});
    const src = R('chat-card-companion.js');
    assert.match(src, /lastIds = new Set\(lastOf\(all\.filter\(inView\)\.map\(a => \(\{ id: a\.id, uid: uidOf\(a\) \}\)\)\)\.values\(\)\);/); // 30 Dec 2026: of a post to swipe through only the picture in view counts
    assert.match(src, /const wants = a => able\(a\) && lastIds\.has\(a\.id\);/);
    assert.match(src, /if \(fade && !pet\.hidden && !reduced\(\) && pet\.isConnected\) \{ pet\.classList\.add\('cc-gone'\); setTimeout\(done, 170\); \}/, 'she leaves the older card softly');
    // changed 20 Dec 2026 (lead, the owner: the photo fills the card again): her room on a photo card was the top strip of the picture.
    // changed 30 Dec 2026 (the owner: "it's floating somewhere up there. Make it so it's floating to the right side of their name ... a bit bigger"):
    // her room is the space to the right of the name (beside), and she is bigger there
    assert.doesNotMatch(src, /r\.top - oy \+ 64/, 'no strip at the top of the photo any more');
    assert.match(src, /const pl = m\.name \? beside\(m\.W, m\.H, m\.obs, m\.name\) : plan\(/);
    const C = require(path.join(__dirname, '..', 'chat-card-companion.js'));
    assert.ok(C.BIG[0] >= 1.5 * C.SIZES[0] && C.BIG[2] > C.SIZES[0], 'clearly bigger than on a text card');
    /* a phone (358 wide), a meal card: name to x 60, dish line, score, heart */
    const W = 358, H = 478, heart = { x: 296, y: 415, w: 56, h: 56 }, dish = { x: 10, y: 392, w: 172, h: 30 }, score = { x: 10, y: 430, w: 70, h: 30 };
    const name = (r, y) => ({ x: 10, y: y - 14, w: r - 10 + 6, h: 28 }), apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
    for (const [w, h, right, y, more, what] of [[W, H, 60, 372, [heart, dish, score], 'short name, meal'], [W, H, 258, 372, [heart, dish, score], 'long name, meal'], [W, H, 57, 440, [heart], 'short name, photo'], [W, H, 285, 440, [heart], 'very long name, photo'], [288, 394, 215, 356, [{ x: 226, y: 331, w: 56, h: 56 }], 'very long name, small phone'], [760, 1000, 60, 894, [{ x: 698, y: 937, w: 56, h: 56 }], 'iPad']]) {
        const pl = C.beside(w, h, more.concat([name(right, y)]), { x: right, y }); assert.ok(pl, what + ': she has room');
        assert.ok(pl.size >= 42, what + ': bigger than on a text card (' + pl.size + ')');
        for (const r of pl.rooms) { const n = C.need(pl.size), box = { x: r.x - n.w / 2, y: r.y - n.h / 2, w: r.w + n.w, h: r.h + n.h };
            for (const o of more.concat([name(right, y)])) assert.ok(apart(box, o), what + ': never over the name, the dish, the score or the heart');
            assert.ok(box.y >= y - 106, what + ': beside the name, not up on the food'); assert.ok(box.x + box.w <= Math.max(right + C.REACH, w) + 1, what + ': near the name'); }
    }
    assert.match(R('chat-meal-post.css'), /\.cs-by \.cs-name\{display:block!important;[^}]*font:700 20px\/44px/, 'a long name ends with …, never in the middle of a letter');
    assert.match(R('chat-card-companion.css'), /\.cc-gone/);
});

test('the chat card: name only (no pill, no sign / type / birthday line), the photo, then the label (name, strip, word, about kcal)', () => {
    const c = R('community-chat.js');
    assert.equal((c.match(/postWho\(mine\?scope:m\.uid\)/g) || []).length, 0, 'no sign line on any card');
    assert.ok(!c.includes('class="cs-postpill"'), 'no spike pill by the name');
    assert.ok(!/function mealHtml\(|function mealNums\(/.test(c), 'the old label is gone');
    assert.match(c, /function mealBand\(ml,md,by\)\{/);
    // changed 20 Dec 2026 (lead, the owner: "just wanted the tattoo on the picture itself", no insulin-friendly wording)
    assert.match(c, /<span class="lm-kcal">\\u2248 <b>'\+k\+'<\/b> kcal<\/span>/);
    assert.ok(!/wordHTML/.test(c), 'no word beside the strip in the chat');
    assert.ok(!/wordHTML/.test(R('follow-meals.js')), 'no word beside the strip on the Following page');
    assert.match(c, /data-at="score"/, 'the strip opens the page at the LOWiSCORE');
    for (const w of ['Meal from {n}: {d}.', 'Mahlzeit von {n}: {d}.', 'Comida de {n}: {d}.']) assert.ok(c.includes(w), w);
    assert.match(c, /pb\.indexOf\(' lm-card'\)>=0\?' lm-post':''/);
    assert.match(c, /LowiCommunity\.whoLine=uid=>uid\?postWho\(String\(uid\)\):''/, 'the line lives on for the person page');
    assert.match(c, /if\(W\.LowiMeal&&W\.LowiMeal\.open\)\{/, 'a tap opens the meal page');
    assert.match(c, /function openPerson\(id,name\)\{if\(!id\)return;if\(W\.LowiProfilePage&&W\.LowiProfilePage\.open&&!botOf\(id\)&&!blocked\(id\)\)return W\.LowiProfilePage\.open\(id,name\);/, 'a name opens the person page when it exists, else today\'s card');
    const fm = R('follow-meals.js');
    assert.ok(!/function chipFollow|function decorateMeal/.test(fm), 'no Recipe / Follow chips under chat photos');
    assert.match(fm, /#cmList \.fm-chips/, 'chips left from an older build are removed');
    const css = R('chat-meal-post.css');
    assert.match(css, /html:not\(\[data-tb-keep\]\) body #cmPaneChat#cmPaneChat#cmPaneChat#cmPaneChat #cmList \.cm-msg\.lm-post\{[^}]*background:#14303f!important/, 'the same glass card as a text post');
    assert.match(css, /\.cm-bub\.lm-card>\.cs-photo\{[^}]*aspect-ratio:1\/1/);
    // the details are written on the photo: one grid cell stack, the photo spans it, name and label sit at its bottom, the heart too
    assert.match(css, /\.cm-msg\.lm-post\{padding:0!important;overflow:hidden!important\}/, 'the photo fills the card edge to edge');
    assert.match(css, /\.cm-bub\.lm-card>\.cs-photo\{grid-row:1\/4;grid-column:1;/);
    assert.match(css, /\.cm-bub\.lm-card\{display:grid!important;[^}]*height:min\(calc\(\(100vw - 40px\) \* 16 \/ 9\),calc\(var\(--cml-h,460px\) - 14px\)\)!important/, 'the post fills the visible chat (screenshot format)');
    assert.match(css, /\.cm-bub\.lm-card>\.cs-by\{grid-row:2;grid-column:1;/);
    assert.match(css, /\.cm-bub\.lm-card>\.lm-band\{grid-row:3;grid-column:1;/);
    assert.match(css, /\.cm-bub\.lm-card>\.cm-rx\{grid-row:1\/4;grid-column:1;justify-self:end;align-self:end;/);
    assert.match(css, /\.cm-bub\.lm-card>\.cs-photo::after\{[^}]*linear-gradient/, 'a soft dark fade so white type reads');
});

test('the meal page markup: photo, name, who made it, LOWiSCORE, Recipe / Save / Share, numbers, plate, recipe, tip', () => {
    const md = { v: 1, name: 'Garlic chicken', lvl: 'low', net: 6, verdict: 'JA', items: [{ name: 'Chicken', portion: '180 g', v: 'JA' }, { name: 'Corn', v: 'SELTEN' }], total: { kcal: 534, carbs: 9, protein: 52, fiber: 3, fat: 28 } };
    const post = { id: 'p1', uid: 'u1', by: 'Lena', face: '<i class="f"></i>', src: 'https://x.supabase.co/a.jpg', title: 'Garlic chicken', lvl: 'low', md, level: 4 };
    const h = MD.pageHTML(post, { l: 'en', canFollow: true });
    const order = ['lm-top', 'lm-hero', 'lm-title', 'lm-by', 'data-lm-score', 'lm-acts', 'lm-nums', 'lm-plate', 'lmRecH', 'lm-tip'].map(k => h.indexOf(k));
    assert.ok(order.every(i => i > 0) && order.every((v, i) => !i || v > order[i - 1]), 'read top to bottom in this order: ' + order);
    assert.match(h, /<img alt="" decoding="async" src="https:\/\/x\.supabase\.co\/a\.jpg">/);
    assert.match(h, /<h1 class="lm-title">Garlic chicken<\/h1>/);
    assert.match(h, /<small>Level 4<\/small>/); assert.ok(!/ ago/.test(h), 'no time (no timestamps in the chat world, 13 Dec 2026)');
    assert.match(h, /data-lm="follow" aria-pressed="false"/);
    // changed 20 Dec 2026 (score-pct): the percent, its one line, and the food that pulls it down with a safer one
    assert.match(h, /<p class="lm-k">LOWiSCORE<\/p><span class="la la-m la-hi"[^>]*data-pct="9\d"/);
    assert.match(h, /<p class="lm-mean" aria-hidden="true">of this plate is insulin-friendly<\/p><p class="lm-downk">Brings the % down<\/p><ul class="lm-flags"><li class="lm-flag">/);
    for (const k of ['recipe', 'save', 'share']) assert.match(h, new RegExp('class="lm-act[^"]*" data-lm="' + k + '"'));
    assert.match(h, /<b>≈530<\/b><small>kcal<\/small>/);
    assert.match(h, /<li class="lm-v-selten"><i aria-hidden="true"><\/i><span>Corn<\/span><\/li>/);
    for (const l of ['de', 'es']) for (const k of Object.keys(MD.PAGE.en)) assert.ok(MD.PAGE[l][k], l + '.' + k);
    assert.ok(MD.pageHTML(post, { l: 'de' }).includes('>' + MD.pt('recipe', 'de') + '<'));
});

test('the meal page states: no numbers, your own (Fix the name), a visitor (no Follow / Save, one invitation), hostile text', () => {
    const own = MD.pageHTML({ id: 'p', uid: 'me', by: 'Me', src: 'https://x/a.jpg', title: 'Toast', lvl: 'mid', mine: true }, { l: 'en', fix: true, canFollow: false });
    assert.match(own, /data-lm="fix"/); assert.match(own, /<section class="lm-fixbox" hidden>/); assert.ok(!own.includes('data-lm="follow"'));
    assert.match(own, /class="lm-why lm-none">No numbers/, 'an older post says in words that it has no numbers'); assert.ok(!own.includes('lm-nums'));
    const pub = MD.pageHTML({ id: 'p', uid: 'u', by: 'Ana', src: 'https://x/a.jpg', title: 'Soup', lvl: 'low' }, { l: 'en', public: true, canFollow: true, fix: true });
    assert.ok(!pub.includes('data-lm="save"') && !pub.includes('data-lm="follow"') && !pub.includes('data-lm="fix"'));
    assert.match(pub, /<a class="lm-cta-b" data-lm="get" href="https:\/\/lowispike\.com\/">/, 'our own domain, never the GitHub address');
    const bad = MD.pageHTML({ id: 'p', by: '<b>x</b>', src: 'javascript:alert(1)', title: '<img src=x onerror=alert(1)>', lvl: 'low' }, { l: 'en' });
    assert.ok(!bad.includes('<img src=x') && !bad.includes('<b>x</b>') && !bad.includes('javascript:'));
    assert.ok(!bad.includes('data-lm="share"'), 'no share without a real photo');
    assert.match(MD.followHTML(true, 'Tom', 'en'), /class="lm-pill lm-follow on" data-lm="follow" aria-pressed="true" aria-label="[^"]*Tom/);
});

test('the recipe box: skeleton while written, list + steps + shopping list, honest messages otherwise', () => {
    assert.match(MD.recipeHTML(null, { l: 'en', state: 'loading' }), /class="lm-skel" role="status"/);
    const r = MD.recipeHTML({ ing: [{ n: 'Chicken', q: '2' }, { n: '<x>', q: '' }], steps: ['Fry.', 'Serve.'] }, { l: 'en' });
    assert.match(r, /<li><span>Chicken<\/span><b>2<\/b><\/li>/); assert.ok(r.includes('&lt;x&gt;'));
    assert.equal((r.match(/<li>/g) || []).length, 4); assert.match(r, /data-lm="shop"/);
    assert.match(MD.recipeHTML({ ing: [{ n: 'a' }], steps: [] }, { l: 'en', onList: true }), /data-lm="shop" disabled/);
    assert.ok(!MD.recipeHTML({ ing: [{ n: 'a' }] }, { l: 'en', public: true }).includes('data-lm="shop"'), 'a visitor gets no shopping list');
    assert.ok(MD.recipeHTML({ ing: [{ n: 'a' }], foodsOnly: true }, { l: 'en' }).includes(MD.pt('foodsOnly', 'en')));
    for (const s of ['offline', 'limit', 'gone', 'visitor', 'none']) assert.match(MD.recipeHTML(null, { l: 'de', state: s }), /class="lm-recmsg" role="status"><p>[^<]+<\/p>/, s);
    assert.match(MD.recipeHTML(null, { l: 'en', state: 'offline' }), /data-lm="retry"/);
});

test('LowiMeal: its own name in meal-detail.js (the old details sheet keeps open()), one step back, above the page it came from', () => {
    const js = R('meal-detail.js');
    assert.match(js, /function openPage\(post, opts\)/);
    assert.match(js, /root\.LowiMeal = \{ open: openPage, close:/);
    assert.match(js, /root\.LowiMealDetail = \{ open, openPost,/);
    assert.match(js, /S\.push\('meal:' \+ id, \(\) => close\(pg, true\)/, 'the shared back list: the round Back, the phone\'s Back, Escape');
    assert.match(js, /pg\.setAttribute\('data-lowi-page', 'meal'\); pg\.setAttribute\('data-rda', 'skip'\);/);
    assert.match(js, /querySelectorAll\('\.lm-page,\[data-lowi-page\],\.r2-ov\.on:not\(\.off\)'\)/, 'above an R2 sheet such as the Following page');
    assert.match(js, /u\.classList\.add\('lm-under'\)/, 'the pages under it step out of the way of the round Back');
    const css = R('meal-detail.css');
    assert.match(css, /\.lm-under\{visibility:hidden!important\}/);
    assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\s*\.lm-page,\.lm-page\.lm-out\{transform:none!important/);
    assert.match(css, /--lm-acc:var\(--nm-accent,#6fe2d2\)/, 'the app\'s own teal for the primary buttons');
    /* in node (no page) the old sheet still opens */
    global.window = global; global.LowiMealDetailCore = MD; let opened = null;
    global.LowiR2 = { sheet: h => { opened = h; return { querySelector: () => null, setAttribute() {} }; } };
    global.CustomEvent = class { constructor(n, o) { this.detail = o && o.detail; } }; global.dispatchEvent = () => true;
    global.TRIBE = { post: () => ({ id: 'a', who: 'Tom', photo: 'https://x/p.jpg', meta: { spike: 'low', dish: 'Salmon bowl' } }) };
    delete require.cache[require.resolve('../meal-detail.js')]; require('../meal-detail.js');
    assert.notEqual(global.LowiMealDetail.open, global.LowiMeal.open);
    global.LowiMealDetail.openPost('a'); assert.ok(opened && opened.includes('Salmon bowl'));
    delete global.TRIBE; delete global.LowiR2;
});

test('the share picture: 1080 x 1920, name, photo, food name, LOWiSCORE, one numbers line, our link; a file name without the time', () => {
    assert.equal(PS.shareName('Hähnchen mit Joghurt!', new Date(2026, 11, 20, 9, 5)), 'lowispike-hahnchen-mit-joghurt-20261220.jpg');
    assert.equal(PS.shareName('', new Date(2026, 0, 2)), 'lowispike-meal-20260102.jpg');
    assert.equal(PS.linkText('https://lowispike.com/@ana/'), 'lowispike.com/@ana');
    assert.equal(PS.linkText(''), 'lowispike.com');
    assert.equal(PS.numsLine({ total: { kcal: 534, protein: 52, carbs: 9, fiber: 3 } }, 'en'), '≈ 530 kcal  ·  52 g protein  ·  6 g net carbs');
    assert.equal(PS.numsLine({ total: { kcal: 534 }, net: 4 }, 'de'), '≈ 530 kcal  ·  4 g Netto-KH');
    assert.equal(PS.numsLine(null, 'en'), '');
    const js = R('chat-post-save.js');
    assert.equal((js.match(/Wd = 1080, Ht = 1920/g) || []).length, 2, 'the old Save photo and the share picture');
    assert.match(js, /W\.LowiMealShare = \{ draw, share: shareMeal, text: shareText, fileName: shareName, numsLine \};/);
    assert.ok(!/github\.io/.test(js), 'our own domain only');
    const share = js.slice(js.indexOf('One 1080 x 1920 story picture'));
    assert.ok(!/bday|getHours/.test(share), 'no birthday, no time on the picture');
});

test('loaded once, cached offline, in the block before cave-gifts.js', () => {
    const html = R('index.html');
    // 20 Dec 2026 (lead): order, not exact neighbours, so later features can load in the same block.
    assert.ok(html.indexOf('<link rel="stylesheet" href="lowi-ampel.css?v=') > 0, 'lowi-ampel.css is loaded');
    assert.ok(html.indexOf('<script src="lowi-ampel.js?v=') > 0 && html.indexOf('<script src="lowi-ampel.js?v=') < html.indexOf('<script src="cave-gifts.js'), 'lowi-ampel.js loads before cave-gifts.js');
    assert.equal((html.match(/lowi-ampel\.js\?v=/g) || []).length, 1);
    assert.match(R('meal-detail-core.js'), /const amp = \(\) => \{ try \{ if \(root\.LowiAmpel\) return root\.LowiAmpel;/, 'looked up when drawn, so the load order does not matter');
    const sw = R('sw.js');
    assert.ok(sw.indexOf('STATIC.push("lowi-ampel.js", "lowi-ampel.css");') > 0 && sw.indexOf('STATIC.push("lowi-ampel.js", "lowi-ampel.css");') < sw.indexOf('STATIC.push("cave-gifts.js");'), 'cached offline before cave-gifts.js');
});

test('a name tap on the meal page brings the person page up above the meal page, even one that was parked under it', () => {
    const js = R('meal-detail.js');
    const k = js.slice(js.indexOf("if (k === 'profile')"), js.indexOf("if (k === 'follow')"));
    assert.ok(k.indexOf('LowiProfilePage.open(post.uid, post.by') > 0 && k.indexOf('LowiCommunity.openProfile(post.uid, post.by)') > k.indexOf('LowiProfilePage.open('), 'the person page first, the old card only without it');
    assert.match(k, /was = live\(\)/, 'sheets already up before the tap stay where they are');
    assert.match(k, /o\.classList\.remove\('lm-under'\)/, 'a parked person page this page had hidden is shown again');
    assert.match(k, /setProperty\('z-index', String\(z \+ 1\), 'important'\)/);
    assert.match(js, /function uncover\(e\) \{[^\n]*e\.lifted/, 'the lift ends with the page');
});
