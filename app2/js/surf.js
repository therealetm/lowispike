/* LOWiSPIKE world · the surf. Tap the jelly on Home and the stream becomes a ride: pull it back like a slingshot, let go,
   and it surfs a glowing channel through the cell world: curves you ride up the walls of, ramps that fling it over the void
   through glass bubbles, drops that pick up speed, and spiral tubes where the world turns around you. Built to look good
   screen-recorded. One three.js scene (vendor/three.min.js), the course is new every time, no fail state: steering only.
   Light is paid at the end, capped per day (shared with the old run cap) so it can never be farmed. */
(function () {
'use strict';
const L = window.L, $ = L.$, T3 = window.THREE;
const RUN = $('#run'), CV = $('#sc'), END = $('#end'), HINT = $('#hint'), PROG = $('#prog i'), CAP = 40;
let ok = !!T3;

/* ---------- small helpers ---------- */
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t; }
function imgTex(src) { const t = new T3.TextureLoader().load(src); t.colorSpace = T3.SRGBColorSpace; return t; }

/* ---------- the course: a list of samples along the stream ---------- */
const DS = 1.5, HW = 7.2, FLOOR = 4, WALLH = 5.6, TR = 6.4;     /* sample step, half width, flat floor half width, wall height, tube radius */
let C = null;   /* { n, len, pos[], dir[], right[], up[], kind[], pieces } */
function buildCourse() {
  /* pieces: [kind, length, yaw change, pitch] ; kinds: pipe, ramp (kicker), gap (air), tube, finish */
  const P = [['pipe', 60, 0, 0]], turn = () => (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .9);
  const bag = [
    () => P.push(['pipe', 110 + rnd() * 60, turn(), 0]),
    () => P.push(['pipe', 90, turn() * .6, -.32], ['pipe', 40, 0, 0]),
    () => P.push(['ramp', 16, 0, .42], ['gap', 34 + rnd() * 10, 0, -.28], ['pipe', 26, 0, -.1]),
    () => P.push(['pipe', 24, 0, 0], ['tube', 170 + rnd() * 80, turn() * 1.2, -.08], ['pipe', 24, 0, 0])
  ];
  const order = [0, 2, 0, 1, 3, 0, 2, 1, 0, 3, 2, 0];
  order.forEach(i => bag[i]());
  P.push(['pipe', 40, 0, 0], ['finish', 60, 0, 0]);
  const pos = [], dir = [], right = [], up = [], kind = [];
  let x = 0, y = 0, z = 0, yaw = 0, pitch = 0;
  P.forEach(pc => {
    const n = Math.max(2, Math.round(pc[1] / DS)), yaw0 = yaw, p0 = pitch;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n;
      yaw = yaw0 + pc[2] * ease(t);
      /* pitch eases into the piece's pitch and back out on its last fifth (ramps and gaps keep theirs) */
      const hold = pc[0] === 'ramp' || pc[0] === 'gap';
      pitch = hold ? lerp(p0, pc[3], ease(Math.min(1, t * 2.5))) : pc[3] * Math.sin(Math.PI * t) + p0 * (1 - Math.min(1, t * 4));
      const d = new T3.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      x += d.x * DS; y += d.y * DS; z += d.z * DS;
      const r = new T3.Vector3(Math.cos(yaw), 0, Math.sin(yaw)), u = new T3.Vector3().crossVectors(r, d).normalize();
      pos.push(new T3.Vector3(x, y, z)); dir.push(d); right.push(r); up.push(u); kind.push(pc[0]);
    }
  });
  C = { n: pos.length, len: pos.length * DS, pos: pos, dir: dir, right: right, up: up, kind: kind };
}
/* a point on the surface: s along, a across (pipe: x in -HW..HW; tube: angle), h above */
const tmp = new T3.Vector3(), tmpN = new T3.Vector3();
function sample(s) { const f = clamp(s / DS, 0, C.n - 1.001), i = Math.floor(f); return { i: i, t: f - i }; }
function frameAt(s, out) {
  const q = sample(s), a = q.i, b = Math.min(C.n - 1, a + 1), t = q.t;
  out.p = (out.p || new T3.Vector3()).lerpVectors(C.pos[a], C.pos[b], t);
  out.d = (out.d || new T3.Vector3()).lerpVectors(C.dir[a], C.dir[b], t).normalize();
  out.r = (out.r || new T3.Vector3()).lerpVectors(C.right[a], C.right[b], t).normalize();
  out.u = (out.u || new T3.Vector3()).lerpVectors(C.up[a], C.up[b], t).normalize();
  out.k = C.kind[a]; return out;
}
const wallY = x => { const e = Math.abs(x) - FLOOR; return e > 0 ? Math.pow(e / (HW - FLOOR), 2) * WALLH : 0; };
/* local surface point and normal for a pipe position x, or a tube angle th */
function surf(kind, a) {
  if (kind === 'tube') return { x: Math.sin(a) * TR, y: TR - Math.cos(a) * TR, nx: -Math.sin(a), ny: Math.cos(a) };
  const x = clamp(a, -HW, HW), y = wallY(x), e = Math.abs(x) - FLOOR, sl = e > 0 ? 2 * e / Math.pow(HW - FLOOR, 2) * WALLH * Math.sign(x) : 0, l = Math.hypot(sl, 1);
  return { x: x, y: y, nx: -sl / l, ny: 1 / l };
}

/* ---------- the scene ---------- */
let R3, SC, CAM, world, jel, orbs, orbData, pops, popData, bubs, strands, stars, mats = {};
function makeScene() {
  try { R3 = new T3.WebGLRenderer({ canvas: CV, antialias: false, powerPreference: 'high-performance' }); } catch (e) { ok = false; return; }
  R3.setClearColor(0x03070f);
  SC = new T3.Scene(); SC.fog = new T3.Fog(0x061426, 40, 210);
  CAM = new T3.PerspectiveCamera(70, 1, .1, 900);
  const water = imgTex('art/water.webp'); water.wrapS = T3.MirroredRepeatWrapping; water.wrapT = T3.MirroredRepeatWrapping;
  mats.water = new T3.MeshBasicMaterial({ map: water, side: T3.DoubleSide });
  mats.tube = new T3.MeshBasicMaterial({ map: water, side: T3.DoubleSide, color: 0xbfe8ff });
  const rock = canvasTex(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d2430'); g.addColorStop(1, '#06121c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(80,160,190,' + (.05 + rnd() * .1) + ')'; c.lineWidth = 1 + rnd() * 3; c.beginPath(); const x = rnd() * w; c.moveTo(x, 0); c.bezierCurveTo(x + rnd() * 40 - 20, h * .3, x + rnd() * 40 - 20, h * .7, x + rnd() * 30 - 15, h); c.stroke(); }
    for (let i = 0; i < 220; i++) { const x = rnd() * w, y = rnd() * h, r = .6 + rnd() * 1.8, gold = rnd() < .18; c.fillStyle = gold ? 'rgba(255,214,140,.95)' : 'rgba(126,246,255,' + (.5 + rnd() * .5) + ')'; c.shadowColor = c.fillStyle; c.shadowBlur = 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  });
  rock.wrapS = rock.wrapT = T3.RepeatWrapping;
  mats.rock = new T3.MeshBasicMaterial({ map: rock, side: T3.DoubleSide });
  mats.gold = new T3.MeshBasicMaterial({ color: 0xffcf7a });
  mats.ring = new T3.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: .85, blending: T3.AdditiveBlending, depthWrite: false });
  const glow = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  mats.glow = glow;
  /* stars that travel with you */
  const sg = new T3.BufferGeometry(), sp = new Float32Array(1400 * 3);
  for (let i = 0; i < 1400; i++) { const th = rnd() * 6.283, ph = Math.acos(rnd() * 2 - 1), r = 380 + rnd() * 120; sp[i * 3] = r * Math.sin(ph) * Math.cos(th); sp[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * .9 - 60; sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
  sg.setAttribute('position', new T3.BufferAttribute(sp, 3));
  stars = new T3.Points(sg, new T3.PointsMaterial({ map: glow, color: 0xcfe9ff, size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
  SC.add(stars);
  /* the jelly */
  const jt = imgTex('art/jelly.webp');
  jel = new T3.Sprite(new T3.SpriteMaterial({ map: jt, transparent: true, depthWrite: false }));
  jel.scale.set(2.3, 3.75, 1); jel.renderOrder = 5; SC.add(jel);
  /* bursts */
  const pg = new T3.BufferGeometry(); popData = Array.from({ length: 260 }, () => ({ l: 0, v: new T3.Vector3() }));
  pg.setAttribute('position', new T3.BufferAttribute(new Float32Array(260 * 3).fill(9999), 3));
  pg.setAttribute('color', new T3.BufferAttribute(new Float32Array(260 * 3), 3));
  pops = new T3.Points(pg, new T3.PointsMaterial({ map: glow, size: .7, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  pops.frustumCulled = false; SC.add(pops);
}

/* build the meshes for the whole course: pipe (water floor + rock walls), tubes, ramps, arches, orbs, bubbles, galaxies */
function buildWorld() {
  if (world) { world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); SC.remove(world); }
  world = new T3.Group(); SC.add(world);
  const XS = [-HW - 1.2, -HW, -6.4, -5.6, -4.8, -FLOOR, -2, 0, 2, FLOOR, 4.8, 5.6, 6.4, HW, HW + 1.2];
  function strip(i0, i1, kind) {
    /* one mesh for samples i0..i1 of one kind */
    const fl = [], fu = [], wl = [], wu = [], fi = [], wi = [];
    const ringN = kind === 'tube' ? 33 : XS.length;
    for (let i = i0; i <= i1; i++) {
      const p = C.pos[i], r = C.right[i], u = C.up[i], s = i * DS;
      for (let j = 0; j < ringN; j++) {
        let lx, ly;
        if (kind === 'tube') { const a = j / (ringN - 1) * 6.283; lx = Math.sin(a) * TR; ly = TR - Math.cos(a) * TR; }
        else { lx = XS[j]; ly = Math.abs(lx) > HW ? WALLH + .4 : wallY(lx); }
        tmp.copy(p).addScaledVector(r, lx).addScaledVector(u, ly);
        if (kind === 'tube') { fl.push(tmp.x, tmp.y, tmp.z); fu.push(s / 26, j / (ringN - 1) * 3 + s / 60); }
        else { wl.push(tmp.x, tmp.y, tmp.z); wu.push(s / 14, (lx + HW) / 6); }
      }
      if (kind !== 'tube') for (let j = 0; j < 5; j++) {
        const lx = -FLOOR + j * FLOOR / 2; tmp.copy(p).addScaledVector(r, lx).addScaledVector(u, .02);
        fl.push(tmp.x, tmp.y, tmp.z); fu.push(s / 22, j / 4);
      }
    }
    const rows = i1 - i0;
    for (let i = 0; i < rows; i++) {
      if (kind === 'tube') for (let j = 0; j < ringN - 1; j++) { const a = i * ringN + j, b = a + ringN; fi.push(a, b, a + 1, b, b + 1, a + 1); }
      else {
        for (let j = 0; j < XS.length - 1; j++) { const a = i * XS.length + j, b = a + XS.length; wi.push(a, b, a + 1, b, b + 1, a + 1); }
        for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; fi.push(a, b, a + 1, b, b + 1, a + 1); }
      }
    }
    const mk = (v, uv, ix, m) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const me = new T3.Mesh(g, m); world.add(me); return me; };
    if (kind === 'tube') mk(fl, fu, fi, mats.tube);
    else { mk(wl, wu, wi, mats.rock); const f = mk(fl, fu, fi, mats.water); f.renderOrder = 1; }
  }
  /* runs of the same shape */
  let i0 = 0;
  for (let i = 1; i <= C.n; i++) {
    const k0 = C.kind[i0] === 'tube' ? 'tube' : C.kind[i0] === 'gap' ? 'gap' : 'pipe', k1 = i < C.n ? (C.kind[i] === 'tube' ? 'tube' : C.kind[i] === 'gap' ? 'gap' : 'pipe') : null;
    if (k1 !== k0) { if (k0 !== 'gap') strip(i0, Math.min(C.n - 1, i), k0); if (k0 === 'tube' || k1 === 'tube') ringAt(i, k0 === 'tube' ? TR : HW); i0 = i; }
  }
  /* ramps: golden kickers like the ones you can't resist */
  for (let i = 1; i < C.n; i++) if (C.kind[i] === 'ramp' && C.kind[i - 1] !== 'ramp') {
    let j = i; while (j < C.n && C.kind[j] === 'ramp') j++;
    for (let k = i; k < j - 1; k += 2) { const g = new T3.BoxGeometry(FLOOR * 2 - .4, .12, DS * 1.1), m = new T3.Mesh(g, k % 4 ? mats.gold : mats.ring); m.position.copy(C.pos[k]).addScaledVector(C.up[k], .1); m.lookAt(tmp.copy(m.position).add(C.dir[k])); world.add(m); }
  }
  /* arches of glowing roots over the stream */
  for (let i = 30; i < C.n - 20; i += 38 + Math.floor(rnd() * 20)) {
    if (C.kind[i] !== 'pipe') continue;
    const g = new T3.TorusGeometry(HW + 2.5, .55 + rnd() * .4, 6, 22, Math.PI), m = new T3.Mesh(g, mats.rock);
    m.position.copy(C.pos[i]).addScaledVector(C.up[i], WALLH * .6);
    const bx = C.right[i], by = C.up[i], bz = tmp.copy(C.dir[i]).negate();
    m.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(bx, by, bz.clone()));
    world.add(m);
  }
  /* light orbs in lines and arcs */
  orbData = [];
  let s = 70;
  while (s < C.len - 70) {
    const k = C.kind[Math.floor(s / DS)];
    if (k === 'gap' || k === 'ramp') { s += 10; continue; }
    const n = 6 + Math.floor(rnd() * 5), x0 = (rnd() - .5) * 10, wave = rnd() < .5;
    for (let i = 0; i < n; i++) {
      const ss = s + i * 4, kk = C.kind[Math.floor(ss / DS)];
      if (kk === 'gap' || kk === 'ramp') break;
      const a = kk === 'tube' ? (wave ? Math.sin(i * .5) * 2.4 : x0 / HW * 1.6) : clamp(wave ? x0 + Math.sin(i * .7) * 3.5 : x0, -HW + .6, HW - .6);
      orbData.push({ s: ss, a: a, h: 1.3, got: false, gold: rnd() < .3, k: kk });
    }
    s += 40 + rnd() * 40;
  }
  /* glass bubbles to fly through over each gap */
  bubs = [];
  for (let i = 1; i < C.n; i++) if (C.kind[i] === 'gap' && C.kind[i - 1] !== 'gap') {
    let j = i; while (j < C.n && C.kind[j] === 'gap') j++;
    [.3, .55, .8].forEach((f, q) => { const ss = lerp(i, j, f) * DS; bubs.push({ s: ss, a: (q - 1) * 2.5 * (rnd() < .5 ? 1 : -1), h: 6 + Math.sin(f * Math.PI) * 5, got: false }); });
  }
  const bt = ['art/bub1.webp', 'art/bub2.webp', 'art/bub3.webp'].map(imgTex);
  bubs.forEach((b, i) => {
    const sp = new T3.Sprite(new T3.SpriteMaterial({ map: bt[i % 3], transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
    const f = frameAt(b.s, {}); sp.position.copy(f.p).addScaledVector(f.r, b.a).addScaledVector(f.u, b.h); sp.scale.set(4.2, 4.2, 1); b.sp = sp; world.add(sp);
  });
  /* floating decorative bubbles and galaxies along the way */
  for (let s2 = 40; s2 < C.len; s2 += 22 + rnd() * 30) {
    const f = frameAt(s2, {}), side = rnd() < .5 ? -1 : 1, sp = new T3.Sprite(new T3.SpriteMaterial({ map: bt[Math.floor(rnd() * 3)], transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: .8 }));
    sp.position.copy(f.p).addScaledVector(f.r, side * (HW + 4 + rnd() * 18)).addScaledVector(f.u, 3 + rnd() * 16); const z = 2 + rnd() * 5; sp.scale.set(z, z, 1); world.add(sp);
  }
  const gt = imgTex('art/galaxy.webp');
  for (let s2 = 150; s2 < C.len; s2 += 260) {
    const f = frameAt(s2 + 160, {}), sp = new T3.Sprite(new T3.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
    sp.position.copy(f.p).addScaledVector(f.r, (rnd() - .5) * 220).addScaledVector(f.u, 70 + rnd() * 60).addScaledVector(f.d, 120); const z = 60 + rnd() * 50; sp.scale.set(z, z, 1); sp.material.rotation = rnd() * 6; world.add(sp);
  }
  /* the finish: a ring of light */
  const fs = (C.n - 25) * DS, ff = frameAt(fs, {}), fr = new T3.Mesh(new T3.TorusGeometry(HW + 1, .45, 8, 40), mats.ring);
  fr.position.copy(ff.p).addScaledVector(ff.u, 3); fr.lookAt(tmp.copy(fr.position).add(ff.d)); world.add(fr);
  const fg = new T3.Sprite(new T3.SpriteMaterial({ map: mats.glow, color: 0x9ff6ff, transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); fg.position.copy(fr.position); fg.scale.set(26, 26, 1); world.add(fg);
  C.finish = fs;
  /* orbs as one point cloud */
  const og = new T3.BufferGeometry(), op = new Float32Array(orbData.length * 3), oc = new Float32Array(orbData.length * 3);
  orbData.forEach((o, i) => { const f = frameAt(o.s, {}), q = surf(o.k, o.a); tmp.copy(f.p).addScaledVector(f.r, q.x).addScaledVector(f.u, q.y); tmpN.copy(f.r).multiplyScalar(q.nx).addScaledVector(f.u, q.ny); tmp.addScaledVector(tmpN, o.h); op.set([tmp.x, tmp.y, tmp.z], i * 3); oc.set(o.gold ? [1, .82, .5] : [.55, 1, 1], i * 3); });
  og.setAttribute('position', new T3.BufferAttribute(op, 3)); og.setAttribute('color', new T3.BufferAttribute(oc, 3));
  orbs = new T3.Points(og, new T3.PointsMaterial({ map: mats.glow, size: 1.9, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  world.add(orbs);
  /* the slingshot: two posts and two glowing strands */
  const f0 = frameAt(9, {});
  [-1, 1].forEach(sd => { const m = new T3.Mesh(new T3.CylinderGeometry(.18, .24, 3.4, 6), mats.gold); m.position.copy(f0.p).addScaledVector(f0.r, sd * 3.6).addScaledVector(f0.u, 1.7); world.add(m); });
  const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.BufferAttribute(new Float32Array(9), 3));
  strands = new T3.Line(lg, new T3.LineBasicMaterial({ color: 0xffe0a0 })); strands.frustumCulled = false; world.add(strands);
}
function ringAt(i, r) {
  const m = new T3.Mesh(new T3.TorusGeometry(r + .3, .35, 6, 36), mats.ring), p = C.pos[Math.min(C.n - 1, i)];
  m.position.copy(p).addScaledVector(C.up[Math.min(C.n - 1, i)], r === TR ? TR : 2); m.lookAt(tmp.copy(m.position).add(C.dir[Math.min(C.n - 1, i)])); world.add(m);
}

/* ---------- the ride ---------- */
let G = null, raf = 0, last = 0, vw = 0, vh = 0, on = false;
function size() {
  const s = L.world.size(); vw = s[0]; vh = s[1];
  if (!R3) return;
  R3.setPixelRatio(Math.min(1.6, (devicePixelRatio || 1) * L.zoom())); R3.setSize(vw, vh, false); CV.style.width = vw + 'px'; CV.style.height = vh + 'px';
  CAM.aspect = vw / vh; CAM.updateProjectionMatrix();
}
function begin() {
  if (!ok) return noGL();
  if (!R3) { makeScene(); if (!ok) return noGL(); }
  seed = (Date.now() % 100000) + 7; buildCourse(); buildWorld(); size();
  G = { s: 9, a: 0, th: 0, v: 0, y: null, vy: 0, air: false, got: 0, pull: 0, state: 'aim', t: 0, camP: null, camU: new T3.Vector3(0, 1, 0), fov: 70, roll: 0, tilt: 0, done: false };
  END.classList.remove('on'); HINT.textContent = 'Pull the jelly back and let go'; HINT.style.opacity = 1; setScore(); PROG.style.width = '0%';
  last = performance.now(); on = true; if (!raf) raf = requestAnimationFrame(loop);
}
function noGL() { HINT.textContent = 'This ride needs a newer browser.'; HINT.style.opacity = 1; }
function start() { clearTimeout(start.t); start.t = setTimeout(begin, L.RM ? 50 : 650); }
function stop() { clearTimeout(start.t); on = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } G = null; END.classList.remove('on'); }
function loop(now) { raf = 0; if (!on) return; const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (!document.hidden && G) frame(dt); raf = requestAnimationFrame(loop); }
const setScore = () => { $('#rscore').innerHTML = L.ic('light') + '<span>' + (G ? G.got : 0) + '</span>'; };
function pop(at, n, gold) {
  const pa = pops.geometry.attributes.position, ca = pops.geometry.attributes.color;
  for (let k = 0, i = 0; i < popData.length && k < n; i++) {
    const d = popData[i]; if (d.l > 0) continue; k++;
    d.l = 1; d.v.set(rnd() - .5, rnd() * .8, rnd() - .5).normalize().multiplyScalar(4 + rnd() * 8);
    pa.setXYZ(i, at.x, at.y, at.z); const c = gold || rnd() < .3 ? [1, .85, .55] : [.6, 1, 1]; ca.setXYZ(i, c[0], c[1], c[2]);
  }
  pa.needsUpdate = ca.needsUpdate = true;
}
const F = {}, FB = {}, OFF = new T3.Vector3(), JP = new T3.Vector3(), JN = new T3.Vector3(), LOOK = new T3.Vector3(), CP = new T3.Vector3();
function frame(dt) {
  G.t += dt;
  const fr = frameAt(G.s, F), tube = fr.k === 'tube';
  /* steering */
  if (G.state === 'ride') {
    if (tube) G.th += drag.dx * 4.6 + key.dx * dt * 2.6; else G.a = clamp(G.a + drag.dx * 21 + key.dx * dt * 13, -HW + .4, HW - .4);
    drag.dx = 0;
    /* tube entry and exit keep you where you are */
    if (tube && G.prev !== 'tube') G.th = Math.asin(clamp(G.a / TR, -1, 1));
    if (!tube && G.prev === 'tube') { G.th = Math.atan2(Math.sin(G.th), Math.cos(G.th)); G.a = clamp(Math.sin(G.th) * TR, -HW + .4, HW - .4); }
    if (!tube && !drag.on && Math.abs(G.a) > FLOOR) G.a -= Math.sign(G.a) * dt * 3;  /* the walls let you slide gently back down */
    else if (!drag.on && !key.dx) G.th *= Math.pow(.993, dt * 60);
    /* speed: a push from the sling, gravity on drops, a top speed */
    G.v = clamp(G.v + (1.2 - fr.d.y * 26) * dt, 24, 62);
    G.s += G.v * dt;
  } else if (G.state === 'aim') {
    G.s = 9 - G.pull * 5;
  } else if (G.state === 'end') {
    G.endT = (G.endT || 0) + dt; if (G.endS == null) G.endS = G.s; G.s = G.endS + 12 * (1 - Math.exp(-G.endT * 3.5)); G.v = 0;   /* glides to a stop inside the course */
  }
  G.prev = tube ? 'tube' : 'pipe';
  /* the surface point under the jelly */
  const q = surf(fr.k, tube ? G.th : G.a);
  JP.copy(fr.p).addScaledVector(fr.r, q.x).addScaledVector(fr.u, q.y);
  JN.copy(fr.r).multiplyScalar(q.nx).addScaledVector(fr.u, q.ny).normalize();
  const groundY = JP.y;
  /* air: a ramp's lip throws you up; over a gap there is no floor */
  if (G.y == null) G.y = groundY;
  if (G.air) {
    G.vy -= 34 * dt; G.y += G.vy * dt;
    if (fr.k !== 'gap' && G.y <= groundY + .05) { G.air = false; G.y = groundY; pop(JP, 26); shake = .5; }
  } else if (fr.k === 'gap' && G.state === 'ride') { G.air = true; G.vy = 11 + G.v * .22; G.y = groundY; }
  else G.y = groundY;
  const lift = G.air ? Math.max(0, G.y - groundY) : 0;
  const pos = tmp.copy(JP).addScaledVector(JN, 1.55);
  if (G.air) pos.y = G.y + 1.55;
  jel.position.copy(pos);
  G.tilt = lerp(G.tilt, clamp((drag.on ? drag.last : 0) + key.dx, -1, 1) * -.35, Math.min(1, dt * 8)); drag.last *= .9;
  jel.material.rotation = G.tilt;
  const pulse = 1 + Math.sin(G.t * 7) * .04; jel.scale.set(2.3 * pulse, 3.75 / pulse, 1);
  /* the slingshot strands */
  if (G.state === 'aim' || G.t < .25) {
    const f0 = frameAt(9, {}), pa = strands.geometry.attributes.position;
    tmpN.copy(f0.p).addScaledVector(f0.r, -3.6).addScaledVector(f0.u, 3.2); pa.setXYZ(0, tmpN.x, tmpN.y, tmpN.z);
    pa.setXYZ(1, pos.x, pos.y - .6, pos.z);
    tmpN.copy(f0.p).addScaledVector(f0.r, 3.6).addScaledVector(f0.u, 3.2); pa.setXYZ(2, tmpN.x, tmpN.y, tmpN.z); pa.needsUpdate = true; strands.visible = true;
  } else strands.visible = false;
  /* light orbs and glass bubbles */
  if (G.state === 'ride') {
    const oa = orbs.geometry.attributes.position;
    for (let i = 0; i < orbData.length; i++) {
      const o = orbData[i]; if (o.got || Math.abs(o.s - G.s) > 2.2) continue;
      const da = o.k === 'tube' ? Math.abs(Math.atan2(Math.sin(o.a - G.th), Math.cos(o.a - G.th))) * TR : Math.abs(o.a - G.a);
      if (da < 1.6 && lift < 3) { o.got = true; G.got++; pop(tmpN.fromBufferAttribute(oa, i), 10, o.gold); oa.setXYZ(i, 0, -9999, 0); oa.needsUpdate = true; setScore(); }
    }
    bubs.forEach(b => {
      if (b.got || Math.abs(b.s - G.s) > 2.5) return;
      if (b.sp.position.distanceTo(pos) < 3.4) { b.got = true; G.got += 3; b.sp.visible = false; pop(b.sp.position, 40, true); setScore(); shake = .3; }
    });
    PROG.style.width = clamp(G.s / C.finish * 100, 0, 100).toFixed(1) + '%';
    if (G.s >= C.finish && !G.done) finish();
  }
  /* bursts */
  const pa = pops.geometry.attributes.position; let any = false;
  popData.forEach((d, i) => { if (d.l <= 0) return; any = true; d.l -= dt * 1.4; d.v.y -= 9 * dt; pa.setXYZ(i, pa.getX(i) + d.v.x * dt, pa.getY(i) + d.v.y * dt, pa.getZ(i) + d.v.z * dt); if (d.l <= 0) pa.setXYZ(i, 0, -9999, 0); });
  if (any) pa.needsUpdate = true;
  /* the camera chases: behind and above, rolling with the surface in the tubes */
  /* at the finish it swings round in front, so the jelly faces you under the card */
  const sw = G.state === 'end' ? Math.min(1, (G.endT || 0) / 1.4) : 0, ez = sw * sw * (3 - 2 * sw);
  const back = lerp(G.state === 'aim' ? 11 : 8.5 + (G.v - 24) * .05, -10, ez), high = lerp(3.6 + (G.air ? Math.min(3, lift * .25) : 0), 2.4, ez);
  const up = tmpN.copy(fr.u).lerp(JN, tube && !L.RM ? .92 : .25).normalize();
  /* the camera sits back along the course itself, not on a straight line, so it stays inside the channel on the turns */
  const sb = G.s - back, fb = frameAt(Math.max(0, sb), FB);
  OFF.subVectors(pos, fr.p);
  if (G.air) CP.copy(pos).addScaledVector(fr.d, -back).addScaledVector(up, high);   /* over a gap there are no walls to hide behind */
  else CP.copy(fb.p).addScaledVector(fb.r, OFF.dot(fr.r) * .8).addScaledVector(fb.u, OFF.dot(fr.u)).addScaledVector(fb.d, OFF.dot(fr.d) + Math.min(0, sb))
    .addScaledVector(fb.u.lerp(up, .5).normalize(), high);
  if (!G.camP) { G.camP = CP.clone(); G.camU.copy(up); }
  const k = 1 - Math.exp(-dt * (G.air ? 14 : tube ? 7 : 6));
  G.camP.lerp(CP, k); G.camU.lerp(up, 1 - Math.exp(-dt * 5)).normalize();
  CAM.position.copy(G.camP);
  if (shake > 0) { CAM.position.x += (rnd() - .5) * shake * .6; CAM.position.y += (rnd() - .5) * shake * .6; shake = Math.max(0, shake - dt * 2); }
  CAM.up.copy(G.camU);
  LOOK.copy(pos).addScaledVector(fr.d, 7 * (1 - ez)).addScaledVector(up, .6 * (1 - ez) + 2.2 * ez);   /* aim above it so the jelly sits low, under the card */
  CAM.lookAt(LOOK);
  const fov = L.RM ? 70 : 66 + (G.v - 24) * .45; G.fov = lerp(G.fov, fov, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  stars.position.copy(CAM.position);
  mats.water.map.offset.x -= dt * .25;
  R3.render(SC, CAM);
}
let shake = 0;
function finish() {
  G.done = true; G.state = 'end'; pop(jel.position, 80, true); shake = .6;
  const pay = L.cap('run', CAP, G.got);
  if (pay) L.award(pay, 'Stream ride', 'run:' + Date.now());
  $('#endN').innerHTML = L.ic('light') + G.got;
  $('#endT').textContent = pay === G.got ? (pay ? '+' + pay + ' light for the shop.' : 'Catch the glowing dots next time.') : pay ? '+' + pay + ' light. That fills today’s light from the stream.' : 'Today’s light from the stream is full. Come back tomorrow.';
  setTimeout(() => END.classList.add('on'), 900);
}

/* ---------- controls: pull back and let go, then drag left and right ---------- */
const drag = { on: false, x: 0, y: 0, dx: 0, last: 0 }, key = { dx: 0 };
RUN.addEventListener('pointerdown', e => {
  if (e.target.closest('button,.chip,.card')) return;
  drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.y0 = e.clientY; drag.dx = 0;
  try { RUN.setPointerCapture(e.pointerId); } catch (er) {}
});
RUN.addEventListener('pointermove', e => {
  if (!drag.on || !G) return;
  const z = L.zoom(), dx = (e.clientX - drag.x) / z; drag.x = e.clientX;
  if (G.state === 'aim') { G.pull = clamp((e.clientY - drag.y0) / z / (vh * .28), 0, 1); return; }
  drag.dx += dx / vw; drag.last = clamp(dx / 6, -1, 1);
});
function release() {
  if (!drag.on) return; drag.on = false;
  if (G && G.state === 'aim') { G.state = 'ride'; G.v = 26 + G.pull * 24; G.t = 0; HINT.style.opacity = 0; pop(jel.position, 30, true); shake = .25 + G.pull * .4; G.pull = 0; }
}
RUN.addEventListener('pointerup', release); RUN.addEventListener('pointercancel', release);
addEventListener('keydown', e => {
  if (!G || !on) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') key.dx = -1; if (e.key === 'ArrowRight' || e.key === 'd') key.dx = 1;
  if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') && G.state === 'aim') { e.preventDefault(); G.pull = .7; drag.on = true; release(); }
});
addEventListener('keyup', e => { if (['ArrowLeft', 'ArrowRight', 'a', 'd'].indexOf(e.key) >= 0) key.dx = 0; });
$('#rx').onclick = () => { if (G && G.state === 'ride' && G.got) { G.s = C.finish; finish(); return; } L.back(); };
$('#eHome').onclick = () => L.back();
$('#eAgain').onclick = () => { END.classList.remove('on'); begin(); };
L.runner = { start: start, stop: stop, resize: () => { if (on) size(); } };
})();
