/* festive-core.js, 15 Dec 2026 (the owner: "update how the experience of the app is when it's someone's birthday ... they get a
   present, and the present is they get leveled up ... on their tree it should say happy birthday ... that only disappears when it's
   not their birthday month anymore ... let's do the same for Christmas ... the Christmas week").
   Pure rules, no DOM: is it somebody's birthday today, their birthday month, Christmas week, and how big the birthday present is.
   Everybody reads these days from here so the chat, Home, the tree and the ride agree.
   - A birthday is a day and a month ({m,d}); 29 February counts on 28 February in years without one. Local days.
   - Christmas week: 24 December to 31 December (local days), the same for everyone.
   - The present: enough XP to reach the next level. Already half way or more to it: the level after that one, so the present
     is never a level they would have reached in a few days anyway. One present per birthday (key: the year). */
(function (root) {
    'use strict';
    const XMAS = { m: 12, from: 24, to: 31 };
    const NEAR = 0.5;
    const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const DIM = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    /* {m,d} from 'YYYY-MM-DD' (own birthday, or the shared '0004-MM-DD'), or from {m,d}; anything else null */
    function monthDay(v) {
        if (v && typeof v === 'object') { const m = v.m | 0, d = v.d | 0; return m >= 1 && m <= 12 && d >= 1 && d <= DIM[m - 1] ? { m, d } : null; }
        const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v == null ? '' : v).trim()); if (!x) return null;
        return monthDay({ m: +x[2], d: +x[3] });
    }
    /* the day the app treats as today. A browser walk may pin it: window.__lowiFestiveNow = '2026-12-25' (or a time in ms) */
    function today(now) {
        if (now == null && root && root.__lowiFestiveNow != null) now = root.__lowiFestiveNow;
        if (typeof now === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(now)) now = new Date(now + 'T12:00:00');
        const t = new Date(now == null ? Date.now() : now); return isNaN(t) ? new Date() : t;
    }
    function isBirthday(v, now) {
        const md = monthDay(v); if (!md) return false; const t = today(now), y = t.getFullYear();
        const d = md.m === 2 && md.d === 29 && !leap(y) ? 28 : md.d;
        return t.getMonth() + 1 === md.m && t.getDate() === d;
    }
    function isBirthdayMonth(v, now) { const md = monthDay(v); return !!md && today(now).getMonth() + 1 === md.m; }
    function isChristmasWeek(now) { const t = today(now); return t.getMonth() + 1 === XMAS.m && t.getDate() >= XMAS.from && t.getDate() <= XMAS.to; }
    /* one present per birthday / one season per year */
    function yearKey(now) { return String(today(now).getFullYear()); }
    /* The birthday present. xp = their XP now, steps = rising XP thresholds of the levels (steps[0] = 0 is level 1).
       -> {from, to, add, level}: level they reach, XP to add. At the top level there is nothing to add (add 0, level stays). */
    function present(xp, steps) {
        xp = Math.max(0, +xp || 0); steps = (steps || []).filter(n => typeof n === 'number');
        let lv = 0; for (const t of steps) if (t <= xp) lv++;
        if (!lv || lv >= steps.length) return { from: lv, level: lv, to: xp, add: 0 };
        const lo = steps[lv - 1], hi = steps[lv], near = (xp - lo) / (hi - lo) >= NEAR;
        const level = Math.min(steps.length, lv + (near ? 2 : 1)), to = steps[level - 1];
        return { from: lv, level, to, add: Math.max(0, to - xp) };
    }
    const api = { XMAS, NEAR, monthDay, today, isBirthday, isBirthdayMonth, isChristmasWeek, yearKey, present };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.LowiFestive = api;
})(typeof window !== 'undefined' ? window : null);
