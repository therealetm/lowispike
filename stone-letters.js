/* LOWiSPIKE letters (9 Dec 2026, Emmanuel: "you can send them a letter ... instead of it being instant, the letter actually has to take
   time to arrive ... a handwritten letter on stone ... an interface like Ask FM, but for the companion, which anyone can put into their link, into
   the bio"). DECISIONS.md "letters on stone" and, since 15 Dec 2026, "letters carved into his trees" (the stones are gone: "the trees are
   like paper for that world"). Files and the server keep the stone names (stone-letters*, stone_letters); nobody sees them.

   - Write: a member's Community card has "Letter". A full page: your words become handwriting carved into bark (the Caveat font,
     bundled in fonts/), your companion carries it. How long it takes comes from YOUR companion's level, worked out by the server (1 hour
     for the strongest, then 8 hours, a day, 3 days, a week). Faster: 5 of this week's sunbeams (one speed faster) or 3 credits (1 hour);
     credits are the ones the Studio sells (credits-buy), nothing new is sold here.
   - Arrive: a letter that has arrived is carved into a tree in her home (the right leg of the arch, under his alien script), glowing in
     her colour, and writes itself the first time you see it. A tap on it opens it: Keep it on a tree (then a tap on the ring of light on
     a tree's bark carves it there, and it stays), Not now (hidden), Block the writer, Report. Kept letters stay on their tree and open
     again with a tap. Without the 3D world (reduced motion, no WebGL, Calm) the same letters are on the Letters page.
   - The Letters page (a full page, Back top left): your letter link (lowispike.com/mail/#<handle>, for your bio: anyone can write there,
     with or without an account, mail/), whether strangers may write, new letters, the letters on your trees, your letters on the way.
     It opens from the carved script on the tree, from #letters, from her page and from Community cards.
   Everything is checked again on the server (supabase/tx/stone_letters_20261209.sql). Nothing here pays XP. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement, C = W.LowiStoneCore;
    if (W.LowiStoneLetters || !C) return;
    const SBURL = 'https://vnfwmifmsfecascwaody.supabase.co', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';   /* the app's public client key, never a secret */
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const TX = {
        en: { title: 'Letters', hero: 'Letters carved in trees', heroS: 'People write to {c}. Each letter is carved into a tree in your world and stays there.', link: 'Your letter link', linkS: 'Put it in your bio. Anyone can write to {c} there, even without an account.', copy: 'Copy link', copied: 'Link copied.', share: 'Share', open: 'Anyone with the link can write', openS: 'You decide which letters stay on your trees.',
            fresh: 'New letters', freshS: 'Tap one to read it.', cave: 'On your trees', way: 'On the way', none: 'No letters yet. Share your link, or write to someone from their Community card.', noneWay: 'You have no letters on the way.', to: 'To {n}', from: 'From {n}', anon: 'From someone without a name', viaWeb: 'from your letter link', arrives: 'Arrives {t}', faster: 'Faster', fasterSun: 'One speed faster · 5 sunbeams', fasterCr: 'In 1 hour · 3 credits', credits: 'You have {n} credits.', buy: 'Buy credits', packs: 'Credits for faster letters and AI pictures', pack: '{c} credits · {p}', payOff: 'Buying is not open yet.',
            signin: 'Sign in to send and get letters.', off: 'Letters open soon. Try again later.', mailStone: 'The carved script on the tree: open your letters',
            keep: 'Keep it on a tree', keepS: 'Then pick the tree it is carved into.', move: 'Move it', notNow: 'Not now', hide: 'Take it off my tree', block: 'Block {n}', blockAnon: 'Block this writer', report: 'Report', reported: 'Thank you. The letter is gone and the writer is blocked.', blocked: 'Blocked. Their letters are gone.', hidden: 'Hidden.', kept: 'It is carved into your tree now.',
            place: 'Pick a tree: tap a ring of light on its bark. Swipe to look around.', placeSky: 'Tap one of the rings of light on a tree.', done: 'Done', cancel: 'Cancel', back: 'Back',
            write: 'A letter to {n}', writeS: 'Your words are carved by hand. {c} carries them to {n}: they arrive in {s}.', ph: 'Write to {n}…', send: 'Send the letter', sending: 'Sending…', sent: 'Your letter is on its way to {n}.', sentAt: 'It arrives {t}.', count: '{n} of {m}', btn: 'Letter', btnA: 'Write a letter to {n}', newStone: 'A letter arrived. It is carved into your tree.', stoneA: 'Letter from {n}, carved into a tree. Tap to read.', treeA: 'Tree {n}: carve the letter here', me: 'you' },
        de: { title: 'Briefe', hero: 'In Bäume geschnitzte Briefe', heroS: 'Menschen schreiben {c}. Jeder Brief wird in einen Baum deiner Welt geschnitzt und bleibt dort.', link: 'Dein Brief-Link', linkS: 'Pack ihn in deine Bio. Dort kann jede Person {c} schreiben, auch ohne Konto.', copy: 'Link kopieren', copied: 'Link kopiert.', share: 'Teilen', open: 'Alle mit dem Link dürfen schreiben', openS: 'Du entscheidest, welche Briefe auf deinen Bäumen bleiben.',
            fresh: 'Neue Briefe', freshS: 'Tippe einen an, um ihn zu lesen.', cave: 'Auf deinen Bäumen', way: 'Unterwegs', none: 'Noch keine Briefe. Teile deinen Link oder schreib jemandem über seine Community-Karte.', noneWay: 'Du hast keine Briefe unterwegs.', to: 'An {n}', from: 'Von {n}', anon: 'Von jemandem ohne Namen', viaWeb: 'über deinen Brief-Link', arrives: 'Kommt {t} an', faster: 'Schneller', fasterSun: 'Eine Stufe schneller · 5 Sonnenstrahlen', fasterCr: 'In 1 Stunde · 3 Credits', credits: 'Du hast {n} Credits.', buy: 'Credits kaufen', packs: 'Credits für schnellere Briefe und KI-Bilder', pack: '{c} Credits · {p}', payOff: 'Kaufen ist noch nicht offen.',
            signin: 'Melde dich an, um Briefe zu senden und zu bekommen.', off: 'Briefe öffnen bald. Versuch es später.', mailStone: 'Die geschnitzte Schrift am Baum: deine Briefe öffnen',
            keep: 'Auf einem Baum behalten', keepS: 'Dann such dir den Baum aus, in den er geschnitzt wird.', move: 'Umlegen', notNow: 'Jetzt nicht', hide: 'Von meinem Baum nehmen', block: '{n} blockieren', blockAnon: 'Diese Person blockieren', report: 'Melden', reported: 'Danke. Der Brief ist weg und die Person ist blockiert.', blocked: 'Blockiert. Ihre Briefe sind weg.', hidden: 'Versteckt.', kept: 'Er ist jetzt in deinen Baum geschnitzt.',
            place: 'Such dir einen Baum aus: tippe auf einen Lichtring an seiner Rinde. Wisch, um dich umzusehen.', placeSky: 'Tippe auf einen der Lichtringe an einem Baum.', done: 'Fertig', cancel: 'Abbrechen', back: 'Zurück',
            write: 'Ein Brief an {n}', writeS: 'Deine Worte werden von Hand geschnitzt. {c} bringt sie zu {n}: sie kommen in {s} an.', ph: 'Schreib {n}…', send: 'Brief senden', sending: 'Wird gesendet…', sent: 'Dein Brief ist unterwegs zu {n}.', sentAt: 'Er kommt {t} an.', count: '{n} von {m}', btn: 'Brief', btnA: '{n} einen Brief schreiben', newStone: 'Ein Brief ist angekommen. Er ist in deinen Baum geschnitzt.', stoneA: 'Brief von {n}, in einen Baum geschnitzt. Tippen zum Lesen.', treeA: 'Baum {n}: den Brief hier einschnitzen', me: 'dir' },
        es: { title: 'Cartas', hero: 'Cartas talladas en árboles', heroS: 'La gente le escribe a {c}. Cada carta se talla en un árbol de tu mundo y se queda allí.', link: 'Tu enlace de cartas', linkS: 'Ponlo en tu bio. Allí cualquiera puede escribirle a {c}, incluso sin cuenta.', copy: 'Copiar enlace', copied: 'Enlace copiado.', share: 'Compartir', open: 'Cualquiera con el enlace puede escribir', openS: 'Tú decides qué cartas se quedan en tus árboles.',
            fresh: 'Cartas nuevas', freshS: 'Toca una para leerla.', cave: 'En tus árboles', way: 'En camino', none: 'Aún no hay cartas. Comparte tu enlace o escríbele a alguien desde su tarjeta de la comunidad.', noneWay: 'No tienes cartas en camino.', to: 'Para {n}', from: 'De {n}', anon: 'De alguien sin nombre', viaWeb: 'por tu enlace de cartas', arrives: 'Llega {t}', faster: 'Más rápido', fasterSun: 'Un nivel más rápido · 5 rayos de sol', fasterCr: 'En 1 hora · 3 créditos', credits: 'Tienes {n} créditos.', buy: 'Comprar créditos', packs: 'Créditos para cartas más rápidas e imágenes con IA', pack: '{c} créditos · {p}', payOff: 'La compra aún no está abierta.',
            signin: 'Inicia sesión para enviar y recibir cartas.', off: 'Las cartas abren pronto. Inténtalo más tarde.', mailStone: 'La escritura tallada en el árbol: abrir tus cartas',
            keep: 'Guardarla en un árbol', keepS: 'Luego elige el árbol en el que se talla.', move: 'Moverla', notNow: 'Ahora no', hide: 'Quitarla de mi árbol', block: 'Bloquear a {n}', blockAnon: 'Bloquear a esta persona', report: 'Denunciar', reported: 'Gracias. La carta ya no está y la persona está bloqueada.', blocked: 'Bloqueado. Sus cartas ya no están.', hidden: 'Oculta.', kept: 'Ya está tallada en tu árbol.',
            place: 'Elige un árbol: toca un anillo de luz en su corteza. Desliza para mirar alrededor.', placeSky: 'Toca uno de los anillos de luz en un árbol.', done: 'Listo', cancel: 'Cancelar', back: 'Atrás',
            write: 'Una carta para {n}', writeS: 'Tus palabras se tallan a mano. {c} las lleva a {n}: llegan en {s}.', ph: 'Escríbele a {n}…', send: 'Enviar la carta', sending: 'Enviando…', sent: 'Tu carta va de camino a {n}.', sentAt: 'Llega {t}.', count: '{n} de {m}', btn: 'Carta', btnA: 'Escribirle una carta a {n}', newStone: 'Llegó una carta. Está tallada en tu árbol.', stoneA: 'Carta de {n}, tallada en un árbol. Toca para leer.', treeA: 'Árbol {n}: tallar la carta aquí', me: 'ti' }
    };
    const t = (k, o) => C.fill(TX[lang()][k] != null ? TX[lang()][k] : TX.en[k], o);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const X = () => W.LOWI_CLOUD_X || null;
    const me = () => { try { const st = X() && X().state && X().state(); return (st && st.live && st.uid) || ''; } catch (e) { return ''; } };
    const client = async () => { const x = X(); if (!x || !x.client) throw new Error('signin'); const sb = await x.client(); if (!sb) throw new Error('signin'); return sb; };
    const toast = m => { try { if (W.LowiR2 && W.LowiR2.toast) W.LowiR2.toast(m); } catch (e) { } };
    const myName = () => { try { const u = W.LowiHost && W.LowiHost.user && W.LowiHost.user(); return C.cleanName((u && u.name) || ''); } catch (e) { return ''; } };
    function comp() {
        let c = null; try { c = W.LowiBirthCompanion && W.LowiBirthCompanion.get ? W.LowiBirthCompanion.get() : null; } catch (e) { }
        const name = String((c && c.name) || (W.LowiDefaultName ? W.LowiDefaultName() : '') || 'Misty').trim().slice(0, 24);
        let pa = null; try { pa = W.LowiCellJelly && W.LowiCellJelly.palette ? W.LowiCellJelly.palette(c && c.sign || '') : null; } catch (e) { }
        const hex = v => Array.isArray(v) ? '#' + v.map(n => ('0' + Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16)).slice(-2)).join('') : '';
        return { name, a: (pa && hex(pa.a)) || '#b89cff', b: (pa && hex(pa.b)) || '#7fe9db' };
    }
    const S = { inbox: [], sent: [], box: null, credits: null, off: false, busy: false, stack: [], page: null, msg: '', place: '', loadedFor: '', seen: {}, sp: {}, boxes: [], now: 0, mail: null, world: false, env: null };
    try { S.seen = JSON.parse(LS.get('lowi.stones.seen') || '{}') || {}; } catch (e) { S.seen = {}; }

    /* ---------- the server ---------- */
    const missing = err => /42P01|42883|PGRST20|does not exist|schema cache/i.test(String((err && (err.code + ' ' + err.message)) || ''));
    async function load() {
        const u = me(); if (!u) { S.inbox = []; S.sent = []; S.loadedFor = ''; return; }
        try {
            const sb = await client();
            const r = await sb.from('stone_letters').select('id,from_uid,from_name,to_name,body,via,tier,sent_at,arrive_at,state,x,z,read_at').eq('to_uid', u).neq('state', 'hidden').order('arrive_at', { ascending: true }).limit(80);
            if (r.error) { if (missing(r.error)) S.off = true; return; }
            S.off = false; S.inbox = r.data || []; S.loadedFor = u;
            const s = await sb.rpc('stone_letters_sent'); if (!s.error) S.sent = (s.data || []).filter(x => Date.parse(x.arrive_at) > Date.now());
            for (const l of S.inbox) if (l.state === 'new' && !S.seen[l.id]) { S.seen[l.id] = 1; LS.set('lowi.stones.seen', JSON.stringify(S.seen)); if (!S.world) toast(t('newStone')); }
            if (S.page && S.page.kind === 'list') paint();   /* never under someone's typing or reading */
        } catch (e) { }
    }
    async function rpc(fn, args) {
        const sb = await client(); const r = await sb.rpc(fn, args || {});
        if (r.error) { if (missing(r.error)) { S.off = true; return { error: 'off' }; } return { error: 'fail' }; }
        return r.data;
    }
    async function ensureBox() {
        if (S.box || !me() || S.off) return S.box;
        const c = comp(); const j = await rpc('stone_letter_box', { p_name: c.name, p_ca: c.a, p_cb: c.b }).catch(() => null);
        if (j && j.ok) S.box = j; return S.box;
    }
    async function credits() { try { const sb = await client(); const r = await sb.rpc('ai_credits_mine'); S.credits = r.error ? null : +r.data || 0; } catch (e) { S.credits = null; } }
    async function send(uid, toName, body) {
        const w = C.why(body); if (w) return { error: w };
        if (!me()) return { error: 'signin' };
        const j = await rpc('stone_letter_send', { p_to: uid, p_body: body, p_name: myName(), p_to_name: String(toName || '').slice(0, 40) }).catch(() => ({ error: 'fail' }));
        if (j && j.ok) { S.sent.unshift({ id: j.id, to_name: toName, body, tier: j.tier, sent_at: new Date().toISOString(), arrive_at: j.arrive_at }); }
        return j || { error: 'fail' };
    }
    async function boost(id, how) {
        if (how === 'sun') { const g = W.LowiJellyGarden, bal = g && g.state ? g.state().balance : null; if (bal != null && bal < C.SUN_STEP) return { error: 'sun' }; }
        const j = await rpc('stone_letter_boost', { p_id: id, p_with: how }).catch(() => ({ error: 'fail' }));
        if (j && j.ok) {
            const l = S.sent.find(x => x.id === id); if (l) { l.tier = j.tier; l.arrive_at = j.arrive_at; }
            if (how === 'sun') { try { W.LowiJellyGarden && W.LowiJellyGarden.spend && W.LowiJellyGarden.spend(C.SUN_STEP); } catch (e) { } } else credits();
        }
        return j || { error: 'fail' };
    }
    async function buy(pack, btn) {
        if (btn) btn.disabled = true;
        try {
            const sb = await client(), r = await sb.auth.getSession(), s = r && r.data && r.data.session; if (!s) throw new Error('signin');
            const res = await fetch(SBURL + '/functions/v1/credits-buy', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: PUBKEY }, body: JSON.stringify({ pack }) });
            const j = await res.json(); if (j && j.url) { location.href = j.url; return; }
            say(j && j.error === 'not_configured' ? t('payOff') : C.errText('fail', lang()));
        } catch (e) { say(C.errText(String(e && e.message) === 'signin' ? 'signin' : 'fail', lang())); }
        if (btn) btn.disabled = false;
    }
    const letter = id => S.inbox.find(l => l.id === id);
    const fromName = l => l.from_name ? t('from', { n: l.from_name }) : t('anon');

    /* ---------- a letter in words (the pages) ---------- */
    function css() {
        if (D.getElementById('slCss')) return; const st = D.createElement('style'); st.id = 'slCss';
        st.textContent =
            '@font-face{font-family:"LowiHand";src:url("fonts/caveat-600.woff2") format("woff2");font-weight:400 700;font-display:swap}' +
            '.sl-bark{position:relative;width:100%;margin:var(--ld-s2,8px) auto var(--ld-s4,16px);aspect-ratio:1.18/1;max-width:440px;display:flex;align-items:center;justify-content:center}' +
            '.sl-bark svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
            /* 28 Dec 2026: the letter pages in the app's own teal (they were the last blue pages behind a profile's three dots) */
            '#slPage{--ld-accent:#5eead4;--ld-accent-2:#2dd4bf;--ld-accent-rgb:94,234,212;--ld-on-accent:#04222a}#slPage .sl-ta{border-color:rgba(111,226,210,.3);border-radius:20px}#slPage .sl-ta:focus{outline:2px solid #5eead4;outline-offset:0}' +
            '.sl-hand{position:relative;z-index:1;width:76%;max-height:76%;overflow:hidden;font-family:"LowiHand","Caveat","Segoe Print","Bradley Hand",cursive;font-weight:600;line-height:1.12;color:rgba(216,245,255,.95);text-align:center;white-space:pre-wrap;overflow-wrap:anywhere;' +
            'text-shadow:0 0 8px rgba(120,220,255,.55),0 1px 0 rgba(0,0,0,.7);transform:rotate(-2deg)}' +
            '.sl-hand.ph{color:rgba(240,244,255,.4)}.sl-sig{display:block;margin-top:.35em;padding-right:.4em;font-size:.8em;text-align:right;opacity:.85}' +
            '.sl-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 12px;border-radius:var(--ld-r-lg,18px);background:var(--ld-glass-flat,rgba(255,255,255,.06));border:1px solid var(--ld-rim,rgba(255,255,255,.14));color:var(--ld-ink,#fff);font:inherit;cursor:pointer;margin-bottom:8px;min-height:64px}' +
            '.sl-row:active{background:var(--ld-glass-press,rgba(255,255,255,.12))}.sl-row svg.sl-mini{flex:none;width:58px;height:46px}.sl-row .sl-tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}' +
            '.sl-row .sl-tx b{font-size:15px}.sl-row .sl-tx small{color:var(--ld-ink-2,#c9d0e6);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sl-row.is-new{border-color:rgba(143,231,255,.6);box-shadow:0 0 16px rgba(143,231,255,.25)}' +
            '.sl-link{display:block;margin:8px 0 10px;padding:12px 14px;border-radius:14px;background:rgba(0,0,0,.25);border:1px solid var(--ld-rim,rgba(255,255,255,.14));font:600 15px/1.3 ui-monospace,Menlo,monospace;color:#bfefff;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}' +
            '.sl-two{display:flex;gap:8px}.sl-two>*{flex:1 1 0}.sl-msg{min-height:22px;margin:10px 4px;color:var(--ld-accent,#8fe7ff);font-weight:600;text-align:center}' +
            '.sl-way{padding:12px;border-radius:var(--ld-r-lg,18px);background:var(--ld-glass-flat,rgba(255,255,255,.06));border:1px solid var(--ld-rim,rgba(255,255,255,.14));margin-bottom:10px}.sl-way p{margin:0 0 8px}.sl-way .sl-two button{font-size:13px;min-height:48px;padding:0 8px}' +
            '.sl-ta{width:100%;min-height:132px;resize:vertical;font:17px/1.4 var(--ld-font,system-ui);color:var(--ld-ink,#fff);background:rgba(0,0,0,.22);border:1px solid var(--ld-rim,rgba(255,255,255,.18));border-radius:16px;padding:12px 14px}' +
            '.sl-count{display:block;text-align:right;color:var(--ld-ink-2,#c9d0e6);font-size:12px;margin:4px 4px 10px}.sl-sw{display:flex;align-items:center;gap:12px;width:100%;padding:12px;border-radius:16px;background:var(--ld-glass-flat,rgba(255,255,255,.06));border:1px solid var(--ld-rim,rgba(255,255,255,.14));color:inherit;font:inherit;text-align:left;cursor:pointer;min-height:56px}' +
            '.sl-sw i{flex:none;width:50px;height:30px;border-radius:15px;background:rgba(255,255,255,.2);position:relative;transition:background .2s}.sl-sw i::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .2s}' +
            '.sl-sw[aria-checked="true"] i{background:#4cd9a0}.sl-sw[aria-checked="true"] i::after{transform:translateX(20px)}.sl-sw span{flex:1 1 auto;display:flex;flex-direction:column}.sl-sw small{color:var(--ld-ink-2,#c9d0e6);font-size:13px}' +
            '.sl-acts{display:flex;flex-direction:column;gap:8px}.sl-quiet{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px}.sl-quiet button{background:none;border:0;color:var(--ld-ink-2,#c9d0e6);font:inherit;font-size:14px;text-decoration:underline;min-height:44px;padding:0 10px;cursor:pointer}' +
            '#slBar{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:60;width:min(430px,calc(100vw - 20px));box-sizing:border-box;padding:12px;border-radius:24px;color:#f2f5ff;font:600 15px/1.3 -apple-system,system-ui,sans-serif;background:rgba(20,32,70,.55);-webkit-backdrop-filter:blur(22px) saturate(1.5);backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.26);box-shadow:0 10px 34px rgba(0,6,30,.45)}' +
            '.sl-tree{position:fixed;transform:translate(-50%,-50%);border:0;padding:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}.sl-tree i{position:absolute;inset:0;border-radius:50%;border:3px solid rgba(160,240,255,.95);box-shadow:0 0 22px rgba(140,230,255,.85),inset 0 0 14px rgba(140,230,255,.6);animation:slTree 1.8s ease-in-out infinite}@keyframes slTree{50%{transform:scale(1.15);opacity:.65}}@media (prefers-reduced-motion: reduce){.sl-tree i{animation:none}}' +
            '#slBar[hidden]{display:none}#slBar p{margin:0 4px 10px;text-align:center}#slBar button{width:100%;font:inherit;color:#06122e;border:0;border-radius:16px;min-height:48px;background:linear-gradient(135deg,#8fe7ff,#5aa1fb);font-weight:700;cursor:pointer}' +
            '@media (prefers-reduced-motion: reduce){.sl-sw i,.sl-sw i::after{transition:none}}';
        D.head.appendChild(st);
    }
    /* 15 Dec 2026: a piece of his trees' bark, its rim in her colours (the same edge everywhere for the same letter): a letter is carved
       into a tree now, so the page shows it on bark, not on a stone */
    const barkSVG = (id, cls) => { const c = comp(); return C.barkSVG(id, c.a, c.b, cls); };
    const handSize = C.handSize;
    function barkHTML(id, body, sig, ph) {
        const n = String(body || '').length;
        return '<div class="sl-bark">' + barkSVG(id) + '<div class="sl-hand' + (ph ? ' ph' : '') + '" style="font-size:' + handSize(n) + 'px">' + esc(body) + (sig ? '<span class="sl-sig">' + esc(sig) + '</span>' : '') + '</div></div>';
    }

    /* ---------- pages: one stack, Back walks back one page ---------- */
    function ensureDesign(cb) {
        if (!D.querySelector('link[href*="lowi-design.css"]')) { const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css'; D.head.appendChild(l); }
        if (W.LowiDesign) return cb();
        let j = D.querySelector('script[src*="lowi-design.js"]'); if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js'; D.head.appendChild(j); }
        j.addEventListener('load', () => cb());
    }
    function show(kind, arg) {
        ensureDesign(() => {
            css();
            if (S.page) { S.stack.push({ kind: S.page.kind, arg: S.page.arg, y: S.page.sh.main.scrollTop }); S.page.sh.root.remove(); }
            const title = kind === 'write' ? t('btn') : t('title');
            const sh = W.LowiDesign.shell({ door: 'world', title, back: backOne, backLabel: t('back'), id: 'slPage' });
            sh.root.setAttribute('role', 'dialog'); sh.root.setAttribute('aria-modal', 'true'); sh.root.setAttribute('aria-label', title); sh.root.setAttribute('data-noi18n', '');
            S.page = { kind, arg, sh }; S.msg = ''; sh.col.addEventListener('click', click); sh.col.addEventListener('input', input);
            D.body.appendChild(sh.root); paint();
            try { sh.head.querySelector('.ld-back').focus({ preventScroll: true }); } catch (e) { }
        });
    }
    function backOne() {
        const pg = S.page; if (!pg) return; pg.sh.root.remove(); S.page = null;
        const prev = S.stack.pop(); if (prev) { show(prev.kind, prev.arg); setTimeout(() => { if (S.page) S.page.sh.main.scrollTop = prev.y; }, 0); }
    }
    function closeAll() { S.stack = []; if (S.page) { S.page.sh.root.remove(); S.page = null; } }
    function say(m) { S.msg = m || ''; const el = S.page && S.page.sh.col.querySelector('.sl-msg'); if (el) el.textContent = S.msg; }
    function paint() {
        const pg = S.page; if (!pg) return; const y = pg.sh.main.scrollTop;
        pg.sh.col.innerHTML = pg.kind === 'read' ? readHTML(pg.arg) : pg.kind === 'write' ? writeHTML(pg.arg) : pg.kind === 'buy' ? buyHTML() : listHTML();
        pg.sh.main.scrollTop = y;
    }
    const row = (l, isNew) => '<button type="button" class="sl-row' + (isNew ? ' is-new' : '') + '" data-sl="read" data-id="' + esc(l.id) + '"><svg class="sl-mini" viewBox="-8 -8 252 216" aria-hidden="true">' + barkSVG(l.id).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg><span class="sl-tx"><b>' + esc(fromName(l)) + '</b><small>' + esc(String(l.body).split('\n')[0]) + '</small></span></button>';
    function listHTML() {
        const c = comp(), now = Date.now();
        if (!me()) return '<section class="ld-hero"><h2 class="ld-title">' + esc(t('hero')) + '</h2><p class="ld-sub">' + esc(t('heroS', { c: c.name })) + '</p></section><p class="ld-empty"><b>' + esc(t('signin')) + '</b></p>';
        if (S.off) return '<section class="ld-hero"><h2 class="ld-title">' + esc(t('hero')) + '</h2></section><p class="ld-empty"><b>' + esc(t('off')) + '</b></p>';
        const fresh = S.inbox.filter(l => l.state === 'new'), kept = S.inbox.filter(l => l.state === 'kept'), way = S.sent.filter(l => Date.parse(l.arrive_at) > now);
        const b = S.box, url = b ? C.link(b.handle) : '';
        return '<section class="ld-hero"><h2 class="ld-title">' + esc(t('hero')) + '</h2><p class="ld-sub">' + esc(t('heroS', { c: c.name })) + '</p></section>' +
            '<p class="sl-msg" role="status" aria-live="polite">' + esc(S.msg) + '</p>' +
            (fresh.length ? '<p class="ld-label">' + esc(t('fresh')) + '</p><p class="ld-sub">' + esc(t('freshS')) + '</p>' + fresh.map(l => row(l, true)).join('') : '') +
            '<section class="ld-card ld-card--rim"><p class="ld-label">' + esc(t('link')) + '</p><p class="ld-sub">' + esc(t('linkS', { c: c.name })) + '</p>' +
            (url ? '<span class="sl-link">' + esc(url) + '</span><div class="sl-two"><button type="button" class="ld-btn ld-btn--primary" data-sl="copy">' + esc(t('copy')) + '</button>' + (navigator.share ? '<button type="button" class="ld-btn ld-btn--glass" data-sl="share">' + esc(t('share')) + '</button>' : '') + '</div>' +
                '<p></p><button type="button" class="sl-sw" role="switch" data-sl="open" aria-checked="' + !!b.open + '"><span><b>' + esc(t('open')) + '</b><small>' + esc(t('openS')) + '</small></span><i aria-hidden="true"></i></button>' : '<p class="ld-sub">…</p>') + '</section>' +
            '<p class="ld-label">' + esc(t('cave')) + '</p>' + (kept.length ? kept.map(l => row(l, false)).join('') : '<p class="ld-sub">' + esc(t('none')) + '</p>') +
            '<p class="ld-label">' + esc(t('way')) + '</p>' + (way.length ? way.map(wayHTML).join('') : '<p class="ld-sub">' + esc(t('noneWay')) + '</p>') +
            (S.credits != null ? '<p class="ld-note">' + esc(t('credits', { n: S.credits })) + ' <button type="button" class="ld-btn ld-btn--quiet" data-sl="buy">' + esc(t('buy')) + '</button></p>' : '');
    }
    const fasterHTML = l => l && l.tier > 0 ? '<p class="ld-label">' + esc(t('faster')) + '</p><div class="sl-two"><button type="button" class="ld-btn ld-btn--glass" data-sl="sun" data-id="' + esc(l.id) + '">' + esc(t('fasterSun')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-sl="credit" data-id="' + esc(l.id) + '">' + esc(t('fasterCr')) + '</button></div><p></p>' : '';
    function wayHTML(l) {
        return '<div class="sl-way"><p><b>' + esc(t('to', { n: l.to_name || '…' })) + '</b> · ' + esc(t('arrives', { t: C.eta(l.arrive_at, Date.now(), lang()) })) + '</p>' +
            (l.tier > 0 ? '<div class="sl-two"><button type="button" class="ld-btn ld-btn--glass" data-sl="sun" data-id="' + esc(l.id) + '">' + esc(t('fasterSun')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-sl="credit" data-id="' + esc(l.id) + '">' + esc(t('fasterCr')) + '</button></div>' : '') + '</div>';
    }
    function readHTML(id) {
        const l = letter(id); if (!l) return '<p class="ld-empty"><b>' + esc(C.errText('who', lang())) + '</b></p>';
        const who = l.from_name || '', when = new Date(l.arrive_at).toLocaleDateString(lang(), { day: 'numeric', month: 'long' });
        return barkHTML(l.id, l.body, who ? '– ' + who : '') +
            '<p class="ld-sub" style="text-align:center">' + esc(fromName(l)) + (l.via === 'web' ? ' · ' + esc(t('viaWeb')) : '') + ' · ' + esc(when) + '</p>' +
            '<p class="sl-msg" role="status" aria-live="polite">' + esc(S.msg) + '</p><div class="sl-acts">' +
            (l.state === 'new' ? '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-sl="keep" data-id="' + esc(l.id) + '">' + esc(t('keep')) + '</button><p class="ld-sub" style="text-align:center;margin:0">' + esc(S.world ? t('keepS') : '') + '</p><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-sl="hide" data-id="' + esc(l.id) + '">' + esc(t('notNow')) + '</button>'
                : (S.world ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-sl="keep" data-id="' + esc(l.id) + '">' + esc(t('move')) + '</button>' : '') + '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-sl="hide" data-id="' + esc(l.id) + '">' + esc(t('hide')) + '</button>') +
            '</div><div class="sl-quiet"><button type="button" data-sl="block" data-id="' + esc(l.id) + '">' + esc(who ? t('block', { n: who }) : t('blockAnon')) + '</button><button type="button" data-sl="report" data-id="' + esc(l.id) + '">' + esc(t('report')) + '</button></div>';
    }
    function myTier() {
        let xp = 0; try { const c = W.LowiHerbTamagotchi && W.LowiHerbTamagotchi.current && W.LowiHerbTamagotchi.current(); xp = c && c.m ? +c.m.xp || 0 : 0; } catch (e) { }
        return C.tierOfLevel(C.levelOfXp(xp));
    }
    function writeHTML(a) {
        const c = comp(), n = a.name || '…';
        if (a.done) return barkHTML(a.done.id || 'x', a.body, myName() ? '– ' + myName() : '') + '<section class="ld-hero"><h2 class="ld-title">' + esc(t('sent', { n })) + '</h2><p class="ld-sub">' + esc(t('sentAt', { t: C.eta(a.done.arrive_at, Date.now(), lang()) })) + '</p></section>' +
            '<p class="sl-msg" role="status" aria-live="polite">' + esc(S.msg) + '</p>' + fasterHTML(S.sent.find(x => x.id === a.done.id)) +
            '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-sl="close">' + esc(t('done')) + '</button>';
        const body = a.body || '';
        return '<section class="ld-hero"><h2 class="ld-title">' + esc(t('write', { n })) + '</h2><p class="ld-sub">' + esc(t('writeS', { c: c.name, n, s: C.speedText(myTier(), lang()) })) + '</p></section>' +
            '<div class="sl-prev">' + barkHTML('w:' + (a.uid || ''), body || t('ph', { n }), body && myName() ? '– ' + myName() : '', !body) + '</div>' +
            '<label class="ld-label" for="slTa">' + esc(t('ph', { n })) + '</label><textarea id="slTa" class="sl-ta" data-mic maxlength="' + C.MAX + '" rows="5">' + esc(body) + '</textarea><span class="sl-count">' + esc(t('count', { n: body.length, m: C.MAX })) + '</span>' +
            '<p class="sl-msg" role="status" aria-live="polite">' + esc(S.msg) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-sl="send"' + (S.busy ? ' disabled' : '') + '>' + esc(S.busy ? t('sending') : t('send')) + '</button>';
    }
    const PACKS = [['s', 50, '4,99 €'], ['m', 120, '9,99 €'], ['l', 260, '19,99 €']];
    function buyHTML() {
        return '<section class="ld-hero"><h2 class="ld-title">' + esc(t('buy')) + '</h2><p class="ld-sub">' + esc(t('packs')) + '</p></section>' + (S.credits != null ? '<p class="ld-sub">' + esc(t('credits', { n: S.credits })) + '</p>' : '') +
            '<div class="sl-acts">' + PACKS.map(p => '<button type="button" class="ld-btn ld-btn--glass ld-btn--block ld-btn--lg" data-sl="pack" data-k="' + p[0] + '">' + esc(t('pack', { c: p[1], p: p[2] })) + '</button>').join('') + '</div><p class="sl-msg" role="status" aria-live="polite">' + esc(S.msg) + '</p>';
    }
    function input(ev) {
        if (ev.target.id !== 'slTa' || !S.page || S.page.kind !== 'write') return;
        const a = S.page.arg, v = ev.target.value.slice(0, C.MAX); a.body = v;
        const pv = S.page.sh.col.querySelector('.sl-prev'), n = a.name || '…'; if (pv) pv.innerHTML = barkHTML('w:' + (a.uid || ''), v || t('ph', { n }), v && myName() ? '– ' + myName() : '', !v);
        const ct = S.page.sh.col.querySelector('.sl-count'); if (ct) ct.textContent = t('count', { n: v.length, m: C.MAX });
        if (S.msg) say('');
    }
    async function click(ev) {
        const b = ev.target && ev.target.closest ? ev.target.closest('[data-sl]') : null; if (!b || b.disabled) return;
        const k = b.getAttribute('data-sl'), id = b.getAttribute('data-id') || '', L = lang();
        if (k === 'read') return show('read', id);
        /* 9 Dec 2026 (Back audit): Done after sending is one step back (to the letters you wrote from), not out of Letters */
        if (k === 'close') return backOne();
        if (k === 'buy') return show('buy');
        if (k === 'pack') return buy(b.getAttribute('data-k'), b);
        if (k === 'copy') { const url = S.box ? C.link(S.box.handle) : ''; try { await navigator.clipboard.writeText(url); say(t('copied')); } catch (e) { try { const r = D.createRange(); r.selectNodeContents(S.page.sh.col.querySelector('.sl-link')); const s = W.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (y) { } } return; }
        if (k === 'share') { try { await navigator.share({ title: t('hero'), url: C.link(S.box.handle) }); } catch (e) { } return; }
        if (k === 'open') { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); const r = await rpc('stone_letter_box_open', { p_open: on }).catch(() => null); if (S.box && typeof r === 'boolean') S.box.open = r; return; }
        if (k === 'send') {
            const a = S.page.arg, w = C.why(a.body); if (w) return say(C.errText(w, L));
            S.busy = true; paint(); const j = await send(a.uid, a.name, a.body); S.busy = false;
            if (j && j.ok) { a.done = j; S.msg = ''; paint(); try { W.LowiJellyVoice && W.LowiJellyVoice.play('drop', {}); } catch (e) { } return; }
            paint(); return say(C.errText(j && j.error, L));
        }
        if (k === 'sun' || k === 'credit') {
            b.disabled = true; const j = await boost(id, k);
            if (j && j.ok) { S.msg = t('arrives', { t: C.eta(j.arrive_at, Date.now(), L) }); paint(); return; }
            b.disabled = false; if (j && j.error === 'credits') { S.msg = C.errText('credits', L); return show('buy'); }
            return say(C.errText(j && j.error, L));
        }
        if (k === 'keep') {
            if (S.world) { closeAll(); return placeMode(id); }
            const r = await rpc('stone_letter_keep', { p_id: id, p_x: null, p_z: null }).catch(() => null);
            if (r === true) { const l = letter(id); if (l) l.state = 'kept'; S.msg = t('kept'); backOne(); } else say(C.errText('fail', L)); return;
        }
        if (k === 'hide' || k === 'block' || k === 'report') {
            const r = k === 'hide' ? await rpc('stone_letter_hide', { p_id: id }).catch(() => null) : await rpc('stone_letter_block', { p_id: id, p_report: k === 'report' }).catch(() => null);
            if (r !== true) return say(C.errText('fail', L));
            const l = letter(id), drop = k === 'hide' ? [l] : S.inbox.filter(x => l && ((l.from_uid && x.from_uid === l.from_uid) || x.id === id));
            S.inbox = S.inbox.filter(x => drop.indexOf(x) < 0); backOne(); S.msg = k === 'report' ? t('reported') : k === 'block' ? t('blocked') : t('hidden'); paint(); return;
        }
    }
    async function open() {
        show('list'); if (!me()) return;
        await load(); await ensureBox(); credits().then(paint); paint();
    }
    function write(uid, name) { if (!uid) return; if (!me()) { toast(t('signin')); return; } show('write', { uid, name: String(name || '').trim().slice(0, 40), body: '' }); }

    /* ---------- in his home: the letters are carved into his trees (15 Dec 2026) ----------
       Emmanuel: "the letter stone ... It's not fixed to the world, so it's very irritating ... when you move the screen, it moves around.
       So I would say have it engraved on one of those trees ... So the trees are like paper for that world ... just remove the stone ...
       Because the trees is fixed and doesn't move". No stone stands over his home any more: the carvings are cut into the bark of his
       picture itself (the texture home-stream.js draws, the ride draws the same one), so they sit exactly as still as the trunk, from
       every eye, at Home and in the ride. Where: stone-carve.js PAGES; how: its carve(). On the right leg of the arch (in view at Home):
       his alien script (a tap opens Letters) and under it each new letter, glowing in her colour, writing itself the first time you see
       it. Keep it: you pick the tree it is carved into (a ring of light on each bark in view), and there it stays. A kept letter's tree is
       kept on the server as before (x, z: one of the tree spots, stone-carve.js pack). */
    const J = () => W.LowiJellyHome, G = () => W.LowiJellyGarden, HS = () => W.LowiHomeStream, K = () => W.LowiStoneCarve || null;
    const view = () => { try { const h = HS(), v = h && h.view && (!h.wants || h.wants()) ? h.view() : null; return v && isFinite(v.yaw) && v.tanY > 0 ? v : null; } catch (e) { return null; } };
    const DEG = Math.PI / 180, CARVE_S = 1.6, VEIN = [0.62, 0.9, 1];
    const EYE = () => { try { const h = HS(); return (h && h.PANO && +h.PANO.eye) || 1.6; } catch (e) { return 1.6; } };
    const still = () => { try { return W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    /* how far his picture is in a direction from the eye (metres): the same reading of the same depth pictures (home-stream.js pano(),
       frontAux / roundAux) as the ride's world makes its home from (stream-ride.js panoDepth), read once when they are whole */
    let DEP = null;
    function depth(lon, lat, dy) {
        if (!DEP) {
            const pa = HS() && HS().pano ? HS().pano() : null, fa = pa && pa.tex.frontAux && pa.tex.frontAux.image, ra = pa && pa.tex.roundAux && pa.tex.roundAux.image;
            if (!fa || !ra || !fa.naturalWidth || !ra.naturalWidth) return null;
            const read = (im, w, h) => { const c = D.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; c.width = c.height = 1; return { d, w, h }; };
            DEP = { FA: read(fa, 480, 354), RA: read(ra, 512, 256), B: pa.band, E: pa.eye };
        }
        const cl = (v, a, b) => v < a ? a : v > b ? b : v, B = DEP.B, TAU = Math.PI * 2;
        const at = (m, u, v, wrap) => {
            const X = Math.floor(u * m.w), Y = Math.floor((1 - v) * m.h); let b = 255;
            for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = wrap ? (X + i + m.w) % m.w : cl(X + i, 0, m.w - 1), yy = cl(Y + j, 0, m.h - 1); b = Math.min(b, m.d[(yy * m.w + xx) * 4 + 2]); }
            const o = (cl(Y, 0, m.h - 1) * m.w + (wrap ? (X + m.w) % m.w : cl(X, 0, m.w - 1))) * 4;
            return { b, wat: m.d[o] > 127 };
        };
        const inB = lon > B[0] + .02 && lon < B[1] - .02 && lat > B[2] + .02 && lat < B[3] - .02;
        const r = inB ? at(DEP.FA, (lon - B[0]) / (B[1] - B[0]), (lat - B[2]) / (B[3] - B[2]), false) : at(DEP.RA, lon / TAU + .5, lat / Math.PI + .5, true);
        if (r.wat && dy < -.01) return Math.min(300, DEP.E / -dy);
        return r.b >= 255 ? 400 : cl(.5 * Math.exp(r.b / 255 * 5.7262), .5, 300);
    }
    /* a direction in his picture (degrees) on the screen: the point his picture shows there, projected as her garden projects its
       plants (with the eye's sway), so a tap lands where the carving is */
    function onScreen(lonD, latD, v) {
        const g = G(); if (!g || !g.project) return null;
        const lo = lonD * DEG, la = latD * DEG, dx = Math.cos(la) * Math.sin(lo), dy = Math.sin(la), dz = -Math.cos(la) * Math.cos(lo);
        const d = depth(lo, la, dy); if (d == null) return null;
        const q = g.project(dx * d, EYE() + dy * d, dz * d, v); if (q) q.d = d; return q;
    }
    const hex3 = h => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const when = l => Date.parse(l.arrive_at) || 0;
    /* what is cut into each bark: the script and the new letters on the door, each kept letter on its tree's bark; newest first */
    function carvings() {
        const k3 = K(), out = {}; if (!k3) return out;
        for (const p of k3.PAGES) out[p.id] = [];
        /* 15 Dec 2026 (the owner: "on their tree it should say happy birthday also engraved, like a nice birthday wish. That only disappears
           when it's not their birthday month anymore"): during your birthday month a wish from your companion is cut along the left leg
           of the arch (in view at Home), in her colour. It is not a letter: it is not in the inbox, has no writer, cannot be kept,
           hidden, answered or reported and counts nowhere; a tap makes her say it. It needs no account. */
        const w = wish(); if (w) out.arch.push(w);
        if (!me() || S.off) return out;
        out.door.push({ kind: 'script', id: 'mail', seed: k3.seedOf(me()), glow: 0.75, her: 0 });
        const newest = (a, b) => when(b) - when(a);
        S.inbox.filter(l => l.state === 'new').sort(newest).forEach(l => out.door.push({ kind: 'letter', id: l.id, body: l.body, glow: 1, her: 1 }));
        S.inbox.filter(l => l.state === 'kept').sort(newest).forEach(l => { const pg = l.x == null || l.z == null ? 'door' : k3.pageAt(l.x, l.z); (out[pg] || out.door).push({ kind: 'letter', id: l.id, body: l.body, glow: 0.5, her: 0 }); });
        return out;
    }
    /* the birthday wish of this month, or null: { kind: 'wish', id: 'bday-<year>', lines, say (her words when you tap it), aria } */
    function wish() {
        try {
            const F = W.LowiFestive, B = W.LowiVitalsBridge, bd = B && B.profile && B.profile() && B.profile().bday; if (!F || !bd || !F.isBirthdayMonth(bd)) return null;
            const x = C.wish(comp().name, lang()); return { kind: 'wish', id: 'bday-' + F.yearKey(), lines: x.lines, say: x.say, aria: x.aria, glow: 1, her: 1, key: lang() + x.lines.join('/') };
        } catch (e) { return null; }
    }
    /* how much of a letter is carved yet: all of it once you have seen it carved; the first time, it writes itself (CARVE_S) */
    const BK = { key: {}, base: {}, fit: {}, gl: null, ver: -1, r3: null, anim: {}, font: 0, her: null, herAt: 0, rang: -1 };
    const seenKey = (pid, it) => 'c:' + it.id + '@' + pid;
    function reveal(pid, it) {
        if ((it.kind !== 'letter' && it.kind !== 'wish') || still()) return 1;
        const k = seenKey(pid, it); if (S.seen[k]) return 1;
        const t0 = BK.anim[k]; return t0 == null ? 0 : Math.min(1, (S.now - t0) / CARVE_S);
    }
    /* cut every bark whose carvings changed into his picture on the GPU (a small sub-upload into the same texture, nothing else drawn);
       again, all of them, whenever that texture is made again (a lost and restored WebGL context, a new renderer) */
    function cutIn() {
        const a = W.LowiWorld3D, hs = HS(), pa = hs && hs.pano ? hs.pano() : null, tex = pa && pa.tex && pa.tex.front, k3 = K();
        if (!a || !a.renderer || !a.THREE || a.lost || !tex || !k3) return;
        const img = tex.image; if (!img || !img.naturalWidth || img.naturalWidth !== k3.SIZE[0] || img.naturalHeight !== k3.SIZE[1]) return;
        let pr = null; try { pr = a.renderer.properties.get(tex); } catch (e) { } if (!pr || !pr.__webglTexture) return;   /* not on the GPU yet */
        if (pr.__webglTexture !== BK.gl || tex.version !== BK.ver || a.renderer !== BK.r3) { BK.gl = pr.__webglTexture; BK.ver = tex.version; BK.r3 = a.renderer; BK.key = {}; }
        if (!BK.her || S.now - BK.herAt > 3) { BK.her = hex3(comp().b) || VEIN; BK.herAt = S.now; }   /* her colour, looked up now and then, not every frame */
        const all = carvings(), her = BK.her;
        for (const p of k3.PAGES) {
            const items = all[p.id] || [], fit = k3.layout(p, items.map(i => i.kind)).length, shown = items.slice(0, fit);
            const key = shown.map(i => i.id + ':' + i.glow + ':' + (i.key || '') + ':' + Math.floor(reveal(p.id, i) * 16)).join('|') + (shown.length ? '#' + BK.font + her.join(',') : '');
            BK.fit[p.id] = shown;
            if ((BK.key[p.id] || '') === key) continue;
            try {
                const base = BK.base[p.id] || (BK.base[p.id] = k3.readBase(D, p, img));
                const r = k3.drawPage(D, p, shown, { base, lines: C.lines, reveal: it => reveal(p.id, it), her, vein: VEIN }), b = k3.pageBox(p);
                a.renderer.copyTextureToTexture(new a.THREE.Vector2(b.x0, img.naturalHeight - b.y0 - b.ph), { image: r.cv }, tex);
                BK.key[p.id] = key;
            } catch (e) { BK.key[p.id] = key; }   /* never again every frame */
        }
    }
    /* a letter not seen carved yet starts carving itself once its bark is in view; when it is done, a soft sound (one, however many) */
    function carveOn(pid, it, inView) {
        if (it.kind !== 'letter' && it.kind !== 'wish') return; const k = seenKey(pid, it); if (S.seen[k]) return;
        if (still()) { S.seen[k] = 1; LS.set('lowi.stones.seen', JSON.stringify(S.seen)); return; }
        if (BK.anim[k] == null) { if (inView) BK.anim[k] = S.now; return; }
        if (S.now - BK.anim[k] >= CARVE_S) { S.seen[k] = 1; delete BK.anim[k]; LS.set('lowi.stones.seen', JSON.stringify(S.seen)); if (BK.rang !== S.now) { BK.rang = S.now; try { W.LowiJellyVoice && W.LowiJellyVoice.play('drop', {}); } catch (e) { } } }
    }
    function hideAll() { S.boxes = []; S.trees = []; }
    /* where the carvings are on the screen (a tap on one opens it), and while you pick a tree, a ring of light on each bark in view */
    function draw(dt, e) {
        cutIn();
        const k3 = K(), v = view(); if (!k3 || !v || !e.vw || !e.vw.r) { hideAll(); labels(); return; }
        const r = e.vw.r, px = (q, sp) => ({ x: r.left + (q.nx + 1) / 2 * r.width, y: r.top + (1 - q.ny) / 2 * r.height, w: sp.w * DEG * q.d / q.f / v.tanX * r.width / 2, h: sp.h * DEG * q.d / q.f / v.tanY * r.height / 2 });
        const inside = (b, m) => b.x > r.left - m && b.x < r.left + r.width + m && b.y > r.top - m && b.y < r.top + r.height + m;
        S.boxes = []; S.trees = [];
        for (const p of k3.PAGES) {
            const shown = BK.fit[p.id] || [], L = k3.layout(p, shown.map(i => i.kind));
            L.forEach((rc, i) => {
                const it = shown[i], sp = k3.spotOf(p, rc), q = onScreen(sp.lon, sp.lat, v); const b = q ? px(q, sp) : null, vis = !!b && inside(b, 0);
                carveOn(p.id, it, vis); if (!vis || e.holo) return;
                S.boxes.push({ id: it.id, x: b.x, y: b.y, w: Math.max(44, b.w * 1.15), h: Math.max(44, b.h * 1.1), f: q.f });
            });
            if (S.place && !e.holo) { const sp = { lon: p.lon, lat: p.lat, w: p.w, h: p.h }, q = onScreen(p.lon, p.lat, v), b = q ? px(q, sp) : null; if (b && inside(b, -10)) S.trees.push({ id: p.id, x: b.x, y: b.y, w: Math.max(48, b.w * 1.2), h: Math.max(64, b.h), lean: p.lean, f: q.f }); }
        }
        labels();
    }
    /* each carving in view is a real button for screen readers and keyboards (the world itself is a picture); so is each tree's ring
       while you pick one (those are seen and tapped) */
    function labels() {
        let host = D.getElementById('slMarks'); if (!host) { css(); host = D.createElement('div'); host.id = 'slMarks'; host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:61'; D.body.appendChild(host); }
        const html = S.boxes.map(b => { const l = b.id === 'mail' ? null : letter(b.id), wi = isWish(b.id) ? wish() : null; return '<button type="button" data-slm="' + esc(b.id) + '" aria-label="' + esc(wi ? wi.aria : l ? t('stoneA', { n: l.from_name || '…' }) : t('mailStone')) + '" style="position:fixed;left:' + Math.round(b.x - b.w / 2) + 'px;top:' + Math.round(b.y - b.h / 2) + 'px;width:' + Math.round(b.w) + 'px;height:' + Math.round(b.h) + 'px;opacity:0;pointer-events:none;border:0;padding:0;background:none"></button>'; }).join('') +
            S.trees.map((b, i) => '<button type="button" class="sl-tree" data-slt="' + esc(b.id) + '" aria-label="' + esc(t('treeA', { n: i + 1 })) + '" style="left:' + Math.round(b.x) + 'px;top:' + Math.round(b.y) + 'px;width:' + Math.round(b.w) + 'px;height:' + Math.round(b.h) + 'px;transform:translate(-50%,-50%) rotate(' + b.lean + 'deg)"><i></i></button>').join('');
        const key = S.boxes.map(b => b.id + ':' + Math.round(b.x / 8) + ':' + Math.round(b.y / 8)).join('|') + '#' + S.trees.map(b => b.id + ':' + Math.round(b.x / 4) + ':' + Math.round(b.y / 4)).join('|'); if (host._k !== key) { host._k = key; host.innerHTML = html; }
    }
    /* the carving under a finger: the nearest middle wins where two boxes meet */
    const isWish = id => /^bday-\d{4}$/.test(String(id || ''));
    /* a tap on the wish: she says it, in her own bubble and voice (jelly-talk.js tell: only while she is awake and free) */
    function sayWish() { const w = wish(); if (!w) return; try { W.LowiJellyTalk && W.LowiJellyTalk.tell && W.LowiJellyTalk.tell(w.say, 4200); } catch (e) { } }
    function carvingUnder(x, y) { let best = null, bd = 1e9; for (const b of S.boxes) { if (Math.abs(x - b.x) > b.w / 2 || Math.abs(y - b.y) > b.h / 2) continue; const d = Math.hypot((x - b.x) / b.w, (y - b.y) / b.h); if (d < bd) { bd = d; best = b; } } return best; }
    function treeUnder(x, y) { let best = null, bd = 1e9; for (const b of S.trees) { const d = Math.hypot((x - b.x) / Math.max(40, b.w * 0.7), (y - b.y) / Math.max(56, b.h * 0.6)); if (d < 1 && d < bd) { bd = d; best = b; } } return best; }
    function placeMode(id) {
        const j = J(); try { j && j.holo && j.holo(false); } catch (e) { }
        S.place = id; let bar = D.getElementById('slBar');
        if (!bar) { css(); bar = D.createElement('div'); bar.id = 'slBar'; bar.setAttribute('role', 'group'); bar.setAttribute('data-noi18n', ''); D.body.appendChild(bar); bar.addEventListener('click', ev => { if (ev.target.closest('[data-slb]')) placeOff(); }); }
        bar.innerHTML = '<p aria-live="polite">' + esc(t('place')) + '</p><button type="button" data-slb="x">' + esc(t('cancel')) + '</button>'; bar.hidden = false; H.classList.add('sl-place');
    }
    function placeOff() { S.place = ''; S.trees = []; const bar = D.getElementById('slBar'); if (bar) bar.hidden = true; H.classList.remove('sl-place'); labels(); }
    /* the letter is carved into the tree you picked (its bark, under the letters already there); the server keeps that tree */
    async function placeAt(which) {
        const id = S.place, l = letter(id), k3 = K(), p = k3 && (k3.page(which) || k3.pageOfTree(which)); if (!l || !p) { placeOff(); return; }
        const n = S.inbox.filter(q => q.id !== id && q.state === 'kept' && q.x != null && k3.pageAt(q.x, q.z) === p.id).length;
        const p0 = k3.spotAt(p.tree, n); placeOff(); if (!p0) return;
        const pk = k3.pack(p0); l.x = pk.x; l.z = pk.z; l.state = 'kept';
        const r = await rpc('stone_letter_keep', { p_id: id, p_x: pk.x, p_z: pk.z }).catch(() => null);
        if (r !== true) toast(C.errText('fail', lang()));
    }
    async function tap(x, y) {
        if (S.place) { const b = treeUnder(x, y); if (b) return placeAt(b.id); const bar = D.getElementById('slBar'); if (bar) bar.querySelector('p').textContent = t('placeSky'); return; }
        const b = carvingUnder(x, y); if (!b) return;
        if (b.id === 'mail') return open();
        if (isWish(b.id)) return sayWish();
        show('read', b.id);
    }
    const prop = {
        tick(dt, e) {
            S.now += dt; S.env = e; S.world = true;
            if (S.place && e.holo) placeOff();
            draw(dt, e);
        },
        off() { hideAll(); labels(); if (S.place) placeOff(); },
        hit(x, y) { return !!S.place || !!carvingUnder(x, y); },
        tap
    };
    D.addEventListener('click', ev => { const tb = ev.target && ev.target.closest ? ev.target.closest('#slMarks [data-slt]') : null; if (tb && S.place) { ev.preventDefault(); placeAt(tb.getAttribute('data-slt')); return; } const b = ev.target && ev.target.closest ? ev.target.closest('#slMarks [data-slm]') : null; if (!b) return; const id = b.getAttribute('data-slm'); if (id === 'mail') open(); else if (isWish(id)) sayWish(); else show('read', id); });
    D.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') { if (S.page) { backOne(); ev.stopPropagation(); } else if (S.place) placeOff(); }
    }, true);

    /* ---------- ways in: #letters, the app's #mail/<handle> (goes to the public page) ---------- */
    function route() {
        const h = String(location.hash || '');
        if (/^#letters$/.test(h)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } setTimeout(open, 400); }
        else if (/^#mail\//.test(h)) { const hd = C.handleIn(h); if (hd) location.replace('mail/#' + hd); }
    }
    W.addEventListener('hashchange', route); route();
    /* the handwriting font first, then the carvings on his trees are cut again with it */
    try { css(); D.fonts && D.fonts.load('600 28px LowiHand').then(() => { BK.font++; }, () => { }); } catch (e) { }
    let tries = 0; (function boot() { const j = J(); if (j && j.props) { j.props.add(prop); return; } if (++tries < 240) setTimeout(boot, 500); })();
    setTimeout(load, 2500); setInterval(() => { if (!D.hidden) load(); }, 90e3); D.addEventListener('visibilitychange', () => { if (!D.hidden) load(); });

    /* her page (misty-hub.js) has a Letters row: it opens this page once LowiLetters.open exists */
    W.LowiLetters = { open: () => open() };
    W.LowiStoneLetters = { open, write, placeAt: id => placeAt(id), trees: () => S.trees.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y) })),
        wish: () => wish(),
        bark: () => { const o = {}; for (const k of Object.keys(BK.fit)) o[k] = { items: BK.fit[k].map(i => i.id), cut: BK.key[k] || '' }; return o; }, read: id => show('read', id), close: closeAll, load, label: n => ({ text: t('btn'), aria: t('btnA', { n }) }),
        state: () => ({ inbox: S.inbox.map(l => Object.assign({}, l)), sent: S.sent.slice(), box: S.box, off: S.off, page: S.page ? S.page.kind : '', stack: S.stack.length, place: S.place, boxes: S.boxes.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) })), world: S.world }),
        _set: o => { Object.assign(S, o || {}); paint(); } };
})();
