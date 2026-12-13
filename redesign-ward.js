/* LOWiSPIKE redesign, Phase 4 done properly (11 Dec 2026): the widget wardrobe works IN PLACE (Mockup 2 + brief).
   Swipe down on Home (or "+") drops it in: Settings on top, then iOS-style widgets that DO the thing right here,
   without opening the old pages: feelings check-in, water (+ undo), fasting start/stop + goal, sleep hours, Move
   (chair, bed, seated, walk -> the existing workout player), shopping list (add, bought, remove), cookbook (read a
   saved recipe), Library (own videos play here, creators' videos open on their platform as before), Kitchen
   (fridge at a glance, cooking game) and Creator (the Studio app).
   Reuses the tested paths only: doCheckin, LowiSpirit.water, LowiHomeBloomsV2.undoWater, LowiFastDoor.start/end/setGoal,
   LowiSleepDoor.entry/setHours/_week, the [data-mv="quick"] workout start, LowiKitchen.listAdd/listBought/listRemove,
   LowiBook.list, FYV.urlFor / LowiFyEmbed.openOut. Nothing new is stored.
   Switch: lowi.redesign.ward (default on), ?rdward=0 turns it off and the Phase 2 wardrobe (redesign-p2.js) comes back.
   API: window.LowiWardV3 = { on, show(v), isOpen, paint } */
(function () {
    'use strict';
    const W = typeof window !== 'undefined' ? window : null, D = typeof document !== 'undefined' ? document : null;
    if (!W || !D || W.LowiWardV3) return;
    const H = D.documentElement;
    const flag = (() => {
        try { const q = new URLSearchParams(location.search).get('rdward'); if (q === '0' || q === '1') { localStorage.setItem('lowi.redesign.ward', q); } return localStorage.getItem('lowi.redesign.ward') !== '0'; } catch (e) { return true; }
    })();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const li = () => { try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || H.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; } catch (e) { return 0; } };
    const L = (en, de, es) => [en, de, es][li()];
    const pad = n => (n < 10 ? '0' : '') + n;
    const dayKey = t => { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    const hm = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ':' + pad(m % 60); };
    const tryv = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
    const call = (o, f, ...a) => { try { const x = W[o]; if (x && typeof x[f] === 'function') { const r = x[f](...a); return r === undefined ? true : r; } } catch (e) { console.error(e); } return false; };
    const fastStore = () => tryv(() => JSON.parse(localStorage.getItem('lowi_fast_v1') || '{}'), {});
    const LANGS = ['en', 'de', 'es'];

    let el = null, body = null, exp = '', note = { k: '', t: '' }, recipeOpen = '', playing = '', tick = 0, sleepH = null;

    /* ---------- data, all read from the existing stores ---------- */
    const MOODS = [['great', '✨', ['Glowing', 'Strahlend', 'Radiante']], ['ok', '🙂', ['Steady', 'Stabil', 'Estable']], ['tired', '😴', ['Tired', 'Müde', 'Cansado']], ['craving', '🍫', ['Craving', 'Heißhunger', 'Antojo']], ['low', '🌧️', ['Low', 'Down', 'Bajón']], ['strong', '💪', ['Strong', 'Stark', 'Fuerte']]];
    const moodToday = () => tryv(() => { const s = (typeof S !== 'undefined' && S && S.streak) || null; if (!s || s.last !== dayKey()) return null; return { mood: s.days[s.last], count: s.count }; }, null);
    const cups = () => { const n = +((fastStore().water || {})[dayKey()]); return n > 0 ? Math.round(n * 4) / 4 : 0; };
    const fast = () => tryv(() => W.LowiFastDoor && W.LowiFastDoor._model ? W.LowiFastDoor._model(Date.now()) : null, null);
    const sleepEntry = () => tryv(() => W.LowiSleepDoor && W.LowiSleepDoor.entry ? W.LowiSleepDoor.entry(dayKey()) : null, null);
    const sleepWeek = () => tryv(() => W.LowiSleepDoor && W.LowiSleepDoor._week ? W.LowiSleepDoor._week(Date.now(), W.LowiSleepDoor.entry) : null, null);
    const kit = () => tryv(() => W.LowiKitchen && W.LowiKitchen.state ? W.LowiKitchen.state() : null, null);
    const nm = x => tryv(() => (W.LowiKitchen && W.LowiKitchen.nameOf ? W.LowiKitchen.nameOf(x) : '') || '', '') || String((x && (x.name || x.k)) || '').replace(/[-_]/g, ' ');
    const emo = x => tryv(() => W.LowiKitchen && W.LowiKitchen.emojiOf ? W.LowiKitchen.emojiOf(x.k) : '', '') || '•';
    const book = () => tryv(() => W.LowiBook && W.LowiBook.list ? W.LowiBook.list() : [], []);
    const posts = () => tryv(() => (W.TRIBE && W.TRIBE._t && W.TRIBE._t.state() ? W.TRIBE._t.state().posts : []) || [], []).filter(p => p && (p.vid || p.url || p.poster)).slice(0, 12);
    const MOVE = [['desk', '🪑', ['Chair', 'Stuhl', 'Silla']], ['bed', '🛏️', ['Bed', 'Bett', 'Cama']], ['seat', '🏋️', ['Seated', 'Sitzend', 'Sentado']], ['walk', '🚶', ['Walk', 'Gehen', 'Caminar']]];
    let moveFmt = 'desk', moveMin = 10;

    /* ---------- widgets ---------- */
    /* 13 Dec 2026 (Emmanuel, mockup 1, "build exactly"): the six everyday widgets stand open, like iOS widgets on teal glass:
       Feelings (five faces and Misty, full width), Water and Fasting side by side, Move (full width), Sleep, Shopping list. The rest
       (Cookbook, Kitchen, Library, Creator) follow below, closed, one number and one action, open in place (tap the title).
       Settings stays the top row. The grid never leaves a hole: a half-width card that would stand alone takes the full row (layout()). */
    const ORDER = ['feel', 'water', 'fast', 'move', 'sleep', 'shop', 'book', 'kitchen', 'lib', 'creator'], LINES = ['lib', 'creator'], WIDE = ['feel', 'move', 'sleep', 'shop'], OPEN = ['feel', 'water', 'fast', 'move', 'sleep', 'shop'];
    let solo = new Set();
    function layout() {
        const wide = k => exp === k || LINES.indexOf(k) >= 0 || WIDE.indexOf(k) >= 0; let open = null; const out = new Set();
        ORDER.forEach(k => { if (wide(k)) { if (open) out.add(open); open = null; } else if (open) open = null; else open = k; });
        if (open) out.add(open);
        return out;
    }
    const card = (k, icon, ttl, num, act, more) => {
        const line = LINES.indexOf(k) >= 0, isExp = exp === k;
        return '<section class="w3' + (line ? ' w3-line' : '') + (isExp ? ' w3-open' : '') + (solo.has(k) ? ' w3-solo' : '') + '" data-w3="' + k + '"><header data-w3a="exp" data-k="' + k + '" role="button" aria-expanded="' + isExp + '"><span class="w3-i" aria-hidden="true">' + icon + '</span><b>' + esc(ttl) + '</b><i class="w3-chev" aria-hidden="true">' + (isExp ? '⌃' : '⌄') + '</i></header>' +
            (line ? '' : '<div class="w3-sum"><p class="w3-big">' + num + '</p>' + act + '</div>') + (isExp ? '<div class="w3-more">' + more + '</div>' : '') + (note.k === k && note.t ? '<p class="w3-note" role="status">' + esc(note.t) + '</p>' : '') + '</section>';
    };
    /* an open widget of mockup 1: title row (icon, name, a small extra on the right), then its content */
    const pane = (k, icon, ttl, right, inner) => '<section class="w3 w3-pane' + (WIDE.indexOf(k) >= 0 || solo.has(k) ? ' w3-solo' : '') + '" data-w3="' + k + '"><header class="w3-ph"><span class="w3-i" aria-hidden="true">' + icon + '</span><b>' + esc(ttl) + '</b>' + (right || '') + '</header>' + inner + (note.k === k && note.t ? '<p class="w3-note" role="status">' + esc(note.t) + '</p>' : '') + '</section>';
    const btn = (a, label, extra, cls) => '<button type="button" class="w3-b' + (cls ? ' ' + cls : '') + '" data-w3a="' + a + '"' + (extra || '') + '>' + label + '</button>';
    const openBtn = (k, label) => btn('exp', esc(label), ' data-k="' + k + '"', 'pri');
    const misty = cls => tryv(() => W.LowiPortrait && W.LowiPortrait.own ? W.LowiPortrait.own('w3' + (cls || ''), { size: 56, cls: 'w3-misty' }) : '', '') || '<span class="w3-misty w3-mblob" aria-hidden="true"></span>';
    const streak = () => tryv(() => { const s = (typeof S !== 'undefined' && S && S.streak) || null; if (!s || !s.last) return 0; const y = dayKey(Date.now() - 864e5); return s.last === dayKey() || s.last === y ? (+s.count || 0) : 0; }, 0);

    const FACES = [['great', '😄', ['Great', 'Super', 'Genial']], ['ok', '🙂', ['Good', 'Gut', 'Bien']], ['tired', '😴', ['Tired', 'Müde', 'Cansado']], ['craving', '🤤', ['Craving', 'Heißhunger', 'Antojo']], ['low', '😔', ['Low', 'Down', 'Bajón']]];
    function wFeel() {
        const m = moodToday();
        const row = '<div class="w3-feelrow"><div class="w3-moods">' + FACES.map(x => '<button type="button" class="w3-mood' + (m && m.mood === x[0] ? ' on' : '') + '" data-w3a="mood" data-v="' + x[0] + '"' + (m ? ' disabled' : '') + ' aria-label="' + esc(x[2][li()]) + '"><span aria-hidden="true">' + x[1] + '</span><small>' + esc(x[2][li()]) + '</small></button>').join('') + '</div>' + misty('f') + '</div>';
        return pane('feel', '💛', m ? L('Thanks for checking in', 'Danke fürs Einchecken', 'Gracias por registrarte') : L('How do you feel?', 'Wie fühlst du dich?', '¿Cómo te sientes?'), '', row);
    }
    function wWater() {
        const c = cups(), pct = Math.max(0, Math.min(100, Math.round(c / 6 * 100)));
        const glass = '<div class="w3-glass" style="--w:' + pct + '%" aria-hidden="true"><i></i></div>';
        return pane('water', '💧', L('Water', 'Wasser', 'Agua'), btn('undo', '↶', ' aria-label="' + esc(L('Undo', 'Rückgängig', 'Deshacer')) + '"', 'w3-mini'),
            '<div class="w3-wtop">' + glass + '<p class="w3-big">' + esc(String(c)) + '<small>/6</small></p></div>' +
            '<div class="w3-row w3-3">' + btn('water', '+½', ' data-v="sips" aria-label="' + esc(L('Half a glass', 'Ein halbes Glas', 'Medio vaso')) + '"') + btn('water', '+1', ' data-v="cup" aria-label="' + esc(L('One glass', 'Ein Glas', 'Un vaso')) + '"', 'pri') + btn('water', '🍶', ' data-v="bottle" aria-label="' + esc(L('Bottle', 'Flasche', 'Botella')) + '"') + '</div>');
    }
    function wFast() {
        const m = fast(), run = !!(m && m.running), goal = (m && m.goal) || +fastStore().target || 16, pct = run ? Math.max(0, Math.min(100, Math.round(m.pct || 0))) : 0;
        const mins = run ? Math.floor(m.elapsed / 60000) : 0, t = Math.floor(mins / 60) + 'h ' + pad(mins % 60) + 'm';
        const ring = '<div class="w3-ring" style="--p:' + pct + '"><b>' + t + '</b><small>' + goal + ' h ' + esc(L('goal', 'Ziel', 'meta')) + '</small></div>';
        return pane('fast', '⏳', L('Fasting', 'Fasten', 'Ayuno'), '', ring +
            (run ? '<div class="w3-row w3-1">' + btn('fastEnd', esc(L('Stop fast', 'Fasten beenden', 'Terminar ayuno')), '', 'w3-stop') + '</div>'
                : '<div class="w3-row w3-goals">' + [12, 14, 16].map(g => btn('goal', g + 'h', ' data-v="' + g + '"', goal === g ? 'on' : '')).join('') + '</div><div class="w3-row w3-1">' + btn('fastStart', esc(L('Start fast', 'Fasten starten', 'Empezar ayuno')), '', 'pri') + '</div>'));
    }
    function wSleep() {
        const e = sleepEntry() || {}, w = sleepWeek(), have = (e.hours > 0 ? e.hours : (e.approx > 0 ? e.approx : null));
        const DL = [['S', 'M', 'T', 'W', 'T', 'F', 'S'], ['S', 'M', 'D', 'M', 'D', 'F', 'S'], ['D', 'L', 'M', 'X', 'J', 'V', 'S']][li()];
        const bars = w && w.days ? '<div class="w3-bars">' + w.days.map(d => { const dt = new Date(String(d.k) + 'T12:00:00'); return '<span><i style="--h:' + Math.min(100, Math.round((d.approx || 0) / 10 * 100)) + '%" title="' + esc(d.k + ' ' + (d.text || '')) + '"></i><small>' + (isNaN(dt) ? '' : DL[dt.getDay()]) + '</small></span>'; }).join('') + '</div>' : '';
        const tiles = '<div class="w3-row w3-hours">' + [5, 6, 7, 8, 9].map(h => btn('sleepSet', h + 'h', ' data-v="' + h + '" aria-label="' + esc(h + ' ' + L('hours', 'Stunden', 'horas')) + '"', have === h ? 'on' : '')).join('') + '</div>';
        return pane('sleep', '🌙', L('Sleep', 'Schlaf', 'Sueño'), '', '<div class="w3-sltop"><p class="w3-big">' + (have ? esc(have) + '<small> h ' + esc(L('last night', 'letzte Nacht', 'anoche')) + '</small>' : '–<small> ' + esc(L('how long did you sleep?', 'wie lange hast du geschlafen?', '¿cuánto dormiste?')) + '</small>') + '</p></div>' + bars + tiles);
    }
    function wMove() {
        const fm = '<div class="w3-row w3-chips">' + MOVE.map(x => btn('mvFmt', x[1] + ' ' + esc(x[2][li()]), ' data-v="' + x[0] + '"', moveFmt === x[0] ? 'on' : '')).join('') + '</div>';
        const mins = '<div class="w3-row w3-3">' + [5, 10, 20].map(m => btn('mvMin', m + ' min', ' data-v="' + m + '"', moveMin === m ? 'on' : '')).join('') + '</div>';
        const st = streak();
        return pane('move', '🏃', L('Move', 'Bewegung', 'Moverse'), st ? '<span class="w3-streak" aria-label="' + esc(st + ' ' + L('days in a row', 'Tage am Stück', 'días seguidos')) + '">🔥' + st + '</span>' : '',
            '<div class="w3-mvtop">' + misty('m') + '<div class="w3-mvt"><p class="w3-big">' + pad(moveMin) + ':00</p><div class="w3-prog" aria-hidden="true"><i></i></div></div>' +
            '<button type="button" class="w3-play" data-mv="quick" data-fmt="' + moveFmt + '" data-min="' + moveMin + '" data-w3a="mvGo" aria-label="' + esc(L('Start', 'Los', 'Empezar')) + '">▶</button></div>' + fm + mins);
    }
    /* shopping: a simple checklist with each item's picture; "+ Add item" opens the field and small category tiles (no product photos, no prices) */
    const AISLE_N = { aProduce: ['Veg', 'Gemüse', 'Verdura'], aProtein: ['Protein', 'Eiweiß', 'Proteína'], aDairy: ['Dairy', 'Milch', 'Lácteos'], aFruit: ['Fruit', 'Obst', 'Fruta'], aPantry: ['Pantry', 'Vorrat', 'Despensa'], aDrinks: ['Drinks', 'Getränke', 'Bebidas'] };
    let aisle = 'aProduce';
    function wShop() {
        const k = kit(), list = k && Array.isArray(k.list) ? k.list : [];
        const items = list.length ? list.map(x => '<li><button type="button" class="w3-chk" data-w3a="bought" data-id="' + esc(x.id) + '" aria-label="' + esc(L('Bought: ', 'Gekauft: ', 'Comprado: ') + nm(x)) + '"></button><span class="w3-em" aria-hidden="true">' + emo(x) + '</span><span>' + esc(nm(x)) + (x.n > 1 ? ' ×' + esc(x.n) : '') + '</span><button type="button" class="w3-x" data-w3a="shopDel" data-id="' + esc(x.id) + '" aria-label="' + esc(L('Remove', 'Entfernen', 'Quitar')) + '">×</button></li>').join('') : '<li class="w3-mute">' + esc(L('Nothing on the list yet', 'Noch nichts auf der Liste', 'Aún nada en la lista')) + '</li>';
        let cats = '';
        const A = tryv(() => W.LowiKitchen && W.LowiKitchen.AISLES, null), C = tryv(() => W.LowiKitchen && W.LowiKitchen.CAT, null);
        if (A && C && exp === 'shop') {
            const row = A.filter(a => AISLE_N[a[0]]), cur = row.find(a => a[0] === aisle) || row[0];
            cats = '<div class="w3-cats" role="tablist">' + row.map(a => btn('aisle', esc(AISLE_N[a[0]][li()]), ' data-v="' + a[0] + '" role="tab" aria-selected="' + (a === cur) + '"', a === cur ? 'on' : '')).join('') + '</div>' +
                '<div class="w3-tiles">' + (cur ? cur[1] : []).filter(id => C[id]).map(id => '<button type="button" class="w3-tile" data-w3a="shopCat" data-v="' + esc(id) + '"><span aria-hidden="true">' + C[id].e + '</span><small>' + esc(C[id].n[li()]) + '</small></button>').join('') + '</div>';
        }
        const add = exp === 'shop' ? '<form class="w3-add" data-w3f="shop"><input type="text" maxlength="70" enterkeyhint="done" placeholder="' + esc(L('Add an item', 'Etwas hinzufügen', 'Añadir')) + '" aria-label="' + esc(L('Add an item', 'Etwas hinzufügen', 'Añadir')) + '"><button type="submit" class="w3-b pri" aria-label="' + esc(L('Add', 'Hinzufügen', 'Añadir')) + '">+</button></form>' + cats
            : '<button type="button" class="w3-additem" data-w3a="exp" data-k="shop">+ ' + esc(L('Add item', 'Etwas hinzufügen', 'Añadir')) + '</button>';
        return pane('shop', '🛒', L('Shopping list', 'Einkaufsliste', 'Lista de compra'), list.length ? '<span class="w3-cnt">' + list.length + '</span>' : '', '<ul class="w3-list">' + items + '</ul>' + add);
    }
    function wBook() {
        const b = book();
        const more = b.length ? '<ul class="w3-recs">' + b.slice(0, 30).map(r => '<li><button type="button" data-w3a="rec" data-id="' + esc(r.id) + '">' + esc(r.n) + '</button>' + (recipeOpen === r.id ? '<div class="w3-rec"><b>' + esc(L('Ingredients', 'Zutaten', 'Ingredientes')) + '</b><ul>' + r.ing.map(x => '<li>' + esc(typeof x === 'string' ? x : (x && (x.t || x.n || x.name)) || '') + '</li>').join('') + '</ul><b>' + esc(L('Steps', 'Schritte', 'Pasos')) + '</b><ol>' + r.steps.map(x => '<li>' + esc(typeof x === 'string' ? x : (x && (x.t || x.n)) || '') + '</li>').join('') + '</ol></div>' : '') + '</li>').join('') + '</ul>' : '<p class="w3-mute">' + esc(L('Save recipes with the bookmark on a recipe.', 'Speichere Rezepte mit dem Lesezeichen.', 'Guarda recetas con el marcador.')) + '</p>';
        return card('book', '📖', L('Cookbook', 'Kochbuch', 'Recetario'), b.length + '<small> ' + esc(L('saved', 'gespeichert', 'guardadas')) + '</small>', openBtn('book', L('Open', 'Öffnen', 'Abrir')), more);
    }
    function wLib() {
        const ps = posts();
        const row = ps.length ? '<div class="w3-lib">' + ps.map(p => '<button type="button" class="w3-vid' + (playing === p.id ? ' on' : '') + '" data-w3a="vid" data-id="' + esc(p.id) + '">' + (p.poster ? '<img src="' + esc(p.poster) + '" alt="" loading="lazy">' : '<span>▶</span>') + '<small>' + esc(String(p.text || p.cap || p.title || '').slice(0, 28)) + '</small></button>').join('') + '</div>' : '<p class="w3-mute">' + esc(L('No videos yet', 'Noch keine Videos', 'Aún no hay vídeos')) + '</p>';
        const player = playing ? '<div class="w3-player"><video controls playsinline webkit-playsinline preload="metadata" data-w3v="' + esc(playing) + '"></video>' + btn('vidClose', '×', ' aria-label="' + esc(L('Close video', 'Video schließen', 'Cerrar vídeo')) + '"', 'w3-vx') + '</div>' : '';
        return card('lib', '▶️', L('Library', 'Mediathek', 'Biblioteca'), '', '', player + row);
    }
    function wKitchen() {
        const k = kit(), fr = k && Array.isArray(k.fridge) ? k.fridge : [];
        const more = (fr.length ? '<div class="w3-fr">' + fr.map(x => '<span title="' + esc(nm(x)) + '">' + emo(x) + ' ' + esc(nm(x)) + (x.n > 1 ? ' ×' + esc(x.n) : '') + '</span>').join('') + '</div>' : '<p class="w3-mute">' + esc(L('The fridge is empty', 'Der Kühlschrank ist leer', 'La nevera está vacía')) + '</p>');
        return card('kitchen', '🧊', L('Kitchen', 'Küche', 'Cocina'), fr.length + '<small> ' + esc(L('in the fridge', 'im Kühlschrank', 'en la nevera')) + '</small>', btn('cook', '🍳 ' + esc(L('Cook', 'Kochen', 'Cocinar')), '', 'pri'), more);
    }
    function wCreator() {
        return card('creator', '🎬', L('Creator', 'Creator', 'Creador'), '', '', '<div class="w3-row w3-chips">' + [['photo', 'PHOTO'], ['broll', 'B-ROLL'], ['talk', 'TALK']].map(x => btn('studio', x[1], ' data-v="' + x[0] + '"')).join('') + '</div><p class="w3-mute">' + esc(L('Opens Studio', 'Öffnet Studio', 'Abre Studio')) + '</p>');
    }
    function settings() {
        return '<div class="w3-set">' +
            '<button type="button" class="w3-setmain" data-w3a="settings">⚙️ <b>' + esc(L('Settings', 'Einstellungen', 'Ajustes')) + '</b><i>›</i></button>' +
            '<div class="w3-setrow">' + btn('lang', '🌐 ' + LANGS[li()].toUpperCase()) + btn('settings', '🔔 ' + esc(L('Notifications', 'Mitteilungen', 'Avisos'))) + btn('settings', '👤 ' + esc(L('Account', 'Konto', 'Cuenta'))) +
            (W.LowiTutorial && W.LowiTutorial.start ? btn('tut', '🎓 ' + esc(L('Tutorial', 'Tutorial', 'Tutorial'))) : '') + '</div></div>';
    }
    const WG = { water: wWater, fast: wFast, sleep: wSleep, shop: wShop, book: wBook, feel: wFeel, move: wMove, kitchen: wKitchen, lib: wLib, creator: wCreator };
    function html() {
        solo = layout();
        return settings() + '<div class="w3-grid">' + ORDER.map(k => WG[k]()).join('') + '</div>' +
            '<button type="button" class="w3-old" data-w3a="old">' + esc(L('Classic buttons', 'Klassische Knöpfe', 'Botones clásicos')) + '</button>';
    }
    function paint() {
        if (!el || !el.classList.contains('on')) return;
        const ae = D.activeElement, typing = ae && el.contains(ae) && ae.tagName === 'INPUT' ? ae.value : null;
        const y = body.scrollTop; body.innerHTML = html(); body.scrollTop = y;
        if (typing != null) { const i = body.querySelector('.w3-add input'); if (i) { i.value = typing; i.focus(); } }
        if (playing) { const v = body.querySelector('video[data-w3v]'); const u = tryv(() => W.FYV && W.FYV.urlFor ? W.FYV.urlFor(playing) : null, null); if (v && u && u.then) u.then(src => { if (src && v.isConnected) { v.src = src; v.play().catch(() => { }); } else if (!src) say('lib', L('This video is not on this phone.', 'Dieses Video ist nicht auf diesem Handy.', 'Este vídeo no está en este móvil.')); }); }
    }
    function say(k, t) { note = { k, t }; clearTimeout(say.t); say.t = setTimeout(() => { note = { k: '', t: '' }; paint(); }, 3200); paint(); }

    /* ---------- actions ---------- */
    function act(a, b) {
        const v = b.dataset.v;
        switch (a) {
            case 'exp': { const k = b.dataset.k; exp = exp === k ? '' : k; if (k !== 'sleep') sleepH = null; if (k !== 'lib' && exp !== 'lib') playing = ''; paint(); const s = body.querySelector('[data-w3="' + k + '"]'); if (s && exp === k && s.scrollIntoView) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
            case 'mood': { if (typeof doCheckin === 'function') { try { doCheckin(v); } catch (e) { console.error(e); } } setTimeout(() => say('feel', L('Thanks for checking in.', 'Danke fürs Einchecken.', 'Gracias por registrarte.')), 150); return; }
            case 'water': if (call('LowiSpirit', 'water', v) !== false) say('water', L('Logged. Gulp gulp!', 'Eingetragen. Gluck gluck!', '¡Anotado! Glu glu.')); else say('water', L('Water could not be logged.', 'Wasser konnte nicht eingetragen werden.', 'No se pudo anotar.')); return;
            case 'undo': call('LowiHomeBloomsV2', 'undoWater'); setTimeout(() => say('water', L('Undone.', 'Rückgängig gemacht.', 'Deshecho.')), 200); return;
            case 'fastStart': { const r = call('LowiFastDoor', 'start'); say('fast', r === false ? L('Fasting could not start.', 'Fasten konnte nicht starten.', 'No se pudo empezar.') : L('Fast started.', 'Fasten gestartet.', 'Ayuno empezado.')); return; }
            case 'fastEnd': { const r = call('LowiFastDoor', 'end'); say('fast', r === false ? L('Could not end the fast.', 'Fasten konnte nicht enden.', 'No se pudo terminar.') : L('Fast ended. Saved.', 'Fasten beendet. Gespeichert.', 'Ayuno terminado.')); return; }
            case 'goal': call('LowiFastDoor', 'setGoal', +v); try { if (W.LowiFast && W.LowiFast.refresh) W.LowiFast.refresh(); } catch (e) { } paint(); return;
            case 'sleepH': { const e = sleepEntry() || {}; const cur = sleepH != null ? sleepH : (e.hours != null ? e.hours : (e.approx || 7)); sleepH = Math.max(0.5, Math.min(16, cur + (+v))); paint(); return; }
            case 'sleepSet': { const h = +v; const r = call('LowiSleepDoor', 'setHours', h, dayKey()); say('sleep', r === false ? L('Sleep could not be saved.', 'Schlaf konnte nicht gespeichert werden.', 'No se pudo guardar.') : L('Saved: ', 'Gespeichert: ', 'Guardado: ') + h + ' h'); return; }
            case 'sleepSave': { const e = sleepEntry() || {}; const h = sleepH != null ? sleepH : (e.hours != null ? e.hours : (e.approx || 7)); const r = call('LowiSleepDoor', 'setHours', h, dayKey()); sleepH = null; say('sleep', r === false ? L('Sleep could not be saved.', 'Schlaf konnte nicht gespeichert werden.', 'No se pudo guardar.') : L('Saved: ', 'Gespeichert: ', 'Guardado: ') + h + ' h'); return; }
            case 'mvFmt': moveFmt = v; paint(); return;
            case 'mvMin': moveMin = +v || 10; paint(); return;
            case 'mvGo': setTimeout(() => show(false), 60); return;   /* the existing [data-mv="quick"] handler starts the workout player */
            case 'bought': if (call('LowiKitchen', 'listBought', b.dataset.id) !== false) say('shop', L('In the bag.', 'In der Tasche.', 'En la bolsa.')); return;
            case 'shopDel': call('LowiKitchen', 'listRemove', b.dataset.id); paint(); return;
            case 'aisle': aisle = v; paint(); return;
            case 'shopCat': { const C = tryv(() => W.LowiKitchen.CAT, null), c = C && C[v]; if (c && call('LowiKitchen', 'listAdd', c.n[li()]) !== false) say('shop', L('Added: ', 'Hinzugefügt: ', 'Añadido: ') + c.n[li()]); return; }
            case 'rec': recipeOpen = recipeOpen === b.dataset.id ? '' : b.dataset.id; paint(); return;
            case 'vid': { const p = posts().find(x => x.id === b.dataset.id); if (!p) return; if (p.vid) { playing = p.id; exp = 'lib'; paint(); } else if (!call('LowiFyEmbed', 'openOut', p)) say('lib', L('This post has no video to play.', 'Dieser Beitrag hat kein Video.', 'Esta publicación no tiene vídeo.')); return; }
            case 'vidClose': playing = ''; paint(); return;
            case 'cook': show(false); call('LowiKitchen', 'openChallenge'); return;
            case 'studio': try { location.href = 'studio/' + (v ? '#' + v : ''); } catch (e) { } return;
            case 'settings': show(false); if (!call('LowiCommunityMe', 'open')) { const o = D.querySelector('.o8-cell.o8-settings'); if (o) o.click(); } return;
            case 'lang': try { const n = LANGS[(li() + 1) % 3]; if (W.LowiLang && W.LowiLang.set) W.LowiLang.set(n); } catch (e) { } setTimeout(paint, 300); return;
            case 'tut': show(false); call('LowiTutorial', 'start', {}); return;
            case 'old': show(false); H.classList.add('rd-p1-plus'); return;
            case 'close': show(false); return;
        }
    }
    function build() {
        if (el) return el;
        el = D.createElement('div'); el.id = 'rdWard3'; el.setAttribute('data-rda', 'skip');   /* 13 Dec 2026: a tab, so no extra round Back (index.html LowiBackAll) */ el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', L('Widgets', 'Widgets', 'Widgets'));
        el.innerHTML = '<div class="w3-top"><button type="button" class="w3-close" data-w3a="close" aria-label="' + esc(L('Close', 'Schließen', 'Cerrar')) + '">×</button><span class="w3-grab" aria-hidden="true"></span></div><div class="w3-body"></div><div class="w3-grip" data-w3a="close" aria-hidden="true"></div>';
        D.body.appendChild(el); body = el.querySelector('.w3-body');
        el.addEventListener('click', e => { const b = e.target.closest('[data-w3a]'); if (!b || !el.contains(b)) return; act(b.dataset.w3a, b); });
        el.addEventListener('submit', e => { const f = e.target.closest('[data-w3f="shop"]'); if (!f) return; e.preventDefault(); const i = f.querySelector('input'); const v = (i.value || '').trim(); if (!v) return; i.value = ''; if (call('LowiKitchen', 'listAdd', v) !== false) say('shop', L('Added.', 'Hinzugefügt.', 'Añadido.')); });
        /* swipe up at the bottom of the list (or on the bottom grip) closes it, like pulling a blind back up */
        let sy = 0, st = 0;
        el.addEventListener('touchstart', e => { sy = e.touches[0].clientY; st = body.scrollTop; }, { passive: true });
        el.addEventListener('touchend', e => { const dy = e.changedTouches[0].clientY - sy; if (dy < -80 && body.scrollTop + body.clientHeight >= body.scrollHeight - 4 && st === body.scrollTop) show(false); }, { passive: true });
        D.addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('on')) show(false); });
        return el;
    }
    function show(v) {
        build();
        if (v) {
            H.classList.remove('rd-p1-plus'); el.classList.add('on'); H.classList.add('rd-wardon'); paint();
            clearInterval(tick); tick = setInterval(() => { if (!D.hidden && !(D.activeElement && el.contains(D.activeElement) && D.activeElement.tagName === 'INPUT') && !playing) paint(); }, 30000);
        } else {
            el.classList.remove('on'); H.classList.remove('rd-wardon'); clearInterval(tick); tick = 0; playing = ''; exp = ''; recipeOpen = ''; sleepH = null;
        }
        return true;
    }
    const isOpen = () => !!(el && el.classList.contains('on'));
    ['lowi:water', 'lowi:state', 'lowi:meal-logged', 'lowi:fast'].forEach(n => W.addEventListener(n, () => { if (isOpen()) setTimeout(paint, 50); }));
    ['lowi:sleep', 'lowi:fast'].forEach(n => D.addEventListener(n, () => { if (isOpen()) setTimeout(paint, 50); }));
    W.LowiWardV3 = { on: () => flag, show, isOpen, close: () => show(false), paint, _html: html };
})();
