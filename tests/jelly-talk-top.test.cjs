/* jelly-talk.js (9 Dec 2026, later): the talk field and your line at the TOP of the screen, so the phone's keyboard never covers
   what you type or her; her speech a jelly bubble of her world that grows out of her, a thought a bubble rising from her. */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const T = require('../jelly-talk.js'); const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('jelly-talk.js'), film = read('jelly-film.js');
const rule = sel => { const i = src.indexOf("'" + sel + '{'); assert.ok(i >= 0, sel + ' has a rule'); return src.slice(i, src.indexOf("}'", i)); };

test('the field and your line sit at the top of the screen, never at the bottom where the keyboard comes', () => {
    const form = rule('#jtForm'), you = rule('#jtYou');
    assert.match(form, /top:'\s*\+\s*top/); assert.doesNotMatch(form, /bottom:/);
    assert.match(you, /top:'\s*\+\s*top/); assert.doesNotMatch(you, /bottom:calc/);
    assert.match(src, /env\(safe-area-inset-top,0px\) \+ var\(--jt-top,8px\) \+ var\(--jt-vv,0px\)/, 'under the notch, and with the part of the page you see');
    assert.doesNotMatch(src, /S\.form\.style\.bottom/, 'the old "stay above the keyboard" bottom is gone');
    assert.match(src, /html\.jf-on #jtForm,html\.jf-on #jtYou\{--jt-top:64px\}/, 'under the film stop pill while filming');
});
test('with the keyboard open her water is lifted just enough that she stays whole between the field and the keyboard', () => {
    const base = { top: 140, bottom: 508, kb: 336, lift: 0 };
    assert.strictEqual(T.liftFor({ ...base, kb: 0, y: 600, h: 120 }), 0, 'no keyboard: no lift');
    assert.strictEqual(T.liftFor({ ...base, y: 300, h: 120 }), 0, 'already whole in the room: stays');
    const l = T.liftFor({ ...base, y: 600, h: 120 }); assert.ok(l > 0 && l <= base.kb, 'lifted: ' + l);
    assert.ok(600 - l + 60 + 16 <= base.bottom + 0.5 && 600 - l - 60 >= base.top, 'whole between field and keyboard');
    assert.ok(T.liftFor({ ...base, y: 2000, h: 120 }) <= base.kb, 'never more than the keyboard is tall (no edge shows)');
    const tall = T.liftFor({ ...base, y: 600, h: 500 }); assert.strictEqual(tall, 600 - (140 + 508) / 2, 'taller than the room: her middle in its middle');
    assert.strictEqual(T.liftFor({ ...base, y: 300, h: 120, lift: 40 }), 40, 'a lift that still fits is kept (she does not jump)');
    assert.match(src, /function closeForm\(\)[\s\S]{0,400}liftStep/, 'she sinks back when the field closes');
});
test('her speech is a jelly bubble: wet membrane, light inside, small bubbles leading to her; it wobbles in', () => {
    const b = rule('#jtBubble');
    assert.match(b, /' \+ WET/); assert.match(src, /const WET = '-webkit-backdrop-filter:blur/); assert.match(b, /border-radius:40px 46px 41px 47px/);
    assert.match(b, /width:max-content;/, 'near the screen edge a long line stays wide, not a column of single words');
    assert.doesNotMatch(src, /rotate\(45deg\)/, 'no square tail any more');
    assert.match(src, /#jtBubble::after\{'\s*\+\s*dot/); assert.match(src, /#jtBubble::before\{'\s*\+\s*dot/);
    assert.match(src, /--jt-dx/, 'its small bubbles lean to her at the screen edge');
    assert.match(src, /@keyframes jtIn\{0%\{opacity:0;transform:' \+ AT \+ ' translateY\(24px\) scale\(\.16\)/, 'it grows out of her');
});
test('what she says by herself is a thought: the same bubble, its small bubbles rising; answers are speech', () => {
    assert.match(src, /#jtBubble\.jt-think\.on::after\{animation:jtRise/);
    assert.match(src, /const l = speak\(0, !first, true\)/, 'her chatter is a thought');
    assert.match(src, /function show\(l, ms, plain, think\)[\s\S]{0,200}classList\.toggle\('jt-think', !!think\)/);
});
/* 15 Dec 2026 (the owner: "no X buttons, one back arrow top left on every screen"): the field's X became the app's round Back, top left
   (tests/ask-one-field-20261215.test.cjs); this test pinned the X cell and now pins the Back in its place */
test('send, film and Back are small cells with symbols; their names are spoken in EN, DE and ES', () => {
    assert.match(src, /class="jt-cell jt-ok">' \+ ICON\.send/); assert.match(src, /class="jt-back" data-no-bx>' \+ ICON\.back/);
    assert.doesNotMatch(src, /jt-x/, 'no X any more');
    assert.match(src, /className = 'jt-cell jt-film'; fb\.innerHTML = ICON\.film; fb\.setAttribute\('aria-label', film\.label\(\)\)/);
    assert.doesNotMatch(src, /\.jt-ok'\)\.textContent/, 'no word on the send cell');
    for (const k of ['ok', 'back', 'ph', 'ask', 'askPlain']) for (const l of ['en', 'de', 'es']) assert.ok(T.TX[k][l], k + '.' + l);
    assert.match(src, /setAttribute\('aria-label', tx\('ok'\)\)/); assert.match(src, /bk\.setAttribute\('aria-label', tx\('back'\)\)/);
    assert.match(src, /\.jt-cell\{[^}]*width:46px;height:46px/, 'touch targets of at least 44 px');
    assert.match(src, /\.jt-back\{[^}]*width:44px;height:44px/, 'the Back too');
});
test('reduced motion: nothing wobbles, grows, rises or drops', () => {
    const m = src.slice(src.indexOf('@media (prefers-reduced-motion:reduce){#jtBubble'));
    for (const s of ['#jtBubble.on', '#jtBubble.jt-think.on::after', '#jtForm{animation:none}', '#jtYou.on{animation:none}']) assert.ok(m.includes(s), s);
    assert.match(m, /animation:none!important/);
});
test('the film draws the same jelly bubble with its small bubbles, and your pearl line at the top', () => {
    assert.match(film, /function jelly\(g, x, y, w, h, r, k, mine, think\)/);
    assert.match(film, /function dot\(g, cx, cy, r, k\)/);
    assert.match(film, /jt-below/); assert.match(film, /jt-think/);
    assert.match(film, /const y = mine \|\| below \? Math\.max\(8 \* k, r\.top \* k\)/, 'your line hangs from the top as on the screen');
});
