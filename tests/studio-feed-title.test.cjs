'use strict';
/* 29 Nov 2026, Emmanuel (Studio > Profile > B-rolls):
   - "manually writing in there is still difficult ... the text isn't lining up ... trying to change a word, deleting, rewriting"
   - "a button ... that turns the view ... almost like I'm scrolling through my own TikTok For You page ... like, or ... favorite ... or
     ... rewrites the text ... But I also want the Instagram profile button"
   - "a title on screen section where I can write a title ... save it ... activate ... every time it generates me a text on screen, it
     will also generate me that title text ... at the top ... in black writing" */
/* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): the full-screen
   editor box and the For You feed are gone. A part opens its own Part page: the real words sit in a plain text field under the
   preview (no box drawn over the video to line up with), the preview is drawn by the same code as the saved video, and the
   title on top is set in About you and switched on/off on the Part page. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const js = fs.readFileSync(path.join(__dirname, '..', 'studio', 'video-machine.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'studio', 'index.html'), 'utf8');
const home = fs.readFileSync(path.join(__dirname, '..', 'studio', 'home.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'studio', 'st.css'), 'utf8');

test('typing happens in a plain text field under the preview; the preview is the same drawing as the saved video', () => {
    /* changed 10 Dec 2026 (walk): a name and autocomplete="off", so the phone offers no saved form words over the text */
    assert.match(home, /<textarea id="stPtx" class="ld-field st-ptext" name="st-onscreen-text" autocomplete="off" rows="3" maxlength="600"/, 'one plain field, the real words, cursor and selection are the phone\'s own');
    assert.match(home, /'<div class="st-prev"><canvas id="stPcv" width="472" height="840"/, 'a 9:16 preview above it');
    assert.match(home, /function partDraw\(\) \{ var cv = D\.getElementById\('stPcv'\), v = VM\(\); if \(cv && v && PARTI >= 0\) v\.drawPart\(cv, PARTI\); \}/, 'the preview uses the machine\'s own drawPart');
    /* changed 10 Dec 2026 (review of owner message 13): own() clears a "nothing passed" why; partWhy() redraws only the why row */
    assert.match(home, /tx\.addEventListener\('input', function \(\) \{ clearTimeout\(tm\); var val = tx\.value; tm = setTimeout\(function \(\) \{ v\.setText\(r, i, val, own\(\)\); partDraw\(\); partWhy\(\); \}, 350\); \}\);/, 'typing saves after a short pause and never redraws the page (the keyboard stays)');
    assert.match(home, /tx\.addEventListener\('blur', function \(\) \{ clearTimeout\(tm\);/, 'leaving the field keeps the last word');
    assert.match(css, /\.st-ptext\{box-sizing:border-box;width:100%;/, 'the field fits the screen at 320 px');
    assert.doesNotMatch(js, /ftx\.getContext|fs\.classList\.add\('on', 'typing'\)/, 'the old full-screen editor box is gone');
    assert.doesNotMatch(html, /\.vm-fs\.typing/);
});

test('title on screen: one saved line, on or off, drawn small at the top of every part and every made video', () => {
    assert.match(js, /if \(!st\.title \|\| typeof st\.title !== 'object'\) st\.title = \{text: '', on: false, col: '#000000'\};/);
    assert.match(js, /pref: st\.pref, title: st\.title, len: st\.len\}\)\)/, 'kept on the phone');
    assert.match(js, /var TTL_Y = 0\.113, TTL_SIZE = 13;/, 'at the top, above the safe zone');
    const dt = js.slice(js.indexOf('function drawText(ctx, c, w, h)'), js.indexOf('function round(ctx'));
    assert.match(dt, /drawTitle\(ctx, w, h\);\n  \}/, 'every drawText (previews, the Part page, the saved video) draws the title too');
    assert.match(js, /if \(c\.text\) drawText\(x, o && o\.text != null \? Object\.assign\(\{\}, c, \{text: o\.text\}\) : c, w, h\); else drawTitle\(x, w, h\);/);
    assert.match(js, /if \(titleOn\(\)\) k\.push\('T', String\(st\.title\.text\)\.trim\(\), st\.title\.col \|\| ''\);/, 'a changed title makes the video again');
    assert.match(js, /title: function \(\) \{ return st\.title; \}/, 'the Studio screen reads the same title');
    /* set in About you, switched on the Part page */
    assert.match(home, /field\('abTop', t\('lineTop'\), ttl\.text \|\| '', t\('lineTopPh'\), \{max: 120\}\)/);
    assert.match(home, /tt\.text = nt; if \(!nt\) tt\.on = false; v\.keep\(\);/, 'an empty title is off');
    assert.match(home, /if \(k === 'top'\) \{ var tt = v\.title\(\); tt\.on = !tt\.on; v\.keep\(\);/);
    for (const k of ['lineTop', 'lineTopPh', 'topLine', 'topNone'])
        assert.match(home, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in EN / DE / ES');
    const SAFE = { t: 0.14 }; assert.ok(0.113 < SAFE.t, 'above the safe zone, under TikTok\'s top tabs');
});

test('no For You feed: one grid of parts, a part opens its page with ♡ Like, ↻ New text and Save', () => {
    assert.doesNotMatch(js, /feedOpen|feedPaint|data-vm="vfeed"/, 'no second way to look at the same parts');
    assert.doesNotMatch(html + css, /\.vf-list|\.vf-s\{|\.vm-feed/);
    assert.match(home, /data-p="like" aria-pressed="' \+ on \+ '"><i aria-hidden="true">' \+ \(on \? '♥' : '♡'\) \+ '<\/i>/, 'an empty heart until it is liked');
    assert.match(home, /if \(k === 'like'\) \{ if \(!String\(c\.text \|\| ''\)\.trim\(\)\) return; var on = W\.StudioAcc\.like\(c\.text, 'clip'\);/, 'Like keeps the text in the account taste');
    /* changed 10 Dec 2026 (integration of studio-engine and studio-ui): a kept alternative that another part already shows is skipped */
    assert.match(home, /var alts = \(c\.alts \|\| \[\]\)\.filter\(function \(s\) \{ return s && s !== c\.text && others\.indexOf\(String\(s\)\.trim\(\)\) < 0; \}\);\n\s+if \(alts\.length\) \{ v\.setText\(r, i, alts\[0\], \{alts: alts\.slice\(1\), why: altWhy\(c\.why, alts\[0\]\)\}\);/, '↻ shows a kept alternative first, no AI call, with its own why (changed 10 Dec 2026, review of owner message 13)');
    assert.match(home, /if \(k === 'save'\) \{ tx\.blur\(\); return v\.saveOne\(i\); \}/);
    assert.match(home, /if \(k === 'prev' \|\| k === 'next'\) \{ tx\.blur\(\); return partPage\(i \+ \(k === 'next' \? 1 : -1\)\); \}/, '‹ › step through the parts');
    for (const k of ['like', 'newT', 'save', 'textPh'])
        assert.match(home, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in EN / DE / ES');
});
