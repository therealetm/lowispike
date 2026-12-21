/* friends-aquarium-3d.js, 20 Dec 2026: the companions of the people in your tree swim in the cave, as real bodies.
   The owner, looking at the flat pictures of that morning: "This looks shit? I wanted other companions to be swimming in the cave
   just like the main companion. Like an aquarium full of fishes. Same mechanics as our main companion but not main characters, so
   further away in the cave. But only the ones that are family or friends who've been added to the tree."

   What this file does (who visits and the tap's quiet line: friends-aquarium.js; the rules: friends-aquarium-core.js):
   - each visitor is the SAME creature as your own: cell-jelly-3d.js make() builds its body from its person's shared look (form for
     their level, sign colour, their own shape), and it lives by the same rules: it swims in beats (LowiCellJelly.swimStep), its
     bell points where it swims (jelly-home.js steer, upright, tilt), its front turns where it goes (faceYaw, turnTo), it rests,
     sinks a little and catches itself. No second renderer: there is nothing here that draws a creature;
   - it lives in the same water, in the world's own scene, 12 to 24 away where yours is 6 (core DEPTH, back()): the camera makes it small.
     Always drawn before your companion (render order under hers), never over her;
   - they keep apart and stay off your companion (core school());
   - it hooks in through jelly-home.js's own door for things in her water (LowiJellyHome.props): no scene file is changed;
   - bodies are built one at a time, after Home is up, so the opening is not slowed; a body that left is kept a while, then freed;
   - never more than core max3d() (6, 4 on a small phone, 2 with the power saver); when the world runs clearly slower with them
     than without, the furthest one leaves (guard); reduced motion: they rest in place; nobody in the tree: nothing is built.
   Round 2, the same day, from his phone (they sat dark and brown, half in the rocks, beside her bright body): "Light up the guest
   companion just like the main one. It looks weird. Also make sure they all swimming freely like fishes in aquarium. Moving my
   screen should've shake them. Make sure they don't disappear weirdly even when the game starts have them fly to the side to make
   room for the stream."
   - they glow like her: their light is no longer taken by the water (core fog() softens at most a little), a quiet one is not dimmer;
   - they roam all the open water above the rocks and the stream (core lane(), OPEN): long lazy curves, short pauses, turns;
   - they have their own steady place in the world (an anchor; since 21 Dec 2026 it does not follow the camera, see anchor()), so tilting the phone or looking round
     never makes them jump; a real hard shake of the phone (core jolt(), devicemotion) startles them like fish when you tap the
     glass: they dart apart, then swim on calmly (never with reduced motion, at most once every few seconds);
   - they never pop away: while the stream ride, the menu, a question or the tour needs the middle they swim to the sides (core
     side()) and stay there, smaller and still lit; in the ride they are drawn in the ride's own picture (LowiRideBody is listened
     to, stream-ride.js is not changed) and come back after. Where they do leave (night, typing, another page) they fade in 0.4 s.
   API: window.LowiFriendsAquarium3D = { live(), set(list, onTap, { aside }), at(id), state(), guard(on), startle() } */
(function (W) {
    'use strict';
    const D = W.document;
    if (!D || W.LowiFriendsAquarium3D) return;
    /* the rules (friends-aquarium-core.js) load a few lines after this file: they are taken when the first list comes */
    let C = W.LowiFriendsAquariumCore || null;
    const rules = () => C || (C = W.LowiFriendsAquariumCore || null);
    const H = D.documentElement;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const A = () => W.LowiWorld3D || null, JH = () => W.LowiJellyHome || null, J = () => W.LowiCellJelly || null;
    const RM = () => { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    const saver = () => H.classList.contains('battery-saver') || H.classList.contains('lowi-saver');
    /* your companion's living water is up, and everything a body needs is there */
    function live() {
        try { const a = A(), h = JH(), j = J(); return !!(rules() && a && a.ready && a.THREE && a.scene && a.camera && h && h.props && h.props.add && h.steer && h.tilt && h.upright && j && j.make && j.swimStep && j.faceYaw && j.turnTo && H.classList.contains('aq-on')); } catch (e) { return false; }
    }
    const ORDER0 = 30, KEEP_MS = 90000, BUILD_GAP = 380, FIRST_WAIT = 1200, SPEED = 0.33, WIG = 0.6, FADE = 0.42, RIDE_D = 6, SIDE_SMALL = 0.72, AWAY_S = 6, DRIFT = 5;
    const fish = new Map();   /* id -> one visitor */
    let hooked = false, onTap = null, buildT = 0, firstAt = 0, V = null, unit = { t: 0, v: 0.29 }, herHead = null, herAll = null, herTall = 0;
    let hideT = 0;
    let rideAsk = 0, rideAway = false;
    let asideAsk = false, hush = false, offAt = 0, stepAt = 0, idleRaf = 0, idleT = 0, rideT = 0, lastAsp = 0, hhW0 = 0, inRide = false, clock = 0;
    const AN = { ok: false, q: null, p: null, m: null, away: 0, drift: false }, JS = { avg: null, at: 0 };
    /* the middle is needed (the ride takes her, the menu is open, a question, the tour): they wait at the sides */
    const asideNow = () => asideAsk || inRide || H.classList.contains('lr-on') || H.classList.contains('lr-wait');
    let guardOn = true, budget = 6, base = { n: 0, sum: 0 }, slow = 0, fast = 0, guardT = 0;

    function spec(v) {
        let g = null; try { g = W.LowiCompanionCore && W.LowiCompanionCore.decode ? W.LowiCompanionCore.decode(v.look) : null; } catch (e) { g = null; }
        const P = W.LowiPortrait, j = J(); if (!g || !j) return null;
        let form = 0, sign = '', look = '';
        try { form = P && P.formOf ? P.formOf(g, v.lv) : j.formFor(v.lv); sign = (P && P.signOf && P.signOf(g)) || ''; look = j.lookKey ? j.lookKey(g) : ''; } catch (e) { }
        return { form: clamp(form | 0, 0, 5), sign, look, key: form + ':' + sign + ':' + look };
    }
    function hook() {
        if (hooked) return true; const h = JH(); if (!h || !h.props || !h.props.add) return false; h.props.add(prop); hooked = true;
        /* the ride draws her through LowiRideBody every frame of its own (jelly-home.js): the visitors are drawn right after her */
        try { const rb = W.LowiRideBody; if (typeof rb === 'function' && !rb.aqVisitors) { const w = function (scene, cam, sp, T) { const r = rb.apply(this, arguments); try { ride(scene, cam); } catch (e) { } return r; }; w.aqVisitors = true; W.LowiRideBody = w; } } catch (e) { }
        try { W.addEventListener('devicemotion', onMotion, { passive: true }); } catch (e) { }
        return true;
    }

    /* who is in the water now. list: [{ id, rel, lv, look, feel }] the nearest kind first (friends-aquarium.js pick()); [] = nobody */
    function set(list, tap, opt) {
        if (!rules()) return;
        asideAsk = !!(opt && opt.aside);
        if (typeof tap === 'function') onTap = tap;
        list = Array.isArray(list) ? list : [];
        const n = Math.min(list.length, budget, C.max3d(W.innerWidth, W.innerHeight, saver()));
        const keep = {}, count = {}, idx = {};
        const now = list.slice(0, n); now.forEach(v => { count[v.rel] = (count[v.rel] || 0) + 1; });
        const asp = (W.innerWidth || 390) / Math.max(1, W.innerHeight || 844);
        now.forEach((v, order) => {
            const sp = spec(v); if (!sp) return;
            const i = idx[v.rel] = (idx[v.rel] == null ? 0 : idx[v.rel] + 1), nk = count[v.rel], f = v.feel || C.feel(v.days);
            let F = fish.get(v.id);
            if (F && F.key !== sp.key) { free(F); fish.delete(v.id); F = null; }   /* it evolved, or its person changed its look */
            if (!F) {
                F = { id: v.id, key: sp.key, sp, body: null, p: null, scr: [0, 0], h: [0, 1, 0], up: [0, 1], face: 0, sw: { v: 0, ph: Math.random() }, mode: 'rest', left: 0.3 + Math.random() * 1.5, k: 0, as: 0, out: false, happy: 0, wig: 0, dart: 0, sur: 0, dv: null, ph: Math.random() * 6.28, hw: 0, hh: 0, gone: 0 };
                F.near = C.back(v.rel, tallOf(sp.form) * unit.v, herTall);
                F.p = C.rest3(v.rel, order, n, asp, f, F.near); F.tgt = F.p.slice();
                fish.set(v.id, F);
            }
            const moved = F.rel !== v.rel || F.i !== i || F.n !== nk || (F.feel && F.feel.state) !== f.state;
            F.rel = v.rel; F.i = i; F.n = nk; F.feel = f; F.order = order; F.out = false; F.gone = 0; F.near = C.back(v.rel, tallOf(sp.form) * unit.v, herTall); F.lane = C.lane(v.rel, i, nk, asp, f, F.near);
            if (moved && F.mode === 'wander') F.tgt = aim(F, herAll);
            keep[v.id] = 1;
        });
        fish.forEach(F => { if (!keep[F.id] && !F.out) { F.out = true; F.gone = Date.now(); } });
        /* they fade frame by frame (step()); where no frame comes at all (the page is in the background) whoever left is put out of
           sight for sure a moment later */
        let leaving = false; fish.forEach(F => { if (F.out && F.body && F.body.group.visible) leaving = true; });
        if (leaving && !hideT) hideT = W.setTimeout(() => { hideT = 0; if (performance.now() - stepAt < 300) return; fish.forEach(F => { if (F.out && F.body) { F.body.group.visible = false; F.k = 0; } }); shown = 0; fish.forEach(F => { if (!F.out && F.body && F.body.group.visible) shown++; }); }, 1200);
        if (fish.size) { hook(); if (!firstAt) firstAt = Date.now(); pump(); idleOn(); }
    }
    function free(F) { try { if (F.body) { const g = F.body.group; if (g.parent) g.parent.remove(g); F.body.dispose(); } } catch (e) { } F.body = null; }
    /* one body at a time, between frames, the nearest first: building one takes a few frames' worth of work on a phone */
    function pump() {
        if (buildT) return;
        buildT = W.setTimeout(() => {
            buildT = 0;
            /* a body that left a while ago is given back */
            fish.forEach(F => { if (F.out && F.gone && Date.now() - F.gone > KEEP_MS) { free(F); fish.delete(F.id); } });
            let next = null; fish.forEach(F => { if (!F.body && !F.out && (!next || F.order < next.order)) next = F; });
            if (!next) { let waiting = false; fish.forEach(F => { if (F.out) waiting = true; }); if (waiting) { buildT = W.setTimeout(() => { buildT = 0; pump(); }, KEEP_MS / 3); } return; }
            let up = false; try { up = live() && !D.hidden && !!JH().px(); } catch (e) { up = false; }   /* her own body first */
            if (up && Date.now() - firstAt >= FIRST_WAIT) { let any = false; fish.forEach(F => { if (F.body) any = true; }); if (!any) { try { const f0 = +A().fps() || 0; if (f0 > 0) base = { n: 1, sum: f0 }; } catch (e) { } }   /* the world's pace without them */
                try { build(next); } catch (e) { next.out = true; next.gone = 1; } }
            pump();
        }, BUILD_GAP);
    }
    function build(F) {
        const a = A(), T = a.THREE;
        const body = J().make(T, { form: F.sp.form, sign: F.sp.sign, look: F.sp.look, renderOrder: ORDER0 });
        const g = body.group; g.name = 'aq-visitor'; g.userData.calmKeep = true; g.userData.aqVisitor = F.id; g.visible = false;
        /* its light: every part of the body reads one dimmer (cell-jelly-3d.js uDim); the few plain parts (its face, its soft lights,
           its starlight) are faded by their own opacity */
        const dims = [], fixed = [], fresh = [], alphas = [];
        g.traverse(m => {
            const mt = m.material; if (!mt) return;
            if (mt.uniforms) { const u = mt.uniforms.uDim; if (u && dims.indexOf(u) < 0) dims.push(u);
                for (const nm of ['uAlpha', 'uOp']) { const q = mt.uniforms[nm]; if (q && typeof q.value === 'number' && !alphas.some(x => x[0] === q)) alphas.push([q, q.value, q.value]); }
                return; }
            if (typeof mt.opacity !== 'number') return;
            if (m.isPoints || (m.userData && m.userData.op != null)) fresh.push(mt); else fixed.push([mt, mt.opacity]);
        });
        F.dims = dims; F.fixed = fixed; F.fresh = fresh; F.alphas = alphas; F.base = [];
        g.traverse(m => { if (m.isMesh || m.isPoints) F.base.push([m, m.renderOrder - ORDER0]); });
        a.scene.add(g); F.body = body; F.k = 0; idleOn();
    }
    function vecs(T) { return V || (V = { a: new T.Vector3(), x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), e: new T.Vector3(), m: new T.Matrix4(), q: new T.Quaternion(), r: new T.Quaternion(), cq: new T.Quaternion(), fm: new T.Matrix4(), one: new T.Vector3(1, 1, 1) }); }
    /* how big a body unit of hers is drawn (half screen heights per unit, 0.29 unless the screen has no room for her): theirs is the same */
    function unitNow(env) {
        const now = Date.now(); if (now - unit.t < 1000) return unit.v; unit.t = now;
        try { const q = JH().px(), j = J(), hf = env.her && env.her.form, hgt = j.HEIGHT && j.HEIGHT[hf]; if (q && q.h > 0 && hgt > 0) unit.v = clamp(q.h * 2 / Math.max(1, env.vw.r.height) / hgt / env.farScale(env.her.p[2]), 0.12, 0.29); } catch (e) { }
        return unit.v;
    }
    const tallOf = f => { try { const h = J().HEIGHT; return (h && h[f]) || 2; } catch (e) { return 2; } };

    /* ---------- every frame her water is drawn (jelly-home.js calls it at Home; the ride and the quiet moments have their own, below) ---------- */
    function tick(dt, env) {
        if (!fish.size) return;
        const a = A(), T = a && a.THREE; if (!T || !env || !env.vw) return;
        const vw = env.vw, asp = vw.asp, u = unitNow(env), m = a.camera.projectionMatrix.elements;
        lastAsp = asp; hhW0 = C.HER_D / m[5]; hush = false; inRide = false;
        /* the room she fills: her head, and her body round her middle */
        herHead = env.her && env.her.head ? { x: env.her.head[0], y: env.her.head[1], r: env.her.hr } : null;
        herAll = herHead ? [herHead, { x: env.her.p[0], y: env.her.p[1], r: 0.36 * u * tallOf(env.her.form) * env.farScale(env.her.p[2]) }] : null;
        /* her size is known now (or she evolved): everyone keeps as far back as it takes to stay the smaller one */
        const ht = env.her ? +(u * tallOf(env.her.form)).toFixed(3) : 0;
        if (ht > 0 && ht !== herTall) { herTall = ht; fish.forEach(F => { F.near = C.back(F.rel, tallOf(F.sp.form) * u, herTall); F.lane = C.lane(F.rel, F.i, F.n, asp, F.feel, F.near); if (F.p[2] < F.lane.d0) { F.p[2] = F.lane.d0 + (F.lane.d1 - F.lane.d0) * Math.random(); } F.tgt = aim(F, herAll); }); }
        let n = 0; fish.forEach(F => { if (F.body && !F.out) n++; });
        guard(dt, a, n);
        step(dt, { cam: a.camera, asp, scene: a.scene, ride: false, her: herAll });
    }
    /* the ride's own frame (stream-ride.js draws her through LowiRideBody, then its picture): they are in that picture, at its sides */
    function ride(scene, cam) {
        if (!fish.size || !scene || !cam || !rules()) return;
        const now = performance.now(), dt = clamp((now - (rideT || now)) / 1000, 0, 0.1); rideT = now; inRide = true; hush = false;
        /* 21 Dec 2026, the owner: "When on stream the guest companion need to stay in the cave not be on my screen with me." The ride
           begins in the cave (its mode 'home'): there they wait at the sides as before. Once she is out on the stream they are not
           in that picture any more (they fade in 0.4 s, they stayed in the cave) and are back when she comes home. */
        if (now - rideAsk > 250) { rideAsk = now; let md = ''; try { const l = W.LowiStreamRide && W.LowiStreamRide.look && W.LowiStreamRide.look(); md = (l && l.ride && l.ride.mode) || ''; } catch (e) { md = ''; } rideAway = !!md && md !== 'home'; }
        step(dt, { cam, asp: cam.aspect || lastAsp || 0.46, scene, ride: true, her: null });
    }
    /* no frame of her water and none of the ride (the ride is being made, the menu, a page over Home): they still finish what they
       were doing, swimming aside or fading, on a clock of their own; it sleeps when nobody is to be seen */
    function idleOn() { if (!idleRaf && W.requestAnimationFrame) { idleT = 0; idleRaf = W.requestAnimationFrame(idle); } }
    function idle(now) {
        idleRaf = 0;
        let any = false; fish.forEach(F => { if (F.body && (F.body.group.visible || !F.out)) any = true; });
        if (!any) return;
        idleRaf = W.requestAnimationFrame(idle);
        const dt = clamp((now - (idleT || now)) / 1000, 0, 0.1); idleT = now;
        if (performance.now() - stepAt < 140) return;
        const a = A(); if (!a || !a.THREE || !a.camera || !a.scene || !lastAsp) return;
        if (H.classList.contains('lr-on')) return;   /* the ride has them and stands still: so do they */
        inRide = false; rideAway = false;
        /* her water says it is not Home any more (jelly-home.js off()) and nothing needs them at the side: they fade */
        hush = !asideNow() && performance.now() - offAt < 400;
        step(dt, { cam: a.camera, asp: lastAsp, scene: a.scene, ride: false, her: herAll });
    }
    /* their place is in the WORLD, not on the screen (the owner, 21 Dec 2026: "the companions are glued to the screen based on when I
       move, but they should be freely in the world ... the only one that actually moves to the screen when I move around is my own
       companion ... They're doing their own thing"). The anchor is set once where the picture is and then stays: a tilt, the gyro, a
       look round or flying off moves the picture past them like past the rocks. Only when you have looked away from their water
       for AWAY_S seconds do they drift after you, slowly (DRIFT), like fish that wander over; back in the picture they stay again. */
    function anchor(T, cam, dt, calm) {
        const v = vecs(T);
        if (!AN.q) { AN.q = new T.Quaternion(); AN.p = new T.Vector3(); AN.m = new T.Matrix4(); }
        cam.getWorldQuaternion(v.r); cam.getWorldPosition(v.a);
        if (!AN.ok || calm) { AN.q.copy(v.r); AN.p.copy(v.a); AN.ok = true; AN.away = 0; AN.drift = false; }
        else {
            /* the middle of their water, 18 away in front of the anchor: where is it in the picture now? */
            v.x.set(0, 0, -18).applyQuaternion(AN.q).add(AN.p).project(cam);
            const off = Math.max(Math.abs(v.x.x), Math.abs(v.x.y)), behind = v.x.z > 1;
            if (behind || off > 1.15) AN.away += dt; else AN.away = 0;
            if (AN.away > AWAY_S) AN.drift = true; else if (!behind && off < 0.45) AN.drift = false;
            if (AN.drift) { const k = 1 - Math.exp(-dt / DRIFT); AN.q.slerp(v.r, k); AN.p.lerp(v.a, k); }
        }
        AN.m.compose(AN.p, AN.q, v.one);
    }
    /* where it swims next: somewhere in the open water, of a few places the one furthest from where the others are and are going,
       so they spread over the whole picture like fish and do not bunch */
    function aim(F, her) {
        let best = null, bd = -1;
        for (let k = 0; k < 4; k++) {
            const t = C.target3(F.lane, null, her, F.hw); let near = 9;
            fish.forEach(O => { if (O === F || !O.body || O.out) return; near = Math.min(near, Math.hypot(t[0] - O.p[0], t[1] - O.p[1]), O.tgt ? Math.hypot(t[0] - O.tgt[0], t[1] - O.tgt[1]) : 9); });
            if (near > bd) { bd = near; best = t; }
        }
        return best;
    }
    function step(dt, cx) {
        const a = A(), T = a.THREE, v = vecs(T), cam = cx.cam, asp = cx.asp, m = cam.projectionMatrix.elements, calm = RM(), j = J(), jh = JH();
        /* fading and making room go by the real clock, so they take their 0.4 s on a slow phone too (dt is capped per frame) */
        const nowT = performance.now(), real = clamp((nowT - (stepAt || nowT)) / 1000, 0, 0.5); stepAt = nowT; clock += dt;
        cam.updateMatrixWorld(); cam.getWorldPosition(v.e);
        if (cx.ride) { v.fm.copy(cam.matrixWorld); cam.getWorldQuaternion(v.cq); AN.ok = false; }
        else { anchor(T, cam, dt, calm); v.fm.copy(AN.m); v.cq.copy(AN.q); }
        const u = unit.v, hhW = hhW0 || C.HER_D / m[5], aside = asideNow(), her = aside ? null : cx.her;
        const list = []; fish.forEach(F => { if (F.body && !F.out) list.push(F); });
        list.sort((x, y) => x.order - y.order);
        const push = calm ? null : C.school(list.map(F => ({ p: F.p, r: Math.max(F.hw, F.hh * 0.85) || 0.08 })), her, dt);
        let n = 0;
        fish.forEach(F => {
            if (!F.body) return;
            const g = F.body.group, f = F.feel || C.feel(null), p = F.p, L = F.lane;
            const gone = F.out || hush || (cx.ride && rideAway);
            F.k = calm ? (gone ? 0 : 1) : clamp(F.k + (gone ? -1 : 1) * real / FADE, 0, 1);
            if (gone && F.k <= 0) { if (g.visible) g.visible = false; return; }
            if (g.parent !== cx.scene) cx.scene.add(g);   /* the ride's picture while it runs, her water again after */
            F.as = calm ? (aside ? 1 : 0) : clamp(F.as + (aside ? 1 : -1) * real * 1.6, 0, 1);
            const persp = C.HER_D / Math.max(C.HER_D, p[2]), far = Math.pow(persp, 0.6), slow = f.still ? 0.45 : 1 - 0.5 * f.slow;
            let pulse = 0, turnX = 0;
            F.happy = Math.max(0, F.happy - dt); F.wig = Math.max(0, F.wig - dt); F.sur = Math.max(0, F.sur - dt);
            const li = list.indexOf(F), sd = aside ? C.side(li < 0 ? F.order : li, Math.max(1, list.length), asp, F.hw) : null;
            if (calm) { F.h = [0, 1, 0]; if (sd) { p[0] = sd[0]; p[1] = sd[1]; } else if (F.mode === 'aside') { const r = C.rest3(F.rel, F.order, list.length, asp, f, F.near); p[0] = r[0]; p[1] = r[1]; } F.mode = sd ? 'aside' : 'rest'; }
            else {
                let dir = null, want = 0, boost = 1, rate = 0.7;
                if (sd) {
                    /* to its place at the side, briskly; there it hovers */
                    if (F.mode !== 'aside') { F.mode = 'aside'; F.dart = 0; }
                    const dx = sd[0] - p[0], dy = sd[1] + 0.012 * Math.sin(clock * 0.9 + F.ph) - p[1], dist = Math.hypot(dx, dy);
                    if (dist > 0.035) { dir = [dx / dist, dy / dist, 0]; want = clamp(0.35 + dist * 1.6, 0.35, 1); boost = 2.6; rate = 4; }
                    else { want = 0.1; p[0] += dx * Math.min(1, dt * 1.5); p[1] += dy * Math.min(1, dt * 1.5); }
                } else {
                    if (F.mode === 'aside') { F.mode = 'wander'; F.tgt = aim(F, her); F.left = 9 + Math.random() * 8; }   /* the middle is free again: back into the open water */
                    if (F.dart > 0) {
                        /* startled: a quick dart away from the others, then calm again */
                        F.dart -= dt; dir = F.dv; want = 1; boost = 2.8; rate = 10;
                        if (F.dart <= 0) { F.mode = 'wander'; F.tgt = aim(F, her); F.left = 8 + Math.random() * 8; }
                    } else {
                        F.left -= dt;
                        const dx = F.tgt[0] - p[0], dy = F.tgt[1] - p[1], dz = (F.tgt[2] - p[2]) / hhW * persp, dist = Math.hypot(dx, dy, dz);
                        if (F.mode === 'wander' && (dist < 0.06 || F.left <= 0)) {
                            /* there: mostly straight on to somewhere else in the open water, now and then a short pause first */
                            if (Math.random() < 0.3) { F.mode = 'rest'; F.left = 0.8 + Math.random() * 1.8; }
                            else { F.tgt = aim(F, her); F.left = 9 + Math.random() * 9; }
                        } else if (F.mode !== 'wander' && F.left <= 0) { F.mode = 'wander'; F.tgt = aim(F, her); F.left = 9 + Math.random() * 9; }
                        if (F.mode === 'wander' && F.happy <= 0 && dist > 1e-3) {
                            /* a lazy curve: it never heads dead straight for the place */
                            const w = 0.55 * Math.sin(clock * 0.45 + F.ph) * clamp(dist * 4, 0, 1), c = Math.cos(w), s = Math.sin(w);
                            dir = [(dx * c - dy * s) / dist, (dx * s + dy * c) / dist, dz / dist]; want = clamp(0.2 + dist * 0.5, 0.2, 0.5) * slow; rate = 1.1;
                        }
                    }
                }
                pulse = j.swimStep(F.sw, dt, want);
                const h0 = F.h[0];
                F.h = jh.steer(F.h, dir || [0, 1, 0], dt * rate);
                turnX = (h0 - F.h[0]) / Math.max(dt, 1e-3);
                const sp = F.sw.v * SPEED * far * boost * (dir ? 1 : 0.4);
                p[0] += F.h[0] * sp * dt; p[1] += F.h[1] * sp * dt - (dir || sd ? 0 : 0.012 * far * dt); p[2] = clamp(p[2] + F.h[2] * sp * dt / persp * hhW, L.d0, L.d1);
                const ps = push && li >= 0 && push[li]; if (ps) { p[0] += ps[0]; p[1] += ps[1]; }
                /* the open water has edges: nobody leaves the picture, nobody goes down into the rocks */
                const ex = Math.max(0.1, asp - (sd ? 0.01 : 0.02 + F.hw));   /* its whole body stays in the picture */ p[0] = clamp(p[0], -ex, ex); p[1] = clamp(p[1], C.OPEN.y0 - 0.03, C.OPEN.y1 + 0.08);
            }
            /* where it is: through the camera's own projection, like her (jelly-home.js place()), only further away. In the ride's
               picture it is drawn near and small instead of far, which looks the same */
            const d = p[2], dd = cx.ride ? RIDE_D : d;
            v.a.set(dd * (p[0] / asp + m[8]) / m[0], dd * (p[1] + m[9]) / m[5], -dd).applyMatrix4(v.fm); g.position.copy(v.a);
            const ease = F.k * F.k * (3 - 2 * F.k), ea = F.as * F.as * (3 - 2 * F.as), small = 1 - (1 - SIDE_SMALL) * ea;
            g.scale.setScalar(u * C.HER_D / d * dd / m[5] * small * (0.6 + 0.4 * ease) * (F.wig > 0 ? 1 + 0.07 * Math.abs(Math.sin((WIG - F.wig) * 11)) * F.wig / WIG : 1));
            /* where it shows on the screen (for a touch, and its line) */
            v.a.project(cam); F.scr[0] = v.a.x * asp; F.scr[1] = v.a.y;
            /* its bell where it swims, never end-on, never head down; its front where it goes, yours after a touch */
            const moving = !calm && F.sw.v > 0.05;
            const seen = jh.upright([F.h[0], F.h[1], -F.h[2]]), tl = jh.tilt(seen, F.up, calm ? 0 : dt); F.up = tl.up;
            let ax = tl.a;
            if (F.wig > 0) { const w = Math.sin((WIG - F.wig) * 22) * 0.3 * F.wig / WIG, c = Math.cos(w), s = Math.sin(w); ax = [ax[0] * c - ax[1] * s, ax[0] * s + ax[1] * c, ax[2]]; }
            const fy = moving && F.happy <= 0 ? j.faceYaw(ax, seen) : 0;
            F.face = j.turnTo(F.face, F.happy > 0 || fy == null ? 0 : clamp(fy, -0.6, 0.6), dt * (F.happy > 0 ? 9 : 3));
            v.y.set(ax[0], ax[1], ax[2]).normalize();
            v.z.set(0, 0, 1).addScaledVector(v.y, -v.y.z); if (v.z.lengthSq() < 0.02) { v.z.set(0, ax[2] > 0 ? -1 : 1, 0); v.z.addScaledVector(v.y, -v.z.dot(v.y)); } v.z.normalize();
            v.x.crossVectors(v.y, v.z).normalize(); v.m.makeBasis(v.x, v.y, v.z); v.q.setFromRotationMatrix(v.m);
            if (F.face) { v.r.setFromAxisAngle(v.a.set(0, 1, 0), F.face); v.q.multiply(v.r); }
            g.quaternion.copy(v.cq).multiply(v.q);
            /* the far ones first, everyone under her (she is drawn at 70) */
            const ro = ORDER0 + (5 - Math.min(5, F.order)) * 2; if (F.ro !== ro) { F.ro = ro; for (const b of F.base) b[0].renderOrder = ro + b[1]; }
            if (!g.visible) g.visible = true;
            F.body.update(calm ? 0 : dt, { pulse, speed: clamp(F.sw.v / 1.5, 0, 1), vel: [clamp(turnX * 0.25, -0.6, 0.6), 0, 0], sleep: 0, dim: 0, mood: F.sur > 0 ? 'surprised' : F.happy > 0 ? 'happy' : f.still ? 'sleepy' : undefined, eye: v.e });
            /* cell-jelly-3d.js orders the things circling it round 70 every frame: back under her */
            for (const b of F.base) { const r0 = b[0].renderOrder; if (r0 > ro + 2 || r0 < ro - 2) b[0].renderOrder = ro + clamp(r0 - ORDER0, -0.4, 1); }
            /* its light is its own, like hers: the water only softens it a little with distance. Arriving and leaving it fades */
            const light = (1 - C.fog(d)) * (0.35 + 0.65 * ease);
            for (const q of F.dims) q.value = light;
            for (const q of F.alphas) { if (q[0].value !== q[2]) q[1] = q[0].value; q[2] = q[0].value = q[1] * ease; }
            for (const q of F.fixed) q[0].opacity = q[1] * ease;
            for (const q of F.fresh) q.opacity *= ease;
            const sz = C.size3(tallOf(F.sp.form) * u, d, small); F.hw = sz.w; F.hh = sz.h;
            n++;
        });
        shown = n;
    }
    let shown = 0;
    /* her water is not drawn as Home just now (jelly-home.js says so every such frame). They are not put out here any more: at the
       side they stay, anywhere else they fade (idle()) */
    function off() { offAt = performance.now(); idleOn(); }
    /* a hard shake of the phone: like fish when you tap the glass, they dart apart, then swim on. Never with reduced motion, never
       while they wait at the side */
    function startle() {
        if (RM() || asideNow() || hush) return false;
        const list = []; fish.forEach(F => { if (F.body && !F.out && F.k > 0.5) list.push(F); }); if (!list.length) return false;
        let cx = 0, cy = 0; list.forEach(F => { cx += F.p[0]; cy += F.p[1]; }); cx /= list.length; cy /= list.length;
        list.forEach((F, i) => {
            let dx = F.p[0] - cx, dy = F.p[1] - cy; const d = Math.hypot(dx, dy);
            if (d < 0.02) { const an = Math.random() * 6.283; dx = Math.cos(an); dy = Math.sin(an); } else { dx /= d; dy /= d; }
            const an = (Math.random() - 0.5) * 0.9, c = Math.cos(an), s = Math.sin(an);
            F.dv = [dx * c - dy * s, dx * s + dy * c, 0]; F.dart = 0.45 + Math.random() * 0.25; F.sur = 1.4; F.happy = 0; F.mode = 'dart';
        });
        return true;
    }
    function onMotion(e) {
        if (!shown || D.hidden || !rules()) return;
        const q = e && ((e.acceleration && e.acceleration.x != null && e.acceleration) || e.accelerationIncludingGravity); if (!q) return;
        if (C.jolt(JS, [+q.x, +q.y, +q.z], Date.now())) startle();
    }
    /* the world clearly slower with them than it was without (a weak phone): the furthest one leaves, down to one. The world's own
       frame rate without visitors is the measure, so a phone that is slow anyway keeps its visitors */
    function guard(dt, a, n) {
        guardT += dt; if (guardT < 3) return; guardT = 0;
        let fps = 0; try { fps = +a.fps() || 0; } catch (e) { fps = 0; } if (!(fps > 0)) return;
        if (!n) return;
        if (!guardOn) return;
        const b0 = base.n ? base.sum / base.n : 60;
        if (fps < Math.min(50, b0 * 0.78)) { fast = 0; if (++slow >= 2 && budget > 1 && n > 1) { slow = 0; budget = n - 1; let far = null; fish.forEach(F => { if (!F.out && (!far || F.order > far.order)) far = F; }); if (far) { far.out = true; far.gone = Date.now(); } } }
        else { slow = 0; if (fps >= 56 && ++fast >= 10 && budget < C.MAX3D) { fast = 0; budget++; try { W.dispatchEvent(new W.CustomEvent('lowi:aquarium-room')); } catch (e) { } } }
    }
    /* a touch: p in px. The nearest one under the finger, never one behind her head */
    function which(x, y, vw) {
        const H2 = vw.r.height / 2, fx = ((x - vw.r.left) / vw.r.width * 2 - 1) * vw.asp, fy = 1 - (y - vw.r.top) / vw.r.height * 2;
        if (asideNow() || hush) return '';   /* waiting at the side they are not to be touched */
        const list = []; fish.forEach(F => { if (F.body && !F.out && F.k > 0.5 && F.body.group.visible) list.push({ id: F.id, p: [F.scr[0], F.scr[1], F.p[2]], hw: F.hw, hh: F.hh }); });
        return C.hit3(list, fx, fy, herHead, 22 / Math.max(1, H2));
    }
    function at(id) {
        const F = fish.get(id), a = A(); if (!F || !F.body || F.out || !a || !a.renderer) return null;
        try { const r = a.renderer.domElement.getBoundingClientRect(), asp = r.width / Math.max(1, r.height), p = F.scr; return { x: r.left + (p[0] / asp + 1) / 2 * r.width, y: r.top + (1 - p[1]) / 2 * r.height, hw: F.hw * r.height / 2, hh: F.hh * r.height / 2 }; } catch (e) { return null; }
    }
    const prop = {
        tick, off,
        hit: (x, y, vw) => !!which(x, y, vw),
        tap: (x, y, vw) => {
            const id = which(x, y, vw), F = id && fish.get(id); if (!F) return;
            /* like her after a touch: a wiggle, its face to you, happy for a moment (a very quiet one only looks) */
            if (!(F.feel && F.feel.still) && !RM()) { F.wig = WIG; F.happy = 2.4; }
            try { if (onTap) onTap(id, at(id)); } catch (e) { }
        }
    };
    W.LowiFriendsAquarium3D = {
        live, set, at, startle, guard: on => { guardOn = on !== false; if (!guardOn) budget = 6; },
        state: () => { const who = []; fish.forEach(F => { const q = F.body && !F.out ? at(F.id) : null; who.push({ id: F.id, rel: F.rel, form: F.sp.form, sign: F.sp.sign, built: !!F.body, out: F.out, k: +F.k.toFixed(2), mode: F.mode, as: +F.as.toFixed(2), where: F.body && F.body.group.parent ? (F.body.group.parent === (A() && A().scene) ? 'home' : 'ride') : '', light: F.dims && F.dims.length ? +F.dims[0].value.toFixed(2) : null, p: F.p.map(x => +x.toFixed(3)), px: q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.hw * 2), h: Math.round(q.hh * 2) }, order: F.body && F.base.length ? +F.base[0][0].renderOrder.toFixed(2) : null }); }); return { live: live(), hooked, shown, budget, n: fish.size, aside: asideNow(), hush, who }; }
    };
})(window);
