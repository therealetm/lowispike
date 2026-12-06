/* LOWiSPIKE world · the living Home. Emmanuel's picture, lifted into layers that breathe:
   a galaxy that turns, a core that pulses, sparks flowing down the stream, rising motes, twinkles, a jelly that swims,
   and painted glass bubbles that open the apps. Cheap on purpose: a few CSS animations and one canvas. */
(function () {
'use strict';
const L = window.L, S = L.S, W = document.getElementById('world');
const IW = L.IW, IH = L.IH;
let s = 1, ox = 0, oy = 0, vw = 0, vh = 0;

/* painted bubbles: picture x, y, radius and the app each one opens. Plain ones are just pretty (and squish). */
const BUBS = [[264, 686, 40, 'behealthy'], [160, 708, 35, 'play'], [222, 733, 16], [330, 780, 17], [128, 920, 16], [97, 955, 22],
  [362, 725, 42, 'water'], [433, 804, 47, 'move'], [437, 903, 40, 'camera'], [352, 975, 43, 'studio'], [188, 972, 53, 'sleep'], [68, 877, 48, 'gap'], [82, 780, 46, 'kitchen']];
const NAMES = { behealthy: 'BeHealthy: real meals, real people', play: 'Play: fly down the stream', water: 'Water Tracker', move: 'Workout Lab: workouts for every body',
  camera: 'Insulin Spike Camera: see a spike before you eat', studio: 'Creator Studio: viral videos into your next post', sleep: 'Sleep Tracker: hear your night',
  gap: 'Gap: time between meals', kitchen: 'Kitchen Hub: your kitchen as a game' };

W.innerHTML = '<div id="base" class="pic"></div><div class="cut pic gal" data-c="555,288,52,52"></div><div class="glow core" data-g="398,402,70"></div>' +
  '<canvas id="fx"></canvas><div class="glow" data-g="225,800,90"></div>' +
  '<div class="cut pic jelly" id="jelly" data-c="225,815,98,118" role="button" tabindex="0" aria-label="Your jelly. Tap to pet it."></div>' +
  BUBS.map((b, i) => {
    const x = b[0], y = b[1], r = b[2], k = b[3];
    const a = k && L.app(k);
    return '<button class="cut pic bub" data-c="' + x + ',' + y + ',' + r + ',' + r + '"' + (k ? ' data-k="' + k + '" aria-label="' + L.esc(NAMES[k]) + '"' : ' tabindex="-1" aria-hidden="true"') +
      ' style="animation-delay:' + (-i * .6) + 's">' + (k ? '<span class="lab" style="--z:' + Math.round(r * .78) + 'px">' + L.ic(a.ic) + '<b id="n-' + k + '"></b></span>' : '') + '</button>';
  }).join('');

function layout() {
  const z = L.zoom(), w0 = innerWidth / z; vh = innerHeight / z; vw = w0 / vh >= .7 ? Math.min(w0, Math.max(390, Math.round(vh * .5635))) : w0; s = Math.max(vh / IH, vw / IW); /* wide window: a phone-shaped stage (same numbers as the CSS) */
  ox = Math.min(0, Math.max(vw - IW * s, vw / 2 - 320 * s)); oy = Math.min(0, Math.max(vh - IH * s, vh * .58 - 800 * s));
  const b = document.getElementById('base');
  Object.assign(b.style, { left: ox + 'px', top: oy + 'px', width: IW * s + 'px', height: IH * s + 'px', backgroundSize: '100% 100%' });
  W.querySelectorAll('[data-c]').forEach(e => {
    const c = e.dataset.c.split(',').map(Number), x = c[0], y = c[1], rx = c[2], ry = c[3];
    const RX = rx * s * 1.25, RY = ry * s * 1.25, X0 = ox + x * s - RX, Y0 = oy + y * s - RY;
    Object.assign(e.style, { left: X0 + 'px', top: Y0 + 'px', width: 2 * RX + 'px', height: 2 * RY + 'px', backgroundSize: IW * s + 'px ' + IH * s + 'px', backgroundPosition: (ox - X0) + 'px ' + (oy - Y0) + 'px' });
    const lab = e.querySelector('.lab'); if (lab) lab.style.setProperty('--z', Math.max(16, Math.round(rx * s * .78)) + 'px');
  });
  W.querySelectorAll('[data-g]').forEach(e => {
    const g = e.dataset.g.split(',').map(Number), R = g[2] * s / .62;
    Object.assign(e.style, { left: ox + g[0] * s - R + 'px', top: oy + g[1] * s - R * .9 + 'px', width: 2 * R + 'px', height: 1.8 * R + 'px' });
  });
  const fx = document.getElementById('fx'), d = Math.min(2, (devicePixelRatio || 1) * z);
  fx.width = vw * d; fx.height = vh * d; fx.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  draw(0);
}
const P = (x, y) => [ox + x * s, oy + y * s];

/* ---------- looks and places ---------- */
function paintWear() { const f = L.look(S.wear)[3]; document.getElementById('jelly').style.filter = f === 'none' ? '' : f; }
function paintPlace() { W.style.setProperty('--tint', L.placeOf(S.place)[3]); }

/* ---------- numbers on the bubbles and the wallpaper clock ---------- */
function refresh() {
  const w = L.todayWater ? L.todayWater() : 0, goal = S.water.goal;
  const nw = document.getElementById('n-water'); if (nw) nw.textContent = Math.floor(w) + '/' + goal;
  const ng = document.getElementById('n-gap'); if (ng) ng.textContent = S.lastMeal ? L.hm(Date.now() - S.lastMeal) : '';
  const bg = document.querySelector('[data-k=gap]'), bw = document.querySelector('[data-k=water]');
  if (bg) bg.setAttribute('aria-label', S.lastMeal ? 'Gap: ' + L.hm(Date.now() - S.lastMeal) + ' since your last meal' : 'Gap: tell me when you last ate');
  if (bw) bw.setAttribute('aria-label', 'Water Tracker: ' + Math.floor(w) + ' of ' + goal + ' glasses today');
  const bt = document.getElementById('bigTime');
  if (bt) {
    if (S.lastMeal) {
      const h = (Date.now() - S.lastMeal) / 36e5;
      bt.querySelector('b').textContent = L.hm(Date.now() - S.lastMeal);
      bt.querySelector('small').textContent = h >= S.goal ? 'since your last meal. Goal reached.' : 'since your last meal. Goal ' + S.goal + ' h.';
    } else {
      bt.querySelector('b').textContent = L.clock();
      bt.querySelector('small').textContent = new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
    }
  }
}

/* ---------- the jelly talks only when you touch it ---------- */
const LINES = ['Hi. I like it here by the water.', 'That tickles.', 'The stream feels calm today.', 'Stay a while. I\'m not going anywhere.',
  'Want to fly down the stream with me? Tap the play bubble.', 'I glow a little brighter when you drink water.', 'Your gap is your own. I\'m just keeping you company.'];
let said = [];
function say(t) {
  const e = document.getElementById('say'), p = P(150, 640);
  e.textContent = t; e.style.left = Math.max(12, Math.min(vw - 242, p[0] - 40)) + 'px'; e.style.top = Math.max(70, p[1] - 60) + 'px';
  e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 3000);
}
function pet() {
  let pool = LINES.filter(l => said.indexOf(l) < 0);
  if (!pool.length) { said = []; pool = LINES; }
  const l = pool[Math.floor(Math.random() * pool.length)]; said.push(l); say(l);
  const p = P(225, 780); burst(p[0], p[1], 26);
}

/* ---------- the living layer ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const PATH = [[300, 812], [420, 805], [520, 832], [600, 900], [640, 985], [628, 1065], [570, 1150], [470, 1240], [360, 1320], [270, 1380]];
const flow = Array.from({ length: 150 }, () => ({ d: rnd(), o: rnd() - .5, v: .03 + rnd() * .05, z: .6 + rnd() * 1.6, g: rnd() < .22 }));
const up = Array.from({ length: 28 }, () => ({ x: 200 + rnd() * 420, y: 150 + rnd() * 450, v: 5 + rnd() * 9, z: .5 + rnd() * 1.2, p: rnd() * 6 }));
const tw = Array.from({ length: 60 }, () => ({ x: 230 + rnd() * 380, y: 150 + rnd() * 420, p: rnd() * 6, z: .4 + rnd() * 1.1 }));
let bursts = [];
function burst(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, v = 40 + rnd() * 90; bursts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: 1, g: rnd() < .4 }); } kick(); }
function along(d) {
  d = Math.max(0, Math.min(1, d || 0));
  const n = PATH.length - 1, f = d * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = PATH[i], b = PATH[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
let on = true, last = performance.now(), raf = 0;
function draw(dt) {
  const cv = document.getElementById('fx'), c = cv.getContext('2d');
  c.clearRect(0, 0, vw, vh); c.globalCompositeOperation = 'lighter';
  for (const q of flow) {
    q.d += q.v * dt * (.6 + q.d); if (q.d > 1) q.d = 0;
    const a3 = along(q.d), x = a3[0], y = a3[1], a = a3[2], w = 14 + q.d * 70;
    const X = ox + (x - Math.sin(a) * q.o * w) * s, Y = oy + (y + Math.cos(a) * q.o * w) * s, f = Math.min(1, q.d * 25) * Math.min(1, (1 - q.d) * 20), R = q.z * (.6 + q.d) * s * 1.6;
    const gr = c.createRadialGradient(X, Y, 0, X, Y, R * 3);
    gr.addColorStop(0, q.g ? 'rgba(255,220,140,' + .9 * f + ')' : 'rgba(170,250,255,' + .9 * f + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(X, Y, R * 3, 0, 7); c.fill();
    c.strokeStyle = q.g ? 'rgba(255,210,120,' + .35 * f + ')' : 'rgba(120,240,255,' + .3 * f + ')'; c.lineWidth = R * .8;
    c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.cos(a) * R * 7, Y - Math.sin(a) * R * 7); c.stroke();
  }
  for (const q of up) {
    q.y -= q.v * dt; q.p += dt; if (q.y < 120) q.y = 600;
    c.fillStyle = 'rgba(190,240,255,' + (.35 + .35 * Math.sin(q.p * 1.7)) + ')'; c.beginPath(); c.arc(ox + (q.x + Math.sin(q.p) * 6) * s, oy + q.y * s, q.z, 0, 7); c.fill();
  }
  for (const q of tw) {
    q.p += dt * 1.3; const al = Math.pow(Math.max(0, Math.sin(q.p)), 3), X = ox + q.x * s, Y = oy + q.y * s;
    c.fillStyle = 'rgba(230,245,255,' + al * .9 + ')'; c.beginPath(); c.arc(X, Y, q.z, 0, 7); c.fill();
    if (al > .8) { c.strokeStyle = 'rgba(230,245,255,' + (al - .8) * 2 + ')'; c.lineWidth = .5; c.beginPath(); c.moveTo(X - 5, Y); c.lineTo(X + 5, Y); c.moveTo(X, Y - 5); c.lineTo(X, Y + 5); c.stroke(); }
  }
  bursts = bursts.filter(b => (b.l -= dt * 1.1) > 0);
  for (const b of bursts) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * dt; c.fillStyle = b.g ? 'rgba(255,220,140,' + b.l + ')' : 'rgba(190,250,255,' + b.l + ')'; c.beginPath(); c.arc(b.x, b.y, 2.2 * b.l + .5, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}
function frame(now) {
  raf = 0; if (!on || document.hidden) return;
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  draw(L.RM ? 0 : dt);
  if (!L.RM || bursts.length) raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function setOn(v) { on = v; document.getElementById('world').classList.toggle('paused', !v); if (v) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

/* ---------- touch ---------- */
function squish(e) { e.classList.remove('sq'); void e.offsetWidth; e.classList.add('sq'); setTimeout(() => e.classList.remove('sq'), 720); }
W.addEventListener('click', e => {
  const b = e.target.closest('.bub,.jelly');
  if (!b) { document.body.classList.toggle('wall'); return; }
  squish(b); document.body.classList.remove('wall');
  if (b.id === 'jelly') return pet();
  const k = b.dataset.k; if (k) setTimeout(() => L.go(k), 200);
});
document.getElementById('jelly').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pet(); } });
addEventListener('resize', () => { layout(); if (L.runner && L.runner.resize) L.runner.resize(); });

L.world = { layout: layout, P: P, burst: burst, say: say, pet: pet, setOn: setOn, refresh: refresh, paintWear: paintWear, paintPlace: paintPlace, size: () => [vw, vh] };
setInterval(refresh, 20000);
})();
