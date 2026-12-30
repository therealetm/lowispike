/* Oct 26 2026 (MAYA-HANDOFF 0.34, Emmanuel's iPad screenshot): the cart chips in Give a hand said "Lettuce, Lean beef mince,
   Smoked paprika" in the German app. Shopping-list and cart names come from recipe cards, many written in English.
   name(n, lang) shows a grocery name in the app language: a whole-name match in any of EN / DE / ES gives that food's
   name in lang. A name it doesn't know stays exactly as the person typed it (never a wrong guess). Pure, no DOM. */
/* Nov 5 2026 (owner screenshots: basket said "Courgette" while Monday's dinner was a "zucchini burger"): English names follow
   the recipes' own words (Zucchini, Scallions, Shrimp, Eggplant); the British names stay as aliases, so both still match. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LowiFoodNames = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    /* [en, de, es, ...more spellings that mean the same food] */
    const ROWS = [
        // vegetables + salad
        ['Lettuce', 'Kopfsalat', 'Lechuga', 'salad lettuce', 'Salat', 'iceberg lettuce', 'Eisbergsalat', 'romaine lettuce', 'Romanasalat'],
        ['Mixed salad', 'Gemischter Salat', 'Ensalada mixta', 'salad mix', 'Salatmischung', 'mixed greens'],
        ['Rocket', 'Rucola', 'Rúcula', 'arugula'],
        ['Spinach', 'Spinat', 'Espinacas', 'baby spinach', 'Babyspinat', 'espinaca'],
        ['Kale', 'Grünkohl', 'Kale', 'col rizada'],
        ['Cucumber', 'Gurke', 'Pepino', 'Salatgurke'],
        ['Tomatoes', 'Tomaten', 'Tomates', 'tomato', 'Tomate'],
        ['Cherry tomatoes', 'Cherrytomaten', 'Tomates cherry', 'cherry tomato', 'Kirschtomaten'],
        ['Chopped tomatoes', 'Gehackte Tomaten', 'Tomate troceado', 'tinned tomatoes', 'canned tomatoes', 'diced tomatoes', 'Dosentomaten'],
        ['Bell pepper', 'Paprika', 'Pimiento', 'bell peppers', 'red pepper', 'red bell pepper', 'rote Paprika', 'pimiento rojo', 'green pepper', 'grüne Paprika', 'pimiento verde', 'peppers', 'Paprikaschoten'],
        ['Onion', 'Zwiebel', 'Cebolla', 'onions', 'Zwiebeln', 'cebollas', 'yellow onion', 'brown onion'],
        ['Red onion', 'Rote Zwiebel', 'Cebolla morada', 'red onions', 'rote Zwiebeln', 'cebolla roja'],
        ['Scallions', 'Frühlingszwiebeln', 'Cebolletas', 'scallion', 'spring onions', 'spring onion', 'green onions', 'Lauchzwiebeln', 'Frühlingszwiebel'],
        ['Garlic', 'Knoblauch', 'Ajo', 'garlic cloves', 'Knoblauchzehen', 'dientes de ajo', 'ajos'],
        ['Ginger', 'Ingwer', 'Jengibre', 'fresh ginger'],
        ['Broccoli', 'Brokkoli', 'Brócoli', 'brocoli'],
        ['Cauliflower', 'Blumenkohl', 'Coliflor'],
        ['Zucchini', 'Zucchini', 'Calabacín', 'courgette', 'courgettes', 'calabacin'],
        ['Eggplant', 'Aubergine', 'Berenjena', 'aubergine', 'eggplants'],
        ['Mushrooms', 'Champignons', 'Champiñones', 'mushroom', 'Pilze', 'setas'],
        ['Carrots', 'Karotten', 'Zanahorias', 'carrot', 'Möhren', 'Karotte', 'zanahoria'],
        ['Celery', 'Staudensellerie', 'Apio', 'Sellerie'],
        ['Leek', 'Lauch', 'Puerro', 'Porree'],
        ['Green beans', 'Grüne Bohnen', 'Judías verdes', 'Bohnen grün'],
        ['Asparagus', 'Spargel', 'Espárragos', 'green asparagus', 'grüner Spargel'],
        ['Cabbage', 'Kohl', 'Col', 'white cabbage', 'Weißkohl', 'repollo'],
        ['Red cabbage', 'Rotkohl', 'Lombarda', 'Blaukraut'],
        ['Brussels sprouts', 'Rosenkohl', 'Coles de Bruselas'],
        ['Avocado', 'Avocado', 'Aguacate', 'avocados'],
        ['Radishes', 'Radieschen', 'Rábanos', 'radish'],
        ['Fennel', 'Fenchel', 'Hinojo'],
        ['Pak choi', 'Pak Choi', 'Pak choi', 'bok choy'],
        ['Sauerkraut', 'Sauerkraut', 'Chucrut'],
        ['Olives', 'Oliven', 'Aceitunas', 'black olives', 'green olives'],
        ['Pickles', 'Gewürzgurken', 'Pepinillos', 'gherkins'],
        ['Jalapeños', 'Jalapeños', 'Jalapeños', 'jalapenos', 'jalapeño'],
        ['Chilli', 'Chili', 'Guindilla', 'chili', 'chili pepper', 'red chilli', 'Chilischote', 'chile'],
        ['Sweet potato', 'Süßkartoffel', 'Boniato', 'sweet potatoes', 'Süßkartoffeln', 'batata'],
        ['Potatoes', 'Kartoffeln', 'Patatas', 'potato', 'Kartoffel', 'patata'],
        ['Lemon', 'Zitrone', 'Limón', 'lemons', 'Zitronen'],
        ['Lime', 'Limette', 'Lima', 'limes', 'Limetten'],
        // herbs + spices
        ['Fresh herbs', 'Frische Kräuter', 'Hierbas frescas', 'herbs', 'Kräuter'],
        ['Parsley', 'Petersilie', 'Perejil', 'fresh parsley'],
        ['Basil', 'Basilikum', 'Albahaca', 'fresh basil'],
        ['Coriander', 'Koriander', 'Cilantro', 'cilantro', 'fresh coriander'],
        ['Dill', 'Dill', 'Eneldo'],
        ['Chives', 'Schnittlauch', 'Cebollino'],
        ['Mint', 'Minze', 'Menta', 'fresh mint'],
        ['Oregano', 'Oregano', 'Orégano', 'dried oregano', 'getrockneter Oregano', 'oregano seco'],
        ['Thyme', 'Thymian', 'Tomillo', 'dried thyme'],
        ['Rosemary', 'Rosmarin', 'Romero'],
        ['Bay leaves', 'Lorbeerblätter', 'Hojas de laurel', 'bay leaf', 'Lorbeerblatt'],
        ['Paprika', 'Paprikapulver', 'Pimentón', 'paprika powder', 'sweet paprika', 'Paprika edelsüß'],
        ['Smoked paprika', 'Geräuchertes Paprikapulver', 'Pimentón ahumado', 'Paprika geräuchert', 'smoked paprika powder'],
        ['Cumin', 'Kreuzkümmel', 'Comino', 'ground cumin', 'comino molido'],
        ['Turmeric', 'Kurkuma', 'Cúrcuma', 'ground turmeric'],
        ['Chilli powder', 'Chilipulver', 'Chile en polvo', 'chili powder', 'chili flakes', 'chilli flakes', 'Chiliflocken'],
        ['Curry powder', 'Currypulver', 'Curry en polvo'],
        ['Black pepper', 'Schwarzer Pfeffer', 'Pimienta negra', 'pepper', 'Pfeffer', 'pimienta', 'ground black pepper'],
        ['Salt', 'Salz', 'Sal', 'sea salt', 'Meersalz', 'sal marina'],
        ['Cinnamon', 'Zimt', 'Canela', 'ground cinnamon'],
        ['Nutmeg', 'Muskatnuss', 'Nuez moscada', 'Muskat'],
        ['Garlic powder', 'Knoblauchpulver', 'Ajo en polvo'],
        ['Onion powder', 'Zwiebelpulver', 'Cebolla en polvo'],
        ['Italian herbs', 'Italienische Kräuter', 'Hierbas italianas', 'Italian seasoning', 'Kräuter der Provence', 'herbes de Provence'],
        // sauces, oils, condiments
        ['No-sugar salsa', 'Salsa ohne Zucker', 'Salsa sin azúcar', 'sugar-free salsa', 'zuckerfreie Salsa', 'no sugar salsa'],
        ['Salsa', 'Salsa', 'Salsa', 'tomato salsa', 'Tomatensalsa', 'salsa de tomate fresca'],
        ['Olive oil', 'Olivenöl', 'Aceite de oliva', 'extra virgin olive oil', 'natives Olivenöl extra', 'aceite de oliva virgen extra'],
        ['Rapeseed oil', 'Rapsöl', 'Aceite de colza', 'canola oil'],
        ['Butter', 'Butter', 'Mantequilla'],
        ['Vinegar', 'Essig', 'Vinagre'],
        ['Mustard', 'Senf', 'Mostaza', 'Dijon mustard', 'Dijon-Senf'],
        ['Soy sauce', 'Sojasauce', 'Salsa de soja', 'Sojasoße'],
        ['Tomato paste', 'Tomatenmark', 'Concentrado de tomate', 'tomato purée', 'tomate concentrado'],
        ['Passata', 'Passierte Tomaten', 'Tomate triturado', 'tomato passata'],
        ['Pesto', 'Pesto', 'Pesto', 'basil pesto'],
        ['Hummus', 'Hummus', 'Hummus', 'houmous'],
        ['Mayonnaise', 'Mayonnaise', 'Mayonesa', 'mayo'],
        // protein
        ['Eggs', 'Eier', 'Huevos', 'egg', 'Ei', 'huevo', 'free-range eggs', 'Freilandeier'],
        ['Lean beef mince', 'Mageres Rinderhack', 'Carne picada de ternera magra', 'lean ground beef', 'lean minced beef', 'mageres Rinderhackfleisch'],
        ['Beef mince', 'Rinderhack', 'Carne picada de ternera', 'ground beef', 'minced beef', 'Rinderhackfleisch', 'Hackfleisch'],
        ['Chicken breast', 'Hähnchenbrust', 'Pechuga de pollo', 'chicken breasts', 'Hühnerbrust', 'chicken breast fillet', 'Hähnchenbrustfilet'],
        ['Chicken thighs', 'Hähnchenschenkel', 'Muslos de pollo', 'chicken thigh'],
        ['Turkey breast', 'Putenbrust', 'Pechuga de pavo', 'turkey'],
        ['Turkey mince', 'Putenhack', 'Carne picada de pavo', 'ground turkey'],
        ['Steak', 'Steak', 'Filete', 'beef steak', 'Rindersteak'],
        ['Salmon', 'Lachs', 'Salmón', 'salmon fillet', 'Lachsfilet'],
        ['Tuna', 'Thunfisch', 'Atún', 'canned tuna', 'tinned tuna', 'Thunfisch in der Dose'],
        ['Cod', 'Kabeljau', 'Bacalao', 'cod fillet'],
        ['Shrimp', 'Garnelen', 'Gambas', 'prawns', 'prawn', 'Shrimps', 'langostinos'],
        ['Sardines', 'Sardinen', 'Sardinas'],
        ['Tofu', 'Tofu', 'Tofu', 'firm tofu'],
        ['Tempeh', 'Tempeh', 'Tempeh'],
        ['Bacon', 'Speck', 'Beicon', 'Bacon', 'bacon'],
        ['Ham', 'Schinken', 'Jamón', 'cooked ham', 'Kochschinken'],
        // dairy
        ['Greek yogurt', 'Griechischer Joghurt', 'Yogur griego', 'greek yoghurt', 'Greek-style yogurt', 'yogur natural griego'],
        ['Natural yogurt', 'Naturjoghurt', 'Yogur natural', 'plain yogurt', 'yogurt', 'Joghurt', 'yogur'],
        ['Quark', 'Magerquark', 'Queso quark', 'low-fat quark', 'Quark'],
        ['Cottage cheese', 'Hüttenkäse', 'Requesón', 'körniger Frischkäse'],
        ['Cream cheese', 'Frischkäse', 'Queso crema'],
        ['Feta', 'Feta', 'Queso feta', 'feta cheese', 'Schafskäse'],
        ['Mozzarella', 'Mozzarella', 'Mozzarella'],
        ['Parmesan', 'Parmesan', 'Parmesano', 'grated parmesan'],
        ['Cheddar', 'Cheddar', 'Cheddar', 'cheddar cheese', 'grated cheddar'],
        ['Grated cheese', 'Geriebener Käse', 'Queso rallado', 'shredded cheese', 'Reibekäse'],
        ['Cheese', 'Käse', 'Queso'],
        ['Milk', 'Milch', 'Leche', 'whole milk', 'Vollmilch'],
        ['Cream', 'Sahne', 'Nata', 'double cream', 'heavy cream', 'Schlagsahne', 'nata para montar'],
        ['Sour cream', 'Saure Sahne', 'Nata agria', 'Schmand'],
        ['Crème fraîche', 'Crème fraîche', 'Crème fraîche', 'creme fraiche'],
        ['Unsweetened almond milk', 'Ungesüßte Mandelmilch', 'Bebida de almendra sin azúcar', 'almond milk', 'Mandelmilch'],
        // legumes, nuts, seeds
        ['Chickpeas', 'Kichererbsen', 'Garbanzos', 'chickpea'],
        ['Lentils', 'Linsen', 'Lentejas', 'red lentils', 'rote Linsen'],
        ['Black beans', 'Schwarze Bohnen', 'Frijoles negros', 'alubias negras'],
        ['Kidney beans', 'Kidneybohnen', 'Alubias rojas', 'red kidney beans'],
        ['White beans', 'Weiße Bohnen', 'Alubias blancas', 'cannellini beans'],
        ['Almonds', 'Mandeln', 'Almendras', 'almond'],
        ['Walnuts', 'Walnüsse', 'Nueces', 'walnut'],
        ['Mixed nuts', 'Gemischte Nüsse', 'Frutos secos', 'nuts', 'Nüsse', 'Nussmischung'],
        ['Peanut butter', 'Erdnussbutter', 'Crema de cacahuete', 'Erdnussmus'],
        ['Chia seeds', 'Chiasamen', 'Semillas de chía', 'chia'],
        ['Flaxseeds', 'Leinsamen', 'Semillas de lino', 'linseed', 'flax seeds'],
        ['Pumpkin seeds', 'Kürbiskerne', 'Pipas de calabaza'],
        ['Sunflower seeds', 'Sonnenblumenkerne', 'Pipas de girasol'],
        // grains + carbs (the rating decides; names only)
        ['Tortilla wraps', 'Tortilla-Wraps', 'Tortillas de trigo', 'tortillas', 'wraps', 'Wraps', 'flour tortillas'],
        ['Low-carb wraps', 'Low-Carb-Wraps', 'Wraps bajos en carbohidratos', 'low carb wraps', 'low carb tortillas'],
        ['Rice', 'Reis', 'Arroz', 'white rice', 'weißer Reis', 'arroz blanco'],
        ['Brown rice', 'Vollkornreis', 'Arroz integral', 'Naturreis'],
        ['Pasta', 'Nudeln', 'Pasta', 'spaghetti', 'Spaghetti', 'espaguetis'],
        ['Wholegrain pasta', 'Vollkornnudeln', 'Pasta integral', 'whole wheat pasta', 'whole-grain pasta'],
        ['Bread', 'Brot', 'Pan', 'white bread', 'Weißbrot', 'pan blanco'],
        ['Wholegrain bread', 'Vollkornbrot', 'Pan integral', 'whole wheat bread', 'wholemeal bread'],
        ['Oats', 'Haferflocken', 'Copos de avena', 'rolled oats', 'porridge oats', 'avena'],
        ['Quinoa', 'Quinoa', 'Quinoa'],
        ['Flour', 'Mehl', 'Harina', 'plain flour', 'Weizenmehl'],
        ['Almond flour', 'Mandelmehl', 'Harina de almendra', 'ground almonds', 'gemahlene Mandeln'],
        ['Sugar', 'Zucker', 'Azúcar'],
        ['Honey', 'Honig', 'Miel'],
        // fruit
        ['Berries', 'Beeren', 'Frutos rojos', 'mixed berries', 'Beerenmischung'],
        ['Blueberries', 'Heidelbeeren', 'Arándanos', 'Blaubeeren', 'blueberry'],
        ['Raspberries', 'Himbeeren', 'Frambuesas'],
        ['Strawberries', 'Erdbeeren', 'Fresas'],
        ['Apples', 'Äpfel', 'Manzanas', 'apple', 'Apfel', 'manzana'],
        ['Bananas', 'Bananen', 'Plátanos', 'banana', 'Banane', 'plátano'],
        ['Oranges', 'Orangen', 'Naranjas', 'orange', 'Orange', 'naranja'],
        // drinks
        ['Sparkling water', 'Mineralwasser', 'Agua con gas', 'Sprudelwasser', 'mineral water', 'water', 'Wasser', 'agua'],
        ['Coffee', 'Kaffee', 'Café'],
        ['Tea', 'Tee', 'Té', 'green tea', 'grüner Tee', 'té verde']
    ];
    const COL = { en: 0, de: 1, es: 2 };
    const key = s => String(s == null ? '' : s).toLowerCase().normalize('NFC').replace(/[’'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const INDEX = new Map();
    ROWS.forEach((r, i) => r.forEach(s => { const k = key(s); if (k && !INDEX.has(k)) INDEX.set(k, i); }));
    /* words that mean different foods in different languages (EN paprika = the spice, DE Paprika = the vegetable) */
    const AMBIG = new Set(['paprika', 'pepper', 'peppers', 'chile', 'salat', 'water']);
    function find(n) {
        const k = key(n); if (!k || AMBIG.has(k)) return -1;
        if (INDEX.has(k)) return INDEX.get(k);
        /* English plurals and "fresh …" / "frische …" / "… fresco" only; anything else stays as typed */
        const tries = [k.replace(/es$/, ''), k.replace(/s$/, ''), k.replace(/^(fresh|frische[rn]?|organic|bio) /, ''), k.replace(/ (fresco|fresca|frescos|frescas)$/, '')];
        for (const t of tries) if (t && t !== k && INDEX.has(t)) return INDEX.get(t);
        return -1;
    }
    function name(n, lang) {
        const raw = String(n == null ? '' : n).trim();
        const i = find(raw); if (i < 0) return raw;
        const c = COL[String(lang || 'en').slice(0, 2).toLowerCase()];
        return c == null ? raw : ROWS[i][c];
    }
    /* the English name, for the food rating (its words are richest in English) when the typed name is not rated */
    function english(n) { const i = find(n); return i < 0 ? null : ROWS[i][0]; }
    /* ---- 30 Dec 2026 (a German reader saw "Toasted bread, 2 slices" on somebody's meal page): say(n, lang) also reads what a photo
       check writes: a known food with known words around it ("scrambled eggs with toasted sourdough bread"). Every single word has to be
       known, otherwise the name stays as it was written: never half a translation, never a guess. portion(p, lang) does the same
       for "2 slices" and "1 cup (150 g)". ---- */
    const PLATE = [   /* what stands on plates and never on a shopping list */
        ['Scrambled eggs', 'Rührei', 'Huevos revueltos', 'scrambled egg'], ['Fried eggs', 'Spiegeleier', 'Huevos fritos', 'fried egg', 'Spiegelei', 'huevo frito', 'sunny side up eggs'],
        ['Boiled eggs', 'Gekochte Eier', 'Huevos cocidos', 'boiled egg', 'hard boiled eggs', 'hard boiled egg', 'gekochtes Ei', 'soft boiled egg', 'huevo cocido'], ['Poached eggs', 'Pochierte Eier', 'Huevos escalfados', 'poached egg'],
        ['Omelette', 'Omelett', 'Tortilla francesa', 'omelet'], ['Toast', 'Toast', 'Tostada', 'tostadas', 'toasted bread', 'geröstetes Brot'], ['Sourdough bread', 'Sauerteigbrot', 'Pan de masa madre', 'sourdough'],
        ['Rye bread', 'Roggenbrot', 'Pan de centeno'], ['Baguette', 'Baguette', 'Baguette'], ['Bread roll', 'Brötchen', 'Panecillo', 'bread rolls', 'roll', 'Semmel', 'panecillos'], ['Burger bun', 'Burgerbrötchen', 'Pan de hamburguesa', 'bun', 'burger buns'],
        ['Pita bread', 'Pitabrot', 'Pan de pita', 'pita', 'flatbread', 'Fladenbrot'], ['Croissant', 'Croissant', 'Cruasán', 'croissants'], ['Pancakes', 'Pfannkuchen', 'Tortitas', 'pancake'], ['Waffles', 'Waffeln', 'Gofres', 'waffle'],
        ['Fries', 'Pommes', 'Patatas fritas', 'french fries', 'chips and fries', 'Pommes frites', 'papas fritas'], ['Potato wedges', 'Kartoffelspalten', 'Gajos de patata', 'wedges'], ['Mashed potatoes', 'Kartoffelpüree', 'Puré de patatas', 'mashed potato', 'Kartoffelbrei'],
        ['Hash browns', 'Kartoffelpuffer', 'Tortitas de patata', 'hash brown'], ['Noodles', 'Nudeln', 'Fideos', 'egg noodles'], ['Couscous', 'Couscous', 'Cuscús'], ['Bulgur', 'Bulgur', 'Bulgur'], ['Muesli', 'Müsli', 'Muesli'], ['Granola', 'Granola', 'Granola'],
        ['Cornflakes', 'Cornflakes', 'Copos de maíz', 'corn flakes'], ['Oatmeal', 'Haferbrei', 'Gachas de avena', 'porridge'], ['Corn', 'Mais', 'Maíz', 'sweetcorn', 'sweet corn', 'corn kernels'], ['Peas', 'Erbsen', 'Guisantes', 'green peas'],
        ['Pumpkin', 'Kürbis', 'Calabaza', 'squash', 'butternut squash'], ['Beetroot', 'Rote Bete', 'Remolacha', 'beet', 'beets'], ['Cauliflower rice', 'Blumenkohlreis', 'Arroz de coliflor'], ['Vegetables', 'Gemüse', 'Verduras', 'mixed vegetables', 'veggies', 'gemischtes Gemüse'],
        ['Side salad', 'Beilagensalat', 'Ensalada de guarnición'], ['Salad', 'Salat', 'Ensalada', 'green salad', 'grüner Salat', 'ensalada verde'], ['Salad leaves', 'Blattsalat', 'Hojas de lechuga', 'lettuce leaves'], ['Coleslaw', 'Krautsalat', 'Ensalada de col'],
        ['Chicken', 'Hähnchen', 'Pollo', 'Huhn'], ['Turkey', 'Pute', 'Pavo'], ['Beef', 'Rindfleisch', 'Ternera', 'Rind'], ['Beef patty', 'Rindfleisch-Patty', 'Medallón de ternera', 'patty', 'beef patties'], ['Pork', 'Schweinefleisch', 'Cerdo'], ['Lamb', 'Lamm', 'Cordero'],
        ['Meatballs', 'Hackbällchen', 'Albóndigas', 'meatball'], ['Sausage', 'Wurst', 'Salchicha', 'sausages', 'Würstchen', 'salchichas'], ['Salami', 'Salami', 'Salami'], ['Schnitzel', 'Schnitzel', 'Escalope'], ['Chicken nuggets', 'Chicken Nuggets', 'Nuggets de pollo', 'nuggets'],
        ['Smoked salmon', 'Räucherlachs', 'Salmón ahumado'], ['Fish', 'Fisch', 'Pescado', 'white fish', 'fish fillet', 'Fischfilet'], ['Halloumi', 'Halloumi', 'Halloumi'], ['Mozzarella cheese', 'Mozzarella', 'Mozzarella'], ['Fresh cheese', 'Frischkäse', 'Queso fresco'], ['Skyr', 'Skyr', 'Skyr'],
        ['Yogurt sauce', 'Joghurtsoße', 'Salsa de yogur', 'yoghurt sauce', 'yogurt dip'], ['Tomato sauce', 'Tomatensoße', 'Salsa de tomate'], ['Sauce', 'Soße', 'Salsa', 'Sauce'], ['Dressing', 'Dressing', 'Aliño', 'salad dressing', 'vinaigrette'], ['Ketchup', 'Ketchup', 'Kétchup'],
        ['Guacamole', 'Guacamole', 'Guacamole'], ['Jam', 'Marmelade', 'Mermelada', 'Konfitüre'], ['Nutella', 'Nutella', 'Nutella'], ['Chocolate', 'Schokolade', 'Chocolate'], ['Dark chocolate', 'Zartbitterschokolade', 'Chocolate negro'], ['Cake', 'Kuchen', 'Tarta'], ['Cookies', 'Kekse', 'Galletas', 'cookie', 'biscuits'], ['Ice cream', 'Eis', 'Helado'],
        ['Grapes', 'Weintrauben', 'Uvas', 'Trauben'], ['Mango', 'Mango', 'Mango'], ['Pineapple', 'Ananas', 'Piña'], ['Watermelon', 'Wassermelone', 'Sandía'], ['Kiwi', 'Kiwi', 'Kiwi'], ['Pomegranate seeds', 'Granatapfelkerne', 'Granos de granada', 'pomegranate'], ['Dates', 'Datteln', 'Dátiles'], ['Raisins', 'Rosinen', 'Pasas'],
        ['Orange juice', 'Orangensaft', 'Zumo de naranja'], ['Apple juice', 'Apfelsaft', 'Zumo de manzana'], ['Cola', 'Cola', 'Cola', 'coke'], ['Lemonade', 'Limonade', 'Limonada'], ['Wine', 'Wein', 'Vino'], ['Beer', 'Bier', 'Cerveza'], ['Water', 'Wasser', 'Agua'], ['Pizza', 'Pizza', 'Pizza'], ['Burger', 'Burger', 'Hamburguesa', 'hamburger'], ['Soup', 'Suppe', 'Sopa'], ['Seeds', 'Samen', 'Semillas', 'mixed seeds'], ['Sesame seeds', 'Sesam', 'Semillas de sésamo', 'sesame'],
        ['Bell peppers', 'Paprika', 'Pimientos', 'red bell peppers', 'pepper strips', 'Paprikastreifen'], ['Pepper', 'Pfeffer', 'Pimienta', 'black pepper'], ['Butter', 'Butter', 'Mantequilla'], ['Spreadable cheese', 'Streichkäse', 'Queso para untar', 'cheese spread'], ['Rucola', 'Rucola', 'Rúcula']
    ];
    /* words that may stand around a food. DE stays uninflected behind the name, in brackets: "Hähnchen (gegrillt)" */
    const WORDS = { grilled: ['gegrillt', 'a la plancha'], fried: ['gebraten', 'frito'], roasted: ['geröstet', 'asado'], baked: ['gebacken', 'al horno'], boiled: ['gekocht', 'cocido'], cooked: ['gekocht', 'cocido'], steamed: ['gedünstet', 'al vapor'], toasted: ['geröstet', 'tostado'],
        raw: ['roh', 'crudo'], sliced: ['in Scheiben', 'en rodajas'], chopped: ['gehackt', 'picado'], diced: ['gewürfelt', 'en dados'], shredded: ['geraspelt', 'rallado'], grated: ['gerieben', 'rallado'], smoked: ['geräuchert', 'ahumado'], breaded: ['paniert', 'empanado'], pickled: ['eingelegt', 'encurtido'],
        melted: ['geschmolzen', 'fundido'], sauteed: ['angebraten', 'salteado'], 'sautéed': ['angebraten', 'salteado'], fresh: ['frisch', 'fresco'], dried: ['getrocknet', 'seco'], sweetened: ['gesüßt', 'endulzado'], unsweetened: ['ungesüßt', 'sin azúcar'], small: ['klein', 'pequeño'], large: ['groß', 'grande'], slices: ['in Scheiben', 'en rodajas'], slice: ['in Scheiben', 'en rodajas'], strips: ['in Streifen', 'en tiras'], cubes: ['gewürfelt', 'en dados'], leaves: ['Blätter', 'hojas'], pieces: ['in Stücken', 'en trozos'], plain: ['natur', 'natural'], hot: ['heiß', 'caliente'], cold: ['kalt', 'frío'], wholegrain: ['Vollkorn', 'integral'], crispy: ['knusprig', 'crujiente'], pan: ['Pfanne', 'sartén'], light: ['leicht', 'ligero'] };
    const JOIN = { with: ['with', 'mit', 'con'], mit: ['with', 'mit', 'con'], con: ['with', 'mit', 'con'], and: ['and', 'und', 'y'], und: ['and', 'und', 'y'], y: ['and', 'und', 'y'] };
    const PX = new Map(); PLATE.forEach((r, i) => r.forEach(s => { const k = key(s); if (k && !PX.has(k)) PX.set(k, i); }));
    function known(k, c) {
        for (const t of [k, k.replace(/es$/, ''), k.replace(/s$/, '')]) { if (PX.has(t)) return PLATE[PX.get(t)][c]; if (INDEX.has(t) && !AMBIG.has(t)) return ROWS[INDEX.get(t)][c]; }
        return '';
    }
    function one(part, c) {
        const k = key(part); if (!k) return ''; const w = k.split(' '), whole = known(k, c); if (whole) return whole;
        for (let n = w.length - 1; n > 0; n--) for (let i = 0; i + n <= w.length; i++) {
            const hit = known(w.slice(i, i + n).join(' '), c), rest = w.slice(0, i).concat(w.slice(i + n)); if (!hit || !rest.every(x => own(WORDS, x))) continue;
            return c === 0 ? '' : hit + ' (' + rest.map(x => WORDS[x][c - 1]).join(', ') + ')';
        }
        return '';
    }
    const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    /* '' when a word is not known; say() then keeps what was written */
    function read(n, lang) {
        const raw = String(n == null ? '' : n).trim(), c = COL[String(lang || 'en').slice(0, 2).toLowerCase()]; if (!raw || c == null) return '';
        const parts = raw.split(/\s*[,&]\s*|\s+(with|and|mit|und|con|y)\s+/i); let out = '', join = '';
        for (const p of parts) { if (p == null) { join = ', '; continue; } if (own(JOIN, p.toLowerCase())) { join = ' ' + JOIN[p.toLowerCase()][c] + ' '; continue; }
            const k = key(p), w = k && c && out && k.split(' ').every(x => own(WORDS, x)) ? k.split(' ').map(x => WORDS[x][c - 1]).join(', ') : '';   /* "rice, boiled" */
            if (w) { out += ' (' + w + ')'; join = ''; continue; }
            const v = one(p.replace(/[()]/g, ' '), c); if (!v) return ''; out += (out ? (join || ', ') + (c === 1 ? v : v.charAt(0).toLowerCase() + v.slice(1)) : v); join = ''; }
        return out;
    }
    const say = (n, lang) => read(n, lang) || String(n == null ? '' : n).trim();
    const UNIT = { slice: ['slice', 'Scheibe', 'rebanada'], slices: ['slices', 'Scheiben', 'rebanadas'], cup: ['cup', 'Tasse', 'taza'], cups: ['cups', 'Tassen', 'tazas'], tbsp: ['tbsp', 'EL', 'cda.'], tablespoon: ['tbsp', 'EL', 'cda.'], tablespoons: ['tbsp', 'EL', 'cdas.'], tsp: ['tsp', 'TL', 'cdta.'], teaspoon: ['tsp', 'TL', 'cdta.'], teaspoons: ['tsp', 'TL', 'cdtas.'],
        piece: ['piece', 'Stück', 'pieza'], pieces: ['pieces', 'Stück', 'piezas'], handful: ['handful', 'Handvoll', 'puñado'], bowl: ['bowl', 'Schüssel', 'bol'], glass: ['glass', 'Glas', 'vaso'], plate: ['plate', 'Teller', 'plato'], serving: ['serving', 'Portion', 'ración'], servings: ['servings', 'Portionen', 'raciones'], portion: ['portion', 'Portion', 'porción'],
        small: ['small', 'klein', 'pequeño'], medium: ['medium', 'mittelgroß', 'mediano'], large: ['large', 'groß', 'grande'], half: ['half', 'halb', 'medio'], about: ['about', 'etwa', 'unos'], approx: ['about', 'etwa', 'unos'], whole: ['whole', 'ganz', 'entero'], egg: ['egg', 'Ei', 'huevo'], eggs: ['eggs', 'Eier', 'huevos'], of: ['of', '', 'de'], a: ['a', '1', '1'], g: ['g', 'g', 'g'], ml: ['ml', 'ml', 'ml'], kg: ['kg', 'kg', 'kg'], oz: ['oz', 'oz', 'oz'],
        scheibe: ['slice', 'Scheibe', 'rebanada'], scheiben: ['slices', 'Scheiben', 'rebanadas'], tasse: ['cup', 'Tasse', 'taza'], el: ['tbsp', 'EL', 'cda.'], tl: ['tsp', 'TL', 'cdta.'], 'stück': ['pieces', 'Stück', 'piezas'], handvoll: ['handful', 'Handvoll', 'puñado'], etwa: ['about', 'etwa', 'unos'], portionen: ['servings', 'Portionen', 'raciones'], glas: ['glass', 'Glas', 'vaso'], eier: ['eggs', 'Eier', 'huevos'], ei: ['egg', 'Ei', 'huevo'] };
    function portion(p, lang) {
        const raw = String(p == null ? '' : p).trim(), c = COL[String(lang || 'en').slice(0, 2).toLowerCase()]; if (!raw || c == null) return raw;
        let ok = true; const s = raw.replace(c ? /\b(small|medium|large)\s+(?=\p{L})/giu : /$^/, '').replace(/(\d)(g|ml|kg|oz)\b/gi, '$1 $2').replace(/\p{L}+/gu, w => { const u = own(UNIT, w.toLowerCase()) ? UNIT[w.toLowerCase()][c] : null; if (u == null) ok = false; return u == null ? w : u; });
        if (ok) return s.replace(/\s+/g, ' ').replace(/\( /g, '(').trim();
        const g = /(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i.exec(raw); return g ? g[1] + ' ' + g[2].toLowerCase() : raw;   /* a word nobody knows: the grams say enough */
    }
    return { name, english, find, ROWS, say, read, portion };
});
