/* LOWiSPIKE letters on stone (9 Dec 2026, Emmanuel: "you can send them a letter ... instead of it being instant, the letter actually has
   to take time to arrive ... a handwritten letter on stone ... they can place that stone somewhere in their cave ... an interface like Ask
   FM, but for the companion, which anyone can put into their link, into the bio"). DECISIONS.md "letters on stone".

   - Write: a member's Community card has "Letter stone". A full page: your words become handwriting on a stone (the Caveat font, bundled
     in fonts/), your companion carries it. How long it takes comes from YOUR companion's level, worked out by the server (1 hour for the
     strongest, then 8 hours, a day, 3 days, a week). Faster: 5 of this week's sunbeams (one speed faster) or 3 credits (1 hour); credits
     are the ones the Studio sells (credits-buy), nothing new is sold here.
   - Arrive: a letter that has arrived lies as a new stone in your cave (her aquarium at Home), glowing. A tap on it opens it: Keep it in
     my cave (then a tap on the ground puts it there, and it stays), Not now (hidden), Block the writer, Report. Kept stones stay where you
     put them and open again with a tap. Without the 3D world (reduced motion, no WebGL, Calm) the same letters are on the Letters page.
   - The Letters page (a full page, Back top left): your letter link (lowispike.com/mail/#<handle>, for your bio: anyone can write there,
     with or without an account, mail/), whether strangers may write, new stones, the stones in your cave, your letters on the way.
     It opens from the small mail stone in her cave, from #letters, and from Community cards.
   Everything is checked again on the server (supabase/tx/stone_letters_20261209.sql). Nothing here pays XP. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement, C = W.LowiStoneCore;
    if (W.LowiStoneLetters || !C) return;
    const SBURL = 'https://vnfwmifmsfecascwaody.supabase.co', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';   /* the app's public client key, never a secret */
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const TX = {
        en: { title: 'Letters', hero: 'Letters on stone', heroS: 'People write to {c}. Each letter travels as a stone and stays in your cave.', link: 'Your letter link', linkS: 'Put it in your bio. Anyone can write to {c} there, even without an account.', copy: 'Copy link', copied: 'Link copied.', share: 'Share', open: 'Anyone with the link can write', openS: 'You decide which stones stay in your cave.',
            fresh: 'New stones', freshS: 'Tap one to read it.', cave: 'In your cave', way: 'On the way', none: 'No letters yet. Share your link, or write to someone from their Community card.', noneWay: 'You have no letters on the way.', to: 'To {n}', from: 'From {n}', anon: 'From someone without a name', viaWeb: 'from your letter link', arrives: 'Arrives {t}', faster: 'Faster', fasterSun: 'One speed faster · 5 sunbeams', fasterCr: 'In 1 hour · 3 credits', credits: 'You have {n} credits.', buy: 'Buy credits', packs: 'Credits for faster stones and AI pictures', pack: '{c} credits · {p}', payOff: 'Buying is not open yet.',
            signin: 'Sign in to send and get letters.', off: 'Letters open soon. Try again later.', mailStone: 'The script stone: open your letters',
            keep: 'Keep it in my cave', keepS: 'Then pick the tree it should lie under.', move: 'Move it', notNow: 'Not now', hide: 'Take it out of my cave', block: 'Block {n}', blockAnon: 'Block this writer', report: 'Report', reported: 'Thank you. The stone is gone and the writer is blocked.', blocked: 'Blocked. Their stones are gone.', hidden: 'Hidden.', kept: 'It is in your cave now.',
            place: 'Pick a tree: tap a glowing ring at its root. Swipe to look around.', placeSky: 'Tap one of the glowing rings at a tree.', done: 'Done', cancel: 'Cancel', back: 'Back',
            write: 'A letter to {n}', writeS: 'Your words become a handwritten stone. {c} carries it to {n}: it arrives in {s}.', ph: 'Write to {n}…', send: 'Send the stone', sending: 'Sending…', sent: 'Your stone is on its way to {n}.', sentAt: 'It arrives {t}.', count: '{n} of {m}', btn: 'Letter stone', btnA: 'Write a letter stone to {n}', newStone: 'A letter stone arrived in your cave.', stoneA: 'Letter stone from {n}. Tap to read.', treeA: 'Tree {n}: put the stone here', me: 'you' },
        de: { title: 'Briefe', hero: 'Briefe auf Stein', heroS: 'Menschen schreiben {c}. Jeder Brief reist als Stein und bleibt in deiner Höhle.', link: 'Dein Brief-Link', linkS: 'Pack ihn in deine Bio. Dort kann jede Person {c} schreiben, auch ohne Konto.', copy: 'Link kopieren', copied: 'Link kopiert.', share: 'Teilen', open: 'Alle mit dem Link dürfen schreiben', openS: 'Du entscheidest, welche Steine in deiner Höhle bleiben.',
            fresh: 'Neue Steine', freshS: 'Tippe einen an, um ihn zu lesen.', cave: 'In deiner Höhle', way: 'Unterwegs', none: 'Noch keine Briefe. Teile deinen Link oder schreib jemandem über seine Community-Karte.', noneWay: 'Du hast keine Briefe unterwegs.', to: 'An {n}', from: 'Von {n}', anon: 'Von jemandem ohne Namen', viaWeb: 'über deinen Brief-Link', arrives: 'Kommt {t} an', faster: 'Schneller', fasterSun: 'Eine Stufe schneller · 5 Sonnenstrahlen', fasterCr: 'In 1 Stunde · 3 Credits', credits: 'Du hast {n} Credits.', buy: 'Credits kaufen', packs: 'Credits für schnellere Steine und KI-Bilder', pack: '{c} Credits · {p}', payOff: 'Kaufen ist noch nicht offen.',
            signin: 'Melde dich an, um Briefe zu senden und zu bekommen.', off: 'Briefe öffnen bald. Versuch es später.', mailStone: 'Der Schriftstein: deine Briefe öffnen',
            keep: 'In meiner Höhle behalten', keepS: 'Dann such dir den Baum aus, unter dem er liegen soll.', move: 'Umlegen', notNow: 'Jetzt nicht', hide: 'Aus meiner Höhle nehmen', block: '{n} blockieren', blockAnon: 'Diese Person blockieren', report: 'Melden', reported: 'Danke. Der Stein ist weg und die Person ist blockiert.', blocked: 'Blockiert. Ihre Steine sind weg.', hidden: 'Versteckt.', kept: 'Er liegt jetzt in deiner Höhle.',
            place: 'Such dir einen Baum aus: tippe auf einen leuchtenden Ring an seiner Wurzel. Wisch, um dich umzusehen.', placeSky: 'Tippe auf einen der leuchtenden Ringe an einem Baum.', done: 'Fertig', cancel: 'Abbrechen', back: 'Zurück',
            write: 'Ein Brief an {n}', writeS: 'Deine Worte werden ein handgeschriebener Stein. {c} bringt ihn zu {n}: er kommt in {s} an.', ph: 'Schreib {n}…', send: 'Stein senden', sending: 'Wird gesendet…', sent: 'Dein Stein ist unterwegs zu {n}.', sentAt: 'Er kommt {t} an.', count: '{n} von {m}', btn: 'Brief-Stein', btnA: '{n} einen Brief-Stein schreiben', newStone: 'Ein Brief-Stein ist in deiner Höhle angekommen.', stoneA: 'Brief-Stein von {n}. Tippen zum Lesen.', treeA: 'Baum {n}: den Stein hierhin legen', me: 'dir' },
        es: { title: 'Cartas', hero: 'Cartas en piedra', heroS: 'La gente le escribe a {c}. Cada carta viaja como una piedra y se queda en tu cueva.', link: 'Tu enlace de cartas', linkS: 'Ponlo en tu bio. Allí cualquiera puede escribirle a {c}, incluso sin cuenta.', copy: 'Copiar enlace', copied: 'Enlace copiado.', share: 'Compartir', open: 'Cualquiera con el enlace puede escribir', openS: 'Tú decides qué piedras se quedan en tu cueva.',
            fresh: 'Piedras nuevas', freshS: 'Toca una para leerla.', cave: 'En tu cueva', way: 'En camino', none: 'Aún no hay cartas. Comparte tu enlace o escríbele a alguien desde su tarjeta de la comunidad.', noneWay: 'No tienes cartas en camino.', to: 'Para {n}', from: 'De {n}', anon: 'De alguien sin nombre', viaWeb: 'por tu enlace de cartas', arrives: 'Llega {t}', faster: 'Más rápido', fasterSun: 'Un nivel más rápido · 5 rayos de sol', fasterCr: 'En 1 hora · 3 créditos', credits: 'Tienes {n} créditos.', buy: 'Comprar créditos', packs: 'Créditos para piedras más rápidas e imágenes con IA', pack: '{c} créditos · {p}', payOff: 'La compra aún no está abierta.',
            signin: 'Inicia sesión para enviar y recibir cartas.', off: 'Las cartas abren pronto. Inténtalo más tarde.', mailStone: 'La piedra escrita: abrir tus cartas',
            keep: 'Guardarla en mi cueva', keepS: 'Luego elige el árbol bajo el que debe quedarse.', move: 'Moverla', notNow: 'Ahora no', hide: 'Sacarla de mi cueva', block: 'Bloquear a {n}', blockAnon: 'Bloquear a esta persona', report: 'Denunciar', reported: 'Gracias. La piedra ya no está y la persona está bloqueada.', blocked: 'Bloqueado. Sus piedras ya no están.', hidden: 'Oculta.', kept: 'Ya está en tu cueva.',
            place: 'Elige un árbol: toca un anillo de luz en su raíz. Desliza para mirar alrededor.', placeSky: 'Toca uno de los anillos de luz junto a un árbol.', done: 'Listo', cancel: 'Cancelar', back: 'Atrás',
            write: 'Una carta para {n}', writeS: 'Tus palabras se vuelven una piedra escrita a mano. {c} la lleva a {n}: llega en {s}.', ph: 'Escríbele a {n}…', send: 'Enviar la piedra', sending: 'Enviando…', sent: 'Tu piedra va de camino a {n}.', sentAt: 'Llega {t}.', count: '{n} de {m}', btn: 'Carta en piedra', btnA: 'Escribirle una carta en piedra a {n}', newStone: 'Una carta en piedra llegó a tu cueva.', stoneA: 'Carta en piedra de {n}. Toca para leer.', treeA: 'Árbol {n}: poner la piedra aquí', me: 'ti' }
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

    /* ---------- a stone in words (the pages) ---------- */
    function css() {
        if (D.getElementById('slCss')) return; const st = D.createElement('style'); st.id = 'slCss';
        st.textContent =
            '@font-face{font-family:"LowiHand";src:url("fonts/caveat-600.woff2") format("woff2");font-weight:400 700;font-display:swap}' +
            '.sl-stone{position:relative;width:100%;margin:var(--ld-s2,8px) auto var(--ld-s4,16px);aspect-ratio:1.18/1;max-width:440px;display:flex;align-items:center;justify-content:center}' +
            '.sl-stone svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
            '.sl-hand{position:relative;z-index:1;width:76%;max-height:76%;overflow:hidden;font-family:"LowiHand","Caveat","Segoe Print","Bradley Hand",cursive;font-weight:600;line-height:1.12;color:rgba(240,244,255,.93);text-align:center;white-space:pre-wrap;overflow-wrap:anywhere;' +
            'text-shadow:0 1px 0 rgba(0,0,0,.55),0 -1px 0 rgba(255,255,255,.14);transform:rotate(-2deg)}' +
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
            '.sl-tree{position:fixed;transform:translate(-50%,-50%) scaleY(.45);border:0;padding:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}.sl-tree i{position:absolute;inset:0;border-radius:50%;border:3px solid rgba(160,240,255,.95);box-shadow:0 0 22px rgba(140,230,255,.85),inset 0 0 14px rgba(140,230,255,.6);animation:slTree 1.8s ease-in-out infinite}@keyframes slTree{50%{transform:scale(1.15);opacity:.65}}@media (prefers-reduced-motion: reduce){.sl-tree i{animation:none}}' +
            '#slBar[hidden]{display:none}#slBar p{margin:0 4px 10px;text-align:center}#slBar button{width:100%;font:inherit;color:#06122e;border:0;border-radius:16px;min-height:48px;background:linear-gradient(135deg,#8fe7ff,#5aa1fb);font-weight:700;cursor:pointer}' +
            '@media (prefers-reduced-motion: reduce){.sl-sw i,.sl-sw i::after{transition:none}}';
        D.head.appendChild(st);
    }
    /* an uneven stone, its glow in her colours (the same shape everywhere for the same letter) */
    const stoneSVG = (id, cls) => { const c = comp(); return C.stoneSVG(id, c.a, c.b, cls); };
    const handSize = C.handSize;
    function stoneHTML(id, body, sig, ph) {
        const n = String(body || '').length;
        return '<div class="sl-stone">' + stoneSVG(id) + '<div class="sl-hand' + (ph ? ' ph' : '') + '" style="font-size:' + handSize(n) + 'px">' + esc(body) + (sig ? '<span class="sl-sig">' + esc(sig) + '</span>' : '') + '</div></div>';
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
    const row = (l, isNew) => '<button type="button" class="sl-row' + (isNew ? ' is-new' : '') + '" data-sl="read" data-id="' + esc(l.id) + '"><svg class="sl-mini" viewBox="-8 -8 252 216" aria-hidden="true">' + stoneSVG(l.id).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg><span class="sl-tx"><b>' + esc(fromName(l)) + '</b><small>' + esc(String(l.body).split('\n')[0]) + '</small></span></button>';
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
        return stoneHTML(l.id, l.body, who ? '– ' + who : '') +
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
        if (a.done) return stoneHTML(a.done.id || 'x', a.body, myName() ? '– ' + myName() : '') + '<section class="ld-hero"><h2 class="ld-title">' + esc(t('sent', { n })) + '</h2><p class="ld-sub">' + esc(t('sentAt', { t: C.eta(a.done.arrive_at, Date.now(), lang()) })) + '</p></section>' +
            '<p class="sl-msg" role="status" aria-live="polite">' + esc(S.msg) + '</p>' + fasterHTML(S.sent.find(x => x.id === a.done.id)) +
            '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-sl="close">' + esc(t('done')) + '</button>';
        const body = a.body || '';
        return '<section class="ld-hero"><h2 class="ld-title">' + esc(t('write', { n })) + '</h2><p class="ld-sub">' + esc(t('writeS', { c: c.name, n, s: C.speedText(myTier(), lang()) })) + '</p></section>' +
            '<div class="sl-prev">' + stoneHTML('w:' + (a.uid || ''), body || t('ph', { n }), body && myName() ? '– ' + myName() : '', !body) + '</div>' +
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
        const pv = S.page.sh.col.querySelector('.sl-prev'), n = a.name || '…'; if (pv) pv.innerHTML = stoneHTML('w:' + (a.uid || ''), v || t('ph', { n }), v && myName() ? '– ' + myName() : '', !v);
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

    /* ---------- in her cave: the stones lie on the ground ---------- */
    const J = () => W.LowiJellyHome, G = () => W.LowiJellyGarden, HS = () => W.LowiHomeStream;
    const view = () => { try { const h = HS(), v = h && h.view && (!h.wants || h.wants()) ? h.view() : null; return v && isFinite(v.yaw) && v.tanY > 0 ? v : null; } catch (e) { return null; } };
    /* 9 Dec 2026 (Emmanuel: "a mail stone ... doesn't look like it belongs to the world ... a scripture looking like stone ... next to
       the trees"): the Letters stone is a standing stone carved with an alien script on the left bank by the near trunks, beside her (stone-carve.js
       MAIL), modelled and lit like his home; a tap on it opens the Letters page. A letter stone is a lying pebble of one of his
       world's materials with its words carved in; a new one lies by the script stone until you keep it, then it lies under the tree
       you pick (placeMode: glowing rings at the roots, no floor tap). Kept stones keep their place (the server's x, z). */
    const K = () => W.LowiStoneCarve || null;
    const MAIL_H = 1.9, LETTER_H = 0.6;
    function spotOf(l, k) { const p = groundOf(l, k); return p ? fixed(p) : null; }
    function groundOf(l, k) {
        const k3 = K(); if (!k3) return null;
        if (l.x != null && l.z != null) return k3.unpack(l.x, l.z);
        return k3.mailSpot(l.id === 'mail' ? 0 : k + 1);
    }
    /* 13 Dec 2026 (Emmanuel: "the stone where the letter is ... it moves. It's not fixed to the other stone."): a stone's place (x, z) is on
       the ground of his water, but there his picture often shows a rock in front of it, nearer (the script stone's rock is about 8 m
       away, its ground point 12 m). Drawn at the ground point it slid over that rock whenever the eye moved (Home's breath and tilt,
       the ride, her eyes). Now it stands where the picture is (near, below): the same picture from Home's eye, the same size
       there, and fixed to the rock as the eye moves. p.k: that share (1 = nothing in front), p.y: its foot over the water. */
    const NEAR = {}; let DEP = null;
    function fixed(p) {
        const key = p.x + ',' + p.z; let k = NEAR[key];
        if (k == null) { try { k = near(p.x, p.z); } catch (e) { k = null; } if (k != null) NEAR[key] = k; }
        const kk = k == null ? 1 : k, eye = EYE();
        return { x: p.x * kk, z: p.z * kk, y: eye * (1 - kk), k: kk };
    }
    const EYE = () => { try { const h = HS(); return (h && h.PANO && +h.PANO.eye) || 1.6; } catch (e) { return 1.6; } };
    /* how far his picture is in a direction from the eye (metres): the same reading of the same depth pictures (home-stream.js pano(),
       frontAux / roundAux) as the ride's world makes its home from (stream-ride.js panoDepth), read once when they are whole */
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
    /* the share of the way from the eye to the ground point (x, z) where his picture already shows something: 1 = nothing in front */
    function near(x, z) {
        const ry = -EYE(), r = Math.hypot(x, ry, z); if (!(r > 1e-3)) return 1;
        const dx = x / r, dy = ry / r, dz = z / r, t = depth(Math.atan2(dx, -dz), Math.asin(Math.max(-1, Math.min(1, dy))), dy);
        return t == null ? null : Math.max(0.2, Math.min(1, t / r));
    }
    /* the picture of a stone (drawn once per stone and look; the same canvas serves her cave and the ride) */
    const CV = {};
    function stoneCanvas(l) {
        const k3 = K(); if (!k3) return null;
        const mail = l.id === 'mail', glow = mail ? 0.85 : l.state === 'new' ? 1 : 0.55, key = l.id + ':' + (mail ? me() : l.body) + ':' + glow;
        if (CV[l.id] && CV[l.id].key === key) return CV[l.id].cv;
        const w = mail ? 150 : 200, h = mail ? 220 : 130, cv = D.createElement('canvas'); cv.width = w; cv.height = h;
        const m = D.createElement('canvas'); m.width = w; m.height = h; const x = m.getContext('2d');
        if (mail) k3.drawScript(x, k3.seedOf(me() || 'lowi'), w * 0.31, h * 0.2, w * 0.38, h * 0.6, 2, 5, 2.4);
        else { const ls = C.lines(l.body, 17, 3); const fs = ls.length > 2 ? 15 : 17; x.font = '600 ' + fs + 'px LowiHand, Caveat, cursive'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; ls.forEach((s2, i) => x.fillText(s2, w / 2, h * 0.47 + (i - (ls.length - 1) / 2) * fs * 1.05)); }
        const cut = k3.maskOf(x.getImageData(0, 0, w, h)), b = D.createElement('canvas'); b.width = w; b.height = h; const y = b.getContext('2d');
        try { y.filter = 'blur(3px)'; } catch (e) { } y.drawImage(m, 0, 0); const soft = k3.maskOf(y.getImageData(0, 0, w, h));
        const px = k3.carve({ w, h, shape: mail ? 'tall' : 'flat', seed: k3.seedOf(l.id), mat: mail ? 'basalt' : k3.matOf(l.id), cut, soft, glow });
        cv.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
        CV[l.id] = { key, cv }; return cv;
    }
    function sprite(l) {
        const a = W.LowiWorld3D, T3 = a.THREE, mat = new T3.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 }), sp = new T3.Sprite(mat);
        sp.name = 'aq-stone'; sp.userData.lwKeep = true; sp.userData.calmKeep = true; sp.renderOrder = 69; sp.frustumCulled = false; sp.visible = false; sp.center.set(0.5, l.id === 'mail' ? 0.08 : 0.2); a.scene.add(sp);
        const cv = stoneCanvas(l), tx = new T3.CanvasTexture(cv); if (T3.SRGBColorSpace && 'colorSpace' in tx) tx.colorSpace = T3.SRGBColorSpace; mat.map = tx;
        return { sp, mat, tx, asp: cv.width / cv.height, fall: S.seen['f:' + l.id] ? 0 : 1, key: CV[l.id].key };
    }
    function dropSp(o) { try { o.sp.parent && o.sp.parent.remove(o.sp); o.mat.dispose(); o.tx.dispose(); } catch (e) { } }
    function put(o, nx, ny, sw, sh) {
        const cam = W.LowiWorld3D.camera, m = cam.projectionMatrix.elements, d = 6;
        o.sp.position.set(d * (nx + m[8]) / m[0], d * (ny + m[9]) / m[5], -d).applyMatrix4(cam.matrixWorld);
        const hh = d / m[5]; o.sp.scale.set(sw * hh, sh * hh, 1);
    }
    function hideAll() { for (const id of Object.keys(S.sp)) { const o = S.sp[id]; o.sp.visible = false; o.mat.opacity = 0; } S.boxes = []; S.trees = []; }
    function stonesNow() { if (!me() || S.off || !K()) return []; return S.inbox.filter(l => l.state === 'new' || l.state === 'kept').concat([{ id: 'mail', body: '' }]); }
    function draw(dt, e) {
        const a = W.LowiWorld3D, g = G(); if (!a || !a.THREE || !a.scene || !a.camera || !g || !g.project) { hideAll(); return; }
        const v = view(); if (!v) { hideAll(); return; }
        const r = e.vw.r, dim = e.holo ? 0.22 : 1, live = {}, all = stonesNow();
        S.boxes.length = 0; let free = 0;
        all.forEach((l, i) => {
            live[l.id] = 1; let o = S.sp[l.id];
            if (o && stoneCanvas(l) && o.key !== CV[l.id].key) { dropSp(o); delete S.sp[l.id]; o = null; }   /* a letter you kept glows less */
            if (!o) { o = S.sp[l.id] = sprite(l); if (l.id === 'mail') o.fall = 0; }
            const p = spotOf(l, l.x == null && l.id !== 'mail' ? free++ : 0), q = p && g.project(p.x, p.y, p.z, v), size = (l.id === 'mail' ? MAIL_H : LETTER_H) * (p ? p.k : 1);
            if (o.fall > 0) { o.fall = Math.max(0, o.fall - dt / 1.4); if (o.fall === 0) { S.seen['f:' + l.id] = 1; LS.set('lowi.stones.seen', JSON.stringify(S.seen)); try { W.LowiJellyVoice && W.LowiJellyVoice.play('drop', {}); } catch (z) { } } }
            const side = q ? size / (q.f * v.tanY) : 0, inside = !!q && Math.abs(q.nx) < 1 + side * o.asp && q.ny < 1.05 && q.ny + side > -1.05;
            o.mat.opacity += ((inside ? dim : 0) - o.mat.opacity) * Math.min(1, dt * 6);
            const vis = inside && o.mat.opacity > 0.02; if (o.sp.visible !== vis) o.sp.visible = vis; if (!vis) return;
            const lift = o.fall * o.fall * 1.6 * Math.max(1, side * 3), pulse = l.state === 'new' ? 1 + 0.04 * Math.sin(S.now * 3 + i) : 1;
            put(o, q.nx, q.ny + lift, side * o.asp * pulse, side * pulse);
            o.mat.rotation = 0;
            const px = side * r.height / 2, foot = l.id === 'mail' ? 0.08 : 0.2;
            S.boxes.push({ id: l.id, x: r.left + (q.nx + 1) / 2 * r.width, y: r.top + (1 - q.ny - lift) / 2 * r.height + px * foot, w: Math.max(44, px * o.asp * 0.8), h: Math.max(44, px * 0.95), f: q.f });
        });
        for (const id of Object.keys(S.sp)) if (!live[id]) { dropSp(S.sp[id]); delete S.sp[id]; }
        /* picking a tree: a ring of light at each root in view */
        S.trees = [];
        if (S.place && K()) for (const tr of K().TREES) { const q = g.project(tr.x, 0, tr.z, v); if (!q || Math.abs(q.nx) > 1.02 || Math.abs(q.ny) > 1.02) continue; S.trees.push({ id: tr.id, x: r.left + (q.nx + 1) / 2 * r.width, y: r.top + (1 - q.ny) / 2 * r.height, w: Math.max(52, 1.6 / (q.f * v.tanY) * r.height / 2), f: q.f }); }
        labels();
    }
    /* each stone in view is a real button for screen readers and keyboards (the world itself is a picture); so is each tree's ring
       while you pick one (those are seen and tapped) */
    function labels() {
        let host = D.getElementById('slMarks'); if (!host) { css(); host = D.createElement('div'); host.id = 'slMarks'; host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:61'; D.body.appendChild(host); }
        const html = S.boxes.map(b => { const l = b.id === 'mail' ? null : letter(b.id); return '<button type="button" data-slm="' + esc(b.id) + '" aria-label="' + esc(l ? t('stoneA', { n: l.from_name || '…' }) : t('mailStone')) + '" style="position:fixed;left:' + Math.round(b.x - b.w / 2) + 'px;top:' + Math.round(b.y - b.h) + 'px;width:' + Math.round(b.w) + 'px;height:' + Math.round(b.h) + 'px;opacity:0;pointer-events:none;border:0;padding:0;background:none"></button>'; }).join('') +
            S.trees.map((b, i) => '<button type="button" class="sl-tree" data-slt="' + esc(b.id) + '" aria-label="' + esc(t('treeA', { n: i + 1 })) + '" style="left:' + Math.round(b.x) + 'px;top:' + Math.round(b.y) + 'px;width:' + Math.round(b.w) + 'px;height:' + Math.round(b.w) + 'px"><i></i></button>').join('');
        const key = S.boxes.map(b => b.id + ':' + Math.round(b.x / 8) + ':' + Math.round(b.y / 8)).join('|') + '#' + S.trees.map(b => b.id + ':' + Math.round(b.x / 4) + ':' + Math.round(b.y / 4)).join('|'); if (host._k !== key) { host._k = key; host.innerHTML = html; }
    }
    function stoneUnder(x, y) { let best = null; for (const b of S.boxes) if (Math.abs(x - b.x) <= b.w / 2 && y <= b.y + 10 && y >= b.y - b.h) { if (!best || b.f < best.f) best = b; } return best; }
    function treeUnder(x, y) { let best = null, bd = 1e9; for (const b of S.trees) { const d = Math.hypot(x - b.x, (y - b.y) * 1.6); if (d < Math.max(40, b.w * 0.7) && d < bd) { bd = d; best = b; } } return best; }
    function placeMode(id) {
        const j = J(); try { j && j.holo && j.holo(false); } catch (e) { }
        S.place = id; let bar = D.getElementById('slBar');
        if (!bar) { css(); bar = D.createElement('div'); bar.id = 'slBar'; bar.setAttribute('role', 'group'); bar.setAttribute('data-noi18n', ''); D.body.appendChild(bar); bar.addEventListener('click', ev => { if (ev.target.closest('[data-slb]')) placeOff(); }); }
        bar.innerHTML = '<p aria-live="polite">' + esc(t('place')) + '</p><button type="button" data-slb="x">' + esc(t('cancel')) + '</button>'; bar.hidden = false; H.classList.add('sl-place');
    }
    function placeOff() { S.place = ''; S.trees = []; const bar = D.getElementById('slBar'); if (bar) bar.hidden = true; H.classList.remove('sl-place'); labels(); }
    /* the stone goes under the tree you picked, beside the stones already there */
    async function placeAt(treeId) {
        const id = S.place, l = letter(id), k3 = K(); if (!l || !k3) { placeOff(); return; }
        const n = S.inbox.filter(q => q.id !== id && q.state === 'kept' && q.x != null && (k3.treeOf(k3.unpack(q.x, q.z).x, k3.unpack(q.x, q.z).z) || {}).id === treeId).length;
        const p0 = k3.spotAt(treeId, n); placeOff(); if (!p0) return;
        const p = k3.pack(p0); l.x = p.x; l.z = p.z; l.state = 'kept'; if (S.sp[id]) S.sp[id].fall = 0.6;
        const r = await rpc('stone_letter_keep', { p_id: id, p_x: p.x, p_z: p.z }).catch(() => null);
        try { W.LowiJellyVoice && W.LowiJellyVoice.play('drop', {}); } catch (e) { } if (r !== true) toast(C.errText('fail', lang()));
    }
    async function tap(x, y) {
        if (S.place) { const b = treeUnder(x, y); if (b) return placeAt(b.id); const bar = D.getElementById('slBar'); if (bar) bar.querySelector('p').textContent = t('placeSky'); return; }
        const b = stoneUnder(x, y); if (!b) return;
        if (b.id === 'mail') return open();
        show('read', b.id);
    }
    /* the ride (stream-ride.js homeProps): the same stones in the same places */
    function ridePics() {
        let free = 0; return stonesNow().map(l => { const p = spotOf(l, l.x == null && l.id !== 'mail' ? free++ : 0), cv = stoneCanvas(l); if (!p || !cv) return null; const mail = l.id === 'mail'; return { x: p.x, y: p.y, z: p.z, h: (mail ? MAIL_H : LETTER_H) * p.k, w: cv.width / cv.height, base: mail ? 0.08 : 0.2, cv }; }).filter(Boolean);
    }
    const prop = {
        tick(dt, e) {
            S.now += dt; S.env = e; S.world = true;
            if (S.place && e.holo) placeOff();
            draw(dt, e);
        },
        off() { hideAll(); labels(); if (S.place) placeOff(); },
        hit(x, y) { return !!S.place || !!stoneUnder(x, y); },
        tap
    };
    D.addEventListener('click', ev => { const tb = ev.target && ev.target.closest ? ev.target.closest('#slMarks [data-slt]') : null; if (tb && S.place) { ev.preventDefault(); placeAt(tb.getAttribute('data-slt')); return; } const b = ev.target && ev.target.closest ? ev.target.closest('#slMarks [data-slm]') : null; if (!b) return; const id = b.getAttribute('data-slm'); if (id === 'mail') open(); else show('read', id); });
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
    /* the handwriting font first, then the stones in her cave are drawn again with it */
    try { css(); D.fonts && D.fonts.load('600 28px LowiHand').then(() => { for (const id of Object.keys(S.sp)) { const f = S.sp[id].fall; dropSp(S.sp[id]); delete S.sp[id]; void f; } }, () => { }); } catch (e) { }
    let tries = 0; (function boot() { const j = J(); if (j && j.props) { j.props.add(prop); return; } if (++tries < 240) setTimeout(boot, 500); })();
    setTimeout(load, 2500); setInterval(() => { if (!D.hidden) load(); }, 90e3); D.addEventListener('visibilitychange', () => { if (!D.hidden) load(); });

    /* her page (misty-hub.js) has a Letters row: it opens this page once LowiLetters.open exists */
    W.LowiLetters = { open: () => open() };
    W.LowiStoneLetters = { open, write, ridePics, placeAt: id => placeAt(id), trees: () => S.trees.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y) })), read: id => show('read', id), close: closeAll, load, label: n => ({ text: t('btn'), aria: t('btnA', { n }) }),
        state: () => ({ inbox: S.inbox.map(l => Object.assign({}, l)), sent: S.sent.slice(), box: S.box, off: S.off, page: S.page ? S.page.kind : '', stack: S.stack.length, place: S.place, boxes: S.boxes.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) })), world: S.world }),
        _set: o => { Object.assign(S, o || {}); paint(); } };
})();
