/* LOWiSPIKE birthday.js, 15 Dec 2026: your own birthday, at Home. The owner: "When they open the app ... the companion should go
   happy birthday, and there should be like a very big obviously jelly, starfish, star sign, thingy. They get a present, by the way,
   and the present is they get leveled up. They click on the surprise box, and when they click on it, their companion levels up. On
   your birthday you get an automatic level up. No matter what, if they're very close to leveling up either way, then it should give
   them the bigger one ... And on your birthday, you can also get something to decorate your cave. We gift them that too, maybe like
   a finished garden, or completely finished outgrown flowers, something impressive."

   On your birthday (festive-core.js isBirthday: your own date, lowispike.v2 user.bday), at Home in her world:
   1. The star-sign moment, once a day: the night sky comes over Home and your sign's constellation is drawn star by star inside
      an astronomer's ring (the twelve signs round it, yours at the top), in your sign's two colours (companion-birth-core.js
      SIGNS), with a little jellyfish and a starfish on the ring. It ends by itself or with one tap. Reduced motion: a still one.
   2. Then she says happy birthday herself, in her own speech bubble and voice (jelly-talk.js tell: small she says it broken), once
      per app open. Never on a tab switch: she gets a short while after the app opens, then it is over for this open.
   3. The present: a box on Home (a symbol, no words; its name is its spoken label). One tap opens it:
      - XP up to the next level, or to the level after it when you were half way or more (festive-core.js present, with the real
        thresholds: world-home-core.js STAGES), written once into the app's one XP ledger with the event id 'birthday:<year>'
        (LowiVitalsBridge.awardWith, like every other source), so it is paid exactly once per birthday, also after a reload and
        on a second phone once the ledger has synced. The level-up is the app's own evolution moment (herb-tamagotchi.js sees
        the new XP), not a second one. This is the one exception to "XP only from completed actions" (DECISIONS.md).
      - the birthday garden (jelly-garden.js gift): full-grown flowers on both banks of his stream and butterflies. It stays.
      At the top level there is no XP to give: the box still opens and brings the garden.
   What is kept on this phone: lowi.bday.v1 = { sky: 'YYYY-MM-DD' (the day the moment was shown), open: ['2026', ...] }.
   Nothing is sent anywhere. On any other day nothing here shows and no timer runs.
   Pure helpers at the top are tested in tests/bday-home-20261215.test.cjs. API: window.LowiBirthday. */
(function () {
    'use strict';
    const KEY = 'lowi.bday.v1', SRC = 'birthday';
    const eventId = year => 'birthday:' + String(year);
    const giftKey = year => 'bday:' + String(year);
    const p2 = n => (n < 10 ? '0' : '') + n;
    const dayOf = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    function parse(raw) {
        let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw || 'null') : raw; } catch (e) { o = null; }
        const out = { sky: '', open: [] }; if (!o || typeof o !== 'object') return out;
        if (/^\d{4}-\d{2}-\d{2}$/.test(o.sky || '')) out.sky = o.sky;
        for (const y of Array.isArray(o.open) ? o.open : []) if (/^\d{4}$/.test(String(y)) && out.open.indexOf(String(y)) < 0) out.open.push(String(y));
        out.open = out.open.slice(-8); return out;
    }
    /* The present. xp: their XP now; steps: the XP each level starts at; level: the level they are shown at (it can be above
       what the XP alone gives: the fair-play floor, world-home-core.js myFloor); F: festive-core. The level they SEE always
       goes up: -> { from, level, to, add } (add 0 and level = from at the top level). */
    function plan(xp, steps, level, F) {
        xp = Math.max(0, +xp || 0); steps = (steps || []).filter(n => typeof n === 'number');
        let p = F.present(xp, steps); const lv = Math.max(1, Math.min(steps.length, level | 0));
        if (lv > p.from) { p = F.present(steps[lv - 1], steps); p = { from: lv, level: p.level, to: p.to, add: Math.max(0, p.to - xp) }; if (lv >= steps.length) p = { from: lv, level: lv, to: xp, add: 0 }; }
        return p;
    }
    /* was this birthday's present opened: the ledger knows (it syncs), or this phone does (the top level pays no XP) */
    function opened(ledger, st, year) { return (Array.isArray(ledger) ? ledger : []).some(e => e && e.eventId === eventId(year)) || (st && st.open || []).indexOf(String(year)) >= 0; }
    /* a sign's constellation (herb-tamagotchi-core.js CONSTELLATIONS: a line through its stars) fitted into a box round (cx, cy):
       -> { path: [[x, y], ...] (the line), stars: [[x, y], ...] (each star once) } */
    function sky(pts, cx, cy, w, h) {
        if (!Array.isArray(pts) || pts.length < 2) return { path: [], stars: [] };
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const k = Math.min(w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0)), ox = cx - (x0 + x1) / 2 * k, oy = cy - (y0 + y1) / 2 * k;
        const path = pts.map(p => [+(p[0] * k + ox).toFixed(1), +(p[1] * k + oy).toFixed(1)]), seen = {}, stars = [];
        for (const p of path) { const id = p[0] + ',' + p[1]; if (!seen[id]) { seen[id] = 1; stars.push(p); } }
        return { path, stars };
    }
    const TX = {
        en: { title: 'Happy birthday, {u}!', title0: 'Happy birthday!', from: 'With love from {c}', tap: 'Tap to go on', sky: 'Happy birthday. Your star sign, {s}, shines for you. Tap to go on.', box: 'Your birthday present from {c}. Tap to open it.', label: 'Birthday present', level: 'Level {l}',
            garden: 'And I grew you a garden!', top: 'I grew you a garden!', say: ['Hap-py... birth-day! Mi lu!', 'Happy birthday! Lu lu!', 'Happy birthday, {u}!', 'Happy birthday, {u}!'], open: '{c} is opening your present' },
        de: { title: 'Alles Gute, {u}!', title0: 'Alles Gute!', from: 'Alles Liebe von {c}', tap: 'Tippen und weiter', sky: 'Alles Gute zum Geburtstag. Dein Sternzeichen, {s}, leuchtet für dich. Tippe, um weiterzugehen.', box: 'Dein Geburtstagsgeschenk von {c}. Tippe, um es zu öffnen.', label: 'Geburtstagsgeschenk', level: 'Level {l}',
            garden: 'Und ein Garten für dich!', top: 'Ein Garten für dich!', say: ['Al-les... Gu-te! Mi lu!', 'Alles Gute! Lu lu!', 'Alles Gute zum Geburtstag, {u}!', 'Alles Gute zum Geburtstag, {u}!'], open: '{c} öffnet dein Geschenk' },
        es: { title: '¡Feliz cumpleaños, {u}!', title0: '¡Feliz cumpleaños!', from: 'Con cariño de {c}', tap: 'Toca para seguir', sky: 'Feliz cumpleaños. Tu signo, {s}, brilla para ti. Toca para seguir.', box: 'Tu regalo de cumpleaños de {c}. Toca para abrirlo.', label: 'Regalo de cumpleaños', level: 'Nivel {l}',
            garden: '¡Y un jardín para ti!', top: '¡Un jardín para ti!', say: ['Fe-liz... cum-ple! Mi lu!', '¡Feliz cumple! ¡Lu lu!', '¡Feliz cumpleaños, {u}!', '¡Feliz cumpleaños, {u}!'], open: '{c} abre tu regalo' }
    };
    const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : ''));
    /* without a name the comma and the gap go too: "Happy birthday!" */
    const tidy = s => String(s).replace(/\s*,\s*([!.?])/g, '$1').replace(/\s+/g, ' ').trim();
    /* what she says: small (skill 0, 1: jelly-talk.js skill) she is still learning the words */
    function greet(lang, skill, user) { const L = TX[lang] || TX.en; return tidy(fill(L.say[Math.max(0, Math.min(3, skill | 0))], { u: user || '' })); }
    const core = { KEY, SRC, TX, eventId, giftKey, dayOf, parse, plan, opened, sky, greet, fill, tidy };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- at Home ---------- */
    const W = window, D = document, H = D.documentElement;
    if (W.LowiBirthday) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return TX[l] ? l : 'en'; };
    const t = (k, o) => fill((TX[lang()] || TX.en)[k], o);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const still = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const F = () => W.LowiFestive, B = () => W.LowiVitalsBridge, J = () => W.LowiJellyHome, TK = () => W.LowiJellyTalk, G = () => W.LowiJellyGarden;
    const state = () => { try { return B().state(); } catch (e) { return null; } };
    const bday = () => { try { const s = state(); return (s && s.user && s.user.bday) || ''; } catch (e) { return ''; } };
    const userName = () => { try { const s = state(), n = String((s && s.user && s.user.name) || '').replace(/[<>"`{}]/g, '').trim().split(/\s+/)[0] || ''; return n.slice(0, 16); } catch (e) { return ''; } };
    const compName = () => { let n = ''; try { const K = W.LowiBirthCompanion; n = (K && K.displayName && K.displayName()) || (K && K.get && K.get().name) || ''; } catch (e) { } if (!n) { try { n = W.LowiDefaultName ? W.LowiDefaultName() : ''; } catch (e) { } } return String(n || 'Misty').trim().slice(0, 24); };
    /* your sign: its key, glyph, label and two colours */
    function sign() {
        try {
            const C = W.LowiBirthCompanion.core, k = C.signOf(bday()), s = C.SIGNS[k]; if (!s) return null;
            const pts = W.LowiHerbTamagotchiCore && W.LowiHerbTamagotchiCore.CONSTELLATIONS ? W.LowiHerbTamagotchiCore.CONSTELLATIONS[k.charAt(0).toUpperCase() + k.slice(1)] : null;
            return { key: k, ix: C.SIGN_KEYS.indexOf(k), keys: C.SIGN_KEYS, glyphs: C.SIGN_KEYS.map(q => C.SIGNS[q][2]), glyph: s[2], a: s[3], b: s[4], label: C.signLabel(k, lang()), pts };
        } catch (e) { return null; }
    }
    const S = { st: parse(LS.get(KEY)), on: false, year: '', day: '', sky: null, skyT: 0, box: null, greeted: false, greetUntil: 0, opening: false, after: null, side: 'r', bootAt: 0, shown: 0 };
    const save = () => LS.set(KEY, JSON.stringify(S.st));

    /* Home is showing her world and nothing is on top (the same reading as her level ring, her-level.js) */
    const HIDE = ['lr-on', 'lr-wait', 'rd-wardon', 'rd-typing', 'rd-com', 'rd-studon', 'rd-camon', 'rd-chat', 'rd-hist', 'evc-open', 'herb-evolving', 'jt-asking', 'sl-place'];
    const BUSY = '.r2-ov:not(.off), .cf-ov, .evc-ov, #lhEvolution, #jtForm, #jgPage, #ltTour, #sheetwrap.on, #lwRide:not([hidden]), .ld-shell';
    function homeFree() {
        const c = H.classList;
        if (D.hidden || !c.contains('rd-home') || !(c.contains('aq-on') || c.contains('wh-home'))) return false;
        for (const k of HIDE) if (c.contains(k)) return false;
        const th = D.getElementById('tab-home'); if (th && !th.classList.contains('active')) return false;
        try { if (W.LowiTutorial && W.LowiTutorial.isOn && W.LowiTutorial.isOn()) return false; } catch (e) { }
        try { if (D.querySelector(BUSY)) return false; } catch (e) { }
        try { const j = J(), st = j && j.state && j.state(); if (st && st.on && (st.holo || st.out)) return false; } catch (e) { }
        if (c.contains('lw-boot') || c.contains('lw-launch-out')) return false;   /* the launch cover is still up */
        return true;
    }
    /* her world is really there: the live aquarium has faded in; the still Home (reduced motion, no 3D) needs no wait, and a phone
       whose 3D never comes gets the moment after a while all the same */
    function worldUp(now) {
        try { const j = J(), st = j && j.state && j.state(); if (st && st.on) return true; } catch (e) { }
        return still() ? now - S.bootAt > 1500 : now - S.bootAt > 16000;
    }

    function css() {
        if (D.getElementById('bdCss')) return;
        const s = D.createElement('style'); s.id = 'bdCss';
        const FONT = '-apple-system,system-ui,sans-serif';
        s.textContent =
            /* the star-sign moment */
            '#bdSky{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;box-sizing:border-box;margin:0;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 18px);border:0;width:100%;height:100%;color:#fff;font-family:' + FONT + ';text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:hidden;' +
            'background:radial-gradient(70% 46% at 50% 40%,color-mix(in srgb,var(--bd-a) 26%,transparent),transparent 72%),radial-gradient(60% 40% at 78% 82%,color-mix(in srgb,var(--bd-b) 22%,transparent),transparent 70%),radial-gradient(60% 40% at 16% 12%,color-mix(in srgb,var(--bd-b) 16%,transparent),transparent 70%),rgba(4,6,24,.93);' +
            'opacity:0;transition:opacity .5s ease}' +
            '#bdSky.on{opacity:1}#bdSky.out{opacity:0;transition:opacity .45s ease;pointer-events:none}' +
            '#bdSky svg.bd-em{display:block;flex:0 1 auto;width:min(96vw,58vh,460px);height:auto;aspect-ratio:1;overflow:visible}' +
            '#bdSky .bd-dust{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
            '#bdSky h1{position:relative;margin:2px 0 0;font:800 clamp(24px,7.4vw,34px)/1.12 ' + FONT + ';letter-spacing:-.01em;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 0 22px color-mix(in srgb,var(--bd-a) 70%,transparent),0 2px 10px rgba(0,0,20,.8)}' +
            '#bdSky .bd-sign{position:relative;margin:0;font:700 clamp(17px,5vw,21px)/1.2 ' + FONT + ';color:var(--bd-a);text-shadow:0 1px 8px rgba(0,0,20,.9)}' +
            '#bdSky .bd-sign b{display:inline-block;margin-right:7px;font-weight:400;font-size:1.25em;line-height:1;vertical-align:-.08em;font-family:"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",sans-serif}' +
            '#bdSky .bd-from{position:relative;margin:0;font:500 15px/1.3 ' + FONT + ';color:rgba(236,242,255,.92)}' +
            '#bdSky .bd-tap{position:relative;margin:8px 0 0;font:600 13px/1.2 ' + FONT + ';color:rgba(226,236,255,.78);opacity:0;animation:bdFade .6s ease 2.4s both}' +
            '#bdSky:focus,#bdSky:focus-visible{outline:none}' +   /* the whole screen is the button: a frame round it says nothing */
            
            '#bdSky .bd-ring{transform-origin:180px 180px;animation:bdSpin 90s linear infinite}' +
            '#bdSky .bd-line{stroke-dasharray:1;stroke-dashoffset:1;animation:bdDraw 2.2s cubic-bezier(.5,.1,.3,1) .7s both}' +
            '#bdSky .bd-star{transform-box:fill-box;transform-origin:center;animation:bdPop .55s cubic-bezier(.3,1.5,.5,1) both,bdTw 2.6s ease-in-out infinite}' +
            '#bdSky .bd-me{transform-box:fill-box;transform-origin:center;animation:bdPop .7s cubic-bezier(.3,1.5,.5,1) .15s both}' +
            '#bdSky .bd-charm{transform-box:fill-box;transform-origin:center;animation:bdPop .6s cubic-bezier(.3,1.5,.5,1) 2.1s both,bdBob 3.4s ease-in-out 2.7s infinite}' +
            '#bdSky .bd-dust circle{animation:bdTw 3.2s ease-in-out infinite}' +
            '#bdSky h1,#bdSky .bd-sign,#bdSky .bd-from{animation:bdUp .6s cubic-bezier(.3,1.1,.5,1) both}#bdSky h1{animation-delay:.5s}#bdSky .bd-sign{animation-delay:1.1s}#bdSky .bd-from{animation-delay:1.5s}' +
            '@keyframes bdSpin{to{transform:rotate(360deg)}}@keyframes bdDraw{to{stroke-dashoffset:0}}' +
            '@keyframes bdPop{0%{opacity:0;transform:scale(0)}100%{opacity:1;transform:scale(1)}}@keyframes bdTw{0%,100%{opacity:1}50%{opacity:.45}}' +
            '@keyframes bdBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-5px) rotate(5deg)}}' +
            '@keyframes bdUp{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:none}}@keyframes bdFade{to{opacity:1}}' +
            /* the present on Home: a symbol, no words */
            '#bdBox{position:fixed;z-index:39;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 156px);box-sizing:border-box;width:92px;height:92px;min-height:0;margin:0;padding:0;border:0;border-radius:28px;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:transform .2s cubic-bezier(.3,1.4,.5,1),opacity .25s ease;animation:bdHop 2.8s cubic-bezier(.3,1.2,.5,1) infinite}' +
            '#bdBox.bd-l{right:auto;left:calc(env(safe-area-inset-left,0px) + 14px)}' +
            '#bdBox::before{content:"";position:absolute;inset:-16px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--bd-a) 60%,transparent),color-mix(in srgb,var(--bd-b) 22%,transparent) 55%,transparent);animation:bdGlow 2.8s ease-in-out infinite;pointer-events:none}' +
            '#bdBox svg{position:relative;display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 8px 12px rgba(0,6,30,.55))}' +
            '#bdBox:active{transform:scale(.92)}#bdBox:focus-visible{outline:3px solid #8fe7ff;outline-offset:4px}#bdBox[hidden]{display:none}' +
            '@media (max-width:359px),(max-height:620px){#bdBox{width:74px;height:74px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px)}}' +
            '@keyframes bdHop{0%,62%,100%{transform:none}68%{transform:translateY(-9px) rotate(-5deg)}76%{transform:translateY(0) rotate(4deg)}84%{transform:translateY(-4px) rotate(-2deg)}92%{transform:none}}' +
            '@keyframes bdGlow{0%,100%{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}' +
            /* opening it */
            '#bdOpen{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(60% 44% at 50% 50%,color-mix(in srgb,var(--bd-a) 38%,transparent),transparent 75%),rgba(4,6,24,.9);opacity:0;transition:opacity .25s ease;overflow:hidden}' +
            '#bdOpen.on{opacity:1}#bdOpen svg{width:min(62vw,260px);height:auto;overflow:visible;animation:bdShake .9s ease-in-out both}' +
            '#bdOpen .bd-lid{transform-box:fill-box;transform-origin:50% 100%;animation:bdLid .7s cubic-bezier(.3,1.3,.5,1) .85s both}' +
            '#bdOpen .bd-rays{transform-box:fill-box;transform-origin:center;opacity:0;animation:bdRays 1s ease-out .9s both}' +
            '@keyframes bdShake{0%{transform:scale(.4)}30%{transform:scale(1.05) rotate(0)}45%{transform:rotate(-7deg)}60%{transform:rotate(7deg)}75%{transform:rotate(-4deg)}90%,100%{transform:rotate(0)}}' +
            '@keyframes bdLid{0%{transform:none;opacity:1}100%{transform:translateY(-120px) rotate(-26deg);opacity:0}}' +
            '@keyframes bdRays{0%{opacity:0;transform:scale(.2)}40%{opacity:1}100%{opacity:.85;transform:scale(1.2) rotate(40deg)}}' +
            '@media (prefers-reduced-motion:reduce){#bdSky,#bdSky.out,#bdOpen{transition:opacity .2s ease}#bdSky *,#bdOpen *,#bdOpen svg,#bdBox,#bdBox::before{animation:none!important}#bdSky .bd-line{stroke-dashoffset:0}#bdSky .bd-tap{opacity:1}#bdOpen .bd-lid{transform:translateY(-70px) rotate(-18deg)}#bdOpen .bd-rays{opacity:.9}#bdBox{transition:none}}';
        D.head.appendChild(s);
    }
    const rnd = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
    /* a four-point star of light at (x, y), r long */
    const spark = (x, y, r) => { const k = r * 0.2; return 'M' + x + ' ' + (y - r) + 'Q' + (x + k) + ' ' + (y - k) + ' ' + (x + r) + ' ' + y + 'Q' + (x + k) + ' ' + (y + k) + ' ' + x + ' ' + (y + r) + 'Q' + (x - k) + ' ' + (y + k) + ' ' + (x - r) + ' ' + y + 'Q' + (x - k) + ' ' + (y - k) + ' ' + x + ' ' + (y - r) + 'Z'; };
    /* the emblem: an astronomer's ring, the twelve signs round it (yours at the top, lit), your constellation inside, a little
       jellyfish and a starfish sitting on the ring. 360 x 360 */
    function emblem(sg) {
        const c = 180, k = core.sky(sg.pts, c, 186, 196, 150), TXT = '︎';
        let ticks = ''; for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180, r0 = 159, r1 = i % 6 ? 164 : 170; ticks += 'M' + (c + Math.cos(a) * r0).toFixed(1) + ' ' + (c + Math.sin(a) * r0).toFixed(1) + 'L' + (c + Math.cos(a) * r1).toFixed(1) + ' ' + (c + Math.sin(a) * r1).toFixed(1); }
        let glyphs = '';
        for (let i = 0; i < 12; i++) {
            const n = (i - sg.ix + 12) % 12; if (!n) continue;
            const a = (-90 + n * 30) * Math.PI / 180, x = c + Math.cos(a) * 141, y = c + Math.sin(a) * 141;
            glyphs += '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" transform="rotate(' + (n * 30) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" class="bd-g">' + sg.glyphs[i] + TXT + '</text>';
        }
        const d = k.path.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
        const stars = k.stars.map((p, i) => { const r = i === 0 ? 13 : 8 + (i * 7 % 4); return '<g class="bd-star" style="animation-delay:' + (0.7 + i * 2.1 / Math.max(1, k.stars.length)).toFixed(2) + 's,' + (2.9 + (i * 0.37) % 2).toFixed(2) + 's"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r * 1.5) + '" fill="url(#bdHalo)"/><path d="' + spark(p[0], p[1], r) + '" fill="#fff"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r * 0.24).toFixed(1) + '" fill="' + sg.b + '"/></g>'; }).join('');
        /* a little jellyfish (left) and a starfish (right), sitting on the ring */
        const jelly = '<g transform="translate(48 286)"><g class="bd-charm"><path d="M-17 2C-17 -21 17 -21 17 2C12 6 6 2 0 5C-6 2 -12 6 -17 2Z" fill="url(#bdJel)" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/>' +
            '<path d="M-10 6C-13 14 -7 18 -10 27M0 7C3 15 -3 20 0 30M10 6C13 14 7 18 10 27" fill="none" stroke="' + sg.b + '" stroke-width="2.4" stroke-linecap="round"/><circle cx="-6" cy="-5" r="2.3" fill="#0b1d3f"/><circle cx="6" cy="-5" r="2.3" fill="#0b1d3f"/><path d="M-3 -1Q0 2 3 -1" fill="none" stroke="#0b1d3f" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="-7" cy="-13" rx="4.5" ry="2.4" fill="#fff" opacity=".6" transform="rotate(-24 -7 -13)"/></g></g>';
        let sf = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9.5 : 22; sf += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }
        const starfish = '<g transform="translate(312 288)"><g class="bd-charm" style="animation-delay:2.35s,2.9s"><path d="' + sf + 'Z" fill="url(#bdSf)" stroke="#fff" stroke-opacity=".85" stroke-width="1.4" stroke-linejoin="round"/>' +
            '<circle cx="-4.5" cy="-2" r="2.1" fill="#0b1d3f"/><circle cx="4.5" cy="-2" r="2.1" fill="#0b1d3f"/><path d="M-3 3Q0 6 3 3" fill="none" stroke="#0b1d3f" stroke-width="1.5" stroke-linecap="round"/><circle cx="0" cy="-13" r="1.5" fill="#fff" opacity=".8"/><circle cx="-12" cy="-4" r="1.4" fill="#fff" opacity=".8"/><circle cx="12" cy="-4" r="1.4" fill="#fff" opacity=".8"/></g></g>';
        return '<svg class="bd-em" viewBox="0 0 360 360" aria-hidden="true" focusable="false"><defs>' +
            '<linearGradient id="bdLn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + sg.a + '"/><stop offset="1" stop-color="' + sg.b + '"/></linearGradient>' +
            '<radialGradient id="bdHalo"><stop offset="0" stop-color="' + sg.a + '" stop-opacity=".85"/><stop offset=".45" stop-color="' + sg.a + '" stop-opacity=".28"/><stop offset="1" stop-color="' + sg.a + '" stop-opacity="0"/></radialGradient>' +
            '<radialGradient id="bdDisc"><stop offset="0" stop-color="' + sg.a + '" stop-opacity=".2"/><stop offset=".7" stop-color="' + sg.b + '" stop-opacity=".1"/><stop offset="1" stop-color="#060a26" stop-opacity=".55"/></radialGradient>' +
            '<radialGradient id="bdJel" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="' + sg.b + '"/><stop offset="1" stop-color="' + sg.a + '"/></radialGradient>' +
            '<radialGradient id="bdSf" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="' + sg.a + '"/><stop offset="1" stop-color="' + sg.b + '"/></radialGradient></defs>' +
            '<circle cx="180" cy="180" r="172" fill="url(#bdDisc)"/>' +
            '<g class="bd-ring"><circle cx="180" cy="180" r="172" fill="none" stroke="url(#bdLn)" stroke-width="2.4"/><circle cx="180" cy="180" r="157" fill="none" stroke="' + sg.a + '" stroke-opacity=".55" stroke-width="1"/><circle cx="180" cy="180" r="124" fill="none" stroke="' + sg.b + '" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 5"/><path d="' + ticks + '" stroke="' + sg.a + '" stroke-opacity=".7" stroke-width="1.2"/></g>' +
            '<g font-family="Apple Symbols,Segoe UI Symbol,Noto Sans Symbols 2,Noto Sans Symbols,sans-serif" font-size="15" text-anchor="middle" dominant-baseline="central" fill="' + sg.b + '" fill-opacity=".62">' + glyphs + '</g>' +
            '<path class="bd-line" pathLength="1" d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path class="bd-line" pathLength="1" d="' + d + '" fill="none" stroke="url(#bdLn)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' + stars +
            '<g class="bd-me"><circle cx="180" cy="26" r="34" fill="url(#bdHalo)"/><circle cx="180" cy="26" r="23" fill="#0a0f30" stroke="url(#bdLn)" stroke-width="2.6"/><text x="180" y="27" font-family="Apple Symbols,Segoe UI Symbol,Noto Sans Symbols 2,Noto Sans Symbols,sans-serif" font-size="29" text-anchor="middle" dominant-baseline="central" fill="#fff">' + sg.glyph + TXT + '</text></g>' +
            jelly + starfish + '</svg>';
    }
    function dust(seed) {
        const r = rnd(seed); let s = '';
        for (let i = 0; i < 46; i++) s += '<circle cx="' + (r() * 100).toFixed(1) + '%" cy="' + (r() * 100).toFixed(1) + '%" r="' + (0.5 + r() * 1.3).toFixed(1) + '" fill="#fff" opacity="' + (0.25 + r() * 0.6).toFixed(2) + '" style="animation-delay:' + (r() * 3).toFixed(1) + 's"/>';
        return '<svg class="bd-dust" aria-hidden="true" focusable="false">' + s + '</svg>';
    }
    /* the present: a box with a bow, in your sign's colours. open: its lid is its own part and light comes out */
    function boxSVG(sg, open) {
        return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><linearGradient id="bdBx' + (open ? 'o' : '') + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + sg.a + '"/><stop offset="1" stop-color="' + sg.b + '"/></linearGradient></defs>' +
            (open ? '<g class="bd-rays">' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<path d="' + spark(50 + Math.cos(i * Math.PI / 4) * 34, 38 + Math.sin(i * Math.PI / 4) * 34, i % 2 ? 7 : 11) + '" fill="#fff"/>').join('') + '<circle cx="50" cy="38" r="30" fill="#fff" opacity=".35"/></g>' : '') +
            (open ? '<ellipse cx="50" cy="45" rx="30" ry="9" fill="#fff" opacity=".9"/>' : '') + '<rect x="17" y="44" width="66" height="44" rx="9" fill="url(#bdBx' + (open ? 'o' : '') + ')" stroke="#fff" stroke-opacity=".85" stroke-width="2"/><rect x="44" y="44" width="12" height="44" fill="#fff" opacity=".9"/><path d="M22 52Q34 47 40 49" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>' +
            '<g class="bd-lid"><rect x="11" y="30" width="78" height="18" rx="7" fill="url(#bdBx' + (open ? 'o' : '') + ')" stroke="#fff" stroke-opacity=".9" stroke-width="2"/><rect x="44" y="30" width="12" height="18" fill="#fff" opacity=".9"/>' +
            '<path d="M50 30C38 8 20 14 26 24C30 30 42 30 50 30ZM50 30C62 8 80 14 74 24C70 30 58 30 50 30Z" fill="#fff" stroke="' + sg.a + '" stroke-width="2.4" stroke-linejoin="round"/><circle cx="50" cy="29" r="5" fill="' + sg.b + '" stroke="#fff" stroke-width="2"/></g>' +
            '<path d="' + spark(86, 20, 7) + '" fill="#fff"/><path d="' + spark(12, 62, 5) + '" fill="#fff" opacity=".85"/></svg>';
    }
    const paint = (el, sg) => { el.style.setProperty('--bd-a', sg.a); el.style.setProperty('--bd-b', sg.b); };

    /* ---------- 1. the star-sign moment ---------- */
    function showSky(force) {
        if (S.sky) return true; const sg = sign(); if (!sg) return false;
        css();
        const u = userName(), el = D.createElement('button'); el.type = 'button'; el.id = 'bdSky'; el.setAttribute('data-noi18n', ''); el.setAttribute('data-no-bx', '');
        el.setAttribute('aria-label', t('sky', { s: sg.label })); paint(el, sg);
        el.innerHTML = dust(sg.ix * 97 + 13) + emblem(sg) + '<h1>' + esc(core.tidy(u ? t('title', { u }) : t('title0'))) + '</h1><p class="bd-sign"><b aria-hidden="true">' + sg.glyph + '︎</b>' + esc(sg.label) + '</p><p class="bd-from">' + esc(t('from', { c: compName() })) + '</p><p class="bd-tap">' + esc(t('tap')) + '</p>';
        el.addEventListener('click', hideSky);
        D.body.appendChild(el); S.sky = el; S.shown++;
        requestAnimationFrame(() => el.classList.add('on')); try { el.focus({ preventScroll: true }); } catch (e) { }
        try { const j = J(), st = j && j.state && j.state(); W.LowiJellyVoice && W.LowiJellyVoice.play('drop', { form: st ? st.form : 0 }); } catch (e) { }
        S.skyT = setTimeout(hideSky, still() ? 9000 : 7500);
        if (!force) { S.st.sky = S.day; save(); }
        return true;
    }
    function hideSky() {
        const el = S.sky; if (!el) return; S.sky = null; clearTimeout(S.skyT);
        el.classList.add('out'); el.classList.remove('on'); setTimeout(() => { try { el.remove(); } catch (e) { } }, still() ? 220 : 480);
        S.greetUntil = performance.now() + 20000;   /* now she says it herself */
    }
    function keyEsc(e) { if (S.sky && e && (e.key === 'Escape' || e.key === 'Esc')) { hideSky(); e.stopPropagation(); } }

    /* ---------- 2. she says it ---------- */
    function sayIt() {
        const tk = TK(), j = J(); if (!tk || !tk.tell || !j || !j.state) return false;
        let st = null; try { st = j.state(); } catch (e) { } if (!st || !st.on) return false;
        try { if (st.mode === 'sleep' && j.awake) j.awake(40); } catch (e) { }   /* her person's birthday: she wakes for it */
        return !!tk.tell(core.greet(lang(), tk.skill ? tk.skill(st.form) : st.form, userName()), 4200);
    }

    /* ---------- 3. the present ---------- */
    const isOpen = () => { const s = state(); return core.opened(s && s.ledger, S.st, S.year); };
    function herRect() { try { const q = J().px(); if (!q || !isFinite(q.x)) return null; const w = (q.head ? q.head.r * 2 : q.h * 0.6), h = q.h; return { l: q.x - w / 2, r: q.x + w / 2, t: q.y - h / 2, b: q.y + h / 2 }; } catch (e) { return null; } }
    function boxTick(show) {
        let b = S.box;
        if (!show) { if (b && !b.hidden) b.hidden = true; return; }
        const sg = sign(); if (!sg) return;
        if (!b) {
            css(); b = S.box = D.createElement('button'); b.type = 'button'; b.id = 'bdBox'; b.setAttribute('data-noi18n', ''); paint(b, sg); b.innerHTML = boxSVG(sg, false);
            b.addEventListener('click', openBox); D.body.appendChild(b);
        }
        b.setAttribute('aria-label', t('box', { c: compName() }));
        if (b.hidden) b.hidden = false;
        /* she swims under it: it steps to the other side, so it never covers her */
        const r = b.getBoundingClientRect(), q = herRect();
        if (q && r.width && !(q.r < r.left - 4 || q.l > r.right + 4 || q.b < r.top - 4 || q.t > r.bottom + 4)) { S.side = S.side === 'r' ? 'l' : 'r'; b.classList.toggle('bd-l', S.side === 'l'); }
    }
    function openBox() {
        if (S.opening || isOpen()) return; const sg = sign(), s = state(); if (!sg || !s) return;
        S.opening = true; if (S.box) S.box.hidden = true;
        const ov = D.createElement('div'); ov.id = 'bdOpen'; ov.setAttribute('role', 'status'); ov.setAttribute('aria-label', t('open', { c: compName() })); ov.setAttribute('data-noi18n', ''); ov.setAttribute('data-rda', 'skip'); paint(ov, sg); ov.innerHTML = boxSVG(sg, true);   /* two seconds of light: no Back on it (index.html rdA) */
        D.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
        try { const j = J(), st = j && j.state && j.state(); W.LowiJellyVoice && W.LowiJellyVoice.play('drop', { form: st ? st.form : 0 }); navigator.vibrate && !still() && navigator.vibrate([20, 80, 20, 80, 60]); } catch (e) { }
        setTimeout(() => {
            let res = null; try { res = give(); } catch (e) { res = null; }
            ov.classList.remove('on'); setTimeout(() => { try { ov.remove(); } catch (e) { } }, 280);
            S.opening = false; S.after = res ? { line: t(res.add > 0 ? 'garden' : 'top'), until: performance.now() + 120000, garden: res.garden } : null;
        }, still() ? 900 : 1750);
    }
    /* the XP (once, through the app's one ledger) and the garden (once, kept with the garden): -> { add, level, garden } */
    function give() {
        const s = state(), K = W.LowiWorldHomeCore, year = S.year; if (!s || !K || core.opened(s.ledger, S.st, year)) return null;
        const steps = K.STAGES.map(x => x.xp), lv = K.stage(s.xp, true).index + 1, p = core.plan(s.xp, steps, lv, F());
        let paid = 0;
        if (p.add > 0) paid = +B().awardWith(p.add, t('label'), SRC, core.eventId(year), { bday: 1 }, true) || 0;
        S.st.open.push(year); S.st = parse(S.st); save();
        return { add: paid, level: p.level, from: p.from, garden: garden() };
    }
    function garden() { try { const g = G(); return g && g.giveGift ? g.giveGift(core.giftKey(S.year)) : null; } catch (e) { return null; } }
    /* after the box (and the evolution moment it set off) she says what else came: in her bubble, or as a short notice where she
       has no bubble (the still Home) */
    function afterTick(now) {
        const a = S.after; if (!a) return; if (now > a.until) { S.after = null; return; }
        if (!a.garden) { const g = garden(); if (g) a.garden = g; }   /* the garden loaded late: it is given as soon as it is there */
        if (!homeFree()) return;
        let said = false; try { const j = J(), st = j && j.state && j.state(); if (st && st.on) { said = !!(TK() && TK().tell && TK().tell(a.line, 4200)); if (!said) return; } } catch (e) { }
        if (!said) { try { W.LowiR2 && W.LowiR2.toast && W.LowiR2.toast(compName() + ': ' + a.line); } catch (e) { } }
        try { if (a.garden && G() && G().visit) G().visit(); } catch (e) { }
        S.after = null;
    }

    function tick() {
        const now = performance.now(), free = homeFree() && !S.opening;
        if (S.sky) { if (!homeFree() && !H.classList.contains('rd-home')) hideSky(); return; }
        if (free && S.st.sky !== S.day && !S.after) { if (worldUp(now)) showSky(false); return; }
        if (free && !S.greeted && S.st.sky === S.day) {
            if (!S.greetUntil) S.greetUntil = now + 20000;
            if (now > S.greetUntil) S.greeted = true;   /* her moment has passed: never later, on a tab switch */
            else if (sayIt()) S.greeted = true;
            else { try { const st = J() && J().state && J().state(); if (!st || !st.on) { if (now - S.bootAt > 12000) S.greeted = true; } } catch (e) { } }   /* the still Home has no bubble: the moment said it */
        }
        boxTick(free && !isOpen() && S.st.sky === S.day);
        afterTick(now);
    }
    /* a present opened on another phone (the ledger came with the sync): its garden is given here too, quietly */
    function late() { try { const s = state(), y = F().yearKey(); if (s && (s.ledger || []).some(e => e && e.eventId === core.eventId(y)) && G() && G().gifts && G().gifts().indexOf(core.giftKey(y)) < 0) G().giveGift(core.giftKey(y)); } catch (e) { } }

    let tries = 0;
    (function boot() {
        const f = F(), s = state();
        if (!f || !s || !W.LowiBirthCompanion || !W.LowiWorldHomeCore) { if (++tries < 240) setTimeout(boot, 500); return; }
        setTimeout(late, 6000);
        if (!f.isBirthday(bday())) return;   /* an ordinary day: nothing shows, no timer runs */
        S.on = true; S.year = f.yearKey(); S.day = dayOf(f.today()); S.bootAt = performance.now();
        W.addEventListener('keydown', keyEsc, true);
        setInterval(tick, 400);
    })();
    W.LowiBirthday = Object.assign({ state: () => ({ on: S.on, year: S.year, day: S.day, sky: !!S.sky, shown: S.shown, box: !!(S.box && !S.box.hidden), greeted: S.greeted, opened: S.on ? isOpen() : false, opening: S.opening, after: !!S.after, free: homeFree() }), show: () => showSky(true), hide: hideSky, open: openBox }, core);
})();
