/* LOWiSPIKE weekly kitchen check: the pure rules (19 Dec 2026). No DOM, no storage, no network; kitchen-proof.js draws it.
   Emmanuel, 19 Dec 2026: "there should be like an annoying kitchen fridge check. People are not using the kitchen, they're not taking the
   kitchen seriously ... they need to prove that they've bought the ingredients, you know, every week ... they obviously have to take a
   picture, and based on the date of the picture ... you could determine that it's not fake, you know, based on the metadata of the picture
   ... either with the Quittung ... or by taking a picture of their grocery. And we need to determine for them all the things that they
   need to have in their fridge, all the things they need to have to buy every week ... so that they will always have the essentials at
   home ... That way they don't go eating outside or, you know, snacking on junk." And: "nothing enters my home without being scanned.
   That's how my fridge became a safe place."
   Three things live here:
   1. ESSENTIALS: the fixed weekly list of whole-food staples the app decides (15 slots in six groups). A slot is a food of the kitchen's
      own catalogue (fridge-kitchen.js CAT keys) plus the foods that count as the same staple ("chicken or turkey"). Every food the list
      asks someone to BUY is rated JA by the app's own food rules (food-policy-core.js; tests pin it), which is why lentils, beans and
      oats (SELTEN / NEIN there) are not on it. The "Anything you don't eat?" answer of the weekly basket (lowispike.weekshop.v1 diet:
      veg, nofish, nodairy) swaps or drops slots, so a vegetarian is not told to buy chicken or fish.
   2. The week: it starts on the weekday of the person's first check (Sunday until then). One fresh picture proves a week. A check can
      be put off for today; it is back the next day. A streak counts proven weeks in a row.
   3. The date of a picture: EXIF DateTimeOriginal read from the JPEG's APP1 block here (no library); without it the file's own date.
      HONEST LIMIT: this is a nudge, not proof against cheating. EXIF and file dates can be edited, a phone's clock can be changed, and
      some apps strip EXIF. Nothing in the app claims otherwise. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiKitchenProofCore = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
    'use strict';
    const KEY = 'lowispike.kitchenproof.v1', DAY = 864e5, FRESH_DAYS = 7, DEFAULT_DOW = 0 /* Sunday */, MAX = 160;
    const GROUPS = ['protein', 'veg', 'fruit', 'fibre', 'fats', 'basics'];
    /* id, group, the food to buy (a catalogue key), every food that counts as having it */
    const ESSENTIALS = Object.freeze([
        { id: 'eggs', g: 'protein', buy: 'eggs', keys: ['eggs'] },
        { id: 'poultry', g: 'protein', buy: 'chicken', keys: ['chicken', 'turkey'] },
        { id: 'fish', g: 'protein', buy: 'salmon', keys: ['salmon', 'fish', 'tuna', 'sardines', 'mackerel', 'shrimp'] },
        { id: 'quark', g: 'protein', buy: 'quark', keys: ['quark', 'cottage', 'yogurt'] },
        { id: 'greens', g: 'veg', buy: 'spinach', keys: ['spinach', 'lettuce'] },
        { id: 'broccoli', g: 'veg', buy: 'broccoli', keys: ['broccoli', 'cauliflower'] },
        { id: 'salad', g: 'veg', buy: 'tomato', keys: ['tomato', 'cucumber', 'pepper'] },
        { id: 'pan', g: 'veg', buy: 'zucchini', keys: ['zucchini', 'mushroom', 'carrot'] },
        { id: 'berries', g: 'fruit', buy: 'berries', keys: ['berries', 'strawberry'] },
        { id: 'lemon', g: 'fruit', buy: 'lemon', keys: ['lemon'] },
        { id: 'seeds', g: 'fibre', buy: 'seeds', keys: ['seeds'] },
        { id: 'avocado', g: 'fats', buy: 'avocado', keys: ['avocado'] },
        { id: 'nuts', g: 'fats', buy: 'almonds', keys: ['almonds', 'nuts'] },
        { id: 'oil', g: 'fats', buy: 'oil', keys: ['oil', 'olives'] },
        { id: 'onion', g: 'basics', buy: 'onion', keys: ['onion', 'garlic'] }
    ].map(e => Object.freeze(Object.assign({}, e, { keys: Object.freeze(e.keys) }))));
    const TOFU = Object.freeze({ id: 'tofu', g: 'protein', buy: 'tofu', keys: Object.freeze(['tofu']) });
    const DIETS = ['veg', 'nofish', 'nobeef', 'nodairy'];

    /* the list for one person: diet = the weekly basket's "Anything you don't eat?" answers */
    function essentials(diet) {
        const d = Array.isArray(diet) ? diet.filter(x => DIETS.indexOf(x) >= 0) : [];
        const veg = d.indexOf('veg') >= 0, nofish = veg || d.indexOf('nofish') >= 0, nodairy = d.indexOf('nodairy') >= 0;
        const out = []; let tofu = false;
        for (const e of ESSENTIALS) {
            if (e.id === 'poultry' && veg) { if (!tofu) { out.push(TOFU); tofu = true; } continue; }
            if (e.id === 'fish' && nofish) continue;
            if (e.id === 'quark' && nodairy) { if (!tofu) { out.push(TOFU); tofu = true; } continue; }
            out.push(e);
        }
        return out;
    }
    /* the catalogue keys in the kitchen now: fridge, pantry and the baskets just brought home (fridge-kitchen.js state) */
    function keysIn(kitchen) {
        const have = {};
        if (kitchen && typeof kitchen === 'object') for (const z of ['fridge', 'cab', 'bag']) for (const it of (Array.isArray(kitchen[z]) ? kitchen[z] : [])) if (it && it.k) have[it.k] = 1;
        return have;
    }
    /* every slot with have / missing: [{id, g, buy, keys, have, k (the food that is there, or the one to buy), listed}] */
    function check(kitchen, diet) {
        const have = keysIn(kitchen), listed = {};
        for (const it of ((kitchen && Array.isArray(kitchen.list)) ? kitchen.list : [])) if (it && it.k) listed[it.k] = 1;
        return essentials(diet).map(e => {
            const k = e.keys.find(x => have[x]) || '';
            return { id: e.id, g: e.g, buy: e.buy, keys: e.keys, have: !!k, k: k || e.buy, listed: !k && e.keys.some(x => listed[x]) };
        });
    }
    function counts(rows) { const have = rows.filter(r => r.have).length; return { have, all: rows.length, missing: rows.length - have }; }
    /* the foods to put on the shopping list in one tap: missing and not on the list yet */
    function toBuy(rows) { return rows.filter(r => !r.have && !r.listed).map(r => r.buy); }

    /* ---------- the week ---------- */
    const two = n => String(n).padStart(2, '0');
    const ymd = ts => { const d = new Date(ts); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
    /* whole local days since 1 Jan 1970 (a Thursday); daylight saving changes never move a day */
    const dayNo = ts => { const d = new Date(ts); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
    const dowOf = s => (Number.isInteger(s && s.dow) && s.dow >= 0 && s.dow <= 6 ? s.dow : DEFAULT_DOW);
    /* the number of the week a moment is in, for weeks that start on weekday dow (0 = Sunday) */
    const weekNo = (ts, dow) => Math.floor((dayNo(ts) - ((dow - 4 + 7) % 7)) / 7);
    /* local midnight at the start of that week */
    function weekStart(ts, dow) { const d = new Date(ts); const back = (d.getDay() - dow + 7) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime(); }

    const fresh = () => ({ v: 1, dow: null, proofs: [], off: '' });
    function parse(raw) {
        let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
        if (!o || typeof o !== 'object') return fresh();
        const s = fresh();
        if (Number.isInteger(o.dow) && o.dow >= 0 && o.dow <= 6) s.dow = o.dow;
        s.proofs = (Array.isArray(o.proofs) ? o.proofs : []).filter(p => p && +p.at > 0).map(p => ({ at: +p.at, how: p.how === 'library' ? 'library' : 'camera', what: p.what === 'receipt' ? 'receipt' : 'groceries', n: Math.max(0, Math.min(99, Math.round(+p.n || 0))) }))
            .sort((a, b) => a.at - b.at).slice(-MAX);
        if (typeof o.off === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.off)) s.off = o.off;
        return s;
    }
    const last = s => { s = parse(s); return s.proofs.length ? s.proofs[s.proofs.length - 1].at : 0; };
    /* is this week proven already? */
    function proven(s, now) { s = parse(s); const dow = dowOf(s), w = weekNo(now, dow); return s.proofs.some(p => weekNo(p.at, dow) === w); }
    /* what the Kitchen shows: 'open' (ask now, first thing), 'later' (put off for today), 'done' (this week is proven) */
    function status(s, now) { s = parse(s); if (proven(s, now)) return 'done'; return s.off === ymd(now) ? 'later' : 'open'; }
    /* one fresh picture proves this week; the very first one also sets the weekday the person's week starts on */
    function prove(s, now, how, what, n) {
        s = parse(s);
        if (s.dow == null) s.dow = new Date(now).getDay();
        s.proofs = s.proofs.concat([{ at: +now, how: how === 'library' ? 'library' : 'camera', what: what === 'receipt' ? 'receipt' : 'groceries', n: Math.max(0, Math.min(99, Math.round(+n || 0))) }]).slice(-MAX);
        s.off = '';
        return s;
    }
    /* how many things went into the kitchen with the latest check (known only after the picture is read) */
    function setCount(s, n) { s = parse(s); if (s.proofs.length) s.proofs[s.proofs.length - 1].n = Math.max(0, Math.min(99, Math.round(+n || 0))); return s; }
    /* "Not today": the check steps aside until tomorrow */
    function putOff(s, now) { s = parse(s); s.off = ymd(now); return s; }
    /* proven weeks in a row, ending with this week (or with last week while this week's check is still open) */
    function weeks(s, now) {
        s = parse(s); const dow = dowOf(s), got = {}; for (const p of s.proofs) got[weekNo(p.at, dow)] = 1;
        let w = weekNo(now, dow); if (!got[w]) w--;
        let n = 0; while (got[w]) { n++; w--; }
        return n;
    }
    /* when the next check opens (the start of next week), for "see you on Sunday" */
    function nextAt(s, now) { s = parse(s); const st = new Date(weekStart(now, dowOf(s))); return new Date(st.getFullYear(), st.getMonth(), st.getDate() + 7).getTime(); }

    /* ---------- the date of a picture ---------- */
    /* "2026:12:19 14:03:22" (EXIF) as local time -> ms, or 0 */
    function exifTime(str) {
        const m = /^(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(str || ''));
        if (!m) return 0;
        const y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], sc = +m[6];
        if (y < 1990 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || sc > 60) return 0;
        const t = new Date(y, mo - 1, d, h, mi, sc).getTime();
        return isFinite(t) ? t : 0;
    }
    /* the first bytes of a JPEG (Uint8Array or ArrayBuffer) -> when the picture was taken (EXIF DateTimeOriginal 0x9003, else
       DateTimeDigitized 0x9004) in ms, or 0 when the file carries no readable date (HEIC, PNG, a stripped or broken JPEG). Never throws. */
    function exifDate(bytes) {
        try {
            const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0), n = b.length;
            if (n < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return 0;
            let p = 2;
            while (p + 4 <= n) {
                if (b[p] !== 0xFF) return 0;
                const mk = b[p + 1];
                if (mk === 0xFF) { p++; continue; }                         /* fill byte */
                if (mk === 0xD9 || mk === 0xDA) return 0;                   /* the picture data starts: no EXIF before it */
                if (mk >= 0xD0 && mk <= 0xD7) { p += 2; continue; }
                const len = (b[p + 2] << 8) | b[p + 3]; if (len < 2) return 0;
                if (mk === 0xE1 && p + 10 <= n && b[p + 4] === 0x45 && b[p + 5] === 0x78 && b[p + 6] === 0x69 && b[p + 7] === 0x66 && b[p + 8] === 0 && b[p + 9] === 0) {
                    const t = tiffDate(b, p + 10, Math.min(n, p + 2 + len));
                    if (t) return t;
                }
                p += 2 + len;
            }
        } catch (e) { }
        return 0;
    }
    function tiffDate(b, t0, end) {
        if (t0 + 8 > end) return 0;
        const le = b[t0] === 0x49 && b[t0 + 1] === 0x49; if (!le && !(b[t0] === 0x4D && b[t0 + 1] === 0x4D)) return 0;
        const u16 = o => (o + 2 > end ? -1 : le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
        const u32 = o => (o + 4 > end ? -1 : le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0);
        if (u16(t0 + 2) !== 42) return 0;
        /* one directory: the value of an ASCII tag, or the offset stored under a pointer tag */
        const dir = (off, want) => {
            const out = {}; if (off < 8) return out;
            const at = t0 + off, cnt = u16(at); if (cnt < 0 || cnt > 400) return out;
            for (let i = 0; i < cnt; i++) {
                const e = at + 2 + i * 12; if (e + 12 > end) break;
                const tag = u16(e); if (want.indexOf(tag) < 0) continue;
                const type = u16(e + 2), num = u32(e + 4);
                if (type === 2) {                                           /* ASCII */
                    if (num < 1 || num > 64) continue;
                    const so = num <= 4 ? e + 8 : t0 + u32(e + 8); if (so < t0 || so + num > end) continue;
                    let s = ''; for (let j = 0; j < num && b[so + j]; j++) s += String.fromCharCode(b[so + j]);
                    out[tag] = s;
                } else if (type === 4) out[tag] = u32(e + 8);
            }
            return out;
        };
        const ifd0 = dir(u32(t0 + 4), [0x8769]);
        if (typeof ifd0[0x8769] !== 'number') return 0;
        const ex = dir(ifd0[0x8769], [0x9003, 0x9004]);
        return exifTime(ex[0x9003]) || exifTime(ex[0x9004]);
    }
    /* the picture's own date: EXIF first, else the file's last-modified time; 0 = no date at all */
    function photoDate(exifMs, lastModified) { return (+exifMs > 0 && +exifMs) || (+lastModified > 0 && +lastModified) || 0; }
    /* Does this picture count for this week?
       how 'camera'  = taken right now with the camera inside the app: fresh. (Where the phone hands the camera picture over as a file,
                       a readable EXIF date older than a week still says "old": then it was not taken now.)
       how 'library' = chosen from the library: only when its own date is within the last 7 days.
       -> {ok, why: '' | 'old' | 'nodate' | 'future', date, src: 'now' | 'exif' | 'file' | ''} */
    function judge(o, now) {
        o = o || {}; const ex = +o.exif > 0 ? +o.exif : 0, lm = +o.lastModified > 0 ? +o.lastModified : 0;
        const limit = now - FRESH_DAYS * DAY, ahead = now + DAY;            /* a day of slack for travel and clocks */
        if (o.how === 'camera') {
            if (ex && ex < limit) return { ok: false, why: 'old', date: ex, src: 'exif' };
            return { ok: true, why: '', date: now, src: 'now' };
        }
        const date = photoDate(ex, lm), src = ex ? 'exif' : lm ? 'file' : '';
        if (!date) return { ok: false, why: 'nodate', date: 0, src };
        if (date > ahead) return { ok: false, why: 'future', date, src };
        if (date < limit) return { ok: false, why: 'old', date, src };
        return { ok: true, why: '', date, src };
    }
    return Object.freeze({ KEY, DAY, FRESH_DAYS, DEFAULT_DOW, GROUPS, ESSENTIALS, DIETS, essentials, keysIn, check, counts, toBuy,
        ymd, weekNo, weekStart, parse, last, proven, status, prove, setCount, putOff, weeks, nextAt, exifTime, exifDate, photoDate, judge });
});
