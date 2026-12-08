/* LOWiSPIKE jelly-talk (9 Dec 2026, Emmanuel: "Sometimes the companion will just randomly talk like the viral video. So there will be
   a speech bubble ... not in a human way or smart way ... in the lower level the talking is more like an alien trying to learn
   English or your native language ... as you talk to it, it learns from your words and mirrors your words ... you teach the AI about
   the world ... it's an alien, so it catches on quick"; and: "a 80-year-old grandma ... will still be able to use it".)

   At Home in her aquarium (jelly-home.js, menu hidden) she says a short line in a speech bubble now and then, with her small voice
   (jelly-voice.js):
   - small (Puffcell, levels 1-4) she speaks alien ("Mi lu? Bo!") and tries the words you taught her, broken ("wa... wa-ter?");
   - as she grows (her forms: levels 5, 10, 15) she says them clean, then in short sentences of your language (EN/DE/ES).
   - tap the bubble: one field opens, "Teach a word". What you type she mirrors at once and keeps. Her words stay on this phone
     (localStorage lowi.jelly.words, at most 40, never uploaded, no reward, no XP).
   She speaks only while she is awake and free in the water (never at night, in the menu, in the ride, during the tour or while a
   sheet is open), first after about half a minute, then every one to two minutes, at most 8 times a visit. This is the owner's
   decision of 9 Dec 2026 (DECISIONS.md) and the one exception to "companion speech is event-driven"; it never speaks on a tap of
   navigation and never repeats the same line twice in a row.
   No health talk, no guilt, no claims: her own sentences are fixed below. Pure helpers are tested in tests/jelly-talk.test.cjs. */
(function () {
    'use strict';
    const KEY = 'lowi.jelly.words', MAX = 40, LEN = 24;
    const K = { FIRST: [22, 36], NEXT: [60, 120], SHOW_MS: 6500, CAP: 8, HINT: 3 };
    const SYL = ['mi', 'lu', 'bo', 'pa', 'ne', 'ki', 'zu', 'wa', 'po', 'ti', 'la', 'mo', 'bu', 'ri', 'nu', 'yu'];
    const pick = (a, rnd) => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
    const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    /* one alien word of 1 to 3 syllables */
    function alien(rnd, n) { rnd = rnd || Math.random; n = n || 1 + Math.floor(rnd() * 3); let w = ''; for (let i = 0; i < n; i++) w += pick(SYL, rnd); return w; }
    /* what you typed, made safe to keep and show: letters, digits, spaces, ' and - only, one line, at most 24 characters */
    function clean(raw) {
        let s = String(raw == null ? '' : raw).replace(/[^\p{L}\p{N} '\-]/gu, ' ').replace(/\s+/g, ' ').trim();
        s = Array.from(s).slice(0, LEN).join('').trim();
        return Array.from(s.replace(/[^\p{L}\p{N}]/gu, '')).length >= 2 ? s : '';
    }
    /* her words: [{ w, n (times taught), t }]. Teaching one she knows counts up; over 40 the least taught, oldest one goes */
    function learn(list, raw, now) {
        const w = clean(raw), out = (Array.isArray(list) ? list : []).filter(x => x && typeof x.w === 'string' && clean(x.w)).map(x => ({ w: clean(x.w), n: Math.max(1, x.n | 0), t: +x.t || 0 }));
        if (!w) return out;
        const hit = out.find(x => x.w.toLocaleLowerCase() === w.toLocaleLowerCase());
        if (hit) { hit.n++; hit.t = +now || 0; } else out.push({ w, n: 1, t: +now || 0 });
        while (out.length > MAX) { let worst = 0; for (let i = 1; i < out.length; i++) if (out[i].n < out[worst].n || (out[i].n === out[worst].n && out[i].t < out[worst].t)) worst = i; out.splice(worst, 1); }
        return out;
    }
    function parse(raw) { try { return learn(JSON.parse(raw || '[]'), '', 0); } catch (e) { return []; } }
    /* how well she speaks: her form (0 Puffcell .. 5) -> 0 alien, 1 single words, 2 short sentences, 3 sentences */
    function skill(form) { return Math.max(0, Math.min(3, form | 0)); }
    /* a word she is still learning: "wa... wa-ter?" */
    function broken(word) {
        const c = Array.from(String(word)), low = c.join('').toLocaleLowerCase();
        if (c.length < 4) return low + '... ' + low + '?';
        const cut = Math.ceil(c.length / 2), lc = Array.from(low);
        return lc.slice(0, 2).join('') + '... ' + lc.slice(0, cut).join('') + '-' + lc.slice(cut).join('') + '?';
    }
    /* her own sentences once she can speak (fixed, EN/DE/ES); {w} = one of your words */
    const SAY = {
        en: { two: ['I like {w}!', '{w}... more {w}?', 'You and {w}.', '{w} is nice.'], three: ['You taught me {w}. Thank you!', 'I think about {w} a lot.', 'Is {w} your favourite?', 'Tell me more about {w}?'], none: ['Teach me a word?', 'What is this place called?'], hi: ['Hello you!', 'I am here.'] },
        de: { two: ['Ich mag {w}!', '{w}... mehr {w}?', 'Du und {w}.', '{w} ist schön.'], three: ['Du hast mir {w} gezeigt. Danke!', 'Ich denke oft an {w}.', 'Ist {w} dein Liebling?', 'Erzählst du mir mehr von {w}?'], none: ['Bringst du mir ein Wort bei?', 'Wie heißt das hier?'], hi: ['Hallo du!', 'Ich bin da.'] },
        es: { two: ['¡Me gusta {w}!', '{w}... ¿más {w}?', 'Tú y {w}.', '{w} es bonito.'], three: ['Me enseñaste {w}. ¡Gracias!', 'Pienso mucho en {w}.', '¿{w} es tu favorito?', '¿Me cuentas más de {w}?'], none: ['¿Me enseñas una palabra?', '¿Cómo se llama este lugar?'], hi: ['¡Hola, tú!', 'Estoy aquí.'] }
    };
    const syl = t => Math.max(1, Math.min(7, (String(t).match(/[aeiouyäöüáéíóú]+/gi) || []).length));
    /* one line. o: { skill, words, lang, rnd, last (the line before, never said twice in a row) } -> { text, syl, ask } */
    function line(o) {
        o = o || {}; const rnd = o.rnd || Math.random, sk = skill(o.skill), L = SAY[o.lang] || SAY.en, words = (o.words || []).map(x => x.w || x).filter(Boolean);
        let text = '';
        for (let tries = 0; tries < 6; tries++) {
            const w = words.length ? pick(words, rnd) : '';
            if (sk === 0) text = w && rnd() < 0.5 ? broken(w) : cap(alien(rnd)) + ' ' + alien(rnd) + (rnd() < 0.6 ? '?' : '!');
            else if (sk === 1) text = w ? (rnd() < 0.5 ? cap(w) + '! ' + cap(alien(rnd)) + '!' : cap(alien(rnd)) + ' ' + w + '?') : cap(alien(rnd)) + '? ' + cap(alien(rnd, 1)) + '!';
            else if (!w) text = pick(rnd() < 0.7 ? L.none : L.hi, rnd);
            else text = pick(sk === 2 ? L.two : (rnd() < 0.6 ? L.three : L.two), rnd).replace(/\{w\}/g, w);
            text = cap(text); if (text !== o.last) break;
        }
        return { text, syl: syl(text), ask: /\?\s*$/.test(text) };
    }
    /* right after you teach her a word she mirrors it */
    function echo(word, sk) { const w = clean(word); if (!w) return null; const text = skill(sk) === 0 ? broken(w) : cap(w) + '! ' + cap(w) + '!'; return { text, syl: syl(text), ask: /\?$/.test(text) }; }
    const TX = {
        tap: { en: 'Tap to teach a word', de: 'Tippen: ein Wort beibringen', es: 'Toca para enseñar una palabra' },
        ask: { en: 'Teach a word', de: 'Ein Wort beibringen', es: 'Enseña una palabra' },
        ph: { en: 'for example: water', de: 'zum Beispiel: Wasser', es: 'por ejemplo: agua' },
        ok: { en: 'Teach', de: 'Beibringen', es: 'Enseñar' }, x: { en: 'Close', de: 'Schließen', es: 'Cerrar' },
        says: { en: 'Your companion says', de: 'Dein Begleiter sagt', es: 'Tu compañero dice' }
    };
    const core = { KEY, MAX, LEN, K, SYL, SAY, TX, alien, clean, learn, parse, skill, broken, line, echo };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------- the bubble and the one field ---------- */
    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyTalk) return;
    const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const lang = () => { try { return (W.LowiLang.get() || 'en').slice(0, 2); } catch (e) { return (H.lang || 'en').slice(0, 2); } };
    const tx = k => (TX[k] || {})[lang()] || TX[k].en;
    const HINT_KEY = 'lowi.jelly.taught';
    const S = { el: null, form: null, until: 0, nextAt: 0, count: 0, last: '', raf: 0, freeFor: 0 };
    const J = () => W.LowiJellyHome;
    const voice = (l, form) => { try { W.LowiJellyVoice && LowiJellyVoice.play('talk', { n: l.syl, ask: l.ask, form }); } catch (e) { } };
    function css() {
        if (D.getElementById('jtCss')) return;
        const s = D.createElement('style'); s.id = 'jtCss';
        s.textContent = '#jtBubble{position:fixed;z-index:40;left:0;top:0;max-width:min(72vw,300px);padding:10px 14px;border-radius:20px;border:1px solid rgba(214,232,255,.34);' +
            'background:radial-gradient(130% 95% at 20% -8%,rgba(255,255,255,.22),rgba(255,255,255,0) 50%),rgba(24,40,72,.62);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);' +
            'color:#fff;font:600 16px/1.3 -apple-system,system-ui,sans-serif;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 10px 26px -12px rgba(0,10,30,.6);' +
            'opacity:0;transform:translate(-50%,-100%) scale(.9);transform-origin:50% 100%;transition:opacity .25s ease,transform .25s cubic-bezier(.2,.9,.3,1.2);pointer-events:none;cursor:pointer;-webkit-tap-highlight-color:transparent;min-height:44px}' +
            '#jtBubble.on{opacity:1;transform:translate(-50%,-100%) scale(1);pointer-events:auto}' +
            '#jtBubble::after{content:"";position:absolute;left:50%;bottom:-7px;width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);background:rgba(24,40,72,.62);border-right:1px solid rgba(214,232,255,.34);border-bottom:1px solid rgba(214,232,255,.34)}' +
            '#jtBubble small{display:block;margin-top:3px;font:500 12px/1.2 -apple-system,system-ui,sans-serif;color:rgba(235,240,250,.78)}' +
            '#jtBubble:focus-visible{outline:2px solid #8fe7ff;outline-offset:2px}' +
            '#jtForm{position:fixed;z-index:41;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);transform:translateX(-50%);width:min(92vw,380px);box-sizing:border-box;padding:12px;border-radius:24px;border:1px solid rgba(214,232,255,.34);' +
            'background:rgba(20,34,62,.82);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);color:#fff;box-shadow:0 16px 36px -14px rgba(0,10,30,.7)}' +
            '#jtForm label{display:block;font:700 15px/1.2 -apple-system,system-ui,sans-serif;margin:0 44px 8px 4px}' +
            '#jtForm .jt-row{display:flex;gap:8px}#jtForm input{flex:1;min-width:0;height:46px;border-radius:14px;border:1px solid rgba(214,232,255,.34);background:rgba(190,214,255,.14);color:#fff;font:500 17px/1 -apple-system,system-ui,sans-serif;padding:0 12px}' +
            '#jtForm input::placeholder{color:rgba(235,240,250,.55)}' +
            '#jtForm .jt-ok{height:46px;padding:0 16px;border:0;border-radius:14px;background:linear-gradient(180deg,#fff,#c9e6ff);color:#06243a;font:700 16px/1 -apple-system,system-ui,sans-serif}' +
            '#jtForm .jt-x{position:absolute;right:6px;top:4px;width:40px;height:40px;border:0;background:none;color:#fff;opacity:1!important;font:400 22px/1 -apple-system,system-ui,sans-serif}' +
            '@media (prefers-reduced-motion:reduce){#jtBubble{transition:opacity .2s ease}}';
        D.head.appendChild(s);
    }
    function bubble() {
        if (S.el && S.el.isConnected) return S.el;
        const host = D.body; if (!host) return null; css(); /* on the body: Home's own layout code re-wraps and hides what is put inside #tab-home */
        const b = D.createElement('button'); b.type = 'button'; b.id = 'jtBubble'; b.hidden = true;
        b.addEventListener('click', e => { e.stopPropagation(); openForm(); });
        host.appendChild(b); S.el = b; return b;
    }
    function hide() { if (S.el) { S.el.classList.remove('on'); const el = S.el; setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 300); } S.until = 0; cancelAnimationFrame(S.raf); S.raf = 0; }
    function follow() {
        S.raf = 0; if (!S.el || !S.until) return;
        const j = J(), p = j && j.px && j.px();
        if (!p || performance.now() > S.until || !free(true)) { hide(); return; }
        const w = S.el.offsetWidth / 2 + 8;
        S.el.style.left = Math.max(w, Math.min(innerWidth - w, p.x)) + 'px'; S.el.style.top = Math.max(S.el.offsetHeight + 12, p.y - p.h / 2 - 14) + 'px';
        S.raf = requestAnimationFrame(follow);
    }
    function show(l, ms) {
        const b = bubble(), j = J(); if (!b || !l || !l.text) return false;
        b.textContent = l.text; b.setAttribute('aria-label', tx('says') + ': ' + l.text + '. ' + tx('tap'));
        if ((+LS.get(HINT_KEY) || 0) < K.HINT) { const s = D.createElement('small'); s.textContent = tx('tap'); b.appendChild(s); }
        b.hidden = false; S.until = performance.now() + (ms || K.SHOW_MS); S.last = l.text;
        requestAnimationFrame(() => { b.classList.add('on'); if (!S.raf) follow(); });
        voice(l, j && j.state ? j.state().form : 0); return true;
    }
    /* she may speak: Home's aquarium is showing, she is awake and free, nothing else is up */
    function free(showing) {
        const j = J(); if (!j || !j.state || D.hidden) return false;
        const st = j.state(); if (!st.on || st.holo || st.out || H.classList.contains('lr-on') || H.classList.contains('lr-wait')) return false;
        if (!showing && (st.mode !== 'rest' && st.mode !== 'wander')) return false;
        if (st.mode === 'sleep' || st.mode === 'pull') return false;
        try { if (W.LowiTutorial && LowiTutorial.isOn && LowiTutorial.isOn()) return false; } catch (e) { }
        if (D.querySelector('.r2-ov, #sheetwrap.on, #lwRide:not([hidden])')) return false;
        return true;
    }
    function closeForm() { if (S.form) { S.form.remove(); S.form = null; } }
    function openForm() {
        if (S.form) return; const host = D.body; if (!host) return; css(); hide();
        const f = D.createElement('form'); f.id = 'jtForm'; f.setAttribute('autocomplete', 'off');
        f.innerHTML = '<label for="jtWord"></label><button type="button" class="jt-x" aria-label=""></button><div class="jt-row"><input id="jtWord" type="text" maxlength="' + LEN + '" enterkeyhint="done" autocapitalize="none" autocomplete="off"><button type="submit" class="jt-ok"></button></div>';
        f.querySelector('label').textContent = tx('ask'); f.querySelector('.jt-ok').textContent = tx('ok');
        const x = f.querySelector('.jt-x'); x.textContent = '×'; x.setAttribute('aria-label', tx('x')); x.addEventListener('click', closeForm);
        const inp = f.querySelector('input'); inp.placeholder = tx('ph');
        f.addEventListener('submit', e => { e.preventDefault(); teach(inp.value); });
        f.addEventListener('keydown', e => { if (e.key === 'Escape') closeForm(); e.stopPropagation(); });
        for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) f.addEventListener(t, e => e.stopPropagation());
        host.appendChild(f); S.form = f; try { inp.focus({ preventScroll: true }); } catch (e) { }
    }
    function teach(raw) {
        const w = clean(raw); closeForm(); if (!w) return false;
        LS.set(KEY, JSON.stringify(learn(parse(LS.get(KEY)), w, Date.now())));
        LS.set(HINT_KEY, String(Math.min(K.HINT, (+LS.get(HINT_KEY) || 0) + 1)));
        const j = J(), form = j && j.state ? j.state().form : 0;
        try { j && j.cheer && j.cheer(); } catch (e) { }
        setTimeout(() => show(echo(w, form), 5000), 250); S.nextAt = performance.now() + 45000;
        return true;
    }
    const between = r => (r[0] + Math.random() * (r[1] - r[0])) * 1000;
    function speak() {
        const j = J(), form = j && j.state ? j.state().form : 0;
        return show(line({ skill: form, words: parse(LS.get(KEY)), lang: lang(), last: S.last }));
    }
    setInterval(() => {
        const now = performance.now();
        if (S.form) { const j = J(), st = j && j.state && j.state(); if (!st || !st.on || H.classList.contains('lr-on')) closeForm(); return; } /* left Home: the field goes */
        if (S.until) return;
        if (!free(false)) { S.freeFor = 0; return; }
        if (!S.freeFor) { S.freeFor = now; if (!S.nextAt || S.nextAt < now + 4000) S.nextAt = now + (S.count ? 8000 + Math.random() * 12000 : between(K.FIRST)); return; }
        if (S.count >= K.CAP || now < S.nextAt) return;
        if (speak()) { S.count++; S.nextAt = now + between(K.NEXT); }
    }, 1000);
    D.addEventListener('pointerdown', e => { if (S.form && !(e.target && e.target.closest && e.target.closest('#jtForm'))) closeForm(); }, true); /* a touch beside the field closes it */
    W.addEventListener('lowi:aq-holo', e => { if (e.detail && e.detail.on) { hide(); closeForm(); } });
    W.LowiJellyTalk = Object.assign({ say: speak, teach, words: () => parse(LS.get(KEY)), open: openForm, state: () => ({ showing: !!S.until, form: !!S.form, count: S.count, last: S.last }) }, core);
})();
