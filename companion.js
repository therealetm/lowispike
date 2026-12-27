/* LOWiSPIKE companion evolution, DOM layer (Oct 15, 2026). Pure logic in companion-core.js.
   - Misty's cell (LowiHerbTamagotchi.plantHTML after cell-world) gets her fused form: element traits from the star sign,
     body language from the personality type, ten forms from the existing retained herb stage. No XP is awarded here.
   - Reactions: a logged meal or a scanned product makes Misty brace (high spike), nod (medium) or cheer (low spike).
   - Calm glow between meals from lowi_fast_v1 (rises from 3 h, full at 12 h, flat after that).
   - Evolution sheet (button in the herb path sheet; the wardrobe is retired since Oct 15): the forms, what shapes them, optional style picker, share toggle.
   - Friends tree: each friend shows their own published look (profiles.look, a visual-only code); no look -> the old cell.
   Local prefs: localStorage "lowispike.companionprefs.v1" {share, traits, born}. "lowispike.companion.v1" belongs to companion-birth.js
   (the user's own companion: bday, name); BH-007 (Oct 19 2026): writing prefs there wiped it within seconds, so it is only read once, to carry
   over old prefs, and never written here. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiCompanion) return;
    const C = W.LowiCompanionCore;
    if (!C) { console.warn('companion-core missing'); return; }
    const me = D.currentScript || D.querySelector('script[src*="companion.js"]');
    if (!D.getElementById('cfCss')) {
        const l = D.createElement('link'); l.id = 'cfCss'; l.rel = 'stylesheet';
        l.href = me && me.getAttribute('src') ? me.getAttribute('src').replace('companion.js', 'companion.css') : 'companion.css';
        D.head.appendChild(l);
    }
    /* Nov 5 2026: the collectible evolution cards (evo-card.js / .css), loaded beside this file with the same build stamp */
    if (!D.getElementById('evcCss')) {
        const src = me && me.getAttribute('src') ? me.getAttribute('src') : 'companion.js';
        const l = D.createElement('link'); l.id = 'evcCss'; l.rel = 'stylesheet'; l.href = src.replace('companion.js', 'evo-card.css'); D.head.appendChild(l);
        if (!W.LowiEvoCard) { const s = D.createElement('script'); s.id = 'evcJs'; s.src = src.replace('companion.js', 'evo-card.js'); s.async = true; D.head.appendChild(s); }
    }
    const KEY = 'lowispike.companionprefs.v1', BIRTH_KEY = 'lowispike.companion.v1', FKEY = 'lowispike.friendlooks.v1';
    const RM = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const lang = () => { try { return (W.LowiLang.get() || 'de').slice(0, 2); } catch (e) { return (H.lang || 'de').slice(0, 2); } };
    const L = (en, de, es) => ({ de, es }[lang()] || en);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    function prefs() {
        let p = read(KEY, null);
        if (!p) { const o = read(BIRTH_KEY, {}) || {}; p = o.bday ? {} : o; } /* old prefs carried over; a birth record is not prefs */
        return { share: p.share !== false, traits: p.traits !== false, born: +p.born || 0 };
    }
    function savePrefs(p) { write(KEY, { share: !!p.share, traits: !!p.traits, born: +p.born || 0 }); }
    const HT = () => W.LowiHerbTamagotchi, R2 = () => W.LowiR2 || {};
    const S = () => { try { return R2().S && R2().S() || null; } catch (e) { return null; } };

    /* the companion's own seed: first recorded action (or first time seen), kept apart from the user's birthday */
    function seed() {
        const p = prefs();
        if (!p.born) {
            let t = 0;
            try { const s = S(), led = s && Array.isArray(s.ledger) ? s.ledger : []; led.forEach(e => { const x = +(e && (e.ts || e.t || e.at)) || 0; if (x > 0 && (!t || x < t)) t = x; }); } catch (e) { }
            p.born = t || Date.now(); savePrefs(p);
        }
        /* 19 Dec 2026 (her-needs.js): a companion born after one died is the next generation and looks a bit different: the same
           sign and colours, another seed. Generation 0 (everyone until then) is the seed itself. */
        let gen = 0; try { gen = (W.LowiHerNeeds && W.LowiHerNeeds.gen && W.LowiHerNeeds.gen()) | 0; } catch (e) { gen = 0; }
        const sd = Math.floor(p.born / 1000) % 65536, V = W.LowiHerNeedsCore;
        return gen > 0 && V && V.variantSeed ? V.variantSeed(sd, gen) : sd;
    }
    function cur() { try { return HT() && HT().current ? HT().current() : null; } catch (e) { return null; } }
    function model() { const c = cur(); return c ? (c.m && c.m.profile ? c.m : c.profile ? c : null) : null; }
    function myGenome(m) {
        m = m && m.profile ? m : model();
        if (!m) return null;
        return C.genome(m.profile, m.index | 0, seed());
    }

    /* ---------- Misty's form inside the cell ---------- */
    function wrap() {
        const T = HT();
        if (!T || !T.plantHTML || !T.plantHTML.cell) return false;
        if (T.plantHTML.cf) return true;
        const prev = T.plantHTML;
        const fn = function (m, size, p, opts) {
            const out = prev.apply(this, arguments);
            if (opts && opts.crop) return out;
            try {
                if (!prefs().traits) return out;
                const g = myGenome(m && m.profile ? m : null);
                if (opts && opts.cfStage != null && g) g.st = C.clampStage(opts.cfStage);
                return C.apply(out, g);
            } catch (e) { return out; }
        };
        Object.keys(prev).forEach(k => { try { fn[k] = prev[k]; } catch (e) { } });
        fn.cell = true; fn.cf = true; fn.original = prev;
        T.plantHTML = fn;
        repaint();
        return true;
    }
    /* spirit.js paints Home's creature only when its signature changes: paint it once more through the wrapper */
    function repaintHome() {
        try {
            const T = HT(), c = D.querySelector('.sp-creature');
            if (!c || !T || !T.current) return;
            const x = T.current(), svg = c.querySelector('svg.tmg-plant');
            const dim = svg && svg.classList.contains('lh-droopy');
            c.innerHTML = T.plantHTML(Object.assign({}, x.m, dim ? { dim: true, mood: 'droopy' } : {}), 'hero', x.p);
        } catch (e) { }
    }
    function repaint() { try { HT() && HT().refresh && HT().refresh(); } catch (e) { } try { W.LowiCell && LowiCell.render && LowiCell.render(true); } catch (e) { } repaintHome(); }
    let tries = 0;
    (function retry() { if (wrap() || ++tries > 60) return; setTimeout(retry, 500); })();
    W.addEventListener('lowi:boot-ready', wrap);

    /* ---------- reactions ---------- */
    let rx = null, rxT = 0;
    const LINES = {
        brace: [['Oh! Sugar wave incoming. I\'m bracing, we\'ve got this.', 'Oh! Zuckerwelle im Anflug. Ich mach mich bereit, wir schaffen das.', '¡Oh! Viene una ola de azúcar. Me preparo, podemos con ella.'],
            ['Uh-oh, that one\'s a sugar wave. Your call, I\'ll be ready.', 'Oh oh, das ist eine Zuckerwelle. Du entscheidest, ich bin bereit.', 'Uy, eso es una ola de azúcar. Tú decides, yo estaré lista.']],
        okay: [['Okay, that works. Steady does it.', 'Okay, das passt. Schön gleichmäßig.', 'Vale, eso funciona. Con calma.'],
            ['Not bad. There\'s a calmer pick nearby.', 'Nicht schlecht. Es gibt was Ruhigeres daneben.', 'No está mal. Hay algo más tranquilo cerca.']],
        cheer: [['Yes! Let\'s go!', 'Jaaa! Los geht\'s!', '¡Sí! ¡Vamos!'],
            ['Ooh, good find! Let\'s go!', 'Ooh, guter Fund! Los geht\'s!', '¡Oh, buen hallazgo! ¡Vamos!']]
    };
    function react(v, src) {
        const k = C.reaction(v), now = Date.now();
        const n = C.merge(rx, k, now);
        if (!n || n === rx) return '';
        rx = n;
        H.setAttribute('data-cf-react', n.k);
        clearTimeout(rxT);
        rxT = setTimeout(() => { H.removeAttribute('data-cf-react'); }, 6500);
        const line = LINES[n.k][src === 'scan' ? 1 : 0][({ de: 1, es: 2 }[lang()] || 0)];
        setTimeout(() => { try { W.LowiPraise && LowiPraise.say && LowiPraise.say(line); } catch (e) { } }, src === 'scan' ? 1200 : 1600);
        return n.k;
    }
    D.addEventListener('lowi:meal-logged', e => { const d = e && e.detail || {}; if (d.lvl) react(d.lvl, 'meal'); });
    W.addEventListener('lowi:meal-logged', e => {
        const d = e && e.detail || {};
        let v = d.lvl || '';
        if (!v) { try { const s = S(), log = s && Array.isArray(s.logs) ? s.logs.find(l => l && l.id === d.id) : null; v = log && W.LowiCell && LowiCell.verdict ? LowiCell.verdict(log) : ''; } catch (e) { } }
        if (v) react(v, 'meal');
    });
    W.addEventListener('lowi:scan-verdict', e => { const d = e && e.detail || {}; if (d.verdict) react(d.verdict, 'scan'); });

    /* ---------- calm glow between meals ---------- */
    let calmNow = 0, hoursNow = null;
    function tickCalm() {
        hoursNow = C.fastHours(read('lowi_fast_v1', null), Date.now());
        const c = C.calm(hoursNow);
        if (c !== calmNow) {
            calmNow = c;
            H.style.setProperty('--cf-calm', String(c));
            if (c > 0) H.setAttribute('data-cf-calm', c >= 1 ? 'full' : 'on'); else H.removeAttribute('data-cf-calm');
        }
    }

    /* ---------- my look, shared with friends only as a visual code ---------- */
    let lookNow = '';
    /* 23 Oct 2026: the look you share carries your companion's chosen name too (companion-core withName), so the Ranking can show it */
    /* Bug hunt Oct 23: the shared name is the one Misty's card shows (BH-006 chain), never the old herb auto name ("Sunny Leaf");
       nothing is shared while it is still the default "Misty", so other phones show the evolution form instead */
    function myName() { const n = companionName(); return n === 'Misty' ? '' : n; }
    function myLook() { const g = myGenome(); return g ? (C.withName ? C.withName(C.encode(g), myName()) : C.encode(g)) : ''; }
    function hookProfile() {
        const R3 = W.LowiR3;
        if (!R3 || R3.profileExtra && R3.profileExtra.cf) return !!R3;
        const prev = R3.profileExtra;
        const fn = function () {
            let o = {};
            try { o = prev ? prev.apply(this, arguments) || {} : {}; } catch (e) { o = {}; }
            o.look = prefs().share && lookNow ? lookNow : null;
            return o;
        };
        fn.cf = true;
        R3.profileExtra = fn;
        return true;
    }
    function syncLook(force) {
        const l = myLook();
        if (!l) return;
        if (l !== lookNow || force) {
            lookNow = l;
            hookProfile();
            try { W.LOWI_CLOUD_X && LOWI_CLOUD_X.pushProfile && LOWI_CLOUD_X.pushProfile(); } catch (e) { }
        }
    }

    /* ---------- friends tree: their own companions ---------- */
    let looks = read(FKEY, {}) || {}, fetchedAt = 0, fetching = false;
    async function fetchLooks(uids) {
        if (fetching || !uids.length || Date.now() - fetchedAt < 120000) return;
        const X = W.LOWI_CLOUD_X;
        if (!X || !X.client) return;
        try { const st = X.state(); if (!st || !st.live) return; } catch (e) { return; }
        fetching = true;
        try {
            const sb = await X.client();
            const r = await sb.from('profiles').select('id,look').in('id', uids.slice(0, 60));
            if (!r.error && Array.isArray(r.data)) {
                const next = {};
                r.data.forEach(row => { const g = C.decode(row.look); if (g) next[row.id] = row.look; });
                looks = next; write(FKEY, looks); fetchedAt = Date.now(); paintFriends();
            }
        } catch (e) { } finally { fetching = false; }
    }
    /* Oct 19 old-design purge, round 3: a friend is drawn with the current glass cell (cell-world, the same render as Misty on Home)
       carrying THEIR shared form (element traits, stage), never the old mini-blob with a smile. Ids are made unique per friend so two
       friends on one screen never borrow each other's gradients. The mini-blob is only the last resort before cell-world has loaded. */
    function uniq(svg, key) {
        const k = String(key || 'f').replace(/[^a-z0-9]/gi, '') || 'f', ids = [];
        svg.replace(/\bid="([^"]+)"/g, (_, x) => { ids.push(x); return _; });
        if (!ids.length) return svg;
        const set = new Set(ids);
        return svg.replace(/\bid="([^"]+)"/g, (_, x) => 'id="' + x + '_' + k + '"')
            .replace(/(url\(#|href="#)([^)"]+)/g, (all, a, x) => set.has(x) ? a + x + '_' + k : all);
    }
    /* g = the friend's shared look; null = a friend who shares none: the plain current cell (cell-room tints it to their hue) */
    function friendSVG(g, id) {
        /* 9 Dec 2026 (Emmanuel: "the companions still look like the old design"): every friend is the new body (companion-portrait.js) */
        try { const P = typeof W !== 'undefined' && W && W.LowiPortrait; if (P && P.svg) { const s = P.svg(g || null, id); if (s) return s; } } catch (e) { }
        try {
            const T = HT(), f = T && T.plantHTML, base = f && f.cell ? (f.cf ? f.original : f) : null, c = T && T.current && T.current();
            if (base && c && c.m) {
                const st = g ? C.clampStage(g.st) : 0;
                const out = String(base(Object.assign({}, c.m, { index: st, dim: false, mood: 'happy' }), 'node', Object.assign({}, c.p, { equipment: {} }), { hidden: true, own: false }) || ''); /* own:false: a friend never wears your own companion (Oct 19) */
                const s = g ? C.apply(out, Object.assign({}, g, { st })) : out;
                if (g ? s.indexOf('cf-back') >= 0 : s.indexOf('cw-wall') >= 0) return uniq(s.replace('class="tmg-plant', 'class="cf-friend tmg-plant').replace(/ role="img"/, ' aria-hidden="true"').replace(/ aria-label="[^"]*"/, ''), id);
            }
        } catch (e) { }
        return g ? C.miniSVG(g, id) : '';
    }
    function swap(host, g, id) {
        if (!host || !g) return;
        const old = host.querySelector('svg.cr-fc');
        if (!old) return;
        const code = C.encode(g);
        if (old.getAttribute('data-cf') === code) return;
        const t = D.createElement('div');
        t.innerHTML = friendSVG(g, id);
        const svg = t.firstChild;
        if (!svg) return;
        svg.setAttribute('class', 'cr-fc ' + (svg.getAttribute('class') || '').replace(/\bcf-mini\b/, '').trim() + ' cf-mini cf-el-' + g.el);
        svg.setAttribute('data-cf', code);
        old.replaceWith(svg);
    }
    function paintFriends() {
        const tree = D.querySelector('.cr-treep');
        if (!tree) return;
        const uids = [];
        tree.querySelectorAll('.cr-spot[data-uid]').forEach((b, i) => {
            const uid = b.getAttribute('data-uid'); uids.push(uid);
            const g = C.decode(looks[uid]);
            if (g) { swap(b, g, 'f' + i); b.classList.add('cf-has'); }
        });
        const card = tree.querySelector('.cr-fcard');
        if (card) {
            const b = card.querySelector('[data-uid]'), uid = b && b.getAttribute('data-uid'), g = uid && C.decode(looks[uid]);
            if (g) swap(card, g, 'sel');
        }
        const mine = tree.querySelector('.cr-mine');
        if (mine && prefs().traits && !mine.querySelector('svg.cr-own')) { const g = myGenome(); if (g) swap(mine, g, 'me'); } /* Oct 19: Misty's own cell stays; no mini-blob over her */
        fetchLooks(uids);
    }

    /* ---------- evolution sheet ---------- */
    const V = { ov: null, back: null, msg: '' };
    const AX = [['E', 'I', ['Outgoing', 'Gesellig', 'Sociable'], ['Quiet', 'Ruhig', 'Tranquilo']], ['S', 'N', ['Hands-on', 'Praktisch', 'Práctico'], ['Big picture', 'Ideen', 'Ideas']],
        ['T', 'F', ['Head', 'Kopf', 'Cabeza'], ['Heart', 'Herz', 'Corazón']], ['J', 'P', ['Planner', 'Planer', 'Planificador'], ['Go with the flow', 'Spontan', 'Espontáneo']]];
    const pick3 = a => a[({ de: 1, es: 2 }[lang()] || 0)];
    function curType() { try { const m = model(); return C.normType(m && m.profile && m.profile.personality); } catch (e) { return ''; } }
    function stages() { try { return (W.LOWI_HERB_CONFIG && LOWI_HERB_CONFIG.stages) || null; } catch (e) { return null; } }
    const FALLBACK = [{ xp: 0 }, { xp: 100 }, { xp: 300 }, { xp: 700 }, { xp: 1500 }, { xp: 3000 }, { xp: 4500 }, { xp: 7000 }, { xp: 10000 }, { xp: 14000 }];
    /* Misty's view (Oct 15 evening): tapping Misty opens THIS, the Pokémon route. Her picture is the same render as on Home
       (plantHTML 'hero' through cell-world + the form wrapper, inside the same glass bubble), then XP to the next evolution,
       the six forms drawn with the same render code (locked ones as a soft glow), the optional style picker and sharing. */
    function homeLook() {
        const c = D.querySelector('#spBubble .sp-creature'), svg = c && c.querySelector('svg.tmg-plant');
        return { dim: !!(svg && svg.classList.contains('lh-droopy')), dry: c ? (c.style.getPropertyValue('--sp-dry') || '0') : '0' };
    }
    function heroArt(m, hp) {
        const T = HT(), h = homeLook();
        try { return T.plantHTML(Object.assign({}, m, h.dim ? { dim: true, mood: 'droopy' } : {}), 'hero', hp); } catch (e) { return ''; }
    }
    /* Oct 21 2026: only reached forms are drawn; a locked form showed a mystery orb and ???; since 16 Dec 2026 it is a soft blurred glow in her colour, so evolving stays a reveal */
    function formArt(m, hp, g, i) {
        /* 9 Dec 2026: the six forms are the new body (companion-portrait.js), in her own sign's colours */
        try { const P = W.LowiPortrait; if (P && P.svg && P.FORM_LV && i >= 0 && i < P.FORM_LV.length) { let sg = ''; try { sg = ownSignKey(); } catch (e) { } /* 14 Dec 2026: each of her forms with her own look (P.own: her sign and look code, this form's level) */ if (P.own) return P.own('cfp' + i, { level: P.FORM_LV[i], sign: sg }); return P.svg(null, 'cfp' + i, { level: P.FORM_LV[i], sign: sg }); } } catch (e) { }
        const T = HT();
        try { return T.plantHTML(Object.assign({}, m, { index: i, dim: false, mood: 'happy' }), 'node', hp, { cfStage: i, hidden: true }); } catch (e) { }
        return C.miniSVG(Object.assign({}, g, { st: i }), 'p' + i);
    }
    /* BH-006 name chain (same helper as world-home.js / misty-hub.js): own companion > a typed name > Misty */
    function companionName() { const w = typeof window !== 'undefined' ? window : globalThis; const pick = v => { v = v == null ? '' : String(v).trim(); return v ? v.slice(0, 24) : ''; }; let auto = ''; try { auto = pick(w.LowiHerbIdentity && w.LowiHerbIdentity.autoName && w.LowiHerbIdentity.autoName()); } catch (e) { } const typed = v => { v = pick(v); return v && v !== auto ? v : ''; }; let n = ''; try { const B = w.LowiBirthCompanion; if (B && B.has && B.has()) { const c = B.get(); n = pick(c && c.name); } } catch (e) { } if (!n) try { const t = w.LowiHerbTamagotchi, p = t && t.readPrefs && t.readPrefs(); n = typed(p && p.name); } catch (e) { } if (!n) try { const R = w.LowiR2, s = R && R.S && R.S(); n = typed(s && s.herb && s.herb.name); } catch (e) { } return n || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); }
    function fromCard() { try { return !!Array.from(D.querySelectorAll('#mistyHub')).find(e => !(e.closest && e.closest('.r2-ov.off'))); } catch (e) { return false; } }
    /* 15 Dec 2026 (the owner: "I can't even check where the information about my companion is ... it looked like a Pokemon card"):
       her sign's own colours and words (companion-birth-core SIGNS, the one source; the old herb palette is never used here) */
    function signOf(sign) {
        try { const E = W.LowiEvoCard; if (E && E.signInfo) return E.signInfo(sign, lang()); } catch (e) { }
        try { const B = W.LowiBirthCompanionCore, S = B && B.SIGNS && B.SIGNS[sign]; if (S) return { glyph: S[2], main: S[3], accent: S[4], colour: B.colourName(sign, lang()), label: B.signLabel(sign, lang()) }; } catch (e) { }
        return null;
    }
    /* 15 Dec 2026, third round: no birthday yet = no sign. The stand-in record (companion-birth.js, misty: true) carries Pisces only to
       draw the classic look; her page, cards and evolution show the calm pearl look and "No sign yet" instead. */
    function ownSignKey() { try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); return (c && !c.misty && c.sign) || ''; } catch (e) { return ''; } }
    /* days together: from the day she came to life (her birth record) or her first recorded day, whichever is earlier */
    function daysTogether() {
        let t = 0; try { const r = read(BIRTH_KEY, null); if (r && +r.created > 0) t = +r.created; } catch (e) { }
        const b = prefs().born; if (b > 0 && (!t || b < t)) t = b;
        return t > 0 ? Math.max(1, Math.floor((Date.now() - t) / 864e5) + 1) : 0;
    }
    /* everything her page and her cards show, worked out once */
    function pathData() {
        const m = model(), g = myGenome(m);
        if (!m || !g) return null;
        const nm = companionName();
        const cc = cur(), hp = cc && cc.p ? cc.p : {}, pal = (m.profile && m.profile.palette) || {};
        const PT = W.LowiPortrait, K = W.LowiWorldHomeCore, xp = Math.max(0, Math.round(+m.xp || 0));
        const st = (() => { try { return K.stage(xp, true); } catch (e) { return null; } })();
        const lvNow = st ? st.index + 1 : C.clampStage(m.index) + 1;
        const six = !!(PT && PT.forms && K && K.STAGES);
        const steps0 = six ? PT.forms(lvNow, xp, lv => (K.STAGES[lv - 1] || {}).xp || 0, lang()) : C.path(stages() || FALLBACK, m.xp, m.index, g.el, lang());
        /* 15 Dec 2026 (the owner: one text per form, the same on her card, this list and the evolution moment): evo-card.js DESC */
        const E = W.LowiEvoCard, steps = six && E && E.describe ? steps0.map(s => Object.assign({}, s, { trait: E.describe(s.i, lang()) })) : steps0;
        const ci = six ? Math.max(0, steps.findIndex(x => x.current)) : C.clampStage(m.index);
        const sign = ownSignKey(); let look = ''; try { look = PT && PT.lookOf ? PT.lookOf(g) : ''; } catch (e) { look = ''; }
        return { m, g, nm, hp, pal, xp, st, lvNow, six, steps, ci, sign, look, days: daysTogether(), max: K && K.MAX_LEVEL ? K.MAX_LEVEL : 25 };
    }
    /* 15 Dec 2026, third round (E-man: "On her page I want to see how she grows in one line, small to huge, not the same little ball
       five times"): ONE header for her page and her hub (misty-hub.js uses LowiCompanion.header): her current card as the hero (a tap
       opens it), 'Level N · form' and the XP bar in her sign's colour, the bold XP to the next level, when the next form comes and what
       makes her grow. Under it on her page, her six forms in one row at their true sizes (cell-jelly-3d.js HEIGHT), bottoms aligned. */
    const nfmt = n => { try { return Number(n).toLocaleString({ de: 'de-DE', es: 'es-ES' }[lang()] || 'en-US'); } catch (e) { return String(n); } };
    const RATIO = () => { let H = null; try { H = W.LowiCellJelly && W.LowiCellJelly.HEIGHT; } catch (e) { H = null; } if (!H || H.length !== 6) H = [1.18, 2, 2.52, 2.73, 3.22, 3.62]; return H.map(v => v / H[5]); };
    const cardsOf = pd => ({ steps: pd.steps, nm: pd.nm, fam: '', pal: pd.pal, m: pd.m, hp: pd.hp, g: pd.g, ci: pd.ci, six: pd.six, sign: pd.sign, look: pd.look, lvNow: pd.lvNow, xp: pd.xp, days: pd.days });
    const HUB = { cards: null };
    /* the last word stays with the one before it ("Level 11" never splits over two lines) */
    const nb = t => String(t).replace(/ (\S+)$/, '\u00a0$1');
    function headHTML(pd, o) {
        o = o || {};
        const { m, hp, xp, st, lvNow, six, steps, ci } = pd;
        const sg = signOf(pd.sign), sa = (sg && sg.main) || '#e9edf5', sb = (sg && sg.accent) || '#a9b3c7';
        const PT = W.LowiPortrait, now = steps[ci] || steps[0], nx = steps[ci + 1] || null, nf = nfmt;
        /* 15 Dec 2026, second round (the owner: "it says '8,880 XP to Floramedusa' while the list right under it says ???"): the next
           form is a surprise, so this line only says WHEN it comes; the one bold number is the XP to the next level */
        const nextTxt = !nx ? L('The last form. Keep glowing together.', 'Die letzte Form. Ihr leuchtet weiter zusammen.', 'Su última forma. Sigue brillando contigo.')
            : six && nx.lv ? L('New form at level ' + nx.lv, 'Neue Form bei Level ' + nx.lv, 'Nueva forma en el nivel ' + nx.lv)
            : nx.left > 0 ? L(nx.left + ' XP to ' + nx.name, 'Noch ' + nx.left + ' XP bis ' + nx.name, 'Faltan ' + nx.left + ' XP para ' + nx.name)
                : L('Ready to grow into ' + nx.name, 'Bereit für ' + nx.name, 'Lista para ' + nx.name);
        /* 15 Dec 2026: the bar is her way to the next LEVEL (the next form has its own line under it) */
        const top = lvNow >= pd.max, lvLeft = st && st.next ? Math.max(0, st.left) : 0;
        const pct = top ? 100 : st ? Math.max(0, Math.min(100, Math.round(st.pct * 100))) : (nx ? Math.max(0, Math.min(100, Math.round((xp - now.xp) / Math.max(1, nx.xp - now.xp) * 100))) : 100);
        const lvTxt = top ? L('Top level reached', 'Höchstes Level erreicht', 'Nivel máximo alcanzado') : L(nf(lvLeft) + ' XP to level ' + (lvNow + 1), 'Noch ' + nf(lvLeft) + ' XP bis Level ' + (lvNow + 1), 'Faltan ' + nf(lvLeft) + ' XP para el nivel ' + (lvNow + 1));
        /* the hero: her current card itself (evo-card.js draws it into the slot right after this paints); without the card viewer, her bubble as before */
        const E = W.LowiEvoCard, cardHero = !!(E && E.cardFor && six);
        const heroPic = (PT && PT.own) ? PT.own('cfhero' + (o.where === 'hub' ? 'h' : ''), { level: lvNow, sign: pd.sign }) : heroArt(m, hp);
        const hero = cardHero
            ? '<button type="button" class="cf-cardhero" data-cf="card" data-i="' + ci + '" aria-label="' + esc(L('Open her card: ' + now.name + ', level ' + lvNow, 'Ihre Karte öffnen: ' + now.name + ', Level ' + lvNow, 'Abrir su carta: ' + now.name + ', nivel ' + lvNow)) + '"><span class="cf-cardslot" data-cf-slot="' + ci + '"><span class="cf-cardph" aria-hidden="true">' + heroPic + '</span></span></button>'
            : '<div class="cf-bub" style="--tmg-a:' + esc(pd.pal.a || '#92ddd7') + ';--tmg-b:' + esc(pd.pal.b || '#b8b0ff') + '"><span class="cf-bub-water" aria-hidden="true"></span><span class="cf-bub-herb"><span class="cf-bub-c" style="--sp-dry:' + esc(homeLook().dry) + '">' + heroPic + '</span></span></div>';
        /* her sign, or (no birthday yet) "No sign yet" and one tap to add the birthday */
        const signLine = sg ? '<small class="cf-sub cf-signline"><span class="cf-glyph" aria-hidden="true">' + esc(sg.glyph) + '︎</span> ' + esc(sg.label + (sg.colour ? ' · ' + sg.colour : '')) + '</small>'
            : '<button type="button" class="cf-nosign" data-cf="bday"><span class="cf-glyph" aria-hidden="true">✦︎</span> <span>' + esc(L('No sign yet', 'Noch kein Sternzeichen', 'Aún sin signo')) + '</span> <b>' + esc(L('Add your birthday', 'Geburtstag eintragen', 'Añade tu cumpleaños')) + '</b></button>';
        return '<section class="cf-hero cf-hero2 cf-hd' + (o.where === 'hub' ? ' cf-hd-hub' : '') + '" style="--cs-a:' + esc(sa) + ';--cs-b:' + esc(sb) + '">' + hero + '<div class="cf-hd-tx">' + (o.nameHTML || '') +
            '<b class="cf-fname">' + esc(six ? L('Level ' + lvNow + ' · ' + now.name, 'Level ' + lvNow + ' · ' + now.name, 'Nivel ' + lvNow + ' · ' + now.name) : now.name) + '</b>' + signLine +
            '<i class="cf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(top ? lvTxt : L('XP to level ' + (lvNow + 1), 'XP bis Level ' + (lvNow + 1), 'XP hasta el nivel ' + (lvNow + 1))) + '"><i style="width:' + pct + '%"></i></i>' +
            '<small class="cf-next cf-lvnext"><b>' + esc(nb(lvTxt)) + '</b></small><small class="cf-next cf-formnext">' + esc(nb(six ? nextTxt : nf(xp) + ' XP · ' + nextTxt)) + '</small></div>' +
            '<p class="cf-tiny cf-grow">' + esc(L('She grows with what you do: meals you photograph, Moves, scans. A new form every five levels, and she keeps every form.', 'Sie wächst mit dem, was du tust: fotografierte Mahlzeiten, Moves, Scans. Alle fünf Level eine neue Form, und sie behält jede Form.', 'Crece con lo que haces: comidas que fotografías, Moves, escaneos. Una forma nueva cada cinco niveles, y conserva cada forma.')) + '</p></section>';
    }
    /* 21 Dec 2026, the owner: "where is the Cava shop. It should be where the lvl of cards are. You know? The double tap on
       companion." The two shops that were only on her old page (misty-hub.js) are rows on this page, right under her forms: plants
       for her cave (jelly-garden.js, paid with sunbeams) and her aura (paid with XP). Each opens its own page over this one; its
       Back comes back here. */
    /* the garden shop is a page of its own under this one's layer: this page steps aside while it is up and comes back with its
       Back; when a plant was picked to put down (the garden's plant mode at Home) this page closes, so Home is free */
    let gardenT = 0;
    function gardenOver() {
        if (!V.ov) return; clearInterval(gardenT); V.ov.style.display = 'none'; let n = 0, seen = false;
        gardenT = setInterval(() => {
            const up = !!D.getElementById('jgPage'); if (up) seen = true;
            if (up || (!seen && ++n < 12)) return;
            clearInterval(gardenT); gardenT = 0; if (!V.ov) return;
            let planting = false; try { planting = !!(H.classList.contains('jg-plant') || (W.LowiJellyGarden.state && W.LowiJellyGarden.state().mode)); } catch (e) { }
            if (planting) close(); else { V.ov.style.display = ''; paint('.cf-shop-row[data-k="garden"]'); }
        }, 250);
    }
    /* 22 Dec 2026 (the owner: "We have to make it easier for people to play against someone. When they double tap on the companion ...
       somewhere there I should have to play against friend"): the race page (ride-race.js) had one door, the score card after a ride */
    /* the race page and its waiting room sit under this page's layer: this page steps aside while one of them is up and comes back
       with their Back; when the ride starts, ride-race.js closes it */
    let playT = 0;
    function playOver() {
        if (!V.ov) return; clearInterval(playT); V.ov.style.display = 'none';
        playT = setInterval(() => {
            if (V.ov && (D.getElementById('rrPage') || D.getElementById('rlPage'))) return;
            clearInterval(playT); playT = 0; if (!V.ov) return;
            V.ov.style.display = ''; paint('.cf-shop-row[data-cf="play"]');
        }, 150);
    }
    function playHTML() {
        if (!(W.LowiRideRace && W.LowiRideRace.open)) return '';
        return '<h3 class="cf-path-h cf-shop-h"><span>' + esc(L('Play together', 'Zusammen spielen', 'Jugar juntos')) + '</span></h3><div class="cf-shop cf-play"><button type="button" class="cf-shop-row" data-cf="play">' +
            '<svg class="cf-shop-i" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h13l-2.5 4.5L18 13H5"/></svg>' +
            '<span class="cf-shop-tx"><b>' + esc(L('Play against a friend', 'Gegen einen Freund spielen', 'Jugar contra un amigo')) + '</b><small>' + esc(L('Pick a friend, ride at the same time', 'Freund aussuchen, gleichzeitig fahren', 'Elige a un amigo y corred a la vez')) + '</small></span><span class="cf-shop-go" aria-hidden="true">\u203a</span></button></div>';
    }
    function shopHTML() {
        const G = W.LowiJellyGarden, M = W.LowiMistyHub, rows = [];
        const nf = n => { try { return Number(n).toLocaleString(lang()); } catch (e) { return String(n); } };
        const ico = d => '<svg class="cf-shop-i" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
        const row = (k, i, t, sub) => '<button type="button" class="cf-shop-row" data-cf="shop" data-k="' + k + '">' + i + '<span class="cf-shop-tx"><b>' + esc(t) + '</b><small>' + esc(sub) + '</small></span><span class="cf-shop-go" aria-hidden="true">›</span></button>';
        let beams = null; try { const st = G && G.state && G.state(); beams = st && st.balance != null ? st.balance : (st && st.st && G.balance ? G.balance(st.st) : null); } catch (e) { beams = null; }
        if (G && G.open) rows.push(row('garden', ico('<path d="M12 21v-8"/><path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7z"/><path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z"/>'), L('Plants for her cave', 'Pflanzen für ihre Höhle', 'Plantas para su cueva'),
            beams != null ? L('You have ' + nf(beams) + (beams === 1 ? ' sunbeam' : ' sunbeams') + ' to spend', 'Du hast ' + nf(beams) + (beams === 1 ? ' Sonnenstrahl' : ' Sonnenstrahlen') + ' zum Ausgeben', 'Tienes ' + nf(beams) + (beams === 1 ? ' rayo de sol' : ' rayos de sol') + ' para gastar') : L('Paid with sunbeams', 'Bezahlt mit Sonnenstrahlen', 'Se pagan con rayos de sol')));
        if (M && M.openAura) rows.push(row('aura', ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'), L('Aura', 'Aura', 'Aura'), L('A glow around her, paid with XP', 'Ein Leuchten um sie, bezahlt mit XP', 'Un brillo a su alrededor, pagado con XP')));
        if (!rows.length) return '';
        return '<h3 class="cf-path-h cf-shop-h"><span>' + esc(L('Cave shop', 'Höhlen-Shop', 'Tienda de la cueva')) + '</span></h3><div class="cf-shop">' + rows.join('') + '</div>';
    }
    /* the shared header, for her hub (misty-hub.js): o = { where: 'hub', nameHTML } */
    function header(o) {
        try { const pd = pathData(); if (!pd) return ''; HUB.cards = cardsOf(pd); return headHTML(pd, Object.assign({ where: 'hub' }, o || {})); } catch (e) { return ''; }
    }
    /* her six forms in one row: small to big, at their true relative heights, bottoms on one line, a small arrow between. Reached: her
       picture (3D, drawn after paint by fillLine); now: "Now"; sealed: a soft glow in her colour the size of that form (blurred, no part to read), "Level 15" under */
    function litSvg(sa) {
        /* 16 Dec 2026 (the owner: "we're revealing a little bit too much when it comes to the shape ... a bit more mysterious. Blurring
           it, so they see a little bit but not too much"): without 3D a locked form is the same soft glow as with 3D: only her shape
           is used (every pixel in or out, so nothing of her face shows), filled with her colour and blurred by a share of her own size
           (a wide light, a soft body of light, a bright heart); no crown, wing or petal can be read (one filter for the page) */
        return '<svg class="cf-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="cfLit" x="-60%" y="-60%" width="220%" height="220%" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">' +
            '<feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="discrete" tableValues="0 1 1 1 1 1"/></feComponentTransfer>' +
            '<feFlood flood-color="' + esc(sa) + '" result="c"/><feComposite in="c" in2="a" operator="in" result="o"/>' +
            '<feGaussianBlur in="o" stdDeviation=".11" result="wide"/><feComponentTransfer in="wide" result="aura"><feFuncA type="linear" slope=".55"/></feComponentTransfer>' +
            '<feGaussianBlur in="o" stdDeviation=".06" result="body"/>' +
            '<feFlood flood-color="#fff" flood-opacity=".45" result="w"/><feMorphology in="a" operator="erode" radius=".05" result="in"/><feComposite in="w" in2="in" operator="in" result="h0"/><feGaussianBlur in="h0" stdDeviation=".09" result="heart"/>' +
            '<feMerge><feMergeNode in="aura"/><feMergeNode in="body"/><feMergeNode in="heart"/></feMerge></filter></svg>';
    }
    function lineHTML(pd) {
        const { m, hp, g, six, steps } = pd, R = RATIO(), n = steps.length;
        const cardLbl = (s, i) => s.reached ? L('Open card: Form ' + (i + 1) + ', ' + s.name, 'Karte öffnen: Form ' + (i + 1) + ', ' + s.name, 'Abrir carta: forma ' + (i + 1) + ', ' + s.name)
            : L('Open sealed card: Form ' + (i + 1), 'Versiegelte Karte öffnen: Form ' + (i + 1), 'Abrir carta sellada: forma ' + (i + 1)) + (six && s.lv ? L(', level ' + s.lv, ', Level ' + s.lv, ', nivel ' + s.lv) : '');
        const items = steps.map((s, i) => {
            const k = R[Math.max(0, Math.min(5, six ? i : Math.round(i * 5 / Math.max(1, n - 1))))];
            const lab = s.current ? '<em class="cf-evo-now">' + esc(L('Now', 'Jetzt', 'Ahora')) + '</em>' : '<small class="cf-evo-lv">' + esc(six && s.lv ? L('Level ', 'Level ', 'Nivel ') + s.lv : nfmt(s.xp) + ' XP') + '</small>';
            return (i ? '<i class="cf-evo-ar" aria-hidden="true">›</i>' : '') + '<div class="cf-evo-f' + (s.reached ? ' on' : ' cf-locked') + (s.current ? ' cur' : '') + '" role="listitem" style="--k:' + k.toFixed(3) + '"' + (s.current ? ' aria-current="step"' : '') + '>' +
                '<button type="button" class="cf-cardbtn" data-cf="card" data-i="' + i + '" aria-label="' + esc(cardLbl(s, i)) + '"><span class="cf-evo-pic" data-cf-evo="' + s.i + '" data-cf-on="' + (s.reached ? 1 : 0) + '">' +
                (s.reached ? '<span class="cf-sm">' + formArt(m, hp, g, s.i) + '</span>' : '<span class="cf-sm cf-sil" aria-hidden="true">' + formArt(m, hp, g, s.i) + '</span>') + '</span></button>' + lab + '</div>';
        }).join('');
        return '<div class="cf-evo" role="list" aria-label="' + esc(L('Her forms, small to big', 'Ihre Formen, von klein bis groß', 'Sus formas, de pequeña a grande')) + '">' + items + '</div>';
    }
    function sheetHTML() {
        const p = prefs();
        /* Nov 5 2026 (Misty sheet plan, phase 1): opened from Misty's card, this panel is a child screen: its button goes back to
           the card ("‹ Misty"), never a close. The app's bottom button shows it as Back with the name (bottom-close.js data-bx-label). */
        const hubNm = fromCard() ? companionName() : '';
        const xBtn = hubNm
            ? '<button type="button" class="cf-x cf-x-back" data-cf="close" data-bx-label="' + esc(hubNm) + '" aria-label="' + esc(L('Back to ' + hubNm, 'Zurück zu ' + hubNm, 'Volver a ' + hubNm)) + '">‹ ' + esc(hubNm) + '</button>'
            /* 9 Dec 2026 (LS-NO-POPUPS-2): the card is a page (sheet-page.css); its close is Back, top left */
            : '<button type="button" class="cf-x cf-x-back" data-cf="close" aria-label="' + esc(L('Back', 'Zurück', 'Atrás')) + '">‹</button>';
        const pd = pathData();
        if (!pd) return '<div class="cf-panel cf-misty" role="dialog" aria-modal="true" aria-label="' + esc(companionName()) + '"><header class="cf-head"><h2>' + esc(companionName()) + '</h2>' + xBtn + '</header><div class="cf-scroll"><p>' + esc(L('Your companion is still waking up.', 'Dein Begleiter wacht gerade auf.', 'Tu compañero se está despertando.')) + '</p></div></div>';
        const { steps, six } = pd;
        /* Bug hunt Oct 23: the title is the same name Misty's card shows (BH-006 chain), never the old herb auto name ("Sunny Leaf") */
        const nm = companionName();
        const t = curType();
        const sg = signOf(pd.sign), sa = (sg && sg.main) || '#e9edf5', sb = (sg && sg.accent) || '#a9b3c7';
        /* 9 Dec 2026 (Emmanuel: her look still said "Tide Drifter", "Form 4 of 10"): her six forms from his Cell Jellyfish Leveling
           Path (Jellybud to Aurora Medusa since 14 Dec 2026, levels 1, 5, 10, 15, 20, 25: companion-portrait.js forms), each drawn as the new
           body. The old ten-form path (companion-core path) stays only where the portraits are missing. */
        const evo = { E: [] };
        const found = steps.filter(s => s.reached).length;
        /* Nov 5 2026 (Eman: "each evolution tappable, view it as a card and save it as a picture"): every form opens its card */
        V.cards = cardsOf(pd);
        const sel = V.pend || (t ? t.split('') : ['', '', '', '']);
        const typeBtns = AX.map((a, i) => '<div class="cf-ax" role="group">' + [0, 1].map(j => '<button type="button" data-cf="ax" data-i="' + i + '" data-v="' + a[j] + '" aria-pressed="' + (sel[i] === a[j]) + '">' + esc(pick3(a[2 + j])) + '</button>').join('') + '</div>').join('');
        const litDefs = litSvg(sa);
        return '<div class="cf-panel cf-misty" role="dialog" aria-modal="true" aria-labelledby="cfTitle" style="--cs-a:' + esc(sa) + ';--cs-b:' + esc(sb) + '"><header class="cf-head"><h2 id="cfTitle">' + esc(nm) + '</h2>' + xBtn + '</header><div class="cf-scroll">' +
            headHTML(pd, { where: 'page' }) + litDefs +
            '<h3 class="cf-path-h"><span>' + esc(six ? L('Her forms', 'Ihre Formen', 'Sus formas') : L('Evolution path', 'Entwicklungsweg', 'Camino de evolución')) + '</span><small>' + esc(L(found + ' of ' + steps.length + ' discovered', found + ' von ' + steps.length + ' entdeckt', found + ' de ' + steps.length + ' descubiertas')) + '</small></h3>' +
            lineHTML(pd) + '<p class="cf-cardhint">' + esc(L('Tap a form to see its card and save it as a picture.', 'Tippe auf eine Form, um ihre Karte zu sehen und als Bild zu speichern.', 'Toca una forma para ver su carta y guardarla como imagen.')) + '</p>' +
            playHTML() +   /* 22 Dec 2026: play against a friend, first thing under her cards */
            shopHTML() +   /* 21 Dec 2026: the cave shop sits here, under her cards */
            (W.LowiHerNeeds && W.LowiHerNeeds.beforeHTML ? W.LowiHerNeeds.beforeHTML() : '') +   /* 19 Dec 2026: who came before her */
            (evo.E.length ? '<p class="cf-tiny cf-evo-more">' + esc(L('More evolutions at level ' + evo.E.join(', ') + '.', 'Weitere Entwicklungen bei Level ' + evo.E.join(', ') + '.', 'Más evoluciones en el nivel ' + evo.E.join(', ') + '.')) + '</p>' : '') +
            '<details class="cf-pick"' + (V.pickOpen ? ' open' : '') + '><summary>' + esc(L('Style (optional)', 'Stil (optional)', 'Estilo (opcional)')) + (t ? '<span class="cf-pick-t">' + esc(t) + '</span>' : '') + '</summary>' + typeBtns +
            '<p class="cf-tiny">' + esc(L('Only changes how your companion looks and talks. Not a test or a diagnosis.', 'Ändert nur, wie dein Begleiter aussieht und spricht. Kein Test, keine Diagnose.', 'Solo cambia cómo se ve y habla tu compañero. No es un test ni un diagnóstico.')) + '</p>' + (t ? '<button type="button" class="cf-link" data-cf="clear">' + esc(L('Remove style', 'Stil entfernen', 'Quitar estilo')) + '</button>' : '') +
            '<label class="cf-row"><input type="checkbox" data-cf="traits"' + (p.traits ? ' checked' : '') + '><span>' + esc(L('Show evolved traits', 'Entwicklungsmerkmale zeigen', 'Mostrar rasgos evolucionados')) + '</span></label></details>' +
            '<label class="cf-row"><input type="checkbox" data-cf="share"' + (p.share ? ' checked' : '') + '><span>' + esc(L('Friends see my companion', 'Freunde sehen meinen Begleiter', 'Mis amigos ven a mi compañero')) + '<small>' + esc(L('Only the look is shared, never your birthday, sign or type.', 'Geteilt wird nur das Aussehen, nie Geburtstag, Sternzeichen oder Typ.', 'Solo se comparte el aspecto, nunca tu cumpleaños, signo o tipo.')) + '</small></span></label>' +
            (V.msg ? '<p class="cf-note" role="status">' + esc(V.msg) + '</p>' : '') + '</div></div>';
    }
    /* 15 Dec 2026: her current card, drawn into the hero now (a copy of the card the viewer shows, so opening it is instant) */
    function fillHero(root, c) {
        root = root || V.ov; c = c || V.cards;
        const E = W.LowiEvoCard, slot = root && root.querySelector('[data-cf-slot]');
        if (!E || !E.cardFor || !c || !slot) return false;
        const d = cardData(c), f = d.forms[+slot.getAttribute('data-cf-slot') | 0]; if (!f) return false;
        const w = Math.min(1080, Math.round((slot.clientWidth || 240) * Math.min(3, W.devicePixelRatio || 2)));
        const r = E.cardFor(f, d, w); if (!r || !r.canvas) return false;
        const put = cv => { if (!cv || !slot.isConnected) return; cv.className = 'cf-cardcv'; slot.textContent = ''; slot.appendChild(cv); slot.classList.add('on'); };
        put(r.canvas);
        if (r.ready && !r.three && r.again) r.ready.then(() => { try { put(r.again()); } catch (e) { } });
        return true;
    }
    /* her forms in the row as 3D pictures (evo-card.js shot: the same body as Home and her cards), cropped to her, kept per sign and look;
       a sealed form is a soft glow in her colour made from that form's shape (secret()). Without 3D the companion pictures stay. */
    const PICS = new Map();
    function crop(cv) {
        try {
            const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            if (x1 < 0) return null;
            const c = D.createElement('canvas'); c.width = x1 - x0 + 3; c.height = y1 - y0 + 3; c.getContext('2d').drawImage(cv, x0 - 1, y0 - 1, c.width, c.height, 0, 0, c.width, c.height); return c;
        } catch (e) { return null; }
    }
    function formPic(f, sign, look, sil) {
        const key = f + '|' + sign + '|' + look + (sil ? '|sil' : ''); if (PICS.has(key)) return PICS.get(key);
        const E = W.LowiEvoCard; if (!E || !E.shot) return null;
        let r = null; try { r = E.shot(f, { sign, look, w: 260, h: 320, pad: 0.02, sil: !!sil }); } catch (e) { r = null; }
        const c = r && r.canvas ? crop(r.canvas) : null; if (!c) return null;   /* never kept when 3D is not there yet: it may come later */
        PICS.set(key, c); if (PICS.size > 24) PICS.delete(PICS.keys().next().value);
        return c;
    }
    /* a locked form (16 Dec 2026, the owner: "a bit more mysterious. Blurring it, so they see a little bit but not too much"): a soft
       glow in her colour, made once from her shape alone (evo-card.js mist: her picture without her soft lights, shot o.sil; no face,
       no part to read). The glow is bigger than her on every side, so its picture is scaled up (--ms) and she keeps her true size. */
    function secret(src, lit, f) {
        try { const E = W.LowiEvoCard; return E && E.mist ? E.mist(src, Math.round(src.width / 2), Math.round(src.height / 2), lit, { seed: 31 + f * 17, sparks: 5 }) : null; } catch (e) { return null; }
    }
    function fillLine(root, c) {
        root = root || V.ov; c = c || V.cards;
        const row = root && root.querySelector('.cf-evo'); if (!row || !c) return false;
        const sg = signOf(c.sign), lit = (sg && sg.main) || '#e9edf5', asp = [];
        row.querySelectorAll('[data-cf-evo]').forEach(sp => {
            const f = +sp.getAttribute('data-cf-evo') | 0, on = sp.getAttribute('data-cf-on') === '1', src = c.six ? formPic(f, c.sign, c.look, !on) : null;
            if (!src) { asp.push(0.8); return; }
            let cv = null;
            if (on) { cv = D.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); }
            else { cv = secret(src, lit, f); if (!cv) { asp.push(0.8); return; } cv.style.setProperty('--ms', (cv.height / Math.max(1, cv.__h)).toFixed(3)); }
            cv.className = 'cf-evo-cv' + (on ? '' : ' cf-evo-sil'); cv.setAttribute('aria-hidden', 'true');
            sp.textContent = ''; sp.appendChild(cv); sp.classList.add('cf-evo-3d'); asp.push(src.width / Math.max(1, src.height));
        });
        sizeLine(row, asp);
        return true;
    }
    /* the room for the six forms: the row without its side padding (the padding is where the glow of a sealed form may spill) */
    function rowWidth(row) { let pd = 0; try { const cs = W.getComputedStyle(row); pd = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0); } catch (e) { pd = 0; } return Math.max(120, (row.clientWidth || 300) - pd); }
    /* the tallest form gets the most height the row allows: all six (with their arrows) fit the width, none is squeezed */
    function sizeLine(row, asp) {
        const R = RATIO(), items = row.querySelectorAll('.cf-evo-f'), wd = rowWidth(row), ar = 12 * Math.max(0, items.length - 1), min = 36;
        let h = 112;
        for (; h > 40; h -= 2) { let sum = ar; items.forEach((it, k) => { const kk = +it.style.getPropertyValue('--k') || R[Math.min(5, k)]; sum += Math.max(min, (asp[k] || 0.8) * h * kk); }); if (sum <= wd) break; }
        row.style.setProperty('--hmax', h + 'px');
        items.forEach((it, k) => { const kk = +it.style.getPropertyValue('--k') || R[Math.min(5, k)]; it.style.setProperty('--w', Math.max(min, Math.round((asp[k] || 0.8) * h * kk)) + 'px'); });
    }
    /* the header in her hub (misty-hub.js): her card into the hero; a no-op where there is no header */
    function headerFill(root) { try { return fillHero(root, HUB.cards); } catch (e) { return false; } }
    function paint(focusSel) {
        if (!V.ov) return;
        const sc = V.ov.querySelector('.cf-scroll'), top = sc ? sc.scrollTop : 0;
        V.ov.innerHTML = sheetHTML();
        try { fillHero(); } catch (e) { }
        try { fillLine(); } catch (e) { }
        const sc2 = V.ov.querySelector('.cf-scroll'); if (sc2) sc2.scrollTop = top;
        const f = focusSel && V.ov.querySelector(focusSel);
        if (f && f.focus) f.focus({ preventScroll: true });
    }
    function open() {
        if (V.ov) return V.ov;
        tickCalm();
        V.back = D.activeElement; V.msg = ''; V.pickOpen = !!V.pend; /* Oct 28: a half-picked style survives a close (swipe, X, back) */
        V.ov = D.createElement('div');
        V.ov.className = 'cf-ov';
        D.body.appendChild(V.ov);
        paint();
        const x = V.ov.querySelector('.cf-x'); x && x.focus({ preventScroll: true });
        return V.ov;
    }
    function close() {
        if (!V.ov) return;
        V.ov.remove(); V.ov = null;
        const b = V.back; if (b && b.focus && D.contains(b)) b.focus({ preventScroll: true });
    }
    function refreshAll() { repaint(); syncLook(); paintFriends(); }
    function setType(t) { try { if (W.LowiHerbIdentity && LowiHerbIdentity.setType) { LowiHerbIdentity.setType(t); return true; } } catch (e) { } return false; }
    D.addEventListener('click', e => {
        const t = e.target && e.target.closest ? e.target.closest('[data-cf]') : null;
        if (t && t.getAttribute('data-cf') === 'open') { e.preventDefault(); open(); return; }
        if (t && t.getAttribute('data-cf') === 'bday') { e.preventDefault(); askBday(); return; }
        if (t && t.getAttribute('data-cf') === 'card' && !(V.ov && V.ov.contains(t)) && t.closest && t.closest('#mistyHub')) { e.preventDefault(); hubCard(+t.getAttribute('data-i'), t); return; }
        if (!V.ov) return;
        if (e.target === V.ov) { dismiss(); return; }   /* Nov 5 2026: over Misty's card, back to the card (R2.back), never out of both */
        if (!t || !V.ov.contains(t)) return;
        const a = t.getAttribute('data-cf');
        if (a === 'close') dismiss();
        else if (a === 'card') openCard(+t.getAttribute('data-i'), t);
        else if (a === 'play') { try { W.LowiRideRace.open(); playOver(); } catch (x) { } }
        else if (a === 'shop') { const k = t.getAttribute('data-k'); try { if (k === 'garden') W.LowiJellyGarden.open(); else if (k === 'aura') W.LowiMistyHub.openAura(); } catch (x) { } if (k === 'garden') gardenOver(); }
        else if (a === 'ax') {
            const i = +t.getAttribute('data-i'), v = t.getAttribute('data-v');
            V.pickOpen = true;
            const arr = V.pend || (curType() || '????').split('');
            arr[i] = v;
            const cur = arr.join('');
            if (C.normType(cur)) { setType(cur); V.pend = null; V.msg = L('Style saved. Look at your companion.', 'Stil gespeichert. Schau dir deinen Begleiter an.', 'Estilo guardado. Mira a tu compa\u00f1ero.'); refreshAll(); }
            else { V.pend = arr; V.msg = L('Pick one in each row.', 'W\u00e4hle in jeder Zeile eins.', 'Elige uno en cada fila.'); }
            paint('[data-cf="ax"][data-i="' + i + '"][data-v="' + v + '"]');
        } else if (a === 'clear') { setType(''); V.pend = null; V.msg = ''; refreshAll(); paint('.cf-pick summary'); }
    });
    D.addEventListener('change', e => {
        if (!V.ov) return;
        const t = e.target;
        if (!t || !V.ov.contains(t)) return;
        const a = t.getAttribute('data-cf'), p = prefs();
        if (a === 'traits') { p.traits = !!t.checked; savePrefs(p); refreshAll(); paint('[data-cf="traits"]'); }
        else if (a === 'share') { p.share = !!t.checked; savePrefs(p); syncLook(true); V.msg = p.share ? L('Friends can see your companion again.', 'Freunde sehen deinen Begleiter wieder.', 'Tus amigos vuelven a ver a tu compañero.') : L('Your companion is hidden from friends now.', 'Dein Begleiter ist jetzt für Freunde verborgen.', 'Tu compañero ahora está oculto para tus amigos.'); paint('[data-cf="share"]'); }
    });
    /* Oct 28 2026 (slim structure batch 1, "one back press returns to where you came from"): opened from the companion card, Escape /
       back steps back to the card instead of closing both. R2 adopted this panel over the card, so R2.back closes it and brings
       the card back; without a card under it, it simply closes. */
    /* Nov 5 2026: one form's collectible card (evo-card.js). Read-only: the same path data and art the sheet just drew */
    /* 15 Dec 2026: the cards get her sign (frame and foil in its colours), her look (the same body as Home), her level, XP and days together */
    function cardData(c) {
        const forms = c.steps.map((s, k) => ({ i: s.i, n: k + 1, lv: c.six ? s.lv : undefined, to: c.six ? (c.steps[k + 1] ? c.steps[k + 1].lv - 1 : 25) : undefined, name: s.name, trait: s.trait, xp: s.xp, left: s.left, reached: !!s.reached, current: !!s.current, next: k === c.ci + 1 }));
        return { forms, total: c.steps.length, owner: c.nm, fam: c.fam, sign: c.sign || '', look: c.look || '', level: c.lvNow, xp: c.xp, days: c.days, lang: lang(), art: k => formArt(c.m, c.hp, c.g, k) };
    }
    function openCard(i, btn) {
        const c = V.cards, E = W.LowiEvoCard;
        if (!c || !E || !E.open) return false;
        /* Back goes one step: to this page, which carries her name */
        return E.open(Object.assign(cardData(c), { start: i, back: btn, backTo: c.nm }));
    }
    /* her card straight from somewhere else (the evolution moment): Back closes it and you are where you were (Home) */
    function card(i) {
        const E = W.LowiEvoCard; if (!E || !E.open) return false;
        const pd = pathData(); if (!pd) return false;
        const c = cardsOf(pd);
        const k = i == null ? pd.ci : Math.max(0, Math.min(pd.steps.length - 1, i | 0));
        return E.open(Object.assign(cardData(c), { start: k, backTo: pd.nm }));
    }
    /* her hub's hero card: Back closes the card and you are on her hub again */
    function hubCard(i, btn) {
        const E = W.LowiEvoCard; if (!E || !E.open) return false;
        let c = HUB.cards; if (!c) { const pd = pathData(); if (!pd) return false; c = HUB.cards = cardsOf(pd); }
        return E.open(Object.assign(cardData(c), { start: Math.max(0, Math.min(c.steps.length - 1, i | 0)), back: btn, backTo: c.nm }));
    }
    /* no birthday yet: her page (or her hub) steps aside and the app asks for the birthday (index.html R2.askBday) */
    /* [fixes] 15 Dec 2026 (Emmanuel: "I had to do it again and then it didn't even work"): the sheet saved the birthday to the profile and
       nothing else: she kept no sign and her page never came back. Now: a profile that already has a birthday is never asked
       (she takes it, companion-birth.js adopt, and her page opens again in her colours); with no birthday anywhere the one
       sheet opens, and the moment it closes with a birthday she has her sign and her page opens again. */
    let askT = 0;
    function askBday() {
        if (V.ov) close();
        try { const hub = D.querySelector('#mistyHub'), ov = hub && hub.closest('.r2-ov'), R = W.LowiR2; if (ov && R && R.close) R.close(ov); } catch (e) { }
        const B = W.LowiBirthCompanion, mine = () => { try { return !!(B && B.has && B.has()); } catch (e) { return false; } };
        const back = () => { try { W.dispatchEvent(new CustomEvent('lowi:companion-name')); } catch (e) { } try { if (!V.ov) open(); } catch (e) { } };
        setTimeout(() => {
            if (mine()) { back(); return; }
            let asked = false; try { const R = W.LowiR2; asked = !!(R && R.askBday && R.askBday()); } catch (e) { }
            if (!asked && !D.getElementById('r2bday')) return;
            let n = 0; clearInterval(askT); askT = setInterval(() => { if (D.getElementById('r2bday') && ++n < 3000) return; clearInterval(askT); askT = 0; if (mine()) setTimeout(back, 320); }, 200);
        }, 280);
        return true;
    }
    function dismiss() {
        try { const R = W.LowiR2; if (R && R.back && R.top && R.top() === V.ov) { R.back(V.ov); if (!V.ov) return; } } catch (x) { }
        close();
    }
    D.addEventListener('keydown', e => { if (shopUp()) return;   /* a shop opened from this page is on top: Back closes that one first */
        if (!V.ov || e.key !== 'Escape') return; e.stopPropagation(); dismiss(); }, true);
    function shopUp() { return !!(D.querySelector('#mistyHub[data-only]') || D.getElementById('jgPage') || D.getElementById('rrPage') || D.getElementById('rlPage')); }

    /* Oct 28 2026 (Emmanuel, call: "bei Aussehen kann ich nicht zurück und nicht runterziehen, nur das X"). The panel already drew
       an iOS grabber but nothing listened. Now, like every iOS sheet:
       - pull it down by the top (grabber / title row), or anywhere in the list once the list is scrolled to the top;
       - swipe right from the left edge = back (to the companion card when it was opened from there, else closed);
       a short pull springs back. The X stays. Scrolling inside the list is untouched: a pull only starts at scrollTop 0 and
       moving down; moving up scrolls. Touch events (non-passive, so iOS does not rubber-band first); a mouse (desktop) can
       drag the top bar and the edge. Every choice in this panel saves at once, and a half-picked style (V.pend) is kept
       for the next open, so a swipe loses nothing. */
    const EDGE = 26, NOGRAB = 'input[type=range], textarea, select, [contenteditable], .no-pull';
    let G = null, eatClick = 0, springT = 0;
    const reduceMo = () => { try { return W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    function gStart(x, y, target, kind) {
        if (G || !V.ov) return;
        if (springT) { clearTimeout(springT); springT = 0; const p0 = V.ov.querySelector('.cf-panel'); if (p0) { p0.style.transition = ''; p0.style.transform = ''; } }
        const p = V.ov.querySelector('.cf-panel'); if (!p || !target || !p.contains(target)) return;
        if (target.closest && target.closest(NOGRAB)) return;
        const r = p.getBoundingClientRect(), sc = p.querySelector('.cf-scroll');
        const inScroll = !!(sc && sc.contains(target)), top = !inScroll || (target.closest && target.closest('.cf-head, .r2-pback-row'));
        /* 9 Dec 2026 (LS-NO-POPUPS-2): the card is a full page now: no pull-down to close; the left-edge swipe stays a Back */
        const pull = false, edge = x - r.left <= EDGE;
        if (!pull && !edge) return;
        G = { kind, x0: x, y0: y, lx: x, ly: y, lt: performance.now(), v: 0, mode: '', pull, edge, p, sc, inScroll, h: r.height, w: r.width };
    }
    function gMove(x, y, e) {
        const g = G; if (!g) return;
        const dx = x - g.x0, dy = y - g.y0;
        if (!g.mode) {
            /* claim the very first move in our direction, or iOS starts its own scroll / bounce and stops letting go */
            const downward = dy > 0 && dy >= Math.abs(dx), rightward = dx > 0 && dx > Math.abs(dy) * 1.2;
            if (g.pull && g.inScroll && g.sc.scrollTop > 0) g.pull = false;
            if (!(g.pull && downward) && !(g.edge && rightward)) { if (Math.abs(dx) > 6 || Math.abs(dy) > 6) G = null; return; }
            if (e && e.cancelable) e.preventDefault();
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            g.mode = g.edge && rightward ? 'edge' : 'pull';
            g.p.style.transition = 'none'; g.p.style.animation = 'none'; V.ov.classList.add('cf-dragging');
        }
        if (e && e.cancelable) e.preventDefault();
        const now = performance.now(), dt = Math.max(1, now - g.lt), d = g.mode === 'edge' ? x - g.lx : y - g.ly;
        g.v = .7 * (d / dt) + .3 * g.v; g.lx = x; g.ly = y; g.lt = now;
        const off = Math.max(0, g.mode === 'edge' ? dx : dy), size = g.mode === 'edge' ? g.w : g.h;
        g.p.style.transform = g.mode === 'edge' ? 'translate3d(' + off + 'px,0,0)' : 'translate3d(0,' + off + 'px,0)';
        V.ov.style.setProperty('--cf-pull', String(Math.max(0, 1 - off / size)));
    }
    function gEnd(x, y, cancel) {
        const g = G; G = null; if (!g || !g.mode) return;
        eatClick = Date.now();
        const dx = Math.max(0, x - g.x0), dy = Math.max(0, y - g.y0), p = g.p;
        const go = !cancel && (g.mode === 'edge' ? (dx > g.w * 0.33 || (g.v > 0.45 && dx > 30)) : (dy > Math.min(140, g.h * 0.25) || (g.v > 0.5 && dy > 40)));
        const reset = () => { p.style.transition = ''; p.style.transform = ''; p.style.animation = ''; if (V.ov) { V.ov.classList.remove('cf-dragging'); V.ov.style.removeProperty('--cf-pull'); } };
        if (!go) {
            if (reduceMo()) { reset(); return; }
            p.style.transition = 'transform .22s cubic-bezier(.22,.8,.28,1)'; p.style.transform = 'translate3d(0,0,0)';
            if (V.ov) V.ov.style.setProperty('--cf-pull', '1');
            springT = setTimeout(() => { springT = 0; reset(); }, 230); return;
        }
        try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
        if (reduceMo()) { dismiss(); return; }
        p.style.transition = 'transform .18s cubic-bezier(.22,.8,.28,1)';
        p.style.transform = g.mode === 'edge' ? 'translate3d(' + (g.w + 20) + 'px,0,0)' : 'translate3d(0,' + (g.h + 20) + 'px,0)';
        if (V.ov) V.ov.style.setProperty('--cf-pull', '0');
        const ov = V.ov; setTimeout(() => { if (V.ov === ov) dismiss(); }, 180);
    }
    D.addEventListener('touchstart', e => { if (!V.ov || e.touches.length !== 1) { G = null; return; } const t = e.touches[0]; gStart(t.clientX, t.clientY, e.target, 'touch'); }, { capture: true, passive: true });
    D.addEventListener('touchmove', e => { if (!G || G.kind !== 'touch') return; if (e.touches.length !== 1) { gEnd(G.lx, G.ly, true); return; } const t = e.touches[0]; gMove(t.clientX, t.clientY, e); }, { capture: true, passive: false });
    D.addEventListener('touchend', e => { if (!G || G.kind !== 'touch') return; const t = e.changedTouches[0]; gEnd(t ? t.clientX : G.lx, t ? t.clientY : G.ly, false); }, true);
    D.addEventListener('touchcancel', () => { if (G && G.kind === 'touch') gEnd(G.lx, G.ly, true); }, true);
    D.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; gStart(e.clientX, e.clientY, e.target, 'mouse'); }, true);
    D.addEventListener('pointermove', e => { if (G && G.kind === 'mouse') gMove(e.clientX, e.clientY, e); }, { capture: true, passive: false });
    D.addEventListener('pointerup', e => { if (G && G.kind === 'mouse') gEnd(e.clientX, e.clientY, false); }, true);
    D.addEventListener('pointercancel', e => { if (G && G.kind === 'mouse') gEnd(e.clientX, e.clientY, true); }, true);
    /* the finger lifting after a drag is not a tap on whatever row it ended on */
    D.addEventListener('click', e => { if (eatClick && Date.now() - eatClick < 350 && V.ov && V.ov.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } eatClick = 0; }, true);

    /* entry button next to the wardrobe, and the friends tree */
    /* where people really look: the herb path sheet (herb world > Entwicklung), the wardrobe sheet (> Kleiderschrank), and the old wardrobe grid */
    /* Oct 19 old-design purge: the entry shows the real Misty cell, not the old mini-blob */
    function ownArt(g) {
        try { const T = HT(), c = T && T.current && T.current(); if (c && T.plantHTML) { const s = T.plantHTML(c.m, 'node', c.p); if (s) return s; } } catch (e) { }
        return g ? C.miniSVG(g, 'entry') : '';
    }
    function entryBtn() {
        const b = D.createElement('button');
        b.type = 'button'; b.className = 'cf-entry'; b.setAttribute('data-cf', 'open');
        const g = myGenome();
        b.innerHTML = '<span class="cf-entry-i">' + ownArt(g) + '</span><span><b>' + esc(L('Your companion\u2019s forms', 'Formen deines Begleiters', 'Formas de tu compa\u00f1ero')) + '</b><small>' + esc(g ? C.formName(g.st, g.el, lang()) : '') + '</small></span>';
        return b;
    }
    function entries() {
        D.querySelectorAll('.lh-wardrobe').forEach(w => {
            const host = w.parentNode;
            if (!host || host.querySelector(':scope > .cf-entry')) return;
            host.insertBefore(entryBtn(), w);
        });
        D.querySelectorAll('.hq-root[data-view="path"]').forEach(r => {
            if (r.querySelector(':scope > .cf-entry')) return;
            const h = r.querySelector(':scope > h2');
            if (h) h.after(entryBtn()); else r.prepend(entryBtn());
        });
        D.querySelectorAll('#spWd').forEach(r => {
            if (r.querySelector(':scope > .cf-entry')) return;
            const st = r.querySelector(':scope > .wd-stage');
            if (st) st.after(entryBtn());
        });
        paintFriends();
    }
    let raf = 0;
    const queue = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; entries(); }); };
    try { new MutationObserver(queue).observe(D.body, { childList: true, subtree: true }); } catch (e) { }

    function tick() { tickCalm(); syncLook(); }
    ['lowi:reward', 'lowi:cell-state', 'lowi:quest-claimed', 'lowi:fast-start'].forEach(n => W.addEventListener(n, () => setTimeout(tick, 300)));
    D.addEventListener('lowi:meal-logged', () => setTimeout(tick, 300));
    D.addEventListener('visibilitychange', () => { if (!D.hidden) tick(); });
    setInterval(tick, 60000);
    tickCalm();
    setTimeout(tick, 1500);

    W.LowiCompanion = {
        open, close, card, isOpen: () => !!V.ov, header, headerFill, tick: () => { tickCalm(); return calmNow; }, genome: () => myGenome(), look: () => lookNow || myLook(), react, calm: () => { tickCalm(); return calmNow; },
        friendLooks: () => Object.assign({}, looks), prefs, wrap, friendSVG
    };
})();
