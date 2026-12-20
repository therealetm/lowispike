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
   API: window.LowiWardV3 = { on, show(v), isOpen, paint, dock, hosts() (14 Dec 2026: the Workout Lab widget hosts its pages now) } */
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
    /* 13 Dec 2026, second pass (Emmanuel: "I didn't want them to have to click to get to somewhere else"): Cookbook, Kitchen (the
       fridge) and Library stand open too and show their content right here; Creator left the room, the Studio is its own tab. */
    /* 13 Dec 2026, third pass (Emmanuel: "a one-pager ... my actual fridge design should be there, but just in a widget bubble. My actual
       gym workout lab ... Even the sleep room, the water room ... You want to work out? You can work out straight on that page ... organized
       ... they wake up ... the sleeping thingy, then the water, then the workout, then the fridge, then the groceries"): the real rooms
       stand inside their widgets in the order of a day (EMB below), and nothing opens another page. */
    /* 13 Dec 2026, fourth pass (Emmanuel: "shopping list ... remove that, library ... remove that, cookbook ... remove that"): six widgets */
    /* 19 Dec 2026 (Emmanuel: "everything in there is unnecessary apart from the workout lab and the fridge ... just remove everything
       else because people are not really using it to track. It's just become a clutter"; "let's just highlight kitchen and the workout
       lab"): two rooms, the Kitchen (fridge, pantry, its shopping list) and the Workout Lab. Sleep, Feelings, Water and Fasting (with
       its Period page) left the room: they are not built, not opened and not docked here any more. Their own screens (sleep-door.js,
       water-door.js, fast-door.js, cycle-door.js) and what people saved stay as they are. */
    const ORDER = ['kitchen', 'move'], LINES = [], WIDE = ORDER.slice(), OPEN = ORDER.slice();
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
        return pane('book', '📖', L('Cookbook', 'Kochbuch', 'Recetario'), b.length ? '<span class="w3-cnt">' + b.length + '</span>' : '', more);
    }
    function wLib() {
        const ps = posts();
        const row = ps.length ? '<div class="w3-lib">' + ps.map(p => '<button type="button" class="w3-vid' + (playing === p.id ? ' on' : '') + '" data-w3a="vid" data-id="' + esc(p.id) + '">' + (p.poster ? '<img src="' + esc(p.poster) + '" alt="" loading="lazy">' : '<span>▶</span>') + '<small>' + esc(String(p.text || p.cap || p.title || '').slice(0, 28)) + '</small></button>').join('') + '</div>' : '<p class="w3-mute">' + esc(L('No videos yet', 'Noch keine Videos', 'Aún no hay vídeos')) + '</p>';
        const player = playing ? '<div class="w3-player"><video controls playsinline webkit-playsinline preload="metadata" data-w3v="' + esc(playing) + '"></video>' + btn('vidClose', '×', ' aria-label="' + esc(L('Close video', 'Video schließen', 'Cerrar vídeo')) + '"', 'w3-vx') + '</div>' : '';
        return pane('lib', '▶️', L('Library', 'Mediathek', 'Biblioteca'), ps.length ? '<span class="w3-cnt">' + ps.length + '</span>' : '', player + row);
    }
    function wKitchen() {
        const k = kit(), fr = k && Array.isArray(k.fridge) ? k.fridge : [];
        const more = (fr.length ? '<div class="w3-fr">' + fr.map(x => '<span title="' + esc(nm(x)) + '">' + emo(x) + ' ' + esc(nm(x)) + (x.n > 1 ? ' ×' + esc(x.n) : '') + '</span>').join('') + '</div>' : '<p class="w3-mute">' + esc(L('The fridge is empty', 'Der Kühlschrank ist leer', 'La nevera está vacía')) + '</p>');
        return pane('kitchen', '🧊', L('Your fridge', 'Dein Kühlschrank', 'Tu nevera'), fr.length ? '<span class="w3-cnt">' + fr.length + '</span>' : '', more + '<div class="w3-row w3-1">' + btn('cook', '🍳 ' + esc(L('Cook with it', 'Damit kochen', 'Cocinar con ello')), '', 'pri') + '</div>');
    }
    /* ---------- the real rooms, inside their widgets ----------
       Each room is the app's own screen (the same element, the same buttons, the same saving), moved into its widget while the room is
       open and given back when it closes: Sleep (sleep-door.js), Water (water-door.js), Fasting (fast-door.js), the Workout Lab (the Move
       screen with the gym, gym-room.js; a started workout plays right in the widget, #mv-player) and the Kitchen with the fridge
       (fridge-kitchen.js). Nothing is copied, so no listener is lost and nothing is stored twice. The sleep screen of a running night
       still takes the whole screen (a phone lying next to you all night), and comes back into its widget in the morning. */
    const byId = id => () => D.getElementById(id);
    const EMB = {
        sleep: { root: byId('slpDoor'), open: () => call('LowiSleepDoor', 'open'), close: () => call('LowiSleepDoor', 'close'), t: ['Sleep', 'Schlaf', 'Sueño'], i: '🌙' },
        water: { root: byId('watDoor'), open: () => call('LowiWaterDoor', 'open'), close: () => call('LowiWaterDoor', 'close'), t: ['Water', 'Wasser', 'Agua'], i: '💧' },
        /* 13 Dec 2026, later: its Period | Intermittent fasting switch (cycle-door.js flip) swaps the page inside this same widget */
        fast: { root: () => { const c = D.getElementById('cycDoor'); return c && W.LowiCycleDoor && W.LowiCycleDoor.isOpen && W.LowiCycleDoor.isOpen() ? c : D.getElementById('fstDoor'); },
            open: () => { if (W.LowiCycleDoor && W.LowiCycleDoor.canUse && W.LowiCycleDoor.canUse() && W.LowiCycleDoor.front && W.LowiCycleDoor.front() === 'cycle') call('LowiCycleDoor', 'open'); else call('LowiFastDoor', 'open'); },
            close: () => { call('LowiCycleDoor', 'close'); call('LowiFastDoor', 'close'); }, t: ['Fasting', 'Fasten', 'Ayuno'], i: '⏳' },
        move: { root: byId('mv-screen'), open: moveOpen, close: moveClose, t: ['Workout Lab', 'Trainingsraum', 'Gimnasio'], i: '🏋️' },
        kitchen: { root: byId('kgOv'), open: () => call('LowiKitchen', 'open'), close: () => call('LowiKitchen', 'close'), t: ['Kitchen', 'Küche', 'Cocina'], i: '🧊' }
    };
    const embOn = k => flag && !!EMB[k] && !emb.off[k];
    const emb = { asked: {}, had: {}, off: {}, mvHome: null, mvMade: false, pHome: null, iv: 0 };
    function moveOpen() {
        let s = D.getElementById('mv-screen');
        if (!s) { s = D.createElement('div'); s.id = 'mv-screen'; emb.mvMade = true; (D.getElementById('app') || D.body).appendChild(s); }
        s.classList.add('on');
        try { if (W.MOVE && W.MOVE.refresh) W.MOVE.refresh(); } catch (e) { console.error(e); }
        return true;
    }
    function moveClose() {
        const s = D.getElementById('mv-screen'); if (!s) return true;
        try { if (W.LowiGym && W.LowiGym.closeCard) W.LowiGym.closeCard(); } catch (e) { }
        if (emb.mvHome && emb.mvHome.isConnected) emb.mvHome.appendChild(s); else (D.getElementById('app') || D.body).appendChild(s);
        if (!s.classList.contains('tabmode')) s.classList.remove('on');
        return true;
    }
    /* 13 Dec 2026, fourth pass (Emmanuel: "either the widget becomes bigger and the other stuff collapse away ... it needs to be intuitive
       and take you right to the right place ... a grandma and an 8-year-old"): every room is one small card (its symbol, name, what it
       gives you, today's number). A tap opens that room right there: it fills the widget room from the top, the other cards step away,
       and ‹ brings them back. Only the open room is built, so the page is short and light. */
    let focus = '';
    /* 14 Dec 2026 (Emmanuel: "the mirroring workouts don't work. It breaks ... most of the stuff in the workout lab takes you to a
       different window, which I specifically said I don't want. Everything happens in the same window, which is the widget"): every page
       of the Workout Lab plays inside its widget again, in the stage at the top of the widget (data-slot="player", see STAGE below). This
       replaces the fourth pass's "a workout and Mirror mode play full screen". One line (false) brings full screen back. */
    const PLAYER_IN = true;
    /* 13 Dec 2026, fifth pass (Emmanuel: "even just one click is too much ... I wanted everything to be on widget in the same interface,
       and all they have to do is scroll down, almost like a checklist"): the cards are parked (TILES false, one line brings them back);
       every room stands open in its widget, one under the other, in the order of a day. What stays from the fourth pass: no shopping
       list, cookbook or library, a workout and Mirror play full screen, the long histories sit behind one "History" row. */
    const TILES = false;
    const SUB = { sleep: ['How long you slept', 'Wie lange du geschlafen hast', 'Cuánto dormiste'], water: ['Glasses today', 'Gläser heute', 'Vasos hoy'],
        fast: ['Time without food', 'Zeit ohne Essen', 'Tiempo sin comer'], move: ['Short workouts to follow', 'Kurze Übungen zum Mitmachen', 'Ejercicios cortos para seguir'], kitchen: ['What is in your fridge', 'Was in deinem Kühlschrank ist', 'Lo que hay en tu nevera'] };
    const VAL = {
        sleep: () => { const e = sleepEntry() || {}, h = e.hours > 0 ? e.hours : (e.approx > 0 ? e.approx : 0); return h ? h + ' h' : '–'; },
        water: () => cups() + '/6',
        fast: () => { const m = fast(); if (!m || !m.running) return '–'; const mins = Math.floor(m.elapsed / 60000); return Math.floor(mins / 60) + ':' + pad(mins % 60); },
        move: () => '▶', kitchen: () => '›'
    };
    /* 16 Dec 2026 (Emmanuel: "it tracks how long you've been on other apps ... and that affects your inner world and your companion"):
       Screen time is one more room, the last of the day (screen-time.js, the same pattern as Water: its own screen, moved in). Never on Home. */
    EMB.screen = { root: byId('stDoor'), open: () => call('LowiScreenTime', 'open'), close: () => call('LowiScreenTime', 'close'), t: ['Screen time', 'Bildschirmzeit', 'Tiempo de pantalla'], i: '📱' };
    SUB.screen = ['Which app costs you most', 'Welche App dich am meisten kostet', 'Qué app te cuesta más']; VAL.screen = () => '›';
    const SCREEN_ROOM = false;   /* 16 Dec 2026 (the owner: "hide the whole thing"): the room is not listed until it fills itself */
    if (SCREEN_ROOM) [ORDER, WIDE, OPEN].forEach(l => l.push('screen'));
    /* 20 Dec 2026 (the owner: "Bring back the cycle for woman in widget for girls with pms"): the cycle widget (cycle-widget.js) stands
       first, its own widget; it draws nothing for people who chose "man" or said "Not for me" */
    ORDER.unshift('cycle'); WIDE.unshift('cycle');
    const tile = k => { const e = EMB[k]; return '<section class="w3 w3-tile" data-w3="' + k + '"><button type="button" class="w3-tbtn" data-w3a="focus" data-k="' + k + '"><span class="w3-i" aria-hidden="true">' + e.i + '</span><span class="w3-tt"><b>' + esc(e.t[li()]) + '</b><small>' + esc(SUB[k][li()]) + '</small></span><span class="w3-tv">' + esc(tryv(VAL[k], '›')) + '</span></button></section>'; };
    const embPane = k => { const e = EMB[k]; return '<section class="w3 w3-pane w3-emb w3-solo' + (TILES ? ' w3-focus' : '') + '" data-w3="' + k + '"><header class="w3-ph">' + (TILES ? '<button type="button" class="w3-back" data-w3a="unfocus" aria-label="' + esc(L('Back to all widgets', 'Zurück zu allen Widgets', 'Volver a todos los widgets')) + '">‹</button>' : '') + '<span class="w3-i" aria-hidden="true">' + e.i + '</span><b>' + esc(e.t[li()]) + '</b></header>' + (k === 'move' ? '<div class="w3-slot w3-pslot" data-slot="player"></div>' : '') + '<div class="w3-slot" data-slot="' + k + '"></div></section>'; };
    /* put each room into its widget (called after every paint and every 700 ms while the widget room is open: a room that draws itself
       a moment later, a night that starts or ends, a workout that starts or ends) */
    /* 14 Dec 2026: the Workout Lab's stage. Each page the lab opens (the workout player with its done screen, Mirror mode with its
       chooser, set-up, camera, run and done sheet, the coach's pages, the finish celebration laid over the page it ends) is moved into
       the stage at the top of the Workout Lab widget, the same element, so its listeners, camera and timers stay. The machines step aside
       while a page is there (redesign-ward.css); the page's own X, Back or Done is the one step back to them, and the widget room is
       scrolled back to where it was. A page never goes into a machine card (POP_NEVER): that was the Mirror break (adopt() put Mirror mode
       inside the card that was tapped, the card closes itself on Start, and Mirror mode was thrown away with it until the app reloaded). */
    const STAGE = [
        ['player', () => { const p = D.getElementById('mv-player'); return p && p.classList.contains('on') ? p : null; }, () => D.getElementById('mv-player')],
        ['mirror', () => { const m = D.getElementById('mmOv'); return m && H.classList.contains('mm-open') && !m.hidden ? m : null; }, () => D.getElementById('mmOv')],
        ['coach', () => D.querySelector('.co-ov'), () => D.querySelector('.co-ov')],
        ['finish', () => D.querySelector('.mf-celebrate:not(.mf-out)'), () => null]   /* the celebration fades out and removes itself where it is */
    ];
    const STAGE_SEL = '#mv-player,#mmOv,.co-ov,.mf-celebrate';
    const hosts = () => PLAYER_IN && isOpen() && embOn('move') && !!(body && body.querySelector('[data-slot="player"]'));
    function unstage(k, n) {
        n.removeAttribute('data-w3emb');
        if (k === 'player') (emb.pHome && emb.pHome.isConnected ? emb.pHome : (D.getElementById('app') || D.body)).appendChild(n);
        else D.body.appendChild(n);
    }
    function pageKey(n) {
        const tx = q => { const e = n.querySelector(q); return e ? (e.textContent || '').trim().slice(0, 40) : ''; };
        if (n.id === 'mv-player') return n.querySelector('.mv-done') ? 'done' : 'play';
        if (n.id === 'mmOv') { const st = n.querySelector('.mm-stage'); return (st && !st.hidden ? 'run' : 'sheet') + ':' + tx('.mm-sheet h2, .mm-sheet h3, .mm-sheet b'); }
        if (n.classList.contains('co-ov')) return 'coach:' + tx('h2');
        return 'finish';
    }
    function stage() {
        const ps = body && body.querySelector('[data-slot="player"]'); if (!ps) return;
        const was = ps.children.length > 0;
        for (const [k, live, any] of STAGE) {
            const n = live();
            if (n && hosts()) {
                if (n.parentNode !== ps) { if (k === 'player' && !emb.pHome && !el.contains(n)) emb.pHome = n.parentNode; n.setAttribute('data-w3emb', k); ps.appendChild(n); }
            } else { const m = any(); if (m && el.contains(m)) unstage(k, m); }
        }
        const now = ps.children.length > 0, key = now ? Array.prototype.map.call(ps.children, pageKey).join('/') : '';
        if (now && !was) { const st = body.querySelector('.gy-st.on'); emb.stageY = body.scrollTop; emb.stageK = st ? st.getAttribute('data-k') : ''; }
        /* a page that opens, or the next page of it (Mirror's set-up, its camera, its done sheet; the coach's next step; the done screen),
           starts at the top of the window */
        /* (on a short screen, below 700 px, the window itself goes to the top and the widget's title scrolls away: more room for the figure) */
        if (now && key !== emb.pageKey) { const sec = (W.innerHeight || 800) < 700 ? ps : ps.closest('.w3'); try { if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'start', behavior: 'auto' }); } catch (e) { } }
        emb.pageKey = key;
        if (!now && was) {
            stage.off = Date.now();   /* the Back that closed the page (the player's own history step) is that one step, not the room */
            /* back to the machine that was tapped (the lab has drawn itself again by now), else to where the page was */
            const st = emb.stageK && body.querySelector('.gy-st[data-k="' + emb.stageK + '"]');
            if (st && st.scrollIntoView) { try { st.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { } }
            else if (emb.stageY != null) body.scrollTop = emb.stageY;
            emb.stageY = null; emb.stageK = '';
        }
    }
    /* while a workout or Mirror mode plays full screen, the widget room steps aside (it stays open underneath) */
    function cover() {
        const p = D.getElementById('mv-player'), m = D.getElementById('mmOv');
        const on = isOpen() && !!((p && p.classList.contains('on') && !el.contains(p)) || (m && H.classList.contains('mm-open') && !m.hidden && !el.contains(m)));
        if (!on && H.classList.contains('w3-cover')) cover.off = Date.now();
        H.classList.toggle('w3-cover', on);
    }
    function dock() {
        if (!isOpen()) { cover(); return; }
        for (const k in EMB) {
            if (!embOn(k) || (TILES && k !== focus)) continue;
            if (ORDER.indexOf(k) < 0) continue;   /* 19 Dec 2026: a room that left the widget room is never opened from here */
            const slot = body.querySelector('[data-slot="' + k + '"]'); if (!slot) continue;
            let r = EMB[k].root();
            /* asked once; a room closed by its own close button (the kitchen's ‹) opens again in its widget */
            if (!r && (!emb.asked[k] || emb.had[k])) { emb.asked[k] = 1; emb.had[k] = 0; EMB[k].open(); r = EMB[k].root(); }
            if (!r) continue;
            if (k === 'sleep' && r.classList.contains('night')) { if (r.parentNode !== D.body) { r.removeAttribute('data-w3emb'); D.body.appendChild(r); } continue; }
            if (k === 'move' && r.parentNode !== slot && !emb.mvHome && r.parentNode && !el.contains(r)) emb.mvHome = r.parentNode;
            if (r.parentNode !== slot) { r.setAttribute('data-w3emb', k); slot.appendChild(r); }
            emb.had[k] = 1;
            if (k === 'move' && !r.classList.contains('on')) r.classList.add('on');
        }
        /* 13 Dec 2026, fourth pass: a started workout and Mirror mode played full screen over the widget room (PLAYER_IN false).
           14 Dec 2026: they play in the Workout Lab widget again, with the coach and the finish celebration (stage() above). */
        stage();
        /* a page placed under its widget that has hidden itself goes back where it lives (no empty window left behind) */
        for (const n of pop.els) { if (!n.isConnected || !el.contains(n) || (n.matches && n.matches(STAGE_SEL))) continue; let cs = null; try { cs = getComputedStyle(n); } catch (e) { } if (n.hidden || (cs && (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05))) { n.removeAttribute('data-w3emb'); D.body.appendChild(n); } }
        cover();
    }
    function undockMirror() { const m = D.getElementById('mmOv'); if (!m || !el || !el.contains(m)) return; m.removeAttribute('data-w3emb'); D.body.appendChild(m); }
    function undockPlayer() {
        const p = D.getElementById('mv-player'); if (!p || !el || !el.contains(p)) return;
        p.removeAttribute('data-w3emb'); (emb.pHome && emb.pHome.isConnected ? emb.pHome : (D.getElementById('app') || D.body)).appendChild(p);
    }
    /* the widget room closes: every room goes back where it lives (a workout that is still running goes on full screen) */
    function undock() {
        for (const k in EMB) {
            const r = EMB[k].root();
            if (r && el && el.contains(r)) { r.removeAttribute('data-w3emb'); if (k === 'move') moveClose(); else { EMB[k].close(); const r2 = EMB[k].root(); if (r2 && el.contains(r2)) D.body.appendChild(r2); } }
        }
        undockPlayer(); undockMirror(); unpop();
        /* 14 Dec 2026: a coach page or a celebration still on the stage goes on full screen, as it was made */
        for (const n of [D.querySelector('.co-ov'), D.querySelector('.mf-celebrate')]) if (n && el && el.contains(n)) { n.removeAttribute('data-w3emb'); D.body.appendChild(n); }
        emb.asked = {}; emb.had = {}; emb.stageY = null; emb.stageK = ''; emb.pageKey = '';
    }

    function settings() {
        return '<div class="w3-set">' +
            '<button type="button" class="w3-setmain" data-w3a="settings">⚙️ <b>' + esc(L('Settings', 'Einstellungen', 'Ajustes')) + '</b><i>›</i></button>' +
            '<div class="w3-setrow">' + btn('lang', '🌐 ' + LANGS[li()].toUpperCase()) + btn('settings', '🔔 ' + esc(L('Notifications', 'Mitteilungen', 'Avisos'))) + btn('settings', '👤 ' + esc(L('Account', 'Konto', 'Cuenta'))) +
            (W.LowiTutorial && W.LowiTutorial.start ? btn('tut', '🎓 ' + esc(L('Tutorial', 'Tutorial', 'Tutorial'))) : '') + '</div></div>';
    }
    /* 20 Dec 2026 (the owner: "Those two buttons don't make sense. The scroll down already shows the two games"): the two big
       Kitchen / Workout Lab buttons under Settings are gone; the two rooms stand open right below. A row left from an older build is
       removed on repaint (below). */
    const WG = { water: wWater, fast: wFast, sleep: wSleep, shop: wShop, book: wBook, feel: wFeel, move: wMove, kitchen: wKitchen, lib: wLib };
    WG.cycle = () => tryv(() => W.LowiCycleWidget ? W.LowiCycleWidget.html() : '', '');   /* 20 Dec 2026: the cycle widget */
    function html() {
        solo = layout();
        if (TILES && focus && embOn(focus)) return '<div class="w3-grid w3-focused">' + embPane(focus) + '</div>';
        return settings() + '<div class="w3-grid">' + ORDER.map(k => embOn(k) ? (TILES ? tile(k) : embPane(k)) : WG[k]()).join('') + '</div>';
    }
    function paint() {
        if (!el || !el.classList.contains('on')) return;
        const ae = D.activeElement, typing = ae && el.contains(ae) && ae.tagName === 'INPUT' ? ae.value : null;
        const y = body.scrollTop;
        /* the rooms stay where they are: only the small widgets and the settings row are drawn again */
        if (body.querySelector('.w3-grid') && body.dataset.f === focus) {
            solo = layout();
            if (focus) { body.scrollTop = y; dock(); return; }
            if (TILES) ORDER.forEach(k => { if (!embOn(k)) return; const sec = body.querySelector('.w3-grid>[data-w3="' + k + '"]'); if (sec) sec.outerHTML = tile(k); });
            const tw = body.querySelector('.w3-two'); if (tw) tw.remove();
            const st = body.querySelector('.w3-set'); if (st) st.outerHTML = settings();
            ORDER.forEach(k => { if (embOn(k)) return; const sec = body.querySelector('.w3-grid>[data-w3="' + k + '"]'); if (sec) sec.outerHTML = WG[k](); });
        } else { body.innerHTML = html(); body.dataset.f = focus; }
        if (!focus) call('LowiMyStats', 'mount', body);   /* 20 Dec 2026: My days, the self-care stats, first at the top (my-stats.js) */
        body.scrollTop = y; dock();
        if (typing != null) { const i = body.querySelector('.w3-add input'); if (i) { i.value = typing; i.focus(); } }
        if (playing) { const v = body.querySelector('video[data-w3v]'); const u = tryv(() => W.FYV && W.FYV.urlFor ? W.FYV.urlFor(playing) : null, null); if (v && u && u.then) u.then(src => { if (src && v.isConnected) { v.src = src; v.play().catch(() => { }); } else if (!src) say('lib', L('This video is not on this phone.', 'Dieses Video ist nicht auf diesem Handy.', 'Este vídeo no está en este móvil.')); }); }
    }
    function say(k, t) { note = { k, t }; clearTimeout(say.t); say.t = setTimeout(() => { note = { k: '', t: '' }; paint(); }, 3200); paint(); }

    /* ---------- actions ---------- */
    function act(a, b) {
        const v = b.dataset.v;
        switch (a) {
            case 'exp': { const k = b.dataset.k; exp = exp === k ? '' : k; if (k !== 'sleep') sleepH = null; if (k !== 'lib' && exp !== 'lib') playing = ''; paint(); const s = body.querySelector('[data-w3="' + k + '"]'); if (s && exp === k && s.scrollIntoView) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
            case 'focus': case 'unfocus': setFocus(a === 'focus' ? b.dataset.k : ''); return;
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
            case 'mvGo': if (!embOn('move')) setTimeout(() => show(false), 60); return;   /* the existing [data-mv="quick"] handler starts the workout player (in the widget when the Workout Lab is there) */
            case 'bought': if (call('LowiKitchen', 'listBought', b.dataset.id) !== false) say('shop', L('In the bag.', 'In der Tasche.', 'En la bolsa.')); return;
            case 'shopDel': call('LowiKitchen', 'listRemove', b.dataset.id); paint(); return;
            case 'aisle': aisle = v; paint(); return;
            case 'shopCat': { const C = tryv(() => W.LowiKitchen.CAT, null), c = C && C[v]; if (c && call('LowiKitchen', 'listAdd', c.n[li()]) !== false) say('shop', L('Added: ', 'Hinzugefügt: ', 'Añadido: ') + c.n[li()]); return; }
            case 'rec': recipeOpen = recipeOpen === b.dataset.id ? '' : b.dataset.id; paint(); return;
            case 'vid': { const p = posts().find(x => x.id === b.dataset.id); if (!p) return; if (p.vid) { playing = p.id; exp = 'lib'; paint(); } else if (!call('LowiFyEmbed', 'openOut', p)) say('lib', L('This post has no video to play.', 'Dieser Beitrag hat kein Video.', 'Esta publicación no tiene vídeo.')); return; }
            case 'vidClose': playing = ''; paint(); return;
            case 'cook': if (embOn('kitchen')) { call('LowiKitchen', 'openChallenge'); return; } show(false); call('LowiKitchen', 'openChallenge'); return;
            case 'studio': try { location.href = 'studio/' + (v ? '#' + v : ''); } catch (e) { } return;
            case 'settings': show(false); if (!call('LowiCommunityMe', 'open')) { const o = D.querySelector('.o8-cell.o8-settings'); if (o) o.click(); } return;
            case 'lang': try { const n = LANGS[(li() + 1) % 3]; if (W.LowiLang && W.LowiLang.set) W.LowiLang.set(n); } catch (e) { } setTimeout(paint, 300); return;
            case 'tut': show(false); call('LowiTutorial', 'start', {}); return;
            case 'old': show(false); H.classList.add('rd-p1-plus'); return;
            case 'close': show(false); return;
        }
    }
    /* open one room in place (or go back to all the cards): the room that was open goes back where it lives first, then the page starts
       at its top, so nothing has to be looked for further up or down */
    function setFocus(k) {
        if (k && !embOn(k)) k = '';
        if (!TILES) { const s = k && body.querySelector('.w3-grid>[data-w3="' + k + '"]'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); return; }
        if (k === focus) return;
        undock(); focus = k; body.innerHTML = ''; body.scrollTop = 0; paint(); body.scrollTop = 0;
        try { const f = body.querySelector(focus ? '.w3-back' : '[data-w3a="focus"][data-k="' + (setFocus.last || '') + '"]'); if (f) f.focus({ preventScroll: true }); } catch (e) { }
        setFocus.last = k || setFocus.last;
    }
    const pop = { tap: { t: 0, host: null }, els: [] };
    let backN = 0;
    /* 14 Dec 2026: the Workout Lab's own pages (STAGE_SEL) go on its stage, never into a popwrap (a popwrap can sit inside a machine card,
       which removes itself on Start: that threw Mirror mode away) */
    const POP_NEVER = '#rdWard3,#cshWrap,#rdDock,#rdStudio,.lsp,#r2gate,#pfHint,.lw-bx,#ltTour,.lt-tour,#mv-player,#mmOv,.co-ov,.mf-celebrate,[role="alert"],[role="status"]';
    function adopt(n, host) {
        if (!n || n.nodeType !== 1 || n.parentNode !== D.body || (n.matches && n.matches(POP_NEVER))) return;
        let cs, r; try { cs = getComputedStyle(n); r = n.getBoundingClientRect(); } catch (e) { return; }
        if (cs.position !== 'fixed' || cs.display === 'none' || r.width < innerWidth * .8 || r.height < innerHeight * .6) return;
        /* right under the tapped row (the nearest block about as wide as the widget), not at the end of a long room */
        let a = pop.tap.at && pop.tap.at.isConnected && host.contains(pop.tap.at) ? pop.tap.at : host; const hw = host.getBoundingClientRect().width;
        while (a !== host && a.parentElement && a.getBoundingClientRect().width < hw * .8) a = a.parentElement;
        let w = a.nextElementSibling;
        if (!w || !w.classList.contains('w3-popwrap')) { w = D.createElement('div'); w.className = 'w3-popwrap'; a.after(w); }
        n.setAttribute('data-w3emb', 'pop'); w.appendChild(n); if (pop.els.indexOf(n) < 0) pop.els.push(n);
        try { n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { }
    }
    function unpop() { for (const n of pop.els) if (n.isConnected && el && el.contains(n)) { n.removeAttribute('data-w3emb'); D.body.appendChild(n); } pop.els = []; }
    function build() {
        if (el) return el;
        el = D.createElement('div'); el.id = 'rdWard3'; el.setAttribute('data-rda', 'skip');   /* 13 Dec 2026: a tab, so no extra round Back (index.html LowiBackAll) */ el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', L('Widgets', 'Widgets', 'Widgets'));
        el.innerHTML = '<div class="w3-top"><button type="button" class="w3-close" data-w3a="close" aria-label="' + esc(L('Close', 'Schließen', 'Cerrar')) + '">×</button></div><div class="w3-body"></div>';   /* 13 Dec 2026: no grab bars: a tab is not pulled */
        D.body.appendChild(el); body = el.querySelector('.w3-body');
        el.addEventListener('click', e => { const b = e.target.closest('[data-w3a]'); if (!b || !el.contains(b)) return; act(b.dataset.w3a, b); });
        /* the Workout Lab in its widget: a machine's card opens under the machines, so it is brought into view */
        el.addEventListener('click', e => { if (!e.target.closest('[data-gym="st"],[data-gym="min"],[data-gym="drawer"]')) return; setTimeout(() => { const c = el.querySelector('.gy-card'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); });
        el.addEventListener('submit', e => { const f = e.target.closest('[data-w3f="shop"]'); if (!f) return; e.preventDefault(); const i = f.querySelector('input'); const v = (i.value || '').trim(); if (!v) return; i.value = ''; if (call('LowiKitchen', 'listAdd', v) !== false) say('shop', L('Added.', 'Hinzugefügt.', 'Añadido.')); });
        /* 13 Dec 2026, later (Emmanuel: "every interface that we created, all the bits and pieces should now be within a widget,
           within the widget room"): a page that opens over the app right after a tap in a widget (the coach, a recipe, a sheet ...)
           is placed inside the widget room, right under the widget it came from, instead of covering everything */
        el.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-cyc-front]')) setTimeout(dock, 0); });
        el.addEventListener('click', e => { const h = e.target.closest && e.target.closest('.w3-grid>*'); if (h && !h.classList.contains('w3-popwrap')) pop.tap = { t: Date.now(), host: h, at: e.target }; }, true);
        try {
            new MutationObserver(rs => {
                if (!isOpen()) return;
                /* 14 Dec 2026: a Workout Lab page that was just made (Mirror mode, a coach page, the celebration) goes on the stage at once */
                if (rs.some(r => Array.prototype.some.call(r.addedNodes, n => n.nodeType === 1 && n.matches && n.matches(STAGE_SEL)))) dock();
                if (Date.now() - pop.tap.t > 1500 || !pop.tap.host || !pop.tap.host.isConnected) return;
                for (const r of rs) for (const n of r.addedNodes) adopt(n, pop.tap.host);
            }).observe(D.body, { childList: true });
        } catch (e) { }
        /* 13 Dec 2026: no swipe-up-to-close: the widget room is a tab, the tabs below change rooms */
        /* 14 Dec 2026: Escape (and the phone's Back, which sends it) is one step: while a page of the Workout Lab is on its stage or a
           machine card is open, that page's own Escape closes it and the widget room stays. Read before them (capture). */
        D.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || !el.classList.contains('on')) return;
            /* 20 Dec 2026 (lead): a page opened over the room (a recipe, My cycle) closes alone: one step */
            try { if (W.LowiR2 && W.LowiR2.openCount && W.LowiR2.openCount() > 0) return; } catch (x) { }
            const ps = body.querySelector('[data-slot="player"]');
            if ((ps && ps.children.length) || el.querySelector('.gy-card') || D.querySelector('.mf-celebrate')) return;
            if (H.classList.contains('w3-cover') || Date.now() - (cover.off || 0) < 1500 || Date.now() - (stage.off || 0) < 1500) return; /* the Back that ended a workout is that one step */
            /* 19 Dec 2026: the same one step in the Kitchen. Its open sheet (shopping list, a food, spending) or its scene (Cook, the
               market) goes back to the fridge first; before, this Escape closed the whole widget room from the Cook page. */
            const kg = D.getElementById('kgOv');
            if (kg && el.contains(kg)) {
                const sh = kg.querySelector('.kg-sheet:not([hidden])');
                const bk = sh ? (sh.querySelector('.kg-sh-h .kg-bk2') || sh.querySelector('[data-kg="shut"]')) : kg.querySelector('.kg-hud .kg-x:not([data-kg="close"])');
                if (bk) { e.preventDefault(); e.stopPropagation(); bk.click(); el.setAttribute('data-back-step', String(++backN)); return; }
            }
            if (focus) setFocus(''); else show(false);
        }, true);
        const soon = () => [0, 60, 300].forEach(ms => setTimeout(dock, ms));
        D.addEventListener('click', e => { if (!isOpen() || !e.target.closest || !e.target.closest('[data-mv],[data-mm],[data-mmx],[data-coach]')) return; soon(); }, true);
        /* 14 Dec 2026: a page closed by Escape or the phone's Back leaves the stage at once too */
        D.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) soon(); });
        W.addEventListener('popstate', () => { if (isOpen()) soon(); });
        return el;
    }
    function show(v) {
        build();
        if (v) {
            if (isOpen() && !TILES) { paint(); return true; }   /* already open (a workout ended, a tab tapped again): the page stays where you were */
            if (isOpen()) undock();   /* already open (a workout ended, a tab tapped again): the open room stays open, one step back is one step */
            H.classList.remove('rd-p1-plus'); el.classList.add('on'); H.classList.add('rd-wardon'); body.innerHTML = ''; paint();
            clearInterval(emb.iv); emb.iv = setInterval(dock, 700);
            clearInterval(tick); tick = setInterval(() => { if (!D.hidden && !(D.activeElement && el.contains(D.activeElement) && D.activeElement.tagName === 'INPUT') && !playing) paint(); }, 30000);
        } else {
            undock(); clearInterval(emb.iv); emb.iv = 0; H.classList.remove('w3-cover');
            el.classList.remove('on'); H.classList.remove('rd-wardon'); clearInterval(tick); tick = 0; playing = ''; exp = ''; focus = ''; recipeOpen = ''; sleepH = null;
        }
        return true;
    }
    const isOpen = () => !!(el && el.classList.contains('on'));
    ['lowi:water', 'lowi:state', 'lowi:meal-logged', 'lowi:fast'].forEach(n => W.addEventListener(n, () => { if (isOpen()) setTimeout(paint, 50); }));
    ['lowi:sleep', 'lowi:fast'].forEach(n => D.addEventListener(n, () => { if (isOpen()) setTimeout(paint, 50); }));
    W.LowiWardV3 = { on: () => flag, show, isOpen, close: () => show(false), paint, dock, hosts, focus: k => { if (isOpen()) setFocus(k || ''); }, focused: () => focus, _html: html, _emb: EMB };
})();
