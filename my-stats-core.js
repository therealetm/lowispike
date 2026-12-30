/* my-stats-core.js: "My days", the self-care stats at the top of the widget room (20 Dec 2026). Pure maths, no DOM, no storage.
   The owner: "Sold when someone always takes a picture of everything they eat based on that we should be able to predict & estimated
   how early they'll reach they're goal. Like a stats view how good they've been treating themselves. You know. Like the steps app."
   and "I want someone to enter my app and within a month get healthier".
   Reads only what the app already keeps (my-stats.js gathers it):
     logs     S.logs (a photographed plate: photo, ai or via 'photo'; its LOWiSCORE comes from pct(log), lowi-ampel.js)
     fast     lowi_fast_v1 (hist [{s}] only tells the person's first day; water[day] and the kept fasts are not read, see below)
     move     lowispike.move.v1 (sessions [{ts, day, moved (seconds)}])
     kitchen  lowispike.kitchen.v1 (buys [{ts}]: what went into the kitchen) and kitchenproof proofs [{at}]
     ledger   S.ledger (community-photo, move:session, grocery: see 28 Dec 2026 below)
     dex      lowi.dex.v1 (mine: {key: {ts}}: products scanned)
     body     S.health.body (weights [{ts, kg}], journey {goalKg, unit})
     fy       days on which a For You idea was looked at (my-stats.js, this phone only)
     joined   the account's first day (ms), when known
   The day's self-care score, 0 to 100, from what really happened that day:
     meals 70 (how many photographed plates, up to 3: 25; their average LOWiSCORE: 45, the biggest part),
     a Move 20 (20 minutes), shopping done 10.
   27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore. Nobody does that, and people can abuse it. Fasting can also
   be abused, so let's remove that."): water and the fasting window left the score (WATER_OFF, FAST_OFF). Their 25 points went to
   what the app can see: the photographed meals (55 -> 70), then moving (15 -> 20), then shopping (5 -> 10). Stored water and fasts
   stay where they are, untouched; this file no longer reads them into a number. Every day, old ones too, is counted with these
   weights (nothing about a day's score was ever stored), so weeks and months stay comparable with each other.
   With the two switches off the old score (20 / 35 / 15 / 15 / 10 / 5) is back; tests of the old maths run that way.
   The estimate is a straight line through the person's own last 28 days (at least 7 days of data), never a promise.
   28 Dec 2026 (the owner: "I've been taking pictures of my food, posting in the community, but the day scores at 0 the whole time.
   Same with Move, same with Shop from List"): what was missing, all counted now and for the days before too:
     - a food photo posted in the Community is logged with via 'chat' and no picture in the log: it is a photographed plate. A day
       whose Community picture was paid (ledger src 'community-photo') has at least one plate, also when the food check said nothing
     - shopping: a tick on the shopping list and food put into the kitchen (kitchen.did, one entry a day; before, food you had
       bought once before left no trace), a shop find (ledger src 'grocery') and a product scanned that day (dex)
     - moving: the paid workouts of the ledger (min) stand in when the sessions of this phone are not there (another device);
       a workout left before 3 minutes and the treadmill game are saved as sessions (index.html, stream-ride.js)
   The page no longer shows a day score. It shows TWO THINGS (things(d)): eat (3 plates), move (20 minutes), each 0..1
   (until 29 Dec 2026 also shop, once a day). The 0..100 score stays in here for the estimate's neighbours and the tests of the maths; no screen prints it.
   API (window.LowiMyStatsCore; node: require): see the object at the end. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root && root.document) root.LowiMyStatsCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    'use strict';
    const DAY = 864e5, PLATE_GOAL = 80, WATER = 6, MOVE_MIN = 20, BEST = 80, MIN_DAYS = 7, WINDOW = 28;
    const WATER_OFF = true;
    const FAST_OFF = true;
    const W = WATER_OFF && FAST_OFF ? { plates: 25, quality: 45, water: 0, move: 20, fast: 0, shop: 10 } : { plates: 20, quality: 35, water: 15, move: 15, fast: 10, shop: 5 };
    /* the parts of the score, in the order the rows are shown */
    const PARTS = ['meals'].concat(WATER_OFF ? [] : ['water'], ['move'], FAST_OFF ? [] : ['fast'], ['shop']);
    const pad = n => (n < 10 ? '0' : '') + n;
    const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
    const fromKey = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
    const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
    const isKey = k => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ''));
    const num = x => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
    /* Monday is the first day of the week, as in the Steps app and in German */
    const weekStart = t => { const d = new Date(dayStart(t)); const wd = (d.getDay() + 6) % 7; return addDays(d.getTime(), -wd); };
    const monthStart = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
    const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / DAY);

    /* a plate counts when it was photographed; one plain food alone (log.one, 30 Dec 2026) is no plate */
    function photographed(l) { return !!(l && !l.one && (l.photo || (l.ai && typeof l.ai === 'object') || l.via === 'photo' || l.via === 'chat')); }
    /* the LOWiSCORE of a plate without the app's full rule: what lowi-ampel.js says for a label alone (low 90, mid 65, high 30) */
    function pctByLabel(l) {
        const v = String((l && (l.lvl || (l.ai && l.ai.bs))) || '').toLowerCase();
        return v === 'low' ? 90 : v === 'mid' || v === 'medium' ? 65 : v === 'high' ? 30 : null;
    }
    /* THE MINUTE RULE (25 Dec 2026), the same on Today and on the Workout page: add up the seconds really moved in all of the day's
       sessions (lowispike.move.v1 sessions[].moved, on the session's local day), then take the whole minutes that are full:
       floor(seconds / 60). 6 min 59 s is 6, never 7; two sessions of 90 s are 3. The goal is MOVE_MIN (20) minutes a day.
       28 Dec 2026: the workouts the ledger paid that day (their minutes) are the floor: the sessions live on one phone, the XP on
       all of them, so a workout done on the iPad is not "0 minutes" on the phone. */
    /* minutes of the workouts paid on each day: the entry's own min (since 27 Dec 2026), else its label ("Workout \u00b7 12 min") */
    function paidMin(ledger) {
        const out = {};
        for (const e of Array.isArray(ledger) ? ledger : []) {
            if (!e || e.src !== 'move:session') continue;
            const k = isKey(e.day) ? e.day : (+e.ts > 0 ? dayKey(+e.ts) : ''), m = num(e.min) || num((/(\d+)\s*min\b/i.exec(String(e.label || '')) || [])[1]);
            if (k && m > 0) out[k] = (out[k] || 0) + Math.floor(m);
        }
        return out;
    }
    const wholeMin = sec => Math.max(0, Math.floor((num(sec) + 1e-6) / 60));
    /* today's moved minutes and the goal, for every page that shows them: moveToday(state, now) -> { min, goal }.
       state: the move store itself ({ sessions }) or an object that holds it as .move; now: a time, default this moment;
       ledger: S.ledger, so both pages know the workouts of the other devices. */
    function moveToday(state, now, ledger) {
        const m = state && typeof state === 'object' ? (Array.isArray(state.sessions) ? state : (state.move && typeof state.move === 'object' ? state.move : {})) : {};
        const today = dayKey(now == null ? Date.now() : +now); let sec = 0;
        for (const s of Array.isArray(m.sessions) ? m.sessions : []) {
            if (!s) continue; const k = isKey(s.day) ? s.day : (+s.ts > 0 ? dayKey(+s.ts) : '');
            if (k === today && num(s.moved) > 0) sec += num(s.moved);
        }
        return { min: Math.max(wholeMin(sec), paidMin(ledger)[today] || 0), goal: MOVE_MIN };
    }
    const blank = () => ({ meals: 0, pcts: [], plates: [], water: 0, moveMin: 0, fast: false, shop: false, fy: false });

    /* everything per day: { 'YYYY-MM-DD': {meals, pcts, water, moveMin, fast, shop, fy} } plus the first day and the weight data */
    function collect(src, now) {
        src = src || {}; now = now == null ? Date.now() : +now;
        const days = {}, at = k => days[k] || (days[k] = blank());
        const pct = typeof src.pct === 'function' ? src.pct : pctByLabel;
        let first = Infinity; const seen = t => { t = +t; if (t > 0 && t <= now + DAY && t < first) first = t; };
        for (const l of Array.isArray(src.logs) ? src.logs : []) {
            if (!l || typeof l !== 'object') continue;
            const k = isKey(l.day) ? l.day : (+l.ts > 0 ? dayKey(+l.ts) : ''); if (!k) continue;
            seen(+l.ts || fromKey(k));
            if (!photographed(l)) continue;
            const d = at(k); d.meals++;
            let p = null; try { p = pct(l); } catch (e) { p = null; }
            if (p != null && Number.isFinite(+p)) d.pcts.push(Math.max(0, Math.min(100, Math.round(+p))));
            d.plates.push({ ts: +l.ts || 0, t: String(l.t || ''), pic: String(l.pic || l.photo || ''), p: p != null && Number.isFinite(+p) ? Math.max(0, Math.min(100, Math.round(+p))) : null });
        }
        for (const e of Array.isArray(src.ledger) ? src.ledger : []) {
            if (!e || !(+e.amt > 0)) continue;
            seen(e.ts);
            const k = isKey(e.day) ? e.day : (+e.ts > 0 ? dayKey(+e.ts) : ''); if (!k) continue;
            if (e.src === 'community-photo' && e.one) { at(k).shop = true; continue; }   /* 30 Dec 2026: a photo of one ingredient counts like shopping */
            if (e.src === 'community-photo' && !(days[k] && days[k].meals)) { const d = at(k); d.meals = 1; d.plates.push({ ts: +e.ts || 0, t: '', pic: '' }); }
            if (e.src === 'grocery') at(k).shop = true;
        }
        const f = src.fast && typeof src.fast === 'object' ? src.fast : {};
        if (!WATER_OFF && f.water && typeof f.water === 'object') for (const k in f.water) if (isKey(k) && num(f.water[k]) > 0) at(k).water = num(f.water[k]);
        for (const h of Array.isArray(f.hist) ? f.hist : []) {
            if (!h || !(+h.e > +h.s) || !(+h.s > 0)) continue;
            seen(h.s);
            const hours = num(h.h) || (+h.e - +h.s) / 36e5, goal = num(h.g) || 12;
            if (!FAST_OFF && (h.ok === true || hours >= goal)) at(dayKey(+h.e)).fast = true;
        }
        const m = src.move && typeof src.move === 'object' ? src.move : {};
        for (const s of Array.isArray(m.sessions) ? m.sessions : []) {
            if (!s) continue; const k = isKey(s.day) ? s.day : (+s.ts > 0 ? dayKey(+s.ts) : ''); if (!k) continue;
            seen(+s.ts || fromKey(k));
            const sec = num(s.moved); if (sec > 0) at(k).moveMin += sec;   /* seconds here, whole minutes below */
        }
        const kit = src.kitchen && typeof src.kitchen === 'object' ? src.kitchen : {};
        for (const b of Array.isArray(kit.buys) ? kit.buys : []) if (b && +b.ts > 0) at(dayKey(+b.ts)).shop = true;
        const pr = src.proof && typeof src.proof === 'object' ? src.proof : {};
        for (const p of Array.isArray(pr.proofs) ? pr.proofs : []) if (p && +p.at > 0) at(dayKey(+p.at)).shop = true;
        const did = kit.did && typeof kit.did === 'object' ? kit.did : {};
        for (const k in did) if (isKey(k) && num(did[k]) > 0) at(k).shop = true;
        const mine = src.dex && src.dex.mine && typeof src.dex.mine === 'object' ? src.dex.mine : {};
        for (const k in mine) if (mine[k] && +mine[k].ts > 0 && +mine[k].ts <= now + DAY) at(dayKey(+mine[k].ts)).shop = true;
        const fy = src.fy && typeof src.fy === 'object' ? src.fy : {};
        for (const k in fy) if (isKey(k) && fy[k]) at(k).fy = true;
        /* 25 Dec 2026: minutes are counted as the workout ledger counts them (wholeMin below). Before, they were rounded: a workout of
           6 minutes 40 was "7 of 20 minutes" here and 6 on the Workout page. */
        const paid = paidMin(src.ledger); for (const k in paid) at(k);
        for (const k in days) days[k].moveMin = Math.max(wholeMin(days[k].moveMin), paid[k] || 0);
        if (+src.joined > 0) seen(src.joined);
        const body = src.body && typeof src.body === 'object' ? src.body : {};
        const weights = (Array.isArray(body.weights) ? body.weights : []).filter(w => w && +w.ts > 0 && +w.kg > 0).map(w => ({ ts: +w.ts, kg: +w.kg })).sort((a, b) => a.ts - b.ts);
        const j = body.journey && typeof body.journey === 'object' ? body.journey : {};
        const goalKg = +j.goalKg > 0 ? +j.goalKg : null;
        return { days, first: first === Infinity ? dayStart(now) : dayStart(first), now, weights, goalKg, unit: j.unit === 'lb' ? 'lb' : 'kg' };
    }

    const avg = a => (a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    /* 28 Dec 2026: the things of a day, each 0..1, what the Today room draws (a card each, and a row of stickers a week each).
       done = how many of them are full, sum = 0..2 for the month's squares.
       29 Dec 2026 (Emmanuel: "The shopping thing ... it doesn't make sense that it's there every day. These are the things that people get
       points for every day, and the ones that's now and then, they should basically go somewhere else"): shopping is no longer one of
       them; it lives in the Kitchen room. d.shop is still read for the old score maths below. */
    const PLATES = 3, THINGS = ['eat', 'move'];
    function things(d) {
        d = d || blank();
        const o = { eat: Math.min(1, (d.meals || 0) / PLATES), move: Math.min(1, num(d.moveMin) / MOVE_MIN) };
        o.sum = o.eat + o.move; o.done = THINGS.filter(k => o[k] >= 1).length;
        return o;
    }
    /* one day's self-care score, 0..100 */
    function score(d) {
        if (!d) return 0;
        const n = Math.min(3, d.meals || 0), q = avg(d.pcts || []);
        let s = (n / 3) * W.plates + (d.meals > 0 && q != null ? (q / 100) * W.quality : 0);
        if (!WATER_OFF) s += Math.min(WATER, num(d.water)) / WATER * W.water;
        s += Math.min(MOVE_MIN, num(d.moveMin)) / MOVE_MIN * W.move;
        if (!FAST_OFF && d.fast) s += W.fast;
        if (d.shop) s += W.shop;
        return Math.max(0, Math.min(100, Math.round(s)));
    }
    /* 24 Dec 2026 (the Today room): the same score split into its parts (PARTS: three since 27 Dec 2026, five before), so every row can say what it gave and what it can give.
       Each part is { got, of } in points (one decimal); the five `got` add up to the score before it is rounded. */
    function breakdown(d) {
        d = d || blank();
        const n = Math.min(3, d.meals || 0), q = avg(d.pcts || []), r1 = x => Math.round(x * 10) / 10;
        const meals = (n / 3) * W.plates + (d.meals > 0 && q != null ? (q / 100) * W.quality : 0);
        const all = {
            meals: { got: r1(meals), of: W.plates + W.quality },
            water: { got: r1(Math.min(WATER, num(d.water)) / WATER * W.water), of: W.water },
            move: { got: r1(Math.min(MOVE_MIN, num(d.moveMin)) / MOVE_MIN * W.move), of: W.move },
            fast: { got: d.fast ? W.fast : 0, of: W.fast },
            shop: { got: d.shop ? W.shop : 0, of: W.shop }
        }, out = {};
        PARTS.forEach(k => { out[k] = all[k]; });
        return out;
    }
    /* 25 Dec 2026 (a tester: a row said "5.3 of 15 points" under a headline "5 of 100"): the five parts as WHOLE points that add up
       to exactly the number in the ring. Each part is rounded down, and the points that are left over go to the parts that were
       closest to their next point. { meals, move, shop } -> { got, of }, all whole. */
    function wholePoints(d) {
        const b = breakdown(d), ks = PARTS, out = {};
        let left = score(d);
        ks.forEach(k => { out[k] = { got: Math.min(b[k].of, Math.floor(b[k].got + 1e-9)), of: b[k].of }; left -= out[k].got; });
        const order = ks.slice().sort((x, y) => (b[y].got - Math.floor(b[y].got + 1e-9)) - (b[x].got - Math.floor(b[x].got + 1e-9)));
        for (const k of order) { if (left <= 0) break; if (out[k].got < out[k].of && b[k].got > out[k].got) { out[k].got++; left--; } }
        for (const k of order) { if (left <= 0) break; if (out[k].got < out[k].of && b[k].got > 0) { out[k].got++; left--; } }
        return out;
    }
    /* the one best thing to do next today, in the order that is easiest for most people: the first photographed meal, a Move,
       the other meals, shopping. '' when all of these are done. */
    function nextBest(d) {
        d = d || blank();
        if (!(d.meals > 0)) return 'meal';
        if (!WATER_OFF && num(d.water) < WATER) return 'water';
        if (num(d.moveMin) < MOVE_MIN) return 'move';
        if (d.meals < 3) return 'meal';
        if (!d.shop) return 'shop';
        return '';
    }
    const has = d => !!(d && (d.meals || (!WATER_OFF && d.water) || d.moveMin || (!FAST_OFF && d.fast) || d.shop));

    /* days in a row with at least one photographed plate; today still open counts from yesterday */
    function streak(data, now) {
        now = now == null ? data.now : now;
        let t = dayStart(now), n = 0;
        const ok = k => !!(data.days[k] && data.days[k].meals > 0);
        if (!ok(dayKey(t))) t = addDays(t, -1);
        while (ok(dayKey(t)) && n < 3660) { n++; t = addDays(t, -1); }
        return n;
    }
    /* the small tiles for a run of days */
    function tiles(data, from, to, now) {
        let meals = 0, water = 0, move = 0; const p = [];
        for (let t = dayStart(from); t <= dayStart(to); t = addDays(t, 1)) {
            const d = data.days[dayKey(t)]; if (!d) continue;
            meals += d.meals; water += num(d.water); move += num(d.moveMin); p.push(...d.pcts);
        }
        const a = avg(p);
        const out = { streak: streak(data, now), meals, avgPct: a == null ? null : Math.round(a), moveMin: Math.round(move) };
        if (!WATER_OFF) out.water = Math.round(water * 4) / 4;
        return out;
    }
    function series(data, from, n, today) {
        const out = [];
        /* a day in the future or before the person's first day has no score (an empty bar, not a zero) */
        for (let i = 0; i < n; i++) { const t = addDays(from, i), k = dayKey(t), d = data.days[k], before = t < data.first && !has(d); out.push({ key: k, t, score: t > today || before ? null : score(d), things: t > today || before ? null : things(d), any: has(d), future: t > today, before, today: t === today }); }
        return out;
    }
    const avgScore = list => { const v = list.filter(x => x.score != null).map(x => x.score); const a = avg(v); return a == null ? null : Math.round(a); };

    /* D: today's ring, its tiles and this week's line */
    function dayView(data, now) {
        now = now == null ? data.now : now; const today = dayStart(now), d = data.days[dayKey(today)] || blank();
        const ws = weekStart(today);
        return { score: score(d), things: things(d), plates: (d.plates || []).slice().sort((a, b) => a.ts - b.ts), parts: parts(d), points: breakdown(d), whole: wholePoints(d), next: nextBest(d), tiles: tiles(data, today, today, now), week: series(data, ws, 7, today) };
    }
    /* what made today's score, for the spoken label and the little legend */
    function parts(d) {
        const q = avg(d.pcts || []);
        const out = { meals: d.meals || 0, avgPct: q == null ? null : Math.round(q), moveMin: num(d.moveMin), shop: !!d.shop };
        if (!WATER_OFF) out.water = num(d.water);
        if (!FAST_OFF) out.fast = !!d.fast;
        return out;
    }
    /* W: this week (bars), its average against last week, the tiles and the last 8 weeks */
    function weekView(data, now) {
        now = now == null ? data.now : now; const today = dayStart(now), ws = weekStart(today);
        const days = series(data, ws, 7, today), last = series(data, addDays(ws, -7), 7, today);
        const a = avgScore(days), b = last.some(x => x.any) ? avgScore(last) : null;
        const weeks = [];
        for (let i = 7; i >= 0; i--) { const s = addDays(ws, -7 * i); if (addDays(s, 6) < data.first) { weeks.push({ t: s, score: null }); continue; } weeks.push({ t: s, score: avgScore(series(data, s, 7, today).filter(x => x.t >= data.first)) }); }
        return { avg: a, last: b, delta: a != null && b != null ? a - b : null, days, tiles: tiles(data, ws, today, now), weeks };
    }
    /* M: this month's calendar of rings, best days, the tiles and the last 6 months */
    function monthView(data, now) {
        now = now == null ? data.now : now; const today = dayStart(now), ms = monthStart(today), d0 = new Date(ms);
        const len = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
        const days = series(data, ms, len, today).map(x => Object.assign(x, { best: x.score != null && x.score >= BEST }));
        const lead = (d0.getDay() + 6) % 7;
        const months = [];
        for (let i = 5; i >= 0; i--) {
            const s = new Date(d0.getFullYear(), d0.getMonth() - i, 1).getTime(), e = new Date(d0.getFullYear(), d0.getMonth() - i + 1, 0).getTime();
            if (e < data.first) { months.push({ t: s, score: null }); continue; }
            const from = Math.max(s, data.first), n = daysBetween(from, Math.min(e, today)) + 1;
            months.push({ t: s, score: n > 0 ? avgScore(series(data, from, n, today)) : null });
        }
        return { t: ms, lead, days, avg: avgScore(days.filter(x => x.t >= data.first)), best: days.filter(x => x.best).length, tiles: tiles(data, ms, today, now), months };
    }

    /* a straight line through (x, y): slope and value at x0 */
    function line(pts) {
        const n = pts.length; if (n < 2) return null;
        const mx = avg(pts.map(p => p.x)), my = avg(pts.map(p => p.y));
        let sxx = 0, sxy = 0; for (const p of pts) { sxx += (p.x - mx) * (p.x - mx); sxy += (p.x - mx) * (p.y - my); }
        if (!sxx) return null;
        const slope = sxy / sxx; return { slope, at: x => my + slope * (x - mx) };
    }
    /* the one sentence: the goal and "At this pace: about <date>" from their own last 28 days */
    function predict(data, now) {
        now = now == null ? data.now : now; const today = dayStart(now), from = addDays(today, -(WINDOW - 1));
        if (data.goalKg) {
            const ws = data.weights.filter(w => w.ts >= from && w.ts <= now + DAY);
            const byDay = {}; for (const w of ws) byDay[dayKey(w.ts)] = w.kg;   /* the last weigh-in of a day wins */
            const keys = Object.keys(byDay).sort(), goal = data.goalKg, base = { kind: 'weight', goalKg: goal, unit: data.unit };
            if (keys.length < 3 || daysBetween(fromKey(keys[0]), fromKey(keys[keys.length - 1])) < MIN_DAYS - 1) return Object.assign(base, { state: 'need', have: keys.length });
            const pts = keys.map(k => ({ x: daysBetween(from, fromKey(k)), y: byDay[k] })), ln = line(pts);
            const nowKg = byDay[keys[keys.length - 1]], need = goal - nowKg;
            if (Math.abs(need) < 0.3) return Object.assign(base, { state: 'reached', nowKg });
            if (!ln || Math.abs(ln.slope) < 0.005 || ln.slope * need <= 0) return Object.assign(base, { state: 'flat', nowKg });
            const days = Math.ceil(need / ln.slope);
            if (days > 730) return Object.assign(base, { state: 'far', nowKg });
            return Object.assign(base, { state: 'date', nowKg, days, at: addDays(today, days) });
        }
        const pts = [];
        for (let i = 0; i < WINDOW; i++) { const t = addDays(from, i), d = data.days[dayKey(t)]; if (d && d.pcts.length) pts.push({ x: i, y: avg(d.pcts) }); }
        const base = { kind: 'plates', goal: PLATE_GOAL };
        if (pts.length < MIN_DAYS) return Object.assign(base, { state: 'need', have: pts.length });
        const recent = Math.round(avg(pts.slice(-MIN_DAYS).map(p => p.y)));
        if (recent >= PLATE_GOAL) return Object.assign(base, { state: 'reached', now: recent });
        const ln = line(pts);
        if (!ln || ln.slope < 0.05) return Object.assign(base, { state: 'flat', now: recent });
        const days = Math.max(1, Math.ceil((PLATE_GOAL - ln.at(WINDOW - 1)) / ln.slope));
        if (days > 365) return Object.assign(base, { state: 'far', now: recent });
        return Object.assign(base, { state: 'date', now: recent, days, at: addDays(today, days) });
    }
    /* the first month: Day N of 30 and today's three checks */
    function firstMonth(data, now) {
        now = now == null ? data.now : now; const n = daysBetween(data.first, now) + 1;
        if (n > 30) return null;
        const d = data.days[dayKey(now)] || blank();
        return { day: Math.max(1, n), checks: { photo: d.meals > 0, shop: !!d.shop, fy: !!d.fy } };
    }
    return { WATER_OFF, FAST_OFF, PARTS, DAY, PLATE_GOAL, WATER, MOVE_MIN, BEST, MIN_DAYS, WINDOW, WEIGHTS: W, dayKey, dayStart, weekStart, monthStart, addDays, photographed, pctByLabel, collect, PLATES, THINGS, things, paidMin, score, breakdown, wholePoints, wholeMin, moveToday, nextBest, streak, tiles, dayView, weekView, monthView, predict, firstMonth, line };
});
