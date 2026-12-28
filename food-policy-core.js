/* LOWiSPIKE Food Intelligence Engine: JA / SELTEN / NEIN policy (queue step scanfe-d, spec queue/FOOD-ENGINE-SPEC.md
   sections 2, 8, 9). Pure, node-testable UMD module: window.LowiFoodPolicy. Loaded after ingredient-core.js and before
   food-engine-core.js.

   The rules live in data/food-policy/lowispike-policy.v1.json (versioned, auditable). The copy between the POLICY-JSON
   markers below is generated from that file by `node scripts/sync-policy.cjs` so the app needs no fetch;
   tests/food-policy.test.cjs fails when the two differ.

   applyPolicy({product, ingredients, glucose, serving, profile}) collects every matching rule and returns the strictest
   verdict, named by the earliest stage in the priority order safety > medical > policy > quality > glucose. JA only comes
   from a JA rule; protein, claims and scores never lift a NEIN; without a JA rule the best a product gets is SELTEN. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiFoodPolicy = api;
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';

    /*POLICY-JSON*/const POLICY_JSON = {"version":"lowispike-policy.v1","date":"2026-10-23","source":"Master Knowledge v3 (data/food-policy/master-knowledge.v3.md), sections 4 to 8 and 20, plus the everyday food list in data/food-policy/everyday-foods.v1.json. Owner-written logic; additions by Maya are marked there for owner review.","expertReviewed":false,"verdicts":{"JA":"Everyday choice in normal amounts (shown as Everyday / Alltag / Diario)","SELTEN":"Small portion: keep to the portion, best with a meal (shown as Small portion / Kleine Portion / Porción pequeña; no frequency)","NEIN":"Skip it: pick a swap instead (shown as Skip it / Lieber nicht / Mejor no)"},"priority":["safety","medical","policy","quality","glucose","cravings","satiety","alternative","energy"],"combine":"The strictest verdict of all matching rules wins; ties are named by the earliest stage in priority. JA only comes from a JA rule. Nothing (protein, fibre, fat, a claim or a score) can lift a safety, medical or policy NEIN. Without a JA rule a product is at best SELTEN. Energy notes (stage energy, verdict NOTE: a big portion of nuts or cheese is a lot of energy) never change the verdict; they are shown as a separate energy line (owner decision 28 Oct 2026: keep blood-sugar / insulin impact, calories and portion apart).","defaults":{"noRule":"SELTEN","portionG":{"nuts":30,"cheese":30,"berries":80,"milk":50}},"categories":{"eggs":{"name":"\\bei(er)?\\b|\\begg|vollei|hühnerei|spiegelei|rührei|ruehrei|frühstücksei|omelett|huevos?\\b|œufs?","off":["en:eggs","en:chicken-eggs"]},"poultry":{"name":"hähnchen|haehnchen|hühnchen|huhn|chicken|pute|puten|truthahn|turkey|pollo|pavo|geflügel|poultry|\\bente\\b|entenbrust|\\bduck|\\bpato\\b","off":["en:poultries","en:chickens","en:turkeys"]},"lean_beef":{"name":"rindersteak|rinderfilet|rinderhüfte|beef steak|lean beef|ternera|rinderhack|tatar|lammfleisch|lammkeule|lammkotelett|lammfilet|\\blamm\\b|\\blamb\\b|cordero|kalbfleisch|kalbs|\\bveal\\b|hirsch|venison|rehfleisch|rindfleisch|rinderbraten|beef mince|ground beef|hackfleisch rind|\\bsteak|rumpsteak|hüftsteak|entrecôte|entrecote|filetsteak|\\bfilete de ternera|roastbeef|roast beef|beef patty|burger patty|rinderhack|carne picada de ternera|\\bbeef\\b|\\brind\\b","off":["en:beef","en:beef-meat"]},"fish":{"name":"lachs|salmon|kabeljau|\\bcod\\b|forelle|trout|seelachs|thunfisch|tuna|makrele|mackerel|hering|pescado|fischfilet|fish fillet|garnele|shrimps?|prawns?|gambas|camarones|krabben|muschel|mussels?|mejillones|tintenfisch|squid|calamar|pulpo|octopus|sardine|sardinas?|dorade|wolfsbarsch|sea bass|lubina|zander|scholle|pangasius|seafood|meeresfrüchte|mariscos|atún|salmón|bacalao|merluza|hake|anchovis|anchov|boquerones|\\bfish\\b|\\bfisch\\b","off":["en:fishes","en:fresh-fish"]},"nonstarchy_veg":{"name":"brokkoli|broccoli|spinat|spinach|zucchini|paprika|gurke|cucumber|salat|lettuce|blumenkohl|cauliflower|grüne bohnen|green beans|champignon|pilze|mushroom|kohl\\b|rotkohl|tomate|tomato|aubergine|spargel|asparagus|verdura|espinaca|zwiebel|\\bonions?|cebolla|knoblauch|garlic|\\bajo\\b|karotte|möhre|moehre|carrots?|zanahoria|sellerie|celery|apio|radieschen|radish|rábano|grünkohl|\\bkale\\b|lauch|porree|\\bleeks?\\b|puerro|rosenkohl|brussels|okra|fenchel|fennel|hinojo|rucola|rocket|arugula|mangold|chard|acelga|pak ?choi|bok choy|kohlrabi|weißkohl|wirsing|chinakohl|sauerkraut|kimchi|artischocke|artichoke|alcachofa|oliven|\\bolives?\\b|aceitunas?|pepino|calabac[ií]n|br[óo]coli|coliflor|champiñon|setas|tomates?|lechuga|kräuter|\\bherbs?\\b|petersilie|parsley|perejil|basilikum|basil|albahaca|koriander|cilantro|ingwer|ginger|jengibre|zitrone|\\blemons?\\b|lim[óo]n|limette|\\blimes?\\b|essiggurke|gewürzgurke|pickles?\\b|konjac|konjak|shirataki|nori|algen|seaweed|bohnen grün|jud[ií]as verdes|espárrago|berenjena|pimiento|eggplant|bell pepper|peppers?\\b|cabbage|\\bcoles?\\b|repollo|r[úu]cula|colinabo|pepinillos?|hierbas|spinat|espinacas|spargel|gemüse|vegetables?|veggies|verduras?|ensalada|salad\\b|lettuce|pilze|oregano|or[ée]gano|thymian|\\bthyme\\b|tomillo|rosmarin|rosemary|romero|\\bdill\\b|eneldo|minze|schnittlauch|chives|cebollino|salbei|\\bsage\\b|majoran|marjoram|mejorana|lorbeer|bay lea|hojas de laurel|estragon|tarragon|kreuzkümmel|\\bcumin\\b|comino|kurkuma|turmeric|c[úu]rcuma|muskat|nutmeg|nuez moscada|chilipulver|chil[il]i? powder|chil[il]i? flakes|chiliflocken|chile en polvo|currypulver|curry powder|curry en polvo|piment[óo]n|knoblauchpulver|garlic powder|ajo en polvo|zwiebelpulver|onion powder|cebolla en polvo|\\bsalsa\\b|\\bpfeffer\\b|pimienta|\\bsalz\\b|\\bsalt\\b|meersalz|sea salt|\\bsal\\b","off":["en:vegetables","en:fresh-vegetables","en:leaf-vegetables"]},"plain_yoghurt_quark":{"name":"naturjoghurt|joghurt natur|griechischer joghurt|greek yog|plain yog|natural yog|magerquark|speisequark|\\bquark\\b|skyr natur|\\bskyr\\b|yogur natural|yogur griego|yogures? natural","off":["en:plain-yogurts","en:quark","en:greek-style-yogurts"]},"unsweetened_drink":{"name":"mineralwasser|\\bwasser\\b|water|agua|\\btee\\b|\\btea\\b|kräutertee|grüntee|kaffee|coffee|espresso|café|(^|\\s)té(\\s|$)|infusión|tisana|matcha","off":["en:waters","en:teas","en:coffees","en:unsweetened-beverages"]},"whole_food_fat":{"name":"olivenöl|olive oil|aceite de oliva|avocado|aguacate|butter\\b|butterschmalz|\\bghee\\b|mantequilla|kokosöl|coconut oil|aceite de coco|\\bsahne\\b|schlagsahne|\\bcream\\b|nata\\b|schmand|crème fraîche|creme fraiche|saure sahne|sour cream|leinöl|linseed oil|flaxseed oil|avocadoöl|avocado oil|kokosmilch|coconut milk|leche de coco","off":["en:olive-oils","en:avocados"]},"nuts":{"name":"nüsse|nuesse|\\bnuts?\\b|nuss|mandeln|almonds?|erdnüsse|peanuts?|cashew|pistazien|walnuss|walnut|haselnüsse|hazelnuts?|macadamia|pekan|pecan|almendras?|cacahuetes?|\\bchia|leinsamen|flax ?seeds?|linaza|kürbiskerne|pumpkin seeds|pipas de calabaza|sonnenblumenkerne|sunflower seeds|pipas|sesam|sesame|sésamo|hanfsamen|hemp seeds|semillas|kerne\\b|seeds\\b|paranüsse|brazil nuts|nueces|avellanas|pistazien|pistachios?|pistachos|anacardos|cacahuetes|pecans?|pekannüsse|macadamia|almendras","off":["en:nuts","en:peanuts","en:almonds","en:nuts-and-their-products"]},"cheese":{"name":"käse|kaese|cheese|gouda|emmentaler|cheddar|parmesan|mozzarella|feta|queso","off":["en:cheeses"]},"legumes":{"name":"linsen|lentils?|kichererbsen|chickpeas?|bohnen|beans\\b|hummus|lentejas|garbanzos|edamame|alubias|\\bjud[ií]as?\\b(?! verdes?)|frijoles","off":["en:legumes","en:pulses"]},"sweet_potato":{"name":"süßkartoffel|suesskartoffel|sweet potato|batata|boniato","off":["en:sweet-potatoes"]},"protein_product":{"name":"high[- ]?protein|protein|eiweiß|eiweiss|proteína","off":["en:protein-bars","en:protein-powders","en:dietary-supplements"]},"processed_meat":{"name":"wurst|würstchen|aufschnitt|nugget|cordon bleu|paniert|breaded|frikadelle|leberkäse|sausage|salchichas?|embutido|fleischwurst|geflügelwurst|putenschinken|hähnchenschinken|turkey ham|chicken ham|jamón de pavo","off":["en:sausages","en:prepared-meats"]},"sugar_drink":{"name":"\\bcola\\b|limonade|lemonade|\\bsoda\\b|eistee|ice tea|iced tea|energy|fanta|sprite|brause|softdrink|soft drink|refresco|milchshake|milkshake|sugary drinks?|süßgetränk|bebida azucarada|zero or diet|diet drink|diet soda|light drink|refresco zero","off":["en:sodas","en:sweetened-beverages","en:colas","en:energy-drinks","en:iced-teas"]},"juice":{"name":"saft\\b|säfte|juice|zumo|jugo|nektar|nectar|schorle","off":["en:fruit-juices","en:juices-and-nectars","en:fruit-nectars"]},"smoothie":{"name":"smoothie|batidos? de frutas?","off":["en:smoothies"]},"candy_dessert":{"name":"pudding|dessert|postre|schokolade|chocolate|chocolat|bonbon|candy|gummibär|fruchtgummi|weingummi|lakritz|keks|kekse|cookie|biscuit|kuchen|cake|torte(?!ll)|waffel|\\beis\\b|eiscreme|ice cream|helado|praline|schokoriegel|müsliriegel|marzipan|nougat|creme brulee|mousse|tiramisu|donut|muffin|croissant|pastel(?!\\s+(?:salad[oa]|(?:de|con)\\s+(?:calabac[ií]n|verduras?|carne|pollo|pavo|pescado|at[uú]n|salm[oó]n|merluza|bacalao|gambas?|cangrejo|ternera|cerdo|jam[oó]n|huevos?|espinacas?|br[oó]coli|coliflor|berenjenas?|puerros?|champi[nñ]ones|setas|esp[aá]rragos|repollo)))|tarta|bizcocho|galletas?|caramelos?|brownies?|cupcakes?|^\\s*sweets\\s*$|süßigkeiten|dulces\\b|pfeffernüsse|pfeffernuesse|after eight","off":["en:desserts","en:puddings","en:candies","en:confectioneries","en:chocolates","en:biscuits","en:cakes","en:ice-creams","en:sweet-snacks"]},"starch_rice":{"name":"\\breis\\b|basmati|jasmin|risotto|milchreis|\\brice\\b|\\barroz\\b|sushi|onigiri|paella|biryani|pilaw|pilaf|reisnudel|rice noodles?|fried rice|bratreis|congee","off":["en:rices","en:rice"]},"starch_bread":{"name":"brot\\b|brötchen|croutons?|picatostes|broetchen|toast|bread|baguette|ciabatta|semmel|wrap|tortilla(?! francesa)|\\bpan\\b|pita|bagel|knäckebrot|zwieback|pizza|flammkuchen|calzone|burrito|quesadilla|\\btacos?\\b|knödel|klöße|kloesse|dumplings?|blätterteig|puff pastry|pfannkuchen|pancakes?|crêpes?|crepes?|empanadas?|samosas?|frühlingsrolle|spring rolls?|burger bun|hamburger|cheeseburger|döner|doner|kebab im brot|sandwich|bocadillo|\\bnaan\\b|chapati|roti\\b|arepa|\\bburgers?\\b","off":["en:breads","en:sliced-breads","en:toasts"]},"starch_pasta":{"name":"spaghetti|nudeln|pasta|penne|fusilli|farfalle|tagliatelle|lasagne|makkaroni|macaroni|maccheroni|spätzle|gnocchi|noodles|tortellini|tortelloni|ravioli|maultasche|tallarines|espaguetis?|macarrones","off":["en:pastas","en:noodles"]},"starch_potato":{"name":"kartoffel(?!chips)|potato(?!.?chips)|pommes|fries|patata|kroketten|kartoffelpüree|rösti","off":["en:potatoes","en:french-fries"]},"breakfast_cereal":{"name":"cornflakes|cerealien|cereal|müsli|muesli|granola|crunchy|choco pops|cereales","off":["en:breakfast-cereals"]},"chips_snack":{"name":"chips|crisps|flips|cracker|salzstangen|brezel|pretzel|popcorn|nachos|tortilla chips|patatas fritas","off":["en:chips-and-fries","en:crisps","en:salty-snacks","en:appetizers"]},"sweet_sauce":{"name":"ketchup|bbq|barbecue|chilisauce süß|sweet chili|teriyaki|honig-senf|sirup|syrup|marmelade|konfitüre|jam\\b|aufstrich|nutella|honig\\b|\\bhoney\\b|\\bmiel\\b|agavendicksaft|agave|ahornsirup|maple syrup|jarabe de arce|kétchup|sweet sauce|süße soße|süße sauce|salsa dulce|barbacoa|agridulce|sweet and sour|süß-sauer|süßsauer|sweet chilli","off":["en:ketchup","en:barbecue-sauces","en:sweet-spreads","en:jams","en:syrups"]},"coated_nuts":{"name":"honig[- ]?mantel|honig[- ]?(mandel|nüss|nuss|erdnüss|erdnuss|cashew|pekan|walnüss|walnuss|haselnüss|macadamia|pistazie)|honey[- ]?(almond|nut|cashew|peanut|pecan|walnut|hazelnut|macadamia|pistachio)|gebrannt|kandiert|candied|glasiert|glazed|karamell|caramel|schoko[- ]?(mandeln|nüsse|erdnüsse)|dragee|honey roasted|garrapiñad|(almendra|nuez|nueces|cacahuete|man[ií]|anacardo|avellana|pistacho|pecana|macadamia|frutos secos)[a-zñ]*\\s+(con miel|a la miel|garrapiñad|caramelizad|acaramelad|confitad|bañad|glasead)|garrapiñad","off":["en:coated-nuts","en:candied-nuts"]},"sweet_salty":{"name":"süß\\s*(&|und|-)\\s*salzig|suess\\s*(&|und)\\s*salzig|sweet\\s*(&|and|n)\\s*salty|dulce y salado|studentenfutter|trail mix|nussmix|genuss[- ]?mix","off":["en:trail-mixes"]},"pork":{"name":"schwein|pork|cerdo|speck\\b|bacon|salam[ei]|chorizo|mortadella|leberwurst|\\bham\\b|schinken|jamón|prosciutto|serrano|pancetta|kassler|leberkäse","off":["en:pork","en:pork-and-its-products","en:pork-meat","en:salamis","en:hams"]},"alcohol":{"name":"\\bbier\\b|\\bbeer\\b|\\bwein\\b|\\bwine\\b|wodka|vodka|whisk(e)?y|\\brum\\b|likör|liqueur|gin\\b|sekt|prosecco|champagner|cerveza|\\bvino\\b|\\balcohol\\b|\\balkohol\\b","off":["en:alcoholic-beverages","en:beers","en:wines","en:spirits"]},"plant_protein":{"name":"\\btofu\\b|räuchertofu|tempeh","off":["en:tofu","en:tempeh"]},"fresh_cheese":{"name":"frischkäse|frischkaese|cream cheese|cottage cheese|hüttenkäse|huettenkaese|körniger frischkäse|ricotta|queso fresco|requesón|labneh|queso crema","off":["en:cream-cheeses","en:cottage-cheeses","en:fresh-cheeses"]},"halloumi":{"name":"halloumi|grillkäse|bratkäse|grill cheese","off":["en:halloumi"]},"starch_grain":{"name":"haferflocken|\\bhafer|\\boats?\\b|oatmeal|porridge|\\bavena\\b|quinoa|couscous|cusc[úu]s|bulgur|\\bhirse\\b|\\bmillet\\b|polenta|grieß|griess|semolina|sémola|reiswaffel|rice cakes?|maiswaffel|corn ?cakes?|tortitas de arroz|\\bmais\\b|\\bcorn\\b|sweetcorn|ma[íi]z\\b|buchweizen|buckwheat|amaranth|cornmeal|maismehl|weizenmehl|wheat flour|harina de trigo|\\bflour\\b|\\bmehl\\b|\\bharina\\b","off":["en:oat-flakes","en:rolled-oats","en:porridges","en:quinoa","en:couscous","en:bulgur","en:rice-cakes","en:puffed-rice-cakes","en:sweet-corns","en:polentas","en:semolinas"]},"sweet_fruit":{"name":"banane|\\bbananas?\\b|plátano|\\bmangos?\\b|datteln|\\bdates?\\b|dátiles|weintrauben|\\btrauben|\\bgrapes?\\b|\\buvas\\b|ananas|pineapple|\\bpiña\\b|feigen|\\bfigs?\\b|higos|rosinen|raisins?|\\bpasas\\b|trockenobst|dried fruits?|frutas? secas?|frutas? deshidratadas?|orejones|\\bkaki\\b|persimmon|litschi|lychee|kochbanane|plantains?|plátano macho|sweet fruit|süßes obst|fruta dulce","off":["en:bananas","en:mangoes","en:dates","en:grapes","en:pineapples","en:figs","en:raisins","en:dried-fruits"]},"fruit_whole":{"name":"\\bapfel|äpfel|\\bapples?\\b|manzanas?|\\bbirnen?\\b|\\bpears?\\b|\\bperas?\\b|\\boranges?\\b|naranjas?|mandarine|clementine|\\bkiwis?\\b|pfirsich|peach|melocot[óo]n|pflaume|\\bplums?\\b|ciruela|kirsche|cherr|cerezas?|aprikose|apricot|albaricoque|melone|\\bmelons?\\b|sandía|watermelon|grapefruit|pomelo|granatapfel|pomegranate|granada|\\bfruit\\b|\\bobst\\b|\\bfruta\\b","off":["en:fresh-fruits","en:berries","en:apples","en:pears","en:oranges","en:strawberries","en:raspberries","en:blueberries"]},"milk":{"name":"milch\\b|\\bmilk\\b|leche\\b|vollmilch|fettarme milch|h-milch|\\blatte\\b|cappuccino|flat white|milchkaffee|café con leche|cafe con leche|kakao mit milch","off":["en:milks","en:cow-milks"]},"nut_butter":{"name":"erdnussbutter|erdnussmus|peanut butter|mandelmus|nussmus|cashewmus|almond butter|cashew butter|crema de cacahuete|mantequilla de cacahuete|tahini|tahin","off":["en:nut-butters","en:peanut-butters"]},"breaded":{"name":"paniert|breaded|nuggets?|fischstäbchen|fish ?fingers|fish ?sticks|cordon bleu|schnitzel|empanad|rebozad|frittiert|deep[- ]fried|tempura|backfisch|onion rings|zwiebelringe|\\bcrispy\\b|knusper|fried chicken|crispy chicken|chicken strips|chicken tenders|popcorn chicken|chicken wings|pollo frito|frittiert|fritiert|churros?|palitos de pescado|varitas de pescado","off":["en:breaded-products","en:fish-fingers","en:breaded-fish"]},"berries":{"name":"beeren|berries|berry|erdbeer|strawberr|\\bfresas?\\b|himbeer|raspberr|frambuesa|heidelbeer|blaubeer|blueberr|arándano|brombeer|blackberr|mora\\b|johannisbeer|currant","off":["en:berries","en:strawberries","en:raspberries","en:blueberries"]},"sugar_word":{"name":"^\\s*(brauner |weißer |brown |white |raw |cane |icing |powdered )?(sugar|zucker|azúcar)( moreno| blanco| glas)?\\s*$|rohrzucker|puderzucker|kokosblütenzucker|coconut sugar|traubenzucker|dextrose|\\bsirup\\b|\\bsyrup\\b|\\bjarabe\\b|glucosesirup|melasse|molasses|added sugar|zugesetzter zucker|azúcar añadido","off":["en:sugars","en:syrups"]}},"thresholds":{"sugarHeavySolidPer100":15,"sugarDrinkPer100ml":2.5,"unsweetenedSugarMaxPer100":0.5,"plainYoghurtSugarMaxPer100":6,"lowSugarMaxPer100":5,"lowSugarMaxPer100ml":2.5},"rules":[{"id":"safety.allergen","stage":"safety","verdict":"NEIN","when":"one of the user's allergens is in the ingredients","why":"Contains {0}, which is on your allergy list"},{"id":"safety.allergen_unknown","stage":"safety","verdict":"SELTEN","when":"the user has allergies and the ingredients are missing or unreadable","why":"Ingredients missing, so your allergens cannot be ruled out"},{"id":"medical.avoid","stage":"medical","verdict":"NEIN","when":"a category on the user's medical/avoid list matches","why":"On your avoid list ({0})"},{"id":"policy.pork","stage":"policy","verdict":"NEIN","when":"pork: category, name or ingredient","why":"Pork product"},{"id":"policy.alcohol","stage":"policy","verdict":"NEIN","when":"alcohol: category, name or ingredient","why":"Alcoholic drink or alcohol inside"},{"id":"policy.sugar_drink","stage":"policy","verdict":"NEIN","when":"a drink with added sugar or at least sugarDrinkPer100ml sugar per 100 ml, or a soft drink category (smoothies have their own rule, policy.smoothie)","why":"Sugary drink: liquid sugar hits fast"},{"id":"policy.juice","stage":"policy","verdict":"NEIN","when":"fruit juice, nectar or juice spritzer","why":"Juice is liquid sugar, even without added sugar"},{"id":"policy.smoothie","stage":"policy","verdict":"NEIN","when":"a fruit smoothie. Master Knowledge v3 lists typical smoothies as NEIN; since Oct 25 2026 they get their own reason so a smoothie is not called a soda (blending leaves less intact fibre than whole fruit; NHS counts smoothie sugar as free sugar). Added sugar or a soft-drink category still adds policy.sugar_drink","why":"Smoothie: blended fruit, less fibre than whole fruit"},{"id":"policy.zero_drink","stage":"policy","verdict":"NEIN","when":"a drink sweetened with sweeteners (Zero/light soft drinks) as a habitual replacement","why":"Sweetened 'zero' drink: keeps the sweet habit going"},{"id":"policy.candy_dessert","stage":"policy","verdict":"NEIN","when":"candy, chocolate, biscuits, cakes, ice cream, puddings and other conventional sweet desserts (sweetened high-protein desserts included)","why":"Sweets or sweet dessert"},{"id":"policy.sugar_heavy","stage":"policy","verdict":"NEIN","when":"a solid food with at least sugarHeavySolidPer100 g sugar per 100 g and added sugar (or no ingredient list to prove otherwise); fruit, plain dairy and dried-fruit-only lists excluded","why":"Sugar-heavy ({0} g sugar per 100 g), treated like sweets"},{"id":"policy.coated_nuts","stage":"policy","verdict":"NEIN","when":"nuts with a sugar/honey/chocolate coating, or nuts with added sugar in the first three ingredients","why":"Sugar-coated nuts"},{"id":"policy.starch_staple","stage":"policy","verdict":"NEIN","when":"rice, bread (whole-grain too), regular pasta, potatoes, breakfast cereals","why":"Starchy staple: a large load of fast carbohydrate"},{"id":"policy.chips_snack","stage":"policy","verdict":"NEIN","when":"chips, crisps, crackers, pretzels and similar processed snacks","why":"Processed starchy snack"},{"id":"policy.sweet_sauce","stage":"policy","verdict":"NEIN","when":"ketchup, BBQ and other sweet sauces, syrups, jams and sweet spreads","why":"Sweet sauce or spread"},{"id":"policy.starch_grain","stage":"policy","verdict":"NEIN","when":"oats, quinoa, couscous, bulgur, millet, polenta, semolina, corn, rice cakes, flour (Master Knowledge section 7)","why":"Grain or starchy base: a large load of carbohydrate"},{"id":"policy.sugar","stage":"policy","verdict":"NEIN","when":"sugar or syrup itself, in any form (Master Knowledge section 7)","why":"Sugar or syrup: added sugar"},{"id":"policy.sweet_fruit","stage":"policy","verdict":"NEIN","when":"banana, mango, dates, grapes, pineapple, figs, dried fruit (Master Knowledge section 7)","why":"Very sweet fruit: a lot of sugar at once"},{"id":"policy.breaded","stage":"policy","verdict":"NEIN","when":"breaded, battered or deep-fried foods (Master Knowledge section 7)","why":"Breaded or fried: a crust of fast starch"},{"id":"policy.wholegrain_pasta","stage":"policy","verdict":"SELTEN","when":"whole-grain or legume pasta","why":"Whole-grain pasta: still a lot of carbohydrate, keep it small"},{"id":"policy.nuts_large","stage":"energy","verdict":"NOTE","when":"plain nuts above defaults.portionG.nuts per serving: an energy note next to the verdict, never the verdict itself (owner decision 28 Oct 2026; Master Knowledge section 23 calls them energy-dense, not a blood-sugar driver)","why":"Plain nuts: a large portion ({0} g) is a lot of energy"},{"id":"policy.cheese_large","stage":"energy","verdict":"NOTE","when":"cheese above defaults.portionG.cheese per serving: an energy note next to the verdict, never the verdict itself (owner decision 28 Oct 2026)","why":"Cheese: a large portion ({0} g) is a lot of energy"},{"id":"policy.legumes","stage":"policy","verdict":"SELTEN","when":"lentils, chickpeas, beans, hummus","why":"Legumes: fibre and protein, but still carbohydrate"},{"id":"policy.sweet_potato","stage":"policy","verdict":"SELTEN","when":"sweet potato","why":"Sweet potato: only in controlled portions"},{"id":"policy.fruit_whole","stage":"policy","verdict":"SELTEN","when":"apples, pears, citrus, stone fruit, melon, berries: whole fruit in a small portion (Master Knowledge sections 6 and 20)","why":"Whole fruit: a small portion"},{"id":"policy.berries_large","stage":"policy","verdict":"SELTEN","when":"berries above a small handful (80 g) per serving (Master Knowledge section 20)","why":"Berries: a bowlful is more sugar than a handful"},{"id":"policy.halloumi","stage":"policy","verdict":"SELTEN","when":"halloumi and grilling cheese (Master Knowledge section 6)","why":"Halloumi: salty and rich, keep the portion small"},{"id":"policy.nut_butter","stage":"policy","verdict":"SELTEN","when":"peanut butter, nut butters, tahini: easy to eat in large amounts (Master Knowledge section 6)","why":"Nut butter: one spoon fits, the jar goes fast"},{"id":"policy.protein_product","stage":"policy","verdict":"SELTEN","when":"processed protein products (protein isolate, protein claims); protein never makes a product green","why":"Processed protein product: protein does not make it a standard choice"},{"id":"policy.processed_meat","stage":"policy","verdict":"SELTEN","when":"sausages, cold cuts, breaded meat (non-pork)","why":"Processed meat"},{"id":"policy.sweet_salty","stage":"policy","verdict":"SELTEN","when":"sweet-and-salty snack mixes","why":"Sweet and salty snack mix"},{"id":"policy.incomplete","stage":"policy","verdict":"SELTEN","when":"the ingredients are missing, unreadable or cut off and no NEIN rule applies (provisional yellow)","why":"Ingredients missing or incomplete: provisional rating"},{"id":"quality.added_sugar_top","stage":"quality","verdict":"SELTEN","when":"added sugar in the first three ingredients, and more than 5 g sugar per 100 g (2.5 g per 100 ml); at or under that the EU calls it low sugar, Regulation (EC) 1924/2006","why":"Added sugar near the top"},{"id":"quality.sweetener","stage":"quality","verdict":"SELTEN","when":"a sweetener or sugar alcohol anywhere","why":"Has a sweetener ({0})"},{"id":"quality.refined_top","stage":"quality","verdict":"SELTEN","when":"refined starch in the first three ingredients","why":"Refined starch near the top ({0})"},{"id":"quality.claims_ignored","stage":"quality","verdict":null,"when":"marketing claims (High Protein, Low Carb, Keto, Zero, Sugar free, Organic, Gluten free) are recorded but never approve","why":"Claims on the pack do not change the rating"},{"id":"glucose.higher","stage":"glucose","verdict":"NEIN","when":"Higher estimated blood sugar impact for the serving (24 Oct 2026: the Food check never says a higher spike estimate is fine, same as meals)","why":"Higher estimated blood sugar impact for this serving"},{"id":"glucose.insufficient","stage":"glucose","verdict":"SELTEN","when":"not enough data to estimate and no whole-food JA rule","why":"Not enough data to estimate: provisional rating"},{"id":"ja.eggs","stage":"policy","verdict":"JA","when":"eggs","why":"Eggs","wholeFood":true},{"id":"ja.poultry","stage":"policy","verdict":"JA","when":"unbreaded chicken or turkey","why":"Chicken or turkey","wholeFood":true},{"id":"ja.lean_beef","stage":"policy","verdict":"JA","when":"lean beef","why":"Lean beef","wholeFood":true},{"id":"ja.fish","stage":"policy","verdict":"JA","when":"fresh fish","why":"Fish","wholeFood":true},{"id":"ja.nonstarchy_veg","stage":"policy","verdict":"JA","when":"non-starchy vegetables","why":"Non-starchy vegetables","wholeFood":true},{"id":"ja.plain_yoghurt_quark","stage":"policy","verdict":"JA","when":"plain yoghurt, Greek yoghurt, quark or skyr: ingredient list known, no added sugar, no sweetener, sugar at most plainYoghurtSugarMaxPer100","why":"Plain yoghurt or quark, nothing added"},{"id":"ja.unsweetened_drink","stage":"policy","verdict":"JA","when":"water, tea or coffee with no sugar and no sweetener","why":"Unsweetened drink"},{"id":"ja.whole_food_fat","stage":"policy","verdict":"JA","when":"olive oil, avocado","why":"Whole-food fat in normal amounts","wholeFood":true},{"id":"ja.plant_protein","stage":"policy","verdict":"JA","when":"plain tofu or tempeh","why":"Tofu or tempeh: plant protein","wholeFood":true},{"id":"ja.fresh_cheese","stage":"policy","verdict":"JA","when":"cream cheese, cottage cheese, ricotta without added sugar (Master Knowledge section 5)","why":"Fresh cheese without sugar","wholeFood":true},{"id":"ja.berries_small","stage":"policy","verdict":"JA","when":"plain berries, a small handful (80 g or less) per serving","why":"Berries in a small handful","wholeFood":true},{"id":"policy.milk_glass","stage":"policy","verdict":"SELTEN","when":"milk to drink: more than a splash (about 50 ml) per serving, or plain milk with no coffee or tea around it (Master Knowledge v3, the milk portion rule)","why":"Milk by the glass: a lot of milk sugar as a liquid"},{"id":"ja.milk","stage":"policy","verdict":"JA","when":"milk as a splash (about 50 ml or less) in coffee or tea, no sugar added; plant drinks are rated by their own rules","why":"A splash of milk without added sugar","wholeFood":true},{"id":"ja.nuts_moderate","stage":"policy","verdict":"JA","when":"plain nuts (ingredient list known, no added sugar, no coating) at any portion; above defaults.portionG.nuts the energy note policy.nuts_large is added","why":"Plain nuts or seeds: few usable carbs"},{"id":"ja.cheese_moderate","stage":"policy","verdict":"JA","when":"cheese with no added sugar at any portion; above defaults.portionG.cheese the energy note policy.cheese_large is added","why":"Cheese without added sugar: hardly any carbs"}]};/*END-POLICY-JSON*/;

    const POLICY = POLICY_JSON;
    const RANK = {JA: 0, SELTEN: 1, NEIN: 2};
    const STAGE_ORDER = {};
    POLICY.priority.forEach((s, i) => { STAGE_ORDER[s] = i; });
    const RULE = {};
    POLICY.rules.forEach((r, i) => { RULE[r.id] = Object.assign({order: i}, r); });
    const CAT_RX = {};
    for (const k of Object.keys(POLICY.categories)) CAT_RX[k] = new RegExp(POLICY.categories[k].name, 'i');
    const T = POLICY.thresholds;
    const PORK_SPECIES_RX = /schwein|pork|cerdo|porc/;
    const NOT_PORK_RX = /pute|truthahn|turkey|geflügel|gefluegel|poultry|hähnchen|haehnchen|chicken|\brind|beef|vegan|vegetar|veggie|pflanzlich|plant[- ]based/;
    const PLANT_RX = /vegan|vegetar|veggie|pflanzlich|plant[- ]based/;
    const PORK_TAGS = ['en:pork', 'en:pork-and-its-products', 'en:pork-meat', 'pork', 'pork-and-its-products', 'pork-meat'];

    const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
    const low = s => String(s == null ? '' : s).toLowerCase().normalize('NFC');
    const CHIPS_BRAND = /\b(funny[- ]?frisch|pringles|lay'?s|chio|crunchips|walkers|doritos|tyrrells|pomb[äa]r|kettle chips|lorenz)\b/;
    const PLANT_MILK = /kokos|coconut|\bcoco\b|mandel|almond|almendra|soja|\bsoy|hafer|\boat|avena|reismilch|rice milk|arroz|cashew|erbsen|pea milk|plant/;
    const fmt = (s, args) => String(s).replace(/\{(\d)\}/g, (m, i) => (args && args[i] != null ? args[i] : ''));

    // Category keys for a product, from its name/brand and Open Food Facts category tags.
    const COATED_NUT_WORD_RX = /garrapiñad|garrapinad|\bman[ií](?![a-zñ])|\bnuez\b|frutos secos|anacardo|avellana|almendra|pistacho|pecana|cacahuete|macadamia|\bnut\b|mandel|nüss|nuss/;
    const CANDIED_RX = /candied|kandiert|gebrannt|dragee/;
    const SEAWEED_RX = /\bnori\b|seaweed|seetang|meeresalge|\balgen?\b|wakame|kombu|\balga(s)? (marina|nori)/;
    const STARCH_ING_RX = /reis|rice|arroz|mehl|flour|harina|weizen|wheat|trigo|brot|bread|\bpan\b|bun\b|nudel|pasta|noodle|teig|dough|kartoffel|potato|patata|hafer|\boat|avena|grieß|semolina|sémola|\bmais|\bcorn|maíz|stärke|starch|almidón|dinkel|spelt|roggen|\brye\b|gerste|barley|cebada|paniermehl|breadcrumb|couscous|bulgur|quinoa|hirse|millet/;
    const STAPLE_NOUN_RX = /brot|bread|toast|br\u00f6tchen|semmel|\bbun|\bpan\b|wrap|tortilla|baguette|reis|\brice|arroz|nudel|pasta|noodle|kartoffel|potato|patata|pommes|fries/;
    const SAVOURY_CATS = ['nonstarchy_veg', 'fish', 'poultry', 'lean_beef', 'pork', 'processed_meat', 'eggs', 'legumes', 'plant_protein',
        'cheese', 'fresh_cheese', 'halloumi', 'starch_potato', 'sweet_potato', 'protein_product'];
    function classify(product) {
        const p = product || {};
        const text = low([p.name, p.genericName].filter(Boolean).join(' '));
        const tags = (Array.isArray(p.categories) ? p.categories : String(p.categories || '').split(',')).map(t => low(t).trim()).filter(Boolean);
        const cats = {};
        for (const k of Object.keys(POLICY.categories)) {
            const def = POLICY.categories[k];
            if ((text && CAT_RX[k].test(text)) || (def.off || []).some(t => tags.includes(t))) cats[k] = true;
        }
        if (cats.sweet_potato) delete cats.starch_potato;
        // Oct 25 2026 (Emmanuel, steady-onion task): the coated_nuts pattern also matches bare coating words (caramel, karamell,
        // glazed, glasiert, candied, kandiert, gebrannt, dragee), so "caramelized onions", "karamellisierte Zwiebeln" and
        // "cebolla caramelizada" read as coated nuts and got a Skip it. Coated nuts need a nut: keep the category only when a nut
        // word (or a nut-only word like garrapiñado / maní) is there, or Open Food Facts tags the pack as coated nuts. Without a
        // nut, a sugar-preserve word (candied, kandiert, gebrannt, dragee) or a sweet with no savoury food in it (caramel, a
        // caramel latte, caramelized bananas) is sweets; on onions, carrots, salmon, duck... it is only how it was cooked.
        if (cats.coated_nuts && !cats.nuts && !COATED_NUT_WORD_RX.test(text) && !(POLICY.categories.coated_nuts.off || []).some(t => tags.includes(t))) {
            delete cats.coated_nuts;
            if (CANDIED_RX.test(text) || !SAVOURY_CATS.some(k => cats[k])) cats.candy_dessert = true;
        }
        // Master Knowledge v3: vegetable swaps are not the starch they replace (cauliflower rice, konjac or zucchini noodles),
        // coconut milk is a cooking fat and not a glass of milk, and fresh cheese is never a "large portion of cheese".
        if (/blumenkohl|cauliflower|coliflor|brokkoli|broccoli|br[oó]coli|konjac|konjak|shirataki|zucchini|calabac[ií]n|courgette|zoodle|gemüsenudel|palmito|hearts of palm/.test(text)) { delete cats.starch_rice; delete cats.starch_pasta; }
        // 26 Oct 2026 (Emmanuel's Products Shuffle): nori and other seaweed sheets sold "for sushi" are seaweed, not sushi rice.
        if (SEAWEED_RX.test(text) && !/\breis\b|\brice\b|\barroz\b|sushireis|sushi-reis/.test(text)) delete cats.starch_rice;
        if (/kokos|coconut|\bcoco\b/.test(text)) delete cats.milk;
        if (cats.sweet_fruit) delete cats.fruit_whole;
        if (/\bpatty\b|bunless|ohne brötchen|lettuce wrap|salatblatt|sin pan/.test(text)) delete cats.starch_bread;
        // Oct 24 bug hunt: "pan-fried salmon" is a cooking method, not bread (\bpan\b): drop bread when "pan" only appears as
        // pan-fried / pan-seared / ... and nothing else (name or tags) says bread.
        const PAN_COOK = /\bpan[ -]?(?:fried|fry|seared|roasted|grilled|cooked)\b/g;
        if (cats.starch_bread && PAN_COOK.test(text) && !CAT_RX.starch_bread.test(text.replace(PAN_COOK, ' ')) && !(POLICY.categories.starch_bread.off || []).some(t => tags.includes(t))) delete cats.starch_bread;
        if (/(erdbeer|himbeer|kirsch|pfirsich|vanille|strawberry|raspberry|cherry|vanilla|frucht|fresa|sabor)\s*-?\s*(joghurt|yog|quark|skyr)|fruchtjoghurt|fruit yog|yogur de/.test(text)) { cats.candy_dessert = true; delete cats.berries; delete cats.fruit_whole; delete cats.plain_yoghurt_quark; }
        if (/grüne bohnen|gruene bohnen|green beans|string beans|judías verdes|brechbohnen|prinzessbohnen|stangenbohnen|haricots verts/.test(text)) delete cats.legumes;
        if (/(puten|geflügel|hähnchen|rinder|turkey|chicken|beef|pavo|pollo)\s*-?\s*(schinken|ham|jamón)|jamón de pavo/.test(text)) { delete cats.pork; cats.processed_meat = true; }
        if (cats.berries && (cats.candy_dessert || cats.juice || cats.smoothie || cats.sugar_drink || cats.sweet_sauce || cats.breakfast_cereal)) delete cats.berries;
        // 4 Nov 2026 (Rhön Sprudel Limette): a flavour word in a drink (Limette, Zitrone, Ingwer, Gurke) is not a vegetable
        // portion. A drink keeps its drink rule (unsweetened, sugary, juice, smoothie) and never earns "Non-starchy vegetables".
        if (cats.nonstarchy_veg && p.unit === 'ml' && (cats.unsweetened_drink || cats.sugar_drink || cats.juice || cats.smoothie)) delete cats.nonstarchy_veg;
        if (cats.starch_grain && /reiswaffel|maiswaffel|rice ?cakes?|corn ?cakes?|tortitas de arroz/.test(text)) delete cats.candy_dessert;
        // Salami, chorizo, speck, bacon or leberwurst named after another animal (Geflügelsalami, Rindfleisch-Salami,
        // Putenspeck) or plant-based is not pork by name; the same notPork rule ingredient-core uses. Pork in the
        // ingredients (summary.pork) and explicit pork tags still give NEIN. Meat versions count as processed meat.
        if (cats.pork && !PORK_SPECIES_RX.test(text) && NOT_PORK_RX.test(text) && !PORK_TAGS.some(t => tags.includes(t))) {
            delete cats.pork;
            if (!PLANT_RX.test(text)) cats.processed_meat = true;
        }
        return cats;
    }

    function applyPolicy(input) {
        const a = input || {};
        const p = a.product || {};
        const ing = a.ingredients || {status: 'missing', complete: false, flags: {}, summary: {}, allergens: [], claims: []};
        const S = ing.summary || {};
        const g = a.glucose || {};
        const prof = a.profile || {};
        const per100 = p.per100 || {};
        const sugar = num(per100.sugar);
        const servingG = num(a.serving && a.serving.g) != null ? num(a.serving.g) : num(a.servingG);
        const cats = classify(p);
        const complete = ing.status === 'complete';
        /* 26 Oct 2026 (Emmanuel, Products Shuffle): a name word alone (hamburger, burger, sushi) can't make a starch staple when
           the label shows there is no starch base. "Frische Hamburger vom Rind" (plain beef patties, 0 g carbs) was a Skip it as
           bread and "Sushi Nori" (100 % seaweed) as rice. Bread, rice, pasta and potato foods always carry well over 5 g carbs
           per 100 g, and a complete ingredient list with no grain, rice, flour, bread, pasta or potato in it has no starch base
           either. Open Food Facts tags that say bread, rice, pasta or potatoes still count. */
        if (cats.starch_bread || cats.starch_rice || cats.starch_pasta || cats.starch_potato) {
            const carbs100 = num(per100.carbs);
            const ingText = ing.status === 'complete' && !ing.truncated ? (ing.items || []).map(it => low(it && it.text)).join(' ').trim() : '';
            /* a complete list decides; without one, the label's carbs do, unless the name itself is a staple noun (a "Keto Brot"
               stays bread whatever the pack claims) */
            const nm = low((p.name || '') + ' ' + (p.genericName || ''));
            const noStarchBase = ingText !== '' ? !STARCH_ING_RX.test(ingText)
                : (carbs100 != null && carbs100 <= 5 && !STAPLE_NOUN_RX.test(nm.replace(/hamburger|cheeseburger|burger/g, ' ')));
            if (noStarchBase) {
                const tags = (p.categories || []).map(low);
                for (const k of ['starch_bread', 'starch_rice', 'starch_pasta', 'starch_potato']) {
                    if (cats[k] && !(POLICY.categories[k].off || []).some(t => tags.includes(t))) delete cats[k];
                }
            }
        }
        /* Same sibling for juice: "Thunfisch in eigenem Saft" (tuna in its own juice, 0 g sugar) was a Skip it as juice. Fruit and
           vegetable juices always carry sugar, so the name word alone can't make a juice when the label shows 2 g sugar per 100 or
           less, or when it says "in its own juice". Juice tags from Open Food Facts still count. */
        if (cats.juice) {
            const tags = (p.categories || []).map(low), byTag = (POLICY.categories.juice.off || []).some(t => tags.includes(t));
            const sugar100 = num(per100.sugar), text = low((p.name || '') + ' ' + (p.genericName || ''));
            if (!byTag && ((sugar100 != null && sugar100 <= 2) || /eigene[mn]? saft|own juice|su (propio )?jugo|jugo natural/.test(text))) delete cats.juice;
        }
        /* 28 Oct 2026 (Emmanuel's Jeden Tag Speisequark Magerstufe): Open Food Facts files plain quark and yoghurt under
           "en:desserts" / "en:dairy-desserts", so the tag alone made unsweetened quark a "sweet or dessert" Skip it, against
           Master Knowledge v3 (plain quark, skyr, Greek yoghurt are JA). The dessert tag no longer counts for plain yoghurt or
           quark when the label proves it plain: a complete ingredient list with no added sugar and no sweetener, and sugar
           at or under plainYoghurtSugarMaxPer100 (milk sugar only). A dessert word in the name (pudding, mousse, Vanille-Quark
           ...) still counts, and without a complete list the tag still counts. */
        if (cats.candy_dessert && cats.plain_yoghurt_quark && complete && !ing.truncated && !S.addedSugar && !S.sweetener &&
            sugar != null && sugar <= T.plainYoghurtSugarMaxPer100 && !CAT_RX.candy_dessert.test(low((p.name || '') + ' ' + (p.genericName || '')))) delete cats.candy_dessert;
        const incomplete = !complete || !!ing.truncated;
        const liquid = p.unit === 'ml' || !!g.liquid || !!(cats.sugar_drink || cats.juice || cats.smoothie || cats.unsweetened_drink) && !cats.plain_yoghurt_quark;
        const addedSugar = !!S.addedSugar;
        const sweetener = !!S.sweetener;
        /* Crisps sold under a flavour name ("funny-frisch Sweet & Spicy Curry Style") have no "chips" in the name (24 Oct 2026):
           a crisps brand, or potatoes first with crisps-level fat (20 g or more per 100 g), is still a processed starchy snack. */
        const fat100 = num(per100.fat);
        const top0 = (ing.items || []).find(it => it && it.i === 0 && !it.depth);
        const potatoFirst = !!top0 && /kartoffel|potato|patata/.test(low(top0.text));
        if (!cats.chips_snack && !liquid && (CHIPS_BRAND.test(low(p.brand)) || (potatoFirst && fat100 != null && fat100 >= 20 && !cats.starch_potato))) cats.chips_snack = true;
        /* Added sugar near the top only counts when there is enough sugar to matter: at or under 5 g per 100 g (2.5 g per 100 ml)
           EU law calls a food low in sugar (Regulation (EC) 1924/2006), so a pinch in a spice mix is not a reason (24 Oct 2026). */
        const lowSugar = sugar != null && sugar <= (liquid ? T.lowSugarMaxPer100ml : T.lowSugarMaxPer100);
        const matched = [];
        const add = (id, args) => { const r = RULE[id]; matched.push({id, stage: r.stage, verdict: r.verdict, why: fmt(r.why, args), order: r.order}); };

        // safety + medical (user profile)
        const allergies = (prof.allergies || []).map(low);
        if (allergies.length) {
            const hit = allergies.filter(k => (ing.allergens || []).includes(k));
            if (hit.length) add('safety.allergen', [hit.join(', ')]);
            else if (!complete) add('safety.allergen_unknown');
        }
        const avoid = (prof.avoid || []).filter(k => cats[k]);
        if (avoid.length) add('medical.avoid', [avoid.join(', ')]);

        // policy NEIN
        if (cats.pork || S.pork) add('policy.pork');
        if (cats.alcohol || S.alcohol) add('policy.alcohol');
        if (liquid && !cats.plain_yoghurt_quark && (addedSugar || (cats.sugar_drink && (sugar == null || sugar >= T.sugarDrinkPer100ml)))) add('policy.sugar_drink');
        if (cats.juice) add('policy.juice');
        if (cats.smoothie && !cats.juice) add('policy.smoothie');
        if (liquid && sweetener) add('policy.zero_drink');
        if (cats.candy_dessert) add('policy.candy_dessert');
        const nutsCore = !!(cats.nuts || (S.nutsTop && S.nutsTop.i === 0));
        if (!liquid && sugar != null && sugar >= T.sugarHeavySolidPer100 && (addedSugar || !complete) && !cats.plain_yoghurt_quark) add('policy.sugar_heavy', [Math.round(sugar)]);
        if (nutsCore && (cats.coated_nuts || S.addedSugarTop)) add('policy.coated_nuts');
        const wholegrain = /vollkorn|whole[- ]?grain|wholemeal|integral|linsen|lentil|kichererbs|chickpea/.test(low(p.name)) || !!(S.wholeGrainTop && !S.refinedTop);
        if (cats.starch_rice || cats.starch_bread || cats.starch_potato || cats.breakfast_cereal || (cats.starch_pasta && !wholegrain)) add('policy.starch_staple');
        if (cats.starch_grain) add('policy.starch_grain');
        if (cats.sugar_word) add('policy.sugar');
        if (cats.sweet_fruit) add('policy.sweet_fruit');
        if (cats.breaded) add('policy.breaded');
        if (cats.chips_snack) add('policy.chips_snack');
        if (cats.sweet_sauce) add('policy.sweet_sauce');
        const anyNein = matched.some(m => m.verdict === 'NEIN');

        // policy SELTEN
        const clean = !addedSugar && !sweetener;
        if (cats.starch_pasta && wholegrain) add('policy.wholegrain_pasta');
        const plainNuts = nutsCore && complete && !addedSugar && !sweetener && !cats.coated_nuts && !cats.sweet_salty && !cats.candy_dessert;
        const nutsMax = POLICY.defaults.portionG.nuts, cheeseMax = POLICY.defaults.portionG.cheese;
        if (plainNuts && servingG != null && servingG > nutsMax) add('policy.nuts_large', [Math.round(servingG)]);
        if (cats.cheese && !cats.fresh_cheese && !addedSugar && servingG != null && servingG > cheeseMax) add('policy.cheese_large', [Math.round(servingG)]);
        if (cats.legumes) add('policy.legumes');
        if (cats.sweet_potato) add('policy.sweet_potato');
        const hasProteinClaim = (ing.claims || []).some(c => c.key === 'high_protein');
        if (cats.fruit_whole) add('policy.fruit_whole');
        if (cats.berries && servingG != null && servingG > POLICY.defaults.portionG.berries) add('policy.berries_large');
        if (cats.berries && clean && (servingG == null || servingG <= POLICY.defaults.portionG.berries)) add('ja.berries_small');
        /* milk (23 Oct 2026, the milk portion rule): a splash (up to about 50 ml) is JA, a glass is SELTEN; plant drinks are rated by their own rules */
        if (cats.milk && !cats.plain_yoghurt_quark && clean && !PLANT_MILK.test(low(p.name))) add(servingG != null && servingG > POLICY.defaults.portionG.milk ? 'policy.milk_glass' : 'ja.milk');
        if (cats.halloumi) add('policy.halloumi');
        if (cats.nut_butter) add('policy.nut_butter');
        if (cats.protein_product || (S.proteinIsolate && hasProteinClaim)) add('policy.protein_product');
        if (cats.processed_meat) add('policy.processed_meat');
        if (cats.sweet_salty) add('policy.sweet_salty');

        // JA (whitelist)
        if (cats.eggs) add('ja.eggs');
        if (cats.poultry && !cats.processed_meat && !S.refinedTop) add('ja.poultry');
        if (cats.lean_beef && !cats.processed_meat) add('ja.lean_beef');
        if (cats.fish && !S.refinedTop) add('ja.fish');
        if (cats.nonstarchy_veg && clean) add('ja.nonstarchy_veg');
        if (cats.whole_food_fat && clean) add('ja.whole_food_fat');
        if (cats.plain_yoghurt_quark && complete && clean && (sugar == null || sugar <= T.plainYoghurtSugarMaxPer100)) add('ja.plain_yoghurt_quark');
        if (cats.unsweetened_drink && liquid && clean && (complete || sugar === 0) && (sugar == null || sugar <= T.unsweetenedSugarMaxPer100)) add('ja.unsweetened_drink');
        if (cats.plant_protein && clean && !cats.breaded) add('ja.plant_protein');
        if (cats.fresh_cheese && clean) add('ja.fresh_cheese');
        // 28 Oct 2026 (owner): a big portion of plain nuts or cheese is a lot of energy, not a blood-sugar verdict. The JA rule
        // applies at any portion; nuts_large / cheese_large above stay as energy notes (verdict NOTE) beside it.
        if (plainNuts) add('ja.nuts_moderate');
        if (cats.cheese && !addedSugar) add('ja.cheese_moderate');
        const wholeFoodJA = matched.some(m => m.verdict === 'JA' && RULE[m.id].wholeFood);
        if (incomplete && !anyNein && !wholeFoodJA) add('policy.incomplete');

        // quality
        if (S.addedSugarTop && !lowSugar) add('quality.added_sugar_top');
        if (sweetener) add('quality.sweetener', [S.sweetenerHit ? S.sweetenerHit.w : '']);
        if (S.refinedTop) add('quality.refined_top', [S.refinedTop.w]);

        // glucose
        if (g.key === 'higher') add('glucose.higher');
        if (g.key === 'insufficient' && !wholeFoodJA) add('glucose.insufficient');

        let worst = -1;
        for (const m of matched) if (m.verdict && RANK[m.verdict] != null && RANK[m.verdict] > worst) worst = RANK[m.verdict];
        const anyJA = matched.some(m => m.verdict === 'JA');
        let verdict = worst === 2 ? 'NEIN' : worst === 1 ? 'SELTEN' : anyJA ? 'JA' : POLICY.defaults.noRule;
        const rk = v => (RANK[v] == null ? -1 : RANK[v]);
        const sorted = matched.slice().sort((x, y) => (rk(y.verdict) - rk(x.verdict)) || (STAGE_ORDER[x.stage] - STAGE_ORDER[y.stage]) || (x.order - y.order));
        const decided = sorted.find(m => m.verdict === verdict) || null;
        return {
            policyVersion: POLICY.version,
            expertReviewed: POLICY.expertReviewed,
            verdict,
            decidedBy: decided ? decided.id : 'default.no_rule',
            stage: decided ? decided.stage : 'policy',
            why: decided ? decided.why : 'Not a standard choice on the LOWiSPIKE list',
            provisional: matched.some(m => m.id === 'policy.incomplete' || m.id === 'glucose.insufficient' || m.id === 'safety.allergen_unknown') && verdict !== 'NEIN',
            rules: sorted.map(m => ({id: m.id, stage: m.stage, verdict: m.verdict, why: m.why})),
            notes: sorted.filter(m => m.verdict === 'NOTE').map(m => ({id: m.id, why: m.why})),
            categories: Object.keys(cats),
            claimsIgnored: (ing.claims || []).map(c => c.key)
        };
    }

    /* Name mode (Master Knowledge v3, section 4b): the same categories and rule ids as applyPolicy, for a food that has only
       a name: a dish the photo scan saw, a typed meal, a grocery-list line. No ingredient list or label is needed, so the
       whole-food rules decide; grams (when known) apply the nuts and cheese portion limits. Strictest wins, as above.
       Returns {verdict: 'JA'|'SELTEN'|'NEIN'|null, rules: [ids], cats, notes: [energy note ids]}. null means the name matched nothing we know. */
    const NAME_RULES = [
        ['pork', 'policy.pork'], ['alcohol', 'policy.alcohol'], ['sugar_drink', 'policy.sugar_drink'], ['juice', 'policy.juice'], ['smoothie', 'policy.smoothie'],
        ['candy_dessert', 'policy.candy_dessert'], ['coated_nuts', 'policy.coated_nuts'], ['starch_rice', 'policy.starch_staple'],
        ['starch_bread', 'policy.starch_staple'], ['starch_potato', 'policy.starch_staple'], ['breakfast_cereal', 'policy.starch_staple'],
        ['starch_grain', 'policy.starch_grain'], ['sugar_word', 'policy.sugar'], ['sweet_fruit', 'policy.sweet_fruit'], ['breaded', 'policy.breaded'],
        ['chips_snack', 'policy.chips_snack'], ['sweet_sauce', 'policy.sweet_sauce'],
        ['legumes', 'policy.legumes'], ['sweet_potato', 'policy.sweet_potato'], ['processed_meat', 'policy.processed_meat'],
        ['protein_product', 'policy.protein_product'], ['sweet_salty', 'policy.sweet_salty'], ['fruit_whole', 'policy.fruit_whole'],
        ['halloumi', 'policy.halloumi'], ['nut_butter', 'policy.nut_butter'],
        ['eggs', 'ja.eggs'], ['lean_beef', 'ja.lean_beef'], ['fish', 'ja.fish'], ['nonstarchy_veg', 'ja.nonstarchy_veg'],
        ['whole_food_fat', 'ja.whole_food_fat'], ['plain_yoghurt_quark', 'ja.plain_yoghurt_quark'], ['unsweetened_drink', 'ja.unsweetened_drink'],
        ['plant_protein', 'ja.plant_protein'], ['fresh_cheese', 'ja.fresh_cheese']
    ];
    /* The milk portion rule for a name: grams decide when known (a splash is up to about 50 ml); without grams, milk in coffee
       or tea (or a word for a splash) is the splash, plain milk is a glass to drink. */
    const MILK_SPLASH = /splash|schuss|schluck|spritzer|chorrito|(?:^|[^a-z\u00e0-\u00ff])(?:coffee|tea|kaffee|tee|caf\u00e9|cafe|t\u00e9|te|chai)(?![a-z\u00e0-\u00ff])|latte|cappuccino|flat white|milchkaffee|cortado|macchiato|espresso/;
    function milkSplash(text, g) { if (g != null) return g <= POLICY.defaults.portionG.milk; return MILK_SPLASH.test(text); }
    /* 25 Nov 2026 (Antje, 80, in the chat: "Es ist kein MEHL dran, auch ansonsten keine Kohlenhydrate"; Emmanuel: "the chat scan ...
       often get it wrong"): a food named with what it does NOT contain ("Sahnesoße ohne Mehl", "no flour", "sin harina", "kein Zucker",
       "zuckerfrei", "flour-free") was rated by that missing food ("Grain or starchy base"). What follows no / without / ohne / kein / sin
       up to the next comma, "and" / "und" / "y" / "with" / "mit" / "con", and any word ending in -frei / -free, is not part of the food. */
    const NEG = /(^|[\s(,;/+&-])(?:no|without|ohne|kein|keine|keinen|keinem|keiner|nicht|sin|sans)\s+[^,;/+&()]*?(?=$|[,;/+&()]|\s(?:and|und|y|e|with|mit|con|plus|or|oder|o)\s)/g;
    const FREE = /[a-zäöüßáéíóúñ]+[- ]?(?:frei[a-zäöü]*|free)\b/g;
    /* sugar words stay: the server's gift-basket list (supabase/proposals/gift_baskets_20261025.sql) refuses any name with them, and the
       app never rates a food friendlier than that list (tools/gift-basket/deny-corpus.cjs) */
    const SWEET_WORD = /zucker|sugar|az[uú]car|sirup|syrup|honig|honey|miel|s[uü][sß]/;
    function unsaid(t) { return String(t || '').replace(NEG, (m, pre) => SWEET_WORD.test(m) ? m : pre + ' ').replace(FREE, m => SWEET_WORD.test(m) ? m : ' ').replace(/\s+/g, ' ').trim(); }
    function rateName(name, grams) {
        const text = unsaid(low(name)).trim();
        if (!text) return {verdict: null, rules: [], cats: {}};
        const cats = classify({name: text});
        const ids = [];
        const add = id => { if (RULE[id] && !ids.includes(id)) ids.push(id); };
        for (const [c, id] of NAME_RULES) if (cats[c]) add(id);
        if (cats.starch_pasta) add(/vollkorn|whole[- ]?grain|wholemeal|integral|linsen|lentil|kichererbs|chickpea|edamame|bohnen|bean/.test(text) ? 'policy.wholegrain_pasta' : 'policy.starch_staple');
        if (cats.poultry && !cats.processed_meat && !cats.breaded) add('ja.poultry');
        const g = num(grams);
        if (cats.milk && !cats.plain_yoghurt_quark && !PLANT_MILK.test(text)) add(milkSplash(text, g) ? 'ja.milk' : 'policy.milk_glass');
        if (cats.nuts && !cats.coated_nuts && !cats.sweet_salty && !cats.nut_butter) { add('ja.nuts_moderate'); if (g != null && g > POLICY.defaults.portionG.nuts) add('policy.nuts_large'); }
        if (cats.berries) add(g != null && g > POLICY.defaults.portionG.berries ? 'policy.berries_large' : 'ja.berries_small');
        if (cats.cheese && !cats.fresh_cheese && !cats.halloumi) { add('ja.cheese_moderate'); if (g != null && g > POLICY.defaults.portionG.cheese) add('policy.cheese_large'); }
        if (!ids.length) return {verdict: null, rules: [], cats};
        let verdict = 'JA';
        for (const id of ids) if (RANK[RULE[id].verdict] != null && RANK[RULE[id].verdict] > RANK[verdict]) verdict = RULE[id].verdict;
        const note = id => RULE[id].verdict === 'NOTE';
        const rules = ids.filter(id => RULE[id].verdict === verdict).concat(ids.filter(id => RULE[id].verdict !== verdict && !note(id)), ids.filter(note));
        return {verdict, rules, cats, notes: ids.filter(note)};
    }

    return {VERSION: POLICY.version, POLICY, RANK, classify, applyPolicy, rateName, unsaid};
});
