/* LOWiSPIKE world · the ride. Home is its first frame. Tap the jelly and the cozy corner turns 3D: the painting becomes a funnel
   of depth around the light at its far end, the bubbles fade, and the jelly swims out of its corner and through that light into
   the metabolic world (Emmanuel, 6 Dec 2026: "the moment the user clicks on the companion ... they are moving through the
   metabolic world"). The world comes in four parts, after his storyboard: the departure through glowing roots, a garden of cells
   and crystals, a golden nerve trail, and open space out through a ring of light. Drag to steer up the walls, golden ramps throw
   you over gaps, a spiral tube rolls the world. One three.js scene (vendor/three.min.js); the course is new every time; no fail
   state. Light is paid at the end, capped per day so it can never be farmed. Only one jelly is ever drawn: the backdrops are
   the parts of his pictures without one. */
(function () {
'use strict';
const L = window.L, $ = L.$, T3 = window.THREE;
const RUN = $('#run'), CV = $('#sc'), END = $('#end'), HINT = $('#hint'), PROG = $('#prog i'), CAP = 40;
let ok = !!T3;

/* ---------- small helpers ---------- */
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const V3 = (x, y, z) => new T3.Vector3(x, y, z);
function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t; }
function imgTex(src) { const t = new T3.TextureLoader().load(src); t.colorSpace = T3.SRGBColorSpace; return t; }
function bez(a, b, c, d, u, out) { const v = 1 - u; return out.set(0, 0, 0).addScaledVector(a, v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); }

/* ---------- the course: a list of samples along the stream ---------- */
const DS = 1.5, HW = 7.2, FLOOR = 4, WALLH = 5.6, TR = 6.4;     /* sample step, half width, flat floor half width, wall height, tube radius */
let C = null;   /* { n, len, pos[], dir[], right[], up[], kind[], finish } */
function buildCourse() {
  /* pieces: [kind, length, yaw change, pitch] ; kinds: pipe, ramp (kicker), gap (air), tube, finish */
  const P = [['pipe', 150, 0, 0]], turn = () => (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .9);
  const bag = [
    () => P.push(['pipe', 110 + rnd() * 60, turn(), 0]),
    () => P.push(['pipe', 90, turn() * .6, -.32], ['pipe', 40, 0, 0]),
    () => P.push(['ramp', 16, 0, .42], ['gap', 34 + rnd() * 10, 0, -.28], ['pipe', 26, 0, -.1]),
    () => P.push(['pipe', 24, 0, 0], ['tube', 170 + rnd() * 80, turn() * 1.2, -.08], ['pipe', 24, 0, 0])
  ];
  [0, 2, 0, 1, 3, 0, 2, 1, 0, 3, 2, 0].forEach(i => bag[i]());
  P.push(['pipe', 40, 0, 0], ['finish', 60, 0, 0]);
  const pos = [], dir = [], right = [], up = [], kind = [];
  let x = 0, y = 0, z = 0, yaw = 0, pitch = 0;
  P.forEach(pc => {
    const n = Math.max(2, Math.round(pc[1] / DS)), yaw0 = yaw, p0 = pitch;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n;
      yaw = yaw0 + pc[2] * ease(t);
      /* pitch eases into the piece's pitch and back out (ramps and gaps keep theirs) */
      const hold = pc[0] === 'ramp' || pc[0] === 'gap';
      pitch = hold ? lerp(p0, pc[3], ease(Math.min(1, t * 2.5))) : pc[3] * Math.sin(Math.PI * t) + p0 * (1 - Math.min(1, t * 4));
      const d = V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      x += d.x * DS; y += d.y * DS; z += d.z * DS;
      const r = V3(Math.cos(yaw), 0, Math.sin(yaw)), u = new T3.Vector3().crossVectors(r, d).normalize();
      pos.push(V3(x, y, z)); dir.push(d); right.push(r); up.push(u); kind.push(pc[0]);
    }
  });
  C = { n: pos.length, len: pos.length * DS, pos: pos, dir: dir, right: right, up: up, kind: kind };
}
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
const kindAt = s => C.kind[clamp(Math.floor(s / DS), 0, C.n - 1)];
const wallY = x => { const e = Math.abs(x) - FLOOR; return e > 0 ? Math.pow(e / (HW - FLOOR), 2) * WALLH : 0; };
/* local surface point and normal for a pipe position x, or a tube angle th */
function surf(kind, a) {
  if (kind === 'tube') return { x: Math.sin(a) * TR, y: TR - Math.cos(a) * TR, nx: -Math.sin(a), ny: Math.cos(a) };
  const x = clamp(a, -HW, HW), y = wallY(x), e = Math.abs(x) - FLOOR, sl = e > 0 ? 2 * e / Math.pow(HW - FLOOR, 2) * WALLH * Math.sign(x) : 0, l = Math.hypot(sl, 1);
  return { x: x, y: y, nx: -sl / l, ny: 1 / l };
}

/* ---------- the four parts of the world ---------- */
const ZONES = [
  { sky: 'art/sky-depart.webp', asp: 386 / 1024, fog: 0x061620, mush: [0x7ef6ff, 0x5dffc8, 0x9fd8ff], mote: [[.5, 1, 1], [.45, 1, .75]] },     /* the departure: roots */
  { sky: 'art/sky-core.webp', asp: 575 / 1024, fog: 0x0e0b24, mush: [0xc59bff, 0xff9ad5, 0x7ef6ff], mote: [[.8, .62, 1], [.5, 1, 1]] },       /* the garden of cells */
  { sky: 'art/sky-trail.webp', asp: 501 / 1024, fog: 0x170b14, mush: [0xffd27a, 0xff9fb0, 0xffe7b0], mote: [[1, .8, .42], [1, .5, .68]] },    /* the golden trail */
  { sky: null, fog: 0x030914, mush: [0x9ff6ff, 0xdff6ff, 0xffe0a0], mote: [[.75, .9, 1], [1, .9, .7]] }                       /* open space */
];
const zoneAt = s => { const f = s / C.len; return f < .26 ? 0 : f < .52 ? 1 : f < .78 ? 2 : 3; };

/* ---------- the scene ---------- */
const FOV0 = 70, BLOOM = .6;
let R3, SC, CAM, world, jel, orbs, orbData, pops, popData, bubs, stars, skies, photo, photoMat, mats = {}, fogC;
const IM = {};
function loadImgs() { ['plate', 'jelly'].forEach(k => { if (!IM[k]) { const i = new Image(); i.src = 'art/' + k + '.webp'; IM[k] = i; } }); }
const imgsReady = () => ['plate', 'jelly'].every(k => IM[k] && IM[k].complete && IM[k].naturalWidth);
function makeScene() {
  try { R3 = new T3.WebGLRenderer({ canvas: CV, antialias: false, powerPreference: 'high-performance' }); } catch (e) { ok = false; return; }
  R3.setClearColor(0x02060d);
  SC = new T3.Scene(); SC.fog = new T3.Fog(ZONES[0].fog, 30, 200);
  fogC = ZONES.map(z => new T3.Color(z.fog));
  CAM = new T3.PerspectiveCamera(FOV0, 1, .1, 1400);
  const rep = t => { t.wrapS = t.wrapT = T3.MirroredRepeatWrapping; return t; };
  const water = rep(imgTex('art/caustic.webp'));
  mats.water = new T3.MeshBasicMaterial({ map: water, side: T3.DoubleSide, color: 0xe8fbff });
  mats.tube = new T3.MeshBasicMaterial({ map: water, side: T3.DoubleSide, color: 0x9fd2ff });
  mats.rock = new T3.MeshBasicMaterial({ map: rep(imgTex('art/comb.webp')), side: T3.DoubleSide, color: 0xa6d4e0 });
  mats.bark = new T3.MeshBasicMaterial({ map: rep(imgTex('art/bark.webp')), color: 0xdaf2ff });
  mats.cell = new T3.MeshBasicMaterial({ map: imgTex('art/cell.webp'), transparent: true, opacity: .85, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  mats.gold = new T3.MeshBasicMaterial({ color: 0xffcf7a });
  mats.ring = new T3.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false });
  mats.ringG = new T3.MeshBasicMaterial({ color: 0xffd89a, transparent: true, opacity: .8, blending: T3.AdditiveBlending, depthWrite: false });
  mats.cap = new T3.MeshBasicMaterial({ color: 0xffffff });
  mats.stalk = new T3.MeshBasicMaterial({ color: 0x3d6878 });
  mats.crystal = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  mats.nerve = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  const glow = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  mats.glow = glow;
  mats.dots = new T3.PointsMaterial({ map: glow, size: .55, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending });
  mats.big = new T3.PointsMaterial({ map: glow, size: 2.4, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending });
  /* each part's sky: a painted band all round you, drawn behind everything */
  const fadeY = canvasTex(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(.2, '#fff'); g.addColorStop(.8, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  skies = ZONES.map(z => {
    if (!z.sky) return null;
    const t = imgTex(z.sky); t.wrapS = T3.MirroredRepeatWrapping; t.repeat.set(2, 1);
    const R = 620, H = Math.PI * R * z.asp;                     /* two copies round the circle, not stretched */
    const m = new T3.Mesh(new T3.CylinderGeometry(R, R, H, 48, 1, true), new T3.MeshBasicMaterial({ map: t, alphaMap: fadeY, side: T3.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    m.renderOrder = -10; m.visible = false; SC.add(m); return m;
  });
  /* stars that travel with you */
  const sg = new T3.BufferGeometry(), sp = new Float32Array(1600 * 3);
  for (let i = 0; i < 1600; i++) { const th = rnd() * 6.283, ph = Math.acos(rnd() * 2 - 1), r = 420 + rnd() * 140; sp[i * 3] = r * Math.sin(ph) * Math.cos(th); sp[i * 3 + 1] = r * Math.cos(ph); sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
  sg.setAttribute('position', new T3.BufferAttribute(sp, 3));
  stars = new T3.Points(sg, new T3.PointsMaterial({ map: glow, color: 0xcfe9ff, size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
  stars.renderOrder = -9; SC.add(stars);
  /* the jelly (its look is painted in at each start) */
  jel = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthWrite: false }));
  jel.scale.set(2.3, 3.75, 1); jel.renderOrder = 5; SC.add(jel);
  /* bursts */
  const pg = new T3.BufferGeometry(); popData = Array.from({ length: 260 }, () => ({ l: 0, v: new T3.Vector3() }));
  pg.setAttribute('position', new T3.BufferAttribute(new Float32Array(260 * 3).fill(9999), 3));
  pg.setAttribute('color', new T3.BufferAttribute(new Float32Array(260 * 3), 3));
  pops = new T3.Points(pg, new T3.PointsMaterial({ map: glow, size: .7, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  pops.frustumCulled = false; SC.add(pops);
  /* Home in 3D: the plate on a funnel of depth (built at each start, for the screen it starts from) */
  photoMat = new T3.ShaderMaterial({
    uniforms: { map: { value: null }, hole: { value: 0 }, op: { value: 1 }, vp: { value: new T3.Vector2(VPX, VPY) } },
    vertexShader: 'attribute vec2 pp; varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vP = pp; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float hole, op; uniform vec2 vp; varying vec2 vUv; varying vec2 vP; void main(){ vec4 c = texture2D(map, vUv); float a = smoothstep(hole, hole * 1.7 + 1.0, length(vP - vp)) * op; gl_FragColor = linearToOutputTexel(vec4(c.rgb, a)); }',
    transparent: true, depthTest: false, depthWrite: false, side: T3.DoubleSide
  });
  photo = new T3.Group(); SC.add(photo);
  makeBloom();
}

/* ---------- glow: a small bloom pass, so the light in the world actually glows ---------- */
let BL = null;
function makeBloom() {
  const gl = R3.getContext(), half = R3.capabilities.isWebGL2 && (R3.extensions.has('EXT_color_buffer_float') || R3.extensions.has('EXT_color_buffer_half_float'));
  const rt = (depth, hf) => new T3.WebGLRenderTarget(2, 2, { type: hf ? T3.HalfFloatType : T3.UnsignedByteType, depthBuffer: depth });
  BL = { main: rt(true, half), a: rt(false, false), b: rt(false, false), cam: new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T3.Scene(), k: 0, w: 2, h: 2 };
  BL.quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)); BL.quad.frustumCulled = false; BL.sc.add(BL.quad);
  const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', o = { depthTest: false, depthWrite: false };
  BL.bright = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.42, 0.95, l), 1.0); }' }, o));
  BL.blur = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, d: { value: new T3.Vector2() } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' }, o));
  BL.comp = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, g: { value: null }, k: { value: 0 } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t, g; uniform float k; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(g, vUv).rgb * k; vec2 q = vUv - 0.5; c *= 1.0 - k * 0.5 * dot(q, q); gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }' }, o));
  void gl;
}
function bloomSize() {
  const v = R3.getDrawingBufferSize(new T3.Vector2()); BL.w = Math.max(2, v.x >> 2); BL.h = Math.max(2, v.y >> 2);
  BL.main.setSize(v.x, v.y); BL.a.setSize(BL.w, BL.h); BL.b.setSize(BL.w, BL.h);
}
function pass(m, u, target) { Object.assign(m.uniforms, u); BL.quad.material = m; R3.setRenderTarget(target); R3.render(BL.sc, BL.cam); }
function draw() {
  if (!BL || BL.k < .01) { R3.setRenderTarget(null); R3.render(SC, CAM); return; }   /* the first frame is Home exactly: no glow on it */
  R3.setRenderTarget(BL.main); R3.render(SC, CAM);
  pass(BL.bright, { t: { value: BL.main.texture } }, BL.a);
  [1, 2.2].forEach(r => {
    pass(BL.blur, { t: { value: BL.a.texture }, d: { value: new T3.Vector2(r / BL.w, 0) } }, BL.b);
    pass(BL.blur, { t: { value: BL.b.texture }, d: { value: new T3.Vector2(0, r / BL.h) } }, BL.a);
  });
  pass(BL.comp, { t: { value: BL.main.texture }, g: { value: BL.a.texture }, k: { value: BL.k } }, null);
}

/* ---------- Home in 3D ---------- */
const PW = 768, PH = 1376, VPX = 400, VPY = 410, KD = 2850;       /* the plate; its vanishing point, the light at the end of the tunnel */
const depthAt = r => clamp(KD / Math.max(r, 1), 3, 120);          /* a tunnel: the nearer the light, the further away */
function filtered(img, w, h, f) { return canvasTex(w, h, c => { if (f && f !== 'none') c.filter = f; c.drawImage(img, 0, 0, w, h); }); }
function buildPhoto(v) {
  photo.children.forEach(m => m.geometry.dispose()); photo.clear();
  if (photoMat.uniforms.map.value) photoMat.uniforms.map.value.dispose();
  photoMat.uniforms.map.value = filtered(IM.plate, PW, PH, L.placeOf(L.S.place)[3]);
  const tanH = Math.tan(FOV0 * Math.PI / 360), asp = v.vw / v.vh, K = 48, A = 84, pos = [], uv = [], pp = [], ix = [];
  const put = (px, py) => {
    const d = depthAt(Math.hypot(px - VPX, py - VPY)), sx = v.x + px * v.s, sy = v.y + py * v.s;
    pos.push((sx / v.vw * 2 - 1) * tanH * asp * d, (1 - sy / v.vh * 2) * tanH * d, -d); uv.push(px / PW, 1 - py / PH); pp.push(px, py);
  };
  put(VPX, VPY);                                                     /* the centre, then rings out to the corners */
  for (let k = 0; k < K; k++) {
    const r = 3 * Math.pow(1300 / 3, k / (K - 1));
    for (let j = 0; j <= A; j++) { const a = j / A * 6.2832; put(clamp(VPX + r * Math.cos(a), 0, PW), clamp(VPY + r * Math.sin(a), 0, PH)); }
  }
  for (let j = 0; j < A; j++) ix.push(0, 1 + j, 2 + j);
  for (let k = 0; k < K - 1; k++) for (let j = 0; j < A; j++) { const a = 1 + k * (A + 1) + j, b = a + A + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setAttribute('pp', new T3.Float32BufferAttribute(pp, 2)); g.setIndex(ix);
  const m = new T3.Mesh(g, photoMat); m.frustumCulled = false; m.renderOrder = 10; photo.add(m);
  photoMat.uniforms.hole.value = 0; photoMat.uniforms.op.value = 1; photo.visible = true;
}
function paintJelly() {
  const old = jel.material.map; jel.material.map = filtered(IM.jelly, 498, 815, L.look(L.S.wear)[3]); jel.material.needsUpdate = true; if (old) old.dispose();
}
/* the way out of the corner: where the Home camera and the jelly are, and where the ride takes over */
const FWD = V3(0, 0, -1), S0 = 104, V0 = 44;   /* the ride takes over at S0: the stream runs on behind the corner, so you fly in over water */
function plan(v) {
  const tanH = Math.tan(FOV0 * Math.PI / 360), asp = v.vw / v.vh;
  const ray = (sx, sy) => V3((sx / v.vw * 2 - 1) * tanH * asp, (1 - sy / v.vh * 2) * tanH, -1);
  const Hq = new T3.Quaternion().setFromUnitVectors(ray(v.x + VPX * v.s, v.y + VPY * v.s).normalize(), FWD), Hp = frameAt(S0 - 98, {}).p.clone().add(V3(0, 4.2, 0));
  const jpx = (v.jx - v.x) / v.s, jpy = (v.jy - v.y) / v.s, dJ = depthAt(Math.hypot(jpx - VPX, jpy - VPY + v.jh / v.s * .3));
  const J0 = ray(v.jx, v.jy).multiplyScalar(dJ).applyQuaternion(Hq).add(Hp);
  const f = frameAt(S0, {}), J3 = f.p.clone().addScaledVector(f.u, 1.55), back = 8.5 + (V0 - 24) * .05;
  const fb = frameAt(S0 - back, {}), C3 = fb.p.clone().addScaledVector(fb.u, 1.55 + 3.6);
  const dc = new T3.PerspectiveCamera(); dc.position.copy(C3); dc.up.copy(f.u); dc.lookAt(J3.clone().addScaledVector(f.d, 7).addScaledVector(f.u, .6));
  return {
    t: 0, delay: L.RM ? 0 : .38, T: L.RM ? 1.3 : 2.8, Hp: Hp, Hq: Hq, Q3: dc.quaternion.clone(), h0: v.jh / v.vh * 2 * tanH * dJ,
    C1: Hp.clone().add(V3(0, 0, -22)), C2: C3.clone().add(V3(0, 1, 22)), C3: C3,
    J0: J0, J1: J0.clone().add(V3(0, 2.6, -20)), J2: frameAt(S0 - 20, {}).p.clone().add(V3(0, 3.2, 0)), J3: J3, up: f.u.clone()
  };
}

/* ---------- build the course and fill the world along it ---------- */
const F2 = {}, UPV = V3(0, 1, 0), M4 = new T3.Matrix4(), QQ = new T3.Quaternion(), QR = new T3.Quaternion(), SV = new T3.Vector3(), PV = new T3.Vector3(), COL = new T3.Color();
function buildWorld() {
  if (world) { world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); SC.remove(world); }
  world = new T3.Group(); SC.add(world);
  const XS = [-HW - 1.2, -HW, -6.4, -5.6, -4.8, -FLOOR, -2, 0, 2, FLOOR, 4.8, 5.6, 6.4, HW, HW + 1.2];
  function strip(i0, i1, kind) {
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
        else { wl.push(tmp.x, tmp.y, tmp.z); wu.push(s / 12, (lx + HW) / 5); }
      }
      if (kind !== 'tube') for (let j = 0; j < 5; j++) {
        const lx = -FLOOR + j * FLOOR / 2; tmp.copy(p).addScaledVector(r, lx).addScaledVector(u, .02);
        fl.push(tmp.x, tmp.y, tmp.z); fu.push(s / 16, j / 3);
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
  /* ramps: golden kickers */
  for (let i = 1; i < C.n; i++) if (C.kind[i] === 'ramp' && C.kind[i - 1] !== 'ramp') {
    let j = i; while (j < C.n && C.kind[j] === 'ramp') j++;
    for (let k = i; k < j - 1; k += 2) { const g = new T3.BoxGeometry(FLOOR * 2 - .4, .12, DS * 1.1), m = new T3.Mesh(g, k % 4 ? mats.gold : mats.ring); m.position.copy(C.pos[k]).addScaledVector(C.up[k], .1); m.lookAt(tmp.copy(m.position).add(C.dir[k])); world.add(m); }
  }
  fill();
  /* light orbs in lines and arcs */
  orbData = [];
  let s = S0 + 50;
  while (s < C.len - 70) {
    const k = kindAt(s);
    if (k === 'gap' || k === 'ramp') { s += 10; continue; }
    const n = 6 + Math.floor(rnd() * 5), x0 = (rnd() - .5) * 10, wave = rnd() < .5;
    for (let i = 0; i < n; i++) {
      const ss = s + i * 4, kk = kindAt(ss);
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
  /* glass bubbles drifting beside the stream */
  for (let s2 = 40; s2 < C.len; s2 += 18 + rnd() * 26) {
    const f = frameAt(s2, F2), side = rnd() < .5 ? -1 : 1, sp = new T3.Sprite(new T3.SpriteMaterial({ map: bt[Math.floor(rnd() * 3)], transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: .8 }));
    sp.position.copy(f.p).addScaledVector(f.r, side * (HW + 4 + rnd() * 18)).addScaledVector(f.u, 3 + rnd() * 16); const z = 2 + rnd() * 5; sp.scale.set(z, z, 1); world.add(sp);
  }
  /* galaxies far off, more of them out in open space */
  const gt = imgTex('art/galaxy.webp');
  for (let s2 = 150; s2 < C.len; s2 += zoneAt(Math.min(C.len - 1, s2)) === 3 ? 70 : 240) {
    const f = frameAt(s2 + 160, F2), sp = new T3.Sprite(new T3.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
    sp.position.copy(f.p).addScaledVector(f.r, (rnd() - .5) * 240).addScaledVector(f.u, 60 + rnd() * 70).addScaledVector(f.d, 120); const z = 60 + rnd() * 60; sp.scale.set(z, z, 1); sp.material.rotation = rnd() * 6; world.add(sp);
  }
  /* the light at the end of the first tunnel: what you see through the painting as it opens, and the gate into the world */
  const lf = frameAt(S0 + 46, {}), lg = new T3.Sprite(new T3.SpriteMaterial({ map: mats.glow, color: 0xcff4ff, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
  lg.position.copy(lf.p).addScaledVector(lf.u, 5); lg.scale.set(34, 34, 1); world.add(lg);
  const lr = new T3.Mesh(new T3.TorusGeometry(HW + 1.6, .4, 8, 56), mats.ring); lr.position.copy(lg.position); lr.lookAt(tmp.copy(lr.position).add(lf.d)); world.add(lr);
  /* the way out: a ring of light, and a golden one around it */
  const fs = (C.n - 25) * DS, ff = frameAt(fs, {});
  [[new T3.TorusGeometry(12, .55, 10, 64), mats.ring], [new T3.TorusGeometry(14, .22, 8, 64), mats.ringG]].forEach(x => {
    const m = new T3.Mesh(x[0], x[1]); m.position.copy(ff.p).addScaledVector(ff.u, 5); m.lookAt(tmp.copy(m.position).add(ff.d)); world.add(m);
  });
  const fg = new T3.Sprite(new T3.SpriteMaterial({ map: mats.glow, color: 0x9ff6ff, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); fg.material.opacity = .55; fg.position.copy(ff.p).addScaledVector(ff.u, 5).addScaledVector(ff.d, 4); fg.scale.set(30, 30, 1); world.add(fg);
  C.finish = fs;
  /* orbs as one point cloud */
  const og = new T3.BufferGeometry(), op = new Float32Array(orbData.length * 3), oc = new Float32Array(orbData.length * 3);
  orbData.forEach((o, i) => { const f = frameAt(o.s, {}), q = surf(o.k, o.a); tmp.copy(f.p).addScaledVector(f.r, q.x).addScaledVector(f.u, q.y); tmpN.copy(f.r).multiplyScalar(q.nx).addScaledVector(f.u, q.ny); tmp.addScaledVector(tmpN, o.h); op.set([tmp.x, tmp.y, tmp.z], i * 3); oc.set(o.gold ? [1, .82, .5] : [.55, 1, 1], i * 3); });
  og.setAttribute('position', new T3.BufferAttribute(op, 3)); og.setAttribute('color', new T3.BufferAttribute(oc, 3));
  orbs = new T3.Points(og, new T3.PointsMaterial({ map: mats.glow, size: 1.5, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  world.add(orbs);
}
function ringAt(i, r) {
  const k = Math.min(C.n - 1, i), m = new T3.Mesh(new T3.TorusGeometry(r + .3, .35, 6, 36), mats.ring);
  m.position.copy(C.pos[k]).addScaledVector(C.up[k], r === TR ? TR : 2); m.lookAt(tmp.copy(m.position).add(C.dir[k])); world.add(m);
}
/* a glowing strand along points (nerves, roots of light): a thin four-sided tube, merged into one mesh */
function strand(pts, r0, cA, cB, P, CC, I) {
  const n = pts.length, base = P.length / 3, T = new T3.Vector3(), N = new T3.Vector3(), B = new T3.Vector3(), X1 = V3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    N.crossVectors(T, Math.abs(T.y) > .9 ? X1 : UPV).normalize(); B.crossVectors(T, N);
    const f = i / (n - 1), r = r0 * (1 - .75 * f), dim = 1 - .45 * f;
    for (let k = 0; k < 4; k++) { const a = k * 1.5708, c = Math.cos(a) * r, s = Math.sin(a) * r; P.push(pts[i].x + N.x * c + B.x * s, pts[i].y + N.y * c + B.y * s, pts[i].z + N.z * c + B.z * s); CC.push(lerp(cA[0], cB[0], f) * dim, lerp(cA[1], cB[1], f) * dim, lerp(cA[2], cB[2], f) * dim); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = base + i * 4 + k, b = base + i * 4 + (k + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); }
}
function fill() {
  const at = (s, lat, h, out) => { const f = frameAt(s, F2); return (out || new T3.Vector3()).copy(f.p).addScaledVector(f.r, lat).addScaledVector(f.u, h); };
  const pick = a => a[Math.floor(rnd() * a.length)], open = s => { const k = kindAt(s); return k === 'pipe' || k === 'finish'; };
  const gp = [], gc = [];                                  /* big glows: mushroom caps, crystal tips, nerve cells */
  /* glowing mushrooms along both rims */
  const mush = [];
  for (let s = 18; s < C.len - 30; s += 1.6 + rnd() * 2.4) {
    if (!open(s)) continue;
    const z = zoneAt(s); if (z === 3 && rnd() < .75) continue;
    const side = rnd() < .5 ? -1 : 1, n = 1 + Math.floor(rnd() * 3), lat0 = side * (HW + .3 + rnd() * .8);
    for (let i = 0; i < n; i++) mush.push({ s: s + rnd() * 1.2, lat: lat0 + side * rnd() * .6, h: .5 + rnd() * (z === 1 ? 2.8 : 1.9), r: .28 + rnd() * .6, c: pick(ZONES[z].mush) });
  }
  const stalks = new T3.InstancedMesh(new T3.CylinderGeometry(.06, .11, 1, 5).translate(0, .5, 0), mats.stalk, mush.length);
  const caps = new T3.InstancedMesh(new T3.SphereGeometry(1, 10, 5, 0, 6.2832, 0, 1.5708), mats.cap, mush.length);
  mush.forEach((m, i) => {
    const f = frameAt(m.s, F2); PV.copy(f.p).addScaledVector(f.r, m.lat).addScaledVector(f.u, WALLH + .38);
    QQ.setFromUnitVectors(UPV, tmp.copy(f.u).addScaledVector(f.r, Math.sign(m.lat) * (.15 + rnd() * .35)).normalize());
    M4.compose(PV, QQ, SV.set(1, m.h, 1)); stalks.setMatrixAt(i, M4);
    PV.addScaledVector(tmp, m.h); M4.compose(PV, QQ, SV.set(m.r, m.r * .65, m.r)); caps.setMatrixAt(i, M4); caps.setColorAt(i, COL.set(m.c));
    if (rnd() < .6) { gp.push(PV.x, PV.y + .15, PV.z); COL.set(m.c); gc.push(COL.r * .8, COL.g * .8, COL.b * .8); }
  });
  world.add(stalks, caps);
  /* crystal clusters: the garden mostly, a few in the roots */
  const cry = [];
  for (let s = 30; s < C.len - 30; s += 5 + rnd() * 9) {
    const z = zoneAt(s); if (!(z === 1 || (z === 0 && rnd() < .3) || (z === 2 && rnd() < .15)) || !open(s)) continue;
    const side = rnd() < .5 ? -1 : 1, far = rnd() < .45, lat = side * (far ? HW + 4 + rnd() * 16 : HW + .7 + rnd() * .8), h = far ? WALLH - 3 + rnd() * 10 : WALLH + .3, n = 3 + Math.floor(rnd() * 4), big = far ? 1.6 + rnd() * 1.4 : 1;
    for (let i = 0; i < n; i++) cry.push({ s: s + (rnd() - .5) * 1.4 * big, lat: lat + (rnd() - .5) * 1.4 * big, h: h, w: (.22 + rnd() * .3) * big, l: (.9 + rnd() * 1.8) * big, tilt: (rnd() - .5) * 1.1, c: pick([0x7ef6ff, 0x8affd0, 0xb9a6ff, 0xcff9ff]) });
  }
  const crys = new T3.InstancedMesh(new T3.OctahedronGeometry(1, 0), mats.crystal, cry.length);
  cry.forEach((c, i) => {
    const f = frameAt(c.s, F2); PV.copy(f.p).addScaledVector(f.r, c.lat).addScaledVector(f.u, c.h);
    QQ.setFromUnitVectors(UPV, f.u); QR.setFromAxisAngle(f.d, c.tilt); QQ.premultiply(QR);
    M4.compose(PV, QQ, SV.set(c.w, c.l, c.w)); crys.setMatrixAt(i, M4); crys.setColorAt(i, COL.set(c.c));
    if (rnd() < .3) { tmp.copy(UPV).applyQuaternion(QQ); gp.push(PV.x + tmp.x * c.l, PV.y + tmp.y * c.l, PV.z + tmp.z * c.l); COL.set(c.c); gc.push(COL.r * .6, COL.g * .6, COL.b * .6); }
  });
  world.add(crys);
  /* cells: big glowing honeycomb spheres floating off the stream */
  const cel = [];
  for (let s = 40; s < C.len - 20; s += 12 + rnd() * 16) {
    const z = zoneAt(s); if (z === 3 || (z !== 1 && rnd() < .55)) continue;
    const side = rnd() < .5 ? -1 : 1; cel.push({ s: s, lat: side * (HW + 9 + rnd() * 34), h: -10 + rnd() * 36, r: 3 + rnd() * (z === 1 ? 11 : 7) });
  }
  const cells = new T3.InstancedMesh(new T3.SphereGeometry(1, 20, 14), mats.cell, cel.length);
  cel.forEach((c, i) => { at(c.s, c.lat, c.h, PV); QQ.setFromEuler(new T3.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); M4.compose(PV, QQ, SV.set(c.r, c.r, c.r)); cells.setMatrixAt(i, M4); });
  cells.renderOrder = 2; world.add(cells);
  /* roots: arches over the stream and branches across it, thick in the departure */
  for (let s = 24; s < C.len - 40; s += (zoneAt(s) === 0 ? 13 : 48) + rnd() * 14) {
    if (!open(s) || zoneAt(s) === 3) continue;
    const f = frameAt(s, F2);
    if (rnd() < .5) {
      const m = new T3.Mesh(new T3.TorusGeometry(HW + 2 + rnd() * 3.5, .6 + rnd() * .7, 7, 24, Math.PI), mats.bark);
      m.position.copy(f.p).addScaledVector(f.u, WALLH * .55);
      m.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(f.r, f.u, tmp.copy(f.d).negate())); m.rotateZ((rnd() - .5) * .5);
      world.add(m);
    } else {
      const len = 44 + rnd() * 20, m = new T3.Mesh(new T3.CylinderGeometry(.45 + rnd() * .6, .8 + rnd() * .9, len, 7), mats.bark);
      m.position.copy(f.p).addScaledVector(f.r, (rnd() - .5) * 8).addScaledVector(f.u, WALLH + 4 + rnd() * 8);
      m.quaternion.setFromUnitVectors(UPV, tmp.copy(f.r).addScaledVector(f.d, (rnd() - .5) * 1.2).addScaledVector(f.u, (rnd() - .5) * .7).normalize());
      world.add(m);
    }
  }
  /* the golden trail: nerve cells with branching strands, some reaching across the stream */
  const P = [], CC = [], I = [];
  for (let s = 40; s < C.len - 30; s += 8 + rnd() * 9) {
    const z = zoneAt(s); if (z !== 2 && !(z === 1 && rnd() < .12)) continue;
    const side = rnd() < .5 ? -1 : 1, soma = at(s, side * (HW + 6 + rnd() * 30), -6 + rnd() * 30); if (Math.abs(soma.y - frameAt(s, F2).p.y) < 12 && rnd() < .5) soma.y += 10;
    const gold = [1, .78 + rnd() * .1, .38], rose = rnd() < .5 ? [1, .42, .62] : [1, .62, .3];
    const nd = 5 + Math.floor(rnd() * 4);
    for (let d = 0; d < nd; d++) {
      const pts = [soma.clone()], dir = V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
      for (let k = 0; k < 7 + Math.floor(rnd() * 5); k++) { dir.add(V3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.7)).normalize(); pts.push(pts[pts.length - 1].clone().addScaledVector(dir, 2 + rnd() * 3)); }
      strand(pts, .46, gold, rose, P, CC, I);
    }
    if (rnd() < .4) {     /* an axon across the stream, overhead */
      const end = at(s + 8 + rnd() * 10, -side * (HW + 8 + rnd() * 20), WALLH + 8 + rnd() * 12), pts = [];   /* well over your head */
      for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push(soma.clone().lerp(end, t).add(V3((rnd() - .5) * 1.4, Math.sin(t * Math.PI) * 6 + (rnd() - .5) * 1.4, (rnd() - .5) * 1.4))); }
      strand(pts, .36, gold, [1, .9, .6], P, CC, I);
    }
    gp.push(soma.x, soma.y, soma.z); gc.push(1, .8, .45);
  }
  if (I.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(CC, 3)); g.setIndex(I); const m = new T3.Mesh(g, mats.nerve); m.renderOrder = 3; world.add(m); }
  /* motes: light hanging in the air, coloured by the part of the world */
  const mp = [], mc = [];
  for (let i = 0; i < 2800; i++) {
    const s = rnd() * C.len, z = zoneAt(s), side = rnd() < .5 ? -1 : 1, c = pick(ZONES[z].mote), b = .55 + rnd() * .45;
    const inside = rnd() < .3;    /* never right in front of the lens: outside the channel, or high above it */
    at(s, inside ? (rnd() - .5) * 2 * HW : side * (HW + 1.5 + rnd() * 32), inside ? 9 + rnd() * 14 : 1 + rnd() * 22, PV); mp.push(PV.x, PV.y, PV.z); mc.push(c[0] * b, c[1] * b, c[2] * b);
  }
  const pts = (p, c, m) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); const o = new T3.Points(g, m); world.add(o); };
  pts(mp, mc, mats.dots); if (gp.length) pts(gp, gc, mats.big);
}

/* ---------- the ride ---------- */
let G = null, raf = 0, last = 0, vw = 0, vh = 0, on = false;
function size() {
  const s = L.world.size(); vw = s[0]; vh = s[1];
  if (!R3) return;
  R3.setPixelRatio(Math.min(1.5, (devicePixelRatio || 1) * L.zoom())); R3.setSize(vw, vh, false); CV.style.width = vw + 'px'; CV.style.height = vh + 'px';
  CAM.aspect = vw / vh; CAM.updateProjectionMatrix(); bloomSize();
}
function warm() { if (!ok || R3) return; loadImgs(); makeScene(); if (!ok) return; seed = 7; }
function begin() {
  if (!ok) return noGL();
  loadImgs();
  if (!R3) { makeScene(); if (!ok) return noGL(); }
  if (!imgsReady()) { clearTimeout(begin.t); begin.t = setTimeout(begin, 60); return; }
  seed = (Date.now() % 100000) + 7; buildCourse(); buildWorld(); size();
  const v = L.world.view();
  paintJelly(); buildPhoto(v);
  G = { s: S0, a: 0, th: 0, v: V0, y: null, vy: 0, air: false, got: 0, state: 'go', t: 0, camP: null, camU: new T3.Vector3(0, 1, 0), fov: FOV0, tilt: 0, done: false, dep: plan(v) };
  photo.position.copy(G.dep.Hp); photo.quaternion.copy(G.dep.Hq);
  jel.material.depthTest = false; jel.renderOrder = 20;
  skies.forEach(m => { if (m) { m.material.opacity = 0; m.visible = false; } });
  SC.fog.color.copy(fogC[0]); BL.k = 0;
  END.classList.remove('on'); HINT.style.opacity = 0; setScore(); PROG.style.width = '0%';
  frame(0); RUN.classList.add('ready');                 /* only shown once its first frame, Home in 3D, is drawn */
  last = performance.now(); on = true; if (!raf) raf = requestAnimationFrame(loop);
}
function noGL() { RUN.classList.add('ready'); HINT.textContent = 'This ride needs a newer browser.'; HINT.style.opacity = 1; }
function start() { clearTimeout(begin.t); begin(); }
function stop() { clearTimeout(begin.t); on = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } G = null; END.classList.remove('on'); RUN.classList.remove('ready'); }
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
/* out of the corner: the camera leaves Home's view, the jelly lifts off its rock and both go through the light */
function depart(dt) {
  const D = G.dep; D.t += dt;
  const t = clamp((D.t - D.delay) / D.T, 0, 1), u = 1.65 * t * t - .65 * t * t * t;
  bez(D.Hp, D.C1, D.C2, D.C3, u, CAM.position);
  CAM.quaternion.copy(D.Hq).slerp(D.Q3, ease(clamp(t * 1.12, 0, 1)));
  bez(D.J0, D.J1, D.J2, D.J3, u, jel.position);
  const wake = D.t < D.delay ? 1 + Math.sin(D.t / D.delay * Math.PI) * .07 : 1, h = lerp(D.h0, 3.75, ease(t));
  jel.scale.set(h * .613 * wake, h / wake, 1); jel.material.rotation = Math.sin(t * Math.PI) * -.18;
  photoMat.uniforms.hole.value = 560 * ease(clamp((t - .16) / .55, 0, 1));
  photoMat.uniforms.op.value = 1 - ease(clamp((t - .5) / .36, 0, 1));
  photo.visible = photoMat.uniforms.op.value > .003;
  G.fov = lerp(FOV0, 66 + (V0 - 24) * .45, ease(t)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  BL.k = L.RM ? BLOOM * .6 * ease(t) : BLOOM * ease(clamp((t - .12) / .6, 0, 1));
  if (t > .7 && !D.hint) { D.hint = true; HINT.textContent = 'Drag to steer'; HINT.style.opacity = 1; }
  if (t >= 1) {
    G.state = 'ride'; G.t = 0; G.camP = CAM.position.clone(); G.camU.copy(D.up); photo.visible = false;
    jel.material.depthTest = true; jel.renderOrder = 5; G.hintOff = 2.4; pop(jel.position, 30, true);
  }
}
const F = {}, FB = {}, OFF = new T3.Vector3(), JP = new T3.Vector3(), JN = new T3.Vector3(), LOOK = new T3.Vector3(), CP = new T3.Vector3();
function frame(dt) {
  G.t += dt;
  if (G.state === 'go') { depart(dt); world3(dt, 0); return; }
  const fr = frameAt(G.s, F), tube = fr.k === 'tube';
  if (G.hintOff && G.t > G.hintOff) { G.hintOff = 0; HINT.style.opacity = 0; }
  /* steering */
  if (G.state === 'ride') {
    if (tube) G.th += drag.dx * 4.6 + key.dx * dt * 2.6; else G.a = clamp(G.a + drag.dx * 21 + key.dx * dt * 13, -HW + .4, HW - .4);
    drag.dx = 0;
    /* tube entry and exit keep you where you are */
    if (tube && G.prev !== 'tube') G.th = Math.asin(clamp(G.a / TR, -1, 1));
    if (!tube && G.prev === 'tube') { G.th = Math.atan2(Math.sin(G.th), Math.cos(G.th)); G.a = clamp(Math.sin(G.th) * TR, -HW + .4, HW - .4); }
    if (!tube && !drag.on && Math.abs(G.a) > FLOOR) G.a -= Math.sign(G.a) * dt * 3;  /* the walls let you slide gently back down */
    else if (!drag.on && !key.dx) G.th *= Math.pow(.993, dt * 60);
    /* speed: gravity on drops, a top speed */
    G.v = clamp(G.v + (1.2 - fr.d.y * 26) * dt, 24, 62);
    G.s += G.v * dt;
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
    PROG.style.width = clamp((G.s - S0) / (C.finish - S0) * 100, 0, 100).toFixed(1) + '%';
    if (G.s >= C.finish && !G.done) finish();
  }
  /* the camera chases: behind and above, rolling with the surface in the tubes; at the finish it swings round in front */
  const sw = G.state === 'end' ? Math.min(1, (G.endT || 0) / 1.4) : 0, ez = sw * sw * (3 - 2 * sw);
  const back = lerp(8.5 + (G.v - 24) * .05, -10, ez), high = lerp(3.6 + (G.air ? Math.min(3, lift * .25) : 0), 2.4, ez);
  const up = tmpN.copy(fr.u).lerp(JN, tube && !L.RM ? .92 : .25).normalize();
  /* the camera sits back along the course itself, so it stays inside the channel on the turns */
  const sb = G.s - back, fb = frameAt(Math.max(0, sb), FB);
  OFF.subVectors(pos, fr.p);
  if (G.air) CP.copy(pos).addScaledVector(fr.d, -back).addScaledVector(up, high);
  else CP.copy(fb.p).addScaledVector(fb.r, OFF.dot(fr.r) * .8).addScaledVector(fb.u, OFF.dot(fr.u)).addScaledVector(fb.d, OFF.dot(fr.d) + Math.min(0, sb))
    .addScaledVector(fb.u.lerp(up, .5).normalize(), high);
  if (!G.camP) { G.camP = CP.clone(); G.camU.copy(up); }
  const k = 1 - Math.exp(-dt * (G.air ? 14 : tube ? 7 : 6));
  G.camP.lerp(CP, k); G.camU.lerp(up, 1 - Math.exp(-dt * 5)).normalize();
  CAM.position.copy(G.camP);
  if (shake > 0) { CAM.position.x += (rnd() - .5) * shake * .6; CAM.position.y += (rnd() - .5) * shake * .6; shake = Math.max(0, shake - dt * 2); }
  CAM.up.copy(G.camU);
  LOOK.copy(pos).addScaledVector(fr.d, 7 * (1 - ez)).addScaledVector(up, .6 * (1 - ez) + 2.2 * ez);
  CAM.lookAt(LOOK);
  const fov = L.RM ? 70 : 66 + (G.v - 24) * .45; G.fov = lerp(G.fov, fov, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  BL.k = lerp(BL.k, G.state === 'end' ? BLOOM * .25 : L.RM ? BLOOM * .6 : BLOOM, Math.min(1, dt * 2));   /* calmer under the card */
  world3(dt, zoneAt(G.s));
}
/* what lives around you: bursts, the sky of the part you are in, its haze, the stars, the water */
function world3(dt, z) {
  const pa = pops.geometry.attributes.position; let any = false;
  popData.forEach((d, i) => { if (d.l <= 0) return; any = true; d.l -= dt * 1.4; d.v.y -= 9 * dt; pa.setXYZ(i, pa.getX(i) + d.v.x * dt, pa.getY(i) + d.v.y * dt, pa.getZ(i) + d.v.z * dt); if (d.l <= 0) pa.setXYZ(i, 0, -9999, 0); });
  if (any) pa.needsUpdate = true;
  const f = Math.min(1, dt * 1.1);
  skies.forEach((m, i) => { if (!m) return; const mt = m.material; mt.opacity += ((i === z ? 1 : 0) - mt.opacity) * f; m.visible = mt.opacity > .01; m.position.copy(CAM.position); });
  SC.fog.color.lerp(fogC[z], f);
  stars.position.copy(CAM.position);
  mats.water.map.offset.x -= dt * .22;
  draw();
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

/* ---------- controls: drag left and right ---------- */
const drag = { on: false, x: 0, dx: 0, last: 0 }, key = { dx: 0 };
RUN.addEventListener('pointerdown', e => {
  if (e.target.closest('button,.chip,.card')) return;
  drag.on = true; drag.x = e.clientX; drag.dx = 0;
  try { RUN.setPointerCapture(e.pointerId); } catch (er) {}
});
RUN.addEventListener('pointermove', e => {
  if (!drag.on || !G) return;
  const dx = (e.clientX - drag.x) / L.zoom(); drag.x = e.clientX;
  if (G.state !== 'ride') return;
  drag.dx += dx / vw; drag.last = clamp(dx / 6, -1, 1);
});
const release = () => { drag.on = false; };
RUN.addEventListener('pointerup', release); RUN.addEventListener('pointercancel', release);
addEventListener('keydown', e => {
  if (!G || !on) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') key.dx = -1; if (e.key === 'ArrowRight' || e.key === 'd') key.dx = 1;
});
addEventListener('keyup', e => { if (['ArrowLeft', 'ArrowRight', 'a', 'd'].indexOf(e.key) >= 0) key.dx = 0; });
$('#rx').onclick = () => { if (G && G.state === 'ride' && G.got) { G.s = C.finish; finish(); return; } L.back(); };
$('#eHome').onclick = () => L.back();
$('#eAgain').onclick = () => { END.classList.remove('on'); begin(); };
L.runner = { start: start, stop: stop, resize: () => { if (on) size(); } };
setTimeout(warm, 1500);      /* get the 3D ready while Home is idle, so a tap starts at once */
})();
