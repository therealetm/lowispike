/* jelly-film.js (10 Dec 2026, Emmanuel: "an app that also basically is a content machine by simply being open").
   Film her. One tap on the camera cell beside her talk field films what happens in her water: the picture the world draws, her speech
   bubble, your line and her voice, upright like a phone video, with her name and LOWiSPIKE small in the corner. A tap on the red
   dot stops it (it stops by itself after 30 seconds); then you see the clip and share it or save it.

   Nothing is uploaded and nothing is kept: the clip lives in memory until you share, save or close it. No XP, no reward.
   The microphone is never used: the only sound is her own voice (jelly-voice.js tap()).
   The film is made by the browser's own recorder (MediaRecorder): MP4 on iPhone, MP4 or WebM elsewhere. Where the browser has no
   recorder the camera is not shown at all. */
(function () {
    'use strict';
    const MAX_S = 30, MIN_S = 1, LONG = 1280, FPS = 30;
    const TX = {
        en: { film: 'Film her', stop: 'Stop filming', title: 'Your clip', sub: 'Share it or save it. It is only on your phone.', share: 'Share', save: 'Save', again: 'Film again', x: 'Back', saved: 'Saved.', fail: 'That did not work. Try again.', short: 'Too short. Film a little longer.' },
        de: { film: 'Sie filmen', stop: 'Film stoppen', title: 'Dein Clip', sub: 'Teile ihn oder speichere ihn. Er ist nur auf deinem Handy.', share: 'Teilen', save: 'Speichern', again: 'Nochmal filmen', x: 'Zurück', saved: 'Gespeichert.', fail: 'Das hat nicht geklappt. Versuch es nochmal.', short: 'Zu kurz. Film ein bisschen länger.' },
        es: { film: 'Grábala', stop: 'Parar de grabar', title: 'Tu clip', sub: 'Compártelo o guárdalo. Solo está en tu móvil.', share: 'Compartir', save: 'Guardar', again: 'Grabar otra vez', x: 'Atrás', saved: 'Guardado.', fail: 'No ha funcionado. Inténtalo otra vez.', short: 'Muy corto. Graba un poco más.' }
    };
    const MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    /* the first format this browser can record, '' = its own default, null = no recorder at all */
    function pickMime(MR) {
        if (!MR) return null;
        if (typeof MR.isTypeSupported !== 'function') return '';
        for (const m of MIMES) { try { if (MR.isTypeSupported(m)) return m; } catch (e) { } }
        return '';
    }
    const ext = mime => (/mp4/i.test(mime || '') ? 'mp4' : 'webm');
    /* the film's size from the screen: upright, even numbers, the long side at most 1280. A wide screen gives its middle, 9:16. */
    function size(w, h) {
        w = Math.max(1, +w || 1); h = Math.max(1, +h || 1);
        let cw = w, ch = h, sx = 0, sw = w;
        if (w > h * 0.75) { sw = Math.round(h * 9 / 16); sx = Math.round((w - sw) / 2); cw = sw; }
        const k = LONG / ch, ow = Math.max(2, Math.round(cw * k / 2) * 2);
        return { w: ow, h: LONG, sx, sw, k: ow / cw };
    }
    const clock = s => { s = Math.max(0, Math.floor(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    /* text into lines no wider than max (measure = text -> px). A word longer than a line is cut. */
    function wrap(text, measure, max) {
        const out = []; let cur = '';
        for (let word of String(text || '').split(/\s+/).filter(Boolean)) {
            while (measure(word) > max && word.length > 1) {
                let n = word.length - 1; while (n > 1 && measure(word.slice(0, n)) > max) n--;
                if (cur) { out.push(cur); cur = ''; } out.push(word.slice(0, n)); word = word.slice(n);
            }
            const t = cur ? cur + ' ' + word : word;
            if (cur && measure(t) > max) { out.push(cur); cur = word; } else cur = t;
        }
        if (cur) out.push(cur); return out;
    }
    const safe = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
    function fileName(name, mime, d) {
        d = d || new Date(); const p = n => String(n).padStart(2, '0'), n = safe(name);
        return 'lowispike-' + (n ? n + '-' : '') + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.' + ext(mime);
    }
    const mark = name => { name = String(name || '').trim().slice(0, 24); return (name ? name + ' · ' : '') + 'LOWiSPIKE'; };
    const core = { MAX_S, MIN_S, LONG, FPS, TX, MIMES, pickMime, ext, size, clock, wrap, safe, fileName, mark };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    const W = window, D = document, H = D.documentElement;
    if (W.LowiJellyFilm) return;
    const lang = () => { try { return (W.LowiLang.get() || 'en').slice(0, 2); } catch (e) { return (H.lang || 'en').slice(0, 2); } };
    const tx = k => (TX[lang()] || TX.en)[k];
    const myName = () => { try { return String(W.LowiBirthCompanion.displayName() || ''); } catch (e) { return ''; } };
    const S = { on: false, rec: null, parts: [], cv: null, g: null, off: null, t0: 0, tick: 0, pill: null, sheet: null, url: '', blob: null, mime: '', made: 0, sz: null, last: '' };
    const world = () => W.LowiWorld3D;
    function can() { const w = world(); return !!(W.MediaRecorder && pickMime(W.MediaRecorder) !== null && D.createElement('canvas').captureStream && w && w.onDrawn && w.picture && w.picture()); }

    function css() {
        if (D.getElementById('jfCss')) return; const s = D.createElement('style'); s.id = 'jfCss';
        s.textContent = '#jfPill{position:fixed;z-index:60;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(20,24,40,.7);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;font:600 16px/1 -apple-system,system-ui,sans-serif;font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;cursor:pointer}' +
            '#jfPill i{width:14px;height:14px;border-radius:4px;background:#ff453a;animation:jfBlink 1.2s ease-in-out infinite}@keyframes jfBlink{50%{opacity:.35}}' +
            '#jfSheet{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 16px) 20px calc(env(safe-area-inset-bottom,0px) + 16px);box-sizing:border-box;background:var(--ld-bg,#040a18) radial-gradient(120% 50% at 50% -12%,rgba(143,231,255,.18),transparent 70%);color:#fff;font:500 15px/1.35 -apple-system,system-ui,sans-serif;text-align:center}' +
            '#jfSheet h2{margin:0;font:700 20px/1.2 -apple-system,system-ui,sans-serif}#jfSheet p{margin:0;color:rgba(235,240,250,.8);max-width:300px}' +
            '#jfSheet video{flex:0 1 auto;min-height:0;max-height:56vh;max-width:100%;border-radius:20px;background:#000;box-shadow:0 20px 50px -20px #000}' +
            '#jfSheet .jf-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}' +
            '#jfSheet button,#jfSheet a.jf-b{min-height:48px;padding:0 22px;border-radius:999px;border:1px solid rgba(214,232,255,.4);background:rgba(190,214,255,.16);color:#fff;font:600 16px/48px -apple-system,system-ui,sans-serif;text-decoration:none;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
            '#jfSheet .jf-row .jf-pri{background:linear-gradient(180deg,#fff,#d3eaff)!important;color:#06243a!important;border-color:transparent!important}' +
            '#jfSheet .jf-x{position:absolute;left:14px;top:calc(env(safe-area-inset-top,0px) + 10px);width:46px;height:46px;min-height:46px;padding:0;font:400 30px/42px -apple-system,system-ui,sans-serif}' +
            '#jfSheet .jf-msg{min-height:20px;font-weight:600}' +
            '@media (prefers-reduced-motion:reduce){#jfPill i{animation:none}}';
        D.head.appendChild(s);
    }
    function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    /* The two bubbles, drawn where they are on the screen and of the same stuff as on the screen (jelly-talk.js css()): hers a wet
       jelly membrane with light inside and two small bubbles leading to her (above her, or under her when she swims at the top),
       yours a pearl capsule at the top where you typed it. A canvas cannot blur the water behind it, so hers is a little denser. */
    /* her own words only: the small "tap to talk" hint under them is for the person holding the phone, not for the film */
    function words(el) { let t = ''; for (const n of el.childNodes) if (n.nodeType === 3) t += n.nodeValue; return t.trim(); }
    function light(g, cx, cy, r, c0, c1) { const q = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r)); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(cx - r, cy - r, r * 2, r * 2); }
    /* one small bubble of the trail */
    function dot(g, cx, cy, r, k) {
        g.save(); g.shadowColor = 'rgba(110,220,255,.7)'; g.shadowBlur = 8 * k; g.fillStyle = 'rgba(40,92,150,.62)'; g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fill();
        g.shadowColor = 'transparent'; g.clip(); light(g, cx - r * 0.35, cy - r * 0.4, r * 0.9, 'rgba(255,255,255,.8)', 'rgba(255,255,255,0)'); g.restore();
        g.save(); g.lineWidth = Math.max(1, k); g.strokeStyle = 'rgba(214,244,255,.75)'; g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.stroke(); g.restore();
    }
    /* the membrane: x, y, w, h in film px; mine = your pearl capsule */
    function jelly(g, x, y, w, h, r, k, mine, think) {
        g.save(); g.shadowColor = mine ? 'rgba(150,228,255,.6)' : 'rgba(110,220,255,.6)'; g.shadowBlur = 20 * k;
        g.fillStyle = mine ? 'rgba(232,245,255,.93)' : think ? 'rgba(36,86,146,.62)' : 'rgba(26,74,128,.7)'; rr(g, x, y, w, h, r); g.fill();
        g.shadowColor = 'transparent'; g.clip();
        light(g, x + w * 0.86, y + h * 1.06, Math.max(w, h) * 0.6, mine ? 'rgba(255,176,232,.5)' : 'rgba(255,150,225,.38)', 'rgba(255,150,225,0)');   /* light inside: lilac from below right */
        light(g, x + w * 0.05, y + h * 1.04, Math.max(w, h) * 0.5, mine ? 'rgba(120,236,224,.45)' : 'rgba(90,235,220,.32)', 'rgba(90,235,220,0)');     /* and sea green from below left */
        light(g, x + w * 0.22, y + h * 0.14, Math.min(w, h) * 0.42, mine ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)');     /* the wet shine */
        g.lineWidth = 9 * k; g.strokeStyle = mine ? 'rgba(255,255,255,.55)' : 'rgba(150,232,255,.26)'; rr(g, x, y, w, h, r); g.stroke();              /* the rim glows inward */
        g.restore();
        g.save(); g.lineWidth = Math.max(1, 1.2 * k); g.strokeStyle = mine ? 'rgba(255,255,255,.95)' : 'rgba(214,244,255,.7)'; rr(g, x, y, w, h, r); g.stroke(); g.restore();
    }
    function bubble(g, el, k, sx, mine) {
        if (!el || el.hidden || !el.classList.contains('on')) return;
        const text = words(el); if (!text) return;
        const r = el.getBoundingClientRect(); if (r.width < 4) return;
        const fs = 16 * k, pad = (mine ? 17 : 21) * k, lh = fs * 1.3, below = !mine && el.classList.contains('jt-below'), think = !mine && el.classList.contains('jt-think');
        g.save();
        g.font = '600 ' + fs + 'px -apple-system, system-ui, sans-serif';
        const lines = wrap(text, t => g.measureText(t).width, Math.min((mine ? 296 : 266) * k, S.sz.w - 28 * k - pad * 2));
        const w = Math.max(58 * k, lines.reduce((m, ln) => Math.max(m, g.measureText(ln).width), 0) + pad * 2), h = Math.max(44 * k, lines.length * lh + 23 * k);
        /* her bubble stands above her (or hangs under her), your line hangs from the top: the box is measured here, so a bubble that is still growing on the screen is whole in the film */
        const mid = ((r.left + r.right) / 2 - sx) * k;
        let x = mine ? (r.right - sx) * k - w : mid - w / 2; const y = mine || below ? Math.max(8 * k, r.top * k) : Math.max(8 * k, r.bottom * k - h);
        x = Math.max(8 * k, Math.min(S.sz.w - w - 8 * k, x));
        if (!mine) {   /* the two small bubbles that lead to her, leaning to where she is as on the screen */
            const dx = (parseFloat(el.style.getPropertyValue('--jt-dx')) || 0) * k, cx = x + w / 2, dir = below ? -1 : 1, edge = below ? y : y + h;
            dot(g, cx + dx, edge + dir * 24 * k, 4 * k, k); dot(g, cx + dx * 0.55, edge + dir * 10 * k, 7 * k, k);
        }
        jelly(g, x, y, w, h, (mine ? 27 : think ? 50 : 42) * k, k, mine, think);
        g.fillStyle = mine ? '#06243a' : '#fff'; g.textBaseline = 'middle'; g.textAlign = mine ? 'left' : 'center';
        if (!mine) { g.shadowColor = 'rgba(0,22,56,.8)'; g.shadowBlur = 5 * k; g.shadowOffsetY = k; }
        const top = y + h / 2 - (lines.length - 1) * lh / 2;
        lines.forEach((ln, i) => g.fillText(ln, mine ? x + pad : x + w / 2, top + i * lh));
        g.restore();
    }
    function draw() {
        const pic = world().picture(), g = S.g, z = S.sz; if (!pic || !g || !pic.width) return;
        const cssW = pic.clientWidth || W.innerWidth, pk = pic.width / cssW;
        try { g.drawImage(pic, z.sx * pk, 0, z.sw * pk, pic.height, 0, 0, z.w, z.h); } catch (e) { return; }
        bubble(g, D.getElementById('jtBubble'), z.k, z.sx, false);
        bubble(g, D.getElementById('jtYou'), z.k, z.sx, true);
        const fs = 13 * z.k; g.save(); g.font = '600 ' + fs + 'px -apple-system, system-ui, sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
        g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6 * z.k; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillText(S.mark, 16 * z.k, z.h - 22 * z.k); g.restore();
        S.frames++;
    }
    function pillOff() { if (S.pill) { S.pill.remove(); S.pill = null; } clearInterval(S.tick); S.tick = 0; }
    function cleanup() {
        if (S.off) { try { S.off(); } catch (e) { } S.off = null; }
        H.classList.remove('jf-on'); pillOff(); S.on = false;
        if (S.stream) { try { S.stream.getVideoTracks().forEach(t => t.stop()); } catch (e) { } S.stream = null; }
        if (S.mo) { S.mo.disconnect(); S.mo = null; }
        S.rec = null; S.cv = null; S.g = null;
    }
    function start() {
        if (S.on || S.sheet || !can()) return false;
        const w = world(), pic = w.picture(), MR = W.MediaRecorder, mime = pickMime(MR);
        css(); closeSheet();
        const z = size(pic.clientWidth || W.innerWidth, pic.clientHeight || W.innerHeight), cv = D.createElement('canvas'); cv.width = z.w; cv.height = z.h;
        const g = cv.getContext('2d', { alpha: false }); if (!g) return false;
        let stream; try { stream = cv.captureStream(FPS); } catch (e) { return false; }
        /* her voice is the sound track (never the microphone) */
        try { const v = W.LowiJellyVoice; if (v && v.prime) v.prime(); const a = v && v.tap ? v.tap() : null; if (a) a.getAudioTracks().forEach(t => stream.addTrack(t)); } catch (e) { }
        let rec; try { rec = mime ? new MR(stream, { mimeType: mime, videoBitsPerSecond: 5000000, audioBitsPerSecond: 128000 }) : new MR(stream); } catch (e) { try { rec = new MR(stream); } catch (x) { return false; } }
        Object.assign(S, { on: true, rec, parts: [], cv, g, sz: z, t0: performance.now(), frames: 0, stream, mime: rec.mimeType || mime || 'video/webm', mark: mark(myName()), last: '' });
        rec.ondataavailable = e => { if (e.data && e.data.size) S.parts.push(e.data); };
        rec.onerror = () => { cleanup(); };
        rec.onstop = () => done(rec);
        S.off = w.onDrawn(draw); H.classList.add('jf-on');
        try { rec.start(1000); } catch (e) { cleanup(); return false; }
        const p = D.createElement('button'); p.type = 'button'; p.id = 'jfPill'; p.setAttribute('aria-label', tx('stop')); p.innerHTML = '<i></i><span>0:00</span>';
        for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) p.addEventListener(t, e => e.stopPropagation());
        p.addEventListener('click', e => { e.stopPropagation(); stop(); }); D.body.appendChild(p); S.pill = p;
        S.tick = setInterval(() => { const s = (performance.now() - S.t0) / 1000; if (S.pill) S.pill.lastChild.textContent = clock(s); if (s >= MAX_S) stop(); }, 250);
        /* she leaves the water (the ride, another page, the app in the background): the film ends there */
        S.mo = new MutationObserver(() => { if (H.classList.contains('lr-on') || H.classList.contains('lr-wait')) stop(); }); S.mo.observe(H, { attributes: true, attributeFilter: ['class'] });
        return true;
    }
    function stop() {
        if (!S.on || !S.rec) return false; const rec = S.rec;
        S.len = (performance.now() - S.t0) / 1000;
        try { if (rec.state !== 'inactive') rec.stop(); else done(rec); } catch (e) { cleanup(); }
        return true;
    }
    function done(rec) {
        if (S.rec !== rec) return; const parts = S.parts, mime = S.mime, len = S.len || (performance.now() - S.t0) / 1000;
        cleanup(); S.parts = [];
        const blob = new Blob(parts, { type: mime.split(';')[0] }); S.made++;
        openSheet(blob.size > 0 && len >= MIN_S ? blob : null, mime, blob.size > 0 ? 'short' : 'fail');
    }
    function closeSheet() {
        if (S.sheet) { S.sheet.remove(); S.sheet = null; }
        if (S.url) { try { URL.revokeObjectURL(S.url); } catch (e) { } S.url = ''; } S.blob = null;
    }
    function openSheet(blob, mime, why) {
        css(); closeSheet();
        const el = D.createElement('div'); el.id = 'jfSheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', tx('title'));
        for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) el.addEventListener(t, e => e.stopPropagation());
        /* 9 Dec 2026 (LS-NO-POPUPS-2): "Your clip" is a page (the dark page shell, Back top left). Its keys stay inside it, so its own
           Escape is the phone's Back too (back-swipe.js sends Escape to it): before, the document never heard it and Back left the app. */
        el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closeSheet(); } });
        const b = (cls, text) => { const x = D.createElement('button'); x.type = 'button'; x.className = cls; x.textContent = text; return x; };
        const x = b('jf-x', '\u2039'); x.setAttribute('aria-label', tx('x')); x.addEventListener('click', closeSheet); el.appendChild(x);
        const h = D.createElement('h2'); h.textContent = tx('title'); el.appendChild(h);
        const msg = D.createElement('div'); msg.className = 'jf-msg'; msg.setAttribute('role', 'status');
        const row = D.createElement('div'); row.className = 'jf-row';
        if (blob) {
            S.blob = blob; S.url = URL.createObjectURL(blob);
            const name = fileName(myName(), mime), v = D.createElement('video');
            v.src = S.url; v.controls = true; v.loop = true; v.muted = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', ''); el.appendChild(v);
            const p = D.createElement('p'); p.textContent = tx('sub'); el.appendChild(p);
            let file = null; try { file = new File([blob], name, { type: blob.type }); } catch (e) { }
            let shareable = false; try { shareable = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { }
            if (shareable) {
                const sh = b('jf-pri', tx('share'));
                sh.addEventListener('click', async () => { try { await navigator.share({ files: [file], title: mark(myName()) }); } catch (e) { if (!e || e.name !== 'AbortError') msg.textContent = tx('fail'); } });
                row.appendChild(sh);
            }
            const a = D.createElement('a'); a.className = 'jf-b' + (shareable ? '' : ' jf-pri'); a.href = S.url; a.download = name; a.textContent = tx('save'); a.addEventListener('click', () => { msg.textContent = tx('saved'); }); row.appendChild(a);
        } else msg.textContent = tx(why);
        const ag = b('', tx('again')); ag.addEventListener('click', () => { closeSheet(); start(); }); row.appendChild(ag);
        el.appendChild(row); el.appendChild(msg);
        D.body.appendChild(el); S.sheet = el; S.last = blob ? 'clip' : why;
        try { (row.querySelector('.jf-pri') || ag).focus({ preventScroll: true }); } catch (e) { }
    }
    D.addEventListener('visibilitychange', () => { if (D.hidden && S.on) stop(); });
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && S.sheet) closeSheet(); });
    W.LowiJellyFilm = Object.assign({ can, start, stop, close: closeSheet, label: () => tx('film'),
        state: () => ({ on: S.on, sheet: !!S.sheet, last: S.last, made: S.made, frames: S.frames | 0, size: S.blob ? S.blob.size : 0, mime: S.mime, w: S.sz ? S.sz.w : 0, h: S.sz ? S.sz.h : 0 }) }, core);
})();
