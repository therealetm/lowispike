/* chat-birthday.js, 15 Dec 2026 (the owner: "update how the experience of the app is when it's someone's birthday. It should look
   more impressive, especially in the chat. It needs to be somehow highlighted somewhere at the top that it's someone's birthday,
   even if they haven't sent in anything in the chat room yet, with the star sign, very like astronomy star sign color ... their
   companion ... move around and play around their picture ... only on the most recent picture ... just like the aquarium, just
   chilling, being happy ... if she posts a new picture, the companion leaves that picture and then goes to the newest picture").
   Three things in the Community room, all for the people whose birthday is TODAY (festive-core.js decides the day):
   1. a compact row at the top of the room, one card per birthday person: name, their star sign as a small night sky (the sign's
      constellation, its glyph, the sign's two colours) and their companion. A tap opens their profile card. Several birthdays
      sit side by side and swipe sideways. Shown even when the person has written nothing.
   2. their companion drifts on their NEWEST picture in the chat (one small picture of her, the same drawing the chat uses for a
      person's companion; no 3D scene). A newer picture: she leaves the old one and shows up on the new one.
   3. a small cake by their name on their messages.
   Others' birthdays come only from the shared public form (profile-share-core.js readPublic: day and month, never a year); the own
   one from the own profile. No year, no age, anywhere.
   This file holds the rules (pure, tested in tests/bday-chat-20261215.test.cjs) and the DOM work; community-chat.js calls sync()
   after every paint. sync() is idempotent: one creature per person at most, no interval, no frame loop (CSS moves her), she rests
   while her picture is off screen or the tab is hidden, and with Reduce Motion she sits still. */
(function (root) {
    'use strict';
    const D = root && root.document;
    /* the day's rules: asked for when needed (the page loads festive-core.js on the next line), require()d in tests */
    const Fz = (typeof module !== 'undefined' && module.exports && typeof require === 'function' ? require('./festive-core.js') : null);
    const MARK = '\u{1F382}';   /* the birthday symbol, the same one People and the post line use */
    const GOLD = '#ffe08a';     /* and the same gold as People's "today" line (people-directory.css .pd-bday-now) */
    /* the sign's constellation on a 250 x 180 sky (the same figures as herb-tamagotchi-core.js CONSTELLATIONS; a test keeps them equal) */
    const CONSTELLATIONS = {
        aries: [[34, 80], [76, 58], [120, 73], [149, 98]], taurus: [[27, 98], [70, 65], [118, 107], [168, 68], [214, 34], [167, 68], [219, 111]],
        gemini: [[53, 33], [78, 98], [64, 147], [78, 98], [114, 133], [164, 46], [155, 103], [190, 147]],
        cancer: [[41, 92], [110, 68], [135, 35], [110, 68], [152, 126], [219, 107]],
        leo: [[37, 108], [78, 46], [126, 32], [148, 62], [115, 86], [78, 46], [72, 140], [182, 132], [218, 100]],
        virgo: [[31, 85], [88, 47], [140, 79], [210, 48], [140, 79], [161, 135], [108, 153], [88, 47]],
        libra: [[40, 71], [116, 35], [196, 77], [162, 136], [79, 133], [40, 71]],
        scorpio: [[40, 39], [77, 58], [95, 98], [135, 121], [176, 155], [213, 145], [218, 118], [196, 112]],
        sagittarius: [[47, 73], [106, 51], [159, 79], [188, 47], [159, 79], [131, 139], [86, 123], [47, 73]],
        capricorn: [[33, 61], [122, 90], [218, 45], [180, 127], [112, 152], [33, 61]],
        aquarius: [[34, 63], [72, 39], [114, 71], [141, 46], [114, 71], [157, 112], [214, 145], [191, 169]],
        pisces: [[24, 73], [44, 48], [75, 63], [69, 99], [37, 102], [24, 73], [107, 116], [148, 141], [174, 93], [207, 80], [224, 104], [213, 129], [183, 130], [174, 93]]
    };
    /* the sign's two colours (index.html LS_PAL; LowiGlass.palette wins when the app is there) */
    const PAL = {
        aries: ['#ff7a63', '#ffb36b'], taurus: ['#7fd6a3', '#e7d9a8'], gemini: ['#ffe27a', '#9fe6ff'], cancer: ['#b9d4ff', '#f0e6ff'],
        leo: ['#ffc24d', '#ff8a3d'], virgo: ['#9fd8b8', '#d8c9a3'], libra: ['#ffb3d1', '#c9b8ff'], scorpio: ['#c86bff', '#ff5f8f'],
        sagittarius: ['#a98bff', '#ff9f6b'], capricorn: ['#8fc3b4', '#d4c6a2'], aquarius: ['#5fd8ff', '#8f9bff'], pisces: ['#7fe0e0', '#b8a6ff'],
        none: ['#9fd8ff', '#d6b8ff']
    };
    const COPY = {
        today: ['Birthday today', 'Heute Geburtstag', 'Cumpleaños hoy'],
        group: ['Birthdays today', 'Geburtstage heute', 'Cumpleaños de hoy'],
        you: ['You', 'Du', 'Tú'],
        profile: ['Profile', 'Profil', 'Perfil'],
        pet: ['{n}’s companion is celebrating on this picture', 'Der Begleiter von {n} feiert auf diesem Bild', 'El compañero de {n} celebra en esta foto']
    };
    const li = l => Math.max(0, typeof l === 'number' ? l : ['en', 'de', 'es'].indexOf(String(l || 'en')));
    const tr = (k, l) => (COPY[k] || [k])[li(l)] || COPY[k][0];
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const key = s => String(s || '').toLowerCase();
    function hash(s) { let h = 7; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
    function palette(sign) {
        const k = key(sign);
        try { const G = root && root.LowiGlass; if (G && G.palette && PAL[k]) { const p = G.palette(k); if (p && p[0] && p[1]) return [p[0], p[1]]; } } catch (e) {}
        return (PAL[k] || PAL.none).slice();
    }
    /* Who has their birthday today. people: the chat's shared list (rows {uid, n, bday:'0004-MM-DD', bot, test});
       own: the own identity ({n, bday: full private date}); ps: LowiProfileShare; skip(uid): blocked, hidden, removed.
       -> [{uid, n, sign, me}], the own one first, then by name. Nothing without a valid shared day; never a year. */
    function todays(o) {
        o = o || {}; const ps = o.ps, F = o.festive || (root && root.LowiFestive) || Fz, out = [], seen = new Set();
        if (!ps || !F) return out;
        const scope = String(o.scope || ''), own = o.own || {};
        if (scope) {
            let md = null; try { md = ps.monthDay(own.bday); } catch (e) { md = null; }
            if (md && F.isBirthday(md, o.now)) { out.push({ uid: scope, n: String(own.n || '').trim(), sign: ps.signOf(md) || '', me: true }); }
            seen.add(scope);
        }
        const rest = [];
        for (const p of o.people || []) {
            if (!p || !p.uid || p.bot || p.test) continue;
            const uid = String(p.uid); if (seen.has(uid)) continue; seen.add(uid);
            let pub = null; try { pub = ps.readPublic({ bday: p.bday }); } catch (e) { pub = null; }
            if (!pub || !pub.md || !F.isBirthday(pub.md, o.now)) continue;
            const n = String(p.n || '').trim(); if (!n) continue;
            try { if (o.skip && o.skip(uid)) continue; } catch (e) { continue; }
            rest.push({ uid, n, sign: pub.s || '', me: false });
        }
        rest.sort((a, b) => a.n.localeCompare(b.n, undefined, { sensitivity: 'base' }) || (a.uid < b.uid ? -1 : 1));
        return out.concat(rest);
    }
    /* uid -> id of that person's newest picture message (by time; a later one in the list wins a tie) */
    function newestPhotos(messages, uids, isPhoto) {
        const want = new Set((uids || []).map(String)), out = new Map(), at = new Map();
        for (const m of messages || []) {
            if (!m || !m.id || !want.has(String(m.uid))) continue;
            let ok = false; try { ok = !!isPhoto(m); } catch (e) { ok = false; }
            if (!ok) continue;
            const t = +m.ts || 0, u = String(m.uid);
            if (!at.has(u) || t >= at.get(u)) { at.set(u, t); out.set(u, String(m.id)); }
        }
        return out;
    }
    /* the sign as a small night sky: faint field stars, the constellation's lines and stars in the sign's colours, the glyph */
    function skyHTML(sign, id) {
        const k = key(sign), pts = CONSTELLATIONS[k] || [], p = palette(k), gid = 'cbs' + String(id || 'x').replace(/[^a-z0-9]/gi, '').slice(-14);
        let r = hash(k || 'none') || 1; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
        let field = ''; for (let i = 0; i < 16; i++) field += '<circle cx="' + (rnd() * 250).toFixed(0) + '" cy="' + (rnd() * 180).toFixed(0) + '" r="' + (0.7 + rnd() * 1.3).toFixed(1) + '" opacity="' + (0.25 + rnd() * 0.5).toFixed(2) + '"/>';
        const seen = new Set(); let stars = '';
        pts.forEach((q, i) => { const s = q[0] + ',' + q[1]; if (seen.has(s)) return; seen.add(s); const big = i % 3 === 0; stars += '<circle class="cb-star' + (big ? ' cb-star-b' : '') + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (big ? 6.5 : 4.5) + '" style="--i:' + (seen.size % 5) + '"/>'; });
        const line = pts.length ? '<polyline class="cb-line" points="' + pts.map(q => q[0] + ',' + q[1]).join(' ') + '" fill="none" stroke="' + p[1] + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>' : '';
        return '<svg class="cb-skysvg" viewBox="0 0 250 180" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" focusable="false"><defs><radialGradient id="' + gid + '"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[0] + '" stop-opacity="0"/></radialGradient></defs>' +
            '<g fill="#fff">' + field + '</g>' + line + '<g fill="url(#' + gid + ')">' + stars + '</g></svg>';
    }
    function glyphOf(sign, ps) { try { const g = ps && ps.glyph ? ps.glyph(sign) : ''; return g ? g + '︎' : ''; } catch (e) { return ''; } }
    /* the small cake by a birthday person's name (symbol only; its meaning is spoken) */
    function markHTML(lang) { return '<span class="cb-mark" role="img" aria-label="' + esc(tr('today', lang)) + '">' + MARK + '</span>'; }
    /* the row at the top of the room. face(uid, key) -> the chat's own drawing of that person's companion */
    function topHTML(list, o) {
        o = o || {}; const l = o.lang, ps = o.ps;
        if (!list || !list.length) return '';
        return '<div class="cb-row" data-n="' + list.length + '">' + list.map((b, i) => {
            const p = palette(b.sign), name = b.n || (b.me ? tr('you', l) : ''), sn = b.sign && ps && ps.signName ? ps.signName(b.sign, ['en', 'de', 'es'][li(l)]) : '';
            let art = ''; try { art = o.face ? o.face(b.uid, 'bt' + i) || '' : ''; } catch (e) { art = ''; }
            const g = glyphOf(b.sign, ps);
            return '<button type="button" class="cb-card" data-sfx="none" data-chat="profile" data-uid="' + esc(b.uid) + '" data-name="' + esc(name) + '" data-sign="' + esc(key(b.sign) || 'none') + '"' + (b.me ? ' data-me="1"' : '') +
                ' style="--cb-a:' + p[0] + ';--cb-b:' + p[1] + '" aria-label="' + esc([name, tr('today', l), sn, tr('profile', l)].filter(Boolean).join(' · ')) + '">' +
                '<span class="cb-pal" aria-hidden="true">' + art + '</span>' +
                '<span class="cb-txt"><b>' + esc(name) + '</b><small><span aria-hidden="true">' + MARK + ' </span>' + esc(tr('today', l)) + '</small></span>' +
                '<span class="cb-sky" aria-hidden="true">' + skyHTML(b.sign, 't' + i + key(b.sign)) + '</span>' +
                (g ? '<span class="cb-glyph" aria-hidden="true">' + esc(g) + '</span>' : '') + '</button>';
        }).join('') + '</div>';
    }

    /* ---------- the room (DOM) ---------- */
    let io = null, wired = false; const lastOn = new Map(), leaving = new Set();
    const reduced = () => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    function wire() {
        if (wired || !D) return; wired = true;
        const hold = () => { try { D.documentElement.classList.toggle('cb-hold', !!D.hidden); } catch (e) {} };
        D.addEventListener('visibilitychange', hold); hold();
        if (root.IntersectionObserver) io = new root.IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('cb-on', e.isIntersecting); }, { threshold: 0.01 });
    }
    function drop(pet) { leaving.delete(pet); try { if (io) io.unobserve(pet); } catch (e) {} if (pet.parentNode) { const h = pet.parentNode; h.removeChild(pet); if (h.classList && !h.querySelector('.cb-pet')) h.classList.remove('cb-host'); } }
    function leave(pet) {
        if (leaving.has(pet)) return;
        if (reduced() || !pet.isConnected) return drop(pet);
        leaving.add(pet); pet.classList.add('cb-leave'); pet.removeAttribute('data-cb-live');
        const done = () => { clearTimeout(t); drop(pet); }, t = setTimeout(done, 900);
        pet.addEventListener('animationend', e => { if (e.target === pet) done(); });
    }
    /* where she lives on a post: the album (so she stays while the pictures are flicked through), else the picture */
    function hostOf(article) { return article ? article.querySelector('.cs-album') || article.querySelector('.cs-photo') : null; }
    /* sync({root, list, messages, isPhoto, face, lang, ps, open}): draw the top row and put each birthday companion on that
       person's newest picture. Safe to call on every paint. */
    function sync(o) {
        if (!D || !o || !o.root) return;
        wire();
        const el = o.root, list = o.open === false ? [] : (o.list || []), thread = el.querySelector('#cgThread'), ml = el.querySelector('#cmList');
        /* 1. the top row */
        let top = el.querySelector('#crBday');
        if (!top && thread && ml && list.length) { top = D.createElement('div'); top.id = 'crBday'; top.className = 'cb-top'; top.setAttribute('role', 'group'); thread.insertBefore(top, ml); }
        if (top) {
            const h = topHTML(list, o);
            if (top.__html !== h) { top.innerHTML = h; top.__html = h; }
            if (top.hidden !== !h) top.hidden = !h;
            const al = tr('group', o.lang); if (top.getAttribute('aria-label') !== al) top.setAttribute('aria-label', al);
        }
        if (el.dataset) { if (list.length) { if (el.dataset.bday !== String(list.length)) el.dataset.bday = String(list.length); } else if (el.dataset.bday) delete el.dataset.bday; }
        /* 2. the companions on the newest pictures */
        const want = newestPhotos(o.messages, list.map(b => b.uid), o.isPhoto || (() => false)), live = new Map();
        for (const pet of el.querySelectorAll('.cb-pet')) {
            if (leaving.has(pet)) continue;
            const uid = pet.getAttribute('data-uid'), id = want.get(uid), art = id ? D.getElementById('cm-' + id) : null;
            if (!art || hostOf(art) !== pet.parentNode || live.has(uid)) leave(pet); else live.set(uid, pet);
        }
        for (const b of list) {
            const id = want.get(b.uid); if (!id) { lastOn.delete(b.uid); continue; }
            const art = D.getElementById('cm-' + id), host = art && el.contains(art) ? hostOf(art) : null; if (!host) continue;
            let html = ''; try { html = o.face ? o.face(b.uid, 'bp') || '' : ''; } catch (e) { html = ''; }
            let pet = live.get(b.uid);
            if (!pet) {
                pet = D.createElement('span'); pet.className = 'cb-pet'; pet.setAttribute('data-uid', b.uid); pet.setAttribute('data-cb-live', '1');
                const p = palette(b.sign); pet.style.setProperty('--cb-a', p[0]); pet.style.setProperty('--cb-b', p[1]);
                /* she is a function of the clock, so a re-drawn row shows her where she was, and two people never swim in step */
                const s = Date.now() / 1000 + hash(b.uid) % 97;
                pet.style.setProperty('--cb-t', '-' + (s % 46).toFixed(2) + 's'); pet.style.setProperty('--cb-t2', '-' + (s % 5.2).toFixed(2) + 's');
                if (lastOn.has(b.uid) && lastOn.get(b.uid) !== id) pet.classList.add('cb-arrive');
                const swim = D.createElement('span'), bob = D.createElement('span'); swim.className = 'cb-swim'; bob.className = 'cb-bob'; swim.appendChild(bob); pet.appendChild(swim); pet.__bob = bob;
                host.classList.add('cb-host'); host.appendChild(pet);
                if (io) io.observe(pet); else pet.classList.add('cb-on');
            }
            lastOn.set(b.uid, id);
            const label = tr('pet', o.lang).replace('{n}', b.n || tr('you', o.lang));
            if (pet.getAttribute('aria-label') !== label) { pet.setAttribute('role', 'img'); pet.setAttribute('aria-label', label); }
            const bob = pet.__bob; if (bob && bob.__html !== html) { bob.innerHTML = html; bob.__html = html; }
        }
    }
    const api = { MARK, GOLD, CONSTELLATIONS, PAL, COPY, palette, todays, newestPhotos, skyHTML, markHTML, topHTML, sync };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.LowiChatBirthday = api;
})(typeof window !== 'undefined' ? window : null);
