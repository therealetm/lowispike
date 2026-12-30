'use strict';
/* 19 Dec 2026 (the owner, 17 Dec: "there's enough space below her name and birthday, right? Let's give that space to their
   companion ... everyone's companion lives within that space, which they can freely fly around there, roam around there ...
   just freely being able to have fun and roam around").
   Pins chat-card-companion.js: on every text and voice card of the Community chat the SENDER's companion roams the free space.
   She never touches the name, the details line, the quote, the message, the play bar or the heart and never leaves the card
   (the free space is measured; she only moves inside one empty rectangle at a time); the card keeps its height (a strip only
   when there is no room at all); one shared loop, only cards in view, nothing while hidden; the same person, the same
   companion; Reduce Motion: she rests still; picture cards stay as they are; and the wiring (index.html, sw.js). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../chat-card-companion.js');
const PS = require('../profile-share-core.js');
const SRC = read('chat-card-companion.js'), CSS = read('chat-card-companion.css');

const hits = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/* a card like the owner's screenshot (350 x 190): name, details line, reply quote, play bar, heart */
const CARD = { W: 350, H: 190 };
const THINGS = [
    { x: 12, y: 10, w: 60, h: 22 },      /* name */
    { x: 12, y: 32, w: 190, h: 24 },     /* star sign · type · birthday */
    { x: 12, y: 60, w: 160, h: 44 },     /* reply quote */
    { x: 12, y: 112, w: 230, h: 50 },    /* play bar */
    { x: 308, y: 150, w: 36, h: 36 }     /* heart */
];
const EDGES = (W, H) => [{ x: -9, y: -9, w: W + 18, h: 14 }, { x: -9, y: H - 5, w: W + 18, h: 14 }, { x: -9, y: -9, w: 14, h: H + 18 }, { x: W - 5, y: -9, w: 14, h: H + 18 }];
const body = (st, size) => ({ x: st.x - size * 0.4, y: st.y - size / 2, w: size * 0.8, h: size });

test('rooms: the empty rectangles between the things, biggest first, none over a thing, none inside another', () => {
    const r = C.rooms(CARD.W, CARD.H, THINGS, 24, 28);
    assert.ok(r.length >= 2);
    for (const a of r) {
        assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= CARD.W && a.y + a.h <= CARD.H, 'inside the card');
        assert.ok(a.w >= 24 && a.h >= 28);
        for (const t of THINGS) assert.ok(!hits(a, t), 'a room lies on a thing: ' + JSON.stringify([a, t]));
        for (const b of r) if (a !== b) assert.ok(!(a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h), 'a room inside another');
    }
    for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].w * r[i - 1].h >= r[i].w * r[i].h);
    /* the space right of the name and the details line is one of them */
    assert.ok(r.some(a => a.x <= 210 && a.x + a.w === CARD.W && a.y === 0));
});

test('rooms: an empty card is one room, a full card has none', () => {
    assert.deepStrictEqual(C.rooms(200, 100, [], 20, 20), [{ x: 0, y: 0, w: 200, h: 100 }]);
    assert.deepStrictEqual(C.rooms(200, 100, [{ x: -5, y: -5, w: 300, h: 200 }], 20, 20), []);
    assert.deepStrictEqual(C.rooms(200, 100, [{ x: 0, y: 0, w: 190, h: 100 }], 20, 20), []);   /* 10 px left: too narrow */
});

test('plan: the biggest her that fits; smaller on a tight card; none when there is no room', () => {
    const big = C.plan(CARD.W, CARD.H, THINGS.concat(EDGES(CARD.W, CARD.H)));
    assert.strictEqual(big.size, C.SIZES[0]);
    assert.ok(big.rooms.length >= 1 && big.rooms.length <= 3);
    /* only a 26 px column is free: she is the smallest */
    const tight = C.plan(300, 120, [{ x: 0, y: 0, w: 274, h: 120 }]);
    assert.strictEqual(tight.size, C.SIZES[C.SIZES.length - 1]);
    assert.strictEqual(C.plan(300, 120, [{ x: 0, y: 0, w: 290, h: 120 }]), null);
    assert.ok(C.SIZES.every(s => s <= 34), 'she is small');
    assert.ok(C.STRIP <= 28, 'the strip is small');
});

test('her swim: 4 minutes on the card, never on a thing, never out, and she does travel', () => {
    const obs = THINGS.concat(EDGES(CARD.W, CARD.H)), pl = C.plan(CARD.W, CARD.H, obs);
    for (const seed of [1, 77, 4242, 99991]) {
        const st = C.start(pl, seed), text = { x: 127, y: 137 };
        let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9, near = 1e9, far = 0;
        for (let i = 0; i < 60 * 240; i++) {
            C.step(st, pl, 1 / 60, text);
            /* her whole picture, with the room her turn and pulse need */
            const n = C.need(pl.size), b = { x: st.x - n.w / 2, y: st.y - n.h / 2, w: n.w, h: n.h };
            for (const t of obs) assert.ok(!hits({ x: b.x + 0.02, y: b.y + 0.02, w: b.w - 0.04, h: b.h - 0.04 }, t), 'seed ' + seed + ' frame ' + i + ': she is on a thing ' + JSON.stringify([b, t]));
            assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= CARD.W && b.y + b.h <= CARD.H, 'she left the card');
            assert.ok(pl.rooms.some(r => C.inside(r, st.x, st.y)));
            minx = Math.min(minx, st.x); maxx = Math.max(maxx, st.x); miny = Math.min(miny, st.y); maxy = Math.max(maxy, st.y);
            const d = Math.hypot(st.x - text.x, st.y - text.y); near = Math.min(near, d); far = Math.max(far, d);
        }
        assert.ok(maxx - minx > 40 && maxy - miny > 20, 'seed ' + seed + ': she hardly moved ' + [maxx - minx, maxy - miny]);
        assert.ok(far - near > 40, 'she swims toward the message and away again');
        assert.ok(Math.abs(st.tilt) <= 16.01, 'her turn stays gentle');
    }
});

test('her swim: slow and calm (a drift, not a dash), she pauses, and two people never swim in step', () => {
    const pl = C.plan(CARD.W, CARD.H, THINGS.concat(EDGES(CARD.W, CARD.H)));
    const a = C.start(pl, C.hash('person-a|m1')), b = C.start(pl, C.hash('person-b|m1'));
    assert.ok(a.x !== b.x || a.y !== b.y);
    let top = 0, still = 0;
    for (let i = 0; i < 60 * 120; i++) { const x = a.x, y = a.y; C.step(a, pl, 1 / 60, null); const v = Math.hypot(a.x - x, a.y - y) * 60; top = Math.max(top, v); if (v < 0.5) still++; }
    assert.ok(top <= 20, 'top speed ' + top + ' px/s');
    assert.ok(still > 60, 'she rests now and then');
    /* a long frame (a busy phone) never throws her: the step is capped */
    const c = C.start(pl, 5); for (let i = 0; i < 400; i++) C.step(c, pl, 3, null);
    assert.ok(pl.rooms.some(r => C.inside(r, c.x, c.y)));
});

test('a card that changes under her (a heart arrives, the phone turns): she is put back into free space', () => {
    const pl = C.plan(CARD.W, CARD.H, THINGS.concat(EDGES(CARD.W, CARD.H))), st = C.start(pl, 9);
    for (let i = 0; i < 600; i++) C.step(st, pl, 1 / 60, null);
    const more = THINGS.concat([{ x: 200, y: 0, w: 150, h: 60 }], EDGES(CARD.W, CARD.H)), pl2 = C.plan(CARD.W, CARD.H, more);
    C.settle(st, pl2);
    assert.ok(pl2.rooms.some(r => C.inside(r, st.x, st.y)));
    for (let i = 0; i < 3000; i++) { C.step(st, pl2, 1 / 60, null); const b = body(st, pl2.size); for (const t of more) assert.ok(!hits({ x: b.x + .02, y: b.y + .02, w: b.w - .04, h: b.h - .04 }, t)); }
});

test('Reduce Motion: she rests in the corner of her space, upright, with no pulse', () => {
    const pl = C.plan(CARD.W, CARD.H, THINGS.concat(EDGES(CARD.W, CARD.H))), p = C.rest(pl), r = pl.rooms[0];
    assert.deepStrictEqual(p, { x: r.x + r.w, y: r.y + r.h });
    const st = Object.assign(C.start(pl, 3), p, { tilt: 9, ph: 1.2 });
    assert.match(C.pose(st, pl.size, true), /rotate\(0\.0deg\) scale\(1\.000,1\.000\)$/);
    assert.match(SRC, /function tick\(t\) \{\s*raf = 0; if \(!live\.size \|\| D\.hidden \|\| reduced\(\)\)/, 'no frame runs with Reduce Motion');
    /* 30 Dec 2026: on a photo she rests next to the name, not in the far corner */
    assert.match(SRC, /if \(reduced\(\)\) \{ const p = rest\(pl, m\.name\);/); const q = C.rest(pl, { x: r.x - 50, y: r.y }); assert.strictEqual(q.x, r.x, 'the spot of her space nearest to the name');
    assert.match(SRC, /mq\.addEventListener\('change'/, 'switching Reduce Motion while the chat is open is followed');
});

test('whose companion: the shared look or your own, else the star sign of the shared birthday and the level, else the calm pearl', () => {
    const people = [{ uid: 'u1', n: 'Tavi', bday: '0004-06-16', lv: 12 }, { uid: 'u2', n: 'Benno', bday: '', lv: 5 }, { uid: 'u3', n: 'Odd', bday: '1990-06-16', lv: 2 }];
    assert.deepStrictEqual(C.lookFor('u1', { people, ps: PS }), { kind: 'sign', sign: 'gemini', level: 12 });
    assert.deepStrictEqual(C.lookFor('u2', { people, ps: PS }), { kind: 'plain', sign: '', level: 5 });
    assert.strictEqual(C.lookFor('u9', { people, ps: PS }).kind, 'plain', 'someone unknown: the neutral one');
    assert.strictEqual(C.lookFor('u3', { people, ps: PS }).kind, 'plain', 'a birthday with a year is not a shared day: never read');
    assert.strictEqual(C.lookFor('me', { people, ps: PS, scope: 'me' }).kind, 'look');
    assert.strictEqual(C.lookFor('u2', { people, ps: PS, shared: true }).kind, 'look');
    /* the same person, the same answer, on every card */
    assert.deepStrictEqual(C.lookFor('u1', { people, ps: PS }), C.lookFor('u1', { people, ps: PS }));
    /* the picture is asked by person (uid), never by message: stable on every card */
    assert.match(SRC, /function faceHTML\(uid\)/);
    assert.match(SRC, /C\.face\(uid, key\)/, 'the chat\'s own drawing of a person (LowiCommunity.face)');
    assert.match(SRC, /P\.svg\(null, key, \{ sign: L\.sign, level: L\.level \}\)/, 'else the portrait by sign and level (companion-portrait.js)');
});

test('which cards: text and voice cards with a sender; never picture cards, never the chat\'s own lines', () => {
    /* changed 20 Dec 2026 (the owner: "only on their last message. Ideally, even the picture"): single photo cards (.lm-card) take part
       too, albums never; and only each person's newest card (tests/meal-label-20261220.test.cjs) */
    assert.match(SRC, /const CARD = 'article\.cm-msg\.cp-msg'/);
    assert.match(SRC, /!a\.classList\.contains\('cp-local'\) && !a\.querySelector\('\.cs-album'\) && \(!a\.querySelector\('\.cm-bub\.cm-pbub'\) \|\| !!a\.querySelector\('\.cm-bub\.lm-card'\)\) && !!uidOf\(a\)/);
    /* what she must not touch */
    for (const k of ['.cs-by > *', '.cm-quote', '.cs-voice', '.cm-t', '.cm-rx > *', '.cs-delivery']) assert.ok(SRC.includes(k), k);
    assert.match(SRC, /selectNodeContents\(meta\)/, 'the details line counts by its words');
    /* community-chat.js still draws those things under those names */
    const chat = read('community-chat.js');
    for (const k of ['class="cm-quote"', "'cs-voice'", 'class="cm-t"', 'class="cm-rx"', 'class="cm-meta"', 'class="cs-by"', ' cm-pbub', ' cm-tpost', "face:(uid,key)=>mate(uid,key)"]) assert.ok(chat.includes(k), 'community-chat.js lost ' + k);
});

test('cheap: one shared loop, only cards in view, nothing while hidden, no layout read in the loop, no canvas', () => {
    assert.strictEqual((SRC.match(/requestAnimationFrame\(tick\)/g) || []).length, 2, 'one loop (started in one place, kept alive in one place)');
    const tick = /function tick\(t\) \{[\s\S]*?\n    \}/.exec(SRC)[0];
    assert.ok(!/getBoundingClientRect|offset(Width|Height|Top|Left)|client(Width|Height)|getComputedStyle/.test(tick), 'the loop reads no layout');
    assert.match(tick, /for \(const a of live\)/);
    assert.match(SRC, /new root\.IntersectionObserver/);
    assert.match(SRC, /s\.vis = e\.isIntersecting; if \(!s\.vis\) live\.delete\(a\)/, 'a card out of view stops');
    assert.match(SRC, /if \(!s \|\| !s\.stale \|\| !s\.vis \|\| !a\.isConnected\) continue;/, 'only cards in view are measured');
    assert.ok(!/getContext|WebGL|new Image|<canvas/i.test(SRC), 'no canvas, no 3D of her own');
    assert.ok(!/innerHTML\s*=[^;]*;[^\n]*requestAnimationFrame\(tick\)/.test(SRC));
    assert.match(CSS, /\.cc-pet\{[^}]*pointer-events:none/, 'she lets every tap through');
    assert.match(CSS, /\.cc-pet\{[^}]*z-index:-1/, 'she is drawn under the card\'s content');
    assert.match(SRC, /setAttribute\('aria-hidden', 'true'\)/, 'decoration: not read out');
});

test('the card keeps its height: a strip only when there is no room at all, decided once per content', () => {
    /* changed 20 Dec 2026: a photo card never grows a strip (her room there is the head row) */
    assert.match(SRC, /if \(!pl\) \{[\s\S]{0,260}if \(!s\.strip && !a\.querySelector\('\.cm-bub\.lm-card'\)\) \{ s\.strip = true; a\.classList\.add\('cc-strip'\)/);
    assert.match(SRC, /if \(s\.strip && s\.csig !== m\.sig\)/);
    assert.strictEqual((CSS.replace(/\/\*[\s\S]*?\*\//g, '').match(/padding-|min-height|border-/g) || []).length, 2, 'nothing else in the stylesheet makes a card taller (padding-bottom of the strip, her own border-radius)');
    assert.match(CSS, /\.cc-strip\.cc-strip\{padding-bottom:calc\(var\(--nm-m,12px\) \+ 26px\)!important\}/);
    assert.strictEqual(C.STRIP, 26);
});

test('wiring: loaded by index.html, kept offline by sw.js, community-chat.js untouched, no words of her own', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="stylesheet" href="chat-card-companion\.css\?v=[\d-]+"><script src="chat-card-companion\.js\?v=[\d-]+"><\/script>\n<script src="cave-gifts\.js/);
    assert.match(read('sw.js'), /STATIC\.push\("chat-card-companion\.js", "chat-card-companion\.css"\)/);
    assert.ok(!read('community-chat.js').includes('LowiCardCompanion'));
    assert.match(SRC, /getElementById\('cmList'\)/);
    assert.match(SRC, /mo\.observe\(list, \{ childList: true, subtree: true \}\)/);
    assert.ok(!/aria-label|textContent\s*=/.test(SRC), 'she carries no copy (nothing to translate)');
    assert.ok(typeof C.sync === 'function' && typeof C.attach === 'function');
});
