/* LOWiSPIKE: the Food room (1 Jan 2027). One screen, one question: "What do I eat?"
   The owner: "the fridge and the kitchen and all of the things that are there, I don't use it. I don't think anybody uses it. I think we need
   to nuke it ... make something new out of it ... or simplify it ... We had the recipe shuffle, you know. We had the fake away ... things that
   were actually helpful." So the fridge, the shopping list, the weekly photo and the cooking game are gone from the app (their files stay in
   the repository, not loaded; nobody's stored data is touched). What is here: one dish with its picture, Shuffle, three kinds to pick from,
   the recipe's own page (the app's one recipe page, LowiP2; a cooking video's page, video-recipes.js), and the Fakeaway week.
   Nothing moves before a tap; nothing is stored; no XP here.
   It keeps the name window.LowiKitchen, so every old door (the cart, the links, the tour, the challenge link) lands here. */
(function (root) {
    'use strict';
    const S = {
        h: ['What do I eat?', 'Was esse ich?', '¿Qué como?'], go: ['Shuffle', 'Mischen', 'Mezclar'], rec: ['Show me the recipe', 'Zeig mir das Rezept', 'Ver la receta'],
        kind: ['What kind of dish', 'Welche Art Gericht', 'Qué tipo de plato'], all: ['Everything', 'Alles', 'Todo'], fake: ['Fakeaway', 'Fakeaway', 'Fakeaway'], sweet: ['Sweet', 'Süß', 'Dulce'],
        sAll: ['Little sugar, little starch.', 'Wenig Zucker, wenig Stärke.', 'Poco azúcar, poco almidón.'],
        sFake: ['Burger, pizza and co., without white flour.', 'Burger, Pizza und Co., ohne Weißmehl.', 'Hamburguesa, pizza y más, sin harina blanca.'],
        sSweet: ['Something sweet, without added sugar.', 'Etwas Süßes, ohne Zuckerzusatz.', 'Algo dulce, sin azúcar añadido.'],
        week: ['Fakeaway week', 'Fakeaway-Woche', 'Semana fakeaway'], weekS: ['7 days of burger, pizza and co. One shopping trip.', '7 Tage Burger, Pizza und Co. Einmal einkaufen.', '7 días de hamburguesa, pizza y más. Una sola compra.'],
        min: ['{n} min', '{n} Min.', '{n} min'], two: ['For 2 people', 'Für 2 Personen', 'Para 2 personas'], x: ['Close', 'Schließen', 'Cerrar'], none: ['No dish here yet.', 'Hier ist noch kein Gericht.', 'Aquí aún no hay platos.']
    };
    const KINDS = ['all', 'fake', 'sweet'], SWEET = /^(pancakes|froyo|pudding)$/;
    /* ---------- pure ---------- */
    /* src: { book: the Recipe Book and the swaps, faw: the Fakeaway dishes, vids: recipes from cooking videos }, img(r) -> picture or ''
       -> [{ id, n, img, icon, kind: 'fake'|'sweet'|'', from: 'p2'|'faw'|'vr' }]; only what keeps sugar calm, only with a picture, no drinks */
    function pool(src, img) {
        const out = [], seen = {}, add = x => { const k = String(x.n).toLowerCase(); if (!x.n || seen[k]) return; seen[k] = 1; out.push(x); };
        (src.faw || []).forEach(r => add({ id: 'faw:' + r.id, n: r.n, img: '', icon: r.icon || '', kind: SWEET.test(r.id) ? 'sweet' : 'fake', from: 'faw', min: r.min || 0 }));
        (src.book || []).forEach(r => {
            if (!r || !r.id || r.r !== 'ja' || r.c === 'drink') return; const p = img(r); if (!p) return;
            add({ id: String(r.id), n: String(r.n), img: p, icon: '', kind: r.c === 'dessert' ? 'sweet' : r.c === 'meal' || r.meal ? 'fake' : '', from: 'p2', min: 0 });
        });
        (src.vids || []).forEach(r => { if (r && r.id && r.img && r.r === 'ja') add({ id: String(r.id), n: String(r.n), img: r.img, icon: '', kind: '', from: 'vr', min: 0 }); });
        return out;
    }
    const of = (list, kind) => kind === 'all' ? list : list.filter(x => x.kind === kind);
    /* the next dish: never one of the last ones while there is another */
    function pick(list, recent, rnd) {
        if (!list.length) return null; const last = (recent || []).slice(-Math.min(6, list.length - 1 || 0)), free = list.length > 1 ? list.filter(x => last.indexOf(x.id) < 0) : list;
        const from = free.length ? free : list; return from[Math.floor((rnd || Math.random)() * from.length) % from.length];
    }
    /* the shuffle's beat in ms: quick first, slower at the end, a little over a second in all */
    const BEAT = [70, 70, 80, 90, 110, 140, 180, 240, 300];
    const core = { S, KINDS, pool, of, pick, BEAT };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- the screen ---------- */
    const W = root, D = W && W.document; if (!D || W.LowiKitchen) return; const H = D.documentElement;
    const li = () => { let l = ''; try { l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en').slice(0, 2); } catch (e) { } return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const t = (k, n) => S[k][li()].replace('{n}', n == null ? '' : n), lg = () => ['en', 'de', 'es'][li()];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tr = s => { try { return W.LowiLang && W.LowiLang.t ? W.LowiLang.t(s) || s : s; } catch (e) { return s; } };
    const still = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const svgUri = s => s ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(String(s).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) : '';
    const photo = id => { try { return (typeof FOOD_IMG !== 'undefined' && FOOD_IMG[id]) || ''; } catch (e) { return ''; } }; // eslint-disable-line no-undef
    const sized = u => { try { return W.LowiTikTok && W.LowiTikTok.sized ? W.LowiTikTok.sized(u, 720, 540) : u; } catch (e) { return u; } };
    const VER = (/[?&]v=([\w-]+)/.exec((D.currentScript && D.currentScript.src) || '') || [])[1] || '';
    /* the bento parts (bento.css) are asked for like course.js and video-recipes.js do, once */
    function css() { if (D.querySelector('link[href*="bento.css"]')) return; const b = D.createElement('link'); b.rel = 'stylesheet'; b.href = 'bento.css' + (VER ? '?v=' + VER : ''); D.head.appendChild(b); }
    let ov = null, kind = 'all', cur = null, busy = 0, list = [], sig = ''; const recent = [], bad = {};

    /* the Fakeaway dishes in the language of the app (faw-core.js), as the one recipe shape of the recipe page: for two people */
    function faw() {
        const F = W.FAW, T = W.FAW_TX; if (!F || !T || !F.RECIPES || !T.REC) return [];
        return Object.keys(F.RECIPES).map(id => { const x = (T.REC[id] || {})[lg()] || (T.REC[id] || {}).en, r = F.RECIPES[id]; return x ? { id, n: x.name, icon: svgUri(T.ICONS[r.icon]), min: r.min } : null; }).filter(Boolean);
    }
    function fawRec(id) {
        const F = W.FAW, T = W.FAW_TX, A = W.FAWAPP, r = F && F.RECIPES[id], x = r && ((T.REC[id] || {})[lg()] || (T.REC[id] || {}).en); if (!x || !A) return null;
        const P = F.portionsOf ? F.portionsOf(2, 0) : 2, strip = h => { const d = D.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
        return { id: 'faw_' + id + '_' + lg(), n: x.name, e: '', img: svgUri(T.ICONS[r.icon]), sub: '', note: t('two') + '. ' + x.why, mins: r.min, extra: '', book: false, r: 'ja',
            steps: (x.steps || []).map(s => strip(A.stepHtml(s, id, P, 1))),
            ing: r.ing.map(e => { const I = F.ITEMS[e[0]] || {}, n = I[lg()] || I.en || e[0]; let q = ''; try { q = A.fmt(e[0], e[1] * P).am; } catch (er) { } return { k: String(n).toLowerCase(), n, q, g: '', e: '', p: e[0] === 'salt' ? 0 : Math.max(0.3, Math.round((I.price || 1) * 100) / 100) }; }) };
    }
    function dishes() {
        let book = [], vids = []; try { book = W.LowiAllRecipes ? W.LowiAllRecipes() : []; } catch (e) { } try { vids = W.LowiVideoRecipes ? W.LowiVideoRecipes.recipes() : []; } catch (e) { }
        const s = li() + '|' + book.length + '|' + vids.length + '|' + !!W.FAW; if (s !== sig) { sig = s; list = pool({ faw: faw(), book, vids }, r => photo(r.id) || (r.meal ? photo('m_' + r.meal) : '')); }
        return of(list, kind).filter(x => !bad[x.id]);
    }
    const nameOf = x => x.from === 'p2' ? tr(x.n) : x.n;
    const srcOf = x => x.icon || (x.from === 'vr' ? sized(x.img) : x.img);
    const DIE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3.5c2 0 3.2 1 4.2 2.6l2.6 4.8C14.3 16 15.5 17 17.5 17H21"/><path d="M3 17h3.5c1.5 0 2.6-.6 3.5-1.6M14 8.6C14.9 7.6 16 7 17.5 7H21"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>';
    const GO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
    function html() {
        const sub = { all: 'sAll', fake: 'sFake', sweet: 'sSweet' }[kind];
        return '<div class="fds"><button type="button" class="fds-x" data-fds="close" aria-label="' + esc(t('x')) + '"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<div class="bx fds-box"><div class="bx-h fds-h"><h2>' + esc(t('h')) + '</h2></div>' +
            '<div class="fds-kinds" role="group" aria-label="' + esc(t('kind')) + '">' + KINDS.map(k => '<button type="button" class="fds-k' + (k === kind ? ' on' : '') + '" data-fds="kind" data-k="' + k + '" aria-pressed="' + (k === kind) + '">' + esc(t(k)) + '</button>').join('') + '</div>' +
            '<button type="button" class="bx-t bx-high bx-k-amber fds-dish" data-fds="rec"' + (cur ? '' : ' disabled') + '><span class="fds-pic"><img alt="" decoding="async"></span><span class="fds-n"><b role="status" aria-live="polite"></b><small>' + esc(t(sub)) + '</small></span><span class="fds-rec">' + esc(t('rec')) + GO + '</span></button>' +
            '<button type="button" class="bx-btn fds-go" data-fds="go">' + DIE + '<span>' + esc(t('go')) + '</span></button>' +
            (W.LowiChallenge && W.LowiChallenge.mount ? '<button type="button" class="bx-t bx-mid bx-end bx-k-pink fds-week" data-fds="week"><i class="bx-i" aria-hidden="true">7</i><span><b>' + esc(t('week')) + '</b><small>' + esc(t('weekS')) + '</small></span>' + GO + '</button>' : '') +
            '</div></div>';
    }
    function show(x, final) {
        if (!ov) return; const p = ov.querySelector('.fds-pic'), im = p && p.querySelector('img'), b = ov.querySelector('.fds-n b'); if (!im) return;
        if (!x) { im.removeAttribute('src'); b.textContent = t('none'); return; }
        p.classList.toggle('is-icon', !!x.icon); im.onerror = () => { if (!final || !x || bad[x.id]) return; bad[x.id] = 1; cur = pick(dishes(), recent); show(cur, true); };
        im.src = srcOf(x); if (final) { b.textContent = nameOf(x); p.classList.remove('is-run'); }
    }
    function settle(x) { cur = x; if (x) { recent.push(x.id); if (recent.length > 12) recent.shift(); } const d = ov && ov.querySelector('.fds-dish'); if (d) d.disabled = !x; show(x, true); }
    /* pictures go by, quick and then slower, and stop on a dish. Reduced motion: the next dish at once */
    function shuffle() {
        if (!ov || busy) return; const l = dishes(), next = pick(l, recent); if (!next) return;
        try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
        if (still() || l.length < 3) { settle(next); return; }
        if (next.from === 'vr') { const im = new Image(); im.src = srcOf(next); }   /* fetched while the others go by */
        const run = l.filter(x => x.from !== 'vr' && x.id !== next.id), id = ++busy, p = ov.querySelector('.fds-pic'), b = ov.querySelector('.fds-n b'); let i = 0, at = Math.floor(Math.random() * run.length);
        p.classList.add('is-run'); b.textContent = '\u00a0';
        (function step() { if (!ov || busy !== id) return; if (i >= BEAT.length || !run.length) { busy = 0; settle(next); return; } at = (at + 1 + Math.floor(Math.random() * 3)) % run.length; show(run[at], false); setTimeout(step, BEAT[i++]); })();
    }
    function paint() {
        if (!ov) return; busy = 0; const l = dishes(); if (!cur || l.indexOf(cur) < 0) cur = l.filter(x => cur && x.id === cur.id)[0] || null;
        /* the first dish: another one every day, the same all day */
        if (!cur && l.length) { const own = l.filter(x => x.from !== 'vr'), d = new Date(), n = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(), from = own.length ? own : l; cur = from[(n * 7) % from.length]; recent.push(cur.id); }
        ov.innerHTML = html(); show(cur, true);
    }
    function recipe(x) {
        if (!x || busy) return false; const P = W.LowiP2;
        if (x.from === 'vr') return !!(W.LowiVideoRecipes && W.LowiVideoRecipes.open(String(x.id).replace(/^vr:/, '')));
        if (x.from === 'faw') { const r = fawRec(x.id.slice(4)); if (!r || !P) return false; P.register(r); return P.open(r.id); }
        return !!(P && P.open(x.id));
    }
    /* the Fakeaway week: its own page over the room, one Back */
    function openChallenge() {
        const R = W.LowiR2, C = W.LowiChallenge; if (!R || !R.sheet || !C || !C.mount) return false; if (D.getElementById('cwkPane')) return true;
        const s = R.sheet('<div class="fds-chal" data-noi18n></div>', { full: true, cls: 'fds-chov', onClose: () => { try { C.unmount(); } catch (e) { } } }); if (R.xBottom) R.xBottom(s);
        C.mount(s.querySelector('.fds-chal')); return true;
    }
    function open() {
        if (ov) return true; css(); ov = D.createElement('section'); ov.id = 'fdOv'; ov.className = 'fds-ov'; ov.setAttribute('data-noi18n', ''); ov.setAttribute('aria-label', t('h')); D.body.appendChild(ov); paint();
        ov.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('[data-fds]'); if (!b) return; const a = b.getAttribute('data-fds');
            if (a === 'go') shuffle(); else if (a === 'rec') recipe(cur); else if (a === 'week') openChallenge(); else if (a === 'close') close();
            else if (a === 'kind' && b.getAttribute('data-k') !== kind) { kind = b.getAttribute('data-k'); const was = cur; cur = null; const l = dishes(); cur = was && l.indexOf(was) >= 0 ? was : pick(l, recent); paint(); const f = ov.querySelector('[data-k="' + kind + '"]'); if (f) f.focus({ preventScroll: true }); }
        });
        return true;
    }
    function close() { if (!ov) return; busy = 0; ov.remove(); ov = null; }
    D.addEventListener('keydown', e => { if (e.key !== 'Escape' || !ov || ov.hasAttribute('data-w3emb') || e.defaultPrevented) return; try { if (W.LowiR2 && W.LowiR2.openCount && W.LowiR2.openCount() > 0) return; } catch (x) { } e.preventDefault(); close(); });
    W.addEventListener('lowi:lang', () => { if (ov) paint(); });
    W.LowiKitchen = { open, close, isOpen: () => !!ov, openChallenge, shuffle, recipe: () => recipe(cur), state: () => ({ kind, id: cur ? cur.id : '', busy: !!busy, n: dishes().length }) };
})(typeof window !== 'undefined' ? window : null);
