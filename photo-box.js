/* photo-box.js (28 Dec 2026; DECISIONS.md "a photo in the chat always goes out"): where a chat picture waits until it is really sent.
   Until then a picture was uploaded first, once, from memory: a locked phone, a short gap in the network or a closed app lost it.
   Now Send puts the file here (memory, and IndexedDB so it survives a restart) and the message into the outbox at once
   (community-chat-core.js); community-chat.js uploads and sends from there as often as it takes. Files are kept under the path they get
   in the media bucket ("<uid>/meal-<id>.jpg"), leave this phone only by being sent, and are deleted once sent or deleted by the person;
   anything older than three days is cleared. No network code in here. */
(function (root) {
    'use strict';
    const DB = 'lowi-photo-box', ST = 'files', OLD = 3 * 864e5;
    function create(o) {
        const idb = o && o.idb, now = (o && o.now) || Date.now, mem = new Map(), urls = new Map();
        let opened = null;
        const open = () => opened || (opened = new Promise(ok => {
            try {
                const q = idb.open(DB, 1);
                q.onupgradeneeded = () => { try { q.result.createObjectStore(ST); } catch (e) { } };
                q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null);
            } catch (e) { ok(null); }
        }));
        /* one request; a store that does not answer within 1.5 s counts as not there, so Send never hangs on it */
        const run = (mode, fn) => Promise.race([open().then(db => db && new Promise(ok => {
            try { const tx = db.transaction(ST, mode), q = fn(tx.objectStore(ST)); tx.oncomplete = () => ok(q && q.result !== undefined ? q.result : null); tx.onerror = tx.onabort = () => ok(null); } catch (e) { ok(null); }
        })), new Promise(ok => setTimeout(() => ok(null), 1500))]);
        async function put(path, blob, types) { const f = { blob, types: (types || []).slice(), at: now() }; mem.set(path, f); await run('readwrite', s => s.put(f, path)); return path; }
        async function get(path) { if (mem.has(path)) return mem.get(path); const f = await run('readonly', s => s.get(path)); if (f && f.blob) { mem.set(path, f); return f; } return null; }
        /* sent: the copy on disk goes; the picture on screen keeps its copy in memory, so it does not blink while the public one loads */
        const sent = path => run('readwrite', s => s.delete(path));
        function drop(path) { mem.delete(path); const u = urls.get(path); if (u) { urls.delete(path); try { root.URL.revokeObjectURL(u); } catch (e) { } } return sent(path); }
        const has = path => mem.has(path);
        function url(path) { if (urls.has(path)) return urls.get(path); const f = mem.get(path); if (!f) return ''; try { const u = root.URL.createObjectURL(f.blob); urls.set(path, u); return u; } catch (e) { return ''; } }
        async function sweep() { const keys = await run('readonly', s => s.getAllKeys()); for (const k of keys || []) { const f = mem.get(k) || await run('readonly', s => s.get(k)); if (!f || now() - (f.at || 0) > OLD) await drop(k); } }
        return { put, get, has, url, sent, drop, sweep };
    }
    const api = { DB, create };
    if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiPhotoBox = api;
})(typeof window !== 'undefined' ? window : globalThis);
