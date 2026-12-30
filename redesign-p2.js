/* LOWiSPIKE redesign Phases 2 to 5 (11 Dec 2026, Emmanuel's handoff for Claude Code, sections 2 to 6, after Phase 1 went live:
   "No, just keep going"). Runs only on top of Phase 1 (html.rd-p1, redesign-p1.js). Nothing is deleted; every old screen stays
   reachable, and each phase has its own switch.

   FLAGS (all ON for the live app): lowi.redesign.p2 chat panel, .p3 camera sheet, .p4 widget wardrobe, .p5 Community.
   Off on one phone: ?rdp2=0 (or rdp3 / rdp4 / rdp5), remembered; =1 turns it back on. ?redesign=0 turns Phase 1 and all of these off.

   Phase 2, chat (section 2): the Talk to Misty bar grows into ONE glass panel on Home (typing, dictation with a live level, answers),
     up to about 65% of the height, then it scrolls (swipe up for older messages). One continuous conversation, no chat list, kept on
     this phone (lowi.rd.chat.v1). Same AI and limits as the Misty chat (LowiAsk.call, supabase/functions/lowi-ai). A sent dictation
     shows as a voice pill (waveform, duration) with the transcript under it. A long answer pushes Misty up with "!", then she presses
     the panel back down after 3 s plus 1 s per 4 words (paused while you touch or scroll it); while an answer is read aloud (its speaker,
     14 Dec 2026) she waits for the end of the voice. While she thinks: her own "?" mark and a breathing glass orb, no spinner. Answers that used For
     You or the community get a source card (thumbnail, "From the For You page · name"). Short rotating food greetings at Home and
     playful lines after an action (jelly-talk.js tell). Gestures: two-finger tap during the ride takes Misty home (stream-ride.js exit).
     The full chat (lowi-ask.js) is untouched and still opens from Deep analyze links and Misty's other entrances.
   Phase 3, camera sheet (section 3): the camera button opens a sheet over the lower 60% with Misty above it: swipeable UPLOAD · PHOTO ·
     BARCODE replace the 6-button Scan chooser; food names are typed in the chat bar. The shutter hands over to the existing scan flows
     (openScanner 'lib' / 'photo' / 'live'), so the analysis, logging and sharing stay the tested ones. Misty celebrates a verdict.
   Phase 4, widget wardrobe (section 4): swipe down from the grab handle (or tap +) and the wardrobe drops in: Settings row, Feelings,
     Water, Fasting, Sleep, Move, Shopping list, Cookbook, Library, Kitchen, Creator. Each shows its value in place where the data is
     already on the phone, logs in place where an existing call does it (water), and expands into the existing door (water-door.js,
     fast-door.js, sleep-door.js, cycle-door.js, gym, fridge-kitchen.js, recipe-book.js, For You, Studio).
   Phase 5, Community (section 6): the For You tab leaves Community (it lives in the Library widget now); Circle stays hidden (Phase 1).

   TODO, NOT DECIDED HERE (section 10): paywall (monthly only), the ebook generator, real 3D/AR. Phase 6 (Studio) is not built. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (!W || !D || W.LowiRedesign2 || !W.LowiRedesign || !W.LowiRedesign.on) return;
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const FL = {};
    ['p2', 'p3', 'p4', 'p5'].forEach(p => {
        const k = 'lowi.redesign.' + p;
        try { const q = new URLSearchParams(location.search).get('rd' + p); if (q === '0' || q === '1') ls.set(k, q); } catch (e) { }
        /* 13 Dec 2026 (Emmanuel on the one-feed Community: "I actually like the [chat room] design ... Your version doesn't look
           better"): Phase 5 is opt-in (?rdp5=1); the chat room is Community again */
        FL[p] = p === 'p5' ? ls.get(k) === '1' : ls.get(k) !== '0';
        if (FL[p]) H.classList.add('rd-' + p);
    });
    W.LowiRedesign2 = { flags: FL };

    const li = () => { const l = (H.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const L = (en, de, es) => [en, de, es][li()];
    const wnm = t => { try { const B = W.LowiBirthCompanion; return B && B.withName ? B.withName(t) : t; } catch (e) { return t; } };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const host = () => W.LowiHost || null;
    const curTab = () => { try { const h = host(); if (h && h.tab) return h.tab(); } catch (e) { } const a = D.querySelector('#main>.tab.active'); return a ? a.id.replace('tab-', '') : ''; };
    const goTab = t => { try { const h = host(); if (h && h.go) h.go(t); } catch (e) { console.error(e); } };
    const onHome = () => H.classList.contains('rd-home');
    const J = () => W.LowiJellyHome || null;
    const say = (t, ms) => { try { const T = W.LowiJellyTalk; return !!(T && T.tell && T.tell(t, ms)); } catch (e) { return false; } };
    const mark = ch => { try { const j = J(); if (j && j.mark) j.mark(ch); } catch (e) { } };
    const dock = () => D.getElementById('rdDock');
    const IC = {
        spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="rd-w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
        down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    };
    /* rotating lines without repeats inside a session */
    const pickers = {};
    function rot(key, list) { const p = pickers[key] || (pickers[key] = []); if (!p.length) { const a = list.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } p.push(...a); } return list[p.shift()]; }
    /* 19 Dec 2026 (the owner: "right now it's always asking ... have you eaten ... the companion should be more about, worried about
       them"): her greeting no longer checks on the person's eating. She asks how THEY are, and she is honest about herself: hungry
       without a food picture, wobbly without a Move, weak when the kitchen stays empty, fading when it went quiet (her-needs.js
       line(); these are her words when she is fine or her-needs.js is not there yet). Gone, she says nothing. */
    const GREET = [['You okay today?', 'Geht\u2019s dir gut heute?', '\u00bfEst\u00e1s bien hoy?'], ['I missed you.', 'Du hast mir gefehlt.', 'Te ech\u00e9 de menos.'], ['Good to see you.', 'Sch\u00f6n, dass du da bist.', 'Qu\u00e9 bien verte.'],
        ['Show me your plate?', 'Zeigst du mir deinen Teller?', '\u00bfMe ense\u00f1as tu plato?'], ['I am here if you need me.', 'Ich bin da, wenn du mich brauchst.', 'Estoy aqu\u00ed si me necesitas.'], ['Tell me about your day?', 'Erz\u00e4hlst du mir von deinem Tag?', '\u00bfMe cuentas tu d\u00eda?']];
    function greetLine() {
        try { const N = W.LowiHerNeeds; if (N) { if (N.quiet && N.quiet()) return ''; const st = N.state ? N.state() : 'fine'; if (st && st !== 'fine' && N.line) { const s = N.line(); if (s) return s; } } } catch (e) { }
        return wnm(tr(rot('g', GREET)));
    }
    const CHEER = [['Yum, nice one!', 'Lecker, gut gemacht!', '¡Rico, bien hecho!'], ['Logged! I like that.', 'Eingetragen! Gefällt mir.', '¡Anotado! Me gusta.'], ['Look at you go!', 'Du bist on fire!', '¡Vas genial!'], ['High five!', 'High five!', '¡Choca esos cinco!']];
    const SIP = [['Gulp gulp!', 'Gluck gluck!', '¡Glu glu!'], ['Fresh! Thank you.', 'Frisch! Danke.', '¡Fresquito! Gracias.'], ['Splash!', 'Platsch!', '¡Chapón!']];
    const tr = row => row[li()];

    /* =================== Phase 2: the chat panel =================== */
    /* 12 Dec 2026 (lead audit against Mockups 2-4): three clear states.
       Typing (html.rd-typing, Mockup 2): the bar itself grows upward into one frosted panel, a textarea taller with each line, with
         × (cancel), mic and the send arrow; Misty swims down and leans on its edge. The tab row steps away and the bar rides on the
         keyboard (visualViewport). Never the recording look.
       Recording (html.rd-recing, Mockup 3): only after the mic: ×, a live waveform, red dot + timer, send; Misty comes close and listens
         (rings around her).
       Answer (html.rd-chat, Mockup 4): the panel above the bar shows the last exchange: the voice pill + transcript (or the typed
         question), the answer, a source card when lowi-ai used For You or the community, and actions (good, not good, again, copy,
         speaker). A long answer pushes Misty up ("!"); after 3 s + 1 s per 4 words (paused while touching or scrolling; while it is
         read aloud, after the voice ends) she presses it back down. While she thinks: her own "?" and a calm line, no spinner. Swipe up
         on the panel (or tap "Earlier") = older messages, one continuous conversation. */
    const CK = 'lowi.rd.chat.v1', MAXM = 80;
    let msgs = []; try { const o = JSON.parse(ls.get(CK) || 'null'); if (o && Array.isArray(o.m)) msgs = o.m.filter(m => m && (m.r === 'u' || m.r === 'a') && typeof m.t === 'string' && !m.tx).slice(-MAXM); } catch (e) { }
    const keep = () => { let m = msgs.slice(-MAXM); for (let i = 0; i < 4; i++) { try { localStorage.setItem(CK, JSON.stringify({ m })); return; } catch (e) { m = m.slice(Math.ceil(m.length / 2)); } } };
    let panel = null, list = null, busy = false, open = false, upTimer = 0, upLeft = 0, upHold = false, holdT = 0, rec = null, hist = false, thinkT = 0;
    let sayI = -1, sayH = null;   /* the answer being read aloud (its index) and its voice handle */
    function name() { try { const n = W.LowiDefaultName ? W.LowiDefaultName() : ''; const B = W.LowiBirthCompanion, c = B && B.has && B.has() ? B.get() : null; return String((c && c.name) || n || 'Misty').slice(0, 24); } catch (e) { return 'Misty'; } }
    function sign() { try { const B = W.LowiBirthCompanion, c = B && B.has && B.has() ? B.get() : null; return String((c && (c.sign || c.zodiac)) || '').slice(0, 20); } catch (e) { return ''; } }
    function wave(n, seed) { let s = seed || 7, h = ''; for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; h += '<i style="height:' + (25 + Math.round(s / 233280 * 75)) + '%"></i>'; } return h; }
    const dur = s => { s = Math.max(1, Math.round(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const SV = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
    const AI = {
        mic: SV('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
        good: SV('<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7"/>'),
        bad: SV('<path d="M17 13V4h3v9zM17 13l-4 8a2 2 0 0 1-2-2v-4H5a2 2 0 0 1-2-2l2-7a2 2 0 0 1 2-2h10"/>'),
        again: SV('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>'),
        copy: SV('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>')
    };
    function srcCard(x) {
        const ext = x.url, where = ext ? (/youtu/i.test(ext) ? 'YouTube' : /instagram/i.test(ext) ? 'Instagram' : 'TikTok') : '';
        const from = ext ? L('From ', 'Von ', 'De ') + where : x.kind === 'chat' ? L('From the community', 'Aus der Community', 'De la comunidad') : L('From the For You page', 'Von der Für-dich-Seite', 'De la página Para ti');
        const lab = x.label ? from + ' · ' + x.label : from;
        return '<button type="button" class="rd-src' + (x.img ? ' rd-src-big' : '') + '" data-rc="src" data-u="' + esc(ext || '') + '" data-k="' + esc(x.kind || 'fy') + '">' + (x.img ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(x.img) + '">' : '<span class="rd-src-i" aria-hidden="true">' + (ext ? '▶' : x.kind === 'chat' ? '💬' : '✨') + '</span>') + '<span class="rd-src-t">' + esc(lab) + '</span></button>';
    }
    const IMG_OK = /^https:\/\/(vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/|i\.ytimg\.com\/|[a-z0-9-]+\.(tiktokcdn|tiktokcdn-[a-z]+|cdninstagram)\.com\/)[^"'<>\s]*$/i;
    const URL_OK = /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|youtube\.com|youtu\.be|instagram\.com)\//i;
    function links(l) { return (Array.isArray(l) ? l : []).slice(0, 3).map(x => ({ kind: x && x.kind === 'chat' ? 'chat' : 'fy', url: URL_OK.test(String(x && x.url || '')) ? String(x.url).slice(0, 400) : '', label: String(x && x.label || '').slice(0, 60), img: IMG_OK.test(String(x && x.img || '')) ? String(x.img).slice(0, 400) : '' })); }
    function lastUser() { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].r === 'u') return i; return -1; }
    function acts(i) {
        const m = msgs[i], b = (k, ic, lab, on) => '<button type="button" class="rd-ac' + (on ? ' on' : '') + '" data-rc="' + k + '" data-i="' + i + '" aria-label="' + esc(lab) + '"' + (on != null ? ' aria-pressed="' + !!on + '"' : '') + '>' + ic + '</button>';
        return '<div class="rd-acts">' + b('good', AI.good, L('Good answer', 'Gute Antwort', 'Buena respuesta'), m.f === 1) + b('bad', AI.bad, L('Not helpful', 'Nicht hilfreich', 'No ayuda'), m.f === -1) +
            (m.err ? '' : b('again', AI.again, L('Answer again', 'Nochmal antworten', 'Responder otra vez')) + b('copy', AI.copy, L('Copy', 'Kopieren', 'Copiar'))) +
            '<i class="rd-sp"></i>' + b('say', IC.spk, sayI === i ? L('Stop reading', 'Vorlesen stoppen', 'Parar la lectura') : L('Read aloud', 'Vorlesen', 'Leer en voz alta'), sayI === i) + '</div>';
    }
    function paint(stick) {
        if (!list) return;
        const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 40, lu = lastUser();
        let lastA = -1; for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].r === 'a') { lastA = i; break; }
        const older = lu > 0 ? lu : 0;
        list.innerHTML = (msgs.length ? '' : '<p class="rd-hi">' + esc(wnm(L('Hi! I’m Misty. Ask me about food, or send a voice note.', 'Hi! Ich bin Misty. Frag mich zum Essen oder schick eine Sprachnachricht.', '¡Hola! Soy Misty. Pregúntame sobre comida o manda una nota de voz.'))) + '</p>') +
            (older && !hist ? '<button type="button" class="rd-more" data-rc="hist">' + esc(L('Earlier', 'Früher', 'Antes')) + ' · ' + older + '</button>' : '') +
            msgs.map((m, i) => {
                const old = i < older ? ' rd-o' : '';
                if (m.r === 'u' && m.v) return '<div class="rd-m u v' + old + '" data-mi="' + i + '"><div class="rd-pill"><span class="rd-pm" aria-hidden="true">' + AI.mic + '</span><span class="rd-wave">' + wave(22, i + 3) + '</span><b>' + dur(m.v) + '</b></div>' + (m.tx ? '<p class="rd-txing" role="status"><i class="lw-spin" aria-hidden="true"></i>' + esc(L('Writing down your words…', 'Ich schreibe deine Worte auf…', 'Escribo tus palabras…')) + '</p>' : '<p>' + esc(m.t) + '</p>') + '</div>';
                if (m.r === 'u') return '<div class="rd-m u' + old + '" data-mi="' + i + '">' + esc(m.t) + '</div>';
                return '<div class="rd-m a' + old + '" data-mi="' + i + '">' + esc(m.t) + (m.l && m.l.length ? '<div class="rd-srcs">' + m.l.map(srcCard).join('') + '</div>' : '') + (i === lastA && !busy ? acts(i) : '') + '</div>';
            }).join('') + (busy ? '<div class="rd-think" role="status"><span>' + esc(wnm(L('Misty is thinking', 'Misty denkt nach', 'Misty está pensando'))) + '</span> <i class="lw-dots" aria-hidden="true"><i></i><i></i><i></i></i></div>' : '');
        if (stick || atEnd) list.scrollTop = list.scrollHeight;
        follow();
    }
    function build() {
        const d = dock(); if (panel || !d) return !!panel;
        panel = D.createElement('section'); panel.id = 'rdPanel'; panel.setAttribute('aria-label', wnm('Misty'));
        panel.innerHTML = '<div class="rd-ph"><button type="button" class="rd-pb" data-rc="down" data-no-bx>' + IC.down + '</button><span class="rd-pgrip" aria-hidden="true"></span></div><div class="rd-pl" aria-live="polite"></div>';
        d.insertBefore(panel, d.firstChild);
        list = panel.querySelector('.rd-pl');
        relabel();
        panel.addEventListener('click', e => {
            const b = e.target.closest('[data-rc]'); if (!b) return; const k = b.dataset.rc, i = +b.dataset.i, m = msgs[i];
            if (k === 'down') show(false);
            else if (k === 'hist') setHist(true);
            else if ((k === 'good' || k === 'bad') && m) { const f = k === 'good' ? 1 : -1; m.f = m.f === f ? 0 : f; keep(); paint(); if (m.f === 1) mark('♥'); }
            else if (k === 'again' && m && !busy) { const u = lastUser(); if (u >= 0 && i > u) { msgs.splice(i, 1); keep(); ask(); } }
            else if (k === 'copy' && m) { try { navigator.clipboard.writeText(m.t).then(() => { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 1200); }, () => { }); } catch (x) { } }
            else if (k === 'say' && m) readAloud(i);   /* synchronously, inside the tap (iPhone) */
            else if (k === 'src') { const u = b.dataset.u; if (u) { if (!(W.LowiTikTok && W.LowiTikTok.open({ url: u }, b))) try { W.open(u, '_blank', 'noopener'); } catch (x) { } } else { show(false); if (b.dataset.k !== 'chat') libOpen = Date.now(); goTab('foryou'); if (b.dataset.k !== 'chat') setTimeout(() => { const t = D.querySelector('.rm-tabs .rm-tab[data-rm="fy"]'); if (t) t.click(); }, 350); } }
        });
        /* touching or scrolling the answer pauses the press-down timer */
        const hold = v => { upHold = v; if (!v) { clearTimeout(holdT); } };
        list.addEventListener('scroll', () => { upHold = true; clearTimeout(holdT); holdT = setTimeout(() => { upHold = false; }, 700); }, { passive: true });
        /* swipe up on the panel = older messages; swipe down on its top edge = smaller again (or closed) */
        let sy = 0, onTop = false, endAt = false, did = false;
        panel.addEventListener('touchstart', e => { hold(true); const t = e.touches[0]; sy = t.clientY; did = false; onTop = !!(e.target.closest && e.target.closest('.rd-ph')); endAt = list.scrollHeight - list.scrollTop - list.clientHeight < 6; }, { passive: true });
        panel.addEventListener('touchmove', e => { if (did) return; const dy = e.touches[0].clientY - sy; if (dy < -48 && !hist && (endAt || onTop)) { did = true; setHist(true); } else if (dy > 60 && onTop) { did = true; if (hist) setHist(false); else show(false); } }, { passive: true });
        panel.addEventListener('touchend', () => hold(false), { passive: true });
        panel.addEventListener('touchcancel', () => hold(false), { passive: true });
        return true;
    }
    function relabel() {
        if (!panel) return;
        panel.querySelector('[data-rc="down"]').setAttribute('aria-label', L('Close', 'Schließen', 'Cerrar'));
    }
    function setHist(v) {
        hist = !!v; H.classList.toggle('rd-hist', hist); H.classList.toggle('rd-tall', hist || H.classList.contains('rd-up'));
        const lu = lastUser(); paint(!hist);
        if (hist && list) { const el = list.querySelector('[data-mi="' + lu + '"]'); if (el) list.scrollTop = Math.max(0, el.offsetTop - 60); }
    }
    function show(v) {
        if (!build()) return; open = !!v; H.classList.toggle('rd-chat', open);
        if (open) paint(true); else { hush(); release(true); hist = false; H.classList.remove('rd-tall', 'rd-hist'); follow(); }
    }

    /* ---------- Misty reacts physically: she leans on the panel, listens, gets pushed up and presses it back ---------- */
    let pose = '', poseT = 0;
    function topEdge() {
        const d = dock(); if (!d) return innerHeight;
        let t = innerHeight; for (const c of d.children) { const r = c.getBoundingClientRect(); if (r.height > 0 && r.top < t) t = r.top; }
        return t;
    }
    function lead(kind) {
        const j = J(); if (!j || !j.play || !j.px) return;
        if (!kind) { if (pose) { try { j.play(null); } catch (e) { } } pose = ''; return; }
        let me = null; try { me = j.px(); } catch (e) { } if (!me) return;
        const h = Math.max(40, me.h || 80), top = topEdge();
        let py = kind === 'up' ? top - h * 0.95 : kind === 'listen' ? top - h * 1.25 : kind === 'press' ? top - h * 0.38 : kind === 'sit' ? top - h * 0.62 : top - h * 0.42;
        py = Math.max(h * 0.75 + 30, Math.min(innerHeight - 40, py));
        try { j.play({ to: [0, 1 - 2 * py / innerHeight, 0], want: kind === 'up' ? 1 : 0.75, near: 0.04 }); pose = kind; } catch (e) { }
    }
    /* where she should be right now (called after every layout change; the panel's height animates, so once more after it) */
    function follow() {
        /* never behind the panel: with the conversation open she sits on top of it (Mockup 4) */
        const k = H.classList.contains('rd-up') ? 'up' : rec ? 'listen' : H.classList.contains('rd-typing') ? 'lean' : open && onHome() ? 'sit' : '';
        if (k === pose && !k) return;
        lead(k); clearTimeout(poseT); if (k) poseT = setTimeout(() => lead(k), 480);
    }
    /* listening rings around her while the mic is on */
    let ringEl = null, ringIv = 0;
    function rings(on) {
        clearInterval(ringIv);
        if (!on) { if (ringEl) ringEl.classList.remove('on'); return; }
        if (!ringEl) { ringEl = D.createElement('div'); ringEl.id = 'rdListen'; ringEl.setAttribute('aria-hidden', 'true'); ringEl.innerHTML = '<i></i><i></i><i></i>'; D.body.appendChild(ringEl); }
        const place = () => { let p = null; try { const j = J(); p = j && j.px && j.px(); } catch (e) { } if (!p) { ringEl.classList.remove('on'); return; } ringEl.style.left = p.x + 'px'; ringEl.style.top = p.y + 'px'; ringEl.style.setProperty('--r', Math.round(Math.max(60, p.h * 1.3)) + 'px'); ringEl.classList.add('on'); };
        place(); ringIv = setInterval(place, 120);
    }
    /* Misty is pushed up by a long answer and presses the panel back down after a reading time */
    function release(quiet) {
        clearInterval(upTimer); upTimer = 0; upLeft = 0;
        if (!H.classList.contains('rd-up')) return;
        H.classList.remove('rd-up'); if (!hist) H.classList.remove('rd-tall');
        if (quiet) { follow(); return; }
        /* she presses the panel down: it gives a little, she bobs on it, then she is free again */
        if (panel) { panel.classList.remove('rd-press'); void panel.offsetWidth; panel.classList.add('rd-press'); setTimeout(() => panel && panel.classList.remove('rd-press'), 700); }
        lead('press'); clearTimeout(poseT); poseT = setTimeout(() => { follow(); try { const j = J(); if (j && j.cheer) j.cheer(); } catch (e) { } }, 1100);
    }
    const PUSH_WORDS = 28;
    const readMs = words => 3000 + Math.ceil(words / 4) * 1000;
    function pushUp(text) {
        const words = String(text).split(/\s+/).filter(Boolean).length; if (words < PUSH_WORDS) return;
        H.classList.add('rd-up', 'rd-tall'); mark('!'); follow();
        clearInterval(upTimer); upLeft = readMs(words);
        if (sayH) upLeft = Infinity;
        upTimer = setInterval(() => { if (upHold || upLeft === Infinity) return; upLeft -= 250; if (upLeft <= 0) release(); }, 250);
    }
    /* 14 Dec 2026 (Emmanuel, iPhone: "Why are the two ... speakers? Doesn't make sense, and none of them work"): ONE speaker, under each
       answer. It reads that answer aloud and is the stop button while it reads (aria-pressed, "Stop reading"). The voice starts right
       inside the tap (LowiVoice.sayNow, the device voice, synchronous): the old path (LowiVoice.speak) first waited for the recorded-
       clip list and a clip download that an AI answer never has, and iPhone Safari does not let speech start outside a tap, so it
       stayed silent. The panel's top speaker is gone: it read each NEW answer aloud, and an answer arrives seconds after any tap, so on
       an iPhone it could never speak. While it reads, Misty keeps the long answer up (upLeft) until the voice ends. */
    function sayState() {
        if (!list) return;
        list.querySelectorAll('[data-rc="say"]').forEach(b => { const on = +b.dataset.i === sayI; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? L('Stop reading', 'Vorlesen stoppen', 'Parar la lectura') : L('Read aloud', 'Vorlesen', 'Leer en voz alta')); });
    }
    function hush() {
        const h = sayH; sayH = null; sayI = -1;
        if (h) try { if (W.LowiVoice && W.LowiVoice.cancel) W.LowiVoice.cancel(); else if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) { }
        sayState();
    }
    /* without app-voice.js: the device voice straight away, still inside the tap */
    function sayRaw(text, end) {
        const S = W.speechSynthesis; if (!S || !W.SpeechSynthesisUtterance) return null;
        try { if (S.speaking || S.pending) S.cancel(); } catch (e) { }
        const u = new W.SpeechSynthesisUtterance(text); u.lang = ['en-US', 'de-DE', 'es-ES'][li()]; u.onend = u.onerror = end; S.speak(u); return u;
    }
    function readAloud(i) {
        const m = msgs[i]; if (!m) return;
        if (sayI === i) { hush(); return; }   /* the same speaker again: stop */
        hush();
        let h = null;
        const end = () => { if (h && sayH === h) { sayH = null; sayI = -1; sayState(); } if (upLeft === Infinity) upLeft = 1500; };
        const V = W.LowiVoice;
        try { h = V && V.sayNow ? V.sayNow(m.t, { onend: end }) : sayRaw(m.t, end); } catch (e) { h = null; }
        if (!h) return;   /* this device has no voice */
        sayH = h; sayI = i; if (upTimer) upLeft = Infinity; sayState();
    }
    async function send(text, v) {
        text = String(text || '').trim(); if (!text || busy || txing) return;
        if (!W.LowiAsk || !W.LowiAsk.call) { fallback(text); return; }
        msgs.push(v ? { r: 'u', t: text.slice(0, 2000), v: Math.round(v), at: Date.now() } : { r: 'u', t: text.slice(0, 2000), at: Date.now() });
        if (hist) { hist = false; H.classList.remove('rd-hist'); }
        keep(); show(true); release(true); return ask();
    }
    async function ask() {
        hush(); busy = true; paint(true); mark('?');
        /* her thinking: a "?" over her now and then; 13 Dec 2026 (Emmanuel: "stuff that makes you wait ... should always have a loading
           sign"): three soft dots after "Misty is thinking" (.lw-dots, apple-ui.css) */
        clearInterval(thinkT); thinkT = setInterval(() => { if (busy) mark('?'); }, 2600);
        let am;
        try {
            const j = await W.LowiAsk.call({ action: 'ask', lang: ['en', 'de', 'es'][li()], name: name(), sign: sign(), context: '', messages: msgs.slice(-12).map(m => ({ role: m.r === 'u' ? 'user' : 'model', text: m.t })) });
            am = { r: 'a', t: String(j.text || '…'), at: Date.now() }; const l = links(j.links); if (l.length) am.l = l;
        } catch (e) {
            am = { r: 'a', t: e && e.code === 'limit' ? wnm(L('Misty is resting for today. Back tomorrow!', 'Misty ruht sich für heute aus. Morgen wieder!', 'Misty descansa por hoy. ¡Mañana vuelve!')) : e && e.code === 'sign_in' ? wnm(L('Sign in to talk to Misty.', 'Melde dich an, um mit Misty zu reden.', 'Inicia sesión para hablar con Misty.')) : L('I could not answer just now. Check your connection and try again.', 'Ich konnte gerade nicht antworten. Prüf deine Verbindung und versuch es nochmal.', 'No pude responder ahora. Inténtalo de nuevo.'), err: 1, at: Date.now() };
        }
        clearInterval(thinkT); busy = false; msgs.push(am); keep(); paint(true);
        /* read from the top: the question (or the voice pill) stays in view and the answer starts under it (Mockup 4) */
        if (list) { const q = list.querySelector('[data-mi="' + lastUser() + '"]'); if (q && q.offsetTop != null) list.scrollTop = Math.max(0, q.offsetTop - 6); }
        if (!am.err) pushUp(am.t);
        setTimeout(() => { if (list) { const q = list.querySelector('[data-mi="' + lastUser() + '"]'); if (q) list.scrollTop = Math.max(0, q.offsetTop - 6); } }, 480);
    }
    /* without the AI module the old way stays: the full chat */
    function fallback(text) { try { if (W.LowiAsk && W.LowiAsk.open) W.LowiAsk.open({ ask: text }); } catch (e) { console.error(e); } }

    /* ---------- the bar: typing state ---------- */
    const fld = () => { const d = dock(); return d && d.querySelector('.rd-f .rd-in'); };
    const isFld = t => !!(t && t.matches && t.matches('#rdDock .rd-f .rd-in'));
    /* how tall the field may grow before it scrolls inside: about 65% of the screen together with the panel */
    const growMax = () => Math.round(innerHeight * (open ? 0.26 : 0.45));
    function grow() {
        const f = fld(); if (!f) return;
        if (!H.classList.contains('rd-typing')) { f.style.height = ''; f.style.overflowY = ''; return; }
        f.style.height = 'auto'; const max = growMax(), sh = f.scrollHeight; f.style.height = Math.min(max, sh) + 'px'; f.style.overflowY = sh > max ? 'auto' : 'hidden';
    }
    function typing(v) {
        v = !!v; if (v === H.classList.contains('rd-typing')) { grow(); return; }
        if (v && rec) return;
        H.classList.toggle('rd-typing', v); grow(); kb(); follow();
        /* 12 Dec 2026 (Community Phase 5, walk at 320x568 with reduced motion): there every element carries a .01ms transition
           (apple-ui.css), so right after the class change the field still has the idle bar's width and measures one letter per line
           (the bar 310 px tall, on Home too). Measure again once the layout settled. */
        if (v) setTimeout(grow, 80);
    }
    /* the bar rides on the keyboard (iOS keeps fixed things under it) */
    function kb() {
        const vv = W.visualViewport; let k = 0;
        if (vv && H.classList.contains('rd-typing')) k = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
        H.style.setProperty('--rd-kb', k + 'px');
    }
    let composing = false, sendAfterIme = false;
    function submitField() {
        const f = fld(); if (!f) return;
        if (composing) { sendAfterIme = true; return; }   /* the last word is still in the keyboard's composer: send once it lands */
        const t = f.value.trim(); f.value = ''; f.blur(); typing(false);
        const TB = W.LowiTalkBar, other = TB && TB.mode && TB.mode() !== 'misty' && TB._send && TB._send();
        /* 12 Dec 2026 (Community Phase 5): another mode gets every send, also an empty one; its owner decides (Community posts a waiting photo) */
        if (other) { try { other(t); } catch (e) { console.error(e); } return; }
        if (t) send(t); else if (msgs.length) show(true);
    }
    function cancelField() { const f = fld(); if (f) { f.value = ''; f.blur(); } typing(false); }

    /* ---------- the bar: recording state (dictation into the bar's own field, mic-dictate.js, the one tested mic path) ---------- */
    let recAt = 0, recIv = 0, recDrop = false, recMode = 'misty', recBase = '';
    const barMode = () => { try { const TB = W.LowiTalkBar; return (TB && TB.mode && TB.mode()) || 'misty'; } catch (e) { return 'misty'; } };
    function micStart() {
        if (vnWanted()) return vnStart();
        const f = fld(); if (!f || !W.LowiMic || !W.LowiMic.dictate) return false;
        const t0 = f.value; typing(false); f.value = ''; recDrop = false; recMode = barMode(); recBase = t0;
        recUi(true);
        /* mic-dictate.js reports 'listen' and 'idle'; on phones without in-page recognition it opens the keyboard (its dictation key) */
        const r = W.LowiMic.dictate(f, st => {
            if (st === 'listen') recUi(true);
            else if (st === 'idle') { const was = rec; recUi(false); if (was) setTimeout(finish, 120); }
        });
        if (r === 'keyboard' || !r) { recUi(false); f.value = t0; try { f.focus(); } catch (e) { } }
        return true;
    }
    function micStop(drop) { if (VR.on) { vnStop(!!drop); return; } recDrop = !!drop; try { if (W.LowiMic && W.LowiMic.stop) W.LowiMic.stop(); } catch (e) { } const was = rec; recUi(false); if (was) setTimeout(finish, 250); }
    function recUi(on) {
        const d = dock(), t = d && d.querySelector('.rd-recrow .rd-rt span');
        if (on && !rec) { rec = true; recAt = Date.now(); H.classList.add('rd-recing'); if (t) t.textContent = '0:00'; clearInterval(recIv); recIv = setInterval(() => { if (t) t.textContent = (x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'))(Math.floor((Date.now() - recAt) / 1000)); }, 500); rings(true); follow(); }
        else if (!on && rec) { rec = false; H.classList.remove('rd-recing'); clearInterval(recIv); rings(false); follow(); }
    }
    function finish() {
        const f = fld(); const t = f ? f.value.trim() : ''; const secs = (Date.now() - recAt) / 1000;
        /* 12 Dec 2026 (Community Phase 5, lead): dictation belongs to the bar's mode it started in. In another mode than Misty's (Community's
           public pill, LowiTalkBar.setMode) the words never go to her chat: they stay in the field as a draft after what was typed before,
           and only an explicit send posts them. If the bar changed mode meanwhile (another tab), the words are dropped there. */
        if (recMode !== 'misty' || barMode() !== recMode) {
            if (f && barMode() === recMode) { f.value = recDrop ? recBase : [recBase.trim(), t].filter(Boolean).join(' '); if (f.value) typing(true); }
            recDrop = false; recBase = ''; return;
        }
        if (f) f.value = '';
        if (t && !recDrop) send(t, secs);
        recDrop = false;
    }
    /* ---------- the bar: a real voice note to Misty ----------
       13 Dec 2026 (Emmanuel: "to the companion, we can't send voice note. It's there, but it just doesn't even work"): on iPhones the
       bar's mic used the in-page speech recognition, which a Home Screen app does not get (WebKit bug 225298: the first tap fails
       with 'service-not-allowed' and every later tap only opened the keyboard), so nothing seemed to happen. In Misty's chat the mic
       now records a voice note (iPhone, iPad, and any browser without in-page recognition): the microphone is asked for inside the
       tap (LowiMicSession first, mic-session.js), the recording row shows at once with a live waveform from the real sound and the
       timer, Send (or the mic again) stops it, the voice pill shows in her chat with a loading sign while the words are written down
       (LowiAsk.call 'transcribe', supabase/functions/lowi-ai, the path the review voice notes use), then she answers the words.
       × throws it away. Community's public mode keeps dictation into the field (the words stay a draft there). */
    const VR = { on: false, rec: null, stream: null, chunks: [], ac: null, raf: 0, mime: '', sess: false, gen: 0, max: 0 };
    let txing = false;
    const VN_MAX = 120;   /* seconds: a longer note is sent on its own at two minutes */
    function vnMime() { const M = W.MediaRecorder; if (!M || typeof M.isTypeSupported !== 'function') return ''; for (const m of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/aac', 'audio/ogg;codecs=opus']) { try { if (M.isTypeSupported(m)) return m; } catch (e) { } } return ''; }
    function vnWanted() {
        if (barMode() !== 'misty') return false;
        const md = navigator.mediaDevices; if (!md || !md.getUserMedia || !W.MediaRecorder || !W.LowiAsk || !W.LowiAsk.call) return false;
        let st = {}; try { st = (W.LowiMic && W.LowiMic.state && W.LowiMic.state()) || {}; } catch (e) { }
        return !!st.appleTouch || !W.LowiMic || !W.LowiMic.engine || W.LowiMic.engine() !== 'native';
    }
    function vnSay(t) { msgs.push({ r: 'a', t, at: Date.now(), err: true }); keep(); show(true); paint(true); }
    function vnStart() {
        if (VR.on || txing || busy) return true;
        const f = fld(); recMode = 'misty'; recDrop = false; recBase = f ? f.value : ''; typing(false); if (f) { f.value = ''; try { f.blur(); } catch (e) { } }
        /* all of this runs inside the tap: iPhones only open the mic (and let sound be measured) from a tap */
        try { if (W.LowiMicSession && W.LowiMicSession.begin) { W.LowiMicSession.begin(); VR.sess = true; } } catch (e) { }
        try { const AC = W.AudioContext || W.webkitAudioContext; VR.ac = AC ? new AC() : null; if (VR.ac && VR.ac.resume) VR.ac.resume().catch(() => { }); } catch (e) { VR.ac = null; }
        VR.on = true; VR.chunks = []; const g = ++VR.gen;
        recUi(true);
        let p; try { p = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { p = Promise.reject(e); }
        p.then(s => {
            if (g !== VR.gen || !VR.on) { s.getTracks().forEach(t => t.stop()); return; }
            VR.stream = s; VR.mime = vnMime();
            let mr = null; try { mr = VR.mime ? new W.MediaRecorder(s, { mimeType: VR.mime, audioBitsPerSecond: 48000 }) : new W.MediaRecorder(s); } catch (e) { try { mr = new W.MediaRecorder(s); } catch (x) { mr = null; } }
            if (!mr) throw new Error('recorder');
            VR.rec = mr; mr.ondataavailable = e => { if (e.data && e.data.size) VR.chunks.push(e.data); };
            mr.start(250); waveOn(s);
            clearTimeout(VR.max); VR.max = setTimeout(() => { if (VR.on && g === VR.gen) vnStop(false); }, VN_MAX * 1000);
        }).catch(e => {
            if (g !== VR.gen) return; VR.on = false; recUi(false); waveOff(); vnEnd(); if (f) f.value = recBase;
            vnSay(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? L('The microphone is off for this app. Allow it in Settings, then try again.', 'Das Mikrofon ist für die App aus. Erlaub es in den Einstellungen und versuch es nochmal.', 'El micrófono está apagado para la app. Permítelo en Ajustes y vuelve a intentarlo.') : L('I couldn’t start the microphone. Try again, or type to me.', 'Ich konnte das Mikrofon nicht starten. Versuch es nochmal oder schreib mir.', 'No pude iniciar el micrófono. Inténtalo de nuevo o escríbeme.'));
        });
        return true;
    }
    function vnStop(drop) {
        if (!VR.on) return;
        VR.on = false; clearTimeout(VR.max); const secs = (Date.now() - recAt) / 1000, mr = VR.rec;
        recUi(false); waveOff();
        const f = fld(); if (f && drop) f.value = recBase;
        const done = () => { const mime = String((mr && mr.mimeType) || VR.mime || 'audio/mp4'), blob = VR.chunks.length ? new Blob(VR.chunks, { type: mime }) : null; VR.chunks = []; vnEnd(); if (drop || !blob || secs < 0.7) return; vnSend(blob, mime, secs); };
        if (mr && mr.state !== 'inactive') { mr.onstop = done; try { mr.stop(); } catch (e) { done(); } } else done();
    }
    function vnEnd() {
        try { if (VR.stream) VR.stream.getTracks().forEach(t => t.stop()); } catch (e) { } VR.stream = null; VR.rec = null;
        try { if (VR.ac && VR.ac.close) VR.ac.close(); } catch (e) { } VR.ac = null;
        if (VR.sess) { VR.sess = false; try { W.LowiMicSession.end(); } catch (e) { } }
    }
    /* the row's waveform follows the real sound: newest level on the right, the older ones slide left */
    function waveOn(s) {
        const d = dock(), wv = d && d.querySelector('.rd-recrow .rd-wave'); if (!wv || !VR.ac) return;
        let an = null; try { an = VR.ac.createAnalyser(); an.fftSize = 512; VR.ac.createMediaStreamSource(s).connect(an); } catch (e) { return; }
        const bars = [...wv.querySelectorAll('i')], lv = bars.map(() => 0.08), buf = new Uint8Array(an.fftSize); let last = 0;
        wv.classList.add('rd-real');
        const step = now => {
            VR.raf = requestAnimationFrame(step); if (now - last < 70) return; last = now;
            an.getByteTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
            lv.shift(); lv.push(Math.min(1, Math.sqrt(sum / buf.length) * 5));
            for (let i = 0; i < bars.length; i++) bars[i].style.height = Math.round(10 + lv[i] * 90) + '%';
        };
        VR.raf = requestAnimationFrame(step);
    }
    function waveOff() {
        cancelAnimationFrame(VR.raf); VR.raf = 0;
        const d = dock(), wv = d && d.querySelector('.rd-recrow .rd-wave'); if (!wv) return;
        wv.classList.remove('rd-real'); wv.querySelectorAll('i').forEach((b, i) => { b.style.height = (22 + (i * 37) % 70) + '%'; });
    }
    function blobB64(b) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result || '').split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(b); }); }
    async function vnSend(blob, mime, secs) {
        if (busy || txing) return;
        const m = { r: 'u', t: '', v: Math.max(1, Math.round(secs)), at: Date.now(), tx: true };
        msgs.push(m); txing = true; if (hist) { hist = false; H.classList.remove('rd-hist'); }
        show(true); release(true); paint(true); mark('?');
        let text = '', err = null;
        try { const j = await W.LowiAsk.call({ action: 'transcribe', kind: 'chat', lang: ['en', 'de', 'es'][li()], mime: mime.split(';')[0], audio: await blobB64(blob) }); text = String(j && j.text || '').trim(); }
        catch (e) { err = e; }
        txing = false;
        if (!text) {
            const i = msgs.indexOf(m); if (i >= 0) msgs.splice(i, 1);
            vnSay(err && err.code === 'limit' ? L('That’s enough voice notes for today. Type to me, I’m listening!', 'Genug Sprachnachrichten für heute. Schreib mir, ich lese mit!', 'Basta de notas de voz por hoy. ¡Escríbeme, te leo!')
                : err && err.code === 'sign_in' ? wnm(L('Sign in to talk to Misty.', 'Melde dich an, um mit Misty zu reden.', 'Inicia sesión para hablar con Misty.'))
                : err ? L('I couldn’t hear that just now. Check your connection and try again.', 'Ich konnte das gerade nicht hören. Prüf deine Verbindung und versuch es nochmal.', 'No pude oírlo ahora. Revisa tu conexión e inténtalo de nuevo.')
                : L('I didn’t catch any words. Try again a bit closer.', 'Ich habe keine Worte gehört. Versuch es nochmal etwas näher.', 'No oí palabras. Inténtalo otra vez un poco más cerca.'));
            return;
        }
        m.t = text.slice(0, 2000); delete m.tx; keep();
        return ask();
    }
    function initChat() {
        /* the bar's own form and buttons are taken over before redesign-p1.js sees them (document capture runs first) */
        D.addEventListener('submit', e => {
            const f = e.target; if (!f || !f.closest || !f.closest('#rdDock') || !f.classList.contains('rd-bar')) return;
            e.preventDefault(); e.stopImmediatePropagation(); submitField();
        }, true);
        D.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('#rdDock [data-rd]'); if (!b) return; const k = b.dataset.rd;
            if (k === 'mic') { if (rec) { e.preventDefault(); e.stopImmediatePropagation(); micStop(); return; } if (micStart()) { e.preventDefault(); e.stopImmediatePropagation(); } }
            else if (k === 'x') { e.preventDefault(); e.stopImmediatePropagation(); cancelField(); }
            else if (k === 'rx') { e.preventDefault(); e.stopImmediatePropagation(); micStop(true); }
            else if (k === 'rsend') { e.preventDefault(); e.stopImmediatePropagation(); micStop(); }
        }, true);
        /* the tools row keeps the field focused (a tap on ×, mic or send must not drop the keyboard first) */
        D.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#rdDock .rd-tools')) e.preventDefault(); }, true);
        D.addEventListener('focusin', e => { if (isFld(e.target)) typing(true); });
        D.addEventListener('focusout', e => { if (!isFld(e.target)) return; setTimeout(() => { const f = fld(); if (f && D.activeElement !== f && !f.value.trim()) typing(false); }, 160); });
        D.addEventListener('input', e => { if (isFld(e.target) && D.activeElement === e.target) { typing(true); grow(); } });
        D.addEventListener('compositionstart', e => { if (isFld(e.target)) composing = true; });
        D.addEventListener('compositionend', e => { if (!isFld(e.target)) return; composing = false; if (sendAfterIme) { sendAfterIme = false; setTimeout(submitField, 0); } });
        /* Enter sends (Shift+Enter is a new line); never while the keyboard is still composing a word */
        D.addEventListener('keydown', e => { if (!isFld(e.target) || e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return; e.preventDefault(); submitField(); }, true);
        if (W.visualViewport) { W.visualViewport.addEventListener('resize', kb); W.visualViewport.addEventListener('scroll', kb); }
        W.addEventListener('resize', () => { grow(); follow(); });
        /* a tap on the world closes the panel (not while Misty is listening or you are typing) */
        D.addEventListener('pointerdown', e => { if (!open || rec || !onHome() || H.classList.contains('rd-typing')) return; if (e.target.closest && e.target.closest('#rdDock,#rdWard,#rdWard3,#rdCam,#lwAsk,#jtForm')) return; show(false); }, true);
        new MutationObserver(() => { if (panel) relabel(); }).observe(H, { attributes: true, attributeFilter: ['lang'] });
    }

    /* greetings at Home and playful lines after an action */
    let wasHome = false, greetAt = 0;
    /* 12 Dec 2026: right after Home opens she may still be arriving (menu pose, the world loading): try again a few times */
    function greet() { const h = onHome(); if (h && !wasHome && Date.now() - greetAt > 90000) { greetAt = Date.now(); let n = 0; const go = () => { if (!onHome() || open || H.classList.contains('rd-typing') || rec) return; const gl = greetLine(); if (gl && !say(gl) && ++n < 8) setTimeout(go, 1500); }; setTimeout(go, 1600); } wasHome = h; }
    function cheer(list) { try { const j = J(); if (j && j.cheer) j.cheer(); } catch (e) { } setTimeout(() => say(tr(rot(list === SIP ? 's' : 'c', list))), 400); }

    /* two-finger tap during the ride: Misty goes back to her cave and the bars come back (the ride's own Back stays) */
    function initRide() {
        let two = 0;
        D.addEventListener('touchstart', e => { two = e.touches && e.touches.length === 2 ? Date.now() : 0; }, { passive: true });
        D.addEventListener('touchend', e => {
            if (!two || Date.now() - two > 350 || (e.touches && e.touches.length)) return; two = 0;
            try { const R = W.LowiStreamRide, l = R && R.look && R.look(); if (l && l.on && R.exit) R.exit(); } catch (x) { }
        }, { passive: true });
    }

    /* =================== Phase 3: the camera sheet =================== */
    const MODES = ['lib', 'photo', 'live'];
    let cam = null, mode = 1;
    function camBuild() {
        if (cam) return cam;
        cam = D.createElement('div'); cam.id = 'rdCam'; cam.setAttribute('role', 'dialog'); cam.setAttribute('aria-modal', 'true');
        cam.innerHTML = '<div class="rd-cs"><div class="rd-grip" aria-hidden="true"></div><button type="button" class="rd-pb rd-cx" data-cs="x">' + IC.x + '</button>' +
            '<div class="rd-cv"><div class="rd-cframe"><i></i><i></i><i></i><i></i></div><p class="rd-ch"></p></div>' +
            '<div class="rd-modes" role="tablist"><button type="button" role="tab" data-cs="m" data-i="0"></button><button type="button" role="tab" data-cs="m" data-i="1"></button><button type="button" role="tab" data-cs="m" data-i="2"></button></div>' +
            '<button type="button" class="rd-shut" data-cs="go"><i></i></button><p class="rd-cn"></p></div>';
        D.body.appendChild(cam);
        cam.addEventListener('click', e => {
            const b = e.target.closest('[data-cs]'); if (!b) { if (e.target === cam) camShow(false); return; }
            const k = b.dataset.cs;
            if (k === 'x') camShow(false);
            else if (k === 'm') setMode(+b.dataset.i);
            else if (k === 'go') shoot();
        });
        let sx = 0, sy = 0;
        cam.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
        cam.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) setMode(mode + (dx < 0 ? 1 : -1));
            else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) camShow(false); }, { passive: true });
        return cam;
    }
    function setMode(i) {
        mode = Math.max(0, Math.min(2, i)); if (!cam) return;
        const n = [L('UPLOAD', 'HOCHLADEN', 'SUBIR'), L('PHOTO', 'FOTO', 'FOTO'), L('BARCODE', 'BARCODE', 'CÓDIGO')];
        cam.querySelectorAll('[data-cs="m"]').forEach((b, j) => { b.textContent = n[j]; b.setAttribute('aria-selected', String(j === mode)); });
        cam.querySelector('.rd-modes').style.setProperty('--rd-m', mode);
        cam.querySelector('.rd-ch').textContent = [L('Pick a food photo from your gallery', 'Wähl ein Essensfoto aus deiner Galerie', 'Elige una foto de comida de tu galería'), L('Take a photo of your food', 'Mach ein Foto von deinem Essen', 'Haz una foto de tu comida'), L('Scan a barcode live', 'Barcode live scannen', 'Escanea un código en vivo')][mode];
        const s = cam.querySelector('[data-cs="go"]'); s.setAttribute('aria-label', n[mode]);
        cam.querySelector('.rd-cv').dataset.m = MODES[mode];
    }
    function camShow(v) {
        /* 11 Dec (completion): the live camera sheet with the result card is redesign-p3.js; this older sheet stays as its fallback */
        if (W.LowiRd3 && W.LowiRd3.cam) { if (v) show(false); return W.LowiRd3.cam(v); }
        camBuild(); setMode(mode);
        cam.querySelector('[data-cs="x"]').setAttribute('aria-label', L('Close', 'Schließen', 'Cerrar'));
        cam.setAttribute('aria-label', L('Camera', 'Kamera', 'Cámara'));
        cam.querySelector('.rd-cn').textContent = L('Food name? Type it in the chat bar.', 'Essensname? Tipp ihn in die Chat-Leiste.', '¿Nombre de comida? Escríbelo en la barra del chat.');
        if (v) { show(false); cam.classList.add('on'); H.classList.add('rd-camon'); } else { cam.classList.remove('on'); H.classList.remove('rd-camon'); }
    }
    /* still inside the tap, so iOS opens the camera or the photo picker */
    function shoot() {
        const m = MODES[mode]; camShow(false);
        try { if (typeof W.openScanner === 'function') { W.openScanner(m); return; } } catch (e) { console.error(e); }
        try { if (W.LowiDex && W.LowiDex.scan) W.LowiDex.scan('cam'); } catch (e) { console.error(e); }
    }
    function initCam() {
        D.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('#rdDock [data-rd="cam"]'); if (!b || typeof W.openScanner !== 'function') return;
            e.preventDefault(); e.stopImmediatePropagation(); camShow(true);
        }, true);
        W.addEventListener('lowi:scan-verdict', () => setTimeout(() => cheer(CHEER), 600));
    }

    /* =================== Phase 4: the widget wardrobe =================== */
    let ward = null;
    const dayKey = t => { const d = new Date(t == null ? Date.now() : t), p = n => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
    const fastStore = () => { try { const o = JSON.parse(ls.get('lowi_fast_v1') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
    const orbit = k => { const b = D.querySelector('.o8-cell.o8-' + k); if (b) { b.click(); return true; } return false; };
    const call = (o, f, ...a) => { try { const x = W[o]; if (x && typeof x[f] === 'function') { x[f](...a); return true; } } catch (e) { console.error(e); } return false; };
    const hm = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
    const LANGS = ['en', 'de', 'es'];
    function widgets() {
        const w = fastStore(), cups = (() => { const n = +((w.water || {})[dayKey()]); return n > 0 ? Math.round(n * 4) / 4 : 0; })();
        let fm = null; try { fm = W.LowiFastDoor && W.LowiFastDoor._model ? W.LowiFastDoor._model() : null; } catch (e) { }
        let kit = null; try { kit = W.LowiKitchen && W.LowiKitchen.state ? W.LowiKitchen.state() : null; } catch (e) { }
        let book = []; try { book = W.LowiBook && W.LowiBook.list ? W.LowiBook.list() : []; } catch (e) { }
        const sl = (() => { const v = D.querySelector('#whHud .o8-sleep .o8-val'); return v ? v.textContent.trim() : ''; })();
        const nm = x => String((x && (x.name || x.n2 || x.label || x.k)) || '').replace(/[-_]/g, ' ');
        const shop = kit && Array.isArray(kit.list) ? kit.list : [], fr = kit && Array.isArray(kit.fridge) ? kit.fridge : [];
        const pct = fm && fm.running ? Math.round(fm.pct) : 0;
        const card = (k, cls, ttl, body, ex) => '<section class="rd-wg ' + cls + '" data-wg="' + k + '"><header><b>' + esc(ttl) + '</b>' + (ex === false ? '' : '<button type="button" class="rd-ex" data-wa="open" data-k="' + k + '" aria-label="' + esc(L('Open ', 'Öffnen: ', 'Abrir ') + ttl) + '">↗</button>') + '</header>' + body + '</section>';
        return '<div class="rd-set">' +
            '<button type="button" data-wa="lang">🌐 ' + LANGS[li()].toUpperCase() + '</button>' +
            '<button type="button" data-wa="open" data-k="settings">🔔 ' + esc(L('Notifications', 'Mitteilungen', 'Avisos')) + '</button>' +
            '<button type="button" data-wa="open" data-k="settings">👤 ' + esc(L('Account', 'Konto', 'Cuenta')) + '</button>' +
            (W.LowiTutorial && W.LowiTutorial.start ? '<button type="button" data-wa="tut">🎓 ' + esc(L('Tutorial', 'Tutorial', 'Tutorial')) + '</button>' : '') + '</div>' +
            '<div class="rd-wgs">' +
            card('feel', 'wide', L('How do you feel?', 'Wie fühlst du dich?', '¿Cómo te sientes?'), '<div class="rd-faces">' + ['😫', '😕', '😐', '🙂', '😄'].map((f, i) => '<button type="button" data-wa="open" data-k="feel" aria-label="' + (i + 1) + '/5">' + f + '</button>').join('') + '</div>') +
            card('water', '', L('Water', 'Wasser', 'Agua'), '<p class="rd-big">' + esc(String(cups)) + '<small> / 6 ' + esc(L('glasses', 'Gläser', 'vasos')) + '</small></p><div class="rd-row"><button type="button" data-wa="water" data-v="sips">' + esc(L('10 sips', '10 Schlucke', '10 sorbos')) + '</button><button type="button" data-wa="water" data-v="cup">' + esc(L('Glass', 'Glas', 'Vaso')) + '</button><button type="button" data-wa="water" data-v="bottle">' + esc(L('Bottle', 'Flasche', 'Botella')) + '</button><button type="button" data-wa="undo" aria-label="' + esc(L('Undo', 'Rückgängig', 'Deshacer')) + '">↶</button></div>') +
            card('fast', '', L('Fasting', 'Fasten', 'Ayuno'), '<button type="button" class="rd-ring" data-wa="open" data-k="fast" style="--p:' + pct + '"><b>' + (fm && fm.running ? hm(fm.elapsed) : '▶') + '</b><small>' + esc(fm && fm.running ? fm.goal + ' h' : L('Start', 'Starten', 'Empezar')) + '</small></button>') +
            card('sleep', '', L('Sleep', 'Schlaf', 'Sueño'), '<button type="button" class="rd-tile" data-wa="open" data-k="sleep">🌙 <b>' + esc(sl || L('Log', 'Eintragen', 'Anotar')) + '</b></button>') +
            card('move', '', L('Move', 'Bewegung', 'Moverse'), '<div class="rd-row">' + [10, 20, 30].map(m => '<button type="button" data-wa="open" data-k="move">' + m + ' min</button>').join('') + '</div>') +
            card('shop', 'wide', L('Shopping list', 'Einkaufsliste', 'Lista de compra'), '<ul class="rd-list">' + (shop.length ? shop.slice(0, 4).map(x => '<li>▢ ' + esc(nm(x)) + (x.n > 1 ? ' ×' + esc(x.n) : '') + '</li>').join('') : '<li class="rd-mute">' + esc(L('Nothing yet', 'Noch nichts', 'Nada aún')) + '</li>') + '</ul><button type="button" class="rd-add" data-wa="open" data-k="shop">+ ' + esc(L('Add item', 'Artikel hinzufügen', 'Añadir')) + '</button>') +
            card('book', '', L('Cookbook', 'Kochbuch', 'Recetario'), '<p class="rd-big">' + book.length + '<small> ' + esc(L('saved', 'gespeichert', 'guardadas')) + '</small></p>' + (book[0] ? '<p class="rd-mute">' + esc(String(book[0].n).slice(0, 40)) + '</p>' : '')) +
            card('lib', '', L('Library', 'Mediathek', 'Biblioteca'), '<button type="button" class="rd-tile" data-wa="open" data-k="lib">▶ <b>' + esc(L('For You', 'Für dich', 'Para ti')) + '</b></button>') +
            card('kitchen', '', L('Kitchen', 'Küche', 'Cocina'), '<p class="rd-big">' + fr.length + '<small> ' + esc(L('in the fridge', 'im Kühlschrank', 'en la nevera')) + '</small></p>') +
            card('creator', '', L('Creator', 'Creator', 'Creador'), '<button type="button" class="rd-tile" data-wa="open" data-k="creator">🎬 <b>' + esc(L('Share to story', 'In Story teilen', 'Compartir en historia')) + '</b></button>') +
            '</div><button type="button" class="rd-old" data-wa="old">' + esc(L('Classic buttons', 'Klassische Knöpfe', 'Botones clásicos')) + '</button>';
    }
    function wardPaint() { if (!ward) return; const b = ward.querySelector('.rd-wb'); const y = b.scrollTop; b.innerHTML = widgets(); b.scrollTop = y; ward.setAttribute('aria-label', L('Widgets', 'Widgets', 'Widgets')); ward.querySelector('[data-wa="close"]').setAttribute('aria-label', L('Close', 'Schließen', 'Cerrar')); }
    function openDoor(k) {
        wardShow(false);
        const ok = {
            settings: () => call('LowiCommunityMe', 'open') || orbit('settings'),
            feel: () => call('LowiCycleDoor', 'open') || orbit('gap'),
            water: () => call('LowiWaterDoor', 'open') || orbit('water'),
            fast: () => call('LowiFastDoor', 'open') || orbit('gap'),
            sleep: () => call('LowiSleepDoor', 'open') || orbit('sleep'),
            move: () => orbit('move'),
            shop: () => call('LowiKitchen', 'open'),
            kitchen: () => call('LowiKitchen', 'open'),
            book: () => call('LowiBook', 'open'),
            lib: () => { libOpen = Date.now(); goTab('foryou'); setTimeout(() => { const t = D.querySelector('.rm-tabs .rm-tab[data-rm="fy"]'); if (t) t.click(); }, 350); return true; },
            creator: () => orbit('joy') || (location.href = 'studio/', true)
        }[k];
        try { if (ok) ok(); } catch (e) { console.error(e); }
    }
    function wardBuild() {
        if (ward) return ward;
        ward = D.createElement('div'); ward.id = 'rdWard'; ward.setAttribute('role', 'dialog'); ward.setAttribute('aria-modal', 'true');
        ward.innerHTML = '<div class="rd-wh"><button type="button" class="rd-pb" data-wa="close">' + IC.x + '</button></div><div class="rd-wb"></div><div class="rd-wgrip" aria-hidden="true"></div>';
        D.body.appendChild(ward);
        ward.addEventListener('click', e => {
            const b = e.target.closest('[data-wa]'); if (!b) return; const a = b.dataset.wa;
            if (a === 'close') wardShow(false);
            else if (a === 'open') openDoor(b.dataset.k);
            else if (a === 'water') { if (call('LowiSpirit', 'water', b.dataset.v)) { cheer(SIP); setTimeout(wardPaint, 300); } else openDoor('water'); }
            else if (a === 'undo') { call('LowiHomeBloomsV2', 'undoWater'); setTimeout(wardPaint, 300); }
            else if (a === 'lang') { try { const n = LANGS[(li() + 1) % 3]; if (W.LowiLang && W.LowiLang.set) W.LowiLang.set(n); } catch (x) { } setTimeout(wardPaint, 300); }
            else if (a === 'tut') { wardShow(false); call('LowiTutorial', 'start', {}); }
            else if (a === 'old') { wardShow(false); H.classList.add('rd-p1-plus'); }
        });
        /* swipe up on the wardrobe's bottom edge, or anywhere when it is scrolled to the top, closes it */
        let sy = 0, st = 0;
        ward.addEventListener('touchstart', e => { sy = e.touches[0].clientY; st = ward.querySelector('.rd-wb').scrollTop; }, { passive: true });
        ward.addEventListener('touchend', e => { const dy = e.changedTouches[0].clientY - sy; const wb = ward.querySelector('.rd-wb'); if (dy < -80 && wb.scrollTop + wb.clientHeight >= wb.scrollHeight - 4 && st === wb.scrollTop) wardShow(false); }, { passive: true });
        return ward;
    }
    function wardShow(v) {
        /* 11 Dec: the in-place wardrobe (redesign-ward.js) takes over when it is on; this one stays as the fallback (?rdward=0) */
        if (W.LowiWardV3 && W.LowiWardV3.on()) { if (v) show(false); return W.LowiWardV3.show(v); }
        /* 11 Dec (completion): the in-place widget wardrobe is redesign-p3.js; this older list stays as its fallback */
        if (W.LowiRd3 && W.LowiRd3.ward) { if (v) { show(false); H.classList.remove('rd-p1-plus'); } return W.LowiRd3.ward(v); }
        wardBuild(); if (v) { show(false); H.classList.remove('rd-p1-plus'); wardPaint(); ward.classList.add('on'); H.classList.add('rd-wardon'); } else { ward.classList.remove('on'); H.classList.remove('rd-wardon'); }
    }
    function initWard() {
        /* a touch strip under the grab handle: pull down to open */
        const pull = D.createElement('div'); pull.id = 'rdPull'; pull.setAttribute('role', 'button'); pull.setAttribute('aria-label', L('Widgets', 'Widgets', 'Widgets')); D.body.appendChild(pull);
        let sy = 0, down = false;
        pull.addEventListener('touchstart', e => { sy = e.touches[0].clientY; down = true; }, { passive: true });
        pull.addEventListener('touchmove', e => { if (down && e.touches[0].clientY - sy > 40) { down = false; wardShow(true); } }, { passive: true });
        pull.addEventListener('touchend', () => { down = false; }, { passive: true });
        pull.addEventListener('click', () => wardShow(true));
        /* "+" opens the wardrobe now (the old buttons stay one tap away inside it: Classic buttons) */
        D.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('#rdDock [data-rd="plus"]'); if (!b) return;
            e.preventDefault(); e.stopImmediatePropagation();
            if (H.classList.contains('rd-p1-plus')) H.classList.remove('rd-p1-plus'); else wardShow(true);
        }, true);
        ['lowi:water', 'lowi:state', 'lowi:meal-logged'].forEach(n => W.addEventListener(n, () => { if (ward && ward.classList.contains('on')) wardPaint(); }));
    }

    /* =================== Phase 5: Community =================== */
    /* For You lives in the Library widget now: its tab is hidden in Community (CSS html.rd-p5), the Library widget still opens it.
       If Community opens on For You by itself, it moves to the chat. Chat and Feed are NOT merged yet (see the handoff, section 6). */
    let libOpen = 0;
    function community() {
        const fix = () => { if (Date.now() - libOpen < 4000) return; const row = D.querySelector('.rm-tabs'); if (!row) return; const fy = row.querySelector('.rm-tab[data-rm="fy"]'); if (fy && fy.getAttribute('aria-selected') === 'true') { const c = row.querySelector('.rm-tab[data-rm="chat"]'); if (c) c.click(); } };
        new MutationObserver(r => { if (curTab() === 'foryou' && r.some(x => x.target.classList && x.target.classList.contains('rm-tab'))) fix(); }).observe(D.body, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    }

    /* everything that leaves Home closes the sheets */
    function sync() {
        if (!onHome()) { if (open) show(false); if (cam && cam.classList.contains('on')) camShow(false); /* 13 Dec 2026: the widget room is the bar's fourth tab and opens from every tab, so leaving Home no longer closes it */ }
        greet();
    }
    function start() {
        /* 11 Dec (Emmanuel: "so many speak bubbles"): ONE bubble source at Home. jelly-talk.js asks this for its idle line, so the rotating
           food greeting replaces her own chatter instead of running beside it. */
        if (FL.p2) W.LowiJellyIdle = () => (onHome() && !open && !H.classList.contains('rd-camon') && !H.classList.contains('rd-wardon')) ? greetLine() : '';
        if (FL.p2) { initChat(); initRide(); let ml = 0; const onMeal = () => { if (Date.now() - ml < 3000) return; ml = Date.now(); if (onHome()) cheer(CHEER); }; D.addEventListener('lowi:meal-logged', onMeal); W.addEventListener('lowi:meal-logged', onMeal); }
        if (FL.p3) initCam();
        if (FL.p4) initWard();
        if (FL.p5) community();
        W.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (ward && ward.classList.contains('on')) wardShow(false); else if (cam && cam.classList.contains('on')) camShow(false); else if (rec) micStop(true); else if (H.classList.contains('rd-typing')) cancelField(); else if (open) show(false); });
        new MutationObserver(sync).observe(H, { attributes: true, attributeFilter: ['class'] });
        sync();
    }
    W.LowiRedesign2._t = { msgs: () => msgs, send, show, isOpen: () => open, cheer: () => cheer(CHEER), camShow, wardShow, widgets, setMode, pushUp, readMs, typing, micStart, micStop, setHist, release, upLeft: () => upLeft };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
