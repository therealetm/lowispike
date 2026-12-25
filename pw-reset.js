/* pw-reset.js: Nov 19 2026 (Emmanuel: "it says they should message me ... everyone thinks I can see their password").
   Forgot password? on the sign-in screen sends a Supabase reset link to that email. Nobody, not Emmanuel either, sees or
   sets anyone's password. The link opens the app signed in for that one account; the app then asks for a new password
   (the existing "Forgot your password?" sheet, data-r2p="pwforgot"). The answer never says whether an email has an account.
   Supabase setup it needs: Auth > URL Configuration > Redirect URLs contains the app URL; Auth > SMTP set (the built-in
   mailer only reaches the project team). */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiPwReset) return;
    const KEY = 'lowi.pwreset';
    const t = s => (W.LowiLang && W.LowiLang.t ? W.LowiLang.t(s) : s);
    const appUrl = () => W.location.origin + W.location.pathname + (W.LowiDoor ? '?door=' + W.LowiDoor.id : '');   /* 4 Dec 2026: a reset link opened from a door comes back to that door */

    /* 1. coming back from the email: grab the one-time tokens before anything else reads or clears the address bar */
    try {
        const h = String(W.location.hash || '');
        if (/type=recovery/.test(h) || /error_code=otp_expired/.test(h)) {
            const q = new URLSearchParams(h.replace(/^#/, ''));
            if (q.get('access_token') && q.get('refresh_token')) W.sessionStorage.setItem(KEY, JSON.stringify({ a: q.get('access_token'), r: q.get('refresh_token') }));
            else W.sessionStorage.setItem(KEY, JSON.stringify({ bad: 1 }));
            W.history.replaceState(null, '', appUrl());
        }
    } catch (e) { }

    async function client() { const x = W.LowiR2 && W.LowiR2.X && W.LowiR2.X(); if (!x) throw new Error('offline'); return x.client(); }
    function say(form, msg, ok) { const el = form && form.querySelector('.r2-err'); if (!el) return; el.textContent = t(msg); el.style.color = ok ? '#8FE6C8' : ''; }

    /* 2. the button on the sign-in screen */
    D.addEventListener('click', async e => {
        const b = e.target && e.target.closest && e.target.closest('[data-r2a="forgot"]'); if (!b) return;
        e.preventDefault(); e.stopImmediatePropagation();
        const root = b.closest('.r2-start, .od-sheet') || D,   /* 20 Dec 2026: the button lives in the one sheet (one-door.js) */
        form = root.querySelector('form.r2-form'), inp = form && form.querySelector('input[name="email"]');
        const em = String(inp && inp.value || '').trim().toLowerCase();
        /* 25 Dec 2026 (Creator pages): a username (a prepared account) has no mailbox, so no reset link can reach anyone. Say who
           can help: the person who made the page makes a new password in their Creator pages tool. Nothing is sent. */
        const PC = W.LowiPrepCore;
        if (PC && (PC.isUsername(em) || PC.isPrepEmail(em))) { say(form, 'A username has no email for a reset. Ask the person who made this page for you for a new password.'); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { say(form, 'Type your email above, then tap Forgot password? again.'); if (inp) inp.focus(); return; }
        if (b.disabled) return; b.disabled = true;
        try {
            const sb = await client();
            const r = await sb.auth.resetPasswordForEmail(em, { redirectTo: appUrl() });
            if (r && r.error && /rate|too many/i.test(r.error.message || '')) { say(form, 'Too many tries. Wait a minute and try again.'); b.disabled = false; return; }
            say(form, 'Check your email. If this address has an account, a link to set a new password is on its way (look in spam too).', true);
        } catch (err) { say(form, 'No connection. Check your internet and try again.'); }
        setTimeout(() => { b.disabled = false; }, 30000);
    }, true);

    /* 8 Dec 2026 (security, Emmanuel: "make it secure"): a reset link carries a sign-in for ONE account, and anyone can send
       someone such a link for the SENDER's own account. Opened without a question, the phone was silently signed in there, and
       whatever the person then wrote down went into the sender's account. So the app reads whose account the link is for (the
       token says so; nothing is sent anywhere), shows it and asks before it signs in. A phone already in that account is not asked. */
    function who(tok) {
        try {
            let p = String(tok).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); p += '==='.slice((p.length + 3) % 4);
            const j = JSON.parse(decodeURIComponent(Array.prototype.map.call(W.atob(p), c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')));
            return { id: String(j.sub || ''), email: String(j.email || '').slice(0, 120) };
        } catch (e) { return null; }
    }
    function askFirst(info, other) {
        return new Promise(done => {
            const mk = (tag, css, txt) => { const el = D.createElement(tag); el.style.cssText = css; if (txt != null) el.textContent = txt; return el; };
            const o = mk('div', 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(3,6,14,.8);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)');
            o.id = 'pwrAsk'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'pwrAskH');
            const c = mk('div', 'width:100%;max-width:360px;box-sizing:border-box;border-radius:24px;padding:22px 20px 16px;background:#141a26;border:1px solid rgba(255,255,255,.14);color:#F4F7FB;font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5)');
            const h = mk('h2', 'margin:0 0 8px;font-size:20px;line-height:1.25', t('Set a new password?')); h.id = 'pwrAskH';
            const mail = mk('p', 'margin:0 0 6px;color:#C9D3E0;overflow-wrap:anywhere', info && info.email ? t('This link signs this phone in as {email}.').replace('{email}', info.email) : t('This link signs this phone in to an account.'));
            const own = mk('p', 'margin:0 0 6px;color:#C9D3E0', t('Only go on if that is your own email and you asked for the link yourself.'));
            const btn = 'display:block;width:100%;min-height:50px;margin-top:10px;border-radius:16px;font:inherit;font-weight:700;cursor:pointer;';
            const yes = mk('button', btn + 'border:0;background:#7CC4FF;color:#06131f', t('Yes, that is me')), no = mk('button', btn + 'border:1px solid rgba(255,255,255,.22);background:transparent;color:#F4F7FB', t('No, stop'));
            yes.type = no.type = 'button';
            c.appendChild(h); c.appendChild(mail); if (other) c.appendChild(mk('p', 'margin:0 0 6px;color:#FFD18A', t('Right now this phone is signed in to a different account.'))); c.appendChild(own); c.appendChild(yes); c.appendChild(no); o.appendChild(c);
            const end = v => { try { o.remove(); } catch (e) { } done(v); };
            yes.onclick = () => end(true); no.onclick = () => end(false);
            o.addEventListener('keydown', e => { if (e.key === 'Escape') end(false); });
            (D.body || D.documentElement).appendChild(o); try { no.focus(); } catch (e) { }
        });
    }

    /* 3. after the link: ask whose account it is, sign in with the one-time tokens, reload once, then open "set a new password" */
    let tries = 0, asking = false;
    async function finish() {
        let st = null; try { st = JSON.parse(W.sessionStorage.getItem(KEY) || 'null'); } catch (e) { }
        if (!st) return;
        if (st.bad) { W.sessionStorage.removeItem(KEY); setTimeout(() => { try { W.LowiR2.toast(t('That reset link is old or used. Ask for a new one.')); } catch (e) { } }, 2500); return; }
        if (st.a && !st.ok) {
            if (asking) return;
            const info = who(st.a) || { id: '', email: '' };
            let now = null; try { now = (await (await client()).auth.getSession()).data.session; } catch (e) { }
            const nowId = now && now.user ? String(now.user.id || '') : '';
            if (!(nowId && nowId === info.id)) {
                asking = true; let yes = false;
                try { yes = await W.LowiPwReset.ask(info, !!nowId && !(now.user.is_anonymous === true)); } catch (e) { yes = false; }
                asking = false;
                if (!yes) { W.sessionStorage.removeItem(KEY); try { W.LowiR2.toast(t('Nothing was changed.')); } catch (e) { } return; }
            }
            st.ok = 1; W.sessionStorage.setItem(KEY, JSON.stringify(st));
        }
        if (st.a) {
            try {
                const sb = await client();
                let before = ''; try { const c = (await sb.auth.getSession()).data.session; before = c && c.user ? c.user.id : ''; } catch (e) { }
                const r = await sb.auth.setSession({ access_token: st.a, refresh_token: st.r }); if (r.error) throw r.error;
                /* 1 Dec 2026 (Eman: his sister vanished as "?" after her reset): the link signs this phone into another account, so bring
                   that account's saved copy down first, like a normal sign-in does. Before, the phone's empty guest data was merged in as a
                   "first sync" and her blank guest name wrote over her real one. */
                const u = r.data && (r.data.user || (r.data.session && r.data.session.user));
                const x = W.LowiR2 && W.LowiR2.X && W.LowiR2.X();
                if (u && u.id && u.id !== before && x && x.setUser && x.restore) { try { x.setUser(u); await x.restore(); } catch (e) { } }
            }
            catch (e) { if (++tries < 20) return void setTimeout(finish, 500); W.sessionStorage.removeItem(KEY); return; }
            W.sessionStorage.setItem(KEY, JSON.stringify({ ask: 1 })); W.location.reload(); return;
        }
        if (st.ask) {
            const R = W.LowiR2;
            if (!R || (R.gateUp && R.gateUp()) || !R.sheet) { if (++tries < 40) setTimeout(finish, 500); return; }
            W.sessionStorage.removeItem(KEY);
            const x = D.createElement('button'); x.setAttribute('data-r2p', 'pwforgot'); x.hidden = true; D.body.appendChild(x); x.click(); x.remove();
        }
    }
    if (D.readyState === 'complete') setTimeout(finish, 1200); else W.addEventListener('load', () => setTimeout(finish, 1200));
    W.LowiPwReset = { finish, who, ask: askFirst };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
