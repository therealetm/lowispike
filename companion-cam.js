/* LOWiSPIKE companion-cam (9 Dec 2026, Emmanuel: "I want the Creator Studio to have the camera, because people might just want to use
   our camera ... We already have the companion, and the companion can see us since it turns on the camera. So we could have the
   companion in our camera, in our world, with us ... laying on my shoulder ... Sometimes it flies out, sometimes it flies back in
   with something ... attention seeking as I record my video ... Your digital pet ... That add companion / activate companion is in
   our main camera, but also in the Spoken camera and the content creator. Everywhere where you can record yourself.")
   Her live 3D body (cell-jelly-3d.js) on any front-camera video, sitting on your shoulder:
     LowiCompanionCam.attach(video, host, {mirror}) -> handle: on(bool), label(bool), mirror(bool), track({mirror}) (the picture with her in it,
       for a MediaRecorder, not mirrored unless asked), untrack(), detach(). The camera picture and her body are drawn by ONE WebGL renderer: in the
       app it borrows the world's (LowiWorld3D.lend, as the stream ride does; the world draws nothing meanwhile), in the Studio page it
       makes its own. Where you are comes from the bundled pose model (vendor/mediapipe-0.10.14 pose_landmarker_lite, on the CPU so it
       needs no second graphics context). What she does is companion-cam-core.js (her sign, how she is looked after, the time).
     LowiCompanionCam.open() -> the camera page: full page, round Back top left, her toggle (her face), the sign label, switch camera,
       Record (sound from the microphone), then the video to save or share, Record again. Nothing leaves the phone unless you share it.
   Reduced motion: she sits on your shoulder and breathes. The camera and the microphone stop when the page closes. */
(function () {
    'use strict';
    const W = window, D = document, C = W.LowiCompanionCamCore;
    if (!C || W.LowiCompanionCam) return;
    const SRC = (D.currentScript && D.currentScript.src) || '';
    const BASE = SRC ? SRC.replace(/[^/]*$/, '') : new URL('./', location.href).href;
    const MP = BASE + 'vendor/mediapipe-0.10.14/', THREE_URL = BASE + 'vendor/three-0.160.1.module.min.js', JELLY_URL = BASE + 'cell-jelly-3d.js';
    const ON_KEY = 'lowi.ccam.on', SIGN_KEY = 'lowi.ccam.sign', HINT_KEY = 'lowi.ccam.hint', LISTEN_KEY = 'lowi.ccam.listen';
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition || null;
    const reduce = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } return String(l).slice(0, 2).toLowerCase(); };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };

    /* ---------- who she is: sign, form, how she is looked after (all read on the phone) ---------- */
    function me() {
        let sign = '', form = 0, care = 0.6, name = '', modality = '', rhythm = '';
        try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); if (c) { sign = c.sign || ''; name = c.name || ''; modality = c.modality || ''; rhythm = c.rhythm || ''; } } catch (e) { }
        let st = null; try { st = JSON.parse(get('lowispike.v2') || 'null'); } catch (e) { }
        if (!sign) { try { const c = JSON.parse(get('lowispike.companion.v1') || 'null'); sign = C.signOf(c && c.bday) || C.signOf(st && st.user && st.user.bday); name = name || (c && (c.name || c.n)) || ''; } catch (e) { } }
        try { const P = W.LowiPortrait, m = P && P.mine && P.mine(); if (m && m.level) form = P.formFor ? P.formFor(m.level) : C.formOfXp(st && st.xp); else form = C.formOfXp(st && st.xp); } catch (e) { form = C.formOfXp(st && st.xp); }
        try { care = C.careOf(st, Date.now()); } catch (e) { }
        if (!name) { try { name = (W.LowiDefaultName && W.LowiDefaultName()) || 'Misty'; } catch (e) { name = 'Misty'; } }
        return { sign: C.signKey(sign), form, care, name, modality, rhythm };
    }

    /* ---------- loading: three.js, her body, the pose model (each once) ---------- */
    let threeP = null, jellyP = null, poseP = null;
    function three() { const A = W.LowiWorld3D; if (A && A.THREE) return Promise.resolve(A.THREE); return threeP || (threeP = import(THREE_URL)); }
    function jelly() {
        if (W.LowiCellJelly && W.LowiCellJelly.make) return Promise.resolve(W.LowiCellJelly);
        return jellyP || (jellyP = new Promise((ok, no) => { const s = D.createElement('script'); s.src = JELLY_URL; s.onload = () => W.LowiCellJelly ? ok(W.LowiCellJelly) : no(new Error('jelly')); s.onerror = no; D.head.appendChild(s); }));
    }
    function pose() {
        return poseP || (poseP = (async () => {
            const mp = await import(MP + 'vision_bundle.mjs'), files = await mp.FilesetResolver.forVisionTasks(MP + 'wasm');
            return mp.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MP + 'pose_landmarker_lite.task', delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
        })().catch(e => { poseP = null; throw e; }));
    }

    /* ---------- the things she brings back: small pictures drawn once ---------- */
    const ITEM_EMO = { shell: '🐚', flower: '🌸', leaf: '🍃', star: '⭐', berry: '🫐' };
    function itemCanvas(k) {
        const c = D.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
        if (k === 'pearl' || !ITEM_EMO[k]) {
            const g = x.createRadialGradient(50, 46, 6, 64, 64, 46); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#f1ecff'); g.addColorStop(1, '#b9c4e8');
            x.fillStyle = g; x.beginPath(); x.arc(64, 64, 44, 0, Math.PI * 2); x.fill();
        } else { x.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ITEM_EMO[k], 64, 70); }
        return c;
    }

    /* ---------- attach: her, on top of one video ---------- */
    function attach(video, host, o) {
        o = o || {};
        const H = { video, host, mir: o.mirror !== false, want: false, lab: get(SIGN_KEY) === '1', dead: false };
        const layer = D.createElement('div'); layer.className = 'ccam-layer'; layer.setAttribute('aria-hidden', 'true'); layer.hidden = true;
        const chip = D.createElement('div'); chip.className = 'ccam-chip'; chip.hidden = true; layer.appendChild(chip);
        host.appendChild(layer);
        let who = me(), P = C.persona(who.sign, { care: who.care, modality: who.modality, rhythm: who.rhythm }), B = C.brain(P);
        let G = null, getting = null, raf = 0, lastT = 0, t = 0, anc = null, detT = 0, cost = 40, busy = false, vw = 0, vh = 0;
        let rec = null;   /* { cv, ctx, stream, track } while a recording takes the picture */
        const paintChip = () => { chip.textContent = P.glyph + ' ' + C.energy(P.sign, lang()); chip.hidden = !(H.lab && H.want); };
        async function acquire() {
            if (G || getting) return getting;
            getting = (async () => {
                const [J] = await Promise.all([jelly()]);
                const A = W.LowiWorld3D; let lent = null;
                try { if (A && A.lend && A.state === 'ready' && !A.lost && !(A.lent && A.lent())) lent = A.lend(layer); } catch (e) { lent = null; }
                let R, canvas, TH, size;
                if (lent) { R = lent.renderer; canvas = lent.canvas; TH = lent.THREE; size = (w, h) => lent.size(w, h, 1); }
                else {
                    TH = await three(); canvas = D.createElement('canvas'); layer.insertBefore(canvas, chip);
                    R = new TH.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
                    R.setPixelRatio(1); size = (w, h) => R.setSize(w, h, false);
                }
                if (H.dead || !H.want) { release({ R, canvas, lent: !!lent, own: !lent }); return null; }
                canvas.classList.add('ccam-gl');
                const scene = new TH.Scene(), cam = new TH.OrthographicCamera(-1, 1, 1, -1, -4000, 4000); cam.position.set(0, 0, 1000);
                const tex = new TH.VideoTexture(video); tex.colorSpace = TH.SRGBColorSpace; tex.minFilter = TH.LinearFilter; tex.magFilter = TH.LinearFilter; tex.generateMipmaps = false;
                const plane = new TH.Mesh(new TH.PlaneGeometry(1, 1), new TH.MeshBasicMaterial({ map: tex, depthTest: false, depthWrite: false, toneMapped: false }));
                plane.renderOrder = -10; plane.position.z = -1500; scene.add(plane);
                const body = J.make(TH, { form: who.form, sign: who.sign, renderOrder: 10 }); scene.add(body.group);
                const tx0 = new TH.CanvasTexture(itemCanvas('pearl')); tx0.colorSpace = TH.SRGBColorSpace;
                const itemM = new TH.SpriteMaterial({ map: tx0, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), item = new TH.Sprite(itemM); item.renderOrder = 40; item.visible = false; scene.add(item);
                G = { R, canvas, TH, size, lent: !!lent, own: !lent, scene, cam, tex, plane, body, item, itemM, itemK: '', texs: { pearl: tx0 }, eye: new TH.Vector3(0, 0, 1000), w: 0, h: 0 };
                return G;
            })().catch(e => { try { console.warn('companion-cam', e); } catch (x) { } return null; }).finally(() => { getting = null; });
            return getting;
        }
        function release(g) {
            g = g || G; if (!g) return; if (g === G) G = null;
            try { if (g.body) g.body.dispose(); } catch (e) { }
            try { if (g.tex) g.tex.dispose(); if (g.plane) { g.plane.geometry.dispose(); g.plane.material.dispose(); } Object.keys(g.texs || {}).forEach(k => g.texs[k].dispose()); if (g.itemM) g.itemM.dispose(); } catch (e) { }
            if (g.lent) { try { W.LowiWorld3D.unlend(); } catch (e) { } }
            else { try { g.R.dispose(); g.R.forceContextLoss && g.R.forceContextLoss(); } catch (e) { } try { g.canvas.remove(); } catch (e) { } }
            if (g.canvas) g.canvas.classList.remove('ccam-gl');
        }
        function fit() {
            const w0 = video.videoWidth, h0 = video.videoHeight; if (!w0 || !h0) return false;
            const k = Math.min(1, 1280 / Math.max(w0, h0)); vw = Math.round(w0 * k); vh = Math.round(h0 * k);
            if (G && (G.w !== vw || G.h !== vh)) {
                G.w = vw; G.h = vh; G.size(vw, vh);
                G.cam.left = -vw / 2; G.cam.right = vw / 2; G.cam.top = vh / 2; G.cam.bottom = -vh / 2; G.cam.updateProjectionMatrix();
                G.plane.scale.set(vw, vh, 1);
            }
            return true;
        }
        function detect(now) {
            if (busy || now - detT < Math.max(66, cost * 1.6) || video.readyState < 2) return;
            busy = true; detT = now;
            pose().then(m => {
                const t0 = performance.now(); let r = null;
                try { r = m.detectForVideo(video, t0); } catch (e) { r = null; }
                cost = cost * 0.8 + (performance.now() - t0) * 0.2;
                const lm = r && r.landmarks && r.landmarks[0];
                const a = lm ? C.anchors(lm, vw, vh) : null;
                H.found = !!a; anc = a ? C.smooth(anc && !anc.none ? anc : null, a, 0.12, 6) : (anc && !anc.none && H.lostAt && now - H.lostAt < 1500 ? anc : C.fallback(vw, vh));
                if (!a && !H.lostAt) H.lostAt = now; if (a) H.lostAt = 0;
            }).catch(() => { anc = anc || C.fallback(vw, vh); }).then(() => { busy = false; });
        }
        /* the part of the video the screen shows (object-fit: cover crops the long side) */
        function view() {
            const hw = host.clientWidth, hh = host.clientHeight; if (!hw || !hh || !vw || !vh) return null;
            const ka = hw / hh, va = vw / vh;
            let v; if (va > ka) { const w2 = vh * ka; v = { x0: (vw - w2) / 2, x1: (vw + w2) / 2, y0: 0, y1: vh }; }
            else { const h2 = vw / ka; v = { x0: 0, x1: vw, y0: (vh - h2) / 2, y1: (vh + h2) / 2 }; }
            /* the page's buttons (o.inset, screen pixels): she stays out from under them; left and right swap when mirrored */
            const I = typeof o.inset === 'function' ? o.inset() : o.inset;
            if (I) {
                const k = (v.x1 - v.x0) / hw, l = (H.mir ? I.r : I.l) || 0, r = (H.mir ? I.l : I.r) || 0;
                v = { x0: v.x0 + l * k, x1: v.x1 - r * k, y0: v.y0 + (I.t || 0) * k, y1: v.y1 - (I.b || 0) * k };
            }
            return v;
        }
        function setItem(k) {
            if (!G) return; if (G.itemK === k) return; G.itemK = k;
            if (!k) { G.item.visible = false; return; }
            if (!G.texs[k]) { const tx = new G.TH.CanvasTexture(itemCanvas(k)); tx.colorSpace = G.TH.SRGBColorSpace; G.texs[k] = tx; }
            G.itemM.map = G.texs[k]; G.itemM.needsUpdate = true; G.item.visible = true;
        }
        function draw(dt) {
            const s = B.tick(dt, { a: anc, w: vw, h: vh, reduce: reduce(), view: view() });
            const g = G, bd = g.body, grp = bd.group, sc = s.size;
            grp.visible = !s.hidden; grp.position.set(s.x - vw / 2, vh / 2 - s.y, 0); grp.scale.setScalar(sc);
            grp.rotation.set(0, s.spin ? t * 5 : 0, -s.lean);
            const pulse = reduce() ? 0.15 + 0.1 * Math.sin(t * 1.4) : 0.3 + 0.35 * Math.max(0, Math.sin(t * (2 + 3 * s.speed)));
            bd.update(dt, { t, pulse, speed: s.speed, vel: [0, 0, 0], sleep: s.sleep, eye: g.eye });
            setItem(s.hidden ? '' : s.item);
            if (g.item.visible) {   /* held on her outer side, away from your face; on the inner side when the screen's edge is there */
                const v = view() || { x0: 0, x1: vw }; let ix = s.x + s.out * sc * 0.62; if (ix - sc * 0.3 < v.x0 || ix + sc * 0.3 > v.x1) ix = s.x - s.out * sc * 0.62;
                g.item.position.set(ix - vw / 2, vh / 2 - s.y - sc * 0.3, 50); g.item.scale.setScalar(sc * 0.6);
            }
            H.last = s;
            const R = g.R; R.setRenderTarget(null); R.autoClear = true; R.setClearColor(0x000000, 1); R.render(g.scene, g.cam);
        }
        function composite() {
            if (!rec) return;
            const w = vw || video.videoWidth, h = vh || video.videoHeight; if (!w || !h) return;
            if (rec.cv.width !== w || rec.cv.height !== h) { rec.cv.width = w; rec.cv.height = h; }
            const x = rec.ctx;
            if (rec.mir) { x.save(); x.translate(w, 0); x.scale(-1, 1); }   /* a selfie recorded as the screen shows it (the Spoken camera) */
            if (G && H.want) x.drawImage(G.canvas, 0, 0, w, h); else x.drawImage(video, 0, 0, w, h);
            if (rec.mir) x.restore();
            if (H.want && H.lab) {   /* the sign label, as on the screen (top left), readable in the saved video */
                const txt = P.glyph + ' ' + C.energy(P.sign, lang()), fs = Math.round(h * 0.024);
                x.font = '700 ' + fs + 'px -apple-system,system-ui,sans-serif'; const tw = x.measureText(txt).width, px = fs * 0.8, bx = Math.round(w * 0.04), by = Math.round(h * 0.11);
                x.fillStyle = 'rgba(8,14,28,.62)'; const r = fs * 0.9, bw = tw + px * 2, bh = fs * 1.8;
                x.beginPath(); x.moveTo(bx + r, by); x.arcTo(bx + bw, by, bx + bw, by + bh, r); x.arcTo(bx + bw, by + bh, bx, by + bh, r); x.arcTo(bx, by + bh, bx, by, r); x.arcTo(bx, by, bx + bw, by, r); x.fill();
                x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, bx + px, by + bh / 2);
            }
        }
        function loop(now) {
            raf = 0; if (H.dead) return;
            if (!host.isConnected) { H.detach(); return; }
            const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 60; lastT = now; t += dt;
            if (fit()) {
                if (H.want && G) { detect(now); try { draw(dt); } catch (e) { try { console.warn('companion-cam draw', e); } catch (x) { } } }
                composite();
            }
            raf = requestAnimationFrame(loop);
        }
        function show() { layer.hidden = !H.want; layer.classList.toggle('ccam-mir', H.mir); host.classList.toggle('ccam-on', !!(H.want && G)); paintChip(); }
        H.on = function (v) {
            H.want = !!v; show();
            if (H.want) acquire().then(() => { show(); if (!H.want) release(); });
            else release();
            if (!raf && !H.dead) raf = requestAnimationFrame(loop);
            return H.want;
        };
        H.label = function (v) { H.lab = !!v; set(SIGN_KEY, H.lab ? '1' : '0'); paintChip(); return H.lab; };
        H.mirror = function (v) { H.mir = !!v; show(); };
        H.refresh = function () { who = me(); P = C.persona(who.sign, { care: who.care, modality: who.modality, rhythm: who.rhythm }); B = C.brain(P); paintChip(); };
        H.persona = () => P;
        H.state = () => ({ on: H.want, ready: !!G, lent: !!(G && G.lent), found: !!H.found, w: vw, h: vh, act: H.last && H.last.act, x: H.last && Math.round(H.last.x), y: H.last && Math.round(H.last.y), size: H.last && Math.round(H.last.size), sign: P.sign, form: who.form, rec: !!rec });
        H.force = a => B.force(a);
        /* what she heard (the page's listening): 'camera' or 'other'; she listens or teases (companion-cam-core brain.hear) */
        H.hear = kind => B.hear(kind);
        H.kind = () => C.heardKind(H.found ? anc : null, true);
        /* the picture to record: the camera with her in it, not mirrored, about 30 frames a second */
        H.track = function (to) {
            const mir = !!(to && to.mirror);
            if (rec) { rec.mir = mir; return rec.track; }
            const cv = D.createElement('canvas'), ctx = cv.getContext('2d');
            cv.width = vw || video.videoWidth || 720; cv.height = vh || video.videoHeight || 1280;
            const stream = cv.captureStream ? cv.captureStream(30) : null; if (!stream) return null;
            rec = { cv, ctx, stream, track: stream.getVideoTracks()[0], mir };
            composite(); if (!raf && !H.dead) raf = requestAnimationFrame(loop);
            return rec.track;
        };
        H.untrack = function () { if (!rec) return; try { rec.track.stop(); } catch (e) { } rec = null; };
        H.detach = function () {
            if (H.dead) return; H.dead = true; H.want = false;
            if (raf) cancelAnimationFrame(raf); raf = 0; H.untrack(); release();
            host.classList.remove('ccam-on'); layer.remove();
        };
        raf = requestAnimationFrame(loop);
        return H;
    }

    /* ---------- the camera page ---------- */
    const IC = {
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
        flip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M9.5 13.5a2.5 2.5 0 0 0 4.6 1.3M14.5 12.5a2.5 2.5 0 0 0-4.6-1.3"/><path d="M14.5 10.5v2h-2M9.5 15.5v-2h2"/></svg>',
        ear: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
        her: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c4.4 0 7.5 3.2 7.5 7.2 0 3.6-2.5 6.3-5.6 6.3h-3.8C7 17 4.5 14.3 4.5 10.7c0-4 3.1-7.2 7.5-7.2z"/><circle cx="9.6" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.4" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><path d="M10.3 13.3c1 .8 2.4.8 3.4 0M8 17l-.8 3.5M12 17v3.8M16 17l.8 3.5"/></svg>'
    };
    let PG = null;
    function open(o) {
        o = o || {};
        if (PG) return PG.el;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { try { alert(T('This phone does not let the app use the camera.', 'Dieses Handy lässt die App nicht an die Kamera.', 'Este móvil no deja usar la cámara a la app.')); } catch (e) { } return null; }
        const el = D.createElement('section'); el.id = 'ccamPage'; el.className = 'ccam-page'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', T('Camera', 'Kamera', 'Cámara'));
        const who = me();
        el.innerHTML =
            '<div class="ccam-stage"><video class="ccam-vid" playsinline muted autoplay></video><p class="ccam-msg" role="status" aria-live="polite">' + esc(T('Starting the camera…', 'Kamera startet …', 'Iniciando la cámara…')) + '</p></div>' +
            '<header class="ccam-top"><button type="button" class="ccam-round ccam-back" aria-label="' + esc(T('Back', 'Zurück', 'Atrás')) + '">' + IC.back + '</button>' +
            '<div class="ccam-tools">' +
            '<button type="button" class="ccam-tool ccam-her" aria-pressed="false" aria-label="' + esc(T(who.name + ' in the picture', who.name + ' im Bild', who.name + ' en la imagen')) + '">' + IC.her + '</button>' +
            '<button type="button" class="ccam-tool ccam-sign" aria-pressed="false" aria-label="' + esc(T('Show her star sign', 'Ihr Sternzeichen zeigen', 'Mostrar su signo')) + '"><span aria-hidden="true">' + esc(C.GLYPH[who.sign]) + '</span></button>' +
            '<button type="button" class="ccam-tool ccam-flip" aria-label="' + esc(T('Switch camera', 'Kamera wechseln', 'Cambiar cámara')) + '">' + IC.flip + '</button>' +
            (SR ? '<button type="button" class="ccam-tool ccam-ear" aria-pressed="false" aria-label="' + esc(T('Listen and write down what you say', 'Zuhören und mitschreiben, was du sagst', 'Escuchar y escribir lo que dices')) + '">' + IC.ear + '</button>' : '') + '</div>' +
            '<span class="ccam-live" hidden><i aria-hidden="true"></i>' + esc(T('Listening', 'Hört zu', 'Escuchando')) + '</span></header>' +
            '<p class="ccam-said" aria-live="polite" hidden></p>' +
            '<p class="ccam-hint" hidden>' + esc(T(who.name + ' sits on your shoulder. Tap the red button to record.', who.name + ' sitzt auf deiner Schulter. Tipp auf den roten Knopf zum Aufnehmen.', who.name + ' se sienta en tu hombro. Toca el botón rojo para grabar.')) + '</p>' +
            '<footer class="ccam-bot"><span class="ccam-time" aria-live="off" hidden>0:00</span>' +
            '<button type="button" class="ccam-rec" aria-label="' + esc(T('Record', 'Aufnehmen', 'Grabar')) + '"><i aria-hidden="true"></i></button>' +
            '<small class="ccam-priv">' + esc(T('Stays on your phone until you share it.', 'Bleibt auf deinem Handy, bis du es teilst.', 'Se queda en tu móvil hasta que lo compartas.')) + '</small>' +
            '<small class="ccam-priv ccam-priv2" hidden>' + esc(T('Your phone\u2019s speech service writes down what you say.', 'Der Sprachdienst deines Handys schreibt mit, was du sagst.', 'El servicio de voz de tu móvil escribe lo que dices.')) + '</small></footer>' +
            '<div class="ccam-review" hidden><video class="ccam-out" playsinline controls loop></video>' +
            '<details class="ccam-words" hidden><summary>' + esc(T('What you said', 'Was du gesagt hast', 'Lo que dijiste')) + '</summary><ol></ol><button type="button" class="ccam-btn ghost ccam-copy">' + esc(T('Copy text', 'Text kopieren', 'Copiar texto')) + '</button></details><div class="ccam-acts">' +
            '<button type="button" class="ccam-btn ccam-save">' + esc(T('Save video', 'Video speichern', 'Guardar vídeo')) + '</button>' +
            '<button type="button" class="ccam-btn ccam-share">' + esc(T('Share', 'Teilen', 'Compartir')) + '</button>' +
            '<button type="button" class="ccam-btn ghost ccam-again">' + esc(T('Record again', 'Neu aufnehmen', 'Grabar de nuevo')) + '</button></div></div>';
        (o.host || D.body).appendChild(el);
        const $ = s => el.querySelector(s), vid = $('.ccam-vid'), stage = $('.ccam-stage');
        PG = { el, onClose: typeof o.onClose === 'function' ? o.onClose : null, face: 'user', stream: null, mic: null, H: null, rec: null, parts: [], blob: null, url: '', words: [], sr: null, clk: 0, t0: 0, from: D.activeElement };
        try { D.documentElement.classList.add('ccam-open'); } catch (e) { }
        const msg = s => { const m = $('.ccam-msg'); m.textContent = s || ''; m.hidden = !s; };
        const herBtn = $('.ccam-her'), signBtn = $('.ccam-sign');
        const paintTools = () => { const H = PG && PG.H; herBtn.setAttribute('aria-pressed', String(!!(H && H.want))); signBtn.setAttribute('aria-pressed', String(!!(H && H.lab))); signBtn.hidden = !(H && H.want); };
        async function cam() {
            stopCam();
            try {
                const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: PG.face, width: { ideal: 1080 }, height: { ideal: 1920 }, aspectRatio: { ideal: 9 / 16 } }, audio: false });
                if (!PG || PG.el !== el) { s.getTracks().forEach(k => k.stop()); return; }
                PG.stream = s; vid.srcObject = s; vid.classList.toggle('ccam-mir', PG.face === 'user');
                try { await vid.play(); } catch (e) { }
                msg(''); listen();
                if (!PG.H) { PG.H = attach(vid, stage, { mirror: PG.face === 'user', inset: { t: 64, b: 150 } }); PG.H.on(get(ON_KEY) !== '0'); }
                else PG.H.mirror(PG.face === 'user');
                paintTools();
                if (get(HINT_KEY) !== '1' && PG.H.want) { const h = $('.ccam-hint'); h.hidden = false; set(HINT_KEY, '1'); setTimeout(() => { h.hidden = true; }, 5000); }
            } catch (e) {
                msg(T('The camera is off or blocked. Allow the camera for this app in your phone’s settings, then come back.', 'Die Kamera ist aus oder gesperrt. Erlaube die Kamera für diese App in den Einstellungen deines Handys und komm zurück.', 'La cámara está apagada o bloqueada. Permite la cámara para esta app en los ajustes del móvil y vuelve.'));
            }
        }
        /* ---- listening: the phone's speech recognition, while the camera is on and the ear is pressed ---- */
        const earBtn = $('.ccam-ear'), live = $('.ccam-live'), said = $('.ccam-said');
        const listenWanted = () => !!SR && get(LISTEN_KEY) !== '0';
        let lastHear = 0, saidT = 0;
        function listen() {
            if (!PG || PG.el !== el || PG.sr || !listenWanted() || !PG.stream || el.classList.contains('ccam-reviewing')) { paintEar(); return; }
            let r; try { r = new SR(); } catch (e) { paintEar(); return; }
            r.lang = ({ de: 'de-DE', es: 'es-ES' })[lang()] || 'en-US'; r.continuous = true; r.interimResults = true;
            try { if ('processLocally' in r) r.processLocally = true; } catch (e) { }   /* on the phone itself where the browser can */
            r.onresult = e => {
                if (!PG || PG.sr !== r) return;
                let txt = '', fin = '';
                for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i], s = x[0] && x[0].transcript || ''; if (x.isFinal) fin += s; else txt += s; }
                const kind = PG.H ? PG.H.kind() : 'other', now = Date.now();
                if (PG.H && now - lastHear > 1500) { lastHear = now; PG.H.hear(kind); }
                if (fin.trim()) PG.words.push({ ms: PG.rec ? now - PG.t0 : -1, text: fin.trim(), to: kind });
                const show = (txt || fin).trim(); if (show) { said.textContent = show; said.hidden = false; clearTimeout(saidT); saidT = setTimeout(() => { said.hidden = true; }, 2600); }
            };
            r.onerror = e => { if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) { PG && (PG.srOff = true); } };
            r.onend = () => { if (!PG || PG.sr !== r) return; PG.sr = null; paintEar(); if (!PG.srOff) setTimeout(listen, 400); };
            try { r.start(); PG.sr = r; } catch (e) { PG.sr = null; }
            paintEar();
        }
        function unlisten() { if (PG && PG.sr) { const r = PG.sr; PG.sr = null; try { r.onend = null; r.abort(); } catch (e) { } } paintEar(); }
        function paintEar() {
            const on = !!(PG && PG.sr);
            if (earBtn) earBtn.setAttribute('aria-pressed', String(listenWanted()));
            live.hidden = !on; $('.ccam-priv2').hidden = !on;
        }
        function stopCam() { unlisten(); if (PG && PG.stream) { PG.stream.getTracks().forEach(k => k.stop()); PG.stream = null; } }
        function mime() { const M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].filter(m => { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
        async function recStart() {
            if (!PG.stream || PG.rec || !W.MediaRecorder) return;
            const vt = PG.H.track(); if (!vt) return;
            /* an iPhone refuses the microphone while the app's sound is 'ambient' (mic-session.js): leave it first, as every microphone here does */
            const MS = window.LowiMicSession; if (MS) MS.begin(); PG.sess = !!MS; if (!MS) { try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { } }
            let mic = null; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { mic = null; }
            if (!PG) { if (mic) mic.getTracks().forEach(k => k.stop()); return; }
            PG.mic = mic;
            /* if the phone gives the microphone to only one of them, the video's sound wins: listening stops for this take */
            if (mic) mic.getAudioTracks().forEach(tk => tk.addEventListener('ended', () => { if (PG) { PG.srOff = true; unlisten(); } }));
            const ms = new MediaStream([vt].concat(mic ? mic.getAudioTracks() : [])), mt = mime();
            let r; try { r = new MediaRecorder(ms, mt ? { mimeType: mt, videoBitsPerSecond: 8e6 } : undefined); } catch (e) { r = new MediaRecorder(ms); }
            PG.parts = []; PG.mt = String(r.mimeType || mt || 'video/webm').split(';')[0];
            r.ondataavailable = e => { if (e.data && e.data.size) PG.parts.push(e.data); };
            r.onstop = () => { if (!PG) return; PG.blob = new Blob(PG.parts, { type: PG.mt }); PG.H.untrack(); if (PG.mic) { PG.mic.getTracks().forEach(k => k.stop()); PG.mic = null; } sessEnd(PG); review(); };
            r.start(1000); PG.rec = r; PG.t0 = Date.now(); el.classList.add('ccam-recording'); $('.ccam-rec').setAttribute('aria-label', T('Stop', 'Stopp', 'Parar'));
            const tm = $('.ccam-time'); tm.hidden = false; tm.textContent = '0:00';
            PG.clk = setInterval(() => { if (!PG || !PG.rec) return; const s = Math.floor((Date.now() - PG.t0) / 1000); tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 180) recStop(); }, 250);
        }
        function sessEnd(p) { if (p && p.sess) { p.sess = false; try { window.LowiMicSession.end(); } catch (e) { } } }
        function recStop() { if (!PG || !PG.rec) return; clearInterval(PG.clk); const r = PG.rec; PG.rec = null; el.classList.remove('ccam-recording'); $('.ccam-rec').setAttribute('aria-label', T('Record', 'Aufnehmen', 'Grabar')); $('.ccam-time').hidden = true; try { r.stop(); } catch (e) { } }
        function review() {
            if (!PG) return; if (PG.url) URL.revokeObjectURL(PG.url); PG.url = URL.createObjectURL(PG.blob);
            const rv = $('.ccam-review'), out = $('.ccam-out'); out.src = PG.url; rv.hidden = false; el.classList.add('ccam-reviewing');
            stopCam(); if (PG.H) { PG.H.detach(); PG.H = null; }
            $('.ccam-share').hidden = !(navigator.canShare && W.File);
            const wl = $('.ccam-words'), rec = PG.words.filter(w => w.ms >= 0);
            wl.hidden = !rec.length; wl.querySelector('ol').innerHTML = rec.map(w => '<li class="' + (w.to === 'other' ? 'ccam-w-other' : '') + '"><time>' + Math.floor(w.ms / 60000) + ':' + String(Math.floor(w.ms / 1000) % 60).padStart(2, '0') + '</time> ' + esc(w.text) + '</li>').join('');
            try { out.play().catch(() => { }); } catch (e) { }
        }
        const fileName = () => 'lowispike-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + (/mp4/.test(PG.mt) ? '.mp4' : '.webm');
        function save() { const a = D.createElement('a'); a.href = PG.url; a.download = fileName(); D.body.appendChild(a); a.click(); a.remove(); }
        function share() { try { const f = new File([PG.blob], fileName(), { type: PG.mt }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => { }); else save(); } catch (e) { save(); } }
        function again() { const rv = $('.ccam-review'), out = $('.ccam-out'); try { out.pause(); } catch (e) { } out.removeAttribute('src'); rv.hidden = true; el.classList.remove('ccam-reviewing'); if (PG.url) { URL.revokeObjectURL(PG.url); PG.url = ''; } PG.blob = null; cam(); }
        /* one step back: the video -> the camera; the camera -> where you came from */
        function back() { if (!PG) return; if (PG.rec) { recStop(); return; } if (el.classList.contains('ccam-reviewing')) { again(); return; } close(); }
        el.addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return;
            if (b.classList.contains('ccam-back')) back();
            else if (b.classList.contains('ccam-her') && PG.H) { set(ON_KEY, PG.H.on(!PG.H.want) ? '1' : '0'); paintTools(); }
            else if (b.classList.contains('ccam-sign') && PG.H) { PG.H.label(!PG.H.lab); paintTools(); }
            else if (b.classList.contains('ccam-flip')) { if (PG.rec) return; PG.face = PG.face === 'user' ? 'environment' : 'user'; cam(); }
            else if (b.classList.contains('ccam-rec')) { if (PG.rec) recStop(); else recStart(); }
            else if (b.classList.contains('ccam-save')) save();
            else if (b.classList.contains('ccam-share')) share();
            else if (b.classList.contains('ccam-again')) again();
            else if (b.classList.contains('ccam-ear')) { set(LISTEN_KEY, listenWanted() ? '0' : '1'); PG.srOff = false; if (listenWanted()) listen(); else unlisten(); }
            else if (b.classList.contains('ccam-copy')) { const tx = PG.words.filter(w => w.ms >= 0).map(w => w.text).join('\n'); try { navigator.clipboard.writeText(tx); b.textContent = T('Copied', 'Kopiert', 'Copiado'); } catch (e) { } }
        });
        PG.key = e => { if (e.key === 'Escape' && PG && PG.el === el) { e.preventDefault(); e.stopImmediatePropagation(); back(); } };
        D.addEventListener('keydown', PG.key, true);
        /* the app's shared Back list (back-stack.js): the phone's Back or the round Back take one step here, like this page's own Back */
        const BS = () => W.LowiBackStack, stack = () => { const S = BS(); if (S && S.push && PG && PG.el === el) S.push('ccam', () => { back(); stack(); }, { label: T('Camera', 'Kamera', 'Cámara') }); };
        PG.stack = stack; stack();
        PG.vis = () => { if (D.hidden && PG && PG.el === el) { recStop(); stopCam(); } else if (!D.hidden && PG && !PG.stream && !el.classList.contains('ccam-reviewing')) cam(); };
        D.addEventListener('visibilitychange', PG.vis);
        /* removed by someone else (the Studio's phone Back takes the page away): camera, microphone and her go with it */
        PG.mo = new MutationObserver(() => { if (PG && PG.el === el && !el.isConnected) close(true); });
        try { PG.mo.observe(el.parentNode, { childList: true }); } catch (e) { }
        cam();
        setTimeout(() => { try { $('.ccam-back').focus({ preventScroll: true }); } catch (e) { } }, 50);
        return el;
    }
    function close(gone) {
        const p = PG; if (!p) return; PG = null;
        clearInterval(p.clk); try { if (p.rec) p.rec.stop(); } catch (e) { } if (p.sr) { try { p.sr.onend = null; p.sr.abort(); } catch (e) { } p.sr = null; }
        if (p.stream) p.stream.getTracks().forEach(k => k.stop()); if (p.mic) p.mic.getTracks().forEach(k => k.stop()); if (p.sess) { p.sess = false; try { W.LowiMicSession.end(); } catch (e) { } }
        if (p.H) p.H.detach(); if (p.url) URL.revokeObjectURL(p.url);
        try { const S = W.LowiBackStack; if (S && S.drop) S.drop('ccam'); } catch (e) { }
        D.removeEventListener('keydown', p.key, true); D.removeEventListener('visibilitychange', p.vis); try { p.mo.disconnect(); } catch (e) { }
        try { D.documentElement.classList.remove('ccam-open'); } catch (e) { }
        if (!gone) p.el.remove();
        try { if (p.from && p.from.focus && D.contains(p.from)) p.from.focus({ preventScroll: true }); } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:ccam', { detail: { open: false } })); } catch (e) { }
        if (p.onClose && !gone) { try { p.onClose(); } catch (e) { } }   /* one step back: to the camera it was opened from */
    }
    /* a small toggle any camera page can put in its tool row: her face, pressed when she is in the picture */
    function toggleHTML(cls) { const n = me().name; return '<button type="button" class="ccam-tool ccam-her' + (cls ? ' ' + cls : '') + '" aria-pressed="false" aria-label="' + esc(T(n + ' in the picture', n + ' im Bild', n + ' en la imagen')) + '">' + IC.her + '</button>'; }
    W.LowiCompanionCam = { attach, open, close, isOpen: () => !!PG, page: () => PG, me, toggleHTML, icon: IC.her, ON_KEY, wanted: () => get(ON_KEY) !== '0', remember: v => set(ON_KEY, v ? '1' : '0') };
})();
