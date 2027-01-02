/* 15 Dec 2026, from the owner's own iPhone screenshots (German UI) of the ask screen ("Sag Misty etwas", jelly-talk.js openForm):
   - the title read "g Misty etwas": a round Back sat on it. The clear sheet under the field (#jtScrim, full screen) was taken for a
     window without a close by the shared "Back everywhere" helper (index.html rdA), which gave it a Back (.rdA-back); the round
     top-left Back (bottom-close.js #lwBX) then stood in for it, and its X was taken over too (visible, .jt-cell is opacity:1!important,
     but it could not be tapped);
   - two text fields at once: the ask field at the top and the Home bar's "Mit Misty reden" at the bottom (iOS even showed its field
     arrows);
   - a big glass bubble of her world (her pearl, jelly-things.js) sat on her tentacles: nearer to you than her it drew at 71, over her;
   - her chatter could start over her page (.cf-ov), her card (.evc-ov) and the evolution moment (#lhEvolution).
   Now: one field while asking (html.jt-asking hides the Home bar's field row), the title never under a Back, the phone's Back closes it
   as one step, nothing of her world draws over her, and she is quiet over her page, card and evolution.
   Then the owner on that first fix: "no X buttons, one back arrow top left on every screen, so it's universal. Now there's an X top
   right and no back arrow on this screen ... Put the real back arrow top left, put the title next to it, and remove the X", and "when
   she carries her pearl home, you just don't see the pearl ... She should hold it on top of her head where I can see it, just not over
   her face". So: the ask screen's head is the app's round Back (bottom-close.js #lwBX look and spot) and the title right of it, no X;
   one tap, Escape or the phone's Back is one step and never pops the shared back list too; her pearl rides on her crown while she
   carries it. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('jelly-talk.js'), code = src.replace(/\/\*[\s\S]*?\*\//g, '');
const fn = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = s.indexOf('{', i); for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return s.slice(i, j + 1); };

/* ---------- a stand-in page that can open the field (jelly-talk.js runs as in the app) ---------- */
function page(o) {
    o = o || {}; let clock = 0, rafs = [], timers = [], ticks = []; const lis = {}, wlis = {}, store = {}, blockers = new Set(o.blockers || []);
    const stack = (o.stack || []).slice(), popped = [];   /* the shared back list (back-stack.js), with an entry left in it */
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
        LowiBackStack: { size: () => stack.length, back: () => { const e = stack.pop(); if (e) { popped.push(e); return true; } return false; } },
        addEventListener: (t, f, cap) => { (wlis[t] = wlis[t] || []).push({ f, cap: !!cap }); }, matchMedia: () => ({ matches: false }) };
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
    /* a key on the window, capture first (as a browser does): returns whether anyone stopped it there */
    const key = (k, target) => { let stopped = false; const ev = { key: k, target: target || doc.body, stopPropagation() { stopped = true; }, preventDefault() { } };
        for (const l of (wlis.keydown || []).filter(x => x.cap)) { l.f(ev); if (stopped) break; } return stopped; };
    return { step, home, doc, win, talk, form, scrim, asking, fire, key, films, tabHome, blockers, stack, popped, lines: () => lines };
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

test('the Home bar comes back on every close path: Back, Escape, the phone Back, send, the example, film, a touch beside it, leaving Home', () => {
    const paths = {
        Back: p => p.form().querySelector('.jt-back').fire('click'),
        Escape: p => p.form().fire('keydown', { key: 'Escape' }),
        'Escape with the keyboard down (focus anywhere) or the phone Back': p => { assert.strictEqual(p.key('Escape'), true, 'nobody else hears it'); },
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

/* this test pinned the X as the one way out (first fix, 15 Dec); the owner turned that down the same day: the Back top left, no X */
test('Back, not X: the ask screen has the app\'s round Back top left, the title right of it, whole, and no X at all', () => {
    const open = fn(src, 'openForm'), bc = read('bottom-close.js'), bcss = read('bottom-close.css'), idx = read('index.html');
    /* the head: the Back first (top left, first in the focus order), then the title; no X anywhere, not on screen, not as a focus stop */
    assert.match(open, /f\.innerHTML = '<div class="jt-head"><button type="button" class="jt-back" data-no-bx>' \+ ICON\.back \+ '<\/button><label for="jtWord"><\/label><\/div>'/);
    assert.doesNotMatch(src, /jt-x|ICON\.x|tx\('x'\)/, 'no X: no cell, no icon, no label');
    assert.strictEqual(require('../jelly-talk.js').TX.x, undefined, 'no "Close" word left for it');
    assert.doesNotMatch(src, /class="jt-cell[^"]*" data-no-bx/, 'no data-no-bx X');
    for (const l of ['en', 'de', 'es']) assert.ok(require('../jelly-talk.js').TX.back[l]);
    assert.deepStrictEqual(require('../jelly-talk.js').TX.back, { en: 'Back', de: 'Zurück', es: 'Atrás' }, 'the words the round Back speaks (bottom-close.js)');
    assert.match(bc, /T\('Back', 'Zurück', 'Atrás'\)/);
    assert.match(open, /bk\.setAttribute\('aria-label', tx\('back'\)\); bk\.addEventListener\('click', e => \{ e\.preventDefault\(\); e\.stopPropagation\(\); closeForm\(\); \}\);/);
    /* the same arrow as the app's round Back, and its look: dark glass, the thin white rim */
    const arrow = s => (s.match(/back: '<svg viewBox="0 0 24 24"[^']*?<path d="([^"]+)"/) || [])[1];
    assert.strictEqual(arrow(src), 'M15 5l-7 7 7 7'); assert.strictEqual(arrow(bc), 'M15 5l-7 7 7 7');
    const back = (src.match(/'#jtForm \.jt-back\{([^}]*)\}'/) || [])[1] || ''; assert.ok(back, 'the Back has its rule');
    for (const k of [/* 2 Jan 2027: both darker, with a bright rim and without blur (DECISIONS.md "Back is always there") */ 'background:rgba(10,14,22,.9)', 'border:1.5px solid rgba(255,255,255,.85)', 'border-radius:50%', 'width:44px;height:44px', 'color:#fff']) assert.ok(back.includes(k), 'looks like #lwBX: ' + k);
    assert.ok(bcss.includes('.lw-bx{background:rgba(10,14,22,.9);border-color:rgba(255,255,255,.85)}') && bcss.includes('border:1.5px solid rgba(255,255,255,.42)'));
    /* its spot: the round Back's corner (left safe area + 14, top safe area + 10, 46 px; this one is 44 px with the same middle), at every width */
    const bx = bcss.match(/\.lw-bx\{position:fixed;left:calc\(env\(safe-area-inset-left, 0px\) \+ (\d+)px\);top:calc\(env\(safe-area-inset-top, 0px\) \+ (\d+)px\);[^}]*width:(\d+)px/);
    const form = src.match(/#jtForm\{position:fixed;z-index:41;left:50%;[^}]*width:min\((\d+)vw,(\d+)px\)/), ml = back.match(/margin:(\d+)px 0 \d+px calc\(env\(safe-area-inset-left,0px\) \+ (\d+)px - 50vw \+ min\((\d+)vw,(\d+)px\)\)/);
    assert.ok(bx && form && ml, 'the numbers are there');
    assert.match(src, /env\(safe-area-inset-top,0px\) \+ var\(--jt-top,8px\)/, 'the field starts 8 px under the safe area');
    /* a side safe area only comes with a phone on its side (568 px wide and more) */
    for (const vw of [320, 360, 375, 390, 414, 430, 568, 768, 844, 932]) for (const safe of vw >= 568 ? [0, 47] : [0]) {
        const fw = Math.min(+form[1] / 100 * vw, +form[2]), formLeft = vw / 2 - fw / 2;
        assert.strictEqual(+ml[3] / 100 * vw > 0 && Math.min(+ml[3] / 100 * vw, +ml[4]), fw / 2, 'the margin uses the field\'s own width');
        const left = formLeft + (safe + +ml[2] - vw / 2 + Math.min(+ml[3] / 100 * vw, +ml[4])), top = 8 + +ml[1];
        assert.ok(Math.abs(left + 22 - (safe + +bx[1] + +bx[3] / 2)) <= 1, vw + '/' + safe + ': its middle across is the round Back\'s (' + left + ')');
        assert.ok(Math.abs(top + 22 - (+bx[2] + +bx[3] / 2)) <= 1, 'and its middle down');
        assert.ok(left >= safe + 8, 'inside the safe area');
        const labelLeft = left + 44 + 12, labelRight = formLeft + fw - 8;
        assert.ok(labelRight - labelLeft >= 200 || vw >= 768, vw + '/' + safe + ': the title has room beside it (' + Math.round(labelRight - labelLeft) + ' px)');
    }
    /* the title: 12 px right of the Back, 15 px bold white, whole (it wraps; never cut, faded or ellipsized) */
    assert.match(src, /'#jtForm \.jt-head\{display:flex;align-items:center;gap:12px;min-height:50px;margin:0 0 4px\}'/);
    const lab = (src.match(/'#jtForm label\{([^}]*)\}'/) || [])[1] || '';
    for (const k of ['font:700 15px/1.2', 'color:#fff', 'white-space:normal', 'overflow:visible', 'text-overflow:clip', 'flex:1 1 auto']) assert.ok(lab.includes(k), 'title: ' + k);
    assert.doesNotMatch(lab, /ellipsis|nowrap|line-clamp:\d|opacity|mask/, 'never cut or faded');
    /* one Back in that corner: the app's round Back and the small rdA Back stay away while asking (so a tap there is this Back) */
    assert.match(src, /'html\.jt-asking #lwBX,html\.jt-asking \.rdA-back\{display:none!important\}'/);
    assert.doesNotMatch(src, /html\.lw-bx-on #jtForm label/, 'no room kept for another Back any more');
    const never = (bc.match(/const NEVER = '([^']+)'/) || [])[1] || '';
    assert.ok(never.split(',').includes('[data-no-bx]'), 'bottom-close.js never takes this Back over (it works with the keyboard up too, when the round Back steps away)');
    /* the clear sheet under the field is not a window of its own for the shared "Back everywhere" helper */
    assert.match(open, /const sc = D\.createElement\('div'\); sc\.setAttribute\('data-rda', 'skip'\); sc\.id = 'jtScrim';/);
    const skip = (idx.match(/var SKIP = '([^']+)'/) || [])[1] || '';
    assert.ok(skip.split(',').includes('[data-rda="skip"]'), 'index.html rdA honours data-rda="skip"');
    const p = page(); p.talk.open();
    assert.strictEqual(p.scrim() && p.scrim()._a['data-rda'], 'skip');
    assert.strictEqual(p.form().querySelector('.jt-back')._a['aria-label'], 'Back');
    /* reduced motion: the Back does not move either */
    assert.ok(src.slice(src.indexOf('@media (prefers-reduced-motion:reduce){#jtBubble')).includes('#jtForm .jt-back{transition:none}') || /#jtForm \.jt-cell,#jtForm \.jt-cap,#jtForm \.jt-back\{transition:none\}/.test(src));
});

test('one tap is one step: Back, Escape and the phone Back close the field and never pop the shared back list too, nor leave the app', () => {
    /* the owner: "Today, with a stale entry, one tap on the round Back closes the field and also pops that entry: that must go" */
    for (const how of ['Back', 'Escape (keyboard down)', 'Escape (keyboard up)']) {
        const p = page({ stack: ['left-over'] }); p.step(300); p.talk.open(); assert.strictEqual(p.asking(), true);
        if (how === 'Back') p.form().querySelector('.jt-back').fire('click');
        else assert.strictEqual(p.key('Escape', how.includes('up') ? p.form().querySelector('input') : p.doc.body), true, how + ': stopped at the window, nobody else hears it');
        p.step(300);
        assert.strictEqual(p.talk.state().form, false, how + ': closed'); assert.strictEqual(p.asking(), false, how + ': the Home bar field is back');
        assert.deepStrictEqual(p.popped, [], how + ': the entry left in the back list is not popped'); assert.strictEqual(p.stack.length, 1);
        assert.strictEqual(p.tabHome.classList.contains('active'), true, how + ': still on Home');
        assert.strictEqual(p.key('Escape'), false, how + ': with the field gone, Escape is for others again');
    }
    /* the Back closes nothing but the field: its click asks no back list and goes no further */
    const body = (src.match(/bk\.addEventListener\('click', (e => \{[^}]*\})\);/) || [])[1] || '';
    assert.ok(body && !/LowiBackStack|history|goTab|LowiSections/.test(body), body);
    /* Escape: first of all listeners (window, capture), only while the field is open */
    assert.match(src, /function keyEsc\(e\) \{ if \(!S\.form \|\| !e \|\| \(e\.key !== 'Escape' && e\.key !== 'Esc'\)\) return; closeForm\(\); e\.stopPropagation\(\); \}/);
    assert.match(src, /W\.addEventListener\('keydown', keyEsc, true\);/);
    /* the phone's Back: back-swipe.js sends Escape and sees the layer go (data-back-layer), so it neither pops the list nor leaves */
    const bs = read('back-swipe.js');
    assert.match(bs, /if \(sig\(\) !== before \|\| topClosed\(\)\) \{ guard\(\); return; \}[\s\S]{0,200}LowiBackStack/, 'something closed: it stops there, before the back list');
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

test('nothing of her world is drawn over her: her pearl and her shell always draw behind her body (free in the water)', () => {
    const G = require('../jelly-things.js'), things = read('jelly-things.js'), home = read('jelly-home.js');
    const her = +(home.match(/renderOrder: (\d+) \}\)/) || [])[1];
    assert.strictEqual(her, 70); assert.ok(G.BEHIND < her, 'behind her body');
    assert.doesNotMatch(things, /renderOrder = 71|\? 69 : 71/, 'never drawn in front of her any more');
    assert.strictEqual((things.match(/\.renderOrder = BEHIND/g) || []).length, 4, 'pearl and shell, when made and every frame');
    /* her parts (cell-jelly-3d.js): from her renderOrder 70 minus at most 0.3 (her soft lights, the little things passing behind her)
       up to + 0.96, so 69 is below every part of her */
    const cj = read('cell-jelly-3d.js');
    assert.match(cj, /const R0 = opts\.renderOrder \|\| 70;/);
    assert.match(cj, /m\.renderOrder = R0 \+ \(order\.n\+\+\) \* 0\.005;/);
    const below = (cj.match(/R0 - (\d*\.?\d+)/g) || []).map(x => +x.slice(5));
    assert.ok(below.length >= 3 && 70 - Math.max(...below) > G.BEHIND, 'lowest part of her: ' + (70 - Math.max(...below)) + ', pearl ' + G.BEHIND);
});

/* the owner on the first fix: "when she carries her pearl home, you just don't see the pearl ... She's carrying air ... She should hold it
   on top of her head where I can see it, just not over her face" */
test('while she carries her pearl it rides on her crown: whole above her outline, never over her face, at every turn of her heading', () => {
    const G = require('../jelly-things.js'), things = read('jelly-things.js');
    assert.ok(G.P.CROWN >= 1, 'its middle at least one of its radii above her top edge'); assert.ok(G.P.HELD >= 1, 'and a little bigger, never smaller');
    /* a made-up Jellybud seen on the screen: a bell (half an ellipse), tentacles under it and her face on the front of the bell,
       turned through every heading (0..360 degrees) and leaning in depth (squashed in height), at two sizes (a later, taller form too) */
    const her = (deg, lean, size) => {
        const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), body = [], face = [];
        const put = (x, y, list) => list.push([200 + (x * ca - y * sa) * size, 400 - (x * sa + y * ca) * size * lean]);
        for (let i = 0; i <= 40; i++) { const t = Math.PI * i / 40; put(Math.cos(t) * 0.53, Math.sin(t) * 0.47 + 0.05, body); put(Math.cos(t) * 0.53, 0.05, body); }
        for (let k = -3; k <= 3; k++) for (let j = 0; j <= 8; j++) put(k * 0.07, 0.05 - j * 0.06, body);
        for (const [x, y] of [[-0.17, 0.26], [0.17, 0.26], [0, 0.18], [-0.28, 0.17], [0.28, 0.17], [-0.06, 0.18], [0.06, 0.18]]) put(x, y, face);   /* eyes, smile, blush */
        const all = body.concat(face), xs = all.map(q => q[0]), ys = all.map(q => q[1]);
        const top = Math.min(...ys), ax = 200 + (0 * ca - 0.52 * sa) * size;   /* across: the top of her own axis */
        return { box: { l: Math.min(...xs), r: Math.max(...xs), t: top, b: Math.max(...ys), ax }, body: all, face };
    };
    let n = 0;
    for (const size of [130, 260]) for (const lean of [1, 0.6]) for (let deg = 0; deg < 360; deg += 15) {
        const h = her(deg, lean, size), r = 17 * size / 130 * G.P.HELD, q = G.crown(h.box, r); n++;
        assert.ok(h.box.t - q.y >= r - 1e-9, deg + ': its middle at least one radius above her top edge');
        const above = Math.min(1, Math.max(0, (h.box.t - (q.y - r)) / (2 * r)));
        assert.ok(above >= 0.75, deg + ': at least three quarters of it above her outline (' + above.toFixed(2) + ')');
        for (const f of h.face) assert.ok(Math.hypot(f[0] - q.x, f[1] - q.y) > r, deg + ': never over her eyes, blush or smile');
        for (const b of h.body) assert.ok(Math.hypot(b[0] - q.x, b[1] - q.y) > r, deg + ': not over any of her body');
        assert.ok(q.x >= h.box.l - 1e-9 && q.x <= h.box.r + 1e-9, deg + ': on her, not beside her');
    }
    assert.ok(n >= 96);
    /* where nothing better is known (no world camera) her outline is taken from her middle and height, never smaller than her body */
    const o = G.outlineOf([200, 400], 143); assert.ok(o.t <= 400 - 143 / 2 && o.ax === 200);
    /* in the app: her real outline (every point of every part of her body, turned and placed as drawn this frame, seen through Home's
       camera), and the pearl as near as she is; it settles onto her crown as she takes it, then rides there */
    assert.match(things, /g\.traverse\(m => \{\s*if \(circling\(m\)\) return;\s*const pa = m\.isMesh && m\.visible && m\.geometry && m\.geometry\.attributes && m\.geometry\.attributes\.position;/);
    /* her body only: the little things circling her (and her sparkles) swing round her and would lift the pearl off her head. They are
       told apart by the draw order cell-jelly-3d.js gives them; her face and every part of her body (crowns and halos too) are kept */
    for (const ro of [70.96, 70.95]) assert.equal(G.circling({ renderOrder: ro }), true, ro + ': circling her, left out');
    for (const ro of [70, 70.01, 70.02, 70.3, 70.9, 71]) assert.equal(G.circling({ renderOrder: ro }), false, ro + ': her body or face, kept');
    const cj = read('cell-jelly-3d.js');
    assert.match(cj, /m\.position\.set\(rr, 0, 0\); m\.renderOrder = R0 \+ 0\.96;/, 'her circling things at + 0.96');
    /* passing behind her they draw at - 0.02 (glow - 0.025): still left out */
    assert.match(cj, /o2\.m\.renderOrder = front \? R0 \+ 0\.96 : R0 - 0\.02; o2\.m\.userData\.glow\.renderOrder = front \? R0 \+ 0\.955 : R0 - 0\.025;/);
    for (const ro of [69.98, 69.975, 70.955]) assert.equal(G.circling({ renderOrder: ro }), true, ro + ': circling her behind or its glow, left out');
    /* her sparkles are points, not a mesh: the outline only reads meshes */
    assert.match(cj, /sparks = new THREE\.Points\(g, m\); sparks\.frustumCulled = false; sparks\.renderOrder = R0 \+ 0\.85;/, 'her sparkles are points');
    assert.ok(64 * 0.005 < 0.9, 'her body parts (at most 64, 0.005 apart) never reach the circling band');
    assert.match(cj, /c\.renderOrder = R0 \+ 0\.9;/, 'her face at + 0.9');
    assert.match(cj, /m\.renderOrder = R0 \+ \(order\.n\+\+\) \* 0\.005;/, 'her body parts at + 0.005 steps');
    assert.match(things, /v\.project\(cam\)/); assert.match(things, /c\.name === 'cell-jelly' && c\.visible/);
    assert.match(things, /if \(o\.held\) \{ const to = onCrown\(e\)/);
    assert.match(things, /const q = crown\(box, rr\), w = e\.fromPx\(q\.x, q\.y, e\.vw\); S\.box = box; return \[w\[0\], w\[1\], z\];/);
    assert.doesNotMatch(things, /o\.p = tip\(e\.her\)/, 'no longer on the tip of her bell, inside her outline');
    /* she carries it so the PEARL arrives where it should go (it rides on her crown, she swims to just under that spot) */
    /* round 2: only as far as she can swim (her swim room, jelly-home.js herEnv) */
    assert.match(things, /carry: \(to, want, max\) => \(\{ step\(c, dt\) \{ max -= dt; const h = c\.e\.her, o = c\.o, rm = h\.room; let at = o\.held \? \[to\[0\] - \(o\.p\[0\] - h\.p\[0\]\), to\[1\] - \(o\.p\[1\] - h\.p\[1\]\), to\[2\]\] : to;/);
    assert.ok(things.includes('if (rm) at = [clamp(at[0], -rm.x, rm.x), clamp(at[1], rm.y0, rm.y1), at[2]];'));
    /* seen: lit and a little bigger on her crown, a quiet glass bubble again in the water. Round 2, second pass (changed on purpose):
       let go it keeps its light while it floats (o.float), and its size eases between the two (it jumped) */
    assert.ok(things.includes('lit = o.held || o.float > 0'));
    assert.match(things, /const map = lit \? \(o\.lit \|\| \(o\.lit = litTex\(\)\)\) : o\.tex;/);
    assert.ok(things.includes('o.sz = (o.sz || 1) + ((o.held ? P.HELD : 1) - (o.sz || 1)) * Math.min(1, dt * 5);'));
    assert.match(things, /\* o\.sz;/);
});
