/* friends-aquarium.js, 20 Dec 2026: the companions of the people you are connected to swim in your aquarium at Home
   (rules: friends-aquarium-core.js; server: supabase/tx/friends_aquarium_20261220.sql; DECISIONS.md "their companions in your water").
   The owner, 17 Dec 2026: "an actual aquarium where I could also see my friend's companion in my world ... How they're feeling, if
   they're getting neglected ... my friends, they would be a bit more further away from me. My family would be further away from me,
   but now and then would like swim to the screen with me. But if I had a ... partner, then they would be right next to me."

   AGENTS.md says "never render a second companion". This is the documented exception: OTHER people's companions visiting, as small
   flat pictures (companion-portrait.js, one drawing per look, no live 3D body). There is still exactly one companion of your own.

   What it draws, without touching the files of Home, the chat or Settings (it watches for their cards, like follow-meals.js):
   - at Home, in the water: up to 6 small pictures. The partner trails beside your companion, family keeps to the sides further back
     and now and then swims up to the glass, friends are far away and small. A week without the app and theirs is dim, drooping and
     slow; two weeks and it lies grey on the floor. No names and no numbers on Home: a tap on one shows a small bubble for a few
     seconds (whose it is, one warm line, "Say hello" opens their card). Not at night, not during the ride, the tour, the menu, a
     sheet, the keyboard or the rite. Reduced motion: they rest in place.
   - on a person's card, under Follow: "Who is {n} to you?" Partner / Family / Friend (once you follow them, or they are family).
   - on your own card and on the Settings page (under Privacy): one switch, "My companion visits others", with what is shared.
   Nothing is shown until the server part answers; the switch is kept on the phone and sent as soon as it does. No XP for any of it.

   Later the same day (the owner: "This looks shit? I wanted other companions to be swimming in the cave just like the main companion.
   Like an aquarium full of fishes ... not main characters, so further away in the cave. But only the ones that are family or
   friends who've been added to the tree"):
   - who: only the people in your tree (life-tree.js, "Add to my tree"), as what the tree says (family, partner, friend) unless you
     picked a closeness on their page. Following alone brings nobody;
   - with her living water up (html.aq-on) they are real bodies in the cave behind her: friends-aquarium-3d.js builds them with her
     own body builder and her own swimming. This file then draws nothing; it only keeps one unseen button per visitor for screen
     readers. The flat pictures remain only where Home itself is a still picture (html.bw3-off: reduced motion, no 3D);
   - nothing about a visitor ever appears by itself. A deliberate tap on one shows one quiet line in her speech bubble's look:
     whose it is and "Say hello" (opens their page), gone after 5 s. No words about how it feels. */
(function (W) {
    'use strict';
    const D = W.document, C = W.LowiFriendsAquariumCore;
    if (!D || !C || W.LowiFriendsAquarium) return;
    const H = D.documentElement;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || ''; } catch (e) { } return C.li(l || H.lang || 'en'); };
    const tr = (k, v) => C.t(k, lang(), v);
    const RM = () => { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    const X = () => W.LOWI_CLOUD_X || null;
    const me = () => { try { const x = X(); return String((x && x.state && x.state().uid) || '').toLowerCase(); } catch (e) { return ''; } };
    const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function rpc(name, args) { const x = X(); if (!x || !x.client || !me()) throw new Error('auth'); const sb = await within(x.client(), 8000); const r = await within(sb.rpc(name, args || {}), 10000); if (r.error) throw r.error; return r.data; }
    const toast = m => { try { if (W.LowiR2 && W.LowiR2.toast) W.LowiR2.toast(m); } catch (e) { } };
    const Cm = () => W.LowiCommunity || null;
    function hidden(uid) {
        if (!uid) return true;
        try { if (Cm() && Cm().blocked && Cm().blocked(uid)) return true; } catch (e) { }
        try { const A = W.LowiHiddenAccounts; if (A && ((A.isRemoved && A.isRemoved(uid)) || (A.isHidden && A.isHidden(uid)))) return true; } catch (e) { }
        try { const B = W.LowiChatHumans; if (B && B.isBotAuthor && B.isBotAuthor(uid)) return true; } catch (e) { }
        return false;
    }
    const needT = () => { try { return (W.LowiHerNeedsCore && W.LowiHerNeedsCore.T) || null; } catch (e) { return null; } };
    const following = () => { try { return (W.LowiFollow && W.LowiFollow.list && W.LowiFollow.list()) || []; } catch (e) { return []; } };
    /* the 3D bodies (friends-aquarium-3d.js); the tree: its screen's own list once it was opened, else one light read, else what the
       tree kept on this phone */
    const A3 = () => W.LowiFriendsAquarium3D || null;
    let treeGot = null, treeAt = 0;
    function treeRows() {
        try { const L = W.LowiLifeTree; if (L && L.loaded && L.loaded() && L._st && Array.isArray(L._st.tree)) return L._st.tree; } catch (e) { }
        if (treeGot) return treeGot;
        try { const j = JSON.parse(localStorage.getItem(C.TREE_KEY + me()) || 'null'); if (j && Array.isArray(j.tree)) return j.tree; } catch (e) { }
        return [];
    }
    const tree = () => C.treeMap(treeRows());
    const isFollowing = uid => { try { return !!(W.LowiFollow && W.LowiFollow.isFollowing && W.LowiFollow.isFollowing(uid)); } catch (e) { return false; } };

    /* ---------- the phone's copy ---------- */
    let st = C.fresh();
    function read() { try { st = C.parse(localStorage.getItem(C.KEY)); } catch (e) { st = C.fresh(); } return st; }
    function write() { try { localStorage.setItem(C.KEY, JSON.stringify(st)); } catch (e) { } }
    read();

    /* ---------- the server ---------- */
    let server = 'unknown', scope = '', rows = [], known = {}, loadAt = 0, loading = null, askedKey = '';
    function load(force) {
        const id = me();
        if (id !== scope) { scope = id; rows = []; known = {}; server = 'unknown'; loadAt = 0; askedKey = ''; treeGot = null; treeAt = 0; paintSoon(); }
        if (!id) return Promise.resolve(false);
        if (loading) return loading;
        let ids = C.askIds(read(), following(), id, tree()), key = ids.join(',');
        if (!force && loadAt && key === askedKey && Date.now() - loadAt < (server === 'yes' ? 600000 : 900000)) return Promise.resolve(server === 'yes');
        loading = (async () => {
            try {
                /* the tree as the server has it (one small read, at most every 10 minutes): a person added on another phone visits too */
                if (!treeAt || Date.now() - treeAt > 600000) { try { const L = W.LowiLifeTree, t = L && L._api && L._api.tree ? await within(L._api.tree(), 8000) : null; if (Array.isArray(t) && id === me()) { treeGot = t; treeAt = Date.now(); ids = C.askIds(read(), following(), id, tree()); key = ids.join(','); } } catch (e) { } }
                if (!ids.length) { if (id !== me()) return false; server = 'yes'; rows = []; known = {}; return true; }   /* nobody in your tree: nobody to ask about */
                if (st.pend) { try { const d = await rpc('aquarium_visit_set', { p_on: st.visit }); if (d && typeof d === 'object') { st.pend = false; write(); } } catch (e) { } }
                else { try { const d = await rpc('aquarium_me'); if (d && typeof d === 'object' && id === me()) { const v = d.visit !== false; if (v !== st.visit) { st.visit = v; write(); syncCards(); } } } catch (e) { } }
                const data = await rpc('aquarium_visitors', { p_ids: ids });
                if (id !== me()) return false;
                if (!Array.isArray(data)) { server = 'no'; return false; }
                server = 'yes'; rows = data.map(C.visitor).filter(Boolean); known = {}; rows.forEach(v => { known[v.id] = v; });
                return true;
            } catch (e) { if (server !== 'yes') server = 'no'; return false; }
            finally { loadAt = Date.now(); askedKey = key; loading = null; paintSoon(); syncCards(); }
        })();
        return loading;
    }
    async function setVisit(on) {
        read(); st.visit = !!on; st.pend = true; write(); syncCards();
        try { const d = await rpc('aquarium_visit_set', { p_on: !!on }); if (!d || typeof d !== 'object') throw new Error('old'); st.pend = false; st.visit = d.visit !== false; write(); }
        catch (e) { if (server === 'yes') toast(tr('notSaved')); /* an older server: it waits on the phone and is sent the next time the server answers */ }
        syncCards(); return st.visit;
    }
    function setRel(uid, kind) { st = C.setRel(read(), uid, kind); write(); paintSoon(); syncCards(); if (!known[String(uid).toLowerCase()]) { loadAt = 0; load(); } }

    /* ---------- the water ---------- */
    const CSS = '#aqFriends{position:fixed;inset:0;z-index:3;pointer-events:none;overflow:hidden;contain:layout style}' +
        '#aqFriends[hidden]{display:none}' +
        '.aqf{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;color:inherit;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;will-change:transform,opacity;display:grid;place-items:center;min-width:44px;min-height:44px;transform:translate3d(-200px,-200px,0)}' +
        '.aqf svg{display:block;pointer-events:none;overflow:visible;transform-origin:50% 40%}' +
        '.aqf:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:14px}' +
        '.aqf-quiet svg{filter:brightness(.86) saturate(.8)}' +
        '.aqf-neglected svg{filter:brightness(.62) saturate(.42)}' +
        '.aqf-dying svg{filter:grayscale(1) brightness(.5)}' +
        /* 3D: the bodies are drawn in the world; these are only for screen readers and keys */
        '#aqFriends.aqf-3d .aqf{width:1px;height:1px;min-width:0;min-height:0;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none;transform:none}' +
        /* the one quiet line after a tap, in her speech bubble's look (jelly-talk.js #jtBubble): whose it is, and one action */
        '#aqfBubble{position:fixed;z-index:5;left:0;top:0;max-width:min(268px,calc(100vw - 24px));box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:7px 8px 7px 18px;border-radius:40px 46px 41px 47px/44px 40px 47px 41px;color:#fff;background:linear-gradient(160deg,rgba(255,255,255,.22),rgba(255,255,255,.04) 42%,rgba(120,200,255,.1)),rgba(24,74,130,.36);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);border:1px solid rgba(214,244,255,.7);box-shadow:0 8px 26px rgba(0,20,50,.35),inset 0 1px 0 rgba(255,255,255,.35);font:600 15px/1.25 -apple-system,system-ui,sans-serif;text-shadow:0 1px 5px rgba(0,22,56,.8);opacity:0;transform:translateY(6px) scale(.96);transition:opacity .2s ease,transform .2s ease;pointer-events:auto}' +
        '#aqfBubble.on{opacity:1;transform:none}#aqfBubble[hidden]{display:none}' +
        '#aqfBubble b{flex:1 1 auto;min-width:0;font-weight:600;overflow-wrap:anywhere}' +
        '#aqfBubble .aqf-go{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 15px;border-radius:999px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.2);color:#fff;font:700 14.5px/1 inherit;font-family:inherit;text-shadow:inherit;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
        '.aqf-rel{margin:12px 0 4px}.aqf-rel[hidden]{display:none}' +
        '.aqf-q{margin:0 0 8px;font-size:15px;font-weight:700;line-height:1.3}' +
        '.aqf-q.aqf-quietq{font-size:13.5px;font-weight:600;opacity:.72}.pp-morecard .aqf-rel{margin:18px 0 0}' +
        '.aqf-seg{display:flex;gap:6px}' +
        '.aqf-seg button{flex:1 1 0;min-width:0;min-height:44px;padding:0 6px;border-radius:14px;border:1px solid rgba(128,160,190,.5);background:transparent;color:inherit;font:600 14.5px/1.1 inherit;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
        '.aqf-seg button[aria-pressed=true]{background:rgba(156,218,199,.2);border-color:rgba(156,218,199,.75);font-weight:700}' +
        '.aqf-note{margin:8px 0 0;font-size:13.5px;line-height:1.4;opacity:.78}' +
        '.aqf-sw{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:8px 0}' +
        '.aqf-sw b{display:block;font-size:15.5px;line-height:1.3}.aqf-sw p{margin:3px 0 0;font-size:13.5px;line-height:1.4;opacity:.76}' +
        '.aqf-switch{flex:none;width:52px;height:32px;padding:0;border-radius:999px;border:1px solid rgba(128,160,190,.5);background:rgba(128,160,190,.22);position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
        '.aqf-switch::before{content:"";position:absolute;inset:-7px -4px}' +
        '.aqf-switch i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.4);transition:transform .2s ease}' +
        '.aqf-switch[aria-checked=true]{background:#35b98a;border-color:#35b98a}.aqf-switch[aria-checked=true] i{transform:translateX(20px)}' +
        '.cme-row[data-aqf] .cme-sub{white-space:normal}' +
        '@media (prefers-reduced-motion:reduce){#aqfBubble,.aqf-switch i{transition:none}#aqfBubble{transform:none}}';
    function css() { if (D.getElementById('aqFriendsCss')) return; const s = D.createElement('style'); s.id = 'aqFriendsCss'; s.textContent = CSS; D.head.appendChild(s); }

    const BUSY = '.r2-ov:not(.off), #sheetwrap.on, #lwRide:not([hidden]), .ld-shell, .cf-ov, .evc-ov, #lhEvolution, #r2ob, .cam-sheet.on, #jtForm, #ltTour:not(.lt-held), .cs-overlay';
    /* round 2 (the owner: "Make sure they don't disappear weirdly even when the game starts have them fly to the side to make room for
       the stream"): two kinds of "not now". ASIDE: Home is still the picture but its middle is needed (the stream ride, the menu, a
       question, the tour, her rite, her evolving): the real companions swim to the sides and stay. OFF: Home is not what you look at
       (typing, a page over it, the gate) : they fade softly. Night and other tabs are OFF too (homeState()) */
    const ASIDE = ['lr-on', 'lr-wait', 'aq-holo', 'g1-touring', 'hn-rite', 'jt-asking', 'evc-open', 'herb-evolving'];
    const RIDE = ['lr-on', 'lr-wait'];
    const OFF = ['hn-unborn', 'rd-typing', 'rd-recing', 'rd-wardon', 'rd-com', 'rd-studon', 'rd-camon', 'rd-chat', 'rd-hist', 'gate-up', 'gate-boot'];
    const tourOn = () => { try { return !!(W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()); } catch (e) { return false; } };
    const night = () => { const h = new Date().getHours(); try { const J = W.LowiJellyHome; if (J && J.isNight) return !!J.isNight(h); } catch (e) { } return h >= 22 || h < 6; };
    /* Home plainly in view, her aquarium live (or its still picture), daytime, nothing on top */
    /* 'up' | 'aside' (the middle is needed: the real ones wait at the sides) | '' (not shown) */
    function homeState() {
        const c = H.classList, th = D.getElementById('tab-home');
        if (D.hidden || !th || !th.classList.contains('active') || !me()) return '';
        if (!(c.contains('aq-on') || c.contains('bw3-off'))) return '';
        for (const k of OFF) if (c.contains(k)) return '';
        if (night()) return '';
        for (const k of RIDE) if (c.contains(k)) return 'aside';   /* the ride is its own picture: whatever else is up, they are at its sides */
        try { if (D.querySelector(BUSY)) return ''; } catch (e) { }
        for (const k of ASIDE) if (c.contains(k)) return 'aside';
        return tourOn() ? 'aside' : 'up';
    }
    const homeUp = () => homeState() === 'up';
    let layer = null, sprites = [], shownKey = '', raf = 0, t0 = 0, last = 0, bubble = null, bubbleT = 0, bubbleFor = '', three = false, shownList = [];
    function ensureLayer() {
        if (layer && layer.isConnected) return layer;
        if (!D.body) return null;
        css();
        layer = D.createElement('div'); layer.id = 'aqFriends'; layer.hidden = true; layer.setAttribute('data-rda', 'skip'); layer.setAttribute('data-noi18n', ''); layer.setAttribute('data-sfx', 'none');
        layer.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('.aqf'); if (!b) return; e.preventDefault(); e.stopPropagation(); openBubble(b.getAttribute('data-uid')); });
        D.body.appendChild(layer);
        return layer;
    }
    function picture(v, h) {
        let g = null; try { g = W.LowiCompanionCore && W.LowiCompanionCore.decode ? W.LowiCompanionCore.decode(v.look) : null; } catch (e) { g = null; }
        const P = W.LowiPortrait; if (!g || !P || !P.svg) return '';
        const w = Math.round(h * 0.8);
        try { return P.svg(g, 'aqf' + v.id.slice(0, 8), { level: v.lv }).replace('<svg ', '<svg width="' + w + '" height="' + h + '" '); } catch (e) { return ''; }
    }
    /* who is in the water now; the sprites are rebuilt only when that changed */
    function build() {
        const L = ensureLayer(); if (!L) return;
        /* her living water: real bodies (friends-aquarium-3d.js), nothing flat. Home as a still picture: the small pictures */
        three = H.classList.contains('aq-on');
        /* the pictures are drawn by modules that may load a moment later: wait for them instead of remembering an empty water */
        if (!(W.LowiPortrait && W.LowiPortrait.svg && W.LowiCompanionCore && W.LowiCompanionCore.decode)) return;
        const day = Math.floor(Date.now() / 864e5), th = needT(), vh = W.innerHeight || 844, list = server === 'yes' ? C.pick(rows, read(), day, hidden, three ? C.max3d(W.innerWidth, vh, H.classList.contains('battery-saver') || H.classList.contains('lowi-saver')) : C.maxFor(W.innerWidth, vh), tree()) : [];
        const key = (three ? '3|' : '2|') + lang() + '|' + vh + '|' + list.map(v => v.id + ':' + v.rel + ':' + v.lv + ':' + C.feel(v.days, th).state + ':' + v.look.length).join(',');
        if (key === shownKey) return;
        shownKey = key; closeBubble();
        L.textContent = ''; sprites = []; L.classList.toggle('aqf-3d', three);
        shownList = list.map(v => ({ id: v.id, rel: v.rel, lv: v.lv, look: v.look, days: v.days, feel: C.feel(v.days, th) }));
        const count = { partner: 0, family: 0, friend: 0 }; list.forEach(v => { count[v.rel]++; });
        const idx = { partner: 0, family: 0, friend: 0 };
        /* far ones first, so the near ones are drawn over them */
        list.slice().reverse().forEach(v => {
            const f = C.feel(v.days, th), h = C.sizeOf(v.rel, vh), art = three ? ' ' : picture(v, h); if (!art) return;
            const el = D.createElement('button'); el.type = 'button'; el.className = 'aqf aqf-' + v.rel + ' aqf-' + f.state; el.setAttribute('data-uid', v.id);
            el.setAttribute('aria-label', tr('who', { n: v.name }));
            el.innerHTML = art;
            L.appendChild(el);
            sprites.push({ v, el, f, h, i: 0, n: count[v.rel], x: NaN, y: NaN, side: 0, vs: 0, was: 0 });
        });
        /* their numbers among their kind, in the picked order (the partner, family, friends) */
        list.forEach(v => { const s = sprites.find(q => q.v.id === v.id); if (s) s.i = idx[v.rel]++; });
    }
    function herBox() {
        try { const J = W.LowiJellyHome, q = J && J.px && J.px(); if (q && isFinite(q.x)) { const hd = q.head || { x: q.x, y: q.y, r: 50 }; return { x: hd.x, y: hd.y, r: Math.max(34, hd.r) }; } } catch (e) { }
        try { const s = D.getElementById('aqStill'); if (s && s.offsetWidth) { const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.36, r: Math.max(34, r.width * 0.3) }; } } catch (e) { }
        try { const s = D.getElementById('spBubble'); if (s && s.offsetWidth) { const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.45, r: Math.max(34, r.width * 0.32) }; } } catch (e) { }
        return null;
    }
    let roomT = 0, roomV = { top: 96, bar: 110 };
    function room(now) {
        if (now - roomT < 1500) return roomV; roomT = now;
        let top = 96, bar = 110;
        try { const r = D.getElementById('herLevel'); if (r && !r.hidden) top = Math.max(60, r.getBoundingClientRect().bottom + 8); } catch (e) { }
        try { const d = D.querySelector('#rdDock .rd-bar') || D.getElementById('rdDock'); if (d && d.offsetHeight) bar = Math.max(60, (W.innerHeight || 844) - d.getBoundingClientRect().top + 8); } catch (e) { }
        roomV = { top, bar }; return roomV;
    }
    function frame(ts) {
        raf = 0;
        if (!layer || layer.hidden || !sprites.length) return;
        if (three) return;   /* the bodies swim in the world itself */
        const calm = RM(), now = ts || 0; if (!t0) t0 = now;
        const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
        const t = (now - t0) / 1000, vw = W.innerWidth || 390, vh = W.innerHeight || 844, R = room(now);
        let her = null, herAsked = false;
        const herNow = () => { if (!herAsked) { herAsked = true; her = herBox(); } return her; };
        for (const s of sprites) {
            let p;
            if (s.v.rel === 'partner') {
                const h0 = herNow() || { x: vw / 2, y: vh * 0.45, r: 60 };
                p = C.beside({ vw, vh, top: R.top, bar: R.bar, feel: s.f, her: h0, prev: s.side }); s.side = p.side;
                /* it trails her like a pair: it keeps its place beside her head and follows a moment behind (slower when weak); when she
                   leaves it no room it swims round under her head to her other side, never across her face; at once with reduced motion */
                const first = !isFinite(s.x), k = calm || first ? 1 : 1 - Math.exp(-dt * (5 - 3.4 * s.f.slow));
                s.th = C.swing(calm || first ? p.th : s.th, p.th, calm || first ? 1 : 1 - Math.exp(-dt * 2.2));
                const q = C.around(h0, s.th, p.need, Math.max(30, h0.r), s.f, { vw, w: p.w, top: p.top, floor: p.floor });
                s.x = first ? q.x : s.x + (q.x - s.x) * k; s.y = first ? q.y : s.y + (q.y - s.y) * k;
                if (!s.f.still) { const a = C.apart({ x: s.x, y: s.y }, h0, Math.max(30, h0.r) + p.w * 0.45); s.x = a.x; s.y = Math.min(p.floor, a.y); }
                if (!calm && !s.f.still) s.y += Math.sin(t * 1.1) * 0.25;
            } else {
                if (s.v.rel === 'family') { const near = C.nearAt(t, s.i); if (near > 0 && !(s.was > 0)) { const h = herNow(); s.vs = h ? (h.x > vw / 2 ? -1 : 1) : 0; } s.was = near; }
                p = C.spot({ rel: s.v.rel, i: s.i, n: s.n, t, vw, vh, top: R.top, bar: R.bar, feel: s.f, calm, side: s.vs });
                s.x = p.x; s.y = p.y;
                /* it drifts across your companion's head: it goes behind her (faint) and lets a touch through to her */
                const hb = herNow(), bk = hb ? C.behind(p, Math.max(22, p.h / 2), hb) : 1; p.op *= bk;
                const back = bk < 0.6; if (s.back !== back) { s.back = back; s.el.style.pointerEvents = back ? 'none' : ''; }
            }
            const k = p.h / s.h, bw = Math.max(44, s.h * 0.8), bh = Math.max(44, s.h);
            s.el.style.transform = 'translate3d(' + (s.x - bw / 2).toFixed(1) + 'px,' + (s.y - bh / 2).toFixed(1) + 'px,0) scale(' + k.toFixed(3) + ') rotate(' + p.rot + 'deg)';
            const op = p.op.toFixed(2); if (s.op !== op) { s.op = op; s.el.style.opacity = op; }
        }
        if (!calm) raf = W.requestAnimationFrame(frame);
    }
    function paint() {
        paintT = 0;
        const L = ensureLayer(); if (!L) return;
        const hs = homeState(), up = hs === 'up' && server === 'yes' && rows.length > 0;
        if (up) build();
        const show = up && sprites.length > 0;
        /* who swims in the cave now. While the middle of Home is needed (the ride, the menu) the same ones stay, at the sides; where
           Home is not plainly shown they fade softly */
        const aside = hs === 'aside' && server === 'yes' && three && shownList.length > 0;
        if (aside) closeBubble();
        try { const a3 = A3(); if (a3) a3.set((show || aside) && three && a3.live() ? shownList : [], openBubble, { aside }); } catch (e) { }
        if (L.hidden === show) { L.hidden = !show; if (!show) closeBubble(); else { last = 0; } }
        if (show && (!raf || RM())) { if (raf) W.cancelAnimationFrame(raf); raf = W.requestAnimationFrame(frame); }
    }
    let paintT = 0;
    function paintSoon() { if (!paintT) paintT = W.setTimeout(paint, 60); }

    /* ---------- the small bubble after a tap ---------- */
    function closeBubble() { if (bubbleT) { W.clearTimeout(bubbleT); bubbleT = 0; } bubbleFor = ''; if (bubble) { bubble.classList.remove('on'); bubble.hidden = true; } }
    /* placed once, where the companion was when you touched it: a bubble with a button in it never moves under your finger */
    function placeBubble() {
        const s = sprites.find(q => q.v.id === bubbleFor); if (!s || !bubble) return;
        if (three) { let q = null; try { q = A3() && A3().at(s.v.id); } catch (e) { q = null; } if (!q) return; s.x = q.x; s.y = q.y; s.h = Math.max(44, q.hh * 2); }
        const vw = W.innerWidth || 390, vh = W.innerHeight || 844, bw = bubble.offsetWidth, bh = bubble.offsetHeight, R = roomV;
        const half = Math.max(22, s.h / 2), topMin = 10 + safeTop(), botMax = Math.max(topMin, vh - R.bar - bh);
        const cx = v => Math.max(12, Math.min(vw - bw - 12, v)), cy = v => Math.max(topMin, Math.min(botMax, v));
        /* above it, below it, beside it: the first place that leaves your own companion's head and her level ring free */
        const keep = []; const her = herBox(); if (her) keep.push([her.x - her.r, her.y - her.r, her.x + her.r, her.y + her.r]);
        try { const q = W.LowiJellyHome && W.LowiJellyHome.px && W.LowiJellyHome.px(); if (q && q.h > 0) keep.push([q.x - q.h * 0.3, q.y - q.h / 2, q.x + q.h * 0.3, q.y + q.h / 2]); } catch (e) { }   /* all of her, head to tentacles */
        try { const r = D.getElementById('herLevel'); if (r && !r.hidden) { const q = r.getBoundingClientRect(); keep.push([q.left, q.top, q.right, q.bottom]); } } catch (e) { }
        const cands = [[cx(s.x - bw / 2), cy(s.y - half - bh - 10)], [cx(s.x - bw / 2), cy(s.y + half + 10)], [cx(s.x + half + 10), cy(s.y - bh / 2)], [cx(s.x - half - 10 - bw), cy(s.y - bh / 2)], [cx(s.x - bw / 2), topMin], [cx(s.x - bw / 2), botMax]];
        const C2 = W.LowiFriendsAquariumCore; let best = cands[0], bestA = Infinity;
        /* in the 3D water also every height in between: of the places that cover nothing of her, the one nearest to the one you touched */
        if (three) for (let y = topMin; y <= botMax; y += 20) cands.push([cx(s.x - bw / 2), y]);
        for (const c of cands) { const a = C2.covered([c[0], c[1], c[0] + bw, c[1] + bh], keep) + C2.covered([c[0], c[1], c[0] + bw, c[1] + bh], [[s.x - half, s.y - half, s.x + half, s.y + half]]) * 0.5 + (three ? Math.hypot(c[0] + bw / 2 - s.x, c[1] + bh / 2 - s.y) * 0.5 : 0); if (a < bestA - 1) { bestA = a; best = c; } }
        bubble.style.left = Math.round(best[0]) + 'px'; bubble.style.top = Math.round(best[1]) + 'px';
    }
    let stV = -1;
    function safeTop() { if (stV < 0) { try { const pr = D.createElement('div'); pr.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:0;visibility:hidden;pointer-events:none'; D.body.appendChild(pr); stV = pr.offsetHeight || 0; pr.remove(); } catch (e) { stV = 0; } } return stV; }
    function openBubble(uid) {
        const s = sprites.find(q => q.v.id === uid); if (!s) return;
        if (bubbleFor === uid) { closeBubble(); return; }
        if (!bubble) {
            bubble = D.createElement('div'); bubble.id = 'aqfBubble'; bubble.hidden = true; bubble.setAttribute('role', 'status'); bubble.setAttribute('data-noi18n', ''); bubble.setAttribute('data-rda', 'skip');
            bubble.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-aqf="hello"]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const id = b.getAttribute('data-uid'), n = b.getAttribute('data-name') || ''; closeBubble(); try { if (Cm() && Cm().openProfile) Cm().openProfile(id, n); } catch (x) { } });
            D.body.appendChild(bubble);
        }
        const v = s.v;
        bubble.innerHTML = '<b>' + esc(tr('who', { n: v.name })) + '</b>' +
            (Cm() && Cm().openProfile ? '<button type="button" class="aqf-go" data-aqf="hello" data-uid="' + esc(v.id) + '" data-name="' + esc(v.name) + '" aria-label="' + esc(tr('helloA', { n: v.name })) + '">' + esc(tr('hello')) + '</button>' : '');
        bubbleFor = uid; bubbleAt = Date.now(); bubble.hidden = false; placeBubble();
        W.requestAnimationFrame(() => { if (bubble && bubbleFor === uid) bubble.classList.add('on'); });
        if (bubbleT) W.clearTimeout(bubbleT);
        bubbleT = W.setTimeout(closeBubble, 5000);
        try { navigator.vibrate && navigator.vibrate(6); } catch (e) { }
    }
    /* a touch anywhere else puts the bubble away (and still does what it always does: a crumb for her, a pet) */
    let bubbleAt = 0;
    D.addEventListener('pointerup', e => { if (!bubbleFor || Date.now() - bubbleAt < 300) return;   /* not the very touch that opened it (a body in the water has no element of its own) */
        const t = e.target; if (t && t.closest && (t.closest('#aqfBubble') || t.closest('.aqf'))) return; closeBubble(); }, true);
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && bubbleFor) closeBubble(); });

    /* "Show my companion's form" off (companion.js: no look is published then): it visits nobody, and the switch says so */
    function lookShared() { try { const o = JSON.parse(localStorage.getItem('lowispike.companionprefs.v1') || 'null'); return !(o && o.share === false); } catch (e) { return true; } }
    const visitSub = on => tr(!on ? 'visitOff' : lookShared() ? 'visitOn' : 'visitHidden');
    /* ---------- the cards: closeness under Follow, the switch on your own card and in Settings ---------- */
    function swHTML() {
        const on = read().visit;
        return '<div class="aqf-sw"><div><b id="aqfSwT">' + esc(tr('visit')) + '</b><p>' + esc(visitSub(on)) + '</p></div><button type="button" role="switch" class="aqf-switch" data-aqf="visit" aria-checked="' + on + '" aria-labelledby="aqfSwT"><i aria-hidden="true"></i></button></div>';
    }
    /* 20 Dec 2026 (Emmanuel, on the person page: "the question don't fit here remove"): on the person page's More page (profile-page.js
       .pp-morecard) the choice is one quiet row, "Their place in your aquarium" and the three choices, no question and no explanation.
       The older person card (bots and blocked people never get it) keeps its question. */
    function relHTML(uid, n, quiet) {
        const v = known[uid]; let tk = ''; try { tk = tree()[String(uid).toLowerCase()] || ''; } catch (e) { }
        /* 20 Dec 2026: what the tree says shows as pressed until the person picks something else */
        const st0 = read(), cur = (st0 && st0.rel && st0.rel[uid]) || (typeof tk === 'string' ? tk : (tk && (tk.rel || tk.kind)) || '') || C.relOf(st0, uid, v && v.kin);
        if (quiet) return '<p class="aqf-q aqf-quietq" id="aqfQ' + uid.slice(0, 8) + '">' + esc(tr('relRow')) + '</p><div class="aqf-seg" role="group" aria-labelledby="aqfQ' + uid.slice(0, 8) + '">' +
            C.KINDS.map(k => '<button type="button" data-aqf="rel" data-k="' + k + '" data-uid="' + esc(uid) + '" aria-pressed="' + (k === cur) + '">' + esc(tr(k)) + '</button>').join('') + '</div>';
        const note = server === 'yes' && !v ? tr('relAway', { n }) : tr('relNote');
        return '<p class="aqf-q" id="aqfQ' + uid.slice(0, 8) + '">' + esc(tr('relQ', { n })) + '</p><div class="aqf-seg" role="group" aria-labelledby="aqfQ' + uid.slice(0, 8) + '">' +
            C.KINDS.map(k => '<button type="button" data-aqf="rel" data-k="' + k + '" data-uid="' + esc(uid) + '" aria-pressed="' + (k === cur) + '">' + esc(tr(k)) + '</button>').join('') + '</div><p class="aqf-note">' + esc(note) + '</p>';
    }
    function decorateCard(card) {
        const uid = String(card.getAttribute('data-person') || '').toLowerCase(), acts = card.querySelector('.cp-acts'); if (!C.isUid(uid) || !acts || !me()) return;
        const h2 = card.querySelector('h2'), n = ((h2 && h2.firstChild && h2.firstChild.textContent) || '').trim();
        let box = card.querySelector(':scope > .aqf-rel');
        const mine = uid === me();
        const html = mine ? swHTML() : (!hidden(uid) && (isFollowing(uid) || known[uid]) ? relHTML(uid, n, card.classList.contains('pp-morecard')) : '');
        if (!box) { if (!html) return; css(); box = D.createElement('div'); box.className = 'aqf-rel'; box.setAttribute('data-noi18n', ''); const after = card.querySelector(':scope > .fm-prof') || acts; after.insertAdjacentElement('afterend', box); if (!mine) load(); }
        if (box.__h !== html) { box.__h = html; box.innerHTML = html; box.hidden = !html; }
    }
    function decorateSettings(row) {
        const list = row.parentNode; if (!list || !me()) return;
        const on = read().visit, key = lang() + '|' + on + '|' + lookShared();
        let b = list.querySelector('[data-aqf="visit"]');
        if (b && b.getAttribute('data-k') === key) return;
        css();
        if (!b) { b = D.createElement('button'); b.type = 'button'; b.className = 'cme-row cme-swrow'; b.setAttribute('role', 'switch'); b.setAttribute('data-aqf', 'visit'); b.setAttribute('data-noi18n', ''); row.insertAdjacentElement('afterend', b); }
        b.setAttribute('data-k', key); b.setAttribute('aria-checked', String(on)); b.setAttribute('aria-label', tr('visit')); b.setAttribute('aria-describedby', 'aqfVisitSt');
        b.innerHTML = '<svg class="cme-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 11a7 7 0 0 1 14 0c0 1.200-.900 2-2 2H7c-1.100 0-2-.800-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.500 13.500c0 2-.800 3.200-1.500 5M12 13.500V19M15.500 13.500c0 2 .800 3.200 1.500 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
            '<span class="cme-tx"><b>' + esc(tr('visit')) + '</b><small class="cme-sub" id="aqfVisitSt">' + esc(visitSub(on)) + '</small></span><span class="cme-sw" aria-hidden="true"><i></i></span>';
    }
    let syncT = 0, followN = -1;
    function syncCards() { if (!syncT) syncT = W.setTimeout(pass, 140); }
    function pass() {
        syncT = 0;
        try {
            D.querySelectorAll('.cp-card[data-person]').forEach(decorateCard);
            D.querySelectorAll('.cme-list > [data-cme="presence"]').forEach(decorateSettings);
        } catch (e) { }
        /* a new follow (or one ended): ask again, so their companion comes (or leaves) */
        const n = following().length; if (followN >= 0 && n !== followN) { loadAt = 0; load(); } followN = n;
        paintSoon();
    }
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-aqf="rel"],[data-aqf="visit"]'); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        if (b.getAttribute('data-aqf') === 'rel') { const cur = b.getAttribute('aria-pressed') === 'true'; if (!cur) setRel(b.getAttribute('data-uid'), b.getAttribute('data-k')); try { navigator.vibrate && navigator.vibrate(6); } catch (x) { } return; }
        if (b.__busy) return; b.__busy = true;
        setVisit(b.getAttribute('aria-checked') !== 'true').then(() => { b.__busy = false; }, () => { b.__busy = false; });
    }, true);

    function start() {
        if (start.done) return; start.done = true;
        try { new W.MutationObserver(syncCards).observe(D.body, { childList: true, subtree: true }); } catch (e) { }
        try { new W.MutationObserver(paintSoon).observe(H, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
        try { const th = D.getElementById('tab-home'); if (th) new W.MutationObserver(paintSoon).observe(th, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }   /* leaving Home: they leave at once */
        D.addEventListener('visibilitychange', () => { if (!D.hidden) { load(); paintSoon(); } else paintSoon(); });
        W.addEventListener('resize', () => { roomT = 0; shownKey = ''; paintSoon(); });
        W.setInterval(() => { if (!D.hidden) { paintSoon(); if (homeUp()) load(); } }, 5000);
        W.addEventListener('lowi:aquarium-room', paintSoon);
        W.setTimeout(() => load(), 5000);
        syncCards();
    }
    if (D.body) start(); else D.addEventListener('DOMContentLoaded', start);
    W.LowiFriendsAquarium = {
        refresh: () => { loadAt = 0; return load(true); },
        setRel: (uid, kind) => setRel(String(uid || ''), kind || ''), relOf: uid => C.relOf(read(), String(uid || ''), known[String(uid || '').toLowerCase()] && known[String(uid || '').toLowerCase()].kin),
        visit: () => read().visit, setVisit,
        state: () => ({ server, three, tree: Object.keys(tree()).length, shown: !!(layer && !layer.hidden), n: sprites.length, up: homeUp(), who: sprites.map(s => ({ id: s.v.id, rel: s.v.rel, feel: s.f.state, x: Math.round(s.x), y: Math.round(s.y), h: s.h })), bubble: bubbleFor })
    };
})(window);
