/* LOWiSPIKE meal details, the DOM side (Oct 25 2026). The spike label on a meal post opens a glass R2 sheet (swipe down, X,
   backdrop or Escape close it) with what the poster's own photo check said (meal-detail-core.js renders it, whitelisted).
   - Chat / Circles: community-chat.js calls LowiMealDetail.open(m.md, {by, name, lvl, photo}) from its own click handler.
   - For You / Tribe: fyChip(p) is the tappable label under a meal post; a tap anywhere on it (or on the meal card's
     blood sugar line) opens the post's meta.detail, or its meta.meal card data. Nothing else of the poster is read.
   - Bot recipe posts (Nibblo, any 'bot:' uid) NEVER open this panel (E-man, Oct 25: "tapping Low spike on a Nibblo post
     should open the full recipe"). The recipe module registers LowiMealDetail.routeBot(fn) at script load; a tap on a bot's
     label or photo then calls fn(info) with info = {source:'chat'|'foryou', id, uid, name, lvl, photo, nb:{day,slot}|null,
     recipe:'<Recipe Book name>'|'', bookId:'rb_...'|''}. Without a route a bot's label is a plain label, its photo the
     normal photo viewer, and the For You post gets no chip. */
(function (root) {
    'use strict';
    const C = root.LowiMealDetailCore; if (!C) return;
    const D = root.document;
    let last = null, botRoute = null;
    /* ---- the hook for bot recipe posts ---- */
    function routeBot(fn) { botRoute = typeof fn === 'function' ? fn : null; try { root.dispatchEvent(new CustomEvent('lowi:meal-bot-route', { detail: { on: !!botRoute } })); } catch (e) {} }
    function hasBotRoute() { return !!botRoute; }
    function nbUid() { const N = root.LowiNibblo; return N && N.UID ? String(N.UID) : ''; }
    /* x: a chat message {uid} or a For You post {uid, nb, meta} */
    function isBot(x) {
        if (!x || typeof x !== 'object') return false;
        const u = String(x.uid || x.user_id || '');
        if (u.indexOf('bot:') === 0 || (nbUid() && u === nbUid()) || x.nb === 1 || x.nb === true) return true;
        try { const N = root.LowiNibblo; if (N && N.isPost && N.isPost(x)) return true; } catch (e) {}
        return !!(x.meta && typeof x.meta === 'object' && x.meta.nb);
    }
    const NB_RX = /^nb-(\d{8})-([mne])$/;
    function botInfo(source, x, extra) {
        x = x || {}; extra = extra || {};
        let nb = null;
        const k = NB_RX.exec(String(x.id || ''));
        if (k) nb = { day: k[1], slot: k[2] };
        else if (x.meta && x.meta.nb && x.meta.nb.d) nb = { day: String(x.meta.nb.d).replace(/-/g, ''), slot: String(x.meta.nb.s || '') };
        let recipe = '', bookId = '';
        try { const N = root.LowiNibblo, pk = nb && N && N.pick ? N.pick(nb.day, nb.slot) : null; if (pk && pk.dish) { recipe = String(pk.dish.r || ''); bookId = N.bookId ? N.bookId(pk.dish.r) : ''; } } catch (e) {}
        return { source, id: String(x.id || ''), uid: String(x.uid || x.user_id || ''), name: extra.name || '', lvl: extra.lvl || '', photo: extra.photo || '', nb, recipe, bookId };
    }
    /* true when the route took it; never falls back to the details panel */
    function openBot(info) { if (!botRoute) return false; try { botRoute(info); return true; } catch (e) { return false; } }
    function open(detail, ctx) {
        ctx = ctx || {};
        /* Oct 28 slim structure, batch 4: no empty details panel (X-22). Without details, a name or a photo there is nothing to show */
        if (!C.hasDetail(C.clean(detail)) && !ctx.name && !ctx.photo) return null;
        const R = root.LowiR2, l = C.lang(ctx.l), html = C.sheetHTML(detail, Object.assign({}, ctx, { l }));
        if (!R || !R.sheet) return null;
        const ov = R.sheet(html, { cls: 'md-ov' });
        if (!ov) return null;
        try {
            const sh = ov.querySelector('.r2-sh') || ov; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
            sh.setAttribute('aria-label', C.t('title', l) + (ctx.name || (detail && detail.name) ? ': ' + (ctx.name || detail.name) : ''));
        } catch (e) {}
        last = ov;
        try { root.dispatchEvent(new CustomEvent('lowi:meal-detail', { detail: { has: C.hasDetail(C.clean(detail)) } })); } catch (e) {}
        return ov;
    }
    /* a For You / Tribe post -> {detail, ctx}: meta.detail first (shared from Community), else the meal card data (meta.meal) */
    function ofPost(p) {
        const m = p && p.meta; if (!m || typeof m !== 'object') return null;
        if (!m.spike && !m.meal && !m.detail) return null;
        let d = C.clean(m.detail);
        if (!d && m.meal && typeof m.meal === 'object') {
            const S = root.LowiMealSnap, c = S && S.clean ? S.clean(m.meal) : null;
            if (c) { let bs = null; try { bs = S.bloodSugar(c.total, c.items); } catch (e) {} d = C.clean({ name: c.name, items: c.items, total: c.total, bs: c.bs, net: bs ? bs.net : undefined, drink: !!(bs && bs.level === 'high' && bs.score < 40) }); }
        }
        const lvl = C.lvlOf(m.spike) || (d && (d.lvl || d.bs)) || '';
        if (!lvl && !d) return null;
        const H = root.LowiHost, me = H && H.user ? H.user() : null;
        return { detail: d, ctx: { by: p.me ? (me && me.name) || '' : p.who || '', name: m.dish || (d && d.name) || '', lvl, photo: /^https:\/\//.test(String(p.photo || '')) ? p.photo : '' } };
    }
    function fyChip(p) {
        if (isBot(p) && !botRoute) return ''; /* a bot recipe post: no details chip; the recipe route draws/handles it once registered */
        const o = ofPost(p); if (!o || !p.id) return '';
        const l = C.lang(), cardShown = !!(p.meta.meal && !p.meta.detail); /* the meal card already shows its blood sugar line: just the hint */
        const A0 = root.LowiAmpel, s0 = A0 && A0.of ? A0.of(o.detail, o.ctx.lvl) : null;
        if (cardShown) return '<button type="button" class="md-fy md-fy-hint" data-md-post="' + C.esc(p.id) + '" aria-haspopup="dialog" aria-label="' + C.esc(C.t('open', l, { l: s0 === 'snack' ? A0.text(s0, l) : s0 != null ? A0.NAME + ' ' + A0.text(s0) : C.t(o.ctx.lvl || 'mid', l) })) + '">' + C.hintHTML(l) + '</button>';
        /* 20 Dec 2026: the LOWiSCORE percent (lowi-ampel.js) in place of the insulin-friendly pill; its own spoken label, no word beside it */
        const A = root.LowiAmpel, s = A && A.of ? A.of(o.detail, o.ctx.lvl) : null;
        if (s != null) return '<button type="button" class="md-fy md-fy-amp" data-md-post="' + C.esc(p.id) + '" aria-haspopup="dialog" aria-label="' + C.esc(A.label(s, l)) + '">' + A.html(s, { size: 's', l }).replace(' role="img"', '').replace(/ aria-label="[^"]*"/, '') + C.hintHTML(l) + '</button>';
        return '<button type="button" class="md-fy" data-md-post="' + C.esc(p.id) + '" aria-haspopup="dialog" aria-label="' + C.esc(C.t('open', l, { l: C.t(o.ctx.lvl || 'mid', l) })) + '">' + C.chipHTML(o.ctx.lvl, l) + C.hintHTML(l) + '</button>';
    }
    function post(id) { try { const T = root.TRIBE; return T && T.post ? T.post(id) : null; } catch (e) { return null; } }
    function openPost(id) {
        const p = post(id);
        if (isBot(p)) { const o = ofPost(p); return openBot(botInfo('foryou', p, o ? o.ctx : { name: (p.meta && p.meta.dish) || '' })) ? true : null; }
        const o = ofPost(p); if (!o) return null;
        /* 20 Dec 2026: the meal page (LowiMeal) when it is there; the recipe of a For You post is the foods its photo check saw */
        if (root.LowiMeal && o.ctx.photo) {
            const items = o.detail && o.detail.items ? o.detail.items : [];
            return root.LowiMeal.open({ id: 'fy-' + p.id, uid: String(p.uid || p.user_id || ''), by: o.ctx.by, src: o.ctx.photo, title: o.ctx.name, lvl: o.ctx.lvl, md: o.detail, mine: !!p.me, source: 'foryou' },
                { loadRecipe: async () => (items.length ? { title: o.ctx.name, ing: items.map(x => ({ n: x.name, q: x.portion || '' })), steps: [], foodsOnly: true } : { none: true, why: 'none' }) }) || open(o.detail, o.ctx);
        }
        return open(o.detail, o.ctx);
    }
    if (D) D.addEventListener('click', (e) => {
        const t = e.target && e.target.closest ? e.target : null; if (!t) return;
        let b = t.closest('[data-md-post]'), id = b && b.getAttribute('data-md-post');
        if (!b) { const bs = t.closest('.ms-bs'), host = bs && bs.closest('.fy-slide[data-id], .tr-post[data-id]'); if (host) { id = host.getAttribute('data-id'); b = bs; } }
        if (!id) return;
        if (isBot(post(id)) && !botRoute) return; /* a bot's blood sugar line stays a plain line until the recipe route exists */
        e.preventDefault(); e.stopPropagation();
        openPost(id);
    }, true);
    root.LowiMealDetail = { open, openPost, ofPost, fyChip, last: () => last, routeBot, hasBotRoute, isBot, botInfo, openBot };

    /* ---------- LowiMeal: the meal page (20 Dec 2026, r20 food design SPEC section 4) ----------
       One full page over whatever opened it (the chat, a profile, the Following page, the visitor page u/): the photo, its name, who
       made it with Follow (Fix the name on your own), the LOWiSCORE block, one action row (Recipe, Save, Share), the numbers, what is
       on the plate, the recipe (written lazily from the photo), the tip. It slides in from the right; Back (the round Back, the
       phone's Back, the edge swipe, Escape) goes exactly one step back (back-stack.js). Markup: LowiMealDetailCore.pageHTML.
       open(post, opts):
         post = {id, uid, by, face (trusted HTML: the chat's own drawing of their companion), src, title, lvl, md, ts, caption, mine,
                 level, bot, source: 'chat'|'profile'|'public'|'foryou'|'following'}
         opts = {public (a signed-out visitor: no Follow, Save or shopping list; a Get LOWiSPIKE bar), loadRecipe(id, lang, post),
                 onProfile(uid, name), link (the poster's public link for the share picture, '' = lowispike.com), fix(box, post, done),
                 at: 'score' (open scrolled to the LOWiSCORE), getUrl,
                 list: [post, ...] (20 Dec 2026, the owner: "when I click on a picture I wanna be able to swipe thru the rest easily"):
                   posts of the same shape, `post` among them. Then a swipe left / right (it follows the finger), the two small arrows
                   under the photo or the keyboard's arrow keys go to the next / previous meal of that list, with "3 / 17" under the
                   photo. The page stays ONE page: Back closes it in one step, never one meal back. Reduce Motion: no slide.
                 per(post) -> opts for that one meal of the list (the chat: Fix the name on your own)}
       Pages stack by z-index: topZ() is one above the highest open page (.lm-page or any [data-lowi-page]). */
    const P = { pages: [] };
    const isUid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));
    const reduced = () => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    function topZ() {
        let z = 245; if (!D) return z;
        /* one above the highest page that is open: another meal page, a page marked data-lowi-page (the profile), an R2 sheet that is up
           (the Following page, the person card) */
        D.querySelectorAll('.lm-page,[data-lowi-page],.r2-ov.on:not(.off)').forEach(e => {
            const cs = root.getComputedStyle ? root.getComputedStyle(e) : null; if (cs && cs.display === 'none') return;
            const v = parseInt(e.style.zIndex || (cs ? cs.zIndex : ''), 10); if (v >= z && v < 100000) z = v + 1;
        });
        return z;
    }
    function lmToast(pg, m) { if (pg && m && root.LowiNotice) root.LowiNotice.show(m); }
    function savedOf(id) { try { const S = root.LowiChatPost; if (S && S.isSaved && S.isSaved(String(id))) return true; } catch (e) { } try { const B = root.LowiBook; return !!(B && B.has && B.has('post:' + id)); } catch (e) { return false; } }
    function shareCard(post) { return { id: String(post.id || ''), src: post.src, by: post.by || '', caption: post.caption || '', label: '', nums: '', ts: +post.ts || Date.now(), lvl: post.lvl || '' }; }
    function pageOf(id) { return P.pages.find(x => x.id === String(id)) || null; }
    function close(pg, viaStack) {
        /* close() with no page (the shared helpers call LowiX.close()): one step, the page on top, through the back list */
        if (!pg) { const t = P.pages[P.pages.length - 1], S = root.LowiBackStack; if (!t) return false; if (S && S.top && S.top() && S.top().id === t.key) return S.back(); return close(t.el); }
        const e = P.pages.find(x => x.el === pg); if (!e) return false;
        P.pages.splice(P.pages.indexOf(e), 1);
        if (!viaStack) { try { const S = root.LowiBackStack; if (S && S.drop) S.drop(e.key); } catch (x) { } }
        try { if (e.io) e.io.disconnect(); } catch (x) { }
        stopAnim(e); if (e.onKey) D.removeEventListener('keydown', e.onKey, true);
        clearTimeout(e.cover); uncover(e);
        const el = e.el; el.classList.remove('lm-in'); el.classList.add('lm-out'); el.setAttribute('aria-hidden', 'true');
        const gone = () => { if (el.parentNode) el.parentNode.removeChild(el); };
        if (reduced()) setTimeout(gone, 170); else { el.addEventListener('transitionend', gone, { once: true }); setTimeout(gone, 420); }
        try { if (e.back && e.back.isConnected && e.back.focus) e.back.focus({ preventScroll: true }); } catch (x) { }
        return true;
    }
    /* Once the page is in, the pages under it (an R2 sheet, the profile, another meal page) are hidden (visibility) until it goes:
       the shared round Back (bottom-close.js) and the "Back everywhere" helper (index.html rdA) then see this page's Back as the one
       on top, never a Back of a page underneath (which closed the Following page under an open meal page). Screen readers skip them
       too. They are shown again the moment Back is pressed, before this page slides away. */
    function cover(e) {
        if (!D || !e.el.isConnected) return;
        const z = parseInt(e.el.style.zIndex, 10) || 245; e.under = [];
        D.querySelectorAll('.lm-page,[data-lowi-page],.r2-ov.on').forEach(u => {
            if (u === e.el || u.classList.contains('lm-under')) return;
            const v = parseInt(u.style.zIndex || (root.getComputedStyle ? root.getComputedStyle(u).zIndex : ''), 10);
            if (!(v < z)) return; u.classList.add('lm-under'); e.under.push(u);
        });
    }
    function uncover(e) { (e.under || []).forEach(u => u.classList.remove('lm-under')); e.under = []; (e.lifted || []).forEach(o => o.style.removeProperty('z-index')); e.lifted = []; }
    function closeTop() { const e = P.pages[P.pages.length - 1]; return e ? close(e.el) : false; }
    function openPage(post, opts) {   /* not open(): that name is the old details sheet's, above, in this same scope */
        if (!D || !post || typeof post !== 'object') return null;
        opts = opts || {}; const id = String(post.id || '');
        if (!post.src && !post.title) return null;
        /* the same meal already open further down (profile -> tile -> the meal that opened the profile): go back to it, never a copy */
        const had = id && pageOf(id);
        if (had) { const S = root.LowiBackStack; let n = 0; while (S && S.top && S.top() && S.top().id !== had.key && n++ < 12) { if (!S.back()) break; } if (pageOf(id)) return pageOf(id).el; }
        const l = C.lang(opts.l), pub = !!opts.public;
        /* the list to swipe through: real meals only, each once, the opened one among them */
        let list = (Array.isArray(opts.list) ? opts.list : []).filter(x => x && typeof x === 'object' && (x.src || x.title) && x.id != null);
        list = list.filter((x, i) => list.findIndex(y => String(y.id) === String(x.id)) === i);
        let idx = list.findIndex(x => String(x.id) === id);
        if (idx < 0) { list = [post].concat(list); idx = 0; }
        if (list.length < 2) { list = [post]; idx = 0; }
        const pg = D.createElement('div');
        pg.className = 'lm-page'; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('data-noi18n', ''); pg.setAttribute('data-sfx', 'none'); pg.setAttribute('data-lowi-page', 'meal'); pg.setAttribute('data-rda', 'skip');   /* it has its own Back (the round Back presses it): no second Back from the rdA helper */
        pg.style.zIndex = String(topZ());
        if (pub) pg.classList.add('lm-public');
        D.body.appendChild(pg);
        const back = D.activeElement && D.activeElement !== D.body ? D.activeElement : null;
        /* key: the page's one entry in the back list. It keeps the id the page was opened with while the meal shown changes (swipe) */
        const e = { id, key: 'meal:' + id, el: pg, st: null, back, io: null, blob: null, base: opts, l, list, idx, x: 0, anim: 0 }; P.pages.push(e);
        mount(e, post);
        try { const S = root.LowiBackStack; if (S && S.push) S.push('meal:' + id, () => close(pg, true), { label: C.pt('back', l) }); } catch (x) { }
        /* motion: in from the right (Reduce Motion: a short fade) */
        if (reduced()) pg.classList.add('lm-rm');
        requestAnimationFrame(() => requestAnimationFrame(() => pg.classList.add('lm-in')));
        e.cover = setTimeout(() => cover(e), reduced() ? 180 : 360);
        const sc = pg.querySelector('.lm-scroll');
        if (opts.at === 'score' && sc) setTimeout(() => { const s = pg.querySelector('[data-lm-score]'); if (s) sc.scrollTop = Math.max(0, s.offsetTop - 70); }, 30);
        pg.addEventListener('click', ev => onTap(ev, e));
        if (list.length > 1) { pg.classList.add('lm-many'); swipeable(e); }
        try { const b = pg.querySelector('.lm-back'); if (b) b.focus({ preventScroll: true }); } catch (x) { }
        try { root.dispatchEvent(new CustomEvent('lowi:meal-detail', { detail: { has: C.hasDetail(C.clean(post.md)), page: true } })); } catch (x) { }
        last = pg;
        return pg;
    }
    /* mount(e, post): draw one meal into the page (at open, and again for every meal swiped to). Everything that belongs to the meal
       shown is made new here: its state, its markup, the photo's error handler, the top bar's scroll listener, the lazy recipe, the
       share picture. The page element, its click listener and its entry in the back list stay. */
    function mount(e, post) {
        const pg = e.el, l = e.l, base = e.base || {}, F = root.LowiFollow, pub = !!base.public;
        let per = null; try { per = typeof base.per === 'function' ? base.per(post) : null; } catch (x) { per = null; }
        const opts = per && typeof per === 'object' ? Object.assign({}, base, per) : base;
        const id = String(post.id || ''), many = e.list.length > 1;
        const canFollow = !pub && !post.mine && !post.bot && !!(F && F.follow) && isUid(post.uid);
        try { if (e.io) e.io.disconnect(); } catch (x) { } e.io = null; e.blob = null;
        e.id = id; e.st = { post, opts, l, rec: null, recState: 'idle', onList: false };
        const live = pg.querySelector(':scope > .lm-live');
        /* 30 Dec 2026: the foods the photo check saw; without them what the recipe says, when it is written by then */
        const film = pub || !root.LowiCookFilm ? '' : root.LowiCookFilm.button(() => { const d = C.clean(post.md), r = e.st && e.st.post === post ? e.st.rec : null; return { src: post.src, title: post.title || (d && d.name) || '', steps: d && d.items && d.items.length ? d.items.map(x => C.sayName(x.name, l)) : r && r.ing ? r.ing.map(x => x.n) : [] }; });
        const A = root.LowiAmpel, inside = pub || !root.LowiInsideFilm ? '' : root.LowiInsideFilm.tile(A && A.pct ? A.pct(C.clean(post.md), C.lvlOf(post.lvl) || post.lvl || '') : null, C.lvlOf(post.lvl) || '');
        pg.innerHTML = C.pageHTML(post, { l, film, inside, public: pub, canFollow, following: canFollow && F.isFollowing ? F.isFollowing(post.uid) : false, saved: !pub && savedOf(id), fix: !!opts.fix || canEdit(post, pub), getUrl: opts.getUrl, pos: many ? e.idx + 1 : 0, total: many ? e.list.length : 0 });
        pg.setAttribute('aria-label', C.pt('pageA', l, { d: post.title || '' }));
        if (many) {   /* said once per meal for a screen reader: "Meal 3 of 17: Garlic chicken" */
            const lv = live || D.createElement('p'); if (!live) { lv.className = 'lm-live lm-sr'; lv.setAttribute('role', 'status'); }
            pg.appendChild(lv); lv.textContent = live ? C.pt('count', l, { i: e.idx + 1, n: e.list.length }) + (post.title ? ': ' + post.title : '') : '';
        }
        const sc = pg.querySelector('.lm-scroll'), top = pg.querySelector('.lm-top'), hero = pg.querySelector('.lm-hero');
        const img = hero && hero.querySelector('img');
        if (img) img.addEventListener('error', () => { img.remove(); const m = hero.querySelector('.lm-miss'); if (m) m.hidden = false; hero.classList.add('lm-nophoto'); }, { once: true });
        if (sc && top) sc.addEventListener('scroll', () => { const y = hero ? hero.offsetTop + hero.offsetHeight - 56 : 200; top.classList.toggle('lm-solid', sc.scrollTop > y); }, { passive: true });
        /* the recipe loads when its box comes within a screen, or on Recipe */
        const box = pg.querySelector('[data-lm-rec]');
        if (box && root.IntersectionObserver) { const io = e.io = new root.IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); if (e.io === io) loadRec(e); } }, { root: sc, rootMargin: '0px 0px 100% 0px' }); io.observe(box); }
        else loadRec(e);
        /* the share picture is drawn now, so the tap can hand it to the share sheet at once (iOS) */
        prepShare(e);
        /* the photos one swipe away are fetched now, so the next meal never arrives blank */
        if (many && root.Image) [e.list[e.idx - 1], e.list[e.idx + 1]].forEach(n => { if (n && /^https:\/\//.test(String(n.src || ''))) { try { new root.Image().src = n.src; } catch (x) { } } });
    }
    /* ---- swipe through the list (apple-design: the page follows the finger 1:1, keeps the finger's speed when let go, resists softly
       at the first and the last meal, and can be caught again at any moment; springs run in rAF, no CSS transition) ---- */
    function setX(e, x) {
        e.x = x; const sc = e.el.querySelector('.lm-scroll'); if (!sc) return;
        if (!x) { sc.style.removeProperty('transform'); sc.style.removeProperty('opacity'); return; }
        const w = e.el.clientWidth || 390; sc.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)'; sc.style.opacity = String(Math.max(0.25, 1 - Math.abs(x) / w * 0.75));
    }
    function stopAnim(e) { if (e.anim) { try { root.cancelAnimationFrame(e.anim); } catch (x) { } e.anim = 0; } e.then = null; }
    /* a critically damped spring from where the content is now to `to`, starting at the finger's speed v (px/s) */
    function spring(e, to, v, done, resp) {
        stopAnim(e); const om = 2 * Math.PI / (resp || 0.34); let x = e.x, t0 = 0; e.then = done || null;
        const step = now => {
            if (!e.el.isConnected) { e.anim = 0; return; }
            const dt = Math.min(0.034, t0 ? (now - t0) / 1000 : 0.016); t0 = now;
            v += (-om * om * (x - to) - 2 * om * v) * dt; x += v * dt;
            if (Math.abs(x - to) < 0.5 && Math.abs(v) < 12) { e.anim = 0; setX(e, to); const f = e.then; e.then = null; if (f) f(); return; }
            setX(e, x); e.anim = root.requestAnimationFrame(step);
        };
        e.anim = root.requestAnimationFrame(step);
    }
    /* go(e, dir, v): dir +1 the next meal, -1 the previous one. The meal shown leaves to one side, the new one comes in from the other */
    function go(e, dir, v, focus) {
        const n = e.idx + dir, post = e.list[n]; if (!post) { if (e.x) spring(e, 0, v || 0); return false; }
        const swap = () => {
            e.idx = n; mount(e, post);
            if (focus) { try { const b = e.el.querySelector('[data-lm="' + focus + '"]:not([disabled])') || e.el.querySelector('.lm-nb:not([disabled])'); if (b) b.focus({ preventScroll: true }); } catch (x) { } }
            try { root.dispatchEvent(new CustomEvent('lowi:meal-detail', { detail: { has: C.hasDetail(C.clean(post.md)), page: true, swiped: true } })); } catch (x) { }
        };
        if (reduced()) { stopAnim(e); swap(); setX(e, 0); return true; }
        const w = e.el.clientWidth || 390;
        spring(e, -dir * w, v || 0, () => { swap(); setX(e, dir * w * 0.6); spring(e, 0, -dir * 900); }, 0.2);
        return true;
    }
    function swipeable(e) {
        const pg = e.el; let g = null;
        const typing = t => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"],.lm-fixbox'));
        pg.addEventListener('pointerdown', ev => {
            if (ev.pointerType === 'mouse' || ev.isPrimary === false || typing(ev.target)) return;
            if (ev.clientX < 24) return;   /* the left edge is the phone's own Back swipe */
            g = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, base: e.x, lock: '', h: [[ev.clientX, ev.timeStamp]] };
            if (e.anim && Math.abs(e.x) > 2) { stopAnim(e); g.lock = 'x'; }   /* caught in mid-flight: it is under the finger again */
        });
        pg.addEventListener('pointermove', ev => {
            if (!g || ev.pointerId !== g.id) return;
            const dx = ev.clientX - g.x0, dy = ev.clientY - g.y0;
            if (!g.lock) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; g.lock = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y'; if (g.lock === 'x') { stopAnim(e); try { pg.setPointerCapture(g.id); } catch (x) { } } }
            if (g.lock !== 'x') return;
            g.h.push([ev.clientX, ev.timeStamp]); if (g.h.length > 5) g.h.shift();
            if (reduced()) return;
            let x = g.base + dx; const none = x < 0 ? !e.list[e.idx + 1] : !e.list[e.idx - 1];
            if (none) x *= 0.3;   /* the first / last meal: it gives a little, then pulls back */
            setX(e, x);
        });
        const end = ev => {
            if (!g || ev.pointerId !== g.id) return; const was = g; g = null;
            if (was.lock !== 'x') return;
            const a = was.h[0], b = was.h[was.h.length - 1], dt = (b[1] - a[1]) / 1000, v = dt > 0.01 ? (b[0] - a[0]) / dt : 0;
            const dx = ev.type === 'pointercancel' ? 0 : ev.clientX - was.x0, w = pg.clientWidth || 390;
            /* where the swipe is heading (the finger's speed carried on), not where it was let go */
            const aim = dx + (v / 1000) * 0.998 / (1 - 0.998) * 0.35, dir = aim < -w * 0.32 ? 1 : aim > w * 0.32 ? -1 : 0;
            /* a horizontal swipe is never also a tap on what was under the finger */
            if (Math.abs(dx) > 10) { const stop = c => { c.stopPropagation(); c.preventDefault(); }; pg.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => pg.removeEventListener('click', stop, true), 350); }
            if (ev.type !== 'pointercancel' && dir && e.list[e.idx + dir]) go(e, dir, v);
            else if (e.x) spring(e, 0, v);
        };
        pg.addEventListener('pointerup', end); pg.addEventListener('pointercancel', end);
        /* the keyboard: the arrow keys, while this page is the one on top */
        e.onKey = ev => {
            if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
            if (ev.altKey || ev.ctrlKey || ev.metaKey || typing(ev.target) || P.pages[P.pages.length - 1] !== e) return;
            const S = root.LowiBackStack; if (S && S.top && S.top() && S.top().id !== e.key) return;
            const dir = ev.key === 'ArrowRight' ? 1 : -1; if (!e.list[e.idx + dir]) return;
            ev.preventDefault(); go(e, dir, 0, D.activeElement && D.activeElement.closest && D.activeElement.closest('.lm-nb') ? (dir > 0 ? 'next' : 'prev') : '');
        };
        D.addEventListener('keydown', e.onKey, true);
    }
    function prepShare(e) {
        const Sh = root.LowiMealShare; if (!Sh || !Sh.draw || !e.st.post.src) return;
        e.blob = Sh.draw(e.st.post, { link: e.st.opts.link || '', l: e.st.l }).catch(() => null);
    }
    async function loadRec(e, force) {
        const st = e.st, box = e.el.querySelector('[data-lm-rec]'); if (!box) return;
        if (st.recState === 'loading' || (st.recState === 'ready' && !force)) return;
        st.recState = 'loading'; paintRec(e);
        let r = null;
        try {
            const fn = st.opts.loadRecipe || (root.LowiFollow && root.LowiFollow.recipeData);
            if (!fn) throw Object.assign(new Error('none'), { code: 'none' });
            r = await fn(st.post.id, st.l, st.post);
        } catch (x) { r = { none: true, why: String((x && (x.code || x.message)) || 'fail') }; }
        if (!e.el.isConnected) return;
        if (r && Array.isArray(r.ing) && r.ing.length) { st.rec = r; st.recState = 'ready'; }
        else if (r && r.gone) st.recState = 'gone';
        else { const why = r && r.why; st.recState = (root.navigator && root.navigator.onLine === false) ? 'offline' : why === 'limit' ? 'limit' : st.opts.public ? 'visitor' : 'none'; }
        paintRec(e);
    }
    const canEdit = (post, pub) => { try { return !pub && !!(root.LowiMealEdit && root.LowiMealEdit.can(post)); } catch (x) { return false; } };
    function paintRec(e) {
        const box = e.el.querySelector('[data-lm-rec]'); if (!box) return; const st = e.st;
        box.innerHTML = C.recipeHTML(st.rec, { l: st.l, state: st.recState, public: !!st.opts.public, by: st.post.by || '', edit: canEdit(st.post, !!st.opts.public), onList: st.onList, noList: !(root.LOWI_SHELF && root.LOWI_SHELF.addIngredients) });
    }
    function paintSave(e, on) {
        const b = e.el.querySelector('[data-lm="save"]'); if (!b) return; b.setAttribute('aria-pressed', String(on));
        const s = b.querySelector('span'); if (s) s.textContent = C.pt(on ? 'saved' : 'save', e.st.l);
    }
    async function onTap(ev, e) {
        const b = ev.target && ev.target.closest && ev.target.closest('[data-lm]'); if (!b || !e.el.contains(b)) return;
        const k = b.getAttribute('data-lm'), st = e.st, post = st.post;
        if (k === 'get') return; /* a plain link */
        ev.preventDefault(); ev.stopPropagation();
        if (k === 'back') { const S = root.LowiBackStack; if (S && S.top && S.top() && S.top().id === e.key) S.back(); else close(e.el); return; }
        if (k === 'prev' || k === 'next') { go(e, k === 'next' ? 1 : -1, 0, k); return; }
        if (k === 'recipe') {
            const h = e.el.querySelector('#lmRecH'), sc = e.el.querySelector('.lm-scroll');
            if (h && sc) { const y = h.offsetTop - 64; if (sc.scrollTo && !reduced()) sc.scrollTo({ top: y, behavior: 'smooth' }); else sc.scrollTop = y; }
            if (st.recState !== 'ready') loadRec(e, true); return;
        }
        if (k === 'retry') { st.recState = 'idle'; loadRec(e, true); return; }
        if (k === 'profile') {
            const fn = st.opts.onProfile; try {
                if (fn) fn(post.uid, post.by);
                else {
                    /* the person page and the old person card are R2 sheets (z 250, a parked one may come back): over a meal page opened from
                       another sheet they would open underneath, so whatever sheet this tap brings up is lifted one above this page */
                    const live = () => Array.from(D.querySelectorAll('.r2-ov.on:not(.r2-parked)')), was = live();
                    if (root.LowiProfilePage && root.LowiProfilePage.open) root.LowiProfilePage.open(post.uid, post.by, { from: 'meal' });
                    else if (root.LowiCommunity && root.LowiCommunity.openProfile) root.LowiCommunity.openProfile(post.uid, post.by);
                    const z = parseInt(e.el.style.zIndex, 10) || 245;
                    const lift = () => live().forEach(o => {
                        if (was.indexOf(o) >= 0) return;
                        if (o.classList.contains('lm-under')) { o.classList.remove('lm-under'); e.under = (e.under || []).filter(u => u !== o); }
                        if ((parseInt(root.getComputedStyle(o).zIndex, 10) || 0) <= z) { o.style.setProperty('z-index', String(z + 1), 'important'); if ((e.lifted = e.lifted || []).indexOf(o) < 0) e.lifted.push(o); }
                    });
                    [0, 60, 200, 500].forEach(t => setTimeout(lift, t));
                }
            } catch (x) { }
            return;
        }
        if (k === 'follow') {
            const F = root.LowiFollow; if (!F) return; const on = F.isFollowing && F.isFollowing(post.uid);
            try { await (on ? F.unfollow(post.uid) : F.follow(post.uid, post.by)); } catch (x) { }
            const now = !!(F.isFollowing && F.isFollowing(post.uid)); b.outerHTML = C.followHTML(now, post.by || '', st.l); return;
        }
        /* 2 Jan 2027 (meal-edit.js): one page for the name, the foods and the preparation; the meal stands there changed when it closes */
        if ((k === 'fix' || k === 'fixsteps') && canEdit(post, !!st.opts.public)) {
            root.LowiMealEdit.openPost(post, { at: k === 'fixsteps' ? 'steps' : '', loadRec: async () => { if (st.recState !== 'ready') await loadRec(e, true); for (let i = 0; i < 100 && st.recState === 'loading'; i++) await new Promise(r => setTimeout(r, 300)); return st.rec; },
                done: r => { if (!e.el.isConnected || e.id !== String(post.id)) return; const keep = r.rec || (r.foodsChanged ? null : st.rec), sc = e.el.querySelector('.lm-scroll'), y = sc ? sc.scrollTop : 0; mount(e, post); if (keep) { e.st.rec = keep; e.st.recState = 'ready'; try { if (e.io) e.io.disconnect(); } catch (x) { } paintRec(e); } const n = e.el.querySelector('.lm-scroll'); if (n) n.scrollTop = y; } });
            return;
        }
        if (k === 'fix') { const box = e.el.querySelector('.lm-fixbox'); if (box && st.opts.fix) { box.hidden = !box.hidden; if (!box.hidden) st.opts.fix(box, post, () => close(e.el)); } return; }
        if (k === 'save') {
            const S = root.LowiChatPost, B = root.LowiBook, was = b.getAttribute('aria-pressed') === 'true';
            if (was) {
                try { if (S && S.isSaved && S.isSaved(String(post.id)) && S.toggle) S.toggle(shareCard(post)); } catch (x) { }
                try { if (B && B.has && B.has('post:' + post.id) && B.toggle) B.toggle('post:' + post.id); } catch (x) { }
                paintSave(e, false); lmToast(e.el, C.pt('unsaved', st.l)); return;
            }
            try { if (S && S.toggle && !(S.isSaved && S.isSaved(String(post.id)))) S.toggle(shareCard(post)); } catch (x) { }
            paintSave(e, true); lmToast(e.el, C.pt('savedToast', st.l));
            /* the recipe goes into the recipe book as soon as it is written */
            if (st.recState !== 'ready') await loadRec(e, true);
            try { const FC = root.LowiFollowCore; if (st.rec && B && B.add && FC && FC.bookEntry && !(B.has && B.has('post:' + post.id))) B.add(FC.bookEntry({ id: String(post.id), name: post.title || '', by: post.by || '' }, st.rec)); } catch (x) { }
            return;
        }
        if (k === 'shop') {
            const Sh = root.LOWI_SHELF, FC = root.LowiFollowCore; if (!st.rec || !Sh || !Sh.addIngredients) return;
            try { Sh.addIngredients(FC && FC.listItems ? FC.listItems(st.rec.ing) : st.rec.ing.map(i => (i.q ? i.q + ' ' : '') + i.n), st.rec.title || post.title || ''); st.onList = true; paintRec(e); lmToast(e.el, C.pt('onList', st.l)); } catch (x) { }
            return;
        }
        if (k === 'share') {
            const Sh = root.LowiMealShare; if (!Sh || !Sh.share) return;
            const sp = b.querySelector('span'), was = sp ? sp.textContent : ''; b.setAttribute('aria-busy', 'true'); if (sp) sp.textContent = C.pt('making', st.l);
            let blob = null; try { blob = e.blob ? await e.blob : null; } catch (x) { blob = null; }
            if (sp) sp.textContent = was; b.removeAttribute('aria-busy');
            let r = ''; try { r = await Sh.share(post, { link: st.opts.link || '', l: st.l, blob }); } catch (x) { r = 'failed'; }
            if (r === 'failed') lmToast(e.el, C.pt('shareFail', st.l));
            if (!blob) prepShare(e);
        }
    }
    root.LowiMeal = { open: openPage, close: pg => (pg ? close(pg) : closeTop()), top: () => { const e = P.pages[P.pages.length - 1]; return e ? e.el : null; }, topZ, isOpen: id => !!pageOf(id), _pages: () => P.pages.length,
        /* step(+1 | -1): the next / previous meal of the page on top (the same as its arrows); where(): {i, n, id} of it */
        step: dir => { const e = P.pages[P.pages.length - 1]; return e ? go(e, dir > 0 ? 1 : -1, 0) : false; }, where: () => { const e = P.pages[P.pages.length - 1]; return e ? { i: e.idx, n: e.list.length, id: e.id } : null; } };
})(typeof window !== 'undefined' ? window : this);
