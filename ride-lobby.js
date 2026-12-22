/* LOWiSPIKE · the race's waiting room (22 Dec 2026). The owner: "when I clicked on the notification that told me that someone wanted
   to play with me, it just started the game, which doesn't make sense because the person who wanted to play with me isn't even on
   their phone yet. ... You know how multiplayer are supposed to work."

   Before, "Let's play" started your ride alone; the friend rode whenever, and the two scores were compared later.
   Now a race between two friends starts in a waiting room, like any multiplayer game:
   - Both phones join one live room for that race (a realtime channel: who is here, nothing else). You see yourself and your friend;
     the friend's side says "not here yet" until they join.
   - Entering the room tells the friend's phone at once (a short signal to their own channel, repeated while you wait): their card
     says "Lena is waiting for you" with Join.
   - When both are in the room a 3-second countdown runs on both phones and the ride starts together. If one leaves during the
     countdown it stops and waits again.
   - During the ride each phone sends its light once a second; a small chip under the top row shows the friend's light, live.
   - Nobody is stuck: "Play alone" starts your ride now (the friend rides later and the scores are compared, as before), Back leaves.
   - No realtime (offline, an older connection): the ride starts as before. No XP for any of it.
   Pure helpers (room, inbox, here, wkey, fresh) are tested in tests/ride-lobby-20261222.test.cjs. */
(function (root) {
    'use strict';
    const MIN = 60000, COUNT = 3, PING_MS = 8000, FRESH_MS = 30000, SEND_MS = 200;   /* your place goes out five times a second */
    const ok = s => String(s || '').toLowerCase().replace(/[^0-9a-z-]/g, '').slice(0, 64);
    /* the same name on both phones: the stream, its minute and the two people in a fixed order */
    const room = (seed, at, a, b) => 'lowi-race-' + Math.round(+seed || 0).toString(36) + '-' + Math.round((+at || 0) / MIN).toString(36) + '-' + [ok(a), ok(b)].sort().join('-');
    const inbox = uid => 'lowi-race-in-' + ok(uid);
    /* a presence state ({ key: [metas] }) -> is that person in the room */
    const here = (state, uid) => { const v = state && state[ok(uid)]; return !!(v && v.length); };
    const wkey = (seed, at, from) => Math.round(+seed || 0) + '.' + Math.round((+at || 0) / MIN) + '.' + ok(from);
    const fresh = (t, now) => t > 0 && now - t >= 0 && now - t < FRESH_MS;
    const api = { COUNT, room, inbox, here, wkey, fresh };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (!root || !root.document) return;

    const W = root, D = W.document, H = D.documentElement;
    if (W.LowiRideLobby) return;
    const lang = () => { try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const me = () => { try { const x = W.LOWI_CLOUD_X, st = x && x.state && x.state(); return (st && st.live && st.uid) || ''; } catch (e) { return ''; } };
    const myName = () => { try { const x = W.LOWI_CLOUD_X, st = x && x.state && x.state(); return String((st && (st.name || st.displayName)) || '').slice(0, 40); } catch (e) { return ''; } };
    const client = async () => { const x = W.LOWI_CLOUD_X; if (!x || !x.client || !me()) return null; try { const sb = await x.client(); return sb && typeof sb.channel === 'function' ? sb : null; } catch (e) { return null; } };
    const tx = n => ({
        title: T('Race with ' + n, 'Rennen mit ' + n, 'Carrera con ' + n),
        you: T('You', 'Du', 'Tú'), inRoom: T('here', 'da', 'aquí'), out: T('not here yet', 'noch nicht da', 'aún no está'),
        wait: T('Waiting for ' + n + '…', 'Warten auf ' + n + '…', 'Esperando a ' + n + '…'),
        waitS: T('You start together as soon as ' + n + ' joins.', 'Ihr startet zusammen, sobald ' + n + ' da ist.', 'Empezáis a la vez en cuanto llegue ' + n + '.'),
        both: T(n + ' is here!', n + ' ist da!', '¡' + n + ' está aquí!'), bothS: T('Starting together in', 'Gemeinsamer Start in', 'Empezáis a la vez en'),
        conn: T('Connecting…', 'Verbinde…', 'Conectando…'),
        off: T('No live connection right now. You can still play; ' + n + ' rides later and you compare.', 'Gerade keine Live-Verbindung. Du kannst trotzdem spielen; ' + n + ' fährt später und ihr vergleicht.', 'Ahora no hay conexión en vivo. Puedes jugar igual; ' + n + ' corre después y comparáis.'),
        alone: T('Play alone', 'Allein spielen', 'Jugar solo'), aloneS: T(n + ' can ride later. You compare scores.', n + ' kann später fahren. Ihr vergleicht die Ergebnisse.', n + ' puede correr después. Comparáis resultados.'),
        back: T('Back', 'Zurück', 'Volver'),
        left: T(n + ' left the room.', n + ' hat den Raum verlassen.', n + ' salió de la sala.'),
        rival: (s) => n + ' ' + s, done: T('finished', 'fertig', 'terminó'), ahead: T('ahead', 'vorn', 'delante'), behind: T('behind', 'hinten', 'detrás')
    });
    function sub(ch) { return new Promise(res => { let done = false; const t = setTimeout(() => { if (!done) { done = true; res(false); } }, 9000);
        try { ch.subscribe(s => { if (done) return; if (s === 'SUBSCRIBED') { done = true; clearTimeout(t); res(true); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { done = true; clearTimeout(t); res(false); } }); } catch (e) { done = true; clearTimeout(t); res(false); } }); }
    const drop = (sb, ch) => { if (!ch || !sb) return; try { ch.untrack && ch.untrack(); } catch (e) { } try { sb.removeChannel(ch); } catch (e) { } };
    const send = (ch, event, payload) => { try { Promise.resolve(ch.send({ type: 'broadcast', event, payload })).catch(() => { }); } catch (e) { } };

    /* ---------- my own channel: a friend is waiting in a room ---------- */
    const waits = {}; let inCh = null, inSb = null, inFor = '', inBusy = false;
    async function listen() {
        const u = me(); if (!u || D.hidden || inBusy || (inCh && inFor === u)) return;
        inBusy = true;
        try { if (inCh) { drop(inSb, inCh); inCh = null; }
            const sb = await client(); if (!sb) return;
            const ch = sb.channel(inbox(u), { config: { broadcast: { self: false } } });
            ch.on('broadcast', { event: 'wait' }, m => { const p = m && m.payload; if (!p || !(p.seed >= 1) || !(p.at >= 0) || !ok(p.from) || ok(p.from) === ok(u)) return;
                waits[wkey(p.seed, p.at, p.from)] = p.gone ? 0 : Date.now();
                try { W.dispatchEvent(new CustomEvent('lowi:race-wait', { detail: { seed: +p.seed, at: +p.at, from: ok(p.from), gone: !!p.gone } })); } catch (e) { } });
            if (await sub(ch)) { inCh = ch; inSb = sb; inFor = u; } else drop(sb, ch);
        } finally { inBusy = false; }
    }
    let parkT = 0;
    D.addEventListener('visibilitychange', () => { if (D.hidden) { if (!parkT) parkT = setTimeout(() => { parkT = 0; if (D.hidden && inCh) { drop(inSb, inCh); inCh = null; } }, 90000); } else { if (parkT) { clearTimeout(parkT); parkT = 0; } listen(); } });
    setTimeout(listen, 7000); setInterval(() => { if (!D.hidden) listen(); }, 60000);
    const waiting = r => !!(r && r.with && r.with.uid && fresh(waits[wkey(r.seed, r.at, r.with.uid)] || 0, Date.now()));

    /* ---------- the room ---------- */
    let L = null;   /* { r, cb, sb, ch, out, page, state: 'conn'|'wait'|'count'|'off'|'ride', n, cT, pT, sT } */
    function css() {
        if (D.getElementById('rlCss')) return;
        const s = D.createElement('style'); s.id = 'rlCss';
        s.textContent = '#rlPage{position:fixed;inset:0;z-index:100210;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(5,10,22,.94);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);color:#e8f6ff;font:500 16px/1.4 -apple-system,system-ui,sans-serif}' +
            '#rlPage .rl-in{box-sizing:border-box;max-width:460px;min-height:100%;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 62px) 18px calc(env(safe-area-inset-bottom,0px) + 24px);display:flex;flex-direction:column;align-items:stretch;gap:12px;text-align:center}' +
            '#rlPage h2{margin:0;font-size:24px;line-height:1.15;font-weight:700;color:#fff;overflow-wrap:anywhere}#rlPage p{margin:0}' +
            '#rlPage .rl-back{position:absolute;left:calc(env(safe-area-inset-left,0px) + 14px);top:calc(env(safe-area-inset-top,0px) + 10px);width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;color:#fff;background:rgba(255,255,255,.12);font-size:22px}' +
            '#rlPage .rl-two{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:8px;margin:18px 0 6px}' +
            '#rlPage .rl-p{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}' +
            '#rlPage .rl-face{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:32px;color:#fff;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.3),rgba(255,255,255,.06));box-shadow:0 0 22px var(--c,#5eead4),inset 0 0 0 1px rgba(255,255,255,.22);transition:opacity .3s,filter .3s}#rlPage .rl-face svg{width:84%;height:84%;display:block;overflow:visible}' +
            '#rlPage .rl-p.out .rl-face{opacity:.38;filter:grayscale(1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.3);animation:rlWait 1.6s ease-in-out infinite}' +
            '@keyframes rlWait{50%{opacity:.6}}' +
            '#rlPage .rl-n{max-width:100%;font-size:17px;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
            '#rlPage .rl-st{font-size:14px;font-weight:600;color:#7ef6c8}#rlPage .rl-p.out .rl-st{color:#b9d3e4}' +
            '#rlPage .rl-vs{align-self:center;margin-top:-34px;font-size:15px;font-weight:700;letter-spacing:.06em;color:#8fb3c8}' +
            '#rlPage .rl-t{font-size:20px;font-weight:700;color:#fff;overflow-wrap:anywhere}#rlPage .rl-s{color:#b9d3e4;min-height:2.8em}' +
            '#rlPage .rl-num{min-height:96px;font-size:84px;line-height:96px;font-weight:800;color:#a6f6ff;font-variant-numeric:tabular-nums;text-shadow:0 0 30px rgba(120,230,255,.5)}' +
            '#rlPage .rl-num:empty{display:none}#rlPage .rl-sp{flex:1}' +
            '#rlPage .rl-b{min-height:50px;padding:0 14px;border-radius:99px;border:0;cursor:pointer;font:inherit;font-size:17px;font-weight:700;color:#fff;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)}' +
            '#rlPage .rl-as{font-size:14px;color:#b9d3e4}#rlPage [hidden]{display:none!important}' +
            '#rlPage button:focus-visible{outline:2px solid #9ff6ff;outline-offset:3px}' +
            '#rlRival{position:fixed;z-index:100140;left:50%;top:calc(env(safe-area-inset-top,0px) + 100px);transform:translateX(-50%);max-width:70vw;padding:6px 14px;border-radius:99px;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 15px/1.2 -apple-system,system-ui,sans-serif;color:#eaffff;background:rgba(8,30,38,.62);border:1px solid rgba(94,234,212,.38);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-variant-numeric:tabular-nums}' +
            '@media (prefers-reduced-motion:reduce){#rlPage .rl-p.out .rl-face{animation:none}#rlPage .rl-face{transition:none}}';
        (D.head || H).appendChild(s);
    }
    function face(el, uid, name, tag) {
        try { const c = W.LowiCommunity, col = c && c.colorOf && c.colorOf(uid); if (col && /^[#a-z0-9(),.% -]+$/i.test(col)) el.style.setProperty('--c', col);
            const svg = c && c.face ? c.face(uid, tag) : ''; if (svg) { el.innerHTML = svg; return; } } catch (e) { }
        el.textContent = (String(name || '?').charAt(0) || '?').toUpperCase();
    }
    function paint() {
        if (!L || !L.page) return; const p = L.page, n = L.r.with.name || T('your friend', 'dein Freund', 'tu amigo'), t = tx(n), inn = L.state === 'count';
        p.h.textContent = t.title; p.youN.textContent = t.you; p.youS.textContent = t.inRoom; p.themN.textContent = n;
        p.them.classList.toggle('out', !inn); p.themS.textContent = inn ? t.inRoom : t.out;
        p.t.textContent = L.state === 'conn' ? t.conn : L.state === 'off' ? t.wait : inn ? t.both : (L.left ? t.left + ' ' : '') + t.wait;
        p.s.textContent = L.state === 'conn' ? '' : L.state === 'off' ? t.off : inn ? t.bothS : t.waitS;
        p.num.textContent = inn ? String(L.n) : ''; p.num.setAttribute('aria-label', inn ? String(L.n) : '');
        p.alone.textContent = t.alone; p.as.textContent = t.aloneS; p.alone.hidden = p.as.hidden = inn; p.back.setAttribute('aria-label', t.back);
    }
    function stopCount() { if (L && L.cT) { clearInterval(L.cT); L.cT = 0; } }
    function onSync() {
        if (!L || !L.ch || L.state === 'ride' || L.state === 'conn') return;
        let st = null; try { st = L.ch.presenceState(); } catch (e) { st = null; }
        const both = here(st, L.r.with.uid);
        if (both && L.state !== 'count') { L.state = 'count'; L.n = COUNT; L.left = false; paint();
            L.cT = setInterval(() => { if (!L) return; L.n--; if (L.n <= 0) { stopCount(); go(true); } else paint(); }, 1000); }
        else if (!both && L.state === 'count') { stopCount(); L.state = 'wait'; L.left = true; paint(); }
    }
    function ping(gone) { if (L && L.out) send(L.out, 'wait', { seed: L.r.seed, at: L.r.at, from: me(), name: myName(), gone: !!gone }); }
    function rivalOff() { const el = D.getElementById('rlRival'); if (el) el.remove(); }
    function rival(p) {
        if (!L || L.state !== 'ride' || !p || !(p.s >= 0) || p.s > 1e7) return;
        let on = false; try { on = !!W.LowiStreamRide.look().on; } catch (e) { on = false; } if (!on) return;
        let el = D.getElementById('rlRival'); if (!el) { el = D.createElement('div'); el.id = 'rlRival'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-noi18n', ''); D.body.appendChild(el); }
        const n = L.r.with.name || '', t = tx(n); let gap = '';
        /* 22 Dec 2026: the friend is in your ride (stream-ride.js rival): where their phone says they are, and whether that is ahead */
        if (p.d >= 0) { try { const sr = W.LowiStreamRide, me2 = sr.pos(); sr.rival({ d: +p.d, k: p.k | 0, th: +p.th || 0, h: +p.h || 0, v: +p.v || 0 }); if (me2 && Math.abs(p.d - me2.d) > 6) gap = ' · ' + (p.d > me2.d ? t.ahead : t.behind); } catch (e) { } }
        el.textContent = t.rival(Math.round(p.s)) + (p.done ? ' · ' + t.done : gap);
    }
    /* the ride starts: together (both in the room) or alone. The room stays connected through a shared ride for the live light */
    function go(together) {
        if (!L) return; const l = L, cb = l.cb; stopCount(); if (l.pT) { clearInterval(l.pT); l.pT = 0; }
        if (l.page) { l.page.root.remove(); l.page = null; }
        if (l.out) { if (!together) ping(true); drop(l.sb, l.out); l.out = null; }
        if (!together || !l.ch) { end(); } else {
            l.state = 'ride'; let seenOn = false, ticks = 0;
            l.sT = setInterval(() => { if (L !== l) return; let on = false; try { on = !!W.LowiStreamRide.pos(); } catch (e) { on = false; }
                if (on) seenOn = true; ticks++;
                if (on && !l.shown) { try { l.shown = !!W.LowiStreamRide.rival({ img: l.img || null, name: l.r.with.name || '' }) && !!l.img; } catch (e) { } }
                const q = on ? W.LowiStreamRide.pos() : null;
                if (q && q.score >= 0) send(l.ch, 'light', { s: q.score, d: q.d, k: q.k, th: q.th, h: q.h, v: q.mode === 'ride' ? q.v : 0 });
                if ((seenOn && !on) || (!seenOn && ticks > 200)) end(); }, SEND_MS);
        }
        try { cb && cb.go && cb.go(!!together); } catch (e) { }
    }
    function end() { if (!L) return; const l = L; L = null; stopCount(); if (l.pT) clearInterval(l.pT); if (l.sT) clearInterval(l.sT); if (l.page) l.page.root.remove(); drop(l.sb, l.out); drop(l.sb, l.ch); rivalOff(); try { W.LowiStreamRide.rival(null); } catch (e) { } try { W.dispatchEvent(new CustomEvent('lowi:race-room', { detail: { open: false } })); } catch (e) { } }
    function leave() { if (!L) return; if (L.state !== 'ride') ping(true); const cb = L.cb; end(); try { cb && cb.back && cb.back(); } catch (e) { } }
    W.addEventListener('lowi:ride-finish', e => { if (!L || L.state !== 'ride') return; const d = e && e.detail; if (d && !d.quit && d.score >= 0 && L.ch) send(L.ch, 'light', { s: d.score, done: true }); setTimeout(() => { if (L && L.state === 'ride') end(); }, 600); });

    /* the friend's companion as a picture for the ride: their own look when this phone knows it (companion.js friendLooks), else the
       shape of yours in another colour, so there is always someone to see */
    function rivalPic(uid, done) {
        try {
            const P = W.LowiPortrait, Co = W.LowiCompanion, K = W.LowiCompanionCore; if (!P || !P.svg || !P.snap) return;
            let g = null; try { const lk = Co && Co.friendLooks && Co.friendLooks()[uid]; g = lk && K && K.decode ? K.decode(lk) : null; } catch (e) { g = null; }
            const m = /data-lp-k="([^"]+)"/.exec(g ? P.svg(g, 'rl') : P.own('rl')); if (!m) return; const k = m[1]; P.ask(k);
            let n = 0; const tryIt = () => { const u = P.snapBig ? P.snapBig(k) : P.snap(k);
                if (typeof u === 'string' && u.indexOf('data:') === 0) { const im = new Image(); im.onload = () => { try { const cv = D.createElement('canvas'), h = 256, w = Math.max(8, Math.round(h * im.width / im.height)); cv.width = w; cv.height = h; const c = cv.getContext('2d'); if (!g) c.filter = 'hue-rotate(140deg)'; c.drawImage(im, 0, 0, w, h); done(cv); } catch (e) { } }; im.src = u; }
                else if (++n < 30) setTimeout(tryIt, 300); };
            tryIt();
        } catch (e) { }
    }
    /* r: the race ({ seed, at, with: { uid, name } }); cb: { go(together), back() }. false when there is no room to open */
    function open(r, cb) {
        const u = me(); if (!u || !r || !r.with || !r.with.uid || !(r.seed >= 1)) return false;
        if (L) end();
        css();
        const p = D.createElement('div'); p.id = 'rlPage'; p.setAttribute('data-rda', 'skip'); /* it has its own Back: no second one from index.html rdA, which took the round Back's press */ p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('data-noi18n', '');
        p.innerHTML = '<div class="rl-in"><button type="button" class="rl-back" data-bx>‹</button><h2></h2>' +
            '<div class="rl-two"><div class="rl-p rl-you"><span class="rl-face" aria-hidden="true"></span><b class="rl-n"></b><span class="rl-st"></span></div><span class="rl-vs" aria-hidden="true">VS</span>' +
            '<div class="rl-p rl-them out"><span class="rl-face" aria-hidden="true"></span><b class="rl-n"></b><span class="rl-st"></span></div></div>' +
            '<div role="status" aria-live="polite"><p class="rl-t"></p><p class="rl-s"></p></div><div class="rl-num" aria-live="assertive"></div><div class="rl-sp"></div>' +
            '<button type="button" class="rl-b rl-alone"></button><p class="rl-as"></p></div>';
        const q = s => p.querySelector(s);
        const page = { root: p, h: q('h2'), back: q('.rl-back'), them: q('.rl-them'), youN: q('.rl-you .rl-n'), youS: q('.rl-you .rl-st'), themN: q('.rl-them .rl-n'), themS: q('.rl-them .rl-st'), t: q('.rl-t'), s: q('.rl-s'), num: q('.rl-num'), alone: q('.rl-alone'), as: q('.rl-as') };
        face(q('.rl-you .rl-face'), u, myName() || 'Y', 'rlme'); face(q('.rl-them .rl-face'), r.with.uid, r.with.name, 'rlth');
        ['pointerdown', 'pointerup', 'click'].forEach(ev => p.addEventListener(ev, e => e.stopPropagation()));
        page.back.addEventListener('click', leave); page.alone.addEventListener('click', () => go(false));
        p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); leave(); } });
        D.body.appendChild(p);
        const l = L = { r, cb, sb: null, ch: null, out: null, page, state: 'conn', n: COUNT, cT: 0, pT: 0, sT: 0, left: false, img: null, shown: false };
        paint(); try { page.back.focus({ preventScroll: true }); } catch (e) { }
        rivalPic(r.with.uid, cv => { l.img = cv; });
        try { W.dispatchEvent(new CustomEvent('lowi:race-room', { detail: { open: true } })); } catch (e) { }
        (async () => {
            const sb = await client(); if (L !== l) return;
            if (!sb) { l.state = 'off'; paint(); return; }
            l.sb = sb;
            const ch = sb.channel(room(r.seed, r.at, u, r.with.uid), { config: { presence: { key: ok(u) }, broadcast: { self: false } } });
            ch.on('presence', { event: 'sync' }, () => { if (L === l && l.ch === ch) onSync(); })
              .on('broadcast', { event: 'light' }, m => { if (L === l) rival(m && m.payload); });
            const good = await sub(ch); if (L !== l) { drop(sb, ch); return; }
            if (!good) { drop(sb, ch); l.state = 'off'; paint(); return; }
            l.ch = ch; l.state = 'wait'; paint();
            try { await ch.track({ at: Date.now() }); } catch (e) { }
            if (L !== l) return; onSync();
            /* tell the friend's phone, now and while I wait */
            const out = sb.channel(inbox(r.with.uid), { config: { broadcast: { self: false } } });
            if (await sub(out) && L === l && l.state !== 'ride') { l.out = out; ping(false); l.pT = setInterval(() => { if (L === l && l.state === 'wait') ping(false); }, PING_MS); } else drop(sb, out);
        })();
        return true;
    }
    W.LowiRideLobby = Object.assign({ open, leave, waiting, listen, look: () => ({ open: !!(L && L.page), state: L ? L.state : '', n: L ? L.n : 0, inbox: !!inCh, rival: (D.getElementById('rlRival') || {}).textContent || '' }) }, api);
})(typeof window !== 'undefined' ? window : null);
