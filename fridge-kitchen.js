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
        spT: ['Spending', 'Ausgaben', 'Gastos'], pD: ['Per day', 'Pro Tag', 'Por día'], pW: ['Per week', 'Pro Woche', 'Por semana'], pM: ['Per month', 'Pro Monat', 'Al mes'], pY: ['Per year', 'Pro Jahr', 'Al año'],
        /* 24 Dec 2026: the pace in words ("a month"), no "/mo" */
        uD: ['a day', 'pro Tag', 'al día'], uW: ['a week', 'pro Woche', 'a la semana'], uM: ['a month', 'im Monat', 'al mes'], uY: ['a year', 'im Jahr', 'al año'],
        pickPer: ['Tap one to show it on your kitchen page', 'Tipp eins an, dann steht es auf deiner Küchenseite', 'Toca uno para verlo en la página de tu cocina'],
        askOften: ['How often?', 'Wie oft?', '¿Cada cuánto?'],
        notCounted: ['{n} without “how often” are not counted yet. Tap them and set it.', '{n} ohne „Wie oft“ zählen noch nicht mit. Tipp drauf und stell es ein.', '{n} sin «cada cuánto» aún no cuentan. Tócalos y ponlo.'],
        regular: ['Regular shopping, by yearly cost', 'Regelmäßiger Einkauf, nach Jahreskosten', 'Compra habitual, por coste anual'], colP: ['Price', 'Preis', 'Precio'], colW: ['Week', 'Woche', 'Semana'], colM: ['Month', 'Monat', 'Mes'], colY: ['Year', 'Jahr', 'Año'],
        spEmpty: ['Add a receipt or a food with its price, and your spending shows up here.', 'Füg einen Kassenbon oder ein Essen mit Preis hinzu, dann siehst du hier deine Ausgaben.', 'Añade un ticket o una comida con su precio y aquí verás tus gastos.'],
        allCost: ['All of it', 'Alles zusammen', 'Todo junto'], inKitchen: ['In your kitchen now', 'Gerade in deiner Küche', 'Ahora en tu cocina'], shareSp: ['Share overview', 'Übersicht teilen', 'Compartir resumen'],
        perYear: ['a year at this pace', 'im Jahr bei diesem Tempo', 'al año a este ritmo']
    };
    const t = (k, v) => { let s = S[k] ? S[k][li()] || S[k][0] : k; for (const x in v || {}) s = s.split('{' + x + '}').join(v[x]); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const LOC = () => ['en-IE', 'de-DE', 'es-ES'][li()];
    /* 24 Dec 2026, the rooms redesign (Emmanuel: "redesign it so it works. An 80-year-old person would know how to use it, and an
       8-year-old ... Same with the fridge, everything"): the Kitchen's chrome is drawn with these line icons (2 px, currentColor);
       no emoji is a button any more. Pictures of food stay pictures. */
    const IC = (() => {
        const s = d => '<svg class="kg-ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
        return {
            back: s('<path d="M15 5l-7 7 7 7"/>'), go: s('<path d="M9 5l7 7-7 7"/>'), plus: s('<path d="M12 5v14M5 12h14"/>'), x: s('<path d="M6 6l12 12M18 6L6 18"/>'), check: s('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
            list: s('<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'), pan: s('<circle cx="10" cy="14" r="6"/><path d="M15 10l6-5"/>'),
            coin: s('<circle cx="12" cy="12" r="9"/><path d="M15.5 9a4 4 0 1 0 0 6M7 11h6M7 13.5h6"/>'), cam: s('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
            receipt: s('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'), bin: s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
            share: s('<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>'), fridge: s('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v2M9 13v3"/>'),
            shelf: s('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16"/>'), basket: s('<path d="M4 10h16l-2 10H6zM8 10l3-6M16 10l-3-6"/>'),
            photo: s('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>'), home: s('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),
            swap: s('<path d="M7 8h12l-3-3M17 16H5l3 3"/>'), medal: s('<circle cx="12" cy="15" r="5"/><path d="M9.5 10.5L6 3h4l2 4 2-4h4l-3.5 7.5"/>'), pen: s('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'),
            play: s('<path d="M8 5l11 7-11 7z"/>'), flame: s('<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>')
        };
    })();
    const eur = n => { try { return (+n || 0).toLocaleString(LOC(), { style: 'currency', currency: 'EUR' }); } catch (e) { return (Math.round((+n || 0) * 100) / 100).toFixed(2) + ' €'; } };
    /* the catalogue: key, picture, names en/de/es, where it lives (f = fridge, c = cupboard), extra words a receipt uses */
    /* the catalogue: key, picture, names en/de/es, where it lives (f = fridge, c = cupboard), and the words that name it in German, English
       and Spanish (regular expressions; § = the start of a word). 29 Nov 2026 (Emmanuel: "Why are you being lazy again and making yogurt and
       quark the same ... tins? I don't buy tins. I buy Sardinen ... Tomaten isn't meat ... We need to write an algorithm that makes sure that
       everything is in its right order ... in every language"): ONE rule decides what a product is, everywhere: keyOf(name), the longest
       matching word wins. The receipt reader, the shop lists, "Is this your product?" and the recipes all ask it, so a product can only ever
       be listed under the food it really is (tests/fridge-kitchen.test.cjs checks every product of every shop). */
    const C = [
        ['eggs', '🥚', 'Eggs', 'Eier', 'Huevos', 'f', 'eier|§ei |§eggs?|huevos?'], ['milk', '🥛', 'Milk', 'Milch', 'Leche', 'f', 'milch|§milk|leche'],
        ['cheese', '🧀', 'Cheese', 'Käse', 'Queso', 'f', 'käse|gouda|mozzarella|emmentaler|feta|parmesan|cheddar|babybel|bergkäse|cheese|queso'],
        ['creamcheese', '🧀', 'Cream cheese', 'Frischkäse', 'Queso crema', 'f', 'frischkäse|cream cheese|queso crema|philadelphia'],
        ['cottage', '🫙', 'Cottage cheese', 'Körniger Frischkäse', 'Requesón', 'f', 'körn\\. ?frischkäse|körnige[rn]? frischkäse|körn\\.|hüttenkäse|cottage cheese|cottage|ricotta|requesón'],
        ['quark', '🫙', 'Quark', 'Quark', 'Quark', 'f', 'quark|speisequark|magerquark|kräuterquark|sahnequark'],
        ['yogurt', '🥣', 'Yogurt', 'Joghurt', 'Yogur', 'f', 'joghurt|jogurt|yogurt|yoghurt|skyr|kefir|yogur'],
        ['butter', '🧈', 'Butter', 'Butter', 'Mantequilla', 'f', 'butter|mantequilla'], ['cream', '🍶', 'Cream', 'Sahne', 'Nata', 'f', 'sahne|schmand|crème fraîche|creme fraiche|§cream|§nata'],
        ['turkey', '🦃', 'Turkey', 'Pute', 'Pavo', 'f', 'pute|puten|truthahn|turkey|pavo'],
        ['chicken', '🍗', 'Chicken', 'Hähnchen', 'Pollo', 'f', 'hähnchen|hühnchen|§huhn|hühner|chicken|pollo|geflügel'],
        ['beef', '🥩', 'Beef', 'Rind', 'Ternera', 'f', '§rind|steak|§beef|ternera|roastbeef|§ri\\. |beinscheibe|suppenfleisch|gulasch'],
        ['mince', '🍖', 'Minced meat', 'Hackfleisch', 'Carne picada', 'f', 'hackfl|hackfleisch|putenhack|rinderhack|hähnchenhack|gehacktes|hacksteak|minced|§mince|carne picada'],
        ['pork', '🐖', 'Pork', 'Schwein', 'Cerdo', 'f', 'schwein|§pork|cerdo|kotelett|leberkäse|§mett(?![a-zäöüß])'],
        ['fish', '🐟', 'Fish', 'Fisch', 'Pescado', 'f', 'fisch|lachsforelle|seelachs|kabeljau|dorsch|forelle|hering|matjes|rotbarsch|§fish|pescado'],
        ['salmon', '🍣', 'Salmon', 'Lachs', 'Salmón', 'f', 'lachs|wildlachs|lachsfilet|räucherlachs|salmon|salmón'], ['shrimp', '🍤', 'Shrimp', 'Garnelen', 'Gambas', 'f', 'garnele|shrimp|gamba|scampi'],
        ['bacon', '🥓', 'Bacon', 'Speck', 'Beicon', 'f', '§speck|bacon|beicon|bacón'], ['sausage', '🌭', 'Sausages', 'Wurst', 'Salchichas', 'f', 'wurst|würstchen|salami|schinken|wiener|chorizo|sausage|salchicha'],
        ['tofu', '⬜', 'Tofu', 'Tofu', 'Tofu', 'f', 'tofu'],
        ['broccoli', '🥦', 'Broccoli', 'Brokkoli', 'Brócoli', 'f', 'brokkoli|broccoli|brócoli'], ['cauliflower', '🥦', 'Cauliflower', 'Blumenkohl', 'Coliflor', 'f', 'blumenkohl|cauliflower|coliflor'],
        ['lettuce', '🥬', 'Lettuce', 'Salat', 'Lechuga', 'f', 'salat|romanasalat|römersalat|eisberg|rucola|lettuce|lechuga'], ['spinach', '🍃', 'Spinach', 'Spinat', 'Espinacas', 'f', 'spinat|spinach|espinaca'],
        ['cucumber', '🥒', 'Cucumber', 'Gurke', 'Pepino', 'f', 'gurke|cucumber|§pepino'], ['pickles', '🥒', 'Pickles', 'Gewürzgurken', 'Pepinillos', 'c', 'gewürzgurke|essiggurke|salzgurke|salzdillgurke|dillgurke|honiggurke|senfgurke|genussgurke|gurkenhappen|gurkensticks|gurken sticks|gurken-sticks|spreelinge|feinwürzige gurke|salz-dill|dillhappen|dill-gurke|dill gurke|brotzeit-gurke|cornichon|gurkentopf|pickle|pepinillo'],
        ['tomato', '🍅', 'Tomatoes', 'Tomaten', 'Tomates', 'f', 'tomate|romatom|tomato'], ['pepper', '🫑', 'Peppers', 'Paprika', 'Pimientos', 'f', 'paprika|peperoni|bell pepper|pimiento'],
        ['carrot', '🥕', 'Carrots', 'Karotten', 'Zanahorias', 'f', 'karotte|möhre|carrot|zanahoria'], ['zucchini', '🥒', 'Zucchini', 'Zucchini', 'Calabacín', 'f', 'zucchini|zucchetti|calabac'],
        ['mushroom', '🍄', 'Mushrooms', 'Pilze', 'Champiñones', 'f', 'pilz|champignon|mushroom|champiñ|§seta'], ['avocado', '🥑', 'Avocado', 'Avocado', 'Aguacate', 'f', 'avocado|aguacate'],
        ['berries', '🫐', 'Berries', 'Beeren', 'Frutos rojos', 'f', 'beere|heidelbeer|himbeer|blaubeer|berries|berry|arándano|frambuesa'], ['strawberry', '🍓', 'Strawberries', 'Erdbeeren', 'Fresas', 'f', 'erdbeer|strawberr|§fresa'],
        ['lemon', '🍋', 'Lemon', 'Zitrone', 'Limón', 'f', 'zitrone|limette|§lemon|§lime|limón'], ['olives', '🫒', 'Olives', 'Oliven', 'Aceitunas', 'f', '§olive|aceituna'],
        ['juice', '🧃', 'Juice', 'Saft', 'Zumo', 'f', 'saft|juice|zumo|apfelsaft|orangensaft'], ['cola', '🥤', 'Soft drink', 'Limo', 'Refresco', 'f', '§cola|limo|fanta|sprite|refresco'],
        ['cake', '🍰', 'Cake', 'Kuchen', 'Tarta', 'f', 'kuchen|torte|strudel|§cake|tarta|muffin|§eis(?![a-zäöüß])|eiscreme|ice cream|helado'], ['water', '💧', 'Water', 'Wasser', 'Agua', 'f', 'wasser|§water|§agua'],
        ['apple', '🍎', 'Apples', 'Äpfel', 'Manzanas', 'c', 'apfel|äpfel|§apple|manzana'], ['banana', '🍌', 'Bananas', 'Bananen', 'Plátanos', 'c', 'banane|banana|plátano'],
        ['onion', '🧅', 'Onions', 'Zwiebeln', 'Cebollas', 'c', 'zwiebel|onion|cebolla'], ['garlic', '🧄', 'Garlic', 'Knoblauch', 'Ajo', 'c', 'knoblauch|garlic|§ajo'],
        ['potato', '🥔', 'Potatoes', 'Kartoffeln', 'Patatas', 'c', 'kartoffel|potato|patata'], ['sweetpotato', '🍠', 'Sweet potatoes', 'Süßkartoffeln', 'Boniatos', 'c', 'süßkart|süsskart|kartoffeln süß|sweet potato|boniato|batata'],
        ['rice', '🍚', 'Rice', 'Reis', 'Arroz', 'c', '(?<!p)reis(?![a-zäöüß])|basmati|§rice|arroz'], ['pasta', '🍝', 'Pasta', 'Nudeln', 'Pasta', 'c', 'nudel|spaghetti|penne|fusilli|§pasta|linguine|tagliatelle'],
        ['bread', '🍞', 'Bread', 'Brot', 'Pan', 'c', 'brot|brötchen|toast|bread'], ['oats', '🌾', 'Oats', 'Haferflocken', 'Avena', 'c', 'hafer|§oats|avena|porridge'],
        ['nuts', '🥜', 'Nuts', 'Nüsse', 'Frutos secos', 'c', 'nuss|nüsse|cashew|pistazie|§nuts|nueces|erdnussbutter'], ['almonds', '🌰', 'Almonds', 'Mandeln', 'Almendras', 'c', 'mandel|almond|almendra'],
        ['tuna', '🐟', 'Tuna', 'Thunfisch', 'Atún', 'c', 'thunfisch|§tuna|atún'], ['sardines', '🐟', 'Sardines', 'Sardinen', 'Sardinas', 'c', 'sardine|sardinien|sardina'], ['mackerel', '🐟', 'Mackerel', 'Makrele', 'Caballa', 'c', 'makrele|mackerel|caballa'],
        ['beans', '🫘', 'Beans', 'Bohnen', 'Alubias', 'c', 'bohne|kichererbse|§beans|alubia|garbanzo|kidney'], ['lentils', '🟤', 'Lentils', 'Linsen', 'Lentejas', 'c', '§linse|lentil|lenteja'],
        ['oil', '🫗', 'Oil', 'Öl', 'Aceite', 'c', 'speiseöl|olivenöl|rapsöl|sonnenblumenöl|kokosöl|§öl(?![a-zäöüß])|§oil|aceite'],
        ['honey', '🍯', 'Honey and jam', 'Honig und Marmelade', 'Miel y mermelada', 'c', 'honig|marmelade|konfitüre|honey|§jam(?![a-z])|§miel|mermelada'],
        ['salt', '🧂', 'Spices', 'Gewürze', 'Especias', 'c', '§salz|pfeffer|§senf|mustard|mostaza|gewürz(?!gurke)|§salt|especia|oregano|basilikum'],
        ['coffee', '☕', 'Coffee', 'Kaffee', 'Café', 'c', 'kaffee|coffee|§café|espresso'], ['tea', '🍵', 'Tea', 'Tee', 'Té', 'c', 'tee(?![a-zäöüß])|§tea(?![a-z])'],
        ['chocolate', '🍫', 'Chocolate', 'Schokolade', 'Chocolate', 'c', 'schoko|chocolate|kakao|cocoa|mini eier|ostereier|schokoeier|praline|florentiner|marzipan'], ['cookies', '🍪', 'Biscuits', 'Kekse', 'Galletas', 'c', 'keks|cookie|butterkeks|galleta|biscuit'],
        ['chips', '🍟', 'Crisps', 'Chips', 'Patatas fritas', 'c', '§chips|crisps'], ['cereal', '🥣', 'Cereal', 'Müsli', 'Cereales', 'c', 'müsli|muesli|cornflakes|cereal|granola|grieß|§gries|himbeergries'],
        ['popcorn', '🍿', 'Popcorn', 'Popcorn', 'Palomitas', 'c', 'popcorn|palomitas'], ['seeds', '🌻', 'Seeds', 'Samen', 'Semillas', 'c', 'samen|chia|leinsamen|§seeds|semillas|sonnenblumenkerne|kürbiskerne']
    ];
    const CAT = {}; C.forEach(r => { CAT[r[0]] = { k: r[0], e: r[1], n: [r[2], r[3], r[4]], at: r[5], w: r[6] }; });
    const catName = k => { const c = CAT[k]; return c ? c.n[li()] || c.n[0] : ''; };
    const WEAK = { oil: 1, olives: 1, salt: 1, strawberry: 1, berries: 1, lemon: 1, honey: 1, lettuce: 1, tomato: 1, onion: 1, garlic: 1, milk: 1, apple: 1, banana: 1, water: 1, cream: 1 };
    const TREAT = { chips: 1, chocolate: 1, cookies: 1, cake: 1, popcorn: 1, cereal: 1, cola: 1 };
    const PAT = C.map(r => [r[0], r[6].split('|').filter(Boolean).map(w => new RegExp(w.replace(/§/g, '(?<![a-zäöüßéáíóúñ])'), 'iu'))]);
    function keyOf(name) {
        const n = ' ' + String(name || '').toLowerCase().replace(/\s+/g, ' ') + ' ';
        /* the longest word that matches wins ("Putenhackfleisch" is minced meat, "Tomaten gehackt" is tomatoes, "Thunfisch" is tuna) */
        /* flavours and carriers lose to the real product ("Skyr Erdbeere" is yogurt, "Sardinen in Öl" is sardines, "Salatgurke" is cucumber),
           a treat wins over its flavour ("Paprika Chips" are crisps) */
        let best = '', bl = -1e9; for (const [k, ws] of PAT) for (const re of ws) { const m = re.exec(n); if (!m) continue; const sc = m[0].length + (TREAT[k] ? 50 : 0) - (WEAK[k] ? 50 : 0); if (sc > bl) { best = k; bl = sc; } }
        return best;
    }
    const SHOPS = [['lidl', 'Lidl'], ['aldi', 'Aldi'], ['rewe', 'Rewe'], ['edeka', 'Edeka'], ['kaufland', 'Kaufland'], ['netto', 'Netto'], ['penny', 'Penny']];
    /* green / amber / red from the app's own food rules */
    const rateCache = {};
    /* pork, half-pork mince and processed pork count as not insulin-friendly here, like the app's food rules say for pork (Emmanuel: "I don't
       eat swine or unhealthy meat ... Swine is the lowest ranked") */
    const PORK = /schwein|§pork|cerdo|hackfleisch gemischt|gemischtes hack|halb ?(und|&) ?halb|leberkäse|§mett(?![a-zäöüß])|salami|§speck|bacon/iu;
    const PORKRE = new RegExp(PORK.source.replace(/§/g, '(?<![a-zäöüßéáíóúñ])'), 'iu');
    function rateName(name) {
        if (name in rateCache) return rateCache[name];
        let v = '';
        if (PORKRE.test(String(name || '').replace(/[^a-zäöüßéáíóúñ&]+/gi, ' '))) return (rateCache[name] = 'high');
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
        const name = String(x.name || '').trim().slice(0, 70), k = (name && keyOf(name)) || (CAT[x.k] ? x.k : '');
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
        o.buys = (Array.isArray(s.buys) ? s.buys : []).filter(b => b && +b.ts > 0 && Array.isArray(b.items)).slice(-600).map(b => ({ id: String(b.id || b.ts), ts: +b.ts, shop: String(b.shop || '').slice(0, 30), items: b.items.map(i => ({ k: (i.name && keyOf(i.name)) || CAT[i.k] ? i.k : '', name: String(i.name || '').slice(0, 70), n: Math.max(1, +i.n || 1), price: Math.max(0, +i.price || 0) })) }));
        /* 28 Dec 2026: the days on which something was ticked off the list or put into the kitchen, for Today's "Shop" (my-stats-core.js) */
        o.did = {}; if (s.did && typeof s.did === 'object') Object.keys(s.did).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && +s.did[k] > 0).sort().slice(-400).forEach(k => { o.did[k] = +s.did[k]; });
        o.nospend = {}; if (s.nospend && typeof s.nospend === 'object') Object.keys(s.nospend).slice(-500).forEach(id => { o.nospend[id] = 1; });
        unify(o);
        return o;
    }
    /* one product, one line (29 Nov 2026, Emmanuel: "it just added the food in twice in the list instead of having that particular food in the
       list once and then ... 2 of those or 3 of those"): receipts shorten names ("Bunte Eier Bodenhal." is "Bunte Eier Bodenhaltung"), so
       names of the same food where one starts with the other become the longest one, and the same product in one place is added up. */
    const normN = s => String(s || '').toLowerCase().replace(/[^a-z0-9äöüßéáíóúñ%]+/g, ' ').trim();
    function canonIn(names, k, name) {
        const n = normN(name); if (n.length < 6) return name;
        let best = name, bl = n.length;
        for (const c of names) { if (c.k !== k) continue; const m = normN(c.name); if (m.length >= 6 && m !== n && (m.startsWith(n) || n.startsWith(m)) && m.length > bl) { best = c.name; bl = m.length; } }
        return best;
    }
    function unify(o) {
        const names = []; const add = (k, name) => { if (name) names.push({ k, name }); };
        for (const b of o.buys) for (const i of b.items) add(i.k, i.name);
        for (const z of ['fridge', 'cab', 'bag', 'list']) for (const it of o[z]) add(it.k, it.name);
        for (const b of o.buys) for (const i of b.items) i.name = canonIn(names, i.k, i.name);
        for (const z of ['fridge', 'cab', 'bag', 'list']) {
            const out = [];
            for (const it of o[z]) { it.name = canonIn(names, it.k, it.name); it.id = idOf(it.k, it.name); const have = out.find(x => x.id === it.id); if (have) { have.n = Math.min(99, have.n + it.n); if (it.price) have.price = it.price; if (it.img && !have.img) have.img = it.img; } else out.push(it); }
            o[z] = out;
        }
    }
    function canon(k, name) { const names = []; for (const b of st.buys) for (const i of b.items) names.push({ k: i.k, name: i.name }); for (const z of ['fridge', 'cab', 'bag', 'list']) for (const it of st[z]) names.push({ k: it.k, name: it.name }); return canonIn(names, k, name); }
    /* everything in the kitchen is in the spending too, once (29 Nov 2026: "everything that's in my fridge should also needs to be in my
       spending ... Obviously not double"); a product you took out of the spending yourself stays out */
    function syncSpend() {
        const have = {}; for (const b of st.buys) for (const i of b.items) have[idOf(i.k, i.name)] = 1;
        const add = [];
        for (const z of ['fridge', 'cab', 'bag']) for (const it of st[z]) if (!have[it.id] && !st.nospend[it.id]) { have[it.id] = 1; add.push(it); }
        const byShop = {}; for (const it of add) (byShop[it.shop || ''] = byShop[it.shop || ''] || []).push({ k: it.k, name: it.name, n: it.n, price: +it.price || 0 });
        for (const sh in byShop) record(byShop[sh], sh, Date.now(), true);
    }
    let st = load();
    function save() { try { syncSpend(); } catch (e) { } try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
    function addTo(zone, it) { if (it && it.name) it = Object.assign({}, it, { name: canon((it.name && keyOf(it.name)) || it.k, it.name) }); const x = clean(it); if (!x) return; const z = st[zone], have = z.find(i => i.id === x.id); if (have) { have.n = Math.min(99, have.n + x.n); if (x.price) have.price = x.price; if (x.shop) have.shop = x.shop; if (x.img) have.img = x.img; } else z.push(x); }
    /* 28 Dec 2026 (the owner: "Same with Shop from List" stayed at 0): food you had bought once before left no trace, because the
       spending keeps a product only the first time (syncSpend). So the day itself is noted. Call before save(). */
    function shopped(n) { const d = new Date(), z = x => (x < 10 ? '0' : '') + x, k = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); st.did = st.did || {}; st.did[k] = (st.did[k] || 0) + (n || 1); }
    function takeFrom(zone, id, n) { const z = st[zone], i = z.findIndex(x => x.id === id); if (i < 0) return 0; const left = z[i].n - (n || 1); if (left > 0) { z[i].n = left; return left; } z.splice(i, 1); return 0; }
    function find(zone, id) { return st[zone].find(x => x.id === id); }
    function lastPrice(it) { for (let b = st.buys.length - 1; b >= 0; b--) for (const i of st.buys[b].items) if (idOf(i.k, i.name) === idOf(it.k, it.name) && i.price > 0) return { price: i.price, shop: st.buys[b].shop }; return null; }
    function record(items, shop, ts, any) { const its = items.filter(i => any || +i.price > 0).map(i => ({ k: i.k || '', name: i.name ? canon(i.k || '', i.name) : '', n: i.n || 1, price: +i.price || 0 })); if (!its.length) return; st.buys.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: ts || Date.now(), shop: shop || '', items: its }); }
    function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) { } }

    /* ---------- spending ---------- */
    function spending(now) {
        now = now || Date.now();
        const d = new Date(now), day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const wk0 = day0 - ((d.getDay() + 6) % 7) * DAY, mo0 = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), yr0 = new Date(d.getFullYear(), 0, 1).getTime();
        const sum = from => st.buys.filter(b => b.ts >= from && b.ts <= now + DAY).reduce((a, b) => a + b.items.reduce((x, i) => x + i.price * i.n, 0), 0);
        /* 1 Dec 2026 (Emmanuel: "I should be seeing how much a day worth of meal cost me, how much a week, how much a month, how much a
           year, based on everything I bought. It's not about today or this week"): every number at the top and in the € pill comes from
           this one table. A product without "how often" counts from its own receipts (since its own first purchase, not the kitchen's);
           bought on one day only, its pace is unknown, so it shows "How often?" and is counted nowhere until he sets it. */
        const per = {};
        for (const b of st.buys) for (const i of b.items) { const id = idOf(i.k, i.name), p = per[id] || (per[id] = { k: i.k, name: i.name, price: i.price, spent: 0, last: 0, first: Infinity, days: {} }); p.spent += i.price * i.n; p.first = Math.min(p.first, b.ts); p.days[new Date(b.ts).toDateString()] = 1; if (b.ts >= p.last) { p.last = b.ts; p.price = i.price; } }
        const rows = Object.values(per).map(p => { const id = idOf(p.k, p.name), f = st.freq && st.freq[id], known = !!f || Object.keys(p.days).length > 1;
            const w = f ? p.price * f.n * (f.per === 'm' ? 12 / 52 : 1) : known ? p.spent / Math.max(1, (now - p.first) / (7 * DAY)) : 0;
            return { id, k: p.k, name: p.name || catName(p.k), price: p.price, day: w / 7, week: w, month: w * 52 / 12, year: w * 52, known, freq: f ? f.n + '× ' + t(f.per === 'm' ? 'aMonth' : 'aWeek') : '' }; })
            .sort((a, b) => (b.known - a.known) || (b.year - a.year));
        const tot = rows.reduce((a, r) => ({ day: a.day + r.day, week: a.week + r.week, month: a.month + r.month, year: a.year + r.year }), { day: 0, week: 0, month: 0, year: 0 });
        tot.day = tot.week / 7;
        return { today: sum(day0), week: sum(wk0), month: sum(mo0), year: sum(yr0), rows, tot, unknown: rows.filter(r => !r.known).length };
    }
    /* which pace the € pill shows: a month unless he picked another in the Spending sheet; remembered on this phone */
    const PERS = [['day', 'pD'], ['week', 'pW'], ['month', 'pM'], ['year', 'pY']], PERU = { day: 'uD', week: 'uW', month: 'uM', year: 'uY' }, PERKEY = 'lowispike.kitchen.per';
    function perPick() { let v = ''; try { v = localStorage.getItem(PERKEY) || ''; } catch (e) { } return PERU[v] ? v : 'month'; }
    function setPer(v) { if (!PERU[v]) return; try { localStorage.setItem(PERKEY, v); } catch (e) { } }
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
    /* that shop's products of this food: only what keyOf() says IS this food (never tomatoes under meat), insulin-friendly first, red last;
       turkey first among the meat (his choice); sweets only for a sweet food */
    const RORDER = { ok: 0, '': 1, mid: 2, high: 3 };
    /* a ready-made dish is not the plain food: "Eiersalat mit Gurke" is not a cucumber, "Tomatensauce mit Hackfleisch" is not minced meat */
    const DISH = /fix(?![a-zäöüß])|dressing|aliño|alino|suppe(?![a-zäöüß])|soup|sopa|pizza|maki|sushi|lasagne|bolognese|burger|wrap(?![a-z])|sandwich|tortellini|ravioli|pelmeni|knödel|auflauf|eintopf|gyoza|dumpling|frikadelle|bulette|nugget|dippers|gratin|paella|risotto|teigtasche|brühe|bouillon|fond(?![a-zäöüß])|curry|tikka|satay|sauce|soße|sosse|dip(?![a-zäöüß])|aufstrich|relish|pesto|salatcup|roulade|mayo|salatcreme|salat creme|streichgenuss|aufstrich|borschtsch|borscht|frites|pommes|butter chicken|sweet.?sour|crispies|stickado|korean style|füllung|osterhäs/i;
    const SALAT = /(?<!eisberg|feld|kopf|pflück|blatt|rucola|romana|baby|endivien|eichblatt)salat(?![a-zäöüß])/i;
    const MEATS = { turkey: 1, chicken: 1, beef: 1, mince: 1, pork: 1, fish: 1, salmon: 1, tuna: 1, sardines: 1, mackerel: 1, shrimp: 1 };
    const FAKE = /vegan|veggie|vegetar|like chicken|\btyp\b|plant|soja|seitan|tofu|fleischersatz|wie hähnchen/i;
    const SOFT = /jerky|krakauer|knacker|gegart|gepökelt|drink|snack|riegel|dessert|pudding|vanille|schoko|frucht|aroma|geschmack|flavou?r|kids|kinder|corned|aufschnitt|lyoner|wurst|schinken|coppa|salami|pastrami|bifi|sticks|pulled|mark(?![a-zäöüß])|cup/i;
    function plainOf(name, k) {
        const core = name.replace(/\s(in|en|im|au|à la)\s.*$/i, '');
        if (DISH.test(core) || (k !== 'lettuce' && SALAT.test(core))) return false;
        if ((k === 'yogurt' || k === 'quark') && /quark/i.test(name) && /joghurt|jogurt|yogurt/i.test(name)) return false;
        if (k === 'lettuce') { const m2 = /([a-zäöüß]+)[\s-]?salat/i.exec(core); if (m2 && !/^(eisberg|feld|kopf|pflück|blatt|rucola|romana|baby|endivien|eichblatt|lollo|mix|frisch|bunter|grüner|gemischter)$/i.test(m2[1])) return false; }
        if ((MEATS[k] || !/^(tofu|beans|lentils|nuts|almonds|seeds|oats)$/.test(k)) && FAKE.test(name) && !(k === 'yogurt' && /joghurt|yogurt/i.test(name) && !/aufschnitt/i.test(name))) return false;
        if (/natur|plain|classic|\bpur\b|frisch|fresh|bio\b/i.test(name)) { /* fine, ranked up below */ }
        const m = /\s(mit|with|con|avec|und|&)\s/i.exec(name); if (m) { const before = keyOf(name.slice(0, m.index)); if (before && before !== k) return false; }
        return true;
    }
    function productsFor(data, k) {
        const c = CAT[k]; if (!c || !data || !Array.isArray(data.rows)) return [];
        const col = n => data.cols.indexOf(n), iN = col('n'), iB = col('b'), iK = col('k'), iQ = col('q'), iG = col('g'), iM = col('im'), num = (r, n) => { const i = col(n), v = i < 0 ? null : r[i]; return v == null || v === '' || !isFinite(+v) ? null : +v; };
        const sweetOk = /chocolate|cookies|cake|chips|popcorn|cereal|honey|cola|juice/.test(k);
        const out = [], seen = {};
        for (const r of data.rows) {
            const name = String(r[iN] || '').trim(); if (!name || keyOf(name) !== k || !plainOf(name, k)) continue;
            if (!sweetOk && SWEETK.test(String(r[iK] || ''))) continue;
            const key = name.toLowerCase() + '|' + String(r[iB] || '').toLowerCase() + '|' + String(r[iQ] || ''); if (seen[key]) continue; seen[key] = 1;
            const rt = rateName(name), pref = (/pute|turkey|pavo/i.test(name) ? 2 : /rind|beef|hähnchen|chicken|lachs|salmon/i.test(name) ? 1 : 0) + (/natur|plain|classic|\bpur\b|frisch|fresh/i.test(name) ? 1 : 0);
            out.push({ name: name.slice(0, 90), brand: String(r[iB] || '').slice(0, 30), size: String(r[iQ] || '').slice(0, 24), img: offPhoto(r[iM], r[iG]), c: num(r, 'c'), s: num(r, 's'), p: num(r, 'p'), fat: num(r, 'fat'), kcal: num(r, 'kcal'), r: rt, pref, soft: SOFT.test(name) ? 1 : 0 });
        }
        return out.sort((a, b) => (RORDER[a.r] - RORDER[b.r]) || (a.soft - b.soft) || (b.pref - a.pref) || ((b.img ? 1 : 0) - (a.img ? 1 : 0)) || a.name.length - b.name.length).slice(0, 80);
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
        /* quark: a tub of smooth white quark with a spoon swirl */
        quark: () => SV(G('q1', '#ffffff', '#cfd8e6') + G('q2', '#3d7bd9', '#1f4fa3'),
            '<path d="M10 26h44l-5 30a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill="url(#q1)"/><path d="M12 34h40l-1.6 10H13.6z" fill="url(#q2)"/><text x="32" y="42.5" font-size="7" font-weight="800" fill="#fff" text-anchor="middle" font-family="system-ui">QUARK</text>' +
            '<ellipse cx="32" cy="26" rx="23" ry="6" fill="#fbfcfe"/><path d="M20 25c6-5 18-5 22 0-5 3-12 3-15 0" fill="none" stroke="#dfe5ee" stroke-width="2.2" stroke-linecap="round"/>'),
        /* cottage cheese (körniger Frischkäse): an open tub, white curds heaped up */
        cottage: () => SV(G('q1', '#ffffff', '#cfd8e6') + G('q4', '#2fa36b', '#1d6b45') + R('q3', '#ffffff', '#e4e7ec'),
            '<path d="M10 26h44l-5 30a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill="url(#q1)"/><path d="M12 34h40l-1.6 10H13.6z" fill="url(#q4)"/>' +
            '<ellipse cx="32" cy="26" rx="23" ry="5" fill="#dfe5ee"/>' + [[20, 22, 5], [27, 19, 5.5], [35, 18, 5.5], [43, 21, 5], [31, 24, 5], [23, 25, 4], [40, 25, 4.5], [47, 25, 3.5], [16, 25, 3.5]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="url(#q3)" stroke="#d3d9e2" stroke-width=".8"/>').join('')),
        /* cream cheese: a small round tub with its foil lid */
        creamcheese: () => SV(G('f1', '#ffffff', '#d9dee6') + G('f2', '#e6edf5', '#9fb0c4'),
            '<ellipse cx="32" cy="46" rx="24" ry="8" fill="#b9c3cf"/><rect x="8" y="30" width="48" height="16" fill="url(#f1)"/><ellipse cx="32" cy="30" rx="24" ry="8" fill="url(#f2)"/><ellipse cx="32" cy="30" rx="15" ry="4.5" fill="#fff"/><path d="M8 38h48" stroke="#4a90d9" stroke-width="3"/>'),
        /* turkey: two pale turkey breast fillets */
        turkey: () => SV(G('k1', '#f7d3c4', '#e0a58f'),
            '<path d="M6 40c4-12 22-16 34-10 6 3 6 12-2 15-12 5-30 4-32-5z" fill="url(#k1)"/><path d="M22 30c6-10 26-10 34-2 5 6 0 13-8 13-10 1-24-3-26-11z" fill="#f2c6b3"/><path d="M14 38c6-2 14-2 20 0M30 26c6-2 14-1 18 2" stroke="#d99a82" stroke-width="1.5" fill="none"/>'),
        /* sardines: an open tin with silver fish in oil */
        sardines: () => SV(G('d1', '#e6e6ea', '#8d8d94') + G('d2', '#c8d0da', '#7d8794'),
            '<rect x="6" y="20" width="52" height="30" rx="12" fill="url(#d1)"/><rect x="10" y="24" width="44" height="22" rx="9" fill="#d9b84a" opacity=".55"/>' + [28, 34, 40].map((y, i) => '<path d="M12 ' + y + 'c8-5 26-5 36 0-10 5-28 5-36 0z" fill="url(#d2)"/><path d="M48 ' + y + 'l5-3v6z" fill="#7d8794"/><circle cx="16" cy="' + (y - .5) + '" r="1" fill="#333"/>').join('') + '<path d="M6 20c8-8 44-8 52 0" fill="none" stroke="#b5b5bb" stroke-width="2"/>'),
        /* pickles: a jar of gherkins */
        pickles: () => SV(G('g1', '#9fd36a', '#4e8a26'),
            '<rect x="18" y="6" width="28" height="8" rx="2" fill="#2f7d32"/><rect x="14" y="14" width="36" height="44" rx="9" fill="#e8f2d8" opacity=".55"/>' + [[22, 24], [32, 22], [41, 26], [26, 38], [37, 40]].map(p => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="5" ry="10" fill="url(#g1)"/>').join('') + '<rect x="14" y="14" width="36" height="44" rx="9" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>'),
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
    /* sliced: the same picture in four strips that move apart with every cut */
    function slices(it, cut) {
        const a = art(it); let h = '';
        for (let i = 0; i < 4; i++) h += '<span class="kg-slice" style="clip-path:inset(0 ' + (75 - i * 25) + '% 0 ' + (i * 25) + '%);transform:translateX(' + ((i - 1.5) * cut * 5) + 'px) rotate(' + ((i - 1.5) * cut * 3) + 'deg)">' + a + '</span>';
        return '<span class="kg-slices">' + h + '</span>';
    }


    /* ---------- the food pictures, in the Challenge's own flat style (29 Nov 2026, fifth pass) ----------
       Emmanuel: "you literally already once made emojis. Look at the challenge room ... You could have continued on doing it in this style."
       So every food of the kitchen is drawn like the Challenge dishes (faw-core.js ICONS): flat shapes, real food colours, a warm grey plate
       or bowl (#d9d2c0), no outlines, no gradients, 64 x 64. The same pictures are used on the shelves, in the market, on the board and in
       the pan, so the cooking game shows the very food you bought. */
    const P_ = '#d9d2c0', P2 = '#b9b19c', RED = '#e5533d', GRN = '#6cc070', LGRN = '#9bd36a', DGRN = '#3f8f4a', YEL = '#ffc533', ORG = '#f2b04a', CRM = '#fff6e0', BRN = '#6b4226', WHT = '#fbfaf7';
    const fs_ = inner => '<svg class="kg-svg" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">' + inner + '</svg>';
    const plate = (y) => '<ellipse cx="32" cy="' + (y || 50) + '" rx="26" ry="7" fill="' + P_ + '"/>';
    const bowl = (fill) => '<path d="M8 32h48a24 22 0 0 1-48 0z" fill="' + P_ + '"/><path d="M8 32h48v3H8z" fill="' + P2 + '"/>' + (fill || '');
    const tub = (band, top, label) => '<path d="M12 22h40l-4 32a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3z" fill="' + WHT + '"/><path d="M14 32h36l-1.3 10H15.3z" fill="' + band + '"/>' + (label ? '<text x="32" y="40" font-size="6" font-weight="900" fill="#fff" text-anchor="middle" font-family="system-ui,sans-serif">' + label + '</text>' : '') + '<ellipse cx="32" cy="22" rx="20" ry="5" fill="#ece7dc"/>' + (top || '');
    const dots = (pts, r, c) => pts.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (p[2] || r) + '" fill="' + c + '"/>').join('');
    const FLAT = {
        eggs: () => fs_(plate(52) + '<ellipse cx="24" cy="36" rx="12" ry="15" fill="' + CRM + '"/><ellipse cx="42" cy="38" rx="11" ry="14" fill="#f3e3c3"/><ellipse cx="20" cy="30" rx="3" ry="5" fill="#fff"/>'),
        milk: () => fs_('<path d="M18 18l5-10h18l5 10z" fill="#d6e6f5"/><rect x="18" y="18" width="28" height="40" rx="3" fill="' + WHT + '"/><rect x="18" y="30" width="28" height="14" fill="#4a90d9"/><path d="M26 37c2-3 4-3 6 0s4 3 6 0" stroke="#fff" stroke-width="2" fill="none"/>'),
        cheese: () => fs_(plate(50) + '<path d="M10 44l38-22 8 6v16z" fill="' + YEL + '"/><path d="M10 44l38-22 8 6-46 16z" fill="#ffd966"/>' + dots([[30, 40, 3], [44, 36, 2.5], [22, 44, 2]], 3, '#e0a52a')),
        creamcheese: () => fs_('<ellipse cx="32" cy="46" rx="22" ry="8" fill="' + P2 + '"/><rect x="10" y="30" width="44" height="16" fill="' + WHT + '"/><ellipse cx="32" cy="30" rx="22" ry="8" fill="#e6edf5"/><rect x="10" y="36" width="44" height="4" fill="#4a90d9"/><ellipse cx="32" cy="30" rx="13" ry="4" fill="#fff"/>'),
        cottage: () => fs_(tub(GRN, dots([[22, 20, 4], [29, 17, 4.5], [37, 17, 4.5], [44, 20, 4], [26, 22, 3.5], [34, 21, 4], [40, 23, 3]], 4, '#fff'))),
        quark: () => fs_(tub('#4a90d9', '<ellipse cx="32" cy="22" rx="17" ry="3.6" fill="#fff"/><path d="M24 22c4-3 12-3 15 0" stroke="#e3e8ee" stroke-width="2" fill="none" stroke-linecap="round"/>', 'QUARK')),
        yogurt: () => fs_(tub('#e5739a', '<ellipse cx="32" cy="22" rx="17" ry="3.6" fill="#fff"/>') + '<path d="M40 6l-6 18" stroke="#c9ced6" stroke-width="3.5" stroke-linecap="round"/>'),
        butter: () => fs_(plate(48) + '<path d="M14 38l14-8h24v10l-14 8H14z" fill="#ffe08a"/><path d="M14 38l14-8h24l-14 8z" fill="#fff0b3"/><path d="M38 38v10" stroke="#f2c94c" stroke-width="2"/>'),
        cream: () => fs_('<path d="M20 20l4-8h16l4 8z" fill="#e8d6a8"/><rect x="20" y="20" width="24" height="38" rx="3" fill="' + WHT + '"/><rect x="20" y="30" width="24" height="12" fill="' + YEL + '"/>'),
        turkey: () => fs_(plate(50) + '<path d="M10 42c4-10 20-12 30-7 5 3 4 10-3 12-10 3-25 3-27-5z" fill="#f2c6b3"/><path d="M24 34c5-8 22-9 30-2 4 5 0 11-7 11-9 1-21-2-23-9z" fill="#f7d6c6"/><path d="M30 32c6-2 14-1 18 2M16 40c6-2 12-2 18 0" stroke="#e0a58f" stroke-width="1.6" fill="none"/>'),
        chicken: () => fs_('<path d="M30 40c-10 2-18-6-16-16s14-14 22-8 6 18-6 24z" fill="#e0a04a"/><path d="M28 40l10 10" stroke="' + CRM + '" stroke-width="6" stroke-linecap="round"/><circle cx="40" cy="52" r="4" fill="' + CRM + '"/><circle cx="44" cy="48" r="4" fill="' + CRM + '"/><path d="M20 22c4-4 10-4 14 0" stroke="#f2c27a" stroke-width="3" fill="none" stroke-linecap="round"/>'),
        beef: () => fs_(plate(50) + '<path d="M10 36c2-12 18-18 32-14 12 3 16 14 10 20-8 8-38 8-42-6z" fill="#c9404c"/><path d="M14 36c2-8 14-13 26-11" stroke="#f3d3d0" stroke-width="3" fill="none"/><circle cx="40" cy="36" r="4" fill="#f3d3d0"/>'),
        mince: () => fs_('<path d="M6 32h52l-5 22H11z" fill="#2b2b2e"/>' + dots([[14, 30], [20, 27], [26, 30], [32, 26], [38, 29], [44, 27], [50, 30], [17, 34], [24, 35], [31, 33], [38, 35], [46, 34], [52, 35]], 4.2, '#c9404c') + dots([[18, 30], [29, 30], [41, 31], [49, 32], [23, 33], [35, 30]], 2, '#f08a90') + '<path d="M6 26h52" stroke="#fff" stroke-width="1.5" opacity=".5"/>'),
        pork: () => fs_(plate(50) + '<path d="M12 40c0-10 10-16 22-16s20 6 20 14-10 12-22 12-20-2-20-10z" fill="#f0a3a8"/><path d="M12 40c0-10 10-16 22-16" stroke="#fff0f0" stroke-width="4" fill="none"/><path d="M46 30l8-6" stroke="' + CRM + '" stroke-width="5" stroke-linecap="round"/>'),
        fish: () => fs_(plate(50) + '<path d="M8 38c8-10 22-13 34-7l10-7v26l-10-7c-12 6-26 3-34-5z" fill="#e8edf2"/><path d="M8 38c8-10 22-13 34-7" stroke="#b9c3cf" stroke-width="2.5" fill="none"/><circle cx="18" cy="36" r="2.5" fill="#2b2118"/>'),
        salmon: () => fs_(plate(50) + '<path d="M8 40c6-14 28-18 48-10-2 12-20 20-38 18-6 0-10-3-10-8z" fill="#f28a5c"/>' + [18, 27, 36, 45].map(x => '<path d="M' + x + ' 29c3 5 3 11 0 16" stroke="#ffd2bd" stroke-width="2.2" fill="none"/>').join('')),
        shrimp: () => fs_(plate(52) + '<path d="M44 20c10 6 10 22-2 28-10 5-22 2-26-6 8 4 18 3 22-3 4-6 2-14-4-17z" fill="#f2864a"/><path d="M40 26c3 4 3 10-1 14M34 30c2 3 2 7 0 10" stroke="#ffc3a1" stroke-width="2" fill="none"/><path d="M44 20l8-8M46 22l10-4" stroke="#f2864a" stroke-width="2" stroke-linecap="round"/>'),
        bacon: () => fs_(plate(50) + '<path d="M8 30c6-6 12 6 18 0s12 6 18 0 10 4 12 2v8c-2 2-6-6-12 0s-12-6-18 0-12-6-18 0z" fill="#c9404c"/><path d="M8 34c6-6 12 6 18 0s12 6 18 0 10 4 12 2" stroke="#f7c6c0" stroke-width="2.5" fill="none"/>'),
        sausage: () => fs_(plate(50) + '<rect x="8" y="30" width="48" height="14" rx="7" fill="#b5653a"/><path d="M16 34h32" stroke="#d98a5a" stroke-width="2.5" stroke-linecap="round"/>'),
        tofu: () => fs_(plate(50) + '<path d="M14 30l14-8 22 6-14 9z" fill="#fffdf2"/><path d="M14 30l22 7v14l-22-7z" fill="#f2ecd8"/><path d="M36 37l14-9v14l-14 9z" fill="#e3d9bb"/>'),
        broccoli: () => fs_('<path d="M28 34h8l3 22h-14z" fill="' + LGRN + '"/>' + dots([[20, 26, 10], [32, 18, 11], [44, 26, 10], [32, 30, 9]], 10, GRN) + dots([[18, 22], [30, 14], [42, 22], [36, 26]], 3, DGRN)),
        cauliflower: () => fs_('<path d="M10 36c0-6 4-10 8-8l-2 12zM54 36c0-6-4-10-8-8l2 12z" fill="' + GRN + '"/>' + dots([[22, 28, 10], [32, 22, 11], [42, 28, 10], [32, 34, 9]], 10, CRM) + dots([[20, 26], [31, 19], [41, 25], [34, 31]], 2.4, '#efe3c3') + '<path d="M16 38c8 10 24 10 32 0l-4 12H20z" fill="' + GRN + '"/>'),
        lettuce: () => fs_('<path d="M32 56C14 56 8 40 12 28c4 6 8 6 10 4-2-10 4-20 10-22 6 2 12 12 10 22 2 2 6 2 10-4 4 12-2 28-20 28z" fill="' + LGRN + '"/><path d="M32 54V22M32 40l-8-8M32 34l8-8" stroke="#dff2c8" stroke-width="2.5" stroke-linecap="round"/>'),
        spinach: () => fs_('<path d="M12 46c-4-14 6-28 20-30-2 14-8 26-20 30z" fill="' + DGRN + '"/><path d="M52 46c4-14-6-28-20-30 2 14 8 26 20 30z" fill="' + GRN + '"/><path d="M32 54c-8-8-8-24 0-36 8 12 8 28 0 36z" fill="#2f7d32"/><path d="M32 54V22" stroke="#9bd36a" stroke-width="2"/>'),
        cucumber: () => fs_('<rect x="8" y="22" width="44" height="16" rx="8" fill="#3f8f4a" transform="rotate(-20 30 30)"/><circle cx="46" cy="46" r="9" fill="#cfe8a8"/><circle cx="46" cy="46" r="9" fill="none" stroke="#3f8f4a" stroke-width="2.5"/>' + dots([[43, 44], [49, 45], [46, 49]], 1.4, '#9bd36a')),
        pickles: () => fs_('<rect x="18" y="6" width="28" height="8" rx="2" fill="' + DGRN + '"/><rect x="14" y="14" width="36" height="44" rx="8" fill="#e3efcf"/>' + [[24, 26], [33, 24], [41, 28], [27, 42], [38, 44]].map(p => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="5" ry="10" fill="' + GRN + '"/>').join('')),
        tomato: () => fs_('<circle cx="32" cy="36" r="20" fill="' + RED + '"/><path d="M22 18l10 6 10-6-4 8 8 2-10 2-4 6-4-6-10-2 8-2z" fill="' + GRN + '"/><ellipse cx="24" cy="32" rx="4" ry="6" fill="#ff8a73"/>'),
        pepper: () => fs_('<path d="M16 26c0-6 6-8 10-6 2-2 10-2 12 0 4-2 10 0 10 6 2 14-2 28-16 30-14-2-18-16-16-30z" fill="' + GRN + '"/><path d="M32 20v-8c0-2 4-4 6-2" stroke="#3f8f4a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 28c0 10 2 18 6 22" stroke="#9bd36a" stroke-width="3" fill="none"/>'),
        carrot: () => fs_('<path d="M16 50l28-30c4 4 6 8 4 12L22 56c-4 2-8-2-6-6z" fill="#ff9533"/><path d="M44 20c0-8 6-12 12-10-2 6-6 10-12 10zM44 20c-6-2-8-8-6-14 6 2 8 8 6 14z" fill="' + GRN + '"/><path d="M28 40l4 4M24 46l3 3M34 32l4 4" stroke="#e0741a" stroke-width="2"/>'),
        zucchini: () => fs_('<rect x="6" y="24" width="50" height="16" rx="8" fill="#2f6f3a" transform="rotate(-15 30 32)"/><path d="M12 36c10-6 26-10 38-10" stroke="#5fa86a" stroke-width="2" fill="none"/><rect x="50" y="18" width="8" height="6" rx="2" fill="' + LGRN + '" transform="rotate(-15 54 21)"/>'),
        mushroom: () => fs_('<path d="M26 34h12l2 20H24z" fill="' + CRM + '"/><path d="M8 36c0-14 10-22 24-22s24 8 24 22z" fill="#b5764a"/>' + dots([[22, 26], [36, 22], [44, 30]], 2.6, '#d9a679') + '<path d="M8 36h48" stroke="#8a5530" stroke-width="2"/>'),
        avocado: () => fs_('<path d="M32 6c10 0 16 14 20 24 6 16-4 28-20 28S6 46 12 30C16 20 22 6 32 6z" fill="#3f6b2a"/><path d="M32 12c8 0 12 12 15 20 4 12-3 20-15 20s-19-8-15-20c3-8 7-20 15-20z" fill="#d6e99a"/><circle cx="32" cy="38" r="9" fill="#8a5530"/><circle cx="29" cy="35" r="2.5" fill="#b5764a"/>'),
        berries: () => fs_(plate(52) + dots([[22, 38, 9], [38, 36, 9], [30, 26, 9], [44, 46, 7], [18, 48, 6]], 8, '#4b4fb8') + dots([[22, 34], [38, 32], [30, 22], [44, 43]], 2, '#8f93ea')),
        strawberry: () => fs_('<path d="M12 26c0-6 8-8 20-8s20 2 20 8c0 14-10 28-20 30-10-2-20-16-20-30z" fill="' + RED + '"/><path d="M20 18l12 6 12-6-6 8h-12z" fill="' + GRN + '"/>' + dots([[22, 30], [32, 30], [42, 30], [26, 38], [38, 38], [32, 46]], 1.6, '#ffd966')),
        lemon: () => fs_('<ellipse cx="32" cy="34" rx="22" ry="16" fill="#ffd93b" transform="rotate(-20 32 34)"/><path d="M50 22l6-4M14 46l-6 4" stroke="#ffd93b" stroke-width="5" stroke-linecap="round"/><ellipse cx="26" cy="30" rx="6" ry="3" fill="#fff0a0" transform="rotate(-20 26 30)"/>'),
        olives: () => fs_(plate(52) + '<ellipse cx="24" cy="38" rx="9" ry="12" fill="#7f9a3a"/><ellipse cx="40" cy="38" rx="9" ry="12" fill="#6b8530"/><circle cx="24" cy="36" r="3" fill="#e5533d"/><path d="M40 26c4-10 10-14 16-14" stroke="' + GRN + '" stroke-width="3" fill="none"/>'),
        juice: () => fs_('<path d="M16 12h32l-4 44H20z" fill="#ffe2b0" opacity=".9"/><path d="M18 24h28l-3 32H21z" fill="#ff9f1c"/><circle cx="46" cy="16" r="8" fill="#ffb02e"/><path d="M40 6l-6 30" stroke="#e5533d" stroke-width="3"/>'),
        cola: () => fs_('<path d="M16 12h32l-4 44H20z" fill="#e8dcc0" opacity=".6"/><path d="M18 22h28l-3 34H21z" fill="#4a2c1a"/>' + dots([[28, 34], [36, 42], [26, 48]], 1.6, '#c9a27a') + '<path d="M38 4l-4 30" stroke="#e5533d" stroke-width="3"/>'),
        cake: () => fs_(plate(52) + '<path d="M10 44l26-24 18 10v14z" fill="#f6e3b8"/><path d="M10 44l26-24 18 10-44 14z" fill="#ffd9e0"/><path d="M10 38l26-14 18 8" stroke="#e5484d" stroke-width="3" fill="none"/><circle cx="36" cy="18" r="4" fill="' + RED + '"/>'),
        water: () => fs_('<rect x="26" y="4" width="12" height="7" rx="2" fill="#3a8fd1"/><path d="M26 11h12l4 8v34a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5V19z" fill="#bfe6fa"/><path d="M22 30h20v14H22z" fill="#6cc3f0"/>'),
        apple: () => fs_('<path d="M32 18c-6-4-22-4-22 14 0 14 10 24 22 22 12 2 22-8 22-22 0-18-16-18-22-14z" fill="' + RED + '"/><path d="M32 18c0-6 2-10 6-12" stroke="' + BRN + '" stroke-width="3" fill="none"/><path d="M34 12c4-6 12-6 14-2-4 4-10 4-14 2z" fill="' + GRN + '"/><ellipse cx="20" cy="30" rx="3" ry="6" fill="#ff8a73"/>'),
        banana: () => fs_('<path d="M10 22c4 20 22 32 44 26-2 6-8 10-16 10C20 58 6 44 8 24z" fill="#ffd93b"/><path d="M10 22c6 16 20 26 40 24" stroke="#e0b42a" stroke-width="2.5" fill="none"/><path d="M8 22l2-6 3 6z" fill="' + BRN + '"/>'),
        onion: () => fs_('<path d="M32 12c-2 6-20 12-20 28 0 10 8 16 20 16s20-6 20-16c0-16-18-22-20-28z" fill="#e0a77a"/><path d="M32 12c-2 8-10 14-10 28M32 12c2 8 10 14 10 28" stroke="#c98a5a" stroke-width="2" fill="none"/><path d="M28 56h8" stroke="#8a5530" stroke-width="3"/>'),
        garlic: () => fs_('<path d="M32 10c-2 8-20 14-20 28 0 10 8 16 20 16s20-6 20-16c0-14-18-20-20-28z" fill="' + WHT + '"/><path d="M32 18c-4 8-8 14-8 30M32 18c4 8 8 14 8 30M32 18v34" stroke="#e3dccb" stroke-width="2.2" fill="none"/>'),
        potato: () => fs_(plate(52) + '<path d="M12 36c0-12 12-18 24-16s18 10 16 20-14 14-24 12-16-6-16-16z" fill="#d9a65a"/>' + dots([[24, 32], [38, 30], [32, 42], [44, 40]], 1.8, '#a8762e')),
        sweetpotato: () => fs_(plate(52) + '<path d="M8 40c4-10 20-16 34-14s16 8 14 14-14 10-28 8-22-2-20-8z" fill="#b84a5a"/><path d="M48 34c4 2 8 0 10-2" stroke="#b84a5a" stroke-width="3" stroke-linecap="round"/>' + dots([[22, 38], [34, 36], [42, 42]], 1.6, '#8a2e3c')),
        rice: () => fs_(bowl('<path d="M10 32c0-10 10-16 22-16s22 6 22 16z" fill="' + WHT + '"/>' + dots([[22, 24], [30, 20], [38, 24], [26, 28], [42, 28], [34, 27]], 1.6, '#e3dccb'))),
        pasta: () => fs_(bowl('<path d="M10 32c0-10 10-16 22-16s22 6 22 16z" fill="' + YEL + '"/><path d="M16 28c6-6 10 2 16-4s10 4 16-2M14 32c8-4 12 2 18-2s12 2 18-1" stroke="#e0a52a" stroke-width="2" fill="none"/><circle cx="34" cy="20" r="4" fill="' + RED + '"/>')),
        bread: () => fs_('<path d="M8 40c0-14 12-22 24-22s24 8 24 22v8a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#c98a45"/><path d="M18 26l5 8M30 22l4 9M42 24l3 9" stroke="#8a5420" stroke-width="2.5" stroke-linecap="round"/>'),
        oats: () => fs_(bowl('<path d="M10 32c0-10 10-16 22-16s22 6 22 16z" fill="#e8d3a6"/>' + [[20, 24], [30, 20], [40, 24], [26, 29], [36, 28], [46, 29]].map(p => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="4" ry="2.6" fill="#d7bd86" transform="rotate(30 ' + p[0] + ' ' + p[1] + ')"/>').join(''))),
        nuts: () => fs_(plate(52) + '<path d="M14 36c0-8 8-12 14-8 6-4 14 0 14 8s-8 12-14 8c-6 4-14 0-14-8z" fill="#c98a45"/><path d="M30 44c0-8 8-12 14-8 6-4 12 0 12 8s-6 12-12 8c-6 4-14 0-14-8z" fill="#b5763a"/>' + dots([[20, 34], [28, 38], [38, 42], [46, 46]], 1.4, '#8a5420')),
        almonds: () => fs_(plate(52) + [[20, 38, -25], [38, 34, 20], [32, 46, 75]].map(a => '<g transform="rotate(' + a[2] + ' ' + a[0] + ' ' + a[1] + ')"><path d="M' + a[0] + ' ' + (a[1] - 12) + 'c8 5 8 19 0 24-8-5-8-19 0-24z" fill="#b5763a"/><path d="M' + (a[0] - 2) + ' ' + (a[1] - 5) + 'v10" stroke="#d9a679" stroke-width="1.6"/></g>').join('')),
        tuna: () => fs_('<ellipse cx="32" cy="50" rx="22" ry="6" fill="#8d8d94"/><rect x="10" y="26" width="44" height="24" fill="#c3c9d1"/><rect x="10" y="30" width="44" height="14" fill="#3a8fd1"/><path d="M20 37c4-4 10-4 14 0-4 4-10 4-14 0zM34 37l5-3v6z" fill="#fff"/><ellipse cx="32" cy="26" rx="22" ry="6" fill="#e3e6ea"/>'),
        sardines: () => fs_('<rect x="6" y="20" width="52" height="30" rx="12" fill="#c3c9d1"/><rect x="10" y="24" width="44" height="22" rx="9" fill="#f2d27a"/>' + [28, 34, 40].map(y => '<path d="M12 ' + y + 'c8-5 26-5 36 0-10 5-28 5-36 0z" fill="#9aa6b5"/><path d="M48 ' + y + 'l5-3v6z" fill="#7d8794"/>').join('')),
        mackerel: () => fs_(plate(52) + '<path d="M6 38c10-12 28-14 40-6l10-8v28l-10-8c-12 8-30 6-40-6z" fill="#8fa3b8"/>' + [18, 26, 34].map(x => '<path d="M' + x + ' 30c3 3 3 9 0 14" stroke="#3f5a78" stroke-width="2" fill="none"/>').join('') + '<circle cx="14" cy="36" r="2" fill="#1c2533"/>'),
        beans: () => fs_(bowl(dots([[20, 26], [28, 22], [36, 24], [44, 26], [24, 30], [32, 29], [40, 30]], 5, '#b5333f') + dots([[19, 24], [27, 20], [35, 22]], 1.4, '#e57a85'))),
        lentils: () => fs_(bowl(dots([[18, 28], [24, 24], [30, 22], [36, 24], [42, 26], [48, 29], [22, 30], [28, 28], [34, 28], [40, 30], [46, 32], [30, 18]], 3.4, '#e07a2e'))),
        oil: () => fs_('<rect x="27" y="4" width="10" height="8" rx="2" fill="#2b2b2e"/><path d="M27 12h10v8c6 4 9 8 9 14v20a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V34c0-6 3-10 9-14z" fill="#c9b23a"/><rect x="20" y="34" width="24" height="14" rx="2" fill="' + CRM + '"/><circle cx="32" cy="41" r="4" fill="#5f7a24"/>'),
        honey: () => fs_('<rect x="16" y="10" width="32" height="8" rx="2" fill="' + BRN + '"/><rect x="13" y="18" width="38" height="40" rx="9" fill="#f2a516"/><path d="M20 18c0 6 4 6 4 12 0 4 4 4 4 0" fill="#ffd25a"/><rect x="18" y="30" width="28" height="14" rx="3" fill="' + CRM + '"/>'),
        salt: () => fs_('<rect x="10" y="22" width="18" height="34" rx="6" fill="' + WHT + '"/><path d="M12 22c0-8 14-8 14 0z" fill="#c3c9d1"/><rect x="36" y="22" width="18" height="34" rx="6" fill="#3a3a3e"/><path d="M38 22c0-8 14-8 14 0z" fill="#2b2b2e"/>'),
        coffee: () => fs_(plate(54) + '<path d="M14 26h32v14a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z" fill="' + WHT + '"/><ellipse cx="30" cy="26" rx="16" ry="4" fill="' + BRN + '"/><path d="M46 30h4a6 6 0 0 1 0 12h-4" stroke="' + WHT + '" stroke-width="4" fill="none"/><path d="M24 18c0-4 4-4 4-8M32 18c0-4 4-4 4-8" stroke="#d9d2c0" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
        tea: () => fs_(plate(54) + '<path d="M14 26h32v14a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z" fill="' + WHT + '"/><ellipse cx="30" cy="26" rx="16" ry="4" fill="#9bd36a"/><path d="M46 30h4a6 6 0 0 1 0 12h-4" stroke="' + WHT + '" stroke-width="4" fill="none"/><path d="M40 26l6-14" stroke="#c9b9a0" stroke-width="1.5"/><rect x="44" y="8" width="6" height="7" fill="' + GRN + '"/>'),
        chocolate: () => fs_('<rect x="10" y="12" width="44" height="40" rx="3" fill="' + BRN + '" transform="rotate(-10 32 32)"/><g transform="rotate(-10 32 32)" fill="#8a5a36">' + [16, 30, 44].map(x => [18, 30, 42].map(y => '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="11" height="10" rx="1.5"/>').join('')).join('') + '</g>'),
        cookies: () => fs_('<circle cx="32" cy="34" r="22" fill="#e2a553"/>' + dots([[24, 26], [38, 28], [30, 40], [42, 42], [22, 40]], 3, BRN)),
        chips: () => fs_('<path d="M10 24h44l-4 32H14z" fill="#e8dcc0"/>' + [[22, 20, -18], [34, 16, 10], [45, 21, -6]].map(p => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="9" ry="5" fill="' + YEL + '" transform="rotate(' + p[2] + ' ' + p[0] + ' ' + p[1] + ')"/>').join('')),
        cereal: () => fs_(bowl('<path d="M10 32c0-10 10-16 22-16s22 6 22 16z" fill="' + WHT + '"/>' + [[20, 26], [30, 22], [40, 25], [26, 30], [36, 30], [46, 30]].map(p => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="4.5" ry="3" fill="' + ORG + '"/>').join(''))),
        popcorn: () => fs_('<path d="M14 26h36l-6 32H20z" fill="#fff"/><path d="M20 26l2 32M32 26v32M44 26l-2 32" stroke="' + RED + '" stroke-width="4"/>' + dots([[20, 22, 6], [30, 18, 7], [40, 20, 6], [46, 26, 5], [16, 28, 5], [34, 24, 5]], 6, '#fff3c4')),
        seeds: () => fs_(plate(52) + [[20, 44], [26, 40], [32, 42], [38, 40], [44, 44], [28, 46], [36, 46], [32, 36], [24, 36], [40, 36]].map((p, i) => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + (i % 2 ? 2.2 : 3.2) + '" ry="1.8" fill="' + ['#5a524a', '#8a8378', '#efe6cf', '#3a342e'][i % 4] + '" transform="rotate(' + (i * 37) + ' ' + p[0] + ' ' + p[1] + ')"/>').join(''))
    };
    const flatIn = k => FLAT[k] ? FLAT[k]().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') : '';
    /* ---------- a picture made for every single product (29 Nov 2026, third pass) ----------
       Emmanuel: "you are allowed to generate a new image for everything ... you just use it for Kräuter Quark and Speise Quark. That's being
       lazy ... For everything, it needs to be customized." Every product from a receipt or a shop gets its own drawing, made from its name:
       the right package (a tub for quark, a tray with film for meat, a bag for nuts, a bottle for oil, an egg box, a carton for milk ...), its
       own colours from what it is (Kräuter = green with herbs, Erdbeer = pink, Natur = white and blue, Bio = a green leaf, Protein = black
       and gold), the food itself printed on the label and the product's own short name. Fresh produce keeps its picture, tinted to the
       variety ("Paprika rot" is red, "gelb" is yellow). The real shop photo is used wherever there is one. */
    const PACK = { quark: 'tub', cottage: 'tub', creamcheese: 'tub', turkey: 'tray', sardines: 'can', mackerel: 'can', pickles: 'jar', pork: 'tray', yogurt: 'tub', cream: 'carton', milk: 'carton', juice: 'carton', mince: 'tray', chicken: 'tray', beef: 'tray', fish: 'tray', salmon: 'tray', bacon: 'tray', sausage: 'tray', shrimp: 'tray',
        nuts: 'bag', almonds: 'bag', seeds: 'bag', oats: 'bag', rice: 'bag', pasta: 'bag', lentils: 'bag', chips: 'bag', cookies: 'bag', cereal: 'bag', coffee: 'bag', popcorn: 'bag', tea: 'box',
        oil: 'bottle', water: 'bottle', cola: 'bottle', tuna: 'can', beans: 'can', honey: 'jar', olives: 'jar', eggs: 'eggbox', butter: 'block', cheese: 'block', tofu: 'block', chocolate: 'bar', bread: 'loaf', salt: 'shaker', cake: 'box' };
    const TINT = [[/\brot|red|rojo/i, 'hue-rotate(-95deg) saturate(1.5)'], [/gelb|yellow|amarill/i, 'hue-rotate(-50deg) saturate(1.6) brightness(1.15)'], [/orange|naranja/i, 'hue-rotate(-70deg) saturate(1.6)'], [/lila|purple|violett|morad/i, 'hue-rotate(160deg)'], [/weiß|white|blanc/i, 'saturate(.2) brightness(1.25)']];
    const LOOK = [ // [words, base, dark, label colour, extra]
        [/kräuter|herb|hierba|schnittlauch|basilik/i, '#3f8f4a', '#1f5c2b', '#eaf7e6', 'herbs'], [/erdbeer|strawberr|fresa|himbeer|beere|berry/i, '#e45b86', '#9c2a52', '#fff0f5', 'berry'],
        [/schoko|choco|kakao|cocoa/i, '#6b3b1f', '#3a1d0c', '#f7e6d6', ''], [/protein|high.?pro/i, '#1c1c1f', '#000', '#e9c46a', 'gold'], [/bio\b|organic|öko/i, '#4c8f3a', '#2b5a1f', '#f2f8e8', 'leaf'],
        [/vanill/i, '#e8c96a', '#a8822a', '#fff8e1', ''], [/mager|light|leicht|0[,.]?\d? ?%|fettarm|skyr/i, '#4aa3e0', '#1f5f99', '#eef7ff', ''], [/natur|plain|classic|speise/i, '#2f6db3', '#173f75', '#f4f8ff', ''],
        [/geräuchert|smoked|ahumad/i, '#8a4b25', '#4a230d', '#fbeadc', ''], [/pute|turkey|pavo/i, '#c75b39', '#7a2c14', '#fff1e8', ''], [/rind|beef|steak/i, '#9c1f2d', '#5a0c15', '#ffeef0', ''], [/hähnchen|chicken|pollo|huhn/i, '#e09a3a', '#8a5413', '#fff6e8', '']];
    const SHOPC = { lidl: '#0050aa', aldi: '#00205b', rewe: '#cc071e', edeka: '#ffd400', kaufland: '#e10915', netto: '#ffe500', penny: '#cd1414' };
    function hashC(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const P = [['#2f6db3', '#173f75'], ['#b5462e', '#6e2312'], ['#3f8f4a', '#1f5c2b'], ['#8a5bc7', '#4f2d80'], ['#d08a1e', '#7d4f08'], ['#2a8f8f', '#145353'], ['#c2386b', '#7a1a3e']]; return P[h % P.length]; }
    function shortName(name) {
        let n = String(name || '').replace(/^(qs|h|ri|bio|gut&günstig|ja!)\.?\s+/i, '').replace(/\b(gew\.?|ca\.?|\d+\s?(g|kg|ml|l|stk|st)\b)/gi, '').replace(/[.,]+$/, '').replace(/\s{2,}/g, ' ').trim();
        if (n.length > 22) n = n.slice(0, 21) + '…';
        const w = n.split(' '); let a = '', b = ''; for (const x of w) { if ((a + ' ' + x).trim().length <= 11 && !b) a = (a + ' ' + x).trim(); else b = (b + ' ' + x).trim(); }
        return [a, b.length > 12 ? b.slice(0, 11) + '…' : b];
    }
    let pid = 0;
    function pack(it) {
        const k = it.k || '', name = it.pname || it.name || catName(k) || '?', kind = PACK[k] || (k ? '' : 'bag');
        const look = LOOK.find(l => l[0].test(name)), hc = hashC(name), base = look ? look[1] : hc[0], dark = look ? look[2] : hc[1], lab = look ? look[3] : '#fffaf0', extra = look ? look[4] : '';
        const shop = SHOPC[shopId(it.shop)] || '', [l1, l2] = shortName(name), id = 'p' + (++pid), food = k && kind !== 'eggbox' ? (FLAT[k] ? flatIn(k) : '<text x="0" y="0" font-size="1" dominant-baseline="central" text-anchor="middle">' + (CAT[k] ? CAT[k].e : '') + '</text>') : '';
        const g = '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + dark + '"/><stop offset=".45" stop-color="' + base + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
            '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfd5dc"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#c3c9d1"/></linearGradient></defs>';
        const fit = (size, w) => Math.min(size, w / (Math.max(l1.length, (l2 || '').length, 3) * .6));
        const txt = (y, size, col, w) => { size = fit(size, w || 34); return '<text x="32" y="' + y + '" font-size="' + size.toFixed(1) + '" font-weight="900" fill="' + col + '" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif">' + esc(l1) + '</text>' + (l2 ? '<text x="32" y="' + (y + size + 1) + '" font-size="' + (size - 1) + '" font-weight="800" fill="' + col + '" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif">' + esc(l2) + '</text>' : ''); };
        const pic = (x, y, s) => food ? '<svg x="' + (x - s / 2) + '" y="' + (y - s / 2) + '" width="' + s + '" height="' + s + '" viewBox="' + (FLAT[k] ? '0 0 64 64' : '-.5 -.5 1 1') + '">' + food + '</svg>' : '';
        const deco = extra === 'herbs' ? [[20, 13], [27, 10], [36, 12], [44, 14], [31, 15]].map(p => '<path d="M' + p[0] + ' ' + p[1] + 'q2 -4 4 0q-2 3 -4 0z" fill="#2f7d32"/>').join('') : extra === 'leaf' ? '<path d="M48 40c0-7 6-10 10-10 0 6-3 10-10 10z" fill="#7cc35a"/>' : extra === 'gold' ? '<rect x="12" y="46" width="40" height="2" fill="#e9c46a"/>' : '';
        const stripe = shop ? '<circle cx="' + (kind === 'tray' ? 52 : 46) + '" cy="' + (kind === 'tray' ? 46 : 30) + '" r="2.2" fill="' + shop + '"/>' : '';
        let body = '';
        if (kind === 'tub') body = '<path d="M9 18h46l-5 38a5 5 0 0 1-5 4H19a5 5 0 0 1-5-4z" fill="url(#' + id + 'a)"/><ellipse cx="32" cy="18" rx="23" ry="5" fill="url(#' + id + 'b)"/><ellipse cx="32" cy="17.5" rx="20" ry="3.6" fill="#eef1f4"/>' + deco +
            '<rect x="14" y="27" width="36" height="20" rx="4" fill="' + lab + '"/>' + pic(32, 33, 9) + txt(42, 6, dark, 32);
        else if (kind === 'carton') body = '<path d="M16 16l6-10h20l6 10z" fill="' + dark + '"/><rect x="16" y="16" width="32" height="44" rx="2" fill="url(#' + id + 'a)"/><rect x="38" y="4" width="5" height="7" rx="1" fill="#fff"/>' +
            '<rect x="19" y="24" width="26" height="24" rx="3" fill="' + lab + '"/>' + pic(32, 33, 13) + txt(44, 5.4, dark) + deco;
        else if (kind === 'tray') body = '<path d="M4 30h56l-5 24H9z" fill="#1d1d1f"/><rect x="8" y="22" width="48" height="16" rx="8" fill="' + (/salmon|fish/.test(k) ? '#f28a5c' : /chicken|turkey/.test(k) ? '#f2c9a6' : k === 'pork' ? '#f0a3a8' : '#c9404c') + '"/>' +
            (food ? pic(22, 30, 18) + pic(42, 30, 18) : '') + '<path d="M6 24h52" stroke="#fff" stroke-width="1.6" opacity=".55"/><rect x="14" y="40" width="36" height="12" rx="3" fill="' + lab + '"/><rect x="14" y="40" width="5" height="12" fill="' + base + '"/>' + txt(45.5, 5, dark, 32);
        else if (kind === 'bag') body = '<path d="M14 8h36l2 6-3 44a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4L12 14z" fill="url(#' + id + 'a)"/><path d="M14 8h36v4H14z" fill="' + dark + '"/><path d="M15 12h34" stroke="#fff" stroke-dasharray="2 2" opacity=".5"/>' +
            '<ellipse cx="32" cy="40" rx="14" ry="12" fill="' + lab + '" opacity=".95"/>' + pic(32, 40, 18) + txt(22, 6.4, '#fff') + deco;
        else if (kind === 'bottle') body = '<rect x="27" y="3" width="10" height="7" rx="2" fill="' + dark + '"/><path d="M27 10h10v7c6 4 9 8 9 14v24a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V31c0-6 3-10 9-14z" fill="' + (k === 'water' ? '#9fd3f5' : k === 'oil' ? '#c9b23a' : base) + '" opacity=".95"/>' +
            '<rect x="20" y="31" width="24" height="17" rx="2" fill="' + lab + '"/>' + pic(32, 37, 9) + txt(45, 4.6, dark) + '<path d="M22 20c-2 6-2 26 0 32" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>';
        else if (kind === 'can') body = '<ellipse cx="32" cy="54" rx="19" ry="5" fill="#77777e"/><rect x="13" y="16" width="38" height="38" fill="url(#' + id + 'b)"/><rect x="13" y="22" width="38" height="26" fill="url(#' + id + 'a)"/>' + pic(32, 31, 13) + txt(42, 5, '#fff') + '<ellipse cx="32" cy="16" rx="19" ry="5" fill="#d7d7dc" stroke="#9a9aa1"/>';
        else if (kind === 'jar') body = '<rect x="16" y="8" width="32" height="8" rx="2" fill="' + dark + '"/><rect x="13" y="16" width="38" height="42" rx="8" fill="' + (k === 'honey' ? '#e6a320' : '#6d7f2c') + '" opacity=".9"/><rect x="16" y="28" width="32" height="18" rx="3" fill="' + lab + '"/>' + pic(32, 33, 8) + txt(42, 5, dark, 28);
        else if (kind === 'eggbox') body = '<path d="M4 30h56v18a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#c9b08a"/>' + [12, 24, 36, 48].map(x => '<ellipse cx="' + (x + 2) + '" cy="27" rx="6" ry="8" fill="' + (/bunt|color|colour/i.test(name) ? ['#e6b48a', '#f3e2c8', '#d9a36b', '#fff4e0'][x / 12 - 1] : '#f3e2c8') + '"/>').join('') +
            '<rect x="10" y="38" width="44" height="12" rx="3" fill="' + lab + '"/>' + txt(43.5, 5, dark);
        else if (kind === 'block') body = '<path d="M8 26l16-10 32 8-16 11z" fill="' + (k === 'butter' ? '#ffe08a' : k === 'tofu' ? '#fffaf0' : '#f7c948') + '"/><path d="M8 26l32 9v22L8 48z" fill="url(#' + id + 'a)"/><path d="M40 35l16-11v22L40 57z" fill="' + dark + '"/>' +
            '<g transform="translate(-6 4) skewY(16)"><rect x="16" y="26" width="26" height="12" rx="2" fill="' + lab + '"/>' + '<text x="29" y="33.5" font-size="4.6" font-weight="900" fill="' + dark + '" text-anchor="middle" font-family="system-ui">' + esc(l1) + '</text></g>';
        else if (kind === 'bar') body = '<rect x="6" y="18" width="52" height="28" rx="3" fill="url(#' + id + 'a)" transform="rotate(-12 32 32)"/><g transform="rotate(-12 32 32)"><rect x="14" y="24" width="36" height="16" rx="2" fill="' + lab + '"/>' + txt(31, 5.2, dark).replace(/y="31"/, 'y="31"') + '</g>';
        else if (kind === 'loaf') body = '<path d="M6 40c0-14 12-22 26-22s26 8 26 22v10a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#c98a45"/><path d="M14 28l6 8M26 24l5 9M38 24l4 9M50 28l-3 8" stroke="#8a5420" stroke-width="2.5" stroke-linecap="round"/><rect x="14" y="42" width="36" height="9" rx="3" fill="' + lab + '"/>' + txt(48.5, 4.6, dark);
        else if (kind === 'box') body = '<path d="M12 16l20-6 20 6v40l-20 6-20-6z" fill="url(#' + id + 'a)"/><path d="M32 22v40l20-6V16z" fill="' + dark + '" opacity=".5"/><rect x="15" y="26" width="16" height="22" rx="2" fill="' + lab + '"/>' + pic(23, 33, 11) + '<text x="23" y="45" font-size="3.6" font-weight="900" fill="' + dark + '" text-anchor="middle" font-family="system-ui">' + esc(l1) + '</text>';
        else if (kind === 'shaker') return ART.salt ? ART.salt() : '';
        else return '';
        /* flat like the Challenge pictures: no gradients */
        return '<svg class="kg-svg kg-pk" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">' + (body + stripe).replace(new RegExp('url\\(#' + id + 'a\\)', 'g'), base).replace(new RegExp('url\\(#' + id + 'b\\)', 'g'), '#e8e2d4') + '</svg>';
    }
    /* the picture of one thing in the kitchen: its own product drawing, else the food (tinted to its variety) */
    function art(it) {
        const k = it && it.k, nm = it && (it.pname || it.name);
        if (nm && (PACK[k] || !k)) { const p = pack(it); if (p) return p; }
        if (k === 'pepper' && nm) { const c = /\brot|red|rojo/i.test(nm) ? '#e5533d' : /gelb|yellow|amarill/i.test(nm) ? '#ffc533' : /orange|naranja/i.test(nm) ? '#f2924a' : ''; if (c) return FLAT.pepper().replace('fill="#6cc070"', 'fill="' + c + '"'); }
        if (k && FLAT[k]) { const tn = nm && TINT.find(x => x[0].test(nm)); return tn ? '<span class="kg-em" style="display:block;filter:' + tn[1] + '">' + FLAT[k]() + '</span>' : FLAT[k](); }
        if (k && ART[k]) return ART[k]();
        if (k && CAT[k]) { const tn = nm && TINT.find(x => x[0].test(nm)); return '<span class="kg-em"' + (tn ? ' style="filter:' + tn[1] + '"' : '') + '>' + CAT[k].e + '</span>'; }
        return ART.pack(String(nameOf(it) || '?').replace(/^[^A-Za-zÄÖÜäöüß]+/, '').charAt(0).toUpperCase());
    }
    /* a shop photo that falls back to the smaller photo, then to our drawing, never a broken picture */
    function photo2(src, it, cls) {
        if (!src) return '<span class="kg-pce' + (cls ? ' ' + cls : '') + '">' + art(it) + '</span>';
        const fb = esc(String(src).replace(/\.400\.jpg$/, '.200.jpg'));
        return '<img alt="" loading="lazy" class="' + (cls || '') + '" src="' + esc(src) + '" data-fb="' + fb + '" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb=\'\'}else{this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'kg-pce\',innerHTML:this.nextElementSibling&&this.nextElementSibling.classList.contains(\'kg-alt\')?this.nextElementSibling.innerHTML:\'\'}))}"><template class="kg-alt">' + art(it) + '</template>';
    }

    /* ---------- sounds (29 Nov 2026, Emmanuel: "why are there no sound effects? There should be sound effects in this whole game") ----------
       Made in the browser (Web Audio, no files): a soft pop when you pick food up, a thunk on the shelf, a metal clank in the bin, a knife
       on the board, an egg crack, a pour, a real sizzle that gets louder with the heat, the air fryer's fan and its ding, the oven's hum, a
       whoosh when you toss, a till when you buy, a chime for the stars. They follow the app's own sound switch and volume (LowiSFX,
       Settings > Sounds) and never stop music that is already playing (ambient audio session). */
    const SFX = (() => {
        let ac = null, master = null, noiseBuf = null, loop = null;
        const on = () => { try { if (W.LowiSFX && W.LowiSFX.on) return W.LowiSFX.on() && W.LowiSFX.vol() > 0; const j = JSON.parse(localStorage.getItem('lowi_sfx') || 'null'); return !j || j.on !== false; } catch (e) { return true; } };
        const vol = () => { try { return W.LowiSFX && W.LowiSFX.vol ? W.LowiSFX.vol() : 0.7; } catch (e) { return 0.7; } };
        function ctx() {
            if (!on()) return null;
            try {
                if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { } const AC = W.AudioContext || W.webkitAudioContext; if (!AC) return null; ac = new AC(); master = ac.createGain(); master.connect(ac.destination); }
                if (ac.state === 'suspended' && ac.resume) ac.resume().catch(() => { });
                master.gain.value = 0.9 * vol(); return ac;
            } catch (e) { return null; }
        }
        function noise() { if (noiseBuf) return noiseBuf; const n = ac.sampleRate * 1.5, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf = b); }
        function tone(f, t0, dur, type, g, f2) { const o = ac.createOscillator(), e = ac.createGain(), t = ac.currentTime + (t0 || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g || .2, t + .008); e.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(e); e.connect(master); o.start(t); o.stop(t + dur + .05); }
        function burst(t0, dur, freq, q, g, type) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(), t = ac.currentTime + (t0 || 0); s.buffer = noise(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1; e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g || .3, t + .005); e.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(e); e.connect(master); s.start(t, Math.random()); s.stop(t + dur + .05); }
        const KIT = {
            pop() { tone(520, 0, .09, 'sine', .18, 900); },
            put() { tone(160, 0, .14, 'sine', .3, 90); burst(0, .05, 1800, 2, .08); },
            glass() { tone(1900, 0, .25, 'sine', .06); tone(2600, .02, .2, 'sine', .04); },
            bin() { burst(0, .18, 2400, 6, .25); tone(310, 0, .3, 'triangle', .12, 180); tone(740, .02, .22, 'square', .03, 500); },
            chop() { burst(0, .06, 3200, 1.5, .35); tone(140, .01, .08, 'sine', .35, 70); },
            slash() { burst(0, .16, 5000, .7, .18, 'highpass'); },
            crack() { burst(0, .03, 2500, 4, .4); burst(.04, .05, 1600, 3, .3); tone(90, .02, .06, 'sine', .2); },
            pour() { for (let i = 0; i < 6; i++) tone(300 + Math.random() * 200, i * .07, .09, 'sine', .07, 600 + Math.random() * 300); burst(0, .5, 900, .8, .05, 'lowpass'); },
            sprinkle() { for (let i = 0; i < 9; i++) burst(i * .03, .02, 6000 + Math.random() * 3000, 8, .08); },
            whoosh() { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(), t = ac.currentTime; s.buffer = noise(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + .25); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.25, t + .08); e.gain.exponentialRampToValueAtTime(.0001, t + .32); s.connect(f); f.connect(e); e.connect(master); s.start(t); s.stop(t + .4); },
            click() { tone(1200, 0, .03, 'square', .05); tone(600, .03, .03, 'square', .04); },
            ding() { tone(1568, 0, 1.1, 'sine', .22); tone(2349, 0, .8, 'sine', .08); },
            golden() { tone(1047, 0, .25, 'sine', .15); tone(1319, .09, .3, 'sine', .15); },
            till() { tone(2093, 0, .12, 'square', .05); tone(2637, .08, .35, 'sine', .12); burst(.02, .06, 4000, 3, .08); },
            stars(n) { [1047, 1319, 1568, 2093].slice(0, (n || 3) + 1).forEach((f, i) => tone(f, i * .14, .5, 'sine', .14)); },
            raw() { tone(330, 0, .18, 'triangle', .08, 300); },
            fridge() { tone(70, 0, .35, 'sine', .14); burst(0, .3, 400, .7, .05, 'lowpass'); }
        };
        function play(n, a) { if (!ctx()) return; try { KIT[n] && KIT[n](a); } catch (e) { } }
        /* a sound that lasts while something cooks: sizzle (pan), fan (air fryer), hum (oven), bubbles (pot) */
        function start(kind) {
            stop(); if (!ctx()) return;
            try {
                const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noise(); s.loop = true;
                f.type = kind === 'sizzle' ? 'highpass' : 'lowpass'; f.frequency.value = kind === 'sizzle' ? 3500 : kind === 'fan' ? 900 : 300; e.gain.value = .0001; s.connect(f); f.connect(e); e.connect(master); s.start();
                const extra = []; if (kind === 'hum' || kind === 'fan') { const o = ac.createOscillator(), g2 = ac.createGain(); o.frequency.value = kind === 'fan' ? 180 : 100; g2.gain.value = .02; o.connect(g2); g2.connect(master); o.start(); extra.push(o); }
                e.gain.exponentialRampToValueAtTime(kind === 'sizzle' ? .07 : .05, ac.currentTime + .4);
                loop = { s, e, f, extra, kind, pops: kind === 'sizzle' || kind === 'bubble' ? setInterval(() => { if (Math.random() < .6) kind === 'bubble' ? tone(200 + Math.random() * 200, 0, .08, 'sine', .05, 500) : burst(0, .02, 5000 + Math.random() * 3000, 6, .12); }, 140) : 0 };
            } catch (e) { loop = null; }
        }
        function level(x) { if (loop && ac) try { loop.e.gain.setTargetAtTime(Math.max(.0001, (loop.kind === 'sizzle' ? .04 : .03) + x * .08), ac.currentTime, .2); } catch (e) { } }
        function stop() { if (!loop) return; const L = loop; loop = null; clearInterval(L.pops); try { L.e.gain.setTargetAtTime(.0001, ac.currentTime, .08); setTimeout(() => { try { L.s.stop(); L.extra.forEach(o => o.stop()); } catch (e) { } }, 300); } catch (e) { } }
        return { play, start, stop, level };
    })();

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
        pantry: ['Cupboard', 'Schrank', 'Armario'],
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
        addBuy: ['Add a purchase', 'Einkauf hinzufügen', 'Añadir una compra'], whatBought: ['What did you buy?', 'Was hast du gekauft?', '¿Qué compraste?'], whatPh: ['e.g. Putenhackfleisch', 'z. B. Putenhackfleisch', 'p. ej. carne picada de pavo'],
        selectS: ['Select', 'Auswählen', 'Seleccionar'], selAll: ['Select all', 'Alle auswählen', 'Seleccionar todo'], selNone: ['Select none', 'Keine auswählen', 'Ninguno'], delSel: ['Delete ({n})', 'Löschen ({n})', 'Borrar ({n})'], cancelS: ['Cancel', 'Abbrechen', 'Cancelar'],
        noRec: ['No recipe found.', 'Kein Rezept gefunden.', 'No se encontró receta.'], stepOf: ['Step {a} of {b}', 'Schritt {a} von {b}', 'Paso {a} de {b}']
    });
    /* 24 Dec 2026, the rooms redesign: the words of the new front page and its pages (every control says what it does) */
    Object.assign(S, {
        addFoodB: ['Add food', 'Essen hinzufügen', 'Añadir comida'], listB: ['Shopping list', 'Einkaufsliste', 'Lista de la compra'], cookB: ['Cook', 'Kochen', 'Cocinar'],
        listN: ['Shopping list, {n} to buy', 'Einkaufsliste, {n} zu kaufen', 'Lista de la compra, {n} por comprar'],
        inFridge: ['In my fridge', 'In meinem Kühlschrank', 'En mi nevera'], inCab: ['In my cupboard', 'In meinem Schrank', 'En mi armario'],
        nFoods: ['{n} foods', '{n} Sachen', '{n} alimentos'], nFood1: ['1 food', '1 Sache', '1 alimento'],
        fridgeEmpty: ['Your fridge is empty. Tap “Add food” and put in what you have.', 'Dein Kühlschrank ist leer. Tipp auf „Essen hinzufügen“ und leg rein, was du hast.', 'Tu nevera está vacía. Toca «Añadir comida» y mete lo que tienes.'],
        cabEmpty: ['Nothing in the cupboard yet. Rice, nuts and tins live here.', 'Noch nichts im Schrank. Hier wohnen Reis, Nüsse und Dosen.', 'Aún no hay nada en el armario. Aquí viven el arroz, los frutos secos y las latas.'],
        legOk: ['insulin-friendly', 'insulinfreundlich', 'apto para la insulina'], legMid: ['in a small portion', 'in kleiner Portion', 'en porción pequeña'], legHigh: ['not insulin-friendly', 'nicht insulinfreundlich', 'no apto para la insulina'],
        spentFood: ['Spent on food', 'Ausgaben für Essen', 'Gasto en comida'], spendNone: ['Add prices to see it', 'Mit Preisen siehst du es', 'Añade precios para verlo'],
        spP: ['What your food costs you, worked out from the prices you added.', 'Was dich dein Essen kostet, berechnet aus den Preisen, die du eingetragen hast.', 'Lo que te cuesta tu comida, calculado con los precios que añadiste.'],
        newT: ['Just bought', 'Gerade gekauft', 'Recién comprado'], newP: ['Tap a food to put it away, or put everything away at once.', 'Tipp auf ein Essen, um es einzuräumen, oder räum alles auf einmal ein.', 'Toca un alimento para guardarlo, o guárdalo todo de una vez.'],
        allAwayDone: ['Everything is put away', 'Alles ist eingeräumt', 'Todo está guardado'],
        usedHint: ['Used something up? Tap the food and choose “Used up”.', 'Etwas aufgebraucht? Tipp auf das Essen und wähl „Aufgebraucht“.', '¿Se acabó algo? Toca el alimento y elige «Se acabó».'],
        binDrop: ['Used up: drop it here', 'Aufgebraucht: hier ablegen', 'Se acabó: suéltalo aquí'],
        addT: ['Add food', 'Essen hinzufügen', 'Añadir comida'], addPick: ['Tap what you have at home', 'Tipp an, was du zu Hause hast', 'Toca lo que tienes en casa'],
        addFind: ['Type a food…', 'Essen eintippen…', 'Escribe un alimento…'], addOwn: ['Add “{f}”', '„{f}“ hinzufügen', 'Añadir «{f}»'],
        rcOpt: ['Add food from a receipt photo', 'Essen vom Kassenbon-Foto hinzufügen', 'Añadir comida con una foto del ticket'], rcOptS: ['I read the receipt and put the food in your kitchen', 'Ich lese den Kassenbon und räume das Essen in deine Küche', 'Leo el ticket y guardo la comida en tu cocina'],
        nowFridge: ['{f} is in your fridge', '{f} ist in deinem Kühlschrank', '{f} está en tu nevera'], nowCab: ['{f} is in your cupboard', '{f} ist in deinem Schrank', '{f} está en tu armario'],
        addDone: ['Done', 'Fertig', 'Listo'], rcShort: ['Receipt photo', 'Kassenbon-Foto', 'Foto del tique'], addedN: ['{n} at home', '{n} zu Hause', '{n} en casa'], savedT: ['{f} is saved', '{f} ist gespeichert', '{f} se guardó'], noFood: ['No food with that name. Tap the button to add it as you typed it.', 'Kein Essen mit diesem Namen. Tipp auf den Knopf, um es so hinzuzufügen.', 'No hay ningún alimento con ese nombre. Toca el botón para añadirlo tal cual.'],
        leftFridge: ['{n} in your fridge', '{n} in deinem Kühlschrank', '{n} en tu nevera'], leftCab: ['{n} in your cupboard', '{n} in deinem Schrank', '{n} en tu armario'],
        howLeft: ['How many are left', 'Wie viele noch da sind', 'Cuántos quedan'], less: ['One less', 'Eins weniger', 'Uno menos'], more: ['One more', 'Eins mehr', 'Uno más'],
        usedOne: ['Used up: put it on my shopping list', 'Aufgebraucht: auf meine Einkaufsliste', 'Se acabó: a mi lista de la compra'],
        toCabB: ['Move to the cupboard', 'In den Schrank legen', 'Pasar al armario'], toFridgeB: ['Move to the fridge', 'In den Kühlschrank legen', 'Pasar a la nevera'],
        removeK: ['Remove from my kitchen', 'Aus meiner Küche entfernen', 'Quitar de mi cocina'], removed: ['{f} is removed', '{f} ist entfernt', '{f} se ha quitado'],
        listPh: ['What do you need?', 'Was fehlt?', '¿Qué necesitas?'], listAddB: ['Add', 'Hinzufügen', 'Añadir'], listAdded: ['{f} is on your shopping list', '{f} steht auf deiner Einkaufsliste', '{f} está en tu lista de la compra'],
        listEmpty2: ['Nothing to buy yet. Type what you need above. Food you mark as used up lands here too.', 'Noch nichts zu kaufen. Schreib oben, was du brauchst. Aufgebrauchtes landet auch hier.', 'Nada que comprar todavía. Escribe arriba lo que necesitas. Lo que se acaba también aparece aquí.'],
        /* 29 Dec 2026: Shop left the Today page ("the ones that's now and then, they should basically go somewhere else"); what it pays stands here */
        scanB: ['Scan in the shop', 'Im Laden scannen', 'Escanear en la tienda'], scanX: ['+{a} to {b} XP', '+{a} bis {b} XP', '+{a} a {b} XP'],
        boughtB: ['Bought', 'Gekauft', 'Comprado'], removeF: ['Remove {f}', '{f} entfernen', 'Quitar {f}'],
        nOnList: ['{n} on your shopping list', '{n} auf deiner Einkaufsliste', '{n} en tu lista de la compra'], nInKitchen: ['{n} put in your kitchen', '{n} in deine Küche geräumt', '{n} guardados en tu cocina'],
        nDeleted: ['{n} deleted', '{n} gelöscht', '{n} borrados'], inBasketT: ['{f} is in your basket', '{f} ist in deinem Korb', '{f} está en tu cesta'], copied: ['Copied', 'Kopiert', 'Copiado'],
        rcOff: ['I could not read the photo right now. Check your internet, paste the receipt text below, or add the food by hand.', 'Ich konnte das Foto gerade nicht lesen. Prüf dein Internet, füg unten den Text ein oder trag das Essen von Hand ein.', 'Ahora no pude leer la foto. Revisa tu internet, pega abajo el texto del ticket o añade la comida a mano.'],
        notFoodP: ['Not food', 'Kein Essen', 'No es comida'], shopping: ['Shopping', 'Einkauf', 'Compra'], rcWord: ['Receipt', 'Kassenbon', 'Ticket'],
        cookP: ['Pick a dish. I show what you already have for it.', 'Such dir ein Gericht aus. Ich zeige, was du dafür schon hast.', 'Elige un plato. Te enseño lo que ya tienes para hacerlo.']
    });
    const AISLES = [
        ['aProduce', ['broccoli', 'cauliflower', 'spinach', 'lettuce', 'cucumber', 'tomato', 'pepper', 'zucchini', 'mushroom', 'carrot', 'onion', 'garlic', 'avocado', 'olives', 'lemon']],
        ['aProtein', ['eggs', 'turkey', 'chicken', 'beef', 'mince', 'fish', 'salmon', 'shrimp', 'tuna', 'sardines', 'mackerel', 'tofu', 'beans', 'lentils']],
        ['aDairy', ['quark', 'cottage', 'yogurt', 'creamcheese', 'cheese', 'butter', 'cream', 'milk']],
        ['aFruit', ['berries', 'strawberry', 'apple', 'banana']],
        ['aPantry', ['almonds', 'nuts', 'seeds', 'oil', 'salt', 'pickles', 'oats', 'sweetpotato', 'potato', 'rice', 'pasta', 'bread', 'coffee', 'tea']],
        ['aDrinks', ['water', 'juice', 'cola']],
        ['aTreats', ['chocolate', 'cookies', 'cake', 'chips', 'popcorn', 'cereal', 'honey', 'sausage', 'bacon', 'pork']]
    ];
    /* 24 Dec 2026: four across in both, and only as many shelves as there is food (plus room for one more): the names fit under the pictures */
    const GRID = { fridge: [4, 1], cab: [4, 1] };
    const big = src => String(src || '').replace(/\.200\.jpg$/, '.400.jpg');
    const shopId = name => { const n = String(name || '').toLowerCase(); const s = SHOPS.find(x => n.indexOf(x[0]) >= 0); return s ? s[0] : ''; };
    const shopName = id => (SHOPS.find(s => s[0] === id) || [])[1] || '';

    let ov = null, sheet = '', drag = null, flow = null, scene = 'kitchen', ck = null, fresh = [], dirty = false, rcFrom = '';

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
        return '<button type="button" class="kg-f' + (opt.cls ? ' ' + opt.cls : '') + '" data-kg-it="' + esc(it.id || it.k) + '" data-zone="' + zone + '" aria-label="' + esc(nameOf(it) + (it.n > 1 ? ', ' + it.n : '') + (it.price ? ', ' + eur(it.price) : '') + (r && opt.dot !== false ? ', ' + t(r) : '')) + '">' +
            (it.n > 1 && opt.stack !== false ? '<span class="kg-fe kg-bk" aria-hidden="true">' + a + '</span>' : '') + '<span class="kg-fe">' + a + '</span>' +
            (it.n > 1 ? '<b class="kg-n">' + it.n + '</b>' : '') + (r && opt.dot !== false ? '<i class="kg-dot kg-' + r + '" aria-hidden="true"></i>' : '') + (opt.label ? '<span class="kg-fl">' + esc(opt.label) + '</span>' : '') + '</button>';
    }
    const worthOf = z => st[z].reduce((a, i) => a + (+i.price || 0) * i.n, 0);
    function rowsOf(z) { const [cols, min] = GRID[z], max = st[z].reduce((m, x) => Math.max(m, x.pos), -1); return Math.max(min, Math.ceil((max + 2) / cols)); }
    function spots(z) {
        const [cols, min] = GRID[z], max = st[z].reduce((m, x) => Math.max(m, x.pos), -1);
        const rows = Math.max(min, Math.ceil((max + 2) / cols)); let h = '';
        for (let r = 0; r < rows; r++) {
            h += '<div class="kg-sh">';
            for (let c = 0; c < cols; c++) { const p = r * cols + c, it = at(z, p); h += '<div class="kg-spot" data-drop="' + z + '" data-slot="' + p + '">' + (it ? food(it, z, { label: nameOf(it) }) : '') + '</div>'; }
            h += '<i class="kg-glass" aria-hidden="true"></i></div>';
        }
        return h;
    }
    /* 24 Dec 2026, the rooms redesign. The front page says in words what it is and what each tap does: Add food (the one main action),
       Shopping list, Cook; what was just bought waits in one tray with "Put all away"; then the fridge and the cupboard as glass
       shelves with every food's picture AND its name; then three rows in words: what the food costs, the foods to keep at home, the
       weekly shopping photo (kitchen-proof.js). The steel fridge, the walnut pantry, the wire baskets, the € pill "/mo", the notepad
       emoji, the bare green dots and the round emoji buttons are gone. */
    function zoneHTML(z) {
        const fr = z === 'fridge', n = st[z].reduce((a, x) => a + x.n, 0), tt = t(fr ? 'inFridge' : 'inCab');
        const shelves = '<div class="' + (fr ? 'kg-fin' : 'kg-pin') + '" style="--rows:' + rowsOf(z) + '">' + spots(z) + '</div>';
        return '<section class="kg-zone ' + (fr ? 'kg-fridge' : 'kg-pantry') + '" aria-label="' + esc(tt) + '"><h3 class="kg-zh">' + (fr ? IC.fridge : IC.shelf) + '<span>' + esc(tt) + '</span>' + (n ? '<small>' + esc(n === 1 ? t('nFood1') : t('nFoods', { n })) + '</small>' : '') + '</h3>' +
            (st[z].length ? '' : '<p class="kg-zempty">' + esc(t(fr ? 'fridgeEmpty' : 'cabEmpty')) + '</p>') + (fr ? '<div class="kg-fbody">' + shelves + '</div>' : shelves) + '</section>';
    }
    function legendHTML() {
        const seen = {}; for (const z of ['fridge', 'cab']) for (const it of st[z]) { const r = rateOf(it); if (r) seen[r] = 1; }
        const ks = ['ok', 'mid', 'high'].filter(k => seen[k]); if (!ks.length) return '';
        return '<p class="kg-legend">' + ks.map(k => '<span><i class="kg-dot kg-' + k + '" aria-hidden="true"></i>' + esc(t(k === 'ok' ? 'legOk' : k === 'mid' ? 'legMid' : 'legHigh')) + '</span>').join('') + '</p>';
    }
    function kitchenHTML() {
        placeAll();
        const sp = spending(), nl = st.list.length, has = sp.tot[perPick()] > 0;
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="close" aria-label="' + esc(t('back')) + '">' + IC.back + '</button><b class="kg-title">' + esc(t('title')) + '</b></div>' +
            '<div class="kg-page"><div class="kg-side kg-side1"><div class="kg-acts">' +
            '<button type="button" class="kg-act kg-act-pri" data-kg="add">' + IC.plus + '<span>' + esc(t('addFoodB')) + '</span></button>' +
            '<button type="button" class="kg-act" data-kg="list" aria-label="' + esc(nl ? t('listN', { n: nl }) : t('listB')) + '">' + IC.list + '<span>' + esc(t('listB')) + '</span>' + (nl ? '<i aria-hidden="true">' + nl + '</i>' : '') + '</button>' +
            '<button type="button" class="kg-act" data-kg="cook">' + IC.pan + '<span>' + esc(t('cookB')) + '</span></button></div>' +
            (st.bag.length ? '<section class="kg-new" aria-label="' + esc(t('newT')) + '"><h3 class="kg-zh">' + IC.basket + '<span>' + esc(t('newT')) + '</span><small>' + esc(st.bag.length === 1 ? t('nFood1') : t('nFoods', { n: st.bag.reduce((a, x) => a + x.n, 0) })) + '</small></h3><p class="kg-newp">' + esc(t('newP')) + '</p>' +
                '<div class="kg-newrow">' + st.bag.map(x => food(x, 'bag', { dot: false, stack: false, label: nameOf(x) })).join('') + '</div><button type="button" class="kg-btn kg-wide" data-kg="allaway">' + IC.check + esc(t('allAway')) + '</button></section>' : '') +
            /* 19 Dec 2026: the weekly kitchen check (kitchen-proof.js), first, before the fridge */
            proofCall('cardHTML', '') + '</div>' + '<div class="kg-stage">' + zoneHTML('fridge') + zoneHTML('cab') + legendHTML() + '</div>' +
            '<div class="kg-side kg-side2">' +
            '<button type="button" class="kg-pill" data-kg="spend" aria-label="' + esc(t('spentFood')) + '">' + IC.coin + '<span class="kg-pt">' + esc(t('spentFood')) + '</span><b' + (has ? '' : ' hidden') + '>' + esc(eur(sp.tot[perPick()])) + '</b><small class="kg-pu">' + esc(has ? t(PERU[perPick()]) : t('spendNone')) + '</small>' + IC.go + '</button>' +
            proofCall('rowsHTML', '') +
            (st.fridge.length || st.cab.length ? '<div class="kg-trash" data-drop="bin" aria-label="' + esc(t('bin')) + '">' + IC.bin + '<span class="kg-usedh">' + esc(t('usedHint')) + '</span><span class="kg-binh">' + esc(t('binDrop')) + '</span></div>' : '') +
            '</div></div>';
    }
    function marketHTML() {
        const n = st.bag.reduce((a, x) => a + x.n, 0), shop = st.shop;
        const words = k => esc([].concat(CAT[k].n, CAT[k].w.split('|')).join(' ').toLowerCase());
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="home" aria-label="' + esc(t('back')) + '">' + IC.back + '</button><b class="kg-title">' + esc(t('market')) + (shop ? ' · ' + esc(shopName(shop)) : '') + '</b></div>' +
            '<div class="kg-shops kg-mshops" role="radiogroup" aria-label="' + esc(t('which')) + '">' + SHOPS.map(s => '<button type="button" role="radio" aria-checked="' + (shop === s[0]) + '" class="kg-chip' + (shop === s[0] ? ' on' : '') + '" data-kg="mshop" data-s="' + s[0] + '">' + esc(s[1]) + '</button>').join('') +
            '<button type="button" role="radio" aria-checked="' + (!shop) + '" class="kg-chip' + (!shop ? ' on' : '') + '" data-kg="mshop" data-s="">' + esc(t('anyShop')) + '</button></div>' +
            '<div class="kg-mk"><input class="kg-find" type="search" data-mic placeholder="' + esc(t('find')) + '" aria-label="' + esc(t('find')) + '"><p class="kg-mkh">' + esc(t(shop ? 'tapShop' : 'tapAny')) + '</p>' +
            AISLES.map(([a, ks]) => { const list = ks.filter(k => CAT[k]).map((k, i) => [k, RORDER[rate(k)] || 0, i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(x => x[0]); if (!list.length) return '';
                return '<section class="kg-aisle' + (a === 'aTreats' ? ' kg-treat' : '') + '"><h3>' + esc(t(a)) + '</h3><div class="kg-plank">' + list.map(k => '<div class="kg-slot" data-q="' + words(k) + '">' + food({ id: k, k, name: '', n: 1 }, 'market', { label: catName(k) }) + '</div>').join('') + '</div></section>'; }).join('') +
            '</div><div class="kg-cart"><span class="kg-cartb" data-cart>' + IC.basket + '<b' + (n ? '' : ' hidden') + '>' + n + '</b></span><span class="kg-carts">' + esc(n + ' ' + t('inBasket')) + '</span><button type="button" class="kg-go" data-kg="takehome"' + (n ? '' : ' disabled') + '>' + esc(t('takeHome')) + '</button></div>';
    }
    /* 19 Dec 2026: the weekly check lives in kitchen-proof.js; the kitchen only gives it room (a card, its sheets, the reading path) */
    function proofCall(fn, dflt) { try { const P = W.LowiKitchenProof; if (P && typeof P[fn] === 'function') { const r = P[fn].apply(P, [].slice.call(arguments, 2)); return r == null ? dflt : r; } } catch (e) { } return dflt; }
    function paint() {
        if (!ov) return;
        const keep = sheet, mk = ov.querySelector('.kg-mk'), mkTop = mk ? mk.scrollTop : 0, sh0 = ov.querySelector('.kg-sheet'), shTop = sh0 ? sh0.scrollTop : 0;
        ov.className = 'kg kg-' + scene; ov.setAttribute('data-emoji', '');
        ov.innerHTML = (scene === 'market' ? marketHTML() : scene === 'cook' ? cookHTML() : scene === 'challenge' ? challengeHTML() : kitchenHTML()) + '<div class="kg-sheet" hidden></div>';
        proofCall('painted', null, ov, scene);
        sheet = ''; if (keep) { ov.__re = 1; openSheet(keep); ov.__re = 0; const s = ov.querySelector('.kg-sheet'); if (s) s.scrollTop = shTop; }
        if (scene === 'cook' && ck && ck.stage === 'game') mountGame();
        if (scene === 'challenge') { const host = ov.querySelector('.kg-chal'); try { if (host && W.LowiChallenge && W.LowiChallenge.mount) W.LowiChallenge.mount(host); } catch (e) { } }
        const f = ov.querySelector('.kg-mk .kg-find'); if (f) f.addEventListener('input', () => { const q = f.value.toLowerCase().trim(); ov.querySelectorAll('.kg-slot').forEach(s => { s.hidden = !!q && s.dataset.q.indexOf(q) < 0; }); ov.querySelectorAll('.kg-aisle').forEach(a => { a.hidden = !a.querySelector('.kg-slot:not([hidden])'); }); });
        const rf = ov.querySelector('.kg-rfind'); if (rf) rf.addEventListener('input', () => { const q = rf.value.toLowerCase().trim(); ov.querySelectorAll('.kg-rec').forEach(c => { c.hidden = !!q && c.dataset.q.indexOf(q) < 0; }); });
        if (scene === 'market' && mkTop) { const m = ov.querySelector('.kg-mk'); if (m) m.scrollTop = mkTop; }
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    /* the weekly challenge, inside the kitchen with the kitchen's own Back (29 Nov 2026: "when you listen to the voiceover, there's no back
       button. So you get stuck on the page ... remove it from there completely and put it into the supermarket") */
    function challengeHTML() {
        return '<div class="kg-hud"><button type="button" class="kg-x" data-kg="chalback" aria-label="' + esc(t('back')) + '">' + IC.back + '</button><b class="kg-title">' + esc(t('chalT')) + '</b></div><div class="kg-chal"></div>';
    }
    function chalOff() { try { if (W.LowiChallenge && W.LowiChallenge.unmount && D.getElementById('cwkPane')) W.LowiChallenge.unmount(); } catch (e) { } }
    function go(sc) { if (scene === 'challenge' && sc !== 'challenge') chalOff(); scene = sc; stopHeat(); if (sc === 'cook') ck = ck && ck.stage !== 'pick' ? ck : { stage: 'pick' }; flow = null; shut(); paint(); }
    /* on a page of foods the note stands at the top beside Back: never on the food you tap next */
    function toast(m) { if (ov && W.LowiNotice) W.LowiNotice.show(m, { cls: ov.querySelector('.kg-sheet:not([hidden])') ? 'is-top' : '' }); }
    /* every sheet has its own Back (29 Nov 2026: "when I click on a product, there's no back button for me to get back on that page where
       the list is. It takes me back to the fridge"): the app's corner button presses the Back of the layer on top, which is this one */
    const head = (title, act) => '<div class="kg-sh-h"><button type="button" class="kg-close kg-bk2" data-kg="' + (act || 'shut') + '" aria-label="' + esc(t('back')) + '">' + IC.back + '</button>' + '<b>' + esc(title) + '</b></div>';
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
        try { navigator.clipboard.writeText(txt + (img ? '\n' + big(img) : '')); toast(t('copied')); } catch (e) { }
    }
    const nut = (v, u) => v == null || v === '' ? '–' : (Math.round(+v * 10) / 10).toString().replace('.', li() ? ',' : '.') + ' ' + (u || 'g');

    /* ---------- sheets ---------- */
    /* 25 Dec 2026 (tester: "a typed food is lost"): what is typed in the Add food field goes onto its shelf as written. One function for the
       "+ Add" button, the Enter key and Done with text still in the field. Text that was only used to find a food that was then tapped
       (data-used) is a search, not a food. */
    function addLabel(k, n) { const r = rate(k); return catName(k) + (r ? ', ' + t(r) : '') + (n ? ', ' + t('addedN', { n }) : ''); }
    function addTyped(sh, onlyNew) {
        const i = sh && sh.querySelector('.kg-addq'), v = String(i ? i.value : '').trim().slice(0, 70); if (!v || (onlyNew && i.dataset.used)) return null;
        const k = keyOf(v), to = (CAT[k] && CAT[k].at) === 'c' ? 'cab' : 'fridge'; addTo(to, { k, name: v, n: 1 }); shopped(); placeAll(); save(); dirty = true; buzz(8); SFX.play('put');
        i.value = ''; i.dispatchEvent(new Event('input'));
        if (k && CAT[k]) { const el = sh.querySelector('.kg-addf[data-kg-it="' + k + '"]'); if (el) markAdded(el, k); }
        return { to, name: v };
    }
    function markAdded(el, k) { const n = haveN(k), bn = el.querySelector('.kg-n'); if (bn) { const sp = bn.querySelector('span'); if (sp) sp.textContent = n; else bn.textContent = n; bn.hidden = !n; } el.classList.toggle('kg-has', !!n); el.setAttribute('aria-label', addLabel(k, n)); }
    function openSheet(kind, opt) {
        const sh = ov && ov.querySelector('.kg-sheet'); if (!sh) return;
        const keepTop = opt && opt.keepScroll ? sh.scrollTop : 0;
        proofCall('sheetChange', null, kind);
        /* 30 Dec 2026: the Kitchen is as tall as its food and scrolls with the room; a sheet takes the frame, closing it gives the place back */
        if (sh.hidden && !ov.__re) { const b = roomBody(); ov.__top = b ? b.scrollTop : 0; }
        sheet = kind; sh.hidden = false; sh.className = 'kg-sheet kg-s-' + kind; opt = opt || {};
        let h = '';
        if (kind.indexOf('kp') === 0) {
            h = proofCall('sheetHTML', '', kind); if (!h) { shut(); return; }
        } else if (kind === 'receipt') {
            h = head(t('rcOpt'), rcFrom) + '<p class="kg-hint">' + esc(t('rcOptS')) + '</p><label class="kg-big kg-pri kg-file"><input type="file" accept="image/*" multiple hidden data-kg-file>' + IC.cam + '<span>' + esc(t('rcPhoto')) + '<small>' + esc(t('rcPhotoS')) + '</small></span></label>' +
                '<p class="kg-or">' + esc(t('rcPaste')) + '</p><textarea class="kg-ta" rows="6" placeholder="' + esc(t('rcPh')) + '"></textarea>' +
                '<button type="button" class="kg-btn kg-wide" data-kg="rcgo">' + esc(t('rcGo')) + '</button><p class="kg-err" role="status"></p>';
        } else if (kind === 'reading') {
            h = '<div class="kg-busy"><i class="kg-spin" aria-hidden="true"></i><b>' + esc(busyTxt || t('rcBusy')) + '</b></div>';
        } else if (kind === 'review') {
            const Rr = flow && flow.receipts || [];
            h = head((flow && flow.title) || t('rcCheck')) + '<p class="kg-hint">' + esc((flow && flow.hint) || t('rcHint')) + '</p>' + Rr.map((r, ri) => '<div class="kg-rc' + (flow.plain ? ' kg-noprice' : '') + '"><div class="kg-rch"><b>' + esc(r.store || t(flow.plain ? 'shopping' : 'rcWord')) + '</b><small>' + esc(r.date || '') + '</small></div>' +
                r.items.map((i, ii) => '<label class="kg-rl' + (i.on ? '' : ' off') + '"><input type="checkbox" data-rc="' + ri + ':' + ii + '"' + (i.on ? ' checked' : '') + '><span class="kg-rle" aria-hidden="true">' + (i.food ? art({ k: i.k, name: i.name }) : IC.x) + '</span><span class="kg-rln">' + esc(i.name) + (i.qty > 1 ? ' <em>× ' + i.qty + '</em>' : '') + (i.food ? '' : ' <em>· ' + esc(t('notFood')) + '</em>') + '</span>' +
                    '<input class="kg-rp" type="text" inputmode="decimal" data-rp="' + ri + ':' + ii + '" value="' + esc(i.total ? String(i.total.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '" aria-label="' + esc(t('price')) + '"></label>').join('') + '</div>').join('') +
                (flow && flow.plain ? '' : '<div class="kg-rt"><span>' + esc(t('total')) + '</span><b data-kg-rt>' + esc(eur(reviewTotal())) + '</b></div>') + '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="rcput">' + esc(t('rcPut')) + '</button>';
        } else if (kind === 'prods') {
            /* one shop's products of a food */
            const c = CAT[flow.k];
            h = head(t('prodsOf', { f: catName(flow.k), s: shopName(flow.shop) }), flow.mode === 'link' ? 'item' : '') +
                (flow.mode === 'link' ? '<div class="kg-shops">' + SHOPS.map(s => '<button type="button" class="kg-chip' + (flow.shop === s[0] ? ' on' : '') + '" data-kg="lshop" data-s="' + s[0] + '">' + esc(s[1]) + '</button>').join('') + '</div>' : '') +
                (flow.loading ? '<div class="kg-busy"><i class="kg-spin" aria-hidden="true"></i><b>' + esc(t('loading')) + '</b></div>'
                    : flow.prods.length ? '<div class="kg-pgrid">' + flow.prods.map((p, i) => { const lp = lastPrice({ k: flow.k, name: p.name });
                        return '<button type="button" class="kg-pc2' + (p.r === 'high' ? ' kg-red' : '') + '" data-kg="prod" data-p="' + i + '">' + photo2(p.img, { k: flow.k, name: p.name, shop: shopName(flow.shop) }) + (p.r ? '<i class="kg-pr r-' + p.r + '">' + esc(t(p.r)) + '</i>' : '') + '<b>' + esc(p.name) + '</b><small>' + esc([p.brand, p.size].filter(Boolean).join(' · ')) + '</small>' + (lp ? '<em>' + esc(eur(lp.price)) + '</em>' : '') + '</button>'; }).join('') + '</div>'
                    : '<p class="kg-hint">' + esc(t('noProd')) + '</p>' + (flow.mode === 'link' ? '' : '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="plain">' + IC.basket + esc(t('intoBasket')) + '</button>'));
        } else if (kind === 'prod') {
            const p = flow.prods[flow.p], r = rateName(p.name) || rate(flow.k), lp = lastPrice({ k: flow.k, name: p.name });
            if (flow.price == null) flow.price = lp ? lp.price : 0;
            h = head(shopName(flow.shop), 'prods') + '<div class="kg-pbig">' + photo2(p.img ? big(p.img) : '', { k: flow.k, name: p.name, shop: shopName(flow.shop) }) + '</div>' +
                '<b class="kg-pname">' + esc(p.name) + '</b><p class="kg-psub">' + esc([p.brand, p.size].filter(Boolean).join(' · ')) + '</p>' + (r ? '<span class="kg-verdict kg-v-' + r + '">' + esc(t(r)) + '</span>' : '') +
                (p.c != null || p.p != null ? '<div class="kg-nut"><small>' + esc(t('per100')) + '</small>' + [['carbs', p.c], ['sugar', p.s], ['protein', p.p], ['fatS', p.fat], ['kcalS', p.kcal, 'kcal']].map(x => '<div><span>' + esc(t(x[0])) + '</span><b>' + esc(nut(x[1], x[2])) + '</b></div>').join('') + '</div>' : '') +
                /* 9 Dec 2026: how many and Into my basket come before Share, so on a small phone (320x568) they are on screen without scrolling */
                (flow.mode === 'link' ? '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="plink">' + esc(t('thisMine')) + '</button>' :
                    '<div class="kg-buy"><label><span>' + esc(t('price')) + '</span><input class="kg-price" type="text" inputmode="decimal" placeholder="' + (li() ? '0,00' : '0.00') + '" value="' + esc(flow.price ? String(flow.price.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '"></label>' +
                    '<div class="kg-qty"><span>' + esc(t('howMany')) + '</span><button type="button" data-kg="qm" aria-label="−">−</button><b>' + flow.n + '</b><button type="button" data-kg="qp" aria-label="+">+</button></div></div>' +
                    '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="pbuy">' + IC.basket + esc(t('intoBasket')) + '</button>') +
                '<button type="button" class="kg-btn kg-wide" data-kg="psh">' + IC.share + esc(t('shareS')) + '</button>';
        } else if (kind === 'item') {
            /* a food from the fridge or the pantry: the real product */
            const it = find(flow.zone, flow.id); if (!it) { shut(); return; }
            const img = it.img || (flow.sug && flow.sug.img), pn = it.pname || it.name || catName(it.k), r = rateOf(it);
            /* 24 Dec 2026: what it is, how many are left (− / +), and in words what each button does: used up (one goes, and it is on the
               shopping list), move to the other shelf, remove. One main button. */
            const fr = flow.zone === 'fridge';
            h = head(catName(it.k) || nameOf(it)) + '<div class="kg-pbig">' + photo2(img ? big(img) : '', it) + '</div>' +
                '<b class="kg-pname">' + esc(pn) + '</b>' +
                '<p class="kg-psub">' + esc([t(fr ? 'leftFridge' : 'leftCab', { n: it.n }), it.price ? eur(it.price) + ' ' + t('each') : '', it.shop].filter(Boolean).join(' · ')) + '</p>' + (r ? '<span class="kg-verdict kg-v-' + r + '">' + esc(t(r)) + '</span>' : '') +
                '<div class="kg-qty kg-iq"><span>' + esc(t('howLeft')) + '</span><button type="button" data-kg="iqm" aria-label="' + esc(t('less')) + '"' + (it.n > 1 ? '' : ' disabled') + '>−</button><b>' + it.n + '</b><button type="button" data-kg="iqp" aria-label="' + esc(t('more')) + '">+</button></div>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="ibin">' + IC.list + esc(t('usedOne')) + '</button>' +
                '<button type="button" class="kg-btn kg-wide" data-kg="imove">' + IC.swap + esc(t(fr ? 'toCabB' : 'toFridgeB')) + '</button>' +
                (!it.img && flow.sug ? '<div class="kg-sugbox"><p class="kg-isthis">' + esc(t('isThis')) + '</p><b class="kg-pname">' + esc(flow.sug.name) + '</b><div class="kg-row"><button type="button" class="kg-btn" data-kg="sugok">' + esc(t('yesMine')) + '</button><button type="button" class="kg-btn" data-kg="pickp">' + esc(t('pickProd')) + '</button></div></div>' : '') +
                '<div class="kg-row"><button type="button" class="kg-btn" data-kg="ish">' + IC.share + esc(t('shareS')) + '</button>' + ((it.img || !flow.sug) && it.k ? '<button type="button" class="kg-btn" data-kg="pickp">' + esc(t('pickProd')) + '</button>' : '') + '</div>' +
                '<button type="button" class="kg-btn kg-wide kg-danger" data-kg="irm">' + IC.bin + esc(t('removeK')) + '</button>';
        } else if (kind === 'list') {
            /* 24 Dec 2026: type what you need and add it; "Bought" puts it straight on its shelf; an empty list says what to do */
            h = head(t('listT')) + '<form class="kg-ladd" data-kg-form="list"><input class="kg-find kg-lin" type="text" data-mic maxlength="70" enterkeyhint="done" autocomplete="off" placeholder="' + esc(t('listPh')) + '" aria-label="' + esc(t('listPh')) + '"><button type="submit" class="kg-btn kg-pri">' + IC.plus + esc(t('listAddB')) + '</button></form>' +
                (st.list.length ? '<ul class="kg-list">' + st.list.map(x => '<li><span class="kg-le">' + art(x) + '</span><span class="kg-ln">' + esc(nameOf(x)) + (x.n > 1 ? ' × ' + x.n : '') + (x.price ? ' <em>' + esc(eur(x.price)) + '</em>' : '') + '</span>' +
                '<button type="button" class="kg-btn kg-sm" data-kg="bought" data-id="' + esc(x.id) + '">' + IC.check + esc(t('boughtB')) + '</button><button type="button" class="kg-del" data-kg="unlist" data-id="' + esc(x.id) + '" aria-label="' + esc(t('removeF', { f: nameOf(x) })) + '">' + IC.x + '</button></li>').join('') + '</ul>'
                : '<p class="kg-empty">' + esc(t('listEmpty2')) + '</p>') +
                scanRow() + (st.list.length ? '<button type="button" class="kg-btn kg-wide" data-kg="share">' + IC.share + esc(t('share')) + '</button>' : '');
        } else if (kind === 'spend') {
            const sp = spending(), worth = kitchenWorth();
            const cur = perPick();
            h = head(t('spentFood')) + '<p class="kg-hint">' + esc(t('spP')) + '</p><div class="kg-sp4" role="radiogroup" aria-label="' + esc(t('pickPer')) + '">' + PERS.map(x => '<button type="button" role="radio" aria-checked="' + (x[0] === cur) + '" class="' + (x[0] === cur ? 'on' : '') + '" data-kg="sper" data-v="' + x[0] + '"><small>' + esc(t(x[1])) + '</small><b>' + esc(eur(sp.tot[x[0]])) + '</b></button>').join('') + '</div>' +
                (sp.rows.length ? '<p class="kg-hint kg-small">' + esc(t('pickPer')) + '</p>' : '') +
                (worth ? '<p class="kg-worth">' + esc(t('inKitchen')) + ': <b>' + esc(eur(worthOf('fridge') + worthOf('cab'))) + '</b><small>' + esc(t('fridge')) + ' · ' + esc(eur(worthOf('fridge'))) + ', ' + esc(t('pantry')) + ' · ' + esc(eur(worthOf('cab'))) + '</small></p>' : '') +
                (sp.rows.length ? '<p class="kg-sub">' + esc(t('regular')) + '</p>' + selBar(sp.rows) + '<div class="kg-tab' + (selMode ? ' kg-selmode' : '') + '"><div class="kg-tr kg-th"><span></span><span>' + esc(t('colP')) + '</span><span>' + esc(t('colW')) + '</span><span>' + esc(t('colM')) + '</span><span>' + esc(t('colY')) + '</span></div>' +
                    sp.rows.map(r => '<button type="button" class="kg-tr' + (selMode && sel.has(r.id) ? ' kg-sel' : '') + '" data-kg="' + (selMode ? 'sptick' : 'sprow') + '" data-id="' + esc(r.id) + '"' + (selMode ? ' role="checkbox" aria-checked="' + sel.has(r.id) + '"' : '') + '><span>' + (selMode ? '<i class="kg-tick" aria-hidden="true"></i>' : '') + esc(r.name) + (r.freq ? ' <em>' + esc(r.freq) + '</em>' : '') + '</span><span>' + esc(eur(r.price)) + '</span>' + (r.known ? '<span>' + esc(eur(r.week)) + '</span><span>' + esc(eur(r.month)) + '</span><span>' + esc(eur(r.year)) + '</span>' : '<span class="kg-ask">' + esc(t('askOften')) + '</span>') + '</button>').join('') +
                    '<div class="kg-tr kg-tt"><span>' + esc(t('allCost')) + '</span><span></span><span>' + esc(eur(sp.tot.week)) + '</span><span>' + esc(eur(sp.tot.month)) + '</span><span>' + esc(eur(sp.tot.year)) + '</span></div></div>' + (sp.unknown ? '<p class="kg-hint kg-small">' + esc(t('notCounted', { n: sp.unknown })) + '</p>' : '') +
                    '<button type="button" class="kg-btn kg-wide" data-kg="spadd">' + IC.plus + esc(t('addBuy')) + '</button><p class="kg-hint kg-small">' + esc(eur(sp.tot.year)) + ' ' + esc(t('perYear')) + '</p><button type="button" class="kg-btn kg-wide" data-kg="sharesp">' + IC.share + esc(t('shareSp')) + '</button>'
                    : '<p class="kg-empty">' + esc(t('spEmpty')) + '</p><button type="button" class="kg-btn kg-pri kg-wide" data-kg="receipt">' + IC.receipt + esc(t('rcOpt')) + '</button><button type="button" class="kg-btn kg-wide" data-kg="spadd">' + IC.plus + esc(t('addBuy')) + '</button>');
        } else if (kind === 'spadd') {
            /* put one purchase into the spending by hand (29 Nov 2026: "I can't manually put anything into my spending, like one product") */
            const k = keyOf(flow.name || '');
            h = head(t('addBuy'), 'spend') + '<label class="kg-lab"><span>' + esc(t('whatBought')) + '</span><input class="kg-find kg-an" type="text" data-mic value="' + esc(flow.name || '') + '" placeholder="' + esc(t('whatPh')) + '"></label>' +
                '<div class="kg-anprev">' + (flow.name ? '<span class="kg-fe">' + art({ k, name: flow.name }) + '</span><b>' + esc(k ? catName(k) : '') + '</b>' : '') + '</div>' +
                '<div class="kg-buy"><label><span>' + esc(t('price')) + '</span><input class="kg-price" type="text" inputmode="decimal" placeholder="' + (li() ? '0,00' : '0.00') + '" value="' + esc(flow.price ? String(flow.price.toFixed(2)).replace('.', li() ? ',' : '.') : '') + '"></label>' +
                '<div class="kg-qty"><span>' + esc(t('howMany')) + '</span><button type="button" data-kg="qm" aria-label="−">−</button><b>' + flow.n + '</b><button type="button" data-kg="qp" aria-label="+">+</button></div></div>' +
                '<p class="kg-sub">' + esc(t('which')) + '</p><div class="kg-shops">' + SHOPS.map(x => '<button type="button" class="kg-chip' + (flow.shop === x[1] ? ' on' : '') + '" data-kg="anshop" data-s="' + esc(x[1]) + '">' + esc(x[1]) + '</button>').join('') + '</div>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="ansave">' + esc(t('saveS')) + '</button>';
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
                    '<button type="button" class="kg-del" data-kg="ldel" data-b="' + esc(l.b) + '" data-i="' + l.i + '" aria-label="' + esc(t('remove')) + '">' + IC.x + '</button></li>').join('') + '</ul>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kg="spsave">' + esc(t('saveS')) + '</button><button type="button" class="kg-btn kg-wide kg-danger" data-kg="spdel">' + esc(t('removeAll')) + '</button>';
        } else if (kind === 'add') {
            /* 24 Dec 2026: adding food by hand. Tap a food and it is in the fridge or the cupboard (where it belongs); the number on it is
               how many you have. A food that is not in the pictures is typed and added as written. The receipt photo is offered first. */
            const words = k => esc([].concat(CAT[k].n, CAT[k].w.split('|')).join(' ').toLowerCase());
            /* 25 Dec 2026 (tester): the page is three parts: the field on top, the foods scrolling in the space between, the Done bar at
               the bottom (nothing shows under it). Enter in the field adds what was typed; so does Done while text is still in the field.
               A food's rating is a small leaf / dash / cross with its legend right here; the filled tick with a number shows only on a
               food you have (after a tap), so nothing looks chosen before you chose it. On short phones the receipt photo is the small
               button beside Done, so the foods have the room. */
            const mark = r => r ? '<i class="kg-dot kg-' + r + '" aria-hidden="true"></i>' : '';
            h = head(t('addT')) + '<div class="kg-addtop"><button type="button" class="kg-big" data-kg="receipt">' + IC.cam + '<span>' + esc(t('rcOpt')) + '<small>' + esc(t('rcOptS')) + '</small></span></button>' +
                '<p class="kg-sub" id="kgAddQ">' + esc(t('addPick')) + '</p><form class="kg-addform" data-kg-form="add" novalidate><input class="kg-find kg-addq" type="search" data-mic maxlength="70" enterkeyhint="done" autocomplete="off" placeholder="' + esc(t('addFind')) + '" aria-label="' + esc(t('addFind')) + '"></form>' +
                '<button type="button" class="kg-btn kg-wide kg-addown" data-kg="addown" hidden></button></div>' +
                '<div class="kg-addscroll"><p class="kg-legend kg-addleg">' + ['ok', 'mid', 'high'].map(k => '<span>' + mark(k) + esc(t(k === 'ok' ? 'legOk' : k === 'mid' ? 'legMid' : 'legHigh')) + '</span>').join('') + '</p><p class="kg-hint kg-addno" hidden>' + esc(t('noFood')) + '</p>' +
                AISLES.map(([a, ks]) => { const list = ks.filter(k => CAT[k]).map((k, i) => [k, RORDER[rate(k)] || 0, i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(x => x[0]); if (!list.length) return '';
                    return '<section class="kg-aisle kg-addais"><h3>' + esc(t(a)) + '</h3><div class="kg-addgrid">' + list.map(k => { const n = haveN(k), r = rate(k);
                        return '<div class="kg-slot" data-q="' + words(k) + '"><button type="button" class="kg-f kg-addf' + (n ? ' kg-has' : '') + '" data-kg-it="' + k + '" data-zone="add" aria-label="' + esc(addLabel(k, n)) + '"><span class="kg-fe">' + art({ k, name: '' }) + '</span><b class="kg-n kg-added"' + (n ? '' : ' hidden') + '>' + IC.check + '<span>' + n + '</span></b>' + mark(r) + '<span class="kg-fl">' + esc(catName(k)) + '</span>' + (r ? '<small class="kg-fr kg-fr-' + r + '">' + esc(t(r)) + '</small>' : '') + '</button></div>'; }).join('') + '</div></section>'; }).join('') + '</div>' +
                '<div class="kg-addbar"><button type="button" class="kg-btn kg-addrc" data-kg="receipt">' + esc(t('rcShort')) + '</button><button type="button" class="kg-btn kg-pri kg-wide" data-kg="adddone">' + esc(t('addDone')) + '</button></div>';
        } else if (kind === 'plate') {
            h = plateHTML();
        }
        sh.innerHTML = h; sh.scrollTop = keepTop;
        if (kind.indexOf('kp') === 0) proofCall('sheetMounted', null, kind, sh);
        const fi = sh.querySelector('[data-kg-file]'); if (fi) fi.addEventListener('change', () => { const files = [].slice.call(fi.files || []); if (files.length) readReceipts({ files }); });
        sh.querySelectorAll('[data-rc]').forEach(c => c.addEventListener('change', () => { const [a, b] = c.dataset.rc.split(':').map(Number); flow.receipts[a].items[b].on = c.checked; c.closest('.kg-rl').classList.toggle('off', !c.checked); const tt = sh.querySelector('[data-kg-rt]'); if (tt) tt.textContent = eur(reviewTotal()); }));
        sh.querySelectorAll('[data-rp]').forEach(c => c.addEventListener('input', () => { const [a, b] = c.dataset.rp.split(':').map(Number), v = money(c.value); const it = flow.receipts[a].items[b]; it.total = v; it.price = it.qty ? Math.round(v / it.qty * 100) / 100 : v; const tt = sh.querySelector('[data-kg-rt]'); if (tt) tt.textContent = eur(reviewTotal()); }));
        const pr = sh.querySelector('.kg-price'); if (pr) pr.addEventListener('input', () => { flow.price = money(pr.value); });
        const lf = sh.querySelector('[data-kg-form="list"]'); if (lf) lf.addEventListener('submit', e => { e.preventDefault(); const i = lf.querySelector('input'), v = String(i.value || '').trim().slice(0, 70); if (!v) { i.focus(); return; } addTo('list', { k: '', name: v, n: 1 }); save(); dirty = true; openSheet('list'); toast(t('listAdded', { f: v })); const i2 = ov.querySelector('.kg-lq'); if (i2 && !coarse()) i2.focus(); });
        const af = sh.querySelector('[data-kg-form="add"]'); if (af) af.addEventListener('submit', e => { e.preventDefault(); const r = addTyped(sh); if (r) toast(t(r.to === 'cab' ? 'nowCab' : 'nowFridge', { f: r.name })); });
        const aq = sh.querySelector('.kg-addq'); if (aq) aq.addEventListener('input', () => { const raw = aq.value.trim(), q = raw.toLowerCase(); let shown = 0; delete aq.dataset.used; sh.querySelectorAll('.kg-slot').forEach(x => { x.hidden = !!q && x.dataset.q.indexOf(q) < 0; if (!x.hidden) shown++; }); sh.querySelectorAll('.kg-addais').forEach(x => { x.hidden = !x.querySelector('.kg-slot:not([hidden])'); });
            const own = sh.querySelector('.kg-addown'), no = sh.querySelector('.kg-addno'); if (own) { own.hidden = !raw; own.innerHTML = IC.plus + esc(t('addOwn', { f: raw })); } if (no) no.hidden = !raw || shown > 0; const sc = sh.querySelector('.kg-addscroll'); if (sc) sc.scrollTop = 0; });
        const an = sh.querySelector('.kg-an'); if (an) an.addEventListener('input', () => { flow.name = an.value; const k = keyOf(an.value), pv = sh.querySelector('.kg-anprev'); if (pv) pv.innerHTML = an.value.trim() ? '<span class="kg-fe">' + art({ k, name: an.value }) + '</span><b>' + esc(k ? catName(k) : '') + '</b>' : ''; });
        try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (e) { }
    }
    const coarse = () => { try { return W.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
    const haveN = k => ['fridge', 'cab', 'bag'].reduce((a, z) => a + st[z].filter(x => x.k === k).reduce((b, x) => b + x.n, 0), 0);
    /* the barcode reader of the app (index.html openScanner), with what a find in the shop pays (grocery-hunt-core.js XP) */
    function scanRow() {
        if (!(W.LowiDex && W.LowiDex.scan)) return '';
        const x = (W.LowiGroceryCore && W.LowiGroceryCore.XP) || {}, n = [x.hintBarcode, x.hintPhoto, x.ownBarcode, x.ownPhoto, x.find].map(Number).filter(v => v > 0);
        return '<button type="button" class="kg-btn kg-wide kg-scan" data-kg="scan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 8.500v7M11 8.500v7M13.500 8.500v7M16 8.500v7"/></svg><span>' + esc(t('scanB')) + '</span>' + (n.length ? '<em>' + esc(t('scanX', { a: Math.min.apply(null, n), b: Math.max.apply(null, n) })) + '</em>' : '') + '</button>';
    }
    function shut() { proofCall('sheetChange', null, ''); const sh = ov && ov.querySelector('.kg-sheet'); if (sh) { sh.hidden = true; sh.innerHTML = ''; sh.className = 'kg-sheet'; /* 1 Jan 2027: Add food's own class kept the empty page on screen: a black Kitchen after Back */ } sheet = ''; const b = roomBody(); if (b && ov.__top) b.scrollTop = ov.__top; if (ov) ov.__top = 0; }
    function roomBody() { return ov && ov.closest ? ov.closest('.w3-body') : null; }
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
    function paintPill() { const b = ov && ov.querySelector('.kg-pill b'), u = ov && ov.querySelector('.kg-pill .kg-pu'), p = perPick(), v = spending().tot[p]; if (b) { b.textContent = eur(v); b.hidden = !(v > 0); } if (u) u.textContent = t(v > 0 ? PERU[p] : 'spendNone'); }

    /* select several lines of the spending and delete them at once (29 Nov 2026: "toggle and then X them out really quickly, or select all
       and delete all ... click on the ones that I want, and then click on delete selected") */
    let sel = new Set(), selMode = false;
    function selBar(rows) {
        if (!selMode) return '<div class="kg-selbar"><span class="kg-hint kg-small">' + esc(t('tapEdit')) + '</span><button type="button" class="kg-chip" data-kg="selon">' + esc(t('selectS')) + '</button></div>';
        const all = rows.length && rows.every(r => sel.has(r.id));
        return '<div class="kg-selbar on"><button type="button" class="kg-chip' + (all ? ' on' : '') + '" data-kg="selall">' + esc(t(all ? 'selNone' : 'selAll')) + '</button><button type="button" class="kg-chip kg-danger" data-kg="seldel"' + (sel.size ? '' : ' disabled') + '>' + esc(t('delSel', { n: sel.size })) + '</button><button type="button" class="kg-chip" data-kg="seloff">' + esc(t('cancelS')) + '</button></div>';
    }
    function delProducts(ids) { for (const id of ids) { for (const l of buyLines(id).reverse()) dropLine(l.b, l.i); delete st.freq[id]; st.nospend[id] = 1; } save(); }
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
    /* 19 Dec 2026: the weekly check (kitchen-proof.js) reads its picture through this same path: src.action 'groceries' asks lowi-ai for
       the foods in a picture of the shopping (same answer shape as a receipt, no prices); src.onFail(code) takes over when nothing could
       be read (an older server answers bad_action); src.onPut(n) hears how many products went into the kitchen. */
    let busyTxt = '';
    async function readReceipts(src) {
        const keys = C.map(r => r[0]), A = W.LowiAsk, act = src.action === 'groceries' ? 'groceries' : 'receipt';
        busyTxt = src.busy || ''; openSheet('reading'); busyTxt = '';
        let receipts = [], err = '';
        try {
            if (src.files) { for (const f of src.files.slice(0, 8)) { const b64 = await toB64(f); const j = await A.call({ action: act, image: b64, keys }); receipts = receipts.concat(j.receipts || []); } }
            else {
                try { const j = A && A.call ? await A.call({ action: 'receipt', text: src.text, keys }) : null; receipts = (j && j.receipts) || []; } catch (e) { receipts = []; }
                if (!receipts.length) receipts = parseLocal(src.text);
            }
        } catch (e) { err = (e && e.code) || 'fail'; if (src.text) receipts = parseLocal(src.text); }
        receipts = receipts.filter(r => r && r.items && r.items.length);
        if (!ov) return;
        if (!receipts.length && src.onFail) { src.onFail(err || 'empty'); return; }
        if (!receipts.length) { openSheet('receipt'); const er = ov.querySelector('.kg-err'); if (er) er.textContent = t(src.files ? 'rcOff' : 'rcFail'); const ta = ov.querySelector('.kg-ta'); if (ta && src.text) ta.value = src.text; return; }
        flow = { receipts: receipts.map(r => ({ store: r.store || '', date: r.date || '', items: r.items.map(i => ({ name: i.name, qty: Math.max(1, +i.qty || 1), price: +i.price || 0, total: +i.total || (+i.price || 0) * (+i.qty || 1), food: i.food !== false, k: CAT[i.k] ? i.k : keyOf(i.name), at: i.at === 'c' ? 'c' : 'f', on: i.food !== false })) })), title: src.title || '', hint: src.hint || '', onPut: src.onPut || null, plain: act === 'groceries' };
        openSheet('review');
    }
    function putReceipts() {
        let n = 0; const onPut = flow.onPut;
        for (const r of flow.receipts) {
            const ts = r.date ? Math.min(Date.now(), new Date(r.date + 'T12:00:00').getTime() || Date.now()) : Date.now();
            const chosen = r.items.filter(i => i.on);
            for (const i of chosen) { addTo('bag', { k: i.k, name: i.name, n: i.qty, price: i.price, shop: r.store, at: i.at }); n++; }
            record(chosen.map(i => ({ k: i.k, name: i.name, n: i.qty, price: i.price })), r.store, ts);
        }
        if (n) shopped(n);
        save(); flow = null; buzz(12); shut(); go('kitchen'); if (n) toast(t('nInKitchen', { n }));
        if (onPut) try { onPut(n); } catch (e) { }
        return n;
    }


    /* ---------- cooking: a real kitchen game (29 Nov 2026, third pass) ----------
       Emmanuel: "the cooking game is so bad ... you could have made it like that one game back in the days where you would slice food ...
       I want an actual game interface of proper cooking in the kitchen, you know, with the Pfanne, air fryer, oven, proper plates, proper
       food looking like stuff ... always do the 80-year-old grandpa method ... Same with an 8-year-old."
       - An order ticket at the top always says the one thing to do now, in plain words, with the recipe's photo.
       - The board: swipe across the food to slice it (a slash, juice, the knife sound); tapping the big button works too. Eggs crack into
         the bowl, oil and milk pour, spices sprinkle. Everything ready lands in a glass prep bowl.
       - The counter: a stove with the pan, a pot, an air fryer and an oven. The one the recipe needs glows: tap it and the bowl goes in.
         Pan: turn the knob, stir with your finger (or the button), take it off in the golden zone. Air fryer and oven: start, shake the
         basket or turn the tray when it asks, the timer dings by itself. Pot: it boils, take it out at the ding. Salads: toss the bowl.
       - The food looks cooked: eggs become an omelette, scrambled eggs, pancakes or muffins, mince browns into crumbles, vegetables get
         colour as they roast. Then it slides onto a real plate with a garnish, the stars, the insulin check and the recipe's own photo. */
    const GM = { paprika: 'pepper', kaese: 'cheese', hack: 'mince', eier: 'eggs', ei: 'eggs', fisch: 'fish', lachs: 'salmon', gefluegel: 'chicken', huhn: 'chicken', haehnchen: 'chicken', rind: 'beef', salat: 'lettuce', spinat: 'spinach', brokkoli: 'broccoli', tomate: 'tomato', gurke: 'cucumber', zucchini: 'zucchini', pilze: 'mushroom', avocado: 'avocado', beeren: 'berries', joghurt: 'yogurt', quark: 'quark', milch: 'milk', sahne: 'cream', butter: 'butter', oel: 'oil', fett: 'oil', nuesse: 'nuts', nuss: 'nuts', mandeln: 'almonds', samen: 'seeds', hafer: 'oats', bohnen: 'beans', huelsen: 'beans', linsen: 'lentils', tofu: 'tofu', zwiebel: 'onion', knoblauch: 'garlic', karotte: 'carrot', wuerze: 'salt', kraeuter: 'salt', zitrone: 'lemon' };
    const STEMS = []; C.forEach(r => r[2].toLowerCase().split(/\s+/).forEach(w => { const s = w.replace(/(es|s)$/, ''); if (s.length >= 4 && !/^(and|soft)$/.test(s)) STEMS.push([s, r[0]]); }));
    function ingKey(i) {
        if (i && i.k != null && i.k !== undefined && 'k' in i && (i.k === '' || CAT[i.k])) return i.k;
        const n = String(i && (i.en || i.n) || '').toLowerCase(), k = keyOf(n); if (k) return k;
        const g = GM[String(i && i.g || '').toLowerCase()]; if (g) return g;
        let best = '', bl = 0; for (const [s, kk] of STEMS) if (s.length > bl && n.indexOf(s) >= 0) { best = kk; bl = s.length; }
        return best;
    }
    /* what you do with a food on the board: crack eggs, spoon or pour soft and liquid food, sprinkle spices, drop small food in whole, cut the rest */
    const ACT = k => k === 'eggs' ? 'crack' : (!k || /^(milk|cream|oil|juice|cola|water|salt|seeds|honey|coffee|tea|quark|cottage|creamcheese|yogurt|butter)$/.test(k)) ? 'add' : /^(berries|nuts|almonds|olives|shrimp|beans|lentils|rice|oats|pasta|strawberry)$/.test(k) ? 'whole' : 'chop';
    /* the weekly challenge's dishes (faw-core.js) come first, drawn in their own flat pictures (29 Nov 2026, Emmanuel: "remove it from there
       completely and put it into the supermarket ... so that it makes sense with the game that we already have") */
    const FAWK = { beef: 'mince', chicken: 'chicken', fish: 'fish', eggs: 'eggs', quark: 'quark', yogurt: 'yogurt', gouda: 'cheese', mozz: 'cheese', cauli: 'cauliflower', broc: 'broccoli', straw: 'strawberry', cabbage: 'lettuce', iceberg: 'lettuce', cucumber: 'cucumber', tomato: 'tomato', pepper: 'pepper', onion: 'onion', garlic: 'garlic', kohlrabi: '', lemon: 'lemon', passata: 'tomato', paste: 'tomato', almond: 'almonds', cocoa: '', oil: 'oil', mustard: 'salt', vinegar: '', paprika: 'salt', oregano: 'salt', cumin: 'salt', cinnamon: 'salt', salt: 'salt' };
    function fawRecipes() {
        const F = W.FAW, T = W.FAW_TX; if (!F || !T || !F.RECIPES || !T.REC) return [];
        const lg = li() === 1 ? 'de' : li() === 2 ? 'es' : 'en';   /* 9 Dec 2026: Spanish names and steps (faw-core.js REC.es, ITEMS.es) */
        return Object.keys(F.RECIPES).map(id => { const r = F.RECIPES[id], tx = (T.REC[id] || {})[lg] || (T.REC[id] || {}).en; if (!tx) return null;
            const nm = it => (F.ITEMS[it] || {})[lg] || (F.ITEMS[it] || {}).en || it;
            return { id: 'faw:' + id, n: tx.name, e: '', r: 'ja', faw: true, icon: T.ICONS[r.icon] || '', slot: r.slot,
                ing: r.ing.filter(e => e[0] !== 'salt' || true).map(e => ({ n: nm(e[0]), g: '', k: FAWK[e[0]] || '' })),
                /* {oil*0.5} (half the oil) names the oil too; {pieces}, {trays}, {leftover} are week-plan amounts the Kitchen leaves out */
                prep: [], make: (tx.steps || []).map(st2 => String(st2).replace(/\{(\w+)(?:\*[\d.]+)?\}/g, (m, x) => F.ITEMS[x] ? nm(x) : '').replace(/\s*\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim()).filter(Boolean) }; }).filter(Boolean);
    }
    function recipes() { let a = []; try { a = typeof W.LowiAllRecipes === 'function' ? W.LowiAllRecipes() : []; } catch (e) { a = []; } return fawRecipes().concat(a, vids()); }
    /* 30 Dec 2026: recipes made from cooking videos (video-recipes.js), in the same list; their foods are known by their English names */
    function vids() { try { return W.LowiVideoRecipes ? W.LowiVideoRecipes.recipes() : []; } catch (e) { return []; } }
    /* the video's own picture at the size it is drawn */
    function vrImg(u, w) { return u && W.LowiTikTok && W.LowiTikTok.sized ? W.LowiTikTok.sized(u, w, w) : u || ''; }
    function photo(id) { try { /* global FOOD_IMG from index.html */ return (typeof FOOD_IMG !== 'undefined' && FOOD_IMG[id]) || ''; } catch (e) { return ''; } }
    const verdictOf = r => r === 'ja' ? 'ok' : r === 'selten' ? 'mid' : r === 'nein' ? 'high' : '';
    function haveK(k) { return k ? (st.fridge.find(x => x.k === k) || st.cab.find(x => x.k === k)) : null; }
    const ingsOf = r => r.ing.map(i => typeof i === 'string' ? { n: i.split('|').slice(1).join('|') || i, g: i.split('|')[0] } : i);
    function recList() {
        return recipes().filter(r => r && r.id && r.n && Array.isArray(r.ing) && r.ing.length && verdictOf(r.r) !== 'high').map(r => {
            const ings = ingsOf(r).map(i => { const k = ingKey(i), h = haveK(k); return { k, name: String(i.n || ''), have: !!h, h }; });
            return { r, ings, have: ings.filter(i => i.have).length, img: r.vr ? vrImg(r.img, 200) : photo(r.id), m: methodOf(r) };
        }).sort((a, b) => (b.r.faw ? 1 : 0) - (a.r.faw ? 1 : 0) || (verdictOf(a.r.r) === 'ok' ? 0 : 1) - (verdictOf(b.r.r) === 'ok' ? 0 : 1) || (b.have / b.ings.length) - (a.have / a.ings.length) || (b.img ? 1 : 0) - (a.img ? 1 : 0));
    }
    function methodOf(r) {
        const s = [r.n || ''].concat(r.prep || [], r.make || [], r.steps || []).join(' ').toLowerCase();
        /* 9 Dec 2026: the cooking game (cook-game.js) decides by the dish name first, so a frozen yogurt is a bowl, not a pan */
        try { if (W.LowiCookGame && W.LowiCookGame.method) return W.LowiCookGame.method(r.n, [].concat(r.prep || [], r.make || [], r.steps || []).join(' ')); } catch (e) { }
        return /air-?fr|airfryer|heißluft/.test(s) ? 'fryer' : /\b(bake|oven|roast|backofen|muffin)/.test(s) ? 'oven' : /\b(boil|simmer|poach|jammy|soft-boiled|hard-boiled|soup)/.test(s) ? 'pot' : /\b(fry|pan|sear|saut|scrambl|brown|toast|omelet|frittata|pancake|grill|stir|cook|heat)/.test(s) ? 'pan' : 'bowl';
    }
    const APPL = { pan: ['🍳', 'aPan'], pot: ['🍲', 'aPot'], fryer: ['', 'aFryer'], oven: ['', 'aOven'], bowl: ['🥗', 'aBowl'], glass: ['🥤', 'aGlass'] };
    Object.assign(S, {
        chalShort: ['Challenge', 'Challenge', 'Reto'], chalT: ['Weekly challenge', 'Wochen-Challenge', 'Reto semanal'], chalSub: ['7 days of fakeaway dishes, no sugar, no junk food', '7 Tage Fakeaway-Gerichte, ohne Zucker, ohne Junkfood', '7 días de platos fakeaway, sin azúcar ni comida basura'],
        spoonIn: ['Hold: spoon it in', 'Halten: löffeln', 'Mantén: con cuchara'], pourIn: ['Hold: pour it in', 'Halten: eingießen', 'Mantén: verter'], sprinkle: ['Hold: sprinkle', 'Halten: streuen', 'Mantén: espolvorear'],
        aPan: ['Pan', 'Pfanne', 'Sartén'], aPot: ['Pot', 'Topf', 'Olla'], aFryer: ['Air fryer', 'Heißluftfritteuse', 'Freidora de aire'], aOven: ['Oven', 'Ofen', 'Horno'], aBowl: ['Bowl', 'Schüssel', 'Bol'], aGlass: ['Glass', 'Glas', 'Vaso'],
        swipeCut: ['Swipe across it to cut', 'Wisch drüber, um zu schneiden', 'Desliza encima para cortar'], tapCrack: ['Tap the egg to crack it', 'Tipp auf das Ei, um es aufzuschlagen', 'Toca el huevo para cascarlo'],
        tapAdd: ['Tap it to put it in the bowl', 'Tipp drauf, dann kommt es in die Schüssel', 'Tócalo para echarlo al bol'], putIn: ['Tap the {a} to put it all in', 'Tipp auf: {a}. Dann kommt alles hinein', 'Toca: {a}. Entra todo'],
        wrongAppl: ['This recipe uses: {a}', 'Dieses Rezept braucht: {a}', 'Esta receta usa: {a}'], knob: ['Turn the knob', 'Dreh den Knopf', 'Gira el mando'],
        stirSwipe: ['Stir with your finger', 'Rühr mit dem Finger', 'Remueve con el dedo'], start: ['Start', 'Start', 'Iniciar'], shake: ['Shake the basket', 'Korb schütteln', 'Agitar la cesta'],
        shakeNow: ['Shake the basket now!', 'Jetzt den Korb schütteln!', '¡Agita la cesta ahora!'], turnNow: ['Turn the tray now!', 'Jetzt das Blech drehen!', '¡Gira la bandeja ahora!'],
        openIt: ['Open it: done!', 'Aufmachen: fertig!', 'Ábrelo: ¡listo!'], serve: ['Put it on the plate', 'Auf den Teller', 'Al plato'], waitDing: ['Wait for the ding', 'Warte auf das Ding', 'Espera al ding'],
        tossIt: ['Swipe up to toss it', 'Wisch nach oben zum Mischen', 'Desliza hacia arriba para mezclar'], realDish: ['The real dish', 'So sieht es aus', 'El plato real'],
        boiling: ['Boiling…', 'Kocht…', 'Hirviendo…']
    });
    function startRecipe(id) {
        const r = recipes().find(x => String(x.id) === String(id)); if (!r) return;
        const ings = ingsOf(r).map(i => { const k = ingKey(i), h = haveK(k); return { k, name: String(i.n || ''), id: h ? h.id : '', have: !!h, act: /gerieben|grated|rallad|gemahlen|ground|molid|passier|passata|tomatenmark|paste|pulver|powder/i.test(String(i.n || '')) ? 'add' : ACT(k), cut: 0, done: false, item: h ? { k: h.k, name: h.name, pname: h.pname, shop: h.shop } : { k, name: '' } }; });
        ck = { stage: W.LowiCookGame && W.LowiCookGame.mount ? 'game' : 'prep', gid: Date.now().toString(36), rid: String(r.id), title: String(r.n), img: r.faw ? '' : r.vr ? vrImg(r.img, 600) : photo(r.id), icon: r.faw ? r.icon : '', v: verdictOf(r.r), method: methodOf(r), prep: [].concat(r.prep || []).map(String), make: [].concat(r.make || r.steps || []).map(String), ings, cur: 0, placed: false, on: false, prog: 0, stirs: 0, shook: false, asked: false, last: 0, tosses: 0, stars: 0, dinged: false };
        SFX.play('pop'); paint();
    }
    const ingArt = g => art(g.item || { k: g.k, name: g.name });
    function stepText() {
        if (ck.stage === 'cook') {
            const m = ck.method, A = t(APPL[m][1]);
            if (!ck.placed) return t('putIn', { a: A });
            if (m === 'bowl') return t('tossIt');
            if (m === 'pan') return !ck.on && !ck.prog ? t('knob') : ck.prog < .55 ? t('stirSwipe') : ck.prog <= .82 ? t('golden') : t('tooDark');
            if (!ck.on && !ck.dinged) return ck.prog ? t('waitDing') : t('start');
            if (ck.asked && !ck.shook) return t(m === 'oven' ? 'turnNow' : 'shakeNow');
            return ck.dinged ? t('openIt') : t('waitDing');
        }
        const g = ck.ings[ck.cur]; if (!g) return '';
        if (ck.ings.every(x => x.done)) return t('putIn', { a: t(APPL[ck.method][1]) });
        const w = g.name.toLowerCase().split(/\s+/).filter(x => x.length > 3);
        const hit = ck.prep.find(p => w.some(x => p.toLowerCase().indexOf(x) >= 0));
        return (hit ? hit + ' ' : '') + '→ ' + t(g.act === 'chop' ? 'swipeCut' : g.act === 'crack' ? 'tapCrack' : g.act === 'whole' ? 'tapAdd' : SPOON(g.k) ? 'spoonIn' : /salt|seeds/.test(g.k) ? 'sprinkle' : 'pourIn');
    }
    /* ---- how cooked food looks ---- */
    const EGGS_FORM = () => { const n = ck.title.toLowerCase(); return /omelet|frittata/.test(n) ? 'omelette' : /scrambl|rührei/.test(n) ? 'scramble' : /pancake|pfannkuchen/.test(n) ? 'pancakes' : /muffin/.test(n) ? 'muffins' : /jammy|boiled|gekocht/.test(n) ? 'boiled' : ck.method === 'pan' ? 'fried' : ''; };
    function base() {
        const b = Math.min(1.2, ck.prog || 0), hasEgg = ck.ings.some(g => g.k === 'eggs' && g.done), hasMince = ck.ings.some(g => g.k === 'mince' && g.done), f = hasEgg ? EGGS_FORM() : '';
        const brown = c => 'filter:sepia(' + (b * .55).toFixed(2) + ') brightness(' + (1.05 - b * .25).toFixed(2) + ')';
        let h = '';
        if (f === 'omelette') h += '<svg class="kg-base" viewBox="0 0 100 100" style="' + brown() + '"><path d="M10 52a40 40 0 0 1 80 0z" fill="#f6d061"/><path d="M10 52a40 40 0 0 1 80 0" fill="none" stroke="#e0a93a" stroke-width="3"/>' + [[30, 40], [55, 30], [70, 44], [44, 46]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#d9952e" opacity="' + (b * .9).toFixed(2) + '"/>').join('') + '</svg>';
        else if (f === 'scramble') h += '<svg class="kg-base" viewBox="0 0 100 100" style="' + brown() + '">' + Array.from({ length: 14 }, (_, i) => '<ellipse cx="' + (25 + (i * 37) % 50) + '" cy="' + (30 + (i * 23) % 40) + '" rx="9" ry="6" fill="' + (i % 2 ? '#f7d969' : '#f2c84b') + '"/>').join('') + '</svg>';
        else if (f === 'pancakes') h += '<svg class="kg-base" viewBox="0 0 100 100">' + [[32, 36], [66, 38], [48, 66]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="17" fill="' + (b > .5 ? '#d9a25a' : '#f1dca8') + '" stroke="#c48a42" stroke-width="2"/><circle cx="' + (p[0] - 4) + '" cy="' + (p[1] - 4) + '" r="2" fill="#b57a35" opacity="' + b.toFixed(2) + '"/>').join('') + '</svg>';
        else if (f === 'muffins') h += '<svg class="kg-base" viewBox="0 0 100 100">' + [[30, 35], [70, 35], [30, 70], [70, 70]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15" fill="#8a8a90"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="12" fill="' + (b > .5 ? '#e6b55a' : '#f6e3a6') + '"/><circle cx="' + (p[0] + 3) + '" cy="' + (p[1] - 2) + '" r="3" fill="#3f8f4a"/>').join('') + '</svg>';
        else if (f === 'boiled') h += '<svg class="kg-base" viewBox="0 0 100 100">' + [[35, 50], [65, 50]].map(p => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="14" ry="18" fill="#fffdf6"/><circle cx="' + p[0] + '" cy="' + (p[1] + 2) + '" r="8" fill="#f2a516"/>').join('') + '</svg>';
        if (hasMince) h += '<svg class="kg-base" viewBox="0 0 100 100">' + Array.from({ length: 22 }, (_, i) => '<circle cx="' + (22 + (i * 41) % 56) + '" cy="' + (25 + (i * 29) % 50) + '" r="' + (3 + i % 3) + '" fill="' + (b > .5 ? ['#6b3a1f', '#7d4526', '#5a2e15'][i % 3] : ['#c9404c', '#b2333f', '#d9606a'][i % 3]) + '"/>').join('') + '</svg>';
        return h;
    }
    function pieces(cls, skipBase) {
        /* every prepared food lies there as real pieces of it (eggs and mince become their cooked form) */
        let h = '', n = 0; const form = ck.ings.some(g => g.k === 'eggs' && g.done) ? EGGS_FORM() : '';
        const done = ck.ings.filter(g => g.done && !(g.k === 'mince') && !(g.k === 'eggs' && form && form !== 'fried'));
        /* one splash per kind (three spices are one sprinkle, not three) */
        const seenD = {};
        done.filter(g => g.act === 'add').filter(g => { const c = /oil|butter/.test(g.k) ? 'oil' : /salt|seeds/.test(g.k) || !g.k ? 'spice' : g.k; if (seenD[c]) return false; seenD[c] = 1; return true; }).forEach((g, gi) => { const c = /oil|butter/.test(g.k) ? 'oil' : /milk|cream|yogurt|water|quark/.test(g.k) ? 'milk' : /honey|juice/.test(g.k) ? 'honey' : 'spice';
            h += '<i class="kg-drip kg-' + c + '" style="--x:' + ((gi * 29) % 40 - 20) + '%;--y:' + ((gi * 17) % 30 - 15) + '%;--r:' + (gi * 71) + 'deg"></i>'; });
        done.filter(g => g.act !== 'add').forEach(g => { const a = ingArt({ k: g.k, name: '' }), cnt = g.act === 'chop' ? 3 : g.act === 'whole' ? 3 : 1; for (let j = 0; j < cnt; j++) { const ang = (n * 137.5) % 360, rad = 8 + (n * 23) % 26; n++;
            h += '<span class="kg-pz ' + cls + '" style="--x:' + (Math.cos(ang * Math.PI / 180) * rad).toFixed(1) + '%;--y:' + (Math.sin(ang * Math.PI / 180) * rad).toFixed(1) + '%;--r:' + ((n * 67) % 360) + 'deg">' +
                (g.act === 'crack' ? ART_EGG() : g.act === 'whole' ? '<span class="kg-wh">' + a + '</span>' : '<span class="kg-slice" style="clip-path:inset(0 ' + (66 - j * 33) + '% 0 ' + (j * 33) + '%)">' + a + '</span>') + '</span>'; } });
        return (skipBase ? '' : base()) + h;
    }
    const ART_EGG = () => SV(R('e1', '#ffd23f', '#f29a0e'), '<path d="M10 34c-4-14 12-24 24-20 14-6 26 6 20 18 6 10-6 22-20 18-12 6-28-2-24-16z" fill="#fff"/><circle cx="32" cy="32" r="10" fill="url(#e1)"/><circle cx="29" cy="29" r="3" fill="#fff" opacity=".6"/>');
    const EGG_WHOLE = () => SV(R('e2', '#fffaf0', '#e8d6b8'), '<ellipse cx="32" cy="34" rx="18" ry="24" fill="url(#e2)"/><ellipse cx="25" cy="24" rx="4" ry="7" fill="#fff" opacity=".7"/>');
    const EGG_CRACKED = () => SV(R('e3', '#fffaf0', '#e8d6b8'), '<path d="M14 34a18 22 0 0 0 36 0l-5-4-5 5-6-6-6 6-5-5z" fill="url(#e3)"/><path d="M16 26a18 20 0 0 1 32 0l-4 4-5-5-6 6-6-6-5 5z" fill="url(#e3)" transform="translate(0 -12) rotate(-12 32 20)"/><path d="M28 40c0 8 2 16 4 22 2-6 4-14 4-22z" fill="#f2a516"/>');

    function ticket(extra) {
        return '<div class="kg-ticket">' + (ck.icon ? '<span class="kg-tke kg-flatp">' + ck.icon + '</span>' : ck.img ? '<img alt="" src="' + esc(ck.img) + '">' : '<span class="kg-tke">' + esc(APPL[ck.method][0] || '🍽️') + '</span>') +
            '<div><small>' + esc(t('stepOf', { a: ck.stage === 'prep' ? Math.min(ck.ings.length, ck.ings.filter(x => x.done).length + 1) : ck.ings.length + 1, b: ck.ings.length + 1 })) + '</small><b class="kg-say">' + esc(stepText()) + '</b>' + (extra || '') + '</div></div>';
    }
    function trayHTML() {
        return '<div class="kg-tray"><div class="kg-trow">' + ck.ings.map((g, i) => '<button type="button" class="kg-f kg-ing' + (g.done ? ' done' : '') + (i === ck.cur && ck.stage === 'prep' ? ' cur' : '') + (g.have ? '' : ' miss') + '" data-kg="ing" data-i="' + i + '" aria-label="' + esc(g.name + (g.have ? '' : ', ' + t('notHere'))) + '"><span class="kg-fe">' + ingArt(g) + '</span><span class="kg-fl">' + esc(g.name) + '</span>' + (g.done ? '<b class="kg-ok">✓</b>' : '') + '</button>').join('') + '</div>' +
            (ck.stage === 'prep' && ck.ings.some(g => !g.have && g.k) ? '<button type="button" class="kg-mini-b" data-kg="misslist">' + IC.list + esc(t('missToList')) + '</button>' : '') + '</div>';
    }
    function applianceHTML(m, big) {
        /* while it cooks, the loose ingredients turn into the finished dish (the Challenge dish picture, or the recipe's photo) */
        const dsh = ck.icon ? ck.icon : ck.img ? '<img alt="" src="' + esc(ck.img) + '">' : '';
        const p = ck.prog, b = 'style="--b:' + Math.min(1.3, p).toFixed(2) + ';--d:' + dishD(p) + '"', inside = ck.placed && ck.method === m ? pieces('') + (dsh ? '<span class="kg-dishin">' + dsh + '</span>' : '') : '';
        const on = ck.on && ck.method === m, mm = Math.max(0, Math.ceil((1 - Math.min(1, p / .7)) * 8 * 60)), clock = String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
        if (m === 'pan') return '<div class="kg-ap kg-ap-pan' + (on ? ' on' : '') + '" data-ap="pan"><div class="kg-burner"></div><div class="kg-pan kg-pan2" ' + b + ' data-stir>' + inside + (on && inside ? '<i class="kg-steam s1"></i><i class="kg-steam s2"></i><i class="kg-steam s3"></i>' : '') + '</div><i class="kg-phandle"></i>' + (big ? '<button type="button" class="kg-knob2' + (on ? ' on' : '') + '" data-kg="heat" aria-label="' + esc(t('knob')) + '"><i></i></button>' : '') + '<small>' + esc(t('aPan')) + '</small></div>';
        if (m === 'pot') return '<div class="kg-ap kg-ap-pot' + (on ? ' on' : '') + '" data-ap="pot"><div class="kg-burner"></div><div class="kg-pot"><div class="kg-water">' + inside + (on ? '<i class="kg-bub b1"></i><i class="kg-bub b2"></i><i class="kg-bub b3"></i>' : '') + '</div></div><small>' + esc(t('aPot')) + '</small></div>';
        if (m === 'fryer') return '<div class="kg-ap kg-ap-fryer' + (on ? ' on' : '') + (ck.shakeAnim ? ' shake' : '') + '" data-ap="fryer"><div class="kg-fry"><div class="kg-fdisp">' + (on || p ? clock : '200°') + '</div><div class="kg-fwin"><div class="kg-fbasket" ' + b + '>' + inside + '</div></div><div class="kg-fdrawer"><i></i></div></div><small>' + esc(t('aFryer')) + '</small></div>';
        if (m === 'oven') return '<div class="kg-ap kg-ap-oven' + (on ? ' on' : '') + '" data-ap="oven"><div class="kg-oven2"><div class="kg-odisp"><span>' + (on || p ? clock : '180°') + '</span><i></i><i></i></div><div class="kg-owin2"><div class="kg-tray2" ' + b + '>' + inside + '</div></div><i class="kg-ohandle"></i></div><small>' + esc(t('aOven')) + '</small></div>';
        return '<div class="kg-ap kg-ap-bowl' + (ck.tossAnim ? ' tossed' : '') + '" data-ap="bowl"><div class="kg-bowlbig" data-toss>' + inside + '</div><small>' + esc(t('aBowl')) + '</small></div>';
    }
    function cookHTML() {
        const back = '<div class="kg-hud"><button type="button" class="kg-x" data-kg="' + (ck.stage === 'pick' ? 'home' : 'recipes') + '" aria-label="' + esc(t('back')) + '">' + IC.back + '</button><b class="kg-title">' + esc(ck.stage === 'pick' ? t('cookS') : ck.title) + '</b></div>';
        if (ck.stage === 'pick') {
            const L = recList();
            return back + '<div class="kg-mk kg-recs"><button type="button" class="kg-chalb" data-kg="challenge"><span class="kg-chali">' + IC.medal + '</span><span><b>' + esc(t('chalT')) + '</b><small>' + esc(t('chalSub')) + '</small></span><span class="kg-go2">' + IC.go + '</span></button><p class="kg-mkh kg-q">' + esc(t('whatCook')) + '</p><p class="kg-mkh kg-cookp">' + esc(t('cookP')) + '</p><input class="kg-find kg-rfind" type="search" data-mic placeholder="' + esc(t('findRec')) + '" aria-label="' + esc(t('findRec')) + '">' +
                (L.length ? L.map(x => '<button type="button" class="kg-rec" data-kg="rec" data-id="' + esc(x.r.id) + '" data-q="' + esc((x.r.n + ' ' + x.ings.map(i => i.name).join(' ')).toLowerCase()) + '">' +
                    '<span class="kg-rph' + (x.r.faw ? ' kg-flatp' : '') + '">' + (x.r.faw ? x.r.icon : x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : base0(x)) + '</span>' +
                    '<span class="kg-rtx"><b>' + esc(x.r.n) + '</b><small>' + esc(t('youHave', { a: x.have, b: x.ings.length })) + ' · ' + esc(x.r.vr ? W.LowiVideoRecipes.by(x.r.vr) : t(APPL[x.m][1])) + '</small>' + (verdictOf(x.r.r) ? '<em class="kg-rv kg-v-' + verdictOf(x.r.r) + '">' + esc(t(verdictOf(x.r.r))) + '</em>' : '') + '<span class="kg-ring2">' + x.ings.slice(0, 7).map(i => '<span class="kg-mini' + (i.have ? '' : ' off') + '">' + art(i.h || { k: i.k, name: i.k ? '' : i.name }) + '</span>').join('') + '</span></span>' +
                    '</button>').join('') : '<p class="kg-hint">' + esc(t('noRec')) + '</p>') + '</div>';
        }
        /* 9 Dec 2026: the cooking game (cook-game.js) plays the recipe on its own canvas; paint() mounts it here */
        if (ck.stage === 'game') return back + '<div class="kg-cg"></div>';
        if (ck.stage === 'prep') {
            /* 29 Nov 2026, fifth pass (Emmanuel: "The cutting isn't even really cutting ... Frischkäse-Packung and I'm cutting Frischkäse instead
               of pouring it"): each food is handled the way it is in a real kitchen.
               - cut: the food itself (never its package) lies on the board; a knife follows your finger and the food splits where you cut it,
                 the pieces slide apart, juice flies (3 cuts; the big button cuts too)
               - spoon or pour: soft and liquid food stays in its own tub or bottle; hold it (or the button) and it tips over the bowl, a stream
                 or spoonfuls fall in and the bowl fills
               - crack: tap the egg, a crack runs through it, tap again and it opens, the yolk drops into the bowl
               - drop in: berries, nuts and beans hop into the bowl, one tap each */
            const g = ck.ings[ck.cur], all = ck.ings.every(x => x.done);
            if (all) { ck.stage = 'cook'; return cookHTML(); }
            let stage = '', btn = '';
            if (g.act === 'chop') { stage = '<div class="kg-food" data-cutzone>' + cutPieces(g) + '</div><i class="kg-knife2" aria-hidden="true">' + KNIFE + '</i>'; btn = t('chop') + ' ' + (g.cuts || []).length + '/3'; }
            else if (g.act === 'crack') { stage = '<div class="kg-food kg-egg s' + (g.cut || 0) + '">' + EGG2(g.cut || 0) + '</div>'; btn = t('crack'); }
            else if (g.act === 'whole') { stage = '<div class="kg-food kg-wholes">' + [0, 1, 2].filter(i => i >= (g.cut || 0)).map(i => '<span class="kg-w w' + i + '">' + foodArt(g) + '</span>').join('') + '</div>'; btn = t('addS') + ' ' + (g.cut || 0) + '/3'; }
            else { stage = '<div class="kg-food kg-pourable" data-pour>' + ingArt(g) + '</div>'; btn = (SPOON(g.k) ? t('spoonIn') : /salt|seeds/.test(g.k) ? t('sprinkle') : t('pourIn')); }
            const fill = Math.round(ck.ings.filter(x => x.done).length / ck.ings.length * 100);
            return back + ticket() + trayHTML() +
                '<div class="kg-bench kg-prepb' + (g.act === 'add' ? ' kg-pourmode' : '') + '"><div class="kg-board has kg-swipe" data-act="' + g.act + '">' + stage + '<svg class="kg-trail" aria-hidden="true"><polyline points=""/></svg><i class="kg-hand" aria-hidden="true">👆</i></div>' +
                '<div class="kg-bowl2" aria-label="' + esc(t('aBowl')) + '"><i class="kg-stream kg-' + streamOf(g.k) + '" aria-hidden="true"></i><i class="kg-fill" style="height:' + fill + '%;--fc:' + fillCol() + '"></i>' + pieces('', true) + '</div></div>' +
                '<div class="kg-cbar"><button type="button" class="kg-cb kg-hot kg-big" data-kg="act">' + esc(btn) + '</button></div>';
        }
        if (ck.stage === 'cook' || ck.stage === 'plate') {
            const m = ck.method;
            if (!ck.placed) {
                /* the counter: every appliance, the right one glows */
                return back + ticket() + '<div class="kg-bench kg-counter2"><div class="kg-bowl2 kg-src">' + pieces('', true) + '</div><div class="kg-apps">' + ['pan', 'pot', 'fryer', 'oven', 'bowl'].map(a => '<button type="button" class="kg-apb' + (a === m ? ' kg-want' : '') + '" data-kg="appl" data-a="' + a + '">' + applianceHTML(a, false) + '</button>').join('') + '</div></div>';
            }
            const p = ck.prog, zone = p < .55 ? 'raw' : p <= .82 ? 'golden' : 'dark';
            const meter = m === 'bowl' ? '<div class="kg-meter kg-tmeter"><i class="kg-tfill" style="width:' + (ck.tosses * 25) + '%"></i></div>' : '<div class="kg-meter" aria-hidden="true"><i class="kg-mz"></i><i class="kg-mn" style="left:' + Math.min(100, p / 1.15 * 100).toFixed(1) + '%"></i></div>';
            let btns = '';
            if (m === 'pan') btns = '<button type="button" class="kg-cb' + (ck.on ? ' on' : '') + '" data-kg="heat">' + IC.flame + esc(t('heat')) + '</button><button type="button" class="kg-cb" data-kg="stir"' + (ck.on ? '' : ' disabled') + '>' + esc(t('stir')) + '</button><button type="button" class="kg-cb kg-hot' + (zone === 'golden' ? ' kg-glow' : '') + '" data-kg="off"' + (p > 0 ? '' : ' disabled') + '>' + esc(t('serve')) + '</button>';
            else if (m === 'bowl') btns = '<button type="button" class="kg-cb kg-hot kg-big" data-kg="toss">' + esc(t('toss')) + ' ' + ck.tosses + '/4</button>';
            else btns = (!ck.on && !ck.dinged ? '<button type="button" class="kg-cb kg-hot kg-big kg-glow" data-kg="heat">' + IC.play + esc(t('start')) + '</button>' : '') +
                (ck.on && m !== 'pot' ? '<button type="button" class="kg-cb' + (ck.asked && !ck.shook ? ' kg-hot kg-glow' : '') + '" data-kg="stir"' + (ck.asked && !ck.shook ? '' : ' disabled') + '>' + esc(t(m === 'oven' ? 'turnTray' : 'shake')) + '</button>' : '') +
                (ck.dinged ? '<button type="button" class="kg-cb kg-hot kg-big kg-glow" data-kg="off">' + esc(t('serve')) + '</button>' : '');
            return back + ticket() + '<div class="kg-bench kg-cookb">' + meter + '<div class="kg-zoom">' + applianceHTML(m, true) + '</div></div><div class="kg-cbar">' + btns + '</div>';
        }
        return back;
    }
    const base0 = x => '<span class="kg-em">' + esc(x.r.e || '🍽️') + '</span>';
    const dishD = p => Math.max(0, Math.min(1, (p - .3) / .4)).toFixed(2);
    let heatT = 0;
    function stopHeat() { clearInterval(heatT); heatT = 0; if (ck) ck.on = false; SFX.stop(); try { if (W.LowiCookGame && W.LowiCookGame.stop) W.LowiCookGame.stop(); } catch (e) { } }
    /* 9 Dec 2026 (Emmanuel: "It doesn't look like you're actually cooking ... use the cooking game as content"): the recipe, the kitchen's own
       food pictures and the insulin check go to cook-game.js; it hands back "I ate this" (ate(), the same meal log), "Cook something else" and
       "what's missing on my list" (the same shopping list). */
    function missToList() { let n = 0; for (const g of ck.ings) if (!g.have && g.k) { addTo('list', { k: g.k, name: '', n: 1 }); n++; } save(); toast(t('nOnList', { n })); }
    function mountGame() {
        const host = ov && ov.querySelector('.kg-cg'); if (!host || !ck) return;
        const items = ck.ings.filter(g => g.have).map(g => find('fridge', g.id) || find('cab', g.id)).filter(Boolean);
        const v = ck.v || plateOf(items.length ? items : ck.ings.map(g => ({ k: g.k, name: g.name }))).v;
        const spec = { id: ck.rid + ':' + ck.gid, title: ck.title, method: ck.method, verdict: v ? { v, t: t(v) } : null, missing: ck.ings.some(g => !g.have && g.k),
            ings: ck.ings.map(g => ({ k: g.k, name: g.name, label: (g.k && catName(g.k)) || g.name, act: g.act, have: g.have, food: foodArt(g), pack: ingArt(g) })) };
        try { W.LowiCookGame.mount(host, spec, { ate: () => ate(), again: () => { ck = { stage: 'pick' }; paint(); }, missing: () => missToList() }); } catch (e) { ck.stage = 'prep'; paint(); }
    }
    function liveCook() {
        if (!ov || !ck) return;
        ov.querySelectorAll('.kg-pan2, .kg-tray2, .kg-fbasket').forEach(v => { v.style.setProperty('--b', Math.min(1.3, ck.prog).toFixed(2)); v.style.setProperty('--d', dishD(ck.prog)); });
        const n = ov.querySelector('.kg-mn'); if (n) n.style.left = Math.min(100, ck.prog / 1.15 * 100).toFixed(1) + '%';
        const say = ov.querySelector('.kg-say'); if (say) say.textContent = ck.on && ck.method === 'pan' && Date.now() - ck.last > 2500 && ck.prog > .2 && ck.prog < .55 ? t('stirNow') : stepText();
        const mm = Math.max(0, Math.ceil((1 - Math.min(1, ck.prog / .7)) * 8 * 60)), d = ov.querySelector('.kg-fdisp, .kg-odisp span'); if (d) d.textContent = String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
        const off = ov.querySelector('[data-kg="off"]'); if (off && ck.method === 'pan') { off.disabled = !(ck.prog > 0); off.classList.toggle('kg-glow', ck.prog >= .55 && ck.prog <= .82); }
        SFX.level(Math.min(1, ck.prog));
    }
    function heat() {
        const m = ck.method;
        if (ck.on) { if (m === 'pan') { stopHeat(); SFX.play('click'); paint(); } return; }
        ck.on = true; ck.last = Date.now(); SFX.play('click'); SFX.start(m === 'pan' ? 'sizzle' : m === 'fryer' ? 'fan' : m === 'pot' ? 'bubble' : 'hum'); buzz(12); paint();
        let wasGolden = false;
        heatT = setInterval(() => {
            if (!ov || !ck || ck.stage !== 'cook') return stopHeat();
            if (m === 'pan') {
                const unstirred = Date.now() - ck.last > 3000;
                /* slow enough for anyone: about 5 s in the golden zone while you stir, faster (and smoking) when you forget */
                ck.prog = Math.min(1.2, ck.prog + (unstirred ? 0.035 : 0.014));
                if (ck.prog >= .55 && !wasGolden) { wasGolden = true; SFX.play('golden'); }
                liveCook(); if (ck.prog >= 1.15) { stopHeat(); finish(); }
                const pan = ov.querySelector('.kg-pan2'); if (pan) { const s = pan.querySelector('.kg-smoke'), smoky = Date.now() - ck.last > 2500 && ck.prog > .2; if (smoky && !s) pan.insertAdjacentHTML('beforeend', '<i class="kg-smoke"></i>'); if (!smoky && s) s.remove(); }
                return;
            }
            /* air fryer, oven, pot: a timer that dings by itself */
            ck.prog = Math.min(.7, ck.prog + 0.02);
            if (m !== 'pot' && !ck.asked && ck.prog >= .32) { ck.asked = true; SFX.play('golden'); buzz(20); paint(); }
            liveCook();
            if (ck.prog >= .7) { stopHeat(); ck.dinged = true; SFX.play('ding'); buzz(30); paint(); }
        }, 250);
    }
    function stir() {
        const m = ck.method;
        if (m === 'pan') { if (!ck.on) return; ck.stirs++; ck.last = Date.now(); SFX.play('whoosh'); buzz(8); const v = ov.querySelector('.kg-pan2'); if (v) { v.classList.remove('kg-stir'); void v.offsetWidth; v.classList.add('kg-stir'); } liveCook(); return; }
        if (!ck.asked || ck.shook) return;
        ck.shook = true; ck.shakeAnim = true; SFX.play(m === 'oven' ? 'click' : 'whoosh'); buzz(20); paint(); ck.shakeAnim = false;
    }
    function offHeat() {
        if (ck.method === 'pan' && ck.prog < .55) { stopHeat(); SFX.play('raw'); paint(); toast(t('raw')); return; }
        stopHeat(); finish();
    }
    function finish() {
        const p = ck.prog, m = ck.method;
        ck.stars = m === 'bowl' ? 3 : m === 'pan' ? (p <= .82 ? (ck.stirs >= 2 ? 3 : 2) : 1) : m === 'pot' ? 3 : (ck.shook ? 3 : 2);
        if (m !== 'pan') ck.prog = .68;
        ck.stage = 'plate'; buzz(20); SFX.play('put'); setTimeout(() => SFX.play('stars', ck && ck.stars), 350); paint(); openSheet('plate');
    }
    function plateHTML() {
        const items = ck.ings.filter(g => g.have).map(g => find('fridge', g.id) || find('cab', g.id)).filter(Boolean);
        const v = ck.v || plateOf(items.length ? items : ck.ings.map(g => ({ k: g.k, name: g.name }))).v;
        return head(t(ck.stars === 3 ? 'perfect' : ck.stars === 1 && ck.prog > .82 ? 'tooDark' : 'cooked')) + '<div class="kg-plate"><div class="kg-plate3"><div class="kg-food3' + (ck.icon || ck.img ? ' kg-dishon' : '') + '" style="--b:' + Math.min(1.2, ck.prog || .6).toFixed(2) + '">' + (ck.icon ? ck.icon : ck.img ? '<img alt="" src="' + esc(ck.img) + '">' : pieces('')) + '<i class="kg-garnish"></i></div>' + (ck.method !== 'bowl' ? '<i class="kg-steam s1"></i><i class="kg-steam s2"></i>' : '') + '</div>' +
            '<span class="kg-stars" aria-label="' + ck.stars + ' / 3">' + [1, 2, 3].map(i => '<i class="' + (i <= ck.stars ? 'on' : '') + '">★</i>').join('') + '</span><b class="kg-dname">' + esc(ck.title) + '</b>' +
            (v ? '<span class="kg-verdict kg-v-' + v + '">' + esc(t(v)) + '</span>' : '') + (ck.img ? '<div class="kg-real"><img alt="" src="' + esc(ck.img) + '"><small>' + esc(t('realDish')) + '</small></div>' : ck.icon ? '<div class="kg-real"><span class="kg-flatp">' + ck.icon + '</span><small>' + esc(t('realDish')) + '</small></div>' : '') + '</div>' +
            '<div class="kg-row"><button type="button" class="kg-btn" data-kg="newdish">' + esc(t('newDish')) + '</button><button type="button" class="kg-btn kg-pri" data-kg="ate">' + esc(t('ate')) + '</button></div>';
    }
    const KNIFE = '<svg viewBox="0 0 120 40" width="120" height="40"><path d="M4 22c20-14 58-18 74-16l4 14c-30 2-58 6-78 2z" fill="#e3e6ea"/><path d="M4 22c22-12 56-16 74-16" stroke="#fff" stroke-width="2" fill="none"/><path d="M8 22c24 0 50-2 72-2" stroke="#b9c0c8" stroke-width="1.5"/><rect x="80" y="4" width="38" height="16" rx="6" fill="#2b2b2e"/><circle cx="92" cy="12" r="2" fill="#c9a24a"/><circle cx="106" cy="12" r="2" fill="#c9a24a"/></svg>';
    const foodArt = g => art({ k: g.k, name: g.k ? '' : g.name });
    const SPOON = k => /^(quark|cottage|creamcheese|yogurt|butter|cream)$/.test(k);
    const streamOf = k => /salt|seeds/.test(k) ? 'spice' : SPOON(k) ? 'spoon' : /oil|honey/.test(k) ? 'oil' : /milk|water/.test(k) ? 'milk' : 'spoon';
    function fillCol() { const d = ck.ings.filter(x => x.done && x.act === 'add'); if (!d.length) return 'transparent'; const k = d[d.length - 1].k; return /oil|honey/.test(k) ? '#e8c75a' : /salt|seeds/.test(k) ? '#d9d2c0' : '#fbfaf7'; }
    /* the food in pieces between the cuts, each piece a strip of the same picture */
    function cutPieces(g) {
        const c = [0].concat((g.cuts || []).slice().sort((a, b) => a - b), [1]), a = foodArt(g), n = c.length - 1; let h = '';
        for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 9; h += '<span class="kg-seg" style="clip-path:inset(-10% ' + ((1 - c[i + 1]) * 100).toFixed(1) + '% -10% ' + (c[i] * 100).toFixed(1) + '%);transform:translateX(' + off + 'px) rotate(' + (n > 1 ? (i - (n - 1) / 2) * 3 : 0) + 'deg)">' + a + '</span>'; }
        return h;
    }
    const EGG2 = st2 => st2 >= 2
        ? '<svg viewBox="0 0 64 64" width="1em" height="1em"><g class="kg-eh l"><path d="M14 34a18 22 0 0 1 18-26v26l-4 3-5-4-5 4z" fill="#fff6e0"/></g><g class="kg-eh r"><path d="M50 34a18 22 0 0 0-18-26v26l4 3 5-4 4 4z" fill="#f3e3c3"/></g><circle class="kg-yolk" cx="32" cy="44" r="7" fill="#ffc533"/></svg>'
        : '<svg viewBox="0 0 64 64" width="1em" height="1em"><ellipse cx="32" cy="34" rx="18" ry="24" fill="#fff6e0"/><ellipse cx="25" cy="24" rx="4" ry="7" fill="#fff"/>' + (st2 ? '<path d="M14 34l6-3 5 4 6-5 5 4 6-4 5 3 5-2" stroke="#8a6a3a" stroke-width="2" fill="none" stroke-linejoin="round"/>' : '') + '</svg>';
    function doneIt(g) {
        g.done = true; SFX.play('put'); buzz(10);
        const nx = ck.ings.findIndex(x => !x.done); if (nx >= 0) ck.cur = nx;
        setTimeout(() => { if (ck) paint(); }, 60);
    }
    /* one cut at a place on the food (0..1); with no place, the next even one */
    function cutAt(f) {
        const g = ck.ings[ck.cur]; if (!g || g.act !== 'chop' || g.done) return;
        g.cuts = g.cuts || [];
        if (f == null) f = [.5, .26, .74][g.cuts.length] || Math.random() * .6 + .2;
        f = Math.max(.12, Math.min(.88, f)); while (g.cuts.some(c => Math.abs(c - f) < .08)) f = f + .09 > .88 ? f - .17 : f + .09;
        g.cuts.push(f); SFX.play('chop'); buzz(16);
        const z = ov.querySelector('[data-cutzone]'); if (z) { const r = z.getBoundingClientRect(); juice(r.left + r.width * f, r.top + r.height / 2); z.innerHTML = cutPieces(g); z.classList.remove('thud'); void z.offsetWidth; z.classList.add('thud'); }
        const k = ov.querySelector('.kg-knife2'); if (k && z && !k.classList.contains('follow')) { const br = ov.querySelector('.kg-board').getBoundingClientRect(), r = z.getBoundingClientRect(); k.style.left = (r.left - br.left + r.width * f - 100) + 'px'; k.classList.remove('chopdn'); void k.offsetWidth; k.classList.add('chopdn'); }
        const b = ov.querySelector('[data-kg="act"]'); if (b) b.textContent = t('chop') + ' ' + g.cuts.length + '/3';
        if (g.cuts.length >= 3) { const zz = z; setTimeout(() => { if (!ck) return; if (zz) zz.classList.add('tobowl'); SFX.play('whoosh'); setTimeout(() => ck && doneIt(g), 380); }, 350); }
    }
    let pourT = 0;
    function pourStart() {
        const g = ck && ck.ings[ck.cur]; if (!g || g.act !== 'add' || g.done || pourT) return;
        const bench = ov.querySelector('.kg-prepb'); if (bench) bench.classList.add('kg-pouring');
        SFX.play(/salt|seeds/.test(g.k) ? 'sprinkle' : 'pour'); let n = 0;
        pourT = setInterval(() => {
            g.fill = (g.fill || 0) + .045; n++;
            if (n % 6 === 0) SFX.play(/salt|seeds/.test(g.k) ? 'sprinkle' : 'pour');
            if (SPOON(g.k) && n % 4 === 0) { const bw = ov.querySelector('.kg-bowl2'); if (bw) { const d = D.createElement('i'); d.className = 'kg-dollop'; d.style.left = (40 + Math.random() * 20) + '%'; bw.appendChild(d); setTimeout(() => d.remove(), 700); } }
            const fl = ov.querySelector('.kg-fill'); if (fl) { fl.style.setProperty('--fc', /oil|honey/.test(g.k) ? '#e8c75a' : '#fbfaf7'); fl.style.height = Math.min(100, (ck.ings.filter(x => x.done).length + Math.min(1, g.fill)) / ck.ings.length * 100) + '%'; }
            if (g.fill >= 1) { pourStop(); doneIt(g); }
        }, 60);
    }
    function pourStop() { clearInterval(pourT); pourT = 0; const bench = ov && ov.querySelector('.kg-prepb'); if (bench) bench.classList.remove('kg-pouring'); }
    function prepAct() {
        const g = ck.ings[ck.cur]; if (!g || g.done) return;
        if (g.act === 'chop') { cutAt(); return; }
        if (g.act === 'crack') {
            g.cut = (g.cut || 0) + 1; SFX.play('crack'); buzz(18);
            const o = ov.querySelector('.kg-egg'); if (o) { o.className = 'kg-food kg-egg s' + g.cut; o.innerHTML = EGG2(g.cut); }
            if (g.cut >= 2) setTimeout(() => ck && doneIt(g), 650); return;
        }
        if (g.act === 'whole') {
            g.cut = (g.cut || 0) + 1; const el = ov.querySelector('.kg-w.w' + (g.cut - 1)), bw = ov.querySelector('.kg-bowl2');
            SFX.play('pop'); buzz(8); if (el && bw) { fly(el, bw, foodArt(g)); el.style.visibility = 'hidden'; }
            const b = ov.querySelector('[data-kg="act"]'); if (b) b.textContent = t('addS') + ' ' + g.cut + '/3';
            if (g.cut >= 3) setTimeout(() => ck && doneIt(g), 560); return;
        }
        /* a tap pours a good splash (about a third); holding pours until the bowl has enough */
        pourStart(); setTimeout(() => { if (pourT && !holdPour) pourStop(); }, 520);
    }
    let holdPour = false, holdEnd = 0;
    /* juice drops where the knife went through */
    function juice(x, y) {
        const b = ov && ov.querySelector('.kg-board'); if (!b) return;
        const r = b.getBoundingClientRect(), g = ck.ings[ck.cur], col = { tomato: '#e53935', strawberry: '#e53935', berries: '#5b4bc4', lemon: '#f5d33b', cucumber: '#8bc34a', avocado: '#9ccc65', pepper: '#66bb6a', onion: '#f3e5f5', carrot: '#ff9800' }[g && g.k] || '#cfe8a8';
        for (let i = 0; i < 8; i++) { const d = D.createElement('i'); d.className = 'kg-juice'; d.style.left = ((x != null ? x - r.left : r.width / 2) + (Math.random() - .5) * 20) + 'px'; d.style.top = ((y != null ? y - r.top : r.height / 2) + (Math.random() - .5) * 20) + 'px'; d.style.background = col; d.style.setProperty('--dx', ((Math.random() - .5) * 120) + 'px'); d.style.setProperty('--dy', ((Math.random() - .7) * 100) + 'px'); b.appendChild(d); setTimeout(() => d.remove(), 650); }
    }
    /* swipes: slice on the board, stir in the pan, toss the bowl */
    let sw = null;
    function swDown(e) {
        if (!ck || !ov) return false;
        const hb = e.target.closest && e.target.closest('[data-kg="act"]');
        if (hb && ck.stage === 'prep' && ck.ings[ck.cur] && ck.ings[ck.cur].act === 'add') { holdPour = true; pourStart(); sw = { el: hb, pts: [[e.clientX, e.clientY]], kind: 'hold', pid: e.pointerId, len: 0 }; return true; }
        let bd = e.target.closest && e.target.closest('.kg-swipe, [data-stir], [data-toss]');
        /* a cut may start anywhere around the board, like a real swipe */
        if (!bd && e.target.closest && e.target.closest('.kg-prepb')) bd = ov.querySelector('.kg-prepb .kg-swipe');
        if (!bd || !ov.contains(bd)) return false;
        const act = bd.dataset.act || '';
        sw = { el: bd, pts: [[e.clientX, e.clientY]], kind: bd.classList.contains('kg-swipe') ? (act === 'add' ? 'pour' : 'cut') : bd.hasAttribute('data-stir') ? 'stir' : 'toss', pid: e.pointerId, len: 0, act };
        if (sw.kind === 'pour') { holdPour = true; pourStart(); }
        bd.classList.add('touched');
        if (sw.kind === 'cut' && act === 'chop') { const k = bd.querySelector('.kg-knife2'); if (k) k.classList.add('follow'); }
        try { bd.setPointerCapture(e.pointerId); } catch (x) { } return true;
    }
    function swMove(e) {
        if (!sw || e.pointerId !== sw.pid) return false; e.preventDefault();
        const last = sw.pts[sw.pts.length - 1]; sw.len += Math.hypot(e.clientX - last[0], e.clientY - last[1]); sw.pts.push([e.clientX, e.clientY]);
        if (sw.kind === 'cut' && sw.act === 'chop') {
            const r = sw.el.getBoundingClientRect(), pl = sw.el.querySelector('.kg-trail polyline'); if (pl) pl.setAttribute('points', sw.pts.slice(-14).map(p => (p[0] - r.left).toFixed(0) + ',' + (p[1] - r.top).toFixed(0)).join(' '));
            const k = sw.el.querySelector('.kg-knife2'); if (k) { const a = Math.atan2(e.clientY - last[1], e.clientX - last[0]) * 180 / Math.PI; k.style.left = (e.clientX - r.left - 100) + 'px'; k.style.top = (e.clientY - r.top - 22) + 'px'; k.style.transform = 'rotate(' + (Math.abs(a) > 90 ? a + 180 : a).toFixed(0) + 'deg)'; }
            /* the knife went through the food: cut right there */
            const z = sw.el.querySelector('[data-cutzone]'); if (z && !sw.cutDone) { const zr = z.getBoundingClientRect(), cy = zr.top + zr.height / 2;
                if ((last[1] - cy) * (e.clientY - cy) <= 0 && e.clientX >= zr.left - 10 && e.clientX <= zr.right + 10 && Math.abs(e.clientY - last[1]) > 0) {
                    const x = last[0] + (e.clientX - last[0]) * (cy - last[1]) / (e.clientY - last[1]); sw.cutDone = true; SFX.play('slash'); cutAt((x - zr.left) / zr.width); } }
        }
        if (sw.kind === 'stir' && sw.len > 90) { sw.len = 0; stir(); }
        return true;
    }
    function swUp(e) {
        if (!sw || e.pointerId !== sw.pid) return false;
        const s = sw; sw = null;
        if (s.kind === 'hold' || s.kind === 'pour') { holdPour = false; holdEnd = Date.now(); const g = ck && ck.ings[ck.cur]; if (g && !g.done && (g.fill || 0) < .3) { /* a short tap: one good splash */ pourStart(); setTimeout(() => { if (pourT && !holdPour) pourStop(); }, 520); } else pourStop(); return true; }
        const pl = s.el.querySelector('.kg-trail polyline'); if (pl) setTimeout(() => pl.setAttribute('points', ''), 120);
        const k = s.el.querySelector('.kg-knife2'); if (k) { k.classList.remove('follow'); k.style.transform = ''; }
        if (s.kind === 'cut') { if (s.act === 'chop') { if (!s.cutDone && s.len > 40) cutAt(); else if (s.len <= 10) cutAt(); } else if (s.len <= 30) prepAct(); }
        else if (s.kind === 'toss' && (s.pts[0][1] - s.pts[s.pts.length - 1][1] > 30 || s.len < 10)) toss();
        else if (s.kind === 'stir' && s.len < 10 && ck.method === 'pan') stir();
        return true;
    }
    function toss() { ck.tosses++; ck.tossAnim = true; SFX.play('whoosh'); buzz(10); paint(); ck.tossAnim = false; if (ck.tosses >= 4) setTimeout(() => { if (ck && ck.stage === 'cook') finish(); }, 450); }
    function useAppl(a) {
        if (a !== ck.method) { SFX.play('raw'); toast(t('wrongAppl', { a: t(APPL[ck.method][1]) })); return; }
        const from = ov.querySelector('.kg-bowl2.kg-src'), to = ov.querySelector('.kg-apb.kg-want');
        SFX.play('pour'); fly(from, to, '🥣', () => { ck.placed = true; if (a === 'bowl') SFX.play('put'); paint(); });
    }
    function plateOf(items) {
        const order = { high: 3, mid: 2, ok: 1, '': 0 }; let worst = 'ok';
        for (const it of items) { const r = rateOf(it) || 'ok'; if (order[r] > order[worst]) worst = r; }
        const names = items.map(it => it.k ? catName(it.k) : nameOf(it)); const title = names.length > 2 ? names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1] : names.join(' & ');
        return { items, ids: items.map(i => i.id), title, v: worst };
    }
    function ate() {
        if (!ck) return;
        for (const g of ck.ings) { if (!g.have) continue; for (const z of ['fridge', 'cab']) { const it = find(z, g.id); if (it) { const copy = Object.assign({}, it, { n: 1, pos: undefined }); if (!takeFrom(z, g.id, 1)) addTo('list', copy); break; } } }
        save();
        const v = ck.v || 'ok';
        try { const VB = W.LowiVitalsBridge; if (VB && VB.logMeal) VB.logMeal({ id: 'kitchen-' + Date.now().toString(36), t: ck.title, lvl: v === 'ok' ? 'low' : v === 'mid' ? 'medium' : 'high', r: v === 'ok' ? 'ja' : v === 'mid' ? 'selten' : 'nein', via: 'kitchen' }); } catch (e) { }
        SFX.play('golden'); ck = { stage: 'pick' }; shut(); paint(); toast(t('logged'));
    }
    function shareText(txt) { try { if (navigator.share) navigator.share({ text: txt }).catch(() => { }); else if (navigator.clipboard) { navigator.clipboard.writeText(txt); toast(t('copied')); } } catch (x) { } }

    /* ---------- moving food ---------- */
    /* 25 Dec 2026 (tester: "Used up" with 3 left took one away and left 2): used up means none is left. The food leaves its shelf
       entirely and is on the shopping list once; taking one away is the − button on the food's page. */
    function binIt(id, from) { const it = find(from, id); if (!it) return; takeFrom(from, id, 99); addTo('list', Object.assign({}, it, { n: 1, pos: undefined })); save(); buzz(16); toast(t('toList', { f: nameOf(it) })); SFX.play('bin'); }
    function move(id, from, to, slot) {
        if (to === 'bin') { if (from === 'fridge' || from === 'cab') { binIt(id, from); return true; } if (from === 'bag') { takeFrom('bag', id, 99); save(); return true; } return false; }
        if (to !== 'fridge' && to !== 'cab') return false;
        placeAll();
        const want = slot == null || slot === '' ? null : +slot;
        if (from === to) {
            const it = find(to, id); if (!it || want == null || want === it.pos) return false;
            const o = at(to, want); if (o) o.pos = it.pos; it.pos = want; save(); SFX.play('put'); return true;
        }
        let it = null;
        if (from === 'bag') { it = find('bag', id); if (!it) return false; takeFrom('bag', id, it.n); }
        else if (from === 'fridge' || from === 'cab') { it = find(from, id); if (!it) return false; takeFrom(from, id, it.n); }
        else return false;
        const had = find(to, it.id);
        addTo(to, Object.assign({}, it, { pos: undefined }));
        if (!had) { const x = find(to, it.id); if (x) x.pos = freeSpot(to, want); }
        save(); buzz(10); SFX.play(to === 'fridge' ? 'glass' : 'put'); return true;
    }
    function zoneAt(x, y) { for (const e of D.elementsFromPoint(x, y)) { const z = e.closest && e.closest('[data-drop]'); if (z && ov.contains(z)) return z; } return null; }
    function onDown(e) {
        if (swDown(e)) return;
        const it = e.target.closest && e.target.closest('[data-kg-it]'); if (!it || !ov.contains(it)) return;
        const zone = it.dataset.zone; if (zone !== 'fridge' && zone !== 'cab' && zone !== 'bag') return;
        drag = { it, id: it.dataset.kgIt, from: zone, x0: e.clientX, y0: e.clientY, on: false, ghost: null, over: null, pid: e.pointerId };
    }
    function onMove(e) {
        if (swMove(e)) return;
        if (!drag || e.pointerId !== drag.pid) return;
        const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.on) {
            if (Math.hypot(dx, dy) < 8) return;
            drag.on = true; SFX.play('pop'); const g = D.createElement('div'); g.className = 'kg-ghost'; const fe = drag.it.querySelectorAll('.kg-fe'); g.innerHTML = fe.length ? fe[fe.length - 1].innerHTML : ''; ov.appendChild(g); drag.ghost = g; drag.it.classList.add('kg-lift'); ov.classList.add('kg-dragging');
            try { drag.it.setPointerCapture(e.pointerId); } catch (x) { }
        }
        e.preventDefault();
        drag.ghost.style.transform = 'translate(' + (e.clientX - 36) + 'px,' + (e.clientY - 46) + 'px)';
        const z = zoneAt(e.clientX, e.clientY);
        if (z !== drag.over) { if (drag.over) drag.over.classList.remove('kg-over'); drag.over = z; if (z) { z.classList.add('kg-over'); buzz(4); } }
    }
    function onUp(e) {
        if (swUp(e)) return;
        if (!drag || e.pointerId !== drag.pid) return;
        const d = drag; drag = null; ov.classList.remove('kg-dragging');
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
            el.style.visibility = 'hidden'; fly(el, dest, art(it), () => { move(id, 'bag', to, spot); paint(); if (!st.bag.length) toast(t('allAwayDone')); }); return;
        }
        if (zone === 'add') {
            /* adding by hand: straight onto its shelf, the number on the picture counts up */
            const k = id, to = (CAT[k] && CAT[k].at) === 'c' ? 'cab' : 'fridge'; if (!CAT[k]) return;
            addTo(to, { k, name: '', n: 1, price: lastPriceK(k) }); shopped(); placeAll(); save(); dirty = true; buzz(8); SFX.play('put');
            markAdded(el, k); const aq = ov.querySelector('.kg-addq'); if (aq && aq.value.trim()) aq.dataset.used = '1'; el.classList.remove('kg-pop2'); void el.offsetWidth; el.classList.add('kg-pop2');
            toast(t(to === 'cab' ? 'nowCab' : 'nowFridge', { f: catName(k) })); return;
        }
        if (zone === 'market') {
            const k = id;
            if (st.shop) { flow = { mode: 'buy', k, shop: st.shop, prods: [], n: 1, price: null }; prodsLoad(st.shop, k); openSheet('prods'); return; }
            putInBasket({ k, name: '', n: 1, price: lastPriceK(k) }, el); return;
        }
        if (zone === 'fridge' || zone === 'cab') { SFX.play('pop'); openItem(zone, id); }
    }
    const lastPriceK = k => { for (let b = st.buys.length - 1; b >= 0; b--) for (const i of st.buys[b].items) if (i.k === k && i.price > 0) return i.price; return 0; };
    function putInBasket(it, fromEl) {
        addTo('bag', it); SFX.play('till'); fresh.push({ k: it.k, name: it.name || '', n: it.n || 1, price: +it.price || 0, shop: it.shop || '' }); save(); buzz(8);
        const upd = () => { const c = ov.querySelector('[data-cart] b'), n = st.bag.reduce((a, x) => a + x.n, 0); if (c) { c.textContent = n; c.hidden = !n; } const s = ov.querySelector('.kg-carts'); if (s) s.textContent = n + ' ' + t('inBasket'); const g = ov.querySelector('.kg-cart .kg-go'); if (g) g.disabled = !n; };
        if (fromEl) fly(fromEl, ov.querySelector('[data-cart]'), art(it), upd); else upd();
    }
    function takeHome() {
        const by = {}; for (const f of fresh) (by[f.shop] = by[f.shop] || []).push(f);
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
        if (a === 'market' || a === 'cook' || a === 'challenge') { SFX.play('pop'); go(a); return; }
        if (a === 'chalback') { const sh2 = ov.querySelector('#cwkPane .cwk-sheet'); if (sh2) { const x = sh2.querySelector('[data-cwk="close"]'); if (x) x.click(); return; } go(ck && ck.stage !== 'pick' ? 'cook' : 'kitchen'); return; }
        if (a === 'recipes') { stopHeat(); ck = { stage: 'pick' }; shut(); paint(); return; }
        if (a === 'shut') { if (ck && ck.stage === 'plate') { ck = { stage: 'pick' }; shut(); paint(); return; } flow = null; shut(); if (dirty) { dirty = false; paint(); } return; }
        /* 24 Dec 2026: the receipt page goes back to the page it was opened from (Add food, Spending), one step */
        if (a === 'receipt') { rcFrom = sheet === 'add' ? 'add' : sheet === 'spend' ? 'spend' : ''; openSheet('receipt'); return; }
        if (a === 'scan') { try { W.LowiDex.scan('live'); } catch (x) { console.error(x); } return; }
        if (a === 'add') { flow = null; openSheet('add'); return; }
        if (a === 'addown') { const r = addTyped(sh); if (r) toast(t(r.to === 'cab' ? 'nowCab' : 'nowFridge', { f: r.name })); return; }
        /* Done on Add food: text still in the field is a food the person meant to add; it is added and the note says so */
        if (a === 'adddone') { const r = addTyped(sh, true); flow = null; shut(); if (dirty) { dirty = false; paint(); } if (r) toast(t(r.to === 'cab' ? 'nowCab' : 'nowFridge', { f: r.name })); return; }
        if (a === 'allaway') { placeAll(); for (const it of st.bag.slice()) move(it.id, 'bag', where(it) === 'c' ? 'cab' : 'fridge'); paint(); toast(t('allAwayDone')); return; }
        if (a === 'rcgo') { const ta = ov.querySelector('.kg-ta'), v = ta ? ta.value.trim() : ''; if (v) readReceipts({ text: v }); else if (ta) ta.focus(); return; }
        if (a === 'rcput') { putReceipts(); return; }
        /* market and products */
        if (a === 'mshop') { st.shop = b.dataset.s || ''; save(); paint(); return; }
        if (a === 'takehome') { SFX.play('fridge'); takeHome(); return; }
        if (a === 'prods') { openSheet('prods'); return; }
        if (a === 'prod') { flow.p = +b.dataset.p; flow.n = 1; flow.price = null; openSheet('prod'); return; }
        if (a === 'qm' || a === 'qp') { const pr = sh.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); flow.n = Math.max(1, Math.min(99, flow.n + (a === 'qp' ? 1 : -1))); openSheet(sheet, { keepScroll: true }); return; }
        if (a === 'pbuy') { const pr = sh.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); const p = flow.prods[flow.p]; putInBasket({ k: flow.k, name: p.name, img: p.img, price: flow.price || 0, shop: shopName(flow.shop), n: flow.n }); const nm = p.name; flow = null; shut(); paint(); toast(t('inBasketT', { f: nm })); return; }
        if (a === 'plain') { const k = flow.k; flow = null; shut(); putInBasket({ k, name: '', n: 1, price: lastPriceK(k) }); paint(); toast(t('inBasketT', { f: catName(k) })); return; }
        if (a === 'psh') { const p = flow.prods[flow.p]; shareProd(p.name, [p.brand, p.size, shopName(flow.shop)].filter(Boolean).join(' · '), p.img); return; }
        if (a === 'lshop') { flow.shop = b.dataset.s; prodsLoad(flow.shop, flow.k); openSheet('prods'); return; }
        if (a === 'plink') { const x = find(flow.zone, flow.id), p = flow.prods[flow.p]; if (x && p) { x.img = p.img || x.img; x.pname = p.name; if (!x.shop) x.shop = shopName(flow.shop); save(); } flow = { zone: flow.zone, id: flow.id, sug: null }; paint(); openSheet('item'); return; }
        /* a food from the fridge or the pantry */
        if (a === 'item') { flow = { zone: flow.zone, id: flow.id, sug: null }; openSheet('item'); return; }
        if (a === 'sugok') { const x = find(flow.zone, flow.id); if (x && flow.sug) { x.img = flow.sug.img; x.pname = flow.sug.name; save(); } flow.sug = null; openSheet('item'); return; }
        if (a === 'pickp') { const x = find(flow.zone, flow.id); if (!x || !x.k) return; flow = { mode: 'link', zone: flow.zone, id: flow.id, k: x.k, shop: shopId(x.shop) || st.shop || 'lidl', prods: [], n: 1 }; prodsLoad(flow.shop, flow.k); openSheet('prods'); return; }
        if (a === 'ish') { const x = find(flow.zone, flow.id); if (x) shareProd(x.pname || nameOf(x), [x.shop, x.price ? eur(x.price) : ''].filter(Boolean).join(' · '), x.img); return; }
        if (a === 'ibin') { const z = flow.zone, i = flow.id, x = find(z, i), nm = x ? nameOf(x) : ''; binIt(i, z); flow = null; shut(); dirty = false; paint(); if (nm) toast(t('toList', { f: nm })); return; }
        /* 24 Dec 2026: how many are left, the other shelf, and out of the kitchen without the shopping list */
        if (a === 'iqm' || a === 'iqp') { const x = find(flow.zone, flow.id); if (x) { x.n = Math.max(1, Math.min(99, x.n + (a === 'iqp' ? 1 : -1))); save(); dirty = true; buzz(6); } openSheet('item', { keepScroll: true }); return; }
        if (a === 'imove') { const z = flow.zone, to = z === 'fridge' ? 'cab' : 'fridge', x = find(z, flow.id), nm = x ? nameOf(x) : ''; if (x && move(flow.id, z, to)) { flow = null; shut(); paint(); toast(t(to === 'cab' ? 'nowCab' : 'nowFridge', { f: nm })); } return; }
        if (a === 'irm') { const x = find(flow.zone, flow.id), nm = x ? nameOf(x) : ''; takeFrom(flow.zone, flow.id, 999); save(); buzz(12); flow = null; shut(); paint(); if (nm) toast(t('removed', { f: nm })); return; }
        /* list and spending */
        if (a === 'sper') { setPer(b.dataset.v); SFX.play('click'); buzz(6); paintPill(); openSheet('spend', { keepScroll: true }); return; }
        if (a === 'list' || a === 'spend') { selMode = false; sel = new Set(); flow = null; openSheet(a); return; }
        /* 24 Dec 2026: "Bought" puts it straight on its shelf and says where (before: into a basket that had to be emptied by hand) */
        if (a === 'bought') { const x = find('list', id); if (x) { const to = where(x) === 'c' ? 'cab' : 'fridge', nm = nameOf(x); takeFrom('list', id, x.n); addTo(to, Object.assign({}, x, { pos: undefined })); shopped(); placeAll(); save(); buzz(10); SFX.play(to === 'fridge' ? 'glass' : 'put'); paint(); openSheet('list'); toast(t(to === 'cab' ? 'nowCab' : 'nowFridge', { f: nm })); return; } paint(); openSheet('list'); return; }
        if (a === 'unlist') { takeFrom('list', id, 99); save(); paint(); openSheet('list'); return; }
        if (a === 'share') { shareText(t('listT') + ':\n' + st.list.map(x => '• ' + nameOf(x) + (x.n > 1 ? ' × ' + x.n : '')).join('\n')); return; }
        if (a === 'sharesp') { const sp = spending(); shareText(t('regular') + '\n\n' + sp.rows.filter(r => r.known).map(r => r.name + ': ' + eur(r.price) + ' · ' + t('colW') + ' ' + eur(r.week) + ' · ' + t('colM') + ' ' + eur(r.month) + ' · ' + t('colY') + ' ' + eur(r.year)).join('\n') + '\n\n' + t('colW') + ': ' + eur(sp.tot.week) + '\n' + t('colM') + ': ' + eur(sp.tot.month) + '\n' + t('colY') + ': ' + eur(sp.tot.year)); return; }
        if (a === 'sprow') { startEdit(id); return; }
        if (a === 'fauto') { flow.freq = null; keepPrice(); openSheet('sped', { keepScroll: true }); return; }
        if (a === 'fm' || a === 'fp') { keepPrice(); const f = flow.freq || { n: 0, per: 'w' }; f.n = Math.max(0, Math.min(99, f.n + (a === 'fp' ? 1 : -1))); flow.freq = f.n ? f : null; openSheet('sped', { keepScroll: true }); return; }
        if (a === 'fper') { keepPrice(); flow.freq = { n: (flow.freq && flow.freq.n) || 1, per: b.dataset.v }; openSheet('sped', { keepScroll: true }); return; }
        if (a === 'lm' || a === 'lp' || a === 'ldel') { keepPrice(); const L = lineOf(b.dataset.b, +b.dataset.i); if (L) { if (a === 'ldel' || (a === 'lm' && L.it.n <= 1)) dropLine(b.dataset.b, +b.dataset.i); else L.it.n = Math.max(1, Math.min(99, L.it.n + (a === 'lp' ? 1 : -1))); save(); paintPill(); } if (buyLines(flow.id).length) openSheet('sped', { keepScroll: true }); else { delete st.freq[flow.id]; st.nospend[flow.id] = 1; save(); flow = null; openSheet('spend'); } return; }
        if (a === 'spsave') { saveEdit(); return; }
        if (a === 'spadd') { flow = { name: '', price: 0, n: 1, shop: shopName(st.shop) || '' }; openSheet('spadd'); setTimeout(() => { const i = ov && ov.querySelector('.kg-an'); if (i) i.focus(); }, 80); return; }
        if (a === 'anshop') { const pr = sh.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); flow.shop = b.dataset.s; openSheet('spadd', { keepScroll: true }); return; }
        if (a === 'ansave') { const pr = sh.querySelector('.kg-price'); if (pr) flow.price = money(pr.value); const nm = String(flow.name || '').trim(); if (!nm) { const i = sh.querySelector('.kg-an'); if (i) i.focus(); return; } const k = keyOf(nm), id = idOf(k, canon(k, nm)); delete st.nospend[id]; record([{ k, name: nm, n: flow.n, price: flow.price }], flow.shop, Date.now(), true); save(); SFX.play('till'); flow = null; openSheet('spend'); paintPill(); toast(t('savedT', { f: nm })); return; }
        if (a === 'spdel') { for (const l of buyLines(flow.id).reverse()) dropLine(l.b, l.i); delete st.freq[flow.id]; st.nospend[flow.id] = 1; save(); flow = null; openSheet('spend'); paintPill(); return; }
        /* cooking */
        if (a === 'rec') { const vr = b.dataset.id; if (/^vr:/.test(vr) && W.LowiVideoRecipes && W.LowiVideoRecipes.open(vr, startRecipe)) return; startRecipe(vr); return; }
        if (a === 'ing') { const i = +b.dataset.i; if (ck && ck.stage === 'prep' && ck.ings[i] && !ck.ings[i].done) { ck.cur = i; SFX.play('pop'); paint(); } return; }
        if (a === 'misslist') { missToList(); return; }
        if (a === 'act') { if (Date.now() - holdEnd > 450) prepAct(); return; }
        if (a === 'appl') { useAppl(b.dataset.a); return; }
        if (a === 'selon') { selMode = true; sel = new Set(); openSheet('spend', { keepScroll: true }); return; }
        if (a === 'seloff') { selMode = false; sel = new Set(); openSheet('spend', { keepScroll: true }); return; }
        if (a === 'sptick') { if (sel.has(id)) sel.delete(id); else sel.add(id); SFX.play('click'); openSheet('spend', { keepScroll: true }); return; }
        if (a === 'selall') { const rows = spending().rows; if (rows.length && rows.every(r => sel.has(r.id))) sel = new Set(); else sel = new Set(rows.map(r => r.id)); openSheet('spend', { keepScroll: true }); return; }
        if (a === 'seldel') { if (!sel.size) return; const n = sel.size; delProducts([...sel]); SFX.play('bin'); toast(t('nDeleted', { n })); sel = new Set(); selMode = false; openSheet('spend'); paintPill(); return; }
        if (a === 'heat') { heat(); return; }
        if (a === 'stir') { stir(); return; }
        if (a === 'off') { offHeat(); return; }
        if (a === 'toss') { toss(); return; }
        if (a === 'newdish') { ck = { stage: 'pick' }; shut(); paint(); return; }
        if (a === 'ate') { ate(); return; }
    }
    function keepPrice() { const pr = ov.querySelector('.kg-s-sped .kg-price'); if (pr && flow) flow.price = money(pr.value); }

    function open() {
        if (ov) return true;
        st = load(); placeAll(); save(); scene = 'kitchen'; ck = null; fresh = [];
        ov = D.createElement('div'); ov.id = 'kgOv'; ov.className = 'kg'; ov.setAttribute('data-ld-door', 'kitchen'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('title')); ov.setAttribute('lang', ['en', 'de', 'es'][li()]);
        D.body.appendChild(ov); paint();
        ov.addEventListener('click', onClick);
        ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove, { passive: false }); ov.addEventListener('pointerup', onUp); ov.addEventListener('pointercancel', onUp);
        D.documentElement.classList.add('kg-on');
        return true;
    }
    /* 9 Dec 2026 (LS-NO-POPUPS-2, Emmanuel: "the back buttons don't work"): the kitchen and its sheets are pages, and Escape / the
       phone's Back (back-swipe.js sends Escape to the layer on top) step back one page, exactly like the Back top left: an open sheet
       first (its own ‹), then a scene back to the kitchen, then out. Before, nothing listened: the phone's Back left the app. */
    function stepBack() {
        if (!ov) return;
        const sh = ov.querySelector('.kg-sheet:not([hidden])');
        if (sh) { const b = sh.querySelector('.kg-sh-h .kg-bk2') || sh.querySelector('[data-kg="shut"]'); if (b) b.click(); else { flow = null; shut(); } return; }
        const hb = ov.querySelector('.kg-hud .kg-x'); if (hb) { hb.click(); return; }
        close();
    }
    function onKey(e) {
        if (!ov || e.key !== 'Escape' || e.defaultPrevented) return;
        /* a layer opened over the kitchen (the scanner, a page) closes on its own first */
        try { const B = W.LowiBackSwipe, top = B && B.topLayer ? B.topLayer() : null; if (top && !ov.contains(top) && top !== ov) return; } catch (x) { }
        /* 24 Dec 2026: inside the room (embedded) the front page is the room itself: Back there belongs to the room's frame, the kitchen
           must not close itself and leave an empty room */
        if (ov.hasAttribute('data-w3emb') && scene === 'kitchen' && !ov.querySelector('.kg-sheet:not([hidden])')) return;
        e.preventDefault(); e.stopPropagation(); stepBack();
        /* tell back-swipe.js this back did something (closing a sheet changes no open marker it counts), or it went on and left the app */
        if (ov) ov.setAttribute('data-back-step', String(++backN));
    }
    let backN = 0;
    try { D.addEventListener('keydown', onKey); } catch (e) { }
    function close() { if (!ov) return; proofCall('sheetChange', null, ''); chalOff(); stopHeat(); ov.remove(); ov = null; sheet = ''; ck = null; flow = null; D.documentElement.classList.remove('kg-on'); }
    try { D.addEventListener('visibilitychange', () => { if (D.hidden && ck && ck.on) { stopHeat(); if (ov) paint(); } }); } catch (e) { }
    function openChallenge() { open(); go('challenge'); return true; }
    W.LowiKitchen = { perPick, setPer, open, close, openChallenge, isOpen: () => !!ov, state: () => JSON.parse(JSON.stringify(st)), rate, CAT, AISLES, ART, move, keyOf, ingKey, parseLocal, spending, productsFor, guess, _plateOf: plateOf, _art: art, _pack: pack, _cook: () => ck && JSON.parse(JSON.stringify(ck)), _reload: () => { st = load(); placeAll(); },
        /* 11 Dec redesign: the Shopping widget works the list in place (add, bought, remove) */
        listAdd: name => { const n = String(name || '').trim().slice(0, 70); if (!n) return false; addTo('list', { k: '', name: n, n: 1 }); save(); return true; },
        listBought: id => { const x = find('list', id); if (!x) return false; takeFrom('list', id, x.n); addTo('bag', x); shopped(); save(); return true; },
        listRemove: id => { takeFrom('list', id, 999); save(); return true; },
        nameOf, emojiOf: k => (CAT[k] && CAT[k].e) || '',
        /* 19 Dec 2026, the weekly check (kitchen-proof.js): its sheets open in the kitchen's own sheet (so Back is the kitchen's one step),
           its picture is read by the kitchen's own reader, and what was bought goes into the same baskets and the same shopping list */
        sheet: kind => { if (!ov) return false; if (scene !== 'kitchen') go('kitchen'); flow = null; if (kind) openSheet(String(kind)); else shut(); return true; },
        repaint: () => { if (ov) paint(); }, say: m => toast(m), icon: n => IC[n] || '',
        /* 24 Dec 2026: the front page as markup, without a screen (tests read it; nothing is saved by asking) */
        frontHTML: () => kitchenHTML(),
        readPhotos: (files, o) => { if (!ov || !files || !files.length) return false; o = o || {}; readReceipts({ files: [].slice.call(files), action: o.action, busy: o.busy, title: o.title, hint: o.hint, onFail: o.onFail, onPut: o.onPut }); return true; },
        putKeys: keys => { let n = 0; for (const k of (keys || [])) if (CAT[k]) { addTo('bag', { k, name: '', n: 1 }); n++; } if (n) { shopped(n); save(); if (ov) paint(); } return n; },
        listAddKeys: keys => { let n = 0; for (const k of (keys || [])) if (CAT[k] && !st.list.some(x => x.k === k)) { addTo('list', { k, name: '', n: 1 }); n++; } if (n) { save(); if (ov) paint(); } return n; },
        /* what the check brought home is no longer to buy: the plain entries (a food, no product name) of the shopping list that are in the kitchen now go */
        listDropHave: () => { const have = {}; for (const z of ['fridge', 'cab', 'bag']) for (const it of st[z]) if (it.k) have[it.k] = 1; const n0 = st.list.length; st.list = st.list.filter(x => !(x.k && !x.name && have[x.k])); const n = n0 - st.list.length; if (n) { save(); if (ov) paint(); } return n; },
        artOf: k => (CAT[k] ? art({ k, name: '' }) : ''), catName };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
