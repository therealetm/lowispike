/* LOWiSPIKE world · the stream run. The home picture's tunnel flies toward you, the jelly slides down the stream.
   Swipe left or right to change lane, swipe up (or tap the middle) to jump. Orbs are light; rocks cost a life; waves can be jumped.
   One pseudo-3D canvas, no libraries. Light paid at the end, capped per day so it can never be farmed. */
(function () {
'use strict';
const L = window.L, S = L.S, $ = L.$;
const RC = $('#rc'), X = RC.getContext('2d'), RUN = $('#run'), END = $('#end'), CAP = 40;
let R = null, on = false, raf = 0, last = 0, vw = 0, vh = 0, timer = 0, sprite = null;
const img = new Image(); img.src = 'stream-home.jpg';
function makeSprite() {
  const w = 240, h = 290, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.drawImage(img, 225 - 120, 815 - 150, w, h, 0, 0, w, h); x.globalCompositeOperation = 'destination-in';
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, '#000'); g.addColorStop(.42, '#000'); g.addColorStop(.75, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.setTransform(1, 0, 0, h / w, 0, 0); x.fillStyle = g; x.fillRect(0, 0, w, w); sprite = c;
}
if (img.complete && img.naturalWidth) makeSprite(); else img.onload = makeSprite;
function size() { const s = L.world.size(); vw = s[0]; vh = s[1]; const d = Math.min(2, (devicePixelRatio || 1) * L.zoom()); RC.width = vw * d; RC.height = vh * d; X.setTransform(d, 0, 0, d, 0, 0); }

const H0 = () => vh * .47, GY = () => vh * .8, LW = () => Math.min(vw * .3, 170);
const proj = z => { const p = 1 / (1 + Math.max(-.1, z) * 7); return { p: p, y: H0() + (GY() - H0()) * p }; };
const setScore = () => { $('#rscore').innerHTML = L.ic('light') + '<span>' + (R ? R.got : 0) + '</span>'; };
const lives = () => L.$$('#lives i');

function begin() {
  size();
  R = { t: 0, lane: 0, x: 0, h: 0, vh: 0, lives: 3, got: 0, ents: [], next: 1.4, speed: .42, inv: 0, shake: 0, over: false, trail: [], sp: null };
  lives().forEach(i => i.classList.remove('off')); setScore(); END.classList.remove('on'); $('#hint').style.opacity = 1;
  last = performance.now(); on = true; if (!raf) raf = requestAnimationFrame(loop);
}
function start() { clearTimeout(timer); timer = setTimeout(begin, L.RM ? 50 : 800); }
function stop() { clearTimeout(timer); on = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } R = null; END.classList.remove('on'); }
function loop(now) {
  raf = 0; if (!on) return;
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (!document.hidden) frame(dt);
  raf = requestAnimationFrame(loop);
}

function frame(dt) {
  if (!R) return;
  const c = X, w = vw, h = vh; R.t += dt;
  if (!R.over) {
    R.speed = Math.min(.75, .42 + R.t * .006);
    R.x += (R.lane - R.x) * Math.min(1, dt * 14); R.vh -= 5.5 * dt; R.h = Math.max(0, R.h + R.vh * dt); if (R.h === 0) R.vh = Math.max(0, R.vh);
    R.next -= dt;
    if (R.next <= 0) {
      R.next = Math.max(.42, .8 - R.t * .006);
      const ls = [-1, 0, 1], k = ls.splice(Math.floor(Math.random() * 3), 1)[0], r = Math.random();
      R.ents.push({ lane: k, z: 1, t: r < .5 ? 'orb' : r < .66 ? 'gold' : r < .84 ? 'rock' : 'wave' });
      if (Math.random() < .35) R.ents.push({ lane: ls[Math.floor(Math.random() * 2)], z: 1, t: 'orb' });
    }
    R.inv = Math.max(0, R.inv - dt); R.shake = Math.max(0, R.shake - dt * 2); if (R.t > 3) $('#hint').style.opacity = 0;
    for (const e of R.ents) {
      e.z -= R.speed * dt;
      if (!e.done && Math.abs(e.z) < .035 && Math.abs(e.lane - R.x) < .45) {
        const air = R.h > .35;
        if (e.t === 'orb' || e.t === 'gold') { e.done = 1; R.got += e.t === 'gold' ? 3 : 1; setScore(); }
        else if (e.t === 'wave' && air) { e.done = 1; }
        else if (!R.inv) {
          e.done = 1; R.lives--; R.inv = 1.2; R.shake = 1; const li = lives()[R.lives]; if (li) li.classList.add('off');
          if (navigator.vibrate) { try { navigator.vibrate(30); } catch (x) { /* ignore */ } }
          if (R.lives <= 0) endRun();
        }
      }
    }
    R.ents = R.ents.filter(e => e.z > -.25 && !(e.done && (e.t === 'orb' || e.t === 'gold')));
  }
  const sx = R.shake ? (Math.random() - .5) * 12 * R.shake : 0; c.save(); c.translate(sx, 0);
  /* the tunnel: the picture's own galaxy, flying toward you */
  c.fillStyle = '#03070f'; c.fillRect(-20, 0, w + 40, h);
  if (img.complete && img.naturalWidth) {
    const cx = 398, cy = 400;
    for (const ph of [0, .5]) {
      const f = (R.t * .09 * (R.speed / .42) + ph) % 1, sc = Math.max(w / 768, H0() * 1.5 / 760) * (1 + f * .9), a = Math.sin(Math.PI * f);
      c.globalAlpha = a; c.drawImage(img, w / 2 - cx * sc, H0() * .95 - cy * sc, 768 * sc, 1364 * sc);
    }
    c.globalAlpha = 1;
  }
  const vg = c.createLinearGradient(0, H0() - 70, 0, H0() + 30); vg.addColorStop(0, 'rgba(3,7,15,0)'); vg.addColorStop(1, 'rgba(3,7,15,.92)');
  c.fillStyle = vg; c.fillRect(-20, H0() - 70, w + 40, 100); c.fillStyle = 'rgba(3,7,15,.92)'; c.fillRect(-20, H0() + 30, w + 40, h);
  /* the stream: dark water lit from inside, sparks flowing toward you */
  const edge = (lx, z) => { const q = proj(z); return [w / 2 + lx * LW() * q.p, q.y]; };
  const a1 = edge(-1.8, 1), a2 = edge(1.8, 1), b1 = edge(-1.8, -.1), b2 = edge(1.8, -.1);
  const sg = c.createLinearGradient(0, H0(), 0, h); sg.addColorStop(0, 'rgba(40,170,210,.12)'); sg.addColorStop(.45, 'rgba(30,150,190,.32)'); sg.addColorStop(1, 'rgba(10,90,130,.45)');
  c.fillStyle = sg; c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b1[0], b1[1]); c.closePath(); c.fill();
  c.globalCompositeOperation = 'lighter';
  for (const lx of [-1.8, 1.8]) { const p1 = edge(lx, 1), p2 = edge(lx, -.1); c.strokeStyle = 'rgba(120,235,255,.35)'; c.lineWidth = 2; c.shadowColor = '#5fe6ff'; c.shadowBlur = 12; c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.stroke(); c.shadowBlur = 0; }
  if (!R.sp) R.sp = Array.from({ length: 220 }, () => ({ lx: (Math.random() * 2 - 1) * 1.75, z: Math.random(), g: Math.random() < .2, r: .6 + Math.random() * 1.4 }));
  c.lineCap = 'round';
  for (const q of R.sp) {
    q.z -= R.speed * dt * 1.15; if (q.z < -.08) { q.z = 1; q.lx = (Math.random() * 2 - 1) * 1.75; }
    const P1 = proj(q.z), P2 = proj(q.z + .008 + q.r * .004), x1 = w / 2 + q.lx * LW() * P1.p, x2 = w / 2 + q.lx * LW() * P2.p, al = Math.min(1, (1 - q.z) * 1.6);
    c.strokeStyle = q.g ? 'rgba(255,212,120,' + .8 * al + ')' : 'rgba(150,245,255,' + .75 * al + ')'; c.lineWidth = q.r * P1.p * 1.6 + .4;
    c.beginPath(); c.moveTo(x1, P1.y); c.lineTo(x2, P2.y); c.stroke();
  }
  c.lineCap = 'butt';
  const hz = c.createRadialGradient(w / 2, H0(), 0, w / 2, H0(), w * .7); hz.addColorStop(0, 'rgba(180,230,255,.35)'); hz.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = hz; c.fillRect(0, H0() - w * .7, w, w * 1.4);
  for (let i = 0; i < 6; i++) {
    const z = ((i / 6) - R.t * R.speed * .5) % 1, zz = z < 0 ? z + 1 : z, q = proj(zz), wv = Math.sin(R.t * 2 + i) * .6;
    c.strokeStyle = 'rgba(140,240,255,' + .12 * (1 - zz) + ')'; c.lineWidth = 6 * q.p; c.beginPath(); c.moveTo(w / 2 + (-1.6 + wv * .2) * LW() * q.p, q.y);
    c.quadraticCurveTo(w / 2 + wv * LW() * q.p, q.y - 8 * q.p, w / 2 + (1.6 + wv * .2) * LW() * q.p, q.y); c.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const z = ((i / 36) - R.t * R.speed) % 1, zz = z < 0 ? z + 1 : z, q = proj(zz), side = i % 2 ? 1 : -1, XX = w / 2 + side * (1.95 + ((i * 7) % 5) * .12) * LW() * q.p, al = (1 - zz) * .8;
    c.fillStyle = i % 6 ? 'rgba(110,230,250,' + al + ')' : 'rgba(255,210,120,' + al + ')'; c.beginPath(); c.arc(XX, q.y - ((i * 13) % 9) * q.p, 1.6 * q.p + .4, 0, 7); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  /* things on the stream, far ones first */
  for (const e of R.ents.slice().sort((a, b) => b.z - a.z)) {
    const q = proj(e.z), XX = w / 2 + e.lane * LW() * q.p, k = q.p * (w / 390); c.globalAlpha = Math.min(1, (1 - e.z) * 4);
    if (e.t === 'orb' || e.t === 'gold') {
      const Y = q.y - 26 * k, r = 11 * k, gg = c.createRadialGradient(XX - r * .3, Y - r * .3, 0, XX, Y, r * 2.4);
      gg.addColorStop(0, '#fff'); gg.addColorStop(.3, e.t === 'gold' ? '#ffd98a' : '#8ff3ff'); gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = gg; c.beginPath(); c.arc(XX, Y, r * 2.4, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.arc(XX, Y, r, 0, 7); c.stroke();
    } else if (e.t === 'rock') {
      const rg = c.createRadialGradient(XX - 12 * k, q.y - 30 * k, 2, XX, q.y - 16 * k, 42 * k); rg.addColorStop(0, '#2a4456'); rg.addColorStop(.5, '#0b1824'); rg.addColorStop(1, '#040a12');
      c.fillStyle = rg; c.beginPath(); c.ellipse(XX, q.y - 16 * k, 40 * k, 30 * k, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(130,230,250,.7)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(XX, q.y - 16 * k, 40 * k, 30 * k, 0, 3.4, 6); c.stroke();
    } else {
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,200,110,.85)'; c.lineWidth = 4 * k; c.beginPath();
      for (let j = -1; j <= 1; j += .1) { const xx = XX + j * LW() * .42 * q.p, yy = q.y - 6 * k - Math.abs(Math.sin(j * 3 + R.t * 6)) * 14 * k; if (j === -1) c.moveTo(xx, yy); else c.lineTo(xx, yy); }
      c.stroke(); c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = 1;
  }
  /* the jelly */
  const q = proj(0), JX = w / 2 + R.x * LW(), JY = q.y - R.h * h * .14, sz = Math.min(150, w * .36), pulse = Math.sin(R.t * 5);
  R.trail.push([JX, JY + sz * .25]); if (R.trail.length > 16) R.trail.shift(); c.globalCompositeOperation = 'lighter';
  R.trail.forEach((p, i) => { c.fillStyle = 'rgba(140,240,255,' + i / 16 * .25 + ')'; c.beginPath(); c.arc(p[0], p[1] + (16 - i) * 6, 3 + i * .3, 0, 7); c.fill(); });
  const gl = c.createRadialGradient(JX, JY, 0, JX, JY, sz * .8); gl.addColorStop(0, 'rgba(140,230,255,.35)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.beginPath(); c.arc(JX, JY, sz * .8, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
  if (sprite && !(R.inv && Math.floor(R.t * 12) % 2)) {
    const f = L.look(S.wear)[3]; c.filter = f; c.globalCompositeOperation = 'screen';
    c.drawImage(sprite, JX - sz / 2 * (1 + pulse * .03), JY - sz * .6 * (1 - pulse * .03), sz * (1 + pulse * .03), sz * 1.2 * (1 - pulse * .03)); c.filter = 'none'; c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}

function endRun() {
  R.over = true;
  if (S.run.day !== L.day()) S.run = { day: L.day(), got: 0 };
  const pay = Math.min(Math.max(0, CAP - S.run.got), R.got); S.run.got += pay; S.best = Math.max(S.best, R.got); L.save();
  if (pay) L.award(pay, '', 'run:' + Date.now());
  $('#endN').innerHTML = L.ic('light') + R.got;
  $('#endT').textContent = pay === R.got ? (pay ? '+' + pay + ' light for the shop.' : 'Nothing caught this time.') : pay ? '+' + pay + ' light. That fills today’s light from the stream.' : 'Today’s light from the stream is full. Come back tomorrow.';
  setTimeout(() => END.classList.add('on'), 500);
}

/* ---------- controls ---------- */
let sw = null;
const move = d => { if (R && !R.over) R.lane = Math.max(-1, Math.min(1, R.lane + d)); };
const jump = () => { if (R && !R.over && R.h < .05) R.vh = 2.4; };
RUN.addEventListener('pointerdown', e => { if (e.target.closest('button,.chip')) return; sw = [e.clientX, e.clientY]; });
RUN.addEventListener('pointerup', e => {
  if (!sw || !R || R.over) { sw = null; return; }
  const z = L.zoom(), dx = (e.clientX - sw[0]) / z, dy = (e.clientY - sw[1]) / z, cx = (e.clientX - RUN.getBoundingClientRect().left) / z; sw = null;
  if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1); else if (dy < -30) jump();
  else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) { if (cx < vw / 3) move(-1); else if (cx > vw * 2 / 3) move(1); else jump(); }
});
addEventListener('keydown', e => {
  if (!R || R.over) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') move(-1); if (e.key === 'ArrowRight' || e.key === 'd') move(1);
  if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'w') { e.preventDefault(); jump(); }
});
$('#rx').onclick = () => { if (R && !R.over && R.got) { endRun(); return; } L.back(); };
$('#eHome').onclick = () => L.back();
$('#eAgain').onclick = () => { END.classList.remove('on'); begin(); };
L.runner = { start: start, stop: stop, resize: () => { if (on) size(); } };
})();
