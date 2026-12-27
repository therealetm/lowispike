/* Oct 16 (E-man, 04:10): "this weird misty radiant hub ... I don't even know what I'm seeing ... it doesn't even look like my
   Misty ... Nuke that and redesign it so it fits our whole design more." One clear Misty card in the app's own language:
   - the SAME Misty as on Home (her live Home artwork is cloned, not a second drawing), over the same live blue world
     (a normal glass sheet; no cosmic oval, no constellations)
   - what she is up to, her level and XP, Goodnight at night, and three doors:
     Forms (evolution), Collection, Glow (aura / growth / discoveries)
   It opens on a LONG PRESS on Misty (tap stays pet/play) and wherever the old herb world used to open.

   Misty's nudges (same request): when something in Today needs you, Misty says so once in her Home speech bubble
   ("I'm back! Open Today for your surprise", "My sun is full!", "I'm sleepy... say goodnight?"). Tapping the bubble
   opens Today and points at the row. One nudge at a time, each one once, a quiet gap between them, never during a
   sheet, a first-timer hint or right after the page loads. */
(() => {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiMistyHub) return;
    const lang = () => { try { return ((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'de').slice(0, 2); } catch (e) { return 'de'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const LI = () => ({ de: 1, es: 2 })[lang()] || 0;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const C = () => W.LowiWorldHomeCore;
    const GN_KEY = 'lowi.mh.goodnight', NUDGE_KEY = 'lowi.mh.nudges';
    const cellCopy = k => { try { const c = W.LowiCell && W.LowiCell.copy && W.LowiCell.copy[k]; return c ? (c[LI()] || c[0]) : ''; } catch (e) { return ''; } };

    /* ---------- data ---------- */
    function cur() { try { return W.LowiHerbTamagotchi && W.LowiHerbTamagotchi.current ? W.LowiHerbTamagotchi.current() : null; } catch (e) { return null; } }
    function xpNow() { const c = cur(); return c && c.m ? +c.m.xp || 0 : 0; }
    /* BH-006: the companion's name = own companion's name, else a name the user typed, else Misty; never the old herb auto name ("Moss Leaf") */
    function companionName() { const w = typeof window !== 'undefined' ? window : globalThis; const pick = v => { v = v == null ? '' : String(v).trim(); return v ? v.slice(0, 24) : ''; }; let auto = ''; try { auto = pick(w.LowiHerbIdentity && w.LowiHerbIdentity.autoName && w.LowiHerbIdentity.autoName()); } catch (e) { } const typed = v => { v = pick(v); return v && v !== auto ? v : ''; }; let n = ''; try { const B = w.LowiBirthCompanion; if (B && B.has && B.has()) { const c = B.get(); n = pick(c && c.name); } } catch (e) { } if (!n) try { const t = w.LowiHerbTamagotchi, p = t && t.readPrefs && t.readPrefs(); n = typed(p && p.name); } catch (e) { } if (!n) try { const R = w.LowiR2, s = R && R.S && R.S(); n = typed(s && s.herb && s.herb.name); } catch (e) { } return n || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); }
    function name() { return companionName(); }
    function cell() { try { return W.LowiCell && W.LowiCell.live ? W.LowiCell.live() : null; } catch (e) { return null; } }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function dayKey(t) { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    /* the night belongs to the evening it started on: 01:00 on Friday is still Thursday's night */
    function nightKey() { return dayKey(Date.now() - 12 * 3600e3); }
    function isNight() { const p = H.dataset.spPeriod; if (p) return p === 'night'; const h = new Date().getHours(); return h >= 22 || h < 6; }
    function saidGoodnight() { try { return localStorage.getItem(GN_KEY) === nightKey(); } catch (e) { return false; } }
    /* Aura shop (Oct 22): a bought animated aura moves on her card too */
    function fx() { try { const H = W.LowiWorldHome; return H && H.auraLook && H.fxHTML ? H.fxHTML(H.auraLook().fx) : ''; } catch (e) { return ''; } }
    function aura() { try { const c = C(); const id = W.LowiWorldHome && W.LowiWorldHome.auraId ? W.LowiWorldHome.auraId() : ''; return c ? c.aura(id) : { a: '#6ee7c8', b: '#64d2ff' }; } catch (e) { return { a: '#6ee7c8', b: '#64d2ff' }; } }
    function stageOf(xp) {
        const c = C(); if (!c || !c.stage) return null;
        const s = c.stage(xp, true), P = arr => c.pick(arr, lang());
        return { name: P(s.cur.n), next: s.next ? P(s.next.n) : '', pct: s.pct, left: s.left, level: s.index + 1, levels: (c.STAGES || []).length || 6 };
    }
    /* 9 Dec 2026 (one vocabulary): levels carry her form names, so the line under the bar names the next form only when it changes:
       "600 XP to Jellybud at level 5", else "300 XP to level 7" */
    function nextLine(s) {
        if (!s.next) return T('Top level reached', 'Höchstes Level erreicht', 'Nivel máximo alcanzado');
        const lv = s.level + 1;
        if (s.next !== s.name) return T(s.left + ' XP to ' + s.next + ' at level ' + lv, 'Noch ' + s.left + ' XP bis ' + s.next + ' bei Level ' + lv, 'Faltan ' + s.left + ' XP para ' + s.next + ' en el nivel ' + lv);
        return T(s.left + ' XP to level ' + lv, 'Noch ' + s.left + ' XP bis Level ' + lv, 'Faltan ' + s.left + ' XP para el nivel ' + lv);
    }
    /* Misty's Home artwork, cloned so the card shows exactly the Misty you see on Home */
    function art() {
        const live = D.querySelector('#spBubble .sp-home-herb svg.tmg-plant') || D.querySelector('#spBubble svg.tmg-plant');
        if (live) {
            const c = live.cloneNode(true);
            c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
            /* Nov 5 2026: was class "mh-misty", which mirror-move.css also uses (absolute, top 122px), so on her card Misty sat
               120px under her circle while the aura stayed in it. Own name now. */
            c.setAttribute('aria-hidden', 'true'); c.classList.add('mh-art-misty');
            return c.outerHTML;
        }
        const x = cur();
        try { if (x && W.LowiHerbTamagotchi.plantHTML) return W.LowiHerbTamagotchi.plantHTML(x.m, 'preview', x.p, { label: name() }); } catch (e) { }
        return '';
    }
    function status() {
        const v = cell();
        const box = D.querySelector('#spHome .sp-status');
        const t = box && box.querySelector('b');
        let title = t ? t.textContent.trim() : '', sub = '';
        if (v) {
            const act = v.activity === 'journey' ? cellCopy('act_journey') : cellCopy('act_' + v.activity);
            /* Oct 22: the state word ("Sugar rush") is explained in World glow right below; the status title names it too */
            sub = W.LowiMistyPeak ? act : [cellCopy(v.state), act].filter(Boolean).join(' \u00b7 ');
        }
        if (!title) title = name();
        return { title, sub, state: v ? v.state : '' };
    }
    function line(v) {
        if (saidGoodnight() && isNight()) return T('Goodnight. I\u2019m curling up, see you in the morning.', 'Gute Nacht. Ich kuschel mich ein, bis morgen fr\u00fch.', 'Buenas noches. Me acurruco, nos vemos por la ma\u00f1ana.');
        const c = v || cell(); if (!c) return '';
        return cellCopy(c.activity === 'journey' ? 'say_journey' : 'say_' + c.state) || '';
    }

    /* ---------- the card ---------- */
    const ICO = {
        forms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18c2-6 5-9 8-9s6 3 8 9"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="9" r="2.4"/><circle cx="18" cy="18" r="1.6"/></svg>',
        glow: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>',
        moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
        pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
        trip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c1-5 4-6 7-6s5-2 5-5"/><circle cx="17" cy="6" r="2.2"/><circle cx="5" cy="19" r="1.4"/></svg>',
        gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="9" width="15" height="10.5" rx="2"/><path d="M3.5 9h17M12 9v10.5M12 9c-1.5-3.5-5.5-3.5-5-1 .3 1 2.5 1 5 1zm0 0c1.5-3.5 5.5-3.5 5-1-.3 1-2.5 1-5 1z"/></svg>',
        sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
        flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.6 3-5.4 3.6-9.4 2.4 1.6 3.4 3.6 3.4 5.4 1-.6 1.6-1.6 1.8-2.8C17 10.4 18 12.8 18 15.4 18 18.6 15.6 21 12 21z"/></svg>',
        macro: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4v8l6.2 5"/></svg>',
        inside: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.6C19 15.7 12 20 12 20z"/><path d="M8.6 12.4h2l1-2 1.6 4 1-2h1.4"/></svg>'
    };
    /* Nov 5 2026 (Misty sheet plan, owner: "order everything ... your world stats, your companion stats and your human stats ...
       very convenient and efficient and not overwhelming"): one header (picture, name, level, status), then three tabs in the
       Settings sheet's own design (.cme rows, one-sheet shell): Today (world glow, you today, what today gave her), History
       (yesterday, week, month, year) and the companion's own tab (looks, aura, growth, adventures). The card opens on Today. */
    let tab = 'today';
    const TABS = ['today', 'history', 'misty'];
    function tabsHtml() {
        const lab = { today: T('Today', 'Heute', 'Hoy'), history: T('History', 'Verlauf', 'Historial'), misty: name() };
        return '<div class="mh-seg" role="tablist" aria-label="' + esc(T('Sections', 'Bereiche', 'Secciones')) + '">' +
            TABS.map(k => '<button type="button" role="tab" class="mh-tab' + (tab === k ? ' on' : '') + '" data-mh="tab" data-tab="' + k + '" aria-selected="' + (tab === k) + '"' + (tab === k ? '' : ' tabindex="-1"') + '>' + esc(lab[k]) + '</button>').join('') + '</div>';
    }
    /* the old Today bubbles (Journeys, Sun, Weekly goal, Day recap) as plain rows of the World group */
    function worldRows() {
        /* the Sun meter is no separate bar on the sheet (phase 5: one daily goal = World glow); its bonus and trips are unchanged */
        const its = todayItems().filter(it => it.k !== 'sun'); if (!its.length) return '';
        return '<div class="cme-list mh-wl">' + its.map(it => '<button type="button" class="cme-row ms-row' + (it.on ? ' on' : '') + '" data-mh="t-' + it.k + '">' +
            '<span class="cme-ico">' + (it.ico || '') + '</span><span class="cme-tx"><b>' + esc(it.b) + '</b>' + (it.sub && it.sub !== it.b ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' +
            (it.n ? '<span class="cme-st num">' + esc(it.n) + '</span>' : '') +
            '<svg class="cme-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>').join('') + '</div>';
    }
    function xpCardHtml(xp, s) {
        return s ? '<section class="mh-card mh-xp" aria-label="' + esc(T('Level and XP', 'Level und XP', 'Nivel y XP')) + '">' +
            '<div class="mh-row"><b>' + esc(T('Level ', 'Level ', 'Nivel ') + s.level + ' \u00b7 ' + s.name) + '</b><span class="num">' + xp + ' XP</span></div>' +
            '<i class="mh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(s.pct * 100) + '" aria-label="' + esc(T('Progress to the next level', 'Fortschritt zum n\u00e4chsten Level', 'Progreso al siguiente nivel')) + '"><i style="width:' + Math.round(s.pct * 100) + '%"></i></i>' +
            '<small>' + esc(s.next ? T(s.left + ' XP to ' + s.next, 'Noch ' + s.left + ' XP bis ' + s.next, 'Faltan ' + s.left + ' XP para ' + s.next) : T('Top level reached', 'H\u00f6chstes Level erreicht', 'Nivel m\u00e1ximo alcanzado')) + '</small>' +
        '</section>' : '';
    }
    function goodnightHtml() {
        if (!isNight()) return ''; const gn = saidGoodnight();
        return '<button type="button" class="mh-pri" data-mh="goodnight"' + (gn ? ' aria-pressed="true"' : '') + '>' + ICO.moon + '<span>' + esc(gn ? T('Tucked in for the night', 'F\u00fcr die Nacht eingekuschelt', 'Arropada para la noche') : T('Say goodnight', 'Gute Nacht sagen', 'Dar las buenas noches')) + '</span></button>';
    }
    function todayTab(xp, s) {
        const M = W.LowiMistySheet;
        const world = peakHtml() + worldRows() + goodnightHtml();
        if (!M) return world + xpCardHtml(xp, s);
        return M.todayHTML(name(), world, xpCardHtml(xp, s));
    }
    function historyTab() {
        try { if (W.LowiMistyHistory && W.LowiMistyHistory.html) return W.LowiMistyHistory.html(name()); } catch (e) { }
        return '<section class="cme-sec ms-sec"><div class="cme-list"><div class="cme-row ms-row ms-empty"><span class="cme-tx"><b>' + esc(T('History is on its way', 'Der Verlauf kommt gleich', 'El historial llega pronto')) + '</b><small>' + esc(T('Yesterday, week, month and year, from what this phone keeps.', 'Gestern, Woche, Monat und Jahr, aus dem, was dieses Handy speichert.', 'Ayer, semana, mes y a\u00f1o, con lo que guarda este m\u00f3vil.')) + '</small></span></div></div></section>';
    }
    /* 22 Nov 2026: talk to your companion (lowi-ask.js, the app's free AI) */
    /* 25 Nov 2026 (Emmanuel: "when I long click on it, it opens this section ... what I would love there to be is talk to Misty ... so it
       almost feels like you're asking your buddy"): Talk to {name} was a row inside the folded "More: world, goal, XP"; it is now the
       one big button under the speech line, on every tab, with the companion's own name */
    function talkBtn() { return W.LowiAsk ? '<button type="button" class="mh-talk" data-mh="talk"><span aria-hidden="true">💬</span><b>' + esc(T('Talk to ' + name(), 'Mit ' + name() + ' reden', 'Habla con ' + name())) + '</b></button>' : ''; }
    function talkRow() { return W.LowiAsk ? '<section class="cme-sec ms-sec"><div class="cme-list"><button type="button" class="cme-row ms-row" data-mh="talk"><span class="cme-ico">💬</span><span class="cme-tx"><b>' + esc(T('Talk to ' + name(), 'Mit ' + name() + ' reden', 'Hablar con ' + name())) + '</b><small>' + esc(T('Ask about food, swaps or a meal photo', 'Frag nach Essen, Tausch-Ideen oder einem Essensfoto', 'Pregunta sobre comida, cambios o una foto')) + '</small></span></button></div></section>' : ''; }
    function companionTab() {
        /* Nov 5 2026 (Misty sheet plan phase 5, one daily goal): the energy scale card is gone from the sheet; World glow (Today tab,
           with its "what's missing" list) is the one daily reading, XP and level the long-term one */
        return doorsHtml() + secHtml() + cycleHtml() + advHtml() +
            '<section class="cme-sec ms-sec"><div class="cme-list"><button type="button" class="cme-row ms-row" data-mh="rename"><span class="cme-ico">' + ICO.pen + '</span><span class="cme-tx"><b>' + esc(T('Rename ' + name(), name() + ' umbenennen', 'Cambiar el nombre de ' + name())) + '</b></span><svg class="cme-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div></section>';
    }
    /* ---------- 9 Dec 2026: her page, rebuilt (Emmanuel: "The Misty interface ... where it says World Wild, I'm drifting along with
       you, talk to Misty, all of it doesn't make sense. Completely update that based on all the new logic ... History, today, Misty,
       all of it is weird"). One clear page in today's dark glass style (lowi-design.css), top to bottom:
       - her picture (the new body: companion-portrait.js), her name (pen: rename), her level and how far to the next one;
       - Now: what she is doing right now, in plain words (her aquarium: jelly-home.js / jelly-things.js);
       - one button: Say something (her talk field at the top of Home, jelly-talk.js; the AI chat only where she has no aquarium);
       - Her things: her pearl, her music shell (jelly-things.js), her garden (jelly-garden.js: its Home bubble moved here, Emmanuel:
         "the main interface always stays the same with the bubbles, so that planting a seed thing needs to go ... inside of the
         companion interface"), her letters (letters on stone: a row that says when they come, until that feature is live);
       - Her look: her forms (companion.js), the aura shop and her levels (opened in place, as before), rename;
       - Today with you, in plain words (misty-sheet-core.js numbers), and earlier days (misty-history.js) one tap away;
       - her place on the board (the rank pill), at night Say goodnight.
       Gone: the Today / History / {name} tabs, "I'm drifting along with you", the World glow rows, Adventure unlocks ("three taps on
       the controller": that controller is gone). Nothing here pays XP. ---------- */
    const ICO2 = {
        talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20 12z"/></svg>',
        pearl: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><circle cx="9.8" cy="9.6" r="1.6"/></svg>',
        eyes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
        shell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16c0-6 3.6-10 8-10s8 4 8 10z"/><path d="M12 6v10M8 7.6 9.6 16M16 7.6 14.4 16M4 16h16l-2 3H6z"/></svg>',
        garden: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-8"/><path d="M12 13c-4 0-6-2.5-6-6 3.5 0 6 2 6 6zM12 15c0-3.5 2.5-6 6-6 0 3.5-2 6-6 6z"/><path d="M5 21h14"/></svg>',
        letter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.5c0-1.4 1-2.5 2.4-2.5h9.2C18 5 19 6.1 19 7.5v9c0 1.4-1 2.5-2.4 2.5H7.4C6 19 5 17.9 5 16.5z"/><path d="M8 9.5h8M8 12.5h8M8 15.5h5"/></svg>',
        forms: ICO.forms, aura: ICO.glow, grow: ICO.trip, pen: ICO.pen, day: ICO.sun,
        lock: '<svg class="mh2-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
        chev: '<svg class="ld-chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'
    };
    function jstate(api) { try { const A = W[api]; return A && A.state ? A.state() : null; } catch (e) { return null; } }
    /* what she is doing right now, in plain words */
    function nowLine() {
        const n = name(), J = jstate('LowiJellyHome'), Th = jstate('LowiJellyThings');
        if (D.documentElement.classList.contains('lr-on')) return T(n + ' is out on a stream ride', n + ' ist auf einer Stromfahrt', n + ' está en un paseo por la corriente');
        if (isNight()) return saidGoodnight() ? T(n + ' is asleep in her water. See you in the morning.', n + ' schläft in ihrem Wasser. Bis morgen früh.', n + ' duerme en su agua. Hasta mañana.') : T(n + ' is getting sleepy', n + ' wird müde', n + ' tiene sueño');
        if (J && J.nap) return T(n + ' is taking a little nap', n + ' macht ein kleines Nickerchen', n + ' toma una siestecita');
        const act = Th && Th.act;
        const ACTS = { dance: ['dancing', 'tanzt', 'está bailando'], sing: ['singing', 'singt', 'está cantando'], bring: ['bringing her pearl', 'bringt ihre Perle', 'trae su perla'], sleep: ['taking a nap', 'macht ein Nickerchen', 'toma una siesta'] };
        if (act && ACTS[act]) { const w = ACTS[act]; return T(n + ' is ' + w[0], n + ' ' + w[1], n + ' ' + w[2]); }
        if (J && J.play) return T(n + ' is playing with her pearl', n + ' spielt mit ihrer Perle', n + ' juega con su perla');
        if (J && J.food) return T(n + ' is catching her food', n + ' fängt ihr Futter', n + ' atrapa su comida');
        if (J && J.on) return T(n + ' is swimming around her home', n + ' schwimmt in ihrem Zuhause herum', n + ' nada por su casa');
        return T(n + ' is resting in her bubble', n + ' ruht in ihrer Blase', n + ' descansa en su burbuja');
    }
    function row(k, ico, b, small, end, extra) {
        /* a row that only tells (a thing that has not come yet, letters before they are live) is not a button and has no arrow */
        /* 9 Dec 2026 (Emmanuel: "Ihre Musikmuschel ... these aren't buttons"): a thing that has not come yet looks locked: no glass, a
           dashed edge, a lock, and in words what brings it */
        if (/aria-disabled/.test(extra || '')) return '<div class="ld-row mh2-row mh2-info' + (/data-locked/.test(extra) ? ' mh2-locked' : '') + '"><span class="ld-row-ico" aria-hidden="true">' + ico + '</span><span class="ld-row-tx"><b>' + esc(b) + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</span>' + (end ? '<span class="ld-row-end">' + esc(end) + '</span>' : '') + (/data-locked/.test(extra) ? ICO2.lock : '') + '</div>';
        return '<button type="button" class="ld-row mh2-row" data-mh="' + k + '"' + (extra || '') + '><span class="ld-row-ico" aria-hidden="true">' + ico + '</span>' +
            '<span class="ld-row-tx"><b>' + esc(b) + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</span>' +
            (end ? '<span class="ld-row-end">' + esc(end) + '</span>' : '') + ICO2.chev + '</button>';
    }
    function thingsHtml() {
        const n = name(), Th = jstate('LowiJellyThings'), G = jstate('LowiJellyGarden');
        const pearl = !!(Th && (Th.got || Th.met)), shell = !!(Th && Th.shell && (Th.shell.got || Th.shell.here || Th.shell.met));
        let h = '';
        /* 10 Dec 2026 (Emmanuel: "change the camera's perspective to POV ... seeing through its eyes ... move around the cave"): her page
           steps aside and the camera becomes her eyes at Home (stream-ride.js pov). Where the 3D world is off it says why */
        const SR = W.LowiStreamRide, w3 = W.LowiWorld3D, rm = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
        h += SR && SR.pov && !rm && w3 && w3.state === 'ready' && !w3.lost ? row('pov', ICO2.eyes, T('Through her eyes', 'Durch ihre Augen', 'A través de sus ojos'), T('See her home as ' + n + ' sees it and swim anywhere in it.', 'Sieh ihr Zuhause, wie ' + n + ' es sieht, und schwimm überall hin.', 'Mira su casa como ' + n + ' la ve y nada por donde quieras.'), '', '')
            : row('pov', ICO2.eyes, T('Through her eyes', 'Durch ihre Augen', 'A través de sus ojos'), T('Needs the moving 3D home. It is off while reduced motion or Calm is on.', 'Braucht das bewegte 3D-Zuhause. Es ist aus, solange weniger Bewegung oder Ruhe an ist.', 'Necesita la casa 3D en movimiento. Está apagada con movimiento reducido o Calma.'), '', ' aria-disabled="true"');
        /* 9 Dec 2026 (Emmanuel: "I clicked on Ihre Perle ... it just took me to the home screen ... nothing seems like it happened"): the
           row says what happens, and it happens: her page steps aside and she plays with it right there (playThing) */
        h += row('thing', ICO2.pearl, T('Her pearl', 'Ihre Perle', 'Su perla'), pearl ? T('Watch her play with it. Tap the pearl to flick it, she brings it back.', 'Schau ihr beim Spielen zu. Tipp die Perle an, sie holt sie zurück.', 'Mírala jugar. Toca la perla para lanzarla y ella te la trae.') : T('Locked: it comes to her home on her first day.', 'Gesperrt: sie kommt am ersten Tag zu ihr nach Hause.', 'Bloqueada: llega a su casa el primer día.'), '', pearl ? ' data-thing="pearl"' : ' aria-disabled="true" data-locked');
        /* 13 Dec 2026 (Emmanuel: "Mach die Muschel weg. Die macht auch gar keinen Sinn."): the shell is never shown at Home (jelly-things.js
           SHELL_AT_HOME), so her page has no row for it either */
        if (W.LowiJellyThings && W.LowiJellyThings.SHELL_AT_HOME) h += row('thing', ICO2.shell, T('Her music shell', 'Ihre Musikmuschel', 'Su concha musical'), shell ? T('Hear her play it. Tap the shell and it rings.', 'Hör ihr beim Spielen zu. Tipp die Muschel an, sie klingt.', 'Escúchala tocarla. Toca la concha y suena.') : T('Locked: it comes on a day you log a meal, water or a Move.', 'Gesperrt: sie kommt an einem Tag mit einer Mahlzeit, Sips Wasser oder einem Move.', 'Bloqueada: llega el día que anotes una comida, agua o un Move.'), '', shell ? ' data-thing="shell"' : ' aria-disabled="true" data-locked');
        if (W.LowiJellyGarden) {
            const plants = G && G.plants ? G.plants.length : 0, beams = G && G.balance != null ? G.balance : 0;
            h += row('garden', ICO2.garden, T('Her garden', 'Ihr Garten', 'Su jardín'), plants ? T(plants + (plants === 1 ? ' plant' : ' plants') + ' in her home. Plant more with your sunbeams.', plants + (plants === 1 ? ' Pflanze' : ' Pflanzen') + ' bei ihr. Pflanz mehr mit deinen Sonnenstrahlen.', plants + (plants === 1 ? ' planta' : ' plantas') + ' en su casa. Planta más con tus rayos de sol.') : T('Plant cell flowers in her home with your sunbeams.', 'Pflanz Zellblumen bei ihr, mit deinen Sonnenstrahlen.', 'Planta flores de célula en su casa con tus rayos de sol.'), '\u2600\uFE0E ' + beams, ' aria-label="' + esc(T('Her garden: ' + beams + ' sunbeams to spend', 'Ihr Garten: ' + beams + ' Sonnenstrahlen zum Ausgeben', 'Su jardín: ' + beams + ' rayos de sol para gastar')) + '"');
        }
        /* 9 Dec 2026 (Emmanuel: "why is Aura Shop and Garden so far away?"): the two shops sit together */
        h += row('door', ICO2.aura, T('Aura shop', 'Aura-Shop', 'Tienda de auras'), T('A glow around her, paid with XP', 'Ein Leuchten um sie, bezahlt mit XP', 'Un brillo a su alrededor, pagado con XP'), '', ' data-door="aura" aria-expanded="' + (sec === 'aura') + '" aria-controls="mhSec"');
        const Lt = W.LowiLetters, live = !!(Lt && typeof Lt.open === 'function');
        h += row('letters', ICO2.letter, T('Letters', 'Briefe', 'Cartas'), live ? T('Letters from friends, carved into her trees.', 'Briefe von Freunden, in ihre Bäume geschnitzt.', 'Cartas de amigos, talladas en sus árboles.') : T('Soon: friends send her letters. They take a while to arrive.', 'Bald: Freunde schicken ihr Briefe. Sie brauchen eine Weile.', 'Pronto: tus amigos le mandan cartas. Tardan un poco en llegar.'), live ? '' : T('Soon', 'Bald', 'Pronto'), live ? '' : ' aria-disabled="true"');
        return '<p class="ld-label mh2-lab">' + esc(T('Her things', 'Ihre Sachen', 'Sus cosas')) + '</p><div class="ld-list mh2-list">' + h + '</div>' + (sec === 'aura' ? secHtml() : '');
    }
    function lookHtml() {
        const n = name(), rows = [];
        if (W.LowiCompanion && W.LowiCompanion.open) rows.push(row('door', ICO2.forms, T('Her card', 'Ihre Karte', 'Su carta'), T('Her level, her six forms and her card to save', 'Ihr Level, ihre sechs Formen und ihre Karte zum Speichern', 'Su nivel, sus seis formas y su carta para guardar'), '', ' data-door="look"')); /* 15 Dec 2026: her page leads with her card */
        rows.push(row('door', ICO2.grow, T('Levels', 'Level', 'Niveles'), T('What every level gives her', 'Was ihr jedes Level bringt', 'Lo que le da cada nivel'), '', ' data-door="grow" aria-expanded="' + (sec === 'grow') + '" aria-controls="mhSec"'));
        rows.push(row('rename', ICO2.pen, T('Rename ' + n, n + ' umbenennen', 'Cambiar el nombre de ' + n), '', ''));
        return '<p class="ld-label mh2-lab">' + esc(T('Her look', 'Ihr Aussehen', 'Su aspecto')) + '</p><div class="ld-list mh2-list">' + rows.join('') + '</div>' + (sec === 'grow' ? secHtml() : '');
    }
    /* today, in plain words: what you did and what it gave her */
    const WATER_OFF = true;
    function dayWords() {
        let d = null; try { const M = W.LowiMistySheet; d = M && M.data ? M.data(dayKey()) : null; } catch (e) { d = null; }
        const out = [];
        if (d) {
            const m = (d.meals || []).length, w = +d.water || 0, mv = Math.round(+d.moveMin || 0), xp = Math.round(+d.xp || 0);
            if (m) out.push(T('You logged ' + m + (m === 1 ? ' meal' : ' meals'), 'Du hast ' + m + (m === 1 ? ' Mahlzeit' : ' Mahlzeiten') + ' eingetragen', 'Registraste ' + m + (m === 1 ? ' comida' : ' comidas')));
            /* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore"): WATER_OFF, no line and no word about water */
            if (w && !WATER_OFF) out.push(T(w + (w === 1 ? ' cup' : ' cups') + ' of water', w + ' Sips Wasser', w + (w === 1 ? ' vaso' : ' vasos') + ' de agua'));
            if (mv) out.push(T(mv + ' min of Move', mv + ' Min. Move', mv + ' min de Move'));
            if (xp > 0) out.push(T('She got ' + xp + ' XP from it', 'Sie hat ' + xp + ' XP davon bekommen', 'Ella ganó ' + xp + ' XP con eso'));
        }
        return out;
    }
    function todayHtml2() {
        const words = dayWords();
        const body = words.length ? '<ul class="mh2-day">' + words.map(w => '<li>' + esc(w) + '</li>').join('') + '</ul>' :
            '<p class="ld-sub mh2-empty">' + esc(WATER_OFF ? T('Nothing logged yet today. A meal or a Move makes her stronger.', 'Heute noch nichts eingetragen. Eine Mahlzeit oder ein Move machen sie stärker.', 'Hoy aún nada registrado. Una comida o un Move la hacen más fuerte.') : T('Nothing logged yet today. A meal, a cup of water or a Move makes her stronger.', 'Heute noch nichts eingetragen. Eine Mahlzeit, ein Sip Wasser oder ein Move machen sie stärker.', 'Hoy aún nada registrado. Una comida, un vaso de agua o un Move la hacen más fuerte.')) + '</p>';
        return '<p class="ld-label mh2-lab">' + esc(T('Today with you', 'Heute mit dir', 'Hoy contigo')) + '</p><section class="ld-card ld-card--flat mh2-today">' + body + '</section>' +
            '<div class="ld-list mh2-list">' + row('hist', ICO2.day, T('Earlier days', 'Frühere Tage', 'Días anteriores'), T('Yesterday, this week, this month, this year', 'Gestern, diese Woche, dieser Monat, dieses Jahr', 'Ayer, esta semana, este mes, este año'), '', ' aria-expanded="' + (sec === 'hist') + '"') + '</div>' +
            (sec === 'hist' ? '<section class="mh-sec mh2-hist" id="mhSec"><div class="mh-body">' + historyTab() + '</div></section>' : '');
    }
    /* 15 Dec 2026, third round: no birthday yet = no sign; the stand-in record (misty: true) only carries Pisces for the classic look */
    function ownSign() { try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); return (c && !c.misty && c.sign) || ''; } catch (e) { return ''; } }
    function portrait() {
        try { const P = W.LowiPortrait; if (P && P.own) return P.own('mhbig', { cls: 'mh2-port', sign: ownSign() }); } catch (e) { }
        return art();
    }
    /* 15 Dec 2026, third round (E-man: "Make it a card I'd actually show people"): her hub opens with the SAME header as her page
       (companion.js LowiCompanion.header): her card (a tap opens it), level, the bar in her sign's colour, XP to the next level, when
       the next form comes, what makes her grow. The old header stays only where companion.js is missing. */
    function legacyHead(s, n) {
        const pct = s ? Math.round(s.pct * 100) : 0;
        return '<header class="mh2-hero">' +
                '<div class="mh2-art"><span class="mh-glow" aria-hidden="true"></span>' + portrait() + fx() + '</div>' +
                '<div class="mh-name"><h2 class="ld-display">' + esc(n) + '</h2></div>' +
                (s ? '<p class="mh2-lv">' + esc(T('Level ', 'Level ', 'Nivel ') + s.level + ' · ' + s.name) + '</p>' +
                    '<div class="ld-progress mh2-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(T('Progress to the next level', 'Fortschritt zum nächsten Level', 'Progreso al siguiente nivel')) + '"><i style="--ld-p:' + pct + '%"></i></div>' +
                    '<p class="ld-cap mh2-next">' + esc(nextLine(s)) + '</p>' : '') +
            '</header>';
    }
    function head(s, n) {
        let h = '';
        try { const LC = W.LowiCompanion; if (LC && LC.header) h = LC.header({ where: 'hub', nameHTML: '<div class="mh-name"><h2 class="ld-display">' + esc(n) + '</h2></div>' }); } catch (e) { h = ''; }
        return h ? '<header class="mh2-hero mh2-hd">' + h + '</header>' : legacyHead(s, n);
    }
    function headFill() { try { const LC = W.LowiCompanion, h = sheet(); if (h && LC && LC.headerFill) LC.headerFill(h); } catch (e) { } }
    function html(sayOverride) {
        const xp = xpNow(), s = stageOf(xp), a = aura(), n = name();
        const say = sayOverride || '';
        const talkLabel = T('Say something to ' + n, 'Sag ' + n + ' etwas', 'Dile algo a ' + n);
        if (only && sec) return '<div class="mh mh2 cme cme-in mh-only" id="mistyHub" data-noi18n data-sec="' + esc(sec) + '" data-only style="--a:' + esc(a.a) + ';--b:' + esc(a.b) + '"><h2 class="mh-only-h">' + esc(T('Aura shop', 'Aura-Shop', 'Tienda de auras')) + '</h2>' + secHtml() + '</div>';
        return '<div class="mh mh2 cme cme-in" id="mistyHub" data-noi18n data-sec="' + esc(sec) + '" data-back-step="' + esc(sec || 'top') + '" style="--a:' + esc(a.a) + ';--b:' + esc(a.b) + '">' +
            head(s, n) +
            '<section class="ld-card ld-card--hero mh2-now" aria-label="' + esc(T('Now', 'Jetzt', 'Ahora')) + '"><span class="ld-label">' + esc(T('Now', 'Jetzt', 'Ahora')) + '</span><p class="mh2-nowtx">' + esc(nowLine()) + '</p>' +
                (say ? '<p class="mh-say mh2-say" role="status" aria-live="polite">' + esc(say) + '</p>' : '<p class="mh-say mh2-say" role="status" aria-live="polite" hidden></p>') + '</section>' +
            '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg mh2-talk" data-mh="talk">' + ICO2.talk + '<span>' + esc(talkLabel) + '</span></button>' +
            goodnightHtml() +
            thingsHtml() + lookHtml() + todayHtml2() +
            (rankHtml() ? '<p class="ld-label mh2-lab">' + esc(T('Her place', 'Ihr Platz', 'Su puesto')) + '</p><div class="mh2-rank">' + rankHtml() + '</div>' : '') +
            cycleHtml() +
        '</div>';
    }
    /* Oct 17: Misty's energy scale and her way back (misty-scale.js), right under her words */
    /* adventure tiers (adventure-tiers.js): what her timed adventure reaches at this level; autopilot is never gated */
    /* Oct 25 2026 (Eman: "Nuke it" about the Today sheet): the three things of hers that only lived in Today come to her card as
       three small round bubbles, the living-bubble look, nothing else: Journeys (her body trips; "I'm back, open your surprise" when
       she is home with one), Sun (x/12) and Weekly goal. Each one reads the live row its own module still renders (hidden) and a
       tap closes the card and does exactly what that row did (body-trips.js data-bt=bar, sun-meter.js data-ls=info,
       daily-ritual.js data-dr=chip). A module that is not there leaves its bubble out. */
    function srcLabel(sel) { const e = D.querySelector(sel); return e ? String(e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function todayItems() {
        const out = [], bt = D.getElementById('btBar');
        if (bt || W.LowiBodyTrips) {
            const back = !!(bt && bt.classList.contains('back'));
            out.push({ k: 'trip', on: back, ico: back ? ICO.gift : ICO.trip, b: back ? T('Surprise!', '\u00dcberraschung!', '\u00a1Sorpresa!') : T('Journeys', 'Reisen', 'Viajes'), sub: srcLabel('#btBar') });
        }
        if (D.getElementById('lsSun') || W.LowiSun) {
            const ls = D.getElementById('lsSun'), m = ls ? String(ls.textContent || '').match(/(\d+)\s*\/\s*(\d+)/) : null;
            out.push({ k: 'sun', on: !!(ls && ls.classList.contains('full')), ico: ICO.sun, n: m ? m[1] + '/' + m[2] : '', b: T('Sun', 'Sonne', 'Sol'), sub: srcLabel('#lsSun') });
        }
        if (D.getElementById('drChip') || W.LowiRitual) {
            const dc = D.getElementById('drChip'), m = dc ? String(dc.textContent || '').match(/(\d+)\s*\/\s*(\d+)/) : null;
            out.push({ k: 'goal', on: !!(dc && dc.classList.contains('won')), ico: ICO.flame, n: m ? m[1] + '/' + m[2] : '', b: T('Weekly goal', 'Wochenziel', 'Meta semanal'), sub: srcLabel('#drChip') });
        }
        /* Oct 26 (MAYA-HANDOFF 0.40): the Day recap, your companion's look back at today (day-recap.js); it glows from 6 PM */
        if (W.LowiDayRecap) out.push({ k: 'recap', on: new Date().getHours() >= 18, ico: ICO.moon, b: T('Your day', 'Dein Tag', 'Tu d\u00eda'), sub: T('Day recap', 'Tagesr\u00fcckblick', 'Resumen del d\u00eda') });
        return out;
    }
    function orb(it, attr) {
        return '<button type="button" class="mh-orb' + (it.on ? ' on' : '') + '" ' + attr + ' aria-label="' + esc(it.b + (it.sub && it.sub !== it.b ? ': ' + it.sub : '')) + '">' +
            '<span class="mh-ob" aria-hidden="true">' + (it.n ? '<span class="mh-on num">' + esc(it.n) + '</span>' : it.ico) + '</span><b>' + esc(it.b) + '</b></button>';
    }
    function todayHtml() {
        const its = todayItems(); if (!its.length) return '';
        return '<nav class="mh-today' + (its.length === 4 ? ' n4' : '') + '" aria-label="' + esc(T('Today with ' + name(), 'Heute mit ' + name(), 'Hoy con ' + name())) + '">' + its.map(it => orb(it, 'data-mh="t-' + it.k + '"')).join('') + '</nav>';
    }
    /* a tap on a bubble does what the hidden row did, from outside any sheet (body-trips.js treats a tap inside a sheet differently) */
    function proxy(attr, val) {
        const t = D.createElement('button'); t.type = 'button'; t.hidden = true; t.setAttribute(attr, val);
        D.body.appendChild(t); try { t.click(); } finally { t.remove(); }
    }
    const TODAY_ACT = { trip: () => proxy('data-bt', 'bar'), sun: () => proxy('data-ls', 'info'), goal: () => proxy('data-dr', 'chip'), recap: () => W.LowiDayRecap && W.LowiDayRecap.open({ after: true }) };
    function youHtml() { return ''; /* Oct 28 2026 slim structure (X-24 deleted) */ try { return W.LowiYouStats && W.LowiYouStats.hubHTML ? W.LowiYouStats.hubHTML() : ''; } catch (e) { return ''; } }
    function cycleHtml() { try { return W.LowiCycleWorld && W.LowiCycleWorld.hubHtml ? W.LowiCycleWorld.hubHtml() : ''; } catch (e) { return ''; } }
    function advHtml() { try { return W.LowiAdventureTiers && W.LowiAdventureTiers.html ? W.LowiAdventureTiers.html() : ''; } catch (e) { return ''; } }
    /* ---------- one companion panel (Oct 28 2026, slim structure batch 1) ---------- */
    let sec = '';   /* '' | 'grow' | 'aura': the section open inside the card */
    let only = false;   /* 21 Dec 2026: the section alone, as a page of its own (the Cave shop row on her card page, companion.js) */
    function doorsHtml() {
        const d = [
            ['look', ICO.forms, T('Look', 'Aussehen', 'Aspecto'), T('How it evolves', 'Wie es sich entwickelt', 'C\u00f3mo evoluciona')],
            ['grow', ICO.trip, T('Growth', 'Wachstum', 'Crecimiento'), T('Levels, XP and finds', 'Level, XP und Funde', 'Niveles, XP y hallazgos')],
            ['aura', ICO.glow, T('Aura shop', 'Aura-Shop', 'Tienda de auras'), T('Glow and unlocks', 'Leuchten und Freischalten', 'Brillo y desbloqueos')]
        ];
        return '<nav class="mh-doors mh-doors3" aria-label="' + esc(name()) + '">' + d.map(x => {
            const inl = x[0] === 'grow' || x[0] === 'aura';
            return '<button type="button" data-mh="door" data-door="' + x[0] + '"' + (inl ? ' aria-expanded="' + (sec === x[0]) + '" aria-controls="mhSec"' : '') + '>' + x[1] + '<b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small></button>';
        }).join('') + '</nav>';
    }
    function secHtml() {
        if (!sec) return '';
        let inner = '';
        try { const H = W.LowiWorldHome; if (H && H.mistyHTML) inner = H.mistyHTML(H.state.sheetTab || sec, H.state.preview || ''); } catch (e) { console.error(e); }
        if (!inner) return '';
        /* Nov 5 2026 (Misty sheet plan, phase 1): Growth and the Aura shop open inside the card; "\u2039 Misty" folds the section away and
           goes back to the card's doors.
           9 Dec 2026 (Back audit, Emmanuel: "sometimes I just want to go back once"): the round Back, Escape and the phone's Back
           now do the same (one step: the section folds away, her page stays); they closed her whole page before (it was data-no-bx) */
        const back = only ? '' : '<button type="button" class="mh-sback" data-mh="sback" aria-label="' + esc(T('Back to ' + name(), 'Zur\u00fcck zu ' + name(), 'Volver a ' + name())) + '"><span aria-hidden="true">\u2039</span> ' + esc(name()) + '</button>';
        return '<section class="mh-sec" id="mhSec" aria-label="' + esc(sec === 'grow' ? T('Growth', 'Wachstum', 'Crecimiento') : T('Aura shop', 'Aura-Shop', 'Tienda de auras')) + '">' + back + inner + '</section>';
    }
    /* open one section of the card in place (also the landing spot of every old Glow / growth / aura link) */
    let onlyNext = false;
    /* the Aura shop as a page of its own (the Cave shop row on her card page) */
    function openAura() { if (sheet()) close(); onlyNext = true; return openSec('aura'); }
    function openSec(tab) {
        const t = tab === 'grow' || tab === 'found' ? tab : 'aura';
        only = onlyNext && t === 'aura'; onlyNext = false;
        sec = t === 'found' ? 'grow' : t;
        try { const H = W.LowiWorldHome; if (H && H.state) { H.state.sheetTab = t; H.state.preview = ''; } } catch (e) { }
        if (sheet()) repaint(); else { const keep = sec; open(); sec = keep; repaint(); }   /* 21 Dec 2026: open() starts at her page's top; the section asked for is opened after it */
        setTimeout(() => { const el = q('#mhSec'); if (!el) return; try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { } }, 60);
        return true;
    }
    function door(k) {
        if (k === 'look') { try { if (W.LowiCompanion && W.LowiCompanion.open && W.LowiCompanion.open()) return; } catch (x) { } openSec('grow'); return; }
        if (sec === k) { sec = ''; repaint(); return; }
        openSec(k);
    }
    function rankHtml() { try { return W.LowiMistyRank && W.LowiMistyRank.html ? W.LowiMistyRank.html() : ''; } catch (e) { return ''; } }
    function peakHtml() { try { return W.LowiMistyPeak && W.LowiMistyPeak.html ? W.LowiMistyPeak.html() : ''; } catch (e) { return ''; } }
    function scaleHtml() { try { return W.LowiMistyScale && W.LowiMistyScale.html ? W.LowiMistyScale.html() : ''; } catch (e) { return ''; } }
    /* BH-017 (run 17): a card that is still sliding away (its overlay is .off) is not open; holding Misty again in that moment
       used to repaint the closing card and open nothing */
    function sheet() { return Array.from(D.querySelectorAll('#mistyHub')).find(e => !(e.closest && e.closest('.r2-ov.off'))) || null; }
    function open(sayOverride) {
        const R2 = W.LowiR2; if (!R2 || !R2.sheet) return false;
        if (sheet()) { repaint(sayOverride); return true; }
        try { if (W.LowiWorldHome && W.LowiWorldHome.state && W.LowiWorldHome.state.today) W.LowiWorldHome.openToday(false); } catch (e) { }
        tab = 'today'; sec = '';
        R2.sheet(html(sayOverride), { cls: 'wh-ms-ov mh-ov one-sheet' });
        headFill();
        try { W.LowiWorldHome && W.LowiWorldHome.syncX && setTimeout(W.LowiWorldHome.syncX, 20); } catch (e) { }
        hideNudge();
        return true;
    }
    function repaint(sayOverride) {
        const ex = sheet(); if (!ex) return;
        const t = D.createElement('div'); t.innerHTML = html(sayOverride);
        /* BH-016: keep focus on the same button (mood, Glow, ...) instead of dropping it to the page */
        if (W.LowiR2 && W.LowiR2.keepFocus) W.LowiR2.keepFocus(ex, t.firstChild); else ex.replaceWith(t.firstChild);
        headFill();
    }
    function close() { const ex = sheet(); const ov = ex && ex.closest('.r2-ov'); try { if (ov && W.LowiR2 && W.LowiR2.close) W.LowiR2.close(ov); else if (ov) ov.remove(); } catch (e) { ov && ov.remove(); } }
    /* 9 Dec 2026: talking is her talk field at the top of Home (jelly-talk.js); the AI chat only where she has no aquarium */
    function talk() {
        const J = jstate('LowiJellyHome');
        if (W.LowiJellyTalk && W.LowiJellyTalk.open && J && J.on) { try { W.LowiJellyTalk.open(); return; } catch (x) { console.error(x); } }
        try { W.LowiAsk && W.LowiAsk.open({}); } catch (x) { console.error(x); }
    }
    /* planting from her garden page happens at Home: her page steps aside with the garden page */
    D.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('#jgPage [data-jg="plant"]'); if (b && !b.disabled && sheet()) close(); }, true);
    /* her pearl or her shell, from her page: she plays with it at Home, the view comes back to her, and if she cannot yet (the page is
       still going), it is tried again a few times */
    function playThing(id, n) {
        n = n | 0; const Th = W.LowiJellyThings, J = W.LowiJellyHome; if (!Th || !Th.scene) return;
        try { J && J.holo && J.holo(false); J && J.awake && J.awake(40); } catch (x) { }
        try { const hs = W.LowiHomeStream; hs && hs.center && hs.center(); } catch (x) { }
        let ok = false; try { ok = !!Th.scene(id === 'shell' ? 'shell:tune' : 'chase'); } catch (x) { }
        if (!ok && n < 6) setTimeout(() => playThing(id, n + 1), 400);
    }
    /* through her eyes (stream-ride.js): once her page has stepped aside and Home is back, tried again a few times until it can */
    function povGo(n) {
        const SR = W.LowiStreamRide; if (!SR || !SR.pov) return;
        try { const J = W.LowiJellyHome; J && J.holo && J.holo(false); } catch (x) { }
        let ok = false; try { ok = !!SR.pov(); } catch (x) { ok = false; }
        if (!ok && n < 8) setTimeout(() => povGo(n + 1), 400);
    }
    function goodnight() {
        try { localStorage.setItem(GN_KEY, nightKey()); } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:goodnight', { detail: { night: nightKey() } })); } catch (e) { }
        try { navigator.vibrate && navigator.vibrate(10); } catch (e) { }
        repaint();
    }
    D.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('#mistyHub [data-mh]'); if (!b) return;
        const k = b.dataset.mh;
        if (k === 'mood') {
            try { W.LowiCell && W.LowiCell.setMood(b.dataset.mood); } catch (x) { }
            const v = cell();
            repaint(v && v.mood ? cellCopy('thanks') : '');
        } else if (k === 'goodnight') goodnight();
        else if (k === 'door') door(b.dataset.door);
        else if (k === 'tab') { const t = b.dataset.tab; if (TABS.indexOf(t) >= 0 && t !== tab) { tab = t; if (t !== 'misty') sec = ''; repaint(); const sc = q('#mistyHub'); const ov = sc && sc.closest('.r2-ov'); const pane = ov && (ov.querySelector('.r2-sh') || ov); try { const hd = q('#mistyHub .mh-seg'); if (hd && pane && pane.scrollTop > hd.offsetTop) pane.scrollTop = Math.max(0, hd.offsetTop - 8); } catch (x) { } setTimeout(() => { const n = q('#mistyHub .mh-tab.on'); try { n && n.focus({ preventScroll: true }); } catch (x) { } }, 20); } }
        else if (k === 'sback') { const was = sec; sec = ''; repaint(); setTimeout(() => { const d = q('#mistyHub [data-door="' + was + '"]'); if (!d) return; try { d.scrollIntoView({ block: 'center', behavior: 'smooth' }); d.focus({ preventScroll: true }); } catch (x) { } }, 40); }
        else if (k === 'forms') door('look');
        else if (k === 'glow') openSec('aura');
        else if (k === 'rename') renameOpen();
        else if (k === 'talk') { close(); setTimeout(talk, 360); }
        else if (k === 'garden') { try { W.LowiJellyGarden && W.LowiJellyGarden.open(); } catch (x) { console.error(x); } }
        else if (k === 'letters') { try { W.LowiLetters && W.LowiLetters.open && W.LowiLetters.open(); } catch (x) { console.error(x); } }
        else if (k === 'thing') { const th = b.dataset.thing; close(); setTimeout(() => playThing(th), 420); }
        else if (k === 'pov') { close(); setTimeout(() => povGo(0), 420); }   /* through her eyes, at Home */   /* she is right there at Home with it, and plays */
        else if (k === 'hist') { sec = sec === 'hist' ? '' : 'hist'; repaint(); if (sec) setTimeout(() => { const el = q('#mhSec'); if (el) try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (x) { } }, 60); }
        else if (k === 'you') { close(); setTimeout(() => { try { W.LowiNutriStats && W.LowiNutriStats.open && W.LowiNutriStats.open(); } catch (x) { console.error(x); } }, 360); }
        else if (k === 'cycle') { try { W.LowiCycleWorld && W.LowiCycleWorld.hubOpen && W.LowiCycleWorld.hubOpen(); } catch (x) { } }
        else if (k.indexOf('t-') === 0 && TODAY_ACT[k.slice(2)]) { const go = TODAY_ACT[k.slice(2)]; close(); setTimeout(() => { try { go(); } catch (x) { console.error(x); } }, 360); }
    });

    /* ---------- rename (Oct 19, aura-rename task; Emmanuel's friend: "change the name manually ... when their companion gets a
       name"). The pencil next to the name turns it into a small field: Save / Cancel, Enter saves, Escape cancels. Only the name
       changes (LowiBirthCompanion.rename): the look stays. Empty goes back to the generated name. ---------- */
    function autoName() { try { const B = W.LowiBirthCompanion; if (B && B.has && B.has()) { const c = B.get(); return (c && (c.autoName || c.name)) || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); } } catch (e) { } return (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); }
    const q = sel => { const h = sheet(); return h ? h.querySelector(sel) : null; };   /* BH-017: only the open card, never one sliding away */
    function renaming() { return !!q('.mh-rnf'); }
    function renameOpen() {
        const box = q('.mh-name'); if (!box || renaming()) return;
        const cur = name(), auto = autoName();
        box.insertAdjacentHTML('afterend', '<form class="mh-rnf" data-back-layer novalidate><label class="mh-rnl"><span>' + esc(T('Name', 'Name', 'Nombre')) + '</span><input name="n" type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="' + esc(cur) + '"></label>' +
            '<div class="mh-rnb"><button type="submit" class="mh-rns">' + esc(T('Save', 'Speichern', 'Guardar')) + '</button><button type="button" class="mh-rnx" data-mhrnx>' + esc(T('Cancel', 'Abbrechen', 'Cancelar')) + '</button></div>' +
            (auto && auto !== cur ? '<small class="mh-rnh">' + esc(T('Leave it empty to go back to ' + auto + '.', 'Leer lassen, dann hei\u00dft es wieder ' + auto + '.', 'D\u00e9jalo en blanco para volver a ' + auto + '.')) + '</small>' : '') +
            '<p class="mh-rne" role="alert" hidden></p></form>');
        box.hidden = true; const pen = q('.mh-rn'); if (pen) pen.hidden = true;
        const inp = q('.mh-rnf input');
        if (inp) { try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { } }
    }
    function renameClose(focusPen) {
        const f = q('.mh-rnf'), box = q('.mh-name');
        if (f) f.remove(); if (box) box.hidden = false;
        const pen = q('.mh-rn'); if (pen) pen.hidden = false;
        if (focusPen) { const b = q('.mh-rn'); if (b) try { b.focus({ preventScroll: true }); } catch (e) { } }
    }
    function renameSave(f) {
        const inp = f.querySelector('input'), err = f.querySelector('.mh-rne');
        const B = W.LowiBirthCompanion;
        const r = B && B.rename ? B.rename(inp ? inp.value : '') : { ok: false, why: 'save' };
        if (!r.ok) {
            if (err) { err.hidden = false; err.textContent = r.why === 'save' ? T('Couldn\u2019t save the name. Please try again.', 'Der Name lie\u00df sich nicht speichern. Bitte nochmal versuchen.', 'No se pudo guardar el nombre. Int\u00e9ntalo de nuevo.') : T('Use at least one letter or number.', 'Mindestens ein Buchstabe oder eine Zahl, bitte.', 'Usa al menos una letra o un n\u00famero.'); }
            if (inp) inp.setAttribute('aria-invalid', 'true');
            return;
        }
        repaint();
        const b = q('.mh-rn'); if (b) try { b.focus({ preventScroll: true }); } catch (e) { }
        try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
        try { W.LowiR2.toast(r.reset ? T('Back to ' + r.name, 'Hei\u00dft wieder ' + r.name, 'Vuelve a llamarse ' + r.name) : T('Now called ' + r.name, 'Hei\u00dft jetzt ' + r.name, 'Ahora se llama ' + r.name)); } catch (e) { }
    }
    D.addEventListener('submit', e => { const f = e.target && e.target.closest && e.target.closest('#mistyHub .mh-rnf'); if (!f) return; e.preventDefault(); renameSave(f); });
    D.addEventListener('click', e => { if (e.target.closest && e.target.closest('#mistyHub [data-mhrnx]')) { e.preventDefault(); renameClose(true); } });
    /* Escape cancels the rename, not the whole card. Back (Safari swipe / Android back) sends Escape too: the form carries
       data-back-layer so back-swipe.js sees that back closed it and stays in the app (bug hunt Oct 24 17:02). */
    /* 9 Dec 2026 (Back audit): Escape (and so the phone's Back, back-swipe.js) on an open section folds it away first, while her page is on top */
    D.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !sec || e.defaultPrevented) return;
        const s = sheet(), b = s && s.querySelector('.mh-sback'); if (!b) return;
        if (e.target && e.target.closest && e.target.closest('#mistyHub .mh-rnf')) return;
        const ov = s.closest('.r2-ov'); let top = null; try { top = W.LowiR2 && W.LowiR2.top ? W.LowiR2.top() : null; } catch (x) { }
        if (top && ov && top !== ov) return;
        e.preventDefault(); e.stopImmediatePropagation(); b.click();
    }, true);
    D.addEventListener('keydown', e => { if (e.key !== 'Escape' || !e.target || !e.target.closest || !e.target.closest('#mistyHub .mh-rnf')) return; e.preventDefault(); e.stopImmediatePropagation(); renameClose(true); }, true);
    function openDetails(tab) { try { if (W.LowiWorldHome && W.LowiWorldHome.openDetails) return W.LowiWorldHome.openDetails(tab); } catch (e) { } return false; }
    /* lowi:aura / lowi:companion (Oct 19): a new aura or name shows on the card right away; a background repaint never wipes a
       half-typed rename */
    ['lowi:herb-xp', 'lowi:cell-state', 'lowi:meal-logged', 'lowi:lang', 'lowi:aura', 'lowi:companion', 'lowi:meal-thumbs'].forEach(ev => W.addEventListener(ev, () => { if (sheet() && !renaming()) repaint(); }));

    /* ---------- Misty's nudges on Home ---------- */
    /* Oct 25 2026, 08:01 (Eman, iPhone screenshot of the little bubble and the Today sheet it opened: "Nuke it. I don't know what
       this is for anymore."): the nudge is retired. It popped up and faded before anyone knew it was tappable, and it only ever led
       into the overloaded Today sheet, which is retired too (world-home.js TODAY_RETIRED). What it pointed at stays reachable with
       no bubble: the surprise after a journey, the sun and the weekly goal are round bubbles on Misty's card (todayHtml below),
       Goodnight stays on her card at night. The code below is kept for its pure helpers (candidates, nudgeSpot) but never shows. */
    const NUDGES_RETIRED = true;
    const NUDGE_GAP = 90e3, NUDGE_SHOW = 11e3, NUDGE_DAY_MAX = 4, SETTLE = 3500;
    let nudge = null, nudgeEl = null, hideT = 0, homeSince = 0, lastShown = 0;
    const NUDGE_RETRY = 10 * 60e3, NUDGE_SHOWS_MAX = 8, retry = {}, shows = [];
    function seen() { try { const s = JSON.parse(localStorage.getItem(NUDGE_KEY) || '{}'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
    function markSeen(key) {
        const s = seen(), now = Date.now(); s[key] = now;
        Object.keys(s).forEach(k => { if (now - s[k] > 3 * 864e5) delete s[k]; });
        try { localStorage.setItem(NUDGE_KEY, JSON.stringify(s)); } catch (e) { }
    }
    function shownToday() { const s = seen(), d = dayKey(); return Object.values(s).filter(t => dayKey(t) === d).length; }
    function tripKey() { try { const b = W.LowiBodyTrips && W.LowiBodyTrips.state && W.LowiBodyTrips.state(); const t = b && b.trip; return t ? String(t.place || '') + ':' + String(t.start || t.at || t.ts || t.until || dayKey()) : dayKey(); } catch (e) { return dayKey(); } }
    /* what in Today needs you right now, most important first (one at a time) */
    function candidates() {
        const out = [], home = D.getElementById('spHome');
        if (home && home.querySelector('[data-bt="bar"].back')) out.push({ key: 'trip:' + tripKey(), row: '[data-bt="bar"].back', text: T('I\u2019m back! Open Today for your surprise.', 'Bin zur\u00fcck! \u00d6ffne Heute f\u00fcr deine \u00dcberraschung.', '\u00a1Volv\u00ed! Abre Hoy para tu sorpresa.') });
        let sun = null; try { sun = W.LowiSun && W.LowiSun.live && W.LowiSun.live(); } catch (e) { }
        if (sun && sun.full && !sun.away) out.push({ key: 'sun:' + dayKey(), row: '.ls-row, [class*="ls-"].full', text: T('My sun is full! Peek in Today.', 'Meine Sonne ist voll! Schau in Heute.', '\u00a1Mi sol est\u00e1 lleno! Mira en Hoy.') });
        if (isNight() && !saidGoodnight() && home && home.querySelector('.sp-next[data-sp="open"]')) out.push({ key: 'gn:' + nightKey(), row: '.sp-next[data-sp="open"]', text: T('I\u2019m sleepy\u2026 say goodnight in Today?', 'Ich bin m\u00fcde \u2026 sagst du mir in Heute gute Nacht?', 'Tengo sue\u00f1o\u2026 \u00bfme das las buenas noches en Hoy?') });
        return out;
    }
    /* why Misty stays quiet right now ('' = she may speak) */
    function quiet() {
        if (D.hidden) return 'hidden';
        /* Oct 17 (E-man): no nudges while Misty flies (autopilot or steering); nobody reads them then */
        if (H.classList.contains('mf-on')) return 'flying';
        const wh = W.LowiWorldHome;
        const tab = D.getElementById('tab-home');
        if (!tab || !tab.classList.contains('active')) return 'not-home';
        if (!H.classList.contains('wh-home')) return 'no-world';
        if (wh && wh.state && wh.state.today) return 'today-open';
        const busy = ['wh-today-open', 'gate-up', 'gx-hold'].find(c => H.classList.contains(c)); if (busy) return busy;
        try { const t = W.LowiR2 && W.LowiR2.top && W.LowiR2.top(); if (t && t.isConnected) return 'sheet'; } catch (e) { }
        if ([...D.querySelectorAll('.cf-ov.on, #drDay')].some(e => e.getBoundingClientRect().width > 0)) return 'overlay';
        const hint = D.getElementById('whHint'); if (hint && hint.classList.contains('on')) return 'hint';
        const b = D.getElementById('spBubble'); if (!b || !b.getBoundingClientRect().width) return 'no-misty';
        return '';
    }
    /* Oct 19 (bug hunt BH-002): on the ring Home the spot right above Misty's head sits on Settings, Water and Fuel, so the nudge
       covered them and a tap on their upper half opened Today instead. Controls are never covered: when the head spot touches one,
       the nudge moves to the top (or bottom) of the screen with no tail, like the guides' speech bubbles inside worlds (BH-001).
       Pure: m = Misty's rect {l, t, w}, b = nudge size {w, h}, obs = control rects {l, t, r, b}, view = {w, h}. */
    function nudgeSpot(m, b, obs, view) {
        const ov = (q, o) => Math.max(0, Math.min(q.l + b.w, o.r) - Math.max(q.l, o.l)) * Math.max(0, Math.min(q.t + b.h, o.b) - Math.max(q.t, o.t));
        const cost = q => (obs || []).reduce((c, o) => c + ov(q, o), 0);
        const cx = m.l + m.w / 2, half = b.w / 2;
        const head = { l: cx - half, t: Math.max(8, m.t - b.h - 10) };
        if (!cost(head)) return { x: cx, t: head.t, dock: false };
        const x = Math.max(10 + half, Math.min(view.w - 10 - half, cx));
        let best = null, bc = cost(head);
        for (const t of [56, view.h - b.h - 28]) { const q = { l: x - half, t }; const c = cost(q); if (c < bc) { bc = c; best = { x, t, dock: true }; } }
        return best || { x: cx, t: head.t, dock: false };
    }
    function nudgeObstacles() {
        const out = [];
        D.querySelectorAll('[data-orbit], #whPad').forEach(e => {
            const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
            const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
            out.push({ l: r.left - 4, t: r.top - 4, r: r.right + 4, b: r.bottom + 4 }); /* faded controls too: they come straight back */
        });
        return out;
    }
    function place() {
        if (!nudgeEl) return;
        const b = D.getElementById('spBubble'); if (!b) return;
        /* same spot as Misty's own speech line (world-home paintHint): right above her head, tail on her, unless that covers a control */
        const r = b.getBoundingClientRect();
        const s = nudgeSpot({ l: r.left, t: r.top, w: r.width }, { w: nudgeEl.offsetWidth, h: nudgeEl.offsetHeight }, nudgeObstacles(), { w: W.innerWidth, h: W.innerHeight });
        nudgeEl.style.left = Math.round(s.x) + 'px';
        nudgeEl.style.top = Math.round(s.t) + 'px';
        if (nudgeEl.classList.contains('mh-dock') !== s.dock) nudgeEl.classList.toggle('mh-dock', s.dock);
    }
    function showNudge(n) {
        const hud = D.getElementById('whHud') || (D.getElementById('whHint') || {}).parentElement || D.body;
        if (!nudgeEl || !nudgeEl.isConnected) {
            nudgeEl = D.createElement('button'); nudgeEl.type = 'button'; nudgeEl.id = 'mhNudge';
            nudgeEl.className = 'wh-hint wh-say mh-nudge';
            nudgeEl.setAttribute('aria-live', 'polite');
            nudgeEl.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tapNudge(); });
            hud.appendChild(nudgeEl);
        }
        /* only a deliberate tap on the nudge marks it (tapNudge); a nudge that fades unread may come back after NUDGE_RETRY */
        nudge = n; lastShown = Date.now(); retry[n.key] = lastShown; shows.push(lastShown);
        nudgeEl.textContent = n.text;
        nudgeEl.setAttribute('aria-label', n.text + ' \u00b7 ' + T('Open Today', 'Heute \u00f6ffnen', 'Abrir Hoy'));
        place();
        requestAnimationFrame(() => { nudgeEl && nudgeEl.classList.add('on'); });
        clearTimeout(hideT); hideT = setTimeout(hideNudge, W.LowiReadTime ? W.LowiReadTime.atLeast(n.text, NUDGE_SHOW) : NUDGE_SHOW); /* never shorter than its reading time */
    }
    function hideNudge() { clearTimeout(hideT); if (nudgeEl) nudgeEl.classList.remove('on'); nudge = null; }
    function tapNudge() {
        const n = nudge; hideNudge(); if (n) markSeen(n.key);
        try { W.LowiWorldHome && W.LowiWorldHome.openToday(true); } catch (e) { }
        if (!n || !n.row) return;
        /* Today repaints its rows while it opens, so keep re-finding the row and keep the glow on it for a moment */
        const sel = n.row.split(',').map(x => '#whToday ' + x.trim()).join(', ');
        let k = 0, scrolled = false;
        const iv = setInterval(() => {
            const r = D.querySelector(sel);
            if (r) {
                if (!scrolled) { scrolled = true; try { r.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }
                r.classList.add('mh-point');
            }
            if (++k > 10) { clearInterval(iv); D.querySelectorAll('.mh-point').forEach(x => x.classList.remove('mh-point')); }
        }, 260);
    }
    function tick() {
        if (NUDGES_RETIRED) { if (nudge) hideNudge(); return; }
        if (quiet()) { homeSince = 0; if (nudge) hideNudge(); return; }
        if (!homeSince) { homeSince = Date.now(); return; }
        if (nudge) { place(); return; }
        if (Date.now() - homeSince < SETTLE || Date.now() - lastShown < NUDGE_GAP || shownToday() >= NUDGE_DAY_MAX) return;
        /* misty-say (Oct 22): one message at a time: no nudge while Misty's speech bubble (praise.js) is up or has lines waiting */
        try { if (W.LowiPraise && W.LowiPraise.talking && W.LowiPraise.talking()) return; } catch (e) { }
        const now = Date.now(); while (shows.length && dayKey(shows[0]) !== dayKey(now)) shows.shift();
        if (shows.length >= NUDGE_SHOWS_MAX) return;
        const s = seen(), n = candidates().find(c => !s[c.key] && !(retry[c.key] && now - retry[c.key] < NUDGE_RETRY));
        if (n) showNudge(n);
    }
    /* retired: no 1.5 s timer any more (one less wake-up for the battery) */
    function boot() { if (NUDGES_RETIRED) { const old = D.getElementById('mhNudge'); if (old) old.remove(); return; } setInterval(tick, 1500); W.addEventListener('resize', place); }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();

    /* ---------- My day (Oct 25 2026) ----------
       The other things that only lived in the retired Today sheet: the six old day shortcuts (Check-ins, Meals, Your plate,
       Medicine, Shopping, Extras: index.html g2h panels), the macro goals (spirit.js data-sp=goals) and the "Your inside" row
       (inside-row.js #brRow). Reached from Community hold -> You -> My day (home-settings-sleep-v2.js route 'myday'): one small
       sheet, nothing else on it (Nov 5 2026: a Today card and grouped rows, see below). The rows mirror whatever #g2hTiles holds right now (index.html shows a tile
       only when its part has something), and a tap closes the sheet and does exactly what the old tile did. */
    /* Nov 5 2026 (Emmanuel: "nuke the bloat" in My day): the ten equal round bubbles, each a different old screen with no hint of
       what it held, became one calm list. On top one Today card: what today looks like in a few words (meals eaten, medicine taken,
       check-ins), with Catch up on today as the one main button and the day recap as a small second one. Below, short iOS-style
       groups (Food, Body, More), every row with its own live status line and a chevron. Nothing is gone: every row still does
       exactly what the old bubble did, and a row still only shows when its part has something (same #g2hTiles source). */
    const DAY_ICO = { macro: ICO.macro, inside: ICO.inside };
    const DAY_NAME = {
        morn: ['Check-ins', 'Check-ins', 'Controles'], meals: ['Meals today', 'Mahlzeiten heute', 'Comidas de hoy'],
        plan: ['Food log', 'Ess-Tagebuch', 'Registro de comidas'], meds: ['Medicine', 'Medikamente', 'Medicinas'],
        have: ['Shopping list', 'Einkaufsliste', 'Lista de compras'], more: ['SOS & streak', 'SOS & Serie', 'SOS y racha'],
        book: ['Recipes', 'Rezepte', 'Recetas']
    };
    const DAY_GROUP = { plan: 'food', meals: 'food', book: 'food', morn: 'body', meds: 'body', have: 'more', more: 'more' };
    function dayItems() {
        const out = [];
        /* Oct 29 2026 settings hub: "Heute nachtragen" is logging, not a setting, so it moved here from the settings list */
        if (W.LowiEveningCatchup && typeof W.LowiEveningCatchup.open === 'function') out.push({ k: 'catchup', g: 'top', b: T('Catch up on today', 'Heute nachtragen', 'Completar hoy'), sub: '', ico: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" style="fill:none;stroke:currentColor;stroke-width:1.8"/><path d="M8.4 12.2l2.5 2.5 4.8-5.2" style="fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"/></svg>' });
        if (W.LowiDayRecap) out.push({ k: 'recap', g: 'top', b: T('Day recap', 'Tagesr\u00fcckblick', 'Resumen del d\u00eda'), sub: '', ico: ICO.moon });
        D.querySelectorAll('#g2hTiles [data-g2h-open]').forEach(b => {
            const k = b.dataset.g2hOpen, lab = b.querySelector('b'), ic = b.querySelector('.g2h-ic'), sm = b.querySelector('small');
            if (!k || out.some(o => o.k === 'g-' + k)) return;
            const nm = DAY_NAME[k];
            /* Nov 10 2026: the hidden Home tiles are drawn in English and translated a moment later, so "Mein Tag" could show
               "2 meals" / "0/2 eaten" / "Add a reminder"; the words go through the dictionary here (a line already translated stays) */
            const tl = v => { try { return W.LowiLang && W.LowiLang.line ? W.LowiLang.line(v) : v; } catch (e) { return v; } };
            out.push({ k: 'g-' + k, g: DAY_GROUP[k] || 'more', b: nm ? T(nm[0], nm[1], nm[2]) : (lab ? tl(lab.textContent.trim()) : k), sub: sm ? tl(sm.textContent.trim()) : '', ico: ic ? ic.innerHTML : ICO.macro });
        });
        if (W.LowiSpirit) out.push({ k: 'macro', g: 'food', b: T('Macro goals', 'Makro-Ziele', 'Metas de macros'), sub: T('Protein, carbs, fat', 'Eiwei\u00df, Kohlenhydrate, Fett', 'Prote\u00edna, carbohidratos, grasa'), ico: DAY_ICO.macro });
        if (D.getElementById('brRow')) {
            let line = ''; try { line = W.LowiInside && W.LowiInside.health ? String(W.LowiInside.health().line || '') : ''; } catch (e) { }
            out.push({ k: 'inside', g: 'body', b: T('Your inside', 'Dein Inneres', 'Tu interior'), sub: line, ico: DAY_ICO.inside });
        }
        return out;
    }
    function dayAct(k) {
        if (k === 'catchup') { try { W.LowiEveningCatchup.open({ from: 'myday' }); } catch (x) { console.error(x); } return; }
        if (k.indexOf('g-') === 0) return proxy('data-g2h-open', k.slice(2));
        if (k === 'macro') return proxy('data-sp', 'goals');
        if (k === 'inside') { const r = D.getElementById('brRow'); if (r) r.click(); }
        if (k === 'recap' && W.LowiDayRecap) W.LowiDayRecap.open({ after: true });
    }
    const CHEV = '<svg class="mh-row-chev" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.5 1.5L6.5 7l-5 5.5" style="fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"/></svg>';
    function dayRow(it) {
        return '<button type="button" class="mh-row" data-myday="' + esc(it.k) + '"><span class="mh-row-ic" aria-hidden="true">' + it.ico + '</span>' +
            '<span class="mh-row-tx"><b>' + esc(it.b) + '</b>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' + CHEV + '</button>';
    }
    function dayDate() {
        try { return new Date().toLocaleDateString({ de: 'de-DE', es: 'es-ES' }[lang()] || 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }
    function dayHtml() {
        const its = dayItems();
        const a = aura() || {};
        const by = k => its.find(o => o.k === k);
        const top = its.filter(o => o.g === 'top');
        /* Today card: the three live status lines that say most about the day, as plain words */
        const noMeds = !D.querySelector('#tdMeds .td-med'); /* "Add a reminder" is a hint, not a fact about today */
        const facts = ['g-plan', 'g-meds', 'g-morn'].filter(k => !(k === 'g-meds' && noMeds)).map(by).filter(o => o && o.sub).map(o => o.sub);
        const catchup = by('catchup'), recap = by('recap');
        const card = (facts.length || top.length) ? '<section class="mh-dcard">' +
            '<p class="mh-dcard-k">' + esc(T('Today', 'Heute', 'Hoy')) + '</p>' +
            '<p class="mh-dcard-v">' + (facts.length ? esc(facts.join(' \u00b7 ')) : esc(T('Nothing logged yet', 'Noch nichts eingetragen', 'A\u00fan no hay nada'))) + '</p>' +
            (top.length ? '<div class="mh-dcard-acts">' +
                (catchup ? '<button type="button" class="mh-dbtn mh-dbtn-1" data-myday="catchup">' + esc(catchup.b) + '</button>' : '') +
                (recap ? '<button type="button" class="mh-dbtn mh-dbtn-2" data-myday="recap">' + esc(recap.b) + '</button>' : '') + '</div>' : '') +
            '</section>' : '';
        const GROUPS = [['food', T('Food', 'Essen', 'Comida')], ['body', T('Body', 'K\u00f6rper', 'Cuerpo')], ['more', T('More', 'Mehr', 'M\u00e1s')]];
        const lists = GROUPS.map(([g, name]) => {
            const rows = its.filter(o => o.g === g); if (!rows.length) return '';
            return '<p class="mh-dgrp">' + esc(name) + '</p><nav class="mh-list" aria-label="' + esc(name) + '">' + rows.map(dayRow).join('') + '</nav>';
        }).join('');
        return '<div class="mh mh-day" id="myDay" data-noi18n style="--a:' + esc(a.a || '#7cf0c0') + ';--b:' + esc(a.b || '#5ab0ff') + '">' +
            '<header class="mh-day-h"><h2 class="mh-day-t">' + esc(T('My day', 'Mein Tag', 'Mi d\u00eda')) + '</h2><small class="mh-day-d">' + esc(dayDate()) + '</small></header>' +
            (its.length ? card + lists : '<p class="mh-day-none">' + esc(T('Nothing here yet.', 'Hier ist noch nichts.', 'A\u00fan no hay nada.')) + '</p>') + '</div>';
    }
    function daySheet() { return Array.from(D.querySelectorAll('#myDay')).find(e => !(e.closest && e.closest('.r2-ov.off'))) || null; }
    function dayOpen() {
        const R2 = W.LowiR2; if (!R2 || !R2.sheet) return false;
        dayClose();
        R2.sheet(dayHtml(), { cls: 'wh-ms-ov mh-ov mh-day-ov' });
        try { W.LowiWorldHome && W.LowiWorldHome.syncX && setTimeout(W.LowiWorldHome.syncX, 20); } catch (e) { }
        if (!hasTiles()) refill(0);
        return true;
    }
    /* index.html re-renders the shortcut tiles when Home comes back (Community -> Home first): for a moment there are none, so the
       sheet fills them in as soon as they are back (a few short looks, then it stops) */
    function hasTiles() { return !!D.querySelector('#g2hTiles [data-g2h-open]'); }
    function refill(n) {
        setTimeout(() => {
            const ex = daySheet(); if (!ex) return;
            if (!hasTiles()) { if (n < 8) refill(n + 1); return; }
            const t = D.createElement('div'); t.innerHTML = dayHtml(); const fresh = t.firstElementChild;
            if (fresh) { ex.innerHTML = fresh.innerHTML; }
        }, 250);
    }
    function dayClose() { const ex = daySheet(); const ov = ex && ex.closest('.r2-ov'); try { if (ov && W.LowiR2 && W.LowiR2.close) W.LowiR2.close(ov); else if (ov) ov.remove(); } catch (e) { ov && ov.remove(); } }
    D.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('[data-myday]'); if (!b || !b.closest('#myDay')) return;
        const k = b.dataset.myday; dayClose(); setTimeout(() => { try { dayAct(k); } catch (x) { console.error(x); } }, 360);
    });
    W.LowiMyDay = { open: dayOpen, close: dayClose, items: dayItems, _html: dayHtml };

    W.LowiMistyHub = { open: (x) => { if (!sheet()) sec = ''; return open(x); }, openSec, close, repaint, openAura, goodnight, saidGoodnight, nightKey, candidates, tick, quiet, nudgeSpot, nudgesRetired: NUDGES_RETIRED, todayItems, _html: html };
})();

/* Oct 23 2026 (Eman: "when we check our own Misty stats, that's where we see where Misty's ranked, worldwide basically. So people get
   kind of motivated to see where they're ranked. Like a little preview, a very tiny preview, to others."): the rank peek in Misty's
   card. One small glass pill right under her picture and name: a small label (Worldwide \u00b7 board), the short value (#3) at the same size, and three
   tiny companions: the one just above, Misty, the one just below. Rules from ranking-core.js peek (the live Ranking's rows: real
   accounts only, Eman's accounts once, no bots); the board is the one where her place is best, a tie goes to All time. Hidden when
   she isn't on any board or is alone on it. A tap opens Community > Ranking on that board, at Your place. */
(() => {
    'use strict';
    const W = window, D = document;
    if (W.LowiMistyRank) return;
    const K = () => W.LowiRankingCore, CC = () => W.LowiCompanionCore, LC = () => W.LowiCompanion, R3 = () => W.LowiR3;
    const LI = () => { try { return Math.max(0, ['en', 'de', 'es'].indexOf(((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || D.documentElement.lang || 'en').slice(0, 2))); } catch (e) { return 0; } };
    const TX = {
        world: ['Worldwide', 'Weltweit', 'Mundial'],
        w: ['Week', 'Woche', 'Semana'], m: ['Month', 'Monat', 'Mes'], all: ['All time', 'Gesamt', 'Total'],
        aria: ['{name} is number {n} worldwide, {per}. Open the Ranking', '{name} ist weltweit auf Platz {n}, {per}. Rangliste \u00f6ffnen', '{name} est\u00e1 en el puesto {n} mundial, {per}. Abrir la clasificaci\u00f3n']
    };
    const tr = (k, v) => { let s = (TX[k] || [k])[LI()] || TX[k][0]; for (const x in v || {}) s = s.split('{' + x + '}').join(String(v[x])); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    let looks = {}, fetchedAt = 0, fetching = false, last = null;
    function data() {
        const k = K(), r = R3(); if (!k || !k.peek || !r || !r.everyone) return null;
        let ppl = [], care = null;
        try { ppl = r.everyone() || []; const m = r.me && r.me(); care = m && m.care; } catch (e) { return null; }
        try { return k.peek(ppl, Date.now(), care); } catch (e) { return null; }
    }
    /* Bug hunt Oct 24: the pill's label (read out by VoiceOver) named the old herb auto name ("Sunny Leaf is number 2 worldwide")
       while the card above it says "Misty" or the name you gave. Same BH-006 chain as the card: own companion > a typed name > Misty. */
    function myName() { try { const B = W.LowiBirthCompanion; if (B && B.displayName) { const n = B.displayName(); if (n) return n; } } catch (e) { } const pick = v => { v = v == null ? '' : String(v).trim(); return v ? v.slice(0, 24) : ''; }; let auto = ''; try { auto = pick(W.LowiHerbIdentity && W.LowiHerbIdentity.autoName && W.LowiHerbIdentity.autoName()); } catch (e) { } const typed = v => { v = pick(v); return v && v !== auto ? v : ''; }; let n = ''; try { const t = W.LowiHerbTamagotchi, p = t && t.readPrefs && t.readPrefs(); n = typed(p && p.name); } catch (e) { } if (!n) try { const R = W.LowiR2, st = R && R.S && R.S(); n = typed(st && st.herb && st.herb.name); } catch (e) { } return n || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); }
    function genomeOf(p) {
        const C = CC(); if (!C || !p) return null;
        if (p.me) { try { return LC() && LC().genome ? LC().genome() : null; } catch (e) { return null; } }
        let f = {}; try { f = (LC() && LC().friendLooks && LC().friendLooks()) || {}; } catch (e) { }
        const code = K().lookFor(p, Object.assign({}, f, looks));
        try { return code ? C.decode(code) : null; } catch (e) { return null; }
    }
    function face(x, slot) {
        if (!x) return '';
        const g = genomeOf(x.p); let s = '';
        /* 9 Dec 2026: the new body for everyone (companion-portrait.js), yours as on Home */
        try { const P = W.LowiPortrait; if (P && P.svg) s = x.p.me && P.own ? P.own('mhrk' + slot, { level: x.lv }) : P.svg(g, 'mhrk' + slot, { level: x.lv }); } catch (e) { s = ''; }
        if (!s && g) { try { s = CC().miniSVG(g, 'mhrk' + slot); } catch (e) { s = ''; } }
        return '<span class="mh-rk-f ' + slot + (s ? '' : ' hid') + '" aria-hidden="true">' + (s || '<i></i>') + '</span>';
    }
    async function fetchLooks(uids) {
        uids = uids.filter(u => u && !/^(bot|demo|sample)[:_-]/i.test(u) && !looks[u]);
        if (fetching || !uids.length || Date.now() - fetchedAt < 120000) return;
        const X = W.LOWI_CLOUD_X; if (!X || !X.client) return;
        try { const st = X.state(); if (!st || !st.live) return; } catch (e) { return; }
        fetching = true;
        try {
            const sb = await X.client();
            const r = await sb.from('profiles').select('id,look').in('id', uids.slice(0, 4));
            if (!r.error && Array.isArray(r.data)) {
                const C = CC();
                r.data.forEach(row => { if (row && row.look && (!C || C.decode(row.look))) looks[row.id] = row.look; });
                fetchedAt = Date.now();
                const fresh = html();
                D.querySelectorAll('.mh-rk').forEach(el => { const t = D.createElement('div'); t.innerHTML = fresh; if (t.firstChild) el.replaceWith(t.firstChild); });
            }
        } catch (e) { } finally { fetching = false; }
    }
    function html() {
        const d = data(); last = d;
        if (!d) return '';
        const per = tr(d.k);
        setTimeout(() => fetchLooks([d.up, d.down].filter(Boolean).map(x => String(x.p.uid || ''))), 0);
        return '<button type="button" class="mh-rk" data-mhrk="' + esc(d.k) + '" aria-label="' + esc(tr('aria', { name: myName(), n: d.rank, per })) + '">' +
            '<span class="mh-rk-t"><span class="mh-rk-l">' + esc(tr('world')) + ' \u00b7 ' + esc(per) + '</span><b class="mh-rk-v num">#' + d.rank + '</b></span>' +
            '<span class="mh-rk-fs" aria-hidden="true">' + face(d.up, 'up') + face(d.me, 'me') + face(d.down, 'dn') + '</span>' +
            '<span class="mh-rk-go" aria-hidden="true">\u203a</span></button>';
    }
    /* Community > Ranking on that board, then Your place glows for a moment */
    function open(k) {
        const R = W.LowiRanking; if (!R || !R.open) return false;
        try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
        try { if (k && R.setPeriod) R.setPeriod(k); } catch (e) { }
        R.open();
        let n = 0;
        const find = () => {
            const me = D.querySelector('.rk .rk-me');
            if (me && me.getClientRects().length) {
                try { me.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
                me.classList.add('mh-rk-hi'); setTimeout(() => me.classList.remove('mh-rk-hi'), 1800);
                return;
            }
            if (++n < 30) setTimeout(find, 120);
        };
        setTimeout(find, 200);
        return true;
    }
    D.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('#mistyHub [data-mhrk]'); if (!b) return;
        e.preventDefault(); open(b.dataset.mhrk);
    });
    W.LowiMistyRank = { html, open, data, last: () => last };
})();
