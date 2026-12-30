/* LOWiSPIKE world notes (28 Nov 2026, Emmanuel: "turn the chat button into a button where I can basically message the person, but not in
   a chat. That message then appears in their world. We once had this before, where my companion basically travels into their world, and
   texts them.").
   - compose(uid, name): a small sheet from a member's card (community-chat.js "Send to their world"): one box (type, or the shared mic),
     Send. The note goes to public.world_notes (supabase/proposals/world_notes_20261128.sql): private to the two of them, never in the
     Community room, at most 280 characters and 30 notes a day per sender; a member who blocked you does not get them.
   - list(): the unseen notes sent TO you in the last 7 days, newest last, as home-visit.js entries ({id:'wn:<id>', uid, by, ts, text,
     wn:true}). home-visit.js flies the sender's companion into your Home world with the words, the way @mentions already arrive; Reply
     opens this same sheet addressed back to them, x lets them go. seen(id) marks a note seen on the server, so it never comes back on
     another phone either.
   Loads after sign-in, then every 90 s while the app is in front, and when it comes back to the front. Nothing is invented. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiWorldNotes) return;
    const L = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const TX = {
        en: { h: 'Message to {n}', p: 'Your companion flies into {n}’s world and brings your words. Only {n} sees it.', ph: 'Write or speak your message…', go: 'Send', busy: 'Sending…', x: 'Cancel', sent: 'Your companion is on its way to {n}.', fail: 'That did not send. Try again.', limit: 'You sent a lot today. Try again tomorrow.', signin: 'Sign in to send messages.', blocked: 'This message could not be delivered.' },
        de: { h: 'Nachricht an {n}', p: 'Dein Begleiter fliegt in {n}s Welt und bringt deine Worte mit. Nur {n} sieht sie.', ph: 'Schreib oder sprich deine Nachricht…', go: 'Senden', busy: 'Wird gesendet…', x: 'Abbrechen', sent: 'Dein Begleiter ist auf dem Weg zu {n}.', fail: 'Das ging nicht raus. Versuch es nochmal.', limit: 'Du hast heute viel gesendet. Morgen wieder.', signin: 'Melde dich an, um Nachrichten zu senden.', blocked: 'Diese Nachricht konnte nicht zugestellt werden.' },
        es: { h: 'Mensaje para {n}', p: 'Tu compañero vuela al mundo de {n} y lleva tus palabras. Solo {n} lo ve.', ph: 'Escribe o di tu mensaje…', go: 'Enviar', busy: 'Enviando…', x: 'Cancelar', sent: 'Tu compañero va de camino a {n}.', fail: 'No se envió. Inténtalo otra vez.', limit: 'Hoy enviaste mucho. Vuelve mañana.', signin: 'Inicia sesión para enviar mensajes.', blocked: 'Este mensaje no se pudo entregar.' }
    };
    const t = (k, n) => String((TX[L()] || TX.en)[k] || TX.en[k]).split('{n}').join(n || '');
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const MAX = 280, WEEK = 7 * 864e5;
    const X = () => W.LOWI_CLOUD_X || null;
    const me = () => { try { const st = X() && X().state && X().state(); return (st && st.live && st.uid) || ''; } catch (e) { return ''; } };
    const myName = () => { try { const u = W.LowiHost && W.LowiHost.user && W.LowiHost.user(); return String((u && u.name) || '').trim().slice(0, 40); } catch (e) { return ''; } };
    const client = async () => { const x = X(); if (!x || !x.client) throw new Error('signin'); const sb = await x.client(); if (!sb) throw new Error('signin'); return sb; };
    let notes = [], scope = '';
    function toast(m) { try { if (W.LowiR2 && W.LowiR2.toast) return W.LowiR2.toast(m); } catch (e) { } }

    async function load() {
        const u = me(); if (!u) { notes = []; scope = ''; return; }
        if (u !== scope) { notes = []; scope = u; }
        try {
            const sb = await client();
            const r = await sb.from('world_notes').select('id,from_uid,from_name,body,created_at').eq('to_uid', u).is('seen_at', null)
                .gt('created_at', new Date(Date.now() - WEEK).toISOString()).order('created_at', { ascending: true }).limit(20);
            if (r && !r.error && Array.isArray(r.data)) {
                notes = r.data.map(x => ({ id: 'wn:' + x.id, uid: String(x.from_uid), by: String(x.from_name || '').trim(), ts: Date.parse(x.created_at) || Date.now(), text: String(x.body || ''), seen: false, wn: true }));
                try { if (W.LowiHomeVisit && W.LowiHomeVisit.scan) W.LowiHomeVisit.scan(); } catch (e) { }
                try { if (W.LowiRideRace && W.LowiRideRace.ingest) W.LowiRideRace.ingest(); } catch (e) { }   /* a race note shows its own card at once (ride-race.js) */
            }
        } catch (e) { }
    }
    function list() { return notes.slice(); }
    async function seen(id) {
        const raw = String(id || '').replace(/^wn:/, ''); if (!raw) return;
        notes = notes.filter(n => n.id !== 'wn:' + raw);
        try { const sb = await client(); await sb.rpc('world_note_seen', { p_id: raw }); } catch (e) { }
    }
    /* quiet (9 Dec 2026): a race note (ride-race.js) is play, not care: it pays no care points */
    async function send(uid, text, quiet) {
        const body = String(text || '').replace(/\s+\n/g, '\n').trim().slice(0, MAX);
        if (!body) throw new Error('empty');
        const u = me(); if (!u) throw new Error('signin');
        const sb = await client();
        const r = await sb.from('world_notes').insert({ to_uid: uid, from_name: myName(), body });
        if (r && r.error) { const m = String(r.error.message || '') + ' ' + String(r.error.code || ''); throw new Error(/row-level|42501|policy/i.test(m) ? 'refused' : 'fail'); }
        if (!quiet) { try { W.dispatchEvent(new CustomEvent('lowi:care-sent', { detail: { to: uid, kind: 'world-note' } })); } catch (e) { } }
        return true;
    }

    let ov = null;
    function close() { if (ov) { try { if (ov.__unfit) ov.__unfit(); } catch (e) { } ov.remove(); ov = null; } }
    function compose(uid, name) {
        if (!uid) return;
        if (!me()) { toast(t('signin')); return; }
        close();
        const n = String(name || '').trim() || '…';
        ov = D.createElement('div'); ov.id = 'wnOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('h', n));
        ov.innerHTML = '<div class="wn-card"><b class="wn-h">' + esc(t('h', n)) + '</b><p class="wn-p">' + esc(t('p', n)) + '</p>' +
            '<textarea class="wn-ta" data-mic rows="4" maxlength="' + MAX + '" placeholder="' + esc(t('ph')) + '"></textarea><p class="wn-err" role="status"></p>' +
            '<div class="wn-row"><button type="button" class="wn-x" data-wn="x">' + esc(t('x')) + '</button><button type="button" class="wn-go" data-wn="go">' + esc(t('go')) + '</button></div></div>';
        D.body.appendChild(ov);
        /* 28 Nov 2026 (Emmanuel's screenshot: the iPhone keyboard covered the sheet): the layer follows the visible area above the keyboard */
        const vv = W.visualViewport, fit = () => { if (!ov || !vv) return; ov.style.top = Math.max(0, vv.offsetTop) + 'px'; ov.style.height = vv.height + 'px'; ov.style.bottom = 'auto'; };
        if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); ov.__unfit = () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); }; fit(); }
        const ta = ov.querySelector('.wn-ta'), er = ov.querySelector('.wn-err'), go = ov.querySelector('.wn-go');
        setTimeout(() => { try { ta.focus(); } catch (e) { } try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { } }, 60);
        ov.addEventListener('click', async e => {
            if (e.target === ov) return close();
            const b = e.target.closest('[data-wn]'); if (!b) return;
            if (b.dataset.wn === 'x') return close();
            const text = ta.value.trim(); if (!text || go.disabled) return;
            go.disabled = true; go.textContent = t('busy'); er.textContent = '';
            try { await send(uid, text); close(); toast(t('sent', n)); }
            catch (x) { const m = x && x.message; er.textContent = t(m === 'signin' ? 'signin' : m === 'refused' ? 'blocked' : 'fail'); go.disabled = false; go.textContent = t('go'); }
        });
        ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });   /* 30 Dec 2026: Back (it sends Escape) closed this sheet and the person's page under it */
    }

    /* 28 Dec 2026 (the owner's screenshot: a black sheet, a bright blue ring round the box, a light blue button): the app's own glass
       and teal. 30 Dec 2026: a bento box like everywhere (bento.css: near-black, teal rim, radius 14 buttons), no blur. data-tb-keep: the dark look leaves it alone. */
    const st = D.createElement('style'); if (st.setAttribute) st.setAttribute('data-tb-keep', '');
    st.textContent = '#wnOv{position:fixed;inset:0;overflow:auto;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.78)}' +
        '#wnOv .wn-card{box-sizing:border-box;width:100%;max-width:520px;padding:20px 16px calc(env(safe-area-inset-bottom,0px) + 16px);border-radius:18px 18px 0 0;background:radial-gradient(125% 96% at 20% -14%,rgba(94,234,212,.14),transparent 62%),#0c0d0d;color:#fff;border:1px solid rgba(94,234,212,.5);border-bottom:0;font:16px/1.45 -apple-system,system-ui,sans-serif}' +
        '#wnOv .wn-h{display:block;font-size:21px;font-weight:700;margin-bottom:4px}#wnOv .wn-p{margin:0 0 14px;color:rgba(255,255,255,.78);font-size:16px}' +
        '#wnOv .wn-ta{display:block;width:100%;box-sizing:border-box;min-height:116px;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.28)!important;background:#050505!important;color:#fff;font:inherit;font-size:17px;resize:none;box-shadow:none!important}' +
        '#wnOv .wn-ta::placeholder{color:rgba(255,255,255,.6)}#wnOv .wn-ta:focus,#wnOv .wn-ta:focus-visible{outline:2px solid #5eead4!important;outline-offset:0!important;border-color:#5eead4!important}' +
        '#wnOv .wn-err{min-height:1.2em;margin:6px 2px 0;color:#ffb0a8;font-size:15px}#wnOv .wn-row{display:flex;gap:10px;margin-top:6px}' +
        '#wnOv .wn-row button{min-height:54px;border-radius:14px;font:inherit;font-weight:700;font-size:17px;cursor:pointer;border:1px solid rgba(255,255,255,.28)}#wnOv .wn-row button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
        '#wnOv .wn-x{flex:0 0 auto;padding:0 20px;background:rgba(255,255,255,.08);color:#fff}#wnOv .wn-go{flex:1;background:linear-gradient(135deg,#7ff5e2,#2dd4bf);color:#04211f;font-weight:800;border-color:transparent}#wnOv .wn-go:disabled{opacity:.6}' +
        '@media (min-width:700px){#wnOv{align-items:center}#wnOv .wn-card{padding:24px;border-radius:18px;border-bottom:1px solid rgba(94,234,212,.5)}}';
    (D.head || D.documentElement).appendChild(st);

    let timer = 0;
    function arm() { clearInterval(timer); timer = setInterval(() => { if (!D.hidden) load(); }, 90000); }
    D.addEventListener('visibilitychange', () => { if (!D.hidden) load(); });
    /* the account signs in a few seconds after start: look at 3, 8 and 20 s, then every 90 s */
    [3000, 8000, 20000].forEach(ms => setTimeout(load, ms)); setTimeout(arm, 3000);
    W.LowiWorldNotes = { compose, send, list, seen, load, close, MAX, _TX: TX };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
