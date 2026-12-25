/* page-kit.js, 24 Dec 2026: the creator page's moving parts (DECISIONS.md "the creator page: links, social, codes, contact,
   Impressum"; rules and drawing: page-kit-core.js; server: supabase/tx/page_kit_20261224.sql; the page itself: profile-page.js).
   Emmanuel, 24 Dec 2026: "I want it to be a link tree alternative for food creators ... there was no place to be able to add our own
   Impressum." And: "Please don't just add features. Always have a design process behind." / "I dislike manual work."
   - on every person page (app and visitor page u/; since 24 Dec 2026 night the page is one bento box, profile-page.js): a tap on a
     code in the Codes box copies it and the chip says "Copied"; "Impressum" in the footer opens the Impressum page (one Back);
   - for me: LowiPageKit.edit() opens the ONE editor (page-guide.js; DECISIONS.md "one profile editor, a link is never shown twice"):
     the prompt on my own empty page starts the guide, "Edit my links" on my Feed's Links tab opens "Your page" (my box,
     where a tap on a box changes it; 25 Dec 2026, DECISIONS.md "the editor is the box"). Everything else
     goes through "Edit profile" (the list). The long form that lived here and the "My page" rows are gone, on purpose.
   While the server part is not there yet (page_kit_me unknown) the ways in stay hidden and nothing else changes.
   No XP is paid here. No health data is read or shown here.
   API: LowiPageKit.edit() · rowHTML() · legal(kit, name, from) · status() · io (what page-guide.js shares: rpc, meId, toast, lang, missingFn, upload). */
(function (root) {
    'use strict';
    if (typeof module === 'object' && module.exports) { module.exports = {}; return; }

    const W = root, D = W.document, K = W.LowiPageKitCore;
    if (!D || !K || W.LowiPageKit) return;
    const esc = K.esc, IC = K.IC;
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || ''; } catch (e) { } return K.li(l || D.documentElement.lang || (W.navigator && W.navigator.language) || 'en'); };
    const tc = (k, v) => K.t(k, lang(), v);
    const reduced = () => { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    function toast(m) {
        try { if (W.LowiR2 && W.LowiR2.toast) { W.LowiR2.toast(m); return; } } catch (e) { }
        let el = D.getElementById('ppToast');
        if (!el) { el = D.createElement('div'); el.id = 'ppToast'; el.className = 'pp-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); D.body.appendChild(el); }
        el.textContent = m; el.classList.add('on'); clearTimeout(el.__t); el.__t = setTimeout(() => el.classList.remove('on'), 2200);
    }
    const X = () => W.LOWI_CLOUD_X || null;
    const meId = () => { try { const x = X(); return String((x && x.state && x.state().uid) || ''); } catch (e) { return ''; } };
    const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function rpc(name, args) { const x = X(); if (!x || !x.client || !meId()) throw new Error('auth'); const sb = await within(x.client(), 8000); const r = await within(sb.rpc(name, args || {}), 12000); if (r.error) throw r.error; return r.data; }
    /* 25 Dec 2026 ("every tile can have a picture"): a link's own picture goes into the bucket `media`, into MY folder, as
       link-<20 random hex>.jpg, with my own session (the same storage call the chat uses for a photo). It is the small JPEG
       page-guide.js wrote new on this phone; nothing else is ever sent from here. Answers { ok, url } or { ok: false, why }
       ('auth' | 'path' | 'store' | 'net'); the address is our storage's own for exactly that path. Never throws. */
    const UP_RE = /^([A-Za-z0-9_-]{6,64})\/link-[a-f0-9]{20}\.jpg$/;
    async function upload(path, blob) {
        const x = X(), me = meId(), m = UP_RE.exec(String(path || ''));
        if (!x || !x.client || !me) return { ok: false, why: 'auth' };
        if (!m || m[1] !== me || !blob || blob.type !== 'image/jpeg') return { ok: false, why: 'path' };
        try {
            const sb = await within(x.client(), 8000);
            const r = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
            if (!r || r.error) return { ok: false, why: 'store' };
            const u = sb.storage.from('media').getPublicUrl(path), url = (u && u.data && u.data.publicUrl) || '';
            return url ? { ok: true, url } : { ok: false, why: 'store' };
        } catch (e) { return { ok: false, why: 'net' }; }
    }
    const missingFn = e => !!e && (/PGRST202|42883/.test(String(e.code || '')) || /could not find the function|does not exist/i.test(String(e.message || '')));
    let server = 'unknown';   /* 'yes' | 'no' (the server part is not there yet) | 'unknown' */
    function status(s) { if (s) server = s; return server; }

    /* ---------------- on the page: copy a code (in the Codes box), the Impressum ---------------- */
    function copyText(s, done) {
        try { if (W.navigator.clipboard && W.navigator.clipboard.writeText) { W.navigator.clipboard.writeText(s).then(done, () => old(s, done)); return; } } catch (e) { }
        old(s, done);
    }
    function old(s, done) { try { const a = D.createElement('textarea'); a.value = s; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; D.body.appendChild(a); a.select(); D.execCommand('copy'); a.remove(); done(); } catch (e) { } }
    function copied(b) {
        const label = b.getAttribute('aria-label') || '';
        b.classList.add('is-copied'); const i = b.querySelector('i'); if (i) i.innerHTML = IC.check;
        const say = b.querySelector('b'), was = say ? say.textContent : ''; if (say) say.textContent = tc('copied');
        b.setAttribute('aria-label', tc('copied'));
        let live = D.getElementById('pkLive'); if (!live) { live = D.createElement('div'); live.id = 'pkLive'; live.className = 'pk-live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); D.body.appendChild(live); }
        live.textContent = tc('copied');
        clearTimeout(b.__t); b.__t = setTimeout(() => { b.classList.remove('is-copied'); if (i) i.innerHTML = IC.copy; if (say) say.textContent = was; b.setAttribute('aria-label', label); live.textContent = ''; }, 1800);
    }
    /* the Impressum page. In the app: a LowiR2 page (its Back top left). On the visitor page: its own full page with one Back; the
       phone's Back closes it too (one history step). */
    let legalOv = null;
    function legal(kit, name, from) {
        const html = K.legalHTML(kit, { l: lang(), name, back: !(W.LowiR2 && W.LowiR2.sheet) });
        if (!html) return null;
        const R = W.LowiR2;
        if (R && R.sheet) {
            const ov = R.sheet('<div class="pk-legalpage" data-noi18n data-sfx="none">' + html + '</div>', { cls: 'pk-legal-ov pp-more-ov' });
            try { ov.setAttribute('data-rda', 'skip'); ov.querySelector('.r2-sh').setAttribute('aria-label', tc('imprint')); } catch (e) { }
            return ov;
        }
        if (legalOv) return legalOv;
        const ov = legalOv = D.createElement('div'); ov.className = 'pk-legal-full' + (reduced() ? '' : ' pk-in'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tc('imprint')); ov.setAttribute('data-noi18n', '');
        ov.innerHTML = '<div class="pk-legalpage">' + html + '</div>';
        let pushed = false;
        try { W.history.pushState({ pkLegal: 1 }, ''); pushed = true; } catch (e) { }
        const shut = () => { if (legalOv !== ov) return; legalOv = null; W.removeEventListener('popstate', shut); D.removeEventListener('keydown', key, true); ov.remove(); D.documentElement.classList.remove('pk-legal-open'); try { if (from && from.isConnected) from.focus(); } catch (e) { } };
        const back = () => { if (pushed) { try { W.history.back(); return; } catch (e) { } } shut(); };
        const key = e => { if (e.key === 'Escape') { e.preventDefault(); back(); } };
        W.addEventListener('popstate', shut); D.addEventListener('keydown', key, true);
        ov.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-pk="legal-back"]')) { e.preventDefault(); back(); } });
        D.body.appendChild(ov); D.documentElement.classList.add('pk-legal-open');
        try { ov.querySelector('.pk-lback').focus(); } catch (e) { }
        return ov;
    }
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-pk]'); if (!b) return;
        const a = b.getAttribute('data-pk');
        if (a === 'code') { e.preventDefault(); const c = b.getAttribute('data-code') || ''; if (c) copyText(c, () => copied(b)); return; }
        if (a === 'edit' || a === 'edit-links') { e.preventDefault(); e.stopPropagation(); edit(a === 'edit-links' ? 'links' : 'page'); return; }
        const PP = W.LowiProfilePage, ctx = PP && PP.kitFor ? PP.kitFor(b) : null;
        if (a === 'legal') { e.preventDefault(); if (ctx) legal(ctx.kit, ctx.name, b); return; }
    });

    /* "Edit my links": the one row above my Feed's Links tab. Hidden while the server part is not there.
       (Until 24 Dec 2026 the same row, worded "My page", also sat at the bottom of the old Edit profile form and on my More page.) */
    function rowHTML() {
        if (server === 'no' || !meId()) return '';
        return '<button type="button" class="pp-row pk-entry" data-pk="edit-links" data-noi18n data-sfx="none"><i aria-hidden="true">' + IC.link + '</i><span class="pp-rowtx"><b>' + esc(tc('editLinks')) + '</b></span><em aria-hidden="true">' + IC.chev + '</em></button>';
    }
    /* The ONE editor (page-guide.js). view: 'page' = my page's things (the list, or the guide while the page is empty), 'links' = "Your
       page", the box; none = the Edit profile list. The visitor page does not load it, and nobody can edit there. */
    function edit(view) { const G = W.LowiPageGuide; return G && G.open ? G.open({ view: view || 'page' }) : null; }

    W.LowiPageKit = { edit, rowHTML, legal, status, io: { rpc, meId, toast, lang, missingFn, upload } };
})(typeof window !== 'undefined' ? window : globalThis);
