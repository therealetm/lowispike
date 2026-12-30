'use strict';
/* 30 Dec 2026, the owner on his iPhone: "when opening the app, it takes too long for the app to open, and then it flashes, it opens, but
   then it flashes black, and then it flashes ... So remove that weird animation transition from the app completely, anywhere, you know,
   so that opening the app is smooth and extremely fast. You know, you click and it's opened ... Sometimes going from room to room, from
   interface to interface, also takes too long, like 1 second. That's unacceptable. Fix that."
   What made it slow: style rules that asked the whole page a question (html:has(...) .x) made the browser work the look of the whole app
   out again after every small change. What flashed: the app loading itself again in view. What was in the way: fades of tabs, pages and
   sheets. This file keeps all three from coming back. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = R('index.html'), noC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const files = d => fs.readdirSync(path.join(root, d)).filter(f => /\.(css|js)$/.test(f)).map(f => (d === '.' ? f : d + '/' + f));

/* every selector with :has() whose question is asked of the page itself and whose answer changes something INSIDE it */
function broad(text) {
    const out = [];
    for (const m of noC(text).matchAll(/(?:^|[\s,}'"`(])((?:html|body|:root|#app|#main|#tab-[a-z]+|\.tab)(?:[.#:\[][^\s,{>~+()]*(?:\([^()]*\))?)*?):has\(/g)) {
        let i = m.index + m[0].length, d = 1; const from = i;
        while (i < m.input.length && d) { if (m.input[i] === '(') d++; else if (m.input[i] === ')') d--; i++; }
        const q = m.input.slice(from, i - 1).trim(), rest = m.input.slice(i, i + 200), own = /^(?:[.:#\[][^\s,{>~+]*)*\s*[,{]/.test(rest);
        if (q.startsWith('>')) continue;   /* asked of its direct children only: cheap */
        if (own) continue;                 /* the answer changes only that element itself */
        out.push(m[1] + ':has(' + q + ')' + rest.split(/[,{]/)[0]);
    }
    return out;
}
test('no style rule asks the whole page a question to change something inside it (that made every tap 10 to 50 times slower)', () => {
    assert.deepEqual(broad('html:has(#sheetwrap.open) .x{color:red}').length, 1, 'the check itself sees one');
    assert.deepEqual(broad('html.a:not(#_):has(.b) .x{}').length, 1); assert.deepEqual(broad('#tab-home:has(#y){} body:has(> .z) .x{}'), []);
    const bad = [];
    for (const f of [...files('.'), ...files('studio')]) for (const x of broad(R(f))) bad.push(f + ': ' + x);
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) for (const x of broad(m[1])) bad.push('index.html: ' + x);
    assert.deepEqual(bad, [], 'use a mark on <html> (page-flags.js) or ask a small box');
});

/* ---------- page-flags.js ---------- */
function flags() {
    const cl = init => { const s = new Set(init); return { contains: c => s.has(c), toggle: (c, on) => { on ? s.add(c) : s.delete(c); changes.push(c); }, add: c => s.add(c), remove: c => s.delete(c), s }; };
    const changes = [], els = {}, obs = [], body = { children: [] }, H = { classList: cl([]) };
    const mk = (id, c, parent) => (els[id] = { id, classList: cl(c || []), parentNode: parent || null });
    const D = { documentElement: H, body, readyState: 'complete', getElementById: id => els[id] || null, querySelectorAll: s => { assert.equal(s, 'body > .r2-ov'); return Object.values(els).filter(e => e.classList.contains('r2-ov') && e.parentNode === body); }, addEventListener() {} };
    const W = { MutationObserver: function (f) { this.f = f; this.observe = (e, o) => obs.push({ e, o, f }); }, WeakSet, Set };
    W.window = W; W.document = D;
    for (const id of ['lwBX', 'secX', 'sheetwrap', 'sheet', 'tab-foryou', 'lsCart', 'lcShop', 'spWorld']) mk(id);
    mk('page1', ['r2-ov', 'r2-page'], body);
    vm.runInNewContext(R('page-flags.js'), W);
    return { els, H, obs, body, changes, on: c => H.classList.contains(c), read: () => { changes.length = 0; W.LowiFlags.read(); return changes.slice(); } };
}
test('what is open is kept as marks on <html>, and a mark is only touched when it really changes', () => {
    const p = flags(), el = p.els;
    assert.deepEqual(p.read(), [], 'nothing open, nothing touched');
    el.lwBX.classList.add('on'); assert.deepEqual(p.read(), ['on-back']); el.lwBX.classList.add('bx-aside'); p.read(); assert.ok(!p.on('on-back'), 'the Back that steps aside does not count');
    el.sheetwrap.classList.add('open'); p.read(); assert.ok(p.on('on-sheet') && !p.on('on-sheetpage')); el.sheet.classList.add('lw-page'); p.read(); assert.ok(p.on('on-sheetpage'));
    el.sheetwrap.classList.remove('open'); assert.deepEqual(p.read().sort(), ['on-sheet', 'on-sheetpage'], 'both go together');
    el['tab-foryou'].classList.add('active'); el.lsCart.classList.add('open'); p.read(); assert.ok(p.on('on-comm') && p.on('on-list'));
    el.page1.classList.add('on'); p.read(); assert.ok(p.on('on-r2page')); el.page1.classList.add('off'); p.read(); assert.ok(!p.on('on-r2page'), 'on its way out: gone');
    assert.deepEqual(p.read(), []);
});
test('it watches single elements and the children of the body, never the whole page', () => {
    const p = flags(); assert.ok(p.obs.length >= 9);
    for (const o of p.obs) { assert.ok(!o.o.subtree, 'no subtree'); if (o.o.attributes) assert.deepEqual([...o.o.attributeFilter], ['class']); }
    assert.equal(new Set(p.obs.map(o => o.e)).size, p.obs.length, 'and each of them once');
});

/* ---------- instant.css ---------- */
test('tabs, pages, sheets and what lies behind them have no way in and no way out; tidying up on the end of a motion still works', () => {
    const c = noC(R('instant.css'));
    assert.match(c, /@layer lw-instant \{/, 'a layer: its !important wins over every other file');
    for (const s of ['#app', '.tab', '#sheetwrap', '#sheet', '.r2-ov', '.r2-scrim', '.r2-sh', '.lw-bx', '.bs-ov', '.csh-sheet', '.cr-ov', '.co-ov', '.lm-page', '.ig-page', '.ld-sheet', '#lcShop', '#lsCart', '.wa-panel', '#whToday', '#rdWard', '.cg-thread', '.rm-view', '.rm-tabs .rm-tab', '.st-page'])
        assert.ok(c.includes(s + ',') || c.includes(s + ')'), s);
    assert.match(c, /animation-duration: \.01ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;/);
    assert.match(c, /transition-duration: \.01ms !important; transition-delay: 0s !important;/);
    assert.doesNotMatch(c, /(animation|transition): none/, 'the end events still have to come: several modules tidy up on them');
    assert.match(c, /\.r2-ov\.off \{ visibility: hidden !important; pointer-events: none !important; \}/, 'a closed page is gone for eye and finger at once');
    assert.doesNotMatch(c, /#rdDock|#cmList|canvas|\.bw3|\.sjd/, 'what moves on purpose inside a screen is not touched');
});
test('the Studio\'s own pages do not fade in either', () => {
    const s = noC(R('studio/st.css')); assert.match(s, /\.st-page\{position:fixed/); assert.doesNotMatch(/\.st-page\{[^}]*\}/.exec(s)[0], /animation|transition|opacity/);
});
test('the light behind the tabs is where you tapped at once; only a finger that drags it lets it run home', () => {
    const j = R('liquid-glass.js'), i = j.indexOf('function slide('); assert.ok(i > 0);
    assert.match(j.slice(i, i + 900), /\|\| !startDx \|\| [^{]*\{ clearSlide\(\);[^}]*return/);
});

/* ---------- loaded, and offline too ---------- */
test('the three files are part of the page and of the phone\'s own copy, the marks before the app\'s first script that needs them', () => {
    const sw = R('sw.js');
    for (const f of ['launch-shot.js', 'page-flags.js', 'instant.css']) { assert.ok(new RegExp('(?:src|href)="' + f.replace('.', '\\.') + '\\?v=\\d{8}-\\d{6}"').test(html), f + ' in the page'); assert.ok(sw.includes('"' + f + '"'), f + ' offline'); }
    assert.ok(html.indexOf('page-flags.js?v=') < html.indexOf('</body>'));
});
test('nothing in the page loads itself again while somebody looks', () => {
    const upd = html.slice(html.indexOf('async function checkUpdate(force)'), html.indexOf('function doUpdate('));
    assert.equal((upd.match(/location\.(?:reload|replace|assign)|location\.href\s*=/g) || []).length, 1, 'one place');
    assert.match(upd, /function awayLoad\(\)\{ const b = readyBuild; if \(!b \|\| updating \|\| document\.visibilityState !== "hidden"/, 'and only out of sight');
    assert.doesNotMatch(R('sw.js'), /clients\.[^;]*navigate\(/, 'the worker does not do it either');
});
