/* friends-aquarium-core.js, 20 Dec 2026: the companions of the people you are connected to live in your water too. The pure rules
   (no DOM, no network; friends-aquarium.js draws and talks to the server).
   The owner, 17 Dec 2026: "What if we made this an actual aquarium where I could also see my friend's companion in my world ... How
   they're feeling, if they're getting neglected, the energy level ... if someone hasn't logged into their app for like a week, their
   companion then is dying. And then ... my friends, they would be a bit more further away from me. My family would be further away
   from me, but now and then would like swim to the screen with me. But if I had a girlfriend, for example, a partner, then they would
   be right next to me. Always like, you know how the fishes that belong together, how they act together."

   What is decided here:
   - who: the people you follow (follow-meals) and the family you joined trees with; the server answers only for those
     (supabase/tx/friends_aquarium_20261220.sql);
   - closeness: partner (at most one), family, friend. Kept on the phone under lowispike.aquarium.v1 (every lowispike.* key is
     backed up with the account); without a choice a joined family member is family, everyone else a friend;
   - at most 6 in the water (4 on a small phone): the partner, up to 3 family, the rest friends; with more than fit, the ones seen
     most recently come first and the friends take turns by the day; a far one that drifts across your companion's head fades
     behind her and takes no touch there;
   - how they feel comes from one coarse number, whole days since their app was last open (never more exact than a day, never more
     than 30). Her-needs thresholds (her-needs-core.js T): from 5 days quiet, from 7 neglected (dim, drooping, slow, lower in the
     water), from 14 dying (grey, still, on the floor). Nobody else's companion is ever shown dead: only their own phone knows that;
   - where they swim: the partner beside your companion, family further back at the sides and now and then up to the glass,
     friends far away and small. A weak one never swims up. Reduced motion: everyone rests in place.
   Tested in tests/friends-aquarium-20261220.test.cjs. */
(function (root) {
    'use strict';
    const KEY = 'lowispike.aquarium.v1';
    const KINDS = ['partner', 'family', 'friend'];
    const MAX = 6, MAX_FAMILY = 3, MAX_ASK = 40, MAX_REL = 300, DAY_CAP = 30;
    /* her-needs-core.js T (fade, dying, dead): the same numbers stand in when that file is not there */
    const FEEL = { quiet: 5, neglected: 7, dying: 14 };
    /* a sprite's height in px at 844 px of screen height, per closeness; how much bigger family is at the glass; the visit: every
       `every` s one family member swims up for `up` + `stay` + `up` s, `gap` s apart from the next one */
    const SIZE = { partner: 104, family: 68, friend: 46 }, NEAR = 1.75, VISIT = { every: 46, up: 2.5, stay: 5, gap: 15.3, first: 8 };
    const LANGS = ['en', 'de', 'es'];
    const T = {
        relQ: ['Who is {n} to you?', 'Wer ist {n} für dich?', '¿Quién es {n} para ti?'],
        relRow: ['Their place in your aquarium', 'Platz in deinem Aquarium', 'Su lugar en tu acuario'],
        partner: ['Partner', 'Partner', 'Pareja'],
        family: ['Family', 'Familie', 'Familia'],
        friend: ['Friend', 'Freunde', 'Amistad'],
        relNote: ['It decides where their companion swims in your aquarium at Home.', 'Es bestimmt, wo der Begleiter in deinem Aquarium auf Home schwimmt.', 'Decide dónde nada su compañero en tu acuario de Inicio.'],
        relAway: ['{n} keeps their companion at home, so it does not visit.', '{n} lässt den Begleiter zu Hause, er kommt nicht zu Besuch.', '{n} deja a su compañero en casa, así que no te visita.'],
        relSoon: ['Their companion will visit your aquarium soon.', 'Der Begleiter besucht bald dein Aquarium.', 'Su compañero visitará pronto tu acuario.'],
        who: ['{n}\u2019s companion', 'Begleiter von {n}', 'Compañero de {n}'],
        fine: ['Doing well. Say hello?', 'Geht es gut. Sag hallo?', 'Está bien. ¿Le dices hola?'],
        quiet: ['A little quiet for a few days. Say hello?', 'Seit ein paar Tagen etwas still. Sag hallo?', 'Lleva unos días algo callado. ¿Le dices hola?'],
        neglected: ['Not cared for in a week. Send {n} a hello?', 'Seit einer Woche nicht versorgt. Schick {n} ein Hallo?', 'Lleva una semana sin cuidados. ¿Le mandas un hola a {n}?'],
        dying: ['Very weak after two quiet weeks. A hello from you may help.', 'Sehr schwach nach zwei stillen Wochen. Ein Hallo von dir kann helfen.', 'Muy débil tras dos semanas en silencio. Un hola tuyo puede ayudar.'],
        hello: ['Say hello', 'Hallo sagen', 'Decir hola'],
        helloA: ['Open the card of {n} to say hello', 'Karte von {n} öffnen und Hallo sagen', 'Abrir la tarjeta de {n} para decir hola'],
        close: ['Close', 'Schließen', 'Cerrar'],
        visit: ['My companion visits others', 'Mein Begleiter besucht andere', 'Mi compañero visita a otros'],
        visitOn: ['Followers and family see it in their aquarium: its look, its level and the days since you were here.', 'Follower und Familie sehen ihn in ihrem Aquarium: Aussehen, Level und die Tage, seit du hier warst.', 'Seguidores y familia lo ven en su acuario: su aspecto, su nivel y los días desde tu última visita.'],
        visitOff: ['Off. Your companion stays at home and nobody sees it in their aquarium.', 'Aus. Dein Begleiter bleibt zu Hause, niemand sieht ihn im eigenen Aquarium.', 'Desactivado. Tu compañero se queda en casa y nadie lo ve en su acuario.'],
        visitHidden: ['Your companion is hidden, so it visits nobody.', 'Dein Begleiter ist versteckt, also besucht er niemanden.', 'Tu compañero está oculto, así que no visita a nadie.'],
        notSaved: ['Not saved. Try again in a moment.', 'Nicht gespeichert. Versuch es gleich noch einmal.', 'No se guardó. Inténtalo de nuevo en un momento.']
    };
    const li = l => { const i = LANGS.indexOf(String(l || 'en').slice(0, 2).toLowerCase()); return i < 0 ? 0 : i; };
    function t(k, lang, v) { const row = T[k]; if (!row) return ''; let s = row[typeof lang === 'number' ? lang : li(lang)] || row[0]; if (v) Object.keys(v).forEach(x => { s = s.split('{' + x + '}').join(String(v[x] == null ? '' : v[x])); }); return s; }
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUid = s => typeof s === 'string' && UID.test(s);
    const name = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);

    /* ---------- what the phone keeps ---------- */
    function fresh() { return { v: 1, rel: {}, visit: true, pend: false }; }
    function parse(raw) {
        const st = fresh(); let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
        if (!o || typeof o !== 'object') return st;
        let partner = false, n = 0;
        if (o.rel && typeof o.rel === 'object') Object.keys(o.rel).forEach(id => {
            const k = o.rel[id]; if (!isUid(id) || KINDS.indexOf(k) < 0 || n >= MAX_REL) return;
            if (k === 'partner') { if (partner) return; partner = true; }
            st.rel[id.toLowerCase()] = k; n++;
        });
        st.visit = o.visit !== false; st.pend = o.pend === true;
        return st;
    }
    /* one closeness for one person; a new partner takes the place of the old one (who becomes a friend again). kind '' forgets the choice */
    function setRel(st, uid, kind) {
        st = parse(st); uid = String(uid || '').toLowerCase();
        if (!isUid(uid)) return st;
        if (!kind) { delete st.rel[uid]; return st; }
        if (KINDS.indexOf(kind) < 0) return st;
        if (kind === 'partner') Object.keys(st.rel).forEach(id => { if (st.rel[id] === 'partner' && id !== uid) st.rel[id] = 'friend'; });
        if (!st.rel[uid] && Object.keys(st.rel).length >= MAX_REL) return st;
        st.rel[uid] = kind; return st;
    }
    function relOf(st, uid, kin) { const k = st && st.rel && st.rel[String(uid || '').toLowerCase()]; return KINDS.indexOf(k) >= 0 ? k : kin ? 'family' : 'friend'; }
    /* whom to ask the server about: the people you follow and everyone you gave a closeness, the chosen ones first */
    function askIds(st, following, me) {
        const out = [], seen = {}; me = String(me || '').toLowerCase();
        const put = id => { id = String(id || '').toLowerCase(); if (isUid(id) && id !== me && !seen[id]) { seen[id] = 1; out.push(id); } };
        const rel = (st && st.rel) || {};
        KINDS.forEach(k => Object.keys(rel).forEach(id => { if (rel[id] === k && k !== 'friend') put(id); }));
        (following || []).forEach(put); Object.keys(rel).forEach(put);
        return out.slice(0, MAX_ASK);
    }

    /* ---------- one visitor as the server sent it ---------- */
    function visitor(r) {
        if (!r || typeof r !== 'object') return null;
        const id = String(r.id || '').toLowerCase(); if (!isUid(id)) return null;
        const look = typeof r.look === 'string' ? r.look.slice(0, 400) : ''; if (!look) return null;   /* no shared look: a hidden companion never visits */
        const d = r.days == null || r.days === '' || !isFinite(+r.days) ? null : clamp(Math.floor(+r.days), 0, DAY_CAP);
        return { id, name: name(r.name), look, lv: clamp(Math.round(+r.lv) || 1, 1, 25), days: d, kin: r.kin === true };
    }
    /* how a companion feels from the whole days since its person was last here. th: her-needs-core T (fade, dying, dead) */
    function feel(days, th) {
        const q = th && +th.fade > 0 ? +th.fade : FEEL.quiet, n = th && +th.dying > 0 ? +th.dying : FEEL.neglected, d = th && +th.dead > 0 ? +th.dead : FEEL.dying;
        const x = days == null || !isFinite(+days) ? 0 : Math.max(0, +days);
        if (x >= d) return { state: 'dying', dim: 0.85, slow: 1, low: 1, still: true };
        if (x >= n) return { state: 'neglected', dim: 0.5, slow: 0.6, low: 0.5, still: false };
        if (x >= q) return { state: 'quiet', dim: 0.2, slow: 0.25, low: 0, still: false };
        return { state: 'fine', dim: 0, slow: 0, low: 0, still: false };
    }
    /* who is in the water: list = visitors, st = the phone's choices, day = a whole number that changes once a day (the friends' turns),
       hide(id) = blocked or removed on this phone -> [{ ...visitor, rel }] the partner first, then family, then friends */
    function pick(list, st, day, hide, max) {
        max = max > 0 ? Math.min(MAX, max | 0) : MAX;
        const seen = {}, all = [];
        (list || []).forEach(r => { const v = r && r.look && isUid(r.id) ? r : visitor(r); if (!v || seen[v.id] || (hide && hide(v.id))) return; seen[v.id] = 1; all.push(Object.assign({}, v, { rel: relOf(st, v.id, v.kin) })); });
        const recent = (a, b) => (a.days == null ? 99 : a.days) - (b.days == null ? 99 : b.days) || (a.id < b.id ? -1 : 1);
        const partner = all.filter(v => v.rel === 'partner').sort(recent).slice(0, 1);
        const family = all.filter(v => v.rel === 'family').sort(recent).slice(0, Math.min(MAX_FAMILY, Math.ceil(max / 2)));
        let friends = all.filter(v => v.rel === 'friend').sort(recent);
        const room = Math.max(0, max - partner.length - family.length);
        if (friends.length > room && room > 0) { const k = ((Math.floor(+day) || 0) % friends.length + friends.length) % friends.length; friends = friends.slice(k).concat(friends.slice(0, k)); }
        return partner.concat(family, friends.slice(0, room));
    }

    /* ---------- where they are ---------- */
    /* a small phone has room for 4 (the partner, up to 2 family, friends), every other screen for 6 */
    function maxFor(vw, vh) { return (+vh || 844) < 700 || (+vw || 390) < 360 ? 4 : MAX; }
    /* a far one that drifts across your companion's head goes behind her: 1 = in full view, down to 0.12 right behind her head */
    function behind(p, half, her) { if (!her || !isFinite(her.x)) return 1; const d = Math.hypot(p.x - her.x, p.y - her.y) - (+her.r || 0); return clamp(d / Math.max(1, half * 1.2), 0.12, 1); }

    const unit = vh => clamp((+vh || 844) / 844, 0.7, 1.15);
    const sizeOf = (rel, vh) => Math.round((SIZE[rel] || SIZE.friend) * unit(vh));
    /* 0..1: how far a family member is on its way to the glass at second t (0 = at its place) */
    function nearAt(t, i) {
        const P = VISIT.every, len = VISIT.up * 2 + VISIT.stay, u = (((+t || 0) - VISIT.first - (i | 0) * VISIT.gap) % P + P) % P;
        if (u >= len) return 0;
        const k = u < VISIT.up ? u / VISIT.up : u > VISIT.up + VISIT.stay ? (len - u) / VISIT.up : 1;
        return k * k * (3 - 2 * k);
    }
    /* a friend or a family member. o: { rel, i (its number among its kind), n (how many of its kind), t (s), vw, vh, top (px kept free
       at the top: safe area and her level ring), bar (px kept free at the bottom: the Home bar), feel, calm (reduced motion),
       side (-1 | 1: the side of the glass that is free of your companion) }
       -> { x, y (px, its middle), h (px tall), op (0..1), rot (deg), near (0..1) } */
    function spot(o) {
        o = o || {};
        const vw = +o.vw || 390, vh = +o.vh || 844, top = Math.max(0, +o.top || 0), bar = Math.max(0, +o.bar || 0), i = o.i | 0, n = Math.max(1, o.n | 0);
        const f = o.feel || feel(null), fam = o.rel === 'family', calm = !!o.calm || f.still, h0 = sizeOf(fam ? 'family' : 'friend', vh);
        const t = calm ? 0 : (+o.t || 0) * (1 - 0.7 * f.slow);
        const floor = vh - bar - h0 * 0.5, lowY = y => Math.min(floor, y);
        let x, y, h = h0, op, rot = 0, near = 0;
        if (fam) {
            const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
            x = vw * (0.5 + side * 0.36) + (calm ? 0 : Math.sin(t * 0.13 + i * 2.3) * vw * 0.035);
            y = Math.max(top + h0 * 0.6, vh * (0.38 + 0.11 * row)) + (calm ? 0 : Math.sin(t * 0.55 + i * 1.7) * 6);
            op = 0.86;
            if (!calm && (f.state === 'fine' || f.state === 'quiet')) {
                near = nearAt(o.t, i);
                if (near > 0) {
                    const sd = o.side === 1 || o.side === -1 ? o.side : side, hx = vw * (0.5 + sd * 0.27), hn = h0 * NEAR, hy = Math.min(vh * 0.7, vh - bar - hn * 0.55);
                    x += (hx - x) * near; y += (hy - y) * near; h = h0 + (hn - h0) * near; op += (1 - op) * near;
                }
            }
        } else {
            const band = Math.max(top + h0 * 0.7, vh * 0.16);
            x = vw * (0.14 + 0.72 * (i + 1) / (n + 1)) + (calm ? 0 : Math.sin(t * 0.11 + i * 2.1) * vw * 0.05);
            y = band + vh * 0.06 * ((i * 7) % 3) / 2 + (calm ? 0 : Math.sin(t * 0.5 + i) * 5);
            op = 0.76;
        }
        if (f.state === 'neglected') { y = lowY(y + vh * 0.07); rot = 16; }
        if (f.state === 'dying') { y = lowY(y + vh * (fam ? 0.2 : 0.14)); rot = 78; }
        x = clamp(x, h * 0.45 + 4, vw - h * 0.45 - 4);
        return { x, y, h, op: clamp(op * (1 - 0.35 * f.dim), 0.3, 1), rot, near };
    }
    /* the partner: beside your companion's head, on the side with more room, never on her face, never off the screen, never behind the
       Home bar. her: { x, y, r (her head's radius, px) } in px or null (then the middle of the screen); prev: the side it was on
       (-1 | 1 | 0). Where it belongs is an angle round her head: 0 = to her right, PI = to her left, PI / 2 = under her head, beside
       her arms (a big form on a narrow phone has no room beside her head).
       -> { x, y, h, side, th, need (px from her head's middle), op, rot, top, floor }; friends-aquarium.js lets it trail there like a pair */
    function beside(o) {
        o = o || {};
        const vw = +o.vw || 390, vh = +o.vh || 844, top = Math.max(0, +o.top || 0), bar = Math.max(0, +o.bar || 0), f = o.feel || feel(null);
        const her = o.her && isFinite(o.her.x) && isFinite(o.her.y) ? o.her : { x: vw / 2, y: vh * 0.45, r: 60 };
        const r = Math.max(30, +her.r || 60);
        const h = Math.min(sizeOf('partner', vh), Math.max(56, r * 1.5));
        const w = h * 0.8, need = r + w * 0.62, edge = w / 2 + 6;
        const roomL = her.x - edge, roomR = vw - her.x - edge;
        let side = o.prev === 1 || o.prev === -1 ? o.prev : (roomR >= roomL ? 1 : -1);
        /* it changes sides only when its side has too little room and the other has enough */
        if ((side === 1 ? roomR : roomL) < need && (side === 1 ? roomL : roomR) >= need) side = -side;
        const fits = (side === 1 ? roomR : roomL) >= need * 0.92;
        const th = fits ? (side === 1 ? 0 : Math.PI) : Math.PI / 2;
        const floor = vh - bar - h * 0.5, top2 = top + h * 0.55;
        const q = around(her, th, need, r, f, { vw, w, top: top2, floor });
        return { x: q.x, y: q.y, h, side, th, need, op: clamp(1 - 0.3 * f.dim, 0.3, 1), rot: f.state === 'dying' ? 78 : f.state === 'neglected' ? 14 : 0, top: top2, floor, w };
    }
    /* the point at angle th round her head, kept on the screen; a neglected one hangs lower, a dying one lies on the floor */
    function around(her, th, need, r, f, b) {
        let x = her.x + Math.cos(th) * need, y = her.y + Math.sin(th) * need + Math.cos(th) * Math.cos(th) * r * 0.25;
        if (f && f.state === 'neglected') y += r * 0.6;
        if (f && f.state === 'dying') y = b.floor;
        return { x: clamp(x, b.w / 2 + 6, Math.max(b.w / 2 + 6, b.vw - b.w / 2 - 6)), y: clamp(y, b.top, Math.max(b.top, b.floor)) };
    }
    /* its angle on the way to where it belongs: it always goes round UNDER her head (through PI / 2), never over her face */
    function swing(th, to, k) { th = isFinite(th) ? th : to; return th + (to - th) * clamp(k, 0, 1); }
    /* never on her head: a point nearer than `min` px to her head's middle is pushed straight out (down, if it sits right on it) */
    function apart(p, her, min) {
        const dx = p.x - her.x, dy = p.y - her.y, d = Math.hypot(dx, dy);
        if (d >= min) return p;
        if (d < 1) return { x: her.x, y: her.y + min };
        return { x: her.x + dx / d * min, y: her.y + dy / d * min };
    }
    /* how much of a box (l, t, r, b) lies on the boxes to keep free, in px squared */
    function covered(box, keep) { let a = 0; (keep || []).forEach(k => { const w = Math.min(box[2], k[2]) - Math.max(box[0], k[0]), h = Math.min(box[3], k[3]) - Math.max(box[1], k[1]); if (w > 0 && h > 0) a += w * h; }); return a; }
    /* the line of the small bubble after a tap on a visiting companion */
    function line(v, lang, th) { const f = feel(v && v.days, th); return t(f.state, lang, { n: (v && v.name) || '' }); }

    const api = { KEY, KINDS, MAX, MAX_FAMILY, MAX_ASK, DAY_CAP, FEEL, SIZE, NEAR, VISIT, LANGS, T, t, li, isUid, name, fresh, parse, setRel, relOf, askIds, visitor, feel, pick, unit, sizeOf, maxFor, behind, nearAt, spot, beside, around, swing, apart, covered, line };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiFriendsAquariumCore = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
