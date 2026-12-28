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
   Pure helpers (room, inbox, here, wkey, fresh) are tested in tests/ride-lobby-20261222.test.cjs.

   27 Dec 2026, after the first try on two real iPhones (the owner: "Multi player frozen when playing with someone else & we still
   don't see the other playing whiles playing against each other fix that"). What was wrong, and what this file does now:
   - Each phone ran its own 3-second countdown from the moment IT saw the other, then asked the ride to start and asked again every
     0.8 s for up to 16 s without a word. Now the two agree through the room: each says whether it can start (hi), the phone whose
     account sorts first sets the start and tells the other how far off it is (go, repeated; the other counts from the message's
     arrival, never from the two clocks), and both show the same number and start in the same frame. The stream is made while you
     wait (LowiStreamRide.ready), under the room, on Home.
   - A phone that cannot start (reduced motion, Calm mode, no 3D) says so in words at once, and the other phone is told.
   - The friend was only drawn once their picture had been made, which often never happened, and then only when ahead of you.
     Now each phone sends its companion's look (the code its profile already publishes) and the ride shows a stand-in in their
     colour from the first second until the picture is here (stream-ride.js rival). A place is sent as numbers only (rivalAt).
   - The chip says who it is, their light and how far ahead or behind they are, or that they finished, left or have no signal.
   - The room stays through the end: when one finishes the other is told at once (done), so both end cards say who won.
   - Nothing is sent while the room is not connected (the library would post each message over HTTP instead, five a second).
   - Your own channel is listened on as soon as your account is live (it was 7 s after the app opened, then once a minute).
   The rules of the start are pure (host, startAt, count, gap, cleanHi, cleanDone): tests/race-live-20261227.test.cjs.
   Two phones, a stand-in server: tests/race-two-phones-live.cjs. */
(function (root) {
    'use strict';
    const MIN = 60000, COUNT = 3, PING_MS = 8000, FRESH_MS = 30000, SEND_MS = 200;   /* your place goes out five times a second */
    const PING_FAST = 2500, PING_FAST_FOR = 30000;   /* the first half minute in the room the friend's phone is told more often */
    /* 28 Dec 2026, the slow network (600 ms each way: the two starts were up to a second apart). OLD_MS 1500 -> 2500: a first word that
       is 1.5 s late is a slow network, not an old app (an old app's own 3 seconds are still met). LAG_MAX 400 -> 1000: the way between
       the phones is measured before the countdown now (ECHO_MAX quick answers to "hi"), so all of it is taken off, up to a second */
    const V = 2, TICK_MS = 250, GO_MS = 250, HI_MS = 1000, OLD_MS = 2500, READY_MS = 20000, PIC_MS = 2500, LAG_MAX = 1000, ECHO_MAX = 2, STAY_MS = 150000, NEAR = 6;
    const ok = s => String(s || '').toLowerCase().replace(/[^0-9a-z-]/g, '').slice(0, 64);
    /* the same name on both phones: the stream, its minute and the two people in a fixed order */
    const room = (seed, at, a, b) => 'lowi-race-' + Math.round(+seed || 0).toString(36) + '-' + Math.round((+at || 0) / MIN).toString(36) + '-' + [ok(a), ok(b)].sort().join('-');
    const inbox = uid => 'lowi-race-in-' + ok(uid);
    /* a presence state ({ key: [metas] }) -> is that person in the room */
    const here = (state, uid) => { const v = state && state[ok(uid)]; return !!(v && v.length); };
    const wkey = (seed, at, from) => Math.round(+seed || 0) + '.' + Math.round((+at || 0) / MIN) + '.' + ok(from);
    const fresh = (t, now) => t > 0 && now - t >= 0 && now - t < FRESH_MS;
    /* ---- the start, agreed through the room (27 Dec 2026) ---- */
    /* who sets the start: the one whose account sorts first, the same answer on both phones */
    const host = (mine, theirs) => ok(mine) < ok(theirs);
    /* the other phone's start on ITS own clock, never from the two clocks: each message says "in ms from now" as it leaves, so the
       start is its arrival plus that. Of several messages the earliest answer wins (startRaw: the one that was held up least on
       the way), and the way itself is taken off (startAt: lag is half the measured way there and back, as the first phone last
       measured it) */
    const startRaw = (prev, arrival, inMs) => { const e = arrival + Math.max(0, Math.min(10000, +inMs || 0)); return prev > 0 ? Math.min(prev, e) : e; };
    const startAt = (raw, lag) => raw - Math.max(0, Math.min(LAG_MAX, +lag || 0));
    /* the number both phones show */
    const count = (at, now) => Math.max(1, Math.min(COUNT, Math.ceil((at - now) / 1000)));
    /* their metres minus yours -> who is ahead, and by how much. was: what it said before ('side', 'ahead', 'behind'): the words
       change a little later than the line is crossed, so they do not flicker when you ride level */
    const gap = (mine, theirs, was) => { const d = theirs - mine, m = Math.round(Math.abs(d)), near = was === 'side' ? NEAR + 3 : was ? NEAR - 2 : NEAR; return Math.abs(d) <= near ? { k: 'side', m: 0 } : { k: d > 0 ? 'ahead' : 'behind', m }; };
    /* what the other phone says about itself: r 0 getting ready, 1 ready, 2 cannot start (why); c its companion's look, lv its level */
    const cleanHi = p => { if (!p || typeof p !== 'object' || !(p.v >= 2)) return null; const r = p.r | 0, ms = x => (x > 0 && x < 1e15 ? Math.round(x) : 0);
        return { v: p.v | 0, r: r === 1 ? 1 : r === 2 ? 2 : 0, why: typeof p.why === 'string' ? p.why.replace(/[^a-z]/g, '').slice(0, 12) : '', c: typeof p.c === 'string' && p.c.length <= 240 ? p.c : '', lv: p.lv >= 1 && p.lv <= 99 ? p.lv | 0 : 0,
            t: ms(p.t), e: ms(p.e), d: p.d >= 0 && p.d < 600000 ? Math.round(p.d) : -1 }; };
    /* half the way there and back, from my own stamp that came back and how long the other phone held it; -1 = not a measure */
    const half = (now, e, d) => { const h = (now - e - d) / 2; return e > 0 && d >= 0 && h >= 0 && h < 5000 ? h : -1; };
    /* which measure of the way the second phone takes off: the smaller of the two that are known */
    const lagOf = (theirs, mine) => (theirs > 0 && mine > 0 ? Math.min(theirs, mine) : theirs > 0 ? theirs : mine > 0 ? mine : 0);
    /* their finished ride */
    const cleanDone = p => { if (!p || typeof p !== 'object' || !(p.s >= 0) || !(p.s <= 1e7) || !isFinite(p.s)) return null;
        return { score: Math.round(p.s), st: Math.max(0, Math.min(3, Math.round(+p.st) || 0)), time: Math.max(0, Math.min(36000, +p.time || 0)) }; };
    const api = { COUNT, room, inbox, here, wkey, fresh, V, OLD_MS, READY_MS, LAG_MAX, ECHO_MAX, host, startRaw, startAt, count, gap, cleanHi, cleanDone, half, lagOf };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (!root || !root.document) return;

    const W = root, D = W.document, H = D.documentElement;
    if (W.LowiRideLobby) return;
    const lang = () => { try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const me = () => { try { const x = W.LOWI_CLOUD_X, st = x && x.state && x.state(); return (st && st.live && st.uid) || ''; } catch (e) { return ''; } };
    const myName = () => { try { const u = W.LowiHost && W.LowiHost.user && W.LowiHost.user(); return String((u && u.name) || '').trim().slice(0, 40); } catch (e) { return ''; } };
    const client = async () => { const x = W.LOWI_CLOUD_X; if (!x || !x.client || !me()) return null; try { const sb = await x.client(); return sb && typeof sb.channel === 'function' ? sb : null; } catch (e) { return null; } };
    const SR = () => W.LowiStreamRide;
    const now = () => performance.now();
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
        rival: (s) => n + ' ' + s, done: T('finished', 'fertig', 'terminó'), ahead: T('ahead', 'vorn', 'delante'), behind: T('behind', 'hinten', 'detrás'),
        /* 27 Dec 2026 */
        side: T('side by side', 'gleichauf', 'a la par'), gone: T('left the race', 'hat das Rennen verlassen', 'dejó la carrera'), mute: T('no signal', 'kein Signal', 'sin señal'), fail: T('could not start', 'konnte nicht starten', 'no pudo empezar'),
        ready: T('Getting the stream ready…', 'Der Strom wird vorbereitet…', 'Preparando la corriente…'),
        peerWait: T(n + ' is getting ready…', n + ' macht sich bereit…', n + ' se está preparando…'),
        cant: T('This phone cannot start the game', 'Dieses Handy kann das Spiel nicht starten', 'Este teléfono no puede iniciar el juego'),
        peerCant: T(n + '\'s phone cannot start the game right now.', 'Das Handy von ' + n + ' kann das Spiel gerade nicht starten.', 'El teléfono de ' + n + ' no puede iniciar el juego ahora.'),
        light: T('light', 'Licht', 'luz')
    });
    /* again: called each time the room is joined anew (the connection came back) */
    function sub(ch, again) { return new Promise(res => { let done = false; const t = setTimeout(() => { if (!done) { done = true; res(false); } }, 9000);
        try { ch.subscribe(s => { if (done) { if (s === 'SUBSCRIBED' && again) { try { again(); } catch (e) { } } return; } if (s === 'SUBSCRIBED') { done = true; clearTimeout(t); res(true); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { done = true; clearTimeout(t); res(false); } }); } catch (e) { done = true; clearTimeout(t); res(false); } }); }
    const drop = (sb, ch) => { if (!ch || !sb) return; try { ch.untrack && ch.untrack(); } catch (e) { } try { sb.removeChannel(ch); } catch (e) { } };
    /* the room is connected right now. Sending into a room that is not would make the library post the message over HTTP instead,
       one request per message */
    const up = ch => { try { if (!ch) return false; const a = ch.channelAdapter; return a && typeof a.canPush === 'function' ? !!a.canPush() : ch.state === 'joined'; } catch (e) { return false; } };
    const send = (ch, event, payload) => { if (!up(ch)) return false; try { Promise.resolve(ch.send({ type: 'broadcast', event, payload })).catch(() => { }); return true; } catch (e) { return false; } };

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
    /* 27 Dec 2026: as soon as the account is live (it was one try 7 s after the app opened, then once a minute: an account that
       went live a moment later heard nothing for a minute, and the friend sat alone in the room) */
    { let n = 0; const t = setInterval(() => { if (inCh || ++n > 120) { clearInterval(t); return; } if (!D.hidden && me()) listen(); }, 1500); }
    setInterval(() => { if (!D.hidden) listen(); }, 60000);
    const waiting = r => !!(r && r.with && r.with.uid && fresh(waits[wkey(r.seed, r.at, r.with.uid)] || 0, Date.now()));

    /* ---------- the room ---------- */
    let L = null;   /* { r, cb, sb, ch, out, page, state: 'conn'|'wait'|'count'|'off'|'ride', n, hT, pT, sT, me: { r, why }, peer: { v, r, why }, startAt, ... } */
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
            '#rlPage.cant .rl-you .rl-face{box-shadow:inset 0 0 0 2px rgba(255,214,150,.75)}#rlPage.cant .rl-you .rl-st,#rlPage.pcant .rl-them .rl-st{color:#ffd696}#rlPage.pcant .rl-them .rl-face{box-shadow:inset 0 0 0 2px rgba(255,214,150,.75)}' +
            /* the friend in your ride: their face, their name, their light, and how far ahead or behind they are */
            '#rlRival{position:fixed;z-index:100140;left:50%;top:calc(env(safe-area-inset-top,0px) + 100px);transform:translateX(-50%);box-sizing:border-box;max-width:calc(100vw - 28px);height:40px;padding:0 14px 0 5px;border-radius:99px;pointer-events:none;display:flex;align-items:center;gap:8px;white-space:nowrap;font:700 15px/1.2 -apple-system,system-ui,sans-serif;color:#eaffff;background:rgba(8,30,38,.62);border:1px solid rgba(94,234,212,.38);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-variant-numeric:tabular-nums}' +
            '#rlRival[hidden]{display:none}#rlRival .rl-cf{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;overflow:hidden;font-size:14px;color:#fff;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.34),rgba(255,255,255,.08));box-shadow:inset 0 0 0 1.5px var(--c,#5eead4)}#rlRival .rl-cf svg{width:88%;height:88%;display:block;overflow:visible}' +
            '#rlRival .rl-cn{min-width:0;overflow:hidden;text-overflow:ellipsis}' +
            '#rlRival .rl-cl{flex:none;display:flex;align-items:center;gap:4px;color:#ffe7a6}#rlRival .rl-cl svg{width:14px;height:14px;fill:#ffe7a6}' +
            '#rlRival .rl-cg{flex:none;padding-left:8px;border-left:1px solid rgba(255,255,255,.28);font-weight:600;color:#cfeeff}#rlRival .rl-cg:empty{display:none}' +
            '#rlRival.ahead .rl-cg{color:#ffd696}#rlRival.behind .rl-cg{color:#9ff6c8}#rlRival.off{border-color:rgba(255,255,255,.3)}#rlRival.off .rl-cg{color:#e3edf5}#rlRival.off .rl-cf{opacity:.6}' +
            '#rlSay{position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
            '@media (prefers-reduced-motion:reduce){#rlPage .rl-p.out .rl-face{animation:none}#rlPage .rl-face{transition:none}}';
        (D.head || H).appendChild(s);
    }
    function face(el, uid, name, tag) {
        try { const c = W.LowiCommunity, col = c && c.colorOf && c.colorOf(uid); if (col && /^[#a-z0-9(),.% -]+$/i.test(col)) el.style.setProperty('--c', col);
            const svg = c && c.face ? c.face(uid, tag) : ''; if (svg) { el.innerHTML = svg; return; } } catch (e) { }
        el.textContent = (String(name || '?').charAt(0) || '?').toUpperCase();
    }
    const words = y => { try { const sr = SR(); return sr && sr.words ? sr.words(y) : ''; } catch (e) { return ''; } };
    function paint() {
        if (!L || !L.page) return; const p = L.page, n = L.r.with.name || T('your friend', 'dein Freund', 'tu amigo'), t = tx(n), inn = L.state === 'count';
        const both = !!L.bothAt, mine2 = L.me.r === 2, peer2 = both && L.peer.r === 2;
        p.h.textContent = t.title; p.youN.textContent = t.you; p.youS.textContent = t.inRoom; p.themN.textContent = n;
        p.them.classList.toggle('out', !both); p.themS.textContent = both ? t.inRoom : t.out;
        p.root.classList.toggle('cant', mine2); p.root.classList.toggle('pcant', peer2 && !mine2);
        let a = '', b = '';
        if (mine2) { a = t.cant; b = words(L.me.why); }                                   /* this phone cannot: why, and what to do */
        else if (L.state === 'conn') { a = t.conn; }
        else if (L.state === 'off') { a = t.wait; b = t.off; }
        else if (inn) { a = t.both; b = t.bothS; }
        else if (peer2) { a = t.peerCant; b = t.aloneS; }                                 /* the other phone said it cannot */
        else if (both) { a = t.both; b = L.me.r === 0 ? t.ready : L.peer.v && L.peer.r === 0 ? t.peerWait : t.ready; }
        else { a = (L.left ? t.left + ' ' : '') + t.wait; b = t.waitS; }
        p.t.textContent = a; p.s.textContent = b;
        p.num.textContent = inn ? String(L.n) : ''; p.num.setAttribute('aria-label', inn ? String(L.n) : '');
        p.alone.textContent = t.alone; p.as.textContent = t.aloneS; p.alone.hidden = inn || mine2; p.as.hidden = inn || mine2 || peer2; p.back.setAttribute('aria-label', t.back);
    }
    /* can this phone start: 1 yes, 0 in a moment (the world is loading, the app is not in front), 2 no (why). While it can, what the
       start needs is made now (LowiStreamRide.ready), so that at zero the ride begins in that very frame */
    function mine(l) {
        const sr = SR(); if (!sr || !sr.why) return { r: 1, why: '' };
        if (D.hidden) return { r: 0, why: 'away' };
        let y = ''; try { y = sr.ready ? sr.ready(l.r.seed) : sr.why(); } catch (e) { y = 'loading'; }
        /* their picture is being drawn right now (it takes a moment of this phone's whole attention): the countdown waits for it,
           a little, so that nothing heavy happens while it runs */
        if (!y) { l.notAt = 0; return l.pk && !l.img && now() - l.pkAt < PIC_MS ? { r: 0, why: 'pic' } : { r: 1, why: '' }; }
        if (!sr.waits || sr.waits(y)) { if (!l.notAt) l.notAt = now(); return now() - l.notAt < READY_MS ? { r: 0, why: y } : { r: 2, why: 'later' }; }
        return { r: 2, why: y };
    }
    /* what this phone says about itself: whether it can start, and its companion's look (the code its profile already publishes) */
    /* lean: a quick answer that only measures the way (no look: the full word goes out once a second anyway).
       t = my clock as this leaves, e = the other phone's last t, d = how long I held it: with e and d back, the other phone knows
       the way there and back without the two clocks ever being compared */
    function hi(l, lean) {
        if (!l.ch) return; const t = now(); l.hiAt = t; let c = '', lv = 0;
        if (!lean) { try { const co = W.LowiCompanion; c = String((co && co.look && co.look()) || '').slice(0, 240); } catch (e) { c = ''; }
            try { const P = W.LowiPortrait; lv = (P && P.mine && P.mine().level) | 0; } catch (e) { lv = 0; } }
        const p = { v: V, r: l.me.r, why: l.me.why, c, lv, t: Math.round(t) };
        if (l.pt > 0) { p.e = l.pt; p.d = Math.round(t - l.pAt); }
        l.mt.push(p.t); if (l.mt.length > 8) l.mt.shift();
        send(l.ch, 'hi', p);
    }
    function way(l, h) { if (h >= 0) l.lag = l.lag > 0 ? Math.min(l.lag, h) : h; }
    /* the friend's companion: which picture to ask for, and their colour for the stand-in until it is here */
    function lookOf(l, code, lv) {
        try {
            const P = W.LowiPortrait, K = W.LowiCompanionCore, g = code && K && K.decode ? K.decode(code) : null; if (!g) return;
            if (typeof g.a === 'string' && /^#[0-9a-f]{6}$/i.test(g.a)) l.col = g.a;
            if (!P || !P.svg) return;
            const html = P.svg(g, 'rlth', lv > 0 ? { level: lv } : undefined), m = /data-lp-k="([^"]+)"/.exec(html); if (!m || m[1] === l.pk) return;
            l.pk = m[1]; l.img = null; l.pkAt = now(); if (P.ask) P.ask(l.pk);
            if (l.page) { const el = l.page.root.querySelector('.rl-them .rl-face'); if (el) el.innerHTML = html; }
            l.faceHTML = html;
        } catch (e) { }
    }
    /* their picture, once it has been drawn (the world draws it while you wait; it cannot while the ride has the 3D picture) */
    function pic(l) {
        if (l.img || !l.pk || l.pb) return;
        try {
            const P = W.LowiPortrait, u = P && (P.snapBig ? P.snapBig(l.pk) : P.snap(l.pk)); if (typeof u !== 'string' || u.indexOf('data:') !== 0) return;
            const k = l.pk, im = new Image(); l.pb = true;
            im.onload = () => { l.pb = false; if (l.pk !== k) return; try { const cv = D.createElement('canvas'), h = 256, w = Math.max(8, Math.round(h * im.width / im.height)); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); l.img = cv; if (L === l && l.state === 'ride') SR().rival({ img: cv }); } catch (e) { } };
            im.onerror = () => { l.pb = false; };
            im.src = u;
        } catch (e) { l.pb = false; }
    }
    function stopTick() { if (L && L.hT) { clearInterval(L.hT); L.hT = 0; } if (L && L.zT) { clearTimeout(L.zT); L.zT = 0; } }
    const stopCount = stopTick;
    function present(l) { let st = null; try { st = l.ch.presenceState(); } catch (e) { st = null; } return here(st, l.r.with.uid); }
    /* before the ride, four times a second: who is here, who can start, and the start itself */
    function tick() {
        const l = L; if (!l || !l.ch || (l.state !== 'wait' && l.state !== 'count')) return;
        const t = now(), m = mine(l), both = present(l); let ch = false;
        if (m.r !== l.me.r || m.why !== l.me.why) { l.me = m; ch = true; hi(l); }
        pic(l);
        if (both && !l.bothAt) { l.bothAt = t; l.left = false; ch = true; hi(l); }
        if (!both && l.bothAt) { l.bothAt = 0; l.left = true; l.peer = { v: 0, r: 0, why: '' }; l.startAt = 0; l.old = false; ch = true; }
        if (both) {
            if (t - l.hiAt >= HI_MS && (!l.startAt || l.old)) hi(l);
            /* no word from the other phone: an app from before 27 Dec, which counts its own 3 s from when it saw us both. Follow it.
               (Or its word was lost: this phone keeps saying hi and go, so a phone that does speak still ends up on one start) */
            if (!l.peer.v && !l.startAt && t - l.bothAt > OLD_MS && l.me.r === 1) { l.old = true; l.goId = (l.goId | 0) + 1; l.goAt = 0; l.startAt = Math.max(l.bothAt + COUNT * 1000, t + 400); ch = true; }
            if (l.peer.v && l.host) {
                const can = l.me.r === 1 && l.peer.r === 1;
                if (!l.startAt && can) { l.goId = (l.goId | 0) + 1; l.startAt = t + COUNT * 1000 + 250; l.goAt = 0; ch = true; }
                else if (l.startAt && !can && !l.old) { l.startAt = 0; send(l.ch, 'stop', { id: l.goId }); ch = true; }
            }
            /* the start goes out again and again until zero */
            if (l.host && l.startAt && t - l.goAt >= GO_MS - 20) { l.goAt = t; const t2 = now(); send(l.ch, 'go', { id: l.goId, in: Math.round(l.startAt - t2), t: Math.round(t2), lag: Math.round(l.lag) || 0 }); }
            if (l.startAt && l.me.r !== 1) { l.startAt = 0; ch = true; }   /* this phone cannot start after all: its "hi" has told the other */
        }
        const st = l.startAt ? 'count' : 'wait', n = l.startAt ? count(l.startAt, t) : COUNT;
        if (st !== l.state || n !== l.n) { l.state = st; l.n = n; ch = true; }
        if (l.startAt && t >= l.startAt - 2) { go(true); return; }
        /* zero is the next thing: its own timer, to the millisecond (the tick alone would be up to a quarter second late) */
        if (l.startAt && !l.zT && l.startAt - t < TICK_MS + 60) l.zT = setTimeout(() => { l.zT = 0; if (L === l) tick(); }, Math.max(0, l.startAt - t));
        if (ch) paint();
    }
    /* presence changed: the same check at once (the tick would see it a moment later) */
    function onSync() { tick(); }
    /* the other phone speaks */
    function onHi(l, p) {
        const h = cleanHi(p); if (!h || l.state === 'ride') return;
        const t = now(), first = !l.peer.v; l.peer = { v: h.v, r: h.r, why: h.why };
        if (l.old) { l.old = false; l.startAt = 0; }   /* it does speak: the agreed start after all */
        if (l.mt.indexOf(h.e) >= 0) way(l, half(t, h.e, h.d));   /* my own stamp came back: the way between the two phones */
        const fresh = h.t > 0 && h.t !== l.pt; if (h.t > 0) { l.pt = h.t; l.pAt = t; }
        if (h.c) lookOf(l, h.c, h.lv);
        if (first) hi(l);   /* it may have joined after my first word */
        else if (fresh && !l.startAt && l.echo < ECHO_MAX) { l.echo++; hi(l, true); }   /* a quick answer, so the way is known before the countdown */
        tick(); paint();
    }
    function onGo(l, p) {
        if (!p || l.host || l.state === 'ride' || !(p.id >= 1) || !(p.in >= 0)) return;
        if (!l.peer.v) l.peer = { v: V, r: 1, why: '' };
        l.old = false;
        if (l.me.r !== 1) return;
        l.raw = startRaw(l.goId === p.id ? l.raw : 0, now(), p.in); l.goId = p.id; l.startAt = startAt(l.raw, lagOf(+p.lag, l.lag));
        if (l.zT) { clearTimeout(l.zT); l.zT = 0; }
        send(l.ch, 'ack', { id: p.id, t: p.t });
        tick();
    }
    function onAck(l, p) { if (!p || !l.host || p.id !== l.goId || !(p.t > 0)) return; way(l, half(now(), p.t, 0)); }
    function onStop(l, p) { if (l.host || l.state === 'ride' || !p || p.id !== l.goId) return; l.startAt = 0; tick(); paint(); }
    function ping(gone) { if (L && L.out) send(L.out, 'wait', { seed: L.r.seed, at: L.r.at, from: me(), name: myName(), gone: !!gone }); }

    /* ---------- the friend in your ride: the chip ---------- */
    const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6-2.6 7.9-2.6-7.9-7.9-2.6 7.9-2.6z"/></svg>';
    let CH = null;   /* the chip's own nodes and what they show (nothing is made or written when nothing changed) */
    function rivalOff() { if (CH) { CH.el.remove(); CH.say.remove(); CH = null; } const el = D.getElementById('rlRival'); if (el) el.remove(); }
    function chip(l) {
        if (CH && CH.el.isConnected) return CH;
        const el = D.createElement('div'); el.id = 'rlRival'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-noi18n', '');
        el.innerHTML = '<span class="rl-cf"></span><span class="rl-cn"></span><span class="rl-cl">' + STAR + '<span></span></span><span class="rl-cg"></span>';
        const say = D.createElement('div'); say.id = 'rlSay'; say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite'); say.setAttribute('data-noi18n', '');
        D.body.appendChild(el); D.body.appendChild(say);
        const f = el.querySelector('.rl-cf'); if (l.faceHTML) f.innerHTML = l.faceHTML; else face(f, l.r.with.uid, l.r.with.name, 'rlch');
        if (l.col) f.style.setProperty('--c', l.col);
        el.querySelector('.rl-cn').textContent = l.r.with.name || '';
        CH = { el, say, n: el.querySelector('.rl-cl span'), g: el.querySelector('.rl-cg'), sv: -1, gv: '', cls: '', said: '', saidAt: 0 };
        return CH;
    }
    /* what the chip says: where they are (ahead, behind, side by side), or that they finished, left, could not start or are not
       heard. md: my own metres. Written only when it changed */
    function chipSet(l, md) {
        if (l.fin) { if (CH) CH.el.hidden = true; return; }
        const c = chip(l), n = l.r.with.name || '', t = tx(n), k = l.theirs || l.over ? 'done' : l.gone; c.el.hidden = false;
        let g = '', cls = k ? 'off' : '';
        if (k) g = t[k] || '';
        else if (l.td >= 0 && md >= 0) { const x = gap(md, l.td, c.cls); g = x.k === 'side' ? t.side : x.m + ' m ' + t[x.k]; cls = x.k; }
        const s = Math.round(l.ts) || 0;
        if (s !== c.sv) { c.sv = s; c.n.textContent = String(s); }
        if (g !== c.gv) { c.gv = g; c.g.textContent = g; }
        if (cls !== c.cls) { c.cls = cls; c.el.className = cls; }
        /* for a screen reader: only what changes rarely (who leads, finished, left, no signal), never the numbers */
        const w = k ? n + ' ' + g : cls === 'ahead' || cls === 'behind' ? n + ' ' + t[cls] : '', tn = now();
        if (w && w !== c.said && (k || tn - c.saidAt > 5000)) { c.said = w; c.saidAt = tn; c.say.textContent = w; }
    }
    /* their place, five times a second: numbers into the ride and nothing else (the chip is written by the ride's own tick) */
    function rival(p) {
        const l = L; if (!l || !p || !(p.s >= 0) || p.s > 1e7) return;
        /* still in the room, and the other phone is already riding (its start was not heard here): this phone starts now instead of
           waiting in a room the other has left */
        if ((l.state === 'wait' || l.state === 'count') && l.ch && l.bothAt && l.me.r === 1 && !p.done) { go(true); return; }
        if (l.state !== 'ride') return;
        l.ts = +p.s; l.lightAt = now(); if (l.gone === 'mute') l.gone = '';
        /* 22 Dec 2026: the friend is in your ride (stream-ride.js rival): where their phone says they are, and whether that is ahead */
        if (p.d >= 0) { l.td = +p.d; try { SR().rivalAt(+p.d, p.k | 0, +p.th || 0, +p.h || 0, +p.v || 0); } catch (e) { } }
        /* finished: with its time it is their result; an app from before 27 Dec says only that it finished */
        if (p.done && !l.theirs) { if (p.time > 0) theirs(l, { s: p.s, st: p.st, time: p.time });
            /* 28 Dec 2026: it finished after me and will say no more here, so the room has done its work (it stayed open 150 s, and the
               end card said "still playing" all that time); its result comes from the server (ride-race.js asks once the room is closed) */
            else if (!l.over) { l.over = true; if (l.fin) setTimeout(() => { if (L === l) end(); }, 1500); } }
    }
    /* their finished ride: kept for the end card on this phone at once (ride-race.js) */
    function theirs(l, p) {
        const v = cleanDone(p); if (!v || l.theirs) return; l.theirs = v; l.ts = v.score;
        try { W.dispatchEvent(new CustomEvent('lowi:race-result', { detail: { id: l.r.id, seed: l.r.seed, at: l.r.at, uid: l.r.with.uid, score: v.score, st: v.st, time: v.time } })); } catch (e) { }
        if (l.fin) setTimeout(() => { if (L === l) end(); }, 1500);   /* both have finished: the room has done its work */
    }
    function onBye(l, p) { if (l.state !== 'ride' || l.theirs) return; l.gone = p && p.why === 'fail' ? 'fail' : 'gone'; try { SR().rival(null); } catch (e) { } if (l.fin) end(); }
    /* the ride starts: together (both in the room) or alone. The room stays connected through a shared ride for the live light */
    let zeroAt = 0;   /* when this phone's last start fired (the probe: two phones compare) */
    function go(together) {
        if (!L) return; const l = L, cb = l.cb; stopCount(); zeroAt = Date.now(); if (l.pT) { clearInterval(l.pT); l.pT = 0; }
        if (l.page) { l.page.root.remove(); l.page = null; }
        if (l.out) { if (!together) ping(true); drop(l.sb, l.out); l.out = null; }
        if (!together || !l.ch) { if (l.ch && l.bothAt) send(l.ch, 'bye', { why: 'alone' }); end(); } else {
            l.state = 'ride'; l.t0 = now(); l.ts = 0; l.td = -1; l.lightAt = 0; l.gone = ''; let seenOn = false, shown = false, n = 0;
            const sr = SR(), nm = l.r.with.name || '';
            /* someone to see from the first frame: their picture, or the stand-in in their colour, with their name, at the start
               line beside you (both phones start on one line at one moment, so that is where they are) */
            try { shown = !!sr.rival({ img: l.img || null, name: nm, col: l.col || '', start: true }); } catch (e) { }
            l.sT = setInterval(() => { if (L !== l) return; const t = now(); let q = null; try { q = sr.pos(); } catch (e) { q = null; }
                n++;
                if (q) {
                    seenOn = true;
                    if (!shown) { try { shown = !!sr.rival({ img: l.img || null, name: nm, col: l.col || '', start: true }); } catch (e) { } }   /* the ride was only made now */
                    /* until their first place arrives they are beside you */
                    if (shown && !l.lightAt && !l.gone && t - l.t0 < 2500) { l.td = q.d; try { sr.rivalAt(q.d, 0, 0, 0, q.mode === 'ride' ? q.v : 0); } catch (e) { } }
                    if (!l.img && n % 5 === 0) pic(l);
                    if (!l.fin && q.score >= 0) send(l.ch, 'light', { s: q.score, d: q.d, k: q.k, th: q.th, h: q.h, v: q.mode === 'ride' ? q.v : 0 });
                    if (l.fin && q.mode !== 'end') { end(); return; }                          /* Again: a new ride, on its own */
                    /* not heard for a while (also: never heard): the chip says so instead of standing still */
                    if (!l.fin && !l.theirs && !l.over && !l.gone && t - (l.lightAt || l.t0) > 3500) { l.gone = 'mute'; l.td = -1; }
                    if (n % 2 === 0) chipSet(l, q.d);
                    if (l.fin && l.done3 < 3 && t - l.finAt > l.done3 * 700) { l.done3++; send(l.ch, 'done', l.res); }
                    if (l.fin && t - l.finAt > STAY_MS) { end(); return; }
                }
                else if (seenOn) { if (!l.fin) send(l.ch, 'bye', { why: 'gone' }); end(); }       /* the ride left (the X, Back from the end card) */
                else if (t - l.t0 > 12000) { send(l.ch, 'bye', { why: 'fail' }); end(); }         /* it never began: the other phone is told */
            }, SEND_MS);
        }
        try { cb && cb.go && cb.go(!!together); } catch (e) { }
    }
    function end() { if (!L) return; const l = L; L = null; if (l.hT) clearInterval(l.hT); if (l.zT) clearTimeout(l.zT); if (l.pT) clearInterval(l.pT); if (l.sT) clearInterval(l.sT); if (l.page) l.page.root.remove(); drop(l.sb, l.out); drop(l.sb, l.ch); rivalOff(); try { W.LowiStreamRide.rival(null); } catch (e) { } try { W.dispatchEvent(new CustomEvent('lowi:race-room', { detail: { open: false } })); } catch (e) { } }
    /* Back: one step. The room goes, the screen under it is the one you came from (the tab too) */
    function leave() {
        if (!L) return; const l = L, cb = l.cb;
        if (l.state !== 'ride') { ping(true); if (l.ch && l.bothAt) send(l.ch, 'bye', { why: 'room' }); }
        end();
        try { if (l.tab && l.tab !== 'home' && typeof W.goTab === 'function') W.goTab(l.tab); } catch (e) { }
        try { cb && cb.back && cb.back(); } catch (e) { }
    }
    /* my ride finished: the other phone is told (three times, in case one is lost) and the room stays for their finish. The X: gone */
    W.addEventListener('lowi:ride-finish', e => {
        const l = L; if (!l || l.state !== 'ride' || l.fin) return; const d = e && e.detail;
        if (!d || d.quit || !(d.score >= 0)) { if (l.ch) send(l.ch, 'bye', { why: 'gone' }); end(); return; }
        l.fin = true; l.finAt = now(); l.done3 = 1; l.res = { s: d.score, st: d.st, time: d.time };
        send(l.ch, 'light', { s: d.score, done: true, st: d.st, time: d.time }); send(l.ch, 'done', l.res);
        if (CH) CH.el.hidden = true;
        if (l.theirs || l.over || l.gone === 'gone' || l.gone === 'fail') setTimeout(() => { if (L === l) end(); }, 1500);
    });
    /* the 3D picture went away mid-ride (stream-ride.js lostIt): the other phone is told */
    W.addEventListener('lowi:ride-lost', () => { const l = L; if (!l || l.state !== 'ride') return; if (l.ch && !l.fin) send(l.ch, 'bye', { why: 'gone' }); end(); });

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
        const l = L = { r, cb, sb: null, ch: null, out: null, page, state: 'conn', n: COUNT, hT: 0, pT: 0, sT: 0, left: false, img: null, col: '', pk: '', pkAt: 0, pb: false, faceHTML: '', tab: '',
            host: host(u, r.with.uid), me: { r: 0, why: '' }, peer: { v: 0, r: 0, why: '' }, bothAt: 0, startAt: 0, raw: 0, zT: 0, goId: 0, goAt: 0, lag: 0, hiAt: 0, notAt: 0, old: false, pt: 0, pAt: 0, mt: [], echo: 0,
            t0: 0, ts: 0, td: -1, lightAt: 0, gone: '', over: false, fin: false, finAt: 0, done3: 0, res: null, theirs: null };
        /* the ride is on Home: Home comes up under the room now (not at zero), and a ride that is still out comes home first */
        try { const at = D.querySelector('.tab.active'); l.tab = at && at.id ? at.id.replace(/^tab-/, '') : ''; if (l.tab && l.tab !== 'home' && typeof W.goTab === 'function') W.goTab('home'); } catch (e) { }
        try { const sr = SR(); if (sr && sr.look && sr.look().on && sr.exit) sr.exit(); } catch (e) { }
        l.me = mine(l);
        /* the look this phone already knows of the friend (companion.js friendLooks); their own word (hi) replaces it */
        try { const co = W.LowiCompanion, lk = co && co.friendLooks && co.friendLooks()[r.with.uid]; if (lk) lookOf(l, lk, 0); } catch (e) { }
        try { if (!l.col) { const c = W.LowiCommunity, col = c && c.colorOf && c.colorOf(r.with.uid); if (col && /^#[0-9a-f]{6}$/i.test(col)) l.col = col; } } catch (e) { }
        paint(); try { page.back.focus({ preventScroll: true }); } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:race-room', { detail: { open: true } })); } catch (e) { }
        (async () => {
            const sb = await client(); if (L !== l) return;
            if (!sb) { l.state = 'off'; paint(); return; }
            l.sb = sb;
            const ch = sb.channel(room(r.seed, r.at, u, r.with.uid), { config: { presence: { key: ok(u) }, broadcast: { self: false } } });
            const mineCh = () => L === l && l.ch === ch;
            ch.on('presence', { event: 'sync' }, () => { if (mineCh()) onSync(); })
              .on('broadcast', { event: 'light' }, m => { if (L === l) rival(m && m.payload); })
              .on('broadcast', { event: 'hi' }, m => { if (mineCh()) onHi(l, m && m.payload); })
              .on('broadcast', { event: 'go' }, m => { if (mineCh()) onGo(l, m && m.payload); })
              .on('broadcast', { event: 'ack' }, m => { if (mineCh()) onAck(l, m && m.payload); })
              .on('broadcast', { event: 'stop' }, m => { if (mineCh()) onStop(l, m && m.payload); })
              .on('broadcast', { event: 'done' }, m => { if (mineCh()) theirs(l, m && m.payload); })
              .on('broadcast', { event: 'bye' }, m => { if (mineCh()) onBye(l, m && m.payload); });
            /* joined again after the connection came back: in the room again, and the other phone hears where this one stands */
            const good = await sub(ch, () => { if (!mineCh()) return; try { Promise.resolve(ch.track({ at: Date.now() })).catch(() => { }); } catch (e) { } if (l.state !== 'ride') hi(l); });
            if (L !== l) { drop(sb, ch); return; }
            if (!good) { drop(sb, ch); l.state = 'off'; paint(); return; }
            l.ch = ch; l.state = 'wait'; paint();
            try { await ch.track({ at: Date.now() }); } catch (e) { }
            if (L !== l) return;
            l.hT = setInterval(tick, TICK_MS); onSync();
            /* tell the friend's phone, now and while I wait. A way to their phone that did not open is tried again (27 Dec 2026: it
               was tried once, and the friend then heard nothing until their app next read the races, up to two minutes later) */
            const tell = async () => {
                const out = sb.channel(inbox(r.with.uid), { config: { broadcast: { self: false } } });
                if (await sub(out) && L === l && l.state !== 'ride' && !l.out) { l.out = out; ping(false); return true; }
                drop(sb, out); return false;
            };
            let telling = true; await tell(); telling = false;
            if (L !== l || l.state === 'ride') return;
            /* again while I wait alone: every PING_FAST ms in the first half minute (a friend whose app opens a moment later hears it
               within seconds, not after 8), then every PING_MS */
            const t0 = now(); let last = t0;
            l.pT = setInterval(() => { if (L !== l || l.state !== 'wait' || l.bothAt) return; const t = now(); if (t - last < (t - t0 < PING_FAST_FOR ? PING_FAST : PING_MS) - 50) return; last = t;
                if (l.out) ping(false); else if (!telling) { telling = true; tell().then(() => { telling = false; }, () => { telling = false; }); } }, 500);
        })();
        return true;
    }
    W.LowiRideLobby = Object.assign({ open, leave, waiting, listen,
        /* is this race being ridden together right now, and is the friend still in it (ride-race.js: the end card's words) */
        live: id => !!(L && L.state === 'ride' && L.r && L.r.id === id && !L.theirs && !L.over && !L.gone),
        look: () => ({ open: !!(L && L.page), state: L ? L.state : '', n: L ? L.n : 0, inbox: !!inCh, rival: (D.getElementById('rlRival') || {}).textContent || '',
            zero: zeroAt, host: !!(L && L.host), me: L ? L.me.r : -1, peer: L ? L.peer.r : -1, peerV: L ? L.peer.v : 0, old: !!(L && L.old), lag: L ? Math.round(L.lag) : 0, startIn: L && L.startAt ? Math.round(L.startAt - now()) : 0,
            pic: !!(L && L.img), col: L ? L.col : '', gone: L ? L.gone : '', fin: !!(L && L.fin), theirs: L && L.theirs ? L.theirs.score : -1 }) }, api);
})(typeof window !== 'undefined' ? window : null);
