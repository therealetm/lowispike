/* fast-door.js (9 Dec 2026, Emmanuel: "The meal gap is so confusing ... Let's just make it intermittent fasting ... This is the
   intermittent fasting page. Obviously, still insulin related ... align the interface so it looks like the sleep interface ... with
   the buttons. ... we need to use universal buttons").
   The Intermittent fasting page: what the Home timer bubble (the old "Gap") opens, and the gap/ door. Built like Water and Sleep
   (lowi-design.css .ld-* only, data-ld-door="gap"): one hero card with the running timer, one-tap glass tiles, the goal, the last
   7 days, two stat tiles, the recent fasts.
   - Start: "When did you last eat?" Now / 30 min / 1 h / 2 h / 3 h ago / Other time. One tap starts the fast at that time.
   - Running: the timer (hours and minutes since the start), a bar to the goal and the clock time the goal is reached.
     "When did you eat again?" Now / 15 / 30 min / 1 h / 2 h ago / Other time ends it. "Change start time" moves the start.
   - Goal: 12:12, 14:10, 16:8 (lowi_fast_v1.target, the same goal the Home bubble and the stages read). No goal above 16 h is
     offered: longer fasts never earn more (AGENTS.md, CAP_H 16).
   - History: the fasts the app already keeps (lowi_fast_v1.hist {s, e, h, g, ok, xp}), nothing new is stored.
   No new store and no new XP: start = LowiFastStop.firstMeal, end = LowiFastStop.end (its record, its once-per-fast points, 16 h cap),
   start time = LowiFastEdit.save. The end is shown on this page (no celebration pop-up over it).
   EN / DE / ES. API window.LowiFastDoor = { open(opts), close(), isOpen(), paint(), _model(now), _strings, _lang } */
(function (root) {
  'use strict';
  var W = root, D = W.document;
  var KEY = 'lowi_fast_v1', GOALS = [12, 14, 16], CAP = 16;
  var ALL = {
    en: { title: 'Intermittent fasting', why: 'Time without food gives your insulin a rest.', hrs: 'h', min: 'min', fasting: 'fasting since {t}', off: 'Not fasting right now',
      offCap: 'Tap below when you finish eating.', goalLine: 'Goal {g} h · reached at {t}', goalLeft: 'Goal {g} h · at {t}', goalOk: 'Goal {g} h reached',
      startQ: 'Start: when did you last eat?', endQ: 'End: when did you eat again?', now: 'Now', start: 'start', end: 'stop', minAgo: 'min ago', hAgo: 'h ago', other: 'Other time', otherS: 'pick a time',
      startAt: 'Start fast at {t}', endAt: 'End fast at {t}', goal: 'Your goal', goalS: '{h} h fasting', edit: 'Change start time', editS: 'Now since {t}', less: '− 30 min', more: '+ 30 min', less1: '− 1 h', more1: '+ 1 h',
      body: 'What happens after a meal', bodyS: 'Typical phases, not measured', week: 'Last 7 days', avg: 'hours a fast on average', hit: 'fasts at your goal',
      recent: 'Recent fasts', none: 'No fasts yet.', noneS: 'Your finished fasts show up here.', reached: 'Goal reached', done: 'Fast done: {d}', doneShort: 'Ended. Under 4 hours earns no points.', pts: '+{x} XP',
      started: 'Fast started at {t}.', before: 'That is before your fast started.', saved: 'Start moved to {t}.', yesterday: 'yesterday',
      note: 'Typical, not measured. Points count up to 16 hours; longer fasts earn nothing extra. On diabetes medication? Ask your doctor before fasting.',
      pickDay: '{d}: {v}', nothing: 'no fast' },
    de: { title: 'Intervallfasten', why: 'Zeit ohne Essen gibt deinem Insulin eine Pause.', hrs: 'Std.', min: 'Min.', fasting: 'fastest seit {t}', off: 'Gerade kein Fasten',
      offCap: 'Tipp unten, wenn du fertig gegessen hast.', goalLine: 'Ziel {g} Std. · erreicht um {t}', goalLeft: 'Ziel {g} Std. · um {t}', goalOk: 'Ziel {g} Std. erreicht',
      startQ: 'Start: Wann hast du zuletzt gegessen?', endQ: 'Ende: Wann hast du wieder gegessen?', now: 'Jetzt', start: 'starten', end: 'beenden', minAgo: 'Min. her', hAgo: 'Std. her', other: 'Andere Zeit', otherS: 'Zeit wählen',
      startAt: 'Fasten ab {t} starten', endAt: 'Fasten um {t} beenden', goal: 'Dein Ziel', goalS: '{h} Std. fasten', edit: 'Startzeit ändern', editS: 'Gerade seit {t}', less: '− 30 Min.', more: '+ 30 Min.', less1: '− 1 Std.', more1: '+ 1 Std.',
      body: 'Was nach dem Essen passiert', bodyS: 'Typische Phasen, nicht gemessen', week: 'Letzte 7 Tage', avg: 'Std. pro Fasten im Schnitt', hit: 'Fasten mit Ziel erreicht',
      recent: 'Letzte Fastenzeiten', none: 'Noch kein Fasten.', noneS: 'Deine beendeten Fastenzeiten stehen dann hier.', reached: 'Ziel erreicht', done: 'Fasten geschafft: {d}', doneShort: 'Beendet. Unter 4 Stunden gibt es keine Punkte.', pts: '+{x} XP',
      started: 'Fasten läuft ab {t}.', before: 'Das ist vor dem Start deines Fastens.', saved: 'Start auf {t} verschoben.', yesterday: 'gestern',
      note: 'Typisch, nicht gemessen. Punkte zählen bis 16 Stunden; längeres Fasten bringt nichts extra. Nimmst du Diabetes-Medikamente? Frag vor dem Fasten deine Ärztin oder deinen Arzt.',
      pickDay: '{d}: {v}', nothing: 'kein Fasten' },
    es: { title: 'Ayuno intermitente', why: 'El tiempo sin comer le da un descanso a tu insulina.', hrs: 'h', min: 'min', fasting: 'en ayuno desde las {t}', off: 'Ahora no estás en ayuno',
      offCap: 'Toca abajo cuando termines de comer.', goalLine: 'Meta {g} h · lograda a las {t}', goalLeft: 'Meta {g} h · a las {t}', goalOk: 'Meta de {g} h lograda',
      startQ: 'Empezar: ¿cuándo comiste por última vez?', endQ: 'Terminar: ¿cuándo volviste a comer?', now: 'Ahora', start: 'empezar', end: 'terminar', minAgo: 'min antes', hAgo: 'h antes', other: 'Otra hora', otherS: 'elegir hora',
      startAt: 'Empezar ayuno a las {t}', endAt: 'Terminar ayuno a las {t}', goal: 'Tu meta', goalS: '{h} h de ayuno', edit: 'Cambiar hora de inicio', editS: 'Ahora desde las {t}', less: '− 30 min', more: '+ 30 min', less1: '− 1 h', more1: '+ 1 h',
      body: 'Qué pasa después de comer', bodyS: 'Fases típicas, no medidas', week: 'Últimos 7 días', avg: 'h por ayuno de media', hit: 'ayunos con la meta',
      recent: 'Ayunos recientes', none: 'Aún no hay ayunos.', noneS: 'Tus ayunos terminados aparecen aquí.', reached: 'Meta lograda', done: 'Ayuno hecho: {d}', doneShort: 'Terminado. Menos de 4 horas no da puntos.', pts: '+{x} XP',
      started: 'Ayuno en marcha desde las {t}.', before: 'Eso es antes de que empezara tu ayuno.', saved: 'Inicio cambiado a las {t}.', yesterday: 'ayer',
      note: 'Típico, no medido. Los puntos cuentan hasta 16 horas; ayunar más no da nada extra. ¿Tomas medicación para la diabetes? Consulta a tu médico antes de ayunar.',
      pickDay: '{d}: {v}', nothing: 'sin ayuno' }
  };
  function lang() {
    try { var l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || W.localStorage.getItem('lowispike.lang') || (D && D.documentElement.lang) || 'en').slice(0, 2).toLowerCase(); return ALL[l] ? l : 'en'; } catch (e) { return 'en'; }
  }
  var L = 'en', T = ALL.en, LOC = 'en-GB';
  var HIST = { en: 'History', de: 'Verlauf', es: 'Historial' };
  function relang() { L = lang(); T = ALL[L]; LOC = L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-GB'; api._strings = T; }
  function f(k, o) { var s = T[k] == null ? ALL.en[k] : T[k]; if (o) Object.keys(o).forEach(function (x) { s = s.split('{' + x + '}').join(o[x]); }); return s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(n, c) { var X = W.LowiDesign; return X && X.icon ? X.icon(n, c) : ''; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function hm(t) { var d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function at(t, now) {
    var a = new Date(t), b = new Date(now || Date.now()); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
    var n = Math.round((a - b) / 864e5);
    if (n === 0) return hm(t);
    if (n === -1) return hm(t) + ' ' + f('yesterday');
    try { return hm(t) + ' ' + new Date(t).toLocaleDateString(LOC, { weekday: 'short' }).replace('.', ''); } catch (e) { return hm(t); }
  }
  function dur(ms) { var m = Math.max(0, Math.floor(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' ' + f('hrs') + ' ' + p2(m % 60) + ' ' + f('min') : m + ' ' + f('min'); }
  function num(h) { var x = Math.round(h * 2) / 2, s = String(Math.floor(x)) + (x % 1 ? '½' : ''); return s === '0½' ? '½' : s; }

  /* ---------- the model (pure enough for node tests: pass the store and now) ---------- */
  function store() { try { var o = JSON.parse(W.localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function startOf(s, raw) {
    var F = W.LowiFastStop;
    try { if (!raw && F && typeof F.startOf === 'function') return +F.startOf() || 0; } catch (e) { }
    return s.off ? 0 : (+s.last || 0);
  }
  function model(now, s) {
    var raw = !!s; now = now || Date.now(); s = s || store();
    var hist = Array.isArray(s.hist) ? s.hist.filter(function (r) { return r && +r.s > 0 && +r.e > +r.s; }) : [];
    var g = +s.target > 0 ? +s.target : 16, start = startOf(s, raw), el = start ? Math.max(0, now - start) : 0;
    var days = [];
    for (var i = 6; i >= 0; i--) { var t = now - i * 864e5, k = dayKey(t), best = 0;
      hist.forEach(function (r) { if (dayKey(+r.e) === k) best = Math.max(best, (+r.e - +r.s) / 36e5); });
      days.push({ k: k, t: t, h: best }); }
    var wk = hist.filter(function (r) { return now - +r.e < 7 * 864e5; });
    var avg = wk.length ? wk.reduce(function (a, r) { return a + (+r.e - +r.s) / 36e5; }, 0) / wk.length : null;
    return { now: now, start: start, running: !!start, elapsed: el, goal: g, goalAt: start ? start + g * 36e5 : 0, pct: start ? Math.min(100, el / (g * 36e5) * 100) : 0,
      reached: !!start && el >= g * 36e5, days: days, avg: avg, hits: wk.filter(function (r) { return r.ok; }).length, count: wk.length,
      recent: hist.slice(-5).reverse() };
  }
  /* the one-tap times: [minutes ago, big text, small text]; only times after the start when a fast is running */
  function choices(m) {
    var list = m.running ? [[0, f('now'), f('end')], [15, '15', f('minAgo')], [30, '30', f('minAgo')], [60, '1', f('hAgo')], [120, '2', f('hAgo')]]
      : [[0, f('now'), f('start')], [30, '30', f('minAgo')], [60, '1', f('hAgo')], [120, '2', f('hAgo')], [180, '3', f('hAgo')]];
    return list.filter(function (c) { return !m.running || m.now - c[0] * 60000 > m.start + 60000; });
  }

  /* ---------- page ---------- */
  var el = null, col = null, wantOpen = false, loading = false, tick = 0, msg = '', editOn = false, pend = 0, histOn = false;   /* 13 Dec 2026 (Emmanuel: "recent fasts ... should be like a click thingy to open"): the history waits behind one row */
  var CSS = '#fstDoor .fd-hero{display:flex;align-items:center;gap:var(--ld-s5)}' +
    '#fstDoor .fd-ring{flex:none;position:relative;width:84px;height:84px;border-radius:50%;display:grid;place-items:center;' +
      'background:conic-gradient(var(--ld-accent) calc(var(--fd-p,0) * 1%),rgba(255,255,255,.10) 0)}' +
    '#fstDoor .fd-ring::before{content:"";position:absolute;inset:7px;border-radius:50%;background:rgba(8,20,40,.78);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}' +
    '#fstDoor .fd-ring svg{position:relative;width:36px;height:36px;color:var(--ld-accent)}' +
    '#fstDoor .fd-hero-tx{flex:1 1 auto;min-width:0}#fstDoor .fd-hero-tx .ld-sub{margin:var(--ld-s1) 0 0}' +
    '#fstDoor .fd-hero-tx .ld-progress{margin-top:var(--ld-s3)}#fstDoor .fd-hero-tx .ld-cap{display:block;margin-top:var(--ld-s2)}' +
    '#fstDoor .fd-hero.is-ok .ld-cap{color:var(--ld-accent);font-weight:var(--ld-w-semi)}' +
    '#fstDoor .fd-num small{font-size:20px;font-weight:var(--ld-w-semi);color:var(--ld-ink-2);margin:0 4px 0 2px;letter-spacing:0}' +
    '#fstDoor .fd-why{margin:var(--ld-s3) var(--ld-s1) 0;font-size:var(--ld-fs-sub);color:var(--ld-ink-2);text-align:center}' +
    '#fstDoor .fd-other{position:relative;overflow:hidden}' +
    '#fstDoor .fd-other input{position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;padding:0;margin:0;cursor:pointer;font-size:16px}' +
    '#fstDoor .fd-msg{margin:var(--ld-s3) 0 0}#fstDoor .fd-msg:empty{display:none}' +
    '#fstDoor .fd-go{margin-top:var(--ld-s3)}#fstDoor .fd-edit{margin-top:var(--ld-s2)}' +
    '#fstDoor .ld-list{margin-top:var(--ld-s3)}#fstDoor .ld-stats{margin-top:var(--ld-s2)}' +
    '#fstDoor .fd-ok{color:var(--ld-accent)}';

  function ensureDesign(cb) {
    if (W.LowiDesign && D.querySelector('link[href*="lowi-design.css"]')) return cb();
    var v = ''; try { var s = D.querySelector('script[src*="fast-door.js"]'); var mm = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src')); v = mm ? '?v=' + mm[1] : ''; } catch (e) { }
    if (!D.querySelector('link[href*="lowi-design.css"]')) { var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'lowi-design.css' + v; D.head.appendChild(l); }
    if (W.LowiDesign) return cb();
    if (loading) return; loading = true;
    var j = D.querySelector('script[src*="lowi-design.js"]');
    if (!j) { j = D.createElement('script'); j.src = 'lowi-design.js' + v; D.head.appendChild(j); }
    j.addEventListener('load', function () { loading = false; cb(); });
  }
  function mount() {
    if (el) return el;
    if (!D.getElementById('fstDoorCss')) { var s = D.createElement('style'); s.id = 'fstDoorCss'; s.textContent = CSS; D.head.appendChild(s); }
    var sh = W.LowiDesign.shell({ door: 'gap', title: T.title, back: false, id: 'fstDoor' });
    el = sh.root; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'main'); el.setAttribute('data-xtp', 'off');
    col = sh.col;
    var ht = el.querySelector('.ld-head-title'); if (ht) ht.classList.add('ld-head-title--wrap');
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    return el;
  }
  function tile(attrs, big, small, cls) {
    return '<button type="button" class="ld-choice' + (cls ? ' ' + cls : '') + '" ' + attrs + '><b>' + esc(big) + '</b><small>' + esc(small) + '</small></button>';
  }
  function dtLocal(t) { var d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + hm(t); }
  function heroHTML(m) {
    var h = Math.floor(m.elapsed / 36e5), mi = Math.floor(m.elapsed / 60000) % 60;
    var big = m.running ? h + '<small>' + esc(f('hrs')) + '</small>' + p2(mi) + '<small>' + esc(f('min')) + '</small>' : '–';
    var cap = m.running ? (m.reached ? '✓ ' + f('goalOk', { g: m.goal }) : f('goalLeft', { g: m.goal, t: at(m.goalAt, m.now) })) : f('offCap');
    return '<section class="ld-card ld-card--hero ld-card--rim fd-hero' + (m.reached ? ' is-ok' : '') + '">' +
      '<div class="fd-ring" style="--fd-p:' + Math.round(m.pct) + '" aria-hidden="true">' + ico('gap') + '</div>' +
      '<div class="fd-hero-tx" aria-live="polite"><div class="ld-num fd-num">' + big + '</div>' +
      '<p class="ld-sub">' + esc(m.running ? f('fasting', { t: at(m.start, m.now) }) : f('off')) + '</p>' +
      (m.running ? '<div class="ld-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(m.pct) + '"><i style="--ld-p:' + m.pct.toFixed(1) + '%"></i></div>' : '') +
      '<span class="ld-cap">' + esc(cap) + '</span></div></section>' +
      '<p class="fd-why">' + esc(f('why')) + '</p>';
  }
  function paint() {
    if (!el || !col) return;
    var m = model(), keep = el.querySelector('.ld-main'), top = keep ? keep.scrollTop : 0;
    var ch = choices(m), minT = m.running ? m.start + 60000 : m.now - 7 * 864e5;
    var q = m.running ? 'endQ' : 'startQ';
    /* 9 Dec 2026 (cycle-door.js): the Period | Intermittent fasting switch at the top; empty for men and in the single-door app */
    var sw = ''; try { sw = W.LowiCycleDoor && W.LowiCycleDoor.switchHTML ? W.LowiCycleDoor.switchHTML('fast') : ''; } catch (e) { }
    var html = sw + heroHTML(m) +
      '<p class="ld-label" id="fdQ">' + esc(f(q)) + '</p>' +
      '<div class="ld-tiles" role="group" aria-labelledby="fdQ">' + ch.map(function (c) {
        var t = m.now - c[0] * 60000;
        return tile('data-fd="' + (m.running ? 'end' : 'start') + '" data-ago="' + c[0] + '" aria-label="' + esc((m.running ? f('endAt', { t: at(t, m.now) }) : f('startAt', { t: at(t, m.now) }))) + '"', c[1], c[2]);
      }).join('') +
      '<label class="ld-choice fd-other"><b>' + ico('gap') + '</b><small>' + esc(f('other')) + '</small>' +
      '<input type="datetime-local" data-fd="when" aria-label="' + esc(f('other')) + '" min="' + dtLocal(minT) + '" max="' + dtLocal(m.now) + '" value="' + dtLocal(pend || m.now) + '"></label></div>' +
      (pend ? '<button type="button" class="ld-btn ld-btn--primary ld-btn--lg ld-btn--block fd-go" data-fd="' + (m.running ? 'endpend' : 'startpend') + '">' + esc(f(m.running ? 'endAt' : 'startAt', { t: at(pend, m.now) })) + '</button>' : '') +
      '<p class="ld-cap fd-msg" role="status">' + esc(msg) + '</p>' +
      (m.running ? '<div class="ld-list"><button type="button" class="ld-row" data-fd="edit" aria-expanded="' + editOn + '"><span class="ld-row-ico">' + ico('undo') + '</span><span class="ld-row-tx"><b>' + esc(f('edit')) + '</b><small>' + esc(f('editS', { t: at(m.start, m.now) })) + '</small></span>' + ico('chev', 'ld-chev') + '</button></div>' +
        (editOn ? '<div class="ld-fine fd-edit"><button type="button" class="ld-btn ld-btn--glass" data-fd="move" data-d="-60">' + esc(f('less1')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-fd="move" data-d="60">' + esc(f('more1')) + '</button>' +
          '<button type="button" class="ld-btn ld-btn--glass" data-fd="move" data-d="-30">' + esc(f('less')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-fd="move" data-d="30">' + esc(f('more')) + '</button></div>' : '') : '') +
      '<p class="ld-label" id="fdG">' + esc(f('goal')) + '</p>' +
      '<div class="ld-choices" role="group" aria-labelledby="fdG">' + GOALS.map(function (g) {
        var on = m.goal === g;
        return '<button type="button" class="ld-choice' + (on ? ' is-on' : '') + '" data-fd="goal" data-g="' + g + '" aria-pressed="' + on + '"><b>' + g + ':' + (24 - g) + '</b><small>' + esc(f('goalS', { h: g })) + '</small></button>';
      }).join('') + '</div>' +
      '<div class="ld-list"><button type="button" class="ld-row fd-histbtn" data-fd="hist" aria-expanded="' + histOn + '"><span class="ld-row-ico">' + ico('undo') + '</span><span class="ld-row-tx"><b>' + esc(HIST[L] || HIST.en) + '</b><small>' + esc(f('recent')) + ' · ' + esc(f('week')) + '</small></span>' + ico('chev', 'ld-chev') + '</button></div>' +
      (!histOn ? '' : '<p class="ld-label">' + esc(f('week')) + '</p>' +
      '<div class="ld-bars">' + m.days.map(function (x, i) {
        var d = new Date(x.t);
        return '<div class="ld-bar' + (i === 6 ? ' is-today' : '') + '" aria-label="' + esc(f('pickDay', { d: d.toLocaleDateString(LOC, { weekday: 'long' }), v: x.h ? num(x.h) + ' ' + f('hrs') : f('nothing') })) + '"><span>' + esc(x.h ? num(x.h) : '–') + '</span>' +
          '<i style="--ld-p:' + Math.round(Math.min(1, x.h / CAP) * 100) + '%' + (x.h >= m.goal ? '' : ';opacity:.55') + '"></i>' + esc(d.toLocaleDateString(LOC, { weekday: 'short' }).replace('.', '')) + '</div>';
      }).join('') + '</div>' +
      '<div class="ld-stats"><div class="ld-stat"><b>' + esc(m.avg == null ? '–' : num(m.avg)) + '</b><small>' + esc(f('avg')) + '</small></div>' +
      '<div class="ld-stat"><b>' + m.hits + '/' + m.count + '</b><small>' + esc(f('hit')) + '</small></div></div>' +
      '<p class="ld-label">' + esc(f('recent')) + '</p>' +
      (m.recent.length ? '<div class="ld-list" style="margin-top:0">' + m.recent.map(function (r) {
        return '<div class="ld-row" role="group"><span class="ld-row-ico' + (r.ok ? ' fd-ok' : '') + '">' + ico(r.ok ? 'check' : 'gap') + '</span><span class="ld-row-tx"><b>' + esc(at(+r.s, m.now) + ' – ' + at(+r.e, m.now)) + '</b>' +
          '<small>' + esc(dur(+r.e - +r.s) + (r.ok ? ' · ' + f('reached') : '') + (r.xp ? ' · ' + f('pts', { x: r.xp }) : '')) + '</small></span></div>';
      }).join('') + '</div>' : '<div class="ld-card ld-card--flat ld-empty"><b>' + esc(f('none')) + '</b>' + esc(f('noneS')) + '</div>')) +
      '<div class="ld-list"><button type="button" class="ld-row" data-fd="body"><span class="ld-row-ico">' + ico('water') + '</span><span class="ld-row-tx"><b>' + esc(f('body')) + '</b><small>' + esc(f('bodyS')) + '</small></span>' + ico('chev', 'ld-chev') + '</button></div>' +
      '<p class="ld-note">' + esc(f('note')) + '</p>';
    col.innerHTML = html;
    if (keep) keep.scrollTop = top;
  }
  function say(s) { msg = s || ''; }
  function refresh() { try { var F = W.LowiFast; if (F && F.refresh) F.refresh(); } catch (e) { } try { if (W.LowiSpirit && W.LowiSpirit.refresh) W.LowiSpirit.refresh(); } catch (e) { } }
  function startAt(t) {
    var F = W.LowiFastStop; if (!F || typeof F.firstMeal !== 'function') return false;
    var ok = F.firstMeal(Math.min(Date.now(), t));
    if (ok !== false) { var s = startOf(store()); say(f('started', { t: at(s || t) })); }
    pend = 0; return ok;
  }
  function endAt(t) {
    var F = W.LowiFastStop; if (!F || typeof F.end !== 'function') return false;
    var r = F.end(Math.min(Date.now(), t), { keep: true, quiet: true, reward: false });
    pend = 0;
    if (r && r.err) { say(f('before')); return false; }
    say(r && r.rec ? f('done', { d: dur(r.rec.e - r.rec.s) }) + (r.x ? ' · ' + f('pts', { x: r.x }) : '') : f('doneShort'));
    try { W.dispatchEvent(new CustomEvent('lowi:fast', { detail: { stop: true, via: 'fast-door' } })); } catch (e) { }
    return true;
  }
  function moveStart(min) {
    var E = W.LowiFastEdit, m = model(); if (!E || typeof E.save !== 'function' || !m.running) return;
    var t = Math.min(Date.now(), m.start + min * 60000), r = E.save(t);
    if (r && r.ok) say(f('saved', { t: at(r.to || t) }));
    else { var why = ''; try { why = r && r.err && E.w ? E.w(r.err, { t: at(t) }) : ''; } catch (e) { } say(why && why !== r.err ? why : f('before')); }
  }
  function onChange(e) {
    var i = e.target; if (!i || i.getAttribute('data-fd') !== 'when') return;
    var t = new Date(i.value).getTime(); if (!t) return;
    var m = model(); t = Math.min(Date.now(), t); if (m.running) t = Math.max(m.start + 60000, t);
    pend = t; say(''); paint();
  }
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-fd]') : null;
    if (!b || b.disabled) return;
    var k = b.getAttribute('data-fd');
    if (k === 'when') { try { if (b.showPicker) b.showPicker(); } catch (x) { } return; }
    var now = Date.now();
    if (k === 'start') startAt(now - (+b.getAttribute('data-ago') || 0) * 60000);
    else if (k === 'end') endAt(now - (+b.getAttribute('data-ago') || 0) * 60000);
    else if (k === 'startpend') startAt(pend || now);
    else if (k === 'endpend') endAt(pend || now);
    else if (k === 'edit') { editOn = !editOn; say(''); }
    else if (k === 'hist') { histOn = !histOn; say(''); }
    else if (k === 'move') moveStart(+b.getAttribute('data-d') || 0);
    else if (k === 'goal') { var s = store(); s.target = +b.getAttribute('data-g') || 16; try { W.localStorage.setItem(KEY, JSON.stringify(s)); } catch (x) { } say(''); refresh(); }
    else if (k === 'body') {
      /* the after-meal phases (gap-view.js) as a page over this one; its Back brings this page back */
      var G = W.LowiGapView; if (G && typeof G.open === 'function') { try { G.open({ phases: true, page: true }); } catch (x) { } }
      return; }
    try { if (W.navigator && W.navigator.vibrate) W.navigator.vibrate(8); } catch (x) { }
    paint();
  }
  function onData() { if (el) paint(); }
  if (W.addEventListener) ['lowi:fast', 'lowi:fast-start', 'storage'].forEach(function (n) { W.addEventListener(n, onData); });
  function open(opts) {
    relang(); wantOpen = true; msg = ''; pend = 0; editOn = !!(opts && opts.edit);
    if (el) { paint(); return true; }
    ensureDesign(function () {
      if (!wantOpen || el || !W.LowiDesign) return;
      mount(); paint();
      clearInterval(tick); tick = setInterval(function () { if (el && !D.hidden && !pend && !(D.activeElement && D.activeElement.getAttribute && D.activeElement.getAttribute('data-fd') === 'when')) paint(); }, 20000);
    });
    return true;
  }
  function close() { wantOpen = false; clearInterval(tick); tick = 0; if (el) { el.remove(); el = null; col = null; } return true; }
  var api = { open: open, close: close, isOpen: function () { return !!el || (wantOpen && loading); }, paint: paint, _model: model, _choices: choices, _strings: ALL.en, _all: ALL, _lang: function () { return L; },
    /* 11 Dec redesign: the Fasting widget starts and stops in place (same paths as the page) */
    start: function (t) { return startAt(t || Date.now()); }, end: function (t) { return endAt(t || Date.now()); },
    setGoal: function (g) { var s = store(); s.target = +g || 16; try { W.localStorage.setItem(KEY, JSON.stringify(s)); } catch (x) { } return true; } };
  relang();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiFastDoor = api;
})(typeof window !== 'undefined' ? window : globalThis);
