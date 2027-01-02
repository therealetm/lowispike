/* LOWiSPIKE: the Kitchen's engine (1 Jan 2027). Pure, no page, no storage, no network.
   What a person really eats goes in (a profile), a real like-for-like alternative for every item comes out, with estimates of calories,
   carbs, price and minutes for both, as a day, a week, a month or a year.
   Every number here is an ESTIMATE per portion and the screens say so. Nothing here is medical advice.
   Rules it keeps (tests/eat-core-20270101.test.cjs):
   - like for like: a burger becomes a burger, a doener a doener, a drink a drink; never "eat a salad";
   - nothing from the NO list is ever an alternative; what the person is allergic to or refuses is never one either;
   - two ways: 'strict' (about 66 g carbs a day) and 'slow' (about 120 g, light on cheese and cream, one easy carb with lunch and dinner);
   - nobody under 18 and nobody pregnant is put on less food: 'young' keeps the meal and its rice, pasta or bread, with more vegetables and less sugar. */
(function (root, make) { const o = make(); if (typeof module === 'object' && module.exports) module.exports = o; if (root) root.LowiEat = o; })(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    /* ---------- the food guide ---------- */
    const NO = ['bread', 'roll', 'rice', 'pasta', 'noodle', 'oats', 'cereal', 'bulgur', 'quinoa', 'couscous', 'potato', 'chips', 'yam', 'plantain', 'fufu', 'banku', 'flour', 'sugar', 'honey', 'jam', 'sweets', 'cake', 'banana', 'mango', 'melon', 'dates', 'dried fruit', 'juice', 'smoothie', 'ketchup', 'bbq', 'sweet chilli', 'teriyaki'];
    /* house rules: what this family of recipes leaves out by choice. They are not facts about blood sugar, and the page says so */
    const HOUSE = ['pork', 'alcohol', 'keto sweets', 'zero drinks'];
    /* the label on a packet, per portion: how many grams of carbs */
    const label = g => (g < 5 ? 'great' : g <= 15 ? 'fine' : g <= 30 ? 'small' : 'leave');
    const WAYS = { strict: { carbs: 66 }, slow: { carbs: 120 } };
    const SLOTS = ['b', 'l', 's', 'd', 'x'];   /* breakfast, lunch, snack, dinner, drink */

    /* ---------- the alternatives ----------
       id: [names, kcal, carbs g, protein g, EUR, minutes, what is in it (for allergies and refused foods), where its recipe is, heavy]
       recipe: 'own' = eat-recipes.js; 'faw:x' = the Fakeaway dishes, numbers computed from their ingredients; else an id of the recipe page.
       heavy 1: a lot of cheese, cream or butter: now and then on the slow way. */
    const A = {
        waffle: [['Egg & mozzarella waffle', 'Ei-Mozzarella-Waffel', 'Gofre de huevo y mozzarella'], 290, 3, 21, 1.1, 10, 'egg milk', 'own', 1],
        bread: [['Almond & cream cheese bread', 'Mandel-Frischkäse-Brot', 'Pan de almendra y queso crema'], 310, 5, 14, 1.2, 25, 'egg milk nuts', 'own'],
        breadtop: [['Sandwich on almond bread, chicken & salad', 'Sandwich aus Mandelbrot, Hähnchen & Salat', 'Sándwich de pan de almendra, pollo y ensalada'], 410, 8, 33, 2.9, 10, 'egg milk nuts poultry', 'own'],
        wrapchick: [['Chicken sandwich in lettuce', 'Hähnchen-Sandwich im Salatblatt', 'Sándwich de pollo en lechuga'], 320, 6, 32, 2.7, 8, 'poultry milk', 'own'],
        rolls: [['Cottage cheese rolls', 'Hüttenkäse-Röllchen', 'Rollitos de requesón'], 320, 6, 31, 1.4, 5, 'milk poultry', 'own'],
        eggs: [['Scrambled eggs, mushrooms & spinach', 'Rührei, Pilze & Spinat', 'Huevos revueltos, champiñones y espinacas'], 330, 5, 22, 1.5, 8, 'egg mushroom', 'm_eggtoast'],
        snackbox: [['Homemade snack box', 'Selbst gepackte Snackbox', 'Caja de picoteo casera'], 480, 12, 30, 1.15, 5, 'egg milk nuts', 'own'],
        doenerbox: [['Döner box, no bread', 'Dönerbox ohne Brot', 'Caja de döner sin pan'], 500, 12, 38, 7.7, 5, 'poultry milk gluten', 'own'],
        doenerbeef: [['Döner box with beef', 'Dönerbox mit Rind', 'Caja de döner con ternera'], 540, 12, 36, 7.9, 5, 'beef milk gluten', 'own'],
        konjac: [['Konjac noodles with an egg', 'Konjak-Nudeln mit Ei', 'Fideos de konjac con huevo'], 130, 3, 9, 1.6, 8, 'egg soy gluten celery', 'own'],
        konjacveg: [['Konjac noodles in broth, prawns', 'Konjak-Nudeln in Brühe, Garnelen', 'Fideos de konjac en caldo, gambas'], 160, 4, 20, 3.9, 10, 'shellfish soy gluten celery', 'own'],
        cfried: [['Cauliflower fried rice with chicken', 'Gebratener Blumenkohlreis mit Hähnchen', 'Arroz de coliflor frito con pollo'], 620, 16, 52, 2.6, 15, 'egg poultry soy gluten', 'own'],
        cfriedp: [['Cauliflower fried rice with prawns', 'Gebratener Blumenkohlreis mit Garnelen', 'Arroz de coliflor frito con gambas'], 480, 15, 40, 3.4, 15, 'shellfish soy gluten', 'own'],
        yobowl: [['Greek yoghurt bowl', 'Griechische Joghurt-Bowl', 'Bol de yogur griego'], 260, 16, 18, 1, 3, 'milk nuts', 'own'],
        quark: [['Quark with cinnamon, vanilla & berries', 'Quark mit Zimt, Vanille & Beeren', 'Queso batido con canela, vainilla y frutos rojos'], 190, 13, 26, 0.95, 3, 'milk', 'own'],
        chia: [['Chia pudding with cinnamon', 'Chia-Pudding mit Zimt', 'Pudin de chía con canela'], 270, 12, 13, 1.1, 5, 'milk', 'm_porridge'],
        crunch: [['Greek yoghurt with nut crunch', 'Joghurt mit Nuss-Crunch', 'Yogur con crujiente de nueces'], 340, 12, 19, 1.35, 5, 'milk nuts', 'm_granola'],
        apancakes: [['Small almond pancakes', 'Kleine Mandel-Pancakes', 'Tortitas pequeñas de almendra'], 340, 8, 20, 1.3, 12, 'egg milk nuts', 'own'],
        lemonwater: [['Lemon water', 'Zitronenwasser', 'Agua con limón'], 0, 1, 0, 0.05, 1, '', 'own'],
        fizz: [['Sparkling water with lemon', 'Sprudel mit Zitrone', 'Agua con gas y limón'], 4, 1, 0, 0.25, 1, '', 'rb_cucumber_mint_sparkling_water'],
        hibiscus: [['Cold hibiscus tea', 'Kalter Hibiskustee', 'Té de hibisco frío'], 5, 1, 0, 0.15, 5, '', 'own'],
        icedlatte: [['Iced coffee with a dash of milk', 'Eiskaffee mit einem Schuss Milch', 'Café helado con un poco de leche'], 35, 3, 2, 0.45, 4, 'milk', 'rb_cold_coffee_cream_float'],
        chai: [['Iced spice tea, unsweetened', 'Gewürztee auf Eis, ungesüßt', 'Té especiado con hielo, sin azúcar'], 25, 2, 1, 0.35, 8, 'milk', 'rb_iced_cardamom_spice_tea'],
        matcha: [['Matcha on ice with lime', 'Matcha auf Eis mit Limette', 'Matcha con hielo y lima'], 6, 1, 0, 0.6, 3, '', 'rb_iced_matcha_lime_water'],
        cocoa: [['Hot cocoa without sugar', 'Heißer Kakao ohne Zucker', 'Cacao caliente sin azúcar'], 110, 9, 7, 0.45, 5, 'milk', 'own'],
        burgerwaffle: [['Burger in a waffle bun', 'Burger im Waffel-Bun', 'Hamburguesa en pan de gofre'], 590, 7, 42, 2.6, 20, 'beef egg milk', 'own', 1],
        burger: [['Burger bowl, all of it but the bun', 'Burger-Bowl, alles außer dem Bun', 'Bol de hamburguesa, todo menos el pan'], 510, 11, 31, 1.76, 20, 'beef egg milk mustard', 'faw:burger'],
        burgerturkey: [['Turkey burger between courgette', 'Putenburger zwischen Zucchini', 'Hamburguesa de pavo entre calabacín'], 430, 9, 38, 2.5, 20, 'poultry milk', 'rb_zucchini_turkey_burger_melt'],
        pizza: [['Quark-crust pizza', 'Pizza mit Quarkboden', 'Pizza con masa de queso batido'], 478, 12, 37, 1.34, 35, 'egg milk nuts', 'faw:pizza'],
        aubpizza: [['Aubergine pizzas', 'Auberginen-Pizzen', 'Pizzas de berenjena'], 390, 13, 22, 2.1, 25, 'milk', 'own', 1],
        nuggets: [['Almond-crust nuggets & broccoli', 'Nuggets im Mandelmantel & Brokkoli', 'Nuggets con almendra y brócoli'], 467, 8, 43, 2.01, 30, 'poultry egg milk nuts', 'faw:nuggets'],
        strips: [['Grilled chicken strips & herb dip', 'Gegrillte Hähnchenstreifen & Kräuterdip', 'Tiras de pollo a la plancha y salsa'], 390, 8, 45, 2.3, 20, 'poultry milk', 'm_nuggets'],
        doenerhome: [['Chicken döner from the pan, no bread', 'Hähnchen-Döner aus der Pfanne, ohne Brot', 'Döner de pollo a la sartén, sin pan'], 438, 15, 42, 1.79, 25, 'poultry milk', 'faw:doener'],
        taco: [['Taco bowl', 'Taco-Bowl', 'Bol de tacos'], 470, 13, 27, 2.02, 25, 'beef milk', 'faw:taco'],
        fish: [['Crispy fish & kohlrabi chips', 'Knuspriger Fisch & Kohlrabi-Pommes', 'Pescado crujiente y patatas de colinabo'], 484, 13, 34, 2.06, 40, 'fish egg milk nuts mustard', 'faw:fish'],
        fishpan: [['Pan-fried fish & green beans', 'Fisch aus der Pfanne & grüne Bohnen', 'Pescado a la sartén y judías verdes'], 400, 10, 38, 3.4, 15, 'fish milk', 'm_fishchips'],
        mac: [['Cauliflower mac & cheese', 'Blumenkohl-Mac-&-Cheese', 'Coliflor con queso'], 456, 12, 34, 1.69, 35, 'egg milk nuts mustard', 'faw:maccheese', 1],
        pudding: [['Chocolate pudding without sugar', 'Schokopudding ohne Zucker', 'Pudin de chocolate sin azúcar'], 208, 12, 27, 0.7, 3, 'milk', 'faw:pudding'],
        cucchips: [['Cucumber crisps & garlic dip', 'Gurken-Chips & Knoblauch-Dip', 'Chips de pepino y salsa de ajo'], 157, 7, 8, 0.51, 5, 'milk', 'faw:chips'],
        kale: [['Kale crisps', 'Grünkohl-Chips', 'Chips de kale'], 150, 6, 6, 1.1, 20, 'milk', 'rb_smoky_kale_crunch'],
        froyo: [['Strawberry frozen yoghurt', 'Erdbeer-Frozen-Yogurt', 'Yogur helado de fresa'], 351, 14, 26, 1, 5, 'milk nuts', 'faw:froyo'],
        pops: [['Strawberry skyr ice lollies', 'Erdbeer-Skyr-Eis am Stiel', 'Polos de skyr y fresa'], 75, 7, 10, 0.55, 10, 'milk', 'rb_strawberry_skyr_freeze_pops'],
        bark: [['Frozen berry bites', 'Gefrorene Beeren-Happen', 'Bocados helados de frutos rojos'], 170, 9, 11, 0.9, 10, 'milk nuts', 'rb_frozen_yogurt_berry_bark'],
        cheesecake: [['Cheesecake in a jar, no sugar', 'Käsekuchen im Glas, ohne Zucker', 'Tarta de queso en vaso, sin azúcar'], 280, 9, 13, 1.3, 10, 'milk nuts', 'rb_frischkaese_cheesecake_jars', 1],
        tira: [['Espresso cups with cocoa', 'Espresso-Creme mit Kakao', 'Vasitos de espresso con cacao'], 220, 7, 15, 1.1, 10, 'milk', 'rb_espresso_cottage_cream_cups', 1],
        coconut: [['2 small frozen coconut balls', '2 kleine gefrorene Kokosbällchen', '2 bolitas de coco congeladas'], 140, 3, 2, 0.4, 10, 'coconut milk', 'own', 1],
        cocoaquark: [['Cocoa quark', 'Kakao-Quark', 'Queso batido con cacao'], 180, 9, 25, 0.7, 3, 'milk', 'own'],
        bolo: [['Bolognese on courgette noodles', 'Bolognese auf Zucchini-Nudeln', 'Boloñesa con fideos de calabacín'], 470, 14, 38, 2.6, 25, 'beef milk', 'm_bolognese'],
        bolosoy: [['Turkey bolognese on soya pasta', 'Puten-Bolognese auf Soja-Pasta', 'Boloñesa de pavo con pasta de soja'], 480, 17, 50, 2.9, 20, 'poultry soy', 'own'],
        lasagne: [['Courgette lasagne', 'Zucchini-Lasagne', 'Lasaña de calabacín'], 540, 14, 40, 2.9, 45, 'beef milk', 'm_lasagne', 1],
        pesto: [['Courgette noodles, pesto & chicken', 'Zucchini-Nudeln, Pesto & Hähnchen', 'Fideos de calabacín, pesto y pollo'], 490, 10, 40, 2.9, 15, 'poultry milk nuts', 'm_pesto'],
        curry: [['Curry on cauliflower rice', 'Curry auf Blumenkohlreis', 'Curry con arroz de coliflor'], 460, 14, 42, 2.6, 20, 'poultry milk', 'own'],
        padthai: [['Courgette pad thai with prawns', 'Zucchini-Pad-Thai mit Garnelen', 'Pad thai de calabacín con gambas'], 410, 14, 34, 3.6, 15, 'shellfish egg soy peanut gluten', 'm_padthai'],
        sushi: [['Sushi bowl on konjac rice', 'Sushi-Bowl auf Konjak-Reis', 'Bol de sushi con arroz de konjac'], 430, 8, 27, 4.4, 10, 'fish sesame', 'm_sushi'],
        schnitzel: [['Schnitzel in a parmesan crust', 'Schnitzel im Parmesanmantel', 'Escalope con costra de parmesano'], 520, 6, 52, 2.9, 20, 'poultry egg milk nuts', 'm_schnitzel'],
        patties: [['Beef patties & cauliflower mash', 'Rinder-Frikadellen & Blumenkohlpüree', 'Hamburguesitas y puré de coliflor'], 560, 13, 38, 2.5, 30, 'beef egg milk mustard celery', 'm_bratwurst', 1],
        steakcauli: [['Cauliflower steak, herb dip & salmon', 'Blumenkohl-Steak, Kräuterdip & Lachs', 'Filete de coliflor, salsa y salmón'], 420, 13, 30, 3.6, 30, 'fish milk', 'm_bakedpotato'],
        risotto: [['Cauliflower risotto with mushrooms', 'Blumenkohl-Risotto mit Pilzen', 'Risotto de coliflor con champiñones'], 330, 13, 16, 2.4, 20, 'milk mushroom celery', 'm_risotto', 1],
        tabb: [['Cauliflower tabbouleh with feta', 'Blumenkohl-Taboulé mit Feta', 'Tabulé de coliflor con feta'], 360, 12, 15, 2.5, 10, 'milk', 'm_couscous'],
        chili: [['Beef chili on cauliflower rice', 'Chili mit Rind auf Blumenkohlreis', 'Chili con ternera y arroz de coliflor'], 510, 17, 38, 2.9, 30, 'beef milk', 'm_chili'],
        burrito: [['Burrito bowl', 'Burrito-Bowl', 'Bol de burrito'], 500, 13, 34, 2.9, 15, 'beef milk', 'm_burrito'],
        currywurst: [['Chicken currywurst style, slaw', 'Hähnchen nach Currywurst-Art, Krautsalat', 'Pollo estilo currywurst, col'], 380, 14, 44, 2.2, 20, 'poultry milk', 'm_currywurst'],
        falafel: [['Spiced chicken wraps & tzatziki', 'Würzige Hähnchen-Wraps & Tzatziki', 'Wraps de pollo especiado y tzatziki'], 410, 10, 44, 2.5, 20, 'poultry milk', 'm_falafel'],
        lahma: [['Spiced beef pepper boats', 'Paprika-Schiffchen mit Würzhack', 'Barquitas de pimiento con ternera'], 430, 13, 30, 2.3, 30, 'beef', 'm_lahmacun'],
        hotdog: [['Hot dog in a lettuce bun', 'Hotdog im Salatblatt', 'Perrito en lechuga'], 380, 6, 18, 1.7, 10, 'beef mustard gluten', 'm_hotdog', 1],
        airfries: [['Courgette or cauliflower fries', 'Zucchini- oder Blumenkohl-Pommes', 'Patatas de calabacín o coliflor'], 180, 9, 9, 1.1, 20, 'milk', 'own'],
        obatzda: [['Cheese dip, radish & pepper sticks', 'Käse-Dip, Radieschen & Paprika', 'Crema de queso, rábano y pimiento'], 290, 9, 15, 1.5, 10, 'milk', 'm_brezel', 1],
        jollof: [['Cauliflower jollof with chicken', 'Blumenkohl-Jollof mit Hähnchen', 'Jollof de coliflor con pollo'], 430, 15, 42, 3.2, 25, 'poultry', 'own'],
        kontomire: [['Kontomire stew & cabbage swallow', 'Kontomire-Eintopf & Kohl-Kloß', 'Guiso kontomire y masa de col'], 460, 14, 32, 2.5, 30, 'egg fish', 'own'],
        mashstew: [['Chicken stew on cauliflower mash', 'Hähnchen-Eintopf auf Blumenkohlpüree', 'Guiso de pollo con puré de coliflor'], 430, 14, 44, 2.4, 30, 'poultry', 'own'],
        broc: [['Airfryer chicken & broccoli', 'Airfryer-Hähnchen & Brokkoli', 'Pollo y brócoli en airfryer'], 420, 10, 50, 2.5, 20, 'poultry', 'own'],
        salmon: [['Lemon pepper salmon', 'Zitronen-Pfeffer-Lachs', 'Salmón al limón y pimienta'], 480, 8, 38, 4.2, 18, 'fish', 'own'],
        halburger: [['Halloumi burger in lettuce', 'Halloumi-Burger im Salatblatt', 'Hamburguesa de halloumi en lechuga'], 470, 9, 26, 2.3, 15, 'milk', 'own', 1],
        halbox: [['Halloumi box, no bread', 'Halloumi-Box ohne Brot', 'Caja de halloumi sin pan'], 490, 12, 27, 2.6, 15, 'milk', 'own', 1],
        tofucurry: [['Tofu curry on cauliflower rice', 'Tofu-Curry auf Blumenkohlreis', 'Curry de tofu con arroz de coliflor'], 440, 15, 24, 2.7, 20, 'soy coconut', 'own'],
        eggwok: [['Cauliflower fried rice with egg', 'Gebratener Blumenkohlreis mit Ei', 'Arroz de coliflor frito con huevo'], 390, 15, 23, 1.9, 15, 'egg soy gluten', 'own'],
        vegbolo: [['Soya bolognese on courgette noodles', 'Soja-Bolognese auf Zucchini-Nudeln', 'Boloñesa de soja con calabacín'], 340, 17, 30, 1.9, 20, 'soy', 'own'],
        almonds: [['A small handful of almonds', 'Eine kleine Handvoll Mandeln', 'Un puñadito de almendras'], 170, 2, 6, 0.35, 1, 'nuts', 'own'],
        cheesecubes: [['Jammy egg & cucumber sticks', 'Wachsweiches Ei & Gurkensticks', 'Huevo y palitos de pepino'], 110, 3, 8, 0.5, 8, 'egg', 'own']
    };

    /* ---------- what people eat ----------
       k: [names, kcal, carbs, EUR, minutes, usual slot, alternatives in order] - the numbers are the fallback when none were said or read */
    const U = {
        roll: [['Bread roll', 'Brötchen', 'Panecillo'], 330, 48, 1.2, 5, 'b', ['bread', 'rolls', 'eggs', 'quark', 'waffle', 'apancakes']],
        toast: [['Toast', 'Toast', 'Tostada'], 320, 40, 0.8, 5, 'b', ['waffle', 'bread', 'eggs', 'quark', 'rolls', 'apancakes']],
        croissant: [['Croissant', 'Croissant', 'Cruasán'], 280, 31, 1.5, 1, 'b', ['bread', 'apancakes', 'eggs', 'quark', 'waffle', 'rolls']],
        bagel: [['Bagel', 'Bagel', 'Bagel'], 420, 56, 3.5, 2, 'b', ['bread', 'rolls', 'eggs', 'quark', 'waffle', 'apancakes']],
        cereal: [['Cereal with milk', 'Cornflakes mit Milch', 'Cereales con leche'], 300, 55, 0.7, 2, 'b', ['crunch', 'chia', 'quark', 'eggs']],
        porridge: [['Porridge', 'Porridge', 'Gachas de avena'], 380, 62, 0.8, 8, 'b', ['chia', 'quark', 'crunch', 'eggs']],
        pancakes: [['Pancakes', 'Pfannkuchen', 'Tortitas'], 520, 78, 1.5, 20, 'b', ['apancakes', 'quark', 'eggs']],
        rollsmeal: [['Filled rolls with a soft drink', 'Belegte Brötchen mit Softdrink', 'Panecillos rellenos con refresco'], 690, 98, 3.5, 5, 'b', ['rolls', 'bread', 'eggs']],
        fruityog: [['Fruit yoghurt', 'Fruchtjoghurt', 'Yogur de frutas'], 190, 28, 0.6, 1, 's', ['yobowl', 'quark', 'chia']],
        sandwich: [['Sandwich', 'Sandwich', 'Sándwich'], 480, 50, 3.9, 5, 'l', ['breadtop', 'wrapchick', 'rolls', 'eggs']],
        snackbag: [['Bakery snacks', 'Snacks vom Bäcker', 'Bollería salada'], 620, 74, 4.5, 2, 's', ['snackbox', 'rolls', 'cheesecubes']],
        doener: [['Döner', 'Döner', 'Döner'], 780, 75, 7.5, 5, 'l', ['doenerbox', 'doenerbeef', 'doenerhome', 'halbox']],
        burger: [['Burger & fries', 'Burger & Pommes', 'Hamburguesa y patatas'], 1050, 105, 10.5, 5, 'd', ['burgerwaffle', 'burger', 'burgerturkey', 'halburger']],
        pizza: [['Pizza', 'Pizza', 'Pizza'], 980, 115, 9, 5, 'd', ['pizza', 'aubpizza', 'lahma']],
        nuggets: [['Nuggets & fries', 'Nuggets & Pommes', 'Nuggets y patatas'], 820, 82, 8, 5, 'd', ['nuggets', 'strips', 'fishpan']],
        fries: [['Chips', 'Pommes', 'Patatas fritas'], 430, 54, 3.5, 5, 's', ['airfries', 'cucchips', 'kale']],
        pasta: [['Pasta with sauce', 'Nudeln mit Soße', 'Pasta con salsa'], 720, 92, 2.2, 20, 'd', ['bolo', 'bolosoy', 'pesto', 'konjacveg', 'vegbolo']],
        pesto: [['Pasta pesto', 'Nudeln mit Pesto', 'Pasta al pesto'], 740, 88, 2, 15, 'd', ['pesto', 'bolosoy', 'bolo', 'vegbolo']],
        mac: [['Pasta with cheese', 'Käsespätzle', 'Pasta con queso'], 820, 86, 3, 25, 'd', ['mac', 'bolosoy', 'pesto']],
        lasagne: [['Lasagne', 'Lasagne', 'Lasaña'], 780, 64, 3.5, 40, 'd', ['lasagne', 'bolosoy', 'bolo', 'vegbolo']],
        rice: [['Rice with meat', 'Reis mit Fleisch', 'Arroz con carne'], 780, 92, 3.5, 25, 'd', ['cfried', 'curry', 'cfriedp', 'chili', 'tofucurry', 'eggwok', 'jollof']],
        friedrice: [['Fried rice or noodles', 'Gebratener Reis oder Nudeln', 'Arroz o fideos fritos'], 760, 98, 7.5, 5, 'd', ['cfried', 'cfriedp', 'padthai', 'eggwok', 'jollof']],
        curry: [['Curry with rice', 'Curry mit Reis', 'Curry con arroz'], 820, 95, 9, 5, 'd', ['curry', 'cfriedp', 'mashstew', 'tofucurry']],
        padthai: [['Pad thai', 'Pad Thai', 'Pad thai'], 780, 92, 10, 5, 'd', ['padthai', 'cfried', 'cfriedp', 'eggwok']],
        ramen: [['Instant noodles', 'Instant-Nudeln', 'Fideos instantáneos'], 450, 62, 1, 5, 'l', ['konjac', 'konjacveg']],
        sushi: [['Sushi', 'Sushi', 'Sushi'], 560, 92, 12, 2, 'd', ['sushi', 'cfriedp', 'salmon']],
        schnitzel: [['Schnitzel with chips', 'Schnitzel mit Pommes', 'Escalope con patatas'], 980, 85, 11, 5, 'd', ['schnitzel', 'strips', 'fishpan']],
        sausage: [['Sausage with mash', 'Bratwurst mit Püree', 'Salchicha con puré'], 780, 46, 3.5, 25, 'd', ['patties', 'strips', 'mashstew']],
        potato: [['Potatoes with topping', 'Kartoffeln mit Beilage', 'Patatas con guarnición'], 560, 72, 2, 40, 'd', ['steakcauli', 'broc', 'mashstew']],
        risotto: [['Risotto', 'Risotto', 'Risotto'], 620, 84, 3, 35, 'd', ['risotto', 'cfried', 'cfriedp']],
        couscous: [['Couscous salad', 'Couscous-Salat', 'Ensalada de cuscús'], 460, 68, 2.5, 10, 'l', ['tabb', 'cfried', 'cfriedp']],
        chili: [['Chili with rice', 'Chili mit Reis', 'Chili con arroz'], 700, 86, 2.8, 35, 'd', ['chili', 'jollof', 'cfried', 'vegbolo']],
        fishchips: [['Fish & chips', 'Backfisch mit Pommes', 'Pescado frito con patatas'], 920, 90, 9.5, 5, 'd', ['fish', 'fishpan', 'strips']],
        burrito: [['Burrito', 'Burrito', 'Burrito'], 850, 98, 9, 5, 'd', ['burrito', 'taco', 'falafel', 'halbox']],
        taco: [['Tacos', 'Tacos', 'Tacos'], 680, 66, 8, 5, 'd', ['taco', 'burrito', 'falafel', 'halbox']],
        currywurst: [['Currywurst with chips', 'Currywurst mit Pommes', 'Currywurst con patatas'], 920, 78, 7.5, 5, 'l', ['currywurst', 'hotdog', 'lahma', 'halbox']],
        falafel: [['Falafel or wrap', 'Falafel oder Wrap', 'Falafel o wrap'], 720, 82, 6.5, 5, 'l', ['falafel', 'wrapchick', 'lahma', 'halbox']],
        lahmacun: [['Lahmacun', 'Lahmacun', 'Lahmacun'], 620, 78, 5, 5, 'l', ['lahma', 'falafel', 'doenerbox', 'aubpizza']],
        hotdog: [['Hot dog', 'Hotdog', 'Perrito caliente'], 420, 34, 3, 3, 's', ['hotdog', 'currywurst', 'wrapchick']],
        pretzel: [['Pretzel', 'Brezel', 'Pretzel'], 330, 64, 1.2, 1, 's', ['obatzda', 'cheesecubes', 'cucchips']],
        jollof: [['Jollof rice', 'Jollof-Reis', 'Arroz jollof'], 720, 98, 2.5, 45, 'd', ['jollof', 'cfriedp', 'cfried', 'eggwok']],
        fufu: [['Fufu or banku with stew', 'Fufu oder Banku mit Eintopf', 'Fufu o banku con guiso'], 860, 128, 3, 45, 'd', ['kontomire', 'mashstew']],
        yam: [['Fried yam or plantain', 'Gebratene Yams oder Kochbanane', 'Ñame o plátano frito'], 520, 78, 2, 20, 'd', ['airfries', 'kale']],
        cake: [['Cake', 'Kuchen', 'Tarta'], 420, 50, 3.5, 1, 's', ['cheesecake', 'quark', 'pudding', 'coconut']],
        muffin: [['Muffin or donut', 'Muffin oder Donut', 'Magdalena o dónut'], 390, 50, 2, 1, 's', ['apancakes', 'coconut', 'cocoaquark']],
        bun: [['Cinnamon bun', 'Zimtschnecke', 'Rollo de canela'], 380, 52, 2, 1, 's', ['apancakes', 'quark', 'coconut']],
        cookies: [['Cookies', 'Kekse', 'Galletas'], 300, 40, 0.8, 1, 's', ['coconut', 'cocoaquark', 'almonds']],
        chocolate: [['Chocolate', 'Schokolade', 'Chocolate'], 270, 30, 1, 1, 's', ['cocoaquark', 'pudding', 'coconut']],
        sweets: [['Sweets', 'Süßigkeiten', 'Golosinas'], 260, 62, 1.2, 1, 's', ['bark', 'pops', 'coconut']],
        icecream: [['Ice cream', 'Eis', 'Helado'], 280, 33, 2, 1, 's', ['froyo', 'pops', 'coconut']],
        tiramisu: [['Tiramisu', 'Tiramisu', 'Tiramisú'], 450, 42, 4, 1, 's', ['tira', 'cocoaquark', 'coconut']],
        crisps: [['Crisps', 'Chips', 'Patatas de bolsa'], 420, 40, 1.5, 1, 's', ['kale', 'cucchips', 'almonds']],
        bar: [['Cereal or protein bar', 'Müsli- oder Proteinriegel', 'Barrita'], 200, 24, 1.5, 1, 's', ['almonds', 'cheesecubes', 'coconut']],
        fruit: [['Banana, mango or dried fruit', 'Banane, Mango oder Trockenobst', 'Plátano, mango o fruta seca'], 130, 30, 0.5, 1, 's', ['quark', 'yobowl', 'almonds']],
        cola: [['Soft drink', 'Softdrink', 'Refresco'], 140, 35, 1, 0, 'x', ['fizz', 'hibiscus', 'lemonwater']],
        juice: [['Juice or smoothie', 'Saft oder Smoothie', 'Zumo o batido'], 160, 36, 1.5, 0, 'x', ['lemonwater', 'hibiscus', 'fizz']],
        energy: [['Energy drink', 'Energydrink', 'Bebida energética'], 220, 55, 1.8, 0, 'x', ['matcha', 'icedlatte', 'fizz']],
        latte: [['Sweet coffee drink', 'Süßes Kaffeegetränk', 'Café dulce'], 250, 38, 4.5, 3, 'x', ['icedlatte', 'chai', 'hibiscus']],
        hotchoc: [['Hot chocolate', 'Heiße Schokolade', 'Chocolate caliente'], 260, 34, 1.5, 4, 'x', ['cocoa', 'chai', 'hibiscus']],
        beer: [['Beer, wine or cocktail', 'Bier, Wein oder Cocktail', 'Cerveza, vino o cóctel'], 200, 16, 3, 0, 'x', ['hibiscus', 'fizz', 'lemonwater']],
        ok: [['Already a good choice', 'Passt schon', 'Ya está bien'], 300, 8, 2, 10, 'l', []],
        other: [['Something else', 'Etwas anderes', 'Otra cosa'], 450, 45, 3, 10, 'l', []]
    };
    /* ---------- "Tap what you eat" (1 Jan 2027): the food tiles ----------
       Filling the Kitchen costs nobody anything and sends nothing: the names and estimates of U are on the phone already.
       [key, group, symbol, and for what is fine already: its own names, kcal, carbs, EUR, minutes, slot]; the key is the kind in U unless names stand there.
       Groups: b in the morning, m main meals (lunch and dinner), s in between, x drinks. The first six of a group are seen at once. */
    const PICK = [
        ['toast', 'b', '\u{1F35E}'], ['roll', 'b', '\u{1F956}'], ['cereal', 'b', '\u{1F963}'], ['croissant', 'b', '\u{1F950}'], ['eggs', 'b', '\u{1F373}', ['Eggs', 'Eier', 'Huevos'], 250, 2, 0.9, 8, 'b'], ['porridge', 'b', '\u{1F958}'], ['pancakes', 'b', '\u{1F95E}'], ['bagel', 'b', '\u{1F96F}'], ['rollsmeal', 'b', '\u{1F964}'], ['yogurt', 'b', '\u{1F95B}', ['Plain yoghurt', 'Naturjoghurt', 'Yogur natural'], 150, 9, 0.6, 1, 'b'],
        ['pizza', 'm', '\u{1F355}'], ['burger', 'm', '\u{1F354}'], ['doener', 'm', '\u{1F959}'], ['pasta', 'm', '\u{1F35D}'], ['rice', 'm', '\u{1F35A}'], ['salad', 'm', '\u{1F957}', ['Salad', 'Salat', 'Ensalada'], 350, 12, 3.5, 10, 'l'],
        ['nuggets', 'm', '\u{1F357}'], ['schnitzel', 'm', '\u{1F37D}\uFE0F'], ['meatveg', 'm', '\u{1F969}', ['Meat or fish with vegetables', 'Fleisch oder Fisch mit Gemüse', 'Carne o pescado con verdura'], 520, 12, 4, 25, 'd'], ['sandwich', 'm', '\u{1F96A}'], ['potato', 'm', '\u{1F954}'], ['curry', 'm', '\u{1F35B}'], ['friedrice', 'm', '\u{1F961}'], ['lasagne', 'm', '\u{1F9C0}'], ['ramen', 'm', '\u{1F35C}'], ['sushi', 'm', '\u{1F363}'], ['currywurst', 'm', '\u{1F32D}'], ['fishchips', 'm', '\u{1F41F}'], ['taco', 'm', '\u{1F32E}'], ['burrito', 'm', '\u{1F32F}'], ['falafel', 'm', '\u{1F9C6}'], ['lahmacun', 'm', '\u{1FAD3}'], ['chili', 'm', '\u{1F336}\uFE0F'], ['jollof', 'm', '\u{1F372}'], ['fufu', 'm', '\u{1F375}'],
        ['chocolate', 's', '\u{1F36B}'], ['cake', 's', '\u{1F370}'], ['cookies', 's', '\u{1F36A}'], ['crisps', 's', '\u{1F954}'], ['icecream', 's', '\u{1F366}'], ['fruit', 's', '\u{1F34C}'], ['sweets', 's', '\u{1F36C}'], ['fries', 's', '\u{1F35F}'], ['fruityog', 's', '\u{1F353}'], ['muffin', 's', '\u{1F9C1}'], ['pretzel', 's', '\u{1F968}'], ['nutsok', 's', '\u{1F95C}', ['Nuts', 'Nüsse', 'Frutos secos'], 180, 4, 0.4, 1, 's'],
        ['cola', 'x', '\u{1F964}'], ['juice', 'x', '\u{1F9C3}'], ['latte', 'x', '\u{1F9CB}'], ['coffee', 'x', '\u2615', ['Coffee or tea without sugar', 'Kaffee oder Tee ohne Zucker', 'Café o té sin azúcar'], 15, 1, 0.3, 2, 'x'], ['water', 'x', '\u{1F4A7}', ['Water', 'Wasser', 'Agua'], 0, 0, 0.1, 0, 'x'], ['energy', 'x', '\u26A1'], ['beer', 'x', '\u{1F37A}'], ['hotchoc', 'x', '\u{1F36E}']
    ].map(p => ({ id: p[0], group: p[1], sign: p[2], k: p[3] ? 'ok' : p[0], n: p[3] || U[p[0]][0], own: p[3] ? { kcal: p[4], carbs: p[5], eur: p[6], min: p[7], slot: p[8] } : { slot: U[p[0]][5] } }));
    const TILES = ['b', 'm', 's', 'x'], groupOf = slot => (slot === 'l' || slot === 'd' ? 'm' : slot);
    /* the easy carb of the slow way, one with lunch and one with dinner: [names, kcal, carbs, EUR] */
    /* 1 Jan 2027, night (the owner: "why are there so many images repeating?"): several per meal, so the same line does not stand under every dish. The last value is what it takes from the shop (eat-shop.js) */
    const SIDE = {
        b: [[['a small handful of berries', 'eine kleine Handvoll Beeren', 'un puñadito de frutos rojos'], 25, 5, 0.4, 'berries 40'], [['half an apple', 'ein halber Apfel', 'media manzana'], 45, 10, 0.2, 'apple 80'], [['5 strawberries', '5 Erdbeeren', '5 fresas'], 25, 5, 0.35, 'straw 80']],
        l: [[['4 tbsp lentils', '4 EL Linsen', '4 cdas. de lentejas'], 80, 13, 0.15, 'lentil 60'], [['1 carrot', '1 Möhre', '1 zanahoria'], 30, 6, 0.1, 'carrot 80']],
        d: [[['1 small sweet potato', '1 kleine Süßkartoffel', '1 boniato pequeño'], 110, 25, 0.35, 'sweetp 1'], [['4 tbsp peas', '4 EL Erbsen', '4 cdas. de guisantes'], 45, 7, 0.2, 'peas 60']]
    };
    const TAGS = ['milk', 'egg', 'nuts', 'peanut', 'gluten', 'soy', 'fish', 'shellfish', 'sesame', 'celery', 'mustard', 'coconut', 'beef', 'poultry', 'pork', 'lamb', 'mushroom'];
    const GROUP = { meat: ['beef', 'poultry', 'pork', 'lamb'], vegetarian: ['beef', 'poultry', 'pork', 'lamb', 'fish', 'shellfish'], vegan: ['beef', 'poultry', 'pork', 'lamb', 'fish', 'shellfish', 'milk', 'egg'], seafood: ['fish', 'shellfish'] };
    const CARE = ['sugarmeds', 'meds', 'pregnant', 'kidney'];
    const IRON = ['bolo', 'chili', 'burger', 'burrito', 'taco', 'lahma', 'kontomire', 'doenerbeef', 'patties'];

    /* ---------- the profile ----------
       { v, at, items: [{ id, k, n, slot, week (times a week), kcal, carbs, eur, min, own: 1 when the numbers were said or read }],
         avoid: [tags] | null (not asked yet), never: 'words', care: [..] | null, blood: 'words' | null, budget: EUR a week | null,
         goal: 'lose' | 'sugar' | 'keep' | '', way: 'strict' | 'slow' | '', kids: number | null, seen: [{ k, kcal, carbs, ts }] }
       null and '' mean: nobody has said anything about it yet. The page names exactly these as missing. */
    const num = (v, lo, hi) => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };
    const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const ASKS = ['avoid', 'care', 'goal', 'never', 'budget', 'blood'], r2 = n => Math.round(n * 100) / 100;
    const blank = () => ({ v: 1, at: 0, items: [], avoid: null, never: '', care: null, blood: null, budget: null, goal: '', way: '', kids: null, adult: null, seen: [], skip: [] });
    const idOf = (k, n) => k + ':' + String(n).toLowerCase().replace(/[^a-z0-9\u00e0-\u024f]+/g, '').slice(0, 24);
    /* 2 Jan 2027: where a meal is eaten and what the day is like (studio/connect-core.js LIFE), for the vlog of the day */
    const AT = ['kitchen', 'table', 'couch', 'bed', 'train', 'bus', 'car', 'walk', 'desk', 'break', 'school', 'cafe'], WORK = ['desk', 'feet', 'school', 'home'], WAY = ['train', 'bus', 'car', 'walk', 'bike', 'none'];
    function dayOf(d) { if (!d || typeof d !== 'object') return null; const o = { work: WORK.indexOf(d.work) >= 0 ? d.work : '', way: WAY.indexOf(d.way) >= 0 ? d.way : '', note: str(d.note, 240) }; return o.work || o.way || o.note ? o : null; }
    function item(x) {
        if (!x || typeof x !== 'object') return null; const k = U[x.k] ? x.k : 'other', d = U[k], n = str(x.n || x.name, 60); if (!n) return null;
        const val = (v, i, hi) => { const y = num(v, 0, hi); return y == null ? d[i] : y; }, week = num(x.week != null ? x.week : x.perWeek, 0, 70);
        return { id: idOf(k, n), k, n, slot: SLOTS.indexOf(x.slot) >= 0 ? x.slot : d[5], week: week == null ? 1 : r2(week), kcal: Math.round(val(x.kcal, 1, 5000)), carbs: Math.round(val(x.carbs, 2, 600)), eur: r2(val(x.eur, 3, 300)), min: Math.round(val(x.min, 4, 300)), ...(AT.indexOf(x.at) >= 0 ? { at: x.at } : {}) };
    }
    const list = (v, of) => (Array.isArray(v) ? v : []).map(x => String(x).toLowerCase()).filter((x, i, a) => of.indexOf(x) >= 0 && a.indexOf(x) === i);
    /* anything from the phone's memory or from the reading: only what is known stays */
    function clean(j) {
        const p = blank(); if (!j || typeof j !== 'object') return p; const seen = {};
        (Array.isArray(j.items) ? j.items : Array.isArray(j.meals) ? j.meals : []).slice(0, 60).forEach(x => { const y = item(x); if (!y || !y.week) return; if (seen[y.id]) { seen[y.id].week = Math.min(70, r2(seen[y.id].week + y.week)); return; } seen[y.id] = y; p.items.push(y); });
        p.at = +j.at || 0; p.avoid = Array.isArray(j.avoid) && j.avoid.length ? list(j.avoid, TAGS.concat(Object.keys(GROUP), ['none'])) : null;
        if (p.avoid && !p.avoid.length) p.avoid = null; p.never = str(j.never, 160);
        p.care = Array.isArray(j.care) && j.care.length ? list(j.care, CARE.concat(['none'])) : null; if (p.care && !p.care.length) p.care = null;
        p.blood = j.blood ? str(j.blood, 200) || null : null; p.budget = num(j.budget, 1, 2000); if (!+j.budget) p.budget = null;
        p.goal = /^(lose|sugar|keep)$/.test(j.goal) ? j.goal : ''; p.way = /^(strict|slow)$/.test(j.way) ? j.way : ''; p.kids = j.kids == null || j.kids === '' || num(j.kids, 0, 12) == null || +j.kids < 0 ? null : num(j.kids, 0, 12);
        p.adult = j.adult === true ? true : j.adult === false ? false : null;
        const d = dayOf(j.day); if (d) p.day = d;
        p.skip = list(j.skip, ASKS);
        p.seen = (Array.isArray(j.seen) ? j.seen : []).filter(x => x && U[x.k] && +x.ts).slice(-60).map(x => ({ k: x.k, kcal: Math.round(+x.kcal || 0), carbs: Math.round(+x.carbs || 0), ts: +x.ts }));
        return p;
    }
    /* "Tell more": what was heard now is added; the same dish said again replaces the old one; an answer replaces an older answer */
    function merge(was, heard, now) {
        const p = clean(was), h = clean(heard), by = {}; p.items.forEach((x, i) => { by[x.id] = i; });
        h.items.forEach(x => { if (by[x.id] != null) p.items[by[x.id]] = x.at || !p.items[by[x.id]].at ? x : Object.assign({}, x, { at: p.items[by[x.id]].at }); else p.items.push(x); });
        p.items = p.items.slice(0, 60); if (h.avoid) { const a = h.avoid.filter(x => x !== 'none'), b = (p.avoid || []).filter(x => x !== 'none'); p.avoid = a.concat(b).filter((x, i, l) => l.indexOf(x) === i); if (!p.avoid.length) p.avoid = ['none']; }
        if (h.never) p.never = str([p.never, h.never].filter(Boolean).join(', '), 160); if (h.care) { const c = h.care.concat(p.care || []).filter((x, i, l) => x !== 'none' && l.indexOf(x) === i); p.care = c.length ? c : ['none']; }
        ['blood', 'budget', 'kids'].forEach(k => { if (h[k] != null) p[k] = h[k]; }); ['goal', 'way'].forEach(k => { if (h[k]) p[k] = h[k]; });
        if (h.day) p.day = { work: h.day.work || (p.day || {}).work || '', way: h.day.way || (p.day || {}).way || '', note: h.day.note || (p.day || {}).note || '' };
        p.at = now || p.at; return p;
    }
    /* ---------- the food tiles and the meals ---------- */
    /* the tile a meal came from ('' = said in the person's own words) */
    const tileOf = x => { const t = PICK.filter(q => q.k === x.k && q.n.some(n => idOf(q.k, n) === x.id))[0]; return t ? t.id : ''; };
    const mealOf = (id, week, li, slot) => { const t = PICK.filter(q => q.id === id)[0]; return t ? item(Object.assign({ n: t.n[li || 0], k: t.k, week }, t.own, slot ? { slot } : {})) : null; };
    /* tapped tiles -> a normal week: what stands in one group takes turns (7 breakfasts, 14 main meals, 7 snacks), every drink is a daily one.
       Lunch and dinner both get something as soon as there are two main meals */
    function fromTiles(ids, li) {
        const out = []; TILES.forEach(g => {
            const l = PICK.filter(q => q.group === g && ids.indexOf(q.id) >= 0), all = g === 'm' ? 14 : 7; if (!l.length) return;
            const slots = l.map(q => q.own.slot); if (g === 'm' && l.length > 1 && new Set(slots).size === 1) slots.forEach((s, i) => { if (i % 2) slots[i] = s === 'd' ? 'l' : 'd'; });
            l.forEach((q, i) => out.push(mealOf(q.id, g === 'x' ? 7 : Math.min(7, Math.max(1, Math.floor(all / l.length) + (i < all % l.length ? 1 : 0))), li, slots[i])));
        }); return out;
    }
    /* one tile tapped later: on = it fills what its group has left of the week, at least once; off = the meal is gone */
    function toggleTile(was, id, li) {
        const p = clean(was), t = PICK.filter(q => q.id === id)[0]; if (!t) return p; const had = p.items.filter(x => tileOf(x) === id);
        if (had.length) p.items = p.items.filter(x => tileOf(x) !== id);
        else { const sum = p.items.filter(x => groupOf(x.slot) === t.group).reduce((a, x) => a + x.week, 0); p.items.push(mealOf(id, t.group === 'x' ? 7 : Math.min(7, Math.max(1, Math.round((t.group === 'm' ? 14 : 7) - sum))), li)); }
        return p;
    }
    /* one more or one less a week; under once a week stays what was said, zero is never reached here (that is the X) */
    function step(was, id, by) { const p = clean(was), x = p.items.filter(y => y.id === id)[0]; if (x) x.week = Math.max(x.week < 1 && by < 0 ? x.week : 1, Math.min(70, Math.round(x.week) + by)); return p; }
    const ready = p => !!(p && p.items && p.items.length);
    /* what nobody has said yet, in the order it matters */
    const missing = p => [['avoid', !p.avoid], ['care', !p.care], ['goal', !p.goal], ['never', !p.never && !(p.avoid && p.avoid.length)], ['budget', p.budget == null], ['blood', p.blood == null]].filter(x => x[1]).map(x => x[0]);
    /* a photo of a meal makes the estimate better: the same kind of dish, the middle of the last five photos */
    function photo(p, m, now) {
        const q = clean(p), k = m && U[m.k] ? m.k : kindOf(m && m.t), kc = num(m && m.kcal, 1, 5000), ca = num(m && m.carbs, 0, 600); if (!ready(q) || !k || kc == null) return q;
        q.seen.push({ k, kcal: Math.round(kc), carbs: Math.round(ca || 0), ts: now }); q.seen = q.seen.slice(-60);
        return q;
    }
    const mid = l => { const s = l.slice().sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
    /* the numbers of one item: as said or read; from photos of the same kind when there are at least two */
    function valOf(p, x) { const s = (p.seen || []).filter(y => y.k === x.k).slice(-5); return s.length < 2 || x.k === 'ok' || x.k === 'other' ? { kcal: x.kcal, carbs: x.carbs, eur: x.eur, min: x.min } : { kcal: mid(s.map(y => y.kcal)), carbs: mid(s.map(y => y.carbs)), eur: x.eur, min: x.min, seen: s.length }; }
    /* a dish's own words -> its kind ('' = not known). Used for photos and for what is typed without a connection */
    const WORD = [['doener', /d[öo]e?ner|kebab|d[üu]r[üu]m|shawarma/], ['rollsmeal', /^$/], ['currywurst', /curry ?wurst/], ['burger', /burger|big mac|whopper/], ['pizza', /pizza/], ['lasagne', /lasag|lasañ/], ['lahmacun', /lahmacun/], ['ramen', /ramen|instant.?(noodle|nudel)|yum ?yum|maggi|fideos instant/], ['padthai', /pad ?thai/], ['friedrice', /fried rice|gebraten\w* (reis|nudel)|nasi|bami|chow mein|arroz frito/], ['jollof', /jollof/], ['fufu', /fufu|banku|kenkey|eba\b/], ['yam', /\byam|plantain|kochbanane|plátano frito/], ['sushi', /sushi|maki/], ['curry', /curry|tikka|masala|korma/], ['mac', /sp[äa]e?tzle|mac (and|&) cheese|mac ?n ?cheese/], ['pesto', /pesto/], ['risotto', /risotto/], ['pasta', /pasta|nudel|spag|penne|macar|noodle|bolo/], ['nuggets', /nugget/], ['schnitzel', /schnitzel|escalope/], ['fishchips', /fish (and|&) chips|backfisch|fischst[äa]bchen/], ['hotdog', /hot ?dog|perrito/], ['sausage', /wurst|sausage|salchicha/], ['burrito', /burrito/], ['taco', /taco|quesadilla/], ['falafel', /falafel|wrap/], ['chili', /chil[il]i? con|^chil[il]i?\b/], ['couscous', /couscous|cusc|bulgur|tabou/], ['rice', /\breis|rice\b|arroz/], ['crisps', /crisps|kartoffelchips|patatas de bolsa|pringles/], ['fries', /fries|pommes|chips|patatas fritas/], ['potato', /kartoffel|potato|patata/], ['croissant', /croissant|cruas/], ['bagel', /bagel/], ['pretzel', /bre[zt]|pretzel/], ['toast', /toast|tostada/], ['sandwich', /sandwich|s[áa]ndwich|sub\b|bocadillo/], ['bun', /zimtschnecke|franzbr|cinnamon (bun|roll)/], ['roll', /br[öo]tchen|semmel|bread|brot|\bpan\b|panecillo/], ['cereal', /cornflakes|cereal|m[üu]sli|granola/], ['porridge', /porridge|oat|hafer|avena/], ['pancakes', /pancake|pfannkuchen|crepe|cr[êe]pe|waffle|waffel|tortitas/], ['fruityog', /fruchtjoghurt|fruit yog|yogur de/], ['tiramisu', /tiramis/], ['cake', /cake|kuchen|torte|tarta/], ['muffin', /muffin|donut|berliner|d[óo]nut/], ['cookies', /cookie|keks|biscuit|galleta/], ['icecream', /ice ?cream|\beis\b|gelato|helado/], ['hotchoc', /hot choc|hei[ßs]e schoko|kakao/], ['chocolate', /choco|schoko/], ['sweets', /gumm|sweets|candy|s[üu][ßs]igkeit|golosina|haribo/], ['energy', /energy|red ?bull|monster/], ['cola', /cola|coke|fanta|sprite|limo|soda|refresco/], ['juice', /juice|saft|smoothie|zumo|schorle/], ['latte', /latte|frapp|caramel coffee|iced coffee/], ['beer', /beer|bier|wine|wein|cocktail|cerveza|vino/], ['bar', /riegel|protein bar|barrita/], ['fruit', /banan|mango|dates|datteln|raisin|rosinen|plátano/], ['ok', /egg|ei(er)?\b|huevo|salad|salat|ensalada|chicken|h[äa]hnchen|pollo|fish|fisch|salmon|lachs|steak|yogh?urt|quark|water|wasser|agua|tea\b|tee\b|coffee|kaffee|caf[ée]/]];
    function kindOf(t) { const s = String(t == null ? '' : t).toLowerCase(); if (!s.trim()) return ''; for (const w of WORD) if (w[1].test(s) && w[0] !== 'rollsmeal') return w[0]; return ''; }

    /* ---------- which way ---------- */
    const ageOf = (b, now) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(b || '')); if (!m) return null; const d = new Date(now), a = d.getFullYear() - +m[1] - (d.getMonth() + 1 < +m[2] || d.getMonth() + 1 === +m[2] && d.getDate() < +m[3] ? 1 : 0); return a >= 0 && a < 120 ? a : null; };
    /* 'young': under 18 or pregnant: nothing is cut. Medicine for blood sugar or a kidney illness: the strict way is not offered without a doctor */
    function wayOf(p, who) {
        const a = who && who.age != null ? who.age : null, c = (p && p.care) || []; if (a != null && a < 18) return 'young'; if (c.indexOf('pregnant') >= 0) return 'young';
        if (c.indexOf('sugarmeds') >= 0 || c.indexOf('kidney') >= 0) return 'slow'; return p && p.way === 'strict' ? 'strict' : 'slow';
    }
    const strictOk = p => { const c = (p && p.care) || []; return c.indexOf('sugarmeds') < 0 && c.indexOf('kidney') < 0 && c.indexOf('pregnant') < 0; };

    /* ---------- the alternative ---------- */
    const alt = (id, way) => { const a = A[id]; return a ? { id, n: a[0], kcal: a[1], carbs: a[2], protein: a[3], eur: a[4], min: a[5], has: a[6] ? a[6].split(' ') : [], recipe: a[7], heavy: !!a[8] } : null; };
    function banned(p) { const s = {}; ((p && p.avoid) || []).forEach(x => { (GROUP[x] || [x]).forEach(t => { s[t] = 1; }); }); return s; }
    const neverWords = p => String((p && p.never) || '').toLowerCase().split(/[,;/]|\band\b|\bund\b|\by\b|\bor\b|\boder\b/).map(x => x.trim()).filter(x => x.length > 2);
    /* may this person eat it? names: the ingredient names of the recipe in the person's language, when they are known */
    function fits(a, p, names) {
        const b = banned(p); if (a.has.some(t => b[t])) return false; const w = neverWords(p), text = (a.n.join(' ') + ' ' + (names || []).join(' ')).toLowerCase();
        if (!w.length) return true; const t2 = {}; w.forEach(x => { const t = tagOf(x); if (t) t2[t] = 1; }); return !a.has.some(t => t2[t]) && !w.some(x => text.indexOf(x) >= 0);
    }
    const TAGW = [['milk', /milk|milch|leche|cheese|k[äa]se|queso|yogh?urt|joghurt|yogur|quark|butter|sahne|cream|nata/], ['egg', /\begg|\beier?\b|huevo/], ['peanut', /peanut|erdnu|cacahuete/], ['nuts', /nut|n[üu]ss|almond|mandel|almendra|nuez|nueces/], ['shellfish', /prawn|shrimp|garnele|gamba|shellfish|meeresfr|marisco/], ['fish', /fish|fisch|pescado|salmon|lachs|tuna|thunfisch|at[úu]n/], ['soy', /soy|soja/], ['mushroom', /mushroom|pilz|champi|seta/], ['beef', /beef|rind|ternera|vacuno/], ['poultry', /chicken|h[äa]hnchen|huhn|turkey|pute|pollo|pavo/], ['coconut', /coco|kokos/], ['mustard', /mustard|senf|mostaza/], ['celery', /celer|sellerie|apio/], ['sesame', /sesam|s[ée]samo/]];
    function tagOf(w) { for (const x of TAGW) if (x[1].test(w)) return x[0]; return ''; }
    /* o: { way, names(id) -> ingredient names, turn: which of the fitting ones (a new day, another dish), period: 1 in the days of the period } */
    function swap(x, p, o) {
        o = o || {}; const u = U[x.k]; if (!u || !u[6].length) return null; const way = o.way || 'strict'; if (way === 'young') return null;
        let l = u[6].map(id => alt(id)).filter(a => fits(a, p, o.names ? o.names(a.id) : null)); if (!l.length) return null;
        if (way === 'slow') l = l.filter(a => !a.heavy).concat(l.filter(a => a.heavy));
        if (o.period && x.slot === 'd') l = l.filter(a => IRON.indexOf(a.id) >= 0).concat(l.filter(a => IRON.indexOf(a.id) < 0));
        const g = o.given && o.given[x.id]; if (g) l = l.filter(a => a.id === g).concat(l.filter(a => a.id !== g));
        return l[(o.turn || 0) % l.length];
    }
    /* every usual meal its own better dish: toast, a roll and a croissant do not all become the same bread. What is eaten most often chooses
       first; a dish moves on to its next choice when that gives another meal one of its own. -> { item id: dish id }. More meals than fitting
       dishes: the rest keep their first choice, and the page puts them into one box (eat-kitchen.js) */
    function share(p, o) {
        o = o || {}; const at = {}, out = {}, l = (p.items || []).slice().sort((a, b) => b.week - a.week).map(x => ({ id: x.id, l: others(x, p, o).map(a => a.id) })).filter(x => x.l.length);
        const give = (x, seen) => { for (const d of x.l) if (!at[d]) { at[d] = x; return true; } for (const d of x.l) { if (seen[d]) continue; seen[d] = 1; if (give(at[d], seen)) { at[d] = x; return true; } } return false; };
        l.forEach(x => { give(x, {}); }); Object.keys(at).forEach(d => { out[at[d].id] = d; }); return out;
    }
    const others = (x, p, o) => { const u = U[x.k]; if (!u || o && o.way === 'young') return []; let l = u[6].map(id => alt(id)).filter(a => fits(a, p, o && o.names ? o.names(a.id) : null)); if (o && o.way === 'slow') l = l.filter(a => !a.heavy).concat(l.filter(a => a.heavy)); if (o && o.period && x.slot === 'd') l = l.filter(a => IRON.indexOf(a.id) >= 0).concat(l.filter(a => IRON.indexOf(a.id) < 0)); return l; };

    /* ---------- the day, two ways ---------- */
    const DAYS = { d: 1, w: 7, m: 30, y: 365 };
    const zero = () => ({ kcal: 0, carbs: 0, eur: 0, min: 0 });
    /* -> { way, usual, friendly: {kcal, carbs, eur, min}, rows: [{ x, now, alt, then, side, keep }], open: how many items have no alternative yet }
       An item without an alternative counts the same on both sides: nothing is made to look better than it is. */
    function plan(p, o) {
        o = o || {}; const f = DAYS[o.span] || 1, way = o.way || wayOf(p, o.who), us = zero(), fr = zero(), rows = [], sides = {}, many = {}, given = share(p, Object.assign({}, o, { way })), no = neverWords(p); let open = 0;
        (p.items || []).forEach(x => {
            const now = valOf(p, x), a = swap(x, p, Object.assign({}, o, { way, given, turn: 0 })), t = x.week / 7 * f; let then = a ? { kcal: a.kcal, carbs: a.carbs, eur: a.eur, min: a.min } : now, side = null;
            if (!a && x.k !== 'ok') open++;
            if (a && way === 'slow' && SIDE[x.slot]) { const all = SIDE[x.slot].filter(y => !no.some(w => y[0].join(' ').toLowerCase().indexOf(w) >= 0)), s = all[(many[x.slot] || 0) % (all.length || 1)], room = Math.max(0, 7 - (sides[x.slot] || 0)), w = Math.min(x.week, room); if (s && w > 0) { many[x.slot] = (many[x.slot] || 0) + 1; sides[x.slot] = (sides[x.slot] || 0) + w; side = { n: s[0], kcal: s[1], carbs: s[2], eur: s[3], buy: s[4], part: w / x.week }; then = { kcal: a.kcal + s[1] * side.part, carbs: a.carbs + s[2] * side.part, eur: a.eur + s[3] * side.part, min: a.min }; } }
            ['kcal', 'carbs', 'eur', 'min'].forEach(k => { us[k] += now[k] * t; fr[k] += then[k] * t; }); rows.push({ x, now, alt: a, then, side, keep: x.k === 'ok' });
        });
        const round = z => ({ kcal: Math.round(z.kcal), carbs: Math.round(z.carbs), eur: r2(z.eur), min: Math.round(z.min) });
        const ord = { b: 0, l: 1, s: 2, d: 3, x: 4 }; rows.sort((a, b) => ord[a.x.slot] - ord[b.x.slot] || b.x.week - a.x.week);
        return { way, span: DAYS[o.span] ? o.span : 'd', usual: round(us), friendly: round(fr), rows, open };
    }
    /* ---------- 1 Jan 2027: one real day for the film "What I eat in a day" ----------
       An average day cannot be filmed (0.4 of a pizza). So: for each time of the day the meal that comes most often, and whatever is there
       every day, as often as it is eaten. -> {day: [{slot, u: {n, kcal, carbs, eur, min}, f: {...}}], usual, friendly, key} or {why}
       why: young | age | care (never for anybody growing or pregnant), few (fewer than two meals), little (the good day would be under 1,200 kcal) */
    function film(p, o) {
        o = o || {}; const way = o.way || wayOf(p, o.who), MAXD = 7; if (way === 'young') return { why: 'young' }; if (!o.who || o.who.age == null) return { why: 'age' }; if ((p.care || []).indexOf('pregnant') >= 0) return { why: 'care' };
        const rows = plan(p, Object.assign({}, o, { way, span: 'w' })).rows, top = {}, day = []; rows.forEach(r => { const t = top[r.x.slot]; if (!t || r.x.week > t.x.week) top[r.x.slot] = r; });
        const pick = rows.filter(r => r.x.week >= 7 || (r.x.slot !== 'x' && top[r.x.slot] === r)), one = (n, v) => ({ n: String(n).slice(0, 60), kcal: Math.round(v.kcal), carbs: Math.round(v.carbs), eur: r2(v.eur), min: Math.round(v.min) });
        const times = r => Math.max(1, Math.round(r.x.week / 7)), room = () => MAXD - day.length, li = o.li || 0;
        pick.forEach((r, i) => { const left = pick.length - i - 1; let n = Math.min(times(r), Math.max(1, room() - left)); for (; n > 0 && room() > 0; n--) { const sd = r.side ? r.side.n[li] : ''; day.push({ slot: r.x.slot, ...(r.x.at ? { at: r.x.at } : {}), u: one(r.x.n, r.now), f: one(r.alt ? r.alt.n[li] + (sd ? ' + ' + sd : '') : r.x.n, r.then) }); } });
        const sum = k => day.reduce((a, d) => { ['kcal', 'carbs', 'eur', 'min'].forEach(n => { a[n] += d[k][n]; }); return a; }, zero()), us = sum('u'), fr = sum('f'); us.eur = r2(us.eur); fr.eur = r2(fr.eur);
        if (day.length < 2 || !day.some(d => d.u.n !== d.f.n)) return { why: 'few' }; if (fr.kcal < 1200) return { why: 'little' };
        let h = 5381; const t = JSON.stringify(day.map(d => [d.slot, d.u.n, d.u.kcal, d.u.carbs, d.f.n, d.f.kcal, d.f.carbs])); for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
        return { day, usual: us, friendly: fr, key: 'd' + h.toString(36), ...(p.day ? { life: p.day } : {}) };
    }
    const slotAt = h => (h < 10.5 ? 'b' : h < 14.5 ? 'l' : h < 17 ? 's' : 'd');
    /* the one next meal: of what this person really eats at this time of day, another one every day, never a drink; the other times of day when there is none */
    function next(p, now, o) {
        o = o || {}; const d = new Date(now), at = slotAt(d.getHours() + d.getMinutes() / 60), ord = ['b', 'l', 's', 'd'], i = ord.indexOf(at), way = o.way || wayOf(p, o.who), given = way === 'young' ? null : share(p, Object.assign({}, o, { way })), day = Math.floor((now - d.getTimezoneOffset() * 6e4) / 864e5);
        for (let j = 0; j < 4; j++) {
            const s = ord[(i + j) % 4], l = (p.items || []).filter(x => x.slot === s && (way === 'young' ? true : !!swap(x, p, Object.assign({}, o, { way })))).sort((a, b) => b.week - a.week); if (!l.length) continue;
            /* what is eaten more often comes more often */
            const bag = []; l.forEach(x => { for (let n = 0; n < Math.max(1, Math.round(x.week)); n++) bag.push(x); }); const k = o.skip || 0, x = bag[(day * 3 + 1 + k) % bag.length], round = k;   /* first the dish whose things are on the shopping list, then the others (1 Jan 2027) */
            const a = way === 'young' ? null : swap(x, p, Object.assign({}, o, { way, given, turn: round })); return { slot: s, today: j === 0 || i + j < 4, x, now: valOf(p, x), alt: a, way };
        }
        return null;
    }
    /* the week so far: the newest weight against the one about a week before. -> { kg, state: 'on' | 'same' | 'up' | 'down' } or null */
    function week(weights, goal, now) {
        const l = (Array.isArray(weights) ? weights : []).filter(w => w && +w.kg > 20 && +w.ts && w.ts <= now).sort((a, b) => a.ts - b.ts); if (l.length < 2) return null; const z = l[l.length - 1]; if (now - z.ts > 8 * 864e5) return null;
        const o = l.filter(w => z.ts - w.ts >= 4 * 864e5 && z.ts - w.ts <= 11 * 864e5).pop(); if (!o) return null; const kg = Math.round((z.kg - o.kg) * 10) / 10;
        return { kg, state: goal === 'lose' ? (kg <= -1.6 ? 'fast' : kg <= -0.1 ? 'on' : kg < 0.3 ? 'same' : 'up') : Math.abs(kg) < 0.6 ? 'same' : kg < 0 ? 'down' : 'up' };
    }
    /* the budget: what the friendly week costs against it */
    const budget = (p, pl) => { const c = r2(pl.friendly.eur / (DAYS[pl.span] || 1) * 7); return p.budget == null ? null : { week: p.budget, cost: c, ok: c <= p.budget }; };

    /* ---------- a bank file, read on the phone ----------
       Only the lines of food shops, restaurants and delivery services are kept, added up per shop; everything else never leaves the phone.
       -> { text: 'REWE: 8x, 212.40 EUR' lines, n: shops, days } or null */
    const SHOP = /\b(rewe|edeka|aldi|lidl|netto|penny|kaufland|norma|real|tegut|globus|dm|rossmann|tesco|sainsbury'?s?|asda|morrisons|waitrose|co-?op|iceland|mercadona|carrefour|dia|eroski|consum|alcampo|hofer|billa|spar|migros|coop|lieferando|uber ?eats|wolt|deliveroo|just ?eat|glovo|gorillas|flink|too good to go|mc ?donald'?s?|burger king|kfc|subway|domino'?s?|pizza hut|starbucks|nordsee|dunkin|five guys|dean (and|&) david|hans im gl[uü]ck|vapiano|backwerk|kamps|le crobag|ditsch)\b|d[öo]e?ner|kebab|b[äa]cker|bakery|panader|pizz|sushi|ramen|restaurant|ristorante|imbiss|bistro|caf[eé]|grill|kiosk|supermar|lebensmittel|grocery|burger|eisdiele|gelat|kantine|mensa|canteen/i;
    function bank(csv) {
        const t = String(csv || '').replace(/^\ufeff/, ''), lines = t.split(/\r?\n/).filter(x => x.trim()).slice(0, 20000); if (lines.length < 2) return null;
        const first = lines.slice(0, 15).join('\n'), sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
        const cells = l => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === sep && !q) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; };
        const money = s => { let x = String(s).replace(/[€$£\s]|EUR|GBP/gi, ''); if (!/^[-+−]?\d{1,3}([.,' ]?\d{3})*([.,]\d{1,2})?$|^[-+−]?\d+([.,]\d{1,2})?$/.test(x)) return null; x = x.replace('−', '-'); const c = x.lastIndexOf(','), d = x.lastIndexOf('.'); if (c > d) x = x.replace(/\./g, '').replace(',', '.'); else x = x.replace(/,/g, ''); const n = parseFloat(x); return isFinite(n) ? n : null; };
        const day = s => { let m = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(s); if (m) return Date.UTC(+m[1], m[2] - 1, +m[3]); m = /\b(\d{1,2})[./](\d{1,2})[./](20\d\d|\d\d)\b/.exec(s); return m ? Date.UTC(+m[3] < 100 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1]) : null; };
        const by = {}; let lo = Infinity, hi = -Infinity;
        lines.forEach(l => {
            const c = cells(l), i = c.findIndex(x => SHOP.test(x) && money(x) == null); const dt = c.map(day).filter(x => x != null)[0]; if (dt != null) { lo = Math.min(lo, dt); hi = Math.max(hi, dt); } if (i < 0) return;
            const am = c.filter(x => /[.,]\d{1,2}\b/.test(x)).map(money).filter(x => x != null && x); const a = am.filter(x => x < 0)[0] != null ? am.filter(x => x < 0)[0] : null; if (a == null || a < -1000) return;
            /* only the shop's name: no number, no card, no address */
            const m = SHOP.exec(c[i])[0], n = str(c[i].length <= 28 && !/\d{4,}/.test(c[i]) ? c[i] : m, 28).replace(/\d{2,}/g, '').replace(/\s+/g, ' ').trim() || m, k = n.toLowerCase(); by[k] = by[k] || { n, c: 0, s: 0 }; by[k].c++; by[k].s -= a;
        });
        const l = Object.keys(by).map(k => by[k]).sort((a, b) => b.s - a.s).slice(0, 40); if (!l.length) return null; const days = hi > lo ? Math.round((hi - lo) / 864e5) + 1 : 30;
        return { text: 'Food spending from a bank file, ' + days + ' days:\n' + l.map(x => x.n + ': ' + x.c + 'x, ' + x.s.toFixed(2) + ' EUR').join('\n'), n: l.length, days };
    }

    return { NO, HOUSE, label, WAYS, SLOTS, A, U, PICK, TILES, ASKS, tileOf, fromTiles, toggleTile, step, SIDE, TAGS, GROUP, CARE, IRON, DAYS, blank, clean, item, merge, ready, missing, photo, kindOf, ageOf, wayOf, strictOk, alt, fits, swap, others, share, plan, film, slotAt, next, week, budget, bank, kinds: Object.keys(U) };
});
