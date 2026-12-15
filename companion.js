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
        return Math.floor(p.born / 1000) % 65536;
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
       the six forms drawn with the same render code (locked ones as silhouettes), the optional style picker and sharing. */
    function homeLook() {
        const c = D.querySelector('#spBubble .sp-creature'), svg = c && c.querySelector('svg.tmg-plant');
        return { dim: !!(svg && svg.classList.contains('lh-droopy')), dry: c ? (c.style.getPropertyValue('--sp-dry') || '0') : '0' };
    }
    function heroArt(m, hp) {
        const T = HT(), h = homeLook();
        try { return T.plantHTML(Object.assign({}, m, h.dim ? { dim: true, mood: 'droopy' } : {}), 'hero', hp); } catch (e) { return ''; }
    }
    /* Oct 21 2026: only reached forms are drawn; a locked form shows a mystery orb and ??? (no art, no silhouette) so evolving is a reveal */
    function formArt(m, hp, g, i) {
        /* 9 Dec 2026: the six forms are the new body (companion-portrait.js), in her own sign's colours */
        try { const P = W.LowiPortrait; if (P && P.svg && P.FORM_LV && i >= 0 && i < P.FORM_LV.length) { let sg = ''; try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); sg = (c && c.sign) || ''; } catch (e) { } /* 14 Dec 2026: each of her forms with her own look (P.own: her sign and look code, this form's level) */ if (P.own) return P.own('cfp' + i, { level: P.FORM_LV[i], sign: sg }); return P.svg(null, 'cfp' + i, { level: P.FORM_LV[i], sign: sg }); } } catch (e) { }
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
    function ownSignKey() { try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); return (c && c.sign) || ''; } catch (e) { return ''; } }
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
        const { m, g, hp, pal, xp, st, lvNow, six, steps, ci } = pd;
        /* Bug hunt Oct 23: the title is the same name Misty's card shows (BH-006 chain), never the old herb auto name ("Sunny Leaf") */
        const nm = companionName();
        const t = curType();
        const sg = signOf(pd.sign), sa = (sg && sg.main) || '#e9edf5', sb = (sg && sg.accent) || '#a9b3c7';
        /* 9 Dec 2026 (Emmanuel: her look still said "Tide Drifter", "Form 4 of 10"): her six forms from his Cell Jellyfish Leveling
           Path (Jellybud to Aurora Medusa since 14 Dec 2026, levels 1, 5, 10, 15, 20, 25: companion-portrait.js forms), each drawn as the new
           body. The old ten-form path (companion-core path) stays only where the portraits are missing. */
        const PT = W.LowiPortrait;
        const now = steps[ci] || steps[0], nx = steps[ci + 1] || null;
        const nf = n => { try { return Number(n).toLocaleString({ de: 'de-DE', es: 'es-ES' }[lang()] || 'en-US'); } catch (e) { return String(n); } };
        /* 15 Dec 2026, second round (the owner: "it says '8,880 XP to Floramedusa' while the list right under it says ???"): the next
           form is a surprise, so this line only says WHEN it comes; the one bold number is the XP to the next level */
        const nextTxt = !nx ? L('The last form. Keep glowing together.', 'Die letzte Form. Ihr leuchtet weiter zusammen.', 'Su última forma. Sigue brillando contigo.')
            : six && nx.lv ? L('Next form at level ' + nx.lv, 'Neue Form bei Level ' + nx.lv, 'Nueva forma en el nivel ' + nx.lv)
            : nx.left > 0 ? L(nx.left + ' XP to ' + nx.name, 'Noch ' + nx.left + ' XP bis ' + nx.name, 'Faltan ' + nx.left + ' XP para ' + nx.name)
                : L('Ready to grow into ' + nx.name, 'Bereit für ' + nx.name, 'Lista para ' + nx.name);
        /* 15 Dec 2026: the bar is her way to the next LEVEL (the next form has its own line under it) */
        const top = lvNow >= pd.max, lvLeft = st && st.next ? Math.max(0, st.left) : 0;
        const pct = top ? 100 : st ? Math.max(0, Math.min(100, Math.round(st.pct * 100))) : (nx ? Math.max(0, Math.min(100, Math.round((xp - now.xp) / Math.max(1, nx.xp - now.xp) * 100))) : 100);
        const lvTxt = top ? L('Top level reached', 'Höchstes Level erreicht', 'Nivel máximo alcanzado') : L(nf(lvLeft) + ' XP to level ' + (lvNow + 1), 'Noch ' + nf(lvLeft) + ' XP bis Level ' + (lvNow + 1), 'Faltan ' + nf(lvLeft) + ' XP para el nivel ' + (lvNow + 1));
        const evo = { E: [] };
        const ownSign = pd.sign;
        const dry = homeLook().dry;
        /* Oct 21 2026 (Eman: "cramped, old, can't read it"): a vertical glass timeline, one roomy row per form instead of ten tiny tiles.
           15 Dec 2026: reached forms show her picture; a locked form shows her silhouette in that form (??? and the level it comes at). */
        const found = steps.filter(s => s.reached).length;
        /* Nov 5 2026 (Eman: "each evolution tappable, view it as a card and save it as a picture"): every row opens its card */
        V.cards = { steps, nm, fam: sg ? sg.label : '', pal, m, hp, g, ci, six, sign: ownSign, look: pd.look, lvNow, xp, days: pd.days };
        const cardLbl = (s, i) => s.reached ? L('Open card: Form ' + (i + 1) + ', ' + s.name, 'Karte öffnen: Form ' + (i + 1) + ', ' + s.name, 'Abrir carta: forma ' + (i + 1) + ', ' + s.name)
            : L('Open sealed card: Form ' + (i + 1), 'Versiegelte Karte öffnen: Form ' + (i + 1), 'Abrir carta sellada: forma ' + (i + 1));
        const forms = steps.map((s, i) => {
            const meta = s.reached ? s.trait : (s.left > 0 ? L(nf(s.left) + ' XP to go', 'Noch ' + nf(s.left) + ' XP', 'Faltan ' + nf(s.left) + ' XP') : L('Not discovered yet', 'Noch nicht entdeckt', 'Aún sin descubrir'));
            const tag = s.current ? L('Now', 'Jetzt', 'Ahora') : s.reached ? L('Reached', 'Erreicht', 'Alcanzada') : (six && s.lv ? L('Level ', 'Level ', 'Nivel ') + s.lv : nf(s.xp) + ' XP');
            const at = six && s.lv ? L(' · level ', ' · Level ', ' · nivel ') + s.lv : '';
            return '<li class="cf-step' + (s.reached ? ' on' : ' cf-locked') + (s.current ? ' cur' : '') + (i === ci + 1 ? ' cf-nextup' : '') + '"' + (s.current ? ' aria-current="step"' : '') + '>' +
                (s.reached ? '<span class="cf-sm">' + formArt(m, hp, g, s.i) + '</span><b>' + esc(s.name) + '</b>' : '<span class="cf-sm cf-sil" aria-hidden="true">' + formArt(m, hp, g, s.i) + '</span><b aria-hidden="true">???</b>') +
                '<small class="cf-k" aria-hidden="true">' + esc(L('Form ', 'Form ', 'Forma ') + (i + 1) + (s.reached ? at : '')) + '</small><small class="cf-meta" aria-hidden="true">' + esc(meta) + '</small><em aria-hidden="true">' + esc(tag) + '</em><span class="cf-sr">' +
                esc(L('Form ', 'Form ', 'Forma ') + (i + 1) + ': ' + (s.reached ? s.name + (s.current ? ', ' + L('now', 'jetzt', 'ahora') : '') : L('not discovered yet', 'noch nicht entdeckt', 'aún sin descubrir') + ', ' + (six && s.lv ? L('at level ', 'ab Level ', 'en el nivel ') + s.lv : L('from ', 'ab ', 'desde ') + nf(s.xp) + ' XP'))) + '</span><button type="button" class="cf-cardbtn" data-cf="card" data-i="' + i + '" aria-label="' + esc(cardLbl(s, i)) + '"></button></li>';
        }).join('');
        const sel = V.pend || (t ? t.split('') : ['', '', '', '']);
        const typeBtns = AX.map((a, i) => '<div class="cf-ax" role="group">' + [0, 1].map(j => '<button type="button" data-cf="ax" data-i="' + i + '" data-v="' + a[j] + '" aria-pressed="' + (sel[i] === a[j]) + '">' + esc(pick3(a[2 + j])) + '</button>').join('') + '</div>').join('');
        /* the hero: her current card itself (evo-card.js draws it into the slot right after this paints); without the card viewer, her bubble as before */
        const E = W.LowiEvoCard, cardHero = !!(E && E.cardFor && six);
        const heroPic = (PT && PT.own) ? PT.own('cfhero', { level: lvNow, sign: ownSign }) : heroArt(m, hp);
        const hero = cardHero
            ? '<button type="button" class="cf-cardhero" data-cf="card" data-i="' + ci + '" aria-label="' + esc(L('Open her card: ' + now.name + ', level ' + lvNow, 'Ihre Karte öffnen: ' + now.name + ', Level ' + lvNow, 'Abrir su carta: ' + now.name + ', nivel ' + lvNow)) + '"><span class="cf-cardslot" data-cf-slot="' + ci + '"><span class="cf-cardph" aria-hidden="true">' + heroPic + '</span></span></button>'
            : '<div class="cf-bub" style="--tmg-a:' + esc(pal.a || '#92ddd7') + ';--tmg-b:' + esc(pal.b || '#b8b0ff') + '"><span class="cf-bub-water" aria-hidden="true"></span><span class="cf-bub-herb"><span class="cf-bub-c" style="--sp-dry:' + esc(dry) + '">' + heroPic + '</span></span></div>';
        /* 15 Dec 2026, second round (the owner: "the locked ones are black blobs, give me a reason to keep going"): a locked form is
           her real outline in that form, lit in her sign's colour, about 60% filled with a soft glow (one filter for the page) */
        const litDefs = '<svg class="cf-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="cfLit" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">' +
            '<feFlood flood-color="' + esc(sa) + '" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="s"/><feGaussianBlur in="s" stdDeviation="3" result="g"/>' +
            '<feComponentTransfer in="s" result="f"><feFuncA type="linear" slope=".6"/></feComponentTransfer><feMerge><feMergeNode in="g"/><feMergeNode in="f"/></feMerge></filter></svg>';
        const signLine = sg ? '<small class="cf-sub cf-signline"><span class="cf-glyph" aria-hidden="true">' + esc(sg.glyph) + '︎</span> ' + esc(sg.label + (sg.colour ? ' · ' + sg.colour : '')) + '</small>' : '';
        return '<div class="cf-panel cf-misty" role="dialog" aria-modal="true" aria-labelledby="cfTitle" style="--cs-a:' + esc(sa) + ';--cs-b:' + esc(sb) + '"><header class="cf-head"><h2 id="cfTitle">' + esc(nm) + '</h2>' + xBtn + '</header><div class="cf-scroll">' +
            '<div class="cf-hero cf-hero2">' + hero +
            '<b class="cf-fname">' + esc(six ? L('Level ' + lvNow + ' · ' + now.name, 'Level ' + lvNow + ' · ' + now.name, 'Nivel ' + lvNow + ' · ' + now.name) : now.name) + '</b>' + signLine +
            '<i class="cf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(top ? lvTxt : L('XP to level ' + (lvNow + 1), 'XP bis Level ' + (lvNow + 1), 'XP hasta el nivel ' + (lvNow + 1))) + '"><i style="width:' + pct + '%"></i></i>' +
            '<small class="cf-next cf-lvnext"><b>' + esc(lvTxt) + '</b></small><small class="cf-next cf-formnext">' + esc(six ? nextTxt : nf(xp) + ' XP · ' + nextTxt) + '</small></div>' + litDefs +
            '<h3 class="cf-path-h"><span>' + esc(six ? L('Her forms', 'Ihre Formen', 'Sus formas') : L('Evolution path', 'Entwicklungsweg', 'Camino de evolución')) + '</span><small>' + esc(L(found + ' of ' + steps.length + ' discovered', found + ' von ' + steps.length + ' entdeckt', found + ' de ' + steps.length + ' descubiertas')) + '</small></h3><p class="cf-cardhint">' + esc(L('Tap a form to see its card and save it as a picture.', 'Tippe auf eine Form, um ihre Karte zu sehen und als Bild zu speichern.', 'Toca una forma para ver su carta y guardarla como imagen.')) + '</p><ol class="cf-path">' + forms + '</ol>' +
            (evo.E.length ? '<p class="cf-tiny cf-evo-more">' + esc(L('More evolutions at level ' + evo.E.join(', ') + '.', 'Weitere Entwicklungen bei Level ' + evo.E.join(', ') + '.', 'Más evoluciones en el nivel ' + evo.E.join(', ') + '.')) + '</p>' : '') +
            '<p class="cf-tiny">' + esc(L('She grows with what you log: meals, water, Moves, scans. A new form every five levels, and she never goes back.', 'Sie wächst mit dem, was du einträgst: Essen, Wasser, Moves, Scans. Alle fünf Level eine neue Form, und sie geht nie zurück.', 'Crece con lo que registras: comidas, agua, Moves, escaneos. Una forma nueva cada cinco niveles, y nunca retrocede.')) + '</p>' +
            '<details class="cf-pick"' + (V.pickOpen ? ' open' : '') + '><summary>' + esc(L('Style (optional)', 'Stil (optional)', 'Estilo (opcional)')) + (t ? '<span class="cf-pick-t">' + esc(t) + '</span>' : '') + '</summary>' + typeBtns +
            '<p class="cf-tiny">' + esc(L('Only changes how your companion looks and talks. Not a test or a diagnosis.', 'Ändert nur, wie dein Begleiter aussieht und spricht. Kein Test, keine Diagnose.', 'Solo cambia cómo se ve y habla tu compañero. No es un test ni un diagnóstico.')) + '</p>' + (t ? '<button type="button" class="cf-link" data-cf="clear">' + esc(L('Remove style', 'Stil entfernen', 'Quitar estilo')) + '</button>' : '') +
            '<label class="cf-row"><input type="checkbox" data-cf="traits"' + (p.traits ? ' checked' : '') + '><span>' + esc(L('Show evolved traits', 'Entwicklungsmerkmale zeigen', 'Mostrar rasgos evolucionados')) + '</span></label></details>' +
            '<label class="cf-row"><input type="checkbox" data-cf="share"' + (p.share ? ' checked' : '') + '><span>' + esc(L('Friends see my companion', 'Freunde sehen meinen Begleiter', 'Mis amigos ven a mi compañero')) + '<small>' + esc(L('Only the look is shared, never your birthday, sign or type.', 'Geteilt wird nur das Aussehen, nie Geburtstag, Sternzeichen oder Typ.', 'Solo se comparte el aspecto, nunca tu cumpleaños, signo o tipo.')) + '</small></span></label>' +
            (V.msg ? '<p class="cf-note" role="status">' + esc(V.msg) + '</p>' : '') + '</div></div>';
    }
    /* 15 Dec 2026: her current card, drawn into the hero now (a copy of the card the viewer shows, so opening it is instant) */
    function fillHero() {
        const E = W.LowiEvoCard, c = V.cards, slot = V.ov && V.ov.querySelector('[data-cf-slot]');
        if (!E || !E.cardFor || !c || !slot) return false;
        const d = cardData(c), f = d.forms[+slot.getAttribute('data-cf-slot') | 0]; if (!f) return false;
        const w = Math.min(1080, Math.round((slot.clientWidth || 240) * Math.min(3, W.devicePixelRatio || 2)));
        const r = E.cardFor(f, d, w); if (!r || !r.canvas) return false;
        const put = cv => { if (!cv || !slot.isConnected) return; cv.className = 'cf-cardcv'; slot.textContent = ''; slot.appendChild(cv); slot.classList.add('on'); };
        put(r.canvas);
        if (r.ready && !r.three && r.again) r.ready.then(() => { try { put(r.again()); } catch (e) { } });
        return true;
    }
    function paint(focusSel) {
        if (!V.ov) return;
        const sc = V.ov.querySelector('.cf-scroll'), top = sc ? sc.scrollTop : 0;
        V.ov.innerHTML = sheetHTML();
        try { fillHero(); } catch (e) { }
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
        if (!V.ov) return;
        if (e.target === V.ov) { dismiss(); return; }   /* Nov 5 2026: over Misty's card, back to the card (R2.back), never out of both */
        if (!t || !V.ov.contains(t)) return;
        const a = t.getAttribute('data-cf');
        if (a === 'close') dismiss();
        else if (a === 'card') openCard(+t.getAttribute('data-i'), t);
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
        const c = { steps: pd.steps, nm: pd.nm, fam: '', m: pd.m, hp: pd.hp, g: pd.g, ci: pd.ci, six: pd.six, sign: pd.sign, look: pd.look, lvNow: pd.lvNow, xp: pd.xp, days: pd.days };
        const k = i == null ? pd.ci : Math.max(0, Math.min(pd.steps.length - 1, i | 0));
        return E.open(Object.assign(cardData(c), { start: k, backTo: pd.nm }));
    }
    function dismiss() {
        try { const R = W.LowiR2; if (R && R.back && R.top && R.top() === V.ov) { R.back(V.ov); if (!V.ov) return; } } catch (x) { }
        close();
    }
    D.addEventListener('keydown', e => { if (!V.ov || e.key !== 'Escape') return; e.stopPropagation(); dismiss(); }, true);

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
        open, close, card, isOpen: () => !!V.ov, tick: () => { tickCalm(); return calmNow; }, genome: () => myGenome(), look: () => lookNow || myLook(), react, calm: () => { tickCalm(); return calmNow; },
        friendLooks: () => Object.assign({}, looks), prefs, wrap, friendSVG
    };
})();
