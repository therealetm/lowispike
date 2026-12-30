/* LOWiSPIKE redesign B: the camera sheet with its own result card (11 Dec 2026, Mockup 2, section 3).
   The camera button in the Home bar (#rdDock [data-rd="cam"]) opens a sheet over the lower 60% with Misty's world above it:
   grab handle, x top left, a live camera preview with teal scan corners, swipeable UPLOAD · PHOTO · BARCODE (PHOTO first), a round
   white shutter. No tab bar while it is open. PHOTO and UPLOAD run the EXISTING food photo check (LowiFoodAI.analyse, the same
   allowance and consent) and the EXISTING verdict (LowiMealResult.verdict + headline: spike estimate and the LOWiSPIKE policy, the
   stricter wins). The sheet then shrinks to about 35% and shows a small result card: verdict pill, dish name, one line, "Log it"
   (LowiVitalsBridge.logMeal, the same log, photo journal and XP as the photo sheet) and "Share" (LowiMealSnap.share, the existing
   share-a-meal-to-Community sheet). Misty celebrates through lowi:scan-verdict. Nothing goes into the chat. No medical wording of
   its own: every verdict line comes from the existing engines.
   BARCODE hands over to the existing live barcode scanner (openScanner('live')), which has its own product card.
   13 Dec 2026 (Emmanuel: "when you click on upload, nothing happens. You're still seeing the same thing ... When you click on barcode,
   it looks like the same camera. There's no barcode animation"): a tap on UPLOAD opens the photo picker at once (inside the tap, so
   iPhones open it) and the view turns into the gallery look (no live camera behind it); a picked photo shows at once, large, with a
   spinner while it is read and checked, then the result card. A cancelled picker leaves the sheet as it was. BARCODE shows a barcode
   scanner: a wide rounded window, darkened around it, corner brackets, a moving scan line (still under Reduce Motion) and "Hold the
   barcode inside the frame"; a moment later the live reader (the same look, full screen) takes over and reads it.
   Scan always stays reachable: without a camera, the food check or this file, the old scanner opens as before.
   FLAG lowi.redesign.camsheet (on); ?rdcam=0 turns it off on one phone, ?rdcam=1 back on. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (!W || !D || W.LowiCamSheet) return;
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    const FK = 'lowi.redesign.camsheet';
    try { const q = new URLSearchParams(location.search).get('rdcam'); if (q === '0' || q === '1') ls.set(FK, q); } catch (e) { }
    const ON = ls.get(FK) !== '0';
    const li = () => { const l = (H.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const lc = () => ['en', 'de', 'es'][li()];
    const L = (en, de, es) => [en, de, es][li()];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const X = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    const MODES = ['lib', 'photo', 'live'];
    let el = null, mode = 1, stream = null, busy = false, cur = null, seq = 0, bcT = 0;

    function oldScanner(m) {
        try { if (typeof W.openScanner === 'function') { W.openScanner(m); return true; } } catch (e) { console.error(e); }
        /* 13 Dec 2026: openScanner is not a window function in the app (it lives inside index.html's scanner block), so BARCODE used to
           land on the six-tile chooser; LowiDex.scan is that same openScanner and takes the mode ('live' = the barcode reader) */
        try { if (W.LowiDex && W.LowiDex.scan) { W.LowiDex.scan(m || 'cam'); return true; } } catch (e) { console.error(e); }
        return false;
    }
    function build() {
        if (el) return el;
        el = D.createElement('div'); el.id = 'cshWrap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
        el.setAttribute('data-rda', 'skip'); /* it has its own close (and the round stand-in button presses it): no extra Back from rdA */
        el.innerHTML = '<div class="csh-sheet"><div class="csh-grip" aria-hidden="true"></div><button type="button" class="csh-x" data-csh="x">' + X + '</button>' +
            '<div class="csh-cam"><div class="csh-view"><video playsinline webkit-playsinline muted autoplay disablepictureinpicture></video><div class="csh-frame" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="csh-laser"></b></div>' +
            '<div class="csh-up" aria-hidden="true"><svg viewBox="0 0 24 24" width="44" height="44"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg></div><p class="csh-hint"></p></div><div class="csh-share"></div>' +
            '<div class="csh-modes" role="tablist"><button type="button" role="tab" data-csh="m" data-i="0"></button><button type="button" role="tab" data-csh="m" data-i="1"></button><button type="button" role="tab" data-csh="m" data-i="2"></button></div>' +
            '<button type="button" class="csh-shut" data-csh="go"><i></i></button>' +
            '<input type="file" accept="image/*" class="csh-file" tabindex="-1" aria-hidden="true"></div>' +
            '<div class="csh-res" aria-live="polite"></div></div>';
        D.body.appendChild(el);
        el.addEventListener('click', e => {
            const b = e.target.closest('[data-csh]'); if (!b) { if (e.target === el) show(false); return; }
            const k = b.dataset.csh;
            if (k === 'x') show(false);
            else if (k === 'm') { setMode(+b.dataset.i); if (mode === 0) pick(); }   /* UPLOAD: the picker opens inside the tap */
            else if (k === 'go') shoot();
            else if (k === 'again') back();
            else if (k === 'edit') editName();
            else if (k === 'fix') { const i = el.querySelector('.csh-in'); fixName(i ? i.value : ''); }
            else if (k === 'nofix') noEdit();
            else if (k === 'redo') redo();
            else if (k === 'log') logIt(b);
            else if (k === 'share') shareIt();
            else if (k === 'old') { show(false); oldScanner(); }
        });
        el.querySelector('.csh-file').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (f) fromFile(f); });
        /* the name field: Enter updates, Escape only leaves the field (not the sheet), the typed words survive a repaint */
        el.addEventListener('input', e => { if (cur && e.target && e.target.classList && e.target.classList.contains('csh-in')) cur.draft = e.target.value; });
        el.addEventListener('keydown', e => {
            if (!e.target || !e.target.classList || !e.target.classList.contains('csh-in')) return;
            if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); fixName(e.target.value); }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); noEdit(); }
        });
        let sx = 0, sy = 0;
        el.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
        el.addEventListener('touchend', e => {
            const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            if (cur && cur.edit) return;   /* typing the name: a swipe never closes the sheet */
            if (el.classList.contains('csh-done') || busy) { if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) show(false); return; }
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) setMode(mode + (dx < 0 ? 1 : -1));
            else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) show(false);
        }, { passive: true });
        return el;
    }
    function setMode(i) {
        mode = Math.max(0, Math.min(2, i)); if (!el) return;
        const n = [L('UPLOAD', 'HOCHLADEN', 'SUBIR'), L('PHOTO', 'FOTO', 'FOTO'), L('BARCODE', 'BARCODE', 'CÓDIGO')];
        el.querySelectorAll('[data-csh="m"]').forEach((b, j) => { b.textContent = n[j]; b.setAttribute('aria-selected', String(j === mode)); });
        el.querySelector('.csh-modes').style.setProperty('--cs-m', mode);
        el.querySelector('.csh-view').dataset.m = MODES[mode];
        el.querySelector('[data-csh="go"]').setAttribute('aria-label', n[mode]);
        hint(stream || mode !== 1 ? [L('Pick a food photo from your gallery', 'Wähl ein Essensfoto aus deiner Galerie', 'Elige una foto de comida de tu galería'), L('Point at your food', 'Richte die Kamera auf dein Essen', 'Apunta a tu comida'), L('Hold the barcode inside the frame', 'Halte den Barcode in den Rahmen', 'Mantén el código dentro del marco')][mode] : '');
        /* BARCODE: the barcode look for a moment, then the live reader (same frame and scan line, full screen) reads it */
        clearTimeout(bcT);
        if (MODES[mode] === 'live' && el.classList.contains('on') && !busy && !el.classList.contains('csh-done')) bcT = setTimeout(() => { if (el && el.classList.contains('on') && MODES[mode] === 'live' && !busy) { toLive(); } }, +W.LOWI_CSH_BC_MS || 1400);   /* the knob is for the simulator check only */
    }
    /* 28 Dec 2026: Home's camera says "Scan product", so a tap opens the barcode reader at once (it also has Type number and the phone's
       camera). A meal is the Community's camera, "Log a meal"; this sheet still opens for a meal photo from My stats and the feed. */
    function scan() {
        if (!(W.LowiDex && W.LowiDex.scan) && typeof W.openScanner !== 'function') return false;
        try { const P = D.getElementById('rdPanel'); if (P && P.classList.contains('on')) { const c = P.querySelector('[data-rp="x"],.rd-px'); if (c) c.click(); } } catch (e) { }
        return oldScanner('live');
    }
    /* the sheet opens on PHOTO again next time (the live reader has its own X back to Home) */
    function toLive() { show(false); mode = 1; oldScanner('live'); }
    function pick() { if (busy || !el) return; const f = el.querySelector('.csh-file'); try { f.value = ''; } catch (e) { } f.click(); }
    function hint(t) { if (el) el.querySelector('.csh-hint').textContent = t || ''; }
    async function camOn() {
        if (stream || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (!stream) hint(L('No camera here. Use UPLOAD.', 'Keine Kamera. Nutz HOCHLADEN.', 'Sin cámara. Usa SUBIR.')); return; }
        const my = ++seq;
        try {
            const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
            if (my !== seq || !el || !el.classList.contains('on')) { s.getTracks().forEach(t => t.stop()); return; }
            stream = s; const v = el.querySelector('video'); v.srcObject = s; try { await v.play(); } catch (e) { }
            el.classList.add('csh-live'); setMode(mode);
        } catch (e) { hint(L('Camera blocked. Allow it in Settings, or use UPLOAD.', 'Kamera blockiert. Erlaube sie in den Einstellungen oder nutz HOCHLADEN.', 'Cámara bloqueada. Permítela o usa SUBIR.')); }
    }
    function camOff() { clearTimeout(bcT); seq++; if (stream) { stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { } }); stream = null; } if (el) { el.classList.remove('csh-live'); try { el.querySelector('video').srcObject = null; } catch (e) { } } }
    function show(v) {
        build();
        el.querySelector('[data-csh="x"]').setAttribute('aria-label', L('Close', 'Schließen', 'Cerrar'));
        el.setAttribute('aria-label', L('Camera', 'Kamera', 'Cámara'));
        if (v) {
            try { const P = D.getElementById('rdPanel'); if (P && P.classList.contains('on')) { const c = P.querySelector('[data-rp="x"],.rd-px'); if (c) c.click(); } } catch (e) { }
            el.style.display = ''; share(); back(); el.classList.add('on'); H.classList.add('rd-camon', 'csh-on'); camOn();
        } else { el.classList.remove('on', 'csh-done', 'csh-busy'); H.classList.remove('rd-camon', 'csh-on'); camOff(); cur = null; busy = false; kb(); }
    }
    /* 30 Dec 2026: how many photo checks are left today (ai-share.js), under the picture */
    function share() { const A = W.LowiAiShare, b = el && el.querySelector('.csh-share'); if (!A || !b) return; A.load(); const h = A.bar('photo'); if (!h) b.innerHTML = ''; else if (!b.firstChild) b.innerHTML = h; }
    W.addEventListener('lowi:ai-share', () => { if (el && el.classList.contains('on')) share(); });
    function back() { cur = null; busy = false; if (!el) return; el.classList.remove('csh-done', 'csh-busy'); el.querySelector('.csh-res').innerHTML = ''; setMode(mode); if (el.classList.contains('on')) camOn(); }
    /* still inside the tap, so iOS opens the photo picker */
    function shoot() {
        if (busy) return;
        const m = MODES[mode];
        if (m === 'live') { toLive(); return; }
        if (m === 'lib' || !stream) { pick(); return; }
        const v = el.querySelector('video');
        if (!v || v.readyState < 2 || !v.videoWidth) { hint(L('Camera is starting…', 'Kamera startet…', 'La cámara se inicia…')); return; }
        const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)), cv = D.createElement('canvas');
        cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
        try { cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); } catch (e) { return; }
        const url = cv.toDataURL('image/jpeg', .85); cv.width = cv.height = 0;
        el.classList.add('csh-flash'); setTimeout(() => el && el.classList.remove('csh-flash'), 220);
        run(url, null);
    }
    /* the picked photo shows at once (an object URL, no waiting for the file to be read), with the spinner */
    function fromFile(f) {
        let pv = ''; try { pv = URL.createObjectURL(f); } catch (e) { }
        busy = true; camOff(); waitCard(pv, L('Opening your photo…', 'Ich öffne dein Foto…', 'Abriendo tu foto…'));
        const r = new FileReader();
        /* 29 Dec 2026 (Emmanuel: "some people have been cheating and they've been using AI pictures"): an AI picture is no meal, so it
           is not checked, not logged and not shared as one (ai-photo-core.js reads what the file says about itself) */
        const A = W.LowiAiPhoto, mark = A ? A.read(f) : Promise.resolve('');
        r.onload = async () => { const m = await mark; busy = false; if (!el || !el.classList.contains('on')) return; if (m === 'ai') { aiCard(pv); return; } run(String(r.result || ''), f); if (pv) setTimeout(() => { try { URL.revokeObjectURL(pv); } catch (e) { } }, 3000); };
        r.onerror = () => { fail('fail'); };
        r.readAsDataURL(f);
    }
    function aiCard(pv) {
        const A = W.LowiAiPhoto, l = lc();
        card('<div class="csh-card">' + (pv ? '<img class="csh-thumb" alt="" src="' + esc(pv) + '">' : '') + '<p class="csh-msg" role="status"><span><b>' + esc(A.word('line', l)) + '</b><br>' + esc(A.word('shoot', l)) + '</span></p><div class="csh-acts"><button type="button" class="csh-b pri" data-csh="again">' + esc(L('Take a photo', 'Foto machen', 'Hacer una foto')) + '</button></div></div>');
    }
    function waitCard(url, msg) {
        card('<div class="csh-card csh-wait"><span class="csh-big">' + (url ? '<img alt="" src="' + esc(url) + '">' : '') + '<i class="lw-spin" aria-hidden="true"></i></span><p class="csh-msg" role="status">' + esc(msg) + '</p></div>', 'busy');
    }
    /* 12 Dec 2026 (Community Phase 5 walk: "Misty is looking…" for a companion with another name): the photo check's own lines go
       through the name helper (companion-birth.js withName, BH-045), never the default name */
    function aiT(k) { try { const S = W.LowiFoodAI && W.LowiFoodAI.strings; const s = S && (S[lc()] || S.en); const B = W.LowiBirthCompanion; return s && s[k] ? (B && B.withName ? B.withName(s[k]) : s[k]) : ''; } catch (e) { return ''; } }
    function card(html, cls) { el.querySelector('.csh-res').innerHTML = html; el.classList.add('csh-done'); el.classList.toggle('csh-busy', cls === 'busy'); }
    function fail(code) {
        busy = false;
        const msg = aiT(code === 'slow' || code === 'net' || code === 'busy' ? code : code) || aiT('fail') || L('I couldn’t check this photo. Try again.', 'Ich konnte das Foto nicht prüfen. Versuch es nochmal.', 'No pude revisar la foto. Inténtalo de nuevo.');
        card('<div class="csh-card"><p class="csh-msg">' + esc(msg) + '</p><div class="csh-acts"><button type="button" class="csh-b pri" data-csh="again">' + esc(L('Try again', 'Nochmal', 'Otra vez')) + '</button><button type="button" class="csh-b" data-csh="old">' + esc(L('All scan options', 'Alle Scan-Optionen', 'Todas las opciones')) + '</button></div></div>');
    }
    async function run(url, file) {
        const A = W.LowiFoodAI;
        if (!A || !A.analyse || !/^data:image\//.test(url)) { show(false); oldScanner('photo'); return; }
        busy = true; camOff();
        waitCard(url, aiT('look') || L('Looking at your food…', 'Ich schaue mir dein Essen an…', 'Mirando tu comida…'));
        try { W.dispatchEvent(new CustomEvent('lowi:cam-sheet', { detail: { state: 'busy' } })); } catch (e) { }
        const l = lc();
        let res = null, u = url;
        try {
            const MS = W.LowiMealSnap, q = MS && MS.left ? MS.left() : null;
            if (q && q.left === 0) { fail('limit'); return; }
            u = A.prep ? await A.prep(url, file) : url;
            try { res = await A.analyse(u, { lang: l, askConsent: true, reuse: true }); }
            catch (e) { if (e && ['busy', 'net', 'slow'].includes(e.code)) { await new Promise(ok => setTimeout(ok, 800)); res = await A.analyse(u, { lang: l, askConsent: true, reuse: true }); } else throw e; }
        } catch (e) { if (el && el.classList.contains('on')) fail(e && e.code); return; }
        if (!el || !el.classList.contains('on')) return;
        busy = false;
        if (!res || !res.isFood || !res.dishes || !res.dishes.length) {
            card('<div class="csh-card"><p class="csh-msg">' + esc(aiT('none') || L('I don’t see food in this photo.', 'Ich sehe kein Essen auf dem Foto.', 'No veo comida en esta foto.')) + '</p><div class="csh-acts"><button type="button" class="csh-b pri" data-csh="again">' + esc(L('Retake', 'Neues Foto', 'Repetir')) + '</button></div></div>');
            return;
        }
        cur = { url, file, ai: u, res, single: res.single, plate: res.dishes.slice(), fix: '', edit: false, draft: '', busy: '', msg: '', bad: false };
        apply(cur, res, (A.title ? A.title(res.dishes, l) : '') || String(res.dishes[0].name || ''), l);
        paint(); verdictOut();
    }
    /* the card's verdict from its foods: spike estimate and the LOWiSPIKE policy, the stricter wins (meal-result.js). A photo read's
       own verdict block can only make it stricter; a corrected meal has none, so the app's own rules alone decide. */
    function score(c, l) {
        const MR = W.LowiMealResult, dishes = c.dishes;
        let v = null, h = null;
        try { v = MR && MR.verdict ? MR.verdict(dishes, [], c.res.verdictBlock, l) : null; h = v && MR.headline ? MR.headline(v, l) : null; } catch (e) { console.warn(e); }
        const cls = h && h.cls || 'mid';
        Object.assign(c, { v, h, cls, lvl: cls === 'low' ? 'low' : cls === 'high' ? 'high' : 'medium', line: h && h.why ? h.why : (aiT(c.res.confidence === 'low' ? 'low' : 'est') || '') });
    }
    /* a read (the photo's, or the corrected words') becomes the card: same card, same photo, same meal id (one log, one XP) */
    function apply(c, res, name, l) {
        c.res = res; c.dishes = res.dishes.slice(); c.name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 100);
        score(c, l);
        try { const MS = W.LowiMealSnap; if (MS && MS.remember) MS.remember(c.url, { dishes: c.dishes, name: c.name }); } catch (e) { }   /* Share uses this read */
    }
    function verdictOut() { const c = cur; if (!c) return; const rv = c.cls === 'low' ? 'ok' : c.cls === 'high' ? 'spike' : 'better'; try { W.dispatchEvent(new CustomEvent('lowi:scan-verdict', { detail: { verdict: rv, src: 'cam-sheet' } })); } catch (e) { } }
    /* 14 Dec 2026: ↺ checks again, so a new photo got its own button (a camera) next to it; Retake was the ↺ before */
    const CAMI = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    const PEN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    /* 14 Dec 2026 (Emmanuel: "sometimes it's wrong. But now I have no option to edit it ... to the point where it will reanalyze it
       accordingly or rescore it. Because even the rescoring process never really works, not in the chat nor in the main camera"):
       the dish name on the card is a button with a pencil. Tap it and it turns into a text field in the same place ("What is it
       really?", Update / Cancel). Update scores the meal again from those words (LowiFoodAI.rescore: lowi-ai mealfix with the photo's
       foods and portions, else the food-photo name read; never a photo check): the badge, the carbs line and the name change, the
       photo and the meal id stay, so Log it logs the corrected meal once. ↻ checks again what the card shows: the corrected words, or
       the same photo read fresh (never the read remembered from before). It used to be Retake, and the same photo picked again came
       back unchanged from that memory. The chat bar's camera opens this same sheet. */
    function paint() {
        const c = cur; if (!c || !el) return;
        const busyNow = !!c.busy, dis = busyNow ? ' disabled' : '';
        const pill = busyNow ? '<span class="csh-pill csh-pill-wait" role="status"><i class="lw-spin" aria-hidden="true"></i> ' + esc(c.busy === 'redo' && !c.fix ? L('Looking again…', 'Ich schaue nochmal…', 'Miro otra vez…') : L('Checking…', 'Ich prüfe…', 'Reviso…')) + '</span>'
            : c.h ? '<span class="csh-pill v-' + esc(c.cls) + '">' + esc(c.h.ans) + '</span>' : '';
        const name = c.edit
            ? '<span class="csh-edit"><label class="csh-q" for="cshIn">' + esc(L('What is it really?', 'Was ist es wirklich?', '¿Qué es en realidad?')) + '</label><span class="csh-inrow"><input id="cshIn" class="csh-in" type="text" maxlength="100" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" spellcheck="false" value="' + esc(c.draft) + '"></span></span>'   /* the app's dictation mic sits inside its right edge (mic-dictate.js) */
            : busyNow && c.busy === 'fix' ? '<b class="csh-nm csh-nm0">' + esc(c.draft || c.name) + '</b>'
            : '<button type="button" class="csh-name" data-csh="edit" aria-label="' + esc(L('Change the name', 'Namen ändern', 'Cambiar el nombre') + ': ' + c.name) + '"' + dis + '><b class="csh-nm">' + esc(c.name) + '</b><span class="csh-pen" aria-hidden="true">' + PEN + '</span></button>';
        const line = c.edit || busyNow ? '' : '<p class="csh-line">' + esc(c.line) + '</p>';
        const note = c.msg ? '<p class="csh-note' + (c.bad ? ' bad' : '') + '" role="status">' + esc(c.msg) + '</p>' : '';
        const acts = c.edit
            ? '<button type="button" class="csh-b pri" data-csh="fix">' + esc(L('Update', 'Übernehmen', 'Actualizar')) + '</button><button type="button" class="csh-b" data-csh="nofix">' + esc(L('Cancel', 'Abbrechen', 'Cancelar')) + '</button>'
            : '<button type="button" class="csh-b pri" data-csh="log"' + dis + '>' + esc(L('Log it', 'Eintragen', 'Anotar')) + '</button><button type="button" class="csh-b" data-csh="share"' + dis + '>' + esc(L('Share', 'Teilen', 'Compartir')) + '</button><button type="button" class="csh-b csh-again" data-csh="redo" aria-label="' + esc(L('Check again', 'Nochmal prüfen', 'Revisar otra vez')) + '"' + dis + '>↺</button><button type="button" class="csh-b csh-again" data-csh="again" aria-label="' + esc(L('Retake', 'Neues Foto', 'Repetir')) + '"' + dis + '>' + CAMI + '</button>';
        card('<div class="csh-card csh-result' + (c.edit ? ' csh-editing' : '') + '"><img class="csh-thumb" alt="" src="' + esc(c.url) + '"><div class="csh-info">' + pill + name + line + note + '</div><div class="csh-acts">' + acts + '</div></div>');
        /* first open: the whole name selected, so typing or the mic replaces it; after a failed try the caret waits at the end */
        if (c.edit) { const i = el.querySelector('.csh-in'); if (i) { try { i.focus(); const n = i.value.length; i.setSelectionRange(c.pick ? 0 : n, n); } catch (e) { } } c.pick = false; }
        kb();
    }
    function editName() { const c = cur; if (!c || c.busy) return; c.edit = true; c.pick = true; c.draft = c.fix || c.name; c.msg = ''; c.bad = false; paint(); }   /* focus inside the tap: the iPhone keyboard opens */
    function noEdit() { const c = cur; if (!c) return; c.edit = false; c.msg = ''; c.bad = false; paint(); }
    function whyNot(code, photo) {
        if (code === 'limit') return photo ? (aiT('limit') || L('No photo checks left today.', 'Heute keine Foto-Checks mehr.', 'Hoy no quedan revisiones.')) : L('That was a lot of checks today. Try again tomorrow.', 'Heute waren es viele Prüfungen. Morgen wieder.', 'Muchas revisiones hoy. Vuelve mañana.');
        if (code === 'sign_in') return L('Sign in to check it again.', 'Melde dich an, um es nochmal zu prüfen.', 'Inicia sesión para revisarlo otra vez.');
        if (code === 'consent') return aiT('consent') || L('The AI check is off.', 'Die KI-Prüfung ist aus.', 'La revisión con IA está apagada.');
        if (code === 'net' || code === 'slow') return L('No connection right now. Try again in a moment.', 'Gerade keine Verbindung. Versuch es gleich nochmal.', 'Sin conexión ahora. Inténtalo en un momento.');
        return L('That didn’t work. Try again.', 'Hat nicht geklappt. Versuch es nochmal.', 'No funcionó. Inténtalo de nuevo.');
    }
    const isOn = () => !!(el && el.classList.contains('on'));
    async function fixName(text) {
        const c = cur; if (!c || c.busy) return;
        text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 100);
        if (text.length < 2) { const i = el && el.querySelector('.csh-in'); if (i) try { i.focus(); } catch (e) { } return; }
        if (c.edit && text === c.name && !c.fix) { noEdit(); return; }   /* nothing changed */
        const A = W.LowiFoodAI;
        if (!A || !A.rescore) { c.msg = whyNot('failed'); c.bad = true; paint(); return; }
        c.edit = false; c.draft = text; c.busy = 'fix'; c.msg = ''; paint();
        const l = lc(); let res = null, err = null;
        try { res = await A.rescore(text, c.plate, { lang: l }); } catch (e) { err = e; }
        if (cur !== c || !isOn()) return;
        c.busy = '';
        if (err || !res || !res.isFood || !res.dishes || !res.dishes.length) {
            c.edit = true; c.bad = true;
            c.msg = !err && res && !res.isFood ? L('That doesn’t sound like food. Try other words.', 'Das klingt nicht nach Essen. Versuch andere Worte.', 'Eso no suena a comida. Prueba otras palabras.') : whyNot(err && err.code);
            paint(); return;
        }
        c.fix = text; apply(c, res, text, l);
        c.msg = L('Updated from your words.', 'Nach deinen Worten neu berechnet.', 'Actualizado con tus palabras.'); c.bad = false;
        paint(); verdictOut();
    }
    async function redo() {
        const c = cur; if (!c || c.busy || c.edit) return;
        if (c.fix) return fixName(c.fix);   /* the corrected words, scored again (no photo check) */
        const A = W.LowiFoodAI; if (!A || !A.analyse) return;
        const MS = W.LowiMealSnap, q = MS && MS.left ? MS.left() : null;
        if (q && q.left === 0) { c.msg = whyNot('limit', true); c.bad = true; paint(); return; }
        c.busy = 'redo'; c.msg = ''; paint();
        const l = lc(), go = () => A.analyse(c.ai || c.url, { lang: l, askConsent: true });   /* no reuse: a fresh read, not the remembered one */
        let res = null, err = null;
        try { try { res = await go(); } catch (e) { if (e && ['busy', 'net', 'slow'].includes(e.code)) { await new Promise(ok => setTimeout(ok, 800)); res = await go(); } else throw e; } }
        catch (e) { err = e; }
        if (cur !== c || !isOn()) return;
        c.busy = '';
        if (err || !res) { c.msg = whyNot(err && err.code, true); c.bad = true; paint(); return; }
        if (!res.isFood || !res.dishes || !res.dishes.length) { c.msg = aiT('none') || L('I don’t see food in this photo.', 'Ich sehe kein Essen auf dem Foto.', 'No veo comida en esta foto.'); c.bad = true; paint(); return; }   /* the card stays */
        c.single = res.single; c.plate = res.dishes.slice(); apply(c, res, (A.title ? A.title(res.dishes, l) : '') || String(res.dishes[0].name || ''), l);
        c.msg = L('Checked again.', 'Nochmal geprüft.', 'Revisado otra vez.'); c.bad = false;
        paint(); verdictOut();
    }
    /* the card rides on the iPhone keyboard while the name is being typed (iOS keeps fixed things under it) */
    function kb() {
        if (!el) return;
        const vv = W.visualViewport; let k = 0;
        if (vv && cur && cur.edit && isOn()) k = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
        el.style.setProperty('--csh-kb', k + 'px');
    }
    function mealOf() { const MS = W.LowiMealSnap; return MS && MS.meal ? MS.meal({ dishes: cur.dishes, name: cur.name }) : null; }
    async function logIt(b) {
        const V = W.LowiVitalsBridge; if (!cur || !V || !V.logMeal || b.disabled) return;
        b.disabled = true;
        const J = W.LowiMealJournal, tot = cur.v && cur.v.total || (W.LowiFoodAI.totals ? W.LowiFoodAI.totals(cur.dishes) : {});
        const macros = {}; ['kcal', 'protein', 'carbs', 'sugar', 'fiber', 'fat'].forEach(k => { macros[k] = tot && tot[k] != null && isFinite(+tot[k]) ? Math.round(+tot[k]) : null; });
        if (!cur.id) cur.id = 'cam:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); /* one id per scan: a second tap is refused as a dup, the next scan logs */
        const seed = { id: cur.id, t: cur.name, macros, photo: '', via: 'photo' };
        if (typeof cur.single === 'boolean') seed.single = cur.single;   /* 30 Dec 2026: one plain food is no meal (index.html mealOne) */
        if (/^(low|medium|high)$/.test(cur.lvl)) seed.lvl = cur.lvl;
        let pic = null;
        if (J) {
            try { const m = mealOf(); const ai = m && J.estimate ? J.estimate(Object.assign(m, { note: cur.res.note || '', low: cur.res.confidence === 'low' }), { lvl: seed.lvl, note: cur.res.note || '', low: cur.res.confidence === 'low' }) : null; if (ai) seed.ai = ai; } catch (e) { }
            try { pic = J.prepare ? await Promise.race([J.prepare(cur.file || cur.url), new Promise(r => setTimeout(() => r(null), 4000))]) : null; } catch (e) { pic = null; }
            if (pic && pic.thumb) seed.photo = pic.thumb;
        }
        let r = null; try { r = V.logMeal(seed); } catch (e) { console.error(e); }
        if (!r) { b.disabled = false; toast(L('Couldn’t save. Try again.', 'Speichern ging nicht. Versuch es nochmal.', 'No se pudo guardar.')); return; }
        if (r.dup) { toast(r.reason || L('Already logged.', 'Schon eingetragen.', 'Ya anotado.')); show(false); return; }
        try { if (pic && r.log && J && J.keep) J.keep(r.log.id, pic); } catch (e) { }
        toast(L('Logged', 'Eingetragen', 'Anotado') + (r.xp ? ' · +' + r.xp + ' XP' : ''));
        show(false);
    }
    function shareIt() {
        const MS = W.LowiMealSnap; if (!cur || !MS || !MS.share) return;
        const url = cur.url, m = mealOf();
        /* 12 Dec 2026 (redesign Phase 5, handoff section 3 "Share posts to Community"): with the Community feed on, the photo and its
           verdict go to the feed's public pill (community-feed.js); you add words and send. Otherwise the old New post sheet. */
        const CF = W.LowiCommunityFeed;
        if (CF && CF.on && CF.shareMeal) { const c = cur;
            /* 29 Dec 2026: the foods and numbers go along, so the posted card and its XP have the same percent as everywhere else */
            let detail = null; try { const MD = W.LowiMealDetailCore; detail = MD ? MD.fromLog({ t: c.name, ai: { name: c.name, items: c.dishes, total: (c.v && c.v.total) || (W.LowiFoodAI.totals ? W.LowiFoodAI.totals(c.dishes) : null), bs: c.lvl, note: c.res.note || '', low: c.res.confidence === 'low' } }, c.lvl) : null; } catch (e) { detail = null; }
            show(false); CF.shareMeal({ url: c.url, file: c.file, name: c.name, lvl: c.lvl, detail, single: c.single }).then(ok => { if (!ok) toast(L('Sharing isn’t available right now.', 'Teilen geht gerade nicht.', 'Compartir no está disponible.')); }); return; }
        show(false);
        let ok = false; try { ok = MS.share(url, m); } catch (e) { console.error(e); }
        if (!ok) toast(L('Sharing isn’t available right now.', 'Teilen geht gerade nicht.', 'Compartir no está disponible.'));
    }
    function toast(t) { if (W.LowiNotice) W.LowiNotice.show(t); }
    function init() {
        if (!ON) return;
        H.classList.add('csh-flag');
        /* window capture runs before the old sheet's document capture listener (redesign-p2.js), so this sheet wins */
        W.addEventListener('click', e => {
            const b = e.target && e.target.closest && e.target.closest('#rdDock [data-rd="cam"]'); if (!b) return;
            if (!W.LowiFoodAI || !W.LowiFoodAI.analyse) return; // the old path stays
            e.preventDefault(); e.stopImmediatePropagation(); if (!scan()) show(true);
        }, true);
        D.addEventListener('keydown', e => { if (e.key === 'Escape' && el && el.classList.contains('on')) show(false); });
        D.addEventListener('visibilitychange', () => { if (D.hidden) camOff(); else if (el && el.classList.contains('on') && !el.classList.contains('csh-done')) camOn(); });
        if (W.visualViewport) { W.visualViewport.addEventListener('resize', kb); W.visualViewport.addEventListener('scroll', kb); }
    }
    W.LowiCamSheet = { open: () => show(true), close: () => show(false), isOpen: () => !!(el && el.classList.contains('on')), on: ON, _run: run, _cur: () => cur };
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
