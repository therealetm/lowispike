/* LOWiSPIKE world · Home and the game are one live 3D world (Emmanuel, 6 Dec 2026, after InCell VR: "you are truly driving
   around or floating around your inner world ... this spinal, and you can go around it, and you have to dodge this and do that,
   and you get points"; and "our home screen should actually be almost like a 3D world ... one continuation from the home
   screen to the game"). Home is this scene at rest: the jelly floats over the start of a glowing stream, the app bubbles hang
   in the same space and the camera breathes. Tap the jelly and the camera drops in behind it: the ride starts from that very
   frame, nothing fades. Drag to circle the stream (the world rolls so the jelly stays on top), catch light, dodge the red sugar
   spikes, take the gold arrows for speed. A spike only slows you down: there is no fail state. Out through the ring of light
   and back to the same corner. Light is paid at the end, capped per day. Only one jelly is ever drawn. three.js r160. */
(function () {
'use strict';
const L = window.L, $ = L.$, T3 = window.THREE, W = $('#world');
const RUN = $('#run'), END = $('#end'), HINT = $('#hint'), PROG = $('#prog i'), HURT = $('#hurt'), COMBO = $('#combo'), FLASH = $('#flash'), CAP = 40;
function noGL() { RUN.classList.add('ready'); HINT.textContent = 'This ride needs a newer browser.'; HINT.style.opacity = 1; }
if (!T3) { L.eng = null; L.runner = { start: noGL, stop: () => {}, resize: () => {} }; setTimeout(() => L.world.fallback(), 0); return; }
let ok = true, ready = false;

/* ---------- small helpers ---------- */
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const ease5 = t => t * t * t * (t * (t * 6 - 15) + 10), TAU = Math.PI * 2, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const V3 = (x, y, z) => new T3.Vector3(x || 0, y || 0, z || 0);
let MGR = null;
function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t; }
function tex(src, rep) { const t = new T3.TextureLoader(MGR).load(src); t.colorSpace = T3.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T3.MirroredRepeatWrapping; return t; }

/* ---------- the course: one long glowing stream through the body, sampled every DS metres ---------- */
const DS = 1.5, RS = 1.7, RJ = RS + 1.25, S0 = 24, V0 = 25, V1 = 35;   /* step, stream radius, where the jelly rides, Home spot, speeds */
let C = null;
function buildCourse() {
  /* pieces: [kind, length, yaw change, pitch]: Home sits on a straight start, then bends, rises and drops, then the way out */
  const P = [['calm', 72, 0, 0]], turn = () => (rnd() < .5 ? -1 : 1) * (.3 + rnd() * .85);
  let len = 72;
  while (len < 1450) { const l = 70 + rnd() * 90; P.push(['run', l, turn(), rnd() < .3 ? -.42 : (rnd() - .5) * .5]); len += l; }
  P.push(['calm', 46, 0, 0], ['finish', 96, 0, 0]);
  const pos = [], dir = [], right = [], up = [];
  let x = 0, y = 0, z = 0, yaw = 0, fin = 0;
  P.forEach(pc => {
    const n = Math.max(2, Math.round(pc[1] / DS)), yaw0 = yaw;
    if (pc[0] === 'finish') fin = pos.length * DS + 22;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n, pitch = pc[3] * Math.sin(Math.PI * t);
      yaw = yaw0 + pc[2] * ease(t);
      const d = V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      x += d.x * DS; y += d.y * DS; z += d.z * DS;
      const r = V3(Math.cos(yaw), 0, Math.sin(yaw));
      pos.push(V3(x, y, z)); dir.push(d); right.push(r); up.push(new T3.Vector3().crossVectors(r, d).normalize());
    }
  });
  C = { n: pos.length, len: pos.length * DS, pos: pos, dir: dir, right: right, up: up, finish: fin };
  C.zs = [.27, .53, .8].map(f => f * C.len);
}
function frameAt(s, out) {
  const f = clamp(s / DS, 0, C.n - 1.001), a = Math.floor(f), b = Math.min(C.n - 1, a + 1), t = f - a;
  out.p = (out.p || new T3.Vector3()).lerpVectors(C.pos[a], C.pos[b], t);
  out.d = (out.d || new T3.Vector3()).lerpVectors(C.dir[a], C.dir[b], t).normalize();
  out.r = (out.r || new T3.Vector3()).lerpVectors(C.right[a], C.right[b], t).normalize();
  out.u = (out.u || new T3.Vector3()).lerpVectors(C.up[a], C.up[b], t).normalize();
  return out;
}
/* the direction out from the stream at angle th: 0 is up, positive turns to the right */
const nAt = (f, th, out) => out.copy(f.r).multiplyScalar(Math.sin(th)).addScaledVector(f.u, Math.cos(th));

/* ---------- the four parts of the world, after his storyboard ---------- */
const ZONES = [
  { sky: 'art/sky-depart.webp', asp: 386 / 1024, fog: 0x071824, tint: [.34, .92, 1], mote: [[.5, 1, 1], [.45, 1, .75]] },        /* the departure: roots */
  { sky: 'art/sky-core.webp', asp: 575 / 1024, fog: 0x0f0c28, tint: [.7, .55, 1], mote: [[.8, .62, 1], [.5, 1, 1]] },           /* the garden of cells */
  { sky: 'art/sky-trail.webp', asp: 501 / 1024, fog: 0x190c16, tint: [1, .7, .38], mote: [[1, .8, .42], [1, .5, .68]] },         /* the golden trail */
  { sky: null, fog: 0x040a16, tint: [.6, .85, 1], mote: [[.75, .9, 1], [1, .9, .7]] }                                         /* open space */
];
const zoneAt = s => s < C.zs[0] ? 0 : s < C.zs[1] ? 1 : s < C.zs[2] ? 2 : 3;
function tintAt(s) {
  for (let k = 0; k < 3; k++) {
    const d = s - C.zs[k];
    if (Math.abs(d) < 24) { const t = ease((d + 24) / 48), A = ZONES[k].tint, B = ZONES[k + 1].tint; return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; }
  }
  return ZONES[zoneAt(s)].tint;
}

/* ---------- the scene ---------- */
const FOVH = 60, BLOOM = .62;
let R3, SC, SCJ, CAM, DUM, CV, world = null, jel, pops, popData, stars, skies, fogC, glowT, bt = [], gt;
const mats = {}, U = { time: { value: 0 }, fogC: { value: new T3.Color() }, fogN: { value: 34 }, fogF: { value: 230 } }, IM = {};
/* the stream: flowing light with a bright rim, rings every 6 m and pulses running ahead */
const SV = 'attribute vec3 tint; attribute float sd; uniform float fogN, fogF; varying vec2 vUv; varying vec3 vT; varying float vS, vF, vFog;' +
  'void main(){ vUv = uv; vT = tint; vS = sd; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);' +
  ' vF = abs(dot(n, normalize(-mv.xyz))); vFog = smoothstep(fogN, fogF, -mv.z); gl_Position = projectionMatrix * mv; }';
const SF = 'uniform sampler2D map; uniform float time; uniform vec3 fogC; varying vec2 vUv; varying vec3 vT; varying float vS, vF, vFog;' +
  'void main(){ vec3 tx = texture2D(map, vUv + vec2(-time * .3, time * .04)).rgb; float rim = pow(1. - vF, 2.);' +
  ' float rib = smoothstep(.93, 1., abs(sin(vS * .5236))); float pl = pow(.5 + .5 * sin(vS * .05 - time * 2.6), 12.);' +
  ' vec3 c = vT * (.04 + tx * .95 + rim * .42 + rib * .3 + pl * .4); gl_FragColor = linearToOutputTexel(vec4(mix(c, fogC, vFog), 1.)); }';
const HF = 'varying vec3 vT; varying float vF, vFog; void main(){ float a = pow(vF, 2.4) * .16 * (1. - vFog); gl_FragColor = linearToOutputTexel(vec4(vT * a, 1.)); }';
function makeScene() {
  R3 = new T3.WebGLRenderer({ canvas: CV, antialias: false, powerPreference: 'high-performance' });
  R3.setClearColor(0x02060d);
  SC = new T3.Scene(); SC.fog = new T3.Fog(ZONES[0].fog, 34, 230); SCJ = new T3.Scene();
  fogC = ZONES.map(z => new T3.Color(z.fog));
  CAM = new T3.PerspectiveCamera(FOVH, 1, .1, 1500); DUM = new T3.PerspectiveCamera();
  const caustic = tex('art/caustic.webp', true);
  mats.spine = new T3.ShaderMaterial({ uniforms: { map: { value: caustic }, time: U.time, fogC: U.fogC, fogN: U.fogN, fogF: U.fogF }, vertexShader: SV, fragmentShader: SF });
  mats.halo = new T3.ShaderMaterial({ uniforms: { fogN: U.fogN, fogF: U.fogF }, vertexShader: SV, fragmentShader: HF, transparent: true, depthWrite: false, blending: T3.AdditiveBlending });
  mats.bark = new T3.MeshBasicMaterial({ map: tex('art/bark.webp', true), color: 0x9fefff, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  mats.cell = new T3.MeshBasicMaterial({ map: tex('art/cell.webp'), transparent: true, opacity: .8, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  mats.crystal = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  mats.nerve = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  mats.spike = new T3.MeshBasicMaterial({ color: 0xff4a7a });
  mats.ring = new T3.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false });
  mats.ringG = new T3.MeshBasicMaterial({ color: 0xffd89a, transparent: true, opacity: .8, blending: T3.AdditiveBlending, depthWrite: false });
  glowT = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const pm = (size, o) => new T3.PointsMaterial(Object.assign({ map: glowT, size: size, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }, o || {}));
  /* the light you catch has the shape of the light you earn: the four-point star */
  const starT = canvasTex(64, 64, (c, w) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(35, 29, 60, 32); c.quadraticCurveTo(35, 35, 32, 60); c.quadraticCurveTo(29, 35, 4, 32); c.quadraticCurveTo(29, 29, 32, 4); c.fill();
  });
  mats.dots = pm(.6); mats.big = pm(2.4); mats.motes = pm(1.9, { map: starT, blending: T3.NormalBlending, alphaTest: .02 });   /* not added on top of the stream: they stay gold */ mats.red = pm(2.8); mats.pop = pm(.38);
  /* gold arrows for speed, drawn once */
  mats.pad = new T3.MeshBasicMaterial({ map: canvasTex(64, 128, (c, w, h) => {
    c.strokeStyle = '#ffd27a'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#ffb347'; c.shadowBlur = 10;
    [26, 62, 98].forEach(y => { c.beginPath(); c.moveTo(10, y + 18); c.lineTo(32, y - 4); c.lineTo(54, y + 18); c.stroke(); });
  }), transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
  bt = ['art/bub1.webp', 'art/bub2.webp', 'art/bub3.webp'].map(s => tex(s)); gt = tex('art/galaxy.webp');
  new T3.ImageLoader(MGR).load('art/jelly.webp', im => { IM.jelly = im; });
  /* each part's sky: a painted band all round you, behind everything */
  const fadeY = canvasTex(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(.2, '#fff'); g.addColorStop(.8, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  skies = ZONES.map(z => {
    if (!z.sky) return null;
    const t = tex(z.sky); t.wrapS = T3.MirroredRepeatWrapping; t.repeat.set(2, 1);
    const R = 620, H = Math.PI * R * z.asp;
    const m = new T3.Mesh(new T3.CylinderGeometry(R, R, H, 48, 1, true), new T3.MeshBasicMaterial({ map: t, alphaMap: fadeY, side: T3.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    m.renderOrder = -10; m.visible = false; SC.add(m); return m;
  });
  const sg = new T3.BufferGeometry(), sp = new Float32Array(1600 * 3);
  for (let i = 0; i < 1600; i++) { const th = rnd() * TAU, ph = Math.acos(rnd() * 2 - 1), r = 420 + rnd() * 140; sp[i * 3] = r * Math.sin(ph) * Math.cos(th); sp[i * 3 + 1] = r * Math.cos(ph); sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
  sg.setAttribute('position', new T3.BufferAttribute(sp, 3));
  stars = new T3.Points(sg, new T3.PointsMaterial({ map: glowT, color: 0xcfe9ff, size: 3.2, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
  stars.renderOrder = -9; SC.add(stars);
  /* the jelly is drawn last, over everything, so its own look is never tinted by the place */
  jel = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false })); SCJ.add(jel);
  const pg = new T3.BufferGeometry(); popData = Array.from({ length: 320 }, () => ({ l: 0, v: new T3.Vector3() }));
  pg.setAttribute('position', new T3.BufferAttribute(new Float32Array(320 * 3).fill(9999), 3));
  pg.setAttribute('color', new T3.BufferAttribute(new Float32Array(320 * 3), 3));
  pops = new T3.Points(pg, mats.pop); pops.frustumCulled = false; pops.renderOrder = 30; SC.add(pops);
  makeBloom();
}

/* ---------- glow, and the place's colour, in one small pass ---------- */
let BL = null;
function makeBloom() {
  const half = R3.capabilities.isWebGL2 && (R3.extensions.has('EXT_color_buffer_float') || R3.extensions.has('EXT_color_buffer_half_float'));
  const rt = (depth, hf) => new T3.WebGLRenderTarget(2, 2, { type: hf ? T3.HalfFloatType : T3.UnsignedByteType, depthBuffer: depth });
  BL = { main: rt(true, half), a: rt(false, false), b: rt(false, false), cam: new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T3.Scene(), k: BLOOM, w: 2, h: 2, d1: new T3.Vector2(), d2: new T3.Vector2() };
  BL.quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)); BL.quad.frustumCulled = false; BL.sc.add(BL.quad);
  const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', o = { depthTest: false, depthWrite: false };
  BL.bright = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.4, 0.95, l), 1.0); }' }, o));
  BL.blur = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, d: { value: null } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' }, o));
  BL.comp = new T3.ShaderMaterial(Object.assign({ uniforms: { t: { value: null }, g: { value: null }, k: { value: 0 }, tm: { value: new T3.Matrix3() } }, vertexShader: V,
    fragmentShader: 'uniform sampler2D t, g; uniform float k; uniform mat3 tm; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(g, vUv).rgb * k; vec2 q = vUv - 0.5; c *= 1.0 - 0.55 * dot(q, q); gl_FragColor = linearToOutputTexel(vec4(max(tm * c, 0.0), 1.0)); }' }, o));
}
function bloomSize() {
  const v = R3.getDrawingBufferSize(new T3.Vector2()); BL.w = Math.max(2, v.x >> 2); BL.h = Math.max(2, v.y >> 2);
  BL.main.setSize(v.x, v.y); BL.a.setSize(BL.w, BL.h); BL.b.setSize(BL.w, BL.h);
}
function pass(m, target) { BL.quad.material = m; R3.setRenderTarget(target); R3.render(BL.sc, BL.cam); }
function draw() {
  R3.setRenderTarget(BL.main); R3.render(SC, CAM);
  BL.bright.uniforms.t.value = BL.main.texture; pass(BL.bright, BL.a);
  [1, 2.2].forEach(r => {
    BL.blur.uniforms.t.value = BL.a.texture; BL.blur.uniforms.d.value = BL.d1.set(r / BL.w, 0); pass(BL.blur, BL.b);
    BL.blur.uniforms.t.value = BL.b.texture; BL.blur.uniforms.d.value = BL.d2.set(0, r / BL.h); pass(BL.blur, BL.a);
  });
  const u = BL.comp.uniforms; u.t.value = BL.main.texture; u.g.value = BL.a.texture; u.k.value = BL.k; pass(BL.comp, null);
  R3.autoClear = false; R3.render(SCJ, CAM); R3.autoClear = true;
}
/* the place (a shop item) recolours the world the way the CSS filter did on the painting */
function tintM(f) {
  const M = new T3.Matrix3();
  (f && f !== 'none' ? f.match(/[a-z-]+\([^)]*\)/g) || [] : []).forEach(fn => {
    const v = parseFloat(fn.slice(fn.indexOf('(') + 1)); let X = null;
    if (fn.indexOf('hue-rotate') === 0) {
      const a = v * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      X = new T3.Matrix3().set(.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928,
        .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283,
        .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072);
    } else if (fn.indexOf('saturate') === 0) X = new T3.Matrix3().set(.213 + .787 * v, .715 - .715 * v, .072 - .072 * v, .213 - .213 * v, .715 + .285 * v, .072 - .072 * v, .213 - .213 * v, .715 - .715 * v, .072 + .928 * v);
    else if (fn.indexOf('brightness') === 0) X = new T3.Matrix3().set(v, 0, 0, 0, v, 0, 0, 0, v);
    if (X) M.premultiply(X);
  });
  return M;
}
function paint() {
  if (IM.jelly) {
    const old = jel.material.map;
    jel.material.map = canvasTex(249, 408, c => { const f = L.look(L.S.wear)[3]; if (f && f !== 'none') c.filter = f; c.drawImage(IM.jelly, 0, 0, 249, 408); });
    jel.material.needsUpdate = true; if (old) old.dispose();
  }
  BL.comp.uniforms.tm.value = tintM(L.placeOf(L.S.place)[3]); dirty = true; kick();
}

/* ---------- the world along the stream ---------- */
const F2 = {}, UPV = V3(0, 1, 0), X1 = V3(1, 0, 0), M4 = new T3.Matrix4(), QQ = new T3.Quaternion(), QR = new T3.Quaternion(), SV3 = new T3.Vector3(), PV = new T3.Vector3(), COL = new T3.Color(), tmp = new T3.Vector3(), tmpN = new T3.Vector3();
const newB = () => ({ P: [], N: [], U: [], T: [], S: [], I: [] });
/* a tube along points with frames (right, up): rings of segs+1 vertices, outward faces */
function tubeInto(B, pts, rs, us, rad, tint, sOf, segs) {
  const base = B.P.length / 3, n = pts.length;
  for (let i = 0; i < n; i++) {
    const R = rad(i), t = tint(i), s = sOf(i), p = pts[i], r = rs[i], u = us[i];
    for (let j = 0; j <= segs; j++) {
      const a = j / segs * TAU, sa = Math.sin(a), ca = Math.cos(a), nx = r.x * sa + u.x * ca, ny = r.y * sa + u.y * ca, nz = r.z * sa + u.z * ca;
      B.P.push(p.x + nx * R, p.y + ny * R, p.z + nz * R); B.N.push(nx, ny, nz); B.U.push(s / 3.6, j / segs * 4); B.T.push(t[0], t[1], t[2]); B.S.push(s);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = base + i * (segs + 1) + j, b = a + segs + 1; B.I.push(a, a + 1, b, b, a + 1, b + 1); }
}
function meshB(B, mat, order) {
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(B.P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(B.N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(B.U, 2));
  g.setAttribute('tint', new T3.Float32BufferAttribute(B.T, 3)); g.setAttribute('sd', new T3.Float32BufferAttribute(B.S, 1)); g.setIndex(B.I);
  const m = new T3.Mesh(g, mat); m.frustumCulled = false; if (order) m.renderOrder = order; world.add(m); return m;
}
/* merge many small meshes of one material into one (roots, rings) */
function geoInto(B, geo, m) {
  const p = geo.attributes.position, uv = geo.attributes.uv, base = B.P.length / 3;
  for (let i = 0; i < p.count; i++) { tmp.fromBufferAttribute(p, i).applyMatrix4(m); B.P.push(tmp.x, tmp.y, tmp.z); B.U.push(uv.getX(i), uv.getY(i)); }
  const ix = geo.index; for (let i = 0; i < ix.count; i++) B.I.push(base + ix.getX(i));
  geo.dispose();
}
function meshPU(B, mat) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(B.P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(B.U, 2)); g.setIndex(B.I); const m = new T3.Mesh(g, mat); world.add(m); return m; }
const points = (p, c, m, order) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); const o = new T3.Points(g, m); if (order) o.renderOrder = order; world.add(o); return o; };
const around = (s, dist, ang, out) => { const f = frameAt(s, F2); return (out || new T3.Vector3()).copy(f.p).addScaledVector(f.r, Math.sin(ang) * dist).addScaledVector(f.u, Math.cos(ang) * dist); };
const pick = a => a[Math.floor(rnd() * a.length)];

function clearWorld() {
  if (!world) return;
  const shared = Object.keys(mats).map(k => mats[k]);
  world.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && shared.indexOf(o.material) < 0) o.material.dispose(); });
  SC.remove(world); world = null;
}
function buildWorld() {
  clearWorld(); world = new T3.Group(); SC.add(world);
  /* the stream and its soft glow */
  const B = newB(), H = newB(), sOf = i => i * DS;
  tubeInto(B, C.pos, C.right, C.up, () => RS, i => tintAt(i * DS), sOf, 22);
  const ev = (a, k) => a.filter((_, i) => i % 2 === 0 || i === C.n - 1);
  const hs = ev(C.pos), hr = ev(C.right), hu = ev(C.up);
  tubeInto(H, hs, hr, hu, () => RS * 1.6, i => tintAt(Math.min(C.n - 1, i * 2) * DS), i => Math.min(C.n - 1, i * 2) * DS, 16);
  meshB(B, mats.spine); meshB(H, mats.halo, 3);
  filaments(); decor(); content(); gates();
}
/* other strands of the network, winding past in the distance (InCell's spines), kept clear of the ride */
function filaments() {
  const B = newB(), T = new T3.Vector3();
  for (let k = 0; k < 10; k++) {
    const s0 = (k + rnd()) / 10 * C.len, f = frameAt(s0, F2), ang = rnd() * TAU, dist = 20 + rnd() * 46;
    let p = f.p.clone().addScaledVector(f.r, Math.sin(ang) * dist).addScaledVector(f.u, Math.cos(ang) * dist);
    const dir = f.d.clone().applyAxisAngle(f.u, (rnd() - .5) * 2.2).applyAxisAngle(f.r, (rnd() - .5) * 1.2).normalize();
    p.addScaledVector(dir, -150);
    const pts = [], rr = [], uu = [], n = 90 + Math.floor(rnd() * 50), w = new T3.Vector3();
    for (let i = 0; i < n; i++) {
      dir.add(w.set(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.12)).normalize(); p = p.clone().addScaledVector(dir, 3.4);
      for (let j = 0; j < C.n; j += 3) { const d = p.distanceTo(C.pos[j]); if (d < 22) p.sub(C.pos[j]).setLength(22).add(C.pos[j]); }
      pts.push(p);
    }
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      const r = new T3.Vector3().crossVectors(T, Math.abs(T.y) > .9 ? X1 : UPV).normalize(); rr.push(r); uu.push(new T3.Vector3().crossVectors(r, T));
    }
    const R = .7 + rnd() * 1.1, tn = ZONES[zoneAt(s0)].tint.map(c => c * .38);
    tubeInto(B, pts, rr, uu, i => R * (.35 + .65 * Math.sin((i + 1) / (n + 1) * Math.PI)), () => tn, i => i * 3.4, 10);
  }
  meshB(B, mats.spine);
}
function decor() {
  const gp = [], gc = [];
  /* cells: big glowing honeycomb spheres all round */
  const cel = [];
  for (let s = 6; s < C.len; s += 6 + rnd() * 12) {
    const z = zoneAt(s); if ((z === 3 && rnd() < .75) || (z !== 1 && rnd() < .35)) continue;
    const r = 2.5 + rnd() * (z === 1 ? 10 : 6); cel.push({ s: s, ang: rnd() * TAU, dist: r + 9 + rnd() * 40, r: r });
  }
  cel.push({ s: 62, ang: -.95, dist: 17, r: 6.5 }, { s: 96, ang: 1.15, dist: 21, r: 8 });    /* two you can see from Home */
  const cells = new T3.InstancedMesh(new T3.SphereGeometry(1, 20, 14), mats.cell, cel.length);
  cel.forEach((c, i) => { around(c.s, c.dist, c.ang, PV); QQ.setFromEuler(new T3.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); M4.compose(PV, QQ, SV3.set(c.r, c.r, c.r)); cells.setMatrixAt(i, M4); });
  cells.renderOrder = 2; world.add(cells);
  /* crystal clusters floating near the stream */
  const cry = [];
  for (let s = 10; s < C.len; s += 7 + rnd() * 12) {
    const z = zoneAt(s); if (!(z === 1 || (z === 0 && rnd() < .45) || (z === 2 && rnd() < .2) || (z === 3 && rnd() < .15))) continue;
    const c0 = around(s, 9 + rnd() * 26, rnd() * TAU), n = 4 + Math.floor(rnd() * 5), big = .8 + rnd() * 1.6, col = pick([0x7ef6ff, 0x8affd0, 0xb9a6ff, 0xcff9ff]);
    for (let i = 0; i < n; i++) cry.push({ p: c0, d: V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), w: (.2 + rnd() * .3) * big, l: (.8 + rnd() * 1.8) * big, c: rnd() < .7 ? col : pick([0x7ef6ff, 0xcff9ff]) });
  }
  const crys = new T3.InstancedMesh(new T3.OctahedronGeometry(1, 0), mats.crystal, cry.length);
  cry.forEach((c, i) => {
    QQ.setFromUnitVectors(UPV, c.d); PV.copy(c.p).addScaledVector(c.d, c.l * .7);
    M4.compose(PV, QQ, SV3.set(c.w, c.l, c.w)); crys.setMatrixAt(i, M4); crys.setColorAt(i, COL.set(c.c));
    if (rnd() < .35) { tmp.copy(c.p).addScaledVector(c.d, c.l * 1.6); gp.push(tmp.x, tmp.y, tmp.z); COL.set(c.c); gc.push(COL.r * .6, COL.g * .6, COL.b * .6); }
  });
  world.add(crys);
  /* roots: rings of bark round the stream in the departure, and branches crossing well clear of it */
  const BK = newB();
  for (let s = 40; s < C.len - 40; s += (zoneAt(s) === 0 ? 16 : 70) + rnd() * 16) {
    if (zoneAt(s) === 3 || s < 105) continue;          /* none in Home's own view */
    const f = frameAt(s, F2);
    if (rnd() < .6) {
      const g = new T3.TorusGeometry(8.5 + rnd() * 4, .55 + rnd() * .7, 6, 30, Math.PI * (1.1 + rnd() * .9));
      M4.makeBasis(f.r, f.u, tmp.copy(f.d).negate()).setPosition(f.p); M4.multiply(new T3.Matrix4().makeRotationZ(rnd() * TAU));
      geoInto(BK, g, M4);
    } else {
      const ang = rnd() * TAU, len = 50 + rnd() * 30, g = new T3.CylinderGeometry(.5 + rnd() * .6, .8 + rnd() * .9, len, 7);
      const c0 = around(s, 11 + rnd() * 9, ang), side = tmp.copy(f.r).multiplyScalar(Math.cos(ang)).addScaledVector(f.u, -Math.sin(ang)).addScaledVector(f.d, (rnd() - .5) * .8).normalize();
      QQ.setFromUnitVectors(UPV, side); M4.compose(c0, QQ, SV3.set(1, 1, 1)); geoInto(BK, g, M4);
    }
  }
  if (BK.I.length) meshPU(BK, mats.bark);
  /* the golden trail: nerve cells with branching strands */
  const P = [], CC = [], I = [];
  for (let s = 30; s < C.len - 20; s += 9 + rnd() * 9) {
    const z = zoneAt(s); if (z !== 2 && !(z === 1 && rnd() < .12)) continue;
    const ang = rnd() * TAU, soma = around(s, 15 + rnd() * 30, ang), gold = [.75, .58 + rnd() * .08, .28], rose = rnd() < .5 ? [.75, .3, .46] : [.75, .46, .22];
    for (let d = 0, nd = 5 + Math.floor(rnd() * 4); d < nd; d++) {
      const pts = [soma.clone()], dir = V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
      for (let k = 0; k < 7 + Math.floor(rnd() * 5); k++) { dir.add(V3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.7)).normalize(); pts.push(pts[pts.length - 1].clone().addScaledVector(dir, 2 + rnd() * 3)); }
      strand(pts, .46, gold, rose, P, CC, I);
    }
    if (rnd() < .45) {    /* an axon arching round the stream to the other side, never close to it */
      const pts = [], a1 = ang + Math.PI * (.6 + rnd() * .8) * (rnd() < .5 ? -1 : 1), s1 = s + 8 + rnd() * 12;
      for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(around(lerp(s, s1, t), lerp(soma.distanceTo(frameAt(s, F2).p), 14 + rnd() * 6, t) + Math.sin(t * Math.PI) * 4, lerp(ang, a1, t))); }
      strand(pts, .3, gold, [.7, .62, .4], P, CC, I);
    }
    gp.push(soma.x, soma.y, soma.z); gc.push(1, .8, .45);
  }
  if (I.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(CC, 3)); g.setIndex(I); const m = new T3.Mesh(g, mats.nerve); m.renderOrder = 3; world.add(m); }
  /* motes: light hanging in the air all round, coloured by the part of the world, never in front of the lens */
  const mp = [], mc = [];
  for (let i = 0; i < 3200; i++) {
    const s = rnd() * C.len, c = pick(ZONES[zoneAt(s)].mote), b = .5 + rnd() * .5;
    around(s, 9 + Math.pow(rnd(), 1.6) * 44, rnd() * TAU, PV); mp.push(PV.x, PV.y, PV.z); mc.push(c[0] * b, c[1] * b, c[2] * b);
  }
  points(mp, mc, mats.dots); if (gp.length) points(gp, gc, mats.big);
  /* glass bubbles drifting by, and galaxies far off */
  [0, 1, 2].forEach(v => {
    const p = [], c = [];
    for (let s = 20 + v * 9; s < C.len; s += 24 + rnd() * 30) { around(s, 8 + rnd() * 22, rnd() * TAU, PV); p.push(PV.x, PV.y, PV.z); c.push(.8, .8, .8); }
    points(p, c, new T3.PointsMaterial({ map: bt[v], size: 2.2 + v * .6, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }), 4);
  });
  for (let s = 60; s < C.len; s += zoneAt(Math.min(C.len - 1, s)) === 3 ? 60 : 200) {
    const f = frameAt(s + 160, F2), sp = new T3.Sprite(new T3.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false }));
    sp.position.copy(f.p).addScaledVector(f.r, (rnd() - .5) * 260).addScaledVector(f.u, (rnd() - .3) * 160).addScaledVector(f.d, 120); const z = 60 + rnd() * 60; sp.scale.set(z, z, 1); sp.material.rotation = rnd() * 6; world.add(sp);
  }
}
/* a glowing strand along points: a thin four-sided tube, merged into one mesh */
function strand(pts, r0, cA, cB, P, CC, I) {
  const n = pts.length, base = P.length / 3, T = new T3.Vector3(), N = new T3.Vector3(), B = new T3.Vector3();
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    N.crossVectors(T, Math.abs(T.y) > .9 ? X1 : UPV).normalize(); B.crossVectors(T, N);
    const f = i / (n - 1), r = r0 * (1 - .75 * f), dim = 1 - .45 * f;
    for (let k = 0; k < 4; k++) { const a = k * 1.5708, c = Math.cos(a) * r, s = Math.sin(a) * r; P.push(pts[i].x + N.x * c + B.x * s, pts[i].y + N.y * c + B.y * s, pts[i].z + N.z * c + B.z * s); CC.push(lerp(cA[0], cB[0], f) * dim, lerp(cA[1], cB[1], f) * dim, lerp(cA[2], cB[2], f) * dim); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = base + i * 4 + k, b = base + i * 4 + (k + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); }
}
/* rings of light: the jelly's resting ring at Home, the gate you see from Home, one at each new part, and the way out */
function ringAt(s, R, gold, glow) {
  const f = frameAt(s, F2), q = new T3.Quaternion().setFromRotationMatrix(M4.makeBasis(f.r, f.u, tmp.copy(f.d).negate()));
  const m = new T3.Mesh(new T3.TorusGeometry(R, R < 3 ? .07 : R * .045 + .08, 8, 64), mats.ring); m.position.copy(f.p); m.quaternion.copy(q); world.add(m);
  if (gold) { const g = new T3.Mesh(new T3.TorusGeometry(R * 1.16, R * .018 + .05, 6, 64), mats.ringG); g.position.copy(f.p); g.quaternion.copy(q); world.add(g); }
  if (glow) { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glowT, color: glow, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false, opacity: .5 })); sp.position.copy(f.p).addScaledVector(f.d, 3); sp.scale.set(R * 2, R * 2, 1); sp.material.opacity = .32; world.add(sp); }
}
function gates() {
  ringAt(S0 + .5, RS + .6, false, 0); ringAt(S0 + 68, 7, true, 0xcff4ff);
  C.zs.forEach(s => ringAt(s, 7.5, true, 0));
  ringAt(C.finish, 9, true, 0x9ff6ff);
}

/* ---------- what the ride is made of: light to catch, spikes to dodge, arrows for speed ---------- */
let IT = [], motes = null, spk = null, spkGlow = null, padM = null, bonus = [];
function content() {
  IT = [];
  const add = (s, th, t) => { IT.push({ s: s, th: wrapA(th), t: t, got: false }); };
  const line = (s, th, n, t) => { for (let i = 0; i < n; i++) add(s + i * 2.4, th, t || 'm'); return s + n * 2.4; };
  const spiral = (s, th, n, turns) => { const dir = rnd() < .5 ? -1 : 1; for (let i = 0; i < n; i++) add(s + i * 2.3, th + dir * i / (n - 1) * turns * TAU, i % 4 === 3 ? 'g' : 'm'); return s + n * 2.3; };
  const wave = (s, th) => { for (let i = 0; i < 12; i++) add(s + i * 2.3, th + .9 * Math.sin(i * .6), 'm'); return s + 28; };
  const spike = (s, th) => { add(s + 9, th, 'x'); for (let i = 0; i < 7; i++) add(s + i * 2.6, th + 1.15, 'm'); return s + 20; };
  const pair = (s, th) => { add(s + 6, th, 'x'); add(s + 6, th + Math.PI, 'x'); add(s + 17, th + Math.PI / 2, 'x'); add(s + 17, th - Math.PI / 2, 'x');
    add(s + 6, th + Math.PI / 2, 'g'); add(s + 11.5, th + Math.PI / 4, 'm'); add(s + 17, th, 'g'); return s + 24; };
  const gate = (s, th) => { for (let k = -3; k <= 3; k++) add(s + 10, th + Math.PI + k * .78, 'x'); for (let i = 0; i < 8; i++) add(s + i * 2.4, th, i === 4 ? 'g' : 'm'); return s + 22; };
  const slalom = (s, th, n) => { for (let k = 0; k < n; k++) { const o = k % 2 ? .7 : -.7; add(s + 6 + k * 11, th + o, 'x'); add(s + 6 + k * 11, th - o, 'm'); add(s + 11.5 + k * 11, th, 'm'); } return s + 6 + n * 11; };
  const helix = (s, th) => { const dir = rnd() < .5 ? -1 : 1; for (let k = 0; k < 8; k++) { add(s + 4 + k * 4, th + dir * k * .45, 'x'); add(s + 4 + k * 4, th + dir * k * .45 + Math.PI, k % 2 ? 'g' : 'm'); } return s + 38; };
  const pad = (s, th) => { add(s + 2, th, 'p'); return line(s + 9, th, 10, 'g'); };
  let s = S0 + 74, n = 0;
  const end = C.finish - 26;
  while (s < end - 30) {
    const f = (s - S0) / (end - S0), th = (rnd() - .5) * TAU, r = rnd();
    let e;
    if (n++ === 0) e = line(s, 0, 8);
    else if (f < .14) e = r < .45 ? line(s, th, 8) : r < .8 ? spiral(s, th, 14, .5) : spike(s, 0);
    else if (f < .45) e = r < .2 ? spiral(s, th, 16, .7) : r < .42 ? spike(s, th) : r < .6 ? slalom(s, th, 3) : r < .76 ? pad(s, th) : r < .88 ? wave(s, th) : gate(s, th);
    else e = r < .18 ? gate(s, th) : r < .34 ? helix(s, th) : r < .5 ? slalom(s, th, 4) : r < .64 ? spiral(s, th, 20, .85) : r < .78 ? pad(s, th) : r < .9 ? pair(s, th) : spike(s, th);
    if (rnd() < .22 && e < end - 20) { add(e + 6, (rnd() - .5) * TAU, 'b'); e += 10; }
    s = e + 12 + rnd() * 12 * (1.25 - f);
  }
  IT.sort((a, b) => a.s - b.s);
  const fx = IT.find(it => it.t === 'x'); C.spike1 = fx ? fx.s : 0;
  /* light: one point cloud; caught ones are moved away */
  const mp = [], mc = [], f2 = {}, n2 = new T3.Vector3();
  const ml = IT.filter(it => it.t === 'm' || it.t === 'g');
  ml.forEach((it, i) => { it.i = i; frameAt(it.s, f2); nAt(f2, it.th, n2); tmp.copy(f2.p).addScaledVector(n2, RJ - .15); mp.push(tmp.x, tmp.y, tmp.z); const gold = zoneAt(it.s) !== 2; mc.push.apply(mc, it.t === 'g' ? [1, 1, .9] : gold ? [1, .78, .3] : [.4, 1, 1]); });
  motes = points(mp, mc, mats.motes, 6); motes.frustumCulled = false;
  /* sugar spikes: a cluster of red crystals standing out of the stream, with a red glow */
  const sl = IT.filter(it => it.t === 'x'), parts = [];
  sl.forEach(it => {
    it.i0 = parts.length;
    parts.push({ s: it.s, th: it.th, h: 2.5 + rnd() * .5, w: .6, tilt: 0 });
    for (let k = 0; k < 4; k++) parts.push({ s: it.s + (rnd() - .5) * 1.2, th: it.th + (rnd() - .5) * .6, h: 1 + rnd() * .9, w: .34 + rnd() * .14, tilt: (rnd() - .5) * .7 });
    it.i1 = parts.length;
  });
  spk = new T3.InstancedMesh(new T3.ConeGeometry(.5, 1, 6).translate(0, .5, 0), mats.spike, Math.max(1, parts.length)); spk.count = parts.length;
  const gp = [], gc = [];
  parts.forEach((q, i) => {
    frameAt(q.s, f2); nAt(f2, q.th, n2); PV.copy(f2.p).addScaledVector(n2, RS - .1);
    QQ.setFromUnitVectors(UPV, n2); QR.setFromAxisAngle(f2.d, q.tilt); QQ.premultiply(QR);
    M4.compose(PV, QQ, SV3.set(q.w, q.h, q.w)); spk.setMatrixAt(i, M4); q.m = M4.clone();
    if (q.tilt === 0) { tmp.copy(PV).addScaledVector(n2, q.h * .55); gp.push(tmp.x, tmp.y, tmp.z); gc.push(1, .28, .45); }
  });
  spk.userData.parts = parts; world.add(spk);
  spkGlow = points(gp, gc, mats.red, 5); spkGlow.frustumCulled = false;
  /* gold arrows lying on the stream */
  const pl = IT.filter(it => it.t === 'p');
  padM = new T3.InstancedMesh(new T3.PlaneGeometry(1.5, 3), mats.pad, Math.max(1, pl.length)); padM.count = pl.length; padM.renderOrder = 4;
  pl.forEach((it, i) => {
    frameAt(it.s, f2); nAt(f2, it.th, n2); const tg = tmp.copy(f2.r).multiplyScalar(Math.cos(it.th)).addScaledVector(f2.u, -Math.sin(it.th));
    M4.makeBasis(tg, f2.d, n2).setPosition(PV.copy(f2.p).addScaledVector(n2, RS + .06)); padM.setMatrixAt(i, M4);
  });
  world.add(padM);
  /* glass bubbles worth five */
  bonus = IT.filter(it => it.t === 'b');
  bonus.forEach((it, i) => {
    const t = bt[i % 3], sp = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
    frameAt(it.s, f2); nAt(f2, it.th, n2); sp.position.copy(f2.p).addScaledVector(n2, RJ + .1); sp.scale.set(2.1, 2.1, 1); sp.renderOrder = 6; it.sp = sp; world.add(sp);
  });
}

/* ---------- Home: the bubbles hang in the same space, placed as a phone screen and kept there in 3D ---------- */
const HOME = { back: 10, h: 4.2, ahead: 20, la: .5, jh: RS + 1.9 }, RIDE = { back: 7.5, h: 4.6, ahead: 18, la: .5 };
let BB = [], vw = 1, vh = 1;
const HP = new T3.Vector3(), HQ = new T3.Quaternion(), JHOME = new T3.Vector3();
function makeBubbles() {
  BB = L.world.cells3().map(c => {
    const t = bt[c.v - 1], img = t.image || {}, sp = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
    sp.renderOrder = 8; SC.add(sp);
    return Object.assign({ sp: sp, asp: (img.width || 1) / (img.height || 1), home: new T3.Vector3(), size: 1, D: 60, ph: rnd() * 6 }, c);
  });
}
/* the phone column: on a wide window the bubbles keep a phone's layout in the middle */
const col = () => { const w = Math.min(vw, vh * .5635); return { x: (vw - w) / 2, w: w, k: w / 390 }; };
function placeBubbles() {
  pose(S0, 0, HOME.back, HOME.h, HOME.ahead, HOME.la, HP, HQ);
  frameAt(S0, F2); JHOME.copy(F2.p).addScaledVector(F2.u, HOME.jh);
  const tanH = Math.tan(FOVH * Math.PI / 360), c = col();
  BB.forEach(b => {
    const sx = c.x + b.fx * c.w, sy = b.fy * vh;
    tmp.set((sx / vw * 2 - 1) * tanH * CAM.aspect, (1 - sy / vh * 2) * tanH, -1).applyQuaternion(HQ);
    b.home.copy(HP).addScaledVector(tmp, b.z);
    b.D = b.d * c.k; b.size = b.D / vh * 2 * tanH * b.z;
    b.sp.scale.set(b.size * .94, b.size * .94 / b.asp, 1);
    if (b.el) { b.el.style.width = b.el.style.height = b.D.toFixed(1) + 'px'; b.el.style.setProperty('--z', Math.round(b.D * .25) + 'px'); }
  });
}
const P1 = new T3.Vector3();
function project(v) {
  P1.copy(v).applyMatrix4(CAM.matrixWorldInverse); const depth = -P1.z; P1.applyMatrix4(CAM.projectionMatrix);
  return { x: (P1.x + 1) / 2 * vw, y: (1 - P1.y) / 2 * vh, d: depth, px: vh / (2 * Math.tan(CAM.fov * Math.PI / 360) * Math.max(.01, depth)) };
}
const JEL = () => document.getElementById('jelly');
function tags() {
  CAM.updateMatrixWorld();
  BB.forEach(b => { if (!b.el) return; const q = project(b.sp.position), k = b.size * q.px / b.D; b.el.style.transform = 'translate(' + (q.x - b.D / 2).toFixed(1) + 'px,' + (q.y - b.D / 2).toFixed(1) + 'px) scale(' + k.toFixed(3) + ')'; });
  const q = project(jel.position), h = jel.scale.y * q.px, e = JEL();
  if (e) e.style.transform = 'translate(' + (q.x - 50).toFixed(1) + 'px,' + (q.y - 80).toFixed(1) + 'px) scale(' + (h * .8 / 160).toFixed(3) + ')';
}

/* ---------- cameras ---------- */
const FA = {}, FB = {}, NA = new T3.Vector3(), NB = new T3.Vector3(), LK = new T3.Vector3();
function pose(s, th, back, h, ahead, la, P, Q) {
  const fb = frameAt(s - back, FA), fa = frameAt(s + ahead, FB);
  nAt(fb, th, NB); nAt(fa, th, NA);
  P.copy(fb.p).addScaledVector(NB, RS + h); LK.copy(fa.p).addScaledVector(NA, RS + la);
  DUM.position.copy(P); DUM.up.copy(NB); DUM.lookAt(LK); Q.copy(DUM.quaternion);
}
/* Home's camera breathes a little, and turns round the jelly when you drag */
const orbit = { a: 0, v: 0, on: false, x: 0, moved: 0 }, QO = new T3.Quaternion();
function homeCam(t, P, Q) {
  P.copy(HP); Q.copy(HQ);
  if (!L.RM) { tmp.set(1, 0, 0).applyQuaternion(HQ); P.addScaledVector(tmp, Math.sin(t * .45) * .32); tmp.set(0, 1, 0).applyQuaternion(HQ); P.addScaledVector(tmp, Math.sin(t * .31) * .2); }
  if (orbit.a) { QO.setFromAxisAngle(UPV, orbit.a); P.sub(JHOME).applyQuaternion(QO).add(JHOME); Q.premultiply(QO); }
}

/* ---------- state ---------- */
let G = null, raf = 0, last = 0, on = false, dirty = true, acc = 0, shake = 0;
function size() {
  vw = W.clientWidth || innerWidth; vh = W.clientHeight || innerHeight;
  if (!R3) return;
  R3.setPixelRatio(Math.min(1.5, (devicePixelRatio || 1) * L.zoom())); R3.setSize(vw, vh, false);
  CAM.aspect = vw / vh; CAM.updateProjectionMatrix(); bloomSize();
  if (ready) { placeBubbles(); dirty = true; kick(); }
}
function setHome(keepFly) {
  G = { mode: 'home', t: 0, s: S0, th: 0, v: 0, ip: 0, score: 0, got: 0, total: IT.filter(it => it.t === 'm' || it.t === 'g').length, hits: 0, combo: 0, mult: 1, boost: 0, hitT: 0, tilt: 0, fov: FOVH, camP: new T3.Vector3(), camU: new T3.Vector3(0, 1, 0), pet: 0, hint2: false };
  BB.forEach(b => { b.sp.position.copy(b.home); b.sp.material.opacity = 1; b.sp.visible = true; b.app = keepFly ? -1 : 0; b.fly = null; });
  skies.forEach((m, i) => { if (m) { m.material.opacity = i === 0 ? 1 : 0; m.visible = i === 0; } });
  SC.fog.color.copy(fogC[0]); BL.k = BLOOM * .85; CAM.fov = FOVH; CAM.updateProjectionMatrix();
  homeCam(0, CAM.position, CAM.quaternion); jelHome(0, 0);
  if (!keepFly) W.classList.remove('fly');
  dirty = true;
}
function jelHome(t, dt) {
  const bob = L.RM ? 0 : Math.sin(t * 1.25) * .14, p = G.pet > 0 ? Math.sin((1 - G.pet) * 14) * G.pet * .12 : 0;
  jel.position.copy(JHOME); jel.position.y += bob;
  const pulse = L.RM ? 1 : 1 + Math.sin(t * 2.6) * .03, h = 2.85 * (1 + p);
  jel.scale.set(h * .611 * pulse * (1 - p * .5), h / pulse, 1); jel.material.rotation = L.RM ? 0 : Math.sin(t * .7) * .05; jel.material.opacity = 1;
  if (G.pet > 0) G.pet = Math.max(0, G.pet - dt * 1.4);
}

/* ---------- the loop ---------- */
function kick() { if (!raf && on && ready && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function loop(now) {
  raf = 0; if (!on || document.hidden || !G) return;
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (G.mode === 'home') {
    acc += dt;
    const busy = popsLive() || G.pet > 0 || BB.some(b => b.app >= 0 && b.app < 1);
    if (L.RM && !busy && !dirty && !orbit.on && Math.abs(orbit.a) < .001) return;     /* reduced motion: Home is a still picture */
    if (acc >= 1 / 31 || dirty) { home(acc); acc = 0; dirty = false; }   /* Home runs at 30 frames a second */
  } else step(dt);
  raf = requestAnimationFrame(loop);
}
function home(dt) {
  G.t += dt;
  if (!orbit.on) { orbit.a *= Math.pow(.04, dt); if (Math.abs(orbit.a) < .001) orbit.a = 0; }
  homeCam(G.t, CAM.position, CAM.quaternion); jelHome(G.t, dt);
  BB.forEach(b => {
    if (b.app >= 0 && b.app < 1) b.app = Math.min(1, b.app + dt * (L.RM ? 4 : 1.8));
    const a = b.app < 0 ? 0 : b.app >= 1 ? 1 : 1 - Math.pow(1 - b.app, 3) * Math.cos(b.app * 7) , k = clamp(a, 0, 1.2);
    b.sp.position.copy(b.home); if (!L.RM) b.sp.position.y += Math.sin(G.t * 1.1 + b.ph) * .07 * b.z / 10;
    b.sp.scale.set(b.size * .94 * k, b.size * .94 / b.asp * k, 1); b.sp.material.opacity = clamp(b.app < 0 ? 0 : b.app * 2, 0, 1);
  });
  world3(dt, 0); tags();
}
function popsLive() { return popData.some(d => d.l > 0); }

/* tap the jelly: the bubbles burst off, the camera drops in behind it and the stream carries you away */
function launch() {
  G.mode = 'launch'; G.lt = 0; G.s = S0; G.th = 0; G.v = 0; G.ip = 0;
  W.classList.add('fly'); RUN.classList.add('ready'); END.classList.remove('on'); HINT.style.opacity = 0; setScore(); PROG.style.width = '0%'; COMBO.classList.remove('on');
  homeCam(G.t, G.hp = new T3.Vector3(), G.hq = new T3.Quaternion());
  BB.forEach(b => {
    if (!b.sp.visible || b.app < 0) { b.sp.visible = false; return; }
    b.fly = { v: tmp.subVectors(b.sp.position, JHOME).setLength(5 + rnd() * 4).add(V3((rnd() - .5) * 2, 1 + rnd() * 2, 2)).clone(), t: 0 };
    pop(b.sp.position, 6, CY);
  });
  pop(jel.position, 24, GO);
}
const LT = () => L.RM ? .7 : 1.35;
const CP = new T3.Vector3(), CQ = new T3.Quaternion(), F = {}, JN = new T3.Vector3(), JP = new T3.Vector3();
function step(dt) {
  G.t += dt;
  if (G.mode === 'launch') {
    G.lt += dt; const u = clamp(G.lt / LT(), 0, 1), e = ease5(u);
    G.v = V0 * ease(Math.min(1, u * 1.15)); G.s += G.v * dt;
    pose(G.s, 0, RIDE.back, RIDE.h, RIDE.ahead, RIDE.la, CP, CQ);
    CAM.position.lerpVectors(G.hp, CP, e); CAM.quaternion.copy(G.hq).slerp(CQ, e);
    frameAt(G.s, F); nAt(F, 0, JN);
    const wake = u < .18 ? Math.sin(u / .18 * Math.PI) * .08 : 0, h = lerp(2.85, 2.3, e);
    jel.position.copy(F.p).addScaledVector(JN, lerp(HOME.jh, RJ, ease(Math.min(1, u * 1.4))));
    jel.scale.set(h * .611 * (1 + wake), h * (1 - wake), 1); jel.material.rotation = 0;
    BB.forEach(b => {
      if (!b.fly) return; b.fly.t += dt; const t = b.fly.t;
      b.sp.position.addScaledVector(b.fly.v, dt * (1 + t * 3)); const k = 1 + t * 2;
      b.sp.scale.set(b.size * .94 * k, b.size * .94 / b.asp * k, 1); b.sp.material.opacity = Math.max(0, 1 - t / .45); b.sp.visible = t < .45;
    });
    G.fov = lerp(FOVH, 66, e); CAM.fov = G.fov; CAM.updateProjectionMatrix();
    BL.k = lerp(BLOOM * .85, BLOOM, e);
    if (u >= 1) { G.mode = 'ride'; G.t = 0; G.camP.copy(CAM.position); G.camU.copy(JN); hint('Drag left or right to steer', 2.6); }
    world3(dt, 0); return;
  }
  const fr = frameAt(G.s, F), ride = G.mode === 'ride';
  if (G.hintT && G.t > G.hintT) { G.hintT = 0; HINT.style.opacity = 0; }
  if (ride && !G.leaving) {
    G.th = wrapA(G.th + drag.dx * 5.6 + key.dx * dt * 3.4); drag.dx = 0;
    const f = clamp((G.s - S0) / (C.finish - S0), 0, 1), base = lerp(V0, V1, f) - fr.d.y * 9, tgt = base + (G.boost > 0 ? 15 : 0);
    G.v += (tgt - G.v) * Math.min(1, dt * (G.v < tgt ? 1.3 : 2.2)); G.boost = Math.max(0, G.boost - dt); G.hitT = Math.max(0, G.hitT - dt);
    const s0 = G.s; G.s += G.v * dt; touch(s0, G.s);
    PROG.style.width = (f * 100).toFixed(1) + '%';
    if (!G.hint2 && C.spike1 > G.s && C.spike1 - G.s < 50) { G.hint2 = true; hint('Dodge the red spikes', 2.2); }
    if (G.s >= C.finish) finish();
  } else if (G.mode === 'end') {
    G.endT += dt; G.s = G.endS + 15 * (1 - Math.exp(-G.endT * 3)); G.v = 0;
  } else G.s += G.v * dt;
  nAt(frameAt(G.s, F), G.th, JN);
  JP.copy(F.p).addScaledVector(JN, RJ); jel.position.copy(JP);
  G.tilt = lerp(G.tilt, clamp((drag.on ? drag.last : 0) + key.dx, -1, 1) * -.32, Math.min(1, dt * 8)); drag.last *= .9;
  const pulse = 1 + Math.sin(G.t * 7) * .04; jel.scale.set(2.3 * .611 * pulse, 2.3 / pulse, 1); jel.material.rotation = G.tilt;
  jel.material.opacity = G.hitT > 0 ? .55 + .45 * Math.cos(G.hitT * 40) : 1;
  /* the camera rides behind, rolling with you round the stream; at the end it swings round in front */
  const sw = G.mode === 'end' ? ease(Math.min(1, G.endT / 1.5)) : 0;
  pose(G.s, G.th, lerp(RIDE.back + (G.v - V0) * .05, -9, sw), lerp(RIDE.h, 1.9, sw) + Math.sin(sw * Math.PI) * 2.4, lerp(RIDE.ahead, 0, sw), lerp(RIDE.la, 1.4, sw), CP, CQ);
  G.camP.lerp(CP, 1 - Math.exp(-dt * 12)); CAM.position.copy(G.camP);
  if (shake > 0) { CAM.position.addScaledVector(tmp.set(rnd() - .5, rnd() - .5, rnd() - .5), shake * .5); shake = Math.max(0, shake - dt * 2.2); }
  CAM.quaternion.slerp(CQ, 1 - Math.exp(-dt * 14));
  const fov = L.RM ? 68 : 66 + (G.v - V0) * .5 + (G.boost > 0 ? 6 : 0); G.fov = lerp(G.fov, fov, Math.min(1, dt * 3)); CAM.fov = G.fov; CAM.updateProjectionMatrix();
  BL.k = lerp(BL.k, G.mode === 'end' ? BLOOM * .3 : BLOOM + (G.boost > 0 ? .2 : 0), Math.min(1, dt * 2));
  world3(dt, zoneAt(G.s));
}
/* what the jelly touched between two frames: light, bubbles, arrows, spikes */
function touch(s0, s1) {
  while (G.ip < IT.length && IT[G.ip].s < s0 - 2) G.ip++;
  for (let i = G.ip; i < IT.length && IT[i].s <= s1 + 1.2; i++) {
    const it = IT[i]; if (it.got) continue;
    const da = Math.abs(wrapA(it.th - G.th));
    if (it.t === 'x') {
      if (it.s >= s0 - .6 && it.s <= s1 + .6 && da < .34 && G.hitT <= 0) hit(it);
    } else if (it.s >= s0 - 1.2) {
      if (it.t === 'p') { if (da < .5) { it.got = true; G.boost = 1.8; shake = .25; pop(jel.position, 22, GO, tmpN.copy(F.d).multiplyScalar(G.v)); } }
      else if (da < .42) catchIt(it);
    }
  }
}
function catchIt(it) {
  it.got = true; G.combo++;
  const m = G.combo >= 24 ? 3 : G.combo >= 10 ? 2 : 1;
  if (m !== G.mult) { G.mult = m; COMBO.textContent = '×' + m; COMBO.classList.toggle('on', m > 1); COMBO.classList.remove('pump'); void COMBO.offsetWidth; COMBO.classList.add('pump'); }
  if (it.t === 'b') { G.score += 5 * m; it.sp.visible = false; pop(it.sp.position, 40, GO, tmpN.copy(F.d).multiplyScalar(G.v * .8)); shake = .2; }
  else {
    G.got++; G.score += (it.t === 'g' ? 2 : 1) * m;
    const a = motes.geometry.attributes.position; pop(tmp.fromBufferAttribute(a, it.i), 7, it.t === 'g' ? GO : [1, .82, .4], tmpN.copy(F.d).multiplyScalar(G.v * .85)); a.setXYZ(it.i, 0, -9999, 0); a.needsUpdate = true;
  }
  setScore();
}
function hit(it) {
  it.got = true; G.hits++; G.combo = 0; G.v *= .55; G.boost = 0; G.hitT = .9; shake = L.RM ? .15 : .7;
  if (G.mult > 1) { G.mult = 1; COMBO.classList.remove('on'); }
  for (let i = it.i0; i < it.i1; i++) { spk.setMatrixAt(i, M4.makeScale(0, 0, 0)); }
  spk.instanceMatrix.needsUpdate = true;
  frameAt(it.s, F2); nAt(F2, it.th, tmpN); pop(tmp.copy(F2.p).addScaledVector(tmpN, RS + 1), 34, RE);   /* the spike shatters */
  HURT.classList.add('on'); setTimeout(() => HURT.classList.remove('on'), 90);
  if (navigator.vibrate && !L.RM) try { navigator.vibrate(35); } catch (e) { /* not allowed */ }
}
function hint(t, secs) { HINT.textContent = t; HINT.style.opacity = 1; G.hintT = G.t + secs; }
const setScore = () => { $('#rscore').innerHTML = L.ic('light') + '<span>' + (G ? G.score : 0) + '</span>'; };
const CY = [.6, 1, 1], GO = [1, .85, .55], RE = [1, .32, .5];
function pop(at, n, c, base) {
  const pa = pops.geometry.attributes.position, ca = pops.geometry.attributes.color;
  for (let k = 0, i = 0; i < popData.length && k < n; i++) {
    const d = popData[i]; if (d.l > 0) continue; k++;
    d.l = 1; d.v.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(3 + rnd() * 7); if (base) d.v.add(base);
    pa.setXYZ(i, at.x, at.y, at.z); const w = rnd() < .25 ? 1 : 0; ca.setXYZ(i, lerp(c[0], 1, w), lerp(c[1], 1, w), lerp(c[2], 1, w));
  }
  pa.needsUpdate = ca.needsUpdate = true;
}
/* what lives around you: bursts, the sky of the part you are in, its haze, the stars, the flowing stream */
function world3(dt, z) {
  const pa = pops.geometry.attributes.position; let any = false;
  popData.forEach((d, i) => { if (d.l <= 0) return; any = true; d.l -= dt * 1.8; d.v.multiplyScalar(1 - dt * .8); pa.setXYZ(i, pa.getX(i) + d.v.x * dt, pa.getY(i) + d.v.y * dt, pa.getZ(i) + d.v.z * dt); if (d.l <= 0) pa.setXYZ(i, 0, -9999, 0); });
  if (any) pa.needsUpdate = true;
  const f = Math.min(1, dt * 1.1);
  skies.forEach((m, i) => { if (!m) return; const mt = m.material; mt.opacity += ((i === z ? 1 : 0) - mt.opacity) * f; m.visible = mt.opacity > .01; m.position.copy(CAM.position); });
  SC.fog.color.lerp(fogC[z], f); U.fogC.value.copy(SC.fog.color); U.fogN.value = SC.fog.near; U.fogF.value = SC.fog.far;
  stars.position.copy(CAM.position);
  U.time.value += dt;
  draw();
}
function finish() {
  G.mode = 'end'; G.endT = 0; G.endS = G.s; pop(jel.position, 90, GO); shake = .5; HINT.style.opacity = 0;
  const pay = L.cap('run', CAP, G.score);
  if (pay) L.award(pay, 'Stream ride', 'run:' + Date.now());
  const r = G.total ? G.got / G.total : 0, st = 1 + (r >= .5 ? 1 : 0) + (r >= .8 && G.hits <= 2 ? 1 : 0);
  $('#eStars').innerHTML = [0, 1, 2].map(i => L.ic('star', i < st ? 'on' : '')).join('');
  $('#eStars').setAttribute('aria-label', st + ' of 3 stars');
  $('#endN').innerHTML = L.ic('light') + G.score;
  $('#endT').textContent = pay === G.score ? (pay ? '+' + pay + ' light for the shop.' : 'Catch the glowing dots next time.') : pay ? '+' + pay + ' light. That fills today’s light from the stream.' : 'Today’s light from the stream is full. Come back tomorrow.';
  setTimeout(() => { if (G && G.mode === 'end') END.classList.add('on'); }, 1000);
}
/* back to the corner: through the light, and a new stream is waiting behind it */
function toHome(then) {
  if (!G || G.leaving || G.mode === 'home') { if (then) then(); return; }
  G.leaving = true; END.classList.remove('on'); FLASH.classList.toggle('dark', L.RM); FLASH.classList.add('on');
  setTimeout(() => {
    fresh(!!then); FLASH.classList.remove('on'); kick();
    if (then) then();
  }, 340);
}
function fresh(keepFly) { seed = (Date.now() % 100000) + 7; buildCourse(); buildWorld(); setHome(keepFly); }

/* ---------- controls: drag left and right on the ride; drag on Home turns round the jelly ---------- */
const drag = { on: false, x: 0, dx: 0, last: 0 }, key = { dx: 0 };
RUN.addEventListener('pointerdown', e => {
  if (e.target.closest('button,.chip,.card')) return;
  drag.on = true; drag.x = e.clientX; drag.dx = 0;
  try { RUN.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
});
RUN.addEventListener('pointermove', e => {
  if (!drag.on || !G) return;
  const dx = (e.clientX - drag.x) / L.zoom(); drag.x = e.clientX;
  if (G.mode !== 'ride') return;
  drag.dx += dx / Math.min(vw, 520); drag.last = clamp(dx / 6, -1, 1);
});
const release = () => { drag.on = false; };
RUN.addEventListener('pointerup', release); RUN.addEventListener('pointercancel', release);
addEventListener('keydown', e => {
  if (!G || G.mode !== 'ride') return;
  if (e.key === 'ArrowLeft' || e.key === 'a') key.dx = -1; if (e.key === 'ArrowRight' || e.key === 'd') key.dx = 1;
});
addEventListener('keyup', e => { if (['ArrowLeft', 'ArrowRight', 'a', 'd'].indexOf(e.key) >= 0) key.dx = 0; });
W.addEventListener('pointerdown', e => {
  if (!ready || !G || G.mode !== 'home' || e.target.closest('button,#jelly')) return;
  orbit.on = true; orbit.x = e.clientX; orbit.moved = 0;
});
W.addEventListener('pointermove', e => {
  if (!orbit.on) return;
  const dx = (e.clientX - orbit.x) / L.zoom(); orbit.x = e.clientX; orbit.moved += Math.abs(dx);
  orbit.a = clamp(orbit.a - dx / vw * 1.1, -.5, .5); kick();
});
addEventListener('pointerup', () => { if (orbit.on) { orbit.on = false; setTimeout(() => { orbit.moved = 0; }, 0); kick(); } });
$('#rx').onclick = () => { if (G && G.mode === 'ride' && G.score) { finish(); return; } L.back(); };
$('#eHome').onclick = () => L.back();
$('#eAgain').onclick = () => { END.classList.remove('on'); toHome(() => launch()); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

/* ---------- start ---------- */
function init() {
  CV = $('#sc'); MGR = new T3.LoadingManager();
  let done = false;
  MGR.onLoad = () => {
    if (done || !ok) return; done = true;
    seed = 7; buildCourse(); buildWorld(); makeBubbles(); size(); placeBubbles(); paint(); setHome(false);   /* placed again once the icons have moved over */
    ready = true; L.world.go3d(); placeBubbles(); on = W.dataset.on !== '0'; dirty = true; home(0); kick();
  };
  try { makeScene(); } catch (e) { ok = false; L.world.fallback(); return; }
  size();
  setTimeout(() => { if (!ready) L.world.fallback(); }, 4500);    /* slow network: show the painting meanwhile */
}
L.eng = {
  ready: () => ready,
  setOn: v => { on = v; W.dataset.on = v ? '1' : '0'; if (v) { dirty = true; kick(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
  resize: size, paint: () => { if (ready) paint(); },
  jelly: () => { if (!ready) return [vw / 2, vh * .6, 160]; CAM.updateMatrixWorld(); const q = project(jel.position); return [q.x, q.y, jel.scale.y * q.px]; },
  burst: (x, y, n, gold) => {
    if (!ready) return; CAM.updateMatrixWorld(); const d = project(jel.position).d, tanH = Math.tan(CAM.fov * Math.PI / 360);
    tmp.set((x / vw * 2 - 1) * tanH * CAM.aspect, (1 - y / vh * 2) * tanH, -1).applyQuaternion(CAM.quaternion).multiplyScalar(d).add(CAM.position);
    pop(tmp, n, gold ? GO : CY); dirty = true; kick();
  },
  pet: () => { if (G && G.mode === 'home') { G.pet = 1; pop(jel.position, 16, CY); kick(); } },
  poke: k => { const b = BB.find(x => x.k === k); if (b) pop(b.sp.position, 10, CY); kick(); },
  dragged: () => orbit.moved > 8,
  state: () => G, course: () => C, items: () => IT        /* for the browser tests */
};
L.runner = {
  start: () => {
    if (!ok) return noGL();
    if (!ready) { clearTimeout(L.runner.t); L.runner.t = setTimeout(L.runner.start, 120); return; }
    RUN.classList.add('ready'); kick();
    if (G.mode === 'home') launch();
  },
  stop: () => { clearTimeout(L.runner.t); RUN.classList.remove('ready'); END.classList.remove('on'); HINT.style.opacity = 0; if (ready && G && G.mode !== 'home') toHome(); },
  resize: size
};
setTimeout(init, 0);
})();
