/* LOWiSPIKE Kitchen (28 Nov 2026). Emmanuel: "the grocery, the supermarket, I still don't like it. You need to delete it all ... I actually
   want a game in there ... where you can lay in bed and play ... in an actual fridge ... where you can put in the groceries that you just
   bought, digitally, because what we're doing is we're creating a digital routine before the human does it in the physical world ... They
   can throw in the garbage next to the fridge, the food that's empty ... that then turns into a little to-do ... or it will be put into
   their grocery list, based on the food that they have in the fridge and in their cabinet ... ideally I want to have a game in there that's
   a kitchen, so we can even play cooking ... simulate playing cooking like Sims". (His examples: fridge-filling games.)
   The cart bubble on Home opens this kitchen (home-blooms-v2.js shop()); Grocery Run is no longer opened.
   - The room: a red fridge (four glass shelves) and a wooden cupboard (dry food), a bin, a stove. Every food is a big tile with its own
     picture, how many you have, and a dot for how insulin-friendly it is (food-policy-core.js rateName: green / amber / red).
   - Unpack: the shopping bag holds what you just bought. Drag a food onto the fridge or the cupboard, or tap it and it puts itself away in
     its usual place. "+ Food" adds anything from the kitchen catalogue (search). "Put all away" empties the bag in one tap.
   - Used up: drag a food from a shelf into the bin. It leaves the kitchen and goes onto the shopping list (one less if you had several).
   - Shopping list: everything thrown away plus what you add. Tick "I bought it" and it lands in the bag, ready to put away: the digital
     routine before the real one. Share sends the list as text.
   - Cook: tap foods into the pan, Cook, and the plate comes with the app's insulin check of what is in it. "I ate this" logs it as a meal
     (LowiVitalsBridge.logMeal, the same rules and XP as any meal); the foods you used are taken out (one each).
   Kept in localStorage lowispike.kitchen.v1 (lowispike.* is backed up to the account). Big targets, a tap works everywhere a drag does. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiKitchen) return;
    const KEY = 'lowispike.kitchen.v1';
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const S = {
        title: ['My kitchen', 'Meine Küche', 'Mi cocina'], fridge: ['Fridge', 'Kühlschrank', 'Nevera'], cab: ['Cupboard', 'Schrank', 'Armario'], bin: ['Bin', 'Müll', 'Basura'],
        unpack: ['Unpack', 'Auspacken', 'Desempacar'], cook: ['Cook', 'Kochen', 'Cocinar'], list: ['List', 'Liste', 'Lista'],
        bag: ['Your shopping bag', 'Deine Einkaufstüte', 'Tu bolsa de la compra'], bagHint: ['Drag each food into the fridge or the cupboard, or tap it.', 'Zieh jedes Essen in den Kühlschrank oder Schrank, oder tipp darauf.', 'Arrastra cada alimento a la nevera o al armario, o tócalo.'],
        bagEmpty: ['The bag is empty. Add what you bought.', 'Die Tüte ist leer. Füg hinzu, was du gekauft hast.', 'La bolsa está vacía. Añade lo que compraste.'],
        addFood: ['+ Food', '+ Essen', '+ Comida'], allAway: ['Put all away', 'Alles einräumen', 'Guardar todo'],
        find: ['Find a food…', 'Essen suchen…', 'Buscar comida…'], pick: ['What did you buy?', 'Was hast du gekauft?', '¿Qué compraste?'], done: ['Done', 'Fertig', 'Listo'],
        emptyFridge: ['Empty. Unpack your shopping.', 'Leer. Pack deinen Einkauf aus.', 'Vacía. Desempaca tu compra.'], emptyCab: ['Empty', 'Leer', 'Vacío'],
        toList: ['{f} is on your shopping list', '{f} steht auf deiner Einkaufsliste', '{f} está en tu lista de la compra'],
        listT: ['Shopping list', 'Einkaufsliste', 'Lista de la compra'], listEmpty: ['Nothing to buy. Throw used-up food into the bin and it lands here.', 'Nichts zu kaufen. Wirf Aufgebrauchtes in den Müll, dann landet es hier.', 'Nada que comprar. Tira lo que se acabó a la basura y aparece aquí.'],
        bought: ['I bought it', 'Gekauft', 'Comprado'], boughtAll: ['I bought everything', 'Alles gekauft', 'Lo compré todo'], share: ['Share list', 'Liste teilen', 'Compartir lista'], addList: ['+ Add', '+ Hinzufügen', '+ Añadir'],
        cookT: ['Cook', 'Kochen', 'Cocinar'], cookHint: ['Tap foods to put them in the pan.', 'Tipp auf Essen, um es in die Pfanne zu legen.', 'Toca alimentos para echarlos a la sartén.'], cookGo: ['Cook it', 'Kochen', 'Cocinar'],
        cookEmpty: ['Your kitchen is empty. Unpack your shopping first.', 'Deine Küche ist leer. Pack zuerst deinen Einkauf aus.', 'Tu cocina está vacía. Desempaca primero tu compra.'],
        cooking: ['Cooking…', 'Wird gekocht…', 'Cocinando…'], plate: ['Your plate', 'Dein Teller', 'Tu plato'], ate: ['I ate this', 'Hab ich gegessen', 'Me lo comí'], again: ['Cook again', 'Nochmal kochen', 'Cocinar otra vez'],
        logged: ['Logged as a meal', 'Als Mahlzeit eingetragen', 'Registrado como comida'],
        ok: ['Insulin-friendly', 'Insulinfreundlich', 'Apto para la insulina'], mid: ['In a small portion', 'In kleiner Portion', 'En porción pequeña'], high: ['Not insulin-friendly', 'Nicht insulinfreundlich', 'No apto para la insulina'],
        close: ['Close', 'Schließen', 'Cerrar'], remove: ['Remove', 'Entfernen', 'Quitar'], usedUp: ['Used up', 'Aufgebraucht', 'Se acabó'], one: ['Use one', 'Eins verbraucht', 'Usar uno'],
        welcome: ['Welcome to your kitchen! Put your shopping away.', 'Willkommen in deiner Küche! Räum deinen Einkauf ein.', '¡Bienvenido a tu cocina! Guarda tu compra.']
    };
    const t = (k, v) => { let s = S[k] ? S[k][li()] || S[k][0] : k; for (const x in v || {}) s = s.split('{' + x + '}').join(v[x]); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    /* the catalogue: key, picture, names en/de/es, where it lives (f = fridge, c = cupboard) */
    const C = [
        ['eggs', '🥚', 'Eggs', 'Eier', 'Huevos', 'f'], ['milk', '🥛', 'Milk', 'Milch', 'Leche', 'f'], ['cheese', '🧀', 'Cheese', 'Käse', 'Queso', 'f'], ['butter', '🧈', 'Butter', 'Butter', 'Mantequilla', 'f'],
        ['yogurt', '🥣', 'Greek yogurt', 'Griechischer Joghurt', 'Yogur griego', 'f'], ['quark', '🫙', 'Cottage cheese', 'Hüttenkäse', 'Requesón', 'f'], ['cream', '🍶', 'Cream', 'Sahne', 'Nata', 'f'],
        ['chicken', '🍗', 'Chicken breast', 'Hähnchenbrust', 'Pechuga de pollo', 'f'], ['beef', '🥩', 'Beef steak', 'Rindersteak', 'Filete de ternera', 'f'], ['mince', '🍖', 'Minced beef', 'Rinderhack', 'Carne picada', 'f'],
        ['fish', '🐟', 'Fish fillet', 'Fischfilet', 'Filete de pescado', 'f'], ['salmon', '🍣', 'Salmon', 'Lachs', 'Salmón', 'f'], ['shrimp', '🍤', 'Shrimp', 'Garnelen', 'Gambas', 'f'], ['bacon', '🥓', 'Bacon', 'Speck', 'Beicon', 'f'],
        ['sausage', '🌭', 'Sausages', 'Würstchen', 'Salchichas', 'f'], ['tofu', '⬜', 'Tofu', 'Tofu', 'Tofu', 'f'],
        ['broccoli', '🥦', 'Broccoli', 'Brokkoli', 'Brócoli', 'f'], ['lettuce', '🥬', 'Lettuce', 'Salat', 'Lechuga', 'f'], ['spinach', '🍃', 'Spinach', 'Spinat', 'Espinacas', 'f'], ['cucumber', '🥒', 'Cucumber', 'Gurke', 'Pepino', 'f'],
        ['tomato', '🍅', 'Tomatoes', 'Tomaten', 'Tomates', 'f'], ['pepper', '🫑', 'Bell pepper', 'Paprika', 'Pimiento', 'f'], ['carrot', '🥕', 'Carrots', 'Karotten', 'Zanahorias', 'f'], ['zucchini', '🥒', 'Zucchini', 'Zucchini', 'Calabacín', 'f'],
        ['mushroom', '🍄', 'Mushrooms', 'Pilze', 'Champiñones', 'f'], ['avocado', '🥑', 'Avocado', 'Avocado', 'Aguacate', 'f'], ['berries', '🫐', 'Blueberries', 'Heidelbeeren', 'Arándanos', 'f'],
        ['strawberry', '🍓', 'Strawberries', 'Erdbeeren', 'Fresas', 'f'], ['lemon', '🍋', 'Lemon', 'Zitrone', 'Limón', 'f'], ['olives', '🫒', 'Olives', 'Oliven', 'Aceitunas', 'f'],
        ['juice', '🧃', 'Orange juice', 'Orangensaft', 'Zumo de naranja', 'f'], ['cola', '🥤', 'Cola', 'Cola', 'Cola', 'f'], ['cake', '🍰', 'Cake', 'Kuchen', 'Tarta', 'f'], ['water', '💧', 'Sparkling water', 'Sprudelwasser', 'Agua con gas', 'f'],
        ['apple', '🍎', 'Apples', 'Äpfel', 'Manzanas', 'c'], ['banana', '🍌', 'Bananas', 'Bananen', 'Plátanos', 'c'], ['onion', '🧅', 'Onions', 'Zwiebeln', 'Cebollas', 'c'], ['garlic', '🧄', 'Garlic', 'Knoblauch', 'Ajo', 'c'],
        ['potato', '🥔', 'Potatoes', 'Kartoffeln', 'Patatas', 'c'], ['sweetpotato', '🍠', 'Sweet potatoes', 'Süßkartoffeln', 'Boniatos', 'c'], ['rice', '🍚', 'Rice', 'Reis', 'Arroz', 'c'], ['pasta', '🍝', 'Pasta', 'Nudeln', 'Pasta', 'c'],
        ['bread', '🍞', 'Bread', 'Brot', 'Pan', 'c'], ['oats', '🌾', 'Oats', 'Haferflocken', 'Avena', 'c'], ['nuts', '🥜', 'Peanuts', 'Erdnüsse', 'Cacahuetes', 'c'], ['almonds', '🌰', 'Almonds', 'Mandeln', 'Almendras', 'c'],
        ['tuna', '🥫', 'Canned tuna', 'Thunfischdose', 'Atún en lata', 'c'], ['beans', '🫘', 'Beans', 'Bohnen', 'Alubias', 'c'], ['lentils', '🟤', 'Lentils', 'Linsen', 'Lentejas', 'c'], ['oil', '🫗', 'Olive oil', 'Olivenöl', 'Aceite de oliva', 'c'],
        ['honey', '🍯', 'Honey', 'Honig', 'Miel', 'c'], ['salt', '🧂', 'Salt', 'Salz', 'Sal', 'c'], ['coffee', '☕', 'Coffee', 'Kaffee', 'Café', 'c'], ['tea', '🍵', 'Tea', 'Tee', 'Té', 'c'],
        ['chocolate', '🍫', 'Dark chocolate', 'Zartbitterschokolade', 'Chocolate negro', 'c'], ['cookies', '🍪', 'Cookies', 'Kekse', 'Galletas', 'c'], ['chips', '🍟', 'Crisps', 'Chips', 'Patatas fritas', 'c'],
        ['cereal', '🥣', 'Cereal', 'Müsli', 'Cereales', 'c'], ['popcorn', '🍿', 'Popcorn', 'Popcorn', 'Palomitas', 'c'], ['seeds', '🌻', 'Chia seeds', 'Chiasamen', 'Semillas de chía', 'c']
    ];
    const CAT = {}; C.forEach(r => { CAT[r[0]] = { k: r[0], e: r[1], n: [r[2], r[3], r[4]], at: r[5] }; });
    const nameOf = k => { const c = CAT[k]; return c ? c.n[li()] || c.n[0] : String(k); };
    /* green / amber / red from the app's own food rules */
    const rateCache = {};
    function rate(k) {
        if (k in rateCache) return rateCache[k];
        let v = '';
        try { const P = W.LowiFoodPolicy, r = P && P.rateName && CAT[k] ? P.rateName(CAT[k].n[0]) : null; v = r && r.verdict === 'JA' ? 'ok' : r && r.verdict === 'SELTEN' ? 'mid' : r && r.verdict === 'NEIN' ? 'high' : ''; } catch (e) { v = ''; }
        return (rateCache[k] = v);
    }

    /* ---------- state ---------- */
    const blank = () => ({ v: 1, fridge: [], cab: [], bag: [], list: [] });
    function load() {
        let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
        if (!s || typeof s !== 'object') { s = blank(); s.bag = ['eggs', 'milk', 'cheese', 'chicken', 'broccoli', 'tomato', 'rice', 'almonds'].map(k => ({ k, n: k === 'eggs' ? 6 : 1 })); s.fresh = 1; }
        for (const z of ['fridge', 'cab', 'bag', 'list']) s[z] = (Array.isArray(s[z]) ? s[z] : []).filter(x => x && CAT[x.k]).map(x => ({ k: x.k, n: Math.max(1, Math.min(99, Math.round(+x.n || 1))) }));
        return s;
    }
    let st = load();
    function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
    function addTo(zone, k, n) { const z = st[zone], x = z.find(i => i.k === k); if (x) x.n = Math.min(99, x.n + (n || 1)); else z.push({ k, n: n || 1 }); }
    function takeFrom(zone, k, n) { const z = st[zone], i = z.findIndex(x => x.k === k); if (i < 0) return 0; const left = z[i].n - (n || 1); if (left > 0) { z[i].n = left; return left; } z.splice(i, 1); return 0; }
    function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) { } }

    /* ---------- the room ---------- */
    let ov = null, sheet = '', toastT = 0, pan = [], drag = null;
    function tile(x, zone, big) {
        const c = CAT[x.k], r = rate(x.k);
        return '<button type="button" class="kg-it' + (big ? ' big' : '') + '" data-kg-it="' + esc(x.k) + '" data-zone="' + zone + '" aria-label="' + esc(nameOf(x.k) + (x.n > 1 ? ', ' + x.n : '')) + '">' +
            '<span class="kg-e" aria-hidden="true">' + c.e + '</span>' + (x.n > 1 ? '<b class="kg-n">' + x.n + '</b>' : '') + (r ? '<i class="kg-dot kg-' + r + '" aria-hidden="true"></i>' : '') +
            (big ? '<span class="kg-nm">' + esc(nameOf(x.k)) + '</span>' : '') + '</button>';
    }
    function shelves(items, zone, rows, per) {
        let h = ''; for (let r = 0; r < rows; r++) { const part = items.slice(r * per, (r + 1) * per); h += '<div class="kg-shelf">' + part.map(x => tile(x, zone)).join('') + '</div>'; }
        const more = items.slice(rows * per); if (more.length) h += '<div class="kg-shelf kg-more">' + more.map(x => tile(x, zone)).join('') + '</div>';
        return h;
    }
    function roomHTML() {
        const fr = st.fridge, cb = st.cab, nl = st.list.length;
        return '<div class="kg-top"><button type="button" class="kg-x" data-kg="close" aria-label="' + esc(t('close')) + '">✕</button><b class="kg-title">' + esc(t('title')) + '</b>' +
            '<button type="button" class="kg-listbtn" data-kg="list" aria-label="' + esc(t('listT')) + '">📝' + (nl ? '<b>' + nl + '</b>' : '') + '</button></div>' +
            '<div class="kg-room">' +
            '<div class="kg-fridge" data-drop="fridge" aria-label="' + esc(t('fridge')) + '"><div class="kg-fin">' + (fr.length ? shelves(fr, 'fridge', 4, 4) : '<p class="kg-empty">' + esc(t('emptyFridge')) + '</p>') + '</div><span class="kg-handle" aria-hidden="true"></span><small class="kg-label">' + esc(t('fridge')) + '</small></div>' +
            '<div class="kg-side"><div class="kg-cab" data-drop="cab" aria-label="' + esc(t('cab')) + '"><div class="kg-cin">' + (cb.length ? shelves(cb, 'cab', 3, 3) : '<p class="kg-empty">' + esc(t('emptyCab')) + '</p>') + '</div><small class="kg-label">' + esc(t('cab')) + '</small></div>' +
            '<div class="kg-bin" data-drop="bin" aria-label="' + esc(t('bin')) + '"><span class="kg-lid" aria-hidden="true"></span><span class="kg-can" aria-hidden="true">🗑️</span><small>' + esc(t('bin')) + '</small></div></div>' +
            '</div>' +
            '<div class="kg-acts"><button type="button" class="kg-act" data-kg="bag"><span aria-hidden="true">🛍️</span>' + esc(t('unpack')) + (st.bag.length ? '<b>' + st.bag.length + '</b>' : '') + '</button>' +
            '<button type="button" class="kg-act kg-pri" data-kg="cook"><span aria-hidden="true">🍳</span>' + esc(t('cook')) + '</button></div>' +
            '<div class="kg-sheet" hidden></div><div class="kg-toast" role="status"></div>';
    }
    function paint() {
        if (!ov) return;
        const keep = sheet; ov.innerHTML = roomHTML(); sheet = ''; if (keep) openSheet(keep);
    }
    function toast(m) { const e = ov && ov.querySelector('.kg-toast'); if (!e) return; e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2400); }

    /* ---------- sheets: bag, catalogue, list, cook ---------- */
    function openSheet(kind, opt) {
        const sh = ov && ov.querySelector('.kg-sheet'); if (!sh) return;
        sheet = kind; sh.hidden = false; sh.className = 'kg-sheet kg-s-' + kind;
        let h = '';
        if (kind === 'bag') {
            h = '<div class="kg-sh-h"><b>' + esc(t('bag')) + '</b><button type="button" class="kg-close" data-kg="shut">' + esc(t('done')) + '</button></div>' +
                (st.bag.length ? '<p class="kg-hint">' + esc(t('bagHint')) + '</p><div class="kg-grid">' + st.bag.map(x => tile(x, 'bag', true)).join('') + '</div>' : '<p class="kg-hint">' + esc(t('bagEmpty')) + '</p>') +
                '<div class="kg-row"><button type="button" class="kg-btn" data-kg="catalog" data-for="bag">' + esc(t('addFood')) + '</button>' + (st.bag.length ? '<button type="button" class="kg-btn kg-pri" data-kg="allaway">' + esc(t('allAway')) + '</button>' : '') + '</div>';
        } else if (kind === 'catalog') {
            const q = String((opt && opt.q) || '').toLowerCase().trim(), forZ = (opt && opt.for) || sh.dataset.for || 'bag'; sh.dataset.for = forZ;
            const all = C.filter(r => !q || r.slice(2, 5).some(n => n.toLowerCase().includes(q)));
            h = '<div class="kg-sh-h"><b>' + esc(t('pick')) + '</b><button type="button" class="kg-close" data-kg="back">' + esc(t('done')) + '</button></div>' +
                '<input class="kg-find" type="search" data-mic placeholder="' + esc(t('find')) + '" value="' + esc(q) + '" aria-label="' + esc(t('find')) + '">' +
                '<div class="kg-grid kg-cat">' + all.map(r => tile({ k: r[0], n: 1 }, 'catalog', true)).join('') + '</div>';
        } else if (kind === 'list') {
            h = '<div class="kg-sh-h"><b>' + esc(t('listT')) + '</b><button type="button" class="kg-close" data-kg="shut">' + esc(t('done')) + '</button></div>' +
                (st.list.length ? '<ul class="kg-list">' + st.list.map(x => '<li><span class="kg-le" aria-hidden="true">' + CAT[x.k].e + '</span><span class="kg-ln">' + esc(nameOf(x.k)) + (x.n > 1 ? ' × ' + x.n : '') + '</span>' +
                    '<button type="button" class="kg-btn kg-sm kg-pri" data-kg="bought" data-k="' + esc(x.k) + '">' + esc(t('bought')) + '</button><button type="button" class="kg-del" data-kg="unlist" data-k="' + esc(x.k) + '" aria-label="' + esc(t('remove')) + '">✕</button></li>').join('') + '</ul>'
                    : '<p class="kg-hint">' + esc(t('listEmpty')) + '</p>') +
                '<div class="kg-row"><button type="button" class="kg-btn" data-kg="catalog" data-for="list">' + esc(t('addList')) + '</button>' + (st.list.length ? '<button type="button" class="kg-btn" data-kg="share">' + esc(t('share')) + '</button><button type="button" class="kg-btn kg-pri" data-kg="boughtall">' + esc(t('boughtAll')) + '</button>' : '') + '</div>';
        } else if (kind === 'cook') {
            const have = st.fridge.concat(st.cab);
            h = '<div class="kg-sh-h"><b>' + esc(t('cookT')) + '</b><button type="button" class="kg-close" data-kg="shut">' + esc(t('done')) + '</button></div>' +
                (have.length ? '<div class="kg-stove"><div class="kg-pan" data-drop="pan">' + (pan.length ? pan.map(k => '<button type="button" class="kg-inpan" data-kg="unpan" data-k="' + esc(k) + '" aria-label="' + esc(nameOf(k)) + '">' + CAT[k].e + '</button>').join('') : '<span class="kg-panhint">' + esc(t('cookHint')) + '</span>') + '</div><span class="kg-flame" aria-hidden="true"></span></div>' +
                    '<div class="kg-grid kg-pick">' + have.map(x => tile(x, 'pick', true)).join('') + '</div>' +
                    '<div class="kg-row"><button type="button" class="kg-btn kg-pri kg-wide" data-kg="cookgo"' + (pan.length ? '' : ' disabled') + '>🍳 ' + esc(t('cookGo')) + '</button></div>'
                    : '<p class="kg-hint">' + esc(t('cookEmpty')) + '</p><div class="kg-row"><button type="button" class="kg-btn kg-pri" data-kg="bag">🛍️ ' + esc(t('unpack')) + '</button></div>');
        } else if (kind === 'plate') {
            const p = opt || {};
            h = '<div class="kg-sh-h"><b>' + esc(t('plate')) + '</b><button type="button" class="kg-close" data-kg="shut">' + esc(t('done')) + '</button></div>' +
                '<div class="kg-plate"><div class="kg-dish">' + p.keys.map(k => '<span>' + CAT[k].e + '</span>').join('') + '</div><b class="kg-dname">' + esc(p.title) + '</b>' +
                '<span class="kg-verdict kg-v-' + p.v + '">' + esc(t(p.v)) + '</span></div>' +
                '<div class="kg-row"><button type="button" class="kg-btn" data-kg="cook">' + esc(t('again')) + '</button><button type="button" class="kg-btn kg-pri" data-kg="ate">' + esc(t('ate')) + '</button></div>';
            sh.dataset.plate = JSON.stringify(p);
        }
        sh.innerHTML = h;
        const f = sh.querySelector('.kg-find'); if (f) { f.addEventListener('input', () => { const pos = f.selectionStart; openSheet('catalog', { q: f.value, for: sh.dataset.for }); const g = ov.querySelector('.kg-find'); if (g) { g.focus(); try { g.setSelectionRange(pos, pos); } catch (e) { } } }); }
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    function shut() { const sh = ov && ov.querySelector('.kg-sheet'); if (sh) { sh.hidden = true; sh.innerHTML = ''; } sheet = ''; }

    /* ---------- moving food ---------- */
    function putAway(k, to) {
        const n = (st.bag.find(x => x.k === k) || {}).n || 1;
        takeFrom('bag', k, n); addTo(to || (CAT[k].at === 'f' ? 'fridge' : 'cab'), k, n); save(); buzz(10);
    }
    function binIt(k, from) { takeFrom(from, k, 1); addTo('list', k, 1); save(); buzz(16); toast(t('toList', { f: nameOf(k) })); }
    function move(k, from, to) {
        if (from === to) return false;
        if (to === 'bin') { if (from === 'fridge' || from === 'cab') { binIt(k, from); return true; } if (from === 'bag') { takeFrom('bag', k, 99); save(); return true; } return false; }
        if (to === 'pan') { if ((from === 'fridge' || from === 'cab' || from === 'pick') && pan.indexOf(k) < 0) { pan.push(k); return true; } return false; }
        if (to === 'fridge' || to === 'cab') {
            if (from === 'bag') { putAway(k, to); return true; }
            if (from === 'fridge' || from === 'cab') { const n = (st[from].find(x => x.k === k) || {}).n || 1; takeFrom(from, k, n); addTo(to, k, n); save(); return true; }
        }
        return false;
    }

    /* drag: a tile follows the finger; drop on the fridge, the cupboard, the bin or the pan. A short tap does the tap action instead. */
    function zoneAt(x, y) {
        const els = D.elementsFromPoint(x, y);
        for (const e of els) { const z = e.closest && e.closest('[data-drop]'); if (z && ov.contains(z)) return z; }
        return null;
    }
    function onDown(e) {
        const it = e.target.closest && e.target.closest('[data-kg-it]'); if (!it || !ov.contains(it)) return;
        const zone = it.dataset.zone; if (zone === 'catalog') return;
        drag = { it, k: it.dataset.kgIt, from: zone, x0: e.clientX, y0: e.clientY, on: false, ghost: null, over: null, id: e.pointerId };
    }
    function onMove(e) {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.on) {
            if (Math.hypot(dx, dy) < 8) return;
            drag.on = true; const g = D.createElement('div'); g.className = 'kg-ghost'; g.textContent = CAT[drag.k].e; ov.appendChild(g); drag.ghost = g; drag.it.classList.add('kg-lift');
            if (drag.from === 'bag' || drag.from === 'pick') { const sh = ov.querySelector('.kg-sheet'); if (sh) sh.classList.add('kg-peek'); }
            try { drag.it.setPointerCapture(e.pointerId); } catch (x) { }
        }
        e.preventDefault();
        drag.ghost.style.transform = 'translate(' + (e.clientX - 34) + 'px,' + (e.clientY - 34) + 'px)';
        const z = zoneAt(e.clientX, e.clientY);
        if (z !== drag.over) { if (drag.over) drag.over.classList.remove('kg-over'); drag.over = z; if (z) { z.classList.add('kg-over'); buzz(4); } }
    }
    function onUp(e) {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        if (!d.on) return;   /* a tap: the click handler does it */
        if (d.over) d.over.classList.remove('kg-over');
        if (d.ghost) d.ghost.remove();
        d.it.classList.remove('kg-lift');
        const sh = ov.querySelector('.kg-sheet'); if (sh) sh.classList.remove('kg-peek');
        d.it.dataset.dragged = '1'; setTimeout(() => { delete d.it.dataset.dragged; }, 50);
        const to = d.over && d.over.dataset.drop;
        if (to && move(d.k, d.from, to)) { const keep = sheet; paint(); if (keep === 'cook' || (keep === 'bag' && st.bag.length)) openSheet(keep); else if (keep === 'bag') { shut(); toast('✓'); } }
    }
    /* a tap on a food */
    function tapItem(it) {
        const k = it.dataset.kgIt, zone = it.dataset.zone;
        if (zone === 'bag') { putAway(k); paint(); if (st.bag.length) openSheet('bag'); else { shut(); toast('✓'); } return; }
        if (zone === 'catalog') { const forZ = ov.querySelector('.kg-sheet').dataset.for || 'bag'; addTo(forZ === 'list' ? 'list' : 'bag', k, 1); save(); buzz(8); toast('+ ' + nameOf(k)); return; }
        if (zone === 'pick') { if (pan.indexOf(k) < 0) pan.push(k); buzz(8); openSheet('cook'); return; }
        if (zone === 'fridge' || zone === 'cab') { foodMenu(it, k, zone); }
    }
    function foodMenu(it, k, zone) {
        const old = ov.querySelector('.kg-pop'); if (old) old.remove();
        const r = it.getBoundingClientRect(), p = D.createElement('div'); p.className = 'kg-pop';
        p.innerHTML = '<b>' + CAT[k].e + ' ' + esc(nameOf(k)) + '</b><button type="button" data-kg="useone" data-k="' + esc(k) + '" data-z="' + zone + '">' + esc(t('one')) + '</button><button type="button" data-kg="usedup" data-k="' + esc(k) + '" data-z="' + zone + '">🗑️ ' + esc(t('usedUp')) + '</button>';
        ov.appendChild(p);
        const w = p.offsetWidth, h = p.offsetHeight; p.style.left = Math.max(8, Math.min(W.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; p.style.top = Math.max(8, r.top - h - 8) + 'px';
    }

    /* ---------- cooking ---------- */
    function plateOf(keys) {
        const order = { high: 3, mid: 2, ok: 1, '': 0 }; let worst = 'ok';
        for (const k of keys) { const r = rate(k) || 'ok'; if (order[r] > order[worst]) worst = r; }
        const names = keys.map(nameOf); const title = names.length > 2 ? names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1] : names.join(' & ');
        return { keys: keys.slice(), title, v: worst };
    }
    function cookGo() {
        if (!pan.length) return;
        const sh = ov.querySelector('.kg-sheet'), panEl = sh && sh.querySelector('.kg-pan'); if (panEl) { panEl.classList.add('kg-sizzle'); const b = sh.querySelector('[data-kg="cookgo"]'); if (b) { b.disabled = true; b.textContent = t('cooking'); } }
        buzz(12);
        setTimeout(() => { const p = plateOf(pan); pan = []; openSheet('plate', p); }, 1400);
    }
    function ate() {
        const sh = ov.querySelector('.kg-sheet'); let p = null; try { p = JSON.parse(sh.dataset.plate || 'null'); } catch (e) { p = null; } if (!p) return;
        for (const k of p.keys) { if (st.fridge.some(x => x.k === k)) { if (!takeFrom('fridge', k, 1)) addTo('list', k, 1); } else if (st.cab.some(x => x.k === k)) { if (!takeFrom('cab', k, 1)) addTo('list', k, 1); } }
        save();
        try { const VB = W.LowiVitalsBridge; if (VB && VB.logMeal) VB.logMeal({ id: 'kitchen-' + Date.now().toString(36), t: p.title, lvl: p.v === 'ok' ? 'low' : p.v === 'mid' ? 'medium' : 'high', r: p.v === 'ok' ? 'ja' : p.v === 'mid' ? 'selten' : 'nein', via: 'kitchen' }); } catch (e) { }
        shut(); paint(); toast('✓ ' + t('logged'));
    }

    /* ---------- clicks ---------- */
    function onClick(e) {
        const pop = ov.querySelector('.kg-pop'); if (pop && !pop.contains(e.target)) pop.remove();
        const it = e.target.closest('[data-kg-it]'); if (it && ov.contains(it)) { if (it.dataset.dragged) return; tapItem(it); return; }
        const b = e.target.closest('[data-kg]'); if (!b) return; const a = b.dataset.kg, k = b.dataset.k;
        if (a === 'close') return close();
        if (a === 'shut') { shut(); return; }
        if (a === 'bag' || a === 'list' || a === 'cook') { openSheet(a); return; }
        if (a === 'catalog') { openSheet('catalog', { for: b.dataset.for || 'bag' }); return; }
        if (a === 'back') { const f = ov.querySelector('.kg-sheet').dataset.for; paint(); openSheet(f === 'list' ? 'list' : 'bag'); return; }
        if (a === 'allaway') { for (const x of st.bag.slice()) putAway(x.k); shut(); paint(); toast('✓'); return; }
        if (a === 'bought') { const x = st.list.find(i => i.k === k); if (x) { takeFrom('list', k, x.n); addTo('bag', k, x.n); save(); } paint(); openSheet('list'); return; }
        if (a === 'boughtall') { for (const x of st.list.slice()) { addTo('bag', x.k, x.n); } st.list = []; save(); paint(); openSheet('bag'); return; }
        if (a === 'unlist') { takeFrom('list', k, 99); save(); paint(); openSheet('list'); return; }
        if (a === 'share') { const txt = t('listT') + ':\n' + st.list.map(x => '• ' + nameOf(x.k) + (x.n > 1 ? ' × ' + x.n : '')).join('\n'); try { if (navigator.share) navigator.share({ text: txt }).catch(() => { }); else if (navigator.clipboard) { navigator.clipboard.writeText(txt); toast('✓'); } } catch (x) { } return; }
        if (a === 'unpan') { pan = pan.filter(x => x !== k); openSheet('cook'); return; }
        if (a === 'cookgo') { cookGo(); return; }
        if (a === 'ate') { ate(); return; }
        if (a === 'useone') { const z = b.dataset.z; if (!takeFrom(z, k, 1)) addTo('list', k, 1); save(); paint(); return; }
        if (a === 'usedup') { const z = b.dataset.z, x = st[z].find(i => i.k === k); takeFrom(z, k, 99); addTo('list', k, 1); save(); paint(); toast(t('toList', { f: nameOf(k) })); return; }
    }

    function open() {
        if (ov) return true;
        st = load();
        ov = D.createElement('div'); ov.id = 'kgOv'; ov.className = 'kg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('title'));
        D.body.appendChild(ov); paint();
        ov.addEventListener('click', onClick);
        ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove, { passive: false }); ov.addEventListener('pointerup', onUp); ov.addEventListener('pointercancel', onUp);
        D.documentElement.classList.add('kg-on');
        if (st.fresh) { delete st.fresh; save(); setTimeout(() => { openSheet('bag'); toast(t('welcome')); }, 350); }
        return true;
    }
    function close() { if (!ov) return; ov.remove(); ov = null; sheet = ''; pan = []; D.documentElement.classList.remove('kg-on'); }
    W.LowiKitchen = { open, close, isOpen: () => !!ov, state: () => JSON.parse(JSON.stringify(st)), rate, CAT, move, _plateOf: plateOf };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
