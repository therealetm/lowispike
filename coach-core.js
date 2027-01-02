/* LOWiSPIKE "Start my day" coach, the rules (30 Nov 2026, from Emmanuel's spec "Start my day – Daily-for-life Coach").
   Pure functions, no DOM: the session for today, the dose for a level, limitations and alternatives, auto-progression, the baseline
   tests and the level they give, the weekly muscle map and the body simulation. coach.js draws the screens; coach-library.json holds
   every exercise (editable without an app update). The exercises stay the same for a 16-year-old, a 30-year-old who wants maximum muscle
   and an 80-year-old: only the dose (level) changes. */
(function (root) {
    'use strict';
    const LIMITS = ['left_arm', 'right_arm', 'legs', 'knees', 'lower_back', 'balance', 'wheelchair'];
    const EQUIP = ['none', 'band', 'dumbbells', 'barbell', 'treadmill', 'bike'];   /* bike: 2 Jan 2027, somebody had one at home and could not say so */
    const MUSCLES = ['quads', 'hamstrings', 'glutes', 'adductors', 'abductors', 'hip_flexors', 'calves', 'tibialis', 'core', 'obliques', 'lower_back', 'chest', 'upper_back', 'lats', 'shoulders', 'biceps', 'triceps'];
    const DAILY_MAX_S = 25 * 60;   /* HARD RULE: Daily mode stays at or under 25 minutes */
    const TRANS_S = 8;             /* "next up" between exercises */

    /* ---------- dose strings ("12, 3s down", "3 × 8–12/arm", "30 s/side eyes closed", "single-leg 10/leg", "5 min", "–") ---------- */
    function parseDose(str) {
        const s = String(str == null ? '' : str).trim();
        if (!s || /^[–-]$/.test(s)) return null;
        const d = { text: s, sets: 1, reps: 0, lo: 0, hi: 0, hold: 0, perSide: false, down: 0, single: /single-leg/i.test(s), eyes: /eyes closed/i.test(s), weight: /dumbbell/i.test(s), steps: /steps/i.test(s) };
        let m = s.match(/(\d+)\s*[×x]\s*/); let rest = s;
        if (m) { d.sets = +m[1]; rest = s.slice(m.index + m[0].length); }
        const dn = rest.match(/(\d+)\s*s\s*down/i); if (dn) d.down = +dn[1];
        const core = rest.replace(/,?\s*\d+\s*s\s*down/i, '');
        if ((m = core.match(/(\d+)\s*[–-]\s*(\d+)\s*min/))) d.hold = Math.round((+m[1] + +m[2]) / 2 * 60);
        else if ((m = core.match(/(\d+)\s*min/))) d.hold = +m[1] * 60;
        else if ((m = core.match(/(\d+)\s*[–-]\s*(\d+)\s*s\b/))) d.hold = +m[1];
        else if ((m = core.match(/(\d+)\s*s\b/))) d.hold = +m[1];
        else if ((m = core.match(/(\d+)\s*[–-]\s*(\d+)/))) { d.lo = +m[1]; d.hi = +m[2]; d.reps = d.lo; }
        else if ((m = core.match(/(\d+)/))) { d.reps = d.lo = d.hi = +m[1]; }
        d.perSide = /\/(leg|side|arm|direction)|single-leg/i.test(core);
        d.perArm = /\/arm/i.test(core);
        return d;
    }
    function levelDose(ex, L) {
        const D = (ex && ex.dose) || {};
        for (let l = L; l >= 1; l--) { const d = parseDose(D['L' + l]); if (d) return d; }
        for (let l = L + 1; l <= 3; l++) { const d = parseDose(D['L' + l]); if (d) return d; }
        return null;
    }

    /* ---------- limitations and equipment: what a person can do ---------- */
    function blocked(profile) {
        const lim = (profile && profile.limits) || [], eq = (profile && profile.equip) || [], out = {};
        if (lim.indexOf('left_arm') >= 0 || lim.indexOf('right_arm') >= 0) out.both_arms = 1;
        if (lim.indexOf('left_arm') >= 0 && lim.indexOf('right_arm') >= 0) out.one_arm = 1;
        if (lim.indexOf('wheelchair') >= 0) { out.standing = out.kneeling = out.jumping = out.floor = out.deep_knee = 1; }
        if (lim.indexOf('knees') >= 0) { out.kneeling = out.jumping = out.deep_knee = 1; }
        if (lim.indexOf('legs') >= 0) { out.kneeling = out.jumping = 1; }
        if (lim.indexOf('lower_back') >= 0) out.jumping = 1;
        if (eq.indexOf('band') < 0) out.band = 1;
        if (eq.indexOf('dumbbells') < 0) out.dumbbell = 1;
        return out;
    }
    function can(ex, profile) { const b = blocked(profile); return !!ex && (ex.requires || []).every(r => !b[r]); }
    function byId(lib) { const m = {}; ((lib && lib.exercises) || []).forEach(e => { m[e.id] = e; }); return m; }
    /* the move itself, else the first alternative the person can do (and that is not already in the session), else nothing (silently) */
    function resolve(lib, id, profile, used, depth) {
        const X = byId(lib), ex = X[id]; if (!ex) return null; depth = depth || 0;
        if (can(ex, profile) && !(used && used[id])) return id;
        if (depth > 3) return null;
        for (const a of ex.alternatives || []) { const r = resolve(lib, a, profile, used, depth + 1); if (r) return r; }
        return null;
    }
    /* one template item for a level and a day: "id", {L1:..., L2:...}, {alt_by_day:[a, b]} */
    function pick(item, L, dayNo) {
        if (typeof item === 'string') return item;
        if (item && item.alt_by_day) return item.alt_by_day[Math.abs(dayNo | 0) % item.alt_by_day.length];
        if (item) { for (let l = L; l >= 1; l--) if (item['L' + l]) return item['L' + l]; }
        return null;
    }
    function dayNumber(date) { const d = date ? new Date(date) : new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }

    /* ---------- seconds a step takes (for the estimate and the timers) ---------- */
    function repSec(d) { return d && d.down ? d.down + 1.5 : 2.5; }
    function stepSec(st) {
        if (st.type === 'walk') return (st.phases || []).reduce((a, p) => a + (p.s || 0), 0);
        const sides = st.sides || 1, one = st.hold ? st.hold : Math.max(1, st.target || st.reps || 0) * st.tempo;
        return st.sets * sides * one + (st.sets - 1) * (st.rest || 0) + (st.sides > 1 ? 4 : 0);
    }
    function estimate(steps) { return Math.round(steps.reduce((a, s) => a + stepSec(s) + TRANS_S, 0)); }

    /* ---------- today's session ---------- */
    function sessionKind(profile, st) {
        if ((profile && profile.mode) !== 'split') return 'daily';
        return (st && st.splitNext) === 'B' ? 'B' : 'A';
    }
    function build(lib, profile, st, date) {
        profile = profile || {}; st = st || {};
        const L = Math.max(1, Math.min(3, +profile.level || 1)), dayNo = dayNumber(date), kind = sessionKind(profile, st);
        const X = byId(lib), S = lib.sessions || {}, used = {}, steps = [], lim = profile.limits || [];
        const oneArm = lim.indexOf('left_arm') >= 0 ? 'right' : lim.indexOf('right_arm') >= 0 ? 'left' : '';
        const balanceCare = lim.indexOf('balance') >= 0;
        const add = (id0, block, strength) => {
            const id = resolve(lib, id0, profile, used); if (!id) return;
            const ex = X[id]; used[id] = 1;
            let lv = L; if (balanceCare && id === 'single_leg_balance' && L >= 3) lv = 2;   /* balance care: no eyes-closed version */
            const d = levelDose(ex, lv); if (!d) return;
            const B = (lib.blocks || {})[block] || {}, strong = strength || ex.type === 'strength';
            const prog = (st.prog || {})[id] || {};
            const step = { id, block, station: ex.station || B.station || 'wall', type: ex.type, pillar: ex.pillar, dose: d,
                sets: strong ? Math.max(d.sets, (lib.strength && lib.strength.sets) || 3) : d.sets, rest: strong ? ((lib.strength && lib.strength.rest_s) || 90) : (d.sets > 1 ? 30 : 0),
                hold: d.hold, reps: d.reps, lo: d.lo, hi: d.hi, tempo: repSec(d), sides: 1, side: '', weight: 0, target: 0, support: L === 1 || balanceCare };
            if (ex.type === 'walk') { step.phases = ex.phases || [{ s: d.hold || 300, pace: 'brisk' }]; step.sets = 1; }
            if (d.perSide) { if (d.perArm && oneArm) { step.sides = 1; step.side = oneArm; } else step.sides = 2; }
            if (strong && d.lo) {
                const db = (ex.requires || []).indexOf('dumbbell') >= 0;
                step.target = Math.max(d.lo, Math.min((d.hi || d.lo) + (db ? 0 : 5), +prog.target || d.lo));   /* bodyweight: more reps first */
                step.weight = db ? (+prog.w || (block === 'day_b' ? 4 : 6)) : 0;   /* a light first weight; changed with − / + before the set */
            }
            else step.target = d.reps;
            if (id === 'single_leg_rdl' && lim.indexOf('lower_back') >= 0) step.light = true;
            steps.push(step);
        };
        /* 2 Jan 2027: who has a bike rides instead of the walk; with a treadmill too, they take turns. An older saved library has no bike_block: then it stays the walk */
        const eq = profile.equip || [], ride = id => id === 'walk_block' && X.bike_block && eq.indexOf('bike') >= 0 && !balanceCare && can(X.bike_block, profile) && (eq.indexOf('treadmill') < 0 || Math.abs(dayNo) % 2 === 0) ? 'bike_block' : id;
        const run = list => (list || []).forEach(b => (b.items || []).forEach(it => { const id = ride(pick(it, L, dayNo)); if (id) add(id, b.block, b.block === 'day_a' || b.block === 'day_b'); }));
        if (kind === 'daily') {
            run(S.daily);
            /* the optional dead hang goes before the walk; the cooldown after it */
            if (profile.hang && L >= 2 && !oneArm) { const wi = steps.findIndex(s => s.block === 'walk'); const n = steps.length; add('dead_hang', 'optional'); if (steps.length > n && wi >= 0) steps.splice(wi, 0, steps.pop()); }
        } else { run(S.warmup); run(kind === 'A' ? S.day_a : S.day_b); run(S.finisher); if (profile.hang && L >= 2 && !oneArm) add('dead_hang', 'optional'); }
        if (profile.cooldown) add('legs_up_wall', 'cooldown');
        /* the walk's heel-to-toe steps sit inside its phases; with a swapped walk they are not added */
        let est = estimate(steps);
        /* HARD RULE: Daily stays at or under 25 min. Holds shorten first, never more moves. */
        if (kind === 'daily') {
            let guard = 0;
            while (est > DAILY_MAX_S && guard++ < 20) { steps.forEach(s => { if (s.hold && s.type !== 'walk') s.hold = Math.max(15, Math.round(s.hold * 0.85)); }); est = estimate(steps); }
            /* then fewer reps (never below 60 % of the dose), still the same moves */
            guard = 0; while (est > DAILY_MAX_S && guard++ < 20) { steps.forEach(s => { if (s.target && s.type !== 'walk') s.target = Math.max(Math.ceil(s.reps * 0.6), Math.floor(s.target * 0.9)); }); est = estimate(steps); }
        }
        const label = kind === 'daily' ? 'daily' : kind === 'A' ? 'day_a' : 'day_b';
        return { kind, label, level: L, steps, est, min: Math.round(est / 60), oneArm };
    }

    /* ---------- auto-progression (strength sets): rated per set, weight + reps stored per exercise ---------- */
    function incFor(w) { return w < 10 ? 1 : 2; }
    function progress(prev, step, sets) {
        prev = prev || {}; const lo = step.lo || step.target, hi = step.hi || step.target, out = { w: +step.weight || +prev.w || 0, target: +step.target || lo, last: sets.map(s => ({ r: s.reps, w: s.w, k: s.rating })), at: Date.now() };
        if (!sets.length) return Object.assign({}, prev);
        const allTop = sets.every(s => s.reps >= hi), allEasy = sets.every(s => s.rating === 'easy'), anyHard = sets.some(s => s.rating === 'hard'), missed = sets.some(s => s.reps < out.target);
        if (allTop && allEasy && step.weight > 0 && !step.light) { out.w = step.weight + incFor(step.weight); out.target = lo; }
        else if (allTop && allEasy && !step.weight) { out.target = Math.min(hi + 5, out.target + 1); }
        else if (!anyHard && !missed && sets.some(s => s.rating === 'right' || s.rating === 'easy')) out.target = step.weight > 0 ? Math.min(hi, out.target + 1) : Math.min(hi + 5, out.target + 1);
        return out;
    }

    /* ---------- baseline tests -> scores -> starting level ---------- */
    function testScores(t, age) {
        t = t || {}; age = +age || 40;
        const sts = t.sts == null ? null : +t.sts, [w, s] = age < 60 ? [12, 18] : age < 75 ? [10, 14] : [8, 12];
        const strength = sts == null ? null : sts < w ? 1 : sts < s ? 2 : 3;
        const floor = t.floor == null ? null : +t.floor < 6 ? 1 : +t.floor <= 8 ? 2 : 3;
        const bal = t.balL == null && t.balR == null ? null : ((t.balL ? 1 : 0) + (t.balR ? 1 : 0)) + 1;
        const steps = t.steps == null ? null : +t.steps, cardio = steps == null ? null : steps < 240 ? 1 : steps <= 330 ? 2 : 3;
        const bars = {
            strength: sts == null ? null : Math.min(100, Math.round(sts / (s + 6) * 100)),
            floor: t.floor == null ? null : Math.round(+t.floor * 10),
            balance: bal == null ? null : Math.round(((+t.balLs || (t.balL ? 10 : 0)) + (+t.balRs || (t.balR ? 10 : 0))) / 20 * 100),
            cardio: steps == null ? null : Math.min(100, Math.round(steps / 400 * 100))
        };
        const parts = [strength, floor, bal, cardio].filter(x => x != null);
        const level = parts.length ? Math.max(1, Math.min(3, Math.round(parts.reduce((a, b) => a + b, 0) / parts.length))) : 1;
        return { strength, floor, balance: bal, cardio, bars, level };
    }
    function floorScore(hands, wobbles) { return Math.max(0, Math.min(10, 10 - (+hands || 0) - 0.5 * (+wobbles || 0))); }
    function retestDue(tests, now) { const last = (tests || [])[tests.length - 1]; return !!last && (now || Date.now()) - last.at >= 30 * 864e5; }

    /* ---------- the week: hard sets per muscle (primary 1, secondary 0.5), its colour, the level suggestion ---------- */
    function weekSets(lib, sessions, now) {
        const X = byId(lib), from = (now || Date.now()) - 7 * 864e5, out = {}; MUSCLES.forEach(m => { out[m] = 0; });
        (sessions || []).filter(s => s.at >= from).forEach(s => (s.items || []).forEach(it => { const ex = X[it.id]; if (!ex) return; const n = (it.sets || []).length;
            (ex.primary_muscles || []).forEach(m => { if (m in out) out[m] += n; }); (ex.secondary_muscles || []).forEach(m => { if (m in out) out[m] += n * 0.5; }); }));
        Object.keys(out).forEach(m => { out[m] = Math.round(out[m] * 10) / 10; });
        return out;
    }
    function setColor(n) { return n > 20 ? 'red' : n >= 10 ? 'gold' : n >= 5 ? 'light' : 'gray'; }
    function suggestLevel(sessions, level, now) {
        if ((+level || 1) >= 3) return false; const from = (now || Date.now()) - 7 * 864e5, recent = (sessions || []).filter(s => s.at >= from);
        const days = {}; recent.forEach(s => { days[s.day] = 1; }); if (Object.keys(days).length < 3) return false;
        let e = 0, n = 0; recent.forEach(s => (s.items || []).forEach(it => (it.sets || []).forEach(x => { n++; if (x.rating === 'easy') e++; })));
        return n >= 10 && e / n >= 0.7;
    }
    /* the body simulation: width from BMI / waist, muscle from training volume; changes at most once a week */
    function shape(profile, week, prev, now) {
        now = now || Date.now();
        if (prev && prev.at && now - prev.at < 7 * 864e5) return prev;
        const h = (+profile.height || 170) / 100, bmi = (+profile.weight || 70) / (h * h), waistR = profile.waist ? +profile.waist / (+profile.height || 170) : bmi / 46;
        const vol = Object.keys(week || {}).reduce((a, k) => a + (week[k] || 0), 0);
        const target = { fat: Math.max(0.85, Math.min(1.45, 0.55 + waistR * 1.05)), muscle: Math.max(0.9, Math.min(1.25, 0.95 + vol / 600)) };
        const p = prev || { fat: 1, muscle: 1 }, step = (a, b) => Math.round((a + Math.max(-0.04, Math.min(0.04, b - a))) * 1000) / 1000;   /* slowly */
        return { fat: prev ? step(p.fat, target.fat) : target.fat, muscle: prev ? step(p.muscle, target.muscle) : target.muscle, at: now };
    }
    function defaultMode(goal) { return goal === 'muscle' ? 'split' : 'daily'; }
    function streak(sessions, now) {
        const days = {}; (sessions || []).forEach(s => { days[s.day] = 1; }); let n = 0, d = dayNumber(now);
        if (!days[d]) d--; while (days[d]) { n++; d--; } return n;
    }

    const api = { LIMITS, EQUIP, MUSCLES, DAILY_MAX_S, TRANS_S, parseDose, levelDose, blocked, can, resolve, pick, build, estimate, stepSec, repSec, progress, incFor, testScores, floorScore, retestDue, weekSets, setColor, suggestLevel, shape, defaultMode, streak, dayNumber, byId };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.LowiCoachCore = api;
})(typeof window !== 'undefined' ? window : null);
