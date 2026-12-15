/* 15 Dec 2026, from the owner's own iPhone screenshots (German UI) of the ask screen ("Sag Misty etwas", jelly-talk.js openForm):
   - the title read "g Misty etwas": a round Back sat on it. The clear sheet under the field (#jtScrim, full screen) was taken for a
     window without a close by the shared "Back everywhere" helper (index.html rdA), which gave it a Back (.rdA-back); the round
     top-left Back (bottom-close.js #lwBX) then stood in for it, and its X was taken over too (visible, .jt-cell is opacity:1!important,
     but it could not be tapped);
   - two text fields at once: the ask field at the top and the Home bar's "Mit Misty reden" at the bottom (iOS even showed its field
     arrows);
   - a big glass bubble of her world (her pearl, jelly-things.js) sat on her tentacles: nearer to you than her it drew at 71, over her;
   - her chatter could start over her page (.cf-ov), her card (.evc-ov) and the evolution moment (#lhEvolution).
   Now: one field while asking (html.jt-asking hides the Home bar's field row), the X is its only way out, the title never under a
   Back, the phone's Back closes it as one step, nothing of her world draws over her, and she is quiet over her page, card and
   evolution. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('jelly-talk.js'), code = src.replace(/\/\*[\s\S]*?\*\//g, '');
const fn = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = s.indexOf('{', i); for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return s.slice(i, j + 1); };

/* ---------- a stand-in page that can open the field (jelly-talk.js runs as in the app) ---------- */
function page(o) {
    o = o || {}; let clock = 0, rafs = [], timers = [], ticks = []; const lis = {}, store = {}, blockers = new Set(o.blockers || []);
    let seed = o.seed || 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const el = tag => { const e = { tag, children: [], style: { setProperty() { } }, _c: new Set(), _l: {}, _a: {}, _q: {}, hidden: false, isConnected: true, offsetWidth: 120, offsetHeight: 44, _t: '', value: '',
        classList: { add: c => e._c.add(c), remove: c => e._c.delete(c), contains: c => e._c.has(c), toggle: (c, on) => { if (on) e._c.add(c); else e._c.delete(c); } },
        addEventListener: (t, f) => { (e._l[t] = e._l[t] || []).push(f); }, setAttribute(k, v) { e._a[k] = String(v); }, getAttribute: k => (k in e._a ? e._a[k] : null),
        appendChild: c => { e.children.push(c); c.isConnected = true; return c; }, remove() { e.isConnected = false; },
        querySelector: sel => e._q[sel] || (e._q[sel] = el('q:' + sel)), focus() { doc.activeElement = e; }, blur() { }, closest: () => null,
        getBoundingClientRect: () => ({ top: 0, bottom: 60, left: 0, right: 300, width: 300, height: 60 }),
        fire: (t, ev) => (e._l[t] || []).forEach(f => f(Object.assign({ preventDefault() { }, stopPropagation() { }, target: e }, ev || {}))) };
        Object.defineProperty(e, 'textContent', { get: () => e._t, set: v => { e._t = String(v); e.children = []; } }); return e; };
    const home = { on: true, holo: false, out: false, mode: 'rest', form: o.form || 0 };
    const doc = { hidden: false, documentElement: el('html'), head: el('head'), body: el('body'), _ids: {}, activeElement: null,
        getElementById: id => doc._ids[id] || null, createElement: el, querySelector: sel => ([...blockers].some(b => sel.split(',').map(s => s.trim()).includes(b)) ? el('blocker') : null),
        addEventListener: (t, f) => { (lis[t] = lis[t] || []).push(f); } };
    const tabHome = el('div'); tabHome.classList.add('tab'); tabHome.classList.add('active'); doc._ids['tab-home'] = tabHome;
    const films = [];
    const win = { document: doc, LowiJellyHome: { state: () => Object.assign({}, home), px: () => ({ x: 195, y: 420, h: 120 }), cheer() { } },
        LowiJellyFilm: { can: () => true, label: () => 'Film', start: () => films.push(clock) },
        addEventListener() { }, matchMedia: () => ({ matches: false }) };
    const ctx = vm.createContext({ window: win, document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
        performance: { now: () => clock }, requestAnimationFrame: f => { rafs.push(f); return rafs.length; }, cancelAnimationFrame() { },
        setInterval: (f, ms) => { ticks.push({ f, ms, at: ms }); }, setTimeout: (f, ms) => { const t = { f, at: clock + (ms || 0) }; timers.push(t); return t; }, clearTimeout: t => { timers = timers.filter(x => x !== t); }, innerWidth: 390, innerHeight: 844, console });
    vm.runInContext('Math.random = __r;', Object.assign(ctx, { __r: rnd }));
    vm.runInContext(src, ctx);
    const talk = win.LowiJellyTalk; let lines = 0, count = 0;
    function step(ms) {
        for (let t = 0; t < ms; t += 50) {
            clock += 50;
            const due = timers.filter(x => x.at <= clock); timers = timers.filter(x => x.at > clock); due.forEach(x => x.f());
            const r = rafs; rafs = []; r.forEach(f => f());
            ticks.forEach(k => { if (clock >= k.at) { k.at += k.ms; k.f(); } });
            const c = talk.state().count; if (c !== count) { count = c; lines++; }
        }
    }
    const form = () => doc.body.children.filter(c => c.tag === 'form' && c.isConnected).pop() || null;
    const scrim = () => doc.body.children.filter(c => c.tag === 'div' && c._a.id === undefined && c.isConnected).find(c => c._a['data-rda'] === 'skip') || null;
    const asking = () => doc.documentElement.classList.contains('jt-asking');
    const fire = (t, target) => (lis[t] || []).forEach(f => f({ target: target || { closest: () => null } }));
    return { step, home, doc, win, talk, form, scrim, asking, fire, films, tabHome, blockers, lines: () => lines };
}

test('one field while asking: the Home bar field row is hidden (so it is also out of the focus order) and its tab row stays', () => {
    assert.match(src, /'html\.jt-asking #rdDock \.rd-bar\{display:none!important\}'/, 'the Home bar field row goes while the ask field is up');
    assert.doesNotMatch(src, /jt-asking[^']*rd-tabs/, 'the tab row is not hidden');
    const p1 = read('redesign-p1.js');
    assert.match(p1, /dock\.id = 'rdDock'/); assert.match(p1, /<form class="rd-bar"[^]*?<textarea class="rd-in"/, 'the hidden row is the one that holds the Home bar field');
    assert.match(p1, /<div class="rd-tabs" role="tablist">/, 'the tabs are their own row, outside .rd-bar');
    const open = fn(src, 'openForm');
    assert.ok(open.indexOf("H.classList.add('jt-asking')") > open.indexOf('host.appendChild(f); S.form = f;'), 'the class comes with the field');
    const p = page(); assert.strictEqual(p.asking(), false);
    p.talk.open(); assert.ok(p.form(), 'the field is open'); assert.strictEqual(p.asking(), true, 'one field: html.jt-asking');
    p.talk.open(); assert.strictEqual(p.doc.body.children.filter(c => c.tag === 'form').length, 1, 'never two ask fields');
});

test('the Home bar comes back on every close path: X, Escape, the phone Back, send, the example, film, a touch beside it, leaving Home', () => {
    const paths = {
        X: p => p.form().querySelector('.jt-x').fire('click'),
        Escape: p => p.form().fire('keydown', { key: 'Escape' }),
        send: p => { p.form().querySelector('input').value = 'tanz'; p.form().fire('submit'); },
        example: p => p.form().querySelector('.jt-ex').fire('click'),
        film: p => p.form().querySelector('.jt-row').children[0].fire('click'),
        'touch beside it': p => p.fire('pointerdown'),
        'left Home': p => { p.home.on = false; p.step(400); },
        'Home tab no longer active (a tab of the bar)': p => { p.tabHome.classList.remove('active'); p.step(400); },
        'the ride took her': p => { p.doc.documentElement.classList.add('lr-on'); p.step(400); },
        'the field taken away by someone else': p => { p.form().remove(); p.step(400); }
    };
    for (const [name, close] of Object.entries(paths)) {
        const p = page(); p.step(500); p.talk.open(); assert.strictEqual(p.asking(), true, name + ': open');
        close(p); p.step(100);
        assert.strictEqual(p.talk.state().form, false, name + ': the field is closed');
        assert.strictEqual(p.asking(), false, name + ': the Home bar field is back');
        assert.strictEqual(p.tabHome.classList.contains('active') || name.startsWith('Home tab'), true, name + ': one step, still on Home (no tab change from the field)');
        if (name === 'film') assert.strictEqual(p.films.length, 1, 'film: the film starts');
    }
    /* never a Home bar left hidden: a class without a field goes on the next beat */
    const q = page(); q.doc.documentElement.classList.add('jt-asking'); q.step(400); assert.strictEqual(q.asking(), false);
    assert.match(fn(src, 'closeForm'), /H\.classList\.remove\('jt-asking'\)/);
});

test('the title has room: no round Back is put over the ask screen, its X stays its one working way out', () => {
    const open = fn(src, 'openForm');
    /* the shared "Back everywhere" helper skips the clear sheet (it is not a window of its own) */
    assert.match(open, /const sc = D\.createElement\('div'\); sc\.setAttribute\('data-rda', 'skip'\); sc\.id = 'jtScrim';/);
    const idx = read('index.html'), skip = (idx.match(/var SKIP = '([^']+)'/) || [])[1] || '';
    assert.ok(skip.split(',').includes('[data-rda="skip"]'), 'index.html rdA honours data-rda="skip"');
    assert.match(idx, /function fullScreen\(el\) \{\s*if \(!\(el instanceof HTMLElement\) \|\| el\.matches\(SKIP\)\) return false;/);
    /* the round top-left Back does not take over its X (taken over, the X stayed visible but could not be tapped) */
    assert.match(open, /x\.setAttribute\('aria-label', tx\('x'\)\); x\.setAttribute\('data-no-bx', ''\); x\.addEventListener\('click', closeForm\);/);
    const bc = read('bottom-close.js'), never = (bc.match(/const NEVER = '([^']+)'/) || [])[1] || '';
    assert.ok(never.split(',').includes('[data-no-bx]'), 'bottom-close.js never takes a [data-no-bx] control');
    assert.match(src, /#jtForm \.jt-cell\{[^}]*opacity:1!important/, 'why it matters: the cells are always opaque, so a taken-over X would look alive');
    const p = page(); p.talk.open();
    assert.strictEqual(p.scrim() && p.scrim()._a['data-rda'], 'skip'); assert.strictEqual(p.form().querySelector('.jt-x')._a['data-no-bx'], '');
    /* and should a round Back still show (e.g. a stale back-stack entry), the title starts right of it, at every phone width */
    const rule = (src.match(/'html\.lw-bx-on #jtForm label\{margin-left:max\(16px,calc\(env\(safe-area-inset-left,0px\) \+ (\d+)px - 50vw \+ min\(47vw,(\d+)px\)\)\)\}'/) || []);
    assert.ok(rule[0], 'the title clears a round Back');
    const css = read('bottom-close.css'), bx = css.match(/\.lw-bx\{position:fixed;left:calc\(env\(safe-area-inset-left, 0px\) \+ (\d+)px\);[^}]*width:(\d+)px/);
    const rda = idx.match(/\.rdA-back\{position:fixed;left:calc\(env\(safe-area-inset-left,0px\) \+ (\d+)px\);[^}]*width:(\d+)px/);
    assert.ok(bx && rda);
    const form = (src.match(/#jtForm\{position:fixed;z-index:41;left:50%;[^}]*width:min\((\d+)vw,(\d+)px\)/) || []); assert.ok(form[0]);
    for (const vw of [320, 360, 375, 390, 414, 430, 768]) for (const safe of [0, 44]) {
        const fw = Math.min(+form[1] / 100 * vw, +form[2]), formLeft = vw / 2 - fw / 2;
        assert.strictEqual(fw / 2, Math.min(vw * 0.47, +rule[2]), 'the rule uses the field\'s own width');
        const left = formLeft + Math.max(16, safe + +rule[1] - vw / 2 + Math.min(0.47 * vw, +rule[2]));
        assert.ok(left >= safe + +bx[1] + +bx[2] + 6, vw + '/' + safe + ': title starts right of the round Back (' + left + ')');
        assert.ok(left >= safe + +rda[1] + +rda[2] + 6, vw + '/' + safe + ': and right of the small Back');
    }
});

test("the phone's Back closes the ask screen as one step (and does not go on and leave the app)", () => {
    assert.match(fn(src, 'openForm'), /f\.id = 'jtForm'; f\.setAttribute\('autocomplete', 'off'\); f\.setAttribute\('data-back-layer', ''\);/);
    const bs = read('back-swipe.js');
    assert.match(bs, /D\.querySelectorAll\('\[data-back-layer\]'\)\.length/, 'back-swipe.js counts such layers: one gone = Back closed something');
    assert.match(fn(src, 'openForm'), /if \(e\.key === 'Escape'\) closeForm\(\);/, 'its Escape (what the phone Back sends) closes it');
});

test('her chatter and her bubble never show over her page, her card or the evolution moment', () => {
    const free = fn(src, 'free');
    assert.match(free, /if \(D\.querySelector\('\.cf-ov, \.evc-ov, #lhEvolution'\)\) return false;/);
    /* the lines the older tests pin stay as they were */
    assert.ok(src.includes("const th = D.getElementById('tab-home'); if (th && !th.classList.contains('active')) return false;"));
    assert.ok(src.includes("if (D.querySelector('.ld-shell')) return false;"));
    assert.match(read('companion.js'), /V\.ov\.className = 'cf-ov';/); assert.match(read('evo-card.js'), /ov\.className = 'evc-ov';/); assert.match(read('herb-tamagotchi.js'), /evolution\.id='lhEvolution'/);
    for (const b of ['.cf-ov', '.evc-ov', '#lhEvolution']) {
        const p = page({ blockers: [b] }); p.step(60000);
        assert.strictEqual(p.lines(), 0, b + ': a minute left alone over it, not one line');
        assert.strictEqual(p.talk.tell('Hello'), false, b + ': a scene line waits too');
        p.blockers.delete(b); p.step(20000);
        assert.ok(p.lines() >= 2, b + ': gone, she chatters again at Home: ' + p.lines());
    }
    const q = page(); q.step(20000); assert.ok(q.lines() >= 2, 'plain Home: she chatters as before');
});

test('nothing of her world is drawn over her: her pearl and her shell always draw behind her body', () => {
    const G = require('../jelly-things.js'), things = read('jelly-things.js'), home = read('jelly-home.js');
    const her = +(home.match(/renderOrder: (\d+) \}\)/) || [])[1];
    assert.strictEqual(her, 70); assert.ok(G.BEHIND < her, 'behind her body');
    assert.doesNotMatch(things, /renderOrder = 71|\? 69 : 71/, 'never drawn in front of her any more');
    assert.strictEqual((things.match(/\.renderOrder = BEHIND/g) || []).length, 4, 'pearl and shell, when made and every frame');
    /* her parts: 70 + up to 0.96 (cell-jelly-3d.js), so 69 is below every part of her */
    assert.match(read('cell-jelly-3d.js'), /m\.renderOrder = \(opts\.renderOrder \|\| 70\) \+ \(order\.n\+\+\) \* 0\.01/);
});
