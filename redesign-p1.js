/* LOWiSPIKE redesign Phase 1 (11 Dec 2026). Emmanuel's redesign handoff (tester: "too much, overwhelming, I don't want to hang out in
   the app"): Misty first, chat second, everything else later in a wardrobe. Nothing opens a new page.
   PHASE 1 ONLY: two tabs (Misty, Community), Home without buttons (grab handle on top, the "Talk to Misty" bar at the bottom with
   +, camera, mic and voice), the orbit bubbles, top bar, Profile tab, Circle, Market, spending/receipts and the weekly challenge hidden.
   Hidden, never deleted (redesign-p1.css, all under html.rd-p1).

   FLAG lowi.redesign.p1: ON for the live app (DEFAULT_ON). Off on one phone: open lowispike.com/?redesign=0 (remembered; ?redesign=1
   turns it back on), or localStorage 'lowi.redesign.p1' = '0'. Off for everyone: DEFAULT_ON = false and release.

   Secret Santa: lowispike.com/santa/ is untouched. 13 Dec 2026 (Emmanuel: "My family already has the link ... It doesn't have to be in
   the app anymore"): Community's small tree button that opened it is gone; the page lives only at its own link.

   TODO later phases (not built): Phase 2 Misty's chat panel (one ongoing conversation, grows in place); Phase 3 camera sheet and the
   widget wardrobe (replaces "+" showing the old controls); Phase 4 Community merge (Chat, For You, Feed, Circle into one); Phase 5/6
   Studio. Open points NOT decided here: paywall (monthly only, never annual), the ebook generator, real 3D/AR. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (!W || !D || W.LowiRedesign) return;
    const KEY = 'lowi.redesign.p1', DEFAULT_ON = true;
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    try { const q = new URLSearchParams(location.search).get('redesign'); if (q === '0' || q === '1') ls.set(KEY, q); } catch (e) { }
    const v = ls.get(KEY), on = v === '0' ? false : v === '1' ? true : DEFAULT_ON;
    W.LowiRedesign = { flag: KEY, on, p1: on, set: x => { ls.set(KEY, x ? '1' : '0'); location.reload(); } };
    if (!on) return;
    H.classList.add('rd-p1');

    const li = () => { const l = (H.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const L = (en, de, es) => [en, de, es][li()];
    /* her own name (BH-045): the user may have named her */
    const wnm = t => { try { const B = W.LowiBirthCompanion; return B && B.withName ? B.withName(t) : t; } catch (e) { return t; } };
    const IC = {
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        /* 28 Dec 2026: a barcode in a frame, the sign Scan has elsewhere (the camera sign is the Community's, for a meal) */
        scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 9v6M11 9v6M13.5 9v6M16 9v6"/></svg>',
        cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
        mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
        voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>',
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'
    };
    const host = () => W.LowiHost || null;
    const curTab = () => { try { const h = host(); if (h && h.tab) return h.tab(); } catch (e) { } const a = D.querySelector('#main>.tab.active'); return a ? a.id.replace('tab-', '') : ''; };
    const goTab = t => { try { const h = host(); if (h && h.go) { h.go(t); return; } } catch (e) { console.error(e); } };

    /* the existing Misty chat (lowi-ask.js) is the one chat; the bar is its entry on Home */
    function chat(text, mic) {
        try {
            if (!W.LowiAsk || !W.LowiAsk.open) return;
            W.LowiAsk.open({});
            const el = D.getElementById('lwAsk'), ta = el && el.querySelector('textarea');
            if (ta && text) { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); const s = el.querySelector('[data-ak="send"]'); if (s) s.click(); }
            else if (mic) { const m = el && el.querySelector('[data-ak="mic"]'); if (m) m.click(); }   /* still inside the tap, so iOS opens the mic */
        } catch (e) { console.error(e); }
    }
    function camera() {
        try { if (typeof W.openScanner === 'function') { W.openScanner(); return; } } catch (e) { console.error(e); }
        try { if (W.LowiDex && W.LowiDex.scan) W.LowiDex.scan('cam'); } catch (e) { console.error(e); }
    }
    /* voice: Misty's own talk at Home where she has her aquarium (jelly-talk.js), else the chat with the mic */
    function voice() {
        try { const J = W.LowiJellyHome && W.LowiJellyHome.state && W.LowiJellyHome.state(); if (W.LowiJellyTalk && W.LowiJellyTalk.open && J && J.on) { W.LowiJellyTalk.open(); return; } } catch (e) { console.error(e); }
        chat('', true);
    }

    let dock = null, grab = null;
    function stud(v) { try { const F = W.LowiStudioFrame; if (F && !v && F.isOpen()) F.close(); } catch (e) { console.error(e); } }
    function ward(v) { try { const R = W.LowiRedesign2 && W.LowiRedesign2._t; if (R && R.wardShow) { if (v || H.classList.contains('rd-wardon')) R.wardShow(!!v); return true; } } catch (e) { console.error(e); } return false; }
    const field = () => dock && dock.querySelector('.rd-f .rd-in');
    /* the bar's mode: 'misty' (default, Misty's chat) or another mode set by its owner (e.g. Community's public chat:
       LowiTalkBar.setMode('public', { placeholder: 'Write to everyone', send: text => ... })). The typing, growing and
       recording behaviour stays the same in every mode (redesign-p2.js). */
    const bar = { mode: 'misty', ph: '', send: null };
    W.LowiTalkBar = {
        el: () => dock, field,
        mode: () => bar.mode,
        setMode(m, o) {
            o = o || {}; bar.mode = String(m || 'misty'); bar.ph = bar.mode === 'misty' ? '' : String(o.placeholder || ''); bar.send = bar.mode === 'misty' ? null : (typeof o.send === 'function' ? o.send : null);
            if (dock) { dock.querySelector('.rd-bar').dataset.mode = bar.mode; label(); }
        },
        _send: () => bar.send
    };
    function build() {
        if (dock || !D.body) return;
        grab = D.createElement('div'); grab.id = 'rdGrab'; grab.setAttribute('aria-hidden', 'true'); D.body.appendChild(grab);
        dock = D.createElement('div'); dock.id = 'rdDock';
        /* 12 Dec 2026 (lead audit, Mockups 2 and 3): the field is a textarea that grows line by line (typing state), and the bar carries
           its own typing row (×, mic, send) and recording row (×, live waveform, red dot + timer, send); redesign-p2.js switches them
           with html.rd-typing / html.rd-recing. data-mode="misty" is the bar's mode (LowiTalkBar.setMode, e.g. Community's public mode). */
        /* 13 Dec 2026 (Emmanuel: "the same buttons in the chat should look like in the home ... so it doesn't look like two different chats"):
           the bar is the Community composer's twin: camera, field, mic, send. No "+" (it opened the widget room, which has its own tab) and
           no separate voice button. */
        /* 20 Dec 2026 (chat-first, owner: "the companion interface into page 2 and the community chat into page 1"): the tab row reads
           Community, the companion, Studio, Widgets. The order is the order in the page, so the keyboard and a screen reader follow it. */
        dock.innerHTML = '<form class="rd-bar" autocomplete="off" data-mode="misty"><button type="button" class="rd-i rd-cam" data-rd="cam" data-w="1">' + IC.scan + '<span class="cw-t" aria-hidden="true"></span></button>' +
            '<label class="rd-f"><textarea class="rd-in" rows="1" data-mic="off" enterkeyhint="send" autocapitalize="sentences" maxlength="2000"></textarea></label>' +
            '<button type="button" class="rd-i" data-rd="mic">' + IC.mic + '</button>' +
            '<button type="submit" class="rd-i rd-send rd-send0" data-rd="send">' + IC.up + '</button>' +
            '<div class="rd-tools"><button type="button" class="rd-i rd-x" data-rd="x">' + IC.x + '</button><i class="rd-sp"></i><button type="button" class="rd-i rd-tmic" data-rd="mic">' + IC.mic + '</button><button type="submit" class="rd-i rd-send" data-rd="send">' + IC.up + '</button></div>' +
            '<div class="rd-recrow"><button type="button" class="rd-i rd-x" data-rd="rx">' + IC.x + '</button><span class="rd-wave rd-live" aria-hidden="true">' + Array.from({ length: 30 }, (_, i) => '<i style="height:' + (22 + (i * 37) % 70) + '%"></i>').join('') + '</span><b class="rd-rt"><i class="rd-dot"></i><span>0:00</span></b><button type="button" class="rd-i rd-send" data-rd="rsend">' + IC.up + '</button></div></form>' +
            '<div class="rd-tabs" role="tablist"><button type="button" role="tab" class="rd-t" data-rd="foryou"></button><button type="button" role="tab" class="rd-t" data-rd="home"></button><button type="button" role="tab" class="rd-t" data-rd="widgets"></button><button type="button" role="tab" class="rd-t" data-rd="studio"></button></div>';
        D.body.appendChild(dock);
        label();
        dock.addEventListener('click', e => {
            const b = e.target.closest('[data-rd]'); if (!b) return; const k = b.dataset.rd;
            if (k === 'plus') H.classList.toggle('rd-p1-plus');
            else if (k === 'cam') camera();
            else if (k === 'mic') chat('', true);
            else if (k === 'voice') voice();
            else if (k === 'home' || k === 'foryou') { const over = H.classList.contains('rd-studon') || H.classList.contains('rd-wardon'); H.classList.remove('rd-p1-plus'); stud(false); ward(false); if (curTab() !== k) goTab(k); else if (over && k === 'foryou') { try { W.LowiCommunityTabs.openFirst(); } catch (x) { } } sync(); }
            /* 13 Dec 2026 (Emmanuel: four things in the bar, like ChatGPT): 3 = the creator room, 4 = the widget room */
            else if (k === 'widgets') { stud(false); ward(!H.classList.contains('rd-wardon')); sync(); }
            /* 13 Dec 2026 ("the menu bar disappears when you go into the camera room"): the Studio opens inside the app, under the bar */
            else if (k === 'studio') { if (W.LowiStudioFrame && W.LowiStudioFrame.open()) { H.classList.remove('rd-p1-plus'); ward(false); sync(); return; } try { sessionStorage.setItem('lowi.quick', String(Date.now())); } catch (e) { } location.href = 'studio/'; }
        });
        dock.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const i = field(), t = i.value.trim(); if (!t) { try { i.focus(); } catch (x) { } return; } i.value = ''; i.blur(); if (bar.send && bar.mode !== 'misty') { try { bar.send(t); } catch (x) { console.error(x); } return; } chat(t, false); });
        field().addEventListener('focus', e => { if (!W.LowiAsk && bar.mode === 'misty') e.target.blur(); });
    }
    /* the longest of the words that is not cut off in the field as it is now (small phones, long names); measured, not guessed */
    let pen = null;
    function fits(el, words) {
        try {
            const cs = W.getComputedStyle(el), room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); if (!(room > 0)) return words[0];
            pen = pen || D.createElement('canvas').getContext('2d'); pen.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
            return words.find(w => pen.measureText(w).width <= room - 2) || words[words.length - 1];
        } catch (e) { return words[0]; }
    }
    function label() {
        if (!dock) return;
        const i = field(), full = bar.mode !== 'misty' && bar.ph ? bar.ph : wnm(L('Talk to Misty', 'Mit Misty reden', 'Habla con Misty')); i.setAttribute('aria-label', full);
        /* 28 Dec 2026 (owner: "the camera in the companion is ... for scanning products ... you can say scan product"): the camera says it */
        const cw = dock.querySelector('.rd-cam .cw-t'); if (cw) cw.textContent = L('Scan product', 'Produkt scannen', 'Escanear producto');
        i.placeholder = bar.mode === 'misty' ? fits(i, [full, L('Talk to me', 'Rede mit mir', 'Háblame'), L('Talk', 'Reden', 'Habla')]) : full;
        const n = { plus: L('More', 'Mehr', 'Más'), cam: L('Scan product', 'Produkt scannen', 'Escanear producto'), mic: L('Microphone', 'Mikrofon', 'Micrófono'), voice: L('Voice', 'Stimme', 'Voz'), x: L('Cancel', 'Abbrechen', 'Cancelar'), rx: L('Cancel', 'Abbrechen', 'Cancelar'), send: L('Send', 'Senden', 'Enviar'), rsend: L('Send', 'Senden', 'Enviar') };
        for (const k in n) for (const b of dock.querySelectorAll('[data-rd="' + k + '"]')) b.setAttribute('aria-label', n[k]);
        dock.querySelector('[data-rd="home"]').textContent = wnm('Misty');
        dock.querySelector('[data-rd="foryou"]').textContent = L('Community', 'Community', 'Comunidad');   /* 14 Dec 2026: in Spanish the screen said Comunidad but VoiceOver said Community (the label was copied before the dictionary swapped the text) */
        dock.querySelector('[data-rd="studio"]').textContent = L('Studio', 'Studio', 'Estudio');
        dock.querySelector('[data-rd="widgets"]').textContent = 'Widgets';
        for (const b of dock.querySelectorAll('.rd-t')) b.setAttribute('aria-label', b.textContent);
    }

    /* Community: your avatar opens Profile (the same page the Profile word opened, community-me.js) */
    D.addEventListener('click', e => {
        const p = e.target.closest && e.target.closest('#pfBtn'); if (!p || curTab() !== 'foryou') return;
        const m = D.querySelector('.rm-tabs .rm-menu-btn'); if (!m) return;
        e.preventDefault(); e.stopImmediatePropagation(); m.click();
    }, true);
    function community() {
        const row = D.querySelector('.rm-tabs'); if (!row) return;
        /* Circle is hidden: if Community opened on it, show Chat instead */
        const room = row.querySelector('.rm-tab[data-rm="room"]');
        if (room && room.getAttribute('aria-selected') === 'true') { const c = row.querySelector('.rm-tab[data-rm="chat"]'); if (c) c.click(); }
    }

    let last = '', lastTab = '';
    function sync() {
        const t = curTab(), main = D.getElementById('main'), shown = !!main && !main.classList.contains('hidden');
        H.classList.toggle('rd-home', shown && t === 'home');
        H.classList.toggle('rd-com', shown && t === 'foryou');
        if (t !== 'home') H.classList.remove('rd-p1-plus');
        /* on her tab the shared pill is always the private companion chat (Community may set its public mode while it is shown) */
        if (t === 'home' && bar.mode !== 'misty') W.LowiTalkBar.setMode('misty');
        const sel = H.classList.contains('rd-studon') ? 'studio' : H.classList.contains('rd-wardon') ? 'widgets' : t;
        if (dock) for (const b of dock.querySelectorAll('.rd-t')) b.setAttribute('aria-selected', String(b.dataset.rd === sel));
        if (t === 'foryou') community();
        const l = H.lang + '|' + W.innerWidth + '|' + sel; if (l !== last) { last = l; label(); }   /* the width and the open tab too: the words are fitted to the field, which has no width while it is hidden */
        /* 20 Dec 2026 (chat-first): the app opens on Community, so her tab is now first seen on a tap, not under the launch cover. Without
           the 3D world (Reduce Motion, Save Data, no WebGL) her standing picture is put up by a once-a-second look (jelly-home.js
           stillTick), and until it came the old Home menu showed for a moment. That look also answers this event, so it is asked for
           in the frame her tab appears (this runs before that frame is drawn). The empty key means no portrait was drawn. */
        if (t === 'home' && lastTab !== 'home' && shown && H.classList.contains('bw3-off')) { try { W.dispatchEvent(new CustomEvent('lowi:portrait', { detail: { key: '', why: 'tab' } })); } catch (e) { } }
        lastTab = shown ? t : '';
    }
    W.addEventListener('lowi:studio-frame', () => { try { sync(); } catch (e) { } });
    /* 13 Dec 2026 (owner's iPhone and iPad screenshots: a black band at the bottom of every screen): in the home-screen app the page can
       end above the bottom of the screen by about the status bar's height. Measure that gap (only in the home-screen app, only a small
       one: a split-view window is left alone) so the bar and the rooms reach the real bottom (redesign-p1.css html.rd-gap). */
    function gapFix() {
        try {
            if (!(W.navigator.standalone === true || (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches))) return;
            const sw = W.screen.width, sh = W.screen.height, land = W.innerWidth > W.innerHeight;
            const full = land ? Math.min(sw, sh) : Math.max(sw, sh), gap = Math.round(full - W.innerHeight);
            const on = gap > 2 && gap <= 60 && Math.abs((land ? Math.max(sw, sh) : Math.min(sw, sh)) - W.innerWidth) < 3;
            H.classList.toggle('rd-gap', on); H.style.setProperty('--rd-gap', on ? gap + 'px' : '0px');
        } catch (e) { }
    }
    gapFix(); W.addEventListener('resize', () => setTimeout(gapFix, 120)); W.addEventListener('orientationchange', () => setTimeout(gapFix, 300));
    /* 12 Dec 2026 (Mockup 1: Misty free in her world): Home has no menu any more, so her menu pose (jelly-home.js "holo", docked in the
       glass bubble for 10 s every time Home opens) only hid her. While the redesign's Home is clean she stays free; with the classic
       buttons ("+", rd-p1-plus) or a tour on, the menu pose works as before. */
    W.addEventListener('lowi:aq-holo', e => {
        if (!(e.detail && e.detail.on)) return;
        setTimeout(() => { if (!H.classList.contains('rd-p1') || H.classList.contains('rd-p1-plus') || (W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn())) return; try { W.LowiJellyHome && W.LowiJellyHome.holo && W.LowiJellyHome.holo(false); } catch (x) { } }, 0);
    });
    function start() {
        build(); sync();
        const main = D.getElementById('main');
        let raf = 0; const soon = () => { if (!raf) raf = W.requestAnimationFrame(() => { raf = 0; sync(); }); };
        if (main && W.MutationObserver) { const mo = new MutationObserver(soon); mo.observe(main, { attributes: true, attributeFilter: ['class'] }); for (const t of main.querySelectorAll(':scope>.tab')) mo.observe(t, { attributes: true, attributeFilter: ['class'] }); }
        W.setInterval(sync, 1500);
    }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
