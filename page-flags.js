/* What is open right now, as marks on <html> (30 Dec 2026).
   WHY: the owner, on his iPhone: "going from room to room, from interface to interface, also takes too long, like 1 second. That's
   unacceptable. Fix that." The cause was not one screen. Eighteen style rules asked the question "does the page contain ...?" of <html>
   itself (html:has(#sheetwrap.open) .x and the like). A browser cannot know which part of the page such a rule may change, so after EVERY
   small change anywhere (a message drawn, a class set, a number counted up) it worked out the look of the whole app again, about 1700
   elements. Measured on this machine: 55 ms for adding one empty box to the chat, 0.1 ms without those rules; a phone is 3 to 5 times
   slower. Opening the app did it more than a hundred times.
   NOW: the few states those rules ask about are kept here as classes on <html>, and the rules read the class. A class change only
   touches the elements a rule names. tests/fast-rooms-20261230.test.cjs refuses a new :has() on html, body, #app, #main or a tab.
     on-back       the app's one round Back (#lwBX) is on screen            on-secx     it stands in for the Community X (#secX)
     on-sheet      the bottom sheet (#sheetwrap) is open                    on-sheetpage  ... and it is a page (#sheet.lw-page)
     on-comm       the Community tab is the open tab                        on-list     the shopping list or Shop at ... is open
     on-r2page     a full page of the overlay kind is on top                on-capture  the companion's own capture screen is open
     on-upd, on-tour1   the old update card and the old tour, if one of them is ever drawn
   It watches only the elements that carry those states (their class), and the direct children of <body> and #app, never the whole page. */
(function (W, D) {
    'use strict';
    if (!D || !D.documentElement || !D.documentElement.classList || !W.MutationObserver) return;
    const H = D.documentElement, seen = new WeakSet(), id = x => D.getElementById(x), has = (e, c) => !!(e && e.classList && e.classList.contains(c));
    function flag(name, on) { if (H.classList.contains(name) !== !!on) H.classList.toggle(name, !!on); }
    function read() {
        const back = id('lwBX'), sw = id('sheetwrap'), sheet = has(sw, 'open');
        flag('on-back', has(back, 'on') && !has(back, 'bx-aside')); flag('on-secx', has(id('secX'), 'lw-bx-src'));
        flag('on-sheet', sheet); flag('on-sheetpage', sheet && has(id('sheet'), 'lw-page'));
        flag('on-comm', has(id('tab-foryou'), 'active')); flag('on-list', has(id('lsCart'), 'open') || has(id('lcShop'), 'open'));
        flag('on-capture', has(id('spWorld'), 'sp-capture')); flag('on-upd', has(id('lcUpd'), 'g1-landed')); flag('on-tour1', !!id('g1Tour'));
        let page = false; for (const e of pages) { if (e.parentNode !== D.body) { pages.delete(e); continue; } if (has(e, 'r2-page') && has(e, 'on') && !has(e, 'off') && !has(e, 'r2-parked')) page = true; }
        flag('on-r2page', page);
    }
    const pages = new Set(), IDS = ['lwBX', 'secX', 'sheetwrap', 'sheet', 'tab-foryou', 'lsCart', 'lcShop', 'spWorld', 'lcUpd'];
    const cls = new W.MutationObserver(read), kids = new W.MutationObserver(() => { find(); read(); });
    function hold(e) { if (e && !seen.has(e)) { seen.add(e); cls.observe(e, { attributes: true, attributeFilter: ['class'] }); } }
    function find() {
        IDS.forEach(k => hold(id(k)));
        D.querySelectorAll('body > .r2-ov').forEach(e => { pages.add(e); hold(e); });
        const app = id('app'); if (app && !seen.has(app)) { seen.add(app); kids.observe(app, { childList: true }); }
        if (D.body && !seen.has(D.body)) { seen.add(D.body); kids.observe(D.body, { childList: true }); }
    }
    W.LowiFlags = { read: () => { find(); read(); } };
    find(); read();
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => { find(); read(); });
})(typeof window !== 'undefined' ? window : globalThis, typeof document !== 'undefined' ? document : null);
