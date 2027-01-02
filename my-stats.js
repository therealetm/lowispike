/* my-stats.js: the Today room of the rooms interface. The maths is my-stats-core.js.
   20 Dec 2026, the owner: "Like a stats view how good they've been treating themselves. You know. Like the steps app."
   28 Dec 2026, the owner about the page as it was (a "day score" of 0 to 100 with the sentence "It is not XP", rows that said
   "Counts 0 of 70", Share my week): "it's so confusing, and 8-year-olds doesn't understand it, and I feel like it is not connected
   to the community, nor anything, because I've been taking pictures of my food, posting in the community, but the day scores at 0
   the whole time. Same with Move, same with Shop from List ... And remove the Share My Week."
   So the page has ONE number, the one the whole app uses, and three things you can see filling up:
     1. today's XP, big, with the last thing that gave XP and its time. A tap opens Your XP (ranking.js), the same list as in the Ranking.
     2. "2 things for today": Eat (three plates; each food photo you post lies on one and shows its percent; a bar shows how many of the
        500 XP your best one gave, food-points-core.js), Move (a bar, 20 minutes). Each has its own button that says the XP it gives.
        29 Dec 2026, the owner: "These are the things that people get points for every day, and the ones that's now and then, they
        should basically go somewhere else": Shop left this page; the shopping list and the scan in the shop are in the Kitchen room.
     3. My week: a sticker chart, one row for each of the two things, one box a day; or My month: a square for each day.
   No day score, no "counts x of y", no share picture, no "it is not XP". No sentence longer than one line on a phone where it can be helped.
   Buttons use the app's tested paths only: the Community and its camera (LowiCommunity.pickPhoto; without an account the camera
   sheet, LowiCamSheet.open) and the frame's room switch for Workout (LowiWardV3.focus, else the event lowi:w3-room).
   27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore"): no water and no fasting on this page.
   Lives only in the rooms interface (the frame calls mount(box) after each paint; the room fills the box it is given). Never on Home.
   It pays no XP and sends nothing anywhere.
   Stores one thing of its own, on this phone only: lowi.mystats.fy.v1 = {'YYYY-MM-DD': 1} the days a For You idea stayed on screen
   for a few seconds. API: window.LowiMyStats = { mount(box), slot(), paint(), view('w' | 'm'), state(), data(), act(k), note(t) } */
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
    let view = 'w', last = '', fyTicks = 0;
    const pctCache = new Map();

    /* ---------- what the app already keeps ---------- */
    function pctOf(log) {
        if (log.sc != null && Number.isFinite(+log.sc)) return +log.sc;   /* 29 Dec 2026: the percent the card showed when it was posted */
        const id = String(log.eventId || log.id || log.ts) + '|' + (log.lvl || '');
        if (pctCache.has(id)) return pctCache.get(id);
        let p = null;
        try {
            const A = W.LowiAmpel, MD = W.LowiMealDetailCore;
            if (A && A.pct) { const md = MD && MD.fromLog ? MD.fromLog(log) : null; if (A.snack && A.snack(md, log.t)) { pctCache.set(id, null); return null; } p = A.pct(md, log.lvl || (log.ai && log.ai.bs)); }
        } catch (e) { p = null; }
        if (p == null) p = C.pctByLabel(log);
        pctCache.set(id, p); return p;
    }
    function store() { let S = null; try { S = W.LowiVitalsBridge && W.LowiVitalsBridge.state ? W.LowiVitalsBridge.state() : null; } catch (e) { S = null; } return S || js('lowispike.v2'); }
    const member = () => { try { const X = W.LOWI_CLOUD_X, s = X && X.state ? X.state() : null; return !!(s && s.uid); } catch (e) { return false; } };
    /* today's XP from the one ledger, and the last thing that gave some: the Ranking's own rules and words (ranking-core.js, ranking.js) */
    function xpNow() {
        const S = store(), led = Array.isArray(S.ledger) ? S.ledger : [], now = Date.now(), K = W.LowiRankingCore, R = W.LowiRanking, day = C.dayKey(now);
        let sum = 0, l = null;
        try { if (K && K.xpToday) { sum = +K.xpToday(led, now) || 0; l = sum > 0 && K.xpLast ? K.xpLast(led) : null; } else throw 0; }
        catch (e) { for (const x of led) if (x && +x.amt > 0 && +x.ts > 0 && C.dayKey(+x.ts) === day) { sum += +x.amt; if (!l || +x.ts >= l.ts) l = { ts: +x.ts, amt: +x.amt, e: x }; } }
        let words = ''; try { words = l && R && R._words ? String(R._words(l.e) || '') : ''; } catch (e) { words = ''; }
        return { sum, last: l ? { amt: +l.amt || 0, ts: +l.ts || 0, words } : null };
    }
    /* what a food photo can give right now (food-points-core.js, the one rule): { max, open: still to get today, paid, pct: the best
       percent }; without an account a photo is a meal on this phone (15 XP). Read from where it is paid. */
    function photoXp() {
        const F = W.LowiFoodPoints, S = store(), V = W.LowiVitalsBridge, meal = (V && +V.MEAL_XP) || 15;
        if (!member() || !F) return { max: 0, open: 0, paid: 0, pct: null, meal };
        const t = F.today(S.ledger, Date.now()); return { max: F.MAX, open: F.open(S.ledger, Date.now()), paid: t.paid, pct: t.pct, meal };
    }
    function moveXp() { try { const M = W.LowiMoveFinishCore; return M && M.xpFor ? +M.xpFor(C.MOVE_MIN, true) || 0 : 0; } catch (e) { return 0; } }
    function data() {
        const S = store();
        let joined = 0; try { joined = W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.joined ? +W.LOWI_CLOUD_X.joined() || 0 : 0; } catch (e) { joined = 0; }
        return C.collect({ logs: S.logs, ledger: S.ledger, body: S.health && S.health.body, fast: js('lowi_fast_v1'), move: js('lowispike.move.v1'),
            kitchen: js('lowispike.kitchen.v1'), proof: js('lowispike.kitchenproof.v1'), fy: js(FY_KEY), dex: js('lowi.dex.v1'), joined, pct: pctOf }, Date.now());
    }

    /* ---------- drawing ---------- */
    const SV = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
    const IC = {
        meal: SV('<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.2" r="3.4"/>'),
        move: SV('<circle cx="13.5" cy="4.5" r="1.8"/><path d="M7 21l3-6 3 2.5V21M10 15l1-5.5 4 2.5 3 .5M11 9.5 7.5 11 6 14"/>'),
        check: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
        plate: SV('<circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="2.6"/>'),
        go: SV('<path d="M9 5.5l6.5 6.5L9 18.5"/>')
    };
    const wdShort = i => { try { return new Date(2024, 0, 1 + i).toLocaleDateString(LANGS[li()], { weekday: 'short' }).replace('.', ''); } catch (e) { return ''; } };   /* 1 Jan 2024 was a Monday */
    const dateLong = t => { try { return new Date(t).toLocaleDateString(LANGS[li()], { day: 'numeric', month: 'long' }).replace(/ /g, '\u00a0'); } catch (e) { return ''; } };   /* one piece: '8. Februar' never breaks */
    const time = t => { try { return new Date(+t).toLocaleTimeString(['en-GB', 'de-DE', 'es-ES'][li()], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
    const DONE = () => L('Done', 'Geschafft', 'Hecho');

    /* 1. today's XP */
    function xpHTML() {
        const x = xpNow(), l = x.last;
        const line = l ? '+' + fmt(l.amt) + (l.words ? ' \u00b7 ' + l.words : '') + (l.ts ? ' \u00b7 ' + time(l.ts) : '') : L('Post a photo of your food to start.', 'Poste ein Foto von deinem Essen und los geht’s.', 'Publica una foto de tu comida para empezar.');
        const say = (x.sum > 0 ? '+' : '') + fmt(x.sum) + ' XP ' + L('today', 'heute', 'hoy') + '. ' + (l ? L('Last: ', 'Zuletzt: ', 'Lo último: ') : '') + line;
        return '<button type="button" class="ms-xp" data-ms="xp" aria-haspopup="dialog" aria-label="' + esc(say) + '"><span class="ms-xpt" aria-hidden="true"><span class="ms-xpa"><b>' + (x.sum > 0 ? '+' : '') + fmt(x.sum) + '</b> <i>XP</i> <em>' + esc(L('today', 'heute', 'hoy')) + '</em></span>' +
            '<span class="ms-xpl">' + (l ? '<small>' + esc(L('Last', 'Zuletzt', 'Último')) + '</small> ' : '') + esc(line) + '</span></span><span class="ms-go" aria-hidden="true">' + IC.go + '</span></button>';
    }

    /* 2. the two things */
    const NAME = { eat: () => L('Eat', 'Essen', 'Comer'), move: () => L('Move', 'Bewegen', 'Moverte') };
    const PIC = { eat: 'meal', move: 'move' };
    const chip = n => (n > 0 ? '<em class="ms-gain">+' + fmt(n) + ' XP</em>' : '');
    const pc = p => Math.round(p) + '\u202f%';
    /* the button's own words for the XP: "up to 500 XP" while there is something open today, else what a meal gives */
    const photoChip = x => (x.open > 0 ? '<em class="ms-gain">' + esc(x.paid > 0 ? L('up to +' + fmt(x.open) + ' XP', 'bis +' + fmt(x.open) + ' XP', 'hasta +' + fmt(x.open) + ' XP') : L('up to ' + fmt(x.open) + ' XP', 'bis ' + fmt(x.open) + ' XP', 'hasta ' + fmt(x.open) + ' XP')) + '</em>' : chip(x.meal));
    /* percent = points, as a picture: how much of the 500 XP today's best food photo gave */
    function foodBar(x) {
        if (!x.max) return '';
        const w = Math.max(0, Math.min(100, Math.round(100 * x.paid / x.max)));
        return '<div class="ms-fp"><p>' + (x.paid > 0 ? '<b>' + esc(L(fmt(x.paid) + ' of ' + fmt(x.max) + ' XP', fmt(x.paid) + ' von ' + fmt(x.max) + ' XP', fmt(x.paid) + ' de ' + fmt(x.max) + ' XP')) + '</b>' + (x.pct == null ? '' : '<span>' + esc(L('Best photo today: ' + pc(x.pct), 'Bestes Foto heute: ' + pc(x.pct), 'Mejor foto de hoy: ' + pc(x.pct))) + '</span>')
            : '<b>' + esc('100\u202f% = ' + fmt(x.max) + ' XP') + '</b><span>' + esc(L('Better food, more XP', 'Besseres Essen, mehr XP', 'Mejor comida, más XP')) + '</span>') + '</p><span class="ms-bar1" aria-hidden="true"><i style="width:' + w + '%"></i></span></div>';
    }
    function head(k, how, full) {
        return '<div class="ms-th"><span class="ms-ri" aria-hidden="true">' + (full ? IC.check : IC[PIC[k]]) + '</span><b>' + esc(NAME[k]()) + '</b><span class="ms-how">' + esc(how) + '</span></div>';
    }
    /* a plate: the photo you posted, or the drawing of a full plate when the picture is not on this phone; the next empty one is the camera */
    function plateHTML(p, i, n) {
        if (p) return '<span class="ms-plate on" role="img" aria-label="' + esc(L('Photo ' + (i + 1), 'Foto ' + (i + 1), 'Foto ' + (i + 1)) + (p.t ? ': ' + p.t : '') + (p.p == null ? '' : ', ' + pc(p.p))) + '">' + IC.plate +
            (/^(https:\/\/|data:image\/|blob:)/.test(p.pic) ? '<img src="' + esc(p.pic) + '" alt="" loading="lazy" decoding="async">' : '') + (p.p == null ? '<i aria-hidden="true">' + IC.check + '</i>' : '<i class="ms-pp" aria-hidden="true">' + esc(pc(p.p)) + '</i>') + '</span>';
        return i === n ? '<button type="button" class="ms-plate next" data-ms="do" data-k="meal" aria-label="' + esc(L('Add food photo ' + (i + 1), 'Essensfoto ' + (i + 1) + ' hinzufügen', 'Añadir foto de comida ' + (i + 1))) + '">' + IC.meal + '</button>'
            : '<span class="ms-plate" aria-hidden="true">' + IC.plate + '</span>';
    }
    function threeHTML(v) {
        const p = v.parts, t = v.things, n = Math.min(C.PLATES, p.meals), last3 = v.plates.slice(-C.PLATES), all = t.done === C.THINGS.length, x = photoXp();
        const plates = Array.from({ length: C.PLATES }, (_, i) => plateHTML(i < n ? last3[i] || { t: '', pic: '' } : null, i, n)).join('');
        const eat = '<li class="ms-t ms-eat' + (t.eat >= 1 ? ' on' : '') + '" data-part="eat">' + head('eat', p.meals > C.PLATES ? L(p.meals + ' photos', p.meals + ' Fotos', p.meals + ' fotos') : L(n + ' of 3 photos', n + ' von 3 Fotos', n + ' de 3 fotos'), t.eat >= 1) +
            '<div class="ms-plates">' + plates + '</div>' + foodBar(x) +
            '<button type="button" class="ms-pri" data-ms="do" data-k="meal">' + IC.meal + '<span>' + esc(member() ? L('Post my food', 'Essen posten', 'Publicar mi comida') : L('Photograph my food', 'Essen fotografieren', 'Fotografiar mi comida')) + '</span>' + photoChip(x) + '</button>' + noteHTML() + '</li>';
        const mm = Math.min(p.moveMin, C.MOVE_MIN);
        const move = '<li class="ms-t ms-mv' + (t.move >= 1 ? ' on' : '') + '" data-part="move">' + head('move', '', t.move >= 1) +
            '<p class="ms-big">' + (t.move >= 1 ? L(fmt(p.moveMin) + ' minutes', fmt(p.moveMin) + ' Minuten', fmt(p.moveMin) + ' minutos') : L(fmt(p.moveMin) + ' of 20 min', fmt(p.moveMin) + ' von 20 Min.', fmt(p.moveMin) + ' de 20 min')) + '</p>' +
            '<span class="ms-bar1" aria-hidden="true"><i style="width:' + Math.round(100 * mm / C.MOVE_MIN) + '%"></i></span>' +
            '<button type="button" class="ms-btn" data-ms="do" data-k="move"><span>' + esc(L('Start', 'Los', 'Empezar')) + '</span>' + chip(moveXp()) + '</button></li>';
        return '<h2 class="ms-h">' + esc(all ? L('Both things done today!', 'Beides für heute geschafft!', '¡Las 2 cosas de hoy, hechas!') : L('2 things for today', '2 Dinge für heute', '2 cosas para hoy')) + '</h2><ul class="ms-three">' + eat + move + '</ul>';
    }

    /* 3. the week as a sticker chart: a row for each thing, a box for each day, filled as far as the thing was done (a tick = all of it) */
    const cellHTML = (x, k) => { const v = x.things ? x.things[k] : 0, full = v >= 1; return '<span class="ms-c' + (full ? ' full' : '') + (x.today ? ' today' : '') + (x.future || x.before ? ' fut' : '') + '">' + (v > 0 && !full ? '<i style="height:' + Math.max(18, Math.round(v * 100)) + '%"></i>' : '') + (full ? IC.check : '') + '</span>'; };
    function sums(t, a) {
        const s = [L(fmt(t.meals) + (t.meals === 1 ? ' food photo' : ' food photos'), fmt(t.meals) + (t.meals === 1 ? ' Essensfoto' : ' Essensfotos'), fmt(t.meals) + (t.meals === 1 ? ' foto de comida' : ' fotos de comida')),
            L(fmt(t.moveMin) + ' minutes moved', fmt(t.moveMin) + ' Minuten bewegt', fmt(t.moveMin) + ' minutos de movimiento')];
        if (t.streak > 1) s.push(L(t.streak + ' days in a row with a photo', t.streak + ' Tage in Folge mit Foto', t.streak + ' días seguidos con foto'));
        return '<p class="ms-sum">' + s.map(x => '<span>' + esc(x) + '</span>').join('') + '</p>' + (a || '');
    }
    function weekHTML(v) {
        const wd = v.days.map((x, i) => '<span class="' + (x.today ? 'today' : '') + '">' + esc(wdShort(i).slice(0, 2)) + '</span>').join('');
        const rows = C.THINGS.map(k => {
            const n = v.days.filter(x => x.things && x.things[k] >= 1).length;
            return '<div class="ms-sr" role="img" aria-label="' + esc(NAME[k]() + ': ' + L(n + (n === 1 ? ' day' : ' days') + ' done this week', n + (n === 1 ? ' Tag' : ' Tage') + ' geschafft diese Woche', n + (n === 1 ? ' día hecho' : ' días hechos') + ' esta semana')) + '"><b aria-hidden="true">' + IC[PIC[k]] + '</b>' + v.days.map(x => cellHTML(x, k)).join('') + '</div>';
        }).join('');
        return '<div class="ms-stick"><div class="ms-sr ms-sd" aria-hidden="true"><b></b>' + wd + '</div>' + rows + '</div>' + sums(v.tiles);
    }
    function monthHTML(d, v) {
        let cells = '';
        for (let i = 0; i < v.lead; i++) cells += '<span class="ms-cal-x" aria-hidden="true"></span>';
        for (const x of v.days) {
            const n = new Date(x.t).getDate(), t = x.things, sum = t ? t.sum : 0, full = !!t && t.done === C.THINGS.length;
            cells += '<span class="ms-cal' + (full ? ' full' : '') + (x.today ? ' today' : '') + (x.future || x.before ? ' fut' : '') + '" role="img" aria-label="' + esc(dateLong(x.t) + ': ' + (t ? L(t.done + ' of 2 done', t.done + ' von 2 geschafft', t.done + ' de 2 hechas') : L('nothing yet', 'noch nichts', 'aún nada'))) + '">' +
                (sum > 0 && !full ? '<i style="height:' + Math.max(12, Math.round(sum / C.THINGS.length * 100)) + '%"></i>' : '') + '<b aria-hidden="true">' + n + '</b></span>';
        }
        const wd = []; for (let i = 0; i < 7; i++) wd.push('<span>' + esc(wdShort(i).slice(0, 2)) + '</span>');
        return '<div class="ms-cal-h" aria-hidden="true">' + wd.join('') + '</div><div class="ms-calg">' + cells + '</div>' +
            sums(v.tiles, '<p class="ms-fine">' + esc(L('The fuller a box, the more you did that day.', 'Je voller ein Kästchen, desto mehr hast du an dem Tag gemacht.', 'Cuanto más llena la casilla, más hiciste ese día.')) + '</p>') +
            '<p class="ms-pred">' + esc(predText(C.predict(d, Date.now()))) + '</p>';
    }
    function noteHTML() {
        if (!note || note.until < Date.now()) return '<p class="ms-status" role="status"></p>';
        return '<p class="ms-status on" role="status"><span>' + esc(note.t) + '</span></p>';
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
    /* 1 Jan 2027 (the owner: exactly three tabs, Today, Kitchen and Gym): the cycle is a page of Today; its door is the last box here, only for who uses it */
    function cycleHTML() {
        let on = false; try { on = !!(W.LowiCycleWidget && W.LowiCycleWidget.canShow()); } catch (e) { }
        return on ? '<button type="button" class="ms-cyc" data-ms="cycle"><span class="ms-cyt"><b>' + esc(L('My cycle', 'Mein Zyklus', 'Mi ciclo')) + '</b><span>' + esc(L('Your days and what does you good', 'Deine Tage und was dir guttut', 'Tus días y lo que te sienta bien')) + '</span></span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' : '';
    }
    function html() {
        const d = data(), now = Date.now();
        const seg = [['w', L('My week', 'Meine Woche', 'Mi semana')], ['m', L('My month', 'Mein Monat', 'Mi mes')]]
            .map(([k, t]) => '<button type="button" role="tab" class="ms-sg' + (view === k ? ' on' : '') + '" data-ms="view" data-v="' + k + '" aria-selected="' + (view === k) + '">' + esc(t) + '</button>').join('');
        /* 2 Jan 2027: the invite code stands first until it is put away (invite.js) */
        return (W.LowiOneDoor && W.LowiOneDoor.safBox ? W.LowiOneDoor.safBox() : '') /* iPhone outside Safari, 2 Jan 2027 */ + '<div class="ms-day">' + xpHTML() + threeHTML(C.dayView(d, now)) + '</div>' +
            '<section class="ms-past"><div class="ms-seg" role="tablist" aria-label="' + esc(L('Show the week or the month', 'Woche oder Monat zeigen', 'Ver la semana o el mes')) + '">' + seg + '</div>' +
            '<div class="ms-view ms-v-' + view + '">' + (view === 'm' ? monthHTML(d, C.monthView(d, now)) : weekHTML(C.weekView(d, now))) + '</div></section>' +
            /* a word from another room (say()): the last thing in the room, held just above the tab bar while it shows (my-stats.css) */
            cycleHTML() +
            (top && top.until > now ? '<p class="ms-status ms-top-note on" role="status"><span>' + esc(top.t) + '</span></p>' : '');
    }

    /* ---------- mounting (the frame calls mount(box) after every paint; the room fills the box) ---------- */
    const slot = () => '<section class="ms" data-ms-slot data-noi18n aria-label="' + esc(L('Today', 'Heute', 'Hoy')) + '"></section>';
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
        last = h; host.innerHTML = h; host.setAttribute('aria-label', L('Today', 'Heute', 'Hoy'));
        if (keep && keep[0]) try { const q = '[data-ms="' + keep[0] + '"]', b = (keep[1] && (host.querySelector(q + '[data-k="' + keep[1] + '"]') || host.querySelector(q + '[data-v="' + keep[1] + '"]'))) || host.querySelector(q) || host.querySelector('.ms-pri'); if (b) b.focus({ preventScroll: true }); } catch (e) { }
    }
    /* key: the switch was used from the keyboard (or a screen reader), so the focus stays on it after the redraw */
    function setView(v, key) {
        if (!/^[wm]$/.test(v) || v === view) return;
        view = v; paint();
        if (key) try { const b = host && host.querySelector('.ms-sg.on'); if (b) b.focus({ preventScroll: true }); } catch (e) { }
    }
    function onClick(e) {
        const b = e.target.closest('[data-ms]'); if (!b || !host || !host.contains(b)) return;
        const a = b.dataset.ms;
        if (a === 'view') return setView(b.dataset.v, e.detail === 0);
        if (a === 'xp') { try { W.LowiRanking.openXp(b); } catch (x) { } return; }
        if (a === 'do') return act(b.dataset.k);
        if (a === 'cycle') return room('cycle');
    }
    /* 25 Dec 2026: a word from another room that sent the person here (the Cycle room after "Hide the Cycle page": before, the
       frame jumped to Today without a word). One note held above the tab bar, in every view, gone after 12 seconds. */
    let top = null, topT = 0;
    function say(t) { if (!t) return false; top = { t: String(t), until: Date.now() + 12000 }; clearTimeout(topT); topT = setTimeout(() => { top = null; paint(); }, 12100); paint(); return true; }
    function tell(t) { note = { t, until: Date.now() + 6000 }; clearTimeout(noteT); noteT = setTimeout(() => { note = null; paint(); }, 6100); }
    /* another room of the same interface (Workout): the frame's own switch, so Back and the remembered room stay its job */
    function room(k) {
        const ward = W.LowiWardV3;
        /* the frame (redesign-ward.js): focus(k) switches the room; it knows 'workout' and 'kitchen' by these names */
        try { if (ward && typeof ward.focus === 'function') { ward.focus(k); return true; } } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:w3-room', { detail: { room: k } })); } catch (e) { }
        return false;
    }
    /* a food photo goes where people see it: the Community opens with its camera (the same tap, so the phone allows it); the photo is
       also your meal there (community-chat.js logChatMeal). Without an account: the camera sheet, which keeps the meal on this phone. */
    function community() {
        const t = D.querySelector('#rdDock [data-rd="foryou"]'), cm = W.LowiCommunity;
        if (!t || !cm || typeof cm.pickPhoto !== 'function') return false;
        t.click();
        const go = n => { if (D.getElementById('cmPhotoFile')) { cm.pickPhoto(); return; } if (n > 0) setTimeout(() => go(n - 1), 60); };
        go(12); return true;
    }
    /* every button does what its words say, through the app's own tested paths */
    function act(k) {
        if (k === 'meal') {
            try { if (member() && community()) return true; } catch (e) { }
            try { if (W.LowiCamSheet && W.LowiCamSheet.open) { W.LowiCamSheet.open(); return true; } } catch (e) { }
            tell(L('The camera could not open. Try again.', 'Die Kamera ließ sich nicht öffnen. Versuch es noch einmal.', 'No se pudo abrir la cámara. Inténtalo otra vez.')); paint(); return false;
        }
        if (k === 'move') return room('workout');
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
    ['lowi:meal-logged', 'lowi:meal-removed', 'lowi:state', 'lowi:kitchen', 'lowi:move', 'lowi:mirror-done', 'lowi:reward', 'focus'].forEach(n => W.addEventListener(n, again));
    D.addEventListener('visibilitychange', () => { if (!D.hidden) again(); });
    D.addEventListener('lowi:lang', () => { last = ''; again(); });
    W.LowiMyStats = { mount, slot, paint, act, note: say, view: v => { if (v) setView(v, false); return view; }, state: () => ({ view, mounted: !!(host && host.isConnected) }), data, _html: html, _markFy: markFy };
    /* the widget room may already be open when this file arrives */
    try { const b = D.querySelector('#rdWard3 [data-ms-slot]'); if (b && b.parentNode) mount(b.parentNode); } catch (e) { }
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
