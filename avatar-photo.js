/* avatar-photo.js (29 Dec 2026): the profile picture, kept the way it was uploaded.
   The owner: "I clicked on the image and the quality looks bad, the profile picture. When someone uploads the profile picture, it has to
   look crispy. It has to look exactly like the way that they uploaded it. Because that picture is also what the people use to generate an
   AI version of themselves."
   One picked photo becomes three files:
     small  320 px square, a data URL: lives in the person's saved state (S.user.avatar), for the app itself and before anything is uploaded
     mid    400 px square: what lists, the chat and the head of a profile show (avatar-<time>-hd-<w>x<h>.jpg, the size of the whole photo
            in its name, so the big view has the right shape before the big file is there)
     big    the WHOLE photo, not cut, up to 2048 px on its long side, nearly without loss: what opens on a tap, and what "You in your
            videos" takes (avatar-<time>-hd-big.jpg). It is drawn anew only so that the place where it was taken (GPS) never goes along.
   Before, the big one was a 1200 px square at a lower quality, it lived in memory only, and a closed app or a lost connection threw it
   away for good: only the small one was uploaded later. Now mid and big wait on this phone (IndexedDB "lowi-photo") until they are up.
   API: LowiAvatarPhoto = { make(file) -> {small, mid, big, w, h}, whole(url) -> {url, ar, px}, keep(set), waiting() -> set | null, drop() }. Pure helpers for the tests:
   tests/avatar-photo-20261229.test.cjs. Used by index.html (R2.pickPhoto, R2.syncAvatar) and profile-page.js (openPhoto). */
(function (root) {
    'use strict';
    const SMALL = 320, MID = 400, BIG = 2048, DB = 'lowi-photo', ST = 'avatar';
    /* the size a w x h photo is kept in: never blown up, never cut */
    function fit(w, h, max) { const k = Math.min(1, (max || BIG) / Math.max(w, h, 1)); return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }; }
    /* the square from the middle, the same one every round picture shows */
    function middle(w, h) { const s = Math.min(w, h); return { x: Math.round((w - s) / 2), y: Math.round((h - s) / 2), s }; }
    /* shrinking by halves keeps edges clean; one big jump makes hair and eyes crawl. The sizes on the way from a to b */
    function steps(a, b) { const l = []; while (a / 2 > b) { a = Math.round(a / 2); l.push(a); } l.push(b); return l; }
    /* how wide a photo may be drawn (CSS px) and still look sharp on a screen of `dpr`. An old profile picture (320 px) is shown smaller
       instead of blurred across the whole phone */
    function sharpWidth(natural, dpr) { return Math.max(120, Math.round(natural / Math.min(1.5, Math.max(1, dpr || 1)))); }
    /* a picture's address -> the address of the whole photo beside it and its shape; null when there is only the small one.
       28 Dec 2026 files are called avatar-<time>-hd.jpg (their big one is a 1200 px square), since 29 Dec avatar-<time>-hd-<w>x<h>.jpg */
    const HD = /^(https:\/\/[^\s"'<>]+\/avatar-\d+-hd)(?:-(\d{2,4})x(\d{2,4}))?\.jpg$/;
    function whole(url) { const m = HD.exec(String(url || '')); return m ? { url: m[1] + '-big.jpg', ar: m[2] ? Math.min(3, Math.max(1 / 3, m[2] / m[3])) : 1, px: +m[2] || 1200 } : null; }
    const core = { SMALL, MID, BIG, fit, middle, steps, sharpWidth, whole };
    if (typeof module === 'object' && module.exports) module.exports = core;
    if (!root || !root.document) return;
    const W = root, D = W.document;

    function canvas(w, h) { const c = D.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); return { c, x }; }
    function square(src, w, h, size) {
        const m = middle(w, h), l = steps(m.s, Math.min(size, Math.max(m.s, 1)));
        let from = src, sx = m.x, sy = m.y, s = m.s;
        for (const n of l) { const o = canvas(n, n); o.x.drawImage(from, sx, sy, s, s, 0, 0, n, n); from = o.c; sx = sy = 0; s = n; }
        return from;
    }
    const blobOf = (c, q) => new Promise((ok, no) => { try { c.toBlob(b => (b ? ok(b) : no(new Error('photo'))), 'image/jpeg', q); } catch (e) { no(e); } });
    function load(file) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => ok({ i, u }); i.onerror = () => { URL.revokeObjectURL(u); no(new Error('photo')); }; i.src = u; }); }
    async function make(file) {
        const { i, u } = await load(file);
        try {
            const w = i.naturalWidth, h = i.naturalHeight, f = fit(w, h, BIG), whole = canvas(f.w, f.h); whole.x.drawImage(i, 0, 0, f.w, f.h);
            const small = square(whole.c, f.w, f.h, SMALL).toDataURL('image/jpeg', .88);
            const mid = await blobOf(square(whole.c, f.w, f.h, MID), .88);
            let big = await blobOf(whole.c, f.w === w ? .95 : .92); if (big.size > 6e6) big = await blobOf(whole.c, .85);
            return { small, mid, big, w: f.w, h: f.h };
        } finally { URL.revokeObjectURL(u); }
    }

    /* ---- waiting on this phone until it is uploaded ---- */
    let mem = null;
    const open = () => new Promise((ok, no) => { const r = W.indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    async function tx(mode, fn) { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
    function keep(set) { mem = set; return tx('readwrite', s => s.put({ small: set.small, mid: set.mid, big: set.big, w: set.w, h: set.h }, 1)).catch(() => { }); }
    function waiting() { return mem ? Promise.resolve(mem) : tx('readonly', s => s.get(1)).then(v => (mem = v || null), () => null); }
    function drop() { mem = null; return tx('readwrite', s => s.delete(1)).catch(() => { }); }
    W.LowiAvatarPhoto = Object.assign({ make, keep, waiting, drop }, core);
})(typeof window !== 'undefined' ? window : null);
