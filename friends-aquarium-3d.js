/* friends-aquarium-3d.js, 20 Dec 2026: the companions of the people in your tree swim in the cave, as real bodies.
   The owner, looking at the flat pictures of that morning: "This looks shit? I wanted other companions to be swimming in the cave
   just like the main companion. Like an aquarium full of fishes. Same mechanics as our main companion but not main characters, so
   further away in the cave. But only the ones that are family or friends who've been added to the tree."

   What this file does (who visits and the tap's quiet line: friends-aquarium.js; the rules: friends-aquarium-core.js):
   - each visitor is the SAME creature as your own: cell-jelly-3d.js make() builds its body from its person's shared look (form for
     their level, sign colour, their own shape), and it lives by the same rules: it swims in beats (LowiCellJelly.swimStep), its
     bell points where it swims (jelly-home.js steer, upright, tilt), its front turns where it goes (faceYaw, turnTo), it rests,
     sinks a little and catches itself. No second renderer: there is nothing here that draws a creature;
   - it lives in the same water, in the world's own scene, 12 to 24 away where yours is 6 (core DEPTH, back()): the camera makes it small,
     the water takes its light (core fog()). Always drawn before your companion (render order under hers), never over her;
   - they keep to their lanes, keep apart and stay off your companion's head (core lane(), school());
   - it hooks in through jelly-home.js's own door for things in her water (LowiJellyHome.props): no scene file is changed. When
     you look round, they keep their place in the world and swim back into the picture, as she does;
   - bodies are built one at a time, after Home is up, so the opening is not slowed; a body that left is kept a while, then freed;
   - never more than core max3d() (6, 4 on a small phone, 2 with the power saver); when the world runs clearly slower with them
     than without, the furthest one leaves (guard); reduced motion: they rest in place; nobody in the tree: nothing is built.
   API: window.LowiFriendsAquarium3D = { live(), set(list, onTap), at(id), state(), guard(on) } */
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
    const ORDER0 = 30, KEEP_MS = 90000, BUILD_GAP = 380, FIRST_WAIT = 1200, SPEED = 0.33, WIG = 0.6;
    const fish = new Map();   /* id -> one visitor */
    const SLOTS = [];         /* their places in her water: jelly-home.js turns every thing's p with the view */
    let hooked = false, onTap = null, buildT = 0, firstAt = 0, V = null, unit = { t: 0, v: 0.29 }, herHead = null, herAll = null, herTall = 0;
    let hideT = 0;
    let guardOn = true, budget = 6, base = { n: 0, sum: 0 }, slow = 0, fast = 0, guardT = 0;

    function spec(v) {
        let g = null; try { g = W.LowiCompanionCore && W.LowiCompanionCore.decode ? W.LowiCompanionCore.decode(v.look) : null; } catch (e) { g = null; }
        const P = W.LowiPortrait, j = J(); if (!g || !j) return null;
        let form = 0, sign = '', look = '';
        try { form = P && P.formOf ? P.formOf(g, v.lv) : j.formFor(v.lv); sign = (P && P.signOf && P.signOf(g)) || ''; look = j.lookKey ? j.lookKey(g) : ''; } catch (e) { }
        return { form: clamp(form | 0, 0, 5), sign, look, key: form + ':' + sign + ':' + look };
    }
    function slot() { for (const s of SLOTS) if (!s.used) { s.used = true; return s; } const s = { p: [0, 0, 0], used: true, tick: function () { } }; SLOTS.push(s); try { JH().props.add(s); } catch (e) { } return s; }
    function hook() { if (hooked) return true; const h = JH(); if (!h || !h.props || !h.props.add) return false; h.props.add(prop); hooked = true; return true; }

    /* who is in the water now. list: [{ id, rel, lv, look, feel }] the nearest kind first (friends-aquarium.js pick()); [] = nobody */
    function set(list, tap) {
        if (!rules()) return;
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
                F = { id: v.id, key: sp.key, sp, body: null, slot: slot(), h: [0, 1, 0], up: [0, 1], face: 0, sw: { v: 0, ph: Math.random() }, mode: 'rest', left: 1 + Math.random() * 3, k: 0, out: false, happy: 0, wig: 0, hw: 0, hh: 0, gone: 0 };
                F.near = C.back(v.rel, tallOf(sp.form) * unit.v, herTall);
                F.slot.p = C.rest3(v.rel, i, nk, asp, f, F.near); F.tgt = F.slot.p.slice();
                fish.set(v.id, F);
            }
            const moved = F.rel !== v.rel || F.i !== i || F.n !== nk || (F.feel && F.feel.state) !== f.state;
            F.rel = v.rel; F.i = i; F.n = nk; F.feel = f; F.order = order; F.out = false; F.gone = 0; F.near = C.back(v.rel, tallOf(sp.form) * unit.v, herTall); F.lane = C.lane(v.rel, i, nk, asp, f, F.near);
            if (moved && F.mode === 'wander') F.tgt = C.target3(F.lane);
            keep[v.id] = 1;
        });
        fish.forEach(F => { if (!keep[F.id] && !F.out) { F.out = true; F.gone = Date.now(); } });
        /* they fade into the dark frame by frame; where her water is not drawn any more (another tab, another world) no frame comes,
           so whoever left is put out of sight for sure a moment later */
        let leaving = false; fish.forEach(F => { if (F.out && F.body && F.body.group.visible) leaving = true; });
        if (leaving && !hideT) hideT = W.setTimeout(() => { hideT = 0; fish.forEach(F => { if (F.out && F.body) { F.body.group.visible = false; F.k = 0; } }); shown = 0; fish.forEach(F => { if (!F.out && F.body && F.body.group.visible) shown++; }); }, 900);
        if (fish.size) { hook(); if (!firstAt) firstAt = Date.now(); pump(); }
    }
    function free(F) { try { if (F.body) F.body.dispose(); } catch (e) { } F.body = null; if (F.slot) F.slot.used = false; }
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
        const dims = [], fixed = [], fresh = [];
        g.traverse(m => {
            const mt = m.material; if (!mt) return;
            if (mt.uniforms) { const u = mt.uniforms.uDim; if (u && dims.indexOf(u) < 0) dims.push(u); return; }
            if (typeof mt.opacity !== 'number') return;
            if (m.isPoints || (m.userData && m.userData.op != null)) fresh.push(mt); else fixed.push([mt, mt.opacity]);
        });
        F.dims = dims; F.fixed = fixed; F.fresh = fresh; F.base = [];
        g.traverse(m => { if (m.isMesh || m.isPoints) F.base.push([m, m.renderOrder - ORDER0]); });
        a.scene.add(g); F.body = body; F.k = 0;
    }
    function vecs(T) { return V || (V = { a: new T.Vector3(), x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), e: new T.Vector3(), m: new T.Matrix4(), q: new T.Quaternion(), r: new T.Quaternion(), cq: new T.Quaternion() }); }
    /* how big a body unit of hers is drawn (half screen heights per unit, 0.29 unless the screen has no room for her): theirs is the same */
    function unitNow(env) {
        const now = Date.now(); if (now - unit.t < 1000) return unit.v; unit.t = now;
        try { const q = JH().px(), j = J(), hf = env.her && env.her.form, hgt = j.HEIGHT && j.HEIGHT[hf]; if (q && q.h > 0 && hgt > 0) unit.v = clamp(q.h * 2 / Math.max(1, env.vw.r.height) / hgt / env.farScale(env.her.p[2]), 0.12, 0.29); } catch (e) { }
        return unit.v;
    }
    const tallOf = f => { try { const h = J().HEIGHT; return (h && h[f]) || 2; } catch (e) { return 2; } };

    /* ---------- every frame her water is drawn (jelly-home.js calls it; not during the ride, not away from Home) ---------- */
    function tick(dt, env) {
        if (!fish.size) return;
        const a = A(), T = a && a.THREE; if (!T || !env || !env.vw) return;
        const cam = a.camera, v = vecs(T), vw = env.vw, asp = vw.asp, m = cam.projectionMatrix.elements, calm = RM(), j = J(), jh = JH();
        cam.updateMatrixWorld(); cam.getWorldQuaternion(v.cq); cam.getWorldPosition(v.e);
        const u = unitNow(env), S0 = u * C.HER_D / m[5], hhW = C.HER_D / m[5];
        /* the room she fills: her head, and her body round her middle */
        herHead = env.her && env.her.head ? { x: env.her.head[0], y: env.her.head[1], r: env.her.hr } : null;
        herAll = herHead ? [herHead, { x: env.her.p[0], y: env.her.p[1], r: 0.36 * u * tallOf(env.her.form) * env.farScale(env.her.p[2]) }] : null;
        /* her size is known now (or she evolved): everyone keeps as far back as it takes to stay the smaller one */
        const ht = env.her ? +(u * tallOf(env.her.form)).toFixed(3) : 0;
        if (ht > 0 && ht !== herTall) { herTall = ht; fish.forEach(F => { F.near = C.back(F.rel, tallOf(F.sp.form) * u, herTall); F.lane = C.lane(F.rel, F.i, F.n, asp, F.feel, F.near); if (F.slot.p[2] < F.lane.d0) { F.slot.p[2] = F.lane.d0 + (F.lane.d1 - F.lane.d0) * Math.random(); } F.tgt = C.target3(F.lane, null, herAll, F.hw); }); }
        const list = []; fish.forEach(F => { if (F.body && !F.out) list.push(F); });
        const push = calm ? null : C.school(list.map(F => ({ p: F.slot.p, r: F.hw || 0.08 })), herAll, dt);
        guard(dt, a, list.length);
        let n = 0;
        fish.forEach(F => {
            if (!F.body) return;
            const g = F.body.group, f = F.feel || C.feel(null), p = F.slot.p, L = F.lane;
            F.k = calm ? (F.out ? 0 : 1) : clamp(F.k + (F.out ? -1 : 1) * dt * 1.6, 0, 1);
            if (F.out && F.k <= 0) { if (g.visible) g.visible = false; return; }
            const persp = C.HER_D / Math.max(C.HER_D, p[2]);
            let pulse = 0, turnX = 0;
            F.happy = Math.max(0, F.happy - dt); F.wig = Math.max(0, F.wig - dt);
            if (!calm && !f.still) {
                F.left -= dt;
                const dx = F.tgt[0] - p[0], dy = F.tgt[1] - p[1], dz = (F.tgt[2] - p[2]) / hhW * persp, dist = Math.hypot(dx, dy, dz);
                if (F.mode === 'wander' && (dist < 0.05 || F.left <= 0)) { F.mode = 'rest'; F.left = 2 + Math.random() * 5; }
                else if (F.mode === 'rest' && (F.left <= 0 || p[1] < L.y0 - 0.06)) { F.mode = 'wander'; F.tgt = C.target3(L, null, herAll, F.hw); F.left = 10 + Math.random() * 9; }
                const go = F.mode === 'wander' && F.happy <= 0, want = go ? clamp(0.14 + dist * 0.5, 0.14, 0.45) * (1 - 0.6 * f.slow) : 0;
                pulse = j.swimStep(F.sw, dt, want);
                const h0 = F.h[0];
                F.h = jh.steer(F.h, go && dist > 1e-3 ? [dx / dist, dy / dist, dz / dist] : [0, 1, 0], dt * (go ? 1.3 : 0.7));
                turnX = (h0 - F.h[0]) / Math.max(dt, 1e-3);
                const sp = F.sw.v * SPEED * persp * (go ? 1 : 0.35);
                p[0] += F.h[0] * sp * dt; p[1] += F.h[1] * sp * dt - (go ? 0 : 0.022 * persp * dt); p[2] = clamp(p[2] + F.h[2] * sp * dt / persp * hhW, L.d0 - 1, L.d1 + 1);
                const ps = push && push[list.indexOf(F)]; if (ps) { p[0] += ps[0]; p[1] += ps[1]; }
                /* looked away from: once it is well out of the picture it comes back in from that side */
                if (Math.abs(p[0]) > asp + 0.6) p[0] = Math.sign(p[0]) * (asp + 0.4);
                p[1] = clamp(p[1], -0.5, 0.78);
            } else if (calm && !f.still) { F.h = [0, 1, 0]; }
            else { F.h = [0, 1, 0]; pulse = 0; const r = C.rest3(F.rel, F.i, F.n, asp, f, F.near); p[1] += (r[1] - p[1]) * Math.min(1, dt * 0.5); }   /* very quiet: it rests near the floor */
            /* where it is: through the camera's own projection, like her (jelly-home.js place()), only further away */
            const d = p[2];
            v.a.set(d * (p[0] / asp + m[8]) / m[0], d * (p[1] + m[9]) / m[5], -d).applyMatrix4(cam.matrixWorld); g.position.copy(v.a);
            const ease = F.k * F.k * (3 - 2 * F.k);
            g.scale.setScalar(S0 * (0.55 + 0.45 * ease) * (F.wig > 0 ? 1 + 0.07 * Math.abs(Math.sin((WIG - F.wig) * 11)) * F.wig / WIG : 1));
            /* its bell where it swims, never end-on, never head down; its front where it goes, yours after a touch */
            const moving = !calm && !f.still && F.sw.v > 0.05;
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
            F.body.update(calm ? 0 : dt, { pulse, speed: clamp(F.sw.v / 1.5, 0, 1), vel: [clamp(turnX * 0.25, -0.6, 0.6), 0, 0], sleep: f.still ? 1 : 0.5 * f.slow, dim: 0, mood: F.happy > 0 ? 'happy' : f.still ? 'sleepy' : undefined, eye: v.e });
            /* cell-jelly-3d.js orders the things circling it round 70 every frame: back under her */
            for (const b of F.base) { const r0 = b[0].renderOrder; if (r0 > ro + 2 || r0 < ro - 2) b[0].renderOrder = ro + clamp(r0 - ORDER0, -0.4, 1); }
            /* the water takes its light: further is dimmer, a quiet one dimmer still; arriving, it comes out of the dark */
            const light = (1 - C.fog(d, f)) * ease;
            for (const q of F.dims) q.value *= light;
            for (const q of F.fixed) q[0].opacity = q[1] * light;
            for (const q of F.fresh) q.opacity *= ease * (0.5 + 0.5 * light);
            const sz = C.size3(tallOf(F.sp.form) * u, d, 1); F.hw = sz.w; F.hh = sz.h;
            n++;
        });
        shown = n;
    }
    let shown = 0;
    function off() { fish.forEach(F => { if (F.body && F.body.group.visible) F.body.group.visible = false; }); shown = 0; }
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
        const list = []; fish.forEach(F => { if (F.body && !F.out && F.k > 0.5 && F.body.group.visible) list.push({ id: F.id, p: F.slot.p, hw: F.hw, hh: F.hh }); });
        return C.hit3(list, fx, fy, herHead, 22 / Math.max(1, H2));
    }
    function at(id) {
        const F = fish.get(id), a = A(); if (!F || !F.body || F.out || !a || !a.renderer) return null;
        try { const r = a.renderer.domElement.getBoundingClientRect(), asp = r.width / Math.max(1, r.height), p = F.slot.p; return { x: r.left + (p[0] / asp + 1) / 2 * r.width, y: r.top + (1 - p[1]) / 2 * r.height, hw: F.hw * r.height / 2, hh: F.hh * r.height / 2 }; } catch (e) { return null; }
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
        live, set, at, guard: on => { guardOn = on !== false; if (!guardOn) budget = 6; },
        state: () => { const who = []; fish.forEach(F => { const q = F.body && !F.out ? at(F.id) : null; who.push({ id: F.id, rel: F.rel, form: F.sp.form, sign: F.sp.sign, built: !!F.body, out: F.out, k: +F.k.toFixed(2), mode: F.mode, p: F.slot.p.map(x => +x.toFixed(3)), px: q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.hw * 2), h: Math.round(q.hh * 2) }, order: F.body && F.base.length ? +F.base[0][0].renderOrder.toFixed(2) : null }); }); return { live: live(), hooked, shown, budget, n: fish.size, who }; }
    };
})(window);
