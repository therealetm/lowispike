/* LOWiSPIKE sun meter (Oct 15, 2026): one daily bar on Today, fed only by actions the XP ledger counted.
   Meal +3, scan +3, Move +4, fasting milestone +3, macro goal +2, water +1, any other counted action +1. 12 = full.
   Duplicate meals and meals over the daily cap never reach the ledger, so they add nothing.
   Full sun: one reward per local day (ledger eventId sun-full:<day>, +10 XP), one reward sheet, then the herb goes out
   into the garden for an hour (countdown on its bubble and on the bar) and comes back with one find.
   Finds are kept in S.garden (account data). Pure model at the top is tested in tests/sun-meter.test.cjs.
   Oct 16 (E-man): Misty's ENERGY (energy() below) comes from what was tracked today: meals (rated by the app's own verdict),
   glasses of water and Moves. Not tracked = no energy from it yet, never "you didn't". Low energy: she looks tired (spiky
   food logged: worn out) and is too tired to head out; the sun-full bonus still counts and she leaves once she has energy.
   Full of energy when she leaves: she brings back a second find. The countdown shows in her empty bubble on Home.
   The trip is timestamps only (start/back), reconciled on load: nothing simulates in the background.
   Oct 26 (Emmanuel: "You know the auto fly. If they want to manually tap, let them do that. But not automatically."): the
   lines above about leaving on her own are history. A full sun pays the bonus and asks; she heads out only when the user
   taps "Send her exploring" (sun sheet). Old automatic trips are brought home on the next open with their finds. */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : globalThis, D = W.document;
    if (W.LowiSun) return;
    const GOAL = 12, AWAY_MS = 60 * 60000, BONUS = 10;
    const PTS = { meal: 3, scan: 3, move: 4, fast: 3, macro: 2, water: 1, other: 1, sun: 0, quest: 0 };
    /* per-type ceiling: no single habit fills the sun alone, a mix of Today/Scan/Cook/Move does */
    const CAP = { meal: 9, scan: 6, move: 8, fast: 6, macro: 4, water: 4, other: 3 };
    const pad = n => String(n).padStart(2, '0');
    const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

    /* ---------- pure model ---------- */
    function classify(e) {
        if (!e) return 'other';
        const src = String(e.src || ''), id = String(e.eventId || ''), txt = (src + ' ' + (e.label || '')).toLowerCase();
        if (/^sun-full/.test(src) || /^sun-full:/.test(id)) return 'sun';
        if (/^(tap|combo)$/.test(src)) return 'quest'; /* xtp: tap XP and streak bonus add no sunbeams and no herb praise */
        /* quest, streak and board bonuses reward actions that already counted: no second sunbeam */
        if (!src || /^f\d|^f3all|^f2_break|^e1:/.test(src)) return 'quest';
        if (/^meal/.test(src) || /^meal:|^plan-meal:/.test(id)) return 'meal';
        if (/^macro-goal/.test(src) || /^macro-goal/.test(id)) return 'macro';
        if (/scan|capture|product|dex/.test(txt)) return 'scan';
        if (/water|wasser|agua|hydrat/.test(txt)) return 'water';
        if (/move|walk|workout|steps|dance|yoga|stretch/.test(txt)) return 'move';
        if (/fast/.test(txt)) return 'fast';
        return 'other';
    }
    /* Oct 17: a Home movement estimate (src move:est) carries mq = quarters of today's Move part it really added (1-4);
       its sun points and its Move energy scale with it. Any other Move log has no mq and counts in full, as before. */
    const mqOf = e => (e && e.mq != null) ? Math.max(0, Math.min(4, +e.mq || 0)) / 4 : 1;
    const points = e => (e && +e.amt > 0) ? Math.round((PTS[classify(e)] || 0) * (classify(e) === 'move' ? mqOf(e) : 1)) : 0;
    /* meal logs: their own day decides (a meal can be logged for another day) */
    const isDay = (e, key) => (e.day ? e.day === key : dayKey(+e.ts || 0) === key);
    /* Oct 16 (E-man: "Sun is full 12/12... did it even reset?"): XP ledger entries count for the sun on the local day
       they happened. Their moment (ts, in ms) decides; the stamped day is only the fallback, so an entry stamped with
       another day (a sync from another device or time zone, a re-save) can never keep yesterday's sun full today. */
    const inDay = (e, key) => (+e.ts > 1e12 ? dayKey(+e.ts) === key : e.day ? e.day === key : false);
    function msToMidnight(now) {
        const d = new Date(now), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
        return Math.max(0, m.getTime() - now);
    }
    /* "6:05" until the new sun */
    function fmtHM(ms) {
        const m = Math.max(1, Math.ceil(Math.max(0, +ms || 0) / 60000));
        return Math.floor(m / 60) + ':' + pad(m % 60);
    }
    function model(input) {
        input = input || {};
        const now = +input.now || Date.now(), key = dayKey(now), ledger = (input.ledger || []).filter(e => e && inDay(e, key));
        const parts = {};
        let raw = 0;
        for (const e of ledger) {
            const p = points(e);
            if (!p) continue;
            const k = classify(e);
            parts[k] = parts[k] || { n: 0, pts: 0 };
            const add = Math.max(0, Math.min(p, (CAP[k] || 99) - parts[k].pts));
            parts[k].n++; parts[k].pts += add; raw += add;
        }
        const fullDone = (input.ledger || []).some(e => e && e.eventId === 'sun-full:' + key);
        const trip = input.garden && input.garden.trips && input.garden.trips[key] || null;
        let away = null;
        for (const t of Object.values((input.garden && input.garden.trips) || {})) if (t && !t.got && +t.back > now) away = t;
        const pending = Object.entries((input.garden && input.garden.trips) || {}).filter(([, t]) => t && !t.got && +t.back <= now).map(([d, t]) => Object.assign({ day: d }, t));
        return { key, goal: GOAL, raw, points: Math.min(GOAL, raw), ratio: Math.min(1, raw / GOAL), full: raw >= GOAL, fullDone, parts, trip, away, left: away ? +away.back - now : 0, pending };
    }
    const ITEMS = [
        { id: 'dew', hue: 195, n: ['Morning dew drop', 'Morgentautropfen', 'Gota de rocío'] },
        { id: 'pebble', hue: 48, n: ['Star pebble', 'Sternenkiesel', 'Guijarro estelar'] },
        { id: 'feather', hue: 230, n: ['Moon feather', 'Mondfeder', 'Pluma lunar'] },
        { id: 'seed', hue: 140, n: ['Glow seed', 'Leuchtsamen', 'Semilla luminosa'] },
        { id: 'shard', hue: 20, n: ['Meteor shard', 'Meteoritensplitter', 'Fragmento de meteorito'] },
        { id: 'petal', hue: 300, n: ['Night-bloom petal', 'Nachtblütenblatt', 'Pétalo nocturno'] },
        { id: 'ribbon', hue: 165, n: ['Aurora ribbon', 'Polarlichtband', 'Cinta de aurora'] },
        { id: 'shell', hue: 265, n: ['Comet shell', 'Kometenmuschel', 'Concha de cometa'] },
        { id: 'acorn', hue: 32, n: ['Tiny acorn', 'Mini-Eichel', 'Bellota diminuta'] },
        { id: 'crystal', hue: 175, n: ['Crystal leaf', 'Kristallblatt', 'Hoja de cristal'] }
    ];
    /* one find per trip: stable for the day, prefers something the user doesn't have yet */
    function pickItem(key, owned) {
        const have = new Set((owned || []).map(o => o && (o.id || o)));
        let h = 7;
        for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const fresh = ITEMS.filter(i => !have.has(i.id)), pool = fresh.length ? fresh : ITEMS;
        return pool[h % pool.length].id;
    }
    /* countdown as h:mm, never 0:00 while still away */
    function fmtLeft(ms) {
        const m = Math.max(1, Math.ceil(Math.max(0, +ms || 0) / 60000));
        return Math.floor(m / 60) + ':' + pad(m % 60);
    }
    /* ---------- Misty's energy (pure) ----------
       0.15 resting base + food 40% + water 30% + Move 30%. Food = mean app verdict of today's logged meals (same rule as
       LowiWorldHealth.verdict: low 1, mid .55, unknown .6, spike .15). Water = glasses / 4. Move = any Move logged.
       tiers: thriving >= .75, ok >= .4, below: 'weak' if a spiky meal was logged, else 'tired'. Travel needs >= .4. */
    /* Oct 17: + boost = energy from hunt power-ups today (window.LowiMistyPower.read().boost, COORDINATOR "SHARED API: Misty power"),
       capped at boostMax; the hunt game applies its own fair rules. No boost = exactly the formula above. */
    /* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore. Nobody does that, and people can abuse it."): water gives
       her no energy any more (WATER_OFF). Its 30 % went to the two things that are left, in their old proportion (4 : 3): food
       55 %, Move 45 %. Without this she could never be full again (15 + 85 x 0.7 = 74.5 %, under "thriving" at 75 %). Glasses
       logged before stay stored and count for nothing. With the switch off the old weights (40 / 30 / 30) are back. */
    const WATER_OFF = true;
    const ENERGY = WATER_OFF ? { base: 0.15, food: 0.55, water: 0, move: 0.45, waterGoal: 4, travel: 0.4, strong: 0.75, boostMax: 0.2 } : { base: 0.15, food: 0.4, water: 0.3, move: 0.3, waterGoal: 4, travel: 0.4, strong: 0.75, boostMax: 0.2 };
    /* Oct 19 (E-man, fresh account: "I just started and my companion already looks tired and I'm at fifty percent ... at least when
       they begin, let them see themselves at a hundred percent ... then when their power goes down, they notice"): WELCOME energy.
       A NEW account starts full: we assume they treated themselves well. For HOLD_H hours from the moment they planted their
       companion (the synced ledger entry 'herb-first:planted', written once per account by herb-start.js) energy is 100%; over
       the next FADE_H hours the welcome eases out and only what they track is left (it never resets, never comes back).
       It fills the gap above what they tracked: value = real + (1 - real) * k, so every glass / meal / Move still raises it while
       it fades. Old accounts never get it: any ledger entry or meal log older than the planting (minus 1 h) = not a new account. */
    const WELCOME = { eventId: 'herb-first:planted', HOLD_H: 12, FADE_H: 12, GRACE_MS: 3600e3 };
    const tsOf = e => { const t = +(e && (e.ts || e.t)); if (t > 1e11) return t; const d = e && typeof e.day === 'string' ? Date.parse(e.day + 'T12:00:00') : NaN; return d > 0 ? d : 0; };
    function welcomeStart(ledger, logs) {
        ledger = Array.isArray(ledger) ? ledger : []; logs = Array.isArray(logs) ? logs : [];
        const h = ledger.find(e => e && e.eventId === WELCOME.eventId), t = h ? +h.ts : 0;
        if (!(t > 1e11)) return 0;
        const t0 = t - WELCOME.GRACE_MS, d0 = dayKey(t0);
        const old = e => { if (!e) return false; const x = tsOf(e); if (x) return x < t0; return typeof e.day === 'string' && e.day < d0; };
        if (ledger.some(old) || logs.some(old)) return 0;
        return t;
    }
    /* 1 for HOLD_H h, then a smooth ease to 0 over FADE_H h; 0 for no start / clock before the start by more than the grace */
    function welcomeK(start, now) {
        start = +start || 0; now = +now || Date.now();
        if (!start || now < start - WELCOME.GRACE_MS) return 0;
        const h = Math.max(0, now - start) / 36e5;
        if (h <= WELCOME.HOLD_H) return 1;
        const u = Math.min(1, (h - WELCOME.HOLD_H) / WELCOME.FADE_H);
        return u >= 1 ? 0 : 1 - u * u * (3 - 2 * u);
    }
    /* how energy FEELS (shared by world pace, flight speed and the peak look): peak = 0..1 above ~82%, pace = world motion
       multiplier (0.8 heavy and slow when resting, 1 at the old mid, up to 1.6 alive at the peak). Reduce Motion: pace 1. */
    const FEEL = { peakFrom: 0.82, paceLow: 0.8, paceMid: 1, paceTop: 1.6 };
    function feel(k, reduced) {
        k = Math.max(0, Math.min(1, +k || 0));
        const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
        const peak = sm(FEEL.peakFrom, 1, k);
        const pace = reduced ? 1 : FEEL.paceLow + (FEEL.paceMid - FEEL.paceLow) * sm(ENERGY.base, 0.6, k) + (FEEL.paceTop - FEEL.paceMid) * peak;
        return { k, peak, pace: +pace.toFixed(4) };
    }
    function verdict(l) {
        const r = String(l && l.r != null ? l.r : '').toLowerCase(), v = String(l && l.lvl || '').toLowerCase();
        if (r === 'ja' || v === 'low' || r === 'low' || r === 'yes') return 1;
        if (r === 'nein' || v === 'high' || r === 'high' || r === 'no') return 0.15;
        if (r === 'jein' || v === 'mid' || v === 'medium' || r === 'mid' || r === 'maybe') return 0.55;
        return 0.6;
    }
    function energy(input) {
        input = input || {};
        const now = +input.now || Date.now(), key = dayKey(now);
        /* Oct 16 fair play: twins, repeats and rapid-fire taps count once (LowiWorldHealth.fairDay, the shared rule) */
        const WHc = W.LowiWorldHealth, fair = WHc && typeof WHc.fairDay === 'function' ? WHc.fairDay({ logs: (input.logs || []).filter(l => l && isDay(l, key)), ledger: (input.ledger || []).filter(e => e && inDay(e, key)).map(e => Object.assign({}, e, { day: key })) }, key) : null;
        const logs = fair ? fair.logs : (input.logs || []).filter(l => l && isDay(l, key));
        const ledger = fair ? fair.ledger : (input.ledger || []).filter(e => e && inDay(e, key));
        const counted = ledger.filter(e => classify(e) === 'water').length;
        const raw = fair ? (input.ledger || []).filter(e => e && inDay(e, key) && classify(e) === 'water').length : counted;
        const tapped = Math.max(0, Math.floor(+input.water || 0));
        /* glasses past the daily water XP limit still count (the counter knows them), rapid-fire repeats the ledger caught do not */
        const water = WATER_OFF ? 0 : tapped ? (raw ? Math.min(tapped, counted + Math.max(0, tapped - raw)) : tapped) : counted;
        const moveList = ledger.filter(e => +e.amt > 0 && classify(e) === 'move'), moves = moveList.length;
        /* Oct 24 2026 (cycle care, cycle-care-core.js): on a gentle day she switched on herself the Move goal is smaller
           (input.moveGoal 0.25 / 0.5 / 1) and "I rested" (input.rest, once a day) counts as one full Move goal. Energy only:
           no XP, no sunbeams. Without a gentle day both are absent and nothing changes. */
        const goal = input.moveGoal > 0 ? Math.max(0.25, Math.min(1, +input.moveGoal)) : 1, rested = !!input.rest;
        const moveSum = Math.min(1, (moveList.reduce((n, e) => n + mqOf(e), 0) + (rested ? goal : 0)) / goal);
        const spikes = logs.filter(l => verdict(l) <= 0.15).length;
        const food = logs.length ? logs.reduce((a, l) => a + verdict(l), 0) / logs.length : 0;
        const parts = { food, water: Math.min(1, water / ENERGY.waterGoal), move: moveSum };
        const boost = Math.max(0, Math.min(ENERGY.boostMax, +input.boost || 0));
        const real = Math.max(0, Math.min(1, ENERGY.base + (1 - ENERGY.base) * (ENERGY.food * parts.food + ENERGY.water * parts.water + ENERGY.move * parts.move) + boost));
        /* welcome energy (new accounts only, see WELCOME): input.welcome (0..1) overrides, for tests / tools */
        const wStart = input.welcome != null ? 0 : welcomeStart(input.ledger, input.logs);
        const welcome = input.welcome != null ? Math.max(0, Math.min(1, +input.welcome || 0)) : welcomeK(wStart, now);
        const value = welcome > 0 ? Math.min(1, real + (1 - real) * welcome) : real;
        const tier = value >= ENERGY.strong ? 'thriving' : value >= ENERGY.travel ? 'ok' : spikes ? 'weak' : 'tired';
        const welcomeEnd = welcome > 0 && wStart ? wStart + (WELCOME.HOLD_H + WELCOME.FADE_H) * 36e5 : 0;
        return { value, tier, canTravel: value >= ENERGY.travel, meals: logs.length, spikes, water, moves, boost, parts, known: { food: logs.length > 0, water: water > 0, move: moves > 0 || rested }, rested, moveGoal: goal, real, welcome, welcomeEnd };
    }
    /* a trip may start today only once the sun bonus is in, nothing is out, and Misty has the energy */
    const mayDepart = (v, en) => !!(v && v.fullDone && !v.trip && !v.away && en && en.canTravel);
    /* "42 min" / "1 h 05" for the bubble countdown, never 0 while still away */
    function fmtBack(ms) {
        const m = Math.max(1, Math.ceil(Math.max(0, +ms || 0) / 60000));
        return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + pad(m % 60);
    }
    /* the finds a trip brings home: one, plus a bonus one when Misty left full of energy */
    function tripFinds(trip, day) {
        if (!trip || !trip.item) return [];
        const out = [{ id: trip.item, day }];
        if (trip.vigor === 'thriving' && trip.item2) out.push({ id: trip.item2, day, bonus: true });
        return out;
    }
    /* Oct 26 (Emmanuel: "You know the auto fly. If they want to manually tap, let them do that. But not automatically."): a
       trip only ever starts from a tap, and is marked manual so a trip saved by an older build can be told apart */
    function makeTrip(key, owned, now, tier) {
        const item = pickItem(key, owned), t = { start: now, back: now + AWAY_MS, item, got: false, vigor: tier || 'ok', manual: true };
        if (tier === 'thriving') t.item2 = pickItem(key + ':2', (owned || []).concat([item]));
        return t;
    }
    /* how much today's trip has energised the world's cells, 0..1: grows over the trip, stays for the rest of the day.
       Full of energy when she left: 1, okay: .5. */
    function tended(trip, now) {
        if (!trip || !(+trip.start > 0)) return 0;
        const mult = trip.vigor === 'thriving' ? 1 : trip.vigor === 'ok' ? 0.5 : 0.25;
        /* called back early: the world keeps what she tended up to that moment */
        const until = +trip.recalled > 0 ? +trip.recalled : (+now || Date.now());
        const prog = trip.got && !(+trip.recalled > 0) ? 1 : Math.max(0, Math.min(1, (until - trip.start) / AWAY_MS));
        return +(mult * prog).toFixed(3);
    }
    /* Oct 17 (E-man: "I would like to be able to cancel the exploration and call Misty back"): calling her home early.
       His follow-up: "simply clicking on out of exploration mode ... out there quickly" -> one tap on the timer, no
       question. She always brings her find(s) home with her, so nothing is lost and nothing needs confirming. The day's
       trip is used up (one per day, as before, so recalling can't farm finds) and the world keeps the glow she gave it
       so far. RECALL_KEEP stays as the knob: raise it above 0 and early recalls lose the find and ask first again. */
    const RECALL_KEEP = 0;
    function recallPlan(trip, now) {
        now = +now || Date.now();
        if (!trip || trip.got || !(+trip.start > 0) || !(+trip.back > now)) return null;
        const done = Math.max(0, Math.min(1, (now - trip.start) / AWAY_MS));
        const keep = done >= RECALL_KEEP;
        return { done: +done.toFixed(3), keep, loses: !keep && !!trip.item, out: Math.max(0, now - trip.start), left: trip.back - now };
    }
    function recallTrip(trip, now, day) {
        now = +now || Date.now();
        const p = recallPlan(trip, now);
        if (!p) return null;
        const t = Object.assign({}, trip, { back: now, recalled: now, got: true });
        const finds = p.keep ? tripFinds(trip, day) : [];
        if (!p.keep) { t.lost = [trip.item, trip.item2].filter(Boolean); delete t.item; delete t.item2; }
        return { trip: t, finds, keep: p.keep, plan: p };
    }
    /* Oct 26: a trip that an older build started on its own (no manual flag) is brought home on the next open, quietly, with
       her find(s): the user never chose it. Trips the user started keep running. Returns how many were brought home. */
    function settleAuto(g, now) {
        now = +now || Date.now();
        if (!g || !g.trips) return 0;
        if (!Array.isArray(g.items)) g.items = [];
        let n = 0;
        for (const key of Object.keys(g.trips)) {
            const t = g.trips[key];
            if (!t || typeof t !== 'object' || t.manual || t.got || !(+t.start > 0) || !(+t.back > now)) continue;
            const r = recallTrip(t, now, key);
            if (!r) continue;
            r.trip.auto = true;
            g.trips[key] = r.trip;
            for (const f of r.finds) if (!g.items.some(i => i && i.day === key && !!i.bonus === !!f.bonus)) g.items.push(Object.assign({ ts: now }, f));
            n++;
        }
        return n;
    }
    /* Nov 5 2026 (owner handoff: no timed disappearance, no automatic trips): the companion no longer leaves for a timed trip.
       Departures are off (TIMED_TRIPS false: no "Send her exploring", the depart function does nothing) and a trip still out, whoever
       started it, ends now: its return time becomes now and it is collected the normal way (collect(): got flag, finds deduped per
       day + bonus), so the find comes home once and nothing pays twice. Ended trips keep their record; runs once per trip. */
    const TIMED_TRIPS = false;
    function endTimedTrips(g, now) {
        now = +now || Date.now();
        if (!g || !g.trips || typeof g.trips !== 'object') return 0;
        let n = 0;
        for (const key of Object.keys(g.trips)) {
            const t = g.trips[key];
            if (!t || typeof t !== 'object' || t.got || !(+t.start > 0) || !(+t.back > now)) continue;
            g.trips[key] = Object.assign({}, t, { back: now, ended: now });
            n++;
        }
        return n;
    }
    const core = { GOAL, AWAY_MS, BONUS, PTS, CAP, ITEMS, ENERGY, RECALL_KEEP, tended, classify, points, model, pickItem, fmtLeft, fmtBack, fmtHM, msToMidnight, dayKey, verdict, energy, WELCOME, welcomeStart, welcomeK, FEEL, feel, mayDepart, tripFinds, makeTrip, recallPlan, recallTrip, settleAuto, endTimedTrips, TIMED_TRIPS };
    if (!D) {
        if (typeof module !== 'undefined' && module.exports) module.exports = core;
        return;
    }

    /* ---------- copy ---------- */
    const lang = () => { try { return (W.LowiLang.get() || 'de').slice(0, 2); } catch (e) { return ((D.documentElement.lang) || 'de').slice(0, 2); } };
    const L = () => ({ en: 0, de: 1, es: 2 }[lang()] || 0);
    const copy = {
        sun: ['Sun', 'Sonne', 'Sol'],
        full: ['Sun is full', 'Sonne ist voll', 'Sol lleno'],
        away: ['Out tending the world', 'Pflegt die Welt', 'Cuidando el mundo'],
        back: ['back in', 'zurück in', 'vuelve en'],
        title: ['Your sun is full!', 'Deine Sonne ist voll!', '¡Tu sol está lleno!'],
        goAsk: ['Thank you! All that sunshine gives me so much energy. Want to send me out exploring? I’ll help everything grow and bring you something back. Or I just stay here with you.', 'Danke! So viel Sonne gibt mir so viel Kraft. Willst du mich auf Entdeckungstour schicken? Ich helfe allem beim Wachsen und bring dir was mit. Oder ich bleib einfach hier bei dir.', '¡Gracias! Tanto sol me da mucha energía. ¿Me mandas a explorar? Ayudaré a que todo crezca y te traeré algo. O me quedo aquí contigo.'],
        sendOut: ['Send her exploring', 'Auf Entdeckungstour schicken', 'Mandarla a explorar'],
        notNow: ['Not now', 'Jetzt nicht', 'Ahora no'],
        thanksDone: ['Thank you! All that sunshine gives me so much energy.', 'Danke! So viel Sonne gibt mir so viel Kraft.', '¡Gracias! Tanto sol me da mucha energía.'],
        sendNote: ['Today’s trip is ready. She only heads out when you send her, and you can call her back any time.', 'Der Ausflug für heute ist bereit. Sie fliegt nur los, wenn du sie schickst, und du kannst sie jederzeit zurückrufen.', 'La salida de hoy está lista. Solo sale cuando tú la mandas, y puedes llamarla cuando quieras.'],
        filled: ['What filled it today', 'Das hat sie heute gefüllt', 'Lo que la llenó hoy'],
        backIn: ['Back in', 'Zurück in', 'Vuelvo en'],
        tomorrow: ['Tomorrow your sun starts fresh.', 'Morgen fängt deine Sonne neu an.', 'Mañana tu sol empieza de nuevo.'],
        newIn: ['new in', 'neu in', 'nuevo en'],
        resetAt: ['At midnight your sun starts fresh. New sun in', 'Um Mitternacht fängt deine Sonne neu an. Neue Sonne in', 'A medianoche tu sol empieza de nuevo. Sol nuevo en'],
        home: ['I’m back!', 'Ich bin zurück!', '¡Ya volví!'],
        found: ['Look what I found out in the world:', 'Schau, was ich draußen in der Welt gefunden hab:', 'Mira lo que encontré en el mundo:'],
        keep: ['Keep it', 'Behalten', 'Guardar'],
        finds: ['World finds', 'Welt-Funde', 'Hallazgos del mundo'],
        none: ['Fill your sun and I’ll bring the first one.', 'Füll deine Sonne, dann bring ich den ersten mit.', 'Llena tu sol y te traigo el primero.'],
        how: ['How the sun fills', 'So füllt sich die Sonne', 'Cómo se llena el sol'],
        howTx: ['Every counted action is a sunbeam for me, up to a daily limit per kind, so a mix fills me fastest. Repeats, spiky meals and meals over the daily limit don’t count.', 'Jede gezählte Aktion ist ein Sonnenstrahl für mich, pro Art bis zu einer Grenze. Eine Mischung füllt mich am schnellsten. Doppeltes, Spike-Mahlzeiten und Essen über dem Tageslimit zählen nicht.', 'Cada acción contada es un rayo de sol para mí, con un límite por tipo, así que una mezcla me llena antes. Repeticiones, comidas con pico y comidas sobre el límite diario no cuentan.'],
        awayTap: ['I’m out tending the world! Back in', 'Ich pflege gerade die Welt! Zurück in', '¡Estoy cuidando el mundo! Vuelvo en'],
        tiredT: ['Thank you! The sun is full, but I’m too tired to head out right now. A meal, a glass of water or a Move gives me energy, and then you can send me exploring.', 'Danke! Die Sonne ist voll, aber ich bin gerade zu müde zum Losfliegen. Eine Mahlzeit, ein Glas Wasser oder Bewegung gibt mir Kraft, dann kannst du mich auf Entdeckungstour schicken.', '¡Gracias! El sol está lleno, pero ahora no tengo energía para salir. Una comida, un vaso de agua o moverte me da energía, y luego puedes mandarme a explorar.'],
        tooTired: ['Too tired to explore', 'Zu müde zum Erkunden', 'Sin energía para explorar'],
        tiredTap: ['I’m too tired to head out. A meal, water or a Move gives me energy.', 'Ich bin zu müde zum Losfliegen. Essen, Wasser oder Bewegung geben mir Kraft.', 'No tengo energía para salir. Comer, agua o moverte me da energía.'],
        okay: ['Okay', 'Okay', 'Vale'],
        out: ['Out exploring', 'Unterwegs', 'Explorando'],
        callBack: ['Call her back', 'Zurückrufen', 'Llamarla'],
        tapBack: ['Tap to call her back', 'Tippen zum Zurückrufen', 'Toca para llamarla'],
        letGo: ['Let her explore', 'Weiter erkunden lassen', 'Déjala explorar'],
        recallQ: ['Call her back now?', 'Jetzt zurückrufen?', '¿Llamarla ahora?'],
        recallLose: ['She’s only been out for', 'Sie ist erst seit', 'Solo lleva fuera'],
        recallLose2: ['If she comes home now, she won’t bring a find today, and she can’t head out again until tomorrow. From halfway on she brings her find with her.', 'unterwegs. Wenn sie jetzt heimkommt, bringt sie heute keinen Fund mit und kann erst morgen wieder los. Ab der Hälfte bringt sie ihren Fund mit.', '. Si vuelve ahora, hoy no traerá ningún hallazgo y no podrá salir de nuevo hasta mañana. A partir de la mitad trae su hallazgo.'],
        recallKeep: ['She comes home right away and brings her find with her. Her next trip is tomorrow.', 'Sie kommt sofort heim und bringt ihren Fund mit. Ihr nächster Ausflug ist morgen.', 'Vuelve enseguida y trae su hallazgo. Su próxima salida es mañana.'],
        recallEmpty: ['She comes home right away, but she won’t bring a find today because it’s before halfway. Her next trip is tomorrow.', 'Sie kommt sofort heim, bringt aber heute keinen Fund mit, weil die Hälfte noch nicht um ist. Ihr nächster Ausflug ist morgen.', 'Vuelve enseguida, pero hoy no trae hallazgo porque aún no va por la mitad. Su próxima salida es mañana.'],
        yesBack: ['Call her back', 'Zurückrufen', 'Llamarla'],
        coming: ['Coming home!', 'Ich komm heim!', '¡Ya voy a casa!'],
        comingEmpty: ['Coming home! No find this time, but the world got a little sunshine.', 'Ich komm heim! Diesmal ohne Fund, aber die Welt hat ein bisschen Sonne abbekommen.', '¡Ya voy! Esta vez sin hallazgo, pero el mundo recibió un poco de sol.'],
        backShort: ['back in', 'zurück in', 'vuelve en'],
        leaves: ['Off I go exploring! Back in', 'Ich geh auf Entdeckungstour! Zurück in', '¡Me voy a explorar! Vuelvo en'],
        bonusFind: ['I had so much energy, I found a second one:', 'Ich hatte so viel Kraft, ich hab noch was gefunden:', 'Tenía tanta energía que encontré otro:'],
        energy: ['Energy', 'Energie', 'Energía'],
        eThriving: ['Full of energy', 'Voller Energie', 'Llena de energía'], eOk: ['Doing okay', 'Geht so', 'Bien'], eTired: ['Low on energy', 'Wenig Energie', 'Poca energía'], eWeak: ['Worn out', 'Erschöpft', 'Agotada'],
        eFood: ['Food', 'Essen', 'Comida'], eWater: ['Water', 'Wasser', 'Agua'], eMove: ['Move', 'Bewegung', 'Movimiento'],
        notYet: ['not tracked yet', 'noch nicht eingetragen', 'aún sin registrar'],
        mealsN: ['logged', 'eingetragen', 'registradas'], spikyN: ['spiky', 'mit Spike', 'con pico'], glasses: ['glasses', 'Gläser', 'vasos'], moved: ['logged', 'eingetragen', 'registrado'],
        eNote: ['“Not tracked yet” only means your companion gets no energy from it yet, not that you didn’t do it. With enough energy you can send her out exploring.', '„Noch nicht eingetragen“ heißt nur, dass dein Begleiter daraus noch keine Kraft bekommt, nicht dass du es nicht gemacht hast. Mit genug Energie kannst du ihn auf Entdeckungstour schicken.', '“Aún sin registrar” solo significa que tu compañero aún no recibe energía de eso, no que no lo hayas hecho. Con suficiente energía puedes mandarlo a explorar.'],
        meal: ['Meal', 'Mahlzeit', 'Comida'], scan: ['Scan', 'Scan', 'Escaneo'], move: ['Move', 'Bewegung', 'Movimiento'], fast: ['Fasting milestone', 'Fasten-Etappe', 'Etapa de ayuno'],
        macro: ['Macro goal', 'Makro-Ziel', 'Meta de macros'], water: ['Glass of water', 'Glas Wasser', 'Vaso de agua'], other: ['Other action', 'Andere Aktion', 'Otra acción']
    };
    const tr = k => (copy[k] || [k])[L()] || (copy[k] || [k])[0];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const itemName = id => { const it = ITEMS.find(i => i.id === id); return it ? (it.n[L()] || it.n[0]) : id; };
    const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const sunSvg = r => '<svg class="ls-ico" viewBox="0 0 24 24" aria-hidden="true"><g class="ls-rays">' +
        [0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => '<line x1="12" y1="2.2" x2="12" y2="4.6" transform="rotate(' + a + ' 12 12)" style="opacity:' + (r >= (i + 1) / 8 ? 1 : .28) + '"/>').join('') +
        '</g><circle cx="12" cy="12" r="5.2"/></svg>';
    const itemSvg = id => { const it = ITEMS.find(i => i.id === id) || ITEMS[0]; return '<svg class="ls-find" viewBox="0 0 40 40" aria-hidden="true" style="--h:' + it.hue + '"><circle cx="20" cy="20" r="17" class="ls-find-bg"/><path d="M20 8l3.2 8.1L31 19l-7.8 2.9L20 30l-3.2-8.1L9 19l7.8-2.9z" class="ls-find-fg"/></svg>'; };

    /* ---------- state ---------- */
    const B = () => W.LowiVitalsBridge;
    const S = () => { try { return B().state() || {}; } catch (e) { return {}; } };
    const save = () => { try { B().save(); } catch (e) {} };
    function garden() { const s = S(); if (!s.garden || typeof s.garden !== 'object') s.garden = { trips: {}, items: [] }; s.garden.trips = s.garden.trips || {}; s.garden.items = s.garden.items || []; return s.garden; }
    /* Oct 26: an old automatic trip comes home before anything reads "away", so she is never shown out on her own */
    const live = () => { const s = S(), now = Date.now(); if (s.garden && s.garden.trips && typeof s.garden === 'object') { let n = 0; try { n = settleAuto(s.garden, now); n += endTimedTrips(s.garden, now); } catch (e) { n = 0; } if (n) save(); } return model({ now, ledger: s.ledger || [], garden: s.garden }); };
    function waterToday(now) { try { const f = (o => o && typeof o === "object" ? o : {})(JSON.parse(localStorage.getItem('lowi_fast_v1') || '{}')); return +((f.water || {})[dayKey(now)]) || 0; } catch (e) { return 0; } }
    const powerBoost = () => { try { const P = W.LowiMistyPower, r = P && P.read && P.read(); return r ? +r.boost || 0 : 0; } catch (e) { return 0; } };
    /* the gentle day (My cycle): only with cycle tracking on and a gentle day she switched on for today */
    const careInput = now => { try { const L = W.LowiCycle, CC = W.LowiCycleCare; if (!L || !CC || !L.enabled || !L.enabled() || !L.data) return {}; return CC.energyInput(L.data(), dayKey(now)); } catch (e) { return {}; } };
    const energyNow = () => { const s = S(), now = Date.now(), ci = careInput(now); return energy({ now, logs: s.logs || [], ledger: s.ledger || [], water: waterToday(now), boost: powerBoost(), moveGoal: ci.moveGoal, rest: ci.rest }); };

    /* ---------- bar on Today ---------- */
    let row = null, last = '';
    function mount() {
        const home = D.getElementById('spHome'), log = home && home.querySelector('.sp-log');
        if (!log) return null;
        if (!row) {
            row = D.createElement('button');
            row.type = 'button';
            row.id = 'lsSun';
            row.className = 'ls-sun';
            row.dataset.ls = 'info';
        }
        const dash = log.querySelector('#lvDash'), head = log.querySelector(':scope > header');
        const before = dash || (head ? head.nextSibling : log.firstChild);
        if (row.parentNode !== log || (dash && row.nextSibling !== dash)) { log.insertBefore(row, before); last = ''; }
        return row;
    }
    function render() {
        if (!mount()) return;
        const v = live(), home = D.getElementById('spHome');
        const away = !!v.away, label = away ? tr('away') : v.full ? tr('full') : tr('sun');
        /* when full, the row says when the new sun starts, so it is clear it resets every night */
        const right = away ? tr('back') + ' ' + fmtLeft(v.left) : v.points + '/' + v.goal + (v.full ? ' · ' + tr('newIn') + ' ' + fmtHM(msToMidnight(Date.now())) : '');
        const sig = [label, right, v.ratio.toFixed(3), lang(), away, v.key].join('|');
        if (home) { if (away) home.dataset.sunAway = '1'; else delete home.dataset.sunAway; }
        const en = energyNow();
        if (home && home.dataset.misty !== en.tier) home.dataset.misty = en.tier;
        awayBadge(v);
        backChip(v);
        if (sig === last) return;
        last = sig;
        row.classList.toggle('full', v.full);
        row.classList.toggle('away', away);
        row.style.setProperty('--ls-fill', v.ratio.toFixed(3));
        row.setAttribute('aria-label', label + ', ' + right);
        const pops = [...row.querySelectorAll('.ls-pop')];
        row.innerHTML = sunSvg(v.ratio) + '<span class="ls-name">' + esc(label) + '</span><span class="ls-track" aria-hidden="true"><i class="ls-fill"></i></span><span class="ls-num num">' + esc(right) + '</span>';
        pops.forEach(p => row.appendChild(p));
    }
    function awayBadge() {
        /* Oct 16 (E-man): no garden countdown label in Misty's bubble. While she is out you see her flying through the world
           (world-home.js adventure); the countdown stays on the sun bar in Today. */
        const b = D.querySelector('#spBubble .ls-away'); if (b) b.remove();
    }
    /* Oct 16 (E-man: "a timer, so we know when Misty comes back"): while she is out, her empty bubble on Home shows when she
       is back. Oct 26 (Emmanuel: "...and then the UI breaks"): it is now a small card that always fits inside her bubble
       (three short lines that wrap, never one long line wider than the bubble), and the "Too tired to explore" note under
       her is gone: she never waits to leave on her own any more. */
    function backChip(v) {
        const bub = D.getElementById('spBubble');
        let c = bub && bub.querySelector(':scope > .ls-back');
        if (!bub || !v.away) { if (c) c.remove(); return; }
        if (!c) { c = D.createElement('span'); c.className = 'ls-back'; bub.appendChild(c); }
        const when = tr('backShort') + ' ' + fmtBack(v.left), txt = tr('out') + ' · ' + when;
        /* Oct 17: while she is out the card is also the button that calls her home */
        c.classList.add('ls-recall'); c.classList.remove('tired');
        c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0'); c.setAttribute('aria-label', txt + '. ' + tr('callBack'));
        const html = '<b>' + esc(tr('out')) + '</b><span class="ls-when num">' + esc(when) + '</span><small>' + esc(tr('tapBack')) + '</small>';
        if (c.dataset.k !== html) { c.dataset.k = html; c.innerHTML = html; }
    }
    function pop(n) {
        if (!row || !row.isConnected || !n) return;
        const p = D.createElement('span');
        p.className = 'ls-pop' + (reduced() ? ' rm' : '');
        p.textContent = '+' + n;
        p.setAttribute('aria-hidden', 'true');
        row.appendChild(p);
        row.classList.remove('ls-bump'); void row.offsetWidth; if (!reduced()) row.classList.add('ls-bump');
        setTimeout(() => p.remove(), 1300);
    }

    /* ---------- sheets ---------- */
    const R = () => W.LowiR2;
    function partsHtml(v) {
        const ks = Object.keys(v.parts);
        if (!ks.length) return '';
        /* 27 Dec 2026: no "+8" beside each kind. Under "+10 XP" a young player read "Move ×2 +8" as the XP for moving; they were the
           sun's own count, not XP. The list says what filled it and how often. */
        return '<ul class="ls-parts">' + ks.map(k => '<li><span>' + esc(tr(k)) + '</span>' + (v.parts[k].n > 1 ? '<span class="num">×' + v.parts[k].n + '</span>' : '') + '</li>').join('') + '</ul>';
    }
    function fullSheet(v) {
        if (!R() || !R().sheet) return;
        try { localStorage.setItem('lowi.sun.sheet', v.key); } catch (e) {}
        /* Oct 26 (Emmanuel): filling the sun no longer sends her off. The sheet asks; only "Send her exploring" starts the trip. */
        const can = TIMED_TRIPS && !v.trip && mayDepart(v, energyNow());
        const html = '<div class="ls-sheet"><div class="ls-big">' + sunSvg(1) + '</div><h2>' + esc(tr('title')) + '</h2><p class="ls-say">' + esc(tr(can ? 'goAsk' : TIMED_TRIPS && !v.trip ? 'tiredT' : 'thanksDone')) + '</p>' +
            '<p class="ls-bonus num">+' + BONUS + ' XP</p>' +
            (Object.keys(v.parts).length ? '<h3>' + esc(tr('filled')) + '</h3>' + partsHtml(v) : '') +
            '<p class="ls-note">' + esc(tr('tomorrow')) + '</p>' +
            (can ? '<button type="button" class="ls-cta" data-ls="go">' + esc(tr('sendOut')) + '</button><button type="button" class="ls-cta ls-ghost" data-ls="close">' + esc(tr('notNow')) + '</button></div>'
                : '<button type="button" class="ls-cta" data-ls="close">' + esc(tr('okay')) + '</button></div>');
        R().sheet(html, { cls: 'ls-ov' });
    }
    function returnSheet(trip) {
        const name = itemName(trip.item);
        const bonus = trip.vigor === 'thriving' && trip.item2 ? '<p class="ls-say">' + esc(tr('bonusFind')) + '</p><div class="ls-big sm">' + itemSvg(trip.item2) + '</div><p class="ls-item">' + esc(itemName(trip.item2)) + '</p>' : '';
        if (R() && R().sheet) {
            R().sheet('<div class="ls-sheet"><div class="ls-big">' + itemSvg(trip.item) + '</div><h2>' + esc(tr('home')) + '</h2><p class="ls-say">' + esc(tr('found')) + '</p><p class="ls-item">' + esc(name) + '</p>' + bonus +
                '<button type="button" class="ls-cta" data-ls="close">' + esc(tr('keep')) + '</button></div>', { cls: 'ls-ov' });
        }
    }
    function energyHtml(en) {
        const name = { thriving: 'eThriving', ok: 'eOk', tired: 'eTired', weak: 'eWeak' }[en.tier] || 'eOk';
        const food = en.meals ? en.meals + ' ' + tr('mealsN') + (en.spikes ? ' · ' + en.spikes + ' ' + tr('spikyN') : '') : tr('notYet');
        const water = en.water ? en.water + ' ' + tr('glasses') : tr('notYet');
        const move = en.moves ? tr('moved') : tr('notYet');
        const li = (k, t, known) => '<li class="' + (known ? '' : 'unk') + '"><span>' + esc(tr(k)) + '</span><b>' + esc(t) + '</b></li>';
        return '<h3>' + esc(tr('energy')) + ' · ' + esc(tr(name)) + '</h3><div class="ls-track big ls-energy ' + en.tier + '" style="--ls-fill:' + en.value.toFixed(3) + '"><i class="ls-fill"></i></div>' +
            '<ul class="ls-parts ls-eparts">' + li('eFood', food, en.known.food) + li('eWater', water, en.known.water) + li('eMove', move, en.known.move) + '</ul>' +
            '<p class="ls-note">' + esc(tr('eNote')) + (v0().away || en.canTravel ? '' : ' ' + esc(tr('tiredTap'))) + '</p>';
    }
    const v0 = () => live();
    /* Oct 17: the full energy scale + her way back (misty-scale.js) replaces the short energy block when it is loaded */
    const scaleOr = () => { try { const h = W.LowiMistyScale && W.LowiMistyScale.html && W.LowiMistyScale.html(); if (h) return h; } catch (e) {} return energyHtml(energyNow()); };
    function infoSheet() {
        if (!R() || !R().sheet) return;
        const v = live(), g = garden();
        const how = ['meal', 'scan', 'move', 'fast', 'macro', 'water'].map(k => '<li><span>' + esc(tr(k)) + '</span><b class="num">+' + PTS[k] + ' <small>/ ' + CAP[k] + '</small></b></li>').join('');
        const finds = g.items.length ? '<ul class="ls-finds">' + g.items.slice(-12).reverse().map(i => '<li>' + itemSvg(i.id) + '<span>' + esc(itemName(i.id)) + '</span></li>').join('') + '</ul>' : '<p class="ls-note">' + esc(tr('none')) + '</p>';
        R().sheet('<div class="ls-sheet ls-info"><div class="ls-head">' + sunSvg(v.ratio) + '<div><h2>' + esc(v.away ? tr('away') : v.full ? tr('full') : tr('sun')) + '</h2><p class="num">' + (v.away ? esc(tr('back')) + ' ' + fmtLeft(v.left) : v.points + '/' + v.goal) + '</p>' + (v.away ? '<p class="ls-note ls-adv">' + esc(advLine('')) + '</p>' : '') + '</div></div>' +
            '<div class="ls-track big" style="--ls-fill:' + v.ratio.toFixed(3) + '"><i class="ls-fill"></i></div>' + '<p class="ls-note ls-reset num">' + esc(tr('resetAt')) + ' ' + fmtHM(msToMidnight(Date.now())) + '.</p>' + partsHtml(v) + scaleOr() +
            '<h3>' + esc(tr('how')) + '</h3><p class="ls-note">' + esc(tr('howTx')) + '</p><ul class="ls-parts how">' + how + '</ul>' +
            (v.away ? recallBlock(v) : sendBlock(v)) +
            '<h3>' + esc(tr('finds')) + '</h3>' + finds + '</div>', { cls: 'ls-ov' });
    }
    /* Oct 26: the one way she sets off: a deliberate tap on "Send her exploring" (sun full, today's trip free, enough energy) */
    function sendBlock(v) {
        if (!TIMED_TRIPS || v.trip || !mayDepart(v, energyNow())) return '';
        return '<p class="ls-note ls-send-note">' + esc(tr('sendNote')) + '</p>' +
            '<button type="button" class="ls-cta ls-send-btn" data-ls="go">' + esc(tr('sendOut')) + '</button>';
    }
    /* Oct 17: the "Call her back" button under the countdown, with what it means for her find */
    function recallBlock(v) {
        const p = recallPlan(v.away, Date.now());
        if (!p) return '';
        return '<p class="ls-note ls-recall-note">' + esc(tr(p.keep ? 'recallKeep' : 'recallEmpty')) + '</p>' +
            '<button type="button" class="ls-cta ls-recall-btn" data-ls="recall">' + esc(tr('callBack')) + '</button>';
    }
    function recallSheet(p) {
        if (!R() || !R().sheet) return false;
        const mins = Math.max(1, Math.floor(p.out / 60000)) + ' min';
        const tx = L() === 1 ? tr('recallLose') + ' ' + mins + ' ' + tr('recallLose2') : L() === 2 ? tr('recallLose') + ' ' + mins + tr('recallLose2') : tr('recallLose') + ' ' + mins + '. ' + tr('recallLose2');
        R().sheet('<div class="ls-sheet ls-recall-sheet"><h2>' + esc(tr('recallQ')) + '</h2><p class="ls-note">' + esc(tx) + '</p>' +
            '<button type="button" class="ls-cta" data-ls="recall-yes">' + esc(tr('yesBack')) + '</button>' +
            '<button type="button" class="ls-cta ls-ghost" data-ls="close">' + esc(tr('letGo')) + '</button></div>', { cls: 'ls-ov' });
        return true;
    }

    /* ---------- flow ---------- */
    let busy = false;
    function check(e) {
        const v = live();
        render();
        const en = e && e.detail && e.detail.entry;
        if (en && points(en)) {
            const s = S(), before = model({ now: Date.now(), ledger: (s.ledger || []).filter(x => x !== en), garden: s.garden });
            const n = Math.min(v.points, GOAL) - Math.min(before.raw, GOAL);
            if (n > 0) pop(n);
        }
        if (v.full && !v.fullDone && !busy) { busy = true; setTimeout(fill, 700); }
        /* Oct 26 (Emmanuel): no more "she leaves as soon as she has the energy"; she leaves only from a tap (depart) */
    }
    function fill() {
        busy = false;
        const v = live();
        if (!v.full || v.fullDone || !W.LowiHost) return;
        const got = LowiHost.award('sun-full', null, { amt: BONUS, label: 'Sun meter full', eventId: 'sun-full:' + v.key, perDay: 1 });
        if (!got) return;
        save();
        let shown = '';
        try { shown = localStorage.getItem('lowi.sun.sheet') || ''; } catch (x) {}
        if (shown !== v.key) fullSheet(live());
        render();
    }
    /* Oct 26: called only from a tap on "Send her exploring" (data-ls="go"); nothing calls it on a timer or on a reward */
    function depart() {
        if (!TIMED_TRIPS) return false;
        const v = live(), en = energyNow();
        if (v.fullDone && !v.trip && !v.away && !en.canTravel) { try { if (W.LowiPraise && LowiPraise.say) LowiPraise.say(tr('tiredTap')); } catch (e) {} return false; }
        if (!mayDepart(v, en)) return false;
        const g = garden();
        if (g.trips[v.key]) return false;
        g.trips[v.key] = makeTrip(v.key, g.items, Date.now(), en.tier);
        save();
        render();
        if (W.LowiPraise && LowiPraise.say) setTimeout(() => { try { LowiPraise.say(tr('leaves') + ' ' + fmtBack(AWAY_MS) + '.'); } catch (e) {} }, 900);
        return true;
    }
    function collect() {
        const v = live();
        if (!v.pending.length || D.hidden) return;
        if (R() && R().top && R().top()) return;
        const home = D.querySelector('#tab-home.active');
        if (!home) return;
        const g = garden(), t = v.pending[0], trip = g.trips[t.day];
        if (!trip || trip.got) return;
        trip.got = true;
        for (const f of tripFinds(trip, t.day)) if (!g.items.some(i => i.day === t.day && !!i.bonus === !!f.bonus)) g.items.push(Object.assign({ ts: Date.now() }, f));
        save();
        render();
        returnSheet(trip);
    }
    /* Oct 17: call Misty home early. Returns { ok, why }. force skips the "no find" question. */
    function recall(opts) {
        const force = !!(opts && opts.force);
        const v = live(), now = Date.now();
        if (!v.away) return { ok: false, why: 'home' };
        const g = garden();
        const key = Object.keys(g.trips).find(k => g.trips[k] === v.away) || Object.keys(g.trips).find(k => g.trips[k] && +g.trips[k].start === +v.away.start);
        const p = recallPlan(v.away, now);
        if (!key || !p) return { ok: false, why: 'home' };
        if (p.loses && !force) { recallSheet(p); return { ok: false, why: 'confirm', plan: p }; }
        const r = recallTrip(g.trips[key], now, key);
        g.trips[key] = r.trip;
        for (const f of r.finds) if (!g.items.some(i => i.day === key && !!i.bonus === !!f.bonus)) g.items.push(Object.assign({ ts: now }, f));
        save();
        flyHome();
        render();
        try { W.dispatchEvent(new CustomEvent('lowi:recall', { detail: { source: 'trip', keep: r.keep, finds: r.finds.length } })); } catch (e) {}
        try { if (W.LowiPraise && LowiPraise.say) LowiPraise.say(tr(r.finds.length ? 'coming' : 'comingEmpty')); } catch (e) {}
        if (r.finds.length) setTimeout(() => { try { returnSheet(r.trip); } catch (e) {} }, reduced() ? 300 : 1800);
        return { ok: true, keep: r.keep, finds: r.finds.length };
    }
    /* she was flying around Home on the trip: glide her from where she is back into her cell, then normal control */
    function flyHome() {
        const WH = W.LowiWorldHome, st = WH && WH.state;
        if (!st || !st.adv || !st.pad) return;
        const A = st.adv, PD = st.pad, wasOut = !!(A.away && A.wand && A.wand.visible);
        A.away = false; A.chk = 0;
        if (PD.mode) { try { if (W.LowiPad && LowiPad.mode) LowiPad.mode(''); } catch (e) {} return; }
        if (wasOut && !reduced()) { PD.mode = 'home'; PD.blend = 1; PD.idle = 0; PD.vx = PD.vy = 0; }
    }
    /* one "call Misty back" for every way she can be out on her own: today's sun trip, the Adventure tour, and whatever
       registers later (LowiRecall.register(id, { active, loses, call })). */
    const sources = {};
    const Recall = {
        register(id, src) { if (id && src && typeof src.active === 'function' && typeof src.call === 'function') sources[id] = src; return Recall; },
        list() { return Object.keys(sources).filter(id => { try { return !!sources[id].active(); } catch (e) { return false; } }); },
        active() { return Recall.list().length > 0; },
        loses() { return Recall.list().some(id => { try { return !!(sources[id].loses && sources[id].loses()); } catch (e) { return false; } }); },
        call(opts) {
            const ids = Recall.list();
            if (!ids.length) return { ok: false, why: 'home' };
            const force = !!(opts && opts.force);
            if (!force && Recall.loses()) {
                const t = ids.indexOf('trip') >= 0 ? recall({}) : null;
                if (t && t.why === 'confirm') return t;
            }
            const out = { ok: false, done: [] };
            /* the trip first: it hands Misty back to the controller, then the Adventure flies her home */
            ids.sort((a, b) => (a === 'trip' ? -1 : b === 'trip' ? 1 : 0)).forEach(id => {
                try { const r = sources[id].call({ force: true }); if (r === undefined || r === true || (r && r.ok)) { out.ok = true; out.done.push(id); } } catch (e) {}
            });
            return out;
        }
    };
    Recall.register('trip', { active: () => !!live().away, loses: () => { const p = recallPlan(live().away, Date.now()); return !!(p && p.loses); }, call: o => recall(o) });
    Recall.register('adventure', { active: () => !!(W.LowiAdventure && W.LowiAdventure.on), loses: () => false, call: () => { W.LowiAdventure.stop('recall'); return true; } });
    if (!W.LowiRecall) W.LowiRecall = Recall;

    D.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('#spBubble > .ls-recall')) { e.preventDefault(); Recall.call(); }
    }, true);
    D.addEventListener('click', e => {
        const c = e.target.closest && e.target.closest('[data-ls]');
        if (c && c.dataset.ls === 'close') { const ov = c.closest('.r2-ov'); if (ov && R()) R().close(ov); return; }
        if (c && (c.dataset.ls === 'recall' || c.dataset.ls === 'recall-yes')) {
            e.preventDefault();
            const ov = c.closest('.r2-ov'); if (ov && R()) R().close(ov);
            setTimeout(() => { try { Recall.call({ force: c.dataset.ls === 'recall-yes' }); } catch (x) {} }, 60);
            return;
        }
        const rc = e.target.closest && e.target.closest('#spBubble > .ls-recall');
        if (rc) { e.preventDefault(); e.stopImmediatePropagation(); Recall.call(); return; }
        if (c && c.dataset.ls === 'go') {
            e.preventDefault();
            const ov = c.closest('.r2-ov'); if (ov && R()) R().close(ov);
            setTimeout(() => { try { depart(); } catch (x) {} }, 60);
            return;
        }
        if (c && c.dataset.ls === 'info') { e.preventDefault(); infoSheet(); return; }
        const bub = e.target.closest && e.target.closest('#spBubble');
        if (bub) {
            const v = live();
            /* ambience only: the trip never blocks the herb world or anything in it */
            if (v.away && W.LowiPraise && LowiPraise.say) LowiPraise.say(tr('awayTap') + ' ' + fmtBack(v.left) + '.' + advLine(' '));
        }
    }, true);

    let queued = 0;
    const schedule = () => { if (queued) return; queued = requestAnimationFrame(() => { queued = 0; try { render(); } catch (e) {} }); };
    W.addEventListener('lowi:reward', e => { try { check(e); } catch (x) {} });
    ['lowi:lang', 'lowi:state', 'lowi:misty-power', 'storage', 'focus'].forEach(n => W.addEventListener(n, schedule));
    D.addEventListener('visibilitychange', () => { schedule(); setTimeout(collect, 600); });
    function boot() {
        if (!D.getElementById('lsCss')) {
            const l = D.createElement('link');
            l.id = 'lsCss'; l.rel = 'stylesheet';
            const me = D.querySelector('script[src*="sun-meter.js"]');
            l.href = me ? me.getAttribute('src').replace('sun-meter.js', 'sun-meter.css') : 'sun-meter.css';
            D.head.appendChild(l);
        }
        const tab = D.getElementById('tab-home');
        if (tab && W.MutationObserver) new MutationObserver(() => { if (!row || !row.isConnected || (row.nextSibling && row.nextSibling.id !== 'lvDash' && D.getElementById('lvDash'))) schedule(); }).observe(tab, { childList: true, subtree: true });
        schedule();
        setTimeout(() => check(null), 1500);
        setInterval(() => { if (D.hidden) return; const v = live(); if (v.away || v.pending.length) { schedule(); collect(); } }, 5000);
        setInterval(() => { if (!D.hidden) schedule(); }, 30000);
    }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();

    const tendedNow = () => { const v = live(); return tended(v.trip, Date.now()); };
    /* adventure tiers (adventure-tiers.js): how far this trip reaches at her level, and that autopilot is never gated */
    function advLine(pre) {
        try { const A = W.LowiAdventureTiers; if (!A) return ''; const l = lang(), T = (en, de, es) => l === 'de' ? de : l === 'es' ? es : en;
            return pre + T('Exploring up to: ', 'Erkundet bis: ', 'Explora hasta: ') + A.line() + '.'; } catch (e) { return ''; }
    }
    W.LowiSun = Object.assign({}, core, { tendedNow, render, live, energyNow, info: infoSheet, collect, depart, recall, recallSheet });
    if (typeof module !== 'undefined' && module.exports) module.exports = W.LowiSun;
})();
