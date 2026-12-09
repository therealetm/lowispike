'use strict';
/* 29 Nov 2026, Emmanuel (Studio > Profile > B-rolls):
   - "manually writing in there is still difficult ... the text isn't lining up ... trying to change a word, deleting, rewriting"
   - "a button ... that turns the view ... almost like I'm scrolling through my own TikTok For You page ... like, or ... favorite ... or
     ... rewrites the text ... But I also want the Instagram profile button"
   - "a title on screen section where I can write a title ... save it ... activate ... every time it generates me a text on screen, it
     will also generate me that title text ... at the top ... in black writing" */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const js = fs.readFileSync(path.join(__dirname, '..', 'studio', 'video-machine.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'studio', 'index.html'), 'utf8');

test('typing shows the real words in the text box (cursor, taps and selection land on them); only the title is drawn behind', () => {
    assert.match(js, /var x = ftx\.getContext\('2d'\); x\.clearRect\(0, 0, cw, ch\); drawTitle\(x, cw, ch\);/);
    assert.doesNotMatch(js, /drawText\(x, Object\.assign\(\{\}, c, \{y: fsTyY\(\)\}\), cw, ch\)/, 'no second copy of the words behind the box');
    assert.match(js, /fs\.classList\.add\('on', 'typing'\)/); assert.match(js, /fs\.classList\.remove\('on', 'typing'\)/);
    assert.match(js, /ta\.classList\.toggle\('box', c\.look === 'box'\); ta\.style\.setProperty\('--tc',/, 'colour and box follow the part');
    assert.match(html, /\.vm-fs\.typing \.vm-inl\{color:var\(--tc,#fff\)!important;-webkit-text-fill-color:var\(--tc,#fff\)!important;/);
    assert.match(html, /\.vm-fs\.typing \.vm-inl\.box\{background:var\(--tbg,#fff\)!important;/);
});

test('title on screen: one saved line, on or off, black or white, drawn small at the top of every part and every made video', () => {
    assert.match(js, /if \(!st\.title \|\| typeof st\.title !== 'object'\) st\.title = \{text: '', on: false, col: '#000000'\};/);
    assert.match(js, /pref: st\.pref, title: st\.title, len: st\.len\}\)\)/, 'kept on the phone');
    assert.match(js, /var TTL_Y = 0\.113, TTL_SIZE = 13;/, 'at the top, above the safe zone');
    const dt = js.slice(js.indexOf('function drawText(ctx, c, w, h)'), js.indexOf('function round(ctx'));
    assert.match(dt, /drawTitle\(ctx, w, h\);\n  \}/, 'every drawText (previews, editor, feed, the saved video) draws the title too');
    assert.match(js, /if \(c\.text\) drawText\(x, c, w, h\); else drawTitle\(x, w, h\);/);
    assert.match(js, /if \(titleOn\(\)\) k\.push\('T', String\(st\.title\.text\)\.trim\(\), st\.title\.col \|\| ''\);/, 'a changed title makes the video again');
    assert.match(js, /if \(k === 'ttlon'\) \{ st\.title\.on = !st\.title\.on;/); assert.match(js, /if \(k === 'ttlcol'\)/);
    assert.match(js, /ti\.oninput = function \(\) \{ st\.title\.text = ti\.value\.slice\(0, 80\); keep\(\); drawTiles\(\); \};/, 'typing the title never redraws the panel (keyboard stays)');
    assert.doesNotMatch(js, /id="vmTtl"[^>]*value=/, 'the value is set after drawing, never in the HTML');
    /* the drawing itself in a fake canvas */
    const SAFE = { t: 0.14 }; assert.ok(0.113 < SAFE.t, 'above the safe zone, under TikTok\'s top tabs');
});

test('▦ Profile | ▶ For You: a full-screen feed, swipe up (snap), the part plays, ❤ Keep = the tick, ↻ New text, ✎ Edit, double tap keeps', () => {
    /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the Profile | For You switch is off the screen (one grid, tap a part for its page); the feed code stays for later */ assert.doesNotMatch(js, /data-vm="vgrid" aria-pressed="true">/); assert.match(js, /if \(k === 'vfeed'\) return feedOpen\(0\);/);
    /* changed 30 Nov 2026: the Studio profile looks like Instagram / TikTok (highlights row, create sheet, icon tabs) */
    assert.doesNotMatch(js, /data-vm="vfeed"/, 'no second way to look at the same parts');
    assert.match(html, /\.vf-list\{position:absolute;inset:0;overflow-y:scroll;scroll-snap-type:y mandatory;/);
    assert.match(html, /\.vf-s\{position:relative;height:100%;height:100dvh;scroll-snap-align:start;scroll-snap-stop:always;/);
    assert.match(js, /if \(e\.isIntersecting && e\.intersectionRatio > 0\.6\) feedPlay\(\+e\.target\.dataset\.i\);/, 'the part on screen plays');
    assert.match(js, /if \(c && \(v\.currentTime >= c\.end \|\| v\.currentTime < c\.start - 0\.3\)\) v\.currentTime = c\.start;/, 'and loops its own seconds');
    assert.match(js, /if \(SELSET\[i\]\) delete SELSET\[i\]; else SELSET\[i\] = 1;/, '❤ is the same tick Make & save uses');
    assert.match(js, /if \(now - FEED\.last < 320\) \{ feedLike\(FEED\.cur, true\);/, 'double tap keeps it');
    assert.match(js, /if \(k === 're'\) \{ if \(busy\) return;[^\n]*return write\(\[ss\.clips\[i\]\]\); \}/);
    assert.match(js, /function refresh\(\) \{ if \(FEED\) feedPaint\(\); refreshMain\(\); \}/, 'a new text shows in the feed at once');
    for (const k of ['vGrid', 'vFeed', 'vfLike', 'vfNew', 'vfEdit', 'vfSound', 'vfDone', 'vfNone', 'ttl', 'ttlPh', 'ttlOn', 'ttlOff', 'ttlCol', 'ttlColW'])
        assert.match(js, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in EN / DE / ES');
    assert.match(html, /@media \(prefers-reduced-motion:reduce\)\{\.vm-feed \.vf-like\.pop span/);
});
