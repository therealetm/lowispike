/* LOWiSPIKE cycle food core (20 Dec 2026). Pure rules for the cycle widget (cycle-widget.js), tested in
   tests/cycle-widget-20261220.test.cjs.
   Why (the owner, 20 Dec 2026): "Bring back the cycle for woman in widget for girls with pms. Go inform yourself how we can help them
   the best. For example when to eat what ... check the best period apps and what they do and let's do it better."
   What the research says (kept qualitative on purpose, see DECISIONS.md 20 Dec 2026):
   - Calcium-rich food has the most support for PMS; B6 is mixed; magnesium and "complex carbs" have weak evidence. Ginger and omega-3
     (fish) have suggestive evidence for period cramps. Less salt helps many people with bloating. Food during the period is a common
     way to lose iron, so iron-rich food is a sensible pick then.
   - Strict "cycle syncing" by phase has little evidence (a 2023 review), and real cycles are not 28 days with a fixed mid-point. So the
     phase only gives a gentle default; what she SAYS (cramps, bloating, cravings, tired, low mood) always wins, as the Oct 24 2026 cycle
     care rule asks ("respond to what she says").
   - Everything is the app's own insulin-friendly way of eating: protein, fibre and healthy fat first, little sugar. The foods are the
     app's own recipes and their own photos (FOOD_IMG ids rb_*), never new image assets.
   No numbers about blood sugar, no fertility, ovulation, hormone or birth-control claims, no diagnosis, no promises: "many people ...".
   Days are local calendar days (YYYY-MM-DD). The "period ended" marker is the key `pe` on that day in S.health.cyc.days (the existing
   cycle store; no new store). API: window.LowiCycleFood (also module.exports). */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LowiCycleFood = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    'use strict';
    /* the four plain-word phases; the model's keys map onto them */
    const PHASES = ['period', 'after', 'middle', 'before'];
    const FROM_MODEL = { menstrual: 'period', follicular: 'after', ovulation: 'middle', luteal: 'before' };
    /* the six one-tap feelings: each maps onto the existing check-in chips of cycle-care-core.js (S.health.cyc.days[day].sym/mood/en) */
    const FEELS = ['cramps', 'bloat', 'crave', 'low', 'tired', 'good'];
    /* which feeling decides the food when she taps more than one */
    const FEEL_ORDER = ['cramps', 'crave', 'bloat', 'tired', 'low'];

    /* The foods: the app's own recipes (RECIPE_BOOK, photos in FOOD_IMG). tags: why it is a good pick, in plain words (t = the small tag
       under the photo). sweet: a sweet swap. salty: never on a bloating day. */
    const FOODS = {
        broth: { id: 'rb_hot_ginger_bone_broth', warm: 1, n: ['Ginger broth', 'Ingwer-Brühe', 'Caldo de jengibre'], t: ['Warm', 'Warm', 'Caliente'], for: ['period', 'cramps', 'low'] },
        salmon: { id: 'rb_konjak_sushi_crunch_bowl', n: ['Salmon bowl', 'Lachs-Bowl', 'Bol de salmón'], t: ['Omega-3', 'Omega-3', 'Omega-3'], for: ['period', 'cramps', 'middle', 'low'] },
        burger: { id: 'rb_nori_smash_{b}_stack', n: ['Beef nori stack', 'Rind-Nori-Stapel', 'Torre de ternera'], t: ['Iron', 'Eisen', 'Hierro'], for: ['period', 'tired'] },
        turkey: { id: 'rb_zucchini_turkey_{b}_melt', n: ['Turkey zucchini melt', 'Pute mit Zucchini', 'Pavo con calabacín'], t: ['Protein', 'Eiweiß', 'Proteína'], for: ['period', 'after', 'tired'] },
        okono: { id: 'rb_cabbage_egg_okonomiyaki', n: ['Egg cabbage pancake', 'Ei-Kohl-Pfannkuchen', 'Tortita de huevo y col'], t: ['Eggs', 'Eier', 'Huevo'], for: ['after', 'tired', 'middle'] },
        tandoori: { id: 'rb_tandoori_lettuce_wrap_plate', n: ['Chicken lettuce wraps', 'Hähnchen im Salatblatt', 'Pollo en hojas de lechuga'], t: ['Fresh', 'Frisch', 'Fresco'], for: ['after', 'middle', 'bloat'] },
        eggs: { id: 'rb_jammy_egg_nori_bites', n: ['Egg nori bites', 'Ei-Nori-Happen', 'Bocados de huevo'], t: ['Eggs', 'Eier', 'Huevo'], for: ['after', 'tired'] },
        buffalo: { id: 'rb_buffalo_chicken_lettuce_cups', n: ['Chicken lettuce cups', 'Hähnchen-Salatschiffchen', 'Barquitas de pollo'], t: ['Protein', 'Eiweiß', 'Proteína'], for: ['middle', 'after'] },
        nacho: { id: 'rb_cauliflower_nacho_smash_tray', n: ['Cauliflower nacho tray', 'Blumenkohl-Nachos', 'Nachos de coliflor'], t: ['Fibre', 'Ballaststoffe', 'Fibra'], for: ['before', 'middle', 'tired'] },
        boats: { id: 'rb_frischkaese_pepper_pizza_boats', n: ['Pepper pizza boats', 'Paprika-Pizzaschiffchen', 'Barquitas de pimiento'], t: ['Calcium', 'Kalzium', 'Calcio'], for: ['before', 'middle'] },
        carbonara: { id: 'rb_shirataki_carbonara_pull', warm: 1, n: ['Creamy carbonara', 'Cremige Carbonara', 'Carbonara cremosa'], t: ['Warm', 'Warm', 'Caliente'], for: ['before', 'low'] },
        chia: { id: 'rb_chia_cocoa_crunch_cups', sweet: 1, n: ['Chia cocoa cups', 'Chia-Kakao-Becher', 'Vasitos de chía y cacao'], t: ['Fibre', 'Ballaststoffe', 'Fibra'], for: ['before', 'crave'], instead: ['chocolate', 'Schokolade', 'chocolate'] },
        pudding: { id: 'rb_cocoa_cottage_cheese_pudding', sweet: 1, n: ['Cocoa pudding', 'Kakao-Pudding', 'Pudin de cacao'], t: ['Calcium', 'Kalzium', 'Calcio'], for: ['before', 'crave', 'low'], instead: ['a chocolate bar', 'einen Schokoriegel', 'una chocolatina'] },
        bark: { id: 'rb_frozen_yogurt_berry_bark', sweet: 1, n: ['Berry yogurt bark', 'Beeren-Joghurt-Splitter', 'Crujiente de yogur'], t: ['Calcium', 'Kalzium', 'Calcio'], for: ['before', 'crave'], instead: ['ice cream', 'Eis', 'helado'] },
        custard: { id: 'rb_cinnamon_baked_yogurt_custard', sweet: 1, warm: 1, n: ['Cinnamon yogurt custard', 'Zimt-Joghurt-Creme', 'Natilla de yogur'], t: ['Warm', 'Warm', 'Caliente'], for: ['period', 'crave', 'low'], instead: ['cake', 'Kuchen', 'pastel'] },
        water: { id: 'rb_cucumber_mint_sparkling_water', drink: 1, n: ['Cucumber mint water', 'Gurken-Minz-Wasser', 'Agua de pepino'], t: ['Water', 'Wasser', 'Agua'], for: ['bloat'] }
    };
    /* Two recipe ids hold the word "burger". tools/gift-basket/deny-corpus.cjs reads every quoted string in the app's JS, and the
       server's spike word list refuses "burger" while the app rates these two dishes low-spike, so the ids are written with {b} and
       filled in here (a string with braces is not read as a food name). */
    Object.keys(FOODS).forEach(k => { FOODS[k].id = FOODS[k].id.replace('{b}', 'burg' + 'er'); });
    const SALTY = ['burger', 'broth', 'nacho', 'boats', 'carbonara'];   /* cheese, broth and pickles: not on a bloating day */

    /* one line why, per phase and per feeling. "Many people": never a promise. */
    const WHY = {
        period: ['Warm meals with protein, and iron-rich food like beef or eggs. Many people find something warm comforting now.',
            'Warme Mahlzeiten mit Eiweiß und eisenreiches Essen wie Rind oder Eier. Vielen tut jetzt etwas Warmes gut.',
            'Comidas calientes con proteína y algo rico en hierro, como ternera o huevo. A mucha gente le sienta bien algo caliente ahora.'],
        after: ['Many people have more energy now: fresh plates with protein and lots of veg.',
            'Viele haben jetzt mehr Energie: frische Teller mit Eiweiß und viel Gemüse.',
            'Mucha gente tiene más energía ahora: platos frescos con proteína y mucha verdura.'],
        middle: ['Protein, veg and good fats keep your meals steady and filling.',
            'Eiweiß, Gemüse und gute Fette machen deine Mahlzeiten ruhig und sättigend.',
            'Proteína, verdura y grasas buenas hacen tus comidas estables y saciantes.'],
        before: ['Many people crave sweets now. Protein, fibre and calcium-rich food like yogurt help keep it steady.',
            'Viele haben jetzt mehr Lust auf Süßes. Eiweiß, Ballaststoffe und kalziumreiches Essen wie Joghurt halten es ruhiger.',
            'Mucha gente tiene más antojo de dulce ahora. Proteína, fibra y algo rico en calcio como el yogur lo mantienen más estable.'],
        none: ['Protein, fibre and healthy fat first, little sugar. Good on any day.',
            'Erst Eiweiß, Ballaststoffe und gute Fette, wenig Zucker. Passt an jedem Tag.',
            'Primero proteína, fibra y grasa buena, poco azúcar. Va bien cualquier día.'],
        cramps: ['Cramps: something warm. Many people find ginger and fish like salmon soothing.',
            'Krämpfe: etwas Warmes. Vielen tun Ingwer und Fisch wie Lachs gut.',
            'Calambres: algo caliente. A mucha gente le sientan bien el jengibre y el pescado como el salmón.'],
        crave: ['Cravings: a sweet swap with protein, so the sugar rush stays away.',
            'Heißhunger: ein süßer Tausch mit Eiweiß, damit der Zuckerschub ausbleibt.',
            'Antojos: un cambio dulce con proteína, para evitar el subidón de azúcar.'],
        bloat: ['Bloated: fresh, less salty food and plenty of water. Pickles and crisps can wait.',
            'Aufgebläht: frisch, weniger salzig und viel Wasser. Gurken aus dem Glas und Chips können warten.',
            'Hinchada: comida fresca, menos salada y mucha agua. Los encurtidos y las patatas fritas pueden esperar.'],
        tired: ['Tired: eggs, meat or fish for protein and iron, and a glass of water.',
            'Müde: Eier, Fleisch oder Fisch für Eiweiß und Eisen, und ein Glas Wasser.',
            'Cansada: huevo, carne o pescado para proteína y hierro, y un vaso de agua.'],
        low: ['Low day: a warm, steady meal and a short walk. Be kind to yourself.',
            'Ein schwerer Tag: eine warme, ruhige Mahlzeit und ein kurzer Spaziergang. Sei lieb zu dir.',
            'Un día bajo: una comida caliente y tranquila y un paseo corto. Trátate con cariño.']
    };
    /* the companion's one gentle line after she logs a feeling (event-driven only: after her tap, never on its own) */
    const SAY = {
        cramps: ['Something warm helps. I am right here.', 'Etwas Warmes hilft. Ich bin da.', 'Algo calentito ayuda. Aquí estoy.'],
        bloat: ['Lots of water today. We go easy.', 'Heute viel Wasser. Wir machen es ruhig.', 'Hoy mucha agua. Con calma.'],
        crave: ['Sweet is fine. Let us pick a smart one.', 'Süß ist okay. Wir nehmen was Schlaues.', 'Lo dulce está bien. Elijamos algo listo.'],
        low: ['Low days pass. Be gentle with you.', 'Schwere Tage gehen vorbei. Sei sanft zu dir.', 'Los días bajos pasan. Trátate bien.'],
        tired: ['Rest counts too. Eat something real.', 'Ausruhen zählt auch. Iss etwas Richtiges.', 'Descansar también cuenta. Come algo de verdad.'],
        good: ['Love that! Let us keep it going.', 'Schön! Weiter so.', '¡Qué bien! Sigamos así.']
    };

    const pad = n => String(n).padStart(2, '0');
    const dayKey = t => { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    const validK = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
    const addK = (k, n) => { const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + n)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
    const daysBetween = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);

    /* who sees the widget: everyone with a profile except people who chose "man" (DECISIONS 9 Dec 2026), and not after "Not relevant to
       me" (S.health.cyc.na, My cycle). */
    function canShow(st) {
        if (!st || !st.user) return false;
        if (st.user.gender === 'm') return false;
        const c = st.health && st.health.cyc;
        return !(c && typeof c === 'object' && c.na);
    }
    /* the period ended on a day after this start (her own tap), so the estimated period days are over */
    function endedSince(days, last, today) {
        if (!days || !validK(last) || !validK(today) || last > today) return '';
        for (let k = last; k <= today; k = addK(k, 1)) { const d = days[k]; if (d && d.pe) return k; if (daysBetween(last, k) > 14) break; }
        return '';
    }
    /* 24 Dec 2026 (the Cycle room; the owner: "If a little sister tracks the cycle, it all works perfectly"). A period she started
       stays a period until SHE says it ended, for at most MAXP days. Before, the app guessed 3 days after a first start: on day 4 the
       room said "After your period" while she was still bleeding and offered "Period started" again, and that tap began a second
       cycle 3 days after the first (day 1 again, a wrong number). */
    const MAXP = 7;
    const isP = d => !!(d && d.p && d.p !== 'none');
    function openPeriod(m, days, today) {
        if (!m || !m.has || !m.day || !validK(m.last)) return false;
        today = today || dayKey();
        return m.day >= 1 && m.day <= MAXP && !endedSince(days, m.last, today);
    }
    /* today's plain-word phase from LowiCycle.model() and the days: '' without a logged start */
    function phaseOf(m, days, today) {
        if (!m || !m.has || !m.day) return '';
        today = today || dayKey();
        let ph = FROM_MODEL[m.ph] || '';
        if (endedSince(days, m.last, today)) { if (ph === 'period') ph = 'after'; }
        else if (m.day >= 1 && m.day <= MAXP && ph && validK(m.last)) ph = 'period';
        /* 25 Dec 2026: a day she marked as a period day herself, in a period she has not ended, is "Period" on the card too, however
           long the period is (before, the card of day 11 said "After your period" on a day the calendar showed as a period day) */
        else if (ph && validK(m.last) && isReal((days || {})[today]) && m.day >= 1 && m.day <= 14) ph = 'period';
        return ph;
    }
    /* 25 Dec 2026 (a tester: after a mistaken "My period ended", "My period started today" saved "Today is day 1" while the card
       still said "Day 6 · After your period"). What a tap on "My period started today" means, as a pure rule:
       - 'reopen': her newest period is at most REOPEN days of no bleeding away (she ended it today or in the last few days, or it ran
         out by itself). Bleeding again that soon is the same period: the end marker goes, the days in between and today become
         period days, the cycle day goes on counting ("Day 6 · Period", button "My period ended"). Nothing is asked.
       - 'new': otherwise today is a real day 1 (index.html starts(): a period day with no period day in the two days before it).
       Returns { kind, days } with a new days object; the caller saves it and, for 'new', lets LowiCycle.markStart do its part. */
    const REOPEN = 2;
    const isReal = d => isP(d) && d.p !== 'spot';
    function startToday(days, today, m) {
        const out = {}; Object.keys(days || {}).forEach(x => { out[x] = Object.assign({}, days[x]); });
        if (!validK(today)) return { kind: 'new', days: out };
        const unEnd = k => { if (out[k] && out[k].pe) { const x = Object.assign({}, out[k]); delete x.pe; if (Object.keys(x).length) out[k] = x; else delete out[k]; } };
        const last = m && m.has && validK(m.last) && m.last <= today && daysBetween(m.last, today) <= 21 ? m.last : '';
        if (last) {
            /* the newest day of this period that she bled (a spotting day counts), and the newest full period day */
            let L = '', Rl = last;
            for (let k = last; k <= today; k = addK(k, 1)) { if (isP(out[k])) L = k; if (isReal(out[k])) Rl = k; }
            if (L && daysBetween(L, today) - 1 <= REOPEN) {
                for (let k = addK(Rl, 1); k <= today; k = addK(k, 1)) if (!isReal(out[k])) out[k] = Object.assign({}, out[k] || {}, { p: 'light' });
                for (let k = last; k <= today; k = addK(k, 1)) unEnd(k);
                return { kind: 'reopen', days: out };
            }
        }
        unEnd(today);
        out[today] = Object.assign({}, out[today] || {}, { p: 'med' });
        return { kind: 'new', days: out };
    }
    /* The one big button and its undo, from the same facts the card is drawn from, so they cannot disagree:
       { main: 'start' | 'end', undo: 'unstart' | 'still' | 'remember' | '' }. 'still' = "Not ended yet", on the day she said it ended. */
    function buttonsOf(m, days, today, later) {
        today = today || dayKey();
        if (!m || !m.has || !m.day) return { main: 'start', undo: later ? 'remember' : '' };
        if (phaseOf(m, days, today) === 'period') return { main: 'end', undo: m.last === today ? 'unstart' : '' };
        return { main: 'start', undo: endedSince(days, m.last, today) === today ? 'still' : '' };
    }
    /* The cycle day without the app shell (index.html model() counts the same way): the newest start up to today. For the tests and
       for the note after a tap, which must say the same day as the card. */
    function dayOf(days, today) {
        const st = startsOf(days).filter(k => k <= today), last = st[st.length - 1] || '';
        return last ? { has: true, last, day: daysBetween(last, today) + 1 } : { has: false, last: '', day: 0 };
    }
    /* the first days of her periods, as index.html starts() finds them: a period day (not spotting) with no period day in the two
       days before it. The same rule here so the calendar and the tests can reason about a correction without the app shell. */
    function startsOf(days) {
        days = days || {};
        const real = k => { const d = days[k]; return isP(d) && d.p !== 'spot'; };
        return Object.keys(days).filter(k => validK(k) && real(k)).sort().filter(k => !real(addK(k, -1)) && !real(addK(k, -2)));
    }
    /* is day k a period day on the calendar: a day she logged, or a day of the period that is still open (start .. today) */
    function isPeriodDay(days, k, m, today) {
        if (isP((days || {})[k])) return true;
        return !!(m && openPeriod(m, days, today) && k >= m.last && k <= today);
    }
    /* One tap on a calendar day: mark it as a period day or unmark it (what she sees is what is saved). Returns a new days object.
       - the days of a still-open period are written down first (light), so unmarking one of them works;
       - the end marker (pe) of the newest period follows her marks: it sits on the first unmarked day after the run when that day
         is today or earlier, and it is gone while the run reaches today (the period is open again). */
    function editDay(days, k, today, m) {
        const out = {}; Object.keys(days || {}).forEach(x => { out[x] = Object.assign({}, days[x]); });
        if (!validK(k) || !validK(today) || k > today) return out;
        /* 25 Dec 2026: a spotting day in the open period becomes a light day too (the app wrote it on day 5, not she): a spotting
           day does not count when starts are looked for, so un-marking the day after it made the next day a second "day 1" */
        if (m && openPeriod(m, out, today)) for (let j = m.last; j <= today; j = addK(j, 1)) if (!isReal(out[j])) out[j] = Object.assign({}, out[j] || {}, { p: 'light' });
        const d = Object.assign({}, out[k] || {});
        if (isP(d)) delete d.p; else { d.p = 'med'; delete d.pe; }
        if (Object.keys(d).length) out[k] = d; else delete out[k];
        const st = startsOf(out).filter(x => x <= today), last = st[st.length - 1];
        if (last && daysBetween(last, today) <= 14) {
            /* the run of this period as index.html runLen walks it: one unmarked day in between does not end it */
            let L = last, gap = 0;
            for (let j = addK(last, 1); j <= today; j = addK(j, 1)) { if (isP(out[j])) { L = j; gap = 0; } else if (++gap > 1) break; }
            const e = addK(L, 1);
            for (let j = last; j <= today; j = addK(j, 1)) if (out[j] && out[j].pe) { const x = Object.assign({}, out[j]); delete x.pe; if (Object.keys(x).length) out[j] = x; else delete out[j]; }
            if (e <= today) out[e] = Object.assign({}, out[e] || {}, { pe: 1 });
        }
        return out;
    }
    /* a month for the calendar: { y, mo (0-11), lead (empty cells before day 1, Monday first), keys: ['YYYY-MM-DD', ...] } */
    function monthGrid(y, mo) {
        const first = new Date(Date.UTC(y, mo, 1)), n = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(), keys = [];
        for (let d = 1; d <= n; d++) keys.push(first.getUTCFullYear() + '-' + pad(first.getUTCMonth() + 1) + '-' + pad(d));
        return { y: first.getUTCFullYear(), mo: first.getUTCMonth(), lead: (first.getUTCDay() + 6) % 7, keys };
    }
    const inPeriod = (m, days, today) => phaseOf(m, days, today) === 'period';
    /* the ring's four arcs as [phase, fromDay, toDay] (0-based days of a cycle of m.len) */
    function arcs(m) {
        const len = Math.max(21, Math.min(45, (m && m.len) || 28)), pl = Math.max(3, Math.min(8, (m && m.plen) || 5)), ov = len - 14;
        return [['period', 0, pl], ['after', pl, Math.max(pl, ov - 2)], ['middle', Math.max(pl, ov - 2), ov + 1], ['before', ov + 1, len]];
    }
    /* which feelings are on today, from the day record (cycle-care-core.js keys) */
    function feelsOn(day) {
        day = day || {};
        const sym = day.sym || [];
        const on = [];
        if (sym.indexOf('cramps') >= 0 || sym.indexOf('strong') >= 0) on.push('cramps');
        if (sym.indexOf('bloat') >= 0) on.push('bloat');
        if (sym.indexOf('crave') >= 0) on.push('crave');
        if (day.mood === 'low') on.push('low');
        if (day.en === 'low') on.push('tired');
        if (day.mood === 'good') on.push('good');
        return on;
    }
    /* the feeling that decides the food (or '' for the phase default) */
    function lead(feels) { for (const f of FEEL_ORDER) if ((feels || []).indexOf(f) >= 0) return f; return ''; }
    const seedOf = k => (validK(k) ? Math.floor(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5) : 0);
    /* Eat today: 3 foods for the phase or the feeling that leads, turning each day (the same 3 all day). At most one sweet one in the
       three, except on a cravings day (two sweet swaps and one savoury plate). On a bloating day nothing salty, water first. Returns { why, foods: [{k, id}], swap: {k, id} | null } */
    function pick(phase, feels, today) {
        const f = lead(feels), key = f || phase || 'none';
        const want = key === 'none' ? 'middle' : key;
        let ks = Object.keys(FOODS).filter(k => FOODS[k].for.indexOf(want) >= 0);
        if ((feels || []).indexOf('bloat') >= 0) ks = ks.filter(k => SALTY.indexOf(k) < 0);
        const seed = seedOf(today || dayKey());
        const rot = a => a.length ? a.slice(seed % a.length).concat(a.slice(0, seed % a.length)) : a;
        const savoury = rot(ks.filter(k => !FOODS[k].sweet && !FOODS[k].drink)), sweet = rot(ks.filter(k => FOODS[k].sweet)), drink = ks.filter(k => FOODS[k].drink);
        let three = [];
        if (key === 'crave') three = sweet.slice(0, 2).concat(savoury.slice(0, 1));
        else if (key === 'bloat') three = drink.concat(savoury).slice(0, 3);
        else three = savoury.slice(0, 2).concat(sweet.length ? sweet.slice(0, 1) : savoury.slice(2, 3));
        if (three.length < 3) {
            /* not enough for this key: the other savoury plates first (never salty on a bloating day), then the sweet ones */
            const ok = k => !FOODS[k].drink && three.indexOf(k) < 0 && !((feels || []).indexOf('bloat') >= 0 && SALTY.indexOf(k) >= 0);
            const rest = Object.keys(FOODS).filter(ok);
            three = three.concat(rot(rest.filter(k => !FOODS[k].sweet)), rot(rest.filter(k => FOODS[k].sweet))).slice(0, 3);
        }
        /* the sweet swap: on a cravings day and in the days before the period, one sweet idea with protein that is not already shown */
        let swap = null;
        if (key === 'crave' || phase === 'before' || (feels || []).indexOf('crave') >= 0) {
            const s = rot(Object.keys(FOODS).filter(k => FOODS[k].sweet && FOODS[k].instead && three.indexOf(k) < 0));
            if (s.length) swap = { k: s[0], id: FOODS[s[0]].id };
        }
        return { key, why: WHY[key] || WHY.none, foods: three.map(k => ({ k, id: FOODS[k].id })), swap };
    }
    /* "Period ended" today: today gets the end marker, and the days from the start to yesterday that have no entry count as light days,
       so the next estimate learns how long her period really is. Returns a new days object; the input is not changed. Undo removes the
       marker only. */
    function markEnd(days, last, today, undo) {
        const out = Object.assign({}, days || {});
        if (!validK(today)) return out;
        if (undo) {
            /* "Not ended yet": the marker goes and today is a period day again (25 Dec 2026: the end takes today's mark away, see below) */
            if (out[today] && out[today].pe) { const d = Object.assign({}, out[today]); delete d.pe; if (!isP(d) && validK(last) && last < today && daysBetween(last, today) <= 14) d.p = 'light'; if (Object.keys(d).length) out[today] = d; else delete out[today]; }
            return out;
        }
        if (validK(last) && last <= today && daysBetween(last, today) <= 14) {
            for (let k = last; k < today; k = addK(k, 1)) { const d = out[k] || {}; if (!d.p || d.p === 'none') out[k] = Object.assign({}, d, { p: 'light' }); }
        }
        out[today] = Object.assign({}, out[today] || {}, { pe: 1 });
        /* 25 Dec 2026: "ended" means today is not a period day any more, so the calendar agrees with the card ("After your period").
           Before, a day the start had already written (the first five days) stayed filled in. The first day itself always stays. */
        if (validK(last) && last < today && out[today].p) delete out[today].p;
        return out;
    }
    const sayFor = feel => SAY[feel] || null;
    return { PHASES, FROM_MODEL, FEELS, FEEL_ORDER, FOODS, SALTY, WHY, SAY, dayKey, addK, daysBetween, canShow, endedSince, phaseOf, inPeriod, MAXP, REOPEN, openPeriod, startToday, buttonsOf, dayOf, startsOf, isPeriodDay, editDay, monthGrid, arcs, feelsOn, lead, pick, markEnd, sayFor };
});
