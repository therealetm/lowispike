'use strict';
/* Oct 16: one Liquid Glass design for every tab (E-man: "it doesn't even look like it's the same app"). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), css = read('liquid-glass.css'), js = read('liquid-glass.js'), sw = read('sw.js');

test('the Liquid Glass layer is loaded after the per-screen styles, with the shell build, and cached by the service worker', () => {
    const build = (html.match(/name="lowi-build" content="([0-9-]+)"/) || [])[1];
    assert.ok(build);
    assert.ok(html.includes('id="lgCss" href="liquid-glass.css?v=' + build + '"'));
    assert.ok(html.includes('<script src="liquid-glass.js?v=' + build + '"></script>'));
    assert.ok(html.indexOf('id="lgCss"') > html.indexOf('community-galaxy.css'));
    assert.ok(sw.includes('"liquid-glass.css"') && sw.includes('"liquid-glass.js"'));
});

test('the UI never goes light any more: light/day only changes the world', () => {
    assert.ok(!/\[data-theme="?light"?\]/.test(html), 'index.html styles no longer key on data-theme=light');
    for (const f of ['apple-ui.css', 'top-bar.css', 'community-chat.css', 'community-galaxy.css', 'micro-book.css', 'fast-edit.css', 'finch-extras.css'])
        assert.ok(!/\[data-theme="?light"?\]/.test(read(f)), f);
    assert.ok(!/data-ui/.test(js), 'nothing turns the light UI back on');
    /* 30 Dec 2026 (DECISIONS.md "one readable look in every mode"): no light copy of the interface any more */
    /* the world itself reads data-day (body-world-3d.js), its style sheet has no light copy either */
    assert.ok(!/\[data-theme="?light"?\]/.test(read('body-world-3d.css'))); assert.match(read('body-world-3d.js'), /data-day/);
});

test('one palette: black space, glass widgets, iOS blue, no gold / beige / per-tab tint', () => {
    assert.ok(/html\.lg, html\.lg\[data-atm\] body, html\.lg body \{ background: #000 !important; \}/.test(css), 'no beige strip under the tab bar');
    assert.ok(css.includes('--gold: #0a84ff !important') && css.includes('--lg-blue: #0a84ff'));
    assert.ok(/#main > \.tab:not\(#tab-home\) \{ background-color: #000/.test(css));
    assert.ok(/backdrop-filter: var\(--lg-blur\)/.test(css));
    /* Oct 21: menu bar removed, check dropped */
    assert.ok(/-apple-system/.test(css));
    assert.ok(!/#caa15a|#ecd08f|#f4dea5|#d8b66f/i.test(css));
});

test('the glue marks the visible tab on <html> and keeps the sheet last', () => {
    assert.ok(js.includes("H.classList.add('lg')"));
    assert.ok(js.includes("setAttribute('data-lg-tab'"));
    assert.ok(js.includes("getElementById('lgCss')"));
});

test('Community is the spirit world seen from far out: metabolic, not planets; round cartoon bubbles by the speaker', () => {
    const G = require('../community-galaxy.js'), chat = read('community-chat.js'), gal = read('community-galaxy.js');
    const L = G.layout([{ uid: 'a' }, { uid: 'b' }, { uid: 'c' }], 390, 560, 'me');
    const me = L.spots.find(s => s.me);
    assert.ok(me.cell.r > 0 && me.cell.r < L.grid.rows - 1, 'you sit in a middle row, not the bottom');
    assert.ok(gal.includes('set(next,isLight,orb)') && !/ctx\.arc\(O\.cx,O\.cy,r,0,6\.283\)/.test(gal), 'no orbit rings');
    assert.ok(!/rgba\(255,244,214,\.55\)/.test(gal), 'no sun');
    /* Oct 25 (Emmanuel, real iPhone: "bugs from the circle leftovers chunking"): the deep-blue room stays, the cell discs with rims
       are gone; every speck is a small soft mote */
    assert.ok(gal.includes("'#16305a'") && !gal.includes('a cell: soft disc') && !/ctx\.ellipse\(x,y,r,r\*\.82/.test(gal) && /ctx\.arc\(x,y,s\.r,0,6\.283\)/.test(gal), 'dark-blue room with soft motes, no cell discs');
    assert.ok(chat.includes('gx.orbits={cx:mp.x,cy:mp.y') && chat.includes('sk.set(gx.lines,false,gx.orbits)'), 'the sky centres on you and draws the streams');
    assert.ok(!chat.includes("' ringed'") && !/\.cg-body\.ringed/.test(css), 'no planet rings');
    assert.ok(/html\.lg #cmPaneChat\[data-spirit-chat\] \.cg-bub \{\n    background: #fff !important;/.test(css) && /border-radius: 20px !important;/.test(css), 'white, round bubbles');
    assert.ok(/\.cg-bub::after \{ background: #fff !important;/.test(css), 'the tail points at the companion talking');
    assert.ok(/for\(const L of lines\)/.test(gal), 'the energy stream lines stay');
    assert.ok(read('index.html').includes('CMV.view === "chat" || !!document.querySelector("#tab-foryou.nm-solo")'), 'the galaxy sky (and its stream lines) runs even when the old segment state says For You');
});

test('tabs page sideways like the iPhone home screen, without stealing the world drag, pinches or Cook scrollers', () => {
    assert.ok(js.includes("const PAGES = ['home', 'foryou', 'scan', 'shelf', 'move'];"), 'every tab is a page, the camera too');
    assert.ok(/function slide\(from, to, startDx\)/.test(js) && js.includes("a.animate([") && js.includes("b.animate(["), 'tapping a tab slides both pages');
    assert.ok(js.includes("if (cur === 'home' && !onBar && e.clientX > 26 && e.clientX < W - 26) return;"), 'the 3D world keeps its drag; edges and the tab bar page');
    assert.ok(js.includes('a second finger: pinch, not paging'));
    assert.ok(js.includes('if (!onBar && hScroller(t, pageEl(cur))) return;'), 'horizontal scrollers keep their swipe');
    assert.ok(js.includes('rubber band at the first and the last page'));
    assert.ok(js.includes("prefers-reduced-motion: reduce"));
    assert.ok(/\.tab:is\(\.lg-out, \.lg-peek\) \{ opacity: 1 !important; visibility: visible !important;/.test(css));
    assert.ok(/touch-action: pan-y pinch-zoom/.test(css));
});

test('Home <-> Community stays the warp, also on a swipe: the page pulls back with the finger, no slide', () => {
    assert.ok(js.includes("const zooming = H.classList.contains('gx-out') || H.classList.contains('gx-in');"));
    assert.ok(js.includes("GZ().swipeOk(g.cur, n)") && js.includes("GZ().swipe(z, Math.abs(dx) / g.W)") && js.includes("GZ().swipeEnd(s.warp, Math.abs(s.dx) / s.W, go)"));
});

test('the camera is a page: a viewfinder page slides in, the camera opens; on the camera a swipe pages on and closes it', () => {
    assert.ok(js.includes("el.id = 'lgCamPage'") && /#main > \.lg-campage:is\(\.lg-peek, \.lg-in, \.lg-out\)/.test(css));
    assert.ok(js.includes("window.goTab('scan')"), 'landing opens the same camera as the Scan button');
    assert.ok(js.includes("querySelector('[data-b3=\"camclose\"]')"), 'leaving closes it the normal way (stream stopped)');
    assert.ok(js.includes("cam.closest('#spWorld')"), 'a camera inside a spirit world is left alone');
    assert.ok(/html\.lg body #b3Cam:not\(#spWorld \*\) \{ touch-action: pan-y; \}/.test(css));
    assert.ok(js.includes('function quietGo(n)'), 'the tab under the camera switches without a visible slide');
});
