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
    const ON_KEY = 'lowi.ccam.on', SIGN_KEY = 'lowi.ccam.sign', HINT_KEY = 'lowi.ccam.hint', LISTEN_KEY = 'lowi.ccam.listen', DUAL_KEY = 'lowi.ccam.dual', Q_KEY = 'lowi.ccam.q', PIP_KEY = 'lowi.ccam.pip';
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
        /* 10 Dec 2026 (owner message 13): her name is your companion's name (companion-name.js, loaded before this file); "Misty"
           is only the owner's own fallback */
        if (!name) { try { const I = W.LowiHerbIdentity; name = (I && I.name && I.name()) || ''; } catch (e) { } }   /* the name you gave her in the app */
        if (!name) { try { name = (W.LowiDefaultName && W.LowiDefaultName()) || ''; } catch (e) { } }
        if (!name) name = get('lowispike.mine.misty') === '1' ? 'Misty' : 'Lumi';   /* "Misty" only on the owner's own phone */
        let things = []; try { const t0 = JSON.parse(get('lowi.things.v1') || 'null'); things = ['pearl', 'shell'].filter(k => t0 && t0.met && t0.met[k]); } catch (e) { }
        /* 14 Dec 2026: her own look (the same body as on Home and in every picture of her) */
        let look = ''; try { const P = W.LowiPortrait, Cp = W.LowiCompanion; look = P && P.lookOf && Cp && Cp.genome ? P.lookOf(Cp.genome()) : ''; } catch (e) { }
        return { sign: C.signKey(sign), form, care, name, modality, rhythm, things, look };
    }

    /* ---------- loading: three.js, her body, the pose model (each once) ---------- */
    let threeP = null, jellyP = null, poseP = null, faceP = null;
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

    /* a close selfie: the face model, only when the pose model sees nobody (loaded then, not before) */
    function faceModel() {
        return faceP || (faceP = (async () => {
            const mp = await import(MP + 'vision_bundle.mjs'), files = await mp.FilesetResolver.forVisionTasks(MP + 'wasm');
            return mp.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MP + 'face_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, minFaceDetectionConfidence: 0.4, minFacePresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
        })().catch(e => { faceP = null; throw e; }));
    }
    function shadowCanvas() {
        const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
        g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
    }

    /* ---------- the things she brings back: small pictures drawn once ---------- */
    const ITEM_EMO = { shell: '🐚', flower: '🌸', leaf: '🍃', star: '⭐', berry: '🫐', bubble: '🫧' };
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
        const chip = D.createElement('div'); chip.className = 'ccam-chip'; chip.hidden = true;
        host.appendChild(layer); (o.frame ? host : layer).appendChild(chip);   /* with a placed 9:16 picture the layer is larger than the screen */
        let who = me(), P = C.persona(who.sign, { care: who.care, modality: who.modality, things: who.things }), B = C.brain(P);
        let G = null, getting = null, raf = 0, lastT = 0, t = 0, anc = null, detT = 0, cost = 40, busy = false, vw = 0, vh = 0;
        let rec = null;   /* { outs: [{ kind, cv, ctx, stream, track }], mir, at } while a recording takes the picture */
        let pip = null, placed = '', box = null, hf = null, faceM = null, faceWait = 0;   /* the wide (16:9) window; where the 9:16 picture sits on the screen */
        const paintChip = () => { const en = C.energy(P.sign, lang()); chip.textContent = en ? P.glyph + ' ' + en : ''; chip.hidden = !(H.lab && H.want && en); };   /* an unknown sign: no glyph, no chip */
        async function acquire() {
            if (G || getting) return getting;
            getting = (async () => {
                const [J] = await Promise.all([jelly()]);
                const A = W.LowiWorld3D; let lent = null;
                try { if (A && A.lend && A.state === 'ready' && !A.lost && !(A.lent && A.lent())) lent = A.lend(layer); } catch (e) { lent = null; }
                let R, canvas, TH, size;
                if (lent) { R = lent.renderer; canvas = lent.canvas; TH = lent.THREE; size = (w, h) => lent.size(w, h, 1); }
                else {
                    TH = await three(); canvas = D.createElement('canvas'); layer.insertBefore(canvas, layer.firstChild);
                    R = new TH.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
                    R.setPixelRatio(1); size = (w, h) => R.setSize(w, h, false);
                }
                if (H.dead || !H.want) { release({ R, canvas, lent: !!lent, own: !lent }); return null; }
                canvas.classList.add('ccam-gl');
                const scene = new TH.Scene(), cam = new TH.OrthographicCamera(-1, 1, 1, -1, -4000, 4000); cam.position.set(0, 0, 1000);
                const tex = new TH.VideoTexture(video); tex.colorSpace = TH.SRGBColorSpace; tex.minFilter = TH.LinearFilter; tex.magFilter = TH.LinearFilter; tex.generateMipmaps = false;
                const plane = new TH.Mesh(new TH.PlaneGeometry(1, 1), new TH.MeshBasicMaterial({ map: tex, depthTest: false, depthWrite: false, toneMapped: false }));
                plane.renderOrder = -10; plane.position.z = -1500; scene.add(plane);
                const body = J.make(TH, { form: who.form, sign: who.sign, look: who.look, renderOrder: 10 }); scene.add(body.group);
                const tx0 = new TH.CanvasTexture(itemCanvas('pearl')); tx0.colorSpace = TH.SRGBColorSpace;
                const itemM = new TH.SpriteMaterial({ map: tx0, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), item = new TH.Sprite(itemM); item.renderOrder = 40; item.visible = false; scene.add(item);
                /* a soft shadow where she sits: she rests on you, she does not hang in front of the picture */
                const shT = new TH.CanvasTexture(shadowCanvas()), shM = new TH.SpriteMaterial({ map: shT, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, toneMapped: false }), shadow = new TH.Sprite(shM); shadow.renderOrder = 5; scene.add(shadow);
                G = { R, canvas, TH, size, lent: !!lent, own: !lent, scene, cam, tex, plane, body, item, itemM, itemK: '', texs: { pearl: tx0, _sh: shT }, shadow, shM, eye: new TH.Vector3(0, 0, 1000), w: 0, h: 0 };
                return G;
            })().catch(e => { try { console.warn('companion-cam', e); } catch (x) { } return null; }).finally(() => { getting = null; });
            return getting;
        }
        function release(g) {
            g = g || G; if (!g) return; if (g === G) G = null;
            try { if (g.body) g.body.dispose(); } catch (e) { }
            try { if (g.tex) g.tex.dispose(); if (g.plane) { g.plane.geometry.dispose(); g.plane.material.dispose(); } Object.keys(g.texs || {}).forEach(k => g.texs[k].dispose()); if (g.itemM) g.itemM.dispose(); if (g.shM) g.shM.dispose(); } catch (e) { }
            if (g.lent) { try { W.LowiWorld3D.unlend(); } catch (e) { } }
            else { try { g.R.dispose(); g.R.forceContextLoss && g.R.forceContextLoss(); } catch (e) { } try { g.canvas.remove(); } catch (e) { } }
            if (g.canvas) g.canvas.classList.remove('ccam-gl');
        }
        function fit() {
            const w0 = video.videoWidth, h0 = video.videoHeight; if (!w0 || !h0) return false;
            const cap = (typeof o.cap === 'function' ? o.cap() : o.cap) || 1280;
            const k = Math.min(1, cap / Math.max(w0, h0)); vw = Math.round(w0 * k); vh = Math.round(h0 * k);
            place();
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
                let a = lm ? C.anchors(lm, vw, vh) : null;
                if (!a) {   /* nobody for the pose model: a face close to the lens (no shoulders in the picture) */
                    if (!faceM) { if (!faceWait) { faceWait = 1; faceModel().then(f => { faceM = f; }).catch(() => { }); } }
                    else { let fr = null; try { fr = faceM.detectForVideo(video, performance.now()); } catch (e) { fr = null; } const fl = fr && fr.faceLandmarks && fr.faceLandmarks[0]; a = fl ? C.anchorsFace(fl, vw, vh) : null; }
                }
                H.found = !!a; anc = a ? C.smooth(anc && !anc.none ? anc : null, a, 0.12, 6) : (anc && !anc.none && H.lostAt && now - H.lostAt < 1500 ? anc : C.fallback(vw, vh));
                if (!a && !H.lostAt) H.lostAt = now; if (a) H.lostAt = 0;
            }).catch(() => { anc = anc || C.fallback(vw, vh); }).then(() => { busy = false; });
        }
        /* the 9:16 picture (o.frame): the camera's whole picture is larger (its own 4:3 or 16:9); the screen shows the vertical part,
           as the vertical video records it, so the video and her layer are sized and moved together to put that part on the screen */
        function place() {
            if (!o.frame || !vw || !vh) return;
            const hw = host.clientWidth, hh = host.clientHeight; if (!hw || !hh) return;
            const key = [vw, vh, hw, hh, H.mir ? 1 : 0].join(','); if (key === placed) return; placed = key;
            const c = C.crops(vw, vh).v, sc = Math.max(hw / c.w, hh / c.h), cx = H.mir ? vw - c.x - c.w : c.x;
            box = { s: sc, l: Math.round(hw / 2 - (cx + c.w / 2) * sc), t: Math.round(hh / 2 - (c.y + c.h / 2) * sc), w: Math.round(vw * sc), h: Math.round(vh * sc), hw, hh };
            [video, layer].forEach(el => { const st = el.style; st.left = box.l + 'px'; st.top = box.t + 'px'; st.width = box.w + 'px'; st.height = box.h + 'px'; st.right = 'auto'; st.bottom = 'auto'; });
        }
        /* 10 Dec 2026: the page's buttons as rectangles in the video's pixels (o.avoid: screen rectangles relative to the host),
           mapped through the cover crop and the mirror; she keeps out from under them (companion-cam-core keep()) */
        function avoidPx() {
            const A = typeof o.avoid === 'function' ? o.avoid() : o.avoid; if (!A || !A.length || !vw || !vh) return null;
            const hw = host.clientWidth, hh = host.clientHeight; if (!hw || !hh) return null;
            let s0, l0, t0;
            if (o.frame && box) { s0 = box.s; l0 = box.l; t0 = box.t; }
            else { s0 = Math.max(hw / vw, hh / vh); l0 = (hw - vw * s0) / 2; t0 = (hh - vh * s0) / 2; }
            return A.map(r => { let x0 = (r.x0 - l0) / s0, x1 = (r.x1 - l0) / s0; if (H.mir) { const a = vw - x1, b = vw - x0; x0 = a; x1 = b; } return { x0, x1, y0: (r.y0 - t0) / s0, y1: (r.y1 - t0) / s0 }; });
        }
        /* the part of the video the screen shows (object-fit: cover crops the long side; or the placed 9:16 picture) */
        function view() {
            const hw = host.clientWidth, hh = host.clientHeight; if (!hw || !hh || !vw || !vh) return null;
            const ka = hw / hh, va = vw / vh;
            let v;
            if (o.frame && box) { const a = -box.l / box.s, b = (hw - box.l) / box.s; v = H.mir ? { x0: vw - b, x1: vw - a, y0: -box.t / box.s, y1: (hh - box.t) / box.s } : { x0: a, x1: b, y0: -box.t / box.s, y1: (hh - box.t) / box.s }; v.x0 = Math.max(0, v.x0); v.x1 = Math.min(vw, v.x1); v.y0 = Math.max(0, v.y0); v.y1 = Math.min(vh, v.y1); }
            else if (va > ka) { const w2 = vh * ka; v = { x0: (vw - w2) / 2, x1: (vw + w2) / 2, y0: 0, y1: vh }; }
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
            const s = B.tick(dt, { a: anc, w: vw, h: vh, reduce: reduce(), view: view(), avoid: avoidPx() });
            const g = G, bd = g.body, grp = bd.group, sc = s.size;
            grp.visible = !s.hidden; grp.position.set(s.x - vw / 2, vh / 2 - s.y, 0); grp.scale.setScalar(sc);
            /* her 3D body seen a little from above and turning slowly, so the dome reads round and lit (9 Dec 2026: straight from the
               front the flat camera made her a flat half disc) */
            /* 10 Dec 2026: she faces where she flies (fly, back, circle, drift) and turns to you when she peeks, begs or holds a present */
            const moving = ['fly', 'back', 'circle', 'drift', 'tidy', 'climb'].indexOf(s.act) >= 0, toYou = ['peek', 'beg', 'hold', 'keep', 'nudge'].indexOf(s.act) >= 0 || s.look;
            const wantYaw = moving && Math.abs(s.vx) + Math.abs(s.vy) > 0.05 ? Math.max(-1.3, Math.min(1.3, Math.atan2(s.vx, Math.abs(s.vy) + 0.6) * 1.4)) : toYou ? 0 : 0.3 + Math.sin(t * 0.55) * 0.35;
            const J = W.LowiCellJelly, turn = J && J.turnTo ? J.turnTo : (a, b2, m) => a + Math.max(-m, Math.min(m, b2 - a));
            g.yaw = reduce() ? 0.3 : turn(g.yaw == null ? 0.3 : g.yaw, wantYaw, dt * 4);
            grp.rotation.set(0.42, s.spin ? t * 5 : g.yaw, -s.lean);   /* video pixels: the page mirrors her canvas as a whole, so no mirror here */
            const rest = !s.hidden && (s.act === 'perch' || s.act === 'keep' || s.act === 'hop' || s.act === 'sway' || !s.act);
            g.shadow.visible = rest; if (rest) { g.shadow.position.set(s.x - vw / 2, vh / 2 - s.y - sc * 0.62, -20); g.shadow.scale.set(sc * 1.25, sc * 0.4, 1); }
            const pulse = reduce() ? 0.15 + 0.1 * Math.sin(t * 1.4) : 0.3 + 0.35 * Math.max(0, Math.sin(t * (2 + 3 * s.speed)));
            /* her arms trail behind where she goes: the velocity in her own frame (turned by her yaw), clamped like the world's (jelly-home) */
            const vw0 = Math.max(-0.7, Math.min(0.7, (s.vx || 0) * 0.25)), yw = s.spin ? 0 : g.yaw;
            bd.update(dt, { t, pulse: Math.max(pulse, s.pulse || 0), speed: s.speed, vel: [Math.cos(yw) * vw0, 0, Math.sin(yw) * vw0], sleep: 0, eye: g.eye });
            const ik = s.hidden ? '' : (s.item || s.gift || ''); if (ik !== g.itemK) g.itemA = 0;
            setItem(ik);
            if (g.item.visible) {   /* held on her outer side, away from your face; on the inner side when the screen's edge is there */
                /* 10 Dec 2026: the first of outer side, inner side, below her, above her that is on the screen and off your face */
                const v = view() || { x0: 0, x1: vw, y0: 0, y1: vh }, off = s.munch ? 0.42 : 0.62, hi = sc * 0.3, f = anc && !anc.none ? anc.face : null;
                const onFace = (x, y) => f && Math.hypot((x - f.x) / (f.r * 1.1 + hi), (y - f.y) / ((y >= f.y ? f.r * 1.2 : f.r * 1.45) + hi)) < 1;
                const spots = [[s.x + s.out * sc * off, s.y + sc * (s.munch ? 0.2 : 0.3)], [s.x - s.out * sc * off, s.y + sc * 0.3], [s.x, s.y + sc * 0.75], [s.x, s.y - sc * 0.75]];
                const okS = q => q[0] - hi >= v.x0 && q[0] + hi <= v.x1 && q[1] - hi >= (v.y0 || 0) && q[1] + hi <= (v.y1 || vh) && !onFace(q[0], q[1]);
                const inX = q => q[0] - hi >= v.x0 && q[0] + hi <= v.x1 && !onFace(q[0], q[1]);   /* else at least inside the screen's sides */
                const spot = spots.find(okS) || spots.find(inX) || spots.find(q => !onFace(q[0], q[1])) || spots[0], ix = spot[0];
                /* 10 Dec 2026: a snack is munched (little bites); with reduced motion a present fades in beside her instead of flying in */
                const bite = s.munch && !reduce() ? 0.88 + 0.12 * Math.abs(Math.sin(t * 9)) : 1;
                g.itemA = Math.min(1, (g.itemA || 0) + dt * (reduce() ? 1.2 : 8)); g.itemM.opacity = g.itemA;
                g.item.position.set(ix - vw / 2, vh / 2 - spot[1], 50); g.item.scale.setScalar(sc * 0.6 * bite);
            }
            H.last = s;
            const R = g.R; R.setRenderTarget(null); R.autoClear = true; R.setClearColor(0x000000, 1); R.render(g.scene, g.cam);
        }
        /* the two pictures (9:16 and 16:9) of this frame; the wide one follows you up and down (between your face and her) */
        function cropsNow(dt) {
            if (!vw || !vh) return null;
            let fy = 0.5; const a = anc && !anc.none ? anc : null, l = H.last;
            if (a) {
                let y = l && !l.hidden ? (a.face.y + Math.max(a.face.y, l.y)) / 2 : a.face.y + a.face.r * 0.6;
                if (l && !l.hidden && H.want) { const bh = C.crops(vw, vh).h.h; y = Math.max(y, l.y + l.size * 0.75 - bh / 2); }   /* her whole body in the wide video too */
                fy = y / vh;
            }
            hf = hf == null ? fy : hf + (fy - hf) * (1 - Math.exp(-(dt || 0.016) * 1.5));
            return C.crops(vw, vh, { hy: hf });
        }
        function source() { return G && H.want ? { el: G.canvas, k: 1 } : { el: video, k: (video.videoWidth || vw) / (vw || 1) }; }
        function paint(x, cw, ch, c, mir, src) {
            const k = src.k;
            if (mir) { x.save(); x.translate(cw, 0); x.scale(-1, 1); }
            try { x.drawImage(src.el, c.x * k, c.y * k, c.w * k, c.h * k, 0, 0, cw, ch); } catch (e) { }
            if (mir) x.restore();
        }
        function badge(x, w, h) {   /* the sign label, as on the screen (top left), readable in the saved video */
            const txt = P.glyph + ' ' + C.energy(P.sign, lang()), fs = Math.round(Math.min(w, h * 9 / 16) * 0.043);
            x.font = '700 ' + fs + 'px -apple-system,system-ui,sans-serif'; const tw = x.measureText(txt).width, px = fs * 0.8, bx = Math.round(w * 0.04), by = Math.round(h * (h > w ? 0.11 : 0.08));
            x.fillStyle = 'rgba(8,14,28,.62)'; const r = fs * 0.9, bw = tw + px * 2, bh = fs * 1.8;
            x.beginPath(); x.moveTo(bx + r, by); x.arcTo(bx + bw, by, bx + bw, by + bh, r); x.arcTo(bx + bw, by + bh, bx, by + bh, r); x.arcTo(bx, by + bh, bx, by, r); x.arcTo(bx, by, bx + bw, by, r); x.fill();
            x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, bx + px, by + bh / 2);
        }
        function composite(now, dt) {
            const cr = (rec || pip) ? cropsNow(dt) : null; if (!cr) return;
            const src = source();
            if (pip && pip.isConnected && pip.offsetParent !== null) {   /* the small wide window: what the 16:9 video gets */
                const pc = pip.getContext('2d'), pw = pip.width, ph = pip.height;
                paint(pc, pw, ph, cr.h, H.mir, src);
            }
            if (!rec || (now && rec.at && now - rec.at < 30)) return;   /* about 30 pictures a second for the recorders */
            rec.at = now || 0;
            rec.outs.forEach(out => {
                const c = out.kind === 'full' ? { x: 0, y: 0, w: vw, h: vh } : cr[out.kind];
                paint(out.ctx, out.cv.width, out.cv.height, c, rec.mir, src);
                if (H.want && H.lab) badge(out.ctx, out.cv.width, out.cv.height);
            });
        }
        function loop(now) {
            raf = 0; if (H.dead) return;
            if (!host.isConnected) { H.detach(); return; }
            const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 60; lastT = now; t += dt;
            if (fit()) {
                if (H.want && G) { detect(now); try { draw(dt); } catch (e) { try { console.warn('companion-cam draw', e); } catch (x) { } } }
                composite(now, dt);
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
        H.mirror = function (v) { H.mir = !!v; placed = ''; place(); show(); };
        H.refresh = function () { who = me(); P = C.persona(who.sign, { care: who.care, modality: who.modality, things: who.things }); B = C.brain(P); paintChip(); };
        H.persona = () => P;
        H.state = () => ({ on: H.want, ready: !!G, lent: !!(G && G.lent), found: !!H.found, w: vw, h: vh, act: H.last && H.last.act, x: H.last && Math.round(H.last.x), y: H.last && Math.round(H.last.y), size: H.last && Math.round(H.last.size), sign: P.sign, form: who.form, rec: !!rec, outs: rec ? rec.outs.map(x => x.kind + ':' + x.cv.width + 'x' + x.cv.height) : [], crops: vw ? C.crops(vw, vh) : null, view: view(), face: !!(anc && anc.close), anc: anc && { f: [Math.round(anc.face.x), Math.round(anc.face.y), Math.round(anc.face.r)], sh: [Math.round(anc.sh.x), Math.round(anc.sh.y)], none: !!anc.none } });
        H.force = a => B.force(a);
        /* what she heard (the page's listening): 'camera' or 'other'; she listens or teases (companion-cam-core brain.hear) */
        H.hear = kind => B.hear(kind);
        H.kind = () => C.heardKind(H.found ? anc : null, true);
        /* the pictures to record, about 30 frames a second, not mirrored unless asked: 'full' = the camera's whole picture (the Spoken
           camera), 'v' = the vertical 9:16 part, 'h' = the wide 16:9 part. One canvas and one track each. */
        H.tracks = function (kinds, to) {
            const mir = !!(to && to.mirror);
            if (rec) { rec.mir = mir; return rec.outs.map(x => x.track); }
            const w = vw || video.videoWidth || 720, h = vh || video.videoHeight || 1280, cr = C.crops(w, h), outs = [];
            for (const kind of kinds) {
                const c = kind === 'full' ? { w, h } : cr[kind]; if (!c) continue;
                const cv = D.createElement('canvas'), ctx = cv.getContext('2d'); cv.width = c.w; cv.height = c.h;
                const stream = cv.captureStream ? cv.captureStream(30) : null; if (!stream) break;
                outs.push({ kind, cv, ctx, stream, track: stream.getVideoTracks()[0] });
            }
            if (!outs.length) return [];
            rec = { outs, mir, at: 0 };
            composite(0, 0); if (!raf && !H.dead) raf = requestAnimationFrame(loop);
            return outs.map(x => x.track);
        };
        H.track = function (to) { return H.tracks(['full'], to)[0] || null; };
        H.untrack = function () { if (!rec) return; rec.outs.forEach(x => { try { x.track.stop(); } catch (e) { } }); rec = null; };
        /* the small wide window on the page (a canvas), or null */
        H.pip = function (cv) { pip = cv || null; if (pip && !raf && !H.dead) raf = requestAnimationFrame(loop); };
        H.detach = function () {
            if (H.dead) return; H.dead = true; H.want = false;
            if (raf) cancelAnimationFrame(raf); raf = 0; H.untrack(); release();
            host.classList.remove('ccam-on'); layer.remove(); chip.remove();
        };
        raf = requestAnimationFrame(loop);
        return H;
    }

    /* ---------- the camera page ---------- */
    const IC = {
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
        flip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M9.5 13.5a2.5 2.5 0 0 0 4.6 1.3M14.5 12.5a2.5 2.5 0 0 0-4.6-1.3"/><path d="M14.5 10.5v2h-2M9.5 15.5v-2h2"/></svg>',
        gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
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
            '<button type="button" class="ccam-tool ccam-gear" aria-label="' + esc(T('Video settings: formats and quality', 'Video-Einstellungen: Formate und Qualität', 'Ajustes de vídeo: formatos y calidad')) + '">' + IC.gear + '</button>' +
            (SR ? '<button type="button" class="ccam-tool ccam-ear" aria-pressed="false" aria-label="' + esc(T('Listen and write down what you say', 'Zuhören und mitschreiben, was du sagst', 'Escuchar y escribir lo que dices')) + '">' + IC.ear + '</button>' : '') + '</div>' +
            '<span class="ccam-live" hidden><i aria-hidden="true"></i>' + esc(T('Listening', 'Hört zu', 'Escuchando')) + '</span></header>' +
            '<p class="ccam-said" aria-live="polite" hidden></p>' +
            '<p class="ccam-hint" hidden>' + esc(T(who.name + ' sits on your shoulder and brings you things', who.name + ' sitzt auf deiner Schulter und bringt dir Sachen', who.name + ' se sienta en tu hombro y te trae cosas')) + '</p>' +
            '<button type="button" class="ccam-pip" hidden aria-pressed="true" aria-label="' + esc(T('Wide picture for YouTube. Tap to hide or show it', 'Breites Bild für YouTube. Tippen zum Aus- oder Einblenden', 'Imagen ancha para YouTube. Toca para ocultarla o mostrarla')) + '"><canvas width="192" height="108" aria-hidden="true"></canvas><span aria-hidden="true">16:9</span></button>' +
            '<section class="ccam-set" hidden role="region" aria-label="' + esc(T('Video settings', 'Video-Einstellungen', 'Ajustes de vídeo')) + '"><header class="ccam-set-top"><button type="button" class="ccam-round ccam-set-back" aria-label="' + esc(T('Back', 'Zurück', 'Atrás')) + '">' + IC.back + '</button><h2>' + esc(T('Video settings', 'Video-Einstellungen', 'Ajustes de vídeo')) + '</h2></header>' +
            '<h3>' + esc(T('Which videos does one recording make?', 'Welche Videos macht eine Aufnahme?', '¿Qué vídeos hace una grabación?')) + '</h3>' +
            '<button type="button" class="ccam-opt" data-dual="1" aria-pressed="false"><b>' + esc(T('Vertical and wide', 'Hochkant und breit', 'Vertical y ancho')) + '</b><small>' + esc(T('One for TikTok, one for YouTube, at the same time', 'Eins für TikTok, eins für YouTube, gleichzeitig', 'Uno para TikTok y otro para YouTube a la vez')) + '</small></button>' +
            '<button type="button" class="ccam-opt" data-dual="0" aria-pressed="false"><b>' + esc(T('Vertical only', 'Nur hochkant', 'Solo vertical')) + '</b><small>' + esc(T('One video for TikTok, Reels and Shorts', 'Ein Video für TikTok, Reels und Shorts', 'Un vídeo para TikTok, Reels y Shorts')) + '</small></button>' +
            '<p class="ccam-note ccam-nodual" hidden>' + esc(T('This phone records the vertical video only.', 'Dieses Handy nimmt nur das Hochkant-Video auf.', 'Este móvil graba solo el vídeo vertical.')) + '</p>' +
            '<h3>' + esc(T('How sharp?', 'Wie scharf?', '¿Qué nitidez?')) + '</h3>' +
            '<button type="button" class="ccam-opt" data-q="1080" aria-pressed="false"><b>1080p</b><small>' + esc(T('Sharpest', 'Am schärfsten', 'La más nítida')) + '</small></button>' +
            '<button type="button" class="ccam-opt" data-q="720" aria-pressed="false"><b>720p</b><small>' + esc(T('Smaller files, easier for older phones', 'Kleinere Dateien, leichter für ältere Handys', 'Archivos más pequeños, mejor para móviles antiguos')) + '</small></button>' +
            '<p class="ccam-note">' + esc(T('30 pictures a second.', '30 Bilder pro Sekunde.', '30 imágenes por segundo.')) + '</p></section>' +
            '<footer class="ccam-bot"><span class="ccam-time" aria-live="off" hidden>0:00</span>' +
            '<button type="button" class="ccam-rec" aria-label="' + esc(T('Record', 'Aufnehmen', 'Grabar')) + '"><i aria-hidden="true"></i></button>' +
            '<small class="ccam-priv">' + esc(T('Stays on your phone until you share it.', 'Bleibt auf deinem Handy, bis du es teilst.', 'Se queda en tu móvil hasta que lo compartas.')) + '</small>' +
            '<small class="ccam-priv ccam-priv2" hidden>' + esc(T('Your phone\u2019s speech service writes down what you say.', 'Der Sprachdienst deines Handys schreibt mit, was du sagst.', 'El servicio de voz de tu móvil escribe lo que dices.')) + '</small></footer>' +
            '<div class="ccam-review" hidden><video class="ccam-out" playsinline controls loop></video>' +
            '<div class="ccam-which" role="group" aria-label="' + esc(T('Which video', 'Welches Video', 'Qué vídeo')) + '" hidden><button type="button" class="ccam-w" data-k="v" aria-pressed="true">' + esc(T('Vertical · TikTok', 'Hochkant · TikTok', 'Vertical · TikTok')) + '</button><button type="button" class="ccam-w" data-k="h" aria-pressed="false">' + esc(T('Wide · YouTube', 'Breit · YouTube', 'Ancho · YouTube')) + '</button></div>' +
            '<p class="ccam-note ccam-onlyv" hidden>' + esc(T('This phone made the vertical video only.', 'Dieses Handy hat nur das Hochkant-Video gemacht.', 'Este móvil hizo solo el vídeo vertical.')) + '</p>' +
            '<details class="ccam-words" hidden><summary>' + esc(T('What you said', 'Was du gesagt hast', 'Lo que dijiste')) + '</summary><ol></ol><button type="button" class="ccam-btn ghost ccam-copy">' + esc(T('Copy text', 'Text kopieren', 'Copiar texto')) + '</button></details><div class="ccam-acts">' +
            '<button type="button" class="ccam-btn ccam-save">' + esc(T('Save video', 'Video speichern', 'Guardar vídeo')) + '</button>' +
            '<button type="button" class="ccam-btn ccam-share">' + esc(T('Share', 'Teilen', 'Compartir')) + '</button>' +
            '<button type="button" class="ccam-btn ccam-both" hidden>' + esc(T('Save both', 'Beide speichern', 'Guardar los dos')) + '</button>' +
            '<button type="button" class="ccam-btn ghost ccam-again">' + esc(T('Record again', 'Neu aufnehmen', 'Grabar de nuevo')) + '</button></div></div>';
        (o.host || D.body).appendChild(el);
        const $ = s => el.querySelector(s), vid = $('.ccam-vid'), stage = $('.ccam-stage');
        PG = { el, onClose: typeof o.onClose === 'function' ? o.onClose : null, face: 'user', stream: null, mic: null, H: null, rec: null, outs: [], cur: 0, blob: null, url: '', words: [], sr: null, clk: 0, t0: 0, from: D.activeElement };
        try { D.documentElement.classList.add('ccam-open'); } catch (e) { }
        const msg = s => { const m = $('.ccam-msg'); m.textContent = s || ''; m.hidden = !s; };
        const herBtn = $('.ccam-her'), signBtn = $('.ccam-sign');
        const paintTools = () => { const H = PG && PG.H; herBtn.setAttribute('aria-pressed', String(!!(H && H.want))); signBtn.setAttribute('aria-pressed', String(!!(H && H.lab))); signBtn.hidden = !(H && H.want) || !C.GLYPH[who.sign]; };   /* an unknown sign: no empty button */
        async function cam() {
            stopCam();
            try {
                /* the camera's whole picture (9 Dec 2026, Emmanuel: "it's zoomed in"): asking for a 9:16 picture made the phone cut a narrow
                   slice of its sensor; now its own wide picture, the lens at its widest, and the 9:16 and 16:9 videos are both cut from it */
                const s = await navigator.mediaDevices.getUserMedia({ video: C.camAsk(PG.face, quality()), audio: false });
                if (!PG || PG.el !== el) { s.getTracks().forEach(k => k.stop()); return; }
                const vt = s.getVideoTracks()[0];
                try { const z = C.zoomOut(vt.getCapabilities && vt.getCapabilities()); if (z) await vt.applyConstraints(z); } catch (e) { }
                try { PG.got = vt.getSettings ? vt.getSettings() : null; } catch (e) { PG.got = null; }
                PG.stream = s; vid.srcObject = s; vid.classList.toggle('ccam-mir', PG.face === 'user');
                try { await vid.play(); } catch (e) { }
                msg(''); listen();
                if (!PG.H) { PG.H = attach(vid, stage, { mirror: PG.face === 'user', inset: insets, avoid: avoidRects, frame: '9:16', cap: () => quality() === '720' ? 1280 : 1920 }); PG.H.on(get(ON_KEY) !== '0'); }
                else PG.H.mirror(PG.face === 'user');
                paintTools(); paintPip();
                if (get(HINT_KEY) !== '1' && PG.H.want) { const h = $('.ccam-hint'); h.hidden = false; set(HINT_KEY, '1'); setTimeout(() => { h.hidden = true; }, 5000); }
            } catch (e) {
                msg(T('The camera is off or blocked. Allow the camera for this app in your phone’s settings, then come back.', 'Die Kamera ist aus oder gesperrt. Erlaube die Kamera für diese App in den Einstellungen deines Handys und komm zurück.', 'La cámara está apagada o bloqueada. Permite la cámara para esta app en los ajustes del móvil y vuelve.'));
            }
        }
        /* ---- both formats (9 Dec 2026): the setting, the small wide window, the settings page ---- */
        const quality = () => get(Q_KEY) === '720' ? '720' : '1080';
        const canDual = () => C.dualOK({ recorder: !!W.MediaRecorder, capture: !!(HTMLCanvasElement.prototype.captureStream), cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0 });
        const dual = () => canDual() && get(DUAL_KEY) !== '0';
        const pipEl = $('.ccam-pip'), setEl = $('.ccam-set');
        /* where she may not sit (screen pixels): under the top row and the wide window, above the Record button and its lines */
        let insT = 0, insV = null;
        function insets() {
            const now = Date.now(); if (insV && now - insT < 400) return insV; insT = now;
            const sr = stage.getBoundingClientRect(), bot = $('.ccam-bot'), br = bot && bot.getBoundingClientRect();
            let t = 64; if (!pipEl.hidden) { const pr = pipEl.getBoundingClientRect(); if (pr.height) t = Math.max(t, pr.bottom - sr.top + 6); }
            const rb = $('.ccam-rec').getBoundingClientRect();
            const b = br && rb.height ? Math.max(150, sr.bottom - rb.top + 8) : 150;
            insV = { t, b }; return insV;
        }
        /* 10 Dec 2026: the tool column, the words she heard, the sign chip and the hint as rectangles (screen pixels, relative to the
           stage): she keeps clear of the buttons */
        let avT = 0, avV = null;
        function avoidRects() {
            const now = Date.now(); if (avV && now - avT < 400) return avV; avT = now;
            const sr = stage.getBoundingClientRect(), out = [];
            ['.ccam-tools', '.ccam-said', '.ccam-chip', '.ccam-hint'].forEach(q => { const e = el.querySelector(q); if (!e || e.hidden) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; out.push({ x0: r.left - sr.left - 6, x1: r.right - sr.left + 6, y0: r.top - sr.top - 6, y1: r.bottom - sr.top + 6 }); });
            avV = out; return avV;
        }
        function paintPip() {
            const on = dual() && !!PG.H && !el.classList.contains('ccam-reviewing') && setEl.hidden;
            pipEl.hidden = !on; const open = get(PIP_KEY) !== '0';
            pipEl.classList.toggle('ccam-pip-off', !open); pipEl.setAttribute('aria-pressed', String(open)); el.classList.toggle('ccam-pipon', on && open); el.classList.toggle('ccam-pipshut', on && !open); insV = null;
            if (PG.H) PG.H.pip(on ? pipEl.querySelector('canvas') : null);
        }
        function paintSet() {
            const ok = canDual(), d = dual(), q = quality();
            setEl.querySelectorAll('[data-dual]').forEach(b => { b.setAttribute('aria-pressed', String((b.dataset.dual === '1') === d)); if (b.dataset.dual === '1') b.disabled = !ok; });
            setEl.querySelectorAll('[data-q]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.q === q)));
            $('.ccam-nodual').hidden = ok;
        }
        function openSet() { if (PG.rec) return; paintSet(); setEl.hidden = false; el.classList.add('ccam-setting'); paintPip(); setTimeout(() => { try { setEl.querySelector('.ccam-set-back').focus({ preventScroll: true }); } catch (e) { } }, 30); }
        function closeSet() { setEl.hidden = true; el.classList.remove('ccam-setting'); paintPip(); try { $('.ccam-gear').focus({ preventScroll: true }); } catch (e) { } }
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
                if (PG.H && now - lastHear > 700) { lastHear = now; PG.H.hear(kind); }   /* under her 1.2 s of listening: one sentence is one stretch of talk */
                if (PG.H && who.name && (' ' + (txt || fin).toLowerCase() + ' ').indexOf(' ' + String(who.name).toLowerCase()) >= 0) PG.H.hear('name');   /* her name: a happy spin, the ignored meter back to 0 */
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
            const two = dual(), kinds = two ? ['v', 'h'] : ['v'];
            const vts = PG.H.tracks(kinds); if (!vts.length) return;
            /* an iPhone refuses the microphone while the app's sound is 'ambient' (mic-session.js): leave it first, as every microphone here does */
            const MS = window.LowiMicSession; if (MS) MS.begin(); PG.sess = !!MS; if (!MS) { try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { } }
            let mic = null; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { mic = null; }
            if (!PG) { if (mic) mic.getTracks().forEach(k => k.stop()); return; }
            PG.mic = mic;
            /* if the phone gives the microphone to only one of them, the video's sound wins: listening stops for this take */
            if (mic) mic.getAudioTracks().forEach(tk => tk.addEventListener('ended', () => { if (PG) { PG.srOff = true; unlisten(); } }));
            const mt = mime(), bps = quality() === '720' ? 5e6 : 8e6, recs = [];
            kinds.forEach((kind, i) => {
                if (!vts[i]) return;
                const au = mic ? mic.getAudioTracks().map(a => i ? a.clone() : a) : [];   /* the same sound in both videos */
                const ms = new MediaStream([vts[i]].concat(au));
                let r = null; try { r = new MediaRecorder(ms, mt ? { mimeType: mt, videoBitsPerSecond: bps } : undefined); } catch (e) { try { r = new MediaRecorder(ms); } catch (x) { r = null; } }
                if (!r) { au.forEach(a => { if (i) try { a.stop(); } catch (e) { } }); return; }
                const o2 = { kind, r, parts: [], au: i ? au : [], mt: String(r.mimeType || mt || 'video/webm').split(';')[0] };
                r.ondataavailable = e => { if (e.data && e.data.size) o2.parts.push(e.data); };
                r.onstop = () => { o2.done = true; o2.blob = new Blob(o2.parts, { type: o2.mt }); o2.au.forEach(a => { try { a.stop(); } catch (e) { } }); if (PG && PG.recs === recs && recs.every(x => x.done)) finished(recs); };
                recs.push(o2);
            });
            if (!recs.length) { PG.H.untrack(); if (mic) mic.getTracks().forEach(k => k.stop()); PG.mic = null; sessEnd(PG); return; }
            for (const x of recs) { try { x.r.start(1000); } catch (e) { x.done = true; x.fail = true; } }
            const live = recs.filter(x => !x.fail); if (!live.length) { PG.H.untrack(); if (mic) mic.getTracks().forEach(k => k.stop()); PG.mic = null; sessEnd(PG); return; }
            PG.recs = recs; PG.want2 = two; PG.rec = live; PG.t0 = Date.now(); el.classList.add('ccam-recording'); $('.ccam-rec').setAttribute('aria-label', T('Stop', 'Stopp', 'Parar')); paintPip();
            const tm = $('.ccam-time'); tm.hidden = false; tm.textContent = '0:00';
            PG.clk = setInterval(() => { if (!PG || !PG.rec) return; const s = Math.floor((Date.now() - PG.t0) / 1000); tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 180) recStop(); }, 250);
        }
        function finished(recs) {
            if (!PG) return;
            PG.stamp = '';
            PG.outs = recs.filter(x => !x.fail && x.blob && x.blob.size).map(x => ({ kind: x.kind, blob: x.blob, mt: x.mt, url: '' }));
            PG.H.untrack(); if (PG.mic) { PG.mic.getTracks().forEach(k => k.stop()); PG.mic = null; } sessEnd(PG);
            if (!PG.outs.length) { again(); return; }
            review();
        }
        function sessEnd(p) { if (p && p.sess) { p.sess = false; try { window.LowiMicSession.end(); } catch (e) { } } }
        function recStop() { if (!PG || !PG.rec) return; clearInterval(PG.clk); const rs = PG.rec; PG.rec = null; el.classList.remove('ccam-recording'); $('.ccam-rec').setAttribute('aria-label', T('Record', 'Aufnehmen', 'Grabar')); $('.ccam-time').hidden = true; rs.forEach(x => { try { x.r.stop(); } catch (e) { } }); }
        function show(i) {
            const x = PG.outs[i]; if (!x) return; PG.cur = i;
            if (!x.url) x.url = URL.createObjectURL(x.blob);
            PG.blob = x.blob; PG.mt = x.mt; PG.url = x.url;
            const out = $('.ccam-out'); out.src = x.url; try { out.play().catch(() => { }); } catch (e) { }
            el.querySelectorAll('.ccam-w').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === x.kind)));
            el.classList.toggle('ccam-wide', x.kind === 'h');
        }
        function review() {
            if (!PG) return;
            const rv = $('.ccam-review'); rv.hidden = false; el.classList.add('ccam-reviewing');
            stopCam(); if (PG.H) { PG.H.detach(); PG.H = null; } paintPip();
            const two = PG.outs.length > 1, files = two && navigator.canShare && W.File;
            $('.ccam-which').hidden = !two; $('.ccam-onlyv').hidden = !(PG.want2 && !two);
            $('.ccam-share').hidden = !(navigator.canShare && W.File);
            const both = $('.ccam-both'); both.hidden = !two; both.textContent = files ? T('Share both', 'Beide teilen', 'Compartir los dos') : T('Save both', 'Beide speichern', 'Guardar los dos');
            const wl = $('.ccam-words'), rec = PG.words.filter(w => w.ms >= 0);
            wl.hidden = !rec.length; wl.querySelector('ol').innerHTML = rec.map(w => '<li class="' + (w.to === 'other' ? 'ccam-w-other' : '') + '"><time>' + Math.floor(w.ms / 60000) + ':' + String(Math.floor(w.ms / 1000) % 60).padStart(2, '0') + '</time> ' + esc(w.text) + '</li>').join('');
            show(0);
        }
        const fileName = x => 'lowispike-' + (PG.stamp || (PG.stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'))) + (PG.outs.length > 1 ? (x.kind === 'h' ? '-wide' : '-vertical') : '') + (/mp4/.test(x.mt) ? '.mp4' : '.webm');
        function saveOne(x) { if (!x.url) x.url = URL.createObjectURL(x.blob); const a = D.createElement('a'); a.href = x.url; a.download = fileName(x); D.body.appendChild(a); a.click(); a.remove(); }
        function save() { saveOne(PG.outs[PG.cur]); }
        function shareFiles(xs) { try { const fs = xs.map(x => new File([x.blob], fileName(x), { type: x.mt })); if (navigator.canShare && navigator.canShare({ files: fs })) navigator.share({ files: fs }).catch(() => { }); else xs.forEach((x, i) => setTimeout(() => saveOne(x), i * 400)); } catch (e) { xs.forEach((x, i) => setTimeout(() => saveOne(x), i * 400)); } }
        function share() { shareFiles([PG.outs[PG.cur]]); }
        function again() { const rv = $('.ccam-review'), out = $('.ccam-out'); try { out.pause(); } catch (e) { } out.removeAttribute('src'); rv.hidden = true; el.classList.remove('ccam-reviewing', 'ccam-wide'); (PG.outs || []).forEach(x => { if (x.url) URL.revokeObjectURL(x.url); }); PG.outs = []; PG.url = ''; PG.blob = null; cam(); }
        /* one step back: the video -> the camera; the camera -> where you came from */
        function back() { if (!PG) return; if (!setEl.hidden) { closeSet(); return; } if (PG.rec) { recStop(); return; } if (el.classList.contains('ccam-reviewing')) { again(); return; } close(); }
        el.addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return;
            if (b.classList.contains('ccam-back') || b.classList.contains('ccam-set-back')) back();
            else if (b.classList.contains('ccam-gear')) openSet();
            else if (b.dataset.dual) { set(DUAL_KEY, b.dataset.dual); paintSet(); }
            else if (b.dataset.q) { const was = quality(); set(Q_KEY, b.dataset.q); paintSet(); if (was !== quality()) cam(); }
            else if (b.classList.contains('ccam-pip')) { set(PIP_KEY, get(PIP_KEY) === '0' ? '1' : '0'); paintPip(); }
            else if (b.classList.contains('ccam-w')) { const i = PG.outs.findIndex(x => x.kind === b.dataset.k); if (i >= 0) show(i); }
            else if (b.classList.contains('ccam-both')) shareFiles(PG.outs.slice());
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
        clearInterval(p.clk); try { if (p.rec) p.rec.forEach(x => x.r.stop()); } catch (e) { } if (p.sr) { try { p.sr.onend = null; p.sr.abort(); } catch (e) { } p.sr = null; }
        if (p.stream) p.stream.getTracks().forEach(k => k.stop()); if (p.mic) p.mic.getTracks().forEach(k => k.stop()); if (p.sess) { p.sess = false; try { W.LowiMicSession.end(); } catch (e) { } }
        if (p.H) p.H.detach(); (p.outs || []).forEach(x => { if (x.url) URL.revokeObjectURL(x.url); });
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
