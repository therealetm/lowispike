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
        if (cardShown) return '<button type="button" class="md-fy md-fy-hint" data-md-post="' + C.esc(p.id) + '" aria-haspopup="dialog" aria-label="' + C.esc(C.t('open', l, { l: C.t(o.ctx.lvl || 'mid', l) })) + '">' + C.hintHTML(l) + '</button>';
        /* 20 Dec 2026: the LOWiSCORE strip (lowi-ampel.js) in place of the insulin-friendly pill; its own spoken label */
        const A = root.LowiAmpel, s = A ? A.step(o.detail, o.ctx.lvl, l) : null;
        if (s) return '<button type="button" class="md-fy md-fy-amp" data-md-post="' + C.esc(p.id) + '" aria-haspopup="dialog" aria-label="' + C.esc(A.label(s.step, l)) + '">' + A.html(s, { size: 's', word: true, l }).replace(' role="img"', '').replace(/ aria-label="[^"]*"/, '') + C.hintHTML(l) + '</button>';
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
                 at: 'score' (open scrolled to the LOWiSCORE), getUrl}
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
    function lmToast(pg, m) {
        if (!pg || !m) return; let t = pg.querySelector('.lm-toast');
        if (!t) { t = D.createElement('p'); t.className = 'lm-toast'; t.setAttribute('role', 'status'); pg.appendChild(t); }
        t.textContent = m; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
        clearTimeout(t.__t); t.__t = setTimeout(() => t.classList.remove('on'), 2400);
    }
    function savedOf(id) { try { const S = root.LowiChatPost; if (S && S.isSaved && S.isSaved(String(id))) return true; } catch (e) { } try { const B = root.LowiBook; return !!(B && B.has && B.has('post:' + id)); } catch (e) { return false; } }
    function shareCard(post) { return { id: String(post.id || ''), src: post.src, by: post.by || '', caption: post.caption || '', label: '', nums: '', ts: +post.ts || Date.now(), lvl: post.lvl || '' }; }
    function pageOf(id) { return P.pages.find(x => x.id === String(id)) || null; }
    function close(pg, viaStack) {
        /* close() with no page (the shared helpers call LowiX.close()): one step, the page on top, through the back list */
        if (!pg) { const t = P.pages[P.pages.length - 1], S = root.LowiBackStack; if (!t) return false; if (S && S.top && S.top() && S.top().id === 'meal:' + t.id) return S.back(); return close(t.el); }
        const e = P.pages.find(x => x.el === pg); if (!e) return false;
        P.pages.splice(P.pages.indexOf(e), 1);
        if (!viaStack) { try { const S = root.LowiBackStack; if (S && S.drop) S.drop('meal:' + e.id); } catch (x) { } }
        try { if (e.io) e.io.disconnect(); } catch (x) { }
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
        if (had) { const S = root.LowiBackStack; let n = 0; while (S && S.top && S.top() && S.top().id !== 'meal:' + id && n++ < 12) { if (!S.back()) break; } if (pageOf(id)) return pageOf(id).el; }
        const l = C.lang(opts.l), pub = !!opts.public, F = root.LowiFollow;
        const canFollow = !pub && !post.mine && !post.bot && !!(F && F.follow) && isUid(post.uid);
        const st = { post, opts, l, rec: null, recState: 'idle', onList: false };
        const html = C.pageHTML(post, { l, public: pub, canFollow, following: canFollow && F.isFollowing ? F.isFollowing(post.uid) : false, saved: !pub && savedOf(id), fix: !!opts.fix, getUrl: opts.getUrl });
        const pg = D.createElement('div');
        pg.className = 'lm-page'; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); pg.setAttribute('data-noi18n', ''); pg.setAttribute('data-sfx', 'none'); pg.setAttribute('data-lowi-page', 'meal'); pg.setAttribute('data-rda', 'skip');   /* it has its own Back (the round Back presses it): no second Back from the rdA helper */
        pg.setAttribute('aria-label', C.pt('pageA', l, { d: post.title || '' })); pg.style.zIndex = String(topZ());
        if (pub) pg.classList.add('lm-public');
        pg.innerHTML = html; D.body.appendChild(pg);
        const back = D.activeElement && D.activeElement !== D.body ? D.activeElement : null;
        const e = { id, el: pg, st, back, io: null, blob: null }; P.pages.push(e);
        try { const S = root.LowiBackStack; if (S && S.push) S.push('meal:' + id, () => close(pg, true), { label: C.pt('back', l) }); } catch (x) { }
        /* motion: in from the right (Reduce Motion: a short fade) */
        if (reduced()) pg.classList.add('lm-rm');
        requestAnimationFrame(() => requestAnimationFrame(() => pg.classList.add('lm-in')));
        e.cover = setTimeout(() => cover(e), reduced() ? 180 : 360);
        const sc = pg.querySelector('.lm-scroll'), top = pg.querySelector('.lm-top'), hero = pg.querySelector('.lm-hero');
        const img = hero && hero.querySelector('img');
        if (img) img.addEventListener('error', () => { img.remove(); const m = hero.querySelector('.lm-miss'); if (m) m.hidden = false; hero.classList.add('lm-nophoto'); }, { once: true });
        if (sc && top) sc.addEventListener('scroll', () => { const y = hero ? hero.offsetTop + hero.offsetHeight - 56 : 200; top.classList.toggle('lm-solid', sc.scrollTop > y); }, { passive: true });
        if (opts.at === 'score' && sc) setTimeout(() => { const s = pg.querySelector('[data-lm-score]'); if (s) sc.scrollTop = Math.max(0, s.offsetTop - 70); }, 30);
        /* the recipe loads when its box comes within a screen, or on Recipe */
        const box = pg.querySelector('[data-lm-rec]');
        if (box && root.IntersectionObserver) { e.io = new root.IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { e.io.disconnect(); loadRec(e); } }, { root: sc, rootMargin: '0px 0px 100% 0px' }); e.io.observe(box); }
        else loadRec(e);
        /* the share picture is drawn now, so the tap can hand it to the share sheet at once (iOS) */
        prepShare(e);
        pg.addEventListener('click', ev => onTap(ev, e));
        try { const b = pg.querySelector('.lm-back'); if (b) b.focus({ preventScroll: true }); } catch (x) { }
        try { root.dispatchEvent(new CustomEvent('lowi:meal-detail', { detail: { has: C.hasDetail(C.clean(post.md)), page: true } })); } catch (x) { }
        last = pg;
        return pg;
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
    function paintRec(e) {
        const box = e.el.querySelector('[data-lm-rec]'); if (!box) return; const st = e.st;
        box.innerHTML = C.recipeHTML(st.rec, { l: st.l, state: st.recState, public: !!st.opts.public, onList: st.onList, noList: !(root.LOWI_SHELF && root.LOWI_SHELF.addIngredients) });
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
        if (k === 'back') { const S = root.LowiBackStack; if (S && S.top && S.top() && S.top().id === 'meal:' + e.id) S.back(); else close(e.el); return; }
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
    root.LowiMeal = { open: openPage, close: pg => (pg ? close(pg) : closeTop()), top: () => { const e = P.pages[P.pages.length - 1]; return e ? e.el : null; }, topZ, isOpen: id => !!pageOf(id), _pages: () => P.pages.length };
})(typeof window !== 'undefined' ? window : this);
