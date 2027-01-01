// 20 Dec 2026 (builder score-pct). The owner: "let's not rate something red - insulin spike. Only % wise. So when one thing in the meal
// is not insulin safe it will single it out like a allergy which is replaced by an alternative that's safer & logically makes sense."
// and "when I click on a picture I wanna be able to swipe thru the rest easily."
// Pins: the LOWiSCORE percent (lowi-ampel.js), the singled-out food with its alternative (meal-detail-core.js), the list to swipe
// through on the meal page (meal-detail.js LowiMeal.open(post, {list})), and that every place the score shows changed together.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const A = require('../lowi-ampel.js');
const MD = require('../meal-detail-core.js');
const PS = require('../chat-post-save.js');
const T = (carbs, fiber, sugar) => ({ kcal: 500, carbs, fiber: fiber || 0, protein: 30, fat: 20, sugar: sugar || 0 });
const it = (name, v, portion) => Object.assign({ name, v }, portion ? { portion } : {});

test('the contract other builders use: pct(detail, lvl) is an integer 0..100 or null, html(x, {size}) draws it', () => {
    assert.equal(typeof A.pct, 'function'); assert.equal(typeof A.html, 'function'); assert.equal(typeof A.kcal, 'function'); assert.equal(typeof A.label, 'function'); assert.equal(typeof A.lang, 'function');
    for (const lvl of ['low', 'mid', 'high']) { const p = A.pct(null, lvl); assert.ok(Number.isInteger(p) && p >= 0 && p <= 100, lvl); }
    assert.equal(A.pct(null, ''), null); assert.equal(A.pct(undefined, undefined), null);
    assert.match(A.html(A.pct(null, 'low'), { size: 'xs' }), /^<span class="la la-xs la-hi" role="img" aria-label="LOWiSCORE 90 percent[^"]*" data-noi18n data-pct="90" style="--p:90"><i class="la-ring" aria-hidden="true"><\/i><b class="la-n" aria-hidden="true">90\u202f%<\/b><\/span>$/);
    assert.equal(A.html({ pct: 41 }, { size: 'xs' }), A.html(41, { size: 'xs' }));
    assert.equal(A.html(250), A.html(100), 'clamped'); assert.equal(A.html(-3), A.html(0));
    assert.equal(A.html(true), ''); assert.equal(A.html(''), ''); assert.equal(A.html([50]), '');
    assert.equal(A.text(86), '86\u202f%');
});

test('the same meal gives the same number every time, and the bands never cross: every low is above every mid, every mid above every high', () => {
    const plates = [null, { verdict: 'JA' }, { verdict: 'NEIN' }, { items: [it('a', 'JA'), it('b', 'NEIN')] }, { items: [it('a', 'NEIN')] }, { items: [it('a', 'JA')] }];
    const totals = [undefined, T(2), T(18, 2), T(35, 3), T(60, 2), T(140, 1, 90)];
    const all = { low: [], mid: [], high: [] };
    for (const lvl of ['low', 'mid', 'high']) for (const pl of plates) for (const tot of totals) {
        const md = pl || tot ? Object.assign({}, pl, tot ? { total: tot } : {}) : null;
        const p = A.pct(md, lvl); assert.equal(A.pct(md, lvl), p, 'deterministic');
        assert.ok(Number.isInteger(p) && p >= A.BANDS[lvl][0] && p <= A.BANDS[lvl][1], lvl + ' ' + JSON.stringify(md) + ' -> ' + p);
        all[lvl].push(p);
    }
    assert.ok(Math.min(...all.low) > Math.max(...all.mid) && Math.min(...all.mid) > Math.max(...all.high));
    assert.deepEqual(A.BANDS, { low: [80, 100], mid: [50, 79], high: [10, 49] });
});

test('inside a band: more everyday foods on the plate and fewer net carbs read higher; one food that is not an everyday choice never reads 100', () => {
    const lean = { total: T(6, 3), items: [it('Chicken', 'JA'), it('Salad', 'JA')] };
    const grapes = { total: T(6, 3), items: [it('Chicken', 'JA'), it('Salad', 'JA'), it('Grapes', 'NEIN')] };
    assert.ok(A.pct(lean, 'low') > A.pct(grapes, 'low'));
    assert.ok(A.pct(grapes, 'low') >= 80, 'one food does not turn a good plate into a bad one');
    assert.ok(A.pct({ total: T(0), items: [it('a', 'JA'), it('b', 'JA'), it('c', 'JA'), it('d', 'JA'), it('e', 'JA'), it('f', 'JA'), it('g', 'JA'), it('h', 'SELTEN')] }, 'low') <= 99);
    assert.ok(A.pct({ total: T(45, 2), items: [it('Chicken', 'JA'), it('Rice', 'NEIN')] }, 'high') > A.pct({ total: T(75, 2), items: [it('Chicken', 'JA'), it('Rice', 'NEIN')] }, 'high'), 'fewer carbs, higher');
    assert.ok(A.pct({ total: T(60, 2), items: [it('Chicken', 'JA'), it('Veg', 'JA'), it('Rice', 'NEIN')] }, 'high') > A.pct({ total: T(60, 2), items: [it('Rice', 'NEIN'), it('Bread', 'NEIN')] }, 'high'), 'more of the plate fine, higher');
    assert.equal(A.pct({ drink: true, total: T(30, 0, 30) }, 'high'), 10); assert.equal(A.pct({ drink: true }, 'low'), 10, 'a sugary drink is the bottom whatever the label says');
    assert.equal(A.pct({ items: [it('x', 'MAYBE'), it('y')] }, 'mid'), 65, 'foods without a rating count for nothing');
});

test('no letters, no red, no verdict word on a whole meal: in the module, its style and the three languages of the spoken label', () => {
    const js = R('lowi-ampel.js'), css = R('lowi-ampel.css');
    assert.ok(!/WORDS|STEPS|wordHTML|la-seg|la-is-/.test(js));
    for (const l of ['en', 'de', 'es']) assert.ok(!/spike|pico|not insulin|nicht insulin|no apto/i.test(A.label(20, l)), l);
    assert.ok(!/#ff5b4f|#d0473e|#e5484d|--amp-/i.test(css), 'no red in the style');
    /* the three tones are mint, honey and amber: none of them is red (red: R far above G) */
    for (const k of ['hi', 'mid', 'lo']) { const [r, g] = [1, 3].map(i => parseInt(A.COLORS[k].slice(i, i + 2), 16)); assert.ok(g >= r * 0.66, k + ' is not a red'); }
    assert.match(css, /--ls-hi: #5eead4; --ls-mid: #f3d37a; --ls-lo: #f4a864;/);
    assert.equal(A.COLORS.hi, '#5eead4'); assert.equal(A.COLORS.mid, '#f3d37a'); assert.equal(A.COLORS.lo, '#f4a864');
    assert.match(css, /\.la-ring \{[^}]*conic-gradient\(var\(--ls\) calc\(var\(--p, 0\) \* 1%\)/);
    for (const f of ['meal-detail.css', 'chat-meal-post.css', 'follow-meals.css']) assert.ok(!/--amp-|\.la-w\b|\.la-seg/.test(R(f)), f + ': nothing of the strip left');
});

test('the food that pulls the percent down is singled out with a safer one for THAT food, from the app\'s own table', () => {
    const FA = require('../food-assess-core.js');
    assert.equal(MD.altFor('Grapes', 'en'), 'Berries in a small handful');
    assert.equal(MD.altFor('Weintrauben', 'de'), 'Beeren, eine kleine Handvoll');
    assert.equal(MD.altFor('White rice', 'en'), FA.ALT.cauli_rice.en);
    assert.equal(MD.altFor('Arroz blanco', 'es'), FA.ALT.cauli_rice.es);
    assert.equal(MD.altFor('Spaghetti', 'de'), FA.ALT.veg_noodles.de);
    assert.equal(MD.altFor('Orange juice', 'en'), FA.ALT.whole_fruit.en);
    assert.equal(MD.altFor('Cola', 'en'), FA.ALT.sparkling_water.en);
    assert.equal(MD.altFor('French fries', 'en'), FA.ALT.crunchy_veg.en);
    assert.equal(MD.altFor('Tortilla chips', 'en'), FA.ALT.crunchy_veg.en, 'chips are a snack, not bread');
    assert.equal(MD.altFor('Brötchen', 'de'), FA.ALT.protein_breakfast.de);
    assert.equal(MD.altFor('Pizza', 'en'), FA.ALT.legumes_portion.en, 'not "eggs instead of bread" for a pizza');
    assert.equal(MD.altFor('Honey', 'en'), FA.ALT.plain_version.en);
    assert.equal(MD.altFor('Schnitzel', 'de'), 'Dasselbe, gegrillt statt paniert');
    assert.equal(MD.altFor('Oatmeal', 'en'), FA.ALT.yoghurt_nuts.en);
    assert.equal(MD.altFor('Chicken', 'en'), '', 'an everyday food needs no alternative');
    assert.equal(MD.altFor('', 'en'), ''); assert.equal(MD.altFor(null), '');
    /* never the catch-all that says nothing about the food */
    for (const n of ['Grapes', 'Banana', 'Mango', 'Couscous', 'Quinoa', 'Pizza', 'Schnitzel', 'Milk', 'Apple', 'Sweet corn', 'Lentils']) for (const l of ['en', 'de', 'es']) { const a = MD.altFor(n, l); assert.ok(a && a !== FA.ALT.whole_food_choice[l], n + ' ' + l); }
});

test('flags: at most the two worst foods (NEIN before SELTEN), nothing when everything is fine, a line for a food this phone does not know', () => {
    const d = { items: [it('Chicken', 'JA'), it('Lentils', 'SELTEN'), it('White rice', 'NEIN', '200 g'), it('Grapes', 'NEIN'), it('Cola', 'NEIN')] };
    const f = MD.flags(d, 'en');
    assert.deepEqual(f.map(x => x.name), ['White rice', 'Grapes']); assert.equal(f[0].portion, '200 g'); assert.ok(f.every(x => x.alt));
    assert.deepEqual(MD.flags({ items: [it('Lentils', 'SELTEN'), it('Rice', 'NEIN')] }, 'en').map(x => x.name), ['Rice', 'Lentils']);
    assert.deepEqual(MD.flags({ items: [it('Chicken', 'JA'), it('Salad', 'JA'), it('Bread')] }, 'en'), []);
    assert.deepEqual(MD.flags(null, 'en'), []); assert.deepEqual(MD.flags({}, 'en'), []);
    assert.equal(MD.flagsHTML({ items: [it('Chicken', 'JA')] }, 'en'), '');
    const FA = require('../food-assess-core.js');
    assert.equal(MD.flags({ items: [it('Zorbleflux', 'NEIN')] }, 'de')[0].alt, FA.ALT.legumes_portion.de);
    const h = MD.flagsHTML({ items: [it('<b>Grapes</b>', 'NEIN', '1 handful')] }, 'en');
    assert.ok(!h.includes('<b>Grapes</b>') && h.includes('&lt;b&gt;Grapes&lt;/b&gt;<small>1 handful</small>'), 'escaped');
});

test('the meal page score block: the percent, one short line, the singled-out food, plain carbs; no spike wording, in three languages', () => {
    const md = { v: 1, lvl: 'high', bs: 'high', net: 68, verdict: 'NEIN', rule: 'glucose.high', drink: false, items: [it('Chicken', 'JA', '150 g'), it('White rice', 'NEIN', '200 g'), it('Broccoli', 'JA')], total: T(72, 4, 6) };
    const post = { id: 'p1', uid: 'u1', by: 'Lena', src: 'https://x.supabase.co/a.jpg', title: 'Rice bowl', lvl: 'high', md };
    for (const l of ['en', 'de', 'es']) {
        const h = MD.pageHTML(post, { l }), s = h.slice(h.indexOf('data-lm-score'), h.indexOf('class="lm-acts"'));
        assert.match(s, /<span class="la la-m la-lo" role="img"[^>]*data-pct="\d+"/, l);
        assert.ok(s.includes('<p class="lm-mean" aria-hidden="true">' + MD.pt('mean', l) + '</p>'), l);
        assert.ok(s.includes('<p class="lm-downk">' + MD.esc(MD.pt('down', l)) + '</p>'), l);
        assert.ok(s.includes('<em>' + MD.pt('swap', l) + '</em> ' + MD.altFor('White rice', l)), l);
        assert.equal((s.match(/class="lm-flag"/g) || []).length, 1);
        assert.ok(!/spike|Spike|pico|not insulin|nicht insulin|no apto|LOWiSPIKE-Wahl|LOWiSPIKE choice/i.test(h.replace(/LOWiSPIKE<|Get LOWiSPIKE|lowispike\.com/g, '')), l + ': no verdict on the whole meal');
        assert.ok(s.includes(MD.t('whyLow', l, { net: 68 }).replace(/\.$/, '')), l + ': the carbs in plain words');
        assert.ok(MD.pt('mean', l).length <= 42 && MD.pt('down', l).length <= 22, l + ': short');
    }
    for (const k of ['mean', 'down', 'swap', 'prev', 'next', 'count', 'grill']) for (const l of ['en', 'de', 'es']) assert.ok(MD.PAGE[l][k], l + '.' + k);
    /* a plate where everything is fine: no amber row; its tip stays */
    const ok = MD.pageHTML({ id: 'p2', by: 'A', src: 'https://x/a.jpg', title: 'Salad', lvl: 'low', md: { lvl: 'low', net: 4, verdict: 'JA', items: [it('Chicken', 'JA')], total: T(6, 2) } }, { l: 'en' });
    assert.ok(!ok.includes('lm-flag') && !ok.includes('lm-downk') && ok.includes('class="lm-tip"'));
    const css = R('meal-detail.css');
    assert.match(css, /\.lm-page \.lm-flag\{[^}]*background:rgba\(244,168,100,\.10\);border:1px solid rgba\(244,168,100,\.34\)\}/, 'quiet amber');
    assert.match(css, /\.lm-page \.lm-plate li\.lm-v-nein i\{background:var\(--ls-lo,#f4a864\)\}/, 'the dots on the plate list: amber, never red');
    assert.ok(!css.includes('.lm-word'), 'the word beside the strip is gone');
});

test('the pager under the photo: "3 / 17" between two arrows, only with a list; the ends are disabled', () => {
    assert.equal(MD.navHTML(0, 0, 'en'), ''); assert.equal(MD.navHTML(1, 1, 'en'), ''); assert.equal(MD.navHTML(5, 3, 'en'), '');
    const n = MD.navHTML(3, 17, 'en');
    assert.match(n, /^<div class="lm-nav" role="group" aria-label="Meal 3 of 17"><button type="button" class="lm-nb lm-prev" data-lm="prev" aria-label="Previous meal">/);
    assert.match(n, /<b class="lm-count"><span aria-hidden="true">3 \/ 17<\/span><i class="lm-sr">Meal 3 of 17<\/i><\/b><button type="button" class="lm-nb lm-next" data-lm="next" aria-label="Next meal">/);
    assert.match(MD.navHTML(1, 4, 'de'), /data-lm="prev" aria-label="Vorherige Mahlzeit" disabled>/); assert.ok(!/data-lm="next"[^>]* disabled/.test(MD.navHTML(1, 4, 'de')));
    assert.match(MD.navHTML(4, 4, 'es'), /data-lm="next" aria-label="Comida siguiente" disabled>/);
    const post = { id: 'p', by: 'L', src: 'https://x/a.jpg', title: 'Soup', lvl: 'low' };
    const h = MD.pageHTML(post, { l: 'en', pos: 2, total: 5 });
    assert.ok(h.indexOf('lm-hero') < h.indexOf('lm-nav') && h.indexOf('lm-nav') < h.indexOf('lm-title'), 'under the photo, never on it');
    assert.ok(!MD.pageHTML(post, { l: 'en' }).includes('lm-nav'), 'without a list the page is as before');
});

test('LowiMeal.open(post, {list}): one page, one entry in the back list, swipe / arrows / keyboard, Reduce Motion without a slide', () => {
    const js = R('meal-detail.js');
    assert.match(js, /let list = \(Array\.isArray\(opts\.list\) \? opts\.list : \[\]\)\.filter\(x => x && typeof x === 'object' && \(x\.src \|\| x\.title\) && x\.id != null\);/);
    assert.match(js, /if \(idx < 0\) \{ list = \[post\]\.concat\(list\); idx = 0; \}/, 'the opened meal is always in the list');
    assert.match(js, /if \(list\.length < 2\) \{ list = \[post\]; idx = 0; \}/, 'without a list: as before');
    assert.match(js, /const e = \{ id, key: 'meal:' \+ id, el: pg,/, 'the back list entry keeps the id the page was opened with');
    assert.equal((js.match(/S\.push\('meal:' \+ id/g) || []).length, 1, 'pushed once: a swipe never adds a Back step');
    assert.ok(!/go\(e[^\n]*\n?[^\n]*S\.push/.test(js.slice(js.indexOf('function go(e, dir'), js.indexOf('function swipeable'))));
    assert.match(js, /S\.top\(\)\.id === e\.key\) S\.back\(\); else close\(e\.el\); return; \}/, 'Back closes the page whatever meal is shown');
    assert.match(js, /if \(k === 'prev' \|\| k === 'next'\) \{ go\(e, k === 'next' \? 1 : -1, 0, k\); return; \}/);
    assert.match(js, /if \(ev\.key !== 'ArrowLeft' && ev\.key !== 'ArrowRight'\) return;/);
    assert.match(js, /typing\(ev\.target\) \|\| P\.pages\[P\.pages\.length - 1\] !== e\) return;/, 'not while typing, only the page on top');
    assert.match(js, /if \(e\.onKey\) D\.removeEventListener\('keydown', e\.onKey, true\);/, 'the key listener leaves with the page');
    assert.match(js, /if \(reduced\(\)\) \{ stopAnim\(e\); swap\(\); setX\(e, 0\); return true; \}/, 'Reduce Motion: no slide');
    assert.match(js, /if \(reduced\(\)\) return;\n\s*let x = g\.base \+ dx;/, 'Reduce Motion: the page does not follow the finger either');
    assert.match(js, /if \(ev\.clientX < 24\) return;/, 'the left edge stays the phone\'s Back swipe');
    assert.match(js, /if \(none\) x \*= 0\.3;/, 'the first and the last meal resist');
    assert.match(js, /g\.lock = Math\.abs\(dx\) > Math\.abs\(dy\) \* 1\.3 \? 'x' : 'y';/, 'up and down stays scrolling');
    assert.match(js, /requestAnimationFrame\(step\)/, 'a spring in rAF (it can be caught mid-flight), no CSS transition');
    assert.match(js, /step: dir => \{ const e = P\.pages\[P\.pages\.length - 1\]; return e \? go\(e, dir > 0 \? 1 : -1, 0\) : false; \}, where: \(\) =>/);
    assert.match(R('meal-detail.css'), /\.lm-page\.lm-many,\.lm-page\.lm-many \.lm-scroll,\.lm-page\.lm-many \.lm-scroll \*\{touch-action:pan-y pinch-zoom\}/);
});

test('the callers hand over their list: the chat (this person\'s meal photos, newest first) and the Following page', () => {
    const c = R('community-chat.js');
    assert.match(c, /const pg=W\.LowiMeal\.open\(postOf\(m,ph\),\{at:at\|\|'',fix:fixOf\(m,ph\),list,per:post=>/);
    assert.match(c, /messages\(\)\.forEach\(x=>\{if\(!x\|\|String\(x\.uid\|\|''\)!==String\(m\.uid\|\|''\)\|\|x\.deleted\|\|botMeal\(x\)\)return;/, 'the same person, no bot recipes');
    assert.match(c, /list\.reverse\(\);/, 'newest first');
    assert.match(c, /st=A&&A\.of\?A\.of\(d,ml\.lvl,ml\.name\):null/); /* of() since 1 Jan 2027: the percent, or 'snack' for one plain food */ assert.ok(!/A\.step\(|st\.word|st\.step/.test(c));
    assert.match(c, /st!=null\?A\.label\(st,l\)\+'\.':''/, 'the spoken label of the photo says the percent');
    const fm = R('follow-meals.js');
    assert.match(fm, /const list = \(feed\.list \|\| \[\]\)\.filter\(x => x && x\.id && x\.src\)\.map\(post\);\n\s*return W\.LowiMeal\.open\(post\(c\), \{ list \}\);/);
    assert.ok(!/A\.step\(|fm-pill|levelKey/.test(fm), 'no verdict pill on the Following page');
    assert.ok(!R('follow-meals.css').includes('.fm-pill'));
    assert.match(R('meal-detail.js'), /A\.of\(o\.detail, o\.ctx\.lvl\)/, 'For You: the same percent, or Snack');
});

test('the share picture and its text carry the percent: a ring, the number, the name; no letters', () => {
    const js = R('chat-post-save.js');
    assert.match(js, /const st = A && A\.of \? A\.of\(post\.md, post\.lvl, post\.title\) : null;\n\s*if \(st === 'snack'\) \{[^\n]*\n\s*else if \(st != null\) \{/);
    assert.match(js, /col = A\.COLORS\[A\.tone\(st\)\]/); assert.match(js, /g\.arc\(cx, sy, r, -Math\.PI \/ 2, -Math\.PI \/ 2 \+ Math\.PI \* 2 \* Math\.min\(1, st \/ 100\)\)/);
    assert.ok(!/A\.STEPS|A\.step\(|st\.word|st\.step|COLORS\[k\]\.seg/.test(js));
    assert.match(js, /st != null \? A\.NAME \+ ' ' \+ A\.text\(st\) : ''/);
    assert.equal(typeof PS.numsLine, 'function');
});
