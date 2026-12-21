/* LOWiSPIKE · the stream ride's board for everyone (21 Dec 2026). The owner: "why isn't my highest score in the board. Everyone
   should see who's on the highest score. No one goes on twice tho, just always your highest."

   Before, the score card listed "Your best rides": the five best on this phone only. Nobody saw anyone else, and a new phone or a
   cleared browser started empty.
   - public.ride_bests (supabase/tx/ride_bests_20261221.sql): one row per member, their best score. ride_best_put() only ever raises
     your own row, so nobody is on the board twice and a worse ride changes nothing.
   - After a finished ride (never one left early, never the autoplay) your best goes up and the score card shows "Best of everyone":
     the top three and, when you are further down, your own place. Your row is marked. People you blocked and bots are left out.
   - Your best from before (kept on this phone, stream-ride.js lowi.ride.best.v1) goes up once after sign-in, without a new ride.
   - Signed out, offline, or before the table is live: the score card keeps "Your best rides" as it was. No XP for any of it.
   Pure helpers (rows, best) are tested in tests/ride-board-20261221.test.cjs. */
(function (root) {
    'use strict';
    const TOP = 3, BKEY = 'lowi.ride.best.v1', SKEY = 'lowi.ride.best.sent.v1';
    /* the best score this phone knows: its kept list and the ride just finished */
    function best(list, now) { let m = Math.max(0, Math.round(+now || 0)); (Array.isArray(list) ? list : []).forEach(x => { const s = x && Math.round(+x.s); if (s > m && s <= 1e7) m = s; }); return m; }
    /* what the card shows. top: rows of the board, best first ({ uid, name, score }); me: my uid; mine: my best; above: how many
       members have more than me; skip: { uid: 1 } never shown (blocked, bots). One row per member, the top three, then my own row
       with its real place when I am not among them. -> [{ rank, name, score, me }] */
    function rows(top, me, mine, above, skip) {
        const out = [], seen = {}; let cut = 0;
        (Array.isArray(top) ? top : []).forEach(r => {
            if (!r || !r.uid || seen[r.uid] || !(+r.score >= 0)) return; seen[r.uid] = 1;
            if (skip && skip[r.uid] && r.uid !== me) { cut++; return; }
            if (out.length < TOP) out.push({ rank: out.length + 1, name: String(r.name || '').trim().slice(0, 40), score: Math.round(+r.score), me: r.uid === me });
        });
        if (me && mine > 0 && !out.some(r => r.me)) out.push({ rank: Math.max(out.length + 1, (above | 0) + 1 - cut), name: '', score: Math.round(mine), me: true });
        return out;
    }
    const api = { TOP, best, rows };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (!root || !root.document) return;

    const W = root, D = W.document, H = D.documentElement;
    if (W.LowiRideBoard) return;
    const lang = () => { try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const me = () => { try { const x = W.LOWI_CLOUD_X, st = x && x.state && x.state(); return (st && st.live && st.uid) || ''; } catch (e) { return ''; } };
    const myName = () => { try { const u = W.LowiHost && W.LowiHost.user && W.LowiHost.user(); return String((u && u.name) || '').trim().slice(0, 40); } catch (e) { return ''; } };
    const client = async () => { const x = W.LOWI_CLOUD_X; if (!x || !x.client || !me()) throw new Error('signin'); const sb = await x.client(); if (!sb) throw new Error('signin'); return sb; };
    const kept = () => { try { return JSON.parse(W.localStorage.getItem(BKEY) || '[]'); } catch (e) { return []; } };
    const skip = list => { const o = {}; try { const c = W.LowiCommunity; (c && c.bots ? c.bots() || [] : []).forEach(b => { if (b && b.uid) o[b.uid] = 1; }); if (c && typeof c.blocked === 'function') (list || []).forEach(r => { if (r && r.uid && c.blocked(r.uid)) o[r.uid] = 1; }); } catch (e) { } return o; };
    let last = null, off = false;
    /* my best goes up (the server keeps the higher one) and the board comes back */
    async function send(score, st, time) {
        const uid = me(); if (!uid || off || !(score > 0)) return null;
        const sb = await client();
        const r = await sb.rpc('ride_best_put', { p_score: score, p_stars: Math.max(0, Math.min(3, Math.round(+st) || 0)), p_time: Math.max(0, Math.min(36000, +time || 0)), p_name: myName() });
        if (r.error) { if (/PGRST202|42883|404/.test(String(r.error.code || '') + ' ' + String(r.error.message || ''))) off = true; throw r.error; }   /* not live yet: this start asks no more */
        try { W.localStorage.setItem(SKEY + ':' + uid, String(Math.max(score, +r.data || 0))); } catch (e) { }
        return Math.max(score, +r.data || 0);
    }
    async function load(mine) {
        const uid = me(); if (!uid || off) return null;
        const sb = await client();
        const r = await sb.from('ride_bests').select('uid,name,score').order('score', { ascending: false }).order('at', { ascending: true }).limit(12);
        if (r.error || !Array.isArray(r.data)) { if (r.error && /PGRST205|42P01|404/.test(String(r.error.code || '') + ' ' + String(r.error.message || ''))) off = true; return null; }
        let above = 0;
        if (mine > 0 && !r.data.slice(0, TOP).some(x => x.uid === uid)) { try { const c = await sb.from('ride_bests').select('uid', { count: 'exact', head: true }).gt('score', mine); above = c && !c.error ? (c.count | 0) : 0; } catch (e) { above = 0; } }
        last = rows(r.data, uid, mine, above, skip(r.data));
        return last;
    }
    function paint() {
        const box = D.querySelector('#lwRide .lr-board'), ol = box && box.querySelector('ol'), tt = box && box.querySelector('.lr-bt'); if (!ol || !last || !last.length) return;
        tt.textContent = T('Best of everyone', 'Die Besten von allen', 'Los mejores de todos');
        const you = T('You', 'Du', 'Tú');
        ol.innerHTML = last.map(r => '<li class="' + (r.me ? 'me' : '') + '"><span class="lr-rk r' + Math.min(3, r.rank - 1) + '">' + r.rank + '</span><b>' + r.score + '</b><span class="lr-when">' + esc(r.me ? you : r.name || '…') + '</span></li>').join('');
        box.hidden = false; box.setAttribute('data-all', '');
    }
    W.addEventListener('lowi:ride-finish', ev => {
        const d = ev && ev.detail; if (!d || d.quit || !me()) return;
        const mine = best(kept(), d.score);
        send(mine, d.st, d.time).then(b => load(b || mine), () => load(mine)).then(r => { if (r) paint(); }, () => { });
    });
    /* the best from before goes up once after sign-in (and again only when this phone knows a higher one) */
    function seed() {
        const uid = me(); if (!uid || off) return; const mine = best(kept(), 0); if (!(mine > 0)) return;
        let sent = 0; try { sent = +W.localStorage.getItem(SKEY + ':' + uid) || 0; } catch (e) { }
        if (mine > sent) send(mine, 0, 0).catch(() => { });
    }
    [12000, 40000].forEach(ms => setTimeout(seed, ms));
    W.LowiRideBoard = Object.assign({ load: () => load(best(kept(), 0)), seed, state: () => ({ off, last }) }, api);
})(typeof window !== 'undefined' ? window : globalThis);
