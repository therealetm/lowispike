/* my-stats.js: "My days", the self-care stats at the top of the widget room (20 Dec 2026). The maths is my-stats-core.js.
   The owner: "Like a stats view how good they've been treating themselves. You know. Like the steps app." and "I want someone to
   enter my app and within a month get healthier". The Steps app's shape in our teal look and our words:
     D  one big ring "Today": the day's self-care score of 100, the five things that make it, the tiles, this week's line
     W  this week's average with the change against last week, 7 bars with numbers, the tiles, the last 8 weeks
     M  this month as small rings per day (best days filled, with a star), the tiles, the last 6 months
   Under every view one sentence: the goal (the weight goal from Weight journey, else most plates insulin-friendly: an average plate
   of 80 %) and "At this pace: about <date>", from the person's own last 28 days; never a promise. In the first month a small
   "Day N of your first month" line with today's three checks (a photographed plate, something bought, an idea from For You), each
   a tap to that place. Share makes a clean picture of the week.
   Lives only in the widget room (redesign-ward.js calls mount(body) after each paint). Never on Home. No XP, nothing sent anywhere.
   Stores one thing of its own, on this phone only: lowi.mystats.fy.v1 = {'YYYY-MM-DD': 1} the days a For You idea stayed on screen
   for a few seconds (the For You check). API: window.LowiMyStats = { mount(body), slot(), view(v), state(), data(), shareCard() } */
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
    const IC = {
        share: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    };
    const DAYS = [['M', 'T', 'W', 'T', 'F', 'S', 'S'], ['M', 'D', 'M', 'D', 'F', 'S', 'S'], ['L', 'M', 'X', 'J', 'V', 'S', 'D']];
    const monShort = t => { try { return new Date(t).toLocaleDateString(LANGS[li()], { month: 'short' }).replace('.', '').toUpperCase(); } catch (e) { return ''; } };
    const dateLong = t => { try { return new Date(t).toLocaleDateString(LANGS[li()], { day: 'numeric', month: 'long' }).replace(/ /g, '\u00a0'); } catch (e) { return ''; } };   /* one piece: '8. Februar' never breaks */
    function ring(score, size, stroke) {
        const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, score)) / 100;
        return '<svg class="ms-rsvg" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ms-rbg" stroke-width="' + stroke + '"/>' +
            (f > 0 ? '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ms-rfg" stroke-width="' + stroke + '" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' : '') + '</svg>';
    }
    /* a smooth line (Catmull-Rom as cubic curves) through the points that have a value; the last one gets the open dot */
    function lineSVG(points, labels, opts) {
        opts = opts || {};
        const w = 320, h = 92, top = 22, bot = 10, n = points.length, x = i => 14 + i * (w - 28) / Math.max(1, n - 1), y = v => top + (1 - v / 100) * (h - top - bot);
        const pts = points.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
        let path = '';
        if (pts.length) {
            path = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
            for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
                const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
                path += ' C' + c1.map(v => v.toFixed(1)).join(' ') + ' ' + c2.map(v => v.toFixed(1)).join(' ') + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
            }
        }
        const grid = points.map((v, i) => '<line x1="' + x(i).toFixed(1) + '" x2="' + x(i).toFixed(1) + '" y1="' + top + '" y2="' + (h - bot) + '" class="ms-lgrid"/>').join('');
        const goal = opts.goal != null ? '<line x1="8" x2="' + (w - 8) + '" y1="' + y(opts.goal).toFixed(1) + '" y2="' + y(opts.goal).toFixed(1) + '" class="ms-lgoal"/>' : '';
        const lab = labels.map((t, i) => t ? '<text x="' + x(i).toFixed(1) + '" y="12" class="ms-ltx' + (opts.hi === i ? ' on' : '') + '">' + esc(t) + '</text>' : '').join('');
        const area = pts.length > 1 ? '<path d="' + path + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - bot) + ' L' + pts[0][0].toFixed(1) + ' ' + (h - bot) + 'Z" class="ms-larea"/>' : '';
        const dots = opts.dots ? pts.map(p => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" class="ms-ldot"/>').join('') : '';
        const end = pts.length ? '<circle cx="' + pts[pts.length - 1][0].toFixed(1) + '" cy="' + pts[pts.length - 1][1].toFixed(1) + '" r="5.5" class="ms-lend"/>' : '';
        return '<svg class="ms-lsvg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="msLg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eead4" stop-opacity=".32"/><stop offset="1" stop-color="#5eead4" stop-opacity="0"/></linearGradient></defs>' +
            grid + goal + lab + area + (path ? '<path d="' + path + '" class="ms-lpath"/>' : '') + dots + end + '</svg>';
    }
    function tilesHTML(t) {
        const cell = (k, v, lab, sr) => '<div class="ms-tile ms-t-' + k + '" role="img" aria-label="' + esc(sr) + '"><b>' + v + '</b><small aria-hidden="true">' + esc(lab) + '</small></div>';
        return '<div class="ms-tiles">' +
            cell('streak', '<i aria-hidden="true">🔥</i>' + t.streak, L('Streak', 'Serie', 'Racha'), L(t.streak + ' days in a row with a photographed plate', t.streak + ' Tage in Folge mit fotografiertem Teller', t.streak + ' días seguidos con un plato fotografiado')) +
            cell('meals', '<i aria-hidden="true">📷</i>' + t.meals, L('Plates', 'Teller', 'Platos'), L(t.meals + ' plates photographed', t.meals + ' Teller fotografiert', t.meals + ' platos fotografiados')) +
            cell('pct', t.avgPct == null ? '–' : t.avgPct + '<span>%</span>', L('Avg plate', 'Ø Teller', 'Media plato'), t.avgPct == null ? L('No plate score yet', 'Noch kein Teller-Wert', 'Aún sin nota de plato') : L('Average plate ' + t.avgPct + ' percent insulin-friendly', 'Teller im Schnitt ' + t.avgPct + ' Prozent insulinfreundlich', 'Plato medio ' + t.avgPct + ' por ciento amable con la insulina')) +
            cell('water', '<i aria-hidden="true">💧</i>' + fmt(t.water), L('Cups', 'Gläser', 'Vasos'), L(t.water + ' cups of water', t.water + ' Gläser Wasser', t.water + ' vasos de agua')) +
            cell('move', '<i aria-hidden="true">🏃</i>' + fmt(t.moveMin), L('Move min', 'Bewegung Min', 'Min moverse'), L(t.moveMin + ' minutes moved', t.moveMin + ' Minuten bewegt', t.moveMin + ' minutos de movimiento')) +
            '</div>';
    }
    function partsHTML(p) {
        const it = (on, sym, sr) => '<span class="ms-part' + (on ? ' on' : '') + '" role="img" aria-label="' + esc(sr + ': ' + (on ? L('done', 'erledigt', 'hecho') : L('not yet', 'noch nicht', 'aún no'))) + '">' + sym + '</span>';
        return '<div class="ms-parts">' + it(p.meals > 0, '📷', L('Plate photographed', 'Teller fotografiert', 'Plato fotografiado')) + it(p.water >= C.WATER, '💧', L('6 cups of water', '6 Gläser Wasser', '6 vasos de agua')) +
            it(p.moveMin >= C.MOVE_MIN, '🏃', L('20 minutes moved', '20 Minuten bewegt', '20 minutos de movimiento')) + it(p.fast, '⏳', L('Fasting window kept', 'Fastenfenster gehalten', 'Ventana de ayuno cumplida')) + it(p.shop, '🛒', L('Shopping done', 'Eingekauft', 'Compra hecha')) + '</div>';
    }
    function dayHTML(d, v) {
        const todayI = v.week.findIndex(x => x.today);
        return '<div class="ms-ringbox" role="img" aria-label="' + esc(L('Today: self-care ' + v.score + ' of 100', 'Heute: Selbstfürsorge ' + v.score + ' von 100', 'Hoy: autocuidado ' + v.score + ' de 100')) + '">' + ring(v.score, 200, 16) +
            '<div class="ms-rin" aria-hidden="true"><span class="ms-rday">' + esc(L('Today', 'Heute', 'Hoy')) + '</span><b class="ms-rnum">' + v.score + '</b><span class="ms-rof">' + esc(L('of 100 self-care', 'von 100 Selbstfürsorge', 'de 100 autocuidado')) + '</span></div></div>' +
            partsHTML(v.parts) + tilesHTML(v.tiles) +
            '<div class="ms-line">' + lineSVG(v.week.map(x => x.score), DAYS[li()], { hi: todayI }) + '</div>';
    }
    function weekHTML(d, v) {
        const max = 100, todayI = v.days.findIndex(x => x.today);
        const arrow = v.delta == null ? '' : '<i class="ms-arr ' + (v.delta > 0 ? 'up' : v.delta < 0 ? 'down' : 'same') + '">' + (v.delta > 0 ? '↑' : v.delta < 0 ? '↓' : '→') + '</i>';
        const chipSr = v.delta == null ? '' : v.delta > 0 ? L(v.delta + ' more than last week', v.delta + ' mehr als letzte Woche', v.delta + ' más que la semana pasada') : v.delta < 0 ? L(-v.delta + ' less than last week', -v.delta + ' weniger als letzte Woche', -v.delta + ' menos que la semana pasada') : L('Same as last week', 'Wie letzte Woche', 'Igual que la semana pasada');
        const bars = v.days.map((x, i) => '<div class="ms-bar' + (x.today ? ' today' : '') + (x.future ? ' fut' : '') + (x.before ? ' pre' : '') + '" role="img" aria-label="' + esc(DAYS[li()][i] + ': ' + (x.score == null ? '–' : x.score)) + '"><span class="ms-bn" aria-hidden="true">' + (x.score == null || x.future ? '' : x.score) + '</span><span class="ms-bt"><span class="ms-bf" style="height:' + (x.score == null ? 0 : Math.max(x.score ? 8 : 0, x.score / max * 100)) + '%"></span></span><span class="ms-bd" aria-hidden="true">' + DAYS[li()][i] + '</span></div>').join('');
        return '<div class="ms-head"><div><small>' + esc(L('This week', 'Diese Woche', 'Esta semana')) + '</small><b>' + (v.avg == null ? '–' : v.avg) + '<span>/100</span></b></div>' +
            (v.last != null ? '<span class="ms-chip" role="img" aria-label="' + esc(L('Last week', 'Letzte Woche', 'Semana pasada') + ' ' + v.last + (chipSr && v.avg != null ? ', ' + chipSr : '')) + '"><span aria-hidden="true">' + esc(L('Last week', 'Vorwoche', 'Sem. pasada')) + ' ' + v.last + '</span>' + arrow + '</span>' : '') + '</div>' +
            '<div class="ms-bars">' + bars + '</div>' + tilesHTML(v.tiles) +
            '<div class="ms-line">' + lineSVG(v.weeks.map(x => x.score), v.weeks.map((x, i) => { const m = new Date(x.t).getMonth(); return i === 0 || new Date(v.weeks[i - 1].t).getMonth() !== m ? monShort(x.t) : ''; }), { dots: true }) + '</div>';
    }
    function monthHTML(d, v) {
        const title = (() => { try { return new Date(v.t).toLocaleDateString(LANGS[li()], { month: 'long', year: 'numeric' }); } catch (e) { return ''; } })();
        let cells = '';
        for (let i = 0; i < v.lead; i++) cells += '<span class="ms-cal-x" aria-hidden="true"></span>';
        for (const x of v.days) {
            const n = new Date(x.t).getDate(), s = x.score;
            cells += '<span class="ms-cal' + (x.best ? ' best' : '') + (x.today ? ' today' : '') + (x.future || x.before ? ' fut' : '') + '" role="img" aria-label="' + esc(dateLong(x.t) + ': ' + (s == null ? '–' : s)) + (x.best ? esc(', ' + L('a best day', 'ein bester Tag', 'un gran día')) : '') + '">' +
                (x.best || s == null ? '' : ring(s, 40, 4)) + '<b aria-hidden="true">' + n + '</b>' + (x.best ? '<i aria-hidden="true">★</i>' : '') + '</span>';
        }
        return '<div class="ms-head"><div><small>' + esc(title) + '</small><b>' + (v.avg == null ? '–' : v.avg) + '<span>/100</span></b></div>' +
            '<span class="ms-chip" role="img" aria-label="' + esc(L(v.best + ' best days', v.best + ' beste Tage', v.best + ' grandes días')) + '"><span aria-hidden="true">★ ' + v.best + '</span></span></div>' +
            '<div class="ms-cal-h" aria-hidden="true">' + DAYS[li()].map(x => '<span>' + x + '</span>').join('') + '</div><div class="ms-calg">' + cells + '</div>' + tilesHTML(v.tiles) +
            '<div class="ms-line">' + lineSVG(v.months.map(x => x.score), v.months.map(x => monShort(x.t)), { dots: true }) + '</div>';
    }
    /* the one sentence of the estimate */
    function predText(p) {
        if (p.kind === 'weight') {
            const u = p.unit === 'lb' ? 'lb' : 'kg', g = Math.round((p.unit === 'lb' ? p.goalKg / 0.45359237 : p.goalKg) * 10) / 10, goal = L('Your goal: ' + fmt(g) + ' ' + u + '.', 'Dein Ziel: ' + fmt(g) + ' ' + u + '.', 'Tu meta: ' + fmt(g) + ' ' + u + '.');
            if (p.state === 'need') return goal + ' ' + L('Weigh in on a few days this week and I can estimate it.', 'Wieg dich an ein paar Tagen diese Woche, dann kann ich es schätzen.', 'Pésate unos días esta semana y podré estimarlo.');
            if (p.state === 'reached') return goal + ' ' + L('You are there. Well done.', 'Du bist da. Stark.', 'Ya llegaste. Bien hecho.');
            if (p.state === 'flat') return goal + ' ' + L('No clear trend yet. Keep photographing your plates.', 'Noch kein klarer Trend. Fotografier weiter deine Teller.', 'Aún sin tendencia clara. Sigue fotografiando tus platos.');
            if (p.state === 'far') return goal + ' ' + L('At this pace: more than two years.', 'In diesem Tempo: mehr als zwei Jahre.', 'A este ritmo: más de dos años.');
            return goal + ' ' + L('At this pace: about ', 'In diesem Tempo: etwa ', 'A este ritmo: hacia el ') + dateLong(p.at) + '.';
        }
        const goal = L('Your goal: most plates insulin-friendly (80\u00a0%).', 'Dein Ziel: die meisten Teller insulinfreundlich (80\u00a0%).', 'Tu meta: la mayoría de platos amables con la insulina (80\u00a0%).');
        if (p.state === 'need') return goal + ' ' + L('Photograph 7 days of meals and I can estimate it.', 'Fotografier 7 Tage lang dein Essen, dann kann ich es schätzen.', 'Fotografía 7 días de comidas y podré estimarlo.') + (p.have ? ' (' + p.have + '/7)' : '');
        if (p.state === 'reached') return goal + ' ' + L('You are there: ' + p.now + '\u00a0% lately.', 'Du bist da: zuletzt ' + p.now + '\u00a0%.', 'Ya llegaste: ' + p.now + '\u00a0% últimamente.');
        if (p.state === 'flat') return goal + ' ' + L('Steady at ' + p.now + '\u00a0%. One better plate a day moves it.', 'Stabil bei ' + p.now + '\u00a0%. Ein besserer Teller am Tag bringt es voran.', 'Estable en ' + p.now + '\u00a0%. Un plato mejor al día lo mueve.');
        if (p.state === 'far') return goal + ' ' + L('At this pace: more than a year.', 'In diesem Tempo: mehr als ein Jahr.', 'A este ritmo: más de un año.');
        return goal + ' ' + L('At this pace: about ', 'In diesem Tempo: etwa ', 'A este ritmo: hacia el ') + dateLong(p.at) + '.';
    }
    function firstHTML(f) {
        if (!f) return '';
        const chk = (k, on, sym, t) => '<button type="button" class="ms-chk' + (on ? ' on' : '') + '" data-ms="go" data-k="' + k + '" aria-pressed="' + on + '"><span class="ms-ck" aria-hidden="true">' + (on ? '✓' : sym) + '</span><span>' + esc(t) + '</span></button>';
        return '<div class="ms-first"><p class="ms-fday">' + esc(L('Day ' + f.day + ' of your first month', 'Tag ' + f.day + ' deines ersten Monats', 'Día ' + f.day + ' de tu primer mes')) + '</p><div class="ms-chks">' +
            chk('photo', f.checks.photo, '📷', L('Photograph your meal', 'Essen fotografieren', 'Fotografía tu comida')) +
            chk('shop', f.checks.shop, '🛒', L('Buy from your list', 'Von der Liste kaufen', 'Compra de tu lista')) +
            chk('fy', f.checks.fy, '💡', L('An idea from For You', 'Eine Idee aus For You', 'Una idea de For You')) + '</div></div>';
    }
    function html() {
        const d = data(), now = Date.now();
        const seg = [['d', 'D', L('Day', 'Tag', 'Día')], ['w', 'W', L('Week', 'Woche', 'Semana')], ['m', 'M', L('Month', 'Monat', 'Mes')]]
            .map(([k, t, sr]) => '<button type="button" role="tab" class="ms-sg' + (view === k ? ' on' : '') + '" data-ms="view" data-v="' + k + '" aria-selected="' + (view === k) + '" aria-label="' + esc(sr) + '">' + t + '</button>').join('');
        const body = view === 'w' ? weekHTML(d, C.weekView(d, now)) : view === 'm' ? monthHTML(d, C.monthView(d, now)) : dayHTML(d, C.dayView(d, now));
        return '<header class="ms-top"><h2 class="ms-title">' + esc(L('My days', 'Meine Tage', 'Mis días')) + '</h2><div class="ms-seg" role="tablist" aria-label="' + esc(L('Day, week or month', 'Tag, Woche oder Monat', 'Día, semana o mes')) + '">' + seg + '</div>' +
            '<button type="button" class="ms-share" data-ms="share" aria-label="' + esc(L('Share my week as a picture', 'Meine Woche als Bild teilen', 'Compartir mi semana como imagen')) + '">' + IC.share + '</button></header>' +
            firstHTML(C.firstMonth(d, now)) + '<div class="ms-view ms-v-' + view + '">' + body + '</div>' +
            '<p class="ms-pred"><span aria-hidden="true">🎯</span> ' + esc(predText(C.predict(d, now))) + '</p>';
    }

    /* ---------- mounting (redesign-ward.js calls mount(body) after every paint) ---------- */
    const slot = () => '<section class="ms" data-ms-slot data-noi18n aria-label="' + esc(L('My days', 'Meine Tage', 'Mis días')) + '"></section>';
    let host = null;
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
        if (h === last && host.childElementCount) return;   /* the same picture: nothing is redrawn, the tiles keep their scroll */
        const sx = host.querySelector('.ms-tiles'), x = sx ? sx.scrollLeft : 0;
        last = h; host.innerHTML = h; host.setAttribute('aria-label', L('My days', 'Meine Tage', 'Mis días'));
        const t = host.querySelector('.ms-tiles'); if (t && x) t.scrollLeft = x;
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
        if (a === 'go') return go(b.dataset.k);
    }
    /* each first-month check goes to its place */
    function go(k) {
        const ward = W.LowiWardV3;
        if (k === 'photo') {
            /* the widget room places a full page that appears within 1.5 s of a tap in one of its widgets under that widget
               (redesign-ward.js adopt()); the camera is a sheet over everything, so it waits until that moment has passed */
            const wait = Math.max(0, 1600 - (Date.now() - gridTap));
            const open = () => { try { if (W.LowiCamSheet && W.LowiCamSheet.open) W.LowiCamSheet.open(); } catch (e) { } };
            if (wait) setTimeout(open, wait); else open();
            return;
        }
        if (k === 'shop') {
            const sec = D.querySelector('#rdWard3 [data-w3="kitchen"]');
            try { if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } catch (e) { }
            setTimeout(() => { try { if (W.LowiKitchen && W.LowiKitchen.sheet) W.LowiKitchen.sheet('list'); } catch (e) { } }, 250);
            return;
        }
        if (k === 'fy') {
            try { if (ward && ward.isOpen && ward.isOpen()) ward.show(false); } catch (e) { }
            try { if (W.LowiHost && W.LowiHost.go) W.LowiHost.go('foryou'); } catch (e) { }
            setTimeout(() => { const t = D.querySelector('.rm-tabs .rm-tab[data-rm="fy"]'); if (t && t.getAttribute('aria-selected') !== 'true') t.click(); }, 350);
        }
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
        g.fillStyle = 'rgba(255,255,255,.6)'; g.font = font('600', 44); g.fillText('/100 ' + L('self-care', 'Selbstfürsorge', 'autocuidado'), 96 + wNum, 310);
        if (v.delta != null) { g.fillStyle = v.delta >= 0 ? '#5eead4' : '#fbbf24'; g.font = font('700', 40); g.fillText((v.delta > 0 ? '↑ +' : v.delta < 0 ? '↓ ' : '→ ') + v.delta + ' ' + L('vs last week', 'zur Vorwoche', 'vs. semana pasada'), 80, 380); }
        const bx = 80, bw = 920, top = 450, hgt = 420, gap = 22, cw = (bw - gap * 6) / 7;
        v.days.forEach((x, i) => {
            const X = bx + i * (cw + gap); g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, X, top, cw, hgt, cw / 2); g.fill();
            if (x.score) { const hh = Math.max(cw, x.score / 100 * hgt); const gr = g.createLinearGradient(0, top + hgt - hh, 0, top + hgt); gr.addColorStop(0, '#7af0dd'); gr.addColorStop(1, '#2bb5a6'); g.fillStyle = gr; rr(g, X, top + hgt - hh, cw, hh, cw / 2); g.fill();
                g.fillStyle = '#fff'; g.font = font('700', 34); g.textAlign = 'center'; g.fillText(String(x.score), X + cw / 2, top + hgt - hh - 16); }
            g.fillStyle = x.today ? '#fff' : 'rgba(255,255,255,.55)'; g.font = font('700', 34); g.textAlign = 'center'; g.fillText(DAYS[li()][i], X + cw / 2, top + hgt + 56);
        });
        const t = v.tiles, tl = [['🔥 ' + t.streak, L('Streak', 'Serie', 'Racha')], ['📷 ' + t.meals, L('Plates', 'Teller', 'Platos')], [(t.avgPct == null ? '–' : t.avgPct + '%'), L('Avg plate', 'Ø Teller', 'Media plato')], ['💧 ' + t.water, L('Cups', 'Gläser', 'Vasos')], ['🏃 ' + t.moveMin, L('Move min', 'Bewegung Min', 'Min moverse')]];
        const tw = (920 - 4 * 16) / 5;
        tl.forEach((c, i) => { const X = 80 + i * (tw + 16), Y = 990; g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, X, Y, tw, 150, 30); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = font('700', 40); g.fillText(c[0], X + tw / 2, Y + 70); g.fillStyle = 'rgba(255,255,255,.6)'; g.font = font('600', 26); g.fillText(c[1], X + tw / 2, Y + 115); });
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

    /* Back is one step: the camera opened from the first-month check closes, the widget room stays (its own Escape, read in the
       capture phase on document, would close the widget room in the same press). Read before it: window, capture. */
    let backN = 0, gridTap = 0;
    D.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#rdWard3 .w3-grid>*')) gridTap = Date.now(); }, true);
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
    ['lowi:meal-logged', 'lowi:meal-removed', 'lowi:water', 'lowi:state', 'lowi:fast', 'lowi:kitchen'].forEach(n => W.addEventListener(n, again));
    D.addEventListener('lowi:lang', () => { last = ''; again(); });
    W.LowiMyStats = { mount, slot, paint, view: v => { if (v) setView(v, false); return view; }, state: () => ({ view, mounted: !!(host && host.isConnected) }), data, shareCard, _html: html, _markFy: markFy };
    /* the widget room may already be open when this file arrives */
    try { const b = D.querySelector('#rdWard3.on .w3-body'); if (b) mount(b); } catch (e) { }
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
