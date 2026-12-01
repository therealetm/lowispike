/* name-heal-core.js: 1 Dec 2026 (Eman: "she's showing up as a question mark as if her profile doesn't exist ... even in the
   leaderboard she's disappeared"). People, Ranking and the family-tree search only list profiles with a name. A first sync after
   a password-reset link wrote a fresh phone's blank guest name over his sister's real one, so her account vanished for everyone
   while her points stayed. When this phone has no name, the app takes the account's own name back, newest source first:
   the public profile, the sign-up details, then the name on the account's own posts, chat messages and reactions.
   It never invents a name and never takes one from another account. */
(function (root) {
    'use strict';
    const clean = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 40) : '');
    const PLACEHOLDER = /^(member|guest|\?|anonymous)$/i;
    const ok = v => { const s = clean(v); return s && !PLACEHOLDER.test(s) ? s : ''; };
    const tOf = r => Date.parse((r && r.created_at) || '') || 0;

    /* o: {local, ownRow, meta, rows:[{user_id, who, created_at}], uid}. Returns the name to put back, or '' to leave it. */
    function pick(o) {
        o = o || {};
        if (clean(o.local)) return '';
        const fromRow = ok(o.ownRow && o.ownRow.name); if (fromRow) return fromRow;
        const m = o.meta || {}; const fromMeta = ok(m.name) || ok(m.full_name) || ok(m.display_name); if (fromMeta) return fromMeta;
        const mine = (o.rows || []).filter(r => r && (!o.uid || r.user_id === o.uid) && ok(r.who)).sort((a, b) => tOf(b) - tOf(a));
        return mine.length ? ok(mine[0].who) : '';
    }

    const api = { pick };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiNameHeal = api;
})(typeof window !== 'undefined' ? window : null);
