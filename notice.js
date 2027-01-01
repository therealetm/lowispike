/* LOWiSPIKE: the one notice of the whole app and the Creator Studio.
   30 Dec 2026, Emmanuel: "when something doesn't work, it needs to be a red disclaimer, red button ... it's just written there in words, just
   tiny. Nobody reads it, nobody sees it" and "even the notifications are too fast, or you don't even notice them, and from the design it
   doesn't even fit. Every pop-up should have a similar design. And with this distinguished glowing color and a universal design shape".

   LowiNotice.show(text, { kind, ms, action: { t, fn }, title, cls, under })
     kind: 'ok' (it worked), 'info', 'work' (something is running), 'err' (it did not work). Left out, the text says it (kindOf).
     A notice is one card above the menu bar: the app's dark box, the glowing line, a symbol, words you can read. It stays as long as
     reading takes (read-time-core.js, never under 4.5 s). A failure is red, has a red button and stays until it is tapped; nothing that
     went well may push it away. Any other card closes on a tap.
   LowiNotice.box({ title, text, button, attr }) -> markup: the same red box standing IN a page, where the thing failed.
   LowiNotice.inner(text) -> { kind, html }: symbol and words for a message a screen shows in its own place. close(), kindOf(text).
   The element is #toast, as before, so the word pass (translation) and everything that listens to it keep working. notice.css draws it.
   XP has its own counter (xp-toast) and is no notice. Nothing here appears by itself: every notice answers something the person did. */
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root && root.document) root.LowiNotice = api;
})(typeof window !== 'undefined' ? window : null, function (W) {
    'use strict';
    const MIN = 4500, ERR_MAX = 60000, WORK_MAX = 20000;
    /* "It did not work", as the app says it in its three languages. Deliberately about the act (could not, not sent, no connection), never
       about food ("spike", "too much sugar") and never about a plain "you won't see". */
    const ERR = new RegExp([
        'didn[\\u2019\']?t (work|send|save|load|go|open|start|answer|come|find|arrive)', 'did not (work|send|save|load|go|open|start|answer|let|come|arrive)', 'could(n[\\u2019\']?t| not)\\b', 'can[\\u2019\']?t (reach|open|save|send|load|find|read|play|connect)\\b', 'cannot\\b',
        '\\bfailed\\b', '\\bnot (saved|sent|deleted|possible|available|found|uploaded|connected|shared|posted|loaded)\\b', 'isn[\\u2019\']?t (available|a video|a photo|a picture)', '\\bno (connection|internet|signal)\\b', '\\boffline\\b', 'went wrong', '\\btry (it )?again\\b', '(storage|phone) is full', 'not enough space', '\\bunavailable\\b', 'too (big|large|long) (to|for)',
        'nicht (geklappt|gespeichert|gesendet|gel\\u00f6scht|m\\u00f6glich|verf\\u00fcgbar|erreichbar|erreicht|geladen|gefunden|hochgeladen|verbunden|geteilt|gepostet)', 'konnte(n)? .{0,60}nicht', 'nicht .{0,30}werden', 'lie\\u00df(en)? sich .{0,40}nicht', 'klappt(e)? .{0,30}nicht', 'ging(en)? .{0,30}nicht', 'geht (gerade |hier |leider |so |jetzt |noch )?nicht', 'fehlgeschlagen', '\\bfehler\\b', 'keine? (verbindung|internet|empfang)', 'versuch.{0,40}(noch ?mal|noch einmal|erneut)', '(speicher|handy) ist voll', 'nicht genug platz', 'zu gro\\u00df',
        'no se (pudo|pudieron|puede|ha podido|guard\\u00f3|envi\\u00f3|encontr\\u00f3|ha guardado|ha enviado|ha eliminado)', 'no (funcion|est\\u00e1 disponible|hay conexi\\u00f3n|disponible)', 'fall\\u00f3', 'sin conexi\\u00f3n', '\\berror\\b', 'int\\u00e9ntalo', 'vuelve a intentar', 'est\\u00e1 lleno', 'no hay espacio'
    ].join('|'), 'i');
    const OK = /(\u2713|\u2714|\u2705)|^\+\s?\d+ XP|^(saved|copied|link copied|sent|shared|posted|deleted|removed|added|done|started|gestartet|empezad|gespeichert|kopiert|link kopiert|gesendet|geteilt|gepostet|gel\u00f6scht|entfernt|hinzugef\u00fcgt|fertig|erledigt|guardad|copiad|enlace copiado|enviad|compartid|publicad|eliminad|a\u00f1adid|listo|hecho)/i;
    function kindOf(text) { const s = String(text == null ? '' : text).trim(); if (/(\u2026|\.\.\.)$/.test(s) && !ERR.test(s)) return 'work'; return ERR.test(s) ? 'err' : OK.test(s) ? 'ok' : 'info'; }

    const IC = {
        ok: '<path d="M5 12.6l4.6 4.6L19 7.6"/>', err: '<path d="M12 6.5v7M12 17.4v.1"/>', info: '<path d="M12 11v6.5M12 6.6v.1"/>', work: '<path d="M12 4a8 8 0 1 0 8 8"/>'
    };
    const ico = k => '<span class="lwn-i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' + IC[k] + '</svg></span>';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function lang() { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || W.localStorage.getItem('lowispike.lang') || ''; } catch (e) { } try { l = l || W.document.documentElement.lang || ''; } catch (e) { } l = String(l || 'en').slice(0, 2).toLowerCase(); return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
    const TX = { ok: ['OK', 'OK', 'OK'], close: ['Close this notice', 'Hinweis schlie\u00dfen', 'Cerrar el aviso'] };
    function stay(text, kind, ms) {
        if (kind === 'err') return ERR_MAX; if (kind === 'work') return Math.max(+ms || 0, WORK_MAX);
        const R = W && W.LowiReadTime; const need = R && R.ms ? R.ms(text, { min: MIN }) : Math.max(MIN, 2000 + String(text || '').length * 55);
        return Math.max(need, +ms || 0);
    }
    /* it stands just above whatever holds the bottom of this screen (menu bar, composer, a page's own buttons), never on it */
    const BARS = '#rdDock,.cm-compose,.ak-bar,.pk-foot,.pk-undo,.gr-foot,.kg-s-add,.rvp-foot,.sh-bar,.stt-card,#selbar,.b3-cbot,.ate-bar.on,.p2-cknav,[data-foot]';
    function lift(t, under, up) {
        const D = W.document, vh = W.innerHeight || 0; let top = vh;
        try {
            D.querySelectorAll(BARS).forEach(b => {
                const r = b.getBoundingClientRect(); if (!r.height || !r.width || r.height > vh * .45 || r.bottom < vh - 150 || r.top > vh - 16) return;
                const c = W.getComputedStyle(b); if (c.visibility === 'hidden' || +c.opacity === 0) return; top = Math.min(top, r.top);
            });
            /* the app is still opening: the bar and the tabs are not there yet, but they come exactly here */
            if (top === vh && D.documentElement.classList.contains('rd-p1') && !D.getElementById('rdDock')) top = vh - 128;
            const nav = parseFloat(W.getComputedStyle(D.documentElement).getPropertyValue('--nav-b')) || 0; top = Math.min(top, vh - nav);
        } catch (e) { }
        /* under: right below this element (the camera's top bar), so the camera's own buttons stay free */
        if (under) { const r = under.getBoundingClientRect(); t.classList.add('is-top', 'is-under'); t.style.setProperty('--lw-down', Math.round(r.bottom + 8) + 'px'); }
        const px = Math.round(Math.max(0, Math.min(vh * .5, vh - top)) + 12); if (up && px <= parseFloat(t.style.getPropertyValue('--lw-up'))) return;   /* once it stands it only steps up, never back down onto a bar that is still fading in */
        t.style.setProperty('--lw-up', px + 'px');
    }
    let tm = 0, cur = null, next = null;
    function node() {
        const D = W.document; let t = D.getElementById('toast');
        if (!t) { t = D.createElement('div'); t.id = 'toast'; }
        if (t.parentNode !== D.body) D.body.appendChild(t);
        if (!t.__lwn) {
            t.__lwn = 1; t.classList.add('lwn'); t.setAttribute('aria-atomic', 'true');
            t.addEventListener('click', e => {
                e.stopPropagation(); if (!cur) return; const b = e.target && e.target.closest && e.target.closest('.lwn-b'), c = cur;
                if (c.action && !b) { if (c.kind !== 'err') close(); return; }
                close(); if (b && c.action && typeof c.action.fn === 'function') { try { c.action.fn(); } catch (x) { console.error(x); } }
            });
        }
        return t;
    }
    function draw(c) {
        const t = node(), I = lang(), btn = c.action ? c.action.t : c.kind === 'err' ? TX.ok[I] : '';
        t.className = 'lwn is-' + c.kind + (c.cls ? ' ' + c.cls : ''); t.hidden = false;
        t.setAttribute('role', c.kind === 'err' ? 'alert' : 'status'); t.setAttribute('aria-live', c.kind === 'err' ? 'assertive' : 'polite');
        t.innerHTML = ico(c.kind) + '<span class="lwn-t">' + (c.title ? '<b>' + esc(c.title) + '</b>' : '') + '<span>' + esc(c.text) + '</span></span>' + (btn ? '<button type="button" class="lwn-b">' + esc(btn) + '</button>' : '');
        lift(t, c.under); void t.offsetWidth; t.classList.add('show', 'on');
        /* a room still building itself (right after the app opened) gets its bars a moment later: the notice steps up onto them */
        [250, 700, 1500, 2600].forEach(ms => setTimeout(() => { if (cur === c) lift(t, c.under, true); }, ms));
        cur = c; c.at = Date.now(); clearTimeout(tm); tm = setTimeout(close, stay((c.title ? c.title + ' ' : '') + c.text, c.kind, c.ms));
        return t;
    }
    function show(text, o) {
        text = String(text == null ? '' : text).trim(); if (!text || !W || !W.document || !W.document.body) return null;
        o = o || {}; const c = { text, title: o.title || '', kind: IC[o.kind] ? o.kind : kindOf((o.title ? o.title + ' ' : '') + text), ms: o.ms, cls: o.cls || '', under: o.under || null, action: o.action || null };
        /* a failure nobody has tapped yet stays; what went well waits behind it */
        if (cur && cur.kind === 'err' && c.kind !== 'err') { next = c; return null; }
        next = null; return draw(c);
    }
    function close() {
        clearTimeout(tm); const t = W && W.document.getElementById('toast'); cur = null; if (t) t.classList.remove('show', 'on');
        if (next) { const n = next; next = null; tm = setTimeout(() => draw(n), 260); }
    }
    /* the same symbol and words for a message that a screen shows in a place of its own (the profile editor's bar, the billiards table) */
    function inner(text, kind) { const k = IC[kind] ? kind : kindOf(text); return { kind: k, html: ico(k) + '<span class="lwn-t"><span>' + esc(text) + '</span></span>' }; }
    function box(o) {
        o = o || {};
        return '<div class="lwn-box" role="alert">' + ico('err') + '<div class="lwn-t">' + (o.title ? '<b>' + esc(o.title) + '</b>' : '') + (o.text ? '<span>' + esc(o.text) + '</span>' : '') + '</div>' + (o.button ? '<button type="button" class="lwn-b"' + (o.attr ? ' ' + o.attr : '') + '>' + esc(o.button) + '</button>' : '') + '</div>';
    }
    return { show, close, box, inner, kindOf, stay, MIN, now: () => cur && { text: cur.text, kind: cur.kind } };
});
