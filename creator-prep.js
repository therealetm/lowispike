/* creator-prep.js: Creator pages (25 Dec 2026; DECISIONS.md "the owner prepares a creator's page and hands it over").
   The owner: "I do everything for them, almost like web designers do everything for their clients, so that it looks and everything's
   already done. And I need to be able to check that everything looks well." And: "I should be able to just simply sign in with her
   username and a password that you just make me ... Just link to claim in general, because I'm personally sending it."
   Three things live here, all drawn only when they apply:
   - OWNER ONLY (LowiOwnerAdmin.isOwner(), which is the server's own answer; the function checks again on every call): a "Creator
     pages" card in Profile > account, next to Members. It opens a list, "New creator page" (name + username), and one page per
     creator with the username, the made password (shown once, kept only in this page's memory), "Make a new password", the
     hand-over link (Copy, Share, take it back) and Remove.
   - A PREPARED ACCOUNT that is not handed over (the session's app_metadata.lowi_prep, which only the server can set): one calm line
     in the account card, "Prepared page: <name>", so whoever is signed in always knows which account this is, and one row "Make
     this account yours" (her own e-mail and a new password; the server ends every other sign-in, this phone signs in again).
   Nothing here opens by itself. Rules and words: creator-prep-core.js. Server: supabase/functions/creator-prep. */
(function () {
    'use strict';
    const C = window.LowiPrepCore;
    if (!C || window.LowiCreatorPrep) return;
    const ST = { owner: false, rows: null, busy: false, secret: {}, prepKey: '' };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lang = () => { let g = ''; try { g = (window.LowiLang && LowiLang.get && LowiLang.get()) || document.documentElement.lang || ''; } catch (e) { g = ''; } return C.lang3(g); };
    const L = () => C.words(lang());
    const R2 = () => window.LowiR2;
    const cloud = () => window.LOWI_CLOUD_X;
    const toast = m => { try { if (R2() && R2().toast) R2().toast(m); else if (window.LowiHost && LowiHost.toast) LowiHost.toast(m); } catch (e) { } };
    const isOwner = () => { try { return !!(window.LowiOwnerAdmin && LowiOwnerAdmin.isOwner()); } catch (e) { return false; } };
    const sessionUser = () => { try { const j = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); return j && j.user ? j.user : null; } catch (e) { return null; } };
    const prep = () => C.prepOf(sessionUser());
    const day = iso => { if (!iso) return ''; try { return new Date(iso).toLocaleDateString(lang(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };

    /* ---------- the server ---------- */
    async function call(body, signedIn) {
        const cfg = window.LOWI_CFG || {};
        if (!cfg.url || (typeof navigator !== 'undefined' && navigator.onLine === false)) return { ok: false, why: 'offline' };
        const headers = { 'Content-Type': 'application/json', apikey: cfg.key || '' };
        try {
            if (signedIn !== false) {
                const sb = await cloud().client(), s = (await sb.auth.getSession()).data.session;
                if (!s || !s.access_token) return { ok: false, why: 'no' };
                headers.Authorization = 'Bearer ' + s.access_token;
            }
            const r = await fetch(cfg.url + '/functions/v1/creator-prep', { method: 'POST', headers, body: JSON.stringify(body) });
            if (r.status === 404) return { ok: false, why: 'missing' };
            let j = null; try { j = await r.json(); } catch (e) { j = null; }
            return j && typeof j === 'object' ? j : { ok: false, why: 'fail' };
        } catch (e) { return { ok: false, why: 'offline' }; }
    }

    /* ---------- the account card: the owner's card, and the line of a prepared account ---------- */
    function ownerCard() {
        const t = L();
        return '<div class="cpg-card" data-noi18n><div><b>' + esc(t.card) + '</b><small>' + esc(t.cardSub) + '</small></div><button class="chip" data-cp="list">' + esc(t.open) + '</button></div>';
    }
    function prepCard(p) {
        const t = L();
        return '<div class="cpg-prep" data-noi18n><b class="cpg-prep-t">' + esc(p.label ? t.prepLine(p.label) : t.prepLineNo) + '</b><small>' + esc(t.mineSub) + '</small>' +
            '<button class="r2-btn pri" data-cp="mine">' + esc(t.mine) + '</button></div>';
    }
    function decorate(html) {
        if (!html || html.indexOf('lcAcct') < 0 || html.indexOf('cpg-slot') >= 0) return html;
        try {
            const d = document.createElement('div'); d.innerHTML = html;
            const a = d.querySelector('#lcAcct'); if (!a) return html;
            const p = prep();
            if (p && p.username) {   /* a prepared account has no e-mail of its own: show the username, not our placeholder address */
                const u = sessionUser(), em = String((u && u.email) || '').toLowerCase();
                a.querySelectorAll('b').forEach(b => { if (em && b.textContent.trim().toLowerCase() === em) b.textContent = p.username; });
            }
            a.insertAdjacentHTML('afterbegin', '<div class="cpg-slot cpg-slot-prep">' + (p ? prepCard(p) : '') + '</div>');
            a.insertAdjacentHTML('beforeend', '<div class="cpg-slot cpg-slot-owner">' + (ST.owner ? ownerCard() : '') + '</div>');
            return d.innerHTML;
        } catch (e) { return html; }
    }
    function wrapCard() {
        const c = window.LOWI_CLOUD;
        if (!c || typeof c.cardHTML !== 'function' || c.cardHTML.__cp) return;
        const orig = c.cardHTML;
        const w = function () { return decorate(orig.apply(this, arguments)); };
        w.__cp = true; if (orig.__oa) w.__oa = true;   /* owner-admin.js wraps the same function and looks for its own mark */
        c.cardHTML = w;
    }
    function paintSlots() {
        const p = prep();
        document.querySelectorAll('.cpg-slot-owner').forEach(el => { el.innerHTML = ST.owner ? ownerCard() : ''; });
        document.querySelectorAll('.cpg-slot-prep').forEach(el => { el.innerHTML = p ? prepCard(p) : ''; });
    }
    function check() {
        wrapCard();
        const o = isOwner(), p = prep(), key = p ? p.label + '|' + p.username : '';
        if (o !== ST.owner || key !== ST.prepKey) { ST.owner = o; ST.prepKey = key; if (!o) { ST.rows = null; ST.secret = {}; } paintSlots(); }
    }

    /* ---------- the owner's pages ---------- */
    const rowOf = id => (ST.rows || []).find(r => r.id === id) || null;
    function listHTML() {
        const t = L();
        let h = '<div class="cpg-page" data-noi18n><h2>' + esc(t.title) + '</h2><p class="r2-p">' + esc(t.intro) + '</p>' +
            '<button class="r2-btn pri big" data-cp="new">' + esc(t.make) + '</button><div class="cpg-msg r2-err" role="alert"></div>';
        if (!ST.rows) return h + '<p class="r2-p cpg-wait">' + esc(t.loading) + '</p></div>';
        if (!ST.rows.length) return h + '<p class="r2-p cpg-empty">' + esc(t.empty) + '</p></div>';
        h += '<div class="cpg-list">' + ST.rows.map(r => '<button type="button" class="cpg-row' + (r.state === 'handed' ? ' handed' : '') + '" data-cp="one" data-id="' + esc(r.id) + '"><span><b>' + esc(r.label) + '</b>' +
            '<small>' + esc(C.stateText(lang(), r, day(r.handed_at))) + '</small></span><i aria-hidden="true">›</i></button>').join('') + '</div>';
        return h + '</div>';
    }
    function newHTML() {
        const t = L();
        return '<div class="cpg-page" data-noi18n><h2>' + esc(t.newT) + '</h2><form class="r2-form cpg-form" data-cpform="new" novalidate autocomplete="off">' +
            '<label class="r2-fl"><span>' + esc(t.nameL) + '</span><input name="label" maxlength="60" autocomplete="off" placeholder="' + esc(t.namePh) + '"></label><p class="cpg-hint">' + esc(t.nameHint) + '</p>' +
            '<label class="r2-fl"><span>' + esc(t.treeL) + '</span><input name="linktree" maxlength="200" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url" placeholder="' + esc(t.treePh) + '"></label><p class="cpg-hint">' + esc(t.treeHint) + '</p>' +
            '<div class="r2-err" role="alert"></div><button class="r2-btn pri big" type="submit">' + esc(t.go) + '</button></form></div>';
    }
    const kv = (name, value, mono) => '<div class="cpg-kv"><span>' + esc(name) + '</span><b class="cpg-val' + (mono ? ' cpg-mono' : '') + '">' + esc(value) + '</b><button type="button" class="chip" data-cp="copy" data-v="' + esc(value) + '">' + esc(L().copy) + '</button></div>';
    function oneHTML(id) {
        const t = L(), r = rowOf(id);
        if (!r) return '<div class="cpg-page" data-noi18n><p class="r2-p">' + esc(t.e_state) + '</p></div>';
        const sec = ST.secret[id] || {};
        let h = '<div class="cpg-page cpg-one" data-noi18n data-id="' + esc(id) + '"><h2>' + esc(r.label) + '</h2><p class="cpg-state">' + esc(C.stateText(lang(), r, day(r.handed_at))) + '</p><div class="cpg-msg r2-err" role="alert"></div>';
        if (r.state === 'handed') return h + '<p class="r2-p">' + esc(t.handedP) + '</p></div>';
        if (sec.note) h += '<p class="cpg-made' + (sec.good ? ' ok' : '') + '" role="status">' + esc(sec.note) + '</p>';
        h += '<section class="cpg-box"><h3>' + esc(t.signT) + '</h3>' + kv(t.userRow, r.username) +
            (sec.password ? kv(t.passRow, sec.password, true) + '<p class="cpg-hint">' + esc(t.pwOnce) + '</p>' : '<p class="cpg-hint">' + esc(t.pwHidden) + '</p>') +
            '<button type="button" class="r2-btn ghost" data-cp="newpass">' + esc(t.newPass) + '</button>' +
            '<p class="r2-p">' + esc(t.signHow) + '</p><p class="r2-p cpg-soft">' + esc(t.signOutFirst) + '</p></section>';
        h += '<section class="cpg-box"><h3>' + esc(t.handT) + '</h3>';
        if (sec.link) h += '<div class="cpg-link">' + esc(sec.link) + '</div><div class="cpg-acts"><button type="button" class="r2-btn pri" data-cp="copy" data-v="' + esc(sec.link) + '">' + esc(t.copy) + '</button>' +
            (typeof navigator !== 'undefined' && navigator.share ? '<button type="button" class="r2-btn ghost" data-cp="share">' + esc(t.share) + '</button>' : '') + '</div>';
        else if (r.state === 'link') h += '<p class="cpg-hint">' + esc(t.handOut) + '</p>';
        h += '<p class="r2-p">' + esc(t.handHow) + '</p><p class="r2-p">' + esc(t.handStill) + '</p>' +
            '<button type="button" class="r2-btn ' + (sec.link ? 'ghost' : 'pri big') + '" data-cp="handover">' + esc(r.state === 'link' ? t.handNew : t.handGo) + '</button>' +
            (r.state === 'link' ? '<button type="button" class="r2-btn ghost" data-cp="cancel">' + esc(t.cancel) + '</button>' : '') +
            '<p class="cpg-hint">' + esc(t.handAlt) + '</p></section>';
        return h + '<button type="button" class="r2-btn ghost cpg-danger" data-cp="remove">' + esc(t.remove) + '</button></div>';
    }
    function removeHTML(id) {
        const t = L(), r = rowOf(id);
        return '<div class="cpg-page cpg-confirm" data-noi18n data-id="' + esc(id) + '"><h2>' + esc(t.removeQ(r ? r.label : '')) + '</h2><p class="r2-p">' + esc(t.removeP) + '</p>' +
            '<div class="cpg-msg r2-err" role="alert"></div><button type="button" class="r2-btn pri big cpg-danger" data-cp="removego">' + esc(t.removeGo) + '</button><button type="button" class="r2-btn ghost big" data-cp="back">' + esc(t.back) + '</button></div>';
    }
    function mineHTML() {
        const t = L();
        return '<div class="cpg-page" data-noi18n><h2>' + esc(t.mine) + '</h2><p class="r2-p">' + esc(t.mineP) + '</p><form class="r2-form cpg-form" data-cpform="mine" novalidate>' +
            '<label class="r2-fl"><span>' + esc(t.emailL) + '</span><input name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false"></label>' +
            '<label class="r2-fl pw"><span>' + esc(t.pwL) + '</span><input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="72"><button type="button" class="r2-eye" data-cp="eye" aria-label="' + esc(t.show) + '" aria-pressed="false">' + ((R2() && R2().ico && R2().ico.eye) || '👁') + '</button></label>' +
            '<p class="cpg-hint">' + esc(t.pwHint) + '</p><div class="r2-err" role="alert"></div><button class="r2-btn pri big" type="submit">' + esc(t.mineGo) + '</button></form></div>';
    }
    const body = cls => document.querySelector('.' + cls + ' .r2-shb');
    function repaint() {
        const a = body('cpg-ov'); if (a) a.innerHTML = listHTML();
        const b = body('cpg-ov1'); if (b) { const o = b.querySelector('.cpg-one'); if (o) b.innerHTML = oneHTML(o.getAttribute('data-id')); }
    }
    function say(root, m) { const e = root && root.querySelector('.r2-err'); if (e) e.textContent = m || ''; }
    async function load() {
        const res = await call({ action: 'list' });
        if (!res.ok) { ST.rows = ST.rows || []; repaint(); say(body('cpg-ov'), C.why(lang(), res.why)); return false; }
        ST.rows = Array.isArray(res.preps) ? res.preps : [];
        repaint(); return true;
    }
    function openList() { const r = R2(); if (!r || !ST.owner) return; r.sheet(listHTML(), { cls: 'cpg-ov' }); load(); }
    function openOne(id) { const r = R2(); if (!r || !ST.owner || !rowOf(id)) return; r.sheet(oneHTML(id), { cls: 'cpg-ov1' }); }
    function openNew() { const r = R2(); if (!r || !ST.owner) return; const ov = r.sheet(newHTML(), { cls: 'cpg-ov2' }); const f = ov.querySelector('form'); setTimeout(() => { try { f.label.focus({ preventScroll: true }); } catch (e) { } }, 380); }
    function openMine() { const r = R2(); if (!r || !prep()) return; r.sheet(mineHTML(), { cls: 'cpg-ov3' }); }

    async function act(action, id, btn) {
        if (ST.busy || !ST.owner) return;
        ST.busy = true; if (btn) btn.disabled = true;
        const res = await call({ action, id });
        ST.busy = false; if (btn && btn.isConnected) btn.disabled = false;
        const t = L(), r = rowOf(id);
        if (!res.ok) {
            if (res.why === 'state') { await load(); }
            say(btn && btn.closest('.cpg-page'), C.why(lang(), res.why)); return;
        }
        ST.secret[id] = ST.secret[id] || {};
        if (action === 'newpass') { ST.secret[id].password = res.password; toast(t.newPassDone); }
        else if (action === 'handover') { ST.secret[id].link = res.link; if (r) r.state = 'link'; }
        else if (action === 'cancel') { delete ST.secret[id].link; if (r) r.state = 'ready'; toast(t.cancelled); }
        else if (action === 'remove') {
            delete ST.secret[id]; ST.rows = (ST.rows || []).filter(x => x.id !== id);
            const c = document.querySelector('.cpg-ov1x'), o = document.querySelector('.cpg-ov1');
            try { if (c) R2().back(c); if (o) R2().back(o); } catch (e) { }
            toast(t.removed);
        }
        repaint();
    }
    /* Two fields: a name and, when there is one, the Linktree. The username is made from the name (lena.kocht); when it is taken
       the next one is tried (lena.kocht.2 ...). The server answers "taken" before it makes or reads anything. */
    async function submitNew(f) {
        if (ST.busy) return;
        const t = L(), label = C.labelOk(f.label.value), linktree = String(f.linktree.value || '').trim();
        if (!label) { say(f, t.e_name); f.label.focus(); return; }
        const b = f.querySelector('button[type="submit"]');
        ST.busy = true; b.disabled = true; b.textContent = t.goBusy; say(f, '');
        let res = null;
        for (let n = 1; n <= 6; n++) {
            res = await call(Object.assign({ action: 'create', label, username: C.nth(C.suggest(label), n) }, linktree ? { linktree } : {}));
            if (res.ok || res.why !== 'taken') break;
        }
        ST.busy = false; b.disabled = false; b.textContent = t.go;
        if (!res.ok) { say(f, C.why(lang(), res.why)); if (res.why === 'link') f.linktree.focus(); return; }
        ST.rows = [{ id: res.id, label: res.label, username: res.username, created_at: new Date().toISOString(), handle: '', public: false, state: 'ready', handed_at: null }].concat(ST.rows || []);
        ST.secret[res.id] = { password: res.password, note: C.madeText(lang(), Object.assign({ asked: !!linktree }, res)), good: res.links > 0 };
        const ov = f.closest('.r2-ov');
        try { R2().back(ov); } catch (e) { }
        repaint();
        setTimeout(() => openOne(res.id), 0);   /* Back from her page goes to the list, one step */
    }
    async function submitMine(f) {
        if (ST.busy) return;
        const t = L(), email = String(f.email.value || '').trim().toLowerCase(), password = f.password.value;
        if (!C.mailOk(email)) { say(f, t.m_email); f.email.focus(); return; }
        if (!C.passOk(password)) { say(f, t.m_password); f.password.focus(); return; }
        const b = f.querySelector('button[type="submit"]');
        ST.busy = true; b.disabled = true; say(f, '');
        const res = await call({ action: 'claim_self', email, password });
        if (!res.ok) { ST.busy = false; b.disabled = false; say(f, C.why(lang(), res.why, true)); return; }
        /* every sign-in of the account was ended on the server (the owner's too): this phone signs in again, as the same account */
        let ok = false;
        for (let i = 0; i < 2 && !ok; i++) {
            try { const sb = await cloud().client(), r = await sb.auth.signInWithPassword({ email, password }); if (!r.error && r.data && r.data.user) { ok = true; try { cloud().setUser(r.data.user); } catch (e) { } } } catch (e) { ok = false; }
        }
        ST.busy = false; b.disabled = false;
        try { R2().back(f.closest('.r2-ov')); } catch (e) { }
        toast(t.mineDone);
        check(); paintSlots();
        try { const x = cloud(); if (x && x.paint) x.paint(); } catch (e) { }
    }

    async function copy(v, btn) {
        let ok = false;
        try { await navigator.clipboard.writeText(v); ok = true; } catch (e) {
            try { const a = document.createElement('textarea'); a.value = v; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(a); a.select(); ok = document.execCommand('copy'); a.remove(); } catch (x) { ok = false; }
        }
        if (ok && btn) { const t = L(), was = t.copy; btn.textContent = t.copied; setTimeout(() => { if (btn.isConnected) btn.textContent = was; }, 1600); }
    }

    document.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-cp]'); if (!b) return;
        const a = b.getAttribute('data-cp'), page = b.closest('.cpg-page'), id = (b.getAttribute('data-id') || (page && page.getAttribute('data-id')) || '');
        e.preventDefault();
        if (a === 'mine') { openMine(); return; }
        if (a === 'eye') { const i = b.parentNode.querySelector('input'); if (i) { i.type = i.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-pressed', String(i.type === 'text')); } return; }
        if (a === 'copy') { copy(b.getAttribute('data-v') || '', b); return; }
        if (a === 'back') { try { R2().back(b.closest('.r2-ov')); } catch (x) { } return; }
        if (!ST.owner) return;
        if (a === 'list') openList();
        else if (a === 'new') openNew();
        else if (a === 'one') openOne(id);
        else if (a === 'newpass' || a === 'handover' || a === 'cancel') act(a, id, b);
        else if (a === 'remove') { const r = R2(); if (r && rowOf(id)) r.sheet(removeHTML(id), { cls: 'cpg-ov1x' }); }
        else if (a === 'removego') act('remove', id, b);
        else if (a === 'share') { const s = ST.secret[id]; if (s && s.link && navigator.share) { try { navigator.share({ text: L().shareText, url: s.link }).catch(() => { }); } catch (x) { } } }
    });
    document.addEventListener('submit', e => {
        const f = e.target && e.target.closest && e.target.closest('form[data-cpform]'); if (!f) return;
        e.preventDefault(); e.stopPropagation();
        if (f.getAttribute('data-cpform') === 'new') submitNew(f); else submitMine(f);
    }, true);
    /* an error under a form belongs to what was typed: it goes as soon as the person types again (seen on the walk: the Linktree
       error stayed under a corrected address) */
    document.addEventListener('input', e => { const f = e.target && e.target.closest && e.target.closest('form[data-cpform]'); if (f && !ST.busy) say(f, ''); });
    let tries = 0;
    function tick() { check(); if (++tries < 60) setTimeout(tick, tries < 10 ? 2000 : 8000); }
    document.addEventListener('lowi:chat', check);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.LowiCreatorPrep = { open: openList, check, _st: ST, _html: { list: listHTML, one: oneHTML, make: newHTML, mine: mineHTML, remove: removeHTML } };
    tick();
})();
