/* LOWiSPIKE Kitchen (28 Nov 2026), on the cart bubble (home-blooms-v2.js shop()).
   First version, Emmanuel: "I actually want a game in there ... in an actual fridge ... put in the groceries that you just bought, digitally
   ... throw in the garbage next to the fridge, the food that's empty ... it will be put into their grocery list ... play cooking".
   Second version, same night, Emmanuel: "Why would you design a kitchen with color psychology that doesn't fit my app? You know I like dark
   mode ... I want this to be very simple. When someone opens it, they need to understand ... if it's empty ... an add food button should be
   clear, and I should be able to simply upload my Quittungen ... paste in the picture, or copy paste it ... batch paste it all in there, and
   then it will organize it itself ... very important is also being able to put in the price ... there are many types of almonds ... if I
   clicked on broccoli, now I can pick the store ... I see all the broccoli styles that they have ... because I already uploaded my Quittung,
   the one that I bought is now there with the price ... how much the food in my fridge costs ... what I really care about is how much I spend
   a day, a week, a month, up to a year." (His own sheet "Regelmäßiger Einkauf, sortiert nach Jahreskosten": price, week, month, year.)
   - Dark like the rest of the app. An empty kitchen says so and shows two big buttons: Add a receipt, Add food.
   - Receipt: a photo (one or several) or pasted text (several receipts at once is fine). lowi-ai "receipt" reads it into products with their
     price; without the AI the text is read here (Lidl / Aldi style lines). A preview lists every line (non-food unticked), Put in my kitchen
     puts the food on its shelf and keeps the purchase.
   - Add food: pick the food, then the shop: that shop's real products of it (data/shop/<shop>.json, Open Food Facts, with photos), then the
     price and how many. A product you bought before comes back with its last price.
   - Bin: drag a food into the bin (or tap it > Used up): it goes on the shopping list. List: I bought it.
   - Cook: tap foods into the pan, the plate gets the app's insulin check, I ate this logs it as a meal (LowiVitalsBridge.logMeal).
   - Spending: spent today, this week, this month, this year, and every product sorted by its yearly cost (price, per week, per month, per
     year from how often you bought it), like his sheet.
   Kept in localStorage lowispike.kitchen.v1 (backed up to the account). Big targets; a tap works everywhere a drag does. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiKitchen) return;
    const KEY = 'lowispike.kitchen.v1', DAY = 864e5;
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const S = {
        title: ['My kitchen', 'Meine Küche', 'Mi cocina'], fridge: ['Fridge', 'Kühlschrank', 'Nevera'], cab: ['Cupboard', 'Schrank', 'Armario'], bin: ['Bin', 'Müll', 'Basura'],
        emptyT: ['Your kitchen is empty', 'Deine Küche ist leer', 'Tu cocina está vacía'], emptyP: ['Add what you bought. A photo of your receipt is the quickest.', 'Füg hinzu, was du gekauft hast. Ein Foto vom Kassenbon geht am schnellsten.', 'Añade lo que compraste. Una foto del ticket es lo más rápido.'],
        receipt: ['Add a receipt', 'Kassenbon hinzufügen', 'Añadir ticket'], addFood: ['Add food', 'Essen hinzufügen', 'Añadir comida'], cook: ['Cook', 'Kochen', 'Cocinar'], spend: ['Spending', 'Ausgaben', 'Gastos'], list: ['List', 'Liste', 'Lista'],
        rcT: ['Add a receipt', 'Kassenbon hinzufügen', 'Añadir ticket'], rcPhoto: ['Take or pick a photo', 'Foto machen oder wählen', 'Hacer o elegir una foto'], rcPhotoS: ['One or several receipts', 'Ein oder mehrere Kassenbons', 'Uno o varios tickets'],
        rcPaste: ['Or paste the receipt text', 'Oder den Text vom Kassenbon einfügen', 'O pega el texto del ticket'], rcPh: ['Paste one or several receipts here (from your shop app, an email, a PDF)', 'Füg hier einen oder mehrere Kassenbons ein (aus der Shop-App, einer E-Mail, einem PDF)', 'Pega aquí uno o varios tickets (de la app de la tienda, un email, un PDF)'],
        rcGo: ['Read it', 'Auslesen', 'Leer'], rcBusy: ['Reading your receipt…', 'Dein Kassenbon wird gelesen…', 'Leyendo tu ticket…'], rcFail: ['That receipt could not be read. Try a sharper photo, or paste the text.', 'Der Kassenbon ließ sich nicht lesen. Versuch ein schärferes Foto oder füg den Text ein.', 'No se pudo leer el ticket. Prueba una foto más nítida o pega el texto.'],
        rcCheck: ['Check your receipt', 'Prüf deinen Kassenbon', 'Revisa tu ticket'], rcHint: ['Untick what is not food. Tap a price to change it.', 'Nimm raus, was kein Essen ist. Tipp auf einen Preis, um ihn zu ändern.', 'Desmarca lo que no es comida. Toca un precio para cambiarlo.'],
        rcPut: ['Put in my kitchen', 'In meine Küche räumen', 'Guardar en mi cocina'], notFood: ['not food', 'kein Essen', 'no es comida'], total: ['Total', 'Summe', 'Total'],
        find: ['Find a food…', 'Essen suchen…', 'Buscar comida…'], pick: ['What did you buy?', 'Was hast du gekauft?', '¿Qué compraste?'], done: ['Done', 'Fertig', 'Listo'], back: ['Back', 'Zurück', 'Atrás'],
        which: ['Which shop?', 'Welcher Laden?', '¿Qué tienda?'], anyShop: ['Other', 'Andere', 'Otra'], loading: ['Loading…', 'Lädt…', 'Cargando…'], noProd: ['No products found for this shop. Add it as it is.', 'Für diesen Laden nichts gefunden. Füg es einfach so hinzu.', 'No hay productos para esta tienda. Añádelo tal cual.'],
        boughtBefore: ['Bought before', 'Schon gekauft', 'Comprado antes'], price: ['Price for one (€)', 'Preis pro Stück (€)', 'Precio por unidad (€)'], howMany: ['How many', 'Wie viele', 'Cuántos'], add: ['Add to my kitchen', 'In meine Küche', 'Añadir a mi cocina'],
        emptyFridge: ['Empty', 'Leer', 'Vacía'], emptyCab: ['Empty', 'Leer', 'Vacío'],
        toList: ['{f} is on your shopping list', '{f} steht auf deiner Einkaufsliste', '{f} está en tu lista de la compra'],
        listT: ['Shopping list', 'Einkaufsliste', 'Lista de la compra'], listEmpty: ['Nothing to buy. Throw used-up food into the bin and it lands here.', 'Nichts zu kaufen. Wirf Aufgebrauchtes in den Müll, dann landet es hier.', 'Nada que comprar. Tira lo que se acabó a la basura y aparece aquí.'],
        bought: ['I bought it', 'Gekauft', 'Comprado'], share: ['Share list', 'Liste teilen', 'Compartir lista'], addList: ['+ Add', '+ Hinzufügen', '+ Añadir'],
        bag: ['Put it away', 'Einräumen', 'Guárdalo'], bagHint: ['Drag each food into the fridge or the cupboard, or tap it.', 'Zieh jedes Essen in den Kühlschrank oder Schrank, oder tipp darauf.', 'Arrastra cada alimento a la nevera o al armario, o tócalo.'], allAway: ['Put all away', 'Alles einräumen', 'Guardar todo'],
        cookT: ['Cook', 'Kochen', 'Cocinar'], cookHint: ['Tap foods to put them in the pan.', 'Tipp auf Essen, um es in die Pfanne zu legen.', 'Toca alimentos para echarlos a la sartén.'], cookGo: ['Cook it', 'Kochen', 'Cocinar'],
        cookEmpty: ['Your kitchen is empty. Add what you bought first.', 'Deine Küche ist leer. Füg zuerst hinzu, was du gekauft hast.', 'Tu cocina está vacía. Añade primero lo que compraste.'],
        cooking: ['Cooking…', 'Wird gekocht…', 'Cocinando…'], plate: ['Your plate', 'Dein Teller', 'Tu plato'], ate: ['I ate this', 'Hab ich gegessen', 'Me lo comí'], again: ['Cook again', 'Nochmal kochen', 'Cocinar otra vez'], logged: ['Logged as a meal', 'Als Mahlzeit eingetragen', 'Registrado como comida'],
        ok: ['Insulin-friendly', 'Insulinfreundlich', 'Apto para la insulina'], mid: ['In a small portion', 'In kleiner Portion', 'En porción pequeña'], high: ['Not insulin-friendly', 'Nicht insulinfreundlich', 'No apto para la insulina'],
        close: ['Close', 'Schließen', 'Cerrar'], remove: ['Remove', 'Entfernen', 'Quitar'], usedUp: ['Used up', 'Aufgebraucht', 'Se acabó'], one: ['Use one', 'Eins verbraucht', 'Usar uno'],
        spT: ['Spending', 'Ausgaben', 'Gastos'], today: ['Today', 'Heute', 'Hoy'], week: ['This week', 'Diese Woche', 'Esta semana'], month: ['This month', 'Dieser Monat', 'Este mes'], year: ['This year', 'Dieses Jahr', 'Este año'],
        regular: ['Regular shopping, by yearly cost', 'Regelmäßiger Einkauf, nach Jahreskosten', 'Compra habitual, por coste anual'], colP: ['Price', 'Preis', 'Precio'], colW: ['Week', 'Woche', 'Semana'], colM: ['Month', 'Monat', 'Mes'], colY: ['Year', 'Jahr', 'Año'],
        spEmpty: ['Add a receipt or a food with its price, and your spending shows up here.', 'Füg einen Kassenbon oder ein Essen mit Preis hinzu, dann siehst du hier deine Ausgaben.', 'Añade un ticket o una comida con su precio y aquí verás tus gastos.'],
        allCost: ['All of it', 'Alles zusammen', 'Todo junto'], inKitchen: ['In your kitchen now', 'Gerade in deiner Küche', 'Ahora en tu cocina'], shareSp: ['Share overview', 'Übersicht teilen', 'Compartir resumen'],
        perYear: ['a year at this pace', 'im Jahr bei diesem Tempo', 'al año a este ritmo']
    };
    const t = (k, v) => { let s = S[k] ? S[k][li()] || S[k][0] : k; for (const x in v || {}) s = s.split('{' + x + '}').join(v[x]); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const LOC = () => ['en-IE', 'de-DE', 'es-ES'][li()];
    const eur = n => { try { return (+n || 0).toLocaleString(LOC(), { style: 'currency', currency: 'EUR' }); } catch (e) { return (Math.round((+n || 0) * 100) / 100).toFixed(2) + ' €'; } };
    /* the catalogue: key, picture, names en/de/es, where it lives (f = fridge, c = cupboard), extra words a receipt uses */
    const C = [
        ['eggs', '🥚', 'Eggs', 'Eier', 'Huevos', 'f', 'eier|ei '], ['milk', '🥛', 'Milk', 'Milch', 'Leche', 'f', 'milch'], ['cheese', '🧀', 'Cheese', 'Käse', 'Queso', 'f', 'käse|gouda|mozzarella|emmentaler|feta|parmesan'], ['butter', '🧈', 'Butter', 'Butter', 'Mantequilla', 'f', 'butter'],
        ['yogurt', '🥣', 'Yogurt and quark', 'Joghurt und Quark', 'Yogur', 'f', 'joghurt|quark|skyr'], ['quark', '🫙', 'Cottage cheese', 'Körniger Frischkäse', 'Requesón', 'f', 'körn.|körnig|hüttenkäse|cottage'], ['cream', '🍶', 'Cream', 'Sahne', 'Nata', 'f', 'sahne|schmand|creme'],
        ['chicken', '🍗', 'Chicken', 'Hähnchen', 'Pollo', 'f', 'hähnchen|huhn|chicken|pute'], ['beef', '🥩', 'Beef steak', 'Rindersteak', 'Filete de ternera', 'f', 'steak|rind'], ['mince', '🍖', 'Minced meat', 'Hackfleisch', 'Carne picada', 'f', 'hackfl|hack'],
        ['fish', '🐟', 'Fish', 'Fisch', 'Pescado', 'f', 'fisch|seelachs|kabeljau'], ['salmon', '🍣', 'Salmon', 'Lachs', 'Salmón', 'f', 'lachs'], ['shrimp', '🍤', 'Shrimp', 'Garnelen', 'Gambas', 'f', 'garnele|shrimp'], ['bacon', '🥓', 'Bacon', 'Speck', 'Beicon', 'f', 'speck|bacon'],
        ['sausage', '🌭', 'Sausages', 'Würstchen', 'Salchichas', 'f', 'wurst|würstchen|salami'], ['tofu', '⬜', 'Tofu', 'Tofu', 'Tofu', 'f', 'tofu'],
        ['broccoli', '🥦', 'Broccoli', 'Brokkoli', 'Brócoli', 'f', 'brokkoli|broccol|blumenk'], ['lettuce', '🥬', 'Lettuce', 'Salat', 'Lechuga', 'f', 'salat|romana|eisberg|rucola'], ['spinach', '🍃', 'Spinach', 'Spinat', 'Espinacas', 'f', 'spinat'], ['cucumber', '🥒', 'Cucumber', 'Gurke', 'Pepino', 'f', 'gurke'],
        ['tomato', '🍅', 'Tomatoes', 'Tomaten', 'Tomates', 'f', 'tomate|romatom'], ['pepper', '🫑', 'Peppers', 'Paprika', 'Pimientos', 'f', 'paprika|peperoni'], ['carrot', '🥕', 'Carrots', 'Karotten', 'Zanahorias', 'f', 'karotte|möhre'], ['zucchini', '🥒', 'Zucchini', 'Zucchini', 'Calabacín', 'f', 'zucchini'],
        ['mushroom', '🍄', 'Mushrooms', 'Pilze', 'Champiñones', 'f', 'pilz|champignon'], ['avocado', '🥑', 'Avocado', 'Avocado', 'Aguacate', 'f', 'avocado'], ['berries', '🫐', 'Berries', 'Beeren', 'Frutos rojos', 'f', 'beere|heidelbeer|himbeer'],
        ['strawberry', '🍓', 'Strawberries', 'Erdbeeren', 'Fresas', 'f', 'erdbeer'], ['lemon', '🍋', 'Lemon', 'Zitrone', 'Limón', 'f', 'zitrone|limette'], ['olives', '🫒', 'Olives', 'Oliven', 'Aceitunas', 'f', 'olive'],
        ['juice', '🧃', 'Juice', 'Saft', 'Zumo', 'f', 'saft'], ['cola', '🥤', 'Soft drink', 'Limo', 'Refresco', 'f', 'cola|limo|fanta|sprite'], ['cake', '🍰', 'Cake', 'Kuchen', 'Tarta', 'f', 'kuchen|torte'], ['water', '💧', 'Water', 'Wasser', 'Agua', 'f', 'wasser'],
        ['apple', '🍎', 'Apples', 'Äpfel', 'Manzanas', 'c', 'apfel|äpfel'], ['banana', '🍌', 'Bananas', 'Bananen', 'Plátanos', 'c', 'banane'], ['onion', '🧅', 'Onions', 'Zwiebeln', 'Cebollas', 'c', 'zwiebel'], ['garlic', '🧄', 'Garlic', 'Knoblauch', 'Ajo', 'c', 'knoblauch'],
        ['potato', '🥔', 'Potatoes', 'Kartoffeln', 'Patatas', 'c', 'kartoffel'], ['sweetpotato', '🍠', 'Sweet potatoes', 'Süßkartoffeln', 'Boniatos', 'c', 'süßkart|kartoffeln süß|süsskart'], ['rice', '🍚', 'Rice', 'Reis', 'Arroz', 'c', 'reis'], ['pasta', '🍝', 'Pasta', 'Nudeln', 'Pasta', 'c', 'nudel|spaghetti|penne|fusilli'],
        ['bread', '🍞', 'Bread', 'Brot', 'Pan', 'c', 'brot|brötchen|toast'], ['oats', '🌾', 'Oats', 'Haferflocken', 'Avena', 'c', 'hafer'], ['nuts', '🥜', 'Nuts', 'Nüsse', 'Frutos secos', 'c', 'nuss|nüsse|erdnuss|cashew|walnuss'], ['almonds', '🌰', 'Almonds', 'Mandeln', 'Almendras', 'c', 'mandel'],
        ['tuna', '🥫', 'Tins', 'Konserven', 'Latas', 'c', 'thunfisch|dose'], ['beans', '🫘', 'Beans', 'Bohnen', 'Alubias', 'c', 'bohne|kichererbs'], ['lentils', '🟤', 'Lentils', 'Linsen', 'Lentejas', 'c', 'linse'], ['oil', '🫗', 'Oil', 'Öl', 'Aceite', 'c', 'öl'],
        ['honey', '🍯', 'Honey and jam', 'Honig und Marmelade', 'Miel y mermelada', 'c', 'honig|marmelade|konfitüre'], ['salt', '🧂', 'Spices', 'Gewürze', 'Especias', 'c', 'salz|pfeffer|gewürz'], ['coffee', '☕', 'Coffee', 'Kaffee', 'Café', 'c', 'kaffee'], ['tea', '🍵', 'Tea', 'Tee', 'Té', 'c', 'tee'],
        ['chocolate', '🍫', 'Chocolate', 'Schokolade', 'Chocolate', 'c', 'schoko'], ['cookies', '🍪', 'Biscuits', 'Kekse', 'Galletas', 'c', 'keks|cookie'], ['chips', '🍟', 'Crisps', 'Chips', 'Patatas fritas', 'c', 'chips'],
        ['cereal', '🥣', 'Cereal', 'Müsli', 'Cereales', 'c', 'müsli|cornflakes'], ['popcorn', '🍿', 'Popcorn', 'Popcorn', 'Palomitas', 'c', 'popcorn'], ['seeds', '🌻', 'Seeds', 'Samen', 'Semillas', 'c', 'samen|chia|leinsamen']
    ];
    const CAT = {}; C.forEach(r => { CAT[r[0]] = { k: r[0], e: r[1], n: [r[2], r[3], r[4]], at: r[5], w: r[6] }; });
    const catName = k => { const c = CAT[k]; return c ? c.n[li()] || c.n[0] : ''; };
    function keyOf(name) {
        const n = ' ' + String(name || '').toLowerCase() + ' ';
        /* the longest word that matches wins ("körn" frischkäse is cottage cheese, not "käse") */
        let best = '', bl = 0; for (const r of C) for (const w of r[6].split('|')) { if (w && w.length > bl && n.indexOf(w) >= 0) { best = r[0]; bl = w.length; } }
        if (best) return best;
        for (const r of C) { if ([r[2], r[3]].some(w => n.indexOf(w.toLowerCase()) >= 0)) return r[0]; }
        return '';
    }
    const SHOPS = [['lidl', 'Lidl'], ['aldi', 'Aldi'], ['rewe', 'Rewe'], ['edeka', 'Edeka'], ['kaufland', 'Kaufland'], ['netto', 'Netto'], ['penny', 'Penny']];
    /* green / amber / red from the app's own food rules */
    const rateCache = {};
    function rateName(name) {
        if (name in rateCache) return rateCache[name];
        let v = '';
        try { const P = W.LowiFoodPolicy, r = P && P.rateName ? P.rateName(name) : null; v = r && r.verdict === 'JA' ? 'ok' : r && r.verdict === 'SELTEN' ? 'mid' : r && r.verdict === 'NEIN' ? 'high' : ''; } catch (e) { v = ''; }
        return (rateCache[name] = v);
    }
    const rate = k => rateName(CAT[k] ? CAT[k].n[0] : k);
    /* a food we know by its type is rated by the type ("Kartoffeln Süß" is a sweet potato, "Sandwich Gouda" is cheese), else by its name */
    const rateOf = it => (it && CAT[it.k]) ? rate(it.k) : rateName(nameOf(it));

    /* ---------- state ---------- */
    /* an item: {id, k (catalogue key or ''), name (the product, '' = just the food), n, price (one, €), shop, img, at} */
    const idOf = (k, name) => (k || 'x') + '|' + String(name || '').toLowerCase().trim();
    const nameOf = it => (it && it.name) || catName(it && it.k) || '?';
    const where = it => (CAT[it.k] && CAT[it.k].at) || it.at || 'f';
    function clean(x) {
        if (!x || typeof x !== 'object') return null;
        const k = CAT[x.k] ? x.k : '', name = String(x.name || '').trim().slice(0, 70);
        if (!k && !name) return null;
        const o = { id: idOf(k, name), k, name, n: Math.max(1, Math.min(99, Math.round(+x.n || 1))) };
        if (+x.price > 0) o.price = Math.round(+x.price * 100) / 100; if (x.shop) o.shop = String(x.shop).slice(0, 30);
        if (/^https:\/\/images\.openfoodfacts\.org\/images\/products\/[0-9/]+[A-Za-z0-9_.-]*\.200\.jpg$/.test(String(x.img || ''))) o.img = x.img;
        if (!k) o.at = x.at === 'c' ? 'c' : 'f';
        return o;
    }
    function load() {
        let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
        if (!s || typeof s !== 'object') s = {};
        const o = { v: 2, fridge: [], cab: [], bag: [], list: [], buys: [] };
        for (const z of ['fridge', 'cab', 'bag', 'list']) o[z] = (Array.isArray(s[z]) ? s[z] : []).map(clean).filter(Boolean);
        /* the first version filled a sample bag on a first visit; nobody bought that, so it goes */
        if (s.v !== 2 && !(s.buys || []).length) { const SAMPLE = 'eggs,milk,cheese,chicken,broccoli,tomato,rice,almonds'; const ks = o.fridge.concat(o.cab, o.bag).map(x => x.k).sort().join(','); if (ks === SAMPLE.split(',').sort().join(',')) { o.fridge = []; o.cab = []; o.bag = []; } }
        o.buys = (Array.isArray(s.buys) ? s.buys : []).filter(b => b && +b.ts > 0 && Array.isArray(b.items)).slice(-600).map(b => ({ id: String(b.id || b.ts), ts: +b.ts, shop: String(b.shop || '').slice(0, 30), items: b.items.map(i => ({ k: CAT[i.k] ? i.k : '', name: String(i.name || '').slice(0, 70), n: Math.max(1, +i.n || 1), price: Math.max(0, +i.price || 0) })) }));
        return o;
    }
    let st = load();
    function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
    function addTo(zone, it) { const x = clean(it); if (!x) return; const z = st[zone], have = z.find(i => i.id === x.id); if (have) { have.n = Math.min(99, have.n + x.n); if (x.price) have.price = x.price; if (x.shop) have.shop = x.shop; if (x.img) have.img = x.img; } else z.push(x); }
    function takeFrom(zone, id, n) { const z = st[zone], i = z.findIndex(x => x.id === id); if (i < 0) return 0; const left = z[i].n - (n || 1); if (left > 0) { z[i].n = left; return left; } z.splice(i, 1); return 0; }
    function find(zone, id) { return st[zone].find(x => x.id === id); }
    function lastPrice(it) { for (let b = st.buys.length - 1; b >= 0; b--) for (const i of st.buys[b].items) if (idOf(i.k, i.name) === idOf(it.k, it.name) && i.price > 0) return { price: i.price, shop: st.buys[b].shop }; return null; }
    function record(items, shop, ts) { const its = items.filter(i => +i.price > 0).map(i => ({ k: i.k || '', name: i.name || '', n: i.n || 1, price: +i.price })); if (!its.length) return; st.buys.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: ts || Date.now(), shop: shop || '', items: its }); }
    function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) { } }

    /* ---------- spending ---------- */
    function spending(now) {
        now = now || Date.now();
        const d = new Date(now), day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const wk0 = day0 - ((d.getDay() + 6) % 7) * DAY, mo0 = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), yr0 = new Date(d.getFullYear(), 0, 1).getTime();
        const sum = from => st.buys.filter(b => b.ts >= from && b.ts <= now + DAY).reduce((a, b) => a + b.items.reduce((x, i) => x + i.price * i.n, 0), 0);
        const per = {};
        const first = st.buys.length ? Math.min.apply(null, st.buys.map(b => b.ts)) : now;
        const weeks = Math.max(1, (now - first) / (7 * DAY));
        for (const b of st.buys) for (const i of b.items) { const id = idOf(i.k, i.name), p = per[id] || (per[id] = { k: i.k, name: i.name, price: i.price, spent: 0, last: 0 }); p.spent += i.price * i.n; if (b.ts >= p.last) { p.last = b.ts; p.price = i.price; } }
        const rows = Object.values(per).map(p => { const w = p.spent / weeks; return { k: p.k, name: p.name || catName(p.k), price: p.price, week: w, month: w * 52 / 12, year: w * 52 }; }).sort((a, b) => b.year - a.year);
        const tot = rows.reduce((a, r) => ({ week: a.week + r.week, month: a.month + r.month, year: a.year + r.year }), { week: 0, month: 0, year: 0 });
        return { today: sum(day0), week: sum(wk0), month: sum(mo0), year: sum(yr0), rows, tot };
    }
    function kitchenWorth() { return st.fridge.concat(st.cab).reduce((a, i) => a + (+i.price || 0) * i.n, 0); }

    /* ---------- shop products (data/shop/<shop>.json) ---------- */
    const shopCache = {};
    function shopData(id) { if (!shopCache[id]) shopCache[id] = fetch('data/shop/' + id + '.json').then(r => { if (!r.ok) throw new Error('x'); return r.json(); }).catch(e => { delete shopCache[id]; throw e; }); return shopCache[id]; }
    function offPhoto(im, g) {
        g = String(g || ''); if (!im || !/^[0-9]+$/.test(g)) return '';
        if (!/^(?:[0-9]{3}\/[0-9]{3}\/[0-9]{3}\/[0-9]+\/|[0-9]+\/)?(?:front|image)[A-Za-z0-9_.-]*$/.test(im)) return '';
        const folder = g.length > 8 ? g.slice(0, 3) + '/' + g.slice(3, 6) + '/' + g.slice(6, 9) + '/' + g.slice(9) : g;
        return 'https://images.openfoodfacts.org/images/products/' + (im.indexOf('/') >= 0 ? im : folder + '/' + im) + '.200.jpg';
    }
    /* that shop's products of this food: its Open Food Facts category first, then the name; sweets and snacks only for a sweet food */
    const SWEETK = /confectioner|biscuit|chocolate|dessert|candies|cakes|snack|ice-cream|sweet-spreads|cereal/;
    function productsFor(data, k) {
        const c = CAT[k]; if (!c || !data || !Array.isArray(data.rows)) return [];
        const col = n => data.cols.indexOf(n), iN = col('n'), iB = col('b'), iK = col('k'), iQ = col('q'), iG = col('g'), iM = col('im');
        const words = c.w.split('|').map(w => w.trim()).filter(w => w.length > 2);
        const en = c.n[0].toLowerCase().split(' ')[0], slugs = [en, en.replace(/s$/, ''), en.replace(/es$/, '')];
        const sweetOk = /chocolate|cookies|cake|chips|popcorn|cereal|honey|cola|juice/.test(k);
        const out = [];
        for (const r of data.rows) {
            const n = String(r[iN] || '').toLowerCase(), tags = String(r[iK] || ''), tl = tags.split('|');
            if (!sweetOk && SWEETK.test(tags)) continue;
            let sc = 0;
            if (tl.some(x => slugs.indexOf(x) >= 0 || slugs.some(sl => x === sl + 's' || x.endsWith('-' + sl) || x.endsWith('-' + sl + 's')))) sc += 3;
            for (const w of words) { if (n.indexOf(w) === 0) { sc += 2; break; } if (n.indexOf(w) > 0) { sc += 1; break; } }
            if (!sc) continue;
            out.push({ sc, name: String(r[iN]).slice(0, 70), brand: String(r[iB] || '').slice(0, 30), size: String(r[iQ] || '').slice(0, 20), img: offPhoto(r[iM], r[iG]) });
        }
        /* a product that only mentions the food in passing ("Mini Eier Vanille Mandel") only shows when nothing better is there */
        const good = out.filter(p => p.sc >= 2), use = good.length >= 4 ? good : out;
        return use.sort((a, b) => (b.sc - a.sc) || ((b.img ? 1 : 0) - (a.img ? 1 : 0))).slice(0, 60);
    }

    /* ---------- the game (29 Nov 2026) ----------
       Emmanuel: "a lot of the things that you made don't even make sense ... I want a proper game. Designed like those games ... You already
       know all the food that is insulin friendly ... You could even design a whole grocery store based off whole foods and insulin friendly
       meals and insulin friendly ingredients. I want these apps that I'm showing you replicated, but just obviously in our dark luxury
       kitchen type of mood." (His examples: Fill the Fridge, Organise the fridge, Cook & Chill, Royal Cooking.)
       Three scenes, all real food pictures (colour emoji, never the app's outline icons: [data-emoji]):
       - Kitchen: a black and brass kitchen, a lit French-door fridge with glass shelves and a door for drinks, a walnut pantry with glass
         doors, wire baskets with your new shopping on a black marble counter, a steel bin. Drag food from a basket into the fridge or the
         pantry (or tap it and it flies to its place). Drag food from a shelf into the bin and it lands on your shopping list.
       - Market: a dark luxury grocery of whole foods, aisle by aisle, insulin-friendly food first, treats last under "Sometimes". Tap a food
         and it flies into your basket; its price tag (from your receipts, or tap it to pick the shop's product and price). Take it home.
       - Cook: ingredients on a tray, a cutting board, an induction stove and a plate. Put a food on the board and chop it (tap, tap, tap;
         eggs crack, liquids pour), slide it into the pan, turn on the heat, stir, plate it: the plate gets the app's insulin check, and
         "I ate this" logs it as a meal. */
    Object.assign(S, {
        market: ['Market', 'Markt', 'Mercado'], cookS: ['Cook', 'Kochen', 'Cocinar'], receiptS: ['Receipt', 'Kassenbon', 'Ticket'],
        emptyHint: ['Fill your fridge: shop at the market or add a receipt.', 'Füll deinen Kühlschrank: kauf im Markt ein oder füg einen Kassenbon hinzu.', 'Llena tu nevera: compra en el mercado o añade un ticket.'],
        basketHint: ['Drag your shopping into the fridge or the pantry', 'Zieh deinen Einkauf in den Kühlschrank oder die Speisekammer', 'Arrastra tu compra a la nevera o la despensa'],
        pantry: ['Pantry', 'Vorrat', 'Despensa'], door: ['Door', 'Tür', 'Puerta'],
        aProduce: ['Fresh vegetables', 'Frisches Gemüse', 'Verduras frescas'], aFruit: ['Fruit', 'Obst', 'Fruta'], aProtein: ['Meat, fish and eggs', 'Fleisch, Fisch und Eier', 'Carne, pescado y huevos'],
        aDairy: ['Dairy', 'Milchprodukte', 'Lácteos'], aPantry: ['Pantry', 'Vorrat', 'Despensa'], aDrinks: ['Drinks', 'Getränke', 'Bebidas'], aTreats: ['Sometimes', 'Ab und zu', 'De vez en cuando'],
        takeHome: ['Take it home', 'Mit nach Hause', 'Llévalo a casa'], inBasket: ['in your basket', 'im Korb', 'en tu cesta'], tapToBuy: ['Tap a food to put it in your basket', 'Tipp auf ein Essen, dann kommt es in deinen Korb', 'Toca una comida para ponerla en tu cesta'],
        setPrice: ['Price', 'Preis', 'Precio'],
        tray: ['Your ingredients', 'Deine Zutaten', 'Tus ingredientes'], trayEmpty: ['Your fridge is empty. Shop at the market first.', 'Dein Kühlschrank ist leer. Kauf zuerst im Markt ein.', 'Tu nevera está vacía. Compra primero en el mercado.'],
        step1: ['Tap a food to put it on the board', 'Tipp auf ein Essen, dann kommt es aufs Brett', 'Toca un alimento para ponerlo en la tabla'],
        chop: ['Chop', 'Schneiden', 'Cortar'], crack: ['Crack', 'Aufschlagen', 'Cascar'], pour: ['Pour', 'Eingießen', 'Verter'],
        toPan: ['Into the pan', 'In die Pfanne', 'A la sartén'], heat: ['Heat', 'Hitze', 'Fuego'], stir: ['Stir', 'Rühren', 'Remover'], plateIt: ['Plate it', 'Anrichten', 'Emplatar'],
        cooked: ['Cooked!', 'Fertig!', '¡Listo!'], newDish: ['New dish', 'Neues Gericht', 'Nuevo plato']
    });
    const DOOR = { milk: 1, juice: 1, cola: 1, water: 1 };
    const AISLES = [
        ['aProduce', ['broccoli', 'spinach', 'lettuce', 'cucumber', 'tomato', 'pepper', 'zucchini', 'mushroom', 'carrot', 'onion', 'garlic', 'avocado', 'olives', 'lemon']],
        ['aProtein', ['eggs', 'chicken', 'beef', 'mince', 'fish', 'salmon', 'shrimp', 'tuna', 'tofu', 'beans', 'lentils', 'sausage', 'bacon']],
        ['aDairy', ['quark', 'yogurt', 'cheese', 'butter', 'cream', 'milk']],
        ['aFruit', ['berries', 'strawberry', 'apple', 'banana']],
        ['aPantry', ['almonds', 'nuts', 'seeds', 'oil', 'salt', 'oats', 'sweetpotato', 'potato', 'rice', 'pasta', 'bread', 'coffee', 'tea']],
        ['aDrinks', ['water', 'juice', 'cola']],
        ['aTreats', ['chocolate', 'cookies', 'cake', 'chips', 'popcorn', 'cereal', 'honey']]
    ];
    const art = it => (it && CAT[it.k] && CAT[it.k].e) || (it && it.at === 'c' ? '🥫' : '🛍️');
    const ACTION = k => k === 'eggs' ? 'crack' : /^(milk|cream|oil|juice|cola|water)$/.test(k) ? 'pour' : 'chop';
    const priceOfK = k => { for (let b = st.buys.length - 1; b >= 0; b--) for (const i of st.buys[b].items) if (i.k === k && i.price > 0) return i.price; return 0; };

    let ov = null, sheet = '', toastT = 0, drag = null, flow = null, scene = 'kitchen', ck = null;
    function food(it, zone, opt) {
        opt = opt || {};
        const r = rateOf(it);
        return '<button type="button" class="kg-f' + (opt.cls ? ' ' + opt.cls : '') + '" data-kg-it="' + esc(it.id || it.k) + '" data-zone="' + zone + '" aria-label="' + esc(nameOf(it) + (it.n > 1 ? ', ' + it.n : '') + (it.price ? ', ' + eur(it.price) : '')) + '">' +
            '<span class="kg-fe">' + art(it) + '</span>' + (it.n > 1 ? '<b class="kg-n">' + it.n + '</b>' : '') + (r && opt.dot !== false ? '<i class="kg-dot kg-' + r + '" aria-hidden="true"></i>' : '') + (opt.label ? '<span class="kg-fl">' + esc(opt.label) + '</span>' : '') + '</button>';
    }
    function shelfRows(items, per, min) {
        const rows = Math.max(min, Math.ceil(items.length / per)); let h = '';
        for (let r = 0; r < rows; r++) h += '<div class="kg-sh">' + items.slice(r * per, (r + 1) * per).map(x => food(x, x.__z)).join('') + '<i class="kg-glass" aria-hidden="true"></i></div>';
        return h;
    }
    function kitchenHTML() {
        const main = st.fridge.filter(x => !DOOR[x.k]).map(x => Object.assign({ __z: 'fridge' }, x)), door = st.fridge.filter(x => DOOR[x.k]).map(x => Object.assign({ __z: 'fridge' }, x));
        const pan = st.cab.map(x => Object.assign({ __z: 'cab' }, x)), sp = spending(), nl = st.list.length, empty = !st.fridge.length && !st.cab.length && !st.bag.length;
        const baskets = [0, 1, 2].map(b => st.bag.filter((x, i) => i % 3 === b));
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="close" aria-label="' + esc(t('close')) + '">✕</button><b class="kg-title">' + esc(t('title')) + '</b>' +
            '<button type="button" class="kg-pill" data-kg="spend" aria-label="' + esc(t('spend')) + '"><span class="kg-coin">€</span><b>' + esc(eur(sp.month)) + '</b></button>' +
            '<button type="button" class="kg-pill kg-pl" data-kg="list" aria-label="' + esc(t('listT')) + '">📝' + (nl ? '<i>' + nl + '</i>' : '') + '</button></div>' +
            '<div class="kg-stage">' +
            '<div class="kg-fridge" data-drop="fridge" aria-label="' + esc(t('fridge')) + '"><div class="kg-fbody"><i class="kg-led" aria-hidden="true"></i>' +
            '<div class="kg-fin">' + shelfRows(main, 3, 4) + '</div><div class="kg-door" aria-label="' + esc(t('door')) + '">' + shelfRows(door, 1, 4) + '</div></div>' +
            '<i class="kg-handle l" aria-hidden="true"></i><i class="kg-handle r" aria-hidden="true"></i><small class="kg-tag">' + esc(t('fridge')) + '</small></div>' +
            '<div class="kg-pantry" data-drop="cab" aria-label="' + esc(t('pantry')) + '"><div class="kg-pin">' + shelfRows(pan, 2, 4) + '</div><i class="kg-knob" aria-hidden="true"></i><small class="kg-tag">' + esc(t('pantry')) + '</small></div>' +
            '</div>' +
            '<div class="kg-counter">' + (empty ? '<p class="kg-hint1">' + esc(t('emptyHint')) + '</p>' : st.bag.length ? '<p class="kg-hint1">↑ ' + esc(t('basketHint')) + '</p>' : '') +
            '<div class="kg-baskets">' + baskets.map(b => '<div class="kg-basket"><div class="kg-bin-in">' + b.slice(0, 5).map(x => food(x, 'bag', { dot: false })).join('') + '</div><i class="kg-wire" aria-hidden="true"></i>' + (b.length > 5 ? '<b class="kg-more">+' + (b.length - 5) + '</b>' : '') + '</div>').join('') +
            '<div class="kg-trash" data-drop="bin" aria-label="' + esc(t('bin')) + '"><i class="kg-lid" aria-hidden="true"></i><i class="kg-can" aria-hidden="true"></i><small>' + esc(t('bin')) + '</small></div></div></div>' +
            '<div class="kg-bar"><button type="button" class="kg-rb' + (empty ? ' kg-glow' : '') + '" data-kg="market"><span>🛒</span><b>' + esc(t('market')) + '</b></button>' +
            '<button type="button" class="kg-rb" data-kg="receipt"><span>🧾</span><b>' + esc(t('receiptS')) + '</b></button>' +
            '<button type="button" class="kg-rb kg-hot" data-kg="cook"><span>🍳</span><b>' + esc(t('cookS')) + '</b></button></div>';
    }
    function marketHTML() {
        const n = st.bag.reduce((a, x) => a + x.n, 0);
        const words = k => esc([].concat(CAT[k].n, CAT[k].w.split('|')).join(' ').toLowerCase());
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="home" aria-label="' + esc(t('back')) + '">‹</button><b class="kg-title">' + esc(t('market')) + '</b></div>' +
            '<div class="kg-mk"><input class="kg-find" type="search" data-mic placeholder="' + esc(t('find')) + '" aria-label="' + esc(t('find')) + '"><p class="kg-mkh">' + esc(t('tapToBuy')) + '</p>' +
            AISLES.map(([a, ks]) => { const list = ks.filter(k => CAT[k]); if (!list.length) return '';
                return '<section class="kg-aisle' + (a === 'aTreats' ? ' kg-treat' : '') + '"><h3>' + esc(t(a)) + '</h3><div class="kg-plank">' + list.map(k => { const p = priceOfK(k);
                    return '<div class="kg-slot" data-q="' + words(k) + '">' + food({ id: k, k, name: '', n: 1 }, 'market', { label: catName(k) }) + '<button type="button" class="kg-ptag" data-kg="price" data-k="' + k + '">' + (p ? esc(eur(p)) : esc(t('setPrice'))) + '</button></div>'; }).join('') + '</div></section>'; }).join('') +
            '</div><div class="kg-cart"><span class="kg-cartb" data-cart>🧺<b' + (n ? '' : ' hidden') + '>' + n + '</b></span><span class="kg-carts">' + esc(n + ' ' + t('inBasket')) + '</span><button type="button" class="kg-go" data-kg="home"' + (n ? '' : ' disabled') + '>' + esc(t('takeHome')) + '</button></div>';
    }
    function cookHTML() {
        const have = st.fridge.concat(st.cab), c = ck, onBoard = c.board ? (find('fridge', c.board) || find('cab', c.board)) : null;
        const act = onBoard ? ACTION(onBoard.k) : 'chop', done = onBoard && c.chops >= 3;
        const pieces = it => [0, 1, 2].map(i => '<span class="kg-pc p' + i + '">' + art(it) + '</span>').join('');
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="home" aria-label="' + esc(t('back')) + '">‹</button><b class="kg-title">' + esc(t('cookS')) + '</b></div>' +
            '<div class="kg-tray"><small>' + esc(t('tray')) + '</small><div class="kg-trow">' + (have.length ? have.map(x => food(x, 'tray')).join('') : '<p class="kg-hint">' + esc(t('trayEmpty')) + '</p>') + '</div></div>' +
            '<div class="kg-bench">' +
            '<div class="kg-board' + (onBoard ? ' has' : '') + '" data-drop="board">' + (onBoard ? (done ? '<div class="kg-cut">' + pieces(onBoard) + '</div>' : '<span class="kg-whole' + (c.hit ? ' hit' : '') + '">' + art(onBoard) + '</span>') + '<i class="kg-knife' + (c.hit ? ' down' : '') + '" aria-hidden="true">' + (act === 'chop' ? '🔪' : act === 'crack' ? '🥄' : '🫗') + '</i>' +
                '<div class="kg-dots3">' + [0, 1, 2].map(i => '<i class="' + (i < c.chops ? 'on' : '') + '"></i>').join('') + '</div>' : '<span class="kg-boardh">' + esc(t('step1')) + '</span>') + '</div>' +
            '<div class="kg-stove' + (c.heat ? ' on' : '') + '"><div class="kg-ring" style="--p:' + Math.round(c.prog * 100) + '"></div><div class="kg-pan" data-drop="pan">' + c.pan.map((id, i) => { const it = find('fridge', id) || find('cab', id); return it ? '<span class="kg-pp" style="--i:' + i + '">' + pieces(it) + '</span>' : ''; }).join('') +
                (c.heat && c.pan.length ? '<i class="kg-steam s1"></i><i class="kg-steam s2"></i><i class="kg-steam s3"></i>' : '') + '</div><i class="kg-phandle" aria-hidden="true"></i></div></div>' +
            '<div class="kg-cbar">' + (onBoard ? (done ? '<button type="button" class="kg-cb kg-hot" data-kg="topan">' + esc(t('toPan')) + ' →</button>' : '<button type="button" class="kg-cb kg-hot kg-big" data-kg="chop">' + esc(t(act)) + '</button>')
                : '<button type="button" class="kg-cb' + (c.heat ? ' on' : '') + '" data-kg="heat"' + (c.pan.length ? '' : ' disabled') + '>🔥 ' + esc(t('heat')) + '</button><button type="button" class="kg-cb" data-kg="stir"' + (c.heat && c.pan.length ? '' : ' disabled') + '>🥄 ' + esc(t('stir')) + '</button><button type="button" class="kg-cb kg-hot" data-kg="plate"' + (c.pan.length ? '' : ' disabled') + '>🍽️ ' + esc(t('plateIt')) + '</button>') + '</div>';
    }
    function paint() {
        if (!ov) return;
        const keep = sheet, mk = ov.querySelector('.kg-mk'), mkTop = mk ? mk.scrollTop : 0; ov.className = 'kg kg-' + scene; ov.setAttribute('data-emoji', '');
        ov.innerHTML = (scene === 'market' ? marketHTML() : scene === 'cook' ? cookHTML() : kitchenHTML()) + '<div class="kg-sheet" hidden></div><div class="kg-toast" role="status"></div>';
        sheet = ''; if (keep) openSheet(keep, { keepScroll: true });
        const f = ov.querySelector('.kg-mk .kg-find'); if (f) f.addEventListener('input', () => { const q = f.value.toLowerCase().trim(); ov.querySelectorAll('.kg-slot').forEach(s => { s.hidden = !!q && s.dataset.q.indexOf(q) < 0; }); ov.querySelectorAll('.kg-aisle').forEach(a => { a.hidden = !a.querySelector('.kg-slot:not([hidden])'); }); });
        if (scene === 'market' && mkTop) { const m = ov.querySelector('.kg-mk'); if (m) m.scrollTop = mkTop; }
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    function go(sc) { scene = sc; if (sc === 'cook') ck = ck || newCook(); else stopHeat(); flow = null; shut(); paint(); const m = ov.querySelector('.kg-mk'); if (m) m.scrollTop = 0; }
    const newCook = () => ({ board: '', chops: 0, pan: [], heat: false, prog: 0, hit: false });
    function toast(m) { const e = ov && ov.querySelector('.kg-toast'); if (!e) return; e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
    const head = (title, act) => '<div class="kg-sh-h"><b>' + esc(title) + '</b><button type="button" class="kg-close" data-kg="' + (act || 'shut') + '">' + esc(t(act === 'shut' || !act ? 'done' : 'back')) + '</button></div>';
    /* a food flies from one place to another (game feel) */
    function fly(fromEl, toEl, emoji, done) {
        try {
            if (!fromEl || !toEl || !ov.animate) { if (done) done(); return; }
            const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect(), g = D.createElement('div'); g.className = 'kg-fly'; g.textContent = emoji; ov.appendChild(g);
            const x0 = a.left + a.width / 2 - 30, y0 = a.top + a.height / 2 - 30, x1 = b.left + b.width / 2 - 30, y1 = b.top + Math.min(b.height / 2, 60) - 30;
            const an = g.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1)' }, { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 80) + 'px) scale(1.25)', offset: .5 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' });
            an.onfinish = () => { g.remove(); toEl.classList.add('kg-bump'); setTimeout(() => toEl.classList.remove('kg-bump'), 300); if (done) done(); };
        } catch (e) { if (done) done(); }
    }

    /* ---------- sheets (receipt, review, which shop, list, spending) ---------- */
    function openSheet(kind, opt) {
        const sh = ov && ov.querySelector('.kg-sheet'); if (!sh) return;
        sheet = kind; sh.hidden = false; sh.className = 'kg-sheet kg-s-' + kind; opt = opt || {};
        let h = '';
        if (kind === 'receipt') {
            h = head(t('rcT')) + '<label class="kg-big kg-pri kg-file"><input type="file" accept="image/*" multiple hidden data-kg-file><span aria-hidden="true">📷</span><span>' + esc(t('rcPhoto')) + '<small>' + esc(t('rcPhotoS')) + '</small></span></label>' +
                '<p class="kg-or">' + esc(t('rcPaste')) + '</p><textarea class="kg-ta" rows="6" placeholder="' + esc(t('rcPh')) + '"></textarea>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="rcgo">' + esc(t('rcGo')) + '</button><p class="kg-err" role="status"></p>';
        } else if (kind === 'reading') {
            h = '<div class="kg-busy"><i class="kg-spin" aria-hidden="true"></i><b>' + esc(t('rcBusy')) + '</b></div>';
        } else if (kind === 'review') {
            const R = flow && flow.receipts || [];
            h = head(t('rcCheck')) + '<p class="kg-hint">' + esc(t('rcHint')) + '</p>' + R.map((r, ri) => '<div class="kg-rc"><div class="kg-rch"><b>' + esc(r.store || '🧾') + '</b><small>' + esc(r.date || '') + '</small></div>' +
                r.items.map((i, ii) => '<label class="kg-rl' + (i.on ? '' : ' off') + '"><input type="checkbox" data-rc="' + ri + ':' + ii + '"' + (i.on ? ' checked' : '') + '><span class="kg-rle" aria-hidden="true">' + ((CAT[i.k] && CAT[i.k].e) || (i.food ? '🛍️' : '👕')) + '</span><span class="kg-rln">' + esc(i.name) + (i.qty > 1 ? ' <em>× ' + i.qty + '</em>' : '') + (i.food ? '' : ' <em>· ' + esc(t('notFood')) + '</em>') + '</span>' +
                    '<input class="kg-rp" type="text" inputmode="decimal" data-rp="' + ri + ':' + ii + '" value="' + esc(i.total ? String(i.total.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '" aria-label="' + esc(t('price')) + '"></label>').join('') + '</div>').join('') +
                '<div class="kg-rt"><span>' + esc(t('total')) + '</span><b data-kg-rt>' + esc(eur(reviewTotal())) + '</b></div><button type="button" class="kg-btn kg-pri kg-wide" data-kg="rcput">' + esc(t('rcPut')) + '</button>';
        } else if (kind === 'which') {
            const k = flow.k, c = CAT[k], before = flow.before || [];
            h = head((c.e + ' ') + (c.n[li()] || c.n[0])) +
                (before.length ? '<p class="kg-sub">' + esc(t('boughtBefore')) + '</p><div class="kg-prods">' + before.map((p, i) => prodRow(p, 'b' + i)).join('') + '</div>' : '') +
                '<p class="kg-sub">' + esc(t('which')) + '</p><div class="kg-shops">' + SHOPS.map(s => '<button type="button" class="kg-chip' + (flow.shop === s[0] ? ' on' : '') + '" data-kg="shop" data-s="' + s[0] + '">' + esc(s[1]) + '</button>').join('') +
                '<button type="button" class="kg-chip' + (flow.shop === '-' ? ' on' : '') + '" data-kg="shop" data-s="-">' + esc(t('anyShop')) + '</button></div>' +
                (flow.shop && flow.shop !== '-' ? (flow.loading ? '<p class="kg-hint">' + esc(t('loading')) + '</p>' : (flow.prods.length ? '<div class="kg-prods">' + flow.prods.map((p, i) => prodRow(p, 'p' + i)).join('') + '</div>' : '<p class="kg-hint">' + esc(t('noProd')) + '</p>')) : '') +
                '<div class="kg-buy"><label><span>' + esc(t('price')) + '</span><input class="kg-price" type="text" inputmode="decimal" placeholder="0,00" value="' + esc(flow.price ? String(flow.price.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '"></label>' +
                '<div class="kg-qty"><span>' + esc(t('howMany')) + '</span><button type="button" data-kg="qm" aria-label="−">−</button><b>' + flow.n + '</b><button type="button" data-kg="qp" aria-label="+">+</button></div></div>' +
                '<div class="kg-sel">' + (flow.pick && flow.pick.img ? '<img class="kg-ph" alt="" src="' + esc(flow.pick.img) + '">' : '<span class="kg-e">' + c.e + '</span>') + '<span>' + esc(flow.pick ? flow.pick.name : catName(k)) + '</span></div>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="addit">' + esc(t('add')) + '</button>';
        } else if (kind === 'list') {
            h = head(t('listT')) + (st.list.length ? '<ul class="kg-list">' + st.list.map(x => '<li><span class="kg-le">' + art(x) + '</span><span class="kg-ln">' + esc(nameOf(x)) + (x.n > 1 ? ' × ' + x.n : '') + (x.price ? ' <em>' + esc(eur(x.price)) + '</em>' : '') + '</span>' +
                '<button type="button" class="kg-btn kg-sm kg-pri" data-kg="bought" data-id="' + esc(x.id) + '">' + esc(t('bought')) + '</button><button type="button" class="kg-del" data-kg="unlist" data-id="' + esc(x.id) + '" aria-label="' + esc(t('remove')) + '">✕</button></li>').join('') + '</ul>'
                : '<p class="kg-hint">' + esc(t('listEmpty')) + '</p>') +
                '<div class="kg-row">' + (st.list.length ? '<button type="button" class="kg-btn" data-kg="share">' + esc(t('share')) + '</button>' : '') + '</div>';
        } else if (kind === 'spend') {
            const sp = spending(), worth = kitchenWorth();
            h = head(t('spT')) + '<div class="kg-sp4">' + [['today', sp.today], ['week', sp.week], ['month', sp.month], ['year', sp.year]].map(x => '<div><small>' + esc(t(x[0])) + '</small><b>' + esc(eur(x[1])) + '</b></div>').join('') + '</div>' +
                (worth ? '<p class="kg-worth">' + esc(t('inKitchen')) + ': <b>' + esc(eur(worth)) + '</b></p>' : '') +
                (sp.rows.length ? '<p class="kg-sub">' + esc(t('regular')) + '</p><div class="kg-tab"><div class="kg-tr kg-th"><span></span><span>' + esc(t('colP')) + '</span><span>' + esc(t('colW')) + '</span><span>' + esc(t('colM')) + '</span><span>' + esc(t('colY')) + '</span></div>' +
                    sp.rows.map(r => '<div class="kg-tr"><span>' + esc(r.name) + '</span><span>' + esc(eur(r.price)) + '</span><span>' + esc(eur(r.week)) + '</span><span>' + esc(eur(r.month)) + '</span><span>' + esc(eur(r.year)) + '</span></div>').join('') +
                    '<div class="kg-tr kg-tt"><span>' + esc(t('allCost')) + '</span><span></span><span>' + esc(eur(sp.tot.week)) + '</span><span>' + esc(eur(sp.tot.month)) + '</span><span>' + esc(eur(sp.tot.year)) + '</span></div></div>' +
                    '<p class="kg-hint kg-small">' + esc(eur(sp.tot.year)) + ' ' + esc(t('perYear')) + '</p><button type="button" class="kg-btn kg-wide" data-kg="sharesp">' + esc(t('shareSp')) + '</button>'
                    : '<p class="kg-hint">' + esc(t('spEmpty')) + '</p><button type="button" class="kg-btn kg-pri kg-wide" data-kg="receipt">🧾 ' + esc(t('receipt')) + '</button>');
        } else if (kind === 'plate') {
            const p = opt;
            h = head(t('cooked')) + '<div class="kg-plate"><div class="kg-dish">' + p.items.map(it => '<span>' + art(it) + '</span>').join('') + '</div><b class="kg-dname">' + esc(p.title) + '</b>' +
                '<span class="kg-verdict kg-v-' + p.v + '">' + esc(t(p.v)) + '</span></div>' +
                '<div class="kg-row"><button type="button" class="kg-btn" data-kg="newdish">' + esc(t('newDish')) + '</button><button type="button" class="kg-btn kg-pri" data-kg="ate">' + esc(t('ate')) + '</button></div>';
            sh.dataset.plate = JSON.stringify({ ids: p.ids, title: p.title, v: p.v });
        }
        const keepTop = opt.keepScroll ? sh.scrollTop : 0;
        sh.innerHTML = h; sh.scrollTop = keepTop;
        const fi = sh.querySelector('[data-kg-file]'); if (fi) fi.addEventListener('change', () => { const files = [].slice.call(fi.files || []); if (files.length) readReceipts({ files }); });
        sh.querySelectorAll('[data-rc]').forEach(c => c.addEventListener('change', () => { const [a, b] = c.dataset.rc.split(':').map(Number); flow.receipts[a].items[b].on = c.checked; c.closest('.kg-rl').classList.toggle('off', !c.checked); const tt = sh.querySelector('[data-kg-rt]'); if (tt) tt.textContent = eur(reviewTotal()); }));
        sh.querySelectorAll('[data-rp]').forEach(c => c.addEventListener('input', () => { const [a, b] = c.dataset.rp.split(':').map(Number), v = money(c.value); const it = flow.receipts[a].items[b]; it.total = v; it.price = it.qty ? Math.round(v / it.qty * 100) / 100 : v; const tt = sh.querySelector('[data-kg-rt]'); if (tt) tt.textContent = eur(reviewTotal()); }));
        const pr = sh.querySelector('.kg-price'); if (pr) pr.addEventListener('input', () => { flow.price = money(pr.value); });
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    function prodRow(p, id) { const on = flow.pick && flow.pick.name === p.name; return '<button type="button" class="kg-prod' + (on ? ' on' : '') + '" data-kg="prod" data-p="' + id + '">' + (p.img ? '<img alt="" loading="lazy" src="' + esc(p.img) + '">' : '<span class="kg-e">' + ((CAT[flow.k] && CAT[flow.k].e) || '🛍️') + '</span>') + '<span><b>' + esc(p.name) + '</b><small>' + esc([p.brand, p.size, p.price ? eur(p.price) : '', p.shop].filter(Boolean).join(' · ')) + '</small></span></button>'; }
    function shut() { const sh = ov && ov.querySelector('.kg-sheet'); if (sh) { sh.hidden = true; sh.innerHTML = ''; } sheet = ''; }
    const money = v => { const n = parseFloat(String(v || '').replace(/[^0-9,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };

    /* ---------- receipts ---------- */
    function reviewTotal() { return (flow && flow.receipts || []).reduce((a, r) => a + r.items.filter(i => i.on).reduce((x, i) => x + (+i.total || 0), 0), 0); }
    /* without the AI: read shop-receipt text here (Lidl / Aldi style: "name   1,29 A", "name  1,89 x 3   5,67 A", a weight line, "Preisvorteil -0,80") */
    function parseLocal(text) {
        const out = []; let cur = null, items = [], store = '';
        const flush = () => { if (items.length) out.push({ store, date: '', items }); items = []; };
        for (let raw of String(text || '').split(/\r?\n/)) {
            const line = raw.replace(/\s+/g, ' ').trim(); if (!line) continue;
            const low = line.toLowerCase();
            if (/^(lidl|aldi|rewe|edeka|kaufland|netto|penny|famila)\b/.test(low)) { flush(); store = line.split(' ')[0]; continue; }
            if (/^(zu zahlen|summe|total|gesamt|kreditkarte|ec-?karte|bar\b|mwst|netto|brutto|[ab] \d+ ?%)/.test(low)) { cur = null; if (/^(zu zahlen|summe|total)/.test(low)) flush(); continue; }
            if (/preisvorteil|rabatt|coupon|ersparnis/.test(low)) { const m = /(-?\d+[.,]\d{2})\s*$/.exec(line); if (cur && m) { const d = Math.abs(money(m[1].replace('-', ''))); cur.total = Math.max(0, Math.round((cur.total - d) * 100) / 100); cur.price = Math.round(cur.total / cur.qty * 100) / 100; } continue; }
            if (/^\d+[.,]\d+ ?kg ?x/.test(low)) continue;
            let m = /^(.+?)\s+(\d+[.,]\d{2})\s*x\s*(\d+)\s+(\d+[.,]\d{2})\s*[A-Z]?$/.exec(line);
            if (m) { cur = { name: m[1].trim(), qty: +m[3], price: money(m[2]), total: money(m[4]) }; }
            else { m = /^(.+?)\s+(-?\d+[.,]\d{2})\s*([A-Z])?$/.exec(line); if (!m || /^-/.test(m[2])) continue; cur = { name: m[1].trim(), qty: 1, price: money(m[2]), total: money(m[2]) }; cur.vat = m[3] || ''; }
            const nonFood = /-\d{6,}\b|boxershort|t-shirt|shirt|socken|hose|pfand|tüte|tragetasche|batterie|kerze|spülmittel|waschmittel/i.test(cur.name);
            const k = keyOf(cur.name);
            items.push(Object.assign(cur, { food: !nonFood, k, at: k ? CAT[k].at : 'f' }));
        }
        flush(); return out;
    }
    function toB64(file) { return new Promise((res, rej) => { const img = new Image(), url = URL.createObjectURL(file); img.onload = () => { try { const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url); res(d.split(',')[1]); } catch (e) { rej(e); } }; img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); }; img.src = url; }); }
    async function readReceipts(src) {
        const keys = C.map(r => r[0]), A = W.LowiAsk;
        openSheet('reading');
        let receipts = [];
        try {
            if (src.files) { for (const f of src.files.slice(0, 8)) { const b64 = await toB64(f); const j = await A.call({ action: 'receipt', image: b64, keys }); receipts = receipts.concat(j.receipts || []); } }
            else {
                try { const j = A && A.call ? await A.call({ action: 'receipt', text: src.text, keys }) : null; receipts = (j && j.receipts) || []; } catch (e) { receipts = []; }
                if (!receipts.length) receipts = parseLocal(src.text);
            }
        } catch (e) { if (src.text) receipts = parseLocal(src.text); }
        receipts = receipts.filter(r => r && r.items && r.items.length);
        if (!receipts.length) { openSheet('receipt'); const er = ov.querySelector('.kg-err'); if (er) er.textContent = t('rcFail'); const ta = ov.querySelector('.kg-ta'); if (ta && src.text) ta.value = src.text; return; }
        flow = { receipts: receipts.map(r => ({ store: r.store || '', date: r.date || '', items: r.items.map(i => ({ name: i.name, qty: Math.max(1, +i.qty || 1), price: +i.price || 0, total: +i.total || (+i.price || 0) * (+i.qty || 1), food: i.food !== false, k: CAT[i.k] ? i.k : keyOf(i.name), at: i.at === 'c' ? 'c' : 'f', on: i.food !== false })) })) };
        openSheet('review');
    }
    function putReceipts() {
        let n = 0;
        for (const r of flow.receipts) {
            const ts = r.date ? Math.min(Date.now(), new Date(r.date + 'T12:00:00').getTime() || Date.now()) : Date.now();
            const chosen = r.items.filter(i => i.on);
            for (const i of chosen) { addTo('bag', { k: i.k, name: i.name, n: i.qty, price: i.price, shop: r.store, at: i.at }); n++; }
            record(chosen.map(i => ({ k: i.k, name: i.name, n: i.qty, price: i.price })), r.store, ts);
        }
        save(); flow = null; buzz(12); shut(); go('kitchen'); if (n) toast('✓ ' + n);
        return n;
    }

    /* ---------- adding one food ---------- */
    function startFood(k) {
        const before = [], seen = {};
        for (let b = st.buys.length - 1; b >= 0; b--) for (const i of st.buys[b].items) { const id = idOf(i.k, i.name); if (i.k === k && i.name && !seen[id]) { seen[id] = 1; before.push({ name: i.name, price: i.price, shop: st.buys[b].shop }); } }
        flow = { k, before: before.slice(0, 6), shop: '', prods: [], loading: false, pick: null, price: 0, n: 1 };
        if (before[0]) { flow.pick = { k, name: before[0].name, shop: before[0].shop }; flow.price = before[0].price; }
        openSheet('which');
    }
    function pickShop(id) {
        flow.shop = id; flow.prods = [];
        if (id === '-') { openSheet('which', { keepScroll: true }); return; }
        flow.loading = true; openSheet('which', { keepScroll: true });
        shopData(id).then(d => { if (!flow || flow.shop !== id) return; flow.loading = false; flow.prods = productsFor(d, flow.k); openSheet('which', { keepScroll: true }); }, () => { if (!flow) return; flow.loading = false; openSheet('which', { keepScroll: true }); });
    }
    function addIt() {
        const pr = ov.querySelector('.kg-price'); if (pr) flow.price = money(pr.value);
        const shopName = flow.pick && flow.pick.shop || (SHOPS.find(s => s[0] === flow.shop) || [])[1] || '';
        const it = { k: flow.k, name: flow.pick ? flow.pick.name : '', n: flow.n, price: flow.price, shop: shopName, img: flow.pick && flow.pick.img };
        addTo(scene === 'market' ? 'bag' : where({ k: flow.k }) === 'c' ? 'cab' : 'fridge', it);
        record([{ k: it.k, name: it.name, n: it.n, price: it.price }], shopName, Date.now());
        save(); buzz(10); const nm = nameOf(it), k = flow.k; flow = null; shut(); paint(); toast('✓ ' + nm); if (scene === 'market') { const s = ov.querySelector('.kg-slot [data-kg-it="' + k + '"]'), c = ov.querySelector('[data-cart]'); fly(s, c, art({ k })); }
    }


    /* ---------- moving food ---------- */
    function putAway(id, to) { const it = find('bag', id); if (!it) return; takeFrom('bag', id, it.n); addTo(to || (where(it) === 'c' ? 'cab' : 'fridge'), it); save(); buzz(10); }
    function binIt(id, from) { const it = find(from, id); if (!it) return; takeFrom(from, id, 1); addTo('list', Object.assign({}, it, { n: 1 })); save(); buzz(16); toast(t('toList', { f: nameOf(it) })); }
    const inKitchen = id => find('fridge', id) || find('cab', id);
    function move(id, from, to) {
        if (from === to) return false;
        if (to === 'bin') { if (from === 'fridge' || from === 'cab') { binIt(id, from); return true; } if (from === 'bag') { takeFrom('bag', id, 99); save(); return true; } return false; }
        if (to === 'board') { if (from === 'tray' && inKitchen(id)) { ck = ck || newCook(); ck.board = id; ck.chops = 0; return true; } return false; }
        if (to === 'pan') { ck = ck || newCook(); if (from === 'tray' && inKitchen(id) && ck.pan.indexOf(id) < 0) { ck.pan.push(id); return true; } return false; }
        if (to === 'fridge' || to === 'cab') {
            if (from === 'bag') { putAway(id, to); return true; }
            if (from === 'fridge' || from === 'cab') { const it = find(from, id); if (!it) return false; takeFrom(from, id, it.n); addTo(to, it); save(); return true; }
        }
        return false;
    }
    function zoneAt(x, y) { for (const e of D.elementsFromPoint(x, y)) { const z = e.closest && e.closest('[data-drop]'); if (z && ov.contains(z)) return z; } return null; }
    function onDown(e) {
        const it = e.target.closest && e.target.closest('[data-kg-it]'); if (!it || !ov.contains(it)) return;
        const zone = it.dataset.zone; if (zone === 'market') return;
        drag = { it, id: it.dataset.kgIt, from: zone, x0: e.clientX, y0: e.clientY, on: false, ghost: null, over: null, pid: e.pointerId };
    }
    function onMove(e) {
        if (!drag || e.pointerId !== drag.pid) return;
        const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.on) {
            if (Math.hypot(dx, dy) < 8) return;
            drag.on = true; const g = D.createElement('div'); g.className = 'kg-ghost'; g.textContent = drag.it.querySelector('.kg-fe').textContent; ov.appendChild(g); drag.ghost = g; drag.it.classList.add('kg-lift');
            try { drag.it.setPointerCapture(e.pointerId); } catch (x) { }
        }
        e.preventDefault();
        drag.ghost.style.transform = 'translate(' + (e.clientX - 36) + 'px,' + (e.clientY - 46) + 'px)';
        const z = zoneAt(e.clientX, e.clientY);
        if (z !== drag.over) { if (drag.over) drag.over.classList.remove('kg-over'); drag.over = z; if (z) { z.classList.add('kg-over'); buzz(4); } }
    }
    function onUp(e) {
        if (!drag || e.pointerId !== drag.pid) return;
        const d = drag; drag = null;
        if (!d.on) return;
        if (d.over) d.over.classList.remove('kg-over'); if (d.ghost) d.ghost.remove(); d.it.classList.remove('kg-lift');
        d.it.dataset.dragged = '1'; setTimeout(() => { delete d.it.dataset.dragged; }, 50);
        const to = d.over && d.over.dataset.drop;
        if (to && move(d.id, d.from, to)) { buzz(10); paint(); }
    }
    function tapItem(el) {
        const id = el.dataset.kgIt, zone = el.dataset.zone;
        if (zone === 'bag') { const it = find('bag', id); if (!it) return; const to = where(it) === 'c' ? 'cab' : 'fridge', dest = ov.querySelector(to === 'cab' ? '.kg-pantry' : DOOR[it.k] ? '.kg-door' : '.kg-fin'); el.style.visibility = 'hidden'; fly(el, dest, art(it), () => { putAway(id, to); paint(); if (!st.bag.length) toast('✓'); }); return; }
        if (zone === 'market') { const k = id; addTo('bag', { k, name: '', n: 1, price: priceOfK(k) }); save(); buzz(8); fly(el, ov.querySelector('[data-cart]'), art({ k }), () => { const c = ov.querySelector('[data-cart] b'), n = st.bag.reduce((a, x) => a + x.n, 0); if (c) { c.textContent = n; c.hidden = !n; } const s = ov.querySelector('.kg-carts'); if (s) s.textContent = n + ' ' + t('inBasket'); const g = ov.querySelector('.kg-cart .kg-go'); if (g) g.disabled = false; }); return; }
        if (zone === 'tray') { move(id, 'tray', 'board'); buzz(8); paint(); return; }
        if (zone === 'fridge' || zone === 'cab') foodMenu(el, id, zone);
    }
    /* the small menu above a food on a shelf: kept inside the screen, under the top bar (Emmanuel's screenshot: it covered the header) */
    function foodMenu(el, id, zone) {
        const old = ov.querySelector('.kg-pop'); if (old) old.remove();
        const it = find(zone, id); if (!it) return;
        const r = el.getBoundingClientRect(), p = D.createElement('div'); p.className = 'kg-pop';
        p.innerHTML = '<b>' + art(it) + ' ' + esc(nameOf(it)) + (it.n > 1 ? ' × ' + it.n : '') + '</b>' + (it.price ? '<small>' + esc(eur(it.price) + (it.shop ? ' · ' + it.shop : '')) + '</small>' : '') + '<button type="button" data-kg="useone" data-id="' + esc(id) + '" data-z="' + zone + '">' + esc(t('one')) + '</button><button type="button" data-kg="usedup" data-id="' + esc(id) + '" data-z="' + zone + '">🗑️ ' + esc(t('usedUp')) + '</button>';
        ov.appendChild(p);
        const hud = ov.querySelector('.kg-hud'), minTop = hud ? hud.getBoundingClientRect().bottom + 6 : 8;
        const w = p.offsetWidth, h = p.offsetHeight; let top = r.bottom + 8; if (top + h > W.innerHeight - 8) top = r.top - h - 8;
        p.style.left = Math.max(8, Math.min(W.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; p.style.top = Math.max(minTop, top) + 'px';
    }

    /* ---------- cooking ---------- */
    function plateOf(items) {
        const order = { high: 3, mid: 2, ok: 1, '': 0 }; let worst = 'ok';
        for (const it of items) { const r = rateOf(it) || 'ok'; if (order[r] > order[worst]) worst = r; }
        const names = items.map(it => it.k ? catName(it.k) : nameOf(it)); const title = names.length > 2 ? names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1] : names.join(' & ');
        return { items, ids: items.map(i => i.id), title, v: worst };
    }
    let heatT = 0;
    function stopHeat() { clearInterval(heatT); heatT = 0; if (ck) ck.heat = false; }
    function setRing() { const r = ov && ov.querySelector('.kg-ring'); if (r) r.style.setProperty('--p', Math.round(ck.prog * 100)); }
    function heat() {
        if (!ck.pan.length) return;
        if (ck.heat) { stopHeat(); paint(); return; }
        ck.heat = true; buzz(12); paint();
        heatT = setInterval(() => { if (!ov || !ck) return stopHeat(); ck.prog = Math.min(1, ck.prog + 0.05); setRing(); if (ck.prog >= 1) { stopHeat(); paint(); toast(t('cooked')); const b = ov.querySelector('[data-kg="plate"]'); if (b) b.classList.add('kg-glow'); } }, 250);
    }
    function chop() {
        const it = inKitchen(ck.board); if (!it) return;
        ck.chops = Math.min(3, ck.chops + 1); ck.hit = true; buzz(14); paint();
        setTimeout(() => { if (ck) { ck.hit = false; const w = ov && ov.querySelector('.kg-whole'), k = ov && ov.querySelector('.kg-knife'); if (w) w.classList.remove('hit'); if (k) k.classList.remove('down'); } }, 160);
    }
    function toPan() { if (!ck.board) return; const from = ov.querySelector('.kg-cut'), to = ov.querySelector('.kg-pan'), it = inKitchen(ck.board), id = ck.board; fly(from, to, it ? art(it) : '🍳', () => { if (ck.pan.indexOf(id) < 0) ck.pan.push(id); ck.board = ''; ck.chops = 0; paint(); }); }
    function stir() { if (!ck.heat) return; ck.prog = Math.min(1, ck.prog + 0.08); setRing(); buzz(8); const p = ov.querySelector('.kg-pan'); if (p) { p.classList.remove('kg-stir'); void p.offsetWidth; p.classList.add('kg-stir'); } }
    function plate() {
        const items = ck.pan.map(inKitchen).filter(Boolean); if (!items.length) return;
        stopHeat(); paint(); openSheet('plate', plateOf(items));
    }
    function ate() {
        const sh = ov.querySelector('.kg-sheet'); let p = null; try { p = JSON.parse(sh.dataset.plate || 'null'); } catch (e) { p = null; } if (!p) return;
        for (const id of p.ids) { for (const z of ['fridge', 'cab']) { const it = find(z, id); if (it) { const copy = Object.assign({}, it, { n: 1 }); if (!takeFrom(z, id, 1)) addTo('list', copy); break; } } }
        save();
        try { const VB = W.LowiVitalsBridge; if (VB && VB.logMeal) VB.logMeal({ id: 'kitchen-' + Date.now().toString(36), t: p.title, lvl: p.v === 'ok' ? 'low' : p.v === 'mid' ? 'medium' : 'high', r: p.v === 'ok' ? 'ja' : p.v === 'mid' ? 'selten' : 'nein', via: 'kitchen' }); } catch (e) { }
        ck = newCook(); shut(); paint(); toast('✓ ' + t('logged'));
    }
    function shareText(txt) { try { if (navigator.share) navigator.share({ text: txt }).catch(() => { }); else if (navigator.clipboard) { navigator.clipboard.writeText(txt); toast('✓'); } } catch (x) { } }

    /* ---------- clicks ---------- */
    function onClick(e) {
        const pop = ov.querySelector('.kg-pop'); if (pop && !pop.contains(e.target)) pop.remove();
        const it = e.target.closest('[data-kg-it]'); if (it && ov.contains(it)) { if (it.dataset.dragged) return; tapItem(it); return; }
        const b = e.target.closest('[data-kg]'); if (!b) return; const a = b.dataset.kg, id = b.dataset.id;
        if (a === 'close') return close();
        if (a === 'home') { go('kitchen'); return; }
        if (a === 'market' || a === 'cook') { go(a); return; }
        if (a === 'shut') { flow = null; shut(); return; }
        if (a === 'receipt') { openSheet('receipt'); return; }
        if (a === 'rcgo') { const ta = ov.querySelector('.kg-ta'), v = ta ? ta.value.trim() : ''; if (v) readReceipts({ text: v }); else if (ta) ta.focus(); return; }
        if (a === 'rcput') { putReceipts(); return; }
        if (a === 'price') { startFood(b.dataset.k); return; }
        if (a === 'shop') { pickShop(b.dataset.s); return; }
        if (a === 'prod') { const p = b.dataset.p, src = p[0] === 'b' ? flow.before : flow.prods, x = src[+p.slice(1)]; if (x) { flow.pick = { k: flow.k, name: x.name, img: x.img, shop: x.shop || (SHOPS.find(s => s[0] === flow.shop) || [])[1] || '' }; const lp = lastPrice({ k: flow.k, name: x.name }); if (lp) flow.price = lp.price; else if (x.price) flow.price = x.price; } openSheet('which', { keepScroll: true }); return; }
        if (a === 'qm' || a === 'qp') { const pr = ov.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); flow.n = Math.max(1, Math.min(99, flow.n + (a === 'qp' ? 1 : -1))); openSheet('which', { keepScroll: true }); return; }
        if (a === 'addit') { addIt(); return; }
        if (a === 'list' || a === 'spend') { openSheet(a); return; }
        if (a === 'bought') { const x = find('list', id); if (x) { takeFrom('list', id, x.n); addTo('bag', x); save(); } paint(); openSheet('list'); return; }
        if (a === 'unlist') { takeFrom('list', id, 99); save(); paint(); openSheet('list'); return; }
        if (a === 'share') { shareText(t('listT') + ':\n' + st.list.map(x => '• ' + nameOf(x) + (x.n > 1 ? ' × ' + x.n : '')).join('\n')); return; }
        if (a === 'sharesp') { const sp = spending(); shareText(t('regular') + '\n\n' + sp.rows.map(r => nameOf(r) + ': ' + eur(r.price) + ' · ' + t('colW') + ' ' + eur(r.week) + ' · ' + t('colM') + ' ' + eur(r.month) + ' · ' + t('colY') + ' ' + eur(r.year)).join('\n') + '\n\n' + t('colW') + ': ' + eur(sp.tot.week) + '\n' + t('colM') + ': ' + eur(sp.tot.month) + '\n' + t('colY') + ': ' + eur(sp.tot.year)); return; }
        if (a === 'chop') { chop(); return; }
        if (a === 'topan') { toPan(); return; }
        if (a === 'heat') { heat(); return; }
        if (a === 'stir') { stir(); return; }
        if (a === 'plate') { plate(); return; }
        if (a === 'newdish') { ck = newCook(); shut(); paint(); return; }
        if (a === 'ate') { ate(); return; }
        if (a === 'useone') { const z = b.dataset.z, x = find(z, id); if (x && !takeFrom(z, id, 1)) addTo('list', Object.assign({}, x, { n: 1 })); save(); paint(); return; }
        if (a === 'usedup') { const z = b.dataset.z, x = find(z, id); if (x) { takeFrom(z, id, 99); addTo('list', Object.assign({}, x, { n: 1 })); save(); paint(); toast(t('toList', { f: nameOf(x) })); } return; }
    }

    function open() {
        if (ov) return true;
        st = load(); save(); scene = 'kitchen'; ck = null;
        ov = D.createElement('div'); ov.id = 'kgOv'; ov.className = 'kg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('title'));
        D.body.appendChild(ov); paint();
        ov.addEventListener('click', onClick);
        ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove, { passive: false }); ov.addEventListener('pointerup', onUp); ov.addEventListener('pointercancel', onUp);
        D.documentElement.classList.add('kg-on');
        return true;
    }
    function close() { if (!ov) return; stopHeat(); ov.remove(); ov = null; sheet = ''; ck = null; flow = null; D.documentElement.classList.remove('kg-on'); }
    W.LowiKitchen = { open, close, isOpen: () => !!ov, state: () => JSON.parse(JSON.stringify(st)), rate, CAT, AISLES, move, keyOf, parseLocal, spending, productsFor, _plateOf: plateOf, _cook: () => ck && JSON.parse(JSON.stringify(ck)), _reload: () => { st = load(); } };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
