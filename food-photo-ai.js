/* LOWiSPIKE food photo AI (Oct 19, 2026)
   Why: Scan > Snap food took the photo and then only asked "What is it?". Emmanuel: "no AI analyses it".
   Now the photo goes to our Supabase Edge Function "food-photo" (supabase/functions/food-photo/index.ts), which asks
   Google Gemini (free tier) for the dishes, portions and nutrition. The Gemini key is a Supabase secret, never in here.
   Config slot: window.LOWI_FOOD_AI_URL overrides the endpoint; default is <LOWI_CFG.url>/functions/v1/food-photo.
   Until the function is deployed with GEMINI_API_KEY, available() is false and the photo sheet keeps the old
   "What is it?" form with one small note, so nothing breaks. The pure parts (normalize, totals, title) run in node tests. */
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LowiFoodAI = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
    'use strict';
    const KEYS = ['kcal', 'protein', 'carbs', 'sugar', 'fiber', 'fat'];
    const LIMIT = { kcal: 3000, protein: 200, carbs: 400, sugar: 300, fiber: 100, fat: 250, grams: 3000 };
    const STR = {
        en: { consent: 'Photo check is off, so nothing was sent. Type what it is, or tap Try again to turn it on.', net: 'I can’t reach the photo check right now (no connection?). Tap Try again, or type what it is.', slow: 'The photo check took too long. Tap Try again, or type what it is.', sign_in: 'Your sign-in ran out, so I can’t check the photo. Type what it is: that always works.', limit: 'Today’s photo checks are used up. New ones at midnight. Type what it is: typed meals are unlimited.', look: 'Misty is looking…', look2: 'Still looking. Busy plates take a few seconds more…', again: 'Misty is taking another look…', retry: 'Try again', found: 'Here’s what I see', est: 'Estimates from your photo. Change the name if I got it wrong.', total: 'Total', remove: 'Remove', off: 'Photo recognition isn’t switched on yet, so type what it is.', fail: 'I couldn’t read this photo. Tap Try again, or type what it is.', busy: 'Too many photos right now. Type what it is, or try again in a few minutes.', none: 'This doesn’t look like food, so nothing was logged.', noneRetake: 'Retake photo', noneType: 'It’s food, let me type it', low: 'Not sure about this one, so check the name.', kcal: 'kcal', protein: 'Protein', carbs: 'Carbs', sugar: 'Sugar', fiber: 'Fiber', fat: 'Fat', and: 'and' },
        de: { consent: 'Die Foto-Prüfung ist aus, es wurde nichts gesendet. Schreib, was es ist, oder tipp auf Nochmal versuchen, um sie einzuschalten.', net: 'Ich erreiche die Foto-Prüfung gerade nicht (keine Verbindung?). Tipp auf Nochmal versuchen oder schreib, was es ist.', slow: 'Die Foto-Prüfung hat zu lange gedauert. Tipp auf Nochmal versuchen oder schreib, was es ist.', sign_in: 'Deine Anmeldung ist abgelaufen, deshalb kann ich das Foto nicht prüfen. Schreib, was es ist: Das klappt immer.', limit: 'Deine Foto-Checks für heute sind aufgebraucht. Neue gibt es um Mitternacht. Schreib, was es ist: Getippte Mahlzeiten sind unbegrenzt.', look: 'Misty schaut sich das an…', look2: 'Ich schaue noch. Volle Teller dauern ein paar Sekunden länger…', again: 'Misty schaut noch einmal hin…', retry: 'Nochmal versuchen', found: 'Das sehe ich', est: 'Schätzungen aus deinem Foto. Ändere den Namen, wenn ich falsch liege.', total: 'Gesamt', remove: 'Entfernen', off: 'Die Fotoerkennung ist noch nicht eingeschaltet. Schreib bitte, was es ist.', fail: 'Ich konnte das Foto nicht lesen. Tipp auf Nochmal versuchen oder schreib, was es ist.', busy: 'Gerade zu viele Fotos. Schreib, was es ist, oder versuch es in ein paar Minuten nochmal.', none: 'Das sieht nicht nach Essen aus, also wurde nichts eingetragen.', noneRetake: 'Neues Foto', noneType: 'Doch Essen, ich tippe es ein', low: 'Da bin ich unsicher, prüf den Namen.', kcal: 'kcal', protein: 'Eiweiß', carbs: 'Kohlenhydrate', sugar: 'Zucker', fiber: 'Ballaststoffe', fat: 'Fett', and: 'und' },
        es: { consent: 'El análisis de fotos está apagado, no se envió nada. Escribe qué es o toca Reintentar para activarlo.', net: 'No puedo conectar con el análisis de fotos ahora (¿sin conexión?). Toca Reintentar o escribe qué es.', slow: 'El análisis de la foto tardó demasiado. Toca Reintentar o escribe qué es.', sign_in: 'Tu sesión caducó, así que no puedo analizar la foto. Escribe qué es: eso siempre funciona.', limit: 'Ya usaste tus análisis de foto de hoy. Vuelven a medianoche. Escribe qué es: las comidas escritas no tienen límite.', look: 'Misty está mirando…', look2: 'Sigo mirando. Los platos llenos tardan unos segundos más…', again: 'Misty mira otra vez…', retry: 'Reintentar', found: 'Esto es lo que veo', est: 'Estimaciones de tu foto. Cambia el nombre si me equivoqué.', total: 'Total', remove: 'Quitar', off: 'El reconocimiento de fotos aún no está activado, así que escribe qué es.', fail: 'No pude leer esta foto. Toca Reintentar o escribe qué es.', busy: 'Demasiadas fotos ahora mismo. Escribe qué es o inténtalo en unos minutos.', none: 'Esto no parece comida, así que no se registró nada.', noneRetake: 'Repetir foto', noneType: 'Es comida, la escribo', low: 'No estoy seguro, revisa el nombre.', kcal: 'kcal', protein: 'Proteína', carbs: 'Carbohidratos', sugar: 'Azúcar', fiber: 'Fibra', fat: 'Grasa', and: 'y' }
    };
    const lang = () => { try { const l = root.LowiLang && root.LowiLang.get ? root.LowiLang.get() : (root.document && document.documentElement.lang) || 'en'; return STR[l] ? l : 'en'; } catch (e) { return 'en'; } };
    const wnm = s => { try { const B = (typeof window !== 'undefined' ? window : globalThis).LowiBirthCompanion; return s && B && B.withName ? B.withName(s) : s; } catch (e) { return s; } }; /* BH-045: the user's own companion name, never the default "Misty" */
    const t = (k, l) => wnm((STR[l || lang()] || STR.en)[k] || STR.en[k] || k);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    function num(v, max) {
        const n = typeof v === 'string' ? parseFloat(v) : v;
        if (typeof n !== 'number' || !isFinite(n) || n < 0) return 0;
        return Math.min(max, Math.round(n * 10) / 10);
    }
    // Model answer -> safe shape. Unknown or wild values never reach the meal log.
    function normalize(raw) {
        raw = raw && typeof raw === 'object' ? raw : {};
        const dishes = (Array.isArray(raw.dishes) ? raw.dishes : []).map(d => {
            d = d && typeof d === 'object' ? d : {};
            const name = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
            if (!name) return null;
            return {
                name,
                portion: String(d.portion || '').replace(/\s+/g, ' ').trim().slice(0, 40),
                grams: num(d.grams, LIMIT.grams),
                kcal: Math.round(num(d.kcal != null ? d.kcal : d.calories, LIMIT.kcal)),
                protein: num(d.protein_g != null ? d.protein_g : d.protein, LIMIT.protein),
                carbs: num(d.carbs_g != null ? d.carbs_g : d.carbs, LIMIT.carbs),
                sugar: num(d.sugar_g != null ? d.sugar_g : d.sugar, LIMIT.sugar),
                fiber: num(d.fiber_g != null ? d.fiber_g : d.fiber, LIMIT.fiber),
                fat: num(d.fat_g != null ? d.fat_g : d.fat, LIMIT.fat),
                count: Math.max(1, Math.min(50, Math.round(+d.count || 1)))
            };
        }).filter(Boolean).slice(0, 8);
        const conf = ['low', 'medium', 'high'].includes(raw.confidence) ? raw.confidence : 'medium';
        /* 30 Dec 2026: single = the check's own word that this is one plain food, no meal (food-points-core.js one()); an older read has none */
        return { ...(typeof raw.single === 'boolean' ? { single: raw.single } : {}), isFood: raw.is_food !== false && dishes.length > 0, dishes, confidence: conf, note: String(raw.note || '').trim().slice(0, 160),
            /* Oct 27: the dish's everyday name and one menu line (food-photo schema title/desc), for a Community photo card */
            title: String(raw.title || '').replace(/\s+/g, ' ').trim().slice(0, 80), desc: String(raw.desc || '').replace(/\s+/g, ' ').trim().slice(0, 160),
            // Master Knowledge v3 verdict block. Kept raw here; meal-result validates it (LowiFoodKnowledge.parse) and it can
            // only make the app's own verdict stricter, never looser.
            verdictBlock: raw.lowispike && typeof raw.lowispike === 'object' && !Array.isArray(raw.lowispike) ? withParts(raw.lowispike, raw.dishes) : null };
    }
    /* 28 Oct 2026: the model's own verdict per food (dishes[].verdict in the food-photo schema) rides along as parts, so the
       app can tell an old-prompt nut / fruit SELTEN from a real one (LowiFoodKnowledge.merge). Missing verdicts: no parts. */
    function withParts(block, raw) {
        const list = (Array.isArray(raw) ? raw : []).slice(0, 8);
        const parts = list.map(d => d && typeof d === 'object' && String(d.name || '').trim() && typeof d.verdict === 'string'
            ? { name: String(d.name).replace(/\s+/g, ' ').trim().slice(0, 60), verdict: d.verdict.toUpperCase() } : null);
        return parts.length && parts.every(Boolean) ? Object.assign({}, block, { parts }) : block;
    }
    function totals(dishes) {
        const out = {};
        for (const k of KEYS) out[k] = Math.round((dishes || []).reduce((s, d) => s + (+d[k] || 0), 0) * 10) / 10;
        out.kcal = Math.round(out.kcal);
        return out;
    }
    function title(dishes, l) {
        const names = (dishes || []).map(d => d.name).filter(Boolean);
        if (!names.length) return '';
        const s = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' ' + t('and', l) + ' ' + names[names.length - 1];
        return s.slice(0, 100);
    }

    function endpoint() {
        if (root.LOWI_FOOD_AI_URL) return String(root.LOWI_FOOD_AI_URL);
        const cfg = root.LOWI_CFG || {};
        return cfg.url ? String(cfg.url).replace(/\/$/, '') + '/functions/v1/food-photo' : '';
    }
    function headers(token) {
        const cfg = root.LOWI_CFG || {}, h = { 'Content-Type': 'application/json' };
        if (cfg.key) h.apikey = cfg.key;
        h.Authorization = 'Bearer ' + (token || cfg.key || '');
        return h;
    }
    function timed(ms) {
        const c = typeof AbortController === 'function' ? new AbortController() : null;
        const id = c ? setTimeout(() => c.abort(), ms) : 0;
        return { signal: c ? c.signal : undefined, done: () => clearTimeout(id) };
    }
    /* Oct 22: one try may take TRY_MS (server budget 26 s + sign-in check + upload); a slow, failed or unreachable try is
       repeated once on its own (failed reads are handed back by the server). The photo sent is the original, downscaled to
       AI_PX on the long side as JPEG (iPhone HEIC is decoded by Safari first); if that can't be made, the sheet photo is sent. */
    const TRY_MS = 35000, AI_PX = 1024, AUTO_RETRY = ['slow', 'net', 'failed'];
    function prep(dataURL, file) {
        if (!file || typeof document === 'undefined' || typeof Image !== 'function' || !root.URL || !URL.createObjectURL) return Promise.resolve(dataURL);
        return new Promise(ok => {
            let u = '';
            try { u = URL.createObjectURL(file); } catch (e) { ok(dataURL); return; }
            const im = new Image();
            const done = v => { clearTimeout(to); try { URL.revokeObjectURL(u); } catch (e) {} ok(v || dataURL); };
            const to = setTimeout(() => done(''), 5000);
            im.onload = () => {
                try {
                    const w = im.naturalWidth, h = im.naturalHeight;
                    if (!w || !h) return done('');
                    const k = Math.min(1, AI_PX / Math.max(w, h)), c = document.createElement('canvas');
                    c.width = Math.round(w * k); c.height = Math.round(h * k);
                    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                    const out = c.toDataURL('image/jpeg', 0.8);
                    c.width = 0; c.height = 0;
                    done(/^data:image\/jpeg;base64,/.test(out) && out.length < 1400000 ? out : '');
                } catch (e) { done(''); }
            };
            im.onerror = () => done('');
            im.src = u;
        });
    }
    const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
    const snap = () => root.LowiMealSnap || null;
    let probe = null, probeAt = 0, probeWhy = '';
    const why = () => probeWhy;
    let nameOn = false; // Oct 23: the deployed function answers name reads (GET says name:true); the old one only reads photos
    // One cheap GET per session: is the function deployed and does it have its key? A miss is re-checked after 10 min.
    function available() {
        const url = endpoint();
        if (!url || typeof fetch !== 'function') return Promise.resolve(false);
        if (probe && (Date.now() - probeAt < 600000)) return probe;
        probeAt = Date.now();
        const tm = timed(6000);
        /* Oct 20 food audit: a phone without a connection (or a probe that times out) used to show "Photo recognition isn't
           switched on yet" and kept that answer for 10 minutes. Now the reason is kept (probeWhy: 'net' | 'off') and a
           network miss is asked again on the next photo. */
        probe = fetch(url, { method: 'GET', headers: headers(), signal: tm.signal, cache: 'no-store' })
            .then(r => r.ok ? r.json() : null).then(j => { probeWhy = 'off'; nameOn = !!(j && j.ok && j.configured && j.name === true); return !!(j && j.ok && j.configured); }).catch(() => { probeWhy = 'net'; return false; })
            .then(v => { tm.done(); if (v) { probeAt = Infinity; probeWhy = ''; } else if (probeWhy === 'net') probeAt = 0; return v; });
        return probe;
    }
    /* a session refresh that never answers must not keep "Looking at your plate…" spinning: 8 s, then no token */
    function token() {
        return Promise.race([tokenNow(), new Promise(ok => setTimeout(() => ok(''), 8000))]);
    }
    async function tokenNow() {
        try {
            const cx = root.LOWI_CLOUD_X;
            if (!cx || !cx.client) return '';
            const sb = await cx.client();
            let s = (await sb.auth.getSession()).data.session;
            if (!s && sb.auth.signInAnonymously) s = (await sb.auth.signInAnonymously(root.lowiAnonOpts ? root.lowiAnonOpts() : undefined)).data.session;   /* test browsers sign in as test accounts (index.html lowiAnonOpts) */
            return (s && s.access_token) || '';
        } catch (e) { return ''; }
    }
    // Oct 19: 3 (since Oct 27: 10) photo checks per person per day (Snap food + Community), counted by the server. This asks how many are left
    // today (needs the user's token) and keeps it in LowiMealSnap for the sheets. Resolves {limit,left} or null.
    async function allowance() {
        const url = endpoint();
        if (!url || typeof fetch !== 'function') return null;
        const tok = await token(); if (!tok) return null;
        const tm = timed(6000);
        try {
            const r = await fetch(url + '?tz=' + encodeURIComponent(zone()), { method: 'GET', headers: headers(tok), signal: tm.signal, cache: 'no-store' });
            const j = r.ok ? await r.json() : null;
            if (j && typeof j.left === 'number') { if (snap()) snap().setLeft(j.left, j.limit, j); return { limit: j.limit, left: j.left }; }
        } catch (e) {} finally { tm.done(); }
        return null;
    }
    // Photo (data URL) -> {dishes,total,...}. Throws Error with .code: off | sign_in | limit | busy | net | slow | failed.
    /* Oct 27 (Community photo card): a good read is remembered for this session by the exact picture sent and the language,
       so the same photo in Log meal and then in Community (or removed and added again) asks the AI once and uses one
       photo check, not two. Every caller keeps food reads; only a caller that passes opts.reuse (Community) reads them back. */
    const seen = new Map(), SEEN_MAX = 8;
    function seenKey(b64, l) { let h = 2166136261; const s = String(b64 || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + s.length + ':' + (l || ''); }

    /* Nov 3 (App Store prep, Apple guideline 5.1.2: personal data may only go to a third-party AI after the person agrees):
       meal photos and typed food names go to Google Gemini only after "Allow" in the consent sheet (store-ready.js,
       LowiConsent). "Not now" sends nothing: the photo sheet asks to type the food, name lookups keep the app's own rules.
       The choice can be changed any time in Profile > About & info. In node (tests) there is no sheet, so the gate is open. */
    function consentState() { const C = root.LowiConsent; return C && C.get ? C.get() : ''; }
    async function consentOk(ask, force) {
        if (typeof document === 'undefined') return true;
        const C = root.LowiConsent;
        if (!C || !C.get) return true; // store-ready.js is part of every build (bundled in the app); without it there is no sheet to show
        const v = C.get();
        if (v === 'yes') return true;
        if (!ask || !C.ask || (v === 'no' && !force)) return false; // a "Not now" is not asked again on every photo
        try { return (await C.ask(!!force)) === true; } catch (e) { return false; }
    }
    function noConsent(code) { const e = new Error(code); e.code = code; return e; }
    async function analyse(dataURL, opts) {
        opts = opts || {};
        const url = endpoint();
        if (!url) { const e = new Error('off'); e.code = 'off'; throw e; }
        const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(String(dataURL || ''));
        if (!m) { const e = new Error('failed'); e.code = 'failed'; throw e; }
        const sk = seenKey(m[2], opts.lang || lang());
        if (opts.reuse && seen.has(sk)) return Object.assign(JSON.parse(JSON.stringify(seen.get(sk))), { cached: true });
        if (!(await consentOk(true, opts.askConsent))) throw noConsent('consent');
        const out = await ask(url, m, opts);
        if (out && out.isFood) { seen.delete(sk); seen.set(sk, JSON.parse(JSON.stringify(out))); while (seen.size > SEEN_MAX) seen.delete(seen.keys().next().value); }
        return out;
    }
    async function ask(url, m, opts) {
        /* Oct 22 (photo check "took too long" on a normal iPhone photo): the sign-in wait (up to 8 s) used to run inside the
           30 s clock, and the server itself may take up to 26 s (Gemini 6-21 s measured), so the phone gave up just before
           the answer came. Now the token comes first and the request alone gets TRY_MS. */
        const tok = opts.token != null ? opts.token : await token();
        const tm = timed(opts.timeout || +root.LOWI_FOOD_AI_TRY_MS || TRY_MS); // the knob is for the simulator check only
        let r;
        try {
            r = await fetch(url, { method: 'POST', headers: headers(tok), signal: tm.signal, body: JSON.stringify({ image: m[2], mime: m[1], lang: opts.lang || lang(), tz: zone() }) });
        } catch (err) { tm.done(); const code = tm.signal && tm.signal.aborted ? 'slow' : 'net'; const e = new Error(code); e.code = code; throw e; }
        tm.done();
        let j = null;
        try { j = await r.json(); } catch (err) { j = null; }
        if (j && typeof j.left === 'number' && snap()) snap().setLeft(j.left, j.limit, j);
        if (!r.ok) {
            const code = r.status === 504 ? 'slow' : r.status === 503 || r.status === 404 ? 'off' : r.status === 401 ? 'sign_in' : r.status === 429 ? (j && j.error === 'limit' ? 'limit' : 'busy') : 'failed';
            if (code === 'limit' && snap()) snap().setLeft(0, j && j.limit, j);
            if (code === 'off') { probe = Promise.resolve(false); probeAt = Date.now(); }
            const e = new Error(code); e.code = code; throw e;
        }
        const out = normalize(j);
        out.total = totals(out.dishes);
        out.model = j && j.model ? String(j.model) : '';
        return out;
    }

    /* Oct 23 (Emmanuel: "if the app knows the name, it should still give an analysis"): a product or food name -> the same
       normalized answer as a photo read ({isFood, dishes, confidence, note, lowispike}). It never uses a photo read. Only when
       the deployed function says it can (GET name:true); else it throws 'off' and the scanner keeps its own name rules.
       The app re-rates the dish names with its own engine and keeps the stricter verdict, like the photo read. */
    async function analyseName(name, opts) {
        opts = opts || {};
        const q = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (q.length < 2) { const e = new Error('failed'); e.code = 'failed'; throw e; }
        const url = endpoint();
        if (!url || !(await available()) || !nameOn) { const e = new Error('off'); e.code = 'off'; throw e; }
        if (!(await consentOk(true))) throw noConsent('off'); // 'off' = the scanner keeps its own name rules, nothing is sent
        const tok = opts.token != null ? opts.token : await token();
        const tm = timed(opts.timeout || 15000);
        let r;
        try {
            r = await fetch(url, { method: 'POST', headers: headers(tok), signal: tm.signal, body: JSON.stringify({ text: q, lang: opts.lang || lang(), tz: zone() }) });
        } catch (err) { tm.done(); const code = tm.signal && tm.signal.aborted ? 'slow' : 'net'; const e = new Error(code); e.code = code; throw e; }
        tm.done();
        let j = null;
        try { j = await r.json(); } catch (err) { j = null; }
        if (!r.ok) { const code = r.status === 401 ? 'sign_in' : r.status === 429 ? 'busy' : r.status === 503 || r.status === 404 ? 'off' : 'failed'; const e = new Error(code); e.code = code; throw e; }
        const out = normalize(j);
        if (out.confidence === 'high') out.confidence = 'medium'; // a name alone is never high
        out.total = totals(out.dishes);
        out.mode = 'name';
        return out;
    }

    /* 14 Dec 2026 (Emmanuel: "sometimes it's wrong ... I have no option to edit it ... to the point where it will reanalyze it
       accordingly or rescore it"): the person's own words for what is on the plate -> the same normalized answer as a photo read
       ({isFood, dishes, total, confidence, note, verdictBlock: null, mode}), so a result card can score the meal again.
       1) lowi-ai mealfix (LowiAsk.call, the fix the photo sheet and Community already use): the photo's foods and portions go
          along, so the plate size the photo showed stays; the person's words win. 2) If that is not possible (no chat module,
          its daily limit, an error), the food-photo name read (analyseName). The photo itself is not sent again: food-photo
          reads a photo OR a name, never both. Never uses one of the photo checks. No verdict block comes back, so the app's
          own rules alone decide the new verdict. Throws Error with .code: consent | limit | sign_in | off | busy | net | slow | failed. */
    async function rescore(text, dishes, opts) {
        opts = opts || {};
        const q = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
        if (q.length < 2) { const e = new Error('failed'); e.code = 'failed'; throw e; }
        const l = opts.lang || lang();
        if (!(await consentOk(true))) throw noConsent('consent');
        const A = root.LowiAsk;
        let first = null;
        if (A && typeof A.call === 'function') {
            try {
                const plate = (Array.isArray(dishes) ? dishes : []).slice(0, 8).filter(d => d && d.name).map(d => ({ name: String(d.name).slice(0, 80), portion: String(d.portion || '').slice(0, 40), grams: +d.grams || 0, kcal: +d.kcal || 0, protein: +d.protein || 0, carbs: +d.carbs || 0, fiber: +d.fiber || 0 }));
                const j = await A.call({ action: 'mealfix', lang: l, text: q, dishes: plate });
                const out = normalize({ dishes: j && j.dishes, confidence: 'medium', note: j && j.note });
                if (out.isFood) { out.total = totals(out.dishes); out.mode = 'fix'; return out; }
                first = Object.assign(new Error('failed'), { code: 'failed' });
            } catch (e) { first = e; }
        }
        try {
            return await analyseName(q, { lang: l, token: opts.token });   // isFood false: the words are not food, the caller says so
        } catch (e) {
            /* the most useful reason: the fix's own limit or sign-in, else what the name read said (unless only 'off'), else the fix's */
            const c1 = first && first.code, c2 = e && e.code === 'off' && probeWhy === 'net' ? 'net' : e && e.code;   /* offline reads as 'off' there */
            let code = c1 === 'limit' || c1 === 'sign_in' ? c1 : c2 && c2 !== 'off' ? c2 : c1 || c2 || 'failed';
            if (!RESCORE_CODES.includes(code)) code = 'failed';
            const er = new Error(code); er.code = code; throw er;
        }
    }
    const RESCORE_CODES = ['consent', 'limit', 'sign_in', 'off', 'busy', 'net', 'slow', 'failed'];

    // Oct 27: names the phone's food words can't translate (an English meal in the German "Wie immer" list) go to the
    // function's translate mode once. It never uses a photo check. Resolves [{en,de,es}] in the same order, or null.
    async function translateNames(names, opts) {
        opts = opts || {};
        const list = (names || []).map(n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 80)).filter(Boolean).slice(0, 8);
        const url = endpoint();
        if (!list.length || !url || typeof fetch !== 'function') return null;
        if (!(await consentOk(false))) return null; // background job: never opens the consent sheet, only follows the choice
        const tok = opts.token != null ? opts.token : await token(); if (!tok) return null;
        const tm = timed(opts.timeout || 12000);
        try {
            const r = await fetch(url, { method: 'POST', headers: headers(tok), signal: tm.signal, body: JSON.stringify({ translate: { names: list, portions: [] } }) });
            const j = r.ok ? await r.json() : null;
            return j && Array.isArray(j.items) && j.items.length === list.length ? j.items : null;
        } catch (e) { return null; } finally { tm.done(); }
    }

    function rowsHTML(dishes, l) {
        const chip = (k, v) => '<span class="fai-m fai-' + k + '"><b>' + (k === 'kcal' ? Math.round(v) : Math.round(v) + ' g') + '</b><small>' + esc(t(k, l)) + '</small></span>';
        const tot = totals(dishes);
        return dishes.map((d, i) => '<li class="fai-dish" data-i="' + i + '"><div class="fai-dh"><b>' + esc(d.name) + '</b>' + (d.portion ? '<small>' + esc(d.portion) + '</small>' : '') +
            '<button type="button" class="fai-x" data-fai-rm="' + i + '" aria-label="' + esc(t('remove', l) + ' ' + d.name) + '">×</button></div>' +
            '<div class="fai-ms">' + KEYS.slice(0, 5).map(k => chip(k, d[k])).join('') + '</div></li>').join('') +
            (dishes.length > 1 ? '<li class="fai-dish fai-total"><div class="fai-dh"><b>' + esc(t('total', l)) + '</b></div><div class="fai-ms">' + KEYS.slice(0, 5).map(k => chip(k, tot[k])).join('') + '</div></li>' : '');
    }
    // Fills a photo sheet: box = <div class="sp-ai">, form = the meal form with name="title".
    // Writes hidden macro inputs into the form so the normal Log as meal saves them. Never throws.
    function mount(box, form, dataURL, opts) {
        let retried = false; // Nov 3: after "Not now", only a tap on Try again opens the AI consent sheet again
        opts = opts || {};
        if (!box || !form) return Promise.resolve(null);
        const l = opts.lang || lang();
        const titleIn = form.querySelector('[name="title"]');
        let dishes = [], typed = false;
        if (titleIn) titleIn.addEventListener('input', () => { typed = true; }, { once: true });
        const setHidden = () => {
            const tot = totals(dishes);
            for (const k of KEYS) {
                let el = form.querySelector('input[type="hidden"][name="' + k + '"]');
                if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.name = k; form.appendChild(el); }
                el.value = dishes.length ? String(tot[k]) : '';
            }
            if (titleIn && !typed) titleIn.value = title(dishes, l);
        };
        const say = (cls, msg) => { box.className = 'sp-ai fai ' + cls; box.innerHTML = '<p class="fai-msg" role="status">' + esc(msg) + '</p>'; };
        /* Nov 5 2026 (Emmanuel: a photo of toothpaste still offered "What is it?", the eat time and "Log as meal" as if it were food):
           when the check sees no food, the sheet shows only that, with Retake photo as the main button. The meal form, the eat time,
           Save photo and the GPT link hide until the person taps "It's food, let me type it" (the check can be wrong). */
        const sheetOf = () => (box.closest && (box.closest('.r2-sh') || box.parentNode)) || null;
        const noFood = (on) => {
            const sh = sheetOf();
            if (sh && sh.classList) { sh.classList.toggle('fai-nofood', !!on); if (!on) sh.classList.remove('fai-typing'); }
        };
        const sayNone = () => {
            say('fai-none', t('none', l));
            box.insertAdjacentHTML('beforeend', '<div class="fai-none-acts"><button type="button" class="fai-retake" data-sp="photo">' + esc(t('noneRetake', l)) + '</button>' +
                '<button type="button" class="fai-type" data-fai-type>' + esc(t('noneType', l)) + '</button></div>');
            noFood(true);
        };
        box.addEventListener('click', ev => {
            const b = ev.target.closest && ev.target.closest('[data-fai-type]');
            if (!b) return;
            ev.preventDefault();
            const sh = sheetOf(); if (sh && sh.classList) sh.classList.add('fai-typing');
            b.remove();
            try { titleIn && titleIn.focus(); } catch (e) { }
        });
        const paint = (res) => {
            box.className = 'sp-ai fai fai-done';
            box.innerHTML = '<p class="fai-h">' + esc(t('found', l)) + '</p><ul class="fai-list">' + rowsHTML(dishes, l) + '</ul>' +
                '<p class="fai-msg">' + esc(res.confidence === 'low' ? t('low', l) : t('est', l)) + (res.note ? ' ' + esc(res.note) : '') + '</p>';
        };
        /* Oct 22: "Misty is looking…" while it runs (after 9 s: "Still looking…"), one automatic retry, and on a miss a
           Try again button that uses the same photo, so nobody has to retake it. */
        let slowT = 0, aiURL = null, busy = false;
        const wait = (k) => {
            clearTimeout(slowT);
            box.className = 'sp-ai fai fai-wait'; noFood(false);
            box.innerHTML = '<p class="fai-msg" role="status" aria-live="polite"><i class="fai-spin" aria-hidden="true"></i><span class="fai-wt">' + esc(t(k, l)) + '</span></p>';
            slowT = setTimeout(() => { const w = box.querySelector('.fai-wt'); if (w && box.classList.contains('fai-wait')) w.textContent = t('look2', l); }, 9000);
        };
        const sayRetry = (msg) => {
            clearTimeout(slowT);
            box.className = 'sp-ai fai fai-err fai-can-retry';
            box.innerHTML = '<p class="fai-msg" role="status">' + esc(msg) + '</p><button type="button" class="fai-retry" data-fai-retry>' + esc(t('retry', l)) + '</button>';
        };
        box.addEventListener('click', ev => {
            const b = ev.target.closest && ev.target.closest('[data-fai-retry]');
            if (!b || busy) return;
            ev.preventDefault();
            retried = true;
            run();
        });
        const MS = snap();
        const q = MS && MS.left ? MS.left() : null;
        if (q && q.left === 0) { say('fai-err fai-limit', t('limit', l)); return Promise.resolve(null); }
        const once = (n) => (aiURL ? Promise.resolve(aiURL) : prep(dataURL, opts.file).then(u => (aiURL = u)))
            .then(u => analyse(u, { lang: l, askConsent: retried }))
            .catch(err => {
                const c = err && err.code;
                if (n < 1 && AUTO_RETRY.includes(c) && box.isConnected) { wait('again'); return new Promise(ok => setTimeout(ok, 800)).then(() => once(n + 1)); }
                throw err;
            });
        const run = () => {
            busy = true;
            wait('look');
            return go().then(v => { busy = false; clearTimeout(slowT); return v; }, (err) => { busy = false; clearTimeout(slowT); sayRetry(t(err && err.code === 'consent' ? 'consent' : 'fail', l)); return null; });
        };
        const go = () => available().then(on => {
            if (!on) { if (why() === 'net') sayRetry(t('net', l)); else say('fai-off', t('off', l)); return null; }
            return once(0).then(res => {
                if (!box.isConnected) return res;
                if (!res.isFood) { sayNone(); return res; }
                dishes = res.dishes.slice();
                /* Oct 21: the result screen is LowiMealResult (meal-result.js): spike verdict first, then each food (tap to
                   fix it), drinks, the XP. Fixes are estimated on the device, so they never use another photo check.
                   Without it (old cache), the plain list below still works. */
                const MR = root.LowiMealResult;
                let ctl = null;
                if (MR && MR.mount) { try { ctl = MR.mount(box, form, { dishes, lang: l, low: res.confidence === 'low', note: res.note, verdictBlock: res.verdictBlock, photo: dataURL, db: opts.db, dbReady: opts.dbReady }); } catch (e) { console.warn(e); ctl = null; } }
                if (!ctl) { setHidden(); paint(res); }
                try { if (root.LowiStore && root.LowiStore.medNote) root.LowiStore.medNote(box, l); } catch (e) {} // Nov 3: "food guidance, not medical advice" under the result
                /* Oct 19: the read is remembered by photo (sharing never asks the AI again); under it: checks left today,
                   (Oct 22: sharing moved to "Share to Community" after Log as meal, meal-journal.js) and the optional mealtime reminder offer. */
                if (MS) {
                    try {
                        MS.remember(dataURL, { dishes: res.dishes, name: title(res.dishes, l) });
                        const host = document.createElement('div'); host.className = 'ms-host';
                        form.parentNode.insertBefore(host, form.nextSibling);
                        const getMeal = () => { const all = ctl ? ctl.all() : dishes; return MS.meal({ dishes: all, name: (titleIn && titleIn.value.trim()) || title(all, l) }); };
                        /* Oct 22 (meal-journal.js): the estimate as the user leaves it (after edits) is saved with the meal by spirit.js finishMeal */
                        form.__lowiMeal = () => { const m = getMeal(); return m ? Object.assign(m, { note: res.note || '', low: res.confidence === 'low' }) : null; };
                        MS.snapExtras(host, form, dataURL, getMeal);
                    } catch (e) { console.warn(e); }
                }
                if (!ctl) box.addEventListener('click', ev => {
                    const b = ev.target.closest && ev.target.closest('[data-fai-rm]');
                    if (!b) return;
                    ev.preventDefault();
                    dishes.splice(+b.dataset.faiRm, 1);
                    setHidden();
                    if (dishes.length) paint(res); else sayNone();
                });
                return res;
            }, err => {
                const c = err && err.code;
                if (!box.isConnected) return null;
                if (c === 'consent') { sayRetry(t('consent', l)); return null; } // Nov 3: "Not now" on the AI sheet, nothing was sent
                if (['limit', 'off', 'sign_in'].includes(c)) say('fai-err', t(c, l));
                else sayRetry(['busy', 'net', 'slow'].includes(c) ? t(c, l) : t('fail', l));
                return null;
            });
        });
        return run();
    }
    return { KEYS, normalize, totals, title, endpoint, available, allowance, analyse, analyseName, rescore, translateNames, nameReady: () => nameOn, mount, prep, TRY_MS, AI_PX, strings: STR, consentState, _reset() { probe = null; probeAt = 0; probeWhy = ''; nameOn = false; seen.clear(); }, _why: why };
});
