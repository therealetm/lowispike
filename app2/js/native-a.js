/* LOWiSPIKE world · rebuilt apps, part A: Gap, Water, Companion, Shop.
   Words come from the old app (gap-view.js, water-door.js, world-sci-core.js), so nothing the user knows gets renamed.
   Health stays qualitative: general patterns, no measurements, no promises. */
(function () {
'use strict';
const L = window.L, S = L.S, $ = L.$, E = L.esc;
L.IC.sips = '<path d="M8 9.5c1.6 2 2.7 3.5 2.7 5a2.7 2.7 0 0 1-5.4 0c0-1.5 1.1-3 2.7-5z"/><path d="M16 4c1.6 2 2.7 3.5 2.7 5a2.7 2.7 0 0 1-5.4 0c0-1.5 1.1-3 2.7-5z"/><path d="M16 15.5c1 1.3 1.7 2.2 1.7 3.1a1.7 1.7 0 0 1-3.4 0c0-.9.7-1.8 1.7-3.1z"/>';
L.IC.bottle = '<path d="M10 2.8h4M10.5 2.8v3.1L8.2 9a2 2 0 0 0-.4 1.2V19a2.2 2.2 0 0 0 2.2 2.2h4a2.2 2.2 0 0 0 2.2-2.2v-8.8a2 2 0 0 0-.4-1.2l-2.3-3.1V2.8"/><path d="M7.8 13h8.4"/>';
const half = n => { const w = Math.floor(n); return n % 1 ? (w ? w + '½' : '½') : String(w); };
L.half = half;
/* one history row: label, bar, value */
const hrow = (label, v, max, text) => '<div class="hbar"><span>' + E(label) + '</span><span class="bar"><i style="width:' + Math.round(Math.min(1, v / max) * 100) + '%"></i></span><em>' + E(text) + '</em></div>';

/* =================================================================== GAP */
const MARKS = [[0, 'Blood sugar rises', 'Right after your last meal'], [3, 'Blood sugar often settles', 'For most people, around 3 h in'], [8, 'Liver often takes over', 'For many people, around 8 h in'],
  [12, 'Fat burning often picks up', 'For many people, around 12 h in'], [14, 'Ketones may start rising', 'For some people, around 14 h in'], [16, 'Cell cleanup, maybe', 'Maybe from about 16 h, nobody knows exactly']];
const PH = [
  { n: 'Sugar rises', m: 0, tick: '0', c: '#8fe7ff', p: 'From the first bites', t: 'Soon after you start eating, sugar from the meal reaches your blood. <b>Fiber, protein and fat</b> slow it down.',
    l: ['Veggies, protein and fat first, starch and sweets last.', 'No naked carbs: always with protein, fat or fiber.', 'Swap sugar, bread, rice, pasta and potatoes for veggies and protein.', 'Optional: vinegar in a dressing may help a little for some people.'] },
  { n: 'Peak', m: 30, tick: '30 min', c: '#ffe08a', p: 'About 30–60 min after eating', t: 'For many people, blood sugar peaks <b>around 30 to 60 minutes</b> after eating. Fast carbs peak higher.',
    l: ['A 10-minute walk after eating helps.', 'No time? Even 2–5 minutes of moving helps.'] },
  { n: 'Insulin brings it down', m: 60, tick: '1 h', c: '#a8ffd8', p: 'About 1–2 h after eating', t: '<b>Insulin</b> helps your muscles, liver and fat cells take up the sugar, so the level falls again.',
    l: ['Stay a little active: stairs, tidying up, a few squats.', 'Regular strength training helps your muscles take up sugar.'] },
  { n: 'Back to baseline', m: 120, tick: '2 h', c: '#9fd8ff', p: 'About 2–3 h after eating', t: 'In people without diabetes, blood sugar is usually <b>close to where it started</b> about 2 to 3 hours after eating.',
    l: ['Thirsty? Water, no liquid sugar: no juice, smoothies or soda.', 'Sweets only as dessert right after a meal, never on their own.', 'Fruit? Whole fruit, not juice.', 'A snack starts a new rise.'] },
  { n: 'Insulin low', m: 240, tick: '4 h', c: '#c4d6ff', p: 'From about 4 h after eating', t: 'A few hours after eating, <b>insulin is low</b> again and your body draws more on stored energy.',
    l: ['If it suits you: eat more earlier in the day, and a light dinner without starch.', 'Make your first meal of the day savory, with protein.', 'Good sleep and less stress help: short sleep and stress can raise blood sugar.'] }];
const HEDGE = 'A general guide from typical patterns, not a measurement. Every body has its own clock. On diabetes medication? Ask your doctor before long breaks.';
const CARE = 'On insulin or diabetes medication? Talk to your care team before changing meals or exercise: these tips can lower your blood sugar.';
const AGO = [0, 1, 2, 3, 4, 6, 8, 12];
let tickFn = null; setInterval(() => { if (tickFn) tickFn(); }, 30000);

function ate(ago) {
  const now = Date.now();
  if (ago == null && S.lastMeal) { const h = (now - S.lastMeal) / 36e5; if (h >= 1 && h <= 72) { S.gaps.push({ e: now, h: Math.round(h * 10) / 10 }); S.gaps = S.gaps.slice(-30); } }
  S.lastMeal = now - (ago || 0) * 36e5; L.save(); L.refresh();
  if (ago == null) L.react = () => { const p = L.world.P(225, 780); L.world.say('Thanks for telling me. I noticed.'); L.world.burst(p[0], p[1], 18); };
}
function agoSheet(done) {
  const sh = L.sheet('<h2>When did you last eat?</h2><p class="sub">Your gap counts from that moment.</p><div class="chips" style="margin-top:14px">' +
    AGO.map(h => '<button class="ch" data-ago="' + h + '">' + (h ? h + ' h ago' : 'Just now') + '</button>').join('') + '</div>');
  L.$$('[data-ago]', sh).forEach(b => b.onclick = () => { ate(+b.dataset.ago || 0); L.closeSheet(); done(); });
}

L.mods.gap = { open(body) {
  let tab = 0, sel = -1;
  const el = () => S.lastMeal ? Date.now() - S.lastMeal : 0;
  function render() {
    body.innerHTML = L.tabs(['Clock', 'After a meal', 'History'], tab) + '<div id="gapB" style="display:grid;gap:14px"></div>';
    L.bindTabs(body, i => { tab = i; render(); });
    [clock, phases, history][tab]($('#gapB', body));
  }
  function clock(g) {
    if (!S.lastMeal) {
      g.innerHTML = '<div class="card"><h3>When did you last eat?</h3><p class="sub">Your gap counts from that moment. Longer gaps give your blood sugar a rest.</p><div class="chips" style="margin-top:14px">' +
        AGO.map(h => '<button class="ch" data-ago="' + h + '">' + (h ? h + ' h ago' : 'Just now') + '</button>').join('') + '</div></div><p class="fine">' + HEDGE + '</p>';
      L.$$('[data-ago]', g).forEach(b => b.onclick = () => { ate(+b.dataset.ago || 0); render(); });
      tickFn = null; return;
    }
    const ms = el(), h = ms / 36e5, goal = S.goal, p = Math.min(1, h / goal), reached = h >= goal, claimed = !!S.led['gapgift:' + L.day()], C = 2 * Math.PI * 100;
    const nx = MARKS.find(m => m[0] > h);
    g.innerHTML = '<div class="card" style="text-align:center"><div class="ring"><svg viewBox="0 0 220 220"><circle cx="110" cy="110" r="100" stroke="rgba(255,255,255,.12)" stroke-width="12" fill="none"/>' +
      '<circle id="gRing" cx="110" cy="110" r="100" stroke="url(#gg)" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - p) + '"/>' +
      '<defs><linearGradient id="gg"><stop offset="0" stop-color="#7ef6ff"/><stop offset="1" stop-color="#e7c66f"/></linearGradient></defs></svg>' +
      '<div><div class="big" id="gBig">' + L.hm(ms) + '</div><small>hours : minutes</small></div></div>' +
      '<p class="sub" style="margin-top:6px">since your last meal. ' + (h >= 16 ? 'Past 16 hours nothing extra counts. Eat when you need to.' : nx ? 'Next, at about ' + nx[0] + ' h: ' + E(nx[1].charAt(0).toLowerCase() + nx[1].slice(1)) : '') + '</p></div>' +
      '<div class="q">Your goal today</div><div class="row">' + [12, 14, 16].map(x => '<button class="ch' + (x === goal ? ' on' : '') + '" data-goal="' + x + '">' + x + ' h</button>').join('') + '</div>' +
      '<div class="card row" style="flex-wrap:nowrap;gap:12px">' + L.ic('gift') + '<span>' + (claimed ? 'Today’s gift is opened. A new one waits tomorrow.' : reached ? 'Goal reached. Your gift is ready.' : 'At ' + goal + ' h a gift waits for you: 10 light.') + '</span></div>' +
      '<div class="row">' + (reached && !claimed ? '<button class="pill go" id="gClaim">' + L.ic('gift') + 'Open your gift</button>' : '') + '<button class="pill" id="gAte">' + L.ic('check') + 'I just ate</button></div>' +
      '<div class="row" style="justify-content:center"><button class="ch" id="gChg">Change last meal</button></div>' +
      '<div class="q">What may be happening</div><div class="card">' + MARKS.map(m => '<div class="mk' + (h >= m[0] ? ' on' : '') + '"><i></i><div><b>' + E(m[1]) + '</b><small>' + E(m[2]) + '</small></div></div>').join('') + '<p class="fine" style="margin-top:10px">' + HEDGE + '</p></div>';
    L.$$('[data-goal]', g).forEach(b => b.onclick = () => { S.goal = +b.dataset.goal; L.save(); L.refresh(); render(); });
    $('#gAte', g).onclick = () => { ate(); render(); L.toast('Gap restarted. Enjoy your meal.'); };
    $('#gChg', g).onclick = () => agoSheet(render);
    const cl = $('#gClaim', g); if (cl) cl.onclick = () => { L.award(10, 'Gap gift', 'gapgift:' + L.day()); render(); };
    tickFn = () => { if (L.cur() !== 'gap' || tab !== 0 || !S.lastMeal) return; const b = $('#gBig'), r = $('#gRing'); if (b) b.textContent = L.hm(el()); if (r) r.setAttribute('stroke-dashoffset', C * (1 - Math.min(1, el() / 36e5 / S.goal))); };
  }
  function phases(g) {
    tickFn = null;
    const min = S.lastMeal ? el() / 6e4 : -1;
    let now = -1; if (min >= 0) PH.forEach((q, i) => { if (min >= q.m) now = i; });
    if (sel < 0) sel = Math.max(0, now);
    const q = PH[sel];
    g.innerHTML = '<p class="sub" style="text-align:center">' + (S.lastMeal ? 'Your last meal was ' + L.hm(el()) + ' ago. The glowing bubble is where you are.' : 'Tap a bubble. Log a meal in Clock to follow it live.') + '</p>' +
      '<div class="ph" role="tablist" aria-label="Phases after a meal">' + PH.map((x, i) => '<button role="tab" aria-selected="' + (i === sel) + '" class="' + (i === sel ? 'on' : '') + '" data-p="' + i + '" style="--c:' + x.c + '"><span class="gb"><i></i></span><span>' + x.tick + '</span></button>').join('') + '</div>' +
      '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3 style="font-size:20px">' + E(q.n) + '</h3>' + (sel === now ? '<span class="vd JA">Now</span>' : '') + '</div>' +
      '<p class="sub" style="color:#7ef6ff;margin:2px 0 8px">' + E(q.p) + ' · typical, not measured</p><p>' + q.t + '</p>' +
      '<div class="q" style="margin:14px 0 0">What lowers the spike</div><ul class="tip">' + q.l.map(x => '<li>' + E(x) + '</li>').join('') + '</ul></div>' +
      '<p class="fine">' + CARE + '</p>';
    L.$$('[data-p]', g).forEach(b => b.onclick = () => { sel = +b.dataset.p; phases(g); });
  }
  function history(g) {
    tickFn = null;
    const gp = S.gaps.slice(-14).reverse();
    if (!gp.length) { g.innerHTML = '<div class="card hero"><span class="gb xl" style="--h:#7ef6ff">' + L.ic('bars') + '</span><h3>No finished gaps yet</h3><p class="sub">After your next meal, tap I just ate in Clock. Your gap is saved here.</p></div>'; return; }
    const avg = gp.reduce((a, x) => a + Math.min(16, x.h), 0) / gp.length, best = Math.max.apply(null, gp.map(x => Math.min(16, x.h)));
    g.innerHTML = '<div class="card"><div class="row" style="justify-content:space-around;text-align:center"><div><div class="big" style="font-size:36px">' + avg.toFixed(1) + ' h</div><small class="sub">on average</small></div><div><div class="big" style="font-size:36px">' + best.toFixed(1) + ' h</div><small class="sub">longest</small></div></div></div>' +
      '<div class="q">Your last ' + gp.length + ' gaps</div><div class="card">' + gp.map(x => hrow(L.dayName(L.day(x.e)), Math.min(16, x.h), 16, x.h + ' h')).join('') + '<p class="fine" style="margin-top:8px">Bars stop at 16 hours. A longer gap never counts for more, and one gap is only one day.</p></div>';
  }
  render();
} };

/* ================================================================= WATER */
const wd = () => S.water.days[L.day()] || (S.water.days[L.day()] = []);
L.todayWater = () => { const a = S.water.days[L.day()]; return a ? a.reduce((x, y) => x + y, 0) : 0; };
function addWater(amt) {
  const a = wd(), before = Math.floor(L.todayWater()); a.push(amt); const after = Math.floor(L.todayWater());
  Object.keys(S.water.days).sort().slice(0, -40).forEach(k => { delete S.water.days[k]; });
  for (let k = before + 1; k <= Math.min(after, 6); k++) L.award(2, 'Water', 'water:' + L.day() + ':' + k);
  L.save(); L.refresh();
}
function undoWater() {
  const a = wd(); if (!a.length) return; const before = Math.floor(L.todayWater()); a.pop(); const after = Math.floor(L.todayWater());
  for (let k = after + 1; k <= Math.min(before, 6); k++) L.revoke('water:' + L.day() + ':' + k, 2);
  L.save(); L.refresh();
}
L.mods.water = { open(body) {
  function r() {
    const goal = S.water.goal, n = L.todayWater(), f = Math.min(1, n / goal), days = L.lastDays(7), vals = days.map(d => (S.water.days[d] || []).reduce((x, y) => x + y, 0));
    const hit = vals.filter(v => v >= goal).length, avg = vals.reduce((x, y) => x + y, 0) / 7;
    body.innerHTML = '<div class="liqb" style="--f:' + f + '"><i></i><div class="v"><div class="big">' + half(n) + '</div><small class="sub">of ' + goal + ' glasses</small></div></div>' +
      '<div class="note" role="status">' + (n >= goal ? 'Goal reached. Nicely done.' : half(goal - n) + ' to go') + '</div>' +
      '<div class="card"><div class="q" style="margin:0 0 12px">Log a drink</div><div class="logs">' +
      [['sips', '10 sips', 'about ½ glass', .5], ['drop', 'A glass', '250 ml', 1], ['bottle', 'A bottle', '500 ml', 2]].map(x => '<button data-a="' + x[3] + '" aria-label="' + x[1] + ', ' + x[2] + '"><span class="gb">' + L.ic(x[0]) + '</span>' + x[1] + '<small>' + x[2] + '</small></button>').join('') + '</div></div>' +
      '<div class="row"><button class="pill" id="wU"' + (wd().length ? '' : ' disabled') + '>' + L.ic('undo') + 'Undo last</button></div>' +
      '<div class="q">Your daily goal</div><div class="row">' + [4, 6, 8].map(x => '<button class="ch' + (x === goal ? ' on' : '') + '" data-g="' + x + '">' + x + ' glasses</button>').join('') + '</div>' +
      '<div class="q">Last 7 days</div><div class="card">' + days.map((d, i) => hrow(L.dayName(d), vals[i], Math.max(goal, 1), half(vals[i]))).join('') +
      '<p class="fine" style="margin-top:8px">' + (hit ? hit + (hit === 1 ? ' day' : ' days') + ' at your goal. ' : '') + half(Math.round(avg * 2) / 2) + ' glasses a day on average.</p></div>' +
      '<p class="fine">Rough is fine: a glass is about 250 ml, 10 sips about half a glass. Each of your first 6 glasses a day gives 2 light.</p>';
    L.$$('[data-a]', body).forEach(b => b.onclick = () => { addWater(+b.dataset.a); r(); });
    $('#wU', body).onclick = () => { undoWater(); r(); };
    L.$$('[data-g]', body).forEach(b => b.onclick = () => { S.water.goal = +b.dataset.g; L.save(); L.refresh(); r(); });
  }
  r();
} };

/* ============================================================= COMPANION */
L.mods.companion = { open(body) {
  const lv = L.level(), done = Object.keys(S.lessons).length, n = L.todayWater(), last = S.sleep.nights[S.sleep.nights.length - 1];
  const row = (id, icon, t, s) => '<button class="li" data-go="' + id + '"><span class="gb s">' + L.ic(icon) + '</span><div><b>' + t + '</b><small>' + s + '</small></div>' + L.ic('chev') + '</button>';
  body.innerHTML = '<div class="hero"><button class="jbtn" id="cJ" aria-label="Pet your jelly">' + L.jelly(190) + '</button><h2>' + E(lv.name) + '</h2>' +
    '<p class="sub">Level ' + lv.n + (lv.next ? ' · ' + (lv.hi - lv.xp) + ' light to ' + E(lv.next) : ' · the top. Nothing left to chase.') + '</p>' +
    '<div class="bar" style="width:min(240px,70%)"><i style="width:' + Math.round(lv.p * 100) + '%"></i></div><p class="sub" id="cSay" style="min-height:24px;color:#cfe3f0"></p></div>' +
    '<div class="card"><div class="q" style="margin:0 0 4px">Today</div>' +
    row('gap', 'clock', 'Gap', S.lastMeal ? L.hm(Date.now() - S.lastMeal) + ' since your last meal' : 'Tell me when you last ate') +
    row('water', 'drop', 'Water', half(n) + ' of ' + S.water.goal + ' glasses') +
    row('sleep', 'moon', 'Sleep', last ? last.h + ' h last night' : 'Try night mode tonight') + '</div>' +
    '<div class="q">Metabolic lessons <span class="sub">· ' + done + ' of ' + L.LESSONS.length + ' learned</span></div>' +
    '<div class="hs">' + L.LESSONS.map(x => '<div class="ls card"><small>' + E(x.place) + '</small><b>' + E(x.name) + '</b>' +
      x.tags.map(t => '<div class="mk on"><i></i><div><b style="font-size:15px">' + E(t.n) + '</b><small>' + E(t.s) + '</small></div></div>').join('') +
      '<button class="pill' + (S.lessons[x.k] ? '' : ' go') + '" data-l="' + x.k + '"' + (S.lessons[x.k] ? ' disabled' : '') + '>' + (S.lessons[x.k] ? L.ic('check') + 'Learned' : 'Got it · +2 light') + '</button></div>').join('') + '</div>' +
    '<div class="row"><button class="pill" data-go="shop">' + L.ic('bag') + 'Wardrobe</button><button class="pill" data-go="play">' + L.ic('play') + 'Play</button></div>' +
    '<p class="fine" style="text-align:center">Everyone has the same jelly. What it wears is yours.</p>';
  L.$$('[data-go]', body).forEach(b => b.onclick = () => L.go(b.dataset.go));
  L.$$('[data-l]', body).forEach(b => b.onclick = () => { S.lessons[b.dataset.l] = 1; L.save(); L.award(2, 'Lesson', 'lesson:' + b.dataset.l); const y = $('.hs', body).scrollLeft; L.mods.companion.open(body); $('.hs', body).scrollLeft = y; });
  const say = ['Hi. I like it here by the water.', 'That tickles.', 'I glow a little brighter when you drink water.', 'Every cell of you is a tiny world.', 'Stay a while.'];
  let k = 0; $('#cJ', body).onclick = e => { const j = e.currentTarget.firstChild; j.classList.remove('sq'); void j.offsetWidth; j.classList.add('sq'); $('#cSay', body).textContent = say[k++ % say.length]; };
} };

/* ================================================================== SHOP */
L.mods.shop = { open(body) {
  let tab = 0, msg = '';
  function r() {
    const list = tab ? L.PLACES : L.LOOKS, owned = tab ? S.ownedP : S.owned, cur = tab ? S.place : S.wear;
    const pv = x => { if (tab) { const k = 78 / 520; return 'background-size:' + L.IW * k + 'px ' + L.IH * k + 'px;background-position:' + (39 - 400 * k) + 'px ' + (39 - 700 * k) + 'px;filter:' + x[3]; } const R = 39, ss = R / 110; return 'background-size:' + L.IW * ss + 'px ' + L.IH * ss + 'px;background-position:' + (R - 225 * ss) + 'px ' + (R - 800 * ss) + 'px;filter:' + x[3]; };
    body.innerHTML = '<div class="hero" style="padding:4px 16px 0">' + L.jelly(130) + '<p class="sub">' + (tab ? 'Where your jelly lives. Everyone starts at the Stream.' : 'Everyone has the same jelly. Its colour is yours to pick.') + '</p></div>' + L.tabs(['Looks', 'Places'], tab) +
      '<div class="shopg">' + list.map(x => { const own = owned.indexOf(x[0]) >= 0, on = cur === x[0]; return '<button class="item' + (on ? ' on' : '') + '" data-id="' + x[0] + '" aria-label="' + x[1] + ', ' + (on ? 'wearing' : own ? 'yours' : x[2] + ' light') + '"><span class="pic pv" style="' + pv(x) + '"></span><b>' + x[1] + '</b><em>' + (on ? 'On' : own ? 'Yours' : L.ic('light') + x[2]) + '</em></button>'; }).join('') + '</div>' +
      '<div class="note" role="status">' + E(msg) + '</div><p class="fine" style="text-align:center">You have ' + S.light + ' light. Play, drink water, finish a gap or learn something to earn more.</p>';
    L.bindTabs(body, i => { tab = i; msg = ''; r(); });
    L.$$('.item', body).forEach(b => b.onclick = () => {
      const it = list.find(x => x[0] === b.dataset.id), id = it[0];
      if (owned.indexOf(id) < 0) { if (S.light < it[2]) { msg = 'You need ' + (it[2] - S.light) + ' more light for ' + it[1] + '.'; return r(); } L.spend(it[2]); owned.push(id); msg = it[1] + ' is yours.'; } else msg = it[1] + ' it is.';
      if (tab) { S.place = id; L.world.paintPlace(); } else { S.wear = id; L.world.paintWear(); }
      L.save(); r();
    });
  }
  r();
} };
})();
