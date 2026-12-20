/* LOWiSPIKE real 3D body world (task 'real 3D body world you can move like VR'). Source of truth for the look:
   /home/sprite/.lowispike/VISUAL-MASTER.md. Home: the top of Home becomes a window into a 360 bloodstream; the herb sits
   inside a see-through glowing cell membrane and the world turns around it (drag sideways). Tap the window or the 3D button
   for the full-screen world: drag/swipe to orbit, pinch to zoom, turn the phone (gyro button, iOS asks on tap), tap a body
   place to fly there. three.js is vendored (vendor/three-0.160.1.module.min.js), lazy-loaded, cached by sw.js.
   Falls back to the existing 2D look without WebGL, with prefers-reduced-motion or Save-Data. One WebGL context only:
   the same canvas moves between the Home window and the full-screen view. API for other builds: window.LowiWorld3D. */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : globalThis, D = W.document;
    if (W.LowiWorld3D) return;

    const THREE_FILE = 'vendor/three-0.160.1.module.min.js', SCENE_FILE = 'body-world-3d-scene.js', GYRO_KEY = 'lowi.world3d.gyro';
    const PLACES = [
        { id: 'gut', hue: '#2ef8b6', name: ['Gut', 'Darm', 'Intestino'], line: ['Where your food is taken in.', 'Hier wird deine Nahrung aufgenommen.', 'Aquí se absorbe tu comida.'] },
        { id: 'liver', hue: '#e78631', name: ['Liver', 'Leber', 'Hígado'], line: ['Your store room and filter.', 'Dein Speicher und Filter.', 'Tu almacén y filtro.'] },
        { id: 'pancreas', hue: '#f8ea40', name: ['Pancreas', 'Bauchspeicheldrüse', 'Páncreas'], line: ['This is where insulin is made.', 'Hier wird Insulin gemacht.', 'Aquí se produce la insulina.'] },
        { id: 'muscles', hue: '#9feb25', name: ['Muscles', 'Muskeln', 'Músculos'], line: ['Moving wakes them up.', 'Bewegung macht sie wach.', 'El movimiento los despierta.'] },
        { id: 'heart', hue: '#f14770', name: ['Heart', 'Herz', 'Corazón'], line: ['The beat of your bloodstream.', 'Der Takt deiner Blutbahn.', 'El ritmo de tu torrente.'] },
        { id: 'brain', hue: '#1cf7f9', name: ['Brain', 'Gehirn', 'Cerebro'], line: ['Mission control.', 'Die Kommandozentrale.', 'El centro de mando.'] }
    ];
    const COPY = {
        open: ['Open your body world in 3D', 'Deine Körperwelt in 3D öffnen', 'Abrir tu mundo corporal en 3D'],
        title: ['Your bloodstream', 'Deine Blutbahn', 'Tu torrente'],
        hint: ['Drag to look around · pinch to zoom', 'Ziehen zum Umsehen · Zwei Finger zum Zoomen', 'Arrastra para mirar · pellizca para zoom'],
        close: ['Close', 'Schließen', 'Cerrar'],
        gyroAsk: ['Use motion', 'Bewegung nutzen', 'Usar movimiento'],
        gyroOn: ['Motion on', 'Bewegung an', 'Movimiento activo'],
        gyroOff: ['Motion off', 'Bewegung aus', 'Movimiento apagado'],
        gyroNo: ['No motion sensor here', 'Kein Bewegungssensor', 'Sin sensor de movimiento'],
        gyroDenied: ['Motion not allowed. Touch still works.', 'Bewegung nicht erlaubt. Ziehen geht weiter.', 'Movimiento no permitido. El toque sigue.'],
        back: ['Back to your cell', 'Zurück zur Zelle', 'Volver a tu célula'],
        trip: ['Open journey', 'Reise ansehen', 'Ver viaje'],
        places: ['Body places', 'Körperorte', 'Lugares del cuerpo'],
        cell: ['Your cell', 'Deine Zelle', 'Tu célula'],
        cellLine: ['It glows brighter the more your sun fills today.', 'Sie leuchtet heller, je voller deine Sonne heute ist.', 'Brilla más cuanto más se llena tu sol hoy.']
    };
    const LI = { en: 0, de: 1, es: 2 };
    const lang = () => { try { return (W.LowiLang.get() || 'de').slice(0, 2); } catch (e) { return ((D && D.documentElement.lang) || 'de').slice(0, 2); } };
    const tr = (k, l) => { const a = COPY[k]; return a ? a[LI[l || lang()] == null ? 1 : LI[l || lang()]] : k; };
    const placeText = (p, f, l) => p[f][LI[l || lang()] == null ? 1 : LI[l || lang()]];

    /* ---------- pure helpers (tested) ---------- */
    function shouldUse3D(env) {
        env = env || {};
        if (!env.webgl) return { ok: false, why: 'no-webgl' };
        if (env.reduced) return { ok: false, why: 'reduced-motion' };
        if (env.saveData) return { ok: false, why: 'save-data' };
        if (env.disabled) return { ok: false, why: 'off' };
        return { ok: true, why: '' };
    }
    /* 29 Nov 2026: Android phones draw the world at 1.25x (sharp enough on a phone, far less work for the GPU), small or 2 GB ones at 1x */
    function dprCap(env) { env = env || {}; if (env.android) return (env.mem && env.mem <= 2) ? 1 : 1.25; const small = (env.w || 400) < 380 || (env.mem && env.mem <= 2); return small ? 1.5 : 2; }
    function wrapDeg(d) { d = ((d + 180) % 360 + 360) % 360 - 180; return d; }
    function gyroAngles(e, base) {
        if (!e || (e.beta == null && e.gamma == null)) return null;
        const b = base || {};
        const useAlpha = e.alpha != null && b.alpha != null;
        const yawDeg = useAlpha ? wrapDeg(e.alpha - b.alpha) : -((e.gamma || 0) - (b.gamma || 0));
        const pitchDeg = Math.max(-70, Math.min(70, (e.beta || 0) - (b.beta || 0)));
        return { yaw: yawDeg * Math.PI / 180, pitch: -pitchDeg * Math.PI / 180 * 0.8 };
    }
    function gyroKind(env) {
        env = env || {};
        if (!env.touch) return 'none';
        if (env.needsPermission) return 'ask';
        if (env.hasEvent) return 'plain';
        return 'none';
    }
    function pinchFactor(d0, d1) { if (!(d0 > 0) || !(d1 > 0)) return 1; return Math.max(0.5, Math.min(2, d0 / d1)); }
    /* 3D button spot: a size x size round tap target, as close to pref as it can get inside area without touching any
       obstacle (rect {l,t,r,b} or circle {cx,cy,rad}). Phones: the header's right end belongs to the avatar + theme switch. */
    function clearOf(cx, cy, half, o, gap) {
        if (o.rad != null) return Math.hypot(cx - o.cx, cy - o.cy) >= o.rad + half + gap;
        return cx + half + gap <= o.l || cx - half - gap >= o.r || cy + half + gap <= o.t || cy - half - gap >= o.b;
    }
    function pickSpot(o) {
        o = o || {}; const a = o.area, size = o.size || 44, half = size / 2, gap = o.gap == null ? 2 : o.gap, step = o.step || 2, obs = o.obstacles || [], pref = o.pref;
        if (!a || !pref) return null;
        let best = null, bd = Infinity;
        for (let y = a.t + half; y <= a.b - half; y += step) for (let x = a.l + half; x <= a.r - half; x += step) {
            const d = Math.hypot(x - pref.x, y - pref.y); if (d >= bd) continue;
            if (obs.every(ob => clearOf(x, y, half, ob, gap))) { best = { x, y }; bd = d; }
        }
        return best;
    }
    /* Oct 17 (E-man: "I fly out, fly out, fly out ... and the app just restarts, I'm back in a bubble"): when the phone takes the
       3D world's graphics away (iOS does that to a page that asks too much of the GPU), the world used to give up for good and Home
       fell back to the flat bubble. Now it waits for the graphics to come back and carries on where Misty was. It only gives up when
       they stay away (LOST.WAIT, counted only while the app is on screen) or keep going away (more than LOST.MAX times in LOST.SPAN). */
    const LOST = { WAIT: 12000, MAX: 4, SPAN: 120000 };
    function lostPolicy(times, now) { const recent = (times || []).filter(t => now - t < LOST.SPAN); return recent.length > LOST.MAX ? 'fallback' : 'wait'; }
    const core = { PLACES, COPY, shouldUse3D, dprCap, gyroAngles, gyroKind, wrapDeg, pinchFactor, pickSpot, LOST, lostPolicy, THREE_FILE, SCENE_FILE };
    if (typeof module !== 'undefined' && module.exports) module.exports = core;
    if (!D || !D.createElement || typeof W.requestAnimationFrame !== 'function') { W.LowiWorld3D = core; return; }

    /* ---------- environment ---------- */
    const H = D.documentElement;
    const me = D.currentScript || D.querySelector('script[src*="body-world-3d.js"]');
    const ver = (me && /[?&]v=([^&]+)/.exec(me.getAttribute('src') || '') || [])[1] || '';
    const q = ver ? '?v=' + ver : '';
    /* the test context is handed back at once (a phone only keeps a few, and an abandoned one holds GPU memory until it is collected) */
    function hasWebGL() { try { const c = D.createElement('canvas'), g = W.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')); try { const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { } return !!g; } catch (e) { return false; } }
    const mqReduce = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    function env() { return { webgl: hasWebGL(), reduced: mqReduce.matches, saveData: !!(navigator.connection && navigator.connection.saveData), disabled: /[?&]no3d\b/.test(location.search), mem: +(navigator.deviceMemory || 0), w: W.innerWidth || 400, android: /Android/i.test(navigator.userAgent || '') }; }
    const themeNow = () => (H.dataset.theme === 'light' ? 'light' : H.hasAttribute('data-black') ? 'black' : 'dark'); /* Nov 5: Dark = true black (true-black.js) */
    const isTouch = () => ('ontouchstart' in W) || (navigator.maxTouchPoints || 0) > 0;

    if (!D.getElementById('bw3Css')) {
        const l = D.createElement('link'); l.id = 'bw3Css'; l.rel = 'stylesheet';
        l.href = me ? me.getAttribute('src').replace('body-world-3d.js', 'body-world-3d.css') : 'body-world-3d.css';
        D.head.appendChild(l);
    }

    const api = Object.assign({}, core, { ready: false, state: 'idle', why: '', fps: () => (world ? world.fps() : 0), look: () => (world && world.beaconLook ? world.beaconLook() : null), feelLook: () => (world && world.feelLook ? world.feelLook() : null), open, close, flyTo: id => { if (flyHome(id)) return; open(); setTimeout(() => go(id), 50); }, setGlow: g => { glowOverride = g; if (world) world.setGlow(g); }, places: () => PLACES.slice(),
        THREE: null, scene: null, camera: null, renderer: null, hub: null, regions: [],
        isOpen: () => !!full,
        /* One world (Oct 15): Home's own VR / motion button drives the same gyro as the full window */
        gyro: { kind: () => gyroKind(gyroEnv()), on: () => gyroOn, tap: b => gyroTap(b), paint: (b, s) => paintGyro(b, s || (gyroOn ? 'on' : 'off')) },
        homeAway: () => homeAway(),
        setPull: k => { api.pull = k > 0 ? k : 1; if (world && world.setPull) world.setPull(mode === 'home' ? api.pull : 1); }, pull: 1,
        hold: false, /* spirit-world.js sets this while it zooms past Home's widest view */
        projectPlace: id => (world && world.project ? world.project(id) : null),
        onDrawn: fn => (world && world.onDrawn ? world.onDrawn(fn) : null), picture: () => canvas,
        onFrame: fn => { if (typeof fn !== 'function') return () => {}; if (world) return world.onFrame(fn); pendingFrames.add(fn); let off = null; const t = { off: () => { pendingFrames.delete(fn); if (off) off(); } }; t.bind = o => { off = o; }; pendingBind.set(fn, t); return t.off; } });
    const pendingFrames = new Set(), pendingBind = new Map();
    W.LowiWorld3D = api;

    let world = null, canvas = null, loading = null, stage = null, full = null, mode = 'home', glowOverride = null, visibleHome = true, io = null;

    /* ---------- loading ---------- */
    function load() {
        if (loading) return loading;
        api.state = 'loading';
        loading = Promise.all([import('./' + THREE_FILE + q), import('./' + SCENE_FILE + q)]).then(([THREE, S]) => {
            canvas = D.createElement('canvas'); canvas.className = 'bw3-canvas'; canvas.setAttribute('aria-hidden', 'true');
            canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ctxLost(); });
            canvas.addEventListener('webglcontextrestored', () => ctxBack());
            world = S.createWorld(THREE, canvas, { places: PLACES, small: W.innerWidth < 380, dprCap: dprCap({ w: W.innerWidth, mem: navigator.deviceMemory, android: /Android/i.test(navigator.userAgent || '') }), theme: themeNow(), inBack: () => mode === 'back', shouldRender, onFrameError,
                /* Oct 28 2026 item 29: faded behind steady Community = rest (1x1 buffer, canvas hidden, no blur filter kept) */
                rest: backFaded, idle: () => moveStill(), onRest: r => { try { canvas.classList.toggle('bw3-rest', !!r); } catch (e) { } } });
            Object.assign(api, { THREE, scene: world.scene, camera: world.camera, renderer: world.renderer, hub: world.hub, regions: world.regions, rig: world.rig, memU: world.memU || null });
            pendingFrames.forEach(fn => { const t = pendingBind.get(fn); const off = world.onFrame(fn); if (t) t.bind(off); }); pendingFrames.clear(); pendingBind.clear();
            if (api.painter && world.setPainter) world.setPainter(api.painter);
            api.ready = true; api.state = 'ready'; H.classList.add('bw3-ready');
            try { W.dispatchEvent(new CustomEvent('lowi:world3d-ready', { detail: api })); } catch (e) {}
            syncGlow();
            return world;
        }).catch(err => { console.warn('3D world unavailable', err && err.message); fail('load'); return null; });
        return loading;
    }
    /* Oct 24: the Oct 23 veil that faded body places behind Home bubbles is gone (see body-world-3d-scene.js placesLook) */
    api.placesLook = () => (world && world.placesLook ? world.placesLook() : null);
    api.cosmosLook = () => (world && world.cosmosLook ? world.cosmosLook() : null);
    /* Dec 6 2026: Home's stream picture (home-stream.js) tells the world how much of the bloodstream it covers, 0 to 1 */
    /* 6 Dec 2026 (Emmanuel: "when I click on my companion ... where's the game?"): the stream ride (stream-ride.js) borrows the one
       WebGL canvas. lend(host) moves the canvas into the ride's own layer and the world stops drawing; Home's layout never moves it
       back while it is lent (mountHome, attachHome, backdrop). unlend() puts it back where it belongs and the world draws again in
       the same moment. One canvas, one renderer, one GPU context for Home and the ride. */
    let lent = null;
    /* 10 Dec 2026 (Home in the game): stay = the canvas is lent where it is. On Home it already fills the screen, under Home's own
       look (the mood's tint and veil, the season's rim: world-mood, season.css); the ride only draws into it and lays its controls
       over it, so not one pixel changes when she takes the stream or comes home. */
    api.lend = function (host, o) {
        if (lent || !host || !world || !canvas || !world.lend || api.state !== 'ready' || api.lost) return null;
        const l = world.lend(true); if (!l) return null;
        const stay = !!(o && o.stay && canvas.parentElement);
        lent = { parent: canvas.parentElement, next: canvas.nextSibling, host: stay ? null : host, stay };
        if (!stay) host.appendChild(canvas); H.classList.add('bw3-lent');
        return { renderer: world.renderer, canvas, THREE: api.THREE, size: l.size };
    };
    api.unlend = function () {
        if (!lent) return false;
        const l = lent; lent = null; H.classList.remove('bw3-lent');
        if (!world || !canvas) return false;
        if (l.stay && canvas.isConnected) { world.lend(false); return true; }
        if (mode === 'back' && back && back.isConnected) back.appendChild(canvas);
        else if (stage && stage.isConnected) { stage.insertBefore(canvas, stage.firstChild); stage.classList.add('bw3-live'); }
        else if (l.parent && l.parent.isConnected) l.parent.insertBefore(canvas, l.next && l.next.parentNode === l.parent ? l.next : null);
        world.lend(false);
        return true;
    };
    api.lent = () => !!lent;
    api.setCover = k => { if (world && world.setCover) world.setCover(k); };
    /* 10 Dec 2026: Home in the game (stream-ride.js): the ride's world may draw Home's background each frame (scene setPainter) */
    api.setPainter = fn => { api.painter = typeof fn === 'function' ? fn : null; if (world && world.setPainter) world.setPainter(api.painter); };
    /* 6 Dec 2026: the world's own galaxy, drawn for the stream ride and Home's window (body-world-3d-scene.js skyDraw); warmSky builds
       it and readies its graphics in a quiet moment, as warmLater does, so the first view of it never stalls a frame */
    api.sky = (cam, target, t) => !!(world && world.sky && api.state === 'ready' && !api.lost && world.sky(cam, target, t));
    api.skyWorlds = () => (world && world.skyWorlds ? world.skyWorlds() : []);
    api.skyAim = dir => !!(world && world.skyAim && world.skyAim(dir));
    api.skyWarm = () => { try { return !!(world && world.warm && world.warm()); } catch (e) { return false; } };
    api.skyReady = () => !!(world && world.warmed);
    api.coverLook = () => (world && world.coverLook ? world.coverLook() : null);
    /* Oct 24 (Emmanuel: "I tried to fly into a world and it crashed"): a frame that throws no longer stops the world (scene frameGuard).
       Here we only count it, so a check (or the next agent) can see it happened: LowiWorld3D.frameErrors / lastFrameError. */
    api.frameErrors = 0; api.lastFrameError = null;
    function onFrameError(e) { api.frameErrors++; api.lastFrameError = e ? { part: e.part, message: e.message, streak: e.streak } : null; }
    /* graphics taken away: keep everything (Misty, the camera, the flight) frozen in place, and pick up again when they come back */
    let lostTimes = [], lostWait = 0, lostSeen = 0;
    function ctxLost() {
        if (!world || api.state === 'fallback') return;
        const now = Date.now(); lostTimes.push(now); lostTimes = lostTimes.filter(t => now - t < LOST.SPAN);
        api.lost = true; api.lostCount = (api.lostCount || 0) + 1; H.classList.add('bw3-lost');
        try { world.stop(); } catch (e) { }
        if (lostPolicy(lostTimes, now) === 'fallback') { fail('context-lost'); return; }
        lostSeen = 0; clearInterval(lostWait);
        /* the browser normally hands the graphics back by itself; ask once more after a moment in case it is waiting to be asked */
        setTimeout(() => { if (api.lost && world && world.renderer && world.renderer.forceContextRestore) { try { world.renderer.forceContextRestore(); } catch (e) { } } }, 1500);
        lostWait = setInterval(() => { if (!api.lost) { clearInterval(lostWait); return; } if (!D.hidden) lostSeen += 500; if (lostSeen >= LOST.WAIT) { clearInterval(lostWait); fail('context-lost'); } }, 500);
    }
    function ctxBack() {
        if (!api.lost) return;
        api.lost = false; clearInterval(lostWait); H.classList.remove('bw3-lost');
        if (!world) return;
        api.restored = (api.restored || 0) + 1;
        /* three.js rebuilds every buffer, texture and shader on its own restore handler (it runs right after this one, in the same
           event), and they upload again with the next draw. So the scene is drawn once at once (no blank or black frame on the way
           back) and the loop picks up where it stopped. */
        try { if (!D.hidden) { world.start(); setTimeout(() => { try { if (world && !api.lost && world.renderOnce) world.renderOnce(); } catch (e) { } }, 0); } } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:world3d-restored', { detail: api })); } catch (e) { }
    }
    function fail(why) {
        api.lost = false; clearInterval(lostWait); H.classList.remove('bw3-lost');
        api.state = 'fallback'; api.why = why; api.ready = false; H.classList.remove('bw3-ready'); H.classList.add('bw3-off');
        /* Nov 5 2026 (Still galaxy): dispose(true) hands every model, material and texture back and gives the graphics context up,
           and the canvas leaves the page wherever it sat (Home's stage or the full-screen #bw3Back), not only hidden */
        try { if (world) api.released = world.dispose(true); } catch (e) {}
        lent = null; H.classList.remove('bw3-lent');
        world = null; Object.assign(api, { scene: null, camera: null, renderer: null, hub: null, regions: [], rig: null, memU: null });
        if (stage) { stage.remove(); stage = null; }
        if (io) { try { io.disconnect(); } catch (e) { } io = null; }
        if (canvas) { try { canvas.remove(); canvas.width = canvas.height = 1; } catch (e) { } canvas = null; }
        if (back) { try { back.remove(); } catch (e) { } back = null; }
        H.classList.remove('wb-on', 'wb-comm', 'wb-home'); mode = 'home';
        D.querySelectorAll('.bw3-home').forEach(e => e.classList.remove('bw3-home'));
        if (full) close();
    }
    function communityOn() { const c = D.getElementById('tab-foryou'); return !c || c.classList.contains('active'); }
    /* Oct 25 heat pass: in steady Community the Room build fades the world canvas out (community-standout.css: html.wb-on.wb-comm,
       not gx-in / gx-out = canvas opacity 0) and shows a still deep-blue space instead. Drawing a canvas nobody can see only heats the
       phone, so while it is fully faded nothing is drawn. Read from the canvas's own style, so it only applies when that CSS is live
       and the fade has finished; the pull-out and the dive home (gx-in / gx-out) are never touched. */
    /* Nov 5 2026 (owner: the Move/gym background "looks animated/live" and glitches on the way back Home): Move is a still page.
       Its own background is opaque (move-bubble.css: true black in Dark, a still dark sky otherwise), so while Move is the open,
       settled page nothing behind it is drawn: no world frames, no camera flight, no drifting motes. The world wakes the moment a
       slide starts, a workout player that uses the world opens (html.mp-world), or the warp runs. Move no longer pulls the camera
       out into the spirit world, so coming back Home has no dive to play: Home is exactly where you left it. */
    function moveStill() {
        /* 29 Nov 2026 (dad's Android got stuck): an opaque full screen over everything (the kitchen, a running workout) is a still page too:
           the world keeps its last picture and stops drawing until it shows again */
        if (H.classList.contains('kg-on') || D.querySelector('#mv-player.on, #mmOv, .gy-card')) return true;
        if (mode !== 'back') return false;
        if (/(^|\s)(gx-in|gx-out|gx-hold|rw-scanworld|mp-world)(\s|$)/.test(H.className)) return false;
        const t = D.querySelector('#main > .tab.active');
        if (!t || t.id !== 'tab-move') return false;
        return !D.querySelector('#main > .tab.lg-in, #main > .tab.lg-out, #main > .tab.lg-peek');
    }
    function backFaded() {
        if (!canvas || !H.classList.contains('wb-comm') || H.classList.contains('gx-in') || H.classList.contains('gx-out')) return false;
        try { return +W.getComputedStyle(canvas).opacity === 0; } catch (e) { return false; }
    }
    function shouldRender() {
        if (D.hidden) return false;
        if (moveStill()) return false;
        if (H.classList.contains('mm-open')) return false;   /* Mirror mode covers the screen: no world frames behind it */
        if (H.classList.contains('stp-open')) return false;
        if (H.classList.contains('sz-open')) return false;
        if ((H.classList.contains("cr-room") || H.classList.contains("rm-view")) && communityOn()) return false;   /* Oct 23 2026: only while Community is the open page. A flag left on behind Home froze Home on the last Community frame (Emmanuel: "stuck on like a frozen page") */   /* 21 Oct: Creation/Affiliates tabs cover it too */   /* 20 Oct (support rooms): the Chat tab covers the screen, so no world frames behind it */  /* "What can I buy here?" covers it too (Oct 18 Cook -> shop crash): no frames re-blurred under its list */
        if (mode === 'full') return !!full;
        if (mode === 'back') return !!(back && back.isConnected) && !backFaded();
        if (!visibleHome || !stage || !stage.isConnected) return false;
        const tab = D.getElementById('spHome'); if (tab && !tab.offsetParent) return false;
        if (D.querySelector(H.classList.contains('wh-on') ? '.sp-world.on, .ht-world.on' : '.r2-ov, .sp-world.on, .ht-world.on')) return false; /* world-first Home: sheets are see-through, the world keeps breathing behind them */
        return true;
    }
    function syncGlow() {
        if (!world) return;
        if (glowOverride != null) { world.setGlow(glowOverride); return; }
        try { const v = W.LowiSun && W.LowiSun.live && W.LowiSun.live(); world.setGlow(v ? 0.35 + 0.65 * (v.ratio || 0) : 0.55); } catch (e) { world.setGlow(0.55); }
        /* Oct 16: an energised trip leaves the world's cells brighter for the rest of the day */
        try { if (world.setTend) world.setTend(W.LowiSun && W.LowiSun.tendedNow ? W.LowiSun.tendedNow() : 0); } catch (e) { }
    }

    /* ---------- pointer: drag, pinch, tap ---------- */
    /* double tap = map zoom: halfway in each time, and back out to the widest view once you're all the way in */
    function zoomTap() {
        const r = world && world.rig; if (!r || r.fly || api.hold) return;
        const nd = r.dist > r.minD * 1.3 ? Math.max(r.minD, r.dist * 0.5) : r.maxD;
        r.fly = { from: { t: r.target.clone(), d: r.dist }, to: { t: r.target.clone(), d: nd }, t: 0, dur: 0.45 }; r.flyYaw = null; r.idle = 0;
    }
    /* Oct 16 (E-man): map gestures. opts.onLong(x, y) fires on a still ~0.5 s press (then no tap follows); opts.onDouble(x, y)
       fires on the second of two quick taps in the same spot (the first tap still did its own thing). */
    /* Oct 17 energy shot: is a finger on Misty's controller right now (misty-pad.js)? */
    function padHeld() { try { return !!(W.LowiPad && W.LowiPad.held && W.LowiPad.held()); } catch (e) { return false; } }
    function padDouble() { try { W.dispatchEvent(new CustomEvent('lowi:pad-double')); } catch (e) { } }
    /* Nov 5 2026, Calm mode level 1+ (galaxy-still.js): the world can't be flown around. Drags, pinches, the mouse wheel, the
       fling after a drag, double taps and taps on a glowing place do nothing; a tap or a long press on Misty still pets her or
       opens her sheet, and every bubble (they are page buttons above the world) works as always. */
    function navOff() { try { const G = W.LowiGalaxyStill; return !!(G && G.navOff && G.navOff()); } catch (e) { return false; } }
    api.navOff = navOff;
    api.calmChanged = function () { try { if (world && world.repaint) world.repaint(); else if (world && world.nudge) world.nudge(); } catch (e) { } };
    function bindGestures(el, onTap, allowPinch, opts) {
        opts = opts || {};
        const pts = new Map(); let start = null, pinch0 = 0, moved = 0, lastX = 0, lastY = 0, vx = 0, vy = 0, lastT = 0, lpT = 0, lpFired = false, lastTap = null, hsDrag = null;
        /* Dec 7 2026 (Emmanuel: "I should be able to swipe ... to see what's on the other side, to the left of me, to the right of me"):
           while Home shows his picture, a one-finger swipe looks round his home (home-stream.js); everywhere else it turns the world */
        const HS = () => { const h = W.LowiHomeStream; return h && h.wants && h.drag && h.release ? h : null; };
        el.addEventListener('pointerdown', e => {
            if (!world) return;
            pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
            try { el.setPointerCapture(e.pointerId); } catch (err) {}
            if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, t: e.timeStamp }; moved = 0; lastX = e.clientX; lastY = e.clientY; vx = vy = 0; lastT = e.timeStamp; hsDrag = null;
                lpFired = false; clearTimeout(lpT);
                if (opts.onLong) { const sx = e.clientX, sy = e.clientY; lpT = setTimeout(() => { if (!start || moved >= 10 || pts.size !== 1 || padHeld()) return; lpFired = true; const r = el.getBoundingClientRect(); try { navigator.vibrate && navigator.vibrate(12); } catch (err) {} opts.onLong(sx - r.left, sy - r.top); }, 520); } }
            if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); clearTimeout(lpT); }
        });
        el.addEventListener('pointermove', e => {
            if (!world || !pts.has(e.pointerId)) return;
            pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (pts.size >= 2 && allowPinch && navOff()) { moved = 99; return; }
            if (pts.size >= 2 && allowPinch) {
                const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
                const pf = pinchFactor(pinch0, d), hz = HS(); /* 9 Dec: on his home a pinch zooms the home itself, never out into the galaxy */
                if (!(hz && hz.zoom && hz.zoom(pf))) world.zoom(pf, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch0 = d; moved = 99; e.preventDefault(); return;
            }
            if (pts.size !== 1) return;
            const dx = e.clientX - lastX, dy = e.clientY - lastY, dt = Math.max(1, e.timeStamp - lastT);
            moved += Math.abs(dx) + Math.abs(dy);
            if (navOff()) { lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp; return; }
            if (hsDrag === null) { const h = HS(); hsDrag = !!(h && h.wants()); }
            if (hsDrag) { const h = HS(); if (h) h.drag(dx, dy); } else world.drag(dx, dy);
            vx = 0.7 * vx + 0.3 * (dx / dt * 16); vy = 0.7 * vy + 0.3 * (dy / dt * 16);
            lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
        });
        const end = e => {
            if (!pts.has(e.pointerId)) return;
            pts.delete(e.pointerId);
            if (pts.size === 0 && start) {
                clearTimeout(lpT);
                if (hsDrag) { const h = HS(), fling = e.timeStamp - lastT < 90; try { if (h) h.release(fling ? vx : 0, fling ? vy : 0); } catch (err) { } }
                if (lpFired) { lpFired = false; }
                else if (moved < 10 && e.type === 'pointerup' && e.timeStamp - start.t < 450) {
                    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
                    const dbl = opts.onDouble && lastTap && e.timeStamp - lastTap.t < 330 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40;
                    /* Oct 17 energy shot: with a finger on Misty's controller, this second finger's taps never warp, pet or toggle the map;
                       two of them ask for her energy shot (misty-turn.js listens). Without the controller held nothing changes. */
                    if (padHeld()) { if (dbl) { lastTap = null; padDouble(); } else lastTap = { x, y, t: e.timeStamp }; }
                    else if (dbl) { lastTap = null; opts.onDouble(x, y); } else { lastTap = { x, y, t: e.timeStamp }; onTap(x, y); }
                }
                else if (world && !hsDrag && e.timeStamp - lastT < 90 && !navOff()) world.release(vx, vy);
                start = null;
            }
        };
        el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
        if (allowPinch) el.addEventListener('wheel', e => { if (!world) return; e.preventDefault(); if (navOff()) return; const wf = e.deltaY > 0 ? 1.08 : 1 / 1.08, hz = HS(); if (!(hz && hz.zoom && hz.zoom(wf))) world.zoom(wf, e.clientX, e.clientY); }, { passive: false });
    }

    /* ---------- gyroscope ---------- */
    let gyroOn = false, gyroBase = null, gyroSeen = false;
    function onOrient(e) {
        if (!gyroOn || !world) return;
        if (e.beta == null && e.gamma == null) return;
        gyroSeen = true;
        if (!gyroBase) gyroBase = { alpha: e.alpha, beta: e.beta, gamma: e.gamma };
        const a = gyroAngles(e, gyroBase); if (a) world.setGyro(a.yaw, a.pitch);
    }
    function gyroEnv() { return { touch: isTouch(), needsPermission: !!(W.DeviceOrientationEvent && typeof W.DeviceOrientationEvent.requestPermission === 'function'), hasEvent: 'DeviceOrientationEvent' in W }; }
    function setGyro(on, btn) {
        gyroOn = on; gyroBase = null;
        try { localStorage.setItem(GYRO_KEY, on ? '1' : '0'); } catch (e) {}
        if (on) { W.addEventListener('deviceorientation', onOrient); gyroSeen = false; setTimeout(() => { if (gyroOn && !gyroSeen && btn) { setGyro(false); paintGyro(btn, 'no'); } }, 2500); }
        else { W.removeEventListener('deviceorientation', onOrient); if (world) world.setGyro(0, 0); }
        if (btn) paintGyro(btn, on ? 'on' : 'off');
    }
    function paintGyro(btn, st) {
        btn.dataset.state = st;
        btn.setAttribute('aria-pressed', String(st === 'on'));
        const tx = st === 'on' ? tr('gyroOn') : st === 'no' ? tr('gyroNo') : st === 'denied' ? tr('gyroDenied') : gyroEnv().needsPermission ? tr('gyroAsk') : tr('gyroOff');
        const sp = btn.querySelector('span');
        /* Home's compact VR button keeps its short name; the full sentence goes to its label and a short hint */
        if (btn.dataset.short) { btn.setAttribute('aria-label', 'VR · ' + tx); if (sp && sp.textContent !== 'VR') sp.textContent = 'VR'; try { W.dispatchEvent(new CustomEvent('lowi:gyro-state', { detail: { state: st, text: tx } })); } catch (e) { } }
        else if (sp) sp.textContent = tx;
    }
    /* One world (Oct 15): on Home a glowing place is travelled to right there, inside Home's own world. No second
       full-screen version: the regions warp runs in place (LowiWorldRegions.travel) and its camera leg comes back here. */
    let homeWarp = false;
    function homeHere() { return !!(world && stage && stage.isConnected && mode === 'home' && !full && H.classList.contains('wh-home') && H.classList.contains('wh-world-live')); }
    function homeAway() { const R = W.LowiWorldRegions, s = R && R.state; return !!(s && !full && (s.busy || (s.cur && s.cur !== 'hub'))); }
    function flyHome(id) {
        if (!homeHere()) return false;
        const R = W.LowiWorldRegions, s = R && R.state;
        /* Oct 16 (E-man): the regions controller asking for the camera leg of the trip it is already running (the World map
           warp back out of a place) gets the camera glide itself, not a second trip that is refused as "busy" (that left the
           camera parked in the old place and Home snapped back to Misty a moment later) */
        if (s && s.ownFly) { world.flyTo(id || null); return true; }
        if (!homeWarp && R && R.travel) { homeWarp = true; try { R.travel(id || 'hub'); } catch (e) { } finally { homeWarp = false; } return true; }
        world.flyTo(id || null); return true;
    }
    function gyroTap(btn) {
        if (gyroOn) { setGyro(false, btn); return; }
        const ge = gyroEnv();
        if (ge.needsPermission) {
            W.DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') setGyro(true, btn); else paintGyro(btn, 'denied'); }).catch(() => paintGyro(btn, 'denied'));
        } else setGyro(true, btn);
    }

    /* ---------- Home window ---------- */
    function homeEls() {
        const home = D.getElementById('spHome'); if (!home) return null;
        const heroes = home.querySelector('.sp-heroes'), top = home.querySelector('.sp-top'), bubble = D.getElementById('spBubble');
        return heroes ? { home, heroes, top, bubble } : null;
    }
    function mountHome() {
        if (api.state === 'fallback') return;
        const els = homeEls(); if (!els) return;
        if (!stage || !stage.isConnected || stage.parentNode !== els.heroes) {
            if (stage) stage.remove();
            stage = D.createElement('div'); stage.className = 'bw3-stage'; stage.id = 'bw3Stage';
            els.heroes.insertBefore(stage, els.heroes.firstChild);
            els.heroes.classList.add('bw3-on'); els.home.classList.add('bw3-home');
            [...els.heroes.children].forEach(c => { if (c !== stage && getComputedStyle(c).position === 'static') c.style.position = 'relative'; });
            /* Home is the world itself: drag orbits, two fingers zoom, tapping a glowing place warps there; tapping empty space does nothing */
            /* Oct 16 (E-man): a tap on Misty pets her (no sheet popping up mid-play); a long press opens her sheet; a double tap zooms */
            bindGestures(stage, (x, y) => { if (!world) return; const id = world.pick(x, y); if (id === 'cell') { try { W.dispatchEvent(new CustomEvent('lowi:misty-pet')); } catch (e) {} } else if (id && !navOff()) api.flyTo(id); }, true,
                { onLong: (x, y) => { if (!world) return; if (world.pick(x, y) === 'cell') { try { W.dispatchEvent(new CustomEvent('lowi:misty-open')); } catch (e) {} } },
                  /* Oct 16: on Home the re-layout resets rig.fly, so a double tap uses Home's own glide (the World map <-> Misty toggle, same as a tap on the stick) */
                  onDouble: (x, y) => { if (!world) return; if (navOff()) return; try { const hs = W.LowiHomeStream; if (hs && hs.wants && hs.wants()) return; } catch (e) { } /* 9 Dec: on his home two taps are the menu (jelly-home.js), never the old zoom out */ const id = world.pick(x, y); if (id && id !== 'cell') return; const H2 = W.LowiWorldHome; if (H2 && H2.toggleZoom) H2.toggleZoom(); else zoomTap(); } });
            if (io) io.disconnect();
            if ('IntersectionObserver' in W) { io = new IntersectionObserver(es => { visibleHome = es.some(x => x.isIntersecting); }, { threshold: 0.01 }); io.observe(stage); }
            if (mode === 'home' && canvas) stage.insertBefore(canvas, stage.firstChild);
            /* Oct 17 (E-man, iPhone screenshot of a flat blue screen while leaving a world): a stage rebuilt around a world that is
               already running must show it at once. The canvas only shows inside .bw3-live (opacity 0 + a 0.6 s fade otherwise), and
               only attachHome added it, so a Home re-render mid-flight left the world invisible over the plain page background. */
            if (canvas && world && api.state === 'ready') stage.classList.add('bw3-live');
            /* 6 Dec 2026: a Home re-render while the stream ride borrows the canvas hands it straight back to the ride */
            if (lent && canvas && lent.host) lent.host.appendChild(canvas);
        }
        if (api.allowFull && els.top && !els.top.querySelector('.bw3-open')) {
            const btn = D.createElement('button'); btn.type = 'button'; btn.className = 'bw3-open'; btn.setAttribute('aria-label', tr('open'));
            btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="3.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3a9 9 0 0 1 0 18" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M18.5 14.6l2.4 1-1 2.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><b>3D</b>';
            btn.addEventListener('click', e => { e.stopPropagation(); open(); });
            els.top.appendChild(btn);
        }
        layoutHome();
    }
    let lastLay = '';
    function layoutHome() {
        const els = homeEls(); if (!els || !stage) return;
        const hr = els.heroes.getBoundingClientRect(), tr0 = els.top ? els.top.getBoundingClientRect() : hr, vw = D.documentElement.clientWidth || W.innerWidth;
        const topOff = Math.round(Math.min(0, tr0.top - hr.top) - 6), left = Math.round(Math.max(-12, -hr.left + 4)), right = Math.round(Math.max(-12, -(vw - hr.right) + 4));
        const key = [topOff, left, right, Math.round(hr.width), Math.round(hr.height)].join(',');
        if (key !== lastLay) { stage.style.top = topOff + 'px'; stage.style.left = left + 'px'; stage.style.right = right + 'px'; stage.style.bottom = '-6px'; lastLay = key; }
        placeOpenBtn(els);
        if (!world || mode !== 'home') return;
        /* travelling inside Home's world (a place or the warp there): keep the camera where the warp put it */
        if (homeAway() || api.hold) { const s0 = stage.getBoundingClientRect(); world.resize(s0.width, s0.height); return; } /* api.hold: the spirit-world zoom (spirit-world.js) owns the distance */
        const sr = stage.getBoundingClientRect(), b = els.bubble && els.bubble.getBoundingClientRect(), bw = els.bubble ? (els.bubble.offsetWidth || 0) : 0;
        world.resize(sr.width, sr.height);
        if (b && b.width) { world.setFocus({ x: b.left + b.width / 2 - sr.left, y: b.top + b.height / 2 - sr.top }); world.setMode('home', { radiusPx: Math.min(sr.height * 0.48, (bw || b.width) * 0.54) }); }
        else { world.setFocus(null); world.setMode('home', { radiusPx: sr.height * 0.36 }); }
    }
    /* keep the 3D button clear of the avatar ring / theme switch (phones): float it to the nearest free spot of the window */
    let lastBtn = '';
    function obstacleOf(el, pad) {
        if (!el || el.hidden || el.classList.contains('tb-off')) return null;
        const q = el.getBoundingClientRect(), w = el.offsetWidth || q.width, h = el.offsetHeight || q.height, p = pad || 0; if (w < 2 || h < 2) return null;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none') return null;
        const cx = q.left + q.width / 2, cy = q.top + q.height / 2; // centre from the box, size without transforms (breathing scale never moves the spot)
        const br = cs.borderTopLeftRadius || '', brPx = parseFloat(br) * (/%/.test(br) ? w / 100 : 1), round = Math.abs(w - h) < 2 && brPx >= w / 2 - 1;
        return round ? { cx, cy, rad: w / 2 + p } : { l: cx - w / 2 - p, t: cy - h / 2 - p, r: cx + w / 2 + p, b: cy + h / 2 + p };
    }
    function scrolledBy(el) { let s = 0; for (let e = el && el.parentElement; e && e !== D.body; e = e.parentElement) s += e.scrollTop || 0; return s + (W.scrollY || 0); }
    function placeOpenBtn(els) {
        const btn = els.top && els.top.querySelector('.bw3-open'); if (!btn || !stage) return;
        if (scrolledBy(els.home) > 2) return;
        const fixed = [D.getElementById('pfBtn'), D.getElementById('tbTheme')].map(e => obstacleOf(e, 5)).filter(Boolean);
        const inRow = [...els.top.children].filter(c => c !== btn).concat([...els.heroes.children].filter(c => c !== stage)).map(e => obstacleOf(e, 0)).filter(Boolean);
        const obs = fixed.concat(inRow), tr0 = els.top.getBoundingClientRect();
        const sr = stage.getBoundingClientRect(), X = n => Math.round(n - tr0.left), Y = n => Math.round(n - tr0.top); // relative to the header: a uniform shift keeps the spot
        const key = [tr0.width, X(sr.left), Y(sr.top), X(sr.right), Y(sr.bottom)].concat(...obs.map(o => o.rad != null ? [X(o.cx), Y(o.cy), Math.round(o.rad)] : [X(o.l), Y(o.t), X(o.r), Y(o.b)])).join(',');
        if (key === lastBtn) return; lastBtn = key;
        btn.classList.remove('bw3-float'); btn.style.left = btn.style.top = '';
        const b = btn.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const box = { l: b.left, r: b.right, t: Math.min(b.top, cy - 22), b: Math.max(b.bottom, cy + 22) };
        const boxClear = o => o.rad != null ? Math.hypot(Math.max(box.l - o.cx, 0, o.cx - box.r), Math.max(box.t - o.cy, 0, o.cy - box.b)) >= o.rad + 2 : (box.r + 2 <= o.l || box.l - 2 >= o.r || box.b + 2 <= o.t || box.t - 2 >= o.b);
        if (fixed.every(boxClear)) return;
        const spot = pickSpot({ area: { l: sr.left + 2, t: sr.top + 2, r: sr.right - 2, b: sr.bottom - 2 }, size: 44, gap: 4, step: 2, pref: { x: cx, y: cy }, obstacles: obs });
        if (!spot) return;
        btn.classList.add('bw3-float');
        btn.style.left = Math.round(spot.x - 22 - tr0.left) + 'px'; btn.style.top = Math.round(spot.y - 22 - tr0.top) + 'px';
    }
    /* ---------- Oct 16 (E-man: "Community is the SAME world, just zoomed out"; "every screen uses the same live wallpaper as Today"):
       when Home is not on screen, the very same canvas moves into #bw3Back, a full-screen layer under every page, and keeps rendering.
       Nothing is rebuilt and the camera stays where it is, so leaving Home (or the pull-out to Community) never cuts or snaps. ---------- */
    let back = null;
    api.backdrop = on => backdrop(on); api.inBack = () => mode === 'back';
    function backdrop(on) {
        if (!world || !canvas || mode === 'full') return false;
        if (on) {
            if (!back || !back.isConnected) {
                back = D.getElementById('bw3Back') || D.createElement('div'); back.id = 'bw3Back'; back.setAttribute('aria-hidden', 'true');
                const app = D.getElementById('app'), main = D.getElementById('main');
                if (app && main && main.parentElement === app) app.insertBefore(back, main); else D.body.insertBefore(back, D.body.firstChild);
            }
            if (!lent && canvas.parentElement !== back) back.appendChild(canvas);
            mode = 'back'; H.classList.add('wb-on');
            world.resize(back.clientWidth || W.innerWidth, back.clientHeight || W.innerHeight); world.start();
            return true;
        }
        if (mode !== 'back') return false;
        H.classList.remove('wb-on', 'wb-comm', 'wb-home');
        if (stage && stage.isConnected) attachHome(); else mode = 'home';
        /* back on Home without the dive (from Cook, Move...): Misty's usual framing */
        if (!H.classList.contains('gx-in')) { try { const WH = W.LowiWorldHome; if (WH && WH.state && WH.state.pull && WH.diveIn) WH.diveIn(); else if (WH && WH.settle) WH.settle(); } catch (e) { } }
        return true;
    }
    function wantBack() {
        if (!world || mode === 'full' || D.hidden) return null;
        if (H.classList.contains('gx-out') || H.classList.contains('gx-in')) return true;   /* the Home <-> Community zoom: the world stays put, the pages fade over it */
        /* Oct 16: the full-screen Scan camera (realm-backdrop.js, html.rw-scanworld) shows the world like Cook and Move, whatever tab lies under it */
        if (H.classList.contains('rw-scanworld')) return true;
        const t = D.querySelector('.tab.active'); if (!t) return null;
        if (t.id !== 'tab-home') return true;
        /* Oct 16 (E-man: Move/Cook -> Home must glide like iPhone home screens): while Home is still sliding in, the world stays the
           fixed wallpaper behind both pages (no world riding in with Home, no page turning black mid-slide); it moves into Home once the slide lands */
        if (mode === 'back' && (t.classList.contains('lg-in') || t.classList.contains('lg-peek'))) return true;
        return false;
    }
    let backQ = 0;
    function syncBack() {
        backQ = 0; const w = wantBack(), t0 = D.querySelector('.tab.active'), t = H.classList.contains('rw-scanworld') ? { id: 'tab-scan' } : t0;
        H.classList.toggle('wb-comm', !!(t && t.id === 'tab-foryou')); const homeIn = !!(w === true && t && t.id === 'tab-home' && !H.classList.contains('gx-in') && !H.classList.contains('gx-out'));
        /* sliding back to Home with the camera still pulled out (Community was visited): the camera dives home WITH the slide, not after it lands */
        /* Oct 21: back from a section with the X is instant: the camera snaps to where Home left it instead of diving in */
        if (homeIn && !H.classList.contains('wb-home')) { try { const WH = W.LowiWorldHome; if (WH && WH.state && WH.state.pull && (W.LowiSections && W.LowiSections.instant) && WH.settle) WH.settle(); else if (WH && WH.state && WH.state.pull && WH.diveIn) WH.diveIn(); } catch (e) { } }
        /* Oct 16 (task 1 rework, E-man: "Cook, Move and Scan share the expanded Community spirit world; Today stays as it is"):
           Community, Cook, Move and Scan, however they are opened, are the live world pulled out past our bubble into the spirit
           world; only Today brings the camera back down into Misty's world (above). Any other page keeps Misty's world. */
        /* Nov 5 2026: Move left the shared spirit world: a still page (moveStill above). Opening it puts the camera back where Home
           left it at once, unseen behind Move's opaque page, so the way back Home is a plain slide with no dive. */
        const REALM = ['tab-foryou', 'tab-shelf', 'tab-scan'];
        const otherIn = !!(w === true && t && t.id !== 'tab-home' && REALM.indexOf(t.id) < 0 && !H.classList.contains('gx-in') && !H.classList.contains('gx-out'));
        /* Oct 21: an instant X / back to Home has no slide, so homeIn above never fires: put the camera back where Home left it now */
        if (w === false && t && t.id === 'tab-home') { try { const WH = W.LowiWorldHome; if (WH && WH.state && WH.state.pull) { if (W.LowiSections && W.LowiSections.instant && WH.settle) WH.settle(); else if (WH.diveIn) WH.diveIn(); } } catch (e) { } }
        if (otherIn) { try { const WH = W.LowiWorldHome; if (WH && WH.state && WH.state.pull) { if (t.id === 'tab-move' && WH.settle) WH.settle(); else if (WH.diveIn) WH.diveIn(); } } catch (e) { } }
        const commIn = !!(w === true && t && REALM.indexOf(t.id) >= 0 && !H.classList.contains('gx-in') && !H.classList.contains('gx-out'));
        if (commIn) { try { const WH = W.LowiWorldHome; if (WH && WH.state && !WH.state.pull && WH.pullOut) WH.pullOut(); } catch (e) { } }
        H.classList.toggle('wb-home', homeIn); if (w === true && mode !== 'back') backdrop(true); else if (w === false && mode === 'back') backdrop(false);
        H.classList.toggle('wb-mvstill', moveStill());
    }
    /* Oct 28 item 29: a resting world (faded behind steady Community) wakes the moment the page or the warp changes, not on its next look */
    api.moveStill = () => moveStill();
    function queueBack() { try { if (world && (world.resting || world.idling) && world.nudge) world.nudge(); } catch (e) { } if (!backQ) backQ = (W.requestAnimationFrame || setTimeout)(syncBack, 0); }
    if (typeof MutationObserver !== 'undefined') {
        const mo = new MutationObserver(queueBack);
        const watchTabs = () => { mo.observe(H, { attributes: true, attributeFilter: ['class'] }); const m = D.getElementById('main'); if (m) mo.observe(m, { attributes: true, attributeFilter: ['class'], subtree: true }); else setTimeout(watchTabs, 300); };
        watchTabs();
    }
    function attachHome() {
        mode = 'home';
        if (!world || !stage) return;
        if (!lent) stage.insertBefore(canvas, stage.firstChild);
        lastLay = ''; layoutHome(); world.start();
        /* 15 Dec 2026 (owner: a glitch for a split second when the app opens; "remove all transitions and animations from when you open
           the app"): the canvas shows from its first drawn frame, at once (no 0.6 s fade, body-world-3d.css); until then the still
           picture of the world waits under it (index.html #lwShellCss), so neither a black frame nor two of her are ever seen */
        if (stage.classList.contains('bw3-live')) return;
        const st = stage, t0 = Date.now(); let off = null, done = false;
        const show = () => { if (done) return; done = true; try { if (off) off(); } catch (e) { } if (st.isConnected) st.classList.add('bw3-live'); };
        /* and only once it looks like the still picture: she is in it (jelly-home.js draws her in the same frame), his picture is whole and
           the galaxy is in its openings (home-stream.js; it does not fade while unseen). With the person's own picture under it that can
           wait up to 4 s (it is the same world); without one (a first start) the world shows after at most 1.5 s, galaxy or not. */
        const herIn = () => { try { const J = W.LowiJellyHome, s = J && J.state ? J.state() : null; return !!(s && s.on && s.body); } catch (e) { return false; } };
        const homeIn = () => { try { const h = W.LowiHomeStream, l = h && h.look ? h.look() : null; return !l || (l.on && l.k >= 0.999 && l.sky >= 0.99); } catch (e) { return true; } };
        const pic = H.classList.contains('lw-poster');
        try { off = world.onDrawn ? world.onDrawn(() => { const late = Date.now() - t0; if ((herIn() && homeIn()) || late > (pic ? 4000 : 1500)) show(); }) : null; } catch (e) { off = null; }
        if (!off) show(); else setTimeout(show, pic ? 5000 : 2500);
    }

    /* ---------- full-screen world ---------- */
    function open() {
        /* Oct 28 2026 slim structure (X-36 deleted): Home already is the world, so the separate full-screen 3D window no longer opens */
        if (!api.allowFull) return false;
        if (api.state === 'fallback') return false;
        if (full) return true;
        mode = 'full';
        const l = lang();
        full = D.createElement('div'); full.className = 'bw3-full'; full.setAttribute('role', 'dialog'); full.setAttribute('aria-modal', 'true'); full.setAttribute('aria-label', tr('title', l));
        const ge = gyroEnv(), gk = gyroKind(ge);
        full.innerHTML = '<div class="bw3-view"></div><div class="bw3-labels"></div>' +
            '<header class="bw3-top"><div><b>' + tr('title', l) + '</b><small>' + tr('hint', l) + '</small></div><button type="button" class="bw3-x" aria-label="' + tr('close', l) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></header>' +
            (gk !== 'none' ? '<button type="button" class="bw3-gyro" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 9c-1.3 2-1.3 4 0 6M21 9c1.3 2 1.3 4 0 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span></span></button>' : '') +
            '<div class="bw3-card" hidden></div>' +
            '<nav class="bw3-chips" aria-label="' + tr('places', l) + '">' + PLACES.map(p => '<button type="button" data-bw3-go="' + p.id + '" style="--h:' + p.hue + '"><i></i>' + placeText(p, 'name', l) + '</button>').join('') + '</nav>' +
            '<div class="bw3-loading" aria-hidden="true"></div>';
        D.body.appendChild(full);
        H.classList.add('bw3-full-open');
        requestAnimationFrame(() => full && full.classList.add('on'));
        const view = full.querySelector('.bw3-view'), labels = full.querySelector('.bw3-labels');
        labels.innerHTML = PLACES.map(p => '<button type="button" class="bw3-lab" data-bw3-go="' + p.id + '" style="--h:' + p.hue + '" tabindex="-1">' + placeText(p, 'name', l) + '</button>').join('');
        full.querySelector('.bw3-x').addEventListener('click', close);
        full.addEventListener('click', e => { const b = e.target.closest('[data-bw3-go]'); if (b) go(b.dataset.bw3Go); const bk = e.target.closest('[data-bw3-back]'); if (bk) go(null); const tp = e.target.closest('[data-bw3-trip]'); if (tp) openTrip(tp.dataset.bw3Trip); });
        const gb = full.querySelector('.bw3-gyro');
        if (gb) { paintGyro(gb, gyroOn ? 'on' : 'off'); gb.addEventListener('click', () => gyroTap(gb)); }
        bindGestures(view, (x, y) => { if (!world) return; const id = world.pick(x, y); if (id === 'cell') showCell(); else if (id) go(id); }, true,
            { onDouble: (x, y) => { if (!world) return; if (navOff()) return; const id = world.pick(x, y); if (!id || id === 'cell') zoomTap(); } });
        D.addEventListener('keydown', onKey);
        load().then(w => {
            if (!w || !full) return;
            full.classList.add('bw3-has');
            view.appendChild(canvas);
            const r = view.getBoundingClientRect(); w.setMode('full'); w.setFocus(null); w.resize(r.width, r.height); w.flyTo(null); syncGlow(); w.start();
            labelLoop();
        });
        return true;
    }
    function close() {
        if (!full) return;
        D.removeEventListener('keydown', onKey);
        const f = full; full = null; f.classList.remove('on');
        H.classList.remove('bw3-full-open');
        setTimeout(() => f.remove(), mqReduce.matches ? 0 : 220);
        if (world) world.flyTo(null);
        if (stage && stage.isConnected) attachHome(); else mode = 'home';
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    let labRaf = 0;
    function labelLoop() {
        if (labRaf) cancelAnimationFrame(labRaf);
        const tick = () => {
            labRaf = 0; if (!full || !world) return;
            full.querySelectorAll('.bw3-lab').forEach(el => {
                const p = world.project(el.dataset.bw3Go);
                if (!p || !p.visible) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; return; }
                el.style.opacity = String(Math.max(0.25, Math.min(1, 9 / (p.dist + 1))));
                el.style.pointerEvents = 'auto';
                el.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px) translate(-50%,-100%)';
            });
            labRaf = requestAnimationFrame(tick);
        };
        labRaf = requestAnimationFrame(tick);
    }
    function go(id) {
        if (!full || !world) return;
        const card = full.querySelector('.bw3-card'), l = lang();
        world.flyTo(id || null);
        full.querySelectorAll('.bw3-chips button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.bw3Go === id)));
        if (!id) { card.hidden = true; return; }
        const p = PLACES.find(x => x.id === id); if (!p) return;
        const hasTrip = !!(W.LowiBodyTrips && typeof W.LowiBodyTrips.open === 'function');
        card.style.setProperty('--h', p.hue);
        card.innerHTML = '<b>' + placeText(p, 'name', l) + '</b><p>' + placeText(p, 'line', l) + '</p><div>' + (hasTrip ? '<button type="button" data-bw3-trip="' + id + '">' + tr('trip', l) + '</button>' : '') + '<button type="button" class="ghost" data-bw3-back>' + tr('back', l) + '</button></div>';
        card.hidden = false;
        if (!mqReduce.matches) { full.style.setProperty('--flash', p.hue); full.classList.remove('bw3-flash'); void full.offsetWidth; full.classList.add('bw3-flash'); }
        try { W.dispatchEvent(new CustomEvent('lowi:world3d-place', { detail: { id } })); } catch (e) {}
    }
    function showCell() {
        if (!full) return; const card = full.querySelector('.bw3-card'), l = lang();
        card.style.setProperty('--h', '#9b87d2');
        card.innerHTML = '<b>' + tr('cell', l) + '</b><p>' + tr('cellLine', l) + '</p><div><button type="button" class="ghost" data-bw3-back>' + tr('back', l) + '</button></div>';
        card.hidden = false;
    }
    function openTrip(id) { try { close(); W.LowiBodyTrips.open(id); } catch (e) {} }

    /* Oct 16 (E-man: Community's background took ~4 s to start moving): once Home has settled, get the spirit world that Community
       pulls out into ready in a quiet moment (built + shaders compiled), so the first pull-out moves from its first frame.
       Waits a few seconds after the world appears and for an idle slot, so Home's own start is not slowed; skipped while hidden. */
    function warmLater() {
        let tries = 0;
        const go = () => {
            if (!world || !world.warm || world.warmed) return;
            if (lent) { setTimeout(go, 3000); return; }   /* never compile the spirit world in the middle of a stream ride */
            if (D.hidden && tries++ < 20) { setTimeout(go, 3000); return; }
            try { world.warm(); api.__warm = true; } catch (e) { }
        };
        setTimeout(() => { if (W.requestIdleCallback) W.requestIdleCallback(go, { timeout: 2500 }); else go(); }, 2500);
    }
    /* ---------- boot ---------- */
    api.release = function (why) { if (api.state === 'fallback') return api.released || null; fail(why || 'still'); return api.released || null; };
    function boot() {
        const e = env(), d = shouldUse3D(e);
        if (!d.ok) { api.state = 'fallback'; api.why = d.why; H.classList.add('bw3-off'); return; }
        mountHome();
        const kick = () => load().then(w => { if (w && mode === 'home') attachHome(); if (w) warmLater(); });
        /* Oct 21 (open instantly): start building the world right away, while the launch screen is still up (it now waits for the
           world, at most 1.5 s), instead of waiting for an idle moment (up to 1.5 s) after the app had already shown a flat Home */
        /* 12 Dec 2026 (rd-launch, the app opens on Community): there the world, three.js and its textures do not load at start at all.
           They load the first time the world is on screen (the companion tab, the Community warp, the full view), with her world's
           still picture behind the stage until it fades in (index.html #lwShellCss), and the two code files are fetched quietly a few
           seconds after the app is ready, so that first open is quick. Opening on the world (or a first start): at once, as before. */
        const homeSeen = () => { const t = D.getElementById('tab-home'); return !t || t.classList.contains('active') || /(^|\s)gx-(hold|in)(\s|$)/.test(H.className) || mode === 'full'; };
        const LL = W.LowiLaunch; let kicked = false;
        const wake = () => { if (kicked) return; kicked = true; kick(); };
        api.wake = wake;
        const coverUp = () => !!(W.LowiBoot && W.LowiBoot.done && !W.LowiBoot.done());
        if (!(LL && LL.start === 'community') || homeSeen()) {
            /* the companion's world as start screen, for someone who has been here before: its still picture is on screen (the launch
               cover, then behind the stage), so the world is built right after the cover lifts instead of competing with it */
            if (LL && LL.known && H.classList.contains('rd-p1') && coverUp()) W.addEventListener('lowi:boot-ready', () => setTimeout(wake, 0), { once: true });
            else setTimeout(wake, 0);
        }
        else {
            const tabEl = D.getElementById('tab-home');
            if (tabEl && W.MutationObserver) { const mo = new MutationObserver(() => { if (kicked) { mo.disconnect(); return; } if (homeSeen()) { mo.disconnect(); wake(); } }); mo.observe(tabEl, { attributes: true, attributeFilter: ['class'] }); mo.observe(H, { attributes: true, attributeFilter: ['class'] }); }
            /* 20 Dec 2026 (chat-first, owner: "if the chat is the first thing that opens, then at least the companion has time to load
               in the background, so that when they switch to the companion, that lag doesn't come"): the app now opens on Community for
               everyone, so her world is no longer left for the first switch. Once the chat has drawn (the cover is gone, two frames,
               a good second and a quiet moment later) the world is built behind it in steps, each in its own quiet moment so typing and scrolling
               stay smooth: the two code files, then the scene with its textures, then ONE picture drawn at Home's size, which is what
               makes the phone ready its graphics programs. After that it does not draw again until her tab is shown (shouldRender;
               behind steady Community the world rests as it always has). Never while the app is in the background (it waits for
               it to come back), never with Save Data or without 3D (shouldUse3D above), and a tap on her tab meanwhile simply
               takes over (wake). LowiWorld3D.warmth: '' | 'wait' | 'code' | 'world' | 'drawn', for a check. */
            api.warmth = 'wait';
            const WARM_AFTER = 1200;   /* ms after the chat's first frames: its own messages and pictures come in first */
            /* a quiet moment: nobody has touched the screen or a key for a good second and no text field has the keyboard (each step
               holds the page for a moment, longest on an older phone, so it never lands under a finger or in the middle of a sentence;
               someone who keeps typing gets the world on their first switch, as before) */
            let lastIn = 0; const IN = ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'keydown'], seen = () => { lastIn = Date.now(); };
            IN.forEach(ev => { try { W.addEventListener(ev, seen, { passive: true, capture: true }); } catch (e) { } });
            const inOff = () => IN.forEach(ev => { try { W.removeEventListener(ev, seen, { capture: true }); } catch (e) { } });
            const typing = () => { try { const a = D.activeElement; return !!(a && a !== D.body && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName || ''))); } catch (e) { return false; } };
            const quiet = (fn, ms) => {
                const go = () => { if (Date.now() - lastIn < 1200 || typing()) { setTimeout(go, 600); return; } if (W.requestIdleCallback) W.requestIdleCallback(() => { if (Date.now() - lastIn < 1200 || typing()) setTimeout(go, 600); else fn(); }, { timeout: ms }); else setTimeout(fn, 60); };
                go();
            };
            const shownNow = fn => { if (!D.hidden) { fn(); return; } const on = () => { if (D.hidden) return; D.removeEventListener('visibilitychange', on); setTimeout(fn, 400); }; D.addEventListener('visibilitychange', on); };
            /* unseen: her tab is not the one shown and the canvas is not on screen (in the hidden tab, or faded out behind Community) */
            const unseen = () => { try { if (homeSeen() || !canvas) return false; if (!canvas.isConnected || !canvas.offsetParent) return true; return +W.getComputedStyle(canvas).opacity === 0; } catch (e) { return false; } };
            const draw1 = () => {
                try {
                    if (world && !api.lost && !lent && !D.hidden && world.warmFrame && !api.warmed1) {
                        const u = unseen();
                        if (u && mode === 'home') world.resize(W.innerWidth, W.innerHeight);
                        api.warmed1 = world.warmFrame(u) || true;
                    }
                } catch (e) { }
                api.warmth = 'drawn'; inOff();
            };
            const pre = () => {
                if (api.state === 'fallback') return;
                if (kicked) { api.warmth = 'world'; inOff(); return; }   /* her tab was opened meanwhile: the world is being built for it */
                api.warmth = 'code';
                Promise.all([import('./' + THREE_FILE + q), import('./' + SCENE_FILE + q)]).then(() => shownNow(() => quiet(() => {
                    api.warmth = 'world';
                    if (api.state === 'fallback') return;
                    wake(); (loading || Promise.resolve(null)).then(w => { if (w) shownNow(() => quiet(draw1, 1500)); });
                }, 1500))).catch(() => { });
            };
            const later = () => (W.requestAnimationFrame || setTimeout)(() => (W.requestAnimationFrame || setTimeout)(() => setTimeout(() => shownNow(() => quiet(pre, 1500)), WARM_AFTER)));
            if (W.LowiBoot && W.LowiBoot.done && W.LowiBoot.done()) later(); else W.addEventListener('lowi:boot-ready', later, { once: true });
        }
        /* only while Home is the page you see (or the Community warp is showing it): behind Community this measured the whole page
           every 1.2 s for a world nobody could see, one of the regular hitches in the spirit world */
        setInterval(() => { if (!kicked && api.state !== 'fallback' && !D.hidden && homeSeen() && !coverUp()) wake(); if (api.state !== 'fallback' && !D.hidden && homeSeen()) { mountHome(); syncGlow(); } }, 1200);
        const reflow = () => { lastLay = ''; if (mode === 'back' && back && world) world.resize(back.clientWidth || W.innerWidth, back.clientHeight || W.innerHeight); else if (mode === 'home') layoutHome(); else if (full && world) { const r = full.querySelector('.bw3-view').getBoundingClientRect(); world.resize(r.width, r.height); } };
        W.addEventListener('resize', reflow);
        /* 9 Dec 2026 ("when I tilt my phone ... it looks squeezed"): an iPhone turned on its side can send its resize before the
           screen has its new shape; measured again once the turn is over, so the picture never keeps the old shape stretched */
        const turned = () => { [60, 250, 600].forEach(ms => setTimeout(reflow, ms)); };
        W.addEventListener('orientationchange', turned);
        try { if (W.screen && W.screen.orientation && W.screen.orientation.addEventListener) W.screen.orientation.addEventListener('change', turned); } catch (e) { }
        try { if (W.visualViewport) W.visualViewport.addEventListener('resize', () => setTimeout(reflow, 60)); } catch (e) { }
        new MutationObserver(() => { if (world) world.setTheme(themeNow()); }).observe(H, { attributes: true, attributeFilter: ['data-theme', 'data-black'] });
        D.addEventListener('visibilitychange', () => { if (D.hidden && world) world.stop(); else if (world && !api.lost) world.start(); });
        if (mqReduce.addEventListener) mqReduce.addEventListener('change', () => { if (mqReduce.matches) fail('reduced-motion'); });
        ['lowi:award', 'lowi:meal-logged'].forEach(n => W.addEventListener(n, () => setTimeout(syncGlow, 300)));
        /* Oct 23 (Eman's screenshot, "There's nothing in my universe"): the bloom ring's zoom-out is the camera pulling back through the
           whole world (1 / the bubbles' scale), never the canvas shrinking into a box (bloom-ring.js no longer scales the 3D stage) */
        W.addEventListener('lowi:bloom-zoom', e => { const d = (e && e.detail) || {}; api.setPull(d.on && d.s > 0 ? 1 / d.s : 1); });
    }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
