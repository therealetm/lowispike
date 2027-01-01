/* LOWiSPIKE her needs, page layer (19 Dec 2026; the owner's words and the rules are in her-needs-core.js and DECISIONS.md).
   - Reads the last real actions (meals with a picture, Moves, the kitchen, anything completed) from what is saved, never its own
     log, and says how she is: html[data-her] (fine has none) and LowiHerNeeds.body() for her 3D body on Home (jelly-home.js).
   - She eats the picture: after a meal is logged with its photo, the next time Home is in view the photo flies to her as a small
     glowing bite, once per meal. No XP here (the meal's own XP is the meal's).
   - Dead (Level 2 or higher, 14 counted days without any real action): on Home she lies still and grey and her cave is rotten.
     The return, all in the world, no permanent Home control: touch her (she is laid to rest, a small marker stays with her name
     and dates), wipe the cave clean, sign the promise with a finger, and the next one is born at Level 1, looking a bit different.
   - LowiHerNeeds.beforeHTML() is the small "Before her" list on her page (companion.js).
   Kept: lowispike.her.v1 (generation, the marker, who came before; synced with the account like every lowispike.* key) and two
   device keys, lowi.her.seen.v1 (when this phone saw an action, and the time spent inside the app) and lowi.her.applied (the
   generation this phone has applied). window.__lowiNow (a number of ms or a function) moves this module's clock for browser walks
   only; nothing in the app sets it. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement, C = W.LowiHerNeedsCore;
    if (!C || W.LowiHerNeeds) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) { } } };
    const SEEN_KEY = 'lowi.her.seen.v1', APPLIED_KEY = 'lowi.her.applied', ATE_KEY = 'lowi.her.ate';
    const now = () => { const n = W.__lowiNow; const v = typeof n === 'function' ? +n() : +n; return v > 0 && isFinite(v) ? v : Date.now(); };
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || LS.get('lowispike.lang') || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const t = (k, o) => C.t(k, lang(), o);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const RM = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const app = () => { try { const R = W.LowiR2, s = R && R.S && R.S(); return s && typeof s === 'object' ? s : null; } catch (e) { return null; } };
    const J = () => W.LowiJellyHome || null;

    /* ---------- what is kept ---------- */
    let ST = C.parse(LS.get(C.KEY));
    const save = () => { LS.set(C.KEY, JSON.stringify(ST)); };
    function seen() { let o = null; try { o = JSON.parse(LS.get(SEEN_KEY) || 'null'); } catch (e) { o = null; } o = o && typeof o === 'object' ? o : {}; const n = k => (+o[k] > 0 ? +o[k] : 0); return { fed: n('fed'), well: n('well'), strong: n('strong'), any: n('any'), iFed: n('iFed'), iWell: n('iWell'), iStrong: n('iStrong'), iAny: n('iAny'), kit: n('kit') }; }
    const saveSeen = s => LS.set(SEEN_KEY, JSON.stringify(s));
    function kitchen() {
        const out = [];
        try { const o = JSON.parse(LS.get('lowispike.kitchen.v1') || 'null'); (o && Array.isArray(o.items) ? o.items : []).forEach(i => { if (i && +i.at > 0) out.push(+i.at); }); } catch (e) { }
        /* groceries added while shopping (grocery-bucket-core.js: the day's bucket) */
        try { const b = JSON.parse(LS.get('lowi.bucket.v1') || 'null'), days = b && b.days; if (days && typeof days === 'object') Object.keys(days).forEach(d => (Array.isArray(days[d]) ? days[d] : []).forEach(i => { if (i && +i.ts > 0) out.push(+i.ts); })); } catch (e) { }
        return out;
    }
    function level() { try { const s = app(), K = W.LowiWorldHomeCore; return s && K && K.stage ? K.stage(+s.xp || 0, true).index + 1 : 1; } catch (e) { return 1; } }
    function herName() { try { const B = W.LowiBirthCompanion; return (B && B.displayName && B.displayName()) || 'Misty'; } catch (e) { return 'Misty'; } }
    /* her name is read again until she is laid to rest: the name module may load after the first reading */
    function nameDead() { try { if (ST.dead && ST.rite === 0 && W.LowiBirthCompanion && W.LowiBirthCompanion.displayName) { const nm = herName(); if (nm && nm !== ST.dead.name) { ST.dead.name = nm; save(); if (rite) rite.step = -1; } } } catch (e) { } }
    function bornAt() {
        if (ST.born) return ST.born;
        try { const r = JSON.parse(LS.get('lowispike.companion.v1') || 'null'); if (r && +r.created > 0) return +r.created; } catch (e) { }
        return 0;
    }

    /* ---------- the reading ---------- */
    let R = null, lastAny = 0, readAt = 0;
    function compute() {
        const s = app(); if (!s) return R;
        const n = now();
        if (!ST.start) { ST = C.parse(LS.get(C.KEY)); if (!ST.start) { ST.start = n; save(); } }
        const sn = seen(), L = C.last({ logs: s.logs, ledger: s.ledger, kitchen: kitchen(), seen: sn }), base = C.baseOf(ST), lvl = level();
        lastAny = Math.max(L.any, base);
        R = C.read({ last: L, now: n, base, inside: { fed: sn.iFed, well: sn.iWell, strong: sn.iStrong, any: sn.iAny }, level: lvl, dead: ST.dead });
        if (R.life === 'dead' && !ST.dead) {
            ST = C.die(ST, { now: n, at: Math.min(n, C.deathAt(L.any, base, sn.iAny)), name: herName(), lv: lvl, from: bornAt() || ST.start });
            save(); R = C.read({ last: L, now: n, base, inside: {}, level: lvl, dead: ST.dead });
        }
        readAt = performance.now();
        const st = ST.dead ? (ST.rite >= 1 ? 'buried' : 'dead') : R.state === 'fine' ? '' : R.state;
        if ((H.getAttribute('data-her') || '') !== st) { if (st) H.setAttribute('data-her', st); else H.removeAttribute('data-her'); }
        try { syncRite(); } catch (e) { }
        return R;
    }
    const reading = () => (R && performance.now() - readAt < 20000 ? R : compute());
    /* her body on Home (jelly-home.js asks every frame): null when she is fine */
    let bodyC = null, bodyAt = -1e9;
    function body() {
        const p = performance.now(); if (p - bodyAt < 400) return bodyC; bodyAt = p;
        const r = reading(); if (!r) return (bodyC = null);
        if (ST.dead) return (bodyC = { dim: 0.45, slow: 1, low: 1, sleepy: 1, still: 1, grey: 1, gone: ST.rite >= 1 ? 1 : 0 });   /* pale, not dark: you must see her lying there */
        if (birthing) return (bodyC = { dim: 0, slow: 0, low: 0, sleepy: 0, still: 0, grey: 0, gone: birthing === 1 ? 1 : 0 });
        const b = r.body; return (bodyC = b.dim || b.slow || b.low || b.sleepy ? b : null);
    }

    /* the last food picture she was given: its name and when */
    function lastAte() {
        const s = app(), l = s && Array.isArray(s.logs) ? s.logs : []; let b = null;
        for (const x of l) if (x && +x.ts > 0 && +x.ts <= now() && C.logKinds(x).fed && (!b || +x.ts > b.at)) b = { at: +x.ts, name: String(x.t || x.n || x.name || '').replace(/[\u0000-\u001f<>"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) };
        return b;
    }
    /* 1 Jan 2027 (the owner: "based on our history that it already has"): what she was fed in the last seven days, newest first, at most
       eight, each with what it did to her. Names and days only; no numbers, no pictures */
    function fedLately() {
        const s = app(), l = s && Array.isArray(s.logs) ? s.logs : [], n = now(), out = [];
        for (const x of l.slice().sort((a, b) => b.ts - a.ts)) {
            if (!x || !(+x.ts > n - 7 * 864e5) || +x.ts > n) continue; const name = String(x.t || x.n || x.name || '').replace(/[\u0000-\u001f<>"\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (!name) continue;
            const d = Math.floor((new Date(n).setHours(0, 0, 0, 0) - new Date(+x.ts).setHours(0, 0, 0, 0)) / 864e5 + .01), lv = String(x.lvl || x.r || '');
            out.push('"' + name + '" ' + (d < 1 ? 'today' : d < 2 ? 'yesterday' : d + ' days ago') + (/high|spike|red/.test(lv) ? ' (made you sick and weak)' : /low|good|ja/.test(lv) ? ' (made you strong)' : /med|mid/.test(lv) ? ' (was so-so for you)' : '')); if (out.length >= 8) break;
        }
        return out;
    }
    const said = []; let hidAt = 0;   /* what she said in this visit; a new visit (away for half an hour) starts over */
    D.addEventListener('visibilitychange', () => { if (D.hidden) hidAt = Date.now(); else if (hidAt && Date.now() - hidAt > 18e5) said.length = 0; });

    /* ---------- time inside the app is never counted against the person ---------- */
    let tickAt = 0;
    function insideTick() {
        const p = performance.now(), d = tickAt ? Math.min(60000, p - tickAt) : 0; tickAt = p;
        if (D.visibilityState !== 'visible' || !(d > 0)) return;
        const s = seen(); s.iFed += d; s.iWell += d; s.iStrong += d; s.iAny += d; saveSeen(s);
    }
    function mark(kind) {
        const s = seen(), n = now(); s.any = n; s.iAny = 0;
        if (kind === 'fed') { s.fed = n; s.iFed = 0; } if (kind === 'well') { s.well = n; s.iWell = 0; } if (kind === 'strong') { s.strong = n; s.iStrong = 0; }
        saveSeen(s);
    }

    /* ---------- the real actions, as the app announces them ---------- */
    const pending = { bite: null, line: '' };
    function onMeal(ev) {
        const d = (ev && ev.detail) || {}, id = String(d.id == null ? '' : d.id); if (onMeal.last === id && id) return; onMeal.last = id;
        const before = reading(), was = before ? before.fed.lv : 0;
        mark(d.photo || d.via === 'photo' ? 'fed' : '');
        if (d.photo || d.via === 'photo') { if (!ST.dead && LS.get(ATE_KEY) !== id) pending.bite = { id, was }; }
        compute();
    }
    W.addEventListener('lowi:meal-logged', onMeal); D.addEventListener('lowi:meal-logged', onMeal);
    W.addEventListener('lowi:reward', ev => {
        const e = ev && ev.detail && ev.detail.entry, k = C.ledgerKinds(e); if (!k.any) return;
        const before = reading(), was = before ? before.well.lv : 0;
        mark(k.well ? 'well' : ''); if (k.well && was > 0 && !ST.dead) pending.line = 'moved';
        compute();
    });
    W.addEventListener('lowi:kitchen', () => {
        const n = kitchen().length, s = seen(); if (n <= s.kit) { if (n !== s.kit) { s.kit = n; saveSeen(s); } return; }
        s.kit = n; saveSeen(s); mark('strong');
        compute();
    });
    W.addEventListener('lowi:care', () => { mark(''); compute(); });
    W.addEventListener('lowi:state', () => { compute(); });

    /* ---------- Home ---------- */
    const homeTab = () => { const th = D.getElementById('tab-home'); return !!(th && th.classList.contains('active')); };
    const tourOn = () => { try { return !!(W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()); } catch (e) { return false; } };
    function homeUp() {
        if (!homeTab() || D.hidden || tourOn()) return false;
        if (H.classList.contains('lr-on') || H.classList.contains('lr-wait') || H.classList.contains('rd-typing') || H.classList.contains('rd-recing')) return false;
        return !D.querySelector('.r2-ov, #sheetwrap.on, #lwRide:not([hidden]), .ld-shell, .cf-ov, .evc-ov, #lhEvolution, #r2ob, .cam-sheet.on');
    }
    /* where she is on the screen: her drawn body, else her standing picture, else the middle */
    function herBox() {
        try { const j = J(), q = j && j.px && j.px(); if (q && isFinite(q.x)) { const hd = q.head || { x: q.x, y: q.y, r: 50 }; return { x: q.x, y: q.y, hx: hd.x, hy: hd.y, r: Math.max(44, hd.r) }; } } catch (e) { }
        for (const id of ['aqStill', 'spBubble']) { const el = D.getElementById(id), r = el && el.getBoundingClientRect(); if (r && r.width > 20 && r.height > 20) return { x: r.left + r.width / 2, y: r.top + r.height / 2, hx: r.left + r.width / 2, hy: r.top + r.height * 0.4, r: Math.max(44, Math.min(r.width, r.height) * 0.4) }; }
        return { x: W.innerWidth / 2, y: W.innerHeight * 0.42, hx: W.innerWidth / 2, hy: W.innerHeight * 0.38, r: 60 };
    }
    function css() {
        if (D.getElementById('hnCss')) return; const st = D.createElement('style'); st.id = 'hnCss';
        st.textContent =
            /* how she is, without the 3D world: her standing picture carries it (with 3D her own body does, jelly-home.js) */
            'html[data-her="hungry"] #aqStill,html[data-her="unwell"] #aqStill,html[data-her="weak"] #aqStill,html[data-her="hungry"]:not(.aq-on) #spBubble,html[data-her="unwell"]:not(.aq-on) #spBubble,html[data-her="weak"]:not(.aq-on) #spBubble{filter:brightness(.84) saturate(.78)}' +
            'html[data-her="starving"] #aqStill,html[data-her="sick"] #aqStill,html[data-her="veryweak"] #aqStill,html[data-her="starving"]:not(.aq-on) #spBubble,html[data-her="sick"]:not(.aq-on) #spBubble,html[data-her="veryweak"]:not(.aq-on) #spBubble{filter:brightness(.68) saturate(.5)}' +
            'html[data-her="dying"] #aqStill,html[data-her="dying"]:not(.aq-on) #spBubble{filter:brightness(.48) saturate(.25)}' +
            'html[data-her="dead"] #aqStill,html[data-her="dead"]:not(.aq-on) #spBubble{filter:grayscale(1) brightness(.5);rotate:64deg;translate:0 12%}' +
            'html[data-her="buried"] #aqStill,html[data-her="buried"]:not(.aq-on) #spBubble,html.hn-unborn #aqStill,html.hn-unborn:not(.aq-on) #spBubble{opacity:0!important}' +
            /* dying: her light is nearly out, and so is her home; dead: the cave is grey and dull until it is wiped clean (--hn-rot 1..0) */
            'html.aq-on[data-her="dying"] .bw3-canvas{filter:brightness(.6) saturate(.55)!important;transition:filter 1.2s ease}' +
            'html.aq-on[data-her="dead"] .bw3-canvas,html.aq-on[data-her="buried"] .bw3-canvas{filter:grayscale(calc(var(--hn-rot,1)*.92)) sepia(calc(var(--hn-rot,1)*.22)) brightness(calc(1 - var(--hn-rot,1)*.26)) contrast(calc(1 + var(--hn-rot,1)*.06))!important;transition:filter .9s ease}' +
            'html[data-her="dead"]:not(.aq-on) #tab-home,html[data-her="buried"]:not(.aq-on) #tab-home{filter:grayscale(calc(var(--hn-rot,1)*.9)) brightness(calc(1 - var(--hn-rot,1)*.3));transition:filter .9s ease}' +
            '#hnRite{position:fixed;left:0;right:0;top:0;bottom:0;z-index:59;display:none;color:#f1f4fb;font:600 16px/1.35 -apple-system,system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none;overflow:hidden}' +
            'html.hn-rite #hnRite{display:block}' +
            'html.hn-rite #rdDock .rd-bar,html.hn-rite #herLevel,html.hn-rite #jgBub,html.hn-rite #jtBubble,html.hn-rite .aq-hint,html.hn-rite #f3Board{visibility:hidden!important;pointer-events:none!important}' +
            '#hnRite .hn-top{position:absolute;left:20px;right:20px;top:calc(env(safe-area-inset-top,0px) + 54px);text-align:center;text-shadow:0 1px 12px rgba(0,0,0,.85),0 0 2px rgba(0,0,0,.7);pointer-events:none}' +
            '#hnRite .hn-h{margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em}#hnRite .hn-s{margin:6px 0 0;font-size:16px;font-weight:500;opacity:.92}' +
            '#hnRite .hn-hint{position:absolute;left:20px;right:20px;bottom:calc(env(safe-area-inset-bottom,0px) + 104px);margin:0;text-align:center;font-size:16px;text-shadow:0 1px 12px rgba(0,0,0,.9),0 0 2px rgba(0,0,0,.7);pointer-events:none}' +
            '#hnRite .hn-her{position:absolute;margin:0;padding:0;border:0;background:none;border-radius:50%;transform:translate(-50%,-50%);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            '#hnRite .hn-her::after{content:"";position:absolute;inset:8%;border-radius:50%;border:1.5px solid rgba(255,255,255,.5);box-shadow:0 0 22px rgba(255,255,255,.25),inset 0 0 18px rgba(255,255,255,.12);animation:hnBreath 2.6s ease-in-out infinite}' +
            '#hnRite .hn-her:focus-visible::after{border-color:#fff;border-width:3px}' +
            '#hnRite[data-step="0"].hn-going .hn-her::after{animation:hnGo 1.5s ease-out forwards}' +
            '@keyframes hnBreath{0%,100%{opacity:.35;transform:scale(.96)}50%{opacity:.9;transform:scale(1.03)}}@keyframes hnGo{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.9)}}' +
            '#hnRite .hn-mote{position:absolute;width:7px;height:7px;border-radius:50%;background:radial-gradient(circle,#fff,rgba(255,255,255,.2) 60%,transparent);pointer-events:none;animation:hnMote 1.9s ease-out forwards}' +
            '@keyframes hnMote{0%{opacity:0;transform:translate(0,0) scale(.6)}18%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-150px) scale(1.2)}}' +
            /* the rot in her cave: murk on her things, a few flies over it */
            '#hnRite .hn-spot{position:absolute;margin:0;padding:0;border:0;border-radius:50%;transform:translate(-50%,-50%);cursor:pointer;-webkit-tap-highlight-color:transparent;' +
            'background:radial-gradient(ellipse at 42% 40%,rgba(58,66,34,.92),rgba(40,48,30,.78) 42%,rgba(30,34,24,.4) 66%,transparent 74%);transition:opacity .35s ease,transform .35s ease}' +
            '#hnRite .hn-spot.done{opacity:0!important;transform:translate(-50%,-50%) scale(1.3);pointer-events:none}#hnRite .hn-spot:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
            '#hnRite .hn-spot i{position:absolute;left:50%;top:38%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#0b0d08;box-shadow:0 0 2px rgba(0,0,0,.8);animation:hnFly 1.7s linear infinite}' +
            '#hnRite .hn-spot i:nth-child(2){animation-duration:2.3s;animation-direction:reverse;top:30%}#hnRite .hn-spot i:nth-child(3){animation-duration:1.3s;top:46%}' +
            '@keyframes hnFly{0%{transform:rotate(0) translate(22px) rotate(0)}50%{transform:rotate(180deg) translate(13px) rotate(-180deg)}100%{transform:rotate(360deg) translate(22px) rotate(-360deg)}}' +
            '#hnRite[data-step="0"] .hn-spot{pointer-events:none}' +
            '#hnRite .hn-dots{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);display:flex;gap:7px;justify-content:center;pointer-events:none}#hnRite .hn-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.3)}#hnRite .hn-dots i.on{background:#fff}' +
            /* the promise */
            '#hnRite .hn-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-54%);width:min(340px,calc(100vw - 28px));box-sizing:border-box;padding:20px 16px 14px;border-radius:26px;text-align:center;touch-action:none;' +
            'background:rgba(16,24,48,.62);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);border:1px solid rgba(255,255,255,.24);box-shadow:0 14px 40px rgba(0,4,24,.5)}' +
            '#hnRite .hn-card h2{margin:0 0 8px;font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;opacity:.72}#hnRite .hn-card p{margin:0}#hnRite .hn-vow{font-size:20px;font-weight:700;line-height:1.3}' +
            '#hnRite .hn-pad{position:relative;display:block;width:100%;aspect-ratio:300/90;margin:16px 0 4px;border-radius:14px;background:rgba(255,255,255,.07);touch-action:none;cursor:crosshair;outline:none}' +
            '#hnRite .hn-pad:focus-visible{box-shadow:0 0 0 3px #fff}#hnRite .hn-pad svg{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}#hnRite .hn-pad .hn-line{stroke:rgba(255,255,255,.45);stroke-width:1}' +
            '#hnRite .hn-pad .hn-ink{fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}#hnRite .hn-ask{font-size:14px;font-weight:500;opacity:.8;min-height:20px}' +
            '#hnRite .hn-row{display:flex;gap:10px;justify-content:space-between;margin-top:12px}#hnRite .hn-b{display:grid;place-items:center;width:56px;height:56px;margin:0;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            '#hnRite .hn-b svg{width:26px;height:26px}#hnRite .hn-b[disabled]{opacity:.3;cursor:default}#hnRite .hn-ok:not([disabled]){background:linear-gradient(135deg,#8fe7ff,#5aa1fb);color:#06122e;border-color:transparent}#hnRite .hn-b:active:not([disabled]){transform:scale(.94)}' +
            /* birth */
            '#hnRite .hn-glow{position:absolute;width:40px;height:40px;margin:-20px;border-radius:50%;background:radial-gradient(circle,#fff,rgba(190,235,255,.75) 34%,rgba(140,200,255,.2) 62%,transparent 72%);pointer-events:none;animation:hnBirth 2.6s ease-out forwards}' +
            '@keyframes hnBirth{0%{opacity:0;transform:scale(.3)}30%{opacity:1;transform:scale(3)}70%{opacity:.9;transform:scale(9)}100%{opacity:0;transform:scale(15)}}' +
            /* the marker in her home */
            '#hnMark{position:fixed;z-index:2;left:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 176px);width:64px;height:80px;margin:0;pointer-events:none;transform-origin:50% 100%;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5));transition:opacity .5s ease}' +
            '#hnMark[hidden]{display:none}#hnMark svg{width:100%;height:100%;display:block;overflow:visible}#hnMark.hn-rise{animation:hnRise 1.4s cubic-bezier(.2,.8,.2,1) both}@keyframes hnRise{0%{opacity:0;transform:var(--hn-mt,none) translateY(30px) scale(.7)}100%{opacity:1;transform:var(--hn-mt,none)}}' +
            /* the bite she eats */
            '.hn-bite{position:fixed;left:0;top:0;z-index:4;width:44px;height:44px;margin:-22px;border-radius:50%;pointer-events:none;background:#bfefff center/cover no-repeat;border:2px solid rgba(255,255,255,.9);box-shadow:0 0 18px 6px rgba(160,230,255,.75),0 0 44px 16px rgba(120,200,255,.35)}' +
            /* "Before her" on her page */
            '.hn-before{margin:18px 0 6px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}.hn-before h3{margin:0 0 6px;font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;opacity:.7}.hn-before p{margin:3px 0;font-size:15px;line-height:1.35}' +
            '@media (max-height:600px){#hnRite .hn-top{top:calc(env(safe-area-inset-top,0px) + 40px)}#hnRite .hn-h{font-size:19px}#hnRite .hn-vow{font-size:18px}#hnRite .hn-card{padding:14px 14px 12px}#hnRite .hn-pad{margin-top:10px}}' +
            '@media (prefers-reduced-motion:reduce){#hnRite .hn-her::after,#hnRite .hn-spot i,#hnMark.hn-rise{animation:none}#hnRite .hn-mote,#hnRite .hn-glow{animation-duration:.01s}html.aq-on .bw3-canvas,#hnRite .hn-spot{transition:none!important}}';
        D.head.appendChild(st);
    }

    /* ---------- she eats the picture ---------- */
    let recent = [], lineN = 0;
    function say(state) {
        const s = C.line(state, lang(), { recent }); if (!s) return false;
        let ok = false; try { const T = W.LowiJellyTalk; ok = !!(T && T.tell && T.tell(s)); } catch (e) { ok = false; }
        if (ok) { recent.push(s); if (recent.length > 4) recent.shift(); }
        return ok;
    }
    function picOf(id) {
        try { const s = app(), l = s && (s.logs || []).find(x => x && (String(x.id) === id || x.eventId === id)); const MJ = W.LowiMealJournal; let u = l && MJ && MJ.thumbOf ? MJ.thumbOf(l) : (l && l.photo); u = typeof u === 'string' ? u : ''; return /^(data:image\/|blob:|https:\/\/)[^"')\s]+$/.test(u) ? u : ''; } catch (e) { return ''; }
    }
    function feed(b) {
        css(); LS.set(ATE_KEY, b.id);
        const box = herBox(), el = D.createElement('i'); el.className = 'hn-bite'; el.setAttribute('aria-hidden', 'true');
        const u = picOf(b.id); if (u) el.style.backgroundImage = 'url("' + u + '")';
        const x0 = W.innerWidth / 2, y0 = W.innerHeight - 150, x1 = box.hx, y1 = box.hy + box.r * 0.35;
        D.body.appendChild(el);
        const done = () => { el.remove(); try { const j = J(); j && j.mark && j.mark('\u2665'); } catch (e) { } try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } setTimeout(() => say('ate'), 350); try { W.dispatchEvent(new CustomEvent('lowi:her-ate', { detail: { id: b.id } })); } catch (e) { } compute(); };
        try { const j = J(); j && j.awake && j.awake(20); } catch (e) { }
        if (RM() || !el.animate) { el.style.transform = 'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)'; setTimeout(done, 900); return; }
        const a = el.animate([
            { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1)', opacity: 0 },
            { transform: 'translate(' + (x0 + (x1 - x0) * 0.25) + 'px,' + (y0 + (y1 - y0) * 0.55 - 40) + 'px) scale(1.05)', opacity: 1, offset: 0.3 },
            { transform: 'translate(' + (x0 + (x1 - x0) * 0.8) + 'px,' + (y1 - 26) + 'px) scale(.7)', opacity: 1, offset: 0.78 },
            { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.16)', opacity: 0.2 }
        ], { duration: 1500, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
        a.onfinish = done; a.oncancel = done;
    }

    /* ---------- the marker ---------- */
    function markSVG(m) {
        const yr = a => (a ? new Date(a).getFullYear() : ''), y0 = yr(m.from), y1 = yr(m.to), years = y0 && y0 !== y1 ? y0 + '\u2013' + y1 : String(y1 || '');
        const nm = esc(m.name || ''), fs = nm.length > 9 ? 7.4 : nm.length > 6 ? 9 : 11;
        return '<svg viewBox="0 0 64 80" aria-hidden="true"><ellipse cx="32" cy="75" rx="27" ry="4.5" fill="rgba(0,0,0,.4)"/>' +
            '<path d="M9 76V30C9 15 19 6 32 6s23 9 23 24v46z" fill="#59627a" stroke="#aeb9d4" stroke-width="1.4"/><path d="M13 76V31C13 18 21 10 32 10" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.2"/>' +
            '<circle cx="32" cy="22" r="5.5" fill="none" stroke="#e7ecfa" stroke-width="1.3"/><path d="M29 27.5v6M32 27.5v7.5M35 27.5v6" stroke="#e7ecfa" stroke-width="1.1" stroke-linecap="round"/>' +
            '<text x="32" y="47" text-anchor="middle" font-family="-apple-system,system-ui,sans-serif" font-weight="700" font-size="' + fs + '" fill="#f3f6ff">' + nm + '</text>' +
            '<text x="32" y="57" text-anchor="middle" font-family="-apple-system,system-ui,sans-serif" font-weight="600" font-size="6.6" fill="#d3dbf0">' + esc(years) + '</text>' +
            (m.sig ? '<g transform="translate(15,60) scale(.113)"><path d="' + C.sigPath(m.sig) + '" fill="none" stroke="#f3f6ff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>' : '') + '</svg>';
    }
    let markEl = null, markSig = '', markAt = -1e9;
    function paintMark(rise) {
        const m = ST.mark, want = !!m && homeTab() && !H.classList.contains('lr-on') && !H.classList.contains('lr-wait') && !D.querySelector('.cf-ov, .evc-ov, .ld-shell, #lhEvolution');
        if (!markEl) { if (!want) return; css(); markEl = D.createElement('div'); markEl.id = 'hnMark'; markEl.setAttribute('data-noi18n', ''); markEl.setAttribute('role', 'img'); D.body.appendChild(markEl); }
        if (markEl.hidden === want) markEl.hidden = !want;
        if (!want) return;
        const sig = JSON.stringify(m) + lang();
        if (sig !== markSig) { markSig = sig; markEl.innerHTML = markSVG(m); markEl.setAttribute('aria-label', t('mark', { name: m.name, from: C.dateText(m.from, lang()), to: C.dateText(m.to, lang()) })); }
        if (rise) { markEl.classList.remove('hn-rise'); void markEl.offsetWidth; markEl.classList.add('hn-rise'); }
        if (performance.now() - markAt > 600) { markEl.style.left = ''; markEl.style.top = ''; markEl.style.bottom = ''; markEl.style.transform = ''; markEl.style.opacity = ''; markEl.style.removeProperty('--hn-mt'); }
    }
    /* with the 3D world it stands on the ground of her home and stays there when you look round (the garden's own measure) */
    const prop = {
        tick(dt, e) {
            if (!markEl || markEl.hidden || !ST.mark) return;
            let v = null; try { const h = W.LowiHomeStream; v = h && h.view && (!h.wants || h.wants()) ? h.view() : null; } catch (x) { v = null; }
            if (!v || !isFinite(v.yaw) || !(v.tanY > 0) || !e || !e.vw || !e.vw.r) return;
            markAt = performance.now();
            const q = C.project(C.MARK.x, 0, C.MARK.z, v), r = e.vw.r;
            if (!q || Math.abs(q.nx) > 1.25 || Math.abs(q.ny) > 1.2) { markEl.style.opacity = '0'; return; }
            const hpx = Math.max(34, Math.min(120, C.MARK.h / (q.f * v.tanY) * r.height / 2)), k = hpx / 80;
            const x = r.left + (q.nx + 1) / 2 * r.width, y = r.top + (1 - q.ny) / 2 * r.height;
            const tf = 'translate(' + (x - 32).toFixed(1) + 'px,' + (y - 80).toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
            markEl.style.left = '0'; markEl.style.top = '0'; markEl.style.bottom = 'auto'; markEl.style.transform = tf; markEl.style.setProperty('--hn-mt', tf); markEl.style.opacity = '1';
        },
        off() { }
    };
    let tries = 0; (function boot() { const j = J(); if (j && j.props && j.props.add) { j.props.add(prop); return; } if (++tries < 240) setTimeout(boot, 500); })();

    /* ---------- the return: bury her, clean the cave, the promise, the birth ---------- */
    let rite = null, birthing = 0;
    const IC = { again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5v5h5"/><path d="M5.5 14a7 7 0 1 0 1.2-6.6L4 10"/></svg>', ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' };
    const SPOTS = [[0.2, 0.62, 104], [0.74, 0.58, 96], [0.46, 0.76, 128], [0.86, 0.8, 92], [0.12, 0.84, 100]];
    function setRot(k) { H.style.setProperty('--hn-rot', String(Math.max(0, Math.min(1, k)).toFixed(2))); }
    function buildRite() {
        css();
        const el = D.createElement('div'); el.id = 'hnRite'; el.setAttribute('data-noi18n', ''); el.setAttribute('data-rda', 'skip');   /* a moment in her world, not a window: no Back for it */
        el.innerHTML = '<div class="hn-top"><p class="hn-h" role="status" aria-live="polite"></p><p class="hn-s"></p></div><div class="hn-stage"></div><p class="hn-hint"></p><div class="hn-dots" aria-hidden="true"></div>';
        /* nothing under it is touched: she is not petted, no crumb is dropped, her page does not open */
        ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend', 'dblclick'].forEach(n => el.addEventListener(n, ev => ev.stopPropagation()));
        el.addEventListener('touchmove', ev => { if (ev.cancelable) ev.preventDefault(); }, { passive: false });
        D.body.appendChild(el);
        return { el, h: el.querySelector('.hn-h'), s: el.querySelector('.hn-s'), stage: el.querySelector('.hn-stage'), hint: el.querySelector('.hn-hint'), dots: el.querySelector('.hn-dots'), step: -1, lang: '' };
    }
    function paintRite() {
        if (!rite) return; const st = birthing ? 3 : ST.rite, nm = ST.dead ? ST.dead.name : herName();
        if (rite.step === st && rite.lang === lang()) { if (st === 0) placeHer(); return; }
        rite.step = st; rite.lang = lang(); rite.el.setAttribute('data-step', String(st)); rite.el.classList.remove('hn-going');
        rite.stage.textContent = ''; rite.dots.textContent = '';
        if (st === 0) {
            setRot(1); rite.h.textContent = t('gone', { name: nm }); rite.s.textContent = t('waited'); rite.hint.textContent = t('bury');
            spots(false);
            const b = D.createElement('button'); b.type = 'button'; b.className = 'hn-her'; b.setAttribute('aria-label', t('buryA', { name: nm })); rite.stage.appendChild(b); rite.her = b; placeHer();
            b.addEventListener('click', layToRest);
        } else if (st === 1) {
            rite.h.textContent = t('rest', { name: nm }); rite.s.textContent = ''; rite.hint.textContent = t('clean');
            spots(true);
        } else if (st === 2) {
            setRot(0); rite.h.textContent = ''; rite.s.textContent = ''; rite.hint.textContent = '';
            promise();
        } else {
            setRot(0); rite.h.textContent = ''; rite.s.textContent = ''; rite.hint.textContent = '';
        }
    }
    function placeHer() { if (!rite || !rite.her) return; const b = herBox(), d = Math.round(Math.max(120, Math.min(260, b.r * 2.6))); rite.her.style.width = rite.her.style.height = d + 'px'; rite.her.style.left = Math.round((b.x + b.hx) / 2) + 'px'; rite.her.style.top = Math.round((b.y + b.hy) / 2) + 'px';
        /* never murk on her: she is the one you see (she may still be sinking to her place, so this is asked again) */
        (rite.spots || []).forEach(o => { const r = o.el.style, w = parseFloat(r.width) || 0, sx = parseFloat(r.left) || 0, sy = parseFloat(r.top) || 0, cx = (b.x + b.hx) / 2, cy = (b.y + b.hy) / 2; r.display = Math.hypot(sx - cx, sy - cy) < d * 0.5 + w * 0.45 ? 'none' : ''; }); }
    function layToRest() {
        if (!rite || rite.busy || !ST.dead || ST.rite > 0) return; rite.busy = true; rite.el.classList.add('hn-going');
        const b = herBox();
        if (!RM()) for (let i = 0; i < 9; i++) { const m = D.createElement('i'); m.className = 'hn-mote'; m.style.left = (b.x + (Math.random() - 0.5) * b.r * 1.6) + 'px'; m.style.top = (b.y + (Math.random() - 0.5) * b.r) + 'px'; m.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 70) + 'px'); m.style.animationDelay = (i * 0.09) + 's'; rite.el.appendChild(m); setTimeout(() => m.remove(), 3200); }
        try { navigator.vibrate && navigator.vibrate(12); } catch (e) { }
        setTimeout(() => { ST = C.bury(ST); save(); bodyAt = -1e9; rite.busy = false; compute(); paintRite(); paintMark(true); }, RM() ? 250 : 1300);
    }
    function spots(live) {
        const vw = W.innerWidth, vh = W.innerHeight, small = vh < 600 ? 0.8 : 1; rite.spots = [];
        SPOTS.forEach((p, i) => {
            const b = D.createElement('button'); b.type = 'button'; b.className = 'hn-spot'; b.setAttribute('aria-label', t('cleanA'));
            const size = Math.round(p[2] * small); b.style.width = size + 'px'; b.style.height = Math.round(size * 0.72) + 'px'; b.style.left = Math.round(p[0] * vw) + 'px'; b.style.top = Math.round((0.46 + (p[1] - 0.46) * 0.84) * (vh - 150)) + 'px';
            b.innerHTML = '<i></i><i></i><i></i>'; b.setAttribute('data-no-bx', ''); if (!live) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
            rite.stage.appendChild(b); const o = { el: b, dirt: 1, done: false }; rite.spots.push(o);
            if (live) b.addEventListener('click', () => wipe(o, 1));
        });
        if (!live) { placeHer(); return; }
        dots();
        /* a wipe: a finger moving over a spot takes it away bit by bit */
        let lastPt = null;
        const move = ev => { const p = [ev.clientX, ev.clientY]; if (lastPt && (ev.buttons || ev.pointerType === 'touch')) { const d = Math.hypot(p[0] - lastPt[0], p[1] - lastPt[1]); if (d > 0) rite.spots.forEach(o => { if (o.done) return; const r = o.el.getBoundingClientRect(); if (p[0] >= r.left && p[0] <= r.right && p[1] >= r.top && p[1] <= r.bottom) wipe(o, d / 150); }); } lastPt = p; };
        rite.stage.addEventListener('pointerdown', ev => { lastPt = [ev.clientX, ev.clientY]; });
        rite.stage.addEventListener('pointermove', move); rite.el.addEventListener('pointermove', move);
        rite.el.addEventListener('pointerdown', ev => { lastPt = [ev.clientX, ev.clientY]; });
    }
    function dots() { if (!rite || !rite.spots) return; rite.dots.innerHTML = rite.spots.map(o => '<i' + (o.done ? ' class="on"' : '') + '></i>').join(''); }
    function wipe(o, amt) {
        if (!rite || o.done || ST.rite !== 1) return; o.dirt = Math.max(0, o.dirt - amt); o.el.style.opacity = String(0.25 + 0.75 * o.dirt);
        if (o.dirt > 0.02) return;
        o.done = true; o.el.classList.add('done'); try { navigator.vibrate && navigator.vibrate(6); } catch (e) { }
        const left = rite.spots.filter(x => !x.done).length; setRot(left / rite.spots.length); dots();
        if (!left) setTimeout(() => { ST = C.step(ST, 2); save(); paintRite(); }, RM() ? 200 : 900);
    }
    function promise() {
        const card = D.createElement('div'); card.className = 'hn-card'; card.setAttribute('role', 'group'); card.setAttribute('aria-label', t('promiseT'));
        card.innerHTML = '<h2>' + esc(t('promiseT')) + '</h2><p class="hn-vow">' + esc(t('promise')) + '</p>' +
            '<div class="hn-pad" tabindex="0" role="button" aria-label="' + esc(t('signA')) + '"><svg viewBox="0 0 300 90" preserveAspectRatio="none"><path class="hn-line" d="M18 68H282"/><path class="hn-ink" d=""/></svg></div>' +
            '<p class="hn-ask">' + esc(t('sign')) + '</p>' +
            '<div class="hn-row"><button type="button" class="hn-b hn-again" aria-label="' + esc(t('again')) + '" disabled>' + IC.again + '</button><button type="button" class="hn-b hn-ok" aria-label="' + esc(t('keep')) + '" disabled>' + IC.ok + '</button></div>';
        rite.stage.appendChild(card);
        const pad = card.querySelector('.hn-pad'), ink = card.querySelector('.hn-ink'), again = card.querySelector('.hn-again'), ok = card.querySelector('.hn-ok'), ask = card.querySelector('.hn-ask');
        let strokes = [], cur = null;
        const pt = ev => { const r = pad.getBoundingClientRect(); return [(ev.clientX - r.left) / Math.max(1, r.width) * C.SIG.W, (ev.clientY - r.top) / Math.max(1, r.height) * C.SIG.H]; };
        const draw = () => { const s = C.sigPack(strokes); ink.setAttribute('d', C.sigPath(s)); const good = C.sigOk(s); ok.disabled = !good; again.disabled = !s; ask.style.visibility = s ? 'hidden' : 'visible'; return s; };
        pad.addEventListener('pointerdown', ev => { ev.preventDefault(); try { pad.setPointerCapture(ev.pointerId); } catch (e) { } cur = [pt(ev)]; strokes.push(cur); draw(); });
        pad.addEventListener('pointermove', ev => { if (!cur) return; cur.push(pt(ev)); draw(); });
        const end = () => { cur = null; draw(); };
        pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
        /* without a finger (keyboard, switch control): Enter or Space signs with a plain stroke */
        pad.addEventListener('keydown', ev => { if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); strokes = [[[40, 62], [70, 30], [96, 64], [128, 34], [160, 62], [200, 44], [256, 58]]]; draw(); ok.focus(); });
        again.addEventListener('click', () => { strokes = []; cur = null; draw(); });
        ok.addEventListener('click', () => { const s = C.sigPack(strokes); if (!C.sigOk(s) || rite.busy) return; rite.busy = true; born(s); });
    }
    /* the promise is signed: the ledger gets its marker, her XP starts again, and the next one is born */
    function born(sig) {
        const s = app(); if (!s || !ST.dead || !Array.isArray(s.ledger)) { if (rite) rite.busy = false; return; }
        const n = now(), res = C.rebirth(ST, { now: n, sig, xp: +s.xp || 0, led: C.ledgerSum(s.ledger) }); if (!res) { rite.busy = false; return; }
        birthing = 1; bodyAt = -1e9; H.classList.add('hn-unborn');
        s.ledger.push(res.entry); applyReset(s, res.st.gen);
        ST = res.st; save();
        /* her record: the same birthday (the same sign and colours), the next name of her pool, born today */
        try {
            const B = W.LowiBirthCompanionCore, raw = JSON.parse(LS.get('lowispike.companion.v1') || 'null');
            if (B && raw && B.validDate && B.validDate(raw.bday)) {
                const nn = (raw.n | 0) + 1, g = B.generate({ bday: raw.bday, btime: raw.btime, n: nn, salt: raw.salt });
                const rec = { v: 1, bday: raw.bday, btime: raw.btime || '', n: nn, name: (g && (g.autoName || g.name)) || raw.name, created: n }; if (raw.salt) rec.salt = raw.salt;
                LS.set('lowispike.companion.v1', JSON.stringify(rec));
                try { if (W.LowiHerbIdentity && W.LowiHerbIdentity.setCustomName) W.LowiHerbIdentity.setCustomName(rec.name); } catch (e) { }
            }
        } catch (e) { }
        const s2 = seen(); s2.iFed = s2.iWell = s2.iStrong = s2.iAny = 0; saveSeen(s2);
        try { W.dispatchEvent(new CustomEvent('lowi:companion', { detail: Object.assign({}, W.LowiBirthCompanion && W.LowiBirthCompanion.get ? W.LowiBirthCompanion.get() : {}, { reborn: true }) })); } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:state', { detail: { rebirth: ST.gen } })); } catch (e) { }
        /* the bar under her reads her name only when the language changes: put the new name there now */
        try { const was = res.gone && res.gone.name, nw = herName(), f = D.querySelector('#rdDock .rd-f .rd-in'); if (f && was && nw && was !== nw && f.placeholder.indexOf(was) >= 0) { f.placeholder = f.placeholder.split(was).join(nw); f.setAttribute('aria-label', f.placeholder); } } catch (e) { }
        compute(); paintRite(); paintMark(false);
        const c = { x: W.innerWidth / 2, y: W.innerHeight * 0.42 }, g = D.createElement('i'); g.className = 'hn-glow'; g.style.left = c.x + 'px'; g.style.top = c.y + 'px'; rite.el.appendChild(g);
        try { navigator.vibrate && navigator.vibrate([10, 60, 16]); } catch (e) { }
        setTimeout(() => { birthing = 2; bodyAt = -1e9; H.classList.remove('hn-unborn'); if (rite) { rite.h.textContent = t('born', { name: herName() }); rite.s.textContent = t('born2'); } }, RM() ? 150 : 1100);
        setTimeout(() => { birthing = 0; bodyAt = -1e9; if (rite) rite.busy = false; syncRite(); try { const j = J(); j && j.mark && j.mark('\u2665'); } catch (e) { } }, RM() ? 3200 : 4600);
    }
    /* her XP counts from the marker; what kept her old level (the retained stage, the curve floor) starts again too. The ledger
       itself is untouched. Also run on a phone that learns of a rebirth held on another one. */
    function applyReset(s, gen) {
        s.xp = C.reconcile(+s.xp || 0, s.ledger);
        if (s.herb && typeof s.herb === 'object') s.herb.stageIndex = 0;
        try { const T = W.LowiHerbTamagotchi, p = T && T.readPrefs && T.readPrefs(); if (p && T.savePrefs) { p.highestStage = 0; p.lastSeenStage = 0; T.savePrefs(p); } } catch (e) { }
        LS.del('lowi.lvFloor'); LS.set(APPLIED_KEY, String(gen));
        try { W.LowiHerbCore && W.LowiHerbCore.sync && W.LowiHerbCore.sync(s); } catch (e) { }
        try { W.LowiR2 && W.LowiR2.save && W.LowiR2.save(); } catch (e) { }
    }
    /* another phone of this account held the rite (the generation arrived with the account sync): this phone follows */
    function follow() {
        const fresh = C.parse(LS.get(C.KEY)); if (JSON.stringify(fresh) !== JSON.stringify(ST) && !(rite && rite.busy)) ST = fresh;
        const s = app(); if (!s || !ST.gen || +LS.get(APPLIED_KEY) >= ST.gen || ST.dead) return;
        if (!C.marker(s.ledger)) return;   /* the ledger with its marker has not arrived yet */
        applyReset(s, ST.gen); try { W.dispatchEvent(new CustomEvent('lowi:state', { detail: { rebirth: ST.gen } })); } catch (e) { }
    }
    function syncRite() {
        const want = (!!ST.dead || birthing > 0) && homeUp();
        if (want && !rite) rite = buildRite();
        if (H.classList.contains('hn-rite') !== want) H.classList.toggle('hn-rite', want);
        if (want) paintRite();
        else if (rite && !ST.dead && !birthing) { rite.el.remove(); rite = null; H.style.removeProperty('--hn-rot'); }
    }

    /* ---------- the slow beat ---------- */
    function beat() {
        insideTick(); follow(); nameDead();
        try { syncRite(); paintMark(false); } catch (e) { }
        if (ST.dead || birthing || !homeUp()) return;
        if (pending.bite) { let ok = false; try { const j = J(), st = j && j.state && j.state(); ok = !st || st.on || H.classList.contains('bw3-off'); } catch (e) { ok = true; } if (ok) { const b = pending.bite; pending.bite = null; pending.line = ''; setTimeout(() => feed(b), 500); } }
        else if (pending.line) { if (say(pending.line)) pending.line = ''; }
    }
    setInterval(beat, 700);
    setInterval(() => { if (!D.hidden) compute(); }, 20000);
    D.addEventListener('visibilitychange', () => { tickAt = performance.now(); if (!D.hidden) compute(); });
    W.addEventListener('lowi:lang', () => { markSig = ''; if (rite) paintRite(); });
    let boots = 0; (function start() { if (app()) { css(); follow(); compute(); return; } if (++boots < 200) setTimeout(start, 300); })();

    W.LowiHerNeeds = {
        read: () => compute(), state: () => { const r = reading(); return ST.dead ? (ST.rite >= 1 ? 'buried' : 'dead') : r ? r.state : 'fine'; },
        body, dead: () => !!ST.dead || birthing > 0, gen: () => ST.gen, mark: () => ST.mark, past: () => ST.past.slice(),
        /* one line of hers about how she is ('' when she has nothing to say: she is fine or gone) */
        line: () => {
            if (ST.dead || birthing) return ''; const r = reading(); if (!r) return '';
            /* 1 Jan 2027: what she says is true now (COMPANION.md): a need that is not met, else what she ate last, the time of day, or that
               she is well. Everything said once in this visit: she keeps quiet rather than repeat herself */
            const ate = lastAte(), pool = r.life === 'dying' ? ['dying'] : C.KINDS.filter(k => r[k].lv > 0).sort((a, b) => r[b].lv - r[a].lv).map(k => r[k].name);
            const kinds = !ate && !seen().fed && level() < 3 && r.life !== 'dying' ? ['fresh'] : pool.length ? pool : C.kindsNow({ now: now(), ate });
            for (let i = 0; i < kinds.length; i++) { const s = C.line(kinds[(lineN + i) % kinds.length], lang(), { recent: said, ate, once: true }); if (s) { lineN++; said.push(s); return s; } }
            return '';
        },
        /* what is true now, for her answers in the chat (lowi-ai `facts`): the time, what she ate last, how she is. Nothing else leaves the phone */
        facts: () => {
            const r = reading(), n = now(), d = new Date(n), hr = d.getHours(), a = lastAte(), h = a ? Math.max(0, Math.floor((n - a.at) / 36e5)) : 0, p2 = v => String(v).padStart(2, '0');
            return ['It is ' + p2(hr) + ':' + p2(d.getMinutes()) + ' for the person (' + (hr < 5 || hr >= 22 ? 'night' : hr < 11 ? 'morning' : hr < 17 ? 'day' : 'evening') + ').',
                a ? 'The last food picture you ate' + (a.name ? ': "' + a.name + '"' : '') + ', ' + (h < 1 ? 'less than an hour ago' : h < 24 ? h + (h === 1 ? ' hour ago' : ' hours ago') : h < 48 ? 'yesterday' : Math.floor(h / 24) + ' days ago') + '.' : 'You have not eaten a food picture from this person yet.',
                !a || (r && r.fed.lv) ? 'You are hungry.' : h < 5 ? 'You are full.' : 'You could eat again.', (l => (l.length > 1 || (l[0] && /\(/.test(l[0])) ? 'What your human gave you in the last 7 days: ' + l.join(', ') + '.' : ''))(fedLately()),
                (() => { try { const s = app(), a2 = W.LowiEat && s && s.user ? W.LowiEat.ageOf(s.user.bday, n) : null; return a2 != null && a2 < 18 ? 'Your human is under 18.' : ''; } catch (e) { return ''; } })(), r && r.well.lv ? 'You have not moved for days and feel stiff.' : ''].filter(Boolean).join(' ');
        },
        quiet: () => !!ST.dead || birthing > 0,
        /* for the one daily reminder (herb-tamagotchi.js): when she was last cared for, and her level */
        care: () => { reading(); return { careAt: ST.dead ? ST.dead.at - C.T.dead * C.DAY : lastAny, lvl: level() }; },
        beforeHTML: () => {
            const p = ST.past; if (!p.length) return '';
            return '<div class="hn-before" data-noi18n><h3>' + esc(t('before')) + '</h3>' + p.slice().reverse().map(g => '<p>' + esc(t('row', { name: g.name, lv: g.lv, from: C.dateText(g.from, lang()), to: C.dateText(g.to, lang()) })) + '</p>').join('') + '</div>';
        },
        now
    };
})();
