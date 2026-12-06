/* LOWiSPIKE world · the living Home. Home is the live 3D world the game rides through (surf.js): the jelly floats over the start
   of the stream and the app bubbles hang in the same space; their icons and numbers are drawn here, on top, where the 3D bubbles
   are. Tap the jelly and the ride starts from that same picture. Without WebGL, Home is Emmanuel's painted set instead (the
   stream without its jelly, the jelly alone, glass bubbles), layered and alive with a few CSS animations and one canvas. */
(function () {
'use strict';
const L = window.L, S = L.S, W = document.getElementById('world');
const PW = 768, PH = 1376;                 /* the plate, in its own pixels: every world position below is in these */
const REST = [252, 770], JW = 190, JH = JW * 815 / 498;
const PORTAL = [400, 410, 80];
/* the cells: app, x, y, radius, which glass bubble on the painting; then in the 3D world: where on a 390 x 844 phone screen,
   its diameter there and how far away it hangs (metres), so the bubbles at different depths drift apart as the camera moves */
const CELLS = [['kitchen', 92, 600, 46, 3, .19, .4, 76, 9.5], ['gap', 74, 770, 50, 1, .155, .555, 80, 8.5], ['sleep', 128, 950, 48, 2, .21, .715, 78, 8],
  ['behealthy', 268, 520, 42, 3, .37, .29, 62, 14], ['water', 412, 600, 50, 1, .8, .385, 78, 10], ['move', 476, 740, 46, 2, .86, .54, 72, 9],
  ['camera', 446, 885, 50, 1, .8, .7, 80, 8.5], ['studio', 330, 1015, 46, 3, .5, .835, 72, 7.5]];
const DECO = [[196, 455, 15, 1], [530, 545, 19, 3], [612, 1005, 22, 1], [176, 1135, 17, 2], [650, 690, 13, 3], [560, 1210, 15, 1]];
const DECO3 = [[.63, .2, 34, 22, 1], [.1, .21, 28, 19, 2], [.95, .87, 42, 7.5, 3], [.05, .89, 32, 7, 1], [.72, .1, 22, 32, 2], [.27, .13, 20, 30, 3], [.93, .25, 26, 16, 1]];
const NAMES = { behealthy: 'BeHealthy: real meals, real people', water: 'Water Tracker', move: 'Workout Lab: workouts for every body',
  camera: 'Insulin Spike Camera: see a spike before you eat', studio: 'Creator Studio: viral videos into your next post', sleep: 'Sleep Tracker: hear your night',
  gap: 'Gap: time between meals', kitchen: 'Kitchen Hub: your kitchen as a game' };

const bubble = (x, y, r, v, k, i) => {
  const d = r * 2.5, a = k && L.app(k);
  return '<button class="bub v' + v + (k ? '' : ' deco') + '" style="left:' + (x - d / 2) + 'px;top:' + (y - d / 2) + 'px;width:' + d + 'px;height:' + d + 'px;animation-delay:' + (-i * .7) + 's"' +
    (k ? ' data-k="' + k + '" aria-label="' + L.esc(NAMES[k]) + '"' : ' tabindex="-1" aria-hidden="true"') + '>' +
    (k ? '<span class="lab" style="--z:' + Math.round(r * .62) + 'px">' + L.ic(a.ic) + '<b id="n-' + k + '"></b></span><i class="ring"></i>' : '') + '</button>';
};
W.innerHTML = '<div id="stage"><img id="base" src="art/plate.webp" alt="" draggable="false">' +
  '<div class="cut gal" style="left:503px;top:236px;width:104px;height:104px;background-position:-503px -236px"></div>' +
  '<div class="glow core" style="left:290px;top:300px;width:220px;height:200px"></div>' +
  DECO.map((b, i) => bubble(b[0], b[1], b[2], b[3], null, i)).join('') + CELLS.map((c, i) => bubble(c[1], c[2], c[3], c[4], c[0], i + 3)).join('') +
  '<div id="jelly" role="button" tabindex="0" aria-label="Your jelly. Tap to ride the stream with it."><img src="art/jelly.webp" alt="" draggable="false"></div></div>' +
  '<canvas id="fx"></canvas>';
W.insertAdjacentHTML('afterbegin', '<canvas id="sc" aria-hidden="true"></canvas>');
W.insertAdjacentHTML('beforeend', '<div id="tags"></div><div id="flash" aria-hidden="true"></div>');
W.classList.add('boot');                   /* dark for a moment while the 3D world loads; the painting if it cannot */
const stage = document.getElementById('stage'), JEL = document.getElementById('jelly');
/* ---------- camera ---------- */
let vw = 0, vh = 0, s = 1;                 /* s: plate to screen at rest (cover) */
const cam = { k: 1, x: 0, y: 0 }, goal = { k: 1, x: 0, y: 0 };
const J = { x: REST[0], y: REST[1], vx: 0, vy: 0, tx: REST[0], ty: REST[1], tilt: 0 };
function aim() {
  const k = 1, S2 = s * k, x = vw / 2 - 330 * S2, y = vh * .56 - 790 * S2;
  goal.k = k; goal.x = Math.min(0, Math.max(vw - PW * S2, x)); goal.y = Math.min(0, Math.max(vh - PH * S2, y));
}
function applyCam() {
  const S2 = s * cam.k;
  stage.style.transform = 'translate(' + cam.x.toFixed(1) + 'px,' + cam.y.toFixed(1) + 'px) scale(' + S2.toFixed(4) + ')';
}
let three = false;
function layout() {
  if (three) { L.eng.resize(); return; }
  const z = L.zoom(), w0 = innerWidth / z; vh = innerHeight / z; vw = w0 / vh >= .7 ? Math.min(w0, Math.max(390, Math.round(vh * .5635))) : w0; /* wide window: a phone-shaped stage (same numbers as the CSS) */
  s = Math.max(vh / PH, vw / PW);
  stage.style.fontSize = (15 / s).toFixed(1) + 'px';      /* labels keep a readable size on screen */
  aim(); Object.assign(cam, goal); applyCam(); placeJelly();
  const fx = document.getElementById('fx'), d = Math.min(2, (devicePixelRatio || 1) * z);
  fx.width = vw * d; fx.height = vh * d; fx.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  draw(0);
}
const P = (x, y) => [cam.x + x * s * cam.k, cam.y + y * s * cam.k];
const toWorld = (cx, cy) => { const r = W.getBoundingClientRect(), z = L.zoom(), S2 = s * cam.k; return [((cx - r.left) / z - cam.x) / S2, ((cy - r.top) / z - cam.y) / S2]; };
function placeJelly() { JEL.style.transform = 'translate(' + (J.x - JW / 2).toFixed(1) + 'px,' + (J.y - JH * .3).toFixed(1) + 'px) rotate(' + J.tilt.toFixed(1) + 'deg)'; }

/* ---------- looks and places ---------- */
function paintWear() { const f = L.look(S.wear)[3]; JEL.querySelector('img').style.filter = f === 'none' ? '' : f; if (L.eng) L.eng.paint(); }
function paintPlace() { W.style.setProperty('--tint', L.placeOf(S.place)[3]); if (L.eng) L.eng.paint(); }

/* ---------- numbers on the bubbles and the wallpaper clock ---------- */
function refresh() {
  const w = L.todayWater ? L.todayWater() : 0, gl = S.water.goal;
  const nw = document.getElementById('n-water'); if (nw) nw.textContent = Math.floor(w) + '/' + gl;
  const ng = document.getElementById('n-gap'); if (ng) ng.textContent = S.lastMeal ? L.hm(Date.now() - S.lastMeal) : '';
  const bg = W.querySelector('[data-k=gap]'), bw = W.querySelector('[data-k=water]');
  if (bg) bg.setAttribute('aria-label', S.lastMeal ? 'Gap: ' + L.hm(Date.now() - S.lastMeal) + ' since your last meal' : 'Gap: tell me when you last ate');
  if (bw) bw.setAttribute('aria-label', 'Water Tracker: ' + Math.floor(w) + ' of ' + gl + ' glasses today');
  /* the wallpaper: a glass clock with the date above it, and two rings like phone widgets (symbol and number only) */
  const bt = document.getElementById('bigTime');
  if (bt) {
    bt.querySelector('b').textContent = L.clock();
    bt.querySelector('small').textContent = new Date().toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });
    const h = S.lastMeal ? (Date.now() - S.lastMeal) / 36e5 : 0;
    document.getElementById('w-gap').innerHTML = ring(S.lastMeal ? Math.min(1, h / S.goal) : 0, 'clock') + '<b>' + (S.lastMeal ? L.hm(Date.now() - S.lastMeal) : '–') + '</b>';
    document.getElementById('w-water').innerHTML = ring(Math.min(1, w / gl), 'drop') + '<b>' + Math.floor(w) + '/' + gl + '</b>';
  }
}
const ring = (p, ic) => '<i class="rg"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="fg" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="' +
  (p * 100).toFixed(1) + ' 100"/></svg>' + L.ic(ic) + '</i>';

/* ---------- the jelly talks only when you touch it ---------- */
const LINES = ['Lead the way.', 'Tap me and we ride the stream.', 'Ooh, the water is warm today.', 'Take me somewhere.', 'I glow a little brighter when you drink water.', 'Your gap is your own. I\'m just keeping you company.'];
let said = [];
function say(t, ms) {
  const e = document.getElementById('say'), p = JPos();
  const w = three ? innerWidth / L.zoom() : vw;
  e.textContent = t; e.style.left = Math.max(12, Math.min(w - 242, p[0] - 60)) + 'px'; e.style.top = Math.max(70, p[1] - JHt() * .45 - 54) + 'px';
  e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), ms || 3000);
}
function line() { let pool = LINES.filter(l => said.indexOf(l) < 0); if (!pool.length) { said = []; pool = LINES; } const l = pool[Math.floor(Math.random() * pool.length)]; said.push(l); return l; }
const JPos = () => three ? L.eng.jelly() : P(J.x, J.y);
const JHt = () => three ? L.eng.jelly()[2] : JH * s * cam.k;
function pet() { const p = JPos(); if (three) L.eng.pet(); else burst(p[0], p[1], 26); say(line()); }

/* ---------- the living layer ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const PATH = [[340, 700], [410, 760], [470, 830], [540, 900], [610, 985], [660, 1070], [655, 1160], [610, 1260], [560, 1376]];
const flow = Array.from({ length: 140 }, () => ({ d: rnd(), o: rnd() - .5, v: .03 + rnd() * .05, z: .6 + rnd() * 1.6, g: rnd() < .22 }));
const up = Array.from({ length: 28 }, () => ({ x: 200 + rnd() * 420, y: 150 + rnd() * 450, v: 5 + rnd() * 9, z: .5 + rnd() * 1.2, p: rnd() * 6 }));
const tw = Array.from({ length: 60 }, () => ({ x: 230 + rnd() * 380, y: 150 + rnd() * 420, p: rnd() * 6, z: .4 + rnd() * 1.1 }));
let bursts = [], T = 0;
/* bursts are kept in world positions, so they stay put while the camera moves */
function burst(x, y, n, gold) {
  if (three) { L.eng.burst(x, y, n, gold); return; }
  const S2 = s * cam.k, wx = (x - cam.x) / S2, wy = (y - cam.y) / S2;
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, v = 40 + rnd() * 90; bursts.push({ x: wx, y: wy, vx: Math.cos(a) * v / S2, vy: (Math.sin(a) * v - 40) / S2, l: 1, g: gold || rnd() < .4 }); }
  kick();
}
function along(d) {
  d = Math.max(0, Math.min(1, d || 0));
  const n = PATH.length - 1, f = d * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = PATH[i], b = PATH[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
let on = true, last = performance.now(), raf = 0;
function draw(dt) {
  const cv = document.getElementById('fx'), c = cv.getContext('2d'), S2 = s * cam.k, ox = cam.x, oy = cam.y, sk = Math.sqrt(cam.k);
  T += dt;
  c.clearRect(0, 0, vw, vh); c.globalCompositeOperation = 'lighter';
  for (const q of flow) {
    q.d += q.v * dt * (.6 + q.d); if (q.d > 1) q.d = 0;
    const a3 = along(q.d), x = a3[0], y = a3[1], a = a3[2], w = 14 + q.d * 70;
    const X0 = ox + (x - Math.sin(a) * q.o * w) * S2, Y0 = oy + (y + Math.cos(a) * q.o * w) * S2, f = Math.min(1, q.d * 25) * Math.min(1, (1 - q.d) * 20), R = q.z * (.6 + q.d) * s * 1.6 * sk;
    if (X0 < -20 || X0 > vw + 20 || Y0 < -20 || Y0 > vh + 20) continue;
    const gr = c.createRadialGradient(X0, Y0, 0, X0, Y0, R * 3);
    gr.addColorStop(0, q.g ? 'rgba(255,220,140,' + .9 * f + ')' : 'rgba(170,250,255,' + .9 * f + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(X0, Y0, R * 3, 0, 7); c.fill();
    c.strokeStyle = q.g ? 'rgba(255,210,120,' + .35 * f + ')' : 'rgba(120,240,255,' + .3 * f + ')'; c.lineWidth = R * .8;
    c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0 - Math.cos(a) * R * 7, Y0 - Math.sin(a) * R * 7); c.stroke();
  }
  for (const q of up) {
    q.y -= q.v * dt; q.p += dt; if (q.y < 120) q.y = 600;
    c.fillStyle = 'rgba(190,240,255,' + (.35 + .35 * Math.sin(q.p * 1.7)) + ')'; c.beginPath(); c.arc(ox + (q.x + Math.sin(q.p) * 6) * S2, oy + q.y * S2, q.z * sk, 0, 7); c.fill();
  }
  for (const q of tw) {
    q.p += dt * 1.3; const al = Math.pow(Math.max(0, Math.sin(q.p)), 3), X0 = ox + q.x * S2, Y0 = oy + q.y * S2;
    c.fillStyle = 'rgba(230,245,255,' + al * .9 + ')'; c.beginPath(); c.arc(X0, Y0, q.z * sk, 0, 7); c.fill();
    if (al > .8) { c.strokeStyle = 'rgba(230,245,255,' + (al - .8) * 2 + ')'; c.lineWidth = .5; c.beginPath(); c.moveTo(X0 - 5, Y0); c.lineTo(X0 + 5, Y0); c.moveTo(X0, Y0 - 5); c.lineTo(X0, Y0 + 5); c.stroke(); }
  }
  bursts = bursts.filter(b => (b.l -= dt * 1.1) > 0);
  for (const b of bursts) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 / S2 * dt; c.fillStyle = b.g ? 'rgba(255,220,140,' + b.l + ')' : 'rgba(190,250,255,' + b.l + ')'; c.beginPath(); c.arc(ox + b.x * S2, oy + b.y * S2, 2.2 * b.l + .5, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}
function frame(now) {
  raf = 0; if (!on || document.hidden || three) return;
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  /* the camera eases toward its goal; with reduced motion it jumps */
  const f = L.RM ? 1 : 1 - Math.exp(-dt * 3.2);
  let moving = false;
  ['k', 'x', 'y'].forEach(p => { const d = goal[p] - cam[p]; if (Math.abs(d) > (p === 'k' ? .0005 : .3)) { cam[p] += d * f; moving = true; } else cam[p] = goal[p]; });
  applyCam();
  draw(L.RM ? 0 : dt);
  if (!L.RM || bursts.length || moving) raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && on && !three && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function setOn(v) { on = v; W.classList.toggle('paused', !v); if (L.eng) L.eng.setOn(v); if (v) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }
/* the 3D world is ready: the app bubbles and the jelly's touch area move into screen space, over their 3D selves */
function go3d() {
  if (three) return; three = true;
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  const tags = document.getElementById('tags');
  CELLS.forEach(c => { const b = stage.querySelector('[data-k="' + c[0] + '"]'); if (b) { b.removeAttribute('style'); tags.appendChild(b); } });
  JEL.removeAttribute('style'); tags.appendChild(JEL);
  W.classList.remove('boot'); W.classList.add('w3');
}
function fallback() { if (!three) { W.classList.remove('boot'); kick(); } }
function cells3() {
  return CELLS.map(c => ({ k: c[0], v: c[4], fx: c[5], fy: c[6], d: c[7], z: c[8], el: W.querySelector('[data-k="' + c[0] + '"]') }))
    .concat(DECO3.map(d => ({ k: null, fx: d[0], fy: d[1], d: d[2], z: d[3], v: d[4], el: null })));
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

/* ---------- touch ---------- */
function squish(e) { e.classList.remove('sq'); void e.offsetWidth; e.classList.add('sq'); setTimeout(() => e.classList.remove('sq'), 720); }
W.addEventListener('click', e => {
  const b = e.target.closest('.bub,#jelly');
  if (!b) { if (!(L.eng && L.eng.dragged())) document.body.classList.toggle('wall'); return; }
  document.body.classList.remove('wall');
  if (b.id === 'jelly') { L.go('play'); return; }   /* the jelly is the game: the ride starts from this very picture (surf.js) */
  if (three) { squish(b.querySelector('.lab') || b); L.eng.poke(b.dataset.k); } else squish(b);
  const k = b.dataset.k; if (k) setTimeout(() => L.go(k), 200);
});
JEL.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); L.go('play'); } });
addEventListener('resize', layout);

L.world = { layout: layout, P: P, J: () => { const p = JPos(); return [p[0], p[1] - JHt() * .1]; }, burst: burst, say: say, pet: pet, setOn: setOn, refresh: refresh, paintWear: paintWear, paintPlace: paintPlace,
  size: () => [vw, vh], go3d: go3d, fallback: fallback, cells3: cells3 };
setInterval(refresh, 20000);
})();
