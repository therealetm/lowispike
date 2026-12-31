/* inside-worlds.js — the world inside your body, inside the ride's planets (31 Dec 2026).
   Emmanuel, 30 Dec 2026: "improve our whole game. Really showcasing the metabolic world inside ur body cellular." The four films
   (inside-film.js, made ahead of time with code) are the look; this draws the same four places live, in the ride's own 3D, so you
   fly through them with your companion:
     door  a cell with a gate, insulin is the key that opens it, sugar goes in, the cell lights up
     slow  the net of fiber, sugar slips through it one by one
     move  muscle strands that squeeze: their gates open by themselves
     rush  a blood vessel, red cells, and sugar coming in a wave
   make(THREE, kind, { low }) gives { kind, group, begin(), tick(dt), dispose(), look() }. Everything stands round the origin, about one
   unit big; +Z is the side you come from, and the straight line through the middle is always free to fly. stream-ride.js scales it,
   puts it into the world she is pulled into and throws it away when she is gone. No textures, no library, no picture to load, no
   points, no words of its own (the one line on arrival is the film's own title). Not a measurement: nothing here knows your blood. */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : globalThis;
    if (W.LowiInsideWorlds) return;
    const KINDS = ['door', 'slow', 'move', 'rush'], TAU = Math.PI * 2;
    /* the ride's worlds are numbered from 1: neighbours never hold the same place */
    const kindOf = i => KINDS[((Math.max(1, i | 0) - 1) % KINDS.length)];
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
    const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

    /* ---------- the one material: solid, glossy, lit from the upper left, a bright edge; the same light as in the films ---------- */
    const VERT = 'uniform float time, wob; varying vec3 vN, vV, vP; void main(){ vec3 p = position, n = normal;\n#ifdef USE_INSTANCING\np = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;\n#endif\n' +
        ' p += wob * vec3(sin(p.y * 3.1 + time * .9), cos(p.x * 2.7 + time * .8), sin(p.x * 2.2 + p.y * 2.6 + time * 1.1) * 1.6);' +
        ' vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * n; vV = -mv.xyz; vP = p; gl_Position = projectionMatrix * mv; }';
    const FRAG = 'uniform vec3 a, b, r, hot; uniform float gloss, feed, bump, core, far, time; varying vec3 vN, vV, vP; void main(){ vec3 n = normalize(vN), v = normalize(vV); if (!gl_FrontFacing) n = -n;' +
        ' if (bump > 0.) n = normalize(n + bump * vec3(sin(vP.z * 9. + sin(vP.x * 7.)), sin(vP.x * 11. + vP.z * 5.), cos(vP.y * 10. - vP.z * 6.)));' +
        ' float nv = clamp(dot(n, v), 0., 1.), f = pow(1. - nv, 2.6), d = smoothstep(-.55, 1., dot(n, vec3(-.43, .77, .47))); d *= d;' +
        ' vec3 c = mix(b, a, d) * (.62 + .38 * nv); c += a * core * pow(nv, 5.); c = mix(c, hot * (.35 + .65 * d), feed * (.35 + .65 * nv));' +
        ' float s = pow(max(dot(n, normalize(vec3(-.43, .77, .47) + v)), 0.), 80.), box = smoothstep(.82, .92, dot(reflect(-v, n), vec3(.55, .5, .67)));' +
        ' c += r * f * (1. - feed * .75); if (far > 0.) { float k = smoothstep(1.9, -1.9, vP.z); c = c * mix(.42, 1., k) + vec3(.004, .16, .19) * k * k * k; } gl_FragColor = vec4(c + (s * 1.1 + box * .28) * gloss, 1.);\n#include <colorspace_fragment>\n}';
    /* the glass of a cell: only its edge and two soft reflections, light added to what is behind it */
    const GLASS = 'uniform vec3 a, hot; uniform float feed; varying vec3 vN, vV, vP; void main(){ vec3 n = normalize(vN), v = normalize(vV); if (!gl_FrontFacing) n = -n; float nv = clamp(dot(n, v), 0., 1.), f = pow(1. - nv, 3.6);' +
        ' float w = smoothstep(.9, 1., dot(reflect(-v, n), vec3(-.62, .52, .59))) * .42 + smoothstep(.93, 1., dot(reflect(-v, n), vec3(.66, .42, .62))) * .3; w *= smoothstep(.1, .75, 1. - nv);' +
        ' vec3 c = mix(a, hot, feed * .75); gl_FragColor = vec4(c * (f * .42 + .02 + feed * .02) + w * .8 * (gl_FrontFacing ? 1. : 0.), 1.);\n#include <colorspace_fragment>\n}';
    /* [lit, in shade, edge, gloss] */
    const LOOK = {
        sugar: ['#f7a520', '#7a3802', '#ffcf6a', 1, .3], teal: ['#33d6a8', '#063f3e', '#7dffdc', .8], violet: ['#6c4be4', '#160a44', '#a48bff', .8],
        red: ['#d62a2a', '#5c0710', '#ff7a66', .7], pink: ['#d8428a', '#5a0f3c', '#ff9ccb', .7], strand: ['#8b48d6', '#1c0a3c', '#c08cff', 0], back: ['#432a88', '#0e0628', '#7c66f0', 0], wall: ['#5230b4', '#0b0326', '#1c1048', .1], mito: ['#1fae8a', '#0a4a44', '#7fffe0', .6]
    };
    const HOT = '#ff8a1e';

    function kit(T) {
        const trash = [], time = { value: 0 }, col = h => new T.Color(h);
        const keep = x => { trash.push(x); return x; };
        const mat = (k, o) => { const L = LOOK[k]; o = o || {}; return keep(new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: o.side || T.FrontSide, uniforms: { a: { value: col(L[0]) }, b: { value: col(L[1]) }, r: { value: col(L[2]).multiplyScalar(.8) }, hot: { value: col(o.hot || HOT) }, gloss: { value: L[3] }, core: { value: L[4] || 0 }, feed: { value: 0 }, bump: { value: o.bump || 0 }, far: { value: o.far || 0 }, wob: { value: o.wob || 0 }, time } })); };
        const glass = hex => keep(new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLASS, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: col(hex) }, hot: { value: col('#ff9c22') }, feed: { value: 0 }, wob: { value: 0 }, time } }));
        /* a cube with soft edges: every corner pulled onto a small ball */
        const cube = (() => {
            const g = keep(new T.BoxGeometry(1, 1, 1, 5, 5, 5)), P = g.attributes.position, N = g.attributes.normal, e = .2, q = new T.Vector3(), i = new T.Vector3();
            for (let k = 0; k < P.count; k++) { q.fromBufferAttribute(P, k); const s = v => Math.abs(v) > .499 ? Math.sign(v) * .5 : v * 1.45; q.set(s(q.x), s(q.y), s(q.z)); i.set(clamp(q.x, -.5 + e, .5 - e), clamp(q.y, -.5 + e, .5 - e), clamp(q.z, -.5 + e, .5 - e)); q.sub(i).normalize(); N.setXYZ(k, q.x, q.y, q.z); q.multiplyScalar(e).add(i); P.setXYZ(k, q.x, q.y, q.z); }
            return g;
        })();
        const merged = list => {   /* several shapes in one, placed: [geometry, matrix] */
            const parts = list.map(([g, m]) => { const x = g.index ? g.toNonIndexed() : g.clone(); if (m) x.applyMatrix4(m); g.dispose(); return x; });
            const n = parts.reduce((s, g) => s + g.attributes.position.count, 0), p = new Float32Array(n * 3), nn = new Float32Array(n * 3); let o = 0;
            parts.forEach(g => { p.set(g.attributes.position.array, o); nn.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; g.dispose(); });
            const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); return g;
        };
        const at = (x, y, z, rx, ry, rz) => new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1));
        const D = new T.Object3D();
        /* many of one thing: put(i, x, y, z, size, turn) every frame */
        const many = (geo, m, n) => {
            const x = new T.InstancedMesh(geo, m, n); x.frustumCulled = false; trash.push(x);
            return { mesh: x, n, put(i, px, py, pz, s, a, b) { D.position.set(px, py, pz); D.rotation.set(a || 0, b || 0, (a || 0) * .6); D.scale.setScalar(Math.max(1e-4, s)); D.updateMatrix(); x.setMatrixAt(i, D.matrix); }, done() { x.instanceMatrix.needsUpdate = true; } };
        };
        const cell = keep(new T.LatheGeometry([[0, -.13], [.3, -.16], [.62, -.27], [.86, -.24], [1, 0], [.86, .24], [.62, .27], [.3, .16], [0, .13]].map(p => new T.Vector2(p[0], p[1])), 22));
        cell.computeVertexNormals();
        return { T, trash, time, keep, mat, glass, cube, merged, at, many, cell, col };
    }

    /* one gate: a ring, and eight leaves that slide away under it */
    function gate(K, R) {
        const T = K.T, g = new T.Group(), ring = new T.Mesh(K.keep(new T.TorusGeometry(R, R * .27, 14, 44)), K.mat('violet', { hot: '#2fd3a4' })); g.add(ring);
        const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(R * .98, -R * .42); sh.quadraticCurveTo(R * 1.1, 0, R * .98, R * .42); sh.lineTo(0, 0);
        const leaf = K.keep(new T.ExtrudeGeometry(sh, { depth: R * .05, bevelEnabled: true, bevelSize: R * .012, bevelThickness: R * .02, bevelSegments: 1, curveSegments: 5 })), lm = K.mat('violet'), D = new T.Object3D(), L = new T.InstancedMesh(leaf, lm, 8); L.frustumCulled = false; K.trash.push(L); g.add(L);
        let last = -1;
        return { g, ring, set(k) {   /* 0 shut .. 1 open */
            ring.material.uniforms.feed.value = step(0, .6, k); if (Math.abs(k - last) < .002) return; last = k;
            for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + k * .7; D.position.set(Math.cos(a) * R * .72 * k, Math.sin(a) * R * .72 * k, (i % 2) * R * .02); D.rotation.set(0, 0, a); D.scale.set(Math.max(.001, 1 - k * .96), Math.max(.001, 1 - k * .8), 1); D.updateMatrix(); L.setMatrixAt(i, D.matrix); }
            L.instanceMatrix.needsUpdate = true; L.visible = k < .985;
        } };
    }

    const BUILD = {
        door(K, g, low) {
            const T = K.T, r = rng(11), LEN = 9.5, skin = K.glass('#1fc9a0');
            const wall = new T.Mesh(K.keep(new T.SphereGeometry(1, 48, 32)), skin); wall.renderOrder = 3; g.add(wall);
            const G = gate(K, .3); G.g.position.z = .955; g.add(G.g);
            const nuc = new T.Mesh(K.keep(new T.SphereGeometry(.3, 32, 22)), K.mat('violet')); nuc.position.set(-.34, -.36, -.3); g.add(nuc);
            const cap = K.keep(new T.CapsuleGeometry(.05, .13, 5, 12)), mm = K.mat('mito'), mi = K.many(cap, mm, low ? 9 : 14), ms = [];
            for (let i = 0; i < mi.n; i++) { const u = (.95 + r() * 1.1) * Math.PI, q = .52 + r() * .3; ms.push([Math.cos(u) * q, Math.sin(u) * q * .95, (r() - .5) * 1, r() * 6, r() * 6]); } g.add(mi.mesh);
            const key = new T.Mesh(K.merged([[new T.TorusGeometry(.12, .04, 12, 28), K.at(0, .5, 0)], [new T.CylinderGeometry(.036, .036, .42, 14), K.at(0, .2, 0)], [new T.BoxGeometry(.1, .05, .05), K.at(.07, .06, 0)], [new T.BoxGeometry(.08, .05, .05), K.at(.06, .16, 0)]]), K.mat('teal')); key.scale.setScalar(.66); g.add(key);
            const cu = K.many(K.cube, K.mat('sugar'), low ? 22 : 34), IN = 8, st = []; g.add(cu.mesh);
            for (let i = 0; i < cu.n; i++) { const u = (i + r() * .6) * 2.399, q = .5 + r() * .75; st.push({ x: Math.cos(u) * q, y: Math.sin(u) * q * .9, z: 1.1 + r() * .62, s: .085 + r() * .035, p: r() * 6, e: [(r() - .5) * .8, (r() - .3) * .7, (r() - .6) * .6] }); }
            let t = 0;
            return { begin() { t = 0; }, tick(dt) {
                t += dt; const c = (t % LEN) / LEN, dock = step(.02, .13, c) * (1 - step(.8, .92, c)), open = step(.16, .27, c) * (1 - step(.72, .8, c)), feed = step(.3, .52, c) * (1 - step(.84, .99, c));
                G.set(open); skin.uniforms.feed.value = feed; mm.uniforms.feed.value = feed; nuc.material.uniforms.feed.value = feed * .16; wall.scale.setScalar(1 + .012 * Math.sin(t * 1.3) + .02 * feed);
                const f = 1 - dock; key.position.set(.16 + f * .1, .22 + f * .1, 1.03 + f * .32); key.rotation.set(-.3 * (1 - f), f * 1.4 + step(.12, .18, c) * (1 - step(.76, .82, c)) * .8, -.38 + Math.sin(t * 1.1) * .05 * f);
                ms.forEach((m, i) => mi.put(i, m[0], m[1] + Math.sin(t * .7 + m[3]) * .02, m[2], 1 + feed * .15, m[3] + t * .1, m[4])); mi.done();
                st.forEach((s, i) => {
                    let x = s.x + Math.sin(t * .6 + s.p) * .03, y = s.y + Math.cos(t * .5 + s.p) * .03, z = s.z, k = s.s;
                    if (i < IN) {   /* the ones that go in, one after the other */
                        const a = .22 + i * .055, u = (c - a) / .17, e = step(0, .5, u), q = step(.45, 1, u); k *= step(-.0, .06, c) * (1 - step(.8, 1.15, u));
                        x = mix(x * .7, 0, e); y = mix(y * .7, 0, e); z = mix(z, .98, e); x = mix(x, s.e[0], q); y = mix(y, s.e[1], q); z = mix(z, s.e[2], q);
                    }
                    cu.put(i, x, y, z, k, t * .35 + s.p, t * .25 + s.p * 2);
                }); cu.done();
            } };
        },
        slow(K, g, low) {
            const T = K.T, r = rng(23), n = low ? 8 : 10, R = 1.35, tubes = [], seg = low ? 26 : 40;
            for (let d = 0; d < 2; d++) for (let i = 0; i < n; i++) {
                const q = ((i + .5) / n * 2 - 1) * R + (r() - .5) * .05, L = Math.sqrt(Math.max(.02, R * R * 1.12 - q * q)), pts = [];
                for (let j = 0; j <= 12; j++) { const u = (j / 12 * 2 - 1) * L, w = Math.sin(j * 1.7 + i) * .035, o = Math.cos((j + i + d) * Math.PI) * .028; pts.push(d ? new T.Vector3(u, q + w, o) : new T.Vector3(q + w, u, -o)); }
                tubes.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, .03 + r() * .008, low ? 7 : 9, false), null]);
            }
            const net = new T.Mesh(K.merged(tubes), K.mat('teal', { wob: .02 })); net.frustumCulled = false; g.add(net);
            const cu = K.many(K.cube, K.mat('sugar'), low ? 34 : 54), st = []; g.add(cu.mesh);
            for (let i = 0; i < cu.n; i++) { const u = i * 2.399, q = R * .93 * Math.sqrt((i + .7) / cu.n); st.push({ x: Math.cos(u) * q, y: Math.sin(u) * q, z: .16 + r() * r() * 1.3, s: .1 + r() * .05, p: r(), go: i % 6 === 2 }); }
            let t = 0;
            return { begin() { t = 0; }, tick(dt) {
                t += dt;
                st.forEach((s, i) => {
                    let x = s.x + Math.sin(t * .5 + s.p * 9) * .035, y = s.y + Math.cos(t * .45 + s.p * 7) * .035, z = s.z + Math.sin(t * .7 + s.p * 5) * .03, k = s.s;
                    if (s.go) { const c = (t / 11 + s.p) % 1; z = mix(.55, -1.5, c < .4 ? c * .55 : .22 + (c - .4) * 1.3); k *= step(0, .08, c) * (1 - step(.88, 1, c)); const h = .27; x = mix(x, Math.round(x / h) * h, .7); y = mix(y, Math.round(y / h) * h, .7); }   /* single ones, calmly, through a hole */
                    cu.put(i, x, y, z, k, t * .3 + s.p * 9, t * .22 + s.p * 5);
                }); cu.done();
            } };
        },
        move(K, g, low) {
            const T = K.T, r = rng(37), pro = []; const N = low ? 132 : 220, LEN = 3.6;
            for (let i = 0; i <= N; i++) { const u = i / N; pro.push(new T.Vector2(.33 + .062 * Math.pow(Math.abs(Math.sin(u * 22 * Math.PI)), .55), (u - .5) * LEN)); }
            const geo = K.keep(new T.LatheGeometry(pro, low ? 18 : 28)); geo.computeVertexNormals(); geo.rotateZ(Math.PI / 2); geo.rotateX(Math.PI);   /* its seam at the back */
            const mf = K.mat('strand', { hot: '#ff7a12' }), mb = K.mat('back', { hot: '#b8480c' });
            const S = [[.74, 0, mf], [-.76, .05, mf], [1.42, -.75, mb], [-1.45, -.7, mb]].map(([y, z, m]) => { const s = new T.Mesh(geo, m); s.position.set(0, y, z); s.frustumCulled = false; g.add(s); return s; });
            const GT = []; [[-.72, 1], [0, 1], [.72, 1], [-.4, -1], [.36, -1]].forEach(([x, up]) => { const q = gate(K, .125), y = up > 0 ? .74 : -.76, a = up > 0 ? -.62 : .62; q.g.position.set(x, y + Math.sin(a) * .385, (up > 0 ? 0 : .05) + Math.cos(a) * .385); q.g.rotation.x = -a; g.add(q.g); GT.push({ q, x, y: q.g.position.y, z: q.g.position.z, dy: Math.sin(a), dz: Math.cos(a) }); });
            const cu = K.many(K.cube, K.mat('sugar'), low ? 26 : 42), st = []; g.add(cu.mesh);
            for (let i = 0; i < cu.n; i++) { const u = i * 2.399, q = .42 + r() * .95; st.push({ x: Math.cos(u) * q * 1.15, y: Math.sin(u) * q * .5, z: .62 + r() * .8, s: .085 + r() * .04, p: r() * 6, k: i < 15 ? i % 5 : -1, n: Math.floor(i / 5) }); }
            let t = 0; const LEN2 = 4.2;
            return { begin() { t = 0; }, tick(dt) {
                t += dt; const c = ((t + .6) % LEN2) / LEN2, sq = step(.12, .26, c) * (1 - step(.5, .74, c)), open = step(.2, .3, c) * (1 - step(.6, .7, c)), feed = step(.3, .52, c) * (1 - step(.78, 1, c));
                S.forEach((s, i) => { const k = i < 2 ? sq : sq * .7; s.scale.set(1 - .1 * k, 1 + .13 * k, 1 + .13 * k); }); mf.uniforms.feed.value = feed; mb.uniforms.feed.value = feed * .6;
                GT.forEach(q => { q.q.set(open); q.q.g.position.x = q.x * (1 - .1 * sq); q.q.g.position.y = q.y + q.dy * .05 * sq; q.q.g.position.z = q.z + q.dz * .05 * sq; });
                st.forEach((s, i) => {
                    let x = s.x + Math.sin(t * .6 + s.p) * .03, y = s.y + Math.cos(t * .5 + s.p) * .03, z = s.z, k = s.s;
                    if (s.k >= 0) { const q = GT[s.k], u = (c - .24 - s.n * .1) / .17, e = step(0, .62, u); const wx = q.x + (s.n - 1) * .09, wy = q.y + q.dy * (.2 + s.n * .13), wz = q.z + q.dz * (.2 + s.n * .13); x = mix(wx, q.x * .93, e); y = mix(wy, q.y - q.dy * .12, e); z = mix(wz, q.z - q.dz * .12, e); k = .1 * (1 - step(.55, 1, u)) + .1 * step(.86, 1, c); }
                    cu.put(i, x, y, z, k, t * .35 + s.p, t * .3 + s.p * 2);
                }); cu.done();
            } };
        },
        rush(K, g, low) {
            const T = K.T, r = rng(53), L = 4.2, R = .86, wm = K.mat('wall', { side: T.BackSide, bump: .75, far: 1, wob: .012, hot: '#a8481a' });
            const geo = K.keep(new T.CylinderGeometry(R, R, L, low ? 36 : 56, low ? 24 : 44, true)); geo.rotateX(Math.PI / 2);
            { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(y, x), e = 1 + .06 * Math.sin(a * 3 + z * 2.3) + .05 * Math.sin(a * 5 - z * 3.1) + .5 * Math.pow(Math.abs(z) / (L / 2), 8); P.setXYZ(i, x * e, y * e, z); } geo.computeVertexNormals(); }
            const tube = new T.Mesh(geo, wm); tube.frustumCulled = false; g.add(tube);
            const lane = (n, a, b) => Array.from({ length: n }, (_, i) => { const u = i * 2.399 + r(), q = mix(a, b, Math.sqrt(r())); return { x: Math.cos(u) * q, y: Math.sin(u) * q, z: r(), v: .85 + r() * .4, p: r() * 6 }; });
            const rc = K.many(K.cell, K.mat('red'), low ? 16 : 24), pk = K.many(K.cell, K.mat('pink'), 6), cu = K.many(K.cube, K.mat('sugar'), low ? 40 : 72), A = lane(rc.n, .3, .66), B = lane(pk.n, .3, .62), C = lane(cu.n, .2, .7); g.add(rc.mesh, pk.mesh, cu.mesh);
            let t = 0, run = 0;
            return { begin() { t = 0; }, tick(dt) {
                t += dt; const wave = c => step(.08, .3, c) * (1 - step(.62, .9, c)), w = wave((t % 9) / 9); run += dt * (.17 + .13 * w); wm.uniforms.feed.value = w * .34;
                const put = (M, list, size, spin, many) => { list.forEach((s, i) => { const u = (s.z + run * s.v) % 1, z = (.5 - u) * L, k = step(0, .06, u) * (1 - step(.94, 1, u)) * (many ? step(i / list.length - .12, i / list.length + .02, .12 + w * 1.05) : 1); M.put(i, s.x + Math.sin(t * .5 + s.p) * .03, s.y + Math.cos(t * .6 + s.p) * .03, z, size * k, t * spin * s.v + s.p, s.p * 3 + t * spin * .5); }); M.done(); };
                put(rc, A, .125, .7); put(pk, B, .075, .9); put(cu, C, .088, .6, true);
            } };
        }
    };

    function make(T, kind, o) {
        if (!T || !BUILD[kind]) return null;
        const K = kit(T), g = new T.Group(), low = !!(o && o.low), b = BUILD[kind](K, g, low); g.name = 'inside:' + kind; let t = 0, dead = false;
        const api = {
            kind, group: g, begin() { b.begin(); b.tick(0); },
            tick(dt) { if (dead) return; dt = clamp(+dt || 0, 0, .1); t += dt; K.time.value = t; b.tick(dt); },
            look: () => ({ kind, t: +t.toFixed(2), parts: g.children.length }),
            dispose() { if (dead) return; dead = true; if (g.parent) g.parent.remove(g); K.trash.forEach(x => { try { x.dispose(); } catch (e) { } }); }
        };
        api.begin(); return api;
    }
    const API = { KINDS, kindOf, make };
    W.LowiInsideWorlds = API;
    if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
