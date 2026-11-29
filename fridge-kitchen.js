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
   Third and fourth versions (29 Nov 2026): a real game, see "the game" below.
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
        ['yogurt', '🥣', 'Yogurt and quark', 'Joghurt und Quark', 'Yogur', 'f', 'joghurt|quark|skyr'], ['quark', '🫙', 'Cottage cheese', 'Körniger Frischkäse', 'Requesón', 'f', 'körn.|körnig|hüttenkäse|cottage|ricotta|mascarpone'], ['cream', '🍶', 'Cream', 'Sahne', 'Nata', 'f', 'sahne|schmand|creme'],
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
        if (x.pname) o.pname = String(x.pname).slice(0, 90);
        if (Number.isInteger(x.pos) && x.pos >= 0 && x.pos < 400) o.pos = x.pos;
        return o;
    }
    function load() {
        let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
        if (!s || typeof s !== 'object') s = {};
        const o = { v: 2, fridge: [], cab: [], bag: [], list: [], buys: [], shop: SHOPS.some(x => x[0] === s.shop) ? s.shop : s.shop === '' ? '' : 'lidl', freq: {} };
        /* how often a product is bought, said by the person (29 Nov 2026: "What if I bought 2 a day, 2 a week?") */
        if (s.freq && typeof s.freq === 'object') for (const id in s.freq) { const f = s.freq[id]; if (f && +f.n > 0) o.freq[String(id).slice(0, 100)] = { n: Math.min(99, Math.round(+f.n)), per: f.per === 'm' ? 'm' : 'w' }; }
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
        const rows = Object.values(per).map(p => { const id = idOf(p.k, p.name), f = st.freq && st.freq[id], w = f ? p.price * f.n * (f.per === 'm' ? 12 / 52 : 1) : p.spent / weeks;
            return { id, k: p.k, name: p.name || catName(p.k), price: p.price, week: w, month: w * 52 / 12, year: w * 52, freq: f ? f.n + '× ' + t(f.per === 'm' ? 'aMonth' : 'aWeek') : '' }; }).sort((a, b) => b.year - a.year);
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
        const col = n => data.cols.indexOf(n), iN = col('n'), iB = col('b'), iK = col('k'), iQ = col('q'), iG = col('g'), iM = col('im'), num = (r, n) => { const i = col(n), v = i < 0 ? null : r[i]; return v == null || v === '' || !isFinite(+v) ? null : +v; };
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
            out.push({ sc, name: String(r[iN]).slice(0, 70), brand: String(r[iB] || '').slice(0, 30), size: String(r[iQ] || '').slice(0, 20), img: offPhoto(r[iM], r[iG]), c: num(r, 'c'), s: num(r, 's'), p: num(r, 'p'), fat: num(r, 'fat'), kcal: num(r, 'kcal') });
        }
        /* a product that only mentions the food in passing ("Mini Eier Vanille Mandel") only shows when nothing better is there */
        const good = out.filter(p => p.sc >= 2), use = good.length >= 4 ? good : out;
        return use.sort((a, b) => (b.sc - a.sc) || ((b.img ? 1 : 0) - (a.img ? 1 : 0))).slice(0, 60);
    }


    /* ---------- our own food pictures (29 Nov 2026) ----------
       Emmanuel: "for cottage cheese, you just used a jar. That doesn't make sense. You could have made a cottage cheese emoji ... you're
       allowed to create new emojis." Where the phone has no good picture of a food, we draw our own, in the same glossy emoji style
       (64 x 64, soft gradients). A food with neither gets a shop package with its first letter, never an empty spot. */
    const G = (id, a, b) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
    const R = (id, a, b) => '<radialGradient id="' + id + '" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></radialGradient>';
    const SV = (defs, body) => '<svg class="kg-svg" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><defs>' + defs + '</defs>' + body + '</svg>';
    const ART = {
        /* cottage cheese: an open tub, white curds heaped up */
        quark: () => SV(G('q1', '#ffffff', '#cfd8e6') + G('q2', '#3d7bd9', '#1f4fa3') + R('q3', '#ffffff', '#e4e7ec'),
            '<path d="M10 26h44l-5 30a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill="url(#q1)"/><path d="M12 34h40l-1.6 10H13.6z" fill="url(#q2)"/><text x="32" y="42.5" font-size="7" font-weight="800" fill="#fff" text-anchor="middle" font-family="system-ui">QUARK</text>' +
            '<ellipse cx="32" cy="26" rx="23" ry="5" fill="#dfe5ee"/>' + [[20, 22, 5], [27, 19, 5.5], [35, 18, 5.5], [43, 21, 5], [31, 24, 5], [23, 25, 4], [40, 25, 4.5], [47, 25, 3.5], [16, 25, 3.5]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="url(#q3)" stroke="#d3d9e2" stroke-width=".8"/>').join('')),
        /* yogurt: a cup with a peeled foil lid */
        yogurt: () => SV(G('y1', '#ffffff', '#dde3ea') + G('y2', '#e8eef5', '#9fb0c4'),
            '<path d="M14 22h36l-4 34a4 4 0 0 1-4 3H22a4 4 0 0 1-4-3z" fill="url(#y1)"/><path d="M15.5 34h33l-1.2 10H16.7z" fill="#e85d8a"/><circle cx="32" cy="39" r="3" fill="#fff" opacity=".8"/>' +
            '<ellipse cx="32" cy="22" rx="18" ry="4.5" fill="#fbfcfe"/><path d="M14 22c4-12 26-16 38-10-6 1-10 5-12 10z" fill="url(#y2)"/>'),
        /* tofu: a soft white block */
        tofu: () => SV(G('t1', '#fffdf6', '#efe6cf') + G('t2', '#e9dfc4', '#cfc2a0'),
            '<path d="M10 26l20-10 24 8-20 11z" fill="#fffef9"/><path d="M10 26l24 9v20l-24-9z" fill="url(#t1)"/><path d="M34 35l20-11v20L34 55z" fill="url(#t2)"/><path d="M10 26l24 9 20-11" fill="none" stroke="#fff" stroke-width="1.2"/>'),
        /* lentils: a bowl full of little orange lentils */
        lentils: () => SV(G('l1', '#8a5a33', '#4a2e1a'),
            Array.from({ length: 26 }, (_, i) => '<ellipse cx="' + (16 + (i * 37) % 33) + '" cy="' + (22 + (i * 13) % 12) + '" rx="3" ry="2.2" fill="' + ['#e07a2e', '#c9621f', '#eb9443'][i % 3] + '"/>').join('') +
            '<path d="M8 32h48c0 14-10 24-24 24S8 46 8 32z" fill="url(#l1)"/><path d="M12 36h40" stroke="#a8764a" stroke-width="1.5" opacity=".6"/>'),
        /* salmon: a pink fillet with white lines and silver skin */
        salmon: () => SV(G('s1', '#ffad86', '#f06a43') + G('s2', '#c8ced6', '#8b96a5'),
            '<path d="M6 40c8-16 30-22 52-14-2 14-22 26-44 24-5 0-8-4-8-10z" fill="url(#s2)"/><path d="M6 38c8-15 30-21 52-13-3 12-22 22-43 21-5 0-9-3-9-8z" fill="url(#s1)"/>' +
            [16, 25, 34, 43].map(x => '<path d="M' + x + ' 26c3 5 3 12 0 18" stroke="#fff3ec" stroke-width="2.2" fill="none" opacity=".85"/>').join('')),
        /* minced meat: a tray of red mince under film */
        mince: () => SV(G('m1', '#2b2b2e', '#111113') + R('m2', '#e8606a', '#a3222d'),
            '<path d="M6 30h52l-4 22H10z" fill="url(#m1)"/><rect x="10" y="24" width="44" height="14" rx="7" fill="url(#m2)"/>' +
            Array.from({ length: 18 }, (_, i) => '<circle cx="' + (14 + (i * 7) % 38) + '" cy="' + (27 + (i * 5) % 9) + '" r="2" fill="' + (i % 2 ? '#c9404c' : '#f08a90') + '"/>').join('') +
            '<path d="M8 26h48" stroke="#fff" stroke-width="1.5" opacity=".5"/><rect x="22" y="40" width="20" height="7" rx="2" fill="#fff"/><text x="32" y="45.6" font-size="5" font-weight="800" fill="#a3222d" text-anchor="middle" font-family="system-ui">HACK</text>'),
        /* champignons: brown-white mushrooms (the phone's one is a red toadstool) */
        mushroom: () => SV(R('c1', '#f6efe6', '#c9b49a') + G('c2', '#fbf8f2', '#dccfbd'),
            '<path d="M35 36h10l2 18h-14z" fill="url(#c2)"/><path d="M26 40c0-12 22-12 22 0z" fill="url(#c1)"/>' +
            '<path d="M14 32h14l3 22H11z" fill="url(#c2)"/><path d="M4 34C4 14 38 14 38 34c-6 2-28 2-34 0z" fill="url(#c1)"/><path d="M10 33c6 1 16 1 22 0" stroke="#a88f70" stroke-width="1.5" fill="none"/>'),
        /* oil: a bottle of golden olive oil */
        oil: () => SV(G('o1', '#d8c254', '#8a7a1c') + G('o2', '#3d4a1e', '#1f2610'),
            '<rect x="27" y="4" width="10" height="8" rx="2" fill="#2a2a2a"/><path d="M28 12h8v8c6 4 9 8 9 14v20a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V34c0-6 3-10 9-14z" fill="url(#o1)"/>' +
            '<rect x="21" y="34" width="22" height="14" rx="2" fill="#f6efd8"/><circle cx="32" cy="41" r="4" fill="url(#o2)"/><path d="M23 22c-2 4-2 22 0 30" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>'),
        /* spices: salt and pepper mills */
        salt: () => SV(G('p1', '#fafafa', '#c9cdd3') + G('p2', '#4b4b50', '#1a1a1c'),
            '<rect x="10" y="22" width="18" height="34" rx="6" fill="url(#p1)"/><path d="M12 22c0-8 14-8 14 0z" fill="#b8bec7"/>' + [15, 19, 23].map(x => '<circle cx="' + x + '" cy="18" r=".9" fill="#555"/>').join('') +
            '<rect x="36" y="22" width="18" height="34" rx="6" fill="url(#p2)"/><path d="M38 22c0-8 14-8 14 0z" fill="#333"/>' + [41, 45, 49].map(x => '<circle cx="' + x + '" cy="18" r=".9" fill="#ddd"/>').join('')),
        /* seeds: a little heap of chia and sunflower seeds */
        seeds: () => SV('',
            '<ellipse cx="32" cy="50" rx="24" ry="6" fill="#000" opacity=".15"/>' + Array.from({ length: 30 }, (_, i) => { const x = 14 + (i * 41) % 36, y = 46 - ((i * 17) % 18) * (1 - Math.abs(x - 32) / 30); return '<ellipse cx="' + x + '" cy="' + y.toFixed(1) + '" rx="' + (i % 3 ? 2.4 : 3.6) + '" ry="' + (i % 3 ? 1.8 : 1.6) + '" transform="rotate(' + (i * 37 % 180) + ' ' + x + ' ' + y.toFixed(1) + ')" fill="' + ['#5a524a', '#8a8378', '#efe6cf', '#3a342e'][i % 4] + '"/>'; }).join('')),
        /* almonds: three almonds */
        almonds: () => SV(R('a1', '#d79a5e', '#8a4f23'),
            [[22, 36, -25], [40, 30, 20], [34, 46, 70]].map(a => '<g transform="rotate(' + a[2] + ' ' + a[0] + ' ' + a[1] + ')"><path d="M' + a[0] + ' ' + (a[1] - 14) + 'c9 6 9 22 0 28-9-6-9-22 0-28z" fill="url(#a1)"/><path d="M' + (a[0] - 2) + ' ' + (a[1] - 6) + 'c-2 4-2 10 0 14" stroke="#f2c493" stroke-width="1.4" fill="none" opacity=".7"/></g>').join('')),
        /* oats: a bowl of oat flakes */
        oats: () => SV(G('b1', '#f4efe6', '#c9bda8'),
            Array.from({ length: 22 }, (_, i) => '<ellipse cx="' + (15 + (i * 29) % 34) + '" cy="' + (24 + (i * 11) % 10) + '" rx="3.6" ry="2.6" fill="' + ['#e8d3a6', '#d7bd86', '#f2e4c2'][i % 3] + '" transform="rotate(' + (i * 47 % 180) + ' ' + (15 + (i * 29) % 34) + ' ' + (24 + (i * 11) % 10) + ')"/>').join('') +
            '<path d="M8 32h48c0 14-10 24-24 24S8 46 8 32z" fill="url(#b1)"/><path d="M14 40h36" stroke="#6f8fbf" stroke-width="3"/>'),
        /* cream: a small carton */
        cream: () => SV(G('k1', '#ffffff', '#dfe4ea') + G('k2', '#f0f3f7', '#b6c1cf'),
            '<path d="M18 22l6-12h16l6 12z" fill="url(#k2)"/><rect x="18" y="22" width="28" height="36" rx="3" fill="url(#k1)"/><rect x="18" y="32" width="28" height="12" fill="#e9c46a"/><text x="32" y="40.5" font-size="6.5" font-weight="800" fill="#5a3d0a" text-anchor="middle" font-family="system-ui">SAHNE</text>'),
        /* water: a clear blue bottle */
        water: () => SV(G('w1', '#bfe6ff', '#4aa3e0'),
            '<rect x="27" y="4" width="10" height="7" rx="2" fill="#1f6fb3"/><path d="M27 11h10l4 8v35a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5V19z" fill="url(#w1)" opacity=".9"/><rect x="23" y="30" width="18" height="12" fill="#fff" opacity=".85"/><path d="M27 34h10M27 38h7" stroke="#1f6fb3" stroke-width="2"/>'),
        /* tins */
        tuna: () => SV(G('u1', '#e6e6ea', '#8d8d94') + G('u2', '#2f7dc9', '#1a4f86'),
            '<ellipse cx="32" cy="50" rx="20" ry="6" fill="#77777e"/><rect x="12" y="26" width="40" height="24" fill="url(#u1)"/><rect x="12" y="31" width="40" height="14" fill="url(#u2)"/><path d="M22 38c4-4 12-4 16 0-4 4-12 4-16 0z M38 38l5-3v6z" fill="#fff"/><ellipse cx="32" cy="26" rx="20" ry="6" fill="#d7d7dc" stroke="#9a9aa1"/>'),
        /* a shop package for anything else, with the food's first letter */
        pack: (L) => SV(G('x1', '#f3d99c', '#c99a4b') + G('x2', '#fffaf0', '#e8dcc4'),
            '<path d="M12 18l20-8 20 8v34l-20 8-20-8z" fill="url(#x2)"/><path d="M32 26v34l20-8V18z" fill="#e3d4b5"/><path d="M12 18l20 8 20-8" fill="none" stroke="#cdb68e" stroke-width="1.5"/>' +
                '<circle cx="22" cy="40" r="8" fill="url(#x1)"/><text x="22" y="44" font-size="11" font-weight="900" fill="#3a2709" text-anchor="middle" font-family="system-ui">' + esc(L || '?') + '</text>')
    };
    /* the picture of a food: our drawing, else the phone's colour emoji, else a package */
    function art(it) {
        const k = it && it.k;
        if (k && ART[k]) return ART[k]();
        if (k && CAT[k]) return '<span class="kg-em">' + CAT[k].e + '</span>';
        return ART.pack(String(nameOf(it) || '?').replace(/^[^A-Za-zÄÖÜäöüß]+/, '').charAt(0).toUpperCase());
    }
    /* sliced: the same picture in four strips that move apart with every cut */
    function slices(it, cut) {
        const a = art(it); let h = '';
        for (let i = 0; i < 4; i++) h += '<span class="kg-slice" style="clip-path:inset(0 ' + (75 - i * 25) + '% 0 ' + (i * 25) + '%);transform:translateX(' + ((i - 1.5) * cut * 5) + 'px) rotate(' + ((i - 1.5) * cut * 3) + 'deg)">' + a + '</span>';
        return '<span class="kg-slices">' + h + '</span>';
    }

    /* ---------- the game ----------
       29 Nov 2026, first game: Emmanuel: "I want a proper game. Designed like those games ... in our dark luxury kitchen type of mood"
       (his examples: Fill the Fridge, Organise the fridge, Cook & Chill, Royal Cooking).
       29 Nov 2026, second pass, his words: "you want to be able to edit the spending ... I can't change the amount. What if I bought 2 a day,
       2 a week? ... We need a bigger fridge ... I want to be able to move the food around the fridge to organize it the way I want ... Same
       with the pantry ... If I bought 2 avocados, I move 1 into the bin, there should be 1 behind it ... if I click on avocado, I should be
       able to see the product ... so I can show my friend when he's going to Lidl or Rewe ... in the market ... I should be able to select
       Lidl or Rewe ... when I click on broccoli ... that will open Lidl's, and I can see all the broccolis ... pick the one that I need,
       select it, show it to him or send it to him, and obviously also add it into my basket ... the cooking ... we can actually see the food
       that's been prepared ... It should really be giving a logical, realistic, gamified cooking experience."
       - Kitchen: a big lit fridge (4 across, glass shelves) and a walnut pantry; every food sits in its own spot and can be dragged to any
         other spot (swaps with what is there). Two of a food stand one behind the other; one into the bin leaves the other. Tap a food: its
         real product (photo from the shop, name, price, where you bought it), Share it, choose the exact product, or put one in the bin.
       - Market: pick the shop first (Lidl, Aldi, Rewe ...). Tap a food: that shop's products of it with photos; tap one: big photo,
         nutrition, Share, how many and the price, Into my basket. "Any shop" puts the plain food straight in the basket.
       - Cook: pick a recipe (insulin-friendly ones first, the ones you can make with your kitchen at the top). Get each ingredient ready on
         the board (slice by slice, crack the eggs, pour or sprinkle the rest), cook it in the pan or the oven (or toss it in a bowl) and
         take it off the heat when the doneness bar is in the golden zone; stir so nothing burns. The plate shows the recipe's own photo,
         stars, the insulin check, and "I ate this" logs the meal.
       - Spending: tap a line to change its price, say how often you buy it (2 a week, 3 a month), take single purchases out, or remove it. */
    Object.assign(S, {
        market: ['Market', 'Markt', 'Mercado'], cookS: ['Cook', 'Kochen', 'Cocinar'], receiptS: ['Receipt', 'Kassenbon', 'Ticket'],
        emptyHint: ['Fill your fridge: shop at the market or add a receipt.', 'Füll deinen Kühlschrank: kauf im Markt ein oder füg einen Kassenbon hinzu.', 'Llena tu nevera: compra en el mercado o añade un ticket.'],
        basketHint: ['Drag your shopping into the fridge or the pantry', 'Zieh deinen Einkauf in den Kühlschrank oder die Speisekammer', 'Arrastra tu compra a la nevera o la despensa'],
        moveHint: ['Hold a food and drag it to move it', 'Halte ein Essen gedrückt und zieh es woandershin', 'Mantén pulsado un alimento y arrástralo'],
        pantry: ['Pantry', 'Vorrat', 'Despensa'],
        aProduce: ['Fresh vegetables', 'Frisches Gemüse', 'Verduras frescas'], aFruit: ['Fruit', 'Obst', 'Fruta'], aProtein: ['Meat, fish and eggs', 'Fleisch, Fisch und Eier', 'Carne, pescado y huevos'],
        aDairy: ['Dairy', 'Milchprodukte', 'Lácteos'], aPantry: ['Pantry', 'Vorrat', 'Despensa'], aDrinks: ['Drinks', 'Getränke', 'Bebidas'], aTreats: ['Sometimes', 'Ab und zu', 'De vez en cuando'],
        takeHome: ['Take it home', 'Mit nach Hause', 'Llévalo a casa'], inBasket: ['in your basket', 'im Korb', 'en tu cesta'],
        tapShop: ['Tap a food to see this shop’s products', 'Tipp auf ein Essen, dann siehst du die Produkte von diesem Laden', 'Toca un alimento para ver los productos de esta tienda'],
        tapAny: ['Tap a food to put it in your basket', 'Tipp auf ein Essen, dann kommt es in deinen Korb', 'Toca una comida para ponerla en tu cesta'],
        prodsOf: ['{f} at {s}', '{f} bei {s}', '{f} en {s}'], intoBasket: ['Into my basket', 'In meinen Korb', 'A mi cesta'], shareS: ['Share', 'Teilen', 'Compartir'],
        per100: ['Per 100 g', 'Pro 100 g', 'Por 100 g'], carbs: ['Carbs', 'Kohlenhydrate', 'Carbohidratos'], sugar: ['Sugar', 'Zucker', 'Azúcar'], protein: ['Protein', 'Eiweiß', 'Proteína'], fatS: ['Fat', 'Fett', 'Grasa'], kcalS: ['Calories', 'Kalorien', 'Calorías'],
        isThis: ['Is this your product?', 'Ist das dein Produkt?', '¿Es este tu producto?'], yesMine: ['Yes, that’s it', 'Ja, genau das', 'Sí, es ese'], pickProd: ['Choose the exact product', 'Genaues Produkt wählen', 'Elegir el producto exacto'],
        oneBin: ['One into the bin', 'Eins in den Müll', 'Uno a la basura'], inKitchenN: ['{n} in your kitchen', '{n} in deiner Küche', '{n} en tu cocina'], each: ['each', 'pro Stück', 'cada uno'],
        whichShopQ: ['Which shop is it from?', 'Aus welchem Laden ist es?', '¿De qué tienda es?'], thisMine: ['This is mine', 'Das ist meins', 'Este es el mío'],
        tapEdit: ['Tap a line to change it', 'Tipp auf eine Zeile, um sie zu ändern', 'Toca una línea para cambiarla'], howOften: ['How often do you buy it?', 'Wie oft kaufst du es?', '¿Con qué frecuencia lo compras?'],
        aWeek: ['a week', 'pro Woche', 'por semana'], aMonth: ['a month', 'pro Monat', 'al mes'], fromRc: ['From my receipts', 'Aus meinen Kassenbons', 'De mis tickets'],
        buysT: ['Your purchases', 'Deine Einkäufe', 'Tus compras'], removeAll: ['Remove from my spending', 'Aus meinen Ausgaben entfernen', 'Quitar de mis gastos'], saveS: ['Save', 'Speichern', 'Guardar'],
        whatCook: ['What do you want to cook?', 'Was möchtest du kochen?', '¿Qué quieres cocinar?'], youHave: ['You have {a} of {b}', 'Du hast {a} von {b}', 'Tienes {a} de {b}'], findRec: ['Find a recipe…', 'Rezept suchen…', 'Buscar receta…'],
        missToList: ['Put what’s missing on my list', 'Was fehlt auf meine Liste', 'Lo que falta a mi lista'], letsCook: ['Let’s cook', 'Los geht’s', 'A cocinar'], notHere: ['not in your kitchen', 'nicht in deiner Küche', 'no está en tu cocina'],
        getReady: ['Get it ready', 'Vorbereiten', 'Prepáralo'], chop: ['Cut', 'Schneiden', 'Cortar'], crack: ['Crack', 'Aufschlagen', 'Cascar'], addS: ['Add', 'Dazu', 'Añadir'],
        toStove: ['To the stove', 'Zum Herd', 'A la cocina'], toOven: ['Into the oven', 'In den Ofen', 'Al horno'], toBowl: ['Into the bowl', 'In die Schüssel', 'Al bol'],
        heat: ['Heat', 'Hitze', 'Fuego'], stir: ['Stir', 'Rühren', 'Remover'], offHeat: ['Off the heat', 'Vom Herd', 'Fuera del fuego'], ovenOn: ['Oven on', 'Ofen an', 'Horno encendido'], turnTray: ['Turn the tray', 'Blech drehen', 'Girar la bandeja'], takeOut: ['Take it out', 'Rausnehmen', 'Sacarlo'], toss: ['Toss', 'Durchmischen', 'Mezclar'],
        stirNow: ['Stir, or it burns!', 'Rühren, sonst brennt es an!', '¡Remueve o se quema!'], raw: ['Still raw: a little longer', 'Noch roh: etwas länger', 'Aún crudo: un poco más'], golden: ['Golden: take it off now!', 'Goldbraun: jetzt runter!', 'Dorado: ¡sácalo ya!'],
        perfect: ['Perfect!', 'Perfekt!', '¡Perfecto!'], tooDark: ['A bit too dark', 'Etwas zu dunkel', 'Un poco oscuro'], cooked: ['Cooked!', 'Fertig!', '¡Listo!'], newDish: ['Cook something else', 'Etwas anderes kochen', 'Cocinar otra cosa'],
        noRec: ['No recipe found.', 'Kein Rezept gefunden.', 'No se encontró receta.'], stepOf: ['Step {a} of {b}', 'Schritt {a} von {b}', 'Paso {a} de {b}']
    });
    const AISLES = [
        ['aProduce', ['broccoli', 'spinach', 'lettuce', 'cucumber', 'tomato', 'pepper', 'zucchini', 'mushroom', 'carrot', 'onion', 'garlic', 'avocado', 'olives', 'lemon']],
        ['aProtein', ['eggs', 'chicken', 'beef', 'mince', 'fish', 'salmon', 'shrimp', 'tuna', 'tofu', 'beans', 'lentils', 'sausage', 'bacon']],
        ['aDairy', ['quark', 'yogurt', 'cheese', 'butter', 'cream', 'milk']],
        ['aFruit', ['berries', 'strawberry', 'apple', 'banana']],
        ['aPantry', ['almonds', 'nuts', 'seeds', 'oil', 'salt', 'oats', 'sweetpotato', 'potato', 'rice', 'pasta', 'bread', 'coffee', 'tea']],
        ['aDrinks', ['water', 'juice', 'cola']],
        ['aTreats', ['chocolate', 'cookies', 'cake', 'chips', 'popcorn', 'cereal', 'honey']]
    ];
    const GRID = { fridge: [4, 6], cab: [2, 6] };
    const big = src => String(src || '').replace(/\.200\.jpg$/, '.400.jpg');
    const shopId = name => { const n = String(name || '').toLowerCase(); const s = SHOPS.find(x => n.indexOf(x[0]) >= 0); return s ? s[0] : ''; };
    const shopName = id => (SHOPS.find(s => s[0] === id) || [])[1] || '';

    let ov = null, sheet = '', toastT = 0, drag = null, flow = null, scene = 'kitchen', ck = null, fresh = [];

    /* ---------- spots in the fridge and the pantry ---------- */
    function placeAll() {
        for (const z of ['fridge', 'cab']) {
            const used = {}; const list = st[z];
            for (const it of list) { if (Number.isInteger(it.pos) && it.pos >= 0 && it.pos < 400 && !used[it.pos]) used[it.pos] = 1; else it.pos = -1; }
            for (const it of list) if (it.pos < 0) { let p = 0; while (used[p]) p++; it.pos = p; used[p] = 1; }
        }
    }
    function at(z, pos) { return st[z].find(x => x.pos === pos); }
    function freeSpot(z, want) { if (want != null && want >= 0 && !at(z, want)) return want; let p = 0; while (at(z, p)) p++; return p; }

    function food(it, zone, opt) {
        opt = opt || {};
        const r = rateOf(it), a = art(it);
        return '<button type="button" class="kg-f' + (opt.cls ? ' ' + opt.cls : '') + '" data-kg-it="' + esc(it.id || it.k) + '" data-zone="' + zone + '" aria-label="' + esc(nameOf(it) + (it.n > 1 ? ', ' + it.n : '') + (it.price ? ', ' + eur(it.price) : '')) + '">' +
            (it.n > 1 && opt.stack !== false ? '<span class="kg-fe kg-bk" aria-hidden="true">' + a + '</span>' : '') + '<span class="kg-fe">' + a + '</span>' +
            (it.n > 1 ? '<b class="kg-n">' + it.n + '</b>' : '') + (r && opt.dot !== false ? '<i class="kg-dot kg-' + r + '" aria-hidden="true"></i>' : '') + (opt.label ? '<span class="kg-fl">' + esc(opt.label) + '</span>' : '') + '</button>';
    }
    function spots(z) {
        const [cols, min] = GRID[z], max = st[z].reduce((m, x) => Math.max(m, x.pos), -1);
        const rows = Math.max(min, Math.ceil((max + 2) / cols)); let h = '';
        for (let r = 0; r < rows; r++) {
            h += '<div class="kg-sh">';
            for (let c = 0; c < cols; c++) { const p = r * cols + c, it = at(z, p); h += '<div class="kg-spot" data-drop="' + z + '" data-slot="' + p + '">' + (it ? food(it, z) : '') + '</div>'; }
            h += '<i class="kg-glass" aria-hidden="true"></i></div>';
        }
        return h;
    }
    function kitchenHTML() {
        placeAll();
        const sp = spending(), nl = st.list.length, empty = !st.fridge.length && !st.cab.length && !st.bag.length;
        const baskets = [0, 1, 2].map(b => st.bag.filter((x, i) => i % 3 === b));
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="close" aria-label="' + esc(t('close')) + '">✕</button><b class="kg-title">' + esc(t('title')) + '</b>' +
            '<button type="button" class="kg-pill" data-kg="spend" aria-label="' + esc(t('spend')) + '"><span class="kg-coin">€</span><b>' + esc(eur(sp.month)) + '</b></button>' +
            '<button type="button" class="kg-pill kg-pl" data-kg="list" aria-label="' + esc(t('listT')) + '">📝' + (nl ? '<i>' + nl + '</i>' : '') + '</button></div>' +
            '<div class="kg-stage">' +
            '<div class="kg-fridge" aria-label="' + esc(t('fridge')) + '"><div class="kg-fbody"><i class="kg-led" aria-hidden="true"></i><div class="kg-fin">' + spots('fridge') + '</div></div>' +
            '<i class="kg-handle l" aria-hidden="true"></i><i class="kg-handle r" aria-hidden="true"></i><small class="kg-tag">' + esc(t('fridge')) + '</small></div>' +
            '<div class="kg-pantry" aria-label="' + esc(t('pantry')) + '"><div class="kg-pin">' + spots('cab') + '</div><i class="kg-knob" aria-hidden="true"></i><small class="kg-tag">' + esc(t('pantry')) + '</small></div>' +
            '</div>' +
            '<div class="kg-counter"><p class="kg-hint1">' + esc(empty ? t('emptyHint') : st.bag.length ? '↑ ' + t('basketHint') : t('moveHint')) + '</p>' +
            '<div class="kg-baskets">' + baskets.map(b => '<div class="kg-basket"><div class="kg-bin-in">' + b.slice(0, 5).map(x => food(x, 'bag', { dot: false, stack: false })).join('') + '</div><i class="kg-wire" aria-hidden="true"></i>' + (b.length > 5 ? '<b class="kg-more">+' + (b.length - 5) + '</b>' : '') + '</div>').join('') +
            '<div class="kg-trash" data-drop="bin" aria-label="' + esc(t('bin')) + '"><i class="kg-lid" aria-hidden="true"></i><i class="kg-can" aria-hidden="true"></i><small>' + esc(t('bin')) + '</small></div></div></div>' +
            '<div class="kg-bar"><button type="button" class="kg-rb' + (empty ? ' kg-glow' : '') + '" data-kg="market"><span>🛒</span><b>' + esc(t('market')) + '</b></button>' +
            '<button type="button" class="kg-rb" data-kg="receipt"><span>🧾</span><b>' + esc(t('receiptS')) + '</b></button>' +
            '<button type="button" class="kg-rb kg-hot" data-kg="cook"><span>🍳</span><b>' + esc(t('cookS')) + '</b></button></div>';
    }
    function marketHTML() {
        const n = st.bag.reduce((a, x) => a + x.n, 0), shop = st.shop;
        const words = k => esc([].concat(CAT[k].n, CAT[k].w.split('|')).join(' ').toLowerCase());
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="home" aria-label="' + esc(t('back')) + '">‹</button><b class="kg-title">' + esc(t('market')) + (shop ? ' · ' + esc(shopName(shop)) : '') + '</b></div>' +
            '<div class="kg-shops kg-mshops" role="radiogroup" aria-label="' + esc(t('which')) + '">' + SHOPS.map(s => '<button type="button" role="radio" aria-checked="' + (shop === s[0]) + '" class="kg-chip' + (shop === s[0] ? ' on' : '') + '" data-kg="mshop" data-s="' + s[0] + '">' + esc(s[1]) + '</button>').join('') +
            '<button type="button" role="radio" aria-checked="' + (!shop) + '" class="kg-chip' + (!shop ? ' on' : '') + '" data-kg="mshop" data-s="">' + esc(t('anyShop')) + '</button></div>' +
            '<div class="kg-mk"><input class="kg-find" type="search" data-mic placeholder="' + esc(t('find')) + '" aria-label="' + esc(t('find')) + '"><p class="kg-mkh">' + esc(t(shop ? 'tapShop' : 'tapAny')) + '</p>' +
            AISLES.map(([a, ks]) => { const list = ks.filter(k => CAT[k]); if (!list.length) return '';
                return '<section class="kg-aisle' + (a === 'aTreats' ? ' kg-treat' : '') + '"><h3>' + esc(t(a)) + '</h3><div class="kg-plank">' + list.map(k => '<div class="kg-slot" data-q="' + words(k) + '">' + food({ id: k, k, name: '', n: 1 }, 'market', { label: catName(k) }) + '</div>').join('') + '</div></section>'; }).join('') +
            '</div><div class="kg-cart"><span class="kg-cartb" data-cart>🧺<b' + (n ? '' : ' hidden') + '>' + n + '</b></span><span class="kg-carts">' + esc(n + ' ' + t('inBasket')) + '</span><button type="button" class="kg-go" data-kg="takehome"' + (n ? '' : ' disabled') + '>' + esc(t('takeHome')) + '</button></div>';
    }
    function paint() {
        if (!ov) return;
        const keep = sheet, mk = ov.querySelector('.kg-mk'), mkTop = mk ? mk.scrollTop : 0, sh0 = ov.querySelector('.kg-sheet'), shTop = sh0 ? sh0.scrollTop : 0;
        ov.className = 'kg kg-' + scene; ov.setAttribute('data-emoji', '');
        ov.innerHTML = (scene === 'market' ? marketHTML() : scene === 'cook' ? cookHTML() : kitchenHTML()) + '<div class="kg-sheet" hidden></div><div class="kg-toast" role="status"></div>';
        sheet = ''; if (keep) { openSheet(keep); const s = ov.querySelector('.kg-sheet'); if (s) s.scrollTop = shTop; }
        const f = ov.querySelector('.kg-mk .kg-find'); if (f) f.addEventListener('input', () => { const q = f.value.toLowerCase().trim(); ov.querySelectorAll('.kg-slot').forEach(s => { s.hidden = !!q && s.dataset.q.indexOf(q) < 0; }); ov.querySelectorAll('.kg-aisle').forEach(a => { a.hidden = !a.querySelector('.kg-slot:not([hidden])'); }); });
        const rf = ov.querySelector('.kg-rfind'); if (rf) rf.addEventListener('input', () => { const q = rf.value.toLowerCase().trim(); ov.querySelectorAll('.kg-rec').forEach(c => { c.hidden = !!q && c.dataset.q.indexOf(q) < 0; }); });
        if (scene === 'market' && mkTop) { const m = ov.querySelector('.kg-mk'); if (m) m.scrollTop = mkTop; }
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    function go(sc) { scene = sc; stopHeat(); if (sc === 'cook') ck = ck && ck.stage !== 'pick' ? ck : { stage: 'pick' }; flow = null; shut(); paint(); }
    function toast(m) { const e = ov && ov.querySelector('.kg-toast'); if (!e) return; e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
    const head = (title, act) => '<div class="kg-sh-h">' + (act && act !== 'shut' ? '<button type="button" class="kg-close kg-bk2" data-kg="' + act + '" aria-label="' + esc(t('back')) + '">‹</button>' : '') + '<b>' + esc(title) + '</b><button type="button" class="kg-close" data-kg="shut">' + esc(t('done')) + '</button></div>';
    /* a food flies from one place to another (game feel) */
    function fly(fromEl, toEl, pic, done) {
        try {
            if (!fromEl || !toEl || !ov.animate) { if (done) done(); return; }
            const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect(), g = D.createElement('div'); g.className = 'kg-fly'; g.innerHTML = pic; ov.appendChild(g);
            const x0 = a.left + a.width / 2 - 30, y0 = a.top + a.height / 2 - 30, x1 = b.left + b.width / 2 - 30, y1 = b.top + Math.min(b.height / 2, 60) - 30;
            const an = g.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1)' }, { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 80) + 'px) scale(1.25)', offset: .5 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' });
            an.onfinish = () => { g.remove(); toEl.classList.add('kg-bump'); setTimeout(() => toEl.classList.remove('kg-bump'), 300); if (done) done(); };
        } catch (e) { if (done) done(); }
    }

    /* ---------- products of a shop ---------- */
    function prodsLoad(shop, k) {
        flow.loading = true; flow.prods = [];
        shopData(shop).then(d => { if (!flow || flow.shop !== shop || flow.k !== k) return; flow.loading = false; flow.prods = productsFor(d, k); if (sheet === 'prods') openSheet('prods', { keepScroll: true }); },
            () => { if (!flow) return; flow.loading = false; if (sheet === 'prods') openSheet('prods', { keepScroll: true }); });
    }
    /* the product a receipt line most likely is: the words of the receipt in the product's name */
    function guess(prods, name) {
        const toks = String(name || '').toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !/^(qs|bio|gew|frisch)$/.test(w));
        let best = null, bs = 0;
        for (const p of prods) { const n = p.name.toLowerCase(); let s = 0; for (const w of toks) if (n.indexOf(w.slice(0, Math.max(4, w.length - 1))) >= 0) s++; if (s > bs || (s === bs && best && !best.img && p.img)) { best = p; bs = s; } }
        return bs >= 1 && best && best.img ? best : null;
    }
    function shareProd(name, extra, img) {
        const txt = [name, extra].filter(Boolean).join('\n');
        try { if (navigator.share) { navigator.share(Object.assign({ title: name, text: txt }, img ? { url: big(img) } : {})).catch(() => { }); return; } } catch (e) { }
        try { navigator.clipboard.writeText(txt + (img ? '\n' + big(img) : '')); toast('✓'); } catch (e) { }
    }
    const nut = (v, u) => v == null || v === '' ? '–' : (Math.round(+v * 10) / 10).toString().replace('.', li() ? ',' : '.') + ' ' + (u || 'g');

    /* ---------- sheets ---------- */
    function openSheet(kind, opt) {
        const sh = ov && ov.querySelector('.kg-sheet'); if (!sh) return;
        const keepTop = opt && opt.keepScroll ? sh.scrollTop : 0;
        sheet = kind; sh.hidden = false; sh.className = 'kg-sheet kg-s-' + kind; opt = opt || {};
        let h = '';
        if (kind === 'receipt') {
            h = head(t('rcT')) + '<label class="kg-big kg-pri kg-file"><input type="file" accept="image/*" multiple hidden data-kg-file><span aria-hidden="true">📷</span><span>' + esc(t('rcPhoto')) + '<small>' + esc(t('rcPhotoS')) + '</small></span></label>' +
                '<p class="kg-or">' + esc(t('rcPaste')) + '</p><textarea class="kg-ta" rows="6" placeholder="' + esc(t('rcPh')) + '"></textarea>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="rcgo">' + esc(t('rcGo')) + '</button><p class="kg-err" role="status"></p>';
        } else if (kind === 'reading') {
            h = '<div class="kg-busy"><i class="kg-spin" aria-hidden="true"></i><b>' + esc(t('rcBusy')) + '</b></div>';
        } else if (kind === 'review') {
            const Rr = flow && flow.receipts || [];
            h = head(t('rcCheck')) + '<p class="kg-hint">' + esc(t('rcHint')) + '</p>' + Rr.map((r, ri) => '<div class="kg-rc"><div class="kg-rch"><b>' + esc(r.store || '🧾') + '</b><small>' + esc(r.date || '') + '</small></div>' +
                r.items.map((i, ii) => '<label class="kg-rl' + (i.on ? '' : ' off') + '"><input type="checkbox" data-rc="' + ri + ':' + ii + '"' + (i.on ? ' checked' : '') + '><span class="kg-rle" aria-hidden="true">' + (i.food ? art({ k: i.k, name: i.name }) : '👕') + '</span><span class="kg-rln">' + esc(i.name) + (i.qty > 1 ? ' <em>× ' + i.qty + '</em>' : '') + (i.food ? '' : ' <em>· ' + esc(t('notFood')) + '</em>') + '</span>' +
                    '<input class="kg-rp" type="text" inputmode="decimal" data-rp="' + ri + ':' + ii + '" value="' + esc(i.total ? String(i.total.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '" aria-label="' + esc(t('price')) + '"></label>').join('') + '</div>').join('') +
                '<div class="kg-rt"><span>' + esc(t('total')) + '</span><b data-kg-rt>' + esc(eur(reviewTotal())) + '</b></div><button type="button" class="kg-btn kg-pri kg-wide" data-kg="rcput">' + esc(t('rcPut')) + '</button>';
        } else if (kind === 'prods') {
            /* one shop's products of a food */
            const c = CAT[flow.k];
            h = head(t('prodsOf', { f: catName(flow.k), s: shopName(flow.shop) }), flow.mode === 'link' ? 'item' : '') +
                (flow.mode === 'link' ? '<div class="kg-shops">' + SHOPS.map(s => '<button type="button" class="kg-chip' + (flow.shop === s[0] ? ' on' : '') + '" data-kg="lshop" data-s="' + s[0] + '">' + esc(s[1]) + '</button>').join('') + '</div>' : '') +
                (flow.loading ? '<div class="kg-busy"><i class="kg-spin" aria-hidden="true"></i><b>' + esc(t('loading')) + '</b></div>'
                    : flow.prods.length ? '<div class="kg-pgrid">' + flow.prods.map((p, i) => { const lp = lastPrice({ k: flow.k, name: p.name });
                        return '<button type="button" class="kg-pc2" data-kg="prod" data-p="' + i + '">' + (p.img ? '<img alt="" loading="lazy" src="' + esc(p.img) + '">' : '<span class="kg-pce">' + art({ k: flow.k }) + '</span>') + '<b>' + esc(p.name) + '</b><small>' + esc([p.brand, p.size].filter(Boolean).join(' · ')) + '</small>' + (lp ? '<em>' + esc(eur(lp.price)) + '</em>' : '') + '</button>'; }).join('') + '</div>'
                    : '<p class="kg-hint">' + esc(t('noProd')) + '</p>' + (flow.mode === 'link' ? '' : '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="plain">' + (c ? c.e + ' ' : '') + esc(t('intoBasket')) + '</button>'));
        } else if (kind === 'prod') {
            const p = flow.prods[flow.p], r = rateName(p.name) || rate(flow.k), lp = lastPrice({ k: flow.k, name: p.name });
            if (flow.price == null) flow.price = lp ? lp.price : 0;
            h = head(shopName(flow.shop), 'prods') + '<div class="kg-pbig">' + (p.img ? '<img alt="" src="' + esc(big(p.img)) + '">' : '<span class="kg-pce">' + art({ k: flow.k }) + '</span>') + '</div>' +
                '<b class="kg-pname">' + esc(p.name) + '</b><p class="kg-psub">' + esc([p.brand, p.size].filter(Boolean).join(' · ')) + '</p>' + (r ? '<span class="kg-verdict kg-v-' + r + '">' + esc(t(r)) + '</span>' : '') +
                (p.c != null || p.p != null ? '<div class="kg-nut"><small>' + esc(t('per100')) + '</small>' + [['carbs', p.c], ['sugar', p.s], ['protein', p.p], ['fatS', p.fat], ['kcalS', p.kcal, 'kcal']].map(x => '<div><span>' + esc(t(x[0])) + '</span><b>' + esc(nut(x[1], x[2])) + '</b></div>').join('') + '</div>' : '') +
                '<button type="button" class="kg-btn kg-wide" data-kg="psh">↗ ' + esc(t('shareS')) + '</button>' +
                (flow.mode === 'link' ? '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="plink">' + esc(t('thisMine')) + '</button>' :
                    '<div class="kg-buy"><label><span>' + esc(t('price')) + '</span><input class="kg-price" type="text" inputmode="decimal" placeholder="0,00" value="' + esc(flow.price ? String(flow.price.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '"></label>' +
                    '<div class="kg-qty"><span>' + esc(t('howMany')) + '</span><button type="button" data-kg="qm" aria-label="−">−</button><b>' + flow.n + '</b><button type="button" data-kg="qp" aria-label="+">+</button></div></div>' +
                    '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="pbuy">🧺 ' + esc(t('intoBasket')) + '</button>');
        } else if (kind === 'item') {
            /* a food from the fridge or the pantry: the real product */
            const it = find(flow.zone, flow.id); if (!it) { shut(); return; }
            const img = it.img || (flow.sug && flow.sug.img), pn = it.pname || it.name || catName(it.k), r = rateOf(it);
            h = head(catName(it.k) || nameOf(it)) + '<div class="kg-pbig">' + (img ? '<img alt="" src="' + esc(big(img)) + '">' : '<span class="kg-pce">' + art(it) + '</span>') + '</div>' +
                (!it.img && flow.sug ? '<p class="kg-isthis">' + esc(t('isThis')) + '</p><b class="kg-pname">' + esc(flow.sug.name) + '</b><div class="kg-row"><button type="button" class="kg-btn kg-pri" data-kg="sugok">' + esc(t('yesMine')) + '</button><button type="button" class="kg-btn" data-kg="pickp">' + esc(t('pickProd')) + '</button></div>'
                    : '<b class="kg-pname">' + esc(pn) + '</b>') +
                '<p class="kg-psub">' + esc([it.shop, it.price ? eur(it.price) + ' ' + t('each') : '', t('inKitchenN', { n: it.n })].filter(Boolean).join(' · ')) + '</p>' + (r ? '<span class="kg-verdict kg-v-' + r + '">' + esc(t(r)) + '</span>' : '') +
                '<div class="kg-row"><button type="button" class="kg-btn" data-kg="ish">↗ ' + esc(t('shareS')) + '</button>' + (it.img || !flow.sug ? '<button type="button" class="kg-btn" data-kg="pickp">' + esc(t('pickProd')) + '</button>' : '') + '</div>' +
                '<button type="button" class="kg-btn kg-wide kg-danger" data-kg="ibin">🗑️ ' + esc(t('oneBin')) + '</button>';
        } else if (kind === 'list') {
            h = head(t('listT')) + (st.list.length ? '<ul class="kg-list">' + st.list.map(x => '<li><span class="kg-le">' + art(x) + '</span><span class="kg-ln">' + esc(nameOf(x)) + (x.n > 1 ? ' × ' + x.n : '') + (x.price ? ' <em>' + esc(eur(x.price)) + '</em>' : '') + '</span>' +
                '<button type="button" class="kg-btn kg-sm kg-pri" data-kg="bought" data-id="' + esc(x.id) + '">' + esc(t('bought')) + '</button><button type="button" class="kg-del" data-kg="unlist" data-id="' + esc(x.id) + '" aria-label="' + esc(t('remove')) + '">✕</button></li>').join('') + '</ul>'
                : '<p class="kg-hint">' + esc(t('listEmpty')) + '</p>') +
                '<div class="kg-row">' + (st.list.length ? '<button type="button" class="kg-btn" data-kg="share">' + esc(t('share')) + '</button>' : '') + '</div>';
        } else if (kind === 'spend') {
            const sp = spending(), worth = kitchenWorth();
            h = head(t('spT')) + '<div class="kg-sp4">' + [['today', sp.today], ['week', sp.week], ['month', sp.month], ['year', sp.year]].map(x => '<div><small>' + esc(t(x[0])) + '</small><b>' + esc(eur(x[1])) + '</b></div>').join('') + '</div>' +
                (worth ? '<p class="kg-worth">' + esc(t('inKitchen')) + ': <b>' + esc(eur(worth)) + '</b></p>' : '') +
                (sp.rows.length ? '<p class="kg-sub">' + esc(t('regular')) + '</p><p class="kg-hint kg-small">' + esc(t('tapEdit')) + '</p><div class="kg-tab"><div class="kg-tr kg-th"><span></span><span>' + esc(t('colP')) + '</span><span>' + esc(t('colW')) + '</span><span>' + esc(t('colM')) + '</span><span>' + esc(t('colY')) + '</span></div>' +
                    sp.rows.map(r => '<button type="button" class="kg-tr" data-kg="sprow" data-id="' + esc(r.id) + '"><span>' + esc(r.name) + (r.freq ? ' <em>' + esc(r.freq) + '</em>' : '') + '</span><span>' + esc(eur(r.price)) + '</span><span>' + esc(eur(r.week)) + '</span><span>' + esc(eur(r.month)) + '</span><span>' + esc(eur(r.year)) + '</span></button>').join('') +
                    '<div class="kg-tr kg-tt"><span>' + esc(t('allCost')) + '</span><span></span><span>' + esc(eur(sp.tot.week)) + '</span><span>' + esc(eur(sp.tot.month)) + '</span><span>' + esc(eur(sp.tot.year)) + '</span></div></div>' +
                    '<p class="kg-hint kg-small">' + esc(eur(sp.tot.year)) + ' ' + esc(t('perYear')) + '</p><button type="button" class="kg-btn kg-wide" data-kg="sharesp">' + esc(t('shareSp')) + '</button>'
                    : '<p class="kg-hint">' + esc(t('spEmpty')) + '</p><button type="button" class="kg-btn kg-pri kg-wide" data-kg="receipt">🧾 ' + esc(t('receipt')) + '</button>');
        } else if (kind === 'sped') {
            /* one product of the spending: price, how often, single purchases */
            const id = flow.id, lines = buyLines(id), f = flow.freq, last = lines[lines.length - 1];
            if (!last) { openSheet('spend'); return; }
            h = head(last.name || catName(last.k), 'spend') +
                '<div class="kg-buy"><label><span>' + esc(t('price')) + '</span><input class="kg-price" type="text" inputmode="decimal" value="' + esc(String((flow.price || 0).toFixed(2)).replace('.', li() ? ',' : '.')) + '"></label></div>' +
                '<p class="kg-sub">' + esc(t('howOften')) + '</p><div class="kg-often"><button type="button" class="kg-chip' + (f ? '' : ' on') + '" data-kg="fauto">' + esc(t('fromRc')) + '</button>' +
                '<div class="kg-qty kg-fq"><button type="button" data-kg="fm" aria-label="−">−</button><b>' + (f ? f.n : '–') + '</b><button type="button" data-kg="fp" aria-label="+">+</button></div>' +
                '<button type="button" class="kg-chip' + (f && f.per === 'w' ? ' on' : '') + '" data-kg="fper" data-v="w">' + esc(t('aWeek')) + '</button><button type="button" class="kg-chip' + (f && f.per === 'm' ? ' on' : '') + '" data-kg="fper" data-v="m">' + esc(t('aMonth')) + '</button></div>' +
                '<p class="kg-sub">' + esc(t('buysT')) + '</p><ul class="kg-list">' + lines.slice().reverse().map(l => '<li><span class="kg-ln">' + esc(new Date(l.ts).toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' })) + (l.shop ? ' · ' + esc(l.shop) : '') + ' <em>' + esc(l.n + ' × ' + eur(l.price)) + '</em></span>' +
                    '<div class="kg-qty kg-lq"><button type="button" data-kg="lm" data-b="' + esc(l.b) + '" data-i="' + l.i + '" aria-label="−">−</button><b>' + l.n + '</b><button type="button" data-kg="lp" data-b="' + esc(l.b) + '" data-i="' + l.i + '" aria-label="+">+</button></div>' +
                    '<button type="button" class="kg-del" data-kg="ldel" data-b="' + esc(l.b) + '" data-i="' + l.i + '" aria-label="' + esc(t('remove')) + '">✕</button></li>').join('') + '</ul>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="spsave">' + esc(t('saveS')) + '</button><button type="button" class="kg-btn kg-wide kg-danger" data-kg="spdel">' + esc(t('removeAll')) + '</button>';
        } else if (kind === 'plate') {
            h = plateHTML();
        }
        sh.innerHTML = h; sh.scrollTop = keepTop;
        const fi = sh.querySelector('[data-kg-file]'); if (fi) fi.addEventListener('change', () => { const files = [].slice.call(fi.files || []); if (files.length) readReceipts({ files }); });
        sh.querySelectorAll('[data-rc]').forEach(c => c.addEventListener('change', () => { const [a, b] = c.dataset.rc.split(':').map(Number); flow.receipts[a].items[b].on = c.checked; c.closest('.kg-rl').classList.toggle('off', !c.checked); const tt = sh.querySelector('[data-kg-rt]'); if (tt) tt.textContent = eur(reviewTotal()); }));
        sh.querySelectorAll('[data-rp]').forEach(c => c.addEventListener('input', () => { const [a, b] = c.dataset.rp.split(':').map(Number), v = money(c.value); const it = flow.receipts[a].items[b]; it.total = v; it.price = it.qty ? Math.round(v / it.qty * 100) / 100 : v; const tt = sh.querySelector('[data-kg-rt]'); if (tt) tt.textContent = eur(reviewTotal()); }));
        const pr = sh.querySelector('.kg-price'); if (pr) pr.addEventListener('input', () => { flow.price = money(pr.value); });
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    function shut() { const sh = ov && ov.querySelector('.kg-sheet'); if (sh) { sh.hidden = true; sh.innerHTML = ''; } sheet = ''; }
    const money = v => { const n = parseFloat(String(v || '').replace(/[^0-9,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };

    /* ---------- spending edits ---------- */
    function buyLines(id) { const out = []; for (const b of st.buys) b.items.forEach((i, ix) => { if (idOf(i.k, i.name) === id) out.push({ b: b.id, i: ix, ts: b.ts, shop: b.shop, k: i.k, name: i.name, n: i.n, price: i.price }); }); return out; }
    function lineOf(bid, ix) { const b = st.buys.find(x => x.id === bid); return b && b.items[ix] ? { b, it: b.items[ix] } : null; }
    function dropLine(bid, ix) { const L = lineOf(bid, ix); if (!L) return; L.b.items.splice(ix, 1); if (!L.b.items.length) st.buys = st.buys.filter(x => x !== L.b); }
    function startEdit(id) { const lines = buyLines(id), last = lines[lines.length - 1]; if (!last) return; flow = { id, price: last.price, freq: st.freq[id] ? Object.assign({}, st.freq[id]) : null }; openSheet('sped'); }
    function saveEdit() {
        const pr = ov.querySelector('.kg-s-sped .kg-price'); if (pr) flow.price = money(pr.value);
        const lines = buyLines(flow.id), last = lines[lines.length - 1];
        if (last && flow.price > 0) { const L = lineOf(last.b, last.i); if (L) L.it.price = flow.price; }
        if (flow.freq && flow.freq.n > 0) st.freq[flow.id] = { n: flow.freq.n, per: flow.freq.per === 'm' ? 'm' : 'w' }; else delete st.freq[flow.id];
        save(); flow = null; openSheet('spend'); paintPill();
    }
    function paintPill() { const b = ov && ov.querySelector('.kg-pill b'); if (b) b.textContent = eur(spending().month); }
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


    /* ---------- cooking: real recipes, step by step ---------- */
    const GM = { paprika: 'pepper', kaese: 'cheese', hack: 'mince', eier: 'eggs', ei: 'eggs', fisch: 'fish', lachs: 'salmon', gefluegel: 'chicken', huhn: 'chicken', haehnchen: 'chicken', rind: 'beef', salat: 'lettuce', spinat: 'spinach', brokkoli: 'broccoli', tomate: 'tomato', gurke: 'cucumber', zucchini: 'zucchini', pilze: 'mushroom', avocado: 'avocado', beeren: 'berries', joghurt: 'yogurt', quark: 'quark', milch: 'milk', sahne: 'cream', butter: 'butter', oel: 'oil', fett: 'oil', nuesse: 'nuts', nuss: 'nuts', mandeln: 'almonds', samen: 'seeds', hafer: 'oats', bohnen: 'beans', huelsen: 'beans', linsen: 'lentils', tofu: 'tofu', zwiebel: 'onion', knoblauch: 'garlic', karotte: 'carrot', wuerze: 'salt', kraeuter: 'salt', zitrone: 'lemon' };
    const STEMS = []; C.forEach(r => r[2].toLowerCase().split(/\s+/).forEach(w => { const s = w.replace(/(es|s)$/, ''); if (s.length >= 4 && !/^(and|soft)$/.test(s)) STEMS.push([s, r[0]]); }));
    function ingKey(i) {
        const n = String(i && i.n || '').toLowerCase(), k = keyOf(n); if (k) return k;
        const g = GM[String(i && i.g || '').toLowerCase()]; if (g) return g;
        let best = '', bl = 0; for (const [s, kk] of STEMS) if (s.length > bl && n.indexOf(s) >= 0) { best = kk; bl = s.length; }
        return best;
    }
    /* what you do with a food on the board: crack eggs, spoon or pour soft and liquid food, sprinkle spices, drop small food in whole, cut the rest */
    const ACT = k => k === 'eggs' ? 'crack' : (!k || /^(milk|cream|oil|juice|cola|water|salt|seeds|honey|coffee|tea|quark|yogurt|butter)$/.test(k)) ? 'add' : /^(berries|nuts|almonds|olives|shrimp|beans|lentils|rice|oats|pasta|strawberry)$/.test(k) ? 'whole' : 'chop';
    function recipes() { try { return typeof W.LowiAllRecipes === 'function' ? W.LowiAllRecipes() : []; } catch (e) { return []; } }
    function photo(id) { try { /* global FOOD_IMG from index.html */ return (typeof FOOD_IMG !== 'undefined' && FOOD_IMG[id]) || ''; } catch (e) { return ''; } }
    const verdictOf = r => r === 'ja' ? 'ok' : r === 'selten' ? 'mid' : r === 'nein' ? 'high' : '';
    function haveK(k) { return k ? (st.fridge.find(x => x.k === k) || st.cab.find(x => x.k === k)) : null; }
    function recList() {
        return recipes().filter(r => r && r.id && r.n && Array.isArray(r.ing) && r.ing.length && verdictOf(r.r) !== 'high').map(r => {
            const ings = r.ing.map(i => typeof i === 'string' ? { n: i.split('|').slice(1).join('|') || i, g: i.split('|')[0] } : i).map(i => { const k = ingKey(i); return { k, name: String(i.n || ''), have: !!haveK(k) }; });
            return { r, ings, have: ings.filter(i => i.have).length, img: photo(r.id) };
        }).sort((a, b) => (verdictOf(a.r.r) === 'ok' ? 0 : 1) - (verdictOf(b.r.r) === 'ok' ? 0 : 1) || (b.have / b.ings.length) - (a.have / a.ings.length) || (b.img ? 1 : 0) - (a.img ? 1 : 0));
    }
    function methodOf(r) { const s = [].concat(r.prep || [], r.make || [], r.steps || []).join(' ').toLowerCase(); return /\b(bake|oven|air-?fr|roast|grill)/.test(s) ? 'oven' : /\b(fry|pan|sear|saut|scrambl|simmer|brown|cook|boil|heat|toast|stir)/.test(s) ? 'pan' : 'bowl'; }
    function startRecipe(id) {
        const r = recipes().find(x => String(x.id) === String(id)); if (!r) return;
        const ings = r.ing.map(i => typeof i === 'string' ? { n: i.split('|').slice(1).join('|') || i, g: i.split('|')[0] } : i).map(i => { const k = ingKey(i), h = haveK(k); return { k, name: String(i.n || ''), id: h ? h.id : '', have: !!h, act: ACT(k), cut: 0, done: false }; });
        ck = { stage: 'prep', rid: String(r.id), title: String(r.n), img: photo(r.id), v: verdictOf(r.r), method: methodOf(r), prep: [].concat(r.prep || []).map(String), ings, cur: 0, heat: false, prog: 0, stirs: 0, last: 0, tosses: 0, stars: 0 };
        paint();
    }
    function stepText() {
        const g = ck.ings[ck.cur]; if (!g) return '';
        const w = g.name.toLowerCase().split(/\s+/).filter(x => x.length > 3);
        const hit = ck.prep.find(p => w.some(x => p.toLowerCase().indexOf(x) >= 0));
        return hit || (g.act === 'crack' ? t('crack') : g.act === 'chop' ? t('chop') : t('addS')) + ': ' + g.name;
    }
    const ingArt = g => art({ k: g.k, name: g.name });
    function pieces(cls) {
        /* every prepared food lies in the pan as a few real pieces of it */
        let h = '', n = 0; const done = ck.ings.filter(g => g.done);
        /* oil, milk and cream are a drizzle, salt and spices a sprinkle: never a bottle in the pan */
        done.filter(g => g.act === 'add').forEach((g, gi) => { const c = /oil|butter/.test(g.k) ? 'oil' : /milk|cream|yogurt|water|quark/.test(g.k) ? 'milk' : /honey|juice/.test(g.k) ? 'honey' : 'spice';
            h += '<i class="kg-drip kg-' + c + '" style="--x:' + ((gi * 29) % 40 - 20) + '%;--y:' + ((gi * 17) % 30 - 15) + '%;--r:' + (gi * 71) + 'deg"></i>'; });
        done.filter(g => g.act !== 'add').forEach((g, gi) => { const a = ingArt(g), cnt = g.act === 'chop' || g.act === 'whole' ? 2 : 1; for (let j = 0; j < cnt; j++) { const ang = (n * 137.5) % 360, rad = 10 + (n * 23) % 24; n++;
            h += '<span class="kg-pz ' + cls + '" style="--x:' + (Math.cos(ang * Math.PI / 180) * rad).toFixed(1) + '%;--y:' + (Math.sin(ang * Math.PI / 180) * rad).toFixed(1) + '%;--r:' + ((n * 67) % 360) + 'deg">' +
                (g.act === 'crack' ? ART_EGG() : g.act === 'whole' ? '<span class="kg-wh">' + a + '</span>' : '<span class="kg-slice" style="clip-path:inset(0 ' + (50 - j * 50) + '% 0 ' + (j * 50) + '%)">' + a + '</span>') + '</span>'; } });
        return h;
    }
    const ART_EGG = () => SV(R('e1', '#ffd23f', '#f29a0e'), '<path d="M10 34c-4-14 12-24 24-20 14-6 26 6 20 18 6 10-6 22-20 18-12 6-28-2-24-16z" fill="#fff"/><circle cx="32" cy="32" r="10" fill="url(#e1)"/><circle cx="29" cy="29" r="3" fill="#fff" opacity=".6"/>');
    function cookHTML() {
        const back = '<div class="kg-hud"><button type="button" class="kg-x" data-kg="' + (ck.stage === 'pick' ? 'home' : 'recipes') + '" aria-label="' + esc(t('back')) + '">‹</button><b class="kg-title">' + esc(ck.stage === 'pick' ? t('cookS') : ck.title) + '</b></div>';
        if (ck.stage === 'pick') {
            const L = recList();
            return back + '<div class="kg-mk kg-recs"><p class="kg-mkh kg-q">' + esc(t('whatCook')) + '</p><input class="kg-find kg-rfind" type="search" data-mic placeholder="' + esc(t('findRec')) + '" aria-label="' + esc(t('findRec')) + '">' +
                (L.length ? L.map(x => '<button type="button" class="kg-rec" data-kg="rec" data-id="' + esc(x.r.id) + '" data-q="' + esc((x.r.n + ' ' + x.ings.map(i => i.name).join(' ')).toLowerCase()) + '">' +
                    '<span class="kg-rph">' + (x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : '<span class="kg-em">' + esc(x.r.e || '🍽️') + '</span>') + '</span>' +
                    '<span class="kg-rtx"><b>' + esc(x.r.n) + '</b><small>' + esc(t('youHave', { a: x.have, b: x.ings.length })) + '</small><span class="kg-ring2">' + x.ings.slice(0, 7).map(i => '<span class="kg-mini' + (i.have ? '' : ' off') + '">' + art({ k: i.k, name: i.name }) + '</span>').join('') + '</span></span>' +
                    (verdictOf(x.r.r) ? '<i class="kg-dot kg-' + verdictOf(x.r.r) + '" aria-hidden="true"></i>' : '') + '</button>').join('') : '<p class="kg-hint">' + esc(t('noRec')) + '</p>') + '</div>';
        }
        const tray = '<div class="kg-tray"><div class="kg-trow">' + ck.ings.map((g, i) => '<button type="button" class="kg-f kg-ing' + (g.done ? ' done' : '') + (i === ck.cur && ck.stage === 'prep' ? ' cur' : '') + (g.have ? '' : ' miss') + '" data-kg="ing" data-i="' + i + '" aria-label="' + esc(g.name + (g.have ? '' : ', ' + t('notHere'))) + '"><span class="kg-fe">' + ingArt(g) + '</span>' + (g.done ? '<b class="kg-ok">✓</b>' : '') + '</button>').join('') + '</div>' +
            (ck.stage === 'prep' && ck.ings.some(g => !g.have && g.k) ? '<button type="button" class="kg-mini-b" data-kg="misslist">📝 ' + esc(t('missToList')) + '</button>' : '') + '</div>';
        if (ck.stage === 'prep') {
            const g = ck.ings[ck.cur], all = ck.ings.every(x => x.done), nDone = ck.ings.filter(x => x.done).length;
            let board = '';
            if (all) board = '<div class="kg-bowl2">' + pieces('') + '</div>';
            else if (g.act === 'chop') board = '<div class="kg-onb' + (ck.hit ? ' hit' : '') + '">' + slices(g, g.cut) + '</div><i class="kg-knife' + (ck.hit ? ' down' : '') + '" aria-hidden="true">🔪</i><div class="kg-dots3">' + [0, 1, 2, 3].map(i => '<i class="' + (i < g.cut ? 'on' : '') + '"></i>').join('') + '</div>';
            else if (g.act === 'crack') board = '<div class="kg-onb' + (ck.hit ? ' hit' : '') + '">' + (g.cut ? ART_EGG() : ingArt(g)) + '</div>';
            else board = '<div class="kg-onb">' + ingArt(g) + '</div>';
            const next = ck.method === 'oven' ? 'toOven' : ck.method === 'bowl' ? 'toBowl' : 'toStove';
            return back + '<p class="kg-step"><small>' + esc(t('getReady') + ' · ' + nDone + '/' + ck.ings.length) + '</small>' + esc(all ? t('cooked').replace('!', '') + ' → ' + t(next) : stepText()) + '</p>' + tray +
                '<div class="kg-bench"><div class="kg-board has">' + board + '</div></div>' +
                '<div class="kg-cbar">' + (all ? '<button type="button" class="kg-cb kg-hot kg-big kg-glow" data-kg="tocook">' + esc(t(next)) + ' →</button>'
                    : '<button type="button" class="kg-cb kg-hot kg-big" data-kg="act">' + esc(g.act === 'chop' ? t('chop') + ' ' + g.cut + '/4' : g.act === 'crack' ? t('crack') : t('addS')) + '</button>') + '</div>';
        }
        /* cook */
        const p = ck.prog, zone = p < .55 ? 'raw' : p <= .82 ? 'golden' : 'dark', m = ck.method;
        const meter = m === 'bowl' ? '' : '<div class="kg-meter" aria-hidden="true"><i class="kg-mz"></i><i class="kg-mn" style="left:' + Math.min(100, p / 1.15 * 100).toFixed(1) + '%"></i></div><p class="kg-mlab kg-' + zone + '">' + esc(!ck.heat && !p ? '' : t(zone === 'raw' ? 'raw' : zone === 'golden' ? 'golden' : 'tooDark')) + '</p>';
        const brown = 'style="--b:' + Math.min(1.3, p).toFixed(2) + '"';
        let vessel = '';
        if (m === 'pan') vessel = '<div class="kg-stove' + (ck.heat ? ' on' : '') + '"><div class="kg-pan kg-pan2" ' + brown + '>' + pieces('') + (ck.heat ? '<i class="kg-steam s1"></i><i class="kg-steam s2"></i><i class="kg-steam s3"></i>' : '') + (ck.heat && Date.now() - ck.last > 2500 && p > .2 ? '<i class="kg-smoke"></i>' : '') + '</div><i class="kg-phandle" aria-hidden="true"></i></div>';
        else if (m === 'oven') vessel = '<div class="kg-oven' + (ck.heat ? ' on' : '') + '"><div class="kg-owin"><div class="kg-tray2" ' + brown + '>' + pieces('') + '</div></div><div class="kg-okn"><i></i><i></i></div></div>';
        else vessel = '<div class="kg-bowlbig' + (ck.tossAnim ? ' tossed' : '') + '">' + pieces('') + '</div>';
        const btns = m === 'bowl' ? '<button type="button" class="kg-cb kg-hot kg-big" data-kg="toss">🥗 ' + esc(t('toss')) + ' ' + ck.tosses + '/4</button>'
            : '<button type="button" class="kg-cb' + (ck.heat ? ' on' : '') + '" data-kg="heat">' + (m === 'oven' ? '♨️ ' + esc(t('ovenOn')) : '🔥 ' + esc(t('heat'))) + '</button><button type="button" class="kg-cb" data-kg="stir"' + (ck.heat ? '' : ' disabled') + '>' + (m === 'oven' ? '🔄 ' + esc(t('turnTray')) : '🥄 ' + esc(t('stir'))) + '</button><button type="button" class="kg-cb kg-hot' + (zone === 'golden' ? ' kg-glow' : '') + '" data-kg="off"' + (p > 0 ? '' : ' disabled') + '>' + esc(t(m === 'oven' ? 'takeOut' : 'offHeat')) + '</button>';
        return back + tray + '<div class="kg-bench kg-cookb">' + meter + vessel + '</div><div class="kg-cbar">' + btns + '</div>';
    }
    let heatT = 0;
    function stopHeat() { clearInterval(heatT); heatT = 0; if (ck) ck.heat = false; }
    function liveCook() {
        if (!ov || !ck) return;
        const v = ov.querySelector('.kg-pan2, .kg-tray2'); if (v) v.style.setProperty('--b', Math.min(1.3, ck.prog).toFixed(2));
        const n = ov.querySelector('.kg-mn'); if (n) n.style.left = Math.min(100, ck.prog / 1.15 * 100).toFixed(1) + '%';
        const zone = ck.prog < .55 ? 'raw' : ck.prog <= .82 ? 'golden' : 'dark', l = ov.querySelector('.kg-mlab');
        const smoky = ck.heat && Date.now() - ck.last > 2500 && ck.prog > .2;
        if (l) { l.className = 'kg-mlab kg-' + zone; l.textContent = smoky && zone !== 'golden' ? t('stirNow') : t(zone === 'raw' ? 'raw' : zone === 'golden' ? 'golden' : 'tooDark'); }
        const off = ov.querySelector('[data-kg="off"]'); if (off) { off.disabled = !(ck.prog > 0); off.classList.toggle('kg-glow', zone === 'golden'); }
        const pan = ov.querySelector('.kg-pan2'); if (pan) { const s = pan.querySelector('.kg-smoke'); if (smoky && !s) pan.insertAdjacentHTML('beforeend', '<i class="kg-smoke"></i>'); if (!smoky && s) s.remove(); }
    }
    function heat() {
        if (ck.heat) { stopHeat(); paint(); return; }
        ck.heat = true; ck.last = Date.now(); buzz(12); paint();
        heatT = setInterval(() => {
            if (!ov || !ck || ck.stage !== 'cook') return stopHeat();
            const unstirred = Date.now() - ck.last > 2500;
            ck.prog = Math.min(1.2, ck.prog + (unstirred ? 0.05 : 0.03));
            liveCook();
            if (ck.prog >= 1.15) { stopHeat(); finish(); }
        }, 250);
    }
    function stir() { if (!ck.heat) return; ck.stirs++; ck.last = Date.now(); buzz(8); const v = ov.querySelector('.kg-pan2, .kg-tray2'); if (v) { v.classList.remove('kg-stir'); void v.offsetWidth; v.classList.add('kg-stir'); } liveCook(); }
    function offHeat() {
        if (ck.prog < .55) { stopHeat(); paint(); toast(t('raw')); return; }
        stopHeat(); finish();
    }
    function finish() {
        const p = ck.prog;
        ck.stars = ck.method === 'bowl' ? 3 : p <= .82 ? (ck.stirs >= 2 ? 3 : 2) : 1;
        ck.stage = 'plate'; buzz(20); paint(); openSheet('plate');
    }
    function plateHTML() {
        const items = ck.ings.filter(g => g.have).map(g => find('fridge', g.id) || find('cab', g.id)).filter(Boolean);
        const v = ck.v || plateOf(items.length ? items : ck.ings.map(g => ({ k: g.k, name: g.name }))).v;
        return head(t(ck.stars === 3 ? 'perfect' : ck.stars === 1 && ck.prog > .82 ? 'tooDark' : 'cooked')) + '<div class="kg-plate"><div class="kg-dish' + (ck.img ? ' kg-photo' : '') + '">' + (ck.img ? '<img alt="" src="' + esc(ck.img) + '">' : pieces('')) + '</div>' +
            '<span class="kg-stars" aria-label="' + ck.stars + ' / 3">' + [1, 2, 3].map(i => '<i class="' + (i <= ck.stars ? 'on' : '') + '">★</i>').join('') + '</span><b class="kg-dname">' + esc(ck.title) + '</b>' +
            (v ? '<span class="kg-verdict kg-v-' + v + '">' + esc(t(v)) + '</span>' : '') + '</div>' +
            '<div class="kg-row"><button type="button" class="kg-btn" data-kg="newdish">' + esc(t('newDish')) + '</button><button type="button" class="kg-btn kg-pri" data-kg="ate">' + esc(t('ate')) + '</button></div>';
    }
    function prepAct() {
        const g = ck.ings[ck.cur]; if (!g || g.done) return;
        const doneIt = () => { g.done = true; const nx = ck.ings.findIndex(x => !x.done); ck.cur = nx < 0 ? ck.cur : nx; paint(); };
        if (g.act === 'chop') { g.cut++; ck.hit = true; buzz(14); paint(); setTimeout(() => { if (!ck) return; ck.hit = false; if (g.cut >= 4) doneIt(); else { const k = ov.querySelector('.kg-knife'), o = ov.querySelector('.kg-onb'); if (k) k.classList.remove('down'); if (o) o.classList.remove('hit'); } }, g.cut >= 4 ? 380 : 140); return; }
        if (g.act === 'crack') { g.cut++; ck.hit = true; buzz(18); paint(); setTimeout(() => { if (!ck) return; ck.hit = false; doneIt(); }, 500); return; }
        buzz(10); doneIt();
    }
    function plateOf(items) {
        const order = { high: 3, mid: 2, ok: 1, '': 0 }; let worst = 'ok';
        for (const it of items) { const r = rateOf(it) || 'ok'; if (order[r] > order[worst]) worst = r; }
        const names = items.map(it => it.k ? catName(it.k) : nameOf(it)); const title = names.length > 2 ? names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1] : names.join(' & ');
        return { items, ids: items.map(i => i.id), title, v: worst };
    }
    function ate() {
        if (!ck) return;
        for (const g of ck.ings) { if (!g.have) continue; for (const z of ['fridge', 'cab']) { const it = find(z, g.id); if (it) { const copy = Object.assign({}, it, { n: 1 }); if (!takeFrom(z, g.id, 1)) addTo('list', copy); break; } } }
        save();
        const v = ck.v || 'ok';
        try { const VB = W.LowiVitalsBridge; if (VB && VB.logMeal) VB.logMeal({ id: 'kitchen-' + Date.now().toString(36), t: ck.title, lvl: v === 'ok' ? 'low' : v === 'mid' ? 'medium' : 'high', r: v === 'ok' ? 'ja' : v === 'mid' ? 'selten' : 'nein', via: 'kitchen' }); } catch (e) { }
        ck = { stage: 'pick' }; shut(); paint(); toast('✓ ' + t('logged'));
    }
    function shareText(txt) { try { if (navigator.share) navigator.share({ text: txt }).catch(() => { }); else if (navigator.clipboard) { navigator.clipboard.writeText(txt); toast('✓'); } } catch (x) { } }

    /* ---------- moving food ---------- */
    function binIt(id, from) { const it = find(from, id); if (!it) return; takeFrom(from, id, 1); addTo('list', Object.assign({}, it, { n: 1, pos: undefined })); save(); buzz(16); toast(t('toList', { f: nameOf(it) })); }
    function move(id, from, to, slot) {
        if (to === 'bin') { if (from === 'fridge' || from === 'cab') { binIt(id, from); return true; } if (from === 'bag') { takeFrom('bag', id, 99); save(); return true; } return false; }
        if (to !== 'fridge' && to !== 'cab') return false;
        placeAll();
        const want = slot == null || slot === '' ? null : +slot;
        if (from === to) {
            const it = find(to, id); if (!it || want == null || want === it.pos) return false;
            const o = at(to, want); if (o) o.pos = it.pos; it.pos = want; save(); return true;
        }
        let it = null;
        if (from === 'bag') { it = find('bag', id); if (!it) return false; takeFrom('bag', id, it.n); }
        else if (from === 'fridge' || from === 'cab') { it = find(from, id); if (!it) return false; takeFrom(from, id, it.n); }
        else return false;
        const had = find(to, it.id);
        addTo(to, Object.assign({}, it, { pos: undefined }));
        if (!had) { const x = find(to, it.id); if (x) x.pos = freeSpot(to, want); }
        save(); buzz(10); return true;
    }
    function zoneAt(x, y) { for (const e of D.elementsFromPoint(x, y)) { const z = e.closest && e.closest('[data-drop]'); if (z && ov.contains(z)) return z; } return null; }
    function onDown(e) {
        const it = e.target.closest && e.target.closest('[data-kg-it]'); if (!it || !ov.contains(it)) return;
        const zone = it.dataset.zone; if (zone !== 'fridge' && zone !== 'cab' && zone !== 'bag') return;
        drag = { it, id: it.dataset.kgIt, from: zone, x0: e.clientX, y0: e.clientY, on: false, ghost: null, over: null, pid: e.pointerId };
    }
    function onMove(e) {
        if (!drag || e.pointerId !== drag.pid) return;
        const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.on) {
            if (Math.hypot(dx, dy) < 8) return;
            drag.on = true; const g = D.createElement('div'); g.className = 'kg-ghost'; const fe = drag.it.querySelectorAll('.kg-fe'); g.innerHTML = fe.length ? fe[fe.length - 1].innerHTML : ''; ov.appendChild(g); drag.ghost = g; drag.it.classList.add('kg-lift');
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
        if (to && move(d.id, d.from, to, d.over.dataset.slot)) paint();
    }
    function tapItem(el) {
        const id = el.dataset.kgIt, zone = el.dataset.zone;
        if (zone === 'bag') {
            const it = find('bag', id); if (!it) return; placeAll();
            const to = where(it) === 'c' ? 'cab' : 'fridge', had = find(to, it.id), spot = had ? had.pos : freeSpot(to), dest = ov.querySelector('.kg-spot[data-drop="' + to + '"][data-slot="' + spot + '"]') || ov.querySelector(to === 'cab' ? '.kg-pantry' : '.kg-fridge');
            el.style.visibility = 'hidden'; fly(el, dest, art(it), () => { move(id, 'bag', to, spot); paint(); if (!st.bag.length) toast('✓'); }); return;
        }
        if (zone === 'market') {
            const k = id;
            if (st.shop) { flow = { mode: 'buy', k, shop: st.shop, prods: [], n: 1, price: null }; prodsLoad(st.shop, k); openSheet('prods'); return; }
            putInBasket({ k, name: '', n: 1, price: lastPriceK(k) }, el); return;
        }
        if (zone === 'fridge' || zone === 'cab') openItem(zone, id);
    }
    const lastPriceK = k => { for (let b = st.buys.length - 1; b >= 0; b--) for (const i of st.buys[b].items) if (i.k === k && i.price > 0) return i.price; return 0; };
    function putInBasket(it, fromEl) {
        addTo('bag', it); fresh.push({ k: it.k, name: it.name || '', n: it.n || 1, price: +it.price || 0, shop: it.shop || '' }); save(); buzz(8);
        const upd = () => { const c = ov.querySelector('[data-cart] b'), n = st.bag.reduce((a, x) => a + x.n, 0); if (c) { c.textContent = n; c.hidden = !n; } const s = ov.querySelector('.kg-carts'); if (s) s.textContent = n + ' ' + t('inBasket'); const g = ov.querySelector('.kg-cart .kg-go'); if (g) g.disabled = !n; };
        if (fromEl) fly(fromEl, ov.querySelector('[data-cart]'), art(it), upd); else upd();
    }
    function takeHome() {
        const by = {}; for (const f of fresh) (by[f.shop] = by[f.shop] || []).push(f);
        for (const s in by) record(by[s], s, Date.now());
        fresh = []; save(); go('kitchen');
    }
    function openItem(zone, id) {
        const it = find(zone, id); if (!it) return;
        flow = { zone, id, sug: null }; openSheet('item');
        const sid = shopId(it.shop);
        if (!it.img && sid && it.k) shopData(sid).then(d => { const s = guess(productsFor(d, it.k), it.name); if (s && flow && flow.id === id && sheet === 'item') { flow.sug = s; openSheet('item'); } }, () => { });
    }

    /* ---------- clicks ---------- */
    function onClick(e) {
        const it = e.target.closest('[data-kg-it]'); if (it && ov.contains(it)) { if (it.dataset.dragged) return; tapItem(it); return; }
        const b = e.target.closest('[data-kg]'); if (!b) return; const a = b.dataset.kg, id = b.dataset.id;
        const sh = ov.querySelector('.kg-sheet');
        if (a === 'close') return close();
        if (a === 'home') { go('kitchen'); return; }
        if (a === 'market' || a === 'cook') { go(a); return; }
        if (a === 'recipes') { stopHeat(); ck = { stage: 'pick' }; shut(); paint(); return; }
        if (a === 'shut') { if (ck && ck.stage === 'plate') { ck = { stage: 'pick' }; shut(); paint(); return; } flow = null; shut(); return; }
        if (a === 'receipt') { openSheet('receipt'); return; }
        if (a === 'rcgo') { const ta = ov.querySelector('.kg-ta'), v = ta ? ta.value.trim() : ''; if (v) readReceipts({ text: v }); else if (ta) ta.focus(); return; }
        if (a === 'rcput') { putReceipts(); return; }
        /* market and products */
        if (a === 'mshop') { st.shop = b.dataset.s || ''; save(); paint(); return; }
        if (a === 'takehome') { takeHome(); return; }
        if (a === 'prods') { openSheet('prods'); return; }
        if (a === 'prod') { flow.p = +b.dataset.p; flow.n = 1; flow.price = null; openSheet('prod'); return; }
        if (a === 'qm' || a === 'qp') { const pr = sh.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); flow.n = Math.max(1, Math.min(99, flow.n + (a === 'qp' ? 1 : -1))); openSheet(sheet, { keepScroll: true }); return; }
        if (a === 'pbuy') { const pr = sh.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); const p = flow.prods[flow.p]; putInBasket({ k: flow.k, name: p.name, img: p.img, price: flow.price || 0, shop: shopName(flow.shop), n: flow.n }); const nm = p.name; flow = null; shut(); paint(); toast('🧺 ' + nm); return; }
        if (a === 'plain') { const k = flow.k; flow = null; shut(); putInBasket({ k, name: '', n: 1, price: lastPriceK(k) }); paint(); toast('🧺 ' + catName(k)); return; }
        if (a === 'psh') { const p = flow.prods[flow.p]; shareProd(p.name, [p.brand, p.size, shopName(flow.shop)].filter(Boolean).join(' · '), p.img); return; }
        if (a === 'lshop') { flow.shop = b.dataset.s; prodsLoad(flow.shop, flow.k); openSheet('prods'); return; }
        if (a === 'plink') { const x = find(flow.zone, flow.id), p = flow.prods[flow.p]; if (x && p) { x.img = p.img || x.img; x.pname = p.name; if (!x.shop) x.shop = shopName(flow.shop); save(); } flow = { zone: flow.zone, id: flow.id, sug: null }; paint(); openSheet('item'); return; }
        /* a food from the fridge or the pantry */
        if (a === 'item') { flow = { zone: flow.zone, id: flow.id, sug: null }; openSheet('item'); return; }
        if (a === 'sugok') { const x = find(flow.zone, flow.id); if (x && flow.sug) { x.img = flow.sug.img; x.pname = flow.sug.name; save(); } flow.sug = null; openSheet('item'); return; }
        if (a === 'pickp') { const x = find(flow.zone, flow.id); if (!x || !x.k) return; flow = { mode: 'link', zone: flow.zone, id: flow.id, k: x.k, shop: shopId(x.shop) || st.shop || 'lidl', prods: [], n: 1 }; prodsLoad(flow.shop, flow.k); openSheet('prods'); return; }
        if (a === 'ish') { const x = find(flow.zone, flow.id); if (x) shareProd(x.pname || nameOf(x), [x.shop, x.price ? eur(x.price) : ''].filter(Boolean).join(' · '), x.img); return; }
        if (a === 'ibin') { const z = flow.zone, i = flow.id; binIt(i, z); paint(); if (find(z, i)) { flow = { zone: z, id: i, sug: null }; openSheet('item'); } else { flow = null; shut(); } return; }
        /* list and spending */
        if (a === 'list' || a === 'spend') { flow = null; openSheet(a); return; }
        if (a === 'bought') { const x = find('list', id); if (x) { takeFrom('list', id, x.n); addTo('bag', x); save(); } paint(); openSheet('list'); return; }
        if (a === 'unlist') { takeFrom('list', id, 99); save(); paint(); openSheet('list'); return; }
        if (a === 'share') { shareText(t('listT') + ':\n' + st.list.map(x => '• ' + nameOf(x) + (x.n > 1 ? ' × ' + x.n : '')).join('\n')); return; }
        if (a === 'sharesp') { const sp = spending(); shareText(t('regular') + '\n\n' + sp.rows.map(r => r.name + ': ' + eur(r.price) + ' · ' + t('colW') + ' ' + eur(r.week) + ' · ' + t('colM') + ' ' + eur(r.month) + ' · ' + t('colY') + ' ' + eur(r.year)).join('\n') + '\n\n' + t('colW') + ': ' + eur(sp.tot.week) + '\n' + t('colM') + ': ' + eur(sp.tot.month) + '\n' + t('colY') + ': ' + eur(sp.tot.year)); return; }
        if (a === 'sprow') { startEdit(id); return; }
        if (a === 'fauto') { flow.freq = null; keepPrice(); openSheet('sped', { keepScroll: true }); return; }
        if (a === 'fm' || a === 'fp') { keepPrice(); const f = flow.freq || { n: 0, per: 'w' }; f.n = Math.max(0, Math.min(99, f.n + (a === 'fp' ? 1 : -1))); flow.freq = f.n ? f : null; openSheet('sped', { keepScroll: true }); return; }
        if (a === 'fper') { keepPrice(); flow.freq = { n: (flow.freq && flow.freq.n) || 1, per: b.dataset.v }; openSheet('sped', { keepScroll: true }); return; }
        if (a === 'lm' || a === 'lp' || a === 'ldel') { keepPrice(); const L = lineOf(b.dataset.b, +b.dataset.i); if (L) { if (a === 'ldel' || (a === 'lm' && L.it.n <= 1)) dropLine(b.dataset.b, +b.dataset.i); else L.it.n = Math.max(1, Math.min(99, L.it.n + (a === 'lp' ? 1 : -1))); save(); paintPill(); } if (buyLines(flow.id).length) openSheet('sped', { keepScroll: true }); else { delete st.freq[flow.id]; save(); flow = null; openSheet('spend'); } return; }
        if (a === 'spsave') { saveEdit(); return; }
        if (a === 'spdel') { for (const l of buyLines(flow.id).reverse()) dropLine(l.b, l.i); delete st.freq[flow.id]; save(); flow = null; openSheet('spend'); paintPill(); return; }
        /* cooking */
        if (a === 'rec') { startRecipe(b.dataset.id); return; }
        if (a === 'ing') { const i = +b.dataset.i; if (ck && ck.stage === 'prep' && ck.ings[i] && !ck.ings[i].done) { ck.cur = i; paint(); } return; }
        if (a === 'misslist') { let n = 0; for (const g of ck.ings) if (!g.have && g.k) { addTo('list', { k: g.k, name: '', n: 1 }); n++; } save(); toast('📝 ' + n); return; }
        if (a === 'act') { prepAct(); return; }
        if (a === 'tocook') { ck.stage = 'cook'; ck.prog = 0; ck.stirs = 0; ck.tosses = 0; paint(); return; }
        if (a === 'heat') { heat(); return; }
        if (a === 'stir') { stir(); return; }
        if (a === 'off') { offHeat(); return; }
        if (a === 'toss') { ck.tosses++; ck.tossAnim = true; buzz(10); paint(); ck.tossAnim = false; if (ck.tosses >= 4) setTimeout(() => { if (ck && ck.stage === 'cook') finish(); }, 450); return; }
        if (a === 'newdish') { ck = { stage: 'pick' }; shut(); paint(); return; }
        if (a === 'ate') { ate(); return; }
    }
    function keepPrice() { const pr = ov.querySelector('.kg-s-sped .kg-price'); if (pr && flow) flow.price = money(pr.value); }

    function open() {
        if (ov) return true;
        st = load(); placeAll(); save(); scene = 'kitchen'; ck = null; fresh = [];
        ov = D.createElement('div'); ov.id = 'kgOv'; ov.className = 'kg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('title'));
        D.body.appendChild(ov); paint();
        ov.addEventListener('click', onClick);
        ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove, { passive: false }); ov.addEventListener('pointerup', onUp); ov.addEventListener('pointercancel', onUp);
        D.documentElement.classList.add('kg-on');
        return true;
    }
    function close() { if (!ov) return; stopHeat(); ov.remove(); ov = null; sheet = ''; ck = null; flow = null; D.documentElement.classList.remove('kg-on'); }
    W.LowiKitchen = { open, close, isOpen: () => !!ov, state: () => JSON.parse(JSON.stringify(st)), rate, CAT, AISLES, ART, move, keyOf, ingKey, parseLocal, spending, productsFor, guess, _plateOf: plateOf, _art: art, _cook: () => ck && JSON.parse(JSON.stringify(ck)), _reload: () => { st = load(); placeAll(); } };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
