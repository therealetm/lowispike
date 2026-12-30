/* chat-card-companion.js, 19 Dec 2026 (the owner, 17 Dec: "there's enough space below her name and birthday, right? Let's give
   that space to their companion, which means everyone's companion lives within that space, which they can freely fly around
   there, roam around there ... almost like the birthday thing that you did ... just freely being able to have fun and roam around").
   In the Community chat every card that is not a picture (text and voice: name, details line, message) gives its free space to
   the SENDER's companion: that person's own jellyfish, the same drawing the chat already uses for a person (their shared look,
   else their star sign from the shared birthday and their level, else a calm pearl), your own on your own cards.
   She drifts, pulses, turns, now and then swims toward the message and away again.
   The rules this file keeps:
   - she never covers the name, the details line, the reply quote, the message, the play bar or the heart, and never leaves the
     card: the free space is MEASURED (rooms(): the largest empty rectangles between those things) and she only ever moves on
     straight legs inside one empty rectangle;
   - the card keeps its height. Only a card with no room at all gets one small strip at its bottom edge (STRIP px);
   - cheap: one shared frame loop for the whole chat, only cards in view move (IntersectionObserver), nothing runs while the
     tab is hidden or the chat is not showing, a card is measured once (and again only when it changes size or content), the
     loop writes one transform per visible card and reads no layout; one small picture per card, no canvas, no 3D;
   - stable: the same person has the same companion on every card (the picture comes from the person, never from the card), and
     a card that is drawn again finds her where she was;
   - Reduce Motion: she rests in the corner of her space, still;
   - decoration: no words, hidden from screen readers, no taps (she lets every tap through).
   community-chat.js is not touched: this file watches the chat's list for new and changed cards.
   The pure rules (rooms, step, rest, looks) are tested in tests/card-companion-20261219.test.cjs.
   20 Dec 2026 (the owner: "only have them swim around everyone's last message, because it looks weird or doesn't make sense when
   there are multiple. For example, someone texted twice and now they have two. Only on their last message. Ideally, even the
   picture."): in the list on screen each person's companion lives only on their NEWEST card (lastOf()); when they send another she
   leaves the old card (a 160 ms fade) and appears on the new one. Photo cards take part too (tests/meal-label-20261220.test.cjs).
   30 Dec 2026 (the owner, with two photos where she hung at the top of the picture: "it's floating somewhere up there. Make it so it's
   floating to the right side of their name. So it's like around their name ... And you can make them a bit bigger"): on a photo her
   room is the space to the right of the person's name, at the bottom of the picture, and she is up to BIG[0] px tall there: beside():
   never over the name, the dish line, the score, the heart or the caption, and never up on the food in the middle.
   Tested in tests/meal-label-20261220.test.cjs. */
(function (root) {
    'use strict';
    const D = root && root.document;
    const SIZES = [34, 28, 22];   /* her height in px, the first that fits; she is 4:5 like every portrait */
    const BIG = [58, 50, 42, 34, 28];   /* on a photo: beside the name she is bigger */
    const REACH = 150;            /* and stays this near to it (px to the right of the name) */
    const STRIP = 26;             /* the strip a card with no room at all gets */
    const PAD = 5;                /* air round the things she must not touch */
    const EDGE = 5;               /* and to the card's own edge */
    const hash = s => { let h = 7; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
    /* a small seeded dice (so two people never swim in step, and a test can replay a swim) */
    function dice(seed) { let r = (seed >>> 0) || 1; return () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }; }
    /* the space her whole body needs at height h: a little more than her picture, for the turn and the pulse */
    const need = h => ({ w: Math.ceil(h * 1.0) + 2, h: Math.ceil(h * 1.12) + 3 });

    /* rooms(W, H, obs, minW, minH): the empty rectangles of a W x H card between the things in obs ([{x, y, w, h}], already
       padded), each at least minW x minH and none inside another; biggest first. */
    function rooms(W, H, obs, minW, minH) {
        const O = [];
        for (const o of obs || []) {
            const x1 = Math.max(0, o.x), y1 = Math.max(0, o.y), x2 = Math.min(W, o.x + o.w), y2 = Math.min(H, o.y + o.h);
            if (x2 > x1 && y2 > y1) O.push({ x1, y1, x2, y2 });
        }
        const xs = [...new Set([0, W].concat(O.map(o => o.x1), O.map(o => o.x2)))].sort((a, b) => a - b), out = [];
        for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
            const x1 = xs[i], x2 = xs[j]; if (x2 - x1 < minW) continue;
            const cut = O.filter(o => o.x1 < x2 && o.x2 > x1).sort((a, b) => a.y1 - b.y1);
            let y = 0;
            const gap = (y1, y2) => {
                if (y2 - y1 < minH) return;
                /* as wide as it can be: something touches it on the left and on the right (or the card's edge does) */
                const l = x1 <= 0 || O.some(o => o.x2 === x1 && o.y1 < y2 && o.y2 > y1), r = x2 >= W || O.some(o => o.x1 === x2 && o.y1 < y2 && o.y2 > y1);
                if (l && r) out.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
            };
            for (const o of cut) { if (o.y1 > y) gap(y, o.y1); if (o.y2 > y) y = o.y2; }
            if (y < H) gap(y, H);
        }
        out.sort((a, b) => b.w * b.h - a.w * a.h || a.y - b.y || a.x - b.x);
        return out;
    }
    const overlap = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y; return w > 0 && h > 0 ? { x, y, w, h } : null; };
    /* plan(W, H, obs): how big she is on this card and where she may be. -> {size, rooms: [{x, y, w, h}] (where her CENTRE may
       be), links} or null when the card has no room for her at all. At most three rooms, each reachable from the biggest. */
    function plan(W, H, obs, sizes) {
        for (const size of sizes || SIZES) {
            const n = need(size), all = rooms(W, H, obs, n.w, n.h);
            if (!all.length) continue;
            const keep = [all[0]];
            for (const r of all.slice(1)) { if (keep.length >= 3) break; const o = keep.map(k => overlap(k, r)).find(o => o && o.w >= n.w && o.h >= n.h); if (o) keep.push(r); }
            /* from her whole body to her centre */
            const c = keep.map(r => ({ x: r.x + n.w / 2, y: r.y + n.h / 2, w: r.w - n.w, h: r.h - n.h }));
            return { size, rooms: c };
        }
        return null;
    }
    /* beside(W, H, obs, n): her room on a photo card, the space to the right of the name. n = {x: the name's right edge, y: its middle}.
       First at the height of the name (LOW px up from its middle); where the heart takes that corner (a long name on a photo without a
       dish line) a little higher, still beside or just above the end of the name. */
    const LOW = 46, HIGH = 104, UNDER = 40;
    function beside(W, H, obs, n) {
        const all = (up, x1, x2) => (obs || []).concat(edges(W, H), [{ x: -9, y: -9, w: x1 + 9, h: H + 18 }, { x: x2, y: -9, w: W + 18, h: H + 18 }, { x: -9, y: -9, w: W + 18, h: n.y - up + 9 }, { x: -9, y: n.y + UNDER, w: W + 18, h: H + 18 }]);
        const low = plan(W, H, all(LOW, Math.min(n.x + 4, W), n.x + REACH), BIG); if (low && low.size >= 42) return low;
        const high = plan(W, H, all(HIGH, Math.min(n.x + 4, W - 78), Math.max(n.x + REACH, W)), BIG); return high && (!low || high.size > low.size) ? high : low;
    }
    const inside = (r, x, y) => x >= r.x - 0.01 && y >= r.y - 0.01 && x <= r.x + r.w + 0.01 && y <= r.y + r.h + 0.01;
    const clampTo = (r, p) => { p.x = Math.min(r.x + r.w, Math.max(r.x, p.x)); p.y = Math.min(r.y + r.h, Math.max(r.y, p.y)); return p; };
    /* where she rests (Reduce Motion, and before her first swim): the bottom corner of her biggest room, on the far side of the text */
    function rest(pl, n) { const r = pl.rooms[0]; return n ? clampTo(r, { x: n.x, y: n.y }) : { x: r.x + r.w, y: r.y + r.h }; }   /* n: beside a name she rests next to it */
    /* a fresh her on a card: st = {x, y, vx, vy, room, tx, ty, wait, ph, tilt, k} */
    function start(pl, seed) {
        const rnd = dice(seed), r = pl.rooms[0];
        return { x: r.x + rnd() * r.w, y: r.y + rnd() * r.h, vx: 0, vy: 0, room: 0, tx: 0, ty: 0, next: -1, wait: rnd() * 2, ph: rnd() * 6.283, tilt: 0, sp: 11 + rnd() * 7, k: 0, has: false, rnd };
    }
    /* keep her inside after the card changed (new rooms): where she is if that is still free, else the nearest free spot */
    function settle(st, pl) {
        let i = pl.rooms.findIndex(r => inside(r, st.x, st.y));
        if (i < 0) { let best = 0, bd = Infinity; pl.rooms.forEach((r, j) => { const p = clampTo(r, { x: st.x, y: st.y }), d = Math.hypot(p.x - st.x, p.y - st.y); if (d < bd) { bd = d; best = j; } }); i = best; clampTo(pl.rooms[i], st); st.vx = st.vy = 0; }
        st.room = i; st.has = false; st.next = -1; return st;
    }
    /* her next spot. Every third or so she goes to see the message (the spot of her room nearest to it), then away again. */
    function aim(st, pl, text) {
        const rnd = st.rnd, here = pl.rooms[st.room]; st.k++;
        let r = here, ri = st.room;
        if (pl.rooms.length > 1 && rnd() < 0.45) {   /* into a neighbouring room, through the space the two share */
            const j = Math.floor(rnd() * pl.rooms.length), o = j !== st.room && overlapC(here, pl.rooms[j]);
            if (o) { st.tx = o.x + rnd() * o.w; st.ty = o.y + rnd() * o.h; st.next = j; st.has = true; return st; }
        }
        if (text && rnd() < 0.34) { const p = clampTo(r, { x: text.x, y: text.y }); st.tx = p.x; st.ty = p.y; }
        else { st.tx = r.x + rnd() * r.w; st.ty = r.y + rnd() * r.h; }
        st.next = -1; st.room = ri; st.has = true; return st;
    }
    function overlapC(a, b) { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y; return w >= 0 && h >= 0 ? { x, y, w, h } : null; }
    /* step(st, pl, dt, text): one moment of her swim. She pulses like a jellyfish (a push, then a glide), turns her bell the way
       she goes and bobs while she waits. She is only ever moved inside the room she is in, so she cannot touch what is outside. */
    function step(st, pl, dt, text) {
        dt = Math.min(0.05, Math.max(0, dt)); st.ph += dt * 2.6;
        const room = pl.rooms[st.room] || pl.rooms[0];
        if (st.wait > 0) { st.wait -= dt; st.vx *= 1 - Math.min(1, dt * 2); st.vy *= 1 - Math.min(1, dt * 2); }
        else {
            if (!st.has) aim(st, pl, text);
            const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy);
            if (d < 1.5) {
                if (st.next >= 0) { st.room = st.next; st.next = -1; const r = pl.rooms[st.room]; st.tx = r.x + st.rnd() * r.w; st.ty = r.y + st.rnd() * r.h; }
                else { st.has = false; st.wait = 0.6 + st.rnd() * 3.2; }
            } else {
                const push = 0.55 + 0.45 * Math.max(0, Math.sin(st.ph)), sp = Math.min(st.sp * push, d * 1.6 + 2), k = Math.min(1, dt * 1.8);
                st.vx += (dx / d * sp - st.vx) * k; st.vy += (dy / d * sp - st.vy) * k;
            }
        }
        st.x += st.vx * dt; st.y += st.vy * dt; clampTo(room, st);
        const v = Math.hypot(st.vx, st.vy), want = v > 1.2 ? Math.max(-16, Math.min(16, Math.atan2(st.vx, -st.vy - 4) * 57.3 * 0.5 * Math.min(1, v / 8))) : 0;
        st.tilt += (want - st.tilt) * Math.min(1, dt * 2.2);
        return st;
    }
    /* what the loop writes: her place (top left of her picture), her turn and her pulse */
    function pose(st, size, still) {
        const w = size * 0.8, s = still ? 0 : Math.sin(st.ph), bob = still ? 0 : Math.sin(st.ph * 0.5) * 1.2;
        return 'translate3d(' + (st.x - w / 2).toFixed(1) + 'px,' + (st.y - size / 2 + bob).toFixed(1) + 'px,0) rotate(' + (still ? 0 : st.tilt).toFixed(1) + 'deg) scale(' + (1 + s * 0.035).toFixed(3) + ',' + (1 - s * 0.05).toFixed(3) + ')';
    }
    /* whose picture: someone who shares a look or you -> the chat's own drawing; else their star sign (shared birthday) and
       level; else the calm pearl. -> {kind: 'look' | 'sign' | 'plain', sign, level} */
    function lookFor(uid, o) {
        o = o || {};
        if (uid && (uid === o.scope || o.shared)) return { kind: 'look', sign: '', level: 0 };
        const row = (o.people || []).find(p => p && String(p.uid) === String(uid)) || {};
        let sign = ''; try { const pub = o.ps && row.bday ? o.ps.readPublic({ bday: row.bday }) : null; sign = (pub && pub.md && pub.s) || ''; } catch (e) { sign = ''; }
        return { kind: sign ? 'sign' : 'plain', sign: String(sign).toLowerCase(), level: Math.max(1, +row.lv || 1) };
    }

    /* lastOf(list): [{id, uid}] in time order -> Map(uid -> the id of that person's newest message). Rows without both are skipped. */
    function lastOf(list) {
        const m = new Map();
        for (const x of list || []) { if (!x || !x.uid || !x.id) continue; m.delete(String(x.uid)); m.set(String(x.uid), String(x.id)); }
        return m;
    }
    /* the card's own edge, as four things she must not touch */
    function edges(W, H) { return [{ x: -9, y: -9, w: W + 18, h: 9 + EDGE }, { x: -9, y: H - EDGE, w: W + 18, h: 9 + EDGE }, { x: -9, y: -9, w: 9 + EDGE, h: H + 18 }, { x: W - EDGE, y: -9, w: 9 + EDGE, h: H + 18 }]; }

    /* ---------- the room (DOM) ---------- */
    const CARD = 'article.cm-msg.cp-msg', seen = new Map();   /* message id -> her swim, so a re-drawn card finds her where she was */
    let list = null, mo = null, io = null, ro = null, raf = 0, last = 0, flushT = 0, wired = false, mq = null;
    const live = new Set(), cards = new Set();
    const reduced = () => { try { return !!(mq && mq.matches); } catch (e) { return false; } };
    function faceHTML(uid) {
        const C = root.LowiCommunity, P = root.LowiPortrait, key = 'cc' + String(uid || '').replace(/[^a-z0-9]/gi, '').slice(-12);
        let html = ''; try { html = C && C.face ? C.face(uid, key) || '' : ''; } catch (e) { html = ''; }
        if (html && html.indexOf('cp-plain') < 0) return html;
        try {
            const H = root.LowiCommunityHost, L = lookFor(uid, { people: (H && H.people && H.people()) || [], ps: root.LowiProfileShare });
            const s = P && P.svg ? P.svg(null, key, { sign: L.sign, level: L.level }) : '';
            if (s) return '<span class="cp-form">' + s.replace(/\blh\d+/g, 'lhc' + key) + '</span>';
        } catch (e) { }
        return html;
    }
    const uidOf = a => { const b = a.querySelector('.cs-by .cs-name[data-uid]'); return b ? b.getAttribute('data-uid') || '' : ''; };
    /* a card she may live on: a chat card with a sender, not a bot's local line, not an album; text, voice or a single photo */
    const able = a => a && a.matches && a.matches(CARD) && !a.classList.contains('cp-local') && !a.querySelector('.cs-album') && (!a.querySelector('.cm-bub.cm-pbub') || !!a.querySelector('.cm-bub.lm-card')) && !!uidOf(a);
    let lastIds = new Set();
    const wants = a => able(a) && lastIds.has(a.id);
    /* the things she must not touch, in the card's own coordinates (one read per thing, done once per change) */
    function measure(a) {
        const bub = a.querySelector('.cm-bub'); if (!bub) return null;
        const c = a.getBoundingClientRect(), W = a.clientWidth, H = a.clientHeight, ox = c.left + a.clientLeft, oy = c.top + a.clientTop, obs = [];
        if (W < 40 || H < 20) return null;
        const add = (r, pad) => { if (r && r.width > 1 && r.height > 1) obs.push({ x: r.left - ox - pad, y: r.top - oy - pad, w: r.width + 2 * pad, h: r.height + 2 * pad }); };
        let text = null;
        /* a photo card: her room is to the right of the name (beside()); the words count by their letters, not by the boxes they stand in */
        const ph = bub.classList.contains('lm-card') ? bub.querySelector(':scope > .cs-photo') : null; let name = null;
        /* the letters of an element, as far as they show (a long name is cut with …) */
        const words = el => { const b = el.getBoundingClientRect(); try { const g = D.createRange(); g.selectNodeContents(el); const r = g.getBoundingClientRect(), left = Math.max(r.left, b.left), right = Math.min(r.right, b.right), top = Math.max(r.top, b.top), bottom = Math.min(r.bottom, b.bottom); return { left, right, top, bottom, width: right - left, height: bottom - top }; } catch (e) { return b; } };
        if (ph) {
            for (const el of bub.querySelectorAll('.cs-by > *')) { const r = words(el); if (!(r.width > 1)) continue; if (!name) name = { x: r.right - ox, y: r.top + r.height / 2 - oy }; else if (Math.abs(r.top + r.height / 2 - oy - name.y) < 16) name.x = Math.max(name.x, r.right - ox); }
            for (const el of bub.querySelectorAll('.lm-bt, .lm-brow > *, .cm-t, .cm-quote, .cs-delivery')) add(words(el), PAD);
            for (const el of bub.querySelectorAll('.cm-rx > *')) add(el.getBoundingClientRect(), PAD);
            return name ? { W, H, obs, text: name, name, sig: W + '|' + (bub.textContent || '').length } : null;
        }
        for (const el of bub.querySelectorAll('.cs-by > *, .cm-quote, .cs-voice, .cm-t, .cm-rx > *, .cs-delivery')) { const r = el.getBoundingClientRect(); add(r, PAD); if (!text && (el.classList.contains('cm-t') || el.classList.contains('cs-voice'))) text = { x: r.left - ox + r.width / 2, y: r.top - oy + r.height / 2 }; }
        const meta = bub.querySelector('.cm-meta');   /* the details line: its words, not the whole row */
        if (meta && meta.firstChild) { try { const g = D.createRange(); g.selectNodeContents(meta); add(g.getBoundingClientRect(), PAD); } catch (e) { add(meta.getBoundingClientRect(), PAD); } }
        return { W, H, obs, text, sig: W + '|' + (bub.textContent || '').length };
    }
    /* measure the cards in view that changed: all reads first, then all writes */
    function flush() {
        flushT = 0; if (!list) return;
        const got = [];
        for (const a of cards) { const s = a.__cc; if (!s || !s.stale || !s.vis || !a.isConnected) continue; s.stale = false; got.push({ a, m: measure(a) }); }
        let again = false;
        for (const g of got) {
            const a = g.a, s = a.__cc, m = g.m; if (!m) continue;
            /* the strip is decided once per content: it stays until the words or the width change */
            if (s.strip && s.csig !== m.sig) { s.strip = false; a.classList.remove('cc-strip'); s.stale = true; again = true; continue; }
            s.csig = m.sig; s.box = m.W + 'x' + m.H;
            const pl = m.name ? beside(m.W, m.H, m.obs, m.name) : plan(m.W, m.H, m.obs.concat(edges(m.W, m.H)));
            if (!pl) {
                s.pet.hidden = true; s.plan = null; live.delete(a);
                /* a photo card never grows a strip: without room beside the name she waits for the next card */
                if (!s.strip && !a.querySelector('.cm-bub.lm-card')) { s.strip = true; a.classList.add('cc-strip'); s.stale = true; again = true; }
                continue;
            }
            s.plan = pl; s.text = m.text;
            const id = a.id;
            let st = seen.get(id); if (!st) { st = start(pl, hash(s.uid + '|' + id)); seen.set(id, st); if (seen.size > 400) seen.delete(seen.keys().next().value); } else settle(st, pl);
            if (reduced()) { const p = rest(pl, m.name); st.x = p.x; st.y = p.y; st.tilt = 0; st.vx = st.vy = 0; }
            s.st = st; s.pet.style.width = (pl.size * 0.8).toFixed(1) + 'px'; s.pet.style.height = pl.size + 'px'; s.pet.hidden = false;
            s.pet.style.transform = pose(st, pl.size, reduced());
            if (reduced()) live.delete(a); else live.add(a);
        }
        if (again) queue();
        run();
    }
    function queue() { if (!flushT && root.requestAnimationFrame) flushT = root.requestAnimationFrame(flush); }
    function tick(t) {
        raf = 0; if (!live.size || D.hidden || reduced()) { last = 0; return; }
        const dt = last ? (t - last) / 1000 : 0.016; last = t;
        for (const a of live) { const s = a.__cc; if (!s || !s.plan || !a.isConnected) { live.delete(a); continue; } step(s.st, s.plan, dt, s.text); s.pet.style.transform = pose(s.st, s.plan.size, false); }
        raf = root.requestAnimationFrame(tick);
    }
    function run() { if (!raf && live.size && !D.hidden && !reduced() && root.requestAnimationFrame) { last = 0; raf = root.requestAnimationFrame(tick); } }
    function adopt(a) {
        if (!wants(a)) { if (a.__cc) leave(a, true); return; }
        const uid = uidOf(a); let s = a.__cc;
        if (s && s.uid === uid && s.pet.parentNode === a) { s.stale = true; return; }
        if (s) leave(a);
        let html = ''; try { html = faceHTML(uid); } catch (e) { html = ''; }
        if (!html) return;
        const pet = D.createElement('span'); pet.className = 'cc-pet'; pet.setAttribute('aria-hidden', 'true'); pet.hidden = true; pet.innerHTML = html;
        a.__cc = { uid, pet, vis: !io, stale: true, strip: false, plan: null, st: null, text: null, csig: '', box: '' };
        a.classList.add('cc-host'); a.insertBefore(pet, a.firstChild); cards.add(a);
        if (io) io.observe(a); if (ro) ro.observe(a);
    }
    function leave(a, fade) {
        const s = a.__cc; if (!s) return; a.__cc = null; live.delete(a); cards.delete(a);
        try { if (io) io.unobserve(a); if (ro) ro.unobserve(a); } catch (e) { }
        const pet = s.pet, done = () => { if (pet.parentNode) pet.parentNode.removeChild(pet); if (!a.__cc) a.classList.remove('cc-host', 'cc-strip'); };
        /* she leaves an older card softly (160 ms) when the same person wrote again; straight away otherwise */
        if (fade && !pet.hidden && !reduced() && pet.isConnected) { pet.classList.add('cc-gone'); setTimeout(done, 170); } else done();
    }
    /* sync(listEl): take in every card of the list. Safe to call again and again: one companion per card at most. */
    function sync(el) {
        if (!D || !el) return; wire();
        for (const a of [...cards]) if (!a.isConnected) leave(a);
        const all = [...el.querySelectorAll(CARD)].filter(able);
        /* 30 Dec 2026: several photos of one hour are one post to swipe through (community-chat.js renderSet, newest first): she is on
           the picture that is in view, so of such a post only that one counts */
        const inView = a => { const s = a.closest ? a.closest('.cm-set') : null; return !s || s.querySelectorAll('.cm-set-t > .cm-msg')[+s.getAttribute('data-on') || 0] === a; };
        lastIds = new Set(lastOf(all.filter(inView).map(a => ({ id: a.id, uid: uidOf(a) }))).values());
        for (const a of el.querySelectorAll(CARD)) { if (wants(a)) adopt(a); else if (a.__cc) leave(a, true); }
        queue();
    }
    function wire() {
        if (wired || !D) return; wired = true;
        try { mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { mq = null; }
        try { if (mq && mq.addEventListener) mq.addEventListener('change', () => { for (const a of cards) if (a.__cc) a.__cc.stale = true; queue(); }); } catch (e) { }
        D.addEventListener('visibilitychange', () => { if (!D.hidden) run(); });
        /* 30 Dec 2026: a post to swipe through: once the swipe rests she is on the picture you look at */
        let swipe = 0; D.addEventListener('scroll', e => { const t = e.target; if (!t || !t.classList || !t.classList.contains('cm-set-t')) return; clearTimeout(swipe); swipe = setTimeout(() => { if (list && list.isConnected) sync(list); }, 140); }, true);
        if (root.IntersectionObserver) io = new root.IntersectionObserver(es => {
            let q = false;
            for (const e of es) { const a = e.target, s = a.__cc; if (!s) continue; s.vis = e.isIntersecting; if (!s.vis) live.delete(a); else if (s.stale || !s.plan) { s.stale = true; q = true; } else if (!reduced()) live.add(a); }
            if (q) queue(); run();
        }, { rootMargin: '40px 0px' });
        if (root.ResizeObserver) ro = new root.ResizeObserver(es => { let q = false; for (const e of es) { const a = e.target, s = a.__cc; if (s && s.box !== a.clientWidth + 'x' + a.clientHeight) { s.stale = true; q = true; } } if (q) queue(); });
    }
    /* find the chat's list (it is made when Community first opens) and watch it for new and changed cards */
    function attach() {
        if (!D) return false;
        if (list && list.isConnected) return true;
        const l = D.getElementById('cmList'); if (!l) return false;
        list = l; wire();
        if (mo) mo.disconnect();
        if (root.MutationObserver) {
            mo = new root.MutationObserver(ms => {
                for (const m of ms) {
                    const t = m.target; if (t.nodeType === 1 && t.closest && t.closest('.cc-pet')) continue;
                    const own = n => n.nodeType === 1 && n.classList && n.classList.contains('cc-pet');
                    if (m.addedNodes.length + m.removedNodes.length && [...m.addedNodes, ...m.removedNodes].every(own)) continue;
                    sync(list); return;
                }
            });
            mo.observe(list, { childList: true, subtree: true });
        }
        sync(list); return true;
    }
    function boot() { if (!D) return; attach(); setInterval(attach, 1500); }
    const api = { SIZES, BIG, REACH, STRIP, PAD, beside, hash, dice, need, rooms, plan, rest, start, settle, aim, step, pose, lookFor, inside, lastOf, sync, attach, _live: () => live.size, _cards: () => cards.size, _running: () => !!raf };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) {
        root.LowiCardCompanion = api;
        if (D) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot(); }
    }
})(typeof window !== 'undefined' ? window : null);
