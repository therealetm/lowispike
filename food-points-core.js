/* food-points-core.js (29 Dec 2026): what a food photo in the Community pays.
   Emmanuel: "depending on how much percentage you get by documenting what you eat, based on your food, should also determine the points
   that you get. So if you have 100%, you should be getting, I would say 500 points ... And depending on your percentage, you get the
   percentage of that 500. That motivates people to try and eat healthier to get points."
   The rule, one sentence: a food photo pays its LOWiSCORE percent of 500 XP, and the best photo of the day counts.
     100 % = 500 XP, 58 % = 290 XP. A better photo later the same day pays the difference; a lower one takes nothing away.
   What pays nothing: a picture without food, a picture made by AI (ai-photo-core.js). When the app could not look at the photo (no
   connection, no checks left) it pays FLAT, so nobody goes empty for something the app could not do; words typed for it then give the
   photo a percent and that counts.
   One source of truth: the ledger, src 'community-photo', event id 'community-photo:<day>' for the day's first one (as since
   27 Dec 2026) and 'community-photo:<day>:<xp it stands at>' for a better one, so the same photo can never pay twice.
   Pure: no DOM, no storage. window.LowiFoodPoints / require. Tested in tests/food-points-20261229.test.cjs. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiFoodPoints = api;
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const MAX = 500, FLAT = 100, SRC = 'community-photo';
    const p2 = n => (n < 10 ? '0' : '') + n;
    const dayKey = t => { const d = new Date(+t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    const pctOf = v => (v == null || v === '' || !Number.isFinite(+v) ? null : Math.max(0, Math.min(100, Math.round(+v))));
    const xpFor = pct => { const p = pctOf(pct); return p == null ? 0 : Math.round(MAX * p / 100); };
    /* what this photo is worth on its own. o = { pct: the percent on its card, food: false when the app saw no food, ai: made by AI } */
    function worth(o) {
        o = o || {};
        if (o.ai || o.food === false) return 0;
        const p = pctOf(o.pct);
        return p == null ? FLAT : xpFor(p);
    }
    /* today so far: { paid: XP from food photos, pct: the best percent (null when none is known) } */
    function today(ledger, now) {
        const day = dayKey(now == null ? Date.now() : now); let paid = 0, pct = null;
        for (const e of Array.isArray(ledger) ? ledger : []) {
            if (!e || e.src !== SRC || (e.day || dayKey(e.ts)) !== day) continue;
            paid += +e.amt || 0; const p = pctOf(e.pct); if (p != null && (pct == null || p > pct)) pct = p;
        }
        return { paid, pct };
    }
    /* what posting it now would really add, as one ledger entry; null when it adds nothing */
    function plan(ledger, now, o) {
        now = now == null ? Date.now() : now;
        const w = worth(o), t = today(ledger, now), amt = w - t.paid; if (!(amt > 0)) return null;
        const day = dayKey(now), p = pctOf(o && o.pct);
        return { amt, stands: w, pct: p, eventId: SRC + ':' + day + (t.paid > 0 ? ':' + w : '') };
    }
    /* what is still open today: the most a food photo can add now */
    const open = (ledger, now) => Math.max(0, MAX - today(ledger, now).paid);
    return { MAX, FLAT, SRC, dayKey, xpFor, worth, today, plan, open };
});
