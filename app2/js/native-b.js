/* LOWiSPIKE world · rebuilt apps, part B: Sleep (night mode), PMOS Tracker (check-in and cycle log), Insulin Spike Camera (food name check).
   What needs the phone's camera, a microphone or the AI stays in the working app, one tap away (the bubbles marked live).
   Health data stays on this phone. Qualitative only: no diagnosis, no forecasts, no invented numbers. */
(function () {
'use strict';
const L = window.L, S = L.S, $ = L.$, E = L.esc;
const dl = k => { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en', { day: 'numeric', month: 'short' }); };
const dbt = (a, b) => { const x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 864e5); };
const hrow = (label, v, max, text) => '<div class="hbar"><span>' + E(label) + '</span><span class="bar"><i style="width:' + Math.round(Math.min(1, v / max) * 100) + '%"></i></span><em>' + E(text) + '</em></div>';

/* =================================================================== SLEEP */
let wl = null;
async function lock() { try { if ('wakeLock' in navigator) wl = await navigator.wakeLock.request('screen'); } catch (e) { /* not available */ } }
function unlock() { try { if (wl) wl.release(); } catch (e) { /* ignore */ } wl = null; }
let nTick = 0;
L.openNight = () => {
  const n = $('#night');
  n.innerHTML = '<div class="pic jp" style="' + L.jp(150) + ';filter:brightness(.55) saturate(.8)"></div><div class="clock" id="nClock">' + L.clock() + '</div><p class="sub">Sleep well. The light stays low until you wake.</p><button class="pill" id="nWake" style="flex:none;min-width:200px">I’m awake</button>';
  n.classList.add('on'); n.inert = false; lock();
  clearInterval(nTick); nTick = setInterval(() => { const c = $('#nClock'); if (c) c.textContent = L.clock(); }, 15000);
  $('#nWake').onclick = wake; $('#nWake').focus({ preventScroll: true });
};
L.closeNight = () => { const n = $('#night'); if (!n) return; n.classList.remove('on'); n.inert = true; clearInterval(nTick); unlock(); };
function wake() {
  const ms = Date.now() - S.sleep.start, h = Math.round(ms / 36e5 * 10) / 10;
  S.sleep.start = 0;
  if (ms < 10 * 6e4) { L.toast('That was short, so nothing was saved.'); }
  else {
    S.sleep.nights.push({ e: Date.now(), h: h }); S.sleep.nights = S.sleep.nights.slice(-30);
    if (h >= 3) L.award(3, 'Good morning', 'sleep:' + L.day()); else L.toast('Saved. ' + h + ' h of sleep.');
  }
  L.save(); L.closeNight();
  const b = $('#appBody'); if (L.cur() === 'sleep' && b) L.mods.sleep.open(b);
}
L.mods.sleep = { open(body) {
  const a = L.app('sleep'), nights = S.sleep.nights.slice(-7).reverse(), goal = S.sleep.goal, on = S.sleep.start;
  const avg = nights.length ? nights.reduce((x, n) => x + n.h, 0) / nights.length : 0;
  body.innerHTML = '<div class="hero"><span class="gb xl float" style="--h:' + a.h + '">' + L.ic('moon') + '</span><h2>' + (on ? 'Night mode is on' : 'Ready for tonight?') + '</h2>' +
    '<p class="sub">' + (on ? 'Since ' + L.clock(on) + '. Tap when you wake up.' : 'The screen goes dark and quiet. Tap I’m awake in the morning and your night is saved.') + '</p></div>' +
    '<div class="row">' + (on ? '<button class="pill go" id="sOn">' + L.ic('moon') + 'Open night mode</button>' : '<button class="pill go" id="sGo">' + L.ic('moon') + 'Start night mode</button>') + '</div>' +
    '<div class="q">Your sleep goal</div><div class="row">' + [6, 7, 8, 9].map(x => '<button class="ch' + (x === goal ? ' on' : '') + '" data-g="' + x + '">' + x + ' h</button>').join('') + '</div>' +
    '<div class="q">Last nights</div><div class="card">' + (nights.length ? nights.map(n => hrow(L.dayName(L.day(n.e)), n.h, Math.max(goal, 1), n.h + ' h')).join('') +
      '<p class="fine" style="margin-top:8px">' + avg.toFixed(1) + ' h on average. Light comes once for every night you complete, 3 light.</p>' : '<p class="sub">Your nights show up here. Start night mode when you go to bed.</p>') + '</div>' +
    '<div class="q">Hear your night</div><div class="card">' + L.fgrid(a.liveFeat.map(f => L.featBtn(a, f, f === 'AI review' ? 'spark' : 'mic'))) + '<p class="fine" style="margin-top:10px">Sound clips and the AI review use the microphone and run in your Sleep Tracker.</p></div>';
  const go = $('#sGo', body); if (go) go.onclick = () => { S.sleep.start = Date.now(); L.save(); L.openNight(); };
  const op = $('#sOn', body); if (op) op.onclick = L.openNight;
  L.$$('[data-g]', body).forEach(b => b.onclick = () => { S.sleep.goal = +b.dataset.g; L.save(); L.mods.sleep.open(body); });
  L.bindLive(body);
} };

/* =================================================================== PMOS */
const FEEL = [['cramps', 'Cramps'], ['strong', 'Strong cramps'], ['tired', 'Low energy'], ['bloat', 'Bloating'], ['crave', 'Cravings'], ['head', 'Headache'], ['low', 'Low mood'], ['anx', 'Anxious']];
const pday = () => S.pmos.days[L.day()] || (S.pmos.days[L.day()] = { f: [], good: 0, skip: 0 });
function feel(id) {
  const d = pday();
  if (id === 'skip') { const was = d.skip; d.f = []; d.good = 0; d.skip = was ? 0 : 1; }
  else if (id === 'good') { d.skip = 0; if (d.good) d.good = 0; else { d.good = 1; d.f = []; } }
  else {
    d.skip = 0; d.good = 0; const i = d.f.indexOf(id);
    if (i >= 0) d.f.splice(i, 1); else { d.f.push(id); if (id === 'strong') d.f = d.f.filter(x => x !== 'cramps'); if (id === 'cramps') d.f = d.f.filter(x => x !== 'strong'); }
  }
  Object.keys(S.pmos.days).sort().slice(0, -90).forEach(k => { delete S.pmos.days[k]; });
  L.save();
  if (d.f.length || d.good) L.award(2, 'Check-in', 'pmos:' + L.day());
}
function addStart(k) {
  if (S.pmos.starts.indexOf(k) < 0) { S.pmos.starts.push(k); S.pmos.starts.sort(); S.pmos.starts = S.pmos.starts.slice(-24); L.save(); L.award(1, 'Logged', 'pmosstart:' + k); }
}
L.mods.pmos = { open(body) {
  let tab = 0; const a = L.app('pmos');
  function render() {
    body.innerHTML = L.tabs(['Today', 'Cycle'], tab) + '<div id="pB" style="display:grid;gap:14px"></div>';
    L.bindTabs(body, i => { tab = i; render(); }); (tab ? cycle : today)($('#pB', body));
  }
  function today(g) {
    const d = pday(), on = id => id === 'good' ? d.good : id === 'skip' ? d.skip : d.f.indexOf(id) >= 0, days = L.lastDays(7);
    g.innerHTML = '<div class="card"><h3>How are you today?</h3><p class="sub">Optional. Only you see this.</p><div class="chips" style="margin-top:12px">' +
      FEEL.concat([['good', 'All good'], ['skip', 'Rather not say']]).map(f => '<button class="ch' + (on(f[0]) ? ' on' : '') + '" data-f="' + f[0] + '" aria-pressed="' + !!on(f[0]) + '">' + f[1] + '</button>').join('') +
      '</div><p class="fine" style="margin-top:12px">If cramps are severe or keep coming back, talk to a doctor.</p></div>' +
      '<div class="q">Your last 7 days</div><div class="card"><div class="wk">' + days.map(k => { const x = S.pmos.days[k], n = x ? (x.f.length || x.good ? 1 : 0) : 0; return '<div><span>' + L.dayName(k).slice(0, 2) + '</span><span class="dr' + (n ? ' f' : '') + '" aria-label="' + (n ? 'answered' : 'no answer') + '"></span></div>'; }).join('') + '</div></div>' +
      '<div class="q">Hormone-friendly meals</div><div class="card">' + L.fgrid([L.featBtn(a, 'Hormone-friendly meals', 'leaf')]) + '</div>';
    L.$$('[data-f]', g).forEach(b => b.onclick = () => { feel(b.dataset.f); today(g); });
    L.bindLive(g);
  }
  function cycle(g) {
    const st = S.pmos.starts, last = st[st.length - 1], n = last ? dbt(last, L.day()) + 1 : 0;
    const lens = []; for (let i = 1; i < st.length; i++) lens.push(dbt(st[i - 1], st[i]));
    const recent = lens.slice(-6).reverse(), avg = lens.length ? Math.round(lens.reduce((x, y) => x + y, 0) / lens.length) : 0;
    g.innerHTML = '<div class="card pcyc"><span class="gb xl" style="--h:' + a.h + '">' + L.ic('blossom') + '</span>' +
      (last ? '<div class="big">Day ' + n + '</div><p class="sub">since your period started on ' + dl(last) + '</p>' : '<h3>Start your cycle log</h3><p class="sub">Add the first day of your last period. The app counts the days for you.</p>') + '</div>' +
      '<div class="q">Period started</div><div class="chips">' + [0, 1, 2, 3, 4, 5].map(i => { const k = L.day(Date.now() - i * 864e5); return '<button class="ch" data-s="' + k + '">' + (i === 0 ? 'Today' : i === 1 ? 'Yesterday' : dl(k)) + '</button>'; }).join('') + '</div>' +
      '<input class="fld" type="date" id="pDate" max="' + L.day().replace(/-(\d)(?=-|$)/g, '-0$1') + '" aria-label="Another day">' +
      (recent.length ? '<div class="q">Your cycles</div><div class="card">' + recent.map((x, i) => hrow(dl(st[st.length - 1 - i - 1]), x, 45, x + ' days')).join('') + '<p class="fine" style="margin-top:8px">' + avg + ' days on average.</p></div>' : '') +
      '<p class="fine">Cycles differ from person to person and from month to month. This is a log, not a forecast or a medical tool.</p>' +
      (st.length || Object.keys(S.pmos.days).length ? '<div class="row" style="justify-content:center"><button class="ch" id="pDel">Delete my cycle data</button></div>' : '');
    L.$$('[data-s]', g).forEach(b => b.onclick = () => { addStart(b.dataset.s); cycle(g); });
    const dt = $('#pDate', g); dt.onchange = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(dt.value)) { const p = dt.value.split('-'); addStart(p[0] + '-' + p[1] + '-' + p[2]); cycle(g); } };
    const del = $('#pDel', g); if (del) del.onclick = () => {
      const sh = L.sheet('<h2>Delete your cycle data?</h2><p class="sub">Every check-in and period date on this phone goes away. This cannot be undone.</p><div class="row" style="margin-top:16px"><button class="pill" id="dNo">Keep it</button><button class="pill go" id="dYes">Delete</button></div>');
      $('#dNo', sh).onclick = L.closeSheet; $('#dYes', sh).onclick = () => { S.pmos = { days: {}, starts: [] }; L.save(); L.closeSheet(); L.toast('Deleted.'); render(); };
    };
  }
  render();
} };

/* =========================================================== SPIKE CAMERA */
const VER = { JA: ['Yes', 'A good fit for steady energy.'], SELTEN: ['Rarely', 'Only now and then, in a small portion.'], NEIN: ['No', 'Better left out for steady energy.'] };
const TRY = ['Eggs', 'Rice', 'Banana', 'Almonds', 'Oats', 'Apple', 'Chocolate', 'Avocado'];
L.mods.camera = { open(body) {
  const a = L.app('camera');
  body.innerHTML = '<div class="hero" style="padding:6px 16px"><span class="gb xl float" style="--h:' + a.h + '">' + L.ic('camera') + '</span><h2>Is it a spike?</h2><p class="sub">Type a food. You get a quick yes, rarely or no for steady energy.</p></div>' +
    '<div style="position:relative"><input class="fld" id="fq" type="search" placeholder="Try rice, eggs, banana" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Food name"></div>' +
    '<div class="chips" id="fTry">' + TRY.map(t => '<button class="ch">' + t + '</button>').join('') + '</div>' +
    '<div class="card res" id="fRes"></div>' +
    '<div class="q">Or use the camera</div><div class="card">' + L.fgrid(a.liveFeat.map(f => L.featBtn(a, f, f === 'Live Scan' ? 'scan' : f === 'Photo' ? 'photo' : f === 'Gallery' ? 'gallery' : 'barcode'))) + '<p class="fine" style="margin-top:10px">Scan, photo, gallery and barcode use your camera and run in the Spike Camera.</p></div>' +
    '<p class="fine">A simple guide from the LOWiSPIKE food list. It is general education, not medical advice.</p>';
  const q = $('#fq', body), res = $('#fRes', body);
  function show(term) {
    term = term.trim().toLowerCase(); let hits = [];
    if (!term) hits = TRY.map(t => L.FOODS.findIndex(f => f[0] === t)).filter(i => i >= 0);
    else {
      const sc = [];
      L.FOODS.forEach((f, i) => { const n = f[0].toLowerCase(), g = f[4].toLowerCase(); const k = n.indexOf(term) === 0 ? 0 : n.indexOf(' ' + term) >= 0 ? 1 : g === term ? 2 : n.indexOf(term) >= 0 ? 3 : -1; if (k >= 0) sc.push([k, i]); });
      sc.sort((a, b) => a[0] - b[0] || a[1] - b[1]); hits = sc.map(x => x[1]);
    }
    if (!hits.length) { res.innerHTML = '<div class="hero" style="padding:8px"><p class="sub">No food called “' + E(term) + '” in the list yet. Try the camera below, or a simpler word.</p></div>'; return; }
    res.innerHTML = hits.slice(0, 24).map(i => { const f = L.FOODS[i]; return '<button class="li" data-i="' + i + '"><div><b>' + E(f[0]) + '</b><small>' + E(f[4]) + '</small></div><span class="vd ' + f[3] + '">' + VER[f[3]][0] + '</span></button>'; }).join('');
    L.$$('[data-i]', res).forEach(b => b.onclick = () => detail(+b.dataset.i));
  }
  function detail(i) {
    const f = L.FOODS[i], v = VER[f[3]];
    const sh = L.sheet('<div style="display:grid;justify-items:center;gap:8px;text-align:center;padding:6px 0 4px"><span class="vd ' + f[3] + '" style="font-size:18px;padding:8px 22px">' + v[0] + '</span><h2>' + E(f[0]) + '</h2><p>' + v[1] + '</p><p class="sub">' + E(f[5]) + '.</p><button class="pill" id="fOk" style="flex:none;min-width:160px;margin-top:8px">Got it</button></div>');
    $('#fOk', sh).onclick = L.closeSheet;
    const eid = 'food:' + L.day() + ':' + i; if (!S.led[eid] && L.cap('food', 3, 1)) L.award(1, 'Food check', eid);
  }
  q.oninput = () => show(q.value);
  L.$$('#fTry .ch', body).forEach(b => b.onclick = () => { q.value = b.textContent; show(q.value); });
  show('');
  L.bindLive(body);
} };
})();
