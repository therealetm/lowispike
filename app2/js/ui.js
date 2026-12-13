/* LOWiSPIKE world · screens. The router, the All-apps hub, the app frame, sheets, toast, the level-up moment.
   Every screen sits on the home world, blurred and darkened, so the jelly's corner always shows through. */
(function () {
'use strict';
const L = window.L, S = L.S, $ = L.$;
const hub = $('#hub'), app = $('#app'), live = $('#live'), run = $('#run'), scrim = $('#scrim'), sheet = $('#sheet'), W = $('#world');
let cur = '__init';

/* ---------- chips and bubbles that show your numbers ---------- */
L.refresh = function () {
  const lv = L.level();
  $('#lvl').innerHTML = '<span>' + lv.n + '</span><i><s style="width:' + Math.round(lv.p * 100) + '%"></s></i>';
  $('#lvl').setAttribute('aria-label', 'Level ' + lv.n + ', ' + lv.name + '. Open your Companion.');
  $('#lightChip').innerHTML = L.ic('light') + '<span>' + S.light + '</span>';
  $('#lightChip').setAttribute('aria-label', S.light + ' light. Open the shop.');
  if (L.world) L.world.refresh();
  if (L.afterRefresh) L.afterRefresh();
};

/* ---------- tiny toast ---------- */
let tt = 0;
L.toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); };

/* ---------- sheets (food detail, change the last meal, ...) ---------- */
L.sheet = html => {
  sheet.innerHTML = '<div class="grab"></div>' + html;
  scrim.classList.add('on'); sheet.classList.add('on'); sheet.inert = false;
  const f = sheet.querySelector('button'); if (f) f.focus({ preventScroll: true });
  return sheet;
};
L.closeSheet = () => { scrim.classList.remove('on'); sheet.classList.remove('on'); sheet.inert = true; };
scrim.onclick = L.closeSheet;
let gy = null;
sheet.addEventListener('pointerdown', e => { if (sheet.scrollTop <= 0) gy = e.clientY; });
sheet.addEventListener('pointerup', e => { if (gy !== null && e.clientY - gy > 70) L.closeSheet(); gy = null; });

/* ---------- the router: the hash is the address, the browser's back button is our back ---------- */
function setLayers(o) {
  const away = !!(o.hub || o.app || o.live);
  hub.classList.toggle('on', !!o.hub); hub.inert = !o.hub;
  app.classList.toggle('on', !!o.app); app.inert = !o.app;
  live.classList.toggle('on', !!o.live); live.inert = !o.live;
  run.classList.toggle('on', !!o.run); run.inert = !o.run;
  W.classList.toggle('dim', away); W.classList.toggle('go', !!o.run);
  document.body.classList.toggle('cover', away || !!o.run);
  if (away || o.run) document.body.classList.remove('wall');
  L.world.setOn(!away);                 /* the ride is the same live world as Home: it keeps running under the ride's controls */
}
/* our own stack is the truth (it also works in a sandboxed preview and survives frames that push their own browser history).
   The phone's back button is caught with one spare history entry: while anything is open it steps back inside the app. */
let stack = [];
const mirror = id => { try { history.replaceState(history.state, '', id ? '#' + id : location.pathname + location.search); } catch (e) { /* sandboxed frame */ } };
const trap = () => { try { history.pushState({ lowi: 1 }, ''); } catch (e) { /* sandboxed frame */ } };
L.go = id => {
  if (cur === id) return;
  stack.push(cur === '__init' ? '' : cur); mirror(id); route(id);
};
L.back = () => {
  L.closeSheet();
  if (!stack.length) { mirror(''); route(''); return; }
  const prev = stack.pop(); mirror(prev); route(prev);
};
addEventListener('popstate', () => {
  if (sheet.classList.contains('on')) { L.closeSheet(); trap(); return; }
  if (cur !== '' && cur !== '__init') { L.back(); trap(); }
  else { try { history.back(); } catch (e) { /* ignore */ } }
});
function route(id) {
  if (id === cur) return;
  const prev = cur; cur = id; L.closeSheet(); L.closeNight && L.closeNight(true);
  if (prev === 'play' && L.runner) L.runner.stop();
  if (!id) { L.closeLive(); setLayers({}); L.refresh(); if (L.react) { const f = L.react; L.react = null; setTimeout(f, 900); } return; }
  if (id === 'hub') { L.closeLive(); renderHub(); setLayers({ hub: 1 }); return; }
  const liveOnly = id.indexOf('live-') === 0, a = L.app(liveOnly ? id.slice(5) : id);
  if (!a) { cur = ''; L.closeLive(); setLayers({}); return; }
  if (id === 'play') { L.closeLive(); setLayers({ run: 1 }); L.runner.start(); return; }
  if ((liveOnly || a.kind === 'live') && L.canFrame) { L.openLive(a); setLayers({ live: 1 }); return; }
  L.closeLive(); openApp(a); setLayers({ app: 1 });
}
addEventListener('hashchange', () => route(location.hash.slice(1)));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheet.classList.contains('on')) L.closeSheet(); else if (cur) L.back(); } });

/* ---------- the app frame: back bubble, silver title pill, scrolling glass body ---------- */
function openApp(a) {
  $('#appBack').onclick = L.back;
  $('#appTtl').innerHTML = '<span>' + L.esc(a.name) + '</span><small>' + L.esc(a.place || a.tag) + '</small>';
  const body = $('#appBody'); body.scrollTop = 0; body.innerHTML = '';
  const m = L.mods[a.id];
  (m ? m.open : L.landing)(body, a);
  const b = body.querySelector('button'); if (b && !L.RM) { /* focus stays on back for a quiet start */ }
}

/* ---------- the All-apps hub ---------- */
function bubbleNum(id) {
  if (id === 'gap' && S.lastMeal) return L.hm(Date.now() - S.lastMeal);
  if (id === 'water') return Math.floor(L.todayWater ? L.todayWater() : 0) + '/' + S.water.goal;
  return '';
}
function renderHub() {
  $('#hubGrid').innerHTML = L.APPS.filter(a => a.id !== 'play').map((a, i) =>
    '<button class="hc" style="--i:' + i + ';--h:' + a.h + '" data-id="' + a.id + '" aria-label="' + L.esc(a.name + ': ' + a.tag) + '"><span class="gb2">' + L.ic(a.ic) + (bubbleNum(a.id) ? '<span class="n">' + bubbleNum(a.id) + '</span>' : '') + '</span><b>' + L.esc(a.short || a.name) + '</b></button>').join('');
  L.$$('#hubGrid .hc').forEach(b => b.onclick = () => L.go(b.dataset.id));
}
$('#hubBack').onclick = L.back;
$('#allApps').onclick = () => L.go('hub');
$('#lvl').onclick = () => L.go('companion');
$('#lightChip').onclick = () => L.go('shop');
/* swipe up on the world opens the hub */
let sy = null;
W.addEventListener('pointerdown', e => { sy = [e.clientX, e.clientY]; });
W.addEventListener('pointerup', e => { if (sy && sy[1] - e.clientY > 90 && Math.abs(e.clientX - sy[0]) < 70) L.go('hub'); sy = null; });

/* ---------- level up: a quiet moment, not a fireworks show ---------- */
L.levelUp = n => {
  const lv = L.LV[n - 1], e = $('#lvup');
  e.innerHTML = '<div class="card" role="dialog" aria-label="Level up">' + L.jelly(150, 'float') + '<small class="sub">Level ' + n + '</small><h2>' + L.esc(lv[1]) + '</h2><p class="sub">Your jelly glows a little brighter.</p><button class="pill go" id="lvOk" style="margin-top:10px;flex:none;width:100%">Nice</button></div>';
  e.classList.add('on'); e.inert = false;
  const ok = $('#lvOk'); ok.focus({ preventScroll: true });
  ok.onclick = () => { e.classList.remove('on'); e.inert = true; if (L.world && cur === '') { const p = L.world.J(); L.world.burst(p[0], p[1], 40); } };
};

/* ---------- silver tabs: a small helper every app uses ---------- */
L.tabs = (names, active) => '<div class="tabs" role="tablist">' + names.map((n, i) => '<button class="tab' + (i === active ? ' on' : '') + '" role="tab" aria-selected="' + (i === active) + '" data-t="' + i + '">' + L.esc(n) + '</button>').join('') + '</div>';
L.bindTabs = (root, fn) => L.$$('.tab', root).forEach(b => b.onclick = () => fn(+b.dataset.t));

L.boot = () => {
  sheet.inert = true; $('#lvup').inert = true;
  hub.inert = app.inert = live.inert = run.inert = true;
  L.world.layout(); L.world.paintWear(); L.world.paintPlace(); L.refresh(); L.world.setOn(true);
  const h = location.hash.slice(1);
  if (h) route(h); else { cur = ''; setLayers({}); }
  trap();
};
L.cur = () => cur;
})();
