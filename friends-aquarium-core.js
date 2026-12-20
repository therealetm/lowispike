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
   Tested in tests/friends-aquarium-20261220.test.cjs.

   Later the same day (the owner, looking at the flat pictures: "I wanted other companions to be swimming in the cave just like the
   main companion. Like an aquarium full of fishes. Same mechanics as our main companion but not main characters, so further away in
   the cave. But only the ones that are family or friends who've been added to the tree"):
   - who: ONLY people in your tree (life-tree.js: "Add to my tree", as family, a partner or a friend). The tree says what they are
     to you (treeKind); the closeness you picked on their page still wins. Nobody else, no suggestions, no strangers;
   - with the 3D world live they are real bodies in the water behind your companion (friends-aquarium-3d.js): depth() is how far
     away each one lives, lane() the open water it roams, school() keeps them apart and off your companion (round 2, the owner's
     phone: they glow like her, fog() only softens them a little; they roam all the open water; side() is where they wait while the
     stream ride or the menu needs the middle; jolt() tells a hard shake of the phone from a tilt); a tap shows one quiet line (whose it is, "Say hello") and nothing appears by itself;
   - the words about how they feel are gone (no "very weak", no guilt): a quiet companion is only dimmer, slower and lower.
   Tested in tests/aquarium-3d-20261220.test.cjs. */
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
        /* the one quiet line after a tap on a visiting companion: whose it is, and one action */
        who: ['{n}\u2019s companion', 'Begleiter von {n}', 'Compañero de {n}'],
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
    /* ---------- your tree decides who visits (life-tree.js; its rows: { person: an account id or null, rel }) ---------- */
    const TREE_KEY = 'lowispike.lifetree.v1:', TREE_PARTNER = ['partner', 'wife', 'husband'];
    /* what a person in your tree is to you: a friend, your partner, or family (every other relation) */
    function treeKind(rel) { rel = String(rel || ''); if (!rel) return ''; return rel === 'friend' ? 'friend' : TREE_PARTNER.indexOf(rel) >= 0 ? 'partner' : 'family'; }
    /* the people of your tree who have an account: { id: 'partner' | 'family' | 'friend' } (at most one partner: the first) */
    function treeMap(list) {
        const out = {}; let partner = false;
        (Array.isArray(list) ? list : []).forEach(p => {
            const id = String((p && p.person) || '').toLowerCase(); let k = treeKind(p && p.rel);
            if (!isUid(id) || !k || out[id]) return;
            if (k === 'partner') { if (partner) k = 'family'; partner = true; }
            out[id] = k;
        });
        return out;
    }
    /* whom to ask the server about: the people you follow and everyone you gave a closeness, the chosen ones first */
    function askIds(st, following, me, tree) {
        const out = [], seen = {}; me = String(me || '').toLowerCase();
        const put = id => { id = String(id || '').toLowerCase(); if (isUid(id) && id !== me && !seen[id]) { seen[id] = 1; out.push(id); } };
        const rel = (st && st.rel) || {};
        /* with a tree: only its people can visit, so only they are asked about (the partner, family, then friends) */
        if (tree && typeof tree === 'object') { KINDS.forEach(k => Object.keys(tree).forEach(id => { if (tree[id] === k) put(id); })); return out.slice(0, MAX_ASK); }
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
    function pick(list, st, day, hide, max, tree) {
        max = max > 0 ? Math.min(MAX, max | 0) : MAX;
        const seen = {}, all = [], chosen = (st && st.rel) || {};
        (list || []).forEach(r => {
            const v = r && r.look && isUid(r.id) ? r : visitor(r); if (!v || seen[v.id] || (hide && hide(v.id))) return;
            /* tree given (friends-aquarium.js always gives it): only the people in it, as what the tree says unless you chose a closeness */
            if (tree && !tree[v.id]) return;
            seen[v.id] = 1; all.push(Object.assign({}, v, { rel: tree && KINDS.indexOf(chosen[v.id]) < 0 ? tree[v.id] : relOf(st, v.id, v.kin) }));
        });
        /* one partner: the one you chose, else the tree's; any other is family */
        if (tree) { const ps = all.filter(v => v.rel === 'partner'); if (ps.length > 1) { const keep = ps.find(v => chosen[v.id] === 'partner') || ps[0]; ps.forEach(v => { if (v !== keep) v.rel = 'family'; }); } }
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
    /* ---------- in the cave, as real bodies (friends-aquarium-3d.js) ----------
       Their water is your companion's own: x across and y up in half screen heights (the screen's middle is 0, 0; its edges are
       +-asp and +-1), and d = how far from the eye, in the world's own units. Your companion lives 6 away (jelly-home.js place()). */
    const HER_D = 6, FOG = 0.034;
    /* how far away each one lives: the partner nearest, family further, friends deep in the cave. All well behind your companion,
       so at the same body size they are drawn at HER_D / d of her size: about 0.44, 0.37 and 0.29 */
    const DEPTH = { partner: [12.5, 14.5], family: [14.5, 18], friend: [18, 23] };
    /* not the main characters: however grown a visitor is, it is drawn at most this share of your companion's height (a big one
       keeps further back, where it is smaller and dimmer), and nobody lives further away than FAR (the cave ends there) */
    const SMALLER = { partner: 0.55, family: 0.46, friend: 0.38 }, FAR = 24;
    /* the nearest one of that closeness may come: tall = its body's height, herTall = your companion's (the same unit) */
    function back(rel, tall, herTall) {
        const D0 = DEPTH[rel] || DEPTH.friend, room = D0[1] - D0[0];
        if (!(tall > 0) || !(herTall > 0)) return D0[0];
        return clamp(HER_D * tall / (herTall * (SMALLER[rel] || SMALLER.friend)), D0[0], FAR - room);
    }
    /* at most this many bodies (4 on a small phone, 2 with the power saver); the numbers measured are in DECISIONS.md */
    const MAX3D = 6;
    function max3d(vw, vh, saver) { return saver ? 2 : Math.min(MAX3D, maxFor(vw, vh)); }
    /* Round 2 (the owner, from his phone: "Light up the guest companion just like the main one. It looks weird"): they glow like
       her. The water only softens them a little with distance, at most SOFT of their light; how a visitor feels no longer dims it */
    const SOFT = 0.08;
    function fog(d) { const x = FOG * Math.max(0, +d || 0); return clamp((1 - Math.exp(-x * x)) * 0.16, 0, SOFT); }
    /* the open water: above the rocks and the stream, under the top edge, the whole width ("make sure they all swimming freely like
       fishes in aquarium"; on his phone they sat half in the rocks). asp = the screen's width / height */
    const OPEN = { y0: 0.12, y1: 0.66, edge: 0.1 };
    /* the water one roams: all of the open water, at its own depth (rel: how near; near = the nearest it may come, back()). i, n and f
       are kept for callers; nobody has a spot of its own any more, and a quiet one is only slower */
    function lane(rel, i, n, asp, f, near) {
        asp = clamp(+asp || 0.46, 0.3, 2.4);
        const D1 = DEPTH[rel] || DEPTH.friend, n0 = Math.max(D1[0], +near || 0), w = Math.max(0.12, asp - OPEN.edge);
        return { x0: -w, x1: w, y0: OPEN.y0, y1: OPEN.y1, d0: n0, d1: n0 + D1[1] - D1[0] };
    }
    /* where the k-th of m visitors waits at the side while the stream ride, the menu, a question or the tour needs the middle: left and
       right edges in turn, spread over the height, clear of the stream and of her path. hw = its half width -> [x, y] */
    function side(k, m, asp, hw) {
        asp = clamp(+asp || 0.46, 0.3, 2.4); m = Math.max(1, m | 0); k = ((k | 0) % m + m) % m;
        const sd = k % 2 ? 1 : -1, rows = Math.ceil(m / 2), row = Math.floor(k / 2), x = sd * Math.max(0.1, asp - Math.max(0.03, +hw || 0.05) - 0.02);
        return [x, rows === 1 ? 0.36 + (sd > 0 ? 0.1 : 0) : 0.14 + (0.42 * (row + (sd > 0 ? 0.35 : 0))) / Math.max(1, rows - 0.65)];
    }
    /* a hard shake of the phone (a jolt), not a tilt: s = { avg: [x, y, z] | null, at: ms of the last startle }, a = the acceleration
       now (m/s2, with or without gravity in it: what counts is how far it is from its own slow average, so gravity and a slow tilt
       drop out), now ms -> true when it is at least JOLT.min away (walking stays far under it), at most once every JOLT.gap ms */
    const JOLT = { min: 15, gap: 4000, follow: 0.08 };
    function jolt(s, a, now) {
        if (!s || !a || !isFinite(a[0]) || !isFinite(a[1]) || !isFinite(a[2])) return false;
        if (!s.avg) { s.avg = [a[0], a[1], a[2]]; return false; }
        const g = s.avg, far = Math.hypot(a[0] - g[0], a[1] - g[1], a[2] - g[2]);
        for (let k = 0; k < 3; k++) g[k] += (a[k] - g[k]) * JOLT.follow;
        if (far < JOLT.min) return false;
        if (s.at && now - s.at < JOLT.gap) return false;
        s.at = now; return true;
    }
    /* where one starts, and where it stays with reduced motion: spread over the open water, each a little different */
    function rest3(rel, i, n, asp, f, near) {
        const L = lane(rel, i, n, asp, f, near); n = Math.max(1, n | 0); i = ((i | 0) % n + n) % n;
        const gx = (i + 0.5) / n, gy = [0.2, 0.78, 0.48][i % 3];
        return [L.x0 + (L.x1 - L.x0) * (0.08 + 0.84 * gx), L.y0 + (L.y1 - L.y0) * gy, L.d0 + (L.d1 - L.d0) * gy];
    }
    /* the next place it swims to, inside its lane (rnd: 0..1), not where your companion is (her: the circles she fills, r: its own
       half width): a few tries, then the last one (school() keeps it off her on the way) */
    function target3(L, rnd, her, r) {
        rnd = rnd || Math.random; const hs = Array.isArray(her) ? her : her ? [her] : []; let t = null;
        for (let k = 0; k < 6; k++) { t = [L.x0 + rnd() * (L.x1 - L.x0), L.y0 + rnd() * (L.y1 - L.y0), L.d0 + rnd() * (L.d1 - L.d0)]; if (!hs.some(h => h && Math.hypot(t[0] - h.x, t[1] - h.y) < (+h.r || 0) + (+r || 0))) break; }
        return t;
    }
    /* how big one is on the screen: half its body height and half its width in half screen heights. tall = its form's height as your
       companion's would be drawn (jelly-home.js K.TALL), k = how much smaller the screen makes her (1 on a phone) */
    function size3(tall, d, k) { const h = (+tall || 0.58) * (k > 0 ? k : 1) * HER_D / Math.max(HER_D, +d || HER_D); return { h: h / 2, w: h * 0.36 }; }
    /* they keep apart, and off your companion: list = [{ p: [x, y, d], r (its half width, half screen heights) }], her = the circles
       she fills ({ x, y, r }: her head, her body; one, a list or null), dt seconds -> the push for each, [dx, dy] (a gentle shove,
       never a jump) */
    function school(list, her, dt) {
        const out = list.map(() => [0, 0]), k = Math.min(1, Math.max(0, +dt || 0) * 1.6);
        for (let a = 0; a < list.length; a++) {
            const A = list[a];
            for (let b = a + 1; b < list.length; b++) {
                const B = list[b], need = (A.r + B.r) * 1.15; let dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1]; const d = Math.hypot(dx, dy);
                if (d >= need) continue;
                if (d < 1e-4) { dx = (a % 2 ? 1 : -1); dy = 0.3; } else { dx /= d; dy /= d; }
                const push = (need - d) * 0.5 * k; out[a][0] -= dx * push; out[a][1] -= dy * push; out[b][0] += dx * push; out[b][1] += dy * push;
            }
            (Array.isArray(her) ? her : her ? [her] : []).forEach(h => {
                if (!h || !isFinite(h.x)) return;
                const need = (+h.r || 0) + A.r * 1.1; let dx = A.p[0] - h.x, dy = A.p[1] - h.y; const d = Math.hypot(dx, dy);
                if (d < need) { if (d < 1e-4) { dx = a % 2 ? 1 : -1; dy = 0.5; } else { dx /= d; dy /= d; } const push = (need - d) * k * 1.5; out[a][0] += dx * push; out[a][1] += dy * push; }
            });
        }
        return out;
    }
    /* which one a touch at (x, y) is for: list = [{ id, p, hw, hh }] (half sizes, half screen heights), the nearest to the eye first;
       never one that hides behind your companion (her = her head { x, y, r }): a touch there is hers. A small one is as easy to hit
       as a 44 px button (min = half of that in half screen heights) */
    function hit3(list, x, y, her, min) {
        if (her && isFinite(her.x) && Math.hypot(x - her.x, y - her.y) <= (+her.r || 0)) return '';
        let best = '', bd = Infinity; min = +min || 0;
        (list || []).forEach(o => { const hw = Math.max(min, o.hw), hh = Math.max(min, o.hh), dx = (x - o.p[0]) / hw, dy = (y - o.p[1]) / hh; if (dx * dx + dy * dy <= 1 && o.p[2] < bd) { bd = o.p[2]; best = o.id; } });
        return best;
    }

    const api = { KEY, KINDS, MAX, MAX_FAMILY, MAX_ASK, DAY_CAP, FEEL, SIZE, NEAR, VISIT, LANGS, T, t, li, isUid, name, fresh, parse, setRel, relOf, askIds, visitor, feel, pick, unit, sizeOf, maxFor, behind, nearAt, spot, beside, around, swing, apart, covered,
        TREE_KEY, treeKind, treeMap, HER_D, FOG, SOFT, OPEN, JOLT, side, jolt, DEPTH, SMALLER, FAR, back, MAX3D, max3d, fog, lane, rest3, target3, size3, school, hit3 };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiFriendsAquariumCore = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
