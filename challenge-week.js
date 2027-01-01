/* LOWiSPIKE · Weekly Challenge panel (8 Nov 2026).
   Emmanuel, after opening the Challenge for the first time on a Sunday: "it feels like it thinks I already bought the things ... It
   just throws me in there ... there should be a little gamified start of the week ... if it's Sunday, then they gotta start tomorrow";
   "We shouldn't lock in the time. It should just say morning, brunch, evening, nighttime ... or snack"; "this is a insulin-friendly
   week challenge that needs to be highlighted ... No sugar, no junk food"; "an estimate of how much calories ... on that day and on
   that week"; "how much money that they save ... within a month versus a month of just ... buying sweets now and then, eating out now
   and then, buying juice and drinks ... chewing gum"; "when clicking on challenge, it opens a new page ... it is very important that
   it is in the same style of that UI design ... so it doesn't feel like it's opening a new page"; "Pictures ... these people are
   visual thinkers".
   So the Challenge is drawn right under the Circle games bar (like Mischen and Swipen), in the same glass look:
     not joined   -> what it is (insulin-friendly, no sugar, no junk food), the 7 dishes as pictures, money, kcal, "Ich bin dabei"
     joined early -> the start is the next Monday (today when it is Monday): countdown, shopping list, Monday's preview
     running      -> Tag n von 7, the day's meals by part of the day (no clock), tick what you ate, kcal of the day and of the week
     done         -> geschafft, start again
   The plan, prices, amounts and steps come from the Fakeaway week (fakeaway/faw-core.js, built from tools/fakeaway/src). */
(function (W, D) {
  'use strict';
  if (!W || !D || W.LowiChallenge) return;
  const H = D.documentElement, KEY = 'lowi.challenge.v1', DAY = 864e5;
  const li = () => { const l = (H.lang || (W.localStorage && localStorage.getItem('lowispike.lang')) || 'de').slice(0, 2); return l === 'en' ? 0 : l === 'es' ? 2 : 1; };
  const L = (en, de, es) => [en, de, es == null ? en : es][li()];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F = () => W.FAW || null, TX = () => W.FAW_TX || null, AP = () => W.FAWAPP || null;
  /* 9 Dec 2026: the week's own words now exist in Spanish too (tools/fakeaway/src/p3_text.js UI.es, REC es) */
  const fl = () => (li() === 1 ? 'de' : li() === 2 ? 'es' : 'en');

  /* ---------- pure: dates, state ---------- */
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  /* 23 Nov 2026 (Emmanuel: "if you miss the starting date, it tells you to come back in a week ... No, you can start anytime ... it
     just becomes your week of starting point"): the first day is the day you join. Day 1 is the plan's first day, whatever weekday. */
  function startFor(now) { return midnight(now || new Date()); }
  const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);
  /* where you are: 'intro' (not joined), 'wait' (joined, before day 1), 'run' (day 0..6), 'done' (after day 7) */
  function phase(st, now) {
    const s = st && parse(st.start); if (!s) return { k: 'intro' };
    const d = daysBetween(s, now || new Date());
    if (d < 0) return { k: 'wait', left: -d, start: s };
    if (d > 6) return { k: 'done', start: s };
    return { k: 'run', day: d, start: s };
  }
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') return o; } catch (e) { } return {}; }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }

  /* the part of the day for a plan time (the plan keeps its order; the clock is not shown) */
  function slotOf(time, kind) {
    if (kind === 'thaw') return 'night';
    if (kind === 'shop') return 'forenoon';
    const m = +String(time).slice(0, 2) * 60 + +String(time).slice(3, 5);
    return m < 600 ? 'morning' : m < 720 ? 'brunch' : m < 900 ? 'midday' : m < 1020 ? 'snack' : 'evening';
  }
  const SLOT = {
    morning: () => L('Morning', 'Morgens', 'Mañana'), forenoon: () => L('Late morning', 'Vormittags', 'Media mañana'), brunch: () => L('Brunch', 'Brunch', 'Brunch'),
    midday: () => L('Midday', 'Mittags', 'Mediodía'), snack: () => L('Snack', 'Snack', 'Snack'), evening: () => L('Evening', 'Abends', 'Noche'), night: () => L('Before bed', 'Vor dem Schlafen', 'Antes de dormir')
  };
  /* one day of the plan as rows, in order */
  function rowsOf(dayIdx) {
    const f = F(); if (!f) return [];
    const day = f.WEEK[dayIdx]; if (!day) return [];
    return day.slots.map(s => ({ time: s[0], kind: s[1] === 'shop' ? 'shop' : s[1] === 'rest' ? 'rest' : 'meal', id: s[1] === 'rest' ? s[2] : s[1] }))
      .concat(day.tasks.map(k => ({ time: k[0], kind: 'thaw', id: k[2] })))
      .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))
      .map(x => Object.assign(x, { slot: slotOf(x.time, x.kind) }));
  }
  /* kcal of one adult on a plan day (a leftover lunch counts as its dish) */
  function kcalOf(dayIdx) {
    const f = F(); if (!f) return 0;
    return Math.round(rowsOf(dayIdx).reduce((a, x) => a + (x.kind === 'meal' || x.kind === 'rest' ? f.perPortion(x.id).kcal : 0), 0));
  }
  const kcalWeek = () => { let k = 0; for (let i = 0; i < 7; i++) k += kcalOf(i); return k; };

  /* money: what a month of "now and then" extras costs one person. Example amounts, labelled as such, each can be switched off */
  const EXTRAS = [
    { id: 'sweets', ic: '🍫', eur: 16, t: () => L('Sweets & chocolate', 'Süßigkeiten & Schokolade', 'Dulces y chocolate'), s: () => L('about €4 a week', 'ca. 4 € pro Woche', 'unos 4 € por semana') },
    { id: 'drinks', ic: '🥤', eur: 24, t: () => L('Cola, juice, energy drinks', 'Cola, Saft, Energy', 'Cola, zumo, energéticas'), s: () => L('about €6 a week', 'ca. 6 € pro Woche', 'unos 6 € por semana') },
    { id: 'takeaway', ic: '🍔', eur: 45, t: () => L('Fast food & delivery', 'Fast Food & Lieferdienst', 'Comida rápida y a domicilio'), s: () => L('3 times a month, about €15', '3-mal im Monat, je ca. 15 €', '3 veces al mes, unos 15 €') },
    { id: 'bakery', ic: '🥐', eur: 20, t: () => L('Bakery & snacks on the go', 'Bäcker & Snacks unterwegs', 'Panadería y snacks fuera'), s: () => L('about €5 a week', 'ca. 5 € pro Woche', 'unos 5 € por semana') },
    { id: 'coffee', ic: '☕', eur: 16, t: () => L('Sweet coffee to go', 'Süßer Coffee to go', 'Café dulce para llevar'), s: () => L('once a week, about €4', '1-mal pro Woche, ca. 4 €', '1 vez por semana, unos 4 €') },
    { id: 'gum', ic: '🍬', eur: 6, t: () => L('Chewing gum & bits', 'Kaugummi & Kleinkram', 'Chicle y cositas'), s: () => L('at the till', 'an der Kasse', 'en la caja') }
  ];
  function savedPerMonth(off) { off = off || {}; return EXTRAS.reduce((a, x) => a + (off[x.id] ? 0 : x.eur), 0); }

  /* ---------- formatting ---------- */
  const eur0 = v => (li() !== 0 ? Math.round(v) + ' €' : '€' + Math.round(v));
  const eur2 = v => (li() !== 0 ? v.toFixed(2).replace('.', ',') + ' €' : '€' + v.toFixed(2));
  const num = v => { try { return Math.round(v).toLocaleString(li() === 1 ? 'de-DE' : li() === 2 ? 'es-ES' : 'en-GB'); } catch (e) { return String(Math.round(v)); } };
  const dateWord = d => { try { return d.toLocaleDateString(li() === 1 ? 'de-DE' : li() === 2 ? 'es-ES' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ymd(d); } };
  const icon = id => { const t = TX(), f = F(); if (!t || !f) return ''; const r = f.RECIPES[id]; return t.ICONS[(r && r.icon) || id] || t.ICONS[id] || ''; };
  const recTx = id => { const t = TX(); return t && t.REC[id] ? t.REC[id][fl()] : null; };
  /* the day's dish without the day ("Burger-Montag" -> "Burger", "Lunes de burger" -> "burger"): the week may start on any day (1 Jan 2027) */
  const dishOf = th => { const s = String(TX().UI[fl()].themes[th] || '').replace(/[-\s](Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/, '').replace(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo) de /, ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const themeIcon = th => { const t = TX(); return t ? (t.ICONS[th] || '') : ''; };
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
  }

  /* ---------- view ---------- */
  let pane = null, sheet = '', listOpen = false;
  const st = () => load();
  const people = () => { const p = +st().ppl; return p >= 1 && p <= 6 ? p : 1; };
  function sync() { const a = AP(); if (a && a.st) { a.st.lang = fl(); a.st.people = people(); } }

  /* 1 Jan 2027 (owner: "the cooking stuff doesn't even look like in the bento style"): every state is one tray of bento.css parts.
     While the week runs, the day's meals come first; the sales words are only on the page before you start. */
  const tail = (i, n) => i === n - 1 ? ['', ' bx-w3', ' bx-w2'][n % 3] : '';
  const head3 = (a, b) => '<div class="bx-h"><h3>' + esc(a) + '</h3>' + (b ? '<span>' + esc(b) + '</span>' : '') + '</div>';
  const nums = a => '<div class="bx-g bx-fill cwk-stats">' + a.map(x => '<div class="bx-t bx-low bx-k-green"><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></div>').join('') + '</div>';
  function headHTML(ph, kick, title, line, more) {
    const t = TX();
    return '<section class="bx-t bx-high bx-top bx-k-amber cb-head cwk-hero"><p class="cb-kick">' + esc(kick || L('Weekly challenge', 'Wochen-Challenge', 'Reto semanal')) + '</p>' +
      '<h2 class="cb-name">' + esc(title || (t ? t.UI[fl()].title : 'Fakeaway')) + '</h2>' + (line ? '<p class="cwk-sub">' + esc(line) + '</p>' : '') + (more || '') + '</section>';
  }
  const sell = () => L('7 days of burger, pizza, döner & co. Rebuilt insulin-friendly, no sugar.', '7 Tage Burger, Pizza, Döner & Co. Insulinfreundlich nachgebaut, ohne Zucker.', '7 días de hamburguesa, pizza, kebab y más. Rehechos sin azúcar, aptos para la insulina.');
  const btn = (k, w, ghost) => '<button type="button" class="bx-btn' + (ghost ? ' is-ghost' : ' cwk-go') + '" data-cwk="' + k + '">' + esc(w) + '</button>';
  function dishesHTML(ph, d) {
    const f = F(), t = TX(); if (!f || !t) return '';
    const u = t.UI[fl()], ate = st().ate || {};
    return '<section class="bx-t bx-mid bx-k-teal"><div class="cwk-dishes" role="list">' + f.WEEK.map((w, i) => {
      const day = new Date(ph.start.getTime() + i * DAY), n = Object.keys(ate[ymd(day)] || {}).length, all = rowsOf(i).filter(x => x.kind === 'meal' || x.kind === 'rest').length, full = d != null && n && n >= all;
      return '<div class="cwk-dish' + (i === d ? ' now' : '') + (d != null && i < d ? ' past' : '') + '" role="listitem"><b>' + esc(u.daysS[(day.getDay() + 6) % 7]) + '</b><span class="cwk-pic">' + themeIcon(w.theme) + '</span>' + (full ? '<i aria-hidden="true">✓</i>' : '') + '<small>' + esc(dishOf(w.theme)) + '</small></div>'; }).join('') + '</div></section>';
  }
  function statsHTML() {
    const f = F(); if (!f) return '';
    return nums([['≈ ' + eur0(f.basket(people(), 0).total), L('shopping for the week', 'Einkauf für die Woche', 'compra de la semana')], ['≈ ' + num(Math.round(kcalWeek() / 7)), L('kcal a day', 'kcal am Tag', 'kcal al día')], ['≈ ' + eur0(savedPerMonth(st().off)), L('saved a month', 'gespart im Monat', 'ahorrado al mes')]]);
  }
  function pplHTML() {
    const p = people();
    return '<section class="bx-t bx-low bx-k-blue cwk-ppl"><b>' + esc(L('Eating with you', 'Wie viele essen mit?', '¿Cuántos coméis?')) + '</b><div><button type="button" data-cwk="pm" aria-label="−"' + (p <= 1 ? ' disabled' : '') + '>−</button><b>' + p + '</b><button type="button" data-cwk="pp" aria-label="+"' + (p >= 6 ? ' disabled' : '') + '>+</button></div></section>';
  }
  function moneyHTML() {
    const off = st().off || {}, m = savedPerMonth(off);
    return head3(L('What a month of extras costs', 'Was ein Monat Extras kostet', 'Lo que cuesta un mes de extras')) +
      '<p class="cb-say">' + esc(L('Tap away what you don’t buy anyway.', 'Tipp weg, was du eh nicht kaufst.', 'Quita lo que no compras.')) + '</p>' +
      '<div class="bx-g bx-fill">' + EXTRAS.map((x, i) => '<button type="button" class="bx-t bx-low bx-k-grey cb-ing cwk-ex' + (off[x.id] ? '' : ' on') + tail(i, EXTRAS.length) + '" data-cwk="ex" data-id="' + x.id + '" aria-pressed="' + !off[x.id] + '"><i class="lc-e" data-emoji aria-hidden="true">' + x.ic + '</i><b>' + esc(x.t()) + '</b><small>' + esc(eur0(x.eur)) + '</small></button>').join('') + '</div>' +
      '<section class="bx-t bx-mid bx-k-green cwk-save"><p>' + esc(L('With the challenge you save', 'Mit der Challenge sparst du', 'Con el reto ahorras')) + '</p><b>≈ ' + esc(eur0(m)) + ' ' + esc(L('a month', 'im Monat', 'al mes')) + '</b><small>≈ ' + esc(li() !== 0 ? num(m * 12) + ' €' : '€' + num(m * 12)) + ' ' + esc(L('a year', 'im Jahr', 'al año')) + '</small>' +
      '<p class="cb-fine">' + esc(L('Example amounts for one person, not your real spending.', 'Beispielbeträge für eine Person, nicht deine echten Ausgaben.', 'Importes de ejemplo para una persona, no tu gasto real.')) + '</p></section>';
  }
  function listHTML() {
    const f = F(), t = TX(); if (!f || !t) return '';
    const b = f.basket(people(), 0), u = t.UI[fl()], ck = st().ck || {}, done = b.rows.filter(r => ck[r.it]).length;
    const head = '<button type="button" class="bx-t bx-mid bx-k-green cwk-listbtn" data-cwk="list" aria-expanded="' + listOpen + '"><i class="bx-i" aria-hidden="true">' + (t.ICONS.shop || '') + '</i><span><b>' + esc(u.list) + '</b><small>≈ ' + esc(eur0(b.total)) + ' · ' + done + '/' + b.rows.length + '</small></span><em aria-hidden="true">' + (listOpen ? '⌃' : '⌄') + '</em></button>';
    if (!listOpen) return head;
    const by = {}; b.rows.forEach(r => { const a = f.ITEMS[r.it].aisle; (by[a] = by[a] || []).push(r); });
    return head + '<section class="bx-t bx-low bx-k-green cb-list cwk-list">' + Object.keys(by).map(a => '<h4>' + esc(u.aisles[a] || a) + '</h4><ul>' + by[a].map(r => {
      const I = f.ITEMS[r.it];
      return '<li><label><input type="checkbox" data-cwk-ck="' + esc(r.it) + '"' + (ck[r.it] ? ' checked' : '') + '><span>' + esc(I[fl()]) + '<small>' + r.packs + ' × ' + esc(fl() === 'de' ? I.pk[0] : fl() === 'es' ? (I.pk[2] || String(I.pk[1]).replace(/(\d)\.(\d)/g, '$1,$2')) : I.pk[1]) + '</small></span><i>' + esc(eur2(r.cost)) + '</i></label></li>';
    }).join('') + '</ul>').join('') + '<p class="cb-fine">' + esc(u.prices) + '</p></section>' + btn('copy', u.copy, true);
  }
  function introHTML() {
    const s = startFor(), today = daysBetween(new Date(), s) === 0;
    return headHTML({ start: s }, '', '', sell(), btn('join', L('I’m in', 'Ich bin dabei', 'Me apunto')) + '<p class="cb-fine">' + esc(today ? L('Your week starts today', 'Deine Woche startet heute', 'Tu semana empieza hoy') : L('Your week starts on ', 'Deine Woche startet am ', 'Tu semana empieza el ') + dateWord(s)) + '</p>') +
      dishesHTML({ start: s }) + statsHTML() + pplHTML() + moneyHTML() + footHTML();
  }
  function waitHTML(ph) {
    const left = ph.left;
    return headHTML(ph, '', left + ' ' + (left === 1 ? L('day to go', 'Tag bis zum Start', 'día para empezar') : L('days to go', 'Tage bis zum Start', 'días para empezar')), L('Start: ', 'Start: ', 'Inicio: ') + dateWord(ph.start), btn('now', L('Start today instead', 'Lieber heute starten', 'Empezar hoy'))) +
      listHTML() + '<p class="cb-say">' + esc(L('Back home: split the chicken into 2 bags, freeze meat and fish.', 'Zu Hause: Hähnchen in 2 Beutel teilen, Fleisch und Fisch einfrieren.', 'En casa: reparte el pollo en 2 bolsas, congela carne y pescado.')) + '</p>' + pplHTML() +
      dishesHTML(ph) + head3(L('The first day', 'Der erste Tag', 'El primer día')) + mealsHTML(0, false) + statsHTML() + moneyHTML() + footHTML(true);
  }
  function runHTML(ph) {
    const d = ph.day, ate = (st().ate || {}), dk = ymd(new Date(ph.start.getTime() + d * DAY));
    const doneN = Object.keys(ate).reduce((a, k) => a + Object.keys(ate[k] || {}).length, 0);
    return headHTML(ph, TX().UI[fl()].title, L('Day ', 'Tag ', 'Día ') + (d + 1) + L(' of 7', ' von 7', ' de 7') + ': ' + dishOf(F().WEEK[d].theme), L('Tap a meal to cook it. Tick it when you ate it.', 'Tipp ein Gericht an und koch es. Hak es ab, wenn du es gegessen hast.', 'Toca un plato para cocinarlo. Márcalo cuando lo comas.')) +
      mealsHTML(d, true, dk) + listHTML() + dishesHTML(ph, d) +
      nums([['≈ ' + num(kcalOf(d)), L('kcal today', 'kcal heute', 'kcal hoy')], ['≈ ' + num(kcalWeek()), L('kcal this week', 'kcal diese Woche', 'kcal esta semana')], [String(doneN), L('meals ticked', 'Mahlzeiten abgehakt', 'comidas marcadas')]]) +
      pplHTML() + moneyHTML() + footHTML(true);
  }
  function doneHTML(ph) {
    const ate = st().ate || {}, n = Object.keys(ate).reduce((a, k) => a + Object.keys(ate[k] || {}).length, 0);
    if (!n) return introHTML();   /* 1 Jan 2027: a week nobody ticked was not done ("Week done! 0 meals ticked."): it starts from the beginning */
    return headHTML(ph, L('Week done!', 'Woche geschafft!', '¡Semana hecha!'), L(n + ' meals ticked.', n + ' Mahlzeiten abgehakt.', n + ' comidas marcadas.'), '', btn('again', L('Start again today', 'Heute nochmal starten', 'Empezar otra vez hoy'))) + dishesHTML(ph, 7) + moneyHTML() + footHTML();
  }
  function mealsHTML(d, tick, dk) {
    const ate = (st().ate || {})[dk] || {}, t = TX(), u = t.UI[fl()];
    const task = (lab, ic, a, b) => '<section class="bx-t bx-low bx-k-blue cwk-m cwk-task"><span class="cwk-pic">' + ic + '</span><span class="cwk-mt"><em>' + lab + '</em><b>' + esc(a) + '</b><small>' + esc(b) + '</small></span></section>';
    return rowsOf(d).map((x, i) => {
      const lab = esc(SLOT[x.slot]());
      if (x.kind === 'thaw') return task(lab, t.ICONS.thaw || '', u.thaw[x.id][0], u.thawSub);
      if (x.kind === 'shop') return task(lab, t.ICONS.shop || '', u.shop, L('Your list is below', 'Die Liste ist unten', 'La lista está abajo'));
      const tx = recTx(x.id), r = F().RECIPES[x.id], rest = x.kind === 'rest' && d > 0, one = !rest && (d === 0 && x.kind === 'rest' || d === 6 && r.leftover), on = !!ate[i];
      return '<div class="cwk-mrow' + (on ? ' ate' : '') + '"><button type="button" class="bx-t bx-mid bx-k-amber cwk-m cwk-mopen" data-cwk="rec" data-id="' + esc(x.id) + '" data-rest="' + (rest ? 1 : one ? 2 : 0) + '"><span class="cwk-pic">' + icon(x.id) + '</span><span class="cwk-mt"><em>' + lab + (rest ? ' · ' + esc(u.rest) : '') + '</em><b>' + esc(tx.name) + '</b><small>' + esc(rest ? (tx.reheat || tx.portion) : tx.portion + (r.slot === 'dinner' ? ' · ' + r.min + ' ' + u.min : '')) + '</small></span></button>' +
        (tick ? '<button type="button" class="bx-t bx-low bx-k-teal cwk-tick" data-cwk="ate" data-i="' + i + '" data-k="' + dk + '" aria-pressed="' + on + '" aria-label="' + esc(L('Eaten', 'Gegessen', 'Comido') + ': ' + tx.name) + '"><i class="cb-box1" aria-hidden="true">' + (on ? '✓' : '') + '</i></button>' : '') + '</div>';
    }).join('');
  }
  function footHTML(leave) {
    const t = TX(), u = t ? t.UI[fl()] : null;
    return btn('share', L('Share the challenge', 'Challenge teilen', 'Compartir el reto'), true) + (leave ? btn('leave', L('Leave the challenge', 'Challenge verlassen', 'Dejar el reto'), true) : '') + '<p class="cb-fine">' + esc(u ? u.med : '') + '</p>';
  }
  /* one: a single batch. Day 1's lunch has no yesterday in your week and day 7's dinner no tomorrow: both are cooked once (the list stays the same) */
  function recipeHTML(id, rest, one) {
    const f = F(), t = TX(), a = AP(), u = t.UI[fl()], tx = recTx(id), r = f.RECIPES[id];
    if (!tx || !r || !a) return '';
    sync();
    const P = f.portionsOf(people(), 0), tm = one ? 1 : f.times(id), pp = f.perPortion(id);
    const ings = r.ing.map((e, i) => { const fm = a.fmt(e[0], e[1] * P * tm); return '<div class="bx-t bx-low bx-k-grey cb-ing' + tail(i, r.ing.length) + '"><b>' + esc(f.ITEMS[e[0]][fl()]) + '</b><small>' + esc(fm.am) + '</small></div>'; }).join('');
    const steps = tx.steps.map((s, i) => '<li><i class="bx-i" aria-hidden="true">' + (i + 1) + '</i><span>' + a.stepHtml(s, id, P, tm) + '</span></li>').join('');
    const note = (h, w) => '<section class="bx-t bx-low bx-k-yellow cb-note">' + (h ? '<b>' + esc(h) + '</b>' : '') + '<p>' + esc(w) + '</p></section>';
    return '<div class="cwk-sheet" role="dialog" aria-modal="true" aria-label="' + esc(tx.name) + '"><div class="cwk-sh-in">' +
      '<button type="button" class="cwk-x" data-cwk="close" aria-label="' + esc(u.close) + '">×</button><div class="bx cb-box">' +
      '<section class="bx-t bx-high bx-top bx-k-amber cb-head cwk-rh"><span class="cwk-pic lg">' + icon(id) + '</span><h3 class="cb-name">' + esc(tx.name) + '</h3><p class="cwk-sub">' + esc(tx.statt) + '</p></section>' +
      (!one && W.LowiChallengeVoice && W.LowiChallengeVoice.has(id, fl()) ? W.LowiChallengeVoice.button(id, fl()) : '') +
      nums([[String(r.min), u.min], [eur2(pp.eur), u.perPortion], ['≈ ' + Math.round(pp.kcal), 'kcal']]) +
      (rest ? note(u.rest + ' · ' + u.reheat, tx.reheat || '') : '') +
      (rest ? '' : (r.leftover && !one ? note('', u.double) : '') + head3(u.ing) + '<div class="bx-g bx-fill">' + ings + '</div><section class="bx-t bx-mid bx-k-blue cb-how"><h3>' + esc(u.steps) + '</h3><ol>' + steps + '</ol></section>') +
      '<section class="bx-t bx-low bx-k-teal cb-note"><b>' + esc(u.eat) + '</b><p>' + esc(tx.portion) + '</p><b>' + esc(u.drink) + '</b><p>' + esc(tx.drink) + '</p></section>' +
      '<section class="bx-t bx-low bx-end bx-k-green cb-note"><b>' + esc(u.why) + '</b><p>' + esc(tx.why) + '</p></section></div></div></div>';
  }
  function html() {
    if (!F() || !TX() || !AP()) return '<p class="cwk-sub"><i class="lw-spin" aria-hidden="true"></i> ' + esc(L('Loading the challenge…', 'Challenge lädt…', 'Cargando el reto…')) + '</p>';
    sync();
    const ph = phase(st());
    return ph.k === 'intro' ? introHTML() : ph.k === 'wait' ? waitHTML(ph) : ph.k === 'run' ? runHTML(ph) : doneHTML(ph);
  }
  function paint(keep) {
    if (!pane) return;
    const sc = pane.querySelector('.cwk-scroll'), y = keep && sc ? sc.scrollTop : 0;
    pane.innerHTML = '<div class="cwk-scroll"><div class="bx cb-box">' + html() + '</div></div>' + (sheet ? recipeHTML(sheet.split(':')[0], sheet.split(':')[1] === '1', sheet.split(':')[1] === '2') : '');
    const s2 = pane.querySelector('.cwk-scroll'); if (s2) s2.scrollTop = y;
  }
  function mount(host) {
    if (!host) return null;
    if (!pane || !pane.isConnected) { pane = D.createElement('section'); pane.id = 'cwkPane'; pane.className = 'cwk-pane'; pane.setAttribute('aria-label', L('Weekly challenge', 'Wochen-Challenge', 'Reto semanal')); }
    if (pane.parentElement !== host) host.appendChild(pane);
    paint(true); return pane;
  }
  function unmount() { if (pane) { pane.remove(); } sheet = ''; try { if (W.LowiChallengeVoice) W.LowiChallengeVoice.stop(); } catch (e) { } }
  function toast(m) { try { if (typeof W.toast === 'function') W.toast(m); else if (W.LowiToast) W.LowiToast(m); } catch (e) { } }

  D.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('#cwkPane [data-cwk]') : null; if (!b) return;
    const k = b.dataset.cwk, o = st();
    if (k === 'join') { o.start = ymd(startFor()); o.ate = {}; save(o); paint(); return; }
    if (k === 'again') { o.start = ymd(startFor()); o.ate = {}; o.ck = {}; save(o); paint(); return; }
    if (k === 'now') { o.start = ymd(startFor()); save(o); paint(); return; }
    if (k === 'leave') { delete o.start; o.ate = {}; save(o); paint(); return; }
    if (k === 'pm' || k === 'pp') { o.ppl = Math.min(6, Math.max(1, people() + (k === 'pp' ? 1 : -1))); save(o); paint(true); return; }
    if (k === 'ex') { o.off = o.off || {}; o.off[b.dataset.id] = !o.off[b.dataset.id]; save(o); paint(true); return; }
    if (k === 'list') { listOpen = !listOpen; paint(true); return; }
    if (k === 'ate') { o.ate = o.ate || {}; const d = (o.ate[b.dataset.k] = o.ate[b.dataset.k] || {}); if (d[b.dataset.i]) delete d[b.dataset.i]; else d[b.dataset.i] = 1; save(o); paint(true); return; }
    if (k === 'rec') { sheet = b.dataset.id + ':' + b.dataset.rest; paint(true); return; }
    if (k === 'close') { sheet = ''; try { if (W.LowiChallengeVoice) W.LowiChallengeVoice.stop(); } catch (er) { } paint(true); return; }
    if (k === 'copy') {   /* 1 Jan 2027: the shopping list page went with the kitchen; the list goes wherever you keep yours */
      const f = F(), u = TX().UI[fl()], txt = u.list + '\n' + f.basket(people(), 0).rows.map(r => '- ' + f.ITEMS[r.it][fl()] + ' (' + r.packs + ' ×)').join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(u.copied)).catch(() => { if (navigator.share) navigator.share({ text: txt }).catch(() => { }); });
      return;
    }
    if (k === 'share') {
      const url = new URL('fakeaway/', location.href).href, title = L('Weekly challenge: Fakeaway week', 'Wochen-Challenge: Fakeaway-Woche', 'Reto semanal: semana fakeaway');
      if (navigator.share) { navigator.share({ title, url }).catch(() => { }); return; }
      try { navigator.clipboard.writeText(url).then(() => toast(L('Link copied', 'Link kopiert', 'Enlace copiado'))); } catch (er) { }
    }
  });
  D.addEventListener('change', e => {
    const c = e.target; if (!c || !c.dataset || !c.dataset.cwkCk) return;
    const o = st(); o.ck = o.ck || {}; if (c.checked) o.ck[c.dataset.cwkCk] = 1; else delete o.ck[c.dataset.cwkCk]; save(o); paint(true);
  });
  D.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && pane && pane.isConnected) { sheet = ''; paint(true); } });

  /* Nov 8 2026 (Emmanuel: a tap on a recipe or the list on the shared page should bring people into the app, "registrieren ... Oder
     wenn jemand schon einen Account hat, dann ... öffnet er sich halt in dem richtigen ... Sektion"): the shared page links to
     <app>#challenge. The wish is kept (PEND) until it can be done: after sign-up or sign-in (the start screen #r2gate is gone), open
     Community > Circle > Challenge. It is tried for a while and again on the next app start, then dropped after a day. */
  const PEND = 'lowi.challenge.open';
  function wantOpen() { try { const t = +localStorage.getItem(PEND) || 0; return t && Date.now() - t < DAY ? t : 0; } catch (e) { return 0; } }
  function tryOpen() {
    if (!wantOpen()) return true;
    if (D.getElementById('r2gate') || H.classList.contains('gate-boot')) return false;
    /* 1 Jan 2027: the challenge is a page of the Kitchen (eat-kitchen.js) */
    if (W.LowiKitchen && W.LowiKitchen.openChallenge) { try { W.LowiKitchen.openChallenge(); } catch (e) { return false; } if (D.getElementById('cwkPane')) { try { localStorage.removeItem(PEND); } catch (e) { } return true; } return false; }
    const G = W.LowiCircleGames, R = W.LowiRoomsUI; if (!G || !R || typeof W.goTab !== 'function') return false;
    try {
      if (!G.circleOn()) { W.goTab('foryou'); if (R.setTab) R.setTab(false); return false; }
      G.select('challenge');
      if (D.getElementById('cwkPane')) { try { localStorage.removeItem(PEND); } catch (e) { } return true; }
    } catch (e) { }
    return false;
  }
  function deepLink() {
    if (/^#challenge\b/.test(location.hash || '')) {
      try { localStorage.setItem(PEND, String(Date.now())); history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { }
    }
    if (!wantOpen()) { try { localStorage.removeItem(PEND); } catch (e) { } return; }
    let n = 0; const t = setInterval(() => { if (tryOpen() || ++n > 400) clearInterval(t); }, 1500);
  }
  if (W.location && W.addEventListener) {
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => setTimeout(deepLink, 1200)); else setTimeout(deepLink, 1200);
  }
  if (W.addEventListener) W.addEventListener('hashchange', () => { if (/^#challenge\b/.test(location.hash || '')) deepLink(); });

  W.LowiChallenge = { tryOpen, PEND, mount, unmount, paint, html, startFor, phase, slotOf, rowsOf, kcalOf, kcalWeek, savedPerMonth, EXTRAS, isoWeek, ymd, KEY };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
