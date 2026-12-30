/* 9 Dec 2026 (Emmanuel: "the companion in our camera ... laying on my shoulder ... sometimes it flies out, sometimes it flies back in
   with something ... attention seeking ... based on your star sign, how you treat it, your personality type"): companion-cam-core.js */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../companion-cam-core.js');
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/* a person filling the middle of a 720x1280 picture: nose, ears and shoulders in normalized points */
function person(o) {
    o = o || {}; const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
    const cx = o.cx || 0.5, cy = o.cy || 0.36, ear = o.ear || 0.12;
    lm[0] = { x: cx, y: cy + 0.02, visibility: 0.99 }; lm[7] = { x: cx + ear / 2, y: cy, visibility: 0.95 }; lm[8] = { x: cx - ear / 2, y: cy, visibility: 0.95 };
    lm[11] = { x: cx + 0.2, y: o.shY || 0.62, visibility: o.shV == null ? 0.9 : o.shV }; lm[12] = { x: cx - 0.2, y: o.shY || 0.62, visibility: 0.9 };
    return lm;
}

test('persona: every sign has its own element, label in EN/DE/ES and glyph; the sign\'s own move leads', () => {
    assert.strictEqual(C.SIGNS.length, 12);
    for (const s of C.SIGNS) {
        const p = C.persona(s, { care: 0.5 });
        assert.ok(['fire', 'earth', 'air', 'water'].includes(p.element), s);
        assert.strictEqual(p.label.length, 3); p.label.forEach(x => assert.ok(x && x.length > 2, s));
        assert.ok(p.glyph && p.items.length >= 4);
        Object.values(p.w).forEach(v => assert.ok(v >= 0 && isFinite(v)));
    }
    const top = s => { const w = C.persona(s, { care: 0.5 }).w; return Object.keys(w).filter(k => k !== 'perch').sort((a, b) => w[b] - w[a])[0]; };
    assert.strictEqual(top('leo'), 'show', 'Leo shows off');
    assert.strictEqual(top('aries'), 'beg', 'Aries pushes for attention');
    assert.strictEqual(top('virgo'), 'tidy', 'Virgo tidies');
    assert.strictEqual(top('sagittarius'), 'fly', 'Sagittarius flies off exploring');
    /* changed 10 Dec 2026, owner message 13 ("it falls asleep ... that shouldn't be a thing"): Pisces drifts with a bubble, she never
       sleeps; an unknown sign is lively and neutral (Gemini's weights, no glyph), no longer Pisces */
    assert.strictEqual(top('pisces'), 'drift', 'Pisces drifts');
    assert.strictEqual(C.persona('nope').sign, '', 'unknown sign: no sign');
    assert.notStrictEqual(C.persona('nope').sign, 'pisces'); assert.strictEqual(C.persona('nope').glyph, '');
    assert.deepStrictEqual(C.persona('nope').w, C.persona('gemini').w, 'unknown sign: Gemini\'s lively weights');
    assert.strictEqual(C.energy('leo', 'en'), 'Leo energy'); assert.strictEqual(C.energy('leo', 'de'), 'Löwe-Energie'); assert.strictEqual(C.energy('leo', 'es'), 'Energía Leo');
});

/* changed 10 Dec 2026, owner message 13: care raises nudges and presents; no sleep weight */
test('care: care raises nudges and presents; no sleep weight; not much lately = more begging; never zero weights', () => {
    const hi = C.persona('cancer', { care: 1 }).w, lo = C.persona('cancer', { care: 0 }).w;
    assert.ok(hi.nudge > lo.nudge && hi.fly > lo.fly, 'looked after: more cuddles and more presents');
    assert.ok(!('sleep' in hi) && !('sleep' in lo) && C.ACTS.indexOf('sleep') < 0, 'no sleep weight');
    assert.ok(lo.beg > hi.beg && lo.peek > hi.peek);
    const now = Date.UTC(2026, 11, 9, 12);
    assert.strictEqual(C.careOf(null, now), 0);
    assert.strictEqual(C.careOf({ logs: [{ ts: now - 3600e3 }, { ts: now - 50 * 3600e3 }] }, now), 1 / 6);
    assert.strictEqual(C.careOf({ logs: Array.from({ length: 9 }, () => ({ ts: now - 1000 })) }, now), 1);
    assert.strictEqual(C.persona('leo', { modality: 'fixed' }).rest > C.persona('leo', { modality: 'cardinal' }).rest, true, 'fixed stays put longer');
});

test('sign from a birthday and form from XP, as the app counts them', () => {
    assert.strictEqual(C.signOf('1990-08-10'), 'leo'); assert.strictEqual(C.signOf('1990-03-01'), 'pisces'); assert.strictEqual(C.signOf('1990-12-25'), 'capricorn'); assert.strictEqual(C.signOf('x'), '');
    assert.deepStrictEqual([0, 1499, 1500, 14000, 87500].map(C.formOfXp), [0, 0, 1, 2, 5]);
    const W = require('../world-home-core.js');
    C.FORM_XP.forEach((x, i) => assert.strictEqual(W.STAGES[(i + 1) * 5 - 1].xp, x, 'form ' + (i + 1) + ' at level ' + (i + 1) * 5));
});

test('anchors: the shoulder from the pose (person\'s left), else guessed from the head; face and tilt', () => {
    const a = C.anchors(person(), 720, 1280);
    assert.ok(a && a.seen, 'shoulder in the picture');
    assert.ok(a.sh.x > a.face.x && a.sh.y > a.face.y, 'below the face, on the person\'s left (the picture\'s right)');
    assert.ok(Math.abs(a.tilt) < 0.01);
    const b = C.anchors(person({ shV: 0.1, ear: 0.4, cy: 0.45 }), 720, 1280);
    assert.ok(b && !b.seen, 'close selfie: guessed');
    assert.ok(b.sh.x <= 720 && b.sh.y <= 1280 && b.sh.y > b.face.y);
    assert.strictEqual(C.anchors(null, 720, 1280), null);
    const lm = person(); lm[0].visibility = 0.1; assert.strictEqual(C.anchors(lm, 720, 1280), null, 'no face, no anchors');
});

test('brain: she starts on the shoulder, does her things, comes back with something, never sits on your face', () => {
    const a = C.anchors(person(), 720, 1280), view = { x0: 0, x1: 720, y0: 0, y1: 1280 };
    for (const sign of ['leo', 'pisces', 'virgo', 'aries', 'sagittarius', 'gemini']) {
        const b = C.brain(C.persona(sign, { care: 0.5 }), seeded(7)), seen = new Set(); let held = false, faceHits = 0;
        const first = b.tick(1 / 30, { a, w: 720, h: 1280, view });
        assert.ok(Math.hypot(first.x - a.sh.x, first.y - (a.sh.y - first.size * 0.55)) < first.size, sign + ': starts on the shoulder');
        for (let i = 0; i < 30 * 240; i++) {
            const s = b.tick(1 / 30, { a, w: 720, h: 1280, view });
            seen.add(s.act); if (s.item) held = true;
            assert.ok(isFinite(s.x) && isFinite(s.y) && s.size > 0);
            if (!s.hidden && Math.hypot((s.x - a.face.x) / (a.face.r * 1.05), (s.y - a.face.y) / (a.face.r * 1.3)) < 0.9) faceHits++;
            if (!s.hidden && s.act !== 'fly' && s.act !== 'back') { assert.ok(s.x >= 0 && s.x <= 720 && s.y >= 0 && s.y <= 1280, sign + ' ' + s.act + ' on screen'); }
        }
        assert.ok(seen.size >= 4, sign + ': does several things (' + [...seen] + ')');
        assert.strictEqual(faceHits, 0, sign + ': never on the face');
        if (seen.has('hold')) assert.ok(held, sign + ': comes back holding something');
    }
});

test('reduced motion: she only sits on the shoulder and breathes', () => {
    const a = C.anchors(person(), 720, 1280), b = C.brain(C.persona('aries'), seeded(3));
    for (let i = 0; i < 30 * 60; i++) { const s = b.tick(1 / 30, { a, w: 720, h: 1280, reduce: true }); assert.strictEqual(s.act, 'perch'); assert.strictEqual(s.item, ''); }
});

test('nobody in the picture: she waits on the side, no nudging an empty room', () => {
    const b = C.brain(C.persona('cancer', { care: 1 }), seeded(11)), seen = new Set();
    for (let i = 0; i < 30 * 200; i++) seen.add(b.tick(1 / 30, { a: null, w: 720, h: 1280 }).act);
    assert.ok(!seen.has('nudge'));
});

test('wiring: Studio profile opens the camera in one tap; the page is a full page with Back, nothing uploaded, camera stops', () => {
    /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the camera opens from the row "Film with {name}" under Talking
       (studio/home.js); the round Back, the phone's Back and Escape go through the page stack (studio/pages.js) */
    const home = read('studio/home.js'), pg = read('studio/pages.js'), ix = read('studio/index.html'), js = read('companion-cam.js');
    assert.match(home, /row\('film', 'film', t\('rFilm', \{name: nm\}\), t\('rFilmS', \{name: nm\}\)\)/); assert.match(home, /if \(k === 'film'\) \{ try \{ W\.LowiCompanionCam\.open\(\); \}/);
    assert.match(home, /rFilm: \['Film with \{name\}', 'Mit \{name\} filmen', 'Grabar con \{name\}'\]/);
    assert.ok(ix.indexOf('../companion-cam-core.js') > 0 && ix.indexOf('../companion-cam-core.js') < ix.indexOf('../companion-cam.js') && ix.indexOf('../companion-cam.js') < ix.indexOf('home.js?'));
    /* changed 10 Dec 2026 (review of owner message 13): spoken.js never adds "on" to #spRec, so the selector is the bare #spRec and its feed */
    assert.match(pg, /#kxpage:not\(\[hidden\]\), #ccamPage, #spRec, \.sp-feed, #stTour';/, 'the phone\'s Back closes it'); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): its Back step joined the list */
    assert.match(pg, /if \(el\.id === 'ccamPage'\) \{ if \(W\.LowiCompanionCam && W\.LowiCompanionCam\.close\) W\.LowiCompanionCam\.close\(\); else el\.remove\(\); return; \}/);
    assert.match(js, /class="ccam-round ccam-back"/); assert.doesNotMatch(js, /role', 'dialog'/);
    assert.match(js, /delegate: 'CPU'/, 'the pose model needs no second graphics context');
    assert.match(js, /A\.lend\(layer\)/, 'borrows the world\'s renderer in the app');
    assert.match(js, /getTracks\(\)\.forEach\(k => k\.stop\(\)\)/);
    assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|supabase/i, 'nothing is uploaded');
    ['Stays on your phone until you share it.', 'Bleibt auf deinem Handy, bis du es teilst.', 'Se queda en tu móvil hasta que lo compartas.'].forEach(s => assert.ok(js.includes(s), s));
});

/* owner, 9 Dec 2026: "it knows when you're talking to the camera, but also just like a cat or a dog knows you're talking to someone
   else, and will still make fun of you or disturb you sometimes" */
test('listening: speech while facing the camera = to the camera (she listens); looking away = someone else (she teases now and then)', () => {
    const straight = C.anchors(person(), 720, 1280);
    const lm = person(); lm[0].x += 0.055; const away = C.anchors(lm, 720, 1280);
    assert.ok(Math.abs(straight.yaw) < 0.1 && Math.abs(away.yaw) > 0.8);
    assert.strictEqual(C.heardKind(straight, true), 'camera');
    assert.strictEqual(C.heardKind(away, true), 'other');
    assert.strictEqual(C.heardKind(null, true), 'other', 'nobody in the picture: someone else');
    assert.strictEqual(C.heardKind(straight, false), '');
    /* changed 10 Dec 2026, owner message 13: the clock keeps running while you talk; only shoulder moves; the big move fires in the pause */
    const b = C.brain(C.persona('leo'), seeded(5));
    for (let i = 0; i < 30; i++) b.tick(1 / 30, { a: straight, w: 720, h: 1280 });
    b.force('perch');   /* a fetch already under way would finish first (she comes back holding something) */
    assert.strictEqual(b.hear('camera'), 'listen');
    const before = b.state().clk, acts = new Set();
    for (let i = 0; i < 30 * 20; i++) { if (i % 30 === 0) b.hear('camera'); b.tick(1 / 30, { a: straight, w: 720, h: 1280 }); acts.add(b.state().act); }
    assert.ok(b.state().clk > before + 19, 'her clock runs while you talk');
    [...acts].forEach(a => assert.ok(a === 'perch' || C.SHOULDER.includes(a), 'only shoulder moves while you talk: ' + a));
    assert.ok([...acts].some(a => a !== 'perch'), 'she still moves while you talk');
    assert.ok(b.state().pending, 'a big move waits for the pause');
    const pend = b.state().pending; let fired = false;
    for (let i = 0; i < 30 * 3; i++) { b.tick(1 / 30, { a: straight, w: 720, h: 1280 }); if (!C.SHOULDER.includes(b.state().act) && b.state().act !== 'perch') { fired = true; break; } }
    assert.ok(fired, 'the saved move (' + pend + ') fires in your pause');
    let teased = 0, tries = 0;
    for (let k = 0; k < 40; k++) { for (let i = 0; i < 30 * 9; i++) b.tick(1 / 30, { a: away, w: 720, h: 1280 }); b.force('perch'); tries++; if (['beg', 'nudge', 'peek'].includes(b.hear('other'))) teased++; }
    assert.ok(teased > 5 && teased < tries, 'sometimes, not always (' + teased + '/' + tries + ')');
    assert.strictEqual(b.hear('other'), '', 'at most every 8 seconds');
});

test('listening wiring: the phone\'s speech recognition, a visible Listening pill, the ear toggle, words with times; no server AI', () => {
    const js = read('companion-cam.js');
    assert.match(js, /W\.SpeechRecognition \|\| W\.webkitSpeechRecognition/);
    assert.match(js, /if \('processLocally' in r\) r\.processLocally = true/);
    assert.match(js, /class="ccam-live" hidden><i aria-hidden="true"><\/i>' \+ esc\(T\('Listening', 'Hört zu', 'Escuchando'\)\)/);
    assert.match(js, /live\.hidden = !on;/, 'the pill shows exactly while it listens');
    assert.match(js, /PG\.words\.push\(\{ ms: PG\.rec \? now - PG\.t0 : -1, text: fin\.trim\(\), to: kind \}\)/);
    assert.match(js, /T\('What you said', 'Was du gesagt hast', 'Lo que dijiste'\)/);
    assert.match(js, /function stopCam\(\) \{ unlisten\(\);/, 'the camera stops, the listening stops');
    assert.doesNotMatch(js, /fetch\(|ai-proxy|credits/i, 'nothing goes to a server');
});
