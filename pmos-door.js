/* pmos-door.js (4 Dec 2026, Emmanuel: PMOS Tracker as its own home-screen app, "keep the name").
   The women's cycle features LOWiSPIKE already has, gathered in one full-screen app (?door=pmos, short link pmos/):
   - cycle day and the estimated next period window: LowiCycle.model() (index.html), the same estimate My cycle shows;
   - "My period started today": LowiCycle.markStart, the same record My cycle writes;
   - how she feels today: LowiCycleCare.FEELS / applyFeel (cycle-care-core.js), saved in the same day log (c.days) through LowiCycle.save;
   - the full My cycle view (calendar, gentle day, settings, delete): LowiCycleWorld.open().
   New here: plain steady-meal ideas from the LOWiSPIKE kitchen. NOT tied to a cycle phase, no hormone or medical claim
   (the phase tips were retired on 24 Oct 2026 for unsourced claims; see cycleInfoX in index.html).
   No new store, no server change. Built only with the shared design system (lowi-design.css/js, DESIGN_SYSTEM.md);
   the door's accent lives here, as the design system asks for door-specific styling. */
(function (root) {
  'use strict';
  var D = root.document, el = null, shell = null;
  var de = false, es = false;
  try { var lg = String((root.LowiLang && root.LowiLang.get && root.LowiLang.get()) || D.documentElement.lang || navigator.language || 'en').slice(0, 2); de = lg === 'de'; es = lg === 'es'; } catch (e) { }
  /* 9 Dec 2026: Spanish (the door had only English and German) */
  var ES = {
    title: 'PMOS Tracker', sub: 'Tu ciclo, cómo te sientes e ideas de comida tranquilas.',
    day: 'Día del ciclo', next: 'Próxima regla hacia el', est: 'Solo una estimación con lo que apuntaste.', irr: 'Tu ciclo parece irregular, por eso la ventana es más amplia.',
    late: 'días después del inicio esperado', none: 'Aún no hay inicio apuntado', noneSub: 'Apunta el primer día de tu regla y la app cuenta contigo.',
    start: 'Mi regla empezó hoy', started: 'Apuntado hoy como inicio', off: 'El seguimiento del ciclo está desactivado', offSub: 'Actívalo para seguir tu ciclo aquí.', on: 'Activar seguimiento',
    feel: '¿Cómo te sientes hoy?', feelSub: 'Toca todo lo que encaje. Se guarda en tu ciclo.',
    F: { good: 'Bien', cramps: 'Calambres', strong: 'Dolor fuerte', tired: 'Cansada', bloat: 'Hinchada', crave: 'Antojos', head: 'Dolor de cabeza', low: 'Desanimada', anx: 'Inquieta', skip: 'Nada hoy' },
    meals: 'Ideas de comida tranquilas', mealsSub: 'De la cocina de LOWiSPIKE, para cualquier día. No es consejo médico.',
    M: [['Primero proteína', 'Huevo, yogur, pescado, pollo o tofu como base de cada comida.'], ['Medio plato de verdura', 'Come primero la ensalada o la verdura asada, luego el resto.'], ['Cuando llegan los antojos', 'Yogur griego con frutos rojos y nueces en vez de dulces.'], ['Caliente y saciante', 'Una sopa de lentejas o alubias te sacia durante mucho rato.'], ['Bebe suficiente', 'Agua o té sin azúcar en vez de zumo o refresco.']],
    full: 'Ciclo completo', fullSub: 'Calendario, día tranquilo, ajustes y borrar datos',
    note: 'PMOS Tracker te ayuda a apuntar y no diagnostica nada. Si algo te preocupa, habla con un médico.'
  };
  var T = es ? ES : de ? {
    title: 'PMOS Tracker', sub: 'Dein Zyklus, wie du dich f\u00fchlst und ruhige Essensideen.',
    day: 'Zyklustag', next: 'N\u00e4chste Periode ungef\u00e4hr', est: 'Nur eine Sch\u00e4tzung aus deinen Eintr\u00e4gen.', irr: 'Dein Zyklus wirkt unregelm\u00e4\u00dfig, das Fenster ist deshalb breiter.',
    late: 'Tage \u00fcber dem erwarteten Start', none: 'Noch kein Start eingetragen', noneSub: 'Trag den ersten Tag deiner Periode ein, dann rechnet die App mit.',
    start: 'Meine Periode hat heute begonnen', started: 'Heute als Start eingetragen', off: 'Zyklus-Tracking ist aus', offSub: 'Schalte es ein, um deinen Zyklus hier zu verfolgen.', on: 'Tracking einschalten',
    feel: 'Wie f\u00fchlst du dich heute?', feelSub: 'Tipp alles an, was passt. Wird in deinem Zyklus gespeichert.',
    F: { good: 'Gut', cramps: 'Kr\u00e4mpfe', strong: 'Starke Schmerzen', tired: 'M\u00fcde', bloat: 'Aufgebl\u00e4ht', crave: 'Hei\u00dfhunger', head: 'Kopfweh', low: 'Niedergeschlagen', anx: 'Unruhig', skip: 'Heute nichts' },
    meals: 'Ruhige Essensideen', mealsSub: 'Aus der LOWiSPIKE-K\u00fcche, f\u00fcr jeden Tag. Keine medizinische Empfehlung.',
    M: [['Eiwei\u00df zuerst', 'Ei, Joghurt, Fisch, H\u00e4hnchen oder Tofu als Basis jeder Mahlzeit.'], ['Gem\u00fcse auf den halben Teller', 'Salat oder Ofengem\u00fcse zuerst essen, dann den Rest.'], ['Bei Hei\u00dfhunger', 'Griechischer Joghurt mit Beeren und N\u00fcssen statt S\u00fc\u00dfigkeiten.'], ['Warm und s\u00e4ttigend', 'Eine Suppe mit Linsen oder Bohnen h\u00e4lt lange satt.'], ['Genug trinken', 'Wasser oder unges\u00fc\u00dfter Tee statt Saft oder Limo.']],
    full: 'Ganzer Zyklus', fullSub: 'Kalender, sanfter Tag, Einstellungen und Daten l\u00f6schen',
    note: 'PMOS Tracker hilft beim Mitschreiben und stellt keine Diagnose. Wenn dir etwas Sorgen macht, sprich mit einer \u00c4rztin oder einem Arzt.'
  } : {
    title: 'PMOS Tracker', sub: 'Your cycle, how you feel, and calm meal ideas.',
    day: 'Cycle day', next: 'Next period around', est: 'Only an estimate from what you logged.', irr: 'Your cycle looks irregular, so the window is wider.',
    late: 'days past the expected start', none: 'No start logged yet', noneSub: 'Log the first day of your period and the app counts along.',
    start: 'My period started today', started: 'Logged today as a start', off: 'Cycle tracking is off', offSub: 'Turn it on to track your cycle here.', on: 'Turn on tracking',
    feel: 'How do you feel today?', feelSub: 'Tap everything that fits. It is saved in your cycle.',
    F: { good: 'Good', cramps: 'Cramps', strong: 'Strong pain', tired: 'Tired', bloat: 'Bloated', crave: 'Cravings', head: 'Headache', low: 'Low mood', anx: 'Anxious', skip: 'Nothing today' },
    meals: 'Calm meal ideas', mealsSub: 'From the LOWiSPIKE kitchen, for any day. Not medical advice.',
    M: [['Protein first', 'Eggs, yogurt, fish, chicken or tofu as the base of each meal.'], ['Half the plate vegetables', 'Eat the salad or roasted veg first, then the rest.'], ['When cravings hit', 'Greek yogurt with berries and nuts instead of sweets.'], ['Warm and filling', 'A soup with lentils or beans keeps you full for long.'], ['Drink enough', 'Water or unsweetened tea instead of juice or soda.']],
    full: 'Full cycle view', fullSub: 'Calendar, gentle day, settings and deleting your data',
    note: 'PMOS Tracker helps you keep notes. It does not diagnose anything. If something worries you, talk to a doctor.'
  };
  var CSS = '[data-ld-door="pmos"]{--ld-accent:#ff86b8;--ld-accent-2:#d9467f;--ld-accent-rgb:255,134,184;--ld-on-accent:#ffffff}' +
    '#pmosDoor .pd-meal b{display:block}html.door-pmos .cw-ov{z-index:2147483001!important}';
  var esc = function (s) { return root.LowiDesign ? root.LowiDesign.esc(s) : String(s == null ? '' : s); };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayK() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nice(k) {
    if (!k) return '';
    try { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(de ? 'de-DE' : es ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return k; }
  }
  function C() { return root.LowiCycle; }
  function data() { try { return C() && C().data ? C().data() : null; } catch (e) { return null; } }
  function model() { try { return C() && C().model ? C().model() : null; } catch (e) { return null; } }
  function enabled() { try { return !!(C() && C().enabled && C().enabled()); } catch (e) { return false; } }

  function heroHtml() {
    if (!enabled()) return '<section class="ld-card ld-card--hero"><h2 class="ld-h2">' + esc(T.off) + '</h2><p class="ld-sub">' + esc(T.offSub) + '</p>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-pd="on">' + esc(T.on) + '</button></section>';
    var m = model(), tk = todayK(), done = m && m.last === tk;
    var btn = done ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" disabled>' + esc(T.started) + '</button>' :
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ld-btn--lg" data-pd="start">' + esc(T.start) + '</button>';
    if (!m || !m.has) return '<section class="ld-card ld-card--hero"><span class="ld-label">' + esc(T.day) + '</span><h2 class="ld-h2">' + esc(T.none) + '</h2><p class="ld-sub">' + esc(T.noneSub) + '</p>' + btn + '</section>';
    var pct = Math.max(2, Math.min(100, Math.round(m.day / m.len * 100)));
    return '<section class="ld-card ld-card--hero"><span class="ld-label">' + esc(T.day) + '</span>' +
      '<div class="ld-num">' + esc(m.day) + ' <small class="ld-sub">/ ' + esc(m.len) + '</small></div>' +
      '<div class="ld-progress"><i style="--ld-p:' + pct + '%"></i></div>' +
      (m.lateBy ? '<p class="ld-sub">' + esc(m.lateBy) + ' ' + esc(T.late) + '</p>' : '<p class="ld-sub">' + esc(T.next) + ' ' + esc(nice(m.from)) + ' \u2013 ' + esc(nice(m.to)) + '</p>') +
      '<p class="ld-cap">' + esc(T.est) + (m.irregular ? ' ' + esc(T.irr) : '') + '</p>' + btn + '</section>';
  }
  function feelHtml() {
    var X = root.LowiCycleCare, c = data();
    if (!X || !c || !enabled()) return '';
    var day = (c.days || {})[todayK()] || {};
    var ids = ['good'].concat(X.FEELS.map(function (f) { return f.id; })).concat(['skip']);
    return '<section class="ld-card"><h2 class="ld-h2">' + esc(T.feel) + '</h2><p class="ld-sub">' + esc(T.feelSub) + '</p><div class="ld-chips">' +
      ids.map(function (id) { var on = false; try { on = !!X.feelOn(day, id); } catch (e) { }
        return '<button type="button" class="ld-chip' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-pd="feel" data-v="' + id + '">' + esc(T.F[id] || id) + '</button>'; }).join('') +
      '</div></section>';
  }
  function mealsHtml() {
    return '<section class="ld-card ld-card--flat"><h2 class="ld-h2">' + esc(T.meals) + '</h2><p class="ld-sub">' + esc(T.mealsSub) + '</p><div class="ld-list">' +
      T.M.map(function (r) { return '<div class="ld-row pd-meal"><div class="ld-row-tx"><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></div></div>'; }).join('') + '</div></section>';
  }
  function fullHtml() {
    if (!root.LowiCycleWorld || !enabled()) return '';
    return '<div class="ld-list"><button type="button" class="ld-row" data-pd="full"><div class="ld-row-tx"><b>' + esc(T.full) + '</b><small>' + esc(T.fullSub) + '</small></div><span class="ld-chev">' + (root.LowiDesign ? root.LowiDesign.icon('chev') : '\u203a') + '</span></button></div>';
  }
  function paint() {
    if (!shell) return;
    shell.col.innerHTML = '<div class="ld-hero"><h2 class="ld-display">' + esc(T.title) + '</h2><p class="ld-sub">' + esc(T.sub) + '</p></div>' +
      heroHtml() + feelHtml() + mealsHtml() + fullHtml() + '<p class="ld-note">' + esc(T.note) + '</p>';
  }
  function onClick(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-pd]') : null;
    if (!b) return;
    var k = b.getAttribute('data-pd'), Cy = C();
    try {
      if (k === 'on' && Cy && Cy.setShow) Cy.setShow(true);
      else if (k === 'start' && Cy && Cy.markStart) Cy.markStart(todayK());
      else if (k === 'feel') {
        var c = data(), X = root.LowiCycleCare; if (!c || !X) return;
        c.days = c.days || {}; var t = todayK(), d = X.applyFeel(c.days[t], b.getAttribute('data-v'));
        if (Object.keys(d).length) c.days[t] = d; else delete c.days[t];
        Cy.save();
      } else if (k === 'full' && root.LowiCycleWorld) { root.LowiCycleWorld.open(); return; }
    } catch (e) { }
    paint();
  }
  /* 9 Dec 2026: the door shows the Period page (cycle-door.js, EN/DE/ES, never for men) when it is there; this page is the fallback */
  function open() {
    if (root.LowiCycleDoor && root.LowiCycleDoor.open) { root.LowiCycleDoor.open(); return; }
    if (el && D.body.contains(el)) { paint(); return; }
    if (!root.LowiDesign) return;
    if (!D.getElementById('pmosDoorCss')) { var s = D.createElement('style'); s.id = 'pmosDoorCss'; s.textContent = CSS; D.head.appendChild(s); }
    shell = root.LowiDesign.shell({ door: 'pmos', title: T.title, back: false, id: 'pmosDoor' });
    el = shell.root; el.setAttribute('data-noi18n', '');
    el.addEventListener('click', onClick);
    D.body.appendChild(el);
    paint();
  }
  /* the full cycle view opens over the door; when it closes, show the fresh numbers */
  var cwWas = false;
  function isOpen() {
    if (root.LowiCycleDoor && root.LowiCycleDoor.isOpen && root.LowiCycleDoor.isOpen()) return true;
    if (root.LowiCycleDoor && root.LowiFastDoor && root.LowiFastDoor.isOpen && root.LowiFastDoor.isOpen()) return true;   /* men get the fasting page here */
    var on = !!(el && D.body.contains(el));
    if (on && root.LowiCycleWorld && root.LowiCycleWorld.isOpen) { var w = !!root.LowiCycleWorld.isOpen(); if (cwWas && !w) paint(); cwWas = w; }
    return on;
  }
  root.LowiPmosDoor = { open: open, isOpen: isOpen, paint: paint, strings: T };
})(typeof window !== 'undefined' ? window : this);
