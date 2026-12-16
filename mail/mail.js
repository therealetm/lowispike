/* LOWiSPIKE public letter page (9 Dec 2026): lowispike.com/mail/#<handle>. Emmanuel: "an interface like Ask FM, but for the companion,
   which anyone can put into their link, into the bio ... they can do it anonymous, or they can sign in ... that's another interface to
   get people into the game". One page: the companion (her name, her colours, her level), a letter box with the handwriting carved in bark
   growing as you type (a stone until 15 Dec 2026), Send, and then "Want your own companion?". Everything goes through the edge function stone-letter, which checks it again
   (length, links, phone numbers, unkind words, rate limits, blocks) and lets the database set the travel time. The receiver decides
   what stays on their trees. Words: EN / DE / ES (the browser's language, or ?lang=de). Pure rules: ../stone-letters-core.js. */
(function () {
    'use strict';
    const C = window.LowiStoneCore, D = document, app = D.getElementById('mlApp');
    if (!C || !app) return;
    const FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/stone-letter', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';   /* the app's public client key, never a secret */
    const lang = (() => { const q = /[?&]lang=(en|de|es)/.exec(location.search); if (q) return q[1]; let l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = (l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
    D.documentElement.lang = lang;
    const TX = {
        en: { title: 'A letter carved in a tree', to: 'Write to {n}', sub: 'Your words are carved by hand into a tree in {n}’s world and stay there.', ph: 'Dear {n}, …', name: 'Your name (you can leave it empty)', nameAnon: 'Without a name you write anonymously.', as: 'You write with your account.', send: 'Send the letter', sending: 'Sending…', count: '{n} of {m}',
            sent: 'Your letter is on its way.', sentAt: 'It reaches {n}’s trees {t}. {n}’s owner decides if it stays.', again: 'Write another one', lv: 'Level {n}',
            joinH: 'Want your own companion?', joinP: 'A little glass creature that grows when you eat, drink and move well. Free. Your letters travel faster when your companion is strong.', join: 'Get my own companion', have: 'I already have one',
            who: 'This letter page does not exist.', whoS: 'Check the link, or get your own companion and your own letter page.', closed: '{n} takes no letters right now.', off: 'Letters open soon. Try again later.', slow: 'Not so fast. Wait a moment and try again.',
            rules: 'Be kind. No links, emails or phone numbers. Letters can be reported and blocked.', anonName: 'someone' },
        de: { title: 'Ein Brief, in einen Baum geschnitzt', to: 'Schreib {n}', sub: 'Deine Worte werden von Hand in einen Baum in {n}s Welt geschnitzt und bleiben dort.', ph: 'Liebe(r) {n}, …', name: 'Dein Name (darf leer bleiben)', nameAnon: 'Ohne Namen schreibst du anonym.', as: 'Du schreibst mit deinem Konto.', send: 'Brief senden', sending: 'Wird gesendet…', count: '{n} von {m}',
            sent: 'Dein Brief ist unterwegs.', sentAt: 'Er kommt {t} bei {n}s Bäumen an. Wem {n} gehört, entscheidet, ob er bleibt.', again: 'Noch einen schreiben', lv: 'Level {n}',
            joinH: 'Willst du einen eigenen Begleiter?', joinP: 'Ein kleines Glaswesen, das wächst, wenn du gut isst, trinkst und dich bewegst. Kostenlos. Deine Briefe reisen schneller, wenn dein Begleiter stark ist.', join: 'Meinen eigenen Begleiter holen', have: 'Ich habe schon einen',
            who: 'Diese Briefseite gibt es nicht.', whoS: 'Prüf den Link, oder hol dir deinen eigenen Begleiter und deine eigene Briefseite.', closed: '{n} nimmt gerade keine Briefe an.', off: 'Briefe öffnen bald. Versuch es später.', slow: 'Nicht so schnell. Warte kurz und versuch es nochmal.',
            rules: 'Sei freundlich. Keine Links, E-Mails oder Telefonnummern. Briefe können gemeldet und blockiert werden.', anonName: 'jemand' },
        es: { title: 'Una carta tallada en un árbol', to: 'Escríbele a {n}', sub: 'Tus palabras se tallan a mano en un árbol del mundo de {n} y se quedan allí.', ph: 'Querida/o {n}, …', name: 'Tu nombre (puede quedar vacío)', nameAnon: 'Sin nombre escribes de forma anónima.', as: 'Escribes con tu cuenta.', send: 'Enviar la carta', sending: 'Enviando…', count: '{n} de {m}',
            sent: 'Tu carta va de camino.', sentAt: 'Llega a los árboles de {n} {t}. Quien cuida a {n} decide si se queda.', again: 'Escribir otra', lv: 'Nivel {n}',
            joinH: '¿Quieres tu propio compañero?', joinP: 'Una pequeña criatura de cristal que crece cuando comes, bebes y te mueves bien. Gratis. Tus cartas viajan más rápido si tu compañero es fuerte.', join: 'Conseguir mi propio compañero', have: 'Ya tengo uno',
            who: 'Esta página de cartas no existe.', whoS: 'Revisa el enlace, o consigue tu propio compañero y tu propia página de cartas.', closed: '{n} no recibe cartas ahora.', off: 'Las cartas abren pronto. Inténtalo más tarde.', slow: 'No tan rápido. Espera un momento e inténtalo otra vez.',
            rules: 'Sé amable. Sin enlaces, correos ni teléfonos. Las cartas se pueden denunciar y bloquear.', anonName: 'alguien' }
    };
    const t = (k, o) => C.fill(TX[lang][k] != null ? TX[lang][k] : TX.en[k], o);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const S = { h: C.handleIn(location.hash, location.search), box: null, body: '', name: '', busy: false, msg: '', err: false, done: null, opened: Date.now() };
    /* a signed-in visitor (the app's own session on this site): their letter carries their account and travels at their companion's speed */
    function token() { try { const j = JSON.parse(localStorage.getItem('sb-vnfwmifmsfecascwaody-auth-token') || 'null'); return j && j.access_token && (!j.expires_at || j.expires_at * 1000 > Date.now() + 30e3) ? j.access_token : ''; } catch (e) { return ''; } }
    async function call(body) {
        const tk = token(), r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + (tk || PUBKEY) }, body: JSON.stringify(body) });
        let j = null; try { j = await r.json(); } catch (e) { } return j || { error: 'fail' };
    }
    /* the companion: a glass bell in her two colours (the shape of her first forms), her eyes */
    function jelly(a, b) {
        return '<svg class="ml-jelly" viewBox="0 0 160 160" aria-hidden="true"><defs><radialGradient id="mjA" cx="40%" cy="32%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="' + a + '" stop-opacity=".85"/><stop offset="1" stop-color="' + b + '" stop-opacity=".55"/></radialGradient>' +
            '<radialGradient id="mjG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + a + '" stop-opacity=".55"/><stop offset="1" stop-color="' + a + '" stop-opacity="0"/></radialGradient></defs>' +
            '<circle cx="80" cy="78" r="76" fill="url(#mjG)"/>' +
            '<path d="M58 104c-2 14 4 24 0 36M74 108c0 14 5 22 1 34M88 108c1 13-4 23 0 33M102 104c2 13-3 24 1 35" fill="none" stroke="' + b + '" stroke-opacity=".8" stroke-width="3.2" stroke-linecap="round"/>' +
            '<path d="M30 92c0-34 22-58 50-58s50 24 50 58c-8 8-20 14-50 14s-42-6-50-14z" fill="url(#mjA)" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>' +
            '<ellipse cx="62" cy="52" rx="12" ry="7" fill="#fff" opacity=".7" transform="rotate(-25 62 52)"/>' +
            '<circle cx="68" cy="78" r="5.5" fill="#1a1440"/><circle cx="92" cy="78" r="5.5" fill="#1a1440"/><circle cx="70" cy="76" r="1.8" fill="#fff"/><circle cx="94" cy="76" r="1.8" fill="#fff"/>' +
            '<path d="M75 88q5 4 10 0" fill="none" stroke="#1a1440" stroke-width="2.4" stroke-linecap="round"/></svg>';
    }
    const bark = (body, sig, ph) => '<div class="sl-bark">' + C.barkSVG('web:' + (S.h || ''), S.box ? S.box.ca : '', S.box ? S.box.cb : '') + '<div class="sl-hand' + (ph ? ' ph' : '') + '" style="font-size:' + C.handSize(String(body).length) + 'px">' + esc(body) + (sig ? '<span class="sl-sig">' + esc(sig) + '</span>' : '') + '</div></div>';
    const join = () => '<section class="ld-card ld-card--rim ml-join"><h3>' + esc(t('joinH')) + '</h3><p>' + esc(t('joinP')) + '</p><a class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" href="../?from=mail">' + esc(t('join')) + '</a>' +
        (token() ? '' : '<p></p><a class="ld-btn ld-btn--quiet ld-btn--block" href="../">' + esc(t('have')) + '</a>') + '</section>';
    function paint() {
        D.getElementById('mlTitle').textContent = t('title');
        if (!S.h || (S.box && S.box.error === 'who')) { app.innerHTML = '<section class="ld-hero"><h2 class="ld-title">' + esc(t('who')) + '</h2><p class="ld-sub">' + esc(t('whoS')) + '</p></section>' + join(); return; }
        if (!S.box) { app.innerHTML = '<p class="ml-load" aria-live="polite">…</p>'; return; }
        if (S.box.error) { app.innerHTML = '<section class="ld-hero"><h2 class="ld-title">' + esc(S.box.error === 'slow' ? t('slow') : t('off')) + '</h2></section>' + join(); return; }
        const n = S.box.name || 'Misty', who = '<div class="ml-who">' + jelly(S.box.ca, S.box.cb) + '<h2>' + esc(n) + '</h2>' + (S.box.lv ? '<span class="ml-lv">' + esc(t('lv', { n: S.box.lv })) + '</span>' : '') + '</div>';
        if (!S.box.open) { app.innerHTML = who + '<p class="ld-sub" style="text-align:center">' + esc(t('closed', { n })) + '</p>' + join(); return; }
        if (S.done) {
            app.innerHTML = '<section class="ld-hero" style="text-align:center"><h2 class="ld-title">' + esc(t('sent')) + '</h2><p class="ld-sub">' + esc(t('sentAt', { n, t: C.eta(S.done.arrive_at, Date.now(), lang) })) + '</p></section>' + bark(S.body, S.name ? '– ' + S.name : '') +
                join() + '<p></p><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-ml="again">' + esc(t('again')) + '</button>';
            return;
        }
        const tk = token();
        app.innerHTML = who + '<p class="ld-sub" style="text-align:center">' + esc(t('sub', { n })) + '</p>' +
            '<div class="ml-prev">' + bark(S.body || t('ph', { n }), S.body && S.name ? '– ' + S.name : '', !S.body) + '</div>' +
            '<form id="mlForm" novalidate><label class="ld-label" for="mlTa">' + esc(t('to', { n })) + '</label><textarea id="mlTa" class="ml-ta" maxlength="' + C.MAX + '" rows="5">' + esc(S.body) + '</textarea>' +
            '<span class="ml-count" id="mlCount">' + esc(t('count', { n: S.body.length, m: C.MAX })) + '</span>' +
            '<label class="ld-label" for="mlName">' + esc(t('name')) + '</label><input id="mlName" class="ml-in" maxlength="' + C.NAME_MAX + '" autocomplete="nickname" value="' + esc(S.name) + '">' +
            '<p class="ml-as">' + esc(tk ? t('as') : t('nameAnon')) + '</p>' +
            '<input class="ml-hp" id="mlHp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
            '<p class="ml-msg' + (S.err ? ' is-err' : '') + '" id="mlMsg" role="status" aria-live="polite">' + esc(S.msg) + '</p>' +
            '<button type="submit" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg"' + (S.busy ? ' disabled' : '') + '>' + esc(S.busy ? t('sending') : t('send')) + '</button></form>' +
            '<p class="ml-rules">' + esc(t('rules')) + '</p>' + join();
    }
    function say(m, err) { S.msg = m || ''; S.err = !!err; const el = D.getElementById('mlMsg'); if (el) { el.textContent = S.msg; el.classList.toggle('is-err', S.err); } }
    app.addEventListener('input', ev => {
        const n = S.box ? S.box.name || 'Misty' : '';
        if (ev.target.id === 'mlTa') { S.body = ev.target.value.slice(0, C.MAX); const c = D.getElementById('mlCount'); if (c) c.textContent = t('count', { n: S.body.length, m: C.MAX }); }
        else if (ev.target.id === 'mlName') S.name = C.cleanName(ev.target.value);
        else return;
        const pv = app.querySelector('.ml-prev'); if (pv) pv.innerHTML = bark(S.body || t('ph', { n }), S.body && S.name ? '– ' + S.name : '', !S.body);
        if (S.msg) say('');
    });
    app.addEventListener('submit', async ev => {
        ev.preventDefault(); if (S.busy) return;
        const w = C.why(S.body) || (S.name && ['link', 'number', 'words'].indexOf(C.why(S.name)) >= 0 ? 'name' : ''); if (w) return say(C.errText(w, lang), true);
        S.busy = true; paint();
        let j; try { j = await call({ action: 'send', handle: S.h, body: S.body, name: S.name, hp: (D.getElementById('mlHp') || {}).value || '', ms: Date.now() - S.opened }); } catch (e) { j = { error: 'fail' }; }
        S.busy = false;
        if (j && j.ok) { S.done = j; S.msg = ''; paint(); try { window.scrollTo(0, 0); D.querySelector('.ld-main').scrollTop = 0; } catch (e) { } return; }
        paint(); say(C.errText(j && j.error, lang), true);
    });
    app.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-ml]'); if (!b) return; if (b.getAttribute('data-ml') === 'again') { S.done = null; S.body = ''; S.opened = Date.now(); paint(); } });
    async function boot() {
        paint(); if (!S.h) return;
        try { S.box = await call({ action: 'box', handle: S.h }); } catch (e) { S.box = { error: 'off' }; }
        if (S.box && S.box.ok) { D.title = t('to', { n: S.box.name || 'Misty' }) + ' · LOWiSPIKE'; }
        paint();
    }
    window.addEventListener('hashchange', () => { S.h = C.handleIn(location.hash, location.search); S.box = null; S.done = null; boot(); });
    try { D.fonts && D.fonts.load('600 28px LowiHand'); } catch (e) { }
    boot();
})();
