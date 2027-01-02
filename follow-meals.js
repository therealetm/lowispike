/* follow-meals.js, 19 Dec 2026: "copy their plate" (rules: follow-meals-core.js; server: supabase/tx/follow_meals_20261219.sql,
   lowi-ai "photorecipe", n1-push "follow"). The owner, 17 Dec 2026: "everyone can follow everyone else's meal prep ... all the user
   has to do is post the picture of the food into the community ... That then gets converted into a recipe ... if you follow someone,
   you get a notification and see exactly what they cooked and what they bought ... I want that for food."

   What it draws, without touching the chat's own files (it watches for the chat's cards, like chat-card-companion.js):
   - on every meal photo in the Community chat two small chips beside the poster's name: Recipe (for everyone) and Follow
     (on other people's meals; once you follow it reads Following and opens the Following page);
   - on a person's profile card (their name in the chat) one wide Follow / Following button with what it means; on your own card
     and on the Following page your two switches: "People can follow my meals" (on) and "Share my weekly shopping with followers" (OFF);
   - Feed gets a fourth small tab, Following (no fifth word in the Community row): the followed people's meals, newest first,
     each with its recipe; above them "What they bought" for the followed people who chose to share their weekly shop;
   - the recipe page: the picture, the label the photo already got, ingredients with rough amounts, steps, "Put the ingredients on
     my shopping list" (LOWI_SHELF.addIngredients) and "Save to my recipe book" (LowiBook.add).
   Following shows only what a person already posted to the Community. No health state is read or sent here. The phone's own block
   list and the removed / hidden accounts are respected: such a person has no Follow control, leaves the Following page, and blocking
   someone ends the follow in both directions on the server (meal_follow_ban).
   While the server part is older the app stays polite: follows are kept on this phone (the Following page still works, it reads
   public posts), the recipe falls back to the foods the photo check recognised, and the two switches and shared shops do not show.
   The kitchen check (another module) reports a proven weekly shop with the DOM event `lowi:kitchen-proof` (detail.items); only when
   your shop switch is on its names and rough amounts are sent. If the event never fires, nothing is shared.
   20 Dec 2026 (the owner: "the recipe button and the follow button shouldn't even be on there. Everything should be when they click
   on their picture"): the two chips on the chat's meal photos are gone. Recipe, Follow, Save and Share live on the meal page
   (meal-detail.js LowiMeal), which reads the recipe through recipeData(id, lang, post). The Following page's cards carry the same
   label as the chat (the food's name, the LOWiSCORE strip, about kcal) and a tap opens the meal page. The Follow button on the
   person card stays for as long as the person card is what a name opens. */
(function (W) {
    'use strict';
    const D = W.document, C = W.LowiFollowCore;
    if (!D || !C || W.LowiFollow) return;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || ''; } catch (e) { } return C.li(l || D.documentElement.lang || 'en'); };
    const tr = (k, v) => C.t(k, lang(), v);
    const IC = {
        book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
        people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.400 1.800 6 5"/><path d="M15.500 5.700a3 3 0 0 1 0 5.600M17.500 14.300c1.900.700 3.100 2.300 3.500 4.700"/></svg>',
        cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 4h2.500l2.200 10.500h9.800L19.500 7H7"/><circle cx="9" cy="18.500" r="1.400"/><circle cx="16.500" cy="18.500" r="1.400"/></svg>'
    };

    /* ---------- who am I, the cloud, the phone's copy ---------- */
    const X = () => W.LOWI_CLOUD_X || null;
    const me = () => { try { const x = X(); return String((x && x.state && x.state().uid) || ''); } catch (e) { return ''; } };
    const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function client() { const x = X(); if (!x || !x.client || !me()) throw new Error('auth'); return within(x.client(), 8000); }
    let st = C.fresh(), scope = '', server = 'unknown', mine = null, loadAt = 0, loading = null;
    const key = () => C.KEY + scope;
    function read() { const id = me(); if (id === scope) return; scope = id; server = 'unknown'; mine = null; loadAt = 0; st = C.fresh(); if (!id) return; try { st = C.parse(localStorage.getItem(key())); } catch (e) { st = C.fresh(); } }
    function write() { if (!scope) return; try { localStorage.setItem(key(), JSON.stringify(st)); } catch (e) { } }
    const toast = m => { try { if (W.LowiR2 && W.LowiR2.toast) W.LowiR2.toast(m); } catch (e) { } };
    const Cm = () => W.LowiCommunity || null;
    function hidden(uid) {
        if (!uid) return true;
        try { if (Cm() && Cm().blocked && Cm().blocked(uid)) return true; } catch (e) { }
        try { const A = W.LowiHiddenAccounts; if (A && ((A.isRemoved && A.isRemoved(uid)) || (A.isHidden && A.isHidden(uid)))) return true; } catch (e) { }
        try { const B = W.LowiChatHumans; if (B && B.isBotAuthor && B.isBotAuthor(uid)) return true; } catch (e) { }
        return false;
    }
    const followable = uid => C.isUid(uid) && uid !== me() && !hidden(uid);
    const face = (uid, k) => { try { return (Cm() && Cm().face) ? Cm().face(uid, 'fm' + k) : ''; } catch (e) { return ''; } };

    /* ---------- the server ---------- */
    /* my state from the server; sends what waited. Answers true when the server part is there. */
    function load(force) {
        read(); if (!scope) return Promise.resolve(false);
        if (loading) return loading;
        if (!force && loadAt && Date.now() - loadAt < (server === 'yes' ? 60000 : 600000)) return Promise.resolve(server === 'yes');
        loading = (async () => {
            const id = scope;
            try {
                const sb = await client();
                let r = await within(sb.rpc('meal_follow_me'), 10000);
                if (id !== me()) return false;
                if (r.error || !r.data || typeof r.data !== 'object') { server = 'no'; return false; }
                server = 'yes';
                for (const uid of Object.keys(st.pend)) {
                    const on = st.pend[uid] === 1;
                    const q = on ? sb.from('meal_follows').insert({ follower: id, followee: uid }) : sb.from('meal_follows').delete().eq('follower', id).eq('followee', uid);
                    try { const a = await within(q, 10000); if (!a.error || C.denied(a.error) || String(a.error.code) === '23505') { if (a.error && C.denied(a.error)) delete st.ids[uid]; delete st.pend[uid]; } } catch (e) { }
                }
                if (Object.keys(st.pend).length === 0) { const again = await within(sb.rpc('meal_follow_me'), 10000); if (!again.error && again.data && typeof again.data === 'object') r = again; }
                mine = { allow: r.data.allow !== false, share: r.data.share_shop === true, followers: +r.data.followers || 0 };
                C.merge(st, Array.isArray(r.data.following) ? r.data.following : []); write();
                return true;
            } catch (e) { if (server === 'unknown') server = 'no'; return false; }
            finally { loadAt = Date.now(); loading = null; sync(); }
        })();
        return loading;
    }
    /* follow / stop. Shown at once; the server's "no" (they turned following off, or blocked me) takes it back. */
    async function setFollow(uid, name, on) {
        read();
        if (!scope) { toast(tr('signIn')); return false; }
        if (on && !followable(uid)) return false;
        const r = C.set(st, uid, name, on, false, scope);
        if (!r.ok) { if (r.why === 'full') toast(tr('full')); return false; }
        write(); sync();
        const n = name || (st.ids[uid] && st.ids[uid].n) || '';
        toast(tr(on ? 'nowFollow' : 'unfollowed', { n }));
        try {
            const sb = await client();
            const a = await within(on ? sb.from('meal_follows').insert({ follower: scope, followee: uid }) : sb.from('meal_follows').delete().eq('follower', scope).eq('followee', uid), 10000);
            if (a.error && on && C.denied(a.error)) { C.set(st, uid, name, false, true, scope); write(); sync(); toast(tr('off', { n })); return false; }
            if (!a.error || String(a.error.code) === '23505') { delete st.pend[uid]; write(); if (server !== 'yes') { loadAt = 0; load(); } }
            else if (C.missing(a.error)) server = 'no';
        } catch (e) { /* it waits in pend and is sent the next time the server answers */ }
        return true;
    }
    async function rpc(name, args) { const sb = await client(); const r = await within(sb.rpc(name, args || {}), 10000); if (r.error) throw r.error; return r.data; }
    async function setPrefs(allow, share) {
        try { const d = await rpc('meal_follow_prefs_set', { p_allow: allow, p_share: share }); if (!d || typeof d !== 'object') throw new Error('old'); mine = { allow: d.allow !== false, share: d.share_shop === true, followers: +d.followers || 0 }; return true; }
        catch (e) { toast(tr('notSaved')); return false; }
    }

    /* ---------- recipes ---------- */
    const recCache = new Map();   /* message id + language -> recipe */
    const cards = new Map();      /* message id -> meal card, as last seen (chat or Following page) */
    function cardFromChat(id) {
        try { const H = W.LowiCommunityHost, K = W.LowiChatCore; const m = H && K && (H.messages() || []).find(x => String(x.id) === String(id)); if (!m) return null; const MDC = W.LowiMealDetailCore, list = C.meals([m], { meal: K.meal, clean: MDC && MDC.clean }); if (list[0]) return list[0]; const ml = K.meal(String(m.t || ''), m.uid); return ml ? { id: String(m.id), uid: m.uid, by: m.by || '', ts: +m.ts || 0, src: ml.src, lvl: ml.lvl, name: ml.name, caption: ml.caption || '', items: C.foods(m.md) } : null; } catch (e) { return null; }
    }
    /* 2 Jan 2027 (meal-edit.js): the poster changed it; the other languages are asked again */
    function setRecipe(id, l, rec) { id = String(id); for (const k of [...recCache.keys()]) if (k.startsWith(id + ':')) recCache.delete(k); const r = C.recipe(rec, rec && rec.title); cards.delete(id); shown.delete(id); if (r) recCache.set(id + ':' + C.li(l), r); }
    async function fetchRecipe(card, l) {
        const li = l != null ? C.li(l) : lang(), k = card.id + ':' + li; if (recCache.has(k)) return recCache.get(k);
        let rec = null, why = '';
        try {
            const A = W.LowiAsk; if (!A || !A.call) throw Object.assign(new Error('none'), { code: 'none' });
            const j = await within(A.call({ action: 'photorecipe', id: card.id, lang: C.LANGS[li] }), 45000);
            rec = C.recipe(j && j.recipe, card.name);
            if (rec && j.lvl) rec.lvl = j.lvl;
        } catch (e) { why = String((e && e.code) || (e && e.message) || 'fail'); }
        if (!rec) { if (why === 'not_found') return { gone: true }; rec = C.fromFoods(card); if (rec) rec.why = why; else return { none: true, why }; }
        if (!rec.foodsOnly) recCache.set(k, rec);
        return rec;
    }
    /* the recipe for the meal page: -> {title, ing, steps, foodsOnly?, why?} | {none: true, why} | {gone: true}. post: the page's post
       (for meals that are not in the chat on this phone: a profile, the Following page) */
    async function recipeData(id, l, post) {
        id = String(id || ''); if (!id) return { none: true, why: 'bad' };
        let card = cards.get(id) || cardFromChat(id);
        if (!card && post && post.src) card = { id, uid: String(post.uid || ''), by: post.by || '', ts: +post.ts || 0, src: post.src, lvl: post.lvl || '', name: post.title || '', caption: post.caption || '', items: C.foods(post.md) };
        if (!card) return { none: true, why: 'gone' };
        cards.set(card.id, card);
        const rec = await fetchRecipe(card, l);
        if (rec && !rec.gone && !rec.none) shown.set(card.id, rec);
        return rec;
    }
    /* 20 Dec 2026 (the owner: "let's not rate something red ... Only % wise"): the LOWiSCORE percent, never a verdict word on a meal */
    function pill(lvl, md, name) { const A = W.LowiAmpel; return A && A.pct ? A.html({ md: md || null, lvl, name }, { size: 's', l: C.LANGS[lang()] }) : ''; }
    function sheet(html, cls) { if (!W.LowiR2 || !W.LowiR2.sheet) return null; const ov = W.LowiR2.sheet('<div class="fm-root" data-noi18n data-sfx="none">' + html + '</div>', { cls: 'fm-ov ' + (cls || '') }); return ov; }
    const bodyOf = ov => ov && ov.querySelector('.fm-root');
    function recipeHTML(card, rec) {
        const B = W.LowiBook, S = W.LOWI_SHELF, inBook = !!(B && B.has && B.has('post:' + card.id));
        return '<div class="fm-rtop"><img class="fm-rimg" alt="" src="' + esc(card.src) + '"><div class="fm-rhead"><h2>' + esc(rec.title || card.name) + '</h2>' + pill(card.lvl, card.md) + (card.by ? '<p class="fm-from">' + esc(tr('from', { n: card.by })) + '</p>' : '') + '</div></div>' +
            '<h3>' + esc(tr('ing')) + '</h3><ul class="fm-ing">' + rec.ing.map(i => '<li><span>' + esc(i.n) + '</span>' + (i.q ? '<b>' + esc(i.q) + '</b>' : '') + '</li>').join('') + '</ul>' +
            (rec.steps.length ? '<h3>' + esc(tr('steps')) + '</h3><ol class="fm-steps">' + rec.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' : '') +
            '<div class="fm-acts">' +
            '<button type="button" class="fm-btn fm-pri" data-fm="to-list" data-id="' + esc(card.id) + '"' + (S && S.addIngredients ? '' : ' disabled') + '>' + IC.cart + '<span>' + esc(tr('toList')) + '</span></button>' +
            (rec.steps.length || rec.ing.length ? '<button type="button" class="fm-btn" data-fm="save" data-id="' + esc(card.id) + '" aria-pressed="' + inBook + '"' + (B && B.add ? '' : ' disabled') + '>' + IC.book + '<span>' + esc(tr(inBook ? 'saved' : 'save')) + '</span></button>' : '') +
            '</div>' +
            (B && B.add ? '' : '<p class="fm-note">' + esc(tr('noBook')) + '</p>') +
            '<p class="fm-note" role="status">' + esc(rec.foodsOnly ? tr(rec.why === 'limit' ? 'limit' : 'onlyFoods') : tr('rough')) + '</p>';
    }
    const shown = new Map(); /* message id -> the recipe on screen (for the two buttons) */
    async function openRecipe(id) {
        const card = cards.get(String(id)) || cardFromChat(id); if (!card) return;
        cards.set(card.id, card);
        const ov = sheet('<div class="fm-rtop"><img class="fm-rimg" alt="" src="' + esc(card.src) + '"><div class="fm-rhead"><h2>' + esc(card.name) + '</h2>' + pill(card.lvl, card.md) + (card.by ? '<p class="fm-from">' + esc(tr('from', { n: card.by })) + '</p>' : '') + '</div></div><div class="fm-wait" role="status"><span class="fm-spin" aria-hidden="true"></span><p>' + esc(tr('writing')) + '</p></div>', 'fm-rec');
        if (!ov) return;
        try { ov.querySelector('.r2-sh').setAttribute('aria-label', tr('recipeA', { n: card.name })); } catch (e) { }
        const rec = await fetchRecipe(card), b = bodyOf(ov); if (!b || !b.isConnected) return;
        if (rec.gone) { cards.delete(card.id); b.innerHTML = '<div class="fm-empty"><b>' + esc(tr('gone')) + '</b></div>'; dropCard(card.id); return; }
        if (rec.none) { b.querySelector('.fm-wait').outerHTML = '<p class="fm-note" role="status">' + esc(tr(rec.why === 'limit' ? 'limit' : 'noRecipe')) + '</p>'; return; }
        shown.set(card.id, rec); b.innerHTML = recipeHTML(card, rec);
    }
    function toList(btn, items, title) {
        const S = W.LOWI_SHELF; if (!S || !S.addIngredients) { toast(tr('noList')); return; }
        try { S.addIngredients(C.listItems(items), title || ''); } catch (e) { toast(tr('noList')); return; }
        btn.classList.add('on'); btn.disabled = true; const s = btn.querySelector('span'); if (s) s.textContent = tr('onList'); toast(tr('onList'));
    }
    function saveRecipe(btn, id) {
        const card = cards.get(id), rec = shown.get(id), B = W.LowiBook; if (!card || !rec || !B || !B.add) return;
        if (B.has && B.has('post:' + id)) { try { B.open(); } catch (e) { } return; }
        if (B.add(C.bookEntry(card, rec))) { btn.setAttribute('aria-pressed', 'true'); const s = btn.querySelector('span'); if (s) s.textContent = tr('saved'); }
    }

    /* ---------- the Following page ---------- */
    let page = null, feed = { phase: 'idle', list: [], shops: [] }, shopsById = new Map();
    function switchHTML(k, on, title, sub) { return '<div class="fm-sw"><div><b id="fmSw' + k + '">' + esc(title) + '</b><p>' + esc(sub) + '</p></div><button type="button" role="switch" class="fm-switch" data-fm="sw-' + k + '" aria-checked="' + !!on + '" aria-labelledby="fmSw' + k + '"><i aria-hidden="true"></i></button></div>'; }
    function mineHTML() {
        if (server !== 'yes' || !mine) return '';
        return '<section class="fm-mine"><h3>' + esc(tr('mine')) + '</h3><p class="fm-count">' + esc(C.followersLine(mine.followers, lang(), true)) + '</p>' +
            switchHTML('allow', mine.allow, tr('allow'), tr(mine.allow ? 'allowS' : 'allowOffS')) +
            (mine.allow ? switchHTML('share', mine.share, tr('share'), tr(mine.share ? 'shareOnS' : 'shareS')) : '') + '</section>';
    }
    function personRow(uid) { const n = (st.ids[uid] && st.ids[uid].n) || ''; return '<li class="fm-person"><button type="button" class="fm-pface" data-fm="profile" data-uid="' + esc(uid) + '" data-name="' + esc(n) + '" aria-label="' + esc(n) + '">' + face(uid, 'p' + uid.slice(0, 8)) + '<span>' + esc(n) + '</span></button>' + followBtn(uid, n, 'fm-mini') + '</li>'; }
    function followBtn(uid, n, cls) { const on = C.isFollowing(st, uid); return '<button type="button" class="fm-fbtn ' + cls + (on ? ' on' : '') + '" data-fm="toggle" data-uid="' + esc(uid) + '" data-name="' + esc(n) + '" aria-pressed="' + on + '" aria-label="' + esc(tr(on ? 'followingA' : 'followA', { n })) + '">' + (on ? IC.check : IC.plus) + '<span>' + esc(tr(on ? 'following' : 'follow')) + '</span></button>'; }
    /* 20 Dec 2026: the same label as the chat card (the food's name, the LOWiSCORE percent, about kcal); a tap on the photo or the
       label opens the meal page, which has the recipe, and a swipe there goes on to the next meal of this page (list). Without the
       meal page: the old Recipe button. No verdict word on a meal (the owner: "Only % wise"). */
    function cardHTML(c) {
        const A = W.LowiAmpel, L = C.LANGS[lang()], st = A && A.of ? A.of(c.md, c.lvl, c.name) : null, k = A ? A.kcal(c.md) : 0, page = !!W.LowiMeal;
        const label = st != null ? '<span class="fm-amp">' + A.html(st, { size: 's', l: L }).replace(' role="img"', ' aria-hidden="true"').replace(/ aria-label="[^"]*"/, '') + '<span class="fm-ampw">' + (k ? '<span class="fm-kcal">\u2248 <b>' + k + '</b> kcal</span>' : '') + '</span></span>' : '';
        const head = '<article class="fm-card" data-id="' + esc(c.id) + '"><header><button type="button" class="fm-pface" data-fm="profile" data-uid="' + esc(c.uid) + '" data-name="' + esc(c.by) + '" aria-label="' + esc(c.by) + '">' + face(c.uid, 'c' + c.id.slice(-8)) + '<span>' + esc(c.by) + '</span></button></header>';
        if (!page) return head + '<img class="fm-cimg" alt="" loading="lazy" decoding="async" src="' + esc(c.src) + '">' +
            '<div class="fm-cfoot"><div class="fm-cname"><b>' + esc(c.name) + '</b>' + pill(c.lvl, c.md, c.name) + '</div><button type="button" class="fm-btn fm-pri fm-rbtn" data-fm="recipe" data-id="' + esc(c.id) + '" aria-label="' + esc(tr('recipeA', { n: c.name })) + '">' + IC.book + '<span>' + esc(tr('recipe')) + '</span></button></div></article>';
        return head + '<button type="button" class="fm-cphoto" data-fm="meal" data-id="' + esc(c.id) + '" aria-label="' + esc(c.name + (st != null ? '. ' + A.label(st, L) : '')) + '"><img class="fm-cimg" alt="" loading="lazy" decoding="async" src="' + esc(c.src) + '"></button>' +
            '<button type="button" class="fm-ctat" data-fm="meal" data-id="' + esc(c.id) + '" aria-hidden="true" tabindex="-1"><b class="fm-ctitle">' + esc(c.name) + '</b>' + label + '</button></article>';
    }
    function openMeal(id) {
        const c = cards.get(String(id)) || cardFromChat(id); if (!c || !W.LowiMeal) return openRecipe(id);
        const post = x => ({ id: x.id, uid: x.uid, by: x.by, face: face(x.uid, 'm' + x.id.slice(-8)), src: x.src, title: x.name, lvl: x.lvl, md: x.md || null, ts: x.ts, caption: x.caption || '', mine: x.uid === me(), source: 'following' });
        /* the list to swipe through: the meals of the Following page, in the order they are shown */
        const list = (feed.list || []).filter(x => x && x.id && x.src).map(post);
        return W.LowiMeal.open(post(c), { list });
    }
    function shopsHTML() {
        if (!feed.shops.length) return '';
        return '<section class="fm-shops"><h3>' + esc(tr('bought')) + '</h3>' + feed.shops.map(s => '<button type="button" class="fm-shop" data-fm="shop" data-uid="' + esc(s.uid) + '">' + IC.cart + '<span><b>' + esc(tr('shopOf', { n: s.by })) + '</b><small>' + esc(tr(s.items.length === 1 ? 'things1' : 'thingsN', { k: s.items.length })) + '</small></span></button>').join('') + '</section>';
    }
    function pageHTML() {
        const ids = Object.keys(st.ids).filter(id => !hidden(id));
        let h = '<h2 class="fm-h">' + esc(tr('title')) + '</h2>';
        if (!ids.length) h += '<div class="fm-empty"><b>' + esc(tr('emptyT')) + '</b><p>' + esc(tr('empty')) + '</p><button type="button" class="fm-btn fm-pri" data-fm="to-chat">' + esc(tr('toChat')) + '</button></div>';
        else {
            h += '<p class="fm-sub">' + esc(tr('sub')) + '</p><ul class="fm-people" aria-label="' + esc(tr('people')) + '">' + ids.map(personRow).join('') + '</ul>' + shopsHTML();
            if (feed.phase === 'loading' && !feed.list.length) h += '<div class="fm-wait" role="status"><span class="fm-spin" aria-hidden="true"></span><p>' + esc(tr('loading')) + '</p></div>';
            else if (feed.phase === 'error' && !feed.list.length) h += '<div class="fm-empty"><p>' + esc(tr('failed')) + '</p><button type="button" class="fm-btn" data-fm="reload">' + esc(tr('retry')) + '</button></div>';
            else if (!feed.list.length) h += '<div class="fm-empty"><p>' + esc(tr('noMeals')) + '</p></div>';
            else h += '<div class="fm-feed">' + feed.list.map(cardHTML).join('') + '</div>';
            let granted = false; try { granted = W.Notification && W.Notification.permission === 'granted'; } catch (e) { }
            h += '<p class="fm-note">' + esc(server === 'yes' ? tr(granted ? 'notifOn' : 'notifOff') : server === 'no' ? tr('soon') : '') + '</p>';
        }
        return h + mineHTML();
    }
    function paintPage() { const b = bodyOf(page); if (!b || !b.isConnected) { page = null; return; } const top = b.closest('.r2-sh'), y = top ? top.scrollTop : 0; b.innerHTML = pageHTML(); if (top) top.scrollTop = y; }
    function dropCard(id) { feed.list = feed.list.filter(c => c.id !== String(id)); paintPage(); }
    async function loadFeed() {
        read(); const ids = Object.keys(st.ids).filter(id => !hidden(id));
        if (!ids.length) { feed = { phase: 'ready', list: [], shops: [] }; paintPage(); return; }
        feed.phase = 'loading'; paintPage();
        const K = W.LowiChatCore, MDC = W.LowiMealDetailCore, opt = { meal: K && K.meal, following: id => C.isFollowing(st, id), hide: hidden, me: scope, clean: MDC && MDC.clean };
        try {
            const sb = await client();
            const r = await within(sb.from('messages').select('id,user_id,who,body,created_at,room,meal').eq('room', 'all').in('user_id', ids.slice(0, 150)).like('body', '\u{1F37D} %').order('created_at', { ascending: false }).limit(60), 12000);
            if (r.error) throw r.error;
            feed.list = C.meals(r.data || [], opt); feed.phase = 'ready';
        } catch (e) {
            /* no answer: what the chat on this phone already holds */
            let local = []; try { local = C.meals((W.LowiCommunityHost && W.LowiCommunityHost.messages()) || [], opt); } catch (x) { }
            feed.list = local; feed.phase = local.length ? 'ready' : 'error';
        }
        for (const c of feed.list) cards.set(c.id, c);
        paintPage();
        if (server === 'yes') { try { const rows = await rpc('meal_follow_shops'); feed.shops = (Array.isArray(rows) ? rows : []).map(C.shop).filter(s => s && C.isFollowing(st, s.uid) && !hidden(s.uid)); shopsById = new Map(feed.shops.map(s => [s.uid, s])); paintPage(); } catch (e) { feed.shops = []; } }
    }
    function openFollowing() {
        read();
        if (page && page.isConnected) return page;
        feed = { phase: 'idle', list: [], shops: [] };
        page = sheet(pageHTML(), 'fm-follow'); if (!page) return null;
        try { page.querySelector('.r2-sh').setAttribute('aria-label', tr('title')); } catch (e) { }
        load().then(() => loadFeed());
        return page;
    }
    function openShop(uid) {
        const s = shopsById.get(uid); if (!s) return;
        sheet('<h2 class="fm-h">' + esc(tr('shopOf', { n: s.by })) + '</h2><p class="fm-sub">' + esc(tr('shopNote', { n: s.by })) + (s.at ? ' · ' + esc(new Date(s.at).toLocaleDateString(C.LANGS[lang()], { day: 'numeric', month: 'long' })) : '') + '</p><ul class="fm-ing">' + s.items.map(i => '<li><span>' + esc(i.n) + '</span>' + (i.q ? '<b>' + esc(i.q) + '</b>' : '') + '</li>').join('') + '</ul><div class="fm-acts"><button type="button" class="fm-btn fm-pri" data-fm="shop-all" data-uid="' + esc(uid) + '">' + IC.cart + '<span>' + esc(tr('addAll')) + '</span></button></div>', 'fm-shoplist');
    }

    /* ---------- what it adds to the chat's own cards ---------- */
    /* 20 Dec 2026: chipFollow / decorateMeal (Recipe and Follow chips on the chat's meal photos) are gone: the meal page has both */
    const profState = new Map(); /* uid -> {following, allowed, followers, shares_shop} from the server */
    function profHTML(uid, n) {
        const s = profState.get(uid) || {}, on = C.isFollowing(st, uid);
        /* 24 Dec 2026 (Emmanuel: "Let's remove followers because our app is not about followers. We don't want to do that to people."):
           a profile card carries no follower count, mine or anyone's. Following itself stays. */
        if (uid === me()) return server === 'yes' && mine ? switchHTML('allow', mine.allow, tr('allow'), tr(mine.allow ? 'allowS' : 'allowOffS')) + (mine.allow ? switchHTML('share', mine.share, tr('share'), tr(mine.share ? 'shareOnS' : 'shareS')) : '') : '';
        if (!followable(uid)) return '';
        if (s.allowed === false && !on) return '<p class="fm-pline">' + esc(tr('off', { n })) + '</p>';
        return '<button type="button" class="fm-fbtn fm-wide' + (on ? ' on' : '') + '" data-fm="toggle" data-uid="' + esc(uid) + '" data-name="' + esc(n) + '" aria-pressed="' + on + '" aria-label="' + esc(tr(on ? 'followingA' : 'followA', { n })) + '">' + (on ? IC.check : IC.plus) + '<span>' + esc(tr(on ? 'following' : 'followBig')) + '</span></button>' +
            '<p class="fm-pline">' + esc(tr('followWhy', { n })) + '</p>' +
            (on ? '<button type="button" class="fm-link" data-fm="open">' + IC.people + '<span>' + esc(tr('seeAll')) + '</span></button>' : '');
    }
    function decorateProfile(card) {
        const uid = card.getAttribute('data-person') || '', acts = card.querySelector('.cp-acts'); if (!uid || !acts || /^bot:|^nb-/.test(uid)) return;
        const h2 = card.querySelector('h2'), n = ((h2 && h2.firstChild && h2.firstChild.textContent) || '').trim();
        let box = card.querySelector(':scope > .fm-prof');
        if (!box) { box = D.createElement('div'); box.className = 'fm-prof'; box.setAttribute('data-noi18n', ''); box.setAttribute('data-uid', uid); box.setAttribute('data-name', n); acts.insertAdjacentElement('afterend', box);
            if (uid !== me() && followable(uid) && !box.__asked) { box.__asked = 1; load().then(ok => ok && rpc('meal_follow_state', { target: uid })).then(d => { if (d && typeof d === 'object') { profState.set(uid, d); if (box.isConnected) paintProf(box); } }).catch(() => { }); }
            else if (uid === me()) load().then(() => { if (box.isConnected) paintProf(box); }); }
        paintProf(box);
    }
    function paintProf(box) { const h = profHTML(box.getAttribute('data-uid'), box.getAttribute('data-name')); if (box.__h !== h) { box.__h = h; box.innerHTML = h; box.hidden = !h; } }
    function decorateTabs(tabs) {
        if (tabs.querySelector('[data-fm="open"]')) return;
        const b = D.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.setAttribute('data-fm', 'open'); b.setAttribute('data-noi18n', ''); b.className = 'fm-tab'; b.setAttribute('aria-label', tr('tab'));
        b.innerHTML = IC.people + '<span>' + esc(tr('tab')) + '</span>'; tabs.appendChild(b);
    }
    /* everything this module added, brought up to date (after a follow, a language change, new cards) */
    let raf = 0;
    function sync() { if (raf) return; raf = W.setTimeout(() => { raf = 0; pass(); }, 120); }
    function pass() {
        read();
        try {
            D.querySelectorAll('#cmList .fm-chips').forEach(r => r.remove());   /* 20 Dec 2026: no chips on the chat's photos */
            D.querySelectorAll('.cp-card[data-person]').forEach(decorateProfile);
            D.querySelectorAll('.rm-feed .fy-ptabs').forEach(decorateTabs);
            D.querySelectorAll('.fm-fbtn[data-uid]').forEach(b => { const on = C.isFollowing(st, b.getAttribute('data-uid')); if ((b.getAttribute('aria-pressed') === 'true') !== on && !b.closest('.fm-prof')) { const n = b.getAttribute('data-name') || ''; b.outerHTML = followBtn(b.getAttribute('data-uid'), n, b.classList.contains('fm-mini') ? 'fm-mini' : ''); } });
        } catch (e) { }
    }

    /* ---------- taps ---------- */
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-fm]'); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        const a = b.getAttribute('data-fm'), uid = b.getAttribute('data-uid') || '', n = b.getAttribute('data-name') || '', id = b.getAttribute('data-id') || '';
        if (a === 'recipe') openRecipe(id);
        else if (a === 'meal') openMeal(id);
        else if (a === 'follow') setFollow(uid, n, true);
        else if (a === 'toggle') setFollow(uid, n, !C.isFollowing(st, uid));
        else if (a === 'open') openFollowing();
        else if (a === 'reload') loadFeed();
        else if (a === 'to-chat') { try { W.LowiR2.close(page); } catch (x) { } try { if (W.LowiRoomsUI && W.LowiRoomsUI.openOn) W.LowiRoomsUI.openOn('chat'); else if (typeof W.cmSeg === 'function') W.cmSeg('chat'); } catch (x) { } }
        else if (a === 'profile') { try { if (Cm() && Cm().openProfile) Cm().openProfile(uid, n); } catch (x) { } }
        else if (a === 'to-list') { const rec = shown.get(id), card = cards.get(id); if (rec) toList(b, rec.ing, rec.title || (card && card.name) || ''); }
        else if (a === 'save') saveRecipe(b, id);
        else if (a === 'shop') openShop(uid);
        else if (a === 'shop-all') { const s = shopsById.get(uid); if (s) toList(b, s.items, tr('shopOf', { n: s.by })); }
        else if (a === 'sw-allow' || a === 'sw-share') {
            if (!mine || b.disabled) return; b.disabled = true;
            const on = b.getAttribute('aria-checked') !== 'true';
            (a === 'sw-allow' ? setPrefs(on, on ? null : false) : setPrefs(null, on)).then(() => { paintPage(); D.querySelectorAll('.fm-prof').forEach(x => paintProf(x)); b.disabled = false; });
        }
    }, true);
    /* the phone's own block list: blocking someone ends the follow in both directions, unblocking lets them follow again */
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-chat="block"],[data-chat="unblock"]'); if (!b) return;
        const uid = b.getAttribute('data-uid') || ''; if (!C.isUid(uid)) return;
        W.setTimeout(() => {
            let on = false; try { on = !!(Cm() && Cm().blocked(uid)); } catch (x) { }
            read(); if (on && C.isFollowing(st, uid)) { C.set(st, uid, '', false, false, scope); write(); }
            sync(); if (page) paintPage();
            if (scope) rpc('meal_follow_ban', { target: uid, p_on: on }).then(() => { if (on) { delete st.pend[uid]; write(); } }).catch(() => { });
        }, 700);
    });
    /* the kitchen's weekly check proved a shop: only with the shop switch on, names and rough amounts go to the server */
    D.addEventListener('lowi:kitchen-proof', e => {
        const items = C.shopItems(e && e.detail && e.detail.items); if (!items.length) return;
        load().then(ok => { if (ok && mine && mine.allow && mine.share) rpc('meal_follow_shop_set', { p_items: items }).catch(() => { }); });
    });
    /* a tapped "<name> cooked something" note opens the Following page */
    function fromPush(tries) { tries = tries || 0; const h = D.documentElement.classList; if (h.contains('gate-up') || h.contains('gate-boot') || h.contains('g1-touring') || !W.LowiR2 || !me()) { if (tries < 40) W.setTimeout(() => fromPush(tries + 1), 500); return; } try { if (typeof W.goTab === 'function') W.goTab('foryou'); } catch (e) { } W.setTimeout(openFollowing, 400); }
    try { if (new URL(W.location.href).searchParams.get('n1go') === 'follow') W.setTimeout(fromPush, 1500); } catch (e) { }
    try { W.navigator.serviceWorker && W.navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.n1go === 'follow') fromPush(); }); } catch (e) { }

    function start() {
        if (start.done) return; start.done = true;
        try { new W.MutationObserver(sync).observe(D.body, { childList: true, subtree: true }); } catch (e) { }
        D.addEventListener('visibilitychange', () => { if (!D.hidden && page && page.isConnected) { loadAt = 0; load().then(loadFeed); } });
        sync(); W.setTimeout(() => load(), 4000);
    }
    if (D.body) start(); else D.addEventListener('DOMContentLoaded', start);
    W.LowiFollow = { open: openFollowing, recipe: openRecipe, recipeData, follow: (uid, name) => setFollow(String(uid || ''), name || '', true), unfollow: uid => setFollow(String(uid || ''), '', false), isFollowing: uid => { read(); return C.isFollowing(st, String(uid || '')); }, list: () => { read(); return Object.keys(st.ids); }, state: () => ({ server, mine: mine ? Object.assign({}, mine) : null, n: C.count(st) }), refresh: () => { loadAt = 0; return load(true); } };
})(window);
