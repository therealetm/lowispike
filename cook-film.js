/* cook-film.js (30 Dec 2026, DECISIONS.md "any dish becomes a video with you in it"). Emmanuel, with a screenshot of somebody's meal:
   "there should be a button here that turns it into AI ... everyone should be able to ... from everyone ... it already has my selfie ...
   Same with what's on the For You page, anyone can click on the recipe, read it, and then decide to generate the cooking thingy".
   One button for every page that shows a dish: the meal page (meal-detail.js), the recipe from a saved video (video-recipes.js) and the
   recipe page (index.html LowiP2). A tap opens the Studio's own Food video page OVER the page you are on, with the picture, the name and
   the foods already in it; Back closes it and you are at the same dish again (studio-frame.js food(o, {from})).
   It makes nothing and sends nothing by itself, and it costs nothing: what happens next is the person's tap on that page.
   window.LowiCookFilm = { button(get), open(o, from), on }   get: () => {src, title, steps: [food, ...]} or the object itself */
(function (W) {
    'use strict';
    const D = W && W.document; if (!D || W.LowiCookFilm) return;
    const T = {
        go: ['Video: you cook this', 'Video: Du kochst das', 'Vídeo: tú cocinas esto'],
        sub: ['The AI makes it with your face', 'Die KI macht es mit deinem Gesicht', 'La IA lo hace con tu cara']
    };
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const on = () => { const F = W.LowiStudioFrame; return !!(F && F.food && F.on && F.on()); };
    const IC = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="3.5"/><path d="M15.5 10.6l6-3.1v9l-6-3.1z"/></svg>';
    const book = new Map(); let n = 0;
    const of = g => { let o = null; try { o = typeof g === 'function' ? g() : g; } catch (e) { o = null; } return o && typeof o === 'object' ? o : null; };
    /* a picture the Studio can fetch: https, a file of the app itself, or one kept on this phone. Written out in full: the Studio's own address is another folder */
    function pic(u) {
        if (!u) return ''; if (/^data:image\//i.test(u)) return u;
        try { const x = new URL(u, D.baseURI || W.location.href); return x.protocol === 'https:' || x.protocol === 'blob:' || x.origin === W.location.origin ? x.href : ''; } catch (e) { return ''; }
    }
    /* what the Food video page needs: a picture it can fetch, the dish's name, at most six foods, each once */
    function clean(o) {
        const src = String((o && o.src) || ''), seen = new Set(), steps = [];
        (Array.isArray(o && o.steps) ? o.steps : []).forEach(x => { const s = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 40), k = s.toLowerCase(); if (s && !seen.has(k) && steps.length < 6) { seen.add(k); steps.push(s); } });
        return { src: pic(src), title: String((o && o.title) || '').replace(/\s+/g, ' ').trim().slice(0, 80), steps };
    }
    /* 1 Jan 2027: a recipe without a picture of its own works too: its name and its foods are enough, the assistant makes the pictures */
    const fit = c => !!(c.src || (c.title && c.steps.length));
    function css() {
        if (D.getElementById('ckfCss')) return; const s = D.createElement('style'); s.id = 'ckfCss';
        s.textContent = 'button.ckf{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:64px;margin:10px 0 0;padding:10px 14px;border:1.5px solid rgba(255,190,110,.75);border-radius:16px;background:#241a0c;color:#fff;font-family:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            'button.ckf i{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:#ffbe6e;color:#241a0c}button.ckf>span{flex:1;min-width:0;display:grid;gap:2px}button.ckf b{font-size:17px;line-height:1.2;font-weight:800;overflow-wrap:anywhere}button.ckf small{font-size:14px;line-height:1.3;color:#f3e6d2}' +
            'button.ckf em{flex:none;font-style:normal;font-size:24px;line-height:1;color:#ffbe6e}button.ckf:active{transform:scale(.985)}button.ckf:focus-visible{outline:2px solid #ffbe6e;outline-offset:2px}@media (prefers-reduced-motion:reduce){button.ckf:active{transform:none}}';
        D.head.appendChild(s);
    }
    function button(get, tile) { /* tile (1 Jan 2027): the recipe page's bento tile */
        const o = of(get); if (!on() || !o || !fit(clean(o))) return '';
        css(); const id = 'f' + (++n), l = lang(); book.set(id, get); if (book.size > 60) book.delete(book.keys().next().value);
        if (tile) return '<button type="button" class="' + tile + '" data-ckf="' + id + '" data-noi18n><i class="bx-i" aria-hidden="true">' + IC + '</i><b>' + esc(T.go[l]) + '</b></button>';
        return '<button type="button" class="ckf" data-ckf="' + id + '" data-noi18n><i>' + IC + '</i><span><b>' + esc(T.go[l]) + '</b><small>' + esc(T.sub[l]) + '</small></span><em aria-hidden="true">›</em></button>';
    }
    function open(o, from) { const c = clean(of(o)); if (!on() || !fit(c)) return false; if (!c.src) delete c.src; return W.LowiStudioFrame.food(c, { from: from || null }); }
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-ckf]'); if (!b) return; e.preventDefault(); e.stopPropagation();
        const g = book.get(b.getAttribute('data-ckf')); if (g) open(g, b);
    }, true);
    W.LowiCookFilm = { button, open, on, _clean: clean, _T: T };
})(typeof window !== 'undefined' ? window : null);
