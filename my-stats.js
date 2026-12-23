/* my-stats.js: the Today room ("My days") of the rooms interface. The maths is my-stats-core.js.
   20 Dec 2026, the owner: "Like a stats view how good they've been treating themselves. You know. Like the steps app." and "I want
   someone to enter my app and within a month get healthier".
   24 Dec 2026, the owner about the whole room: "redesign it so it works. An 80-year-old person would know how to use it, and an
   8-year-old." His screenshot of this card showed "0 of 100 self-care", five symbols without a word, tiles cut off at the edge, a
   flat line and D W M. So the room now SAYS everything:
     Day    one sentence with today's points, the ONE best thing to do next as a real button (photograph a meal, drink a glass,
            move, shop, the fasting break), then the five things that count, each a row in words: what it is, how far, its points,
            and a button that does it. Under it this week day by day (bars with numbers).
     Week   this week's average in a sentence, against last week, the seven days, the numbers as labelled tiles, the last 8 weeks
     Month  the month's average, the days as small rings, the labelled tiles, the last 6 months
   A chart without data says so in words and what fills it; nothing scrolls sideways; iPad uses the width (ring left, rows right).
   Under every view the goal sentence (the weight goal from Weight journey, else an average plate of 80 %) and "At this pace: about
   <date>" from the person's own last 28 days; never a promise. "Share my week" makes a clean picture of the week.
   Buttons use the app's tested paths only: LowiCamSheet.open (meal photo), LowiSpirit.water('cup') and LowiHomeBloomsV2.undoWater,
   LowiFastDoor.open, and the frame's room switch for Workout and Kitchen (LowiWardV3.room / .go, else the event lowi:w3-room).
   Lives only in the rooms interface (the frame calls mount(box) after each paint; the room fills the box it is given, it has no card
   frame of its own). Never on Home. No XP of its own, nothing sent anywhere.
   Stores one thing of its own, on this phone only: lowi.mystats.fy.v1 = {'YYYY-MM-DD': 1} the days a For You idea stayed on screen
   for a few seconds. API: window.LowiMyStats = { mount(box), slot(), paint(), view(v), state(), data(), shareCard(), act(k) } */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiMyStats) return;
    const C = W.LowiMyStatsCore; if (!C) return;
    const FY_KEY = 'lowi.mystats.fy.v1';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const LANGS = ['en', 'de', 'es'];
    const li = () => { const l = String(D.documentElement.lang || 'en').slice(0, 2).toLowerCase(); const i = LANGS.indexOf(l); return i < 0 ? 0 : i; };
    const L = (en, de, es) => [en, de, es][li()];
    const js = k => { let o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { o = null; } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };   /* a number or text save reads as empty */
    const fmt = n => { try { return Number(n).toLocaleString(LANGS[li()]); } catch (e) { return String(n); } };
    let view = 'd', last = '', fyTicks = 0;
    const pctCache = new Map();

    /* ---------- what the app already keeps ---------- */
    function pctOf(log) {
        const id = String(log.eventId || log.id || log.ts) + '|' + (log.lvl || '');
        if (pctCache.has(id)) return pctCache.get(id);
        let p = null;
        try {
            const A = W.LowiAmpel, MD = W.LowiMealDetailCore;
            if (A && A.pct) { const md = MD && MD.fromLog ? MD.fromLog(log) : null; p = A.pct(md, log.lvl || (log.ai && log.ai.bs)); }
        } catch (e) { p = null; }
        if (p == null) p = C.pctByLabel(log);
        pctCache.set(id, p); return p;
    }
    function data() {
        let S = null; try { S = W.LowiVitalsBridge && W.LowiVitalsBridge.state ? W.LowiVitalsBridge.state() : null; } catch (e) { S = null; }
        if (!S) S = js('lowispike.v2');
        let joined = 0; try { joined = W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.joined ? +W.LOWI_CLOUD_X.joined() || 0 : 0; } catch (e) { joined = 0; }
        return C.collect({ logs: S.logs, ledger: S.ledger, body: S.health && S.health.body, fast: js('lowi_fast_v1'), move: js('lowispike.move.v1'),
            kitchen: js('lowispike.kitchen.v1'), proof: js('lowispike.kitchenproof.v1'), fy: js(FY_KEY), joined, pct: pctOf }, Date.now());
    }

    /* ---------- drawing ---------- */
    const SV = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
    const IC = {
        share: SV('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>'),
        meal: SV('<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.2" r="3.4"/>'),
        water: SV('<path d="M12 3.2c3.3 4 5.6 7.2 5.6 10.3a5.6 5.6 0 0 1-11.2 0c0-3.1 2.3-6.3 5.6-10.3z"/>'),
        move: SV('<circle cx="13.5" cy="4.5" r="1.8"/><path d="M7 21l3-6 3 2.5V21M10 15l1-5.5 4 2.5 3 .5M11 9.5 7.5 11 6 14"/>'),
        fast: SV('<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>'),
        shop: SV('<path d="M3 4h2.5l2.2 10.5h9.6L19.5 7H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>'),
        check: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
        plus: SV('<path d="M12 5v14M5 12h14"/>'),
        undo: SV('<path d="M8 7 4 11l4 4"/><path d="M4 11h10a5 5 0 0 1 0 10h-3"/>'),
        star: SV('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>')
    };
    const wdShort = i => { try { return new Date(2024, 0, 1 + i).toLocaleDateString(LANGS[li()], { weekday: 'short' }).replace('.', ''); } catch (e) { return ''; } };   /* 1 Jan 2024 was a Monday */
    const wdLong = i => { try { return new Date(2024, 0, 1 + i).toLocaleDateString(LANGS[li()], { weekday: 'long' }); } catch (e) { return ''; } };
    const monShort = t => { try { return new Date(t).toLocaleDateString(LANGS[li()], { month: 'short' }).replace('.', ''); } catch (e) { return ''; } };
    const dateShort = t => { try { return new Date(t).toLocaleDateString(LANGS[li()], { day: 'numeric', month: 'short' }).replace(/\.$/, '').replace(/ /g, '\u00a0'); } catch (e) { return ''; } };
    const dateLong = t => { try { return new Date(t).toLocaleDateString(LANGS[li()], { day: 'numeric', month: 'long' }).replace(/ /g, '\u00a0'); } catch (e) { return ''; } };   /* one piece: '8. Februar' never breaks */
    const pts = n => fmt(Math.round(n * 10) / 10);
    function ring(score, size, stroke) {
        const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, score)) / 100;
        return '<svg class="ms-rsvg" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ms-rbg" stroke-width="' + stroke + '"/>' +
            (f > 0 ? '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ms-rfg" stroke-width="' + stroke + '" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' : '') + '</svg>';
    }
    /* a chart is bars with their numbers; items: [{ lab, sr, score (null = no bar), today, dim }]. Without one real value it is a
       sentence that says what is missing and what fills it, never an empty picture. */
    function chart(title, items, cls, empty) {
        const any = items.some(x => x.score != null && x.score > 0);
        const head = '<h3 class="ms-h">' + esc(title) + '</h3>';
        if (!any) return '<section class="ms-chart ms-nodata">' + head + '<p class="ms-empty">' + esc(empty) + '</p></section>';
        const bars = items.map(x => '<div class="' + cls + (x.today ? ' today' : '') + (x.dim ? ' fut' : '') + '" role="img" aria-label="' + esc(x.sr + ': ' + (x.score == null ? L('nothing yet', 'noch nichts', 'aún nada') : x.score + ' ' + L('points', 'Punkte', 'puntos'))) + '"><span class="ms-bn" aria-hidden="true">' + (x.score == null ? '' : x.score) + '</span><span class="ms-bt"><span class="ms-bf" style="height:' + (x.score == null ? 0 : Math.max(x.score ? 6 : 0, x.score)) + '%"></span></span><span class="ms-bd" aria-hidden="true">' + esc(x.lab) + '</span></div>').join('');
        return '<section class="ms-chart">' + head + '<div class="ms-bars" style="--ms-n:' + items.length + '">' + bars + '</div><p class="ms-fine">' + esc(L('Points out of 100 for each bar.', 'Punkte von 100 pro Balken.', 'Puntos de 100 en cada barra.')) + '</p></section>';
    }
    const weekItems = days => days.map((x, i) => ({ lab: wdShort(i), sr: wdLong(i), score: x.future || x.before ? null : x.score, today: x.today, dim: x.future || x.before }));
    /* the numbers of a week or a month, each with its whole name; they wrap, nothing scrolls sideways */
    function tilesHTML(t, title) {
        const cell = (k, v, lab) => '<div class="ms-tile ms-t-' + k + '"><b>' + v + '</b><span>' + esc(lab) + '</span></div>';
        return '<h3 class="ms-h">' + esc(title) + '</h3><div class="ms-tiles">' +
            cell('meals', fmt(t.meals), L('meals photographed', 'Mahlzeiten fotografiert', 'comidas fotografiadas')) +
            cell('pct', t.avgPct == null ? '–' : t.avgPct + '\u00a0%', t.avgPct == null ? L('insulin-friendly: no meal yet', 'insulinfreundlich: noch keine Mahlzeit', 'amable con la insulina: aún sin comida') : L('insulin-friendly, the average meal', 'insulinfreundlich, die Mahlzeit im Schnitt', 'amable con la insulina, la comida media')) +
            cell('water', fmt(t.water), L('glasses of water', 'Gläser Wasser', 'vasos de agua')) +
            cell('move', fmt(t.moveMin), L('minutes moved', 'Minuten bewegt', 'minutos de movimiento')) +
            cell('streak', fmt(t.streak), L('days in a row with a meal photo', 'Tage in Folge mit Essensfoto', 'días seguidos con foto de comida')) +
            '</div>';
    }
    /* the words of the one best next thing (the big button) and of each row's own button */
    const DO = {
        meal: () => [L('Photograph my meal', 'Mein Essen fotografieren', 'Fotografiar mi comida'), L('Take a photo', 'Foto machen', 'Hacer foto')],
        water: () => [L('I drank a glass of water', 'Ich habe ein Glas Wasser getrunken', 'He bebido un vaso de agua'), L('Add 1 glass', '1 Glas dazu', 'Sumar 1 vaso')],
        move: () => [L('Start a workout', 'Ein Workout starten', 'Empezar un entrenamiento'), L('Go to Workout', 'Zum Workout', 'Ir a Entreno')],
        shop: () => [L('Open my shopping list', 'Meine Einkaufsliste öffnen', 'Abrir mi lista de la compra'), L('Go to Kitchen', 'Zur Küche', 'Ir a Cocina')],
        fast: () => [L('Open the fasting timer', 'Den Fasten-Timer öffnen', 'Abrir el temporizador de ayuno'), L('Open the timer', 'Timer öffnen', 'Abrir temporizador')]
    };
    const WHY = {
        meal: () => L('A photo of what you eat gives the most points.', 'Ein Foto von deinem Essen bringt die meisten Punkte.', 'Una foto de lo que comes da más puntos.'),
        water: () => L('Every glass of water adds points, up to 6 glasses.', 'Jedes Glas Wasser bringt Punkte, bis 6 Gläser.', 'Cada vaso de agua suma puntos, hasta 6 vasos.'),
        move: () => L('20 minutes of moving fills this part.', '20 Minuten Bewegung füllen diesen Teil.', '20 minutos de movimiento completan esta parte.'),
        shop: () => L('Buying from your list counts too.', 'Von deiner Liste einkaufen zählt auch.', 'Comprar de tu lista también cuenta.'),
        fast: () => L('A long enough break from eating counts too.', 'Eine genügend lange Essenspause zählt auch.', 'Una pausa suficiente sin comer también cuenta.')
    };
    function rowsHTML(v) {
        const p = v.parts, wp = v.whole || v.points, b = Object.assign({ meal: wp.meals }, wp), of = (g, o) => L(pts(g) + ' of ' + o + ' points', pts(g) + ' von ' + o + ' Punkten', pts(g) + ' de ' + o + ' puntos');
        const done = L('Done', 'Geschafft', 'Hecho'), notYet = L('Not yet', 'Noch nicht', 'Aún no');
        const row = (k, name, how, full, btn) => '<li class="ms-row' + (full ? ' on' : '') + '" data-part="' + k + '"><span class="ms-ri" aria-hidden="true">' + (full ? IC.check : IC[k]) + '</span>' +
            '<span class="ms-rt"><b>' + esc(name) + '</b><span>' + esc(how) + '</span><small>' + esc(of(b[k].got, b[k].of)) + '</small></span>' +
            (btn ? '<button type="button" class="ms-btn" data-ms="do" data-k="' + k + '">' + (k === 'water' ? IC.plus : '') + '<span>' + esc(DO[k]()[1]) + '</span></button>' : full ? '<span class="ms-done">' + esc(done) + '</span>' : '') + '</li>';
        const mealsHow = p.meals ? (p.meals > 3 ? L(p.meals + ' meals. 3 fill this part', p.meals + ' Mahlzeiten. 3 füllen diesen Teil', p.meals + ' comidas. 3 completan esta parte') : L(p.meals + ' of 3 meals', p.meals + ' von 3 Mahlzeiten', p.meals + ' de 3 comidas')) + (p.avgPct == null ? '' : L(', on average ' + p.avgPct + '\u00a0% insulin-friendly', ', im Schnitt ' + p.avgPct + '\u00a0% insulinfreundlich', ', de media ' + p.avgPct + '\u00a0% amables con la insulina')) : L('0 of 3 meals. ' + notYet + '.', '0 von 3 Mahlzeiten. ' + notYet + '.', '0 de 3 comidas. ' + notYet + '.');
        const w = Math.round(p.water * 4) / 4;
        return '<h3 class="ms-h">' + esc(L('What counts today', 'Was heute zählt', 'Qué cuenta hoy')) + '</h3><ul class="ms-rows">' +
            row('meal', L('Photograph your meals', 'Mahlzeiten fotografieren', 'Fotografiar tus comidas'), mealsHow, p.meals >= 3, p.meals < 3) +
            row('water', L('Drink water', 'Wasser trinken', 'Beber agua'), w > C.WATER ? L(fmt(w) + ' glasses. 6 fill this part.', fmt(w) + ' Gläser. 6 füllen diesen Teil.', fmt(w) + ' vasos. 6 completan esta parte.') : L(fmt(w) + ' of 6 glasses', fmt(w) + ' von 6 Gläsern', fmt(w) + ' de 6 vasos'), w >= C.WATER, true) +
            row('move', L('Move', 'Bewegen', 'Moverte'), p.moveMin > C.MOVE_MIN ? L(fmt(p.moveMin) + ' minutes. 20 fill this part.', fmt(p.moveMin) + ' Minuten. 20 füllen diesen Teil.', fmt(p.moveMin) + ' minutos. 20 completan esta parte.') : L(fmt(p.moveMin) + ' of 20 minutes', fmt(p.moveMin) + ' von 20 Minuten', fmt(p.moveMin) + ' de 20 minutos'), p.moveMin >= C.MOVE_MIN, p.moveMin < C.MOVE_MIN) +
            row('fast', L('Take a break from eating', 'Eine Essenspause machen', 'Hacer una pausa sin comer'), p.fast ? L('Your fasting break was long enough.', 'Deine Fastenpause war lang genug.', 'Tu pausa de ayuno fue suficiente.') : L(notYet + '. The fasting timer on Home counts it.', notYet + '. Der Fasten-Timer auf Home zählt mit.', notYet + '. El temporizador de ayuno de Inicio lo cuenta.'), p.fast, false) +
            row('shop', L('Shop from your list', 'Von der Liste einkaufen', 'Comprar de tu lista'), p.shop ? L('You bought something today.', 'Du hast heute etwas eingekauft.', 'Hoy has comprado algo.') : L(notYet + '. Tick off what you bought.', notYet + '. Hak ab, was du gekauft hast.', notYet + '. Marca lo que has comprado.'), p.shop, !p.shop) +
            '</ul>';
    }
    function dayHTML(d, v, f) {
        const k = v.next;
        const sent = L('Today you have ' + v.score + ' of 100 points.', 'Heute hast du ' + v.score + ' von 100 Punkten.', 'Hoy tienes ' + v.score + ' de 100 puntos.');
        const sub = L('You get points for looking after yourself: good meals, water, moving.', 'Punkte gibt es dafür, dass du gut für dich sorgst: gutes Essen, Wasser, Bewegung.', 'Ganas puntos por cuidarte: buenas comidas, agua, movimiento.');
        const next = k ? '<p class="ms-nx"><b>' + esc(L('Best next step:', 'Der beste nächste Schritt:', 'El mejor paso ahora:')) + '</b> ' + esc(WHY[k]()) + '</p><button type="button" class="ms-pri" data-ms="do" data-k="' + k + '">' + IC[k] + '<span>' + esc(DO[k]()[0]) + '</span></button>'
            : '<p class="ms-nx ms-all">' + IC.check + '<span>' + esc(v.score >= 100 ? L('Everything is done for today. Well done!', 'Für heute ist alles geschafft. Stark!', 'Hoy está todo hecho. ¡Muy bien!') : L('Nothing more to do here today. Well done!', 'Hier gibt es heute nichts mehr zu tun. Stark!', 'Aquí no queda nada por hacer hoy. ¡Muy bien!')) + '</span></p>';
        return '<div class="ms-day"><div class="ms-hero"><div class="ms-ringbox" role="img" aria-label="' + esc(sent) + '">' + ring(v.score, 200, 16) +
            '<div class="ms-rin" aria-hidden="true"><b class="ms-rnum">' + v.score + '</b><span class="ms-rof">' + esc(L('of 100 points', 'von 100 Punkten', 'de 100 puntos')) + '</span></div></div>' +
            '<div class="ms-say">' + (f ? '<p class="ms-cap">' + esc(L('Day ' + f.day + ' of your first month', 'Tag ' + f.day + ' deines ersten Monats', 'Día ' + f.day + ' de tu primer mes')) + '</p>' : '') +
            '<p class="ms-sent">' + esc(sent) + '</p><p class="ms-sub">' + esc(sub) + '</p></div><div class="ms-next">' + next + noteHTML() + '</div></div>' +
            '<div class="ms-list">' + rowsHTML(v) + '</div></div>' +
            (v.tiles.streak > 1 ? '<p class="ms-streak">' + IC.star + '<span>' + esc(L(v.tiles.streak + ' days in a row with a meal photo. Keep it going!', v.tiles.streak + ' Tage in Folge mit Essensfoto. Weiter so!', v.tiles.streak + ' días seguidos con foto de comida. ¡Sigue así!')) + '</span></p>' : '') +
            chart(L('This week, day by day', 'Diese Woche, Tag für Tag', 'Esta semana, día a día'), weekItems(v.week), 'ms-bar',
                L('No points yet this week. Photograph a meal or add a glass of water and the first bar appears here.', 'Diese Woche noch keine Punkte. Fotografier ein Essen oder trag ein Glas Wasser ein, dann erscheint hier der erste Balken.', 'Aún no hay puntos esta semana. Fotografía una comida o suma un vaso de agua y aquí aparece la primera barra.'));
    }
    function noteHTML() {
        if (!note || note.until < Date.now()) return '<p class="ms-status" role="status"></p>';
        return '<p class="ms-status on" role="status"><span>' + esc(note.t) + '</span>' + (note.undo ? '<button type="button" class="ms-btn ms-undo" data-ms="undo">' + IC.undo + '<span>' + esc(L('Undo', 'Rückgängig', 'Deshacer')) + '</span></button>' : '') + '</p>';
    }
    function weekHTML(d, v) {
        const sent = v.avg == null ? L('This week: no points yet.', 'Diese Woche: noch keine Punkte.', 'Esta semana: aún sin puntos.') : L('This week: ' + v.avg + ' of 100 points a day, on average.', 'Diese Woche: im Schnitt ' + v.avg + ' von 100 Punkten am Tag.', 'Esta semana: ' + v.avg + ' de 100 puntos al día, de media.');
        const cmp = v.last == null ? L('Next week you can compare with this one.', 'Nächste Woche kannst du mit dieser vergleichen.', 'La semana que viene podrás comparar con esta.')
            : L('Last week: ' + v.last + '.', 'Letzte Woche: ' + v.last + '.', 'La semana pasada: ' + v.last + '.') + ' ' + (v.delta == null ? '' : v.delta > 0 ? L('That is ' + v.delta + ' more.', 'Das sind ' + v.delta + ' mehr.', 'Son ' + v.delta + ' más.') : v.delta < 0 ? L('That is ' + (-v.delta) + ' less. A new day, a new try.', 'Das sind ' + (-v.delta) + ' weniger. Neuer Tag, neuer Versuch.', 'Son ' + (-v.delta) + ' menos. Nuevo día, nuevo intento.') : L('The same as now.', 'Genau wie jetzt.', 'Igual que ahora.'));
        const withData = v.weeks.filter(x => x.score != null && x.score > 0).length;
        return '<div class="ms-hero ms-hero-t"><div class="ms-say"><p class="ms-sent">' + esc(sent) + '</p><p class="ms-sub">' + esc(cmp) + '</p></div></div>' +
            chart(L('This week, day by day', 'Diese Woche, Tag für Tag', 'Esta semana, día a día'), weekItems(v.days), 'ms-bar',
                L('No points yet this week. Photograph a meal or add a glass of water and the first bar appears here.', 'Diese Woche noch keine Punkte. Fotografier ein Essen oder trag ein Glas Wasser ein, dann erscheint hier der erste Balken.', 'Aún no hay puntos esta semana. Fotografía una comida o suma un vaso de agua y aquí aparece la primera barra.')) +
            tilesHTML(v.tiles, L('This week in numbers', 'Diese Woche in Zahlen', 'Esta semana en números')) +
            chart(L('The last 8 weeks', 'Die letzten 8 Wochen', 'Las últimas 8 semanas'), withData < 2 ? [] : v.weeks.map((x, i) => ({ lab: dateShort(x.t), sr: L('Week from ', 'Woche ab ', 'Semana del ') + dateLong(x.t), score: x.score, today: i === v.weeks.length - 1 })), 'ms-col',
                L('After your second week you can see here how your weeks compare.', 'Nach deiner zweiten Woche siehst du hier, wie deine Wochen im Vergleich sind.', 'Tras tu segunda semana verás aquí cómo se comparan tus semanas.'));
    }
    function monthHTML(d, v) {
        const title = (() => { try { return new Date(v.t).toLocaleDateString(LANGS[li()], { month: 'long', year: 'numeric' }); } catch (e) { return ''; } })();
        const sent = v.avg == null ? title + L(': no points yet.', ': noch keine Punkte.', ': aún sin puntos.') : title + L(': ' + v.avg + ' of 100 points a day, on average.', ': im Schnitt ' + v.avg + ' von 100 Punkten am Tag.', ': ' + v.avg + ' de 100 puntos al día, de media.');
        const best = L(v.best + (v.best === 1 ? ' best day' : ' best days') + ' (80 points or more).', v.best + (v.best === 1 ? ' bester Tag' : ' beste Tage') + ' (80 Punkte oder mehr).', v.best + (v.best === 1 ? ' gran día' : ' grandes días') + ' (80 puntos o más).');
        let cells = '';
        for (let i = 0; i < v.lead; i++) cells += '<span class="ms-cal-x" aria-hidden="true"></span>';
        for (const x of v.days) {
            const n = new Date(x.t).getDate(), s = x.score;
            cells += '<span class="ms-cal' + (x.best ? ' best' : '') + (x.today ? ' today' : '') + (x.future || x.before ? ' fut' : '') + '" role="img" aria-label="' + esc(dateLong(x.t) + ': ' + (s == null ? L('nothing yet', 'noch nichts', 'aún nada') : s + ' ' + L('points', 'Punkte', 'puntos'))) + (x.best ? esc(', ' + L('a best day', 'ein bester Tag', 'un gran día')) : '') + '">' +
                (x.best || s == null ? '' : ring(s, 40, 4)) + '<b aria-hidden="true">' + n + '</b></span>';
        }
        const withData = v.months.filter(x => x.score != null && x.score > 0).length;
        const wd = []; for (let i = 0; i < 7; i++) wd.push('<span>' + esc(wdShort(i)) + '</span>');
        return '<div class="ms-hero ms-hero-t"><div class="ms-say"><p class="ms-sent">' + esc(sent) + '</p><p class="ms-sub">' + esc(best) + '</p></div></div>' +
            '<section class="ms-chart"><h3 class="ms-h">' + esc(L('Every day of this month', 'Jeder Tag dieses Monats', 'Cada día de este mes')) + '</h3>' +
            '<div class="ms-cal-h" aria-hidden="true">' + wd.join('') + '</div><div class="ms-calg">' + cells + '</div>' +
            '<p class="ms-fine">' + esc(L('The ring around a day shows its points. A filled day is a best day. Today is underlined.', 'Der Ring um einen Tag zeigt seine Punkte. Ein gefüllter Tag ist ein bester Tag. Heute ist unterstrichen.', 'El anillo de un día muestra sus puntos. Un día relleno es un gran día. Hoy está subrayado.')) + '</p></section>' +
            tilesHTML(v.tiles, L('This month in numbers', 'Dieser Monat in Zahlen', 'Este mes en números')) +
            chart(L('The last 6 months', 'Die letzten 6 Monate', 'Los últimos 6 meses'), withData < 2 ? [] : v.months.map((x, i) => ({ lab: monShort(x.t), sr: (() => { try { return new Date(x.t).toLocaleDateString(LANGS[li()], { month: 'long' }); } catch (e) { return ''; } })(), score: x.score, today: i === v.months.length - 1 })), 'ms-col',
                L('After your second month you can see here how your months compare.', 'Nach deinem zweiten Monat siehst du hier, wie deine Monate im Vergleich sind.', 'Tras tu segundo mes verás aquí cómo se comparan tus meses.'));
    }
    /* the one sentence of the estimate */
    function predText(p) {
        if (p.kind === 'weight') {
            const u = p.unit === 'lb' ? 'lb' : 'kg', g = Math.round((p.unit === 'lb' ? p.goalKg / 0.45359237 : p.goalKg) * 10) / 10, goal = L('Your goal: ' + fmt(g) + ' ' + u + '.', 'Dein Ziel: ' + fmt(g) + ' ' + u + '.', 'Tu meta: ' + fmt(g) + ' ' + u + '.');
            if (p.state === 'need') return goal + ' ' + L('Weigh in on a few days this week and I can estimate it.', 'Wieg dich an ein paar Tagen diese Woche, dann kann ich es schätzen.', 'Pésate unos días esta semana y podré estimarlo.');
            if (p.state === 'reached') return goal + ' ' + L('You are there. Well done.', 'Du bist da. Stark.', 'Ya llegaste. Bien hecho.');
            if (p.state === 'flat') return goal + ' ' + L('No clear trend yet. Keep photographing your meals.', 'Noch kein klarer Trend. Fotografier weiter dein Essen.', 'Aún sin tendencia clara. Sigue fotografiando tus comidas.');
            if (p.state === 'far') return goal + ' ' + L('At this pace: more than two years.', 'In diesem Tempo: mehr als zwei Jahre.', 'A este ritmo: más de dos años.');
            return goal + ' ' + L('At this pace: about ', 'In diesem Tempo: etwa ', 'A este ritmo: hacia el ') + dateLong(p.at) + '.';
        }
        const goal = L('Your goal: most meals insulin-friendly (80\u00a0%).', 'Dein Ziel: die meisten Mahlzeiten insulinfreundlich (80\u00a0%).', 'Tu meta: la mayoría de comidas amables con la insulina (80\u00a0%).');
        if (p.state === 'need') return goal + ' ' + L('Photograph your meals on 7 days and I can estimate when you get there.', 'Fotografier an 7 Tagen dein Essen, dann kann ich schätzen, wann du da bist.', 'Fotografía tus comidas 7 días y podré estimar cuándo llegas.') + (p.have ? ' ' + L(p.have + ' of 7 days done.', p.have + ' von 7 Tagen geschafft.', p.have + ' de 7 días hechos.') : '');
        if (p.state === 'reached') return goal + ' ' + L('You are there: ' + p.now + '\u00a0% lately.', 'Du bist da: zuletzt ' + p.now + '\u00a0%.', 'Ya llegaste: ' + p.now + '\u00a0% últimamente.');
        if (p.state === 'flat') return goal + ' ' + L('Steady at ' + p.now + '\u00a0%. One better meal a day moves it.', 'Stabil bei ' + p.now + '\u00a0%. Eine bessere Mahlzeit am Tag bringt es voran.', 'Estable en ' + p.now + '\u00a0%. Una comida mejor al día lo mueve.');
        if (p.state === 'far') return goal + ' ' + L('At this pace: more than a year.', 'In diesem Tempo: mehr als ein Jahr.', 'A este ritmo: más de un año.');
        return goal + ' ' + L('At this pace: about ', 'In diesem Tempo: etwa ', 'A este ritmo: hacia el ') + dateLong(p.at) + '.';
    }
    function html() {
        const d = data(), now = Date.now();
        const seg = [['d', L('Day', 'Tag', 'Día')], ['w', L('Week', 'Woche', 'Semana')], ['m', L('Month', 'Monat', 'Mes')]]
            .map(([k, t]) => '<button type="button" role="tab" class="ms-sg' + (view === k ? ' on' : '') + '" data-ms="view" data-v="' + k + '" aria-selected="' + (view === k) + '">' + esc(t) + '</button>').join('');
        const body = view === 'w' ? weekHTML(d, C.weekView(d, now)) : view === 'm' ? monthHTML(d, C.monthView(d, now)) : dayHTML(d, C.dayView(d, now), C.firstMonth(d, now));
        return '<header class="ms-top"><h2 class="ms-title">' + esc(L('My days', 'Meine Tage', 'Mis días')) + '</h2>' +
            '<button type="button" class="ms-btn ms-share" data-ms="share">' + IC.share + '<span>' + esc(L('Share my week', 'Meine Woche teilen', 'Compartir mi semana')) + '</span></button>' +
            '<div class="ms-seg" role="tablist" aria-label="' + esc(L('Show a day, a week or a month', 'Tag, Woche oder Monat zeigen', 'Ver un día, una semana o un mes')) + '">' + seg + '</div></header>' +
            '<div class="ms-view ms-v-' + view + '">' + body + '</div>' +
            '<section class="ms-pred"><h3 class="ms-h">' + esc(L('Where this is going', 'Wohin das führt', 'Hacia dónde va esto')) + '</h3><p>' + esc(predText(C.predict(d, now))) + '</p></section>' +
            /* a word from another room (say()): the last thing in the room, held just above the tab bar while it shows (my-stats.css) */
            (top && top.until > now ? '<p class="ms-status ms-top-note on" role="status"><span>' + esc(top.t) + '</span></p>' : '');
    }

    /* ---------- mounting (the frame calls mount(box) after every paint; the room fills the box) ---------- */
    const slot = () => '<section class="ms" data-ms-slot data-noi18n aria-label="' + esc(L('My days', 'Meine Tage', 'Mis días')) + '"></section>';
    let host = null, note = null, noteT = 0;
    function mount(body) {
        if (!body || !body.isConnected) return false;
        let el = body.querySelector(':scope > [data-ms-slot]');
        if (!el) { body.insertAdjacentHTML('afterbegin', slot()); el = body.firstElementChild; last = ''; }
        else if (body.firstElementChild !== el) body.insertBefore(el, body.firstElementChild);
        if (!el.__ms) { el.__ms = 1; el.addEventListener('click', onClick); }
        host = el; paint(); return true;
    }
    function paint() {
        if (!host || !host.isConnected) return;
        let h = ''; try { h = html(); } catch (e) { console.error(e); return; }
        if (h === last && host.childElementCount) return;   /* the same picture: nothing is redrawn */
        /* the keyboard focus stays on the same button after a redraw */
        const a = D.activeElement, keep = a && host.contains(a) && a.getAttribute ? [a.getAttribute('data-ms'), a.getAttribute('data-k') || a.getAttribute('data-v') || ''] : null;
        last = h; host.innerHTML = h; host.setAttribute('aria-label', L('My days', 'Meine Tage', 'Mis días'));
        if (keep && keep[0]) try { const q = '[data-ms="' + keep[0] + '"]', b = (keep[1] && (host.querySelector(q + '[data-k="' + keep[1] + '"]') || host.querySelector(q + '[data-v="' + keep[1] + '"]'))) || host.querySelector(q) || host.querySelector('.ms-pri'); if (b) b.focus({ preventScroll: true }); } catch (e) { }
    }
    /* key: the switch was used from the keyboard (or a screen reader), so the focus stays on it after the redraw */
    function setView(v, key) {
        if (!/^[dwm]$/.test(v) || v === view) return;
        view = v; paint();
        if (key) try { const b = host && host.querySelector('.ms-sg.on'); if (b) b.focus({ preventScroll: true }); } catch (e) { }
    }
    function onClick(e) {
        const b = e.target.closest('[data-ms]'); if (!b || !host || !host.contains(b)) return;
        const a = b.dataset.ms;
        if (a === 'view') return setView(b.dataset.v, e.detail === 0);
        if (a === 'share') return share();
        if (a === 'do') return act(b.dataset.k);
        if (a === 'undo') return act('undo');
    }
    /* 25 Dec 2026: a word from another room that sent the person here (the Cycle room after "Hide the Cycle page": before, the
       frame jumped to Today without a word). One note held above the tab bar, in every view, gone after 12 seconds. */
    let top = null, topT = 0;
    function say(t) { if (!t) return false; top = { t: String(t), until: Date.now() + 12000 }; clearTimeout(topT); topT = setTimeout(() => { top = null; paint(); }, 12100); paint(); return true; }
    function tell(t, undo) { note = { t, undo: !!undo, until: Date.now() + 6000 }; clearTimeout(noteT); noteT = setTimeout(() => { note = null; paint(); }, 6100); }
    const cupsNow = () => { const n = +((js('lowi_fast_v1').water || {})[C.dayKey(Date.now())]); return n > 0 ? Math.round(n * 4) / 4 : 0; };
    /* another room of the same interface (Workout, Kitchen): the frame's own switch, so Back and the remembered room stay its job */
    function room(k) {
        const ward = W.LowiWardV3;
        /* the frame (redesign-ward.js): focus(k) switches the room; it knows 'workout' and 'kitchen' by these names */
        try { if (ward && typeof ward.focus === 'function') { ward.focus(k); return true; } } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:w3-room', { detail: { room: k } })); } catch (e) { }
        return false;
    }
    /* every button does what its words say, through the app's own tested paths */
    function act(k) {
        if (k === 'meal') { try { if (W.LowiCamSheet && W.LowiCamSheet.open) { W.LowiCamSheet.open(); return true; } } catch (e) { } tell(L('The camera could not open. Try again.', 'Die Kamera ließ sich nicht öffnen. Versuch es noch einmal.', 'No se pudo abrir la cámara. Inténtalo otra vez.')); paint(); return false; }
        if (k === 'water') {
            const before = cupsNow(); let ok = false;
            try { ok = !!(W.LowiSpirit && W.LowiSpirit.water) && W.LowiSpirit.water('cup') !== false; } catch (e) { ok = false; }
            const now = cupsNow();
            if (ok && now > before) tell(L('Saved: ' + fmt(now) + (now === 1 ? ' glass' : ' glasses') + ' of water today.', 'Gespeichert: heute ' + fmt(now) + (now === 1 ? ' Glas' : ' Gläser') + ' Wasser.', 'Guardado: hoy ' + fmt(now) + (now === 1 ? ' vaso' : ' vasos') + ' de agua.'), true);
            else tell(L('The glass could not be saved. Try again.', 'Das Glas ließ sich nicht speichern. Versuch es noch einmal.', 'No se pudo guardar el vaso. Inténtalo otra vez.'));
            last = ''; paint(); return ok;
        }
        if (k === 'undo') {
            const before = cupsNow();
            try { if (W.LowiHomeBloomsV2 && W.LowiHomeBloomsV2.undoWater) W.LowiHomeBloomsV2.undoWater(); } catch (e) { }
            setTimeout(() => { const now = cupsNow(); tell(now < before ? L('Taken back: ' + fmt(now) + (now === 1 ? ' glass' : ' glasses') + ' today.', 'Zurückgenommen: heute ' + fmt(now) + (now === 1 ? ' Glas' : ' Gläser') + '.', 'Deshecho: hoy ' + fmt(now) + (now === 1 ? ' vaso' : ' vasos') + '.') : L('Nothing to take back.', 'Nichts zum Zurücknehmen.', 'Nada que deshacer.')); last = ''; paint(); }, 120);
            return true;
        }
        if (k === 'move') return room('workout');
        if (k === 'shop') return room('kitchen');
        if (k === 'fast') { try { if (W.LowiFastDoor && W.LowiFastDoor.open) { W.LowiFastDoor.open(); return true; } } catch (e) { } return false; }
        return false;
    }

    /* ---------- the For You check: an idea that stayed on screen for a few seconds (two looks, 4 s apart) ---------- */
    function fyLook() {
        if (D.hidden) { fyTicks = 0; return; }
        const tab = D.querySelector('.rm-tabs .rm-tab[data-rm="fy"]');
        let seen = false;
        if (tab && tab.getAttribute('aria-selected') === 'true') {
            for (const s of D.querySelectorAll('.fy-slide:not(.fy-end)')) { const r = s.getBoundingClientRect(); if (r.width > 40 && r.height > 80 && r.bottom > 60 && r.top < innerHeight - 60 && r.right > 0 && r.left < innerWidth) { const cs = getComputedStyle(s); if (cs.visibility !== 'hidden' && cs.display !== 'none') { seen = true; break; } } }
        }
        fyTicks = seen ? fyTicks + 1 : 0;
        if (fyTicks === 2) markFy(Date.now());
    }
    function markFy(t) {
        const k = C.dayKey(t), o = js(FY_KEY); if (o[k]) return;
        o[k] = 1; const keys = Object.keys(o).sort(); while (keys.length > 60) delete o[keys.shift()];
        try { localStorage.setItem(FY_KEY, JSON.stringify(o)); } catch (e) { }
    }
    setInterval(fyLook, 4000);

    /* ---------- share: a clean picture of the week ---------- */
    function shareCard() {
        const d = data(), v = C.weekView(d, Date.now()), p = C.predict(d, Date.now());
        const cv = D.createElement('canvas'); cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d'); if (!g) return null;
        const bg = g.createLinearGradient(0, 0, 0, 1350); bg.addColorStop(0, '#0d3a44'); bg.addColorStop(1, '#04121a'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
        const font = (w, s) => w + ' ' + s + 'px -apple-system, "SF Pro Display", "Segoe UI", Roboto, sans-serif';
        g.fillStyle = '#5eead4'; g.font = font('700', 44); g.textAlign = 'left'; g.fillText(L('My week', 'Meine Woche', 'Mi semana'), 80, 130);
        g.fillStyle = '#fff'; g.font = font('800', 170); g.fillText(v.avg == null ? '–' : String(v.avg), 76, 310);
        const wNum = g.measureText(v.avg == null ? '–' : String(v.avg)).width;
        g.fillStyle = 'rgba(255,255,255,.74)'; g.font = font('600', 40); g.fillText(L('of 100 points a day', 'von 100 Punkten am Tag', 'de 100 puntos al día'), 96 + wNum, 310);
        if (v.delta != null) { g.fillStyle = v.delta >= 0 ? '#5eead4' : 'rgba(255,255,255,.74)'; g.font = font('700', 40); g.fillText((v.delta > 0 ? '+' : '') + v.delta + ' ' + L('compared with last week', 'im Vergleich zur Vorwoche', 'frente a la semana pasada'), 80, 380); }
        const bx = 80, bw = 920, top = 450, hgt = 420, gap = 22, cw = (bw - gap * 6) / 7;
        v.days.forEach((x, i) => {
            const X = bx + i * (cw + gap); g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, X, top, cw, hgt, cw / 2); g.fill();
            if (x.score) { const hh = Math.max(cw, x.score / 100 * hgt); const gr = g.createLinearGradient(0, top + hgt - hh, 0, top + hgt); gr.addColorStop(0, '#7af0dd'); gr.addColorStop(1, '#2bb5a6'); g.fillStyle = gr; rr(g, X, top + hgt - hh, cw, hh, cw / 2); g.fill();
                g.fillStyle = '#fff'; g.font = font('700', 34); g.textAlign = 'center'; g.fillText(String(x.score), X + cw / 2, top + hgt - hh - 16); }
            g.fillStyle = x.today ? '#fff' : 'rgba(255,255,255,.74)'; g.font = font('700', 34); g.textAlign = 'center'; g.fillText(wdShort(i), X + cw / 2, top + hgt + 56);
        });
        const t = v.tiles, tl = [[fmt(t.meals), L('meal photos', 'Essensfotos', 'fotos de comida')], [(t.avgPct == null ? '–' : t.avgPct + '%'), L('avg. meal', 'Ø Mahlzeit', 'comida media')], [fmt(t.water), L('glasses', 'Gläser', 'vasos')], [fmt(t.moveMin), L('min moved', 'Min bewegt', 'min activo')], [fmt(t.streak), L('days in a row', 'Tage in Folge', 'días seguidos')]];
        const tw = (920 - 4 * 16) / 5;
        tl.forEach((c, i) => { const X = 80 + i * (tw + 16), Y = 990; g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, X, Y, tw, 150, 30); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = font('700', 40); g.fillText(c[0], X + tw / 2, Y + 70); g.fillStyle = 'rgba(255,255,255,.74)'; g.font = font('600', 24); g.fillText(c[1], X + tw / 2, Y + 115); });
        g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = font('600', 30); wrap(g, predText(p), 80, 1210, 920, 40, 2);
        g.fillStyle = '#5eead4'; g.font = font('800', 30); g.textAlign = 'right'; g.fillText('LOWiSPIKE', 1000, 1310);
        return cv;
    }
    function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function wrap(g, text, x, y, max, lh, lines) {
        const words = String(text).split(' '); let line = '', n = 0;
        for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { g.fillText(line, x, y + n * lh); n++; line = w; if (n >= lines) return; } else line = t; }
        if (line && n < lines) g.fillText(line, x, y + n * lh);
    }
    let sharing = false;
    async function share() {
        if (sharing) return; sharing = true;
        try {
            const cv = shareCard(); if (!cv) return;
            const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return;
            const name = 'lowispike-week.png', file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
            if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) { try { await navigator.share({ files: [file], title: L('My week', 'Meine Woche', 'Mi semana') }); } catch (e) { } return; }
            const u = URL.createObjectURL(blob), a = D.createElement('a'); a.href = u; a.download = name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
        } catch (e) { console.error(e); } finally { sharing = false; }
    }

    /* Back is one step: the camera opened from here closes, the room stays (the frame's own Escape would act in the same press).
       Read before it: window, capture. */
    let backN = 0;
    W.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const cam = W.LowiCamSheet, ward = W.LowiWardV3;
        try { if (!cam || !cam.isOpen || !cam.isOpen() || !ward || !ward.isOpen || !ward.isOpen()) return; } catch (x) { return; }
        e.preventDefault(); e.stopImmediatePropagation();
        const ae = D.activeElement;
        if (ae && ae.tagName === 'INPUT' && ae.closest && !ae.closest('#rdWard3')) ae.blur(); else cam.close();
        if (host) host.setAttribute('data-back-step', String(++backN));
    }, true);

    /* fresh numbers when something happens while the stats are on screen */
    const again = () => { if (host && host.isConnected) setTimeout(paint, 60); };
    ['lowi:meal-logged', 'lowi:meal-removed', 'lowi:water', 'lowi:state', 'lowi:fast', 'lowi:kitchen', 'lowi:move', 'lowi:mirror-done', 'focus'].forEach(n => W.addEventListener(n, again));
    D.addEventListener('visibilitychange', () => { if (!D.hidden) again(); });
    D.addEventListener('lowi:lang', () => { last = ''; again(); });
    W.LowiMyStats = { mount, slot, paint, act, note: say, view: v => { if (v) setView(v, false); return view; }, state: () => ({ view, mounted: !!(host && host.isConnected) }), data, shareCard, _html: html, _markFy: markFy };
    /* the widget room may already be open when this file arrives */
    try { const b = D.querySelector('#rdWard3 [data-ms-slot]'); if (b && b.parentNode) mount(b.parentNode); } catch (e) { }
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
