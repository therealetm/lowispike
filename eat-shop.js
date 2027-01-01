/* LOWiSPIKE: the Kitchen's shopping list (1 Jan 2027). The owner: "she wants to go grocery shopping today ... all she needs is the best
   visual grocery shopping list checklist, with the prices, linked to seeing exactly the alternative that she's buying that makes it
   healthier and cost less ... so that she has that on her phone."
   One list for the whole week out of the better versions of what a person really eats (eat-core.js plan, eat-recipes.js):
     - whole packs, the way a shop sells them (nobody can buy 60 g of mozzarella), with an estimated price for each;
     - in the order of a shop; a tap ticks it off, and it stays ticked until the list is over (3 or 7 days);
     - the small picture on a row is the dish it is for: a tap shows what it replaces, the calories and the price of both;
     - salt, oil and spices are asked first ("Is all of this at home?"), they are not in the sum;
     - what has no better version is on it as it is; for somebody under 18 or pregnant that is every meal, with vegetables and fruit beside it.
   No AI, no server, works without a connection. S.health.eatShop: with the health data, on this phone only. No XP. Nothing opens by itself.
   Shop it on a recipe of the Kitchen opens the same page for that one dish, so there is one list and one price for a thing. */
(function (root, make) { const o = make(root); if (typeof module === 'object' && module.exports) module.exports = o; })(typeof window !== 'undefined' ? window : null, function (W) {
    'use strict';
    /* ---------- what a shop sells ----------
       k: [size of one pack in g, ml or pieces, how it is written, about EUR, aisle, symbol, names (or '' = the name of eat-recipes.js)]
       aisle: v vegetables and fruit, m meat and fish, f fridge, d shelf, x drinks, z freezer, h = most kitchens have it */
    const P = {
        cauli: [700, 'pc', 1.99, 'v', '\u{1F966}', ''], broc: [500, 'pc', 1.5, 'v', '\u{1F966}', ''], courg: [1, 'pc', .6, 'v', '\u{1F952}', ''], cucumber: [1, 'pc', .8, 'v', '\u{1F952}', ''], pepper: [3, '3pc', 1.8, 'v', '\u{1FAD1}', ''], tomato: [500, 'g500', 1.5, 'v', '\u{1F345}', ['Tomatoes', 'Tomaten', 'Tomates']],
        lettuce: [1, 'pc', 1.1, 'v', '\u{1F96C}', ''], cabbage: [1000, 'pc', 1.5, 'v', '\u{1F96C}', ''], spinach: [250, 'g250', 1.9, 'v', '\u{1F96C}', ['Baby spinach', 'Babyspinat', 'Espinacas baby']], kale: [200, 'g200', 2, 'v', '\u{1F96C}', ['Kale', 'Grünkohl', 'Kale']], pak: [1, 'pc', 1.2, 'v', '\u{1F96C}', ''], kohl: [1, 'pc', .9, 'v', '\u{1F96C}', ['Kohlrabi', 'Kohlrabi', 'Colinabo']],
        celeriac: [1, 'pc', 1.5, 'v', '\u{1F954}', ['Celeriac', 'Knollensellerie', 'Apionabo']], radish: [1, 'bu', .8, 'v', '\u{1F331}', ['Radishes', 'Radieschen', 'Rábanos']], aub: [1, 'pc', 1, 'v', '\u{1F346}', ''], mush: [400, 'g400', 1.8, 'v', '\u{1F344}', ['Mushrooms', 'Champignons', 'Champiñones']], sprout: [200, 'g200', 1, 'v', '\u{1F331}', ['Bean sprouts', 'Sojasprossen', 'Brotes de soja']], beans: [400, 'g400', 1.9, 'v', '\u{1F331}', ''],
        onion: [500, 'g500', .8, 'v', '\u{1F9C5}', ['Onions', 'Zwiebeln', 'Cebollas']], spring: [6, 'bu', .8, 'v', '\u{1F33F}', ''], garlic: [1, 'pc', .6, 'v', '\u{1F9C4}', ''], ginger: [1, 'pc', .5, 'v', '\u{1F33F}', ''], chives: [1, 'bu', .8, 'v', '\u{1F33F}', ''], herbs: [1, 'bu', 1.2, 'v', '\u{1F33F}', ['Parsley or dill', 'Petersilie oder Dill', 'Perejil o eneldo']], mint: [1, 'bu', 1.2, 'v', '\u{1F33F}', ['Mint', 'Minze', 'Menta']],
        avo: [1, 'pc', 1.2, 'v', '\u{1F951}', ['Avocado', 'Avocado', 'Aguacate']], lemon: [1, 'pc', .4, 'v', '\u{1F34B}', ''], lime: [1, 'pc', .4, 'v', '\u{1F34B}', ['Lime', 'Limette', 'Lima']], sweetp: [1, 'pc', .7, 'v', '\u{1F360}', ['Sweet potato, small', 'Süßkartoffel, klein', 'Boniato pequeño']], veg: [500, 'g500', 2, 'v', '\u{1F966}', ['Vegetables you like', 'Gemüse, das du magst', 'Verdura que te guste']],
        carrot: [1000, 'kg1', 1.2, 'v', '\u{1F955}', ['Carrots', 'Möhren', 'Zanahorias']], apple: [1000, 'kg1', 2.2, 'v', '\u{1F34E}', ['Apples', 'Äpfel', 'Manzanas']],
        chicken: [600, 'g600', 6, 'm', '\u{1F357}', ''], thigh: [600, 'g600', 4.2, 'm', '\u{1F357}', ''], turkeys: [200, 'g200', 2.5, 'm', '\u{1F357}', ''], turkeym: [400, 'g400', 4, 'm', '\u{1F969}', ''], beef: [500, 'g500', 5.5, 'm', '\u{1F969}', ''], saus: [4, '4pc', 3.5, 'm', '\u{1F32D}', ['Beef sausages', 'Rindswürstchen', 'Salchichas de ternera']], salmon: [250, 'g250', 4.5, 'm', '\u{1F41F}', ''], smoked: [200, 'g200', 2.5, 'm', '\u{1F41F}', ''], meat: [400, 'g400', 5, 'm', '\u{1F969}', ['Meat or fish you like', 'Fleisch oder Fisch, wie du magst', 'Carne o pescado que te guste']],
        egg: [10, '10pc', 2.3, 'f', '\u{1F95A}', ''], milk: [1000, 'l1', 1.1, 'f', '\u{1F95B}', ''], yog: [500, 'g500', 1.5, 'f', '\u{1F963}', ''], quark: [500, 'g500', 1.2, 'f', '\u{1F963}', ''], skyr: [450, 'g450', 1.5, 'f', '\u{1F963}', ['Plain skyr', 'Skyr natur', 'Skyr natural']], cottage: [200, 'g200', 1.1, 'f', '\u{1F963}', ''], tzat: [250, 'g250', 1.3, 'f', '\u{1F963}', ['Tzatziki', 'Tzatziki', 'Tzatziki']],
        cream: [200, 'g200', 1.2, 'f', '\u{1F9C0}', ''], mozz: [200, 'g200', 1.8, 'f', '\u{1F9C0}', ''], cheese: [250, 'g250', 2.4, 'f', '\u{1F9C0}', ['Gouda or Cheddar', 'Gouda oder Cheddar', 'Gouda o cheddar']], parm: [100, 'g100', 1.9, 'f', '\u{1F9C0}', ''], feta: [200, 'g200', 1.6, 'f', '\u{1F9C0}', ['Feta', 'Feta', 'Feta']], hal: [225, 'g225', 2.6, 'f', '\u{1F9C0}', ''], camem: [250, 'g250', 1.9, 'f', '\u{1F9C0}', ['Camembert', 'Camembert', 'Camembert']], butter: [250, 'g250', 2.2, 'f', '\u{1F9C8}', ['Butter', 'Butter', 'Mantequilla']], tofu: [400, 'g400', 2.2, 'f', '\u{1F9CA}', ''],
        almond: [200, 'g200', 2.5, 'd', '\u{1F330}', ''], nuts: [200, 'g200', 2.5, 'd', '\u{1F330}', ''], peanut: [200, 'g200', 1.2, 'd', '\u{1F95C}', ['Peanuts', 'Erdnüsse', 'Cacahuetes']], seeds: [250, 'g250', 1.8, 'd', '\u{1F33B}', ['Sunflower & pumpkin seeds', 'Sonnenblumen- & Kürbiskerne', 'Pipas y semillas de calabaza']], chia: [300, 'g300', 2.5, 'd', '\u{1F331}', ['Chia seeds', 'Chiasamen', 'Semillas de chía']], sesame: [200, 'g200', 1.5, 'd', '\u{1F331}', ['Sesame', 'Sesam', 'Sésamo']],
        konjac: [200, 'g200', 1.6, 'd', '\u{1F35C}', ''], krice: [200, 'g200', 1.6, 'd', '\u{1F35A}', ['Konjac rice', 'Konjak-Reis', 'Arroz de konjac']], soyp: [250, 'g250', 2.9, 'd', '\u{1F35D}', ''], soym: [200, 'g200', 2, 'd', '\u{1F96B}', ''], lentil: [500, 'g500', 1.6, 'd', '\u{1F96B}', ['Lentils', 'Linsen', 'Lentejas']], passata: [500, 'g500', .9, 'd', '\u{1F96B}', ''], tpaste: [200, 'g200', 1, 'd', '\u{1F345}', ''], salsa: [300, 'g300', 2, 'd', '\u{1F345}', ['Salsa without sugar', 'Salsa ohne Zucker', 'Salsa sin azúcar']],
        pesto: [190, 'g190', 2, 'd', '\u{1F33F}', ['Basil pesto', 'Basilikum-Pesto', 'Pesto de albahaca']], olives: [200, 'g200', 1.5, 'd', '\u{1FAD2}', ''], gherk: [350, 'g350', 1.5, 'd', '\u{1F952}', ['Gherkins without sugar', 'Gewürzgurken ohne Zucker', 'Pepinillos sin azúcar']], kraut: [500, 'g500', 1, 'd', '\u{1F96C}', ['Sauerkraut', 'Sauerkraut', 'Chucrut']], cmilk: [400, 'ml400', 1.3, 'd', '\u{1F965}', ''], coco: [200, 'g200', 1.2, 'd', '\u{1F965}', ''], nori: [10, '10pc', 2.5, 'd', '\u{1F359}', ['Nori sheets', 'Nori-Blätter', 'Hojas de nori']],
        cocoa: [125, 'g125', 2.5, 'd', '\u{1F36B}', ''], nibs: [100, 'g100', 3, 'd', '\u{1F36B}', ['Cocoa nibs', 'Kakaonibs', 'Nibs de cacao']], spark: [1500, 'l15', .4, 'x', '\u{1F4A7}', ['Sparkling water', 'Sprudel', 'Agua con gas']], hib: [20, '20ba', 1.2, 'x', '\u{1F375}', ''], btea: [25, '25ba', 1.5, 'x', '\u{1F375}', ['Black tea', 'Schwarzer Tee', 'Té negro']], matcha: [30, 'g30', 6, 'x', '\u{1F375}', ['Matcha, unsweetened', 'Matcha, ungesüßt', 'Matcha sin azúcar']],
        berries: [500, 'g500', 3, 'z', '\u{1FAD0}', ['Berries, frozen', 'Beeren, gefroren', 'Frutos rojos congelados']], straw: [500, 'g500', 2.2, 'z', '\u{1F353}', ['Strawberries, frozen', 'Erdbeeren, gefroren', 'Fresas congeladas']], prawns: [250, 'g250', 4.5, 'z', '\u{1F990}', ''], wfish: [400, 'g400', 3.8, 'z', '\u{1F41F}', ['White fish fillet', 'Weißes Fischfilet', 'Filete de pescado blanco']], peas: [450, 'g450', 1.3, 'z', '\u{1F7E2}', ['Peas, frozen', 'Erbsen, gefroren', 'Guisantes congelados']],
        salt: [1e6, '', .6, 'h', '\u{1F9C2}', ''], oil: [1e6, '', 5, 'h', '\u{1FAD2}', ''], vin: [1e6, '', 1, 'h', '\u{1F376}', ['Vinegar', 'Essig', 'Vinagre']], must: [1e6, '', .9, 'h', '\u{1F32D}', ['Mustard', 'Senf', 'Mostaza']], soy: [1e6, '', 2, 'h', '\u{1F376}', ''], broth: [1e6, '', 1.5, 'h', '\u{1F372}', ['Broth powder', 'Brühpulver', 'Caldo en polvo']], cinn: [1e6, '', 1.2, 'h', '\u{1F944}', ''], paprika: [1e6, '', 1.2, 'h', '\u{1F336}\uFE0F', ''], curry: [1e6, '', 1.2, 'h', '\u{1F336}\uFE0F', ''], cumin: [1e6, '', 1.2, 'h', '\u{1F944}', ['Cumin', 'Kreuzkümmel', 'Comino']], chilli: [1e6, '', 1.2, 'h', '\u{1F336}\uFE0F', ''],
        oreg: [1e6, '', 1, 'h', '\u{1F33F}', ''], thyme: [1e6, '', 1.5, 'h', '\u{1F33F}', ''], bp: [1e6, '', .6, 'h', '\u{1F944}', ''], van: [1e6, '', 2.5, 'h', '\u{1F944}', ''], card: [1e6, '', 2.5, 'h', '\u{1F944}', ['Cardamom', 'Kardamom', 'Cardamomo']], coil: [1e6, '', 2.5, 'h', '\u{1F965}', ''], coffee: [1e6, '', 4.5, 'h', '\u{2615}', ['Coffee', 'Kaffee', 'Café']]
    };
    /* eat-recipes.js words -> g, ml or pieces: [key here, one piece (or portion), a spoon]; '' = from the tap or the freezer compartment */
    const OWN = { caulir: ['cauli'], water: [''], ice: [''], mozz: ['mozz'], tomato: ['tomato', 80], lettuce: ['lettuce', .1], yog: ['yog', 0, 20], cream: ['cream', 0, 15], garlic: ['garlic', .1], turkeys: ['turkeys', 20], chives: ['chives', 0, .3], cheese: ['cheese', 20], nuts: ['nuts', 1.2, 10], olives: ['olives', 4], berries: ['berries', 5], ginger: ['ginger', .1], lemon: ['lemon', .1], passata: ['passata', 0, 15], tpaste: ['tpaste', 0, 15], cocoa: ['cocoa', 0, 2.5] };
    /* the dishes whose recipe stands elsewhere: what ONE portion takes */
    const N = {
        eggs: 'egg 3|spinach 30|mush 80|avo .5|butter 5|salt', chia: 'chia 30|milk 150|yog 60|cinn|berries 30', crunch: 'yog 200|nuts 25|seeds 10|cinn|berries 30', fizz: 'spark 300|lime .2|cucumber .05|mint .1', icedlatte: 'coffee|yog 30|cinn', chai: 'btea 1|card|cinn|ginger .1|milk 50', matcha: 'matcha 2|lime .2|mint .1',
        burger: 'cabbage 100|vin|oil|cucumber .2|tomato 35|onion 15|yog 50|tpaste 5|must|paprika|beef 80|cheese 20|egg 1|salt',
        burgerturkey: 'courg 1|turkeym 130|cheese 25|yog 40|gherk 30|paprika', pizza: 'quark 125|egg 1|almond 20|cheese 15|oreg|passata 50|pepper .25|onion 10|mozz 31|oil|salt', nuggets: 'chicken 125|egg .34|almond 20|cheese 5|paprika|broc 125|oil|passata 35|tpaste 5|vin|yog 30|salt', strips: 'chicken 160|paprika|yog 75|herbs .5|cucumber .5|pepper .5|oil',
        doenerhome: 'chicken 125|paprika|cumin|oreg|oil|cabbage 120|lemon .1|tomato 30|cucumber .15|onion 15|yog 80|quark 60|garlic .05|salt', taco: 'onion 15|pepper .3|cauli 50|beef 80|oil|passata 40|paprika|cumin|garlic .05|tomato 30|lemon .05|lettuce .3|cheese 25|yog 70|salt', fish: 'kohl 1|oil|paprika|wfish 150|egg .34|almond 15|yog 40|cucumber .05|must|lemon .1|salt', fishpan: 'wfish 150|beans 100|yog 50|gherk 30|herbs .5|oil',
        mac: 'cauli 200|quark 75|egg 1|yog 60|must|garlic .05|cheese 40|almond 10|salt', pudding: 'straw 30|quark 200|yog 30|cocoa 5|cinn', cucchips: 'cucumber .4|yog 60|quark 40|garlic .03|oil|salt', kale: 'kale 100|oil|parm 10|paprika', froyo: 'straw 40|quark 150|yog 100|almond 20|cinn', pops: 'skyr 80|straw 40|van', bark: 'yog 120|berries 40|van|nibs 5|nuts 10', cheesecake: 'cream 70|yog 60|lemon .2|van|berries 40|nuts 10', tira: 'cottage 80|cream 40|coffee|cocoa 3|van',
        bolo: 'courg 2|beef 130|passata 150|onion 40|garlic .1|oreg|parm 10', lasagne: 'beef 150|passata 250|onion 40|courg 1|mozz 62|parm 5|oil', pesto: 'courg 2|pesto 30|chicken 150|spinach 30|oil', padthai: 'courg 2|prawns 150|egg 1|sprout 60|lime 1|soy|peanut 15|oil', sushi: 'krice 200|salmon 100|cucumber .3|avo .5|nori 1|sesame 5', schnitzel: 'chicken 150|egg 1|parm 30|almond 30|cucumber 1|yog 40|oil', patties: 'beef 150|egg .5|onion 40|must|cauli 175|celeriac .13|butter 7', steakcauli: 'cauli 350|salmon 125|yog 75|herbs .5|lemon .25|oil',
        risotto: 'cauli 350|mush 100|onion 40|broth|parm 10|butter 7', tabb: 'cauli 175|feta 50|cucumber .5|tomato 80|herbs .5|mint .1|lemon .5|oil', chili: 'beef 150|pepper 1|onion 40|passata 250|chilli|cumin|cauli 150|yog 30|avo .25', burrito: 'lettuce .3|beef 130|paprika|tomato 100|avo .5|cheese 25|salsa 50', currywurst: 'chicken 160|passata 100|curry|cabbage 125|yog 30|oil', falafel: 'chicken 160|cumin|paprika|lettuce .5|tzat 75|cucumber .25|tomato 40|oil', lahma: 'pepper 1.5|beef 125|onion 40|paprika|cumin|herbs .5|lemon .5', hotdog: 'saus 1|lettuce .5|onion 40|must|kraut 30', obatzda: 'cream 75|camem 25|paprika|onion 20|radish .5|pepper .5|cucumber .25'
    };
    /* these recipes are written for two portions: who eats it once still needs what the recipe says */
    const TWO = ['strips', 'fishpan', 'lasagne', 'patties', 'steakcauli', 'risotto', 'tabb', 'chili', 'currywurst', 'falafel', 'lahma', 'hotdog', 'obatzda'];
    /* bought ready at a stand, not in a supermarket */
    const READY = ['doenerbox', 'doenerbeef'];
    /* what people keep as it is (the food tiles of eat-core.js); coffee and water are not on a list */
    const KEEP = { eggs: 'egg 2|salt', yogurt: 'yog 200', salad: 'lettuce .4|tomato 120|cucumber .5|feta 40|oil|vin', meatveg: 'meat 180|veg 250|oil|salt', nutsok: 'nuts 25', coffee: '', water: '' };
    const SIDES = { l: 'lentil 60', d: 'sweetp 1', b: 'berries 40' };
    /* beside every meal of somebody who is still growing or pregnant: a week of it */
    const YOUNG = 'carrot 500|cucumber 2|pepper 3|peas 450|apple 1000';
    const AISLES = ['v', 'm', 'f', 'd', 'x', 'z', 'o', 'r'], r2 = n => Math.round(n * 100) / 100;

    const list = s => String(s || '').split('|').filter(Boolean).map(x => { const i = x.indexOf(' '); return i < 0 ? [x, 1] : [x.slice(0, i), parseFloat(x.slice(i + 1))]; });
    /* one line of eat-recipes.js ('yog 2 tbsp') in g, ml or pieces */
    function ownAmount(k, q) {
        const o = OWN[k] || [k], key = o[0]; if (!key || !P[key]) return null; if (P[key][3] === 'h') return [key, 1]; const n = parseFloat(q) || 1;
        if (/\b(g|ml)\b/.test(q)) return [key, n]; if (/handful/.test(q)) return [key, key === 'nuts' ? 25 : 40]; if (/tbsp/.test(q)) return [key, n * (o[2] || 15)]; if (/tsp/.test(q)) return [key, n * (o[2] && /cocoa/.test(key) ? o[2] : (o[2] || 15) / 3)];
        if (key === 'tomato' && /small|slice/.test(q)) return [key, n * 20]; if (key === 'lemon' && !/slice/.test(q)) return [key, n]; if (/clove|slice|leaves|pieces/.test(q)) return [key, n * (o[1] || 1)];
        return [key, n * (o[1] && !/garlic|lettuce|ginger|lemon/.test(key) ? o[1] : 1)];
    }
    /* what one portion of a dish takes: [[product, amount]]; null = bought ready */
    function needs(id, RX) { if (READY.indexOf(id) >= 0) return null; if (N[id]) return list(N[id]); const r = RX && RX.R[id]; return r ? r[0].split('|').map(x => { const i = x.indexOf(' '); return ownAmount(x.slice(0, i), x.slice(i + 1)); }).filter(Boolean) : []; }
    /* times a week -> whole portions for these days, and together as many as the group of meals really has */
    function portions(rows, days) {
        const out = rows.map(() => 0), by = {}; rows.forEach((r, i) => { const g = r.x.slot === 'x' ? 'x' : r.x.slot; (by[g] = by[g] || []).push(i); });
        Object.keys(by).forEach(g => { const l = by[g], ex = l.map(i => rows[i].x.week * days / 7); let left = Math.round(ex.reduce((a, b) => a + b, 0)); l.forEach((i, j) => { out[i] = Math.floor(ex[j] + 1e-9); left -= out[i]; }); l.map((i, j) => [i, ex[j] - Math.floor(ex[j] + 1e-9), ex[j]]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).forEach(y => { if (left > 0 && y[1] > 1e-6) { out[y[0]]++; left--; } }); });
        return out;
    }
    const DAYS = [3, 7], MAXP = 6, flags = o => { const r = {}; Object.keys(o && typeof o === 'object' ? o : {}).slice(0, 200).forEach(k => { if (o[k]) r[String(k).slice(0, 80)] = 1; }); return r; };
    /* what is remembered: { days, n: people, got: ticked, have: at home, need: a spice that is missing, off: dishes left out, asked, at: the first tick }.
       A list is over when its days are: the ticks and "I have it" go, the choices stay */
    function clean(s, now) {
        const o = s && typeof s === 'object' ? s : {}, r = { v: 1, days: DAYS.indexOf(o.days) >= 0 ? o.days : 7, n: Math.max(1, Math.min(MAXP, Math.round(+o.n) || 1)), got: flags(o.got), have: flags(o.have), need: flags(o.need), off: flags(o.off), asked: o.asked ? 1 : 0, at: +o.at || 0 };
        return r.at && now && now - r.at > r.days * 864e5 ? fresh(r) : r;
    }
    const fresh = s => Object.assign({}, s, { got: {}, have: {}, need: {}, off: {}, at: 0 });
    /* o: { E: eat-core, RX: eat-recipes, plan (span 'w'), young, only: one dish }
       -> { rows: [{ k, n (names) or own (a name), packs, size, eur, a (aisle), e, dish: [index] }], home: rows that are at home, dishes, till, ready, usual, count } */
    function build(s, o) {
        const need = {}, rows = [], dishes = [], ppl = s.n, days = o.only ? 7 : s.days; let usual = 0;
        const add = (l, n, d) => l.forEach(y => { const x = need[y[0]] = need[y[0]] || { q: 0, dish: [] }; x.q += y[1] * n; if (d != null && x.dish.indexOf(d) < 0) x.dish.push(d); });
        const self = (x, n, d, a, eur, name) => rows.push({ k: a + ':' + x.id, own: name || x.n, packs: n, size: 'x', eur: r2(eur * n), a, e: '', dish: d == null ? [] : [d], x });
        if (o.only) { const a = o.E.alt(o.only); dishes.push({ id: a.id, alt: a, n: ppl, was: [] }); const l = needs(a.id, o.RX); if (l) add(l, TWO.indexOf(a.id) >= 0 ? Math.ceil(ppl / 2) * 2 : ppl, 0); else self({ id: a.id }, ppl, 0, 'r', a.eur, a.n); }
        else {
            const pr = o.plan.rows, c = portions(pr, days), at = {};
            pr.forEach((r, i) => {
                const n = c[i] * ppl, tile = r.x.k === 'ok' ? o.E.tileOf(r.x) : ''; if (!n || /^(coffee|water)$/.test(tile)) return; const a = o.young ? null : r.alt, id = a ? a.id : 'own:' + r.x.id;
                let d = at[id]; if (d == null) { d = at[id] = dishes.length; dishes.push({ id, alt: a, x: r.x, n: 0, eur: 0, was: [], off: !!s.off[id] }); }
                const D = dishes[d]; D.n += n; D.was.push({ n: r.x.n, kcal: r.now.kcal, eur: r.now.eur, c: n }); if (D.off) return; usual += r.now.eur * n;
                if (r.side && SIDES[r.x.slot]) add(list(SIDES[r.x.slot]), n * r.side.part, d);
            });
            dishes.forEach((D, d) => {
                if (D.off) return; if (D.alt) { const l = needs(D.alt.id, o.RX); if (l) add(l, TWO.indexOf(D.alt.id) >= 0 ? Math.ceil(D.n / 2) * 2 : D.n, d); else self({ id: D.alt.id }, D.n, d, 'r', D.alt.eur, D.alt.n); return; }
                const tile = o.E.tileOf(D.x); if (KEEP[tile] != null) add(list(KEEP[tile]), D.n, d); else self(D.x, D.n, d, 'o', D.was[0].eur);
            });
            if (o.young) add(list(YOUNG), days / 7 * ppl, null);
        }
        Object.keys(need).forEach(k => { const p = P[k], q = need[k], packs = p[3] === 'h' ? 1 : Math.max(1, Math.ceil(q.q / p[0] - .1)); rows.push({ k, n: p[5] || (o.RX && o.RX.I[k]) || [k, k, k], packs, size: p[1], eur: r2(packs * p[2]), a: p[3], e: p[4], dish: q.dish }); });
        const isHome = r => (r.a === 'h' ? !s.need[r.k] : !!s.have[r.k]), home = rows.filter(isHome), buy = rows.filter(r => !isHome(r)).map(r => (r.a === 'h' ? Object.assign({}, r, { a: 'd', spice: 1 }) : r));
        buy.sort((a, b) => AISLES.indexOf(a.a) - AISLES.indexOf(b.a) || b.dish.length - a.dish.length);
        const sum = l => r2(l.reduce((a, r) => a + r.eur, 0));
        return { rows: buy, home, dishes, till: sum(buy.filter(r => r.a !== 'r')), ready: sum(buy.filter(r => r.a === 'r')), usual: r2(usual), count: buy.length, got: buy.filter(r => s.got[r.k]).length };
    }
    const UNIT = { pc: ['{n} pieces', '{n} Stück', '{n} uds.'], pc1: ['1 piece', '1 Stück', '1 ud.'], bu: ['{n} bunches', '{n} Bund', '{n} manojos'], bu1: ['1 bunch', '1 Bund', '1 manojo'], ba: ['{n} bags', '{n} Beutel', '{n} bolsitas'] };
    /* how much to take: '500 g', '2 x 500 g', '3 pieces' */
    function amount(r, l) {
        const s = r.size, n = r.packs; if (!s) return ''; if (s === 'x') return n + '\u00d7'; if (s === 'pc' || s === 'bu') return UNIT[s + (n === 1 ? '1' : '')][l].replace('{n}', n);
        const m = /^(\d+)(pc|ba)$/.exec(s), one = m ? UNIT[m[2]][l].replace('{n}', m[1]) : s === 'l1' ? '1 l' : s === 'l15' ? (l ? '1,5 l' : '1.5 l') : s === 'kg1' ? '1 kg' : s.replace(/^([a-z]+)(\d+)$/, '$2 $1'); return (n > 1 ? n + ' \u00d7 ' : '') + one.replace(' ', '\u00a0');
    }

    /* ---------- words ---------- */
    const S = {
        h: ['Shopping list', 'Einkaufsliste', 'Lista de la compra'], row: ['{c} things, about {e}', '{c} Sachen, etwa {e}', '{c} cosas, unos {e}'], rowIn: ['{g} of {c} are in the cart', '{g} von {c} sind im Wagen', '{g} de {c} están en el carro'], rowAll: ['Everything is in the cart', 'Alles ist im Wagen', 'Todo está en el carro'],
        w7: ['for 1 week', 'für 1 Woche', 'para 1 semana'], w3: ['for 3 days', 'für 3 Tage', 'para 3 días'], p1: ['1 person', '1 Person', '1 persona'], pn: ['{n} people', '{n} Personen', '{n} personas'], things: ['{c} things', '{c} Sachen', '{c} cosas'], things1: ['1 thing', '1 Sache', '1 cosa'],
        save: ['About {e} less than what you usually eat', 'Etwa {e} weniger als dein übliches Essen', 'Unos {e} menos que lo que comes normalmente'], lasts: ['Packs are bigger than one week needs. Almonds, cheese and frozen berries last longer.', 'Packungen sind größer, als eine Woche braucht. Mandeln, Käse und gefrorene Beeren halten länger.', 'Los paquetes son más grandes de lo que pide una semana. Almendras, queso y frutos rojos duran más.'],
        inCart: ['{g} of {c} in the cart', '{g} von {c} im Wagen', '{g} de {c} en el carro'], all: ['Everything is in the cart.', 'Alles ist im Wagen.', 'Todo está en el carro.'], cook: ['Show me how to cook it', 'Zeig mir, wie ich es koche', 'Enséñame a cocinarlo'], back: ['To my meals', 'Zu meinen Mahlzeiten', 'A mis comidas'],
        v: ['Vegetables and fruit', 'Gemüse und Obst', 'Verdura y fruta'], m: ['Meat and fish', 'Fleisch und Fisch', 'Carne y pescado'], f: ['Fridge', 'Kühlregal', 'Nevera'], d: ['On the shelf', 'Im Regal', 'En la estantería'], x: ['Drinks', 'Getränke', 'Bebidas'], z: ['Freezer', 'Tiefkühlung', 'Congelados'], o: ['As always', 'Wie immer', 'Como siempre'], r: ['Ready at the stand', 'Fertig am Stand', 'Listo en el puesto'],
        spice: ['Is all of this at home?', 'Hast du das alles zu Hause?', '¿Tienes todo esto en casa?'], spiceS: ['Tap what is missing. It then goes on the list.', 'Tipp an, was fehlt. Dann kommt es auf die Liste.', 'Toca lo que falta. Así pasa a la lista.'], spiceOk: ['The rest is at home', 'Der Rest ist zu Hause', 'El resto está en casa'], home: ['At home', 'Zu Hause', 'En casa'], homeS: ['Tap to put it on the list.', 'Antippen, dann kommt es auf die Liste.', 'Toca para pasarlo a la lista.'],
        why: ['What is {n} for?', 'Wofür ist {n}?', '¿Para qué es {n}?'], inst: ['instead of {n}', 'statt {n}', 'en vez de {n}'], than: ['{a} instead of {b}', '{a} statt {b}', '{a} en vez de {b}'], rec: ['Recipe', 'Rezept', 'Receta'], have: ['I have it at home', 'Habe ich zu Hause', 'Lo tengo en casa'], young: ['Beside your meals, every day', 'Zu deinen Mahlzeiten, jeden Tag', 'Con tus comidas, cada día'], estP: ['estimates for one portion', 'geschätzt für eine Portion', 'estimado por ración'],
        much: ['How much?', 'Wie viel?', '¿Cuánto?'], d3: ['3 days', '3 Tage', '3 días'], d7: ['1 week', '1 Woche', '1 semana'], ppl: ['For how many people?', 'Für wie viele Personen?', '¿Para cuántas personas?'], meals: ['Meals on this list', 'Mahlzeiten auf dieser Liste', 'Comidas de esta lista'], mealsS: ['Tap one to leave it out.', 'Tipp eine an, um sie wegzulassen.', 'Toca una para quitarla.'], times: ['{n}\u00d7', '{n}\u00d7', '{n}\u00d7'],
        send: ['Send the list', 'Liste schicken', 'Enviar la lista'], copied: ['The list is copied', 'Die Liste ist kopiert', 'La lista está copiada'], again: ['Start a new list', 'Neue Liste anfangen', 'Empezar una lista nueva'], again2: ['Tap again: all ticks go', 'Nochmal tippen: alle Haken gehen weg', 'Toca otra vez: se borran las marcas'], week: ['Everything for the week', 'Alles für die Woche', 'Todo para la semana'], est: ['Prices are estimates, not live shop prices.', 'Preise sind geschätzt, keine echten Ladenpreise.', 'Los precios son estimaciones, no precios reales de tienda.'], empty: ['You have everything.', 'Du hast alles.', 'Lo tienes todo.']
    };
    /* real photos of the things: docs/SHOP-PICTURES.md, files fy-img/shop/<k>.webp. All of them or none: photos and symbols never stand mixed in one list */
    const PICS = false, photo = k => (PICS && P[k] ? 'fy-img/shop/' + k + '.webp' : '');
    const core = { PICS, photo, P, N, TWO, READY, KEEP, SIDES, YOUNG, AISLES, OWN, S, needs, portions, clean, fresh, build, amount, ownAmount };
    const D = W && W.document; if (!D || W.LowiShop) return core;

    /* ---------- the page ---------- */
    const K = () => W.LowiKitchen || null, kit = () => (K() && K().kit ? K().kit : null), R2 = () => W.LowiR2 || null;
    const t = (k, v) => { let s = S[k][kit().li()]; if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
    const st = () => { try { return R2().S(); } catch (e) { return null; } };
    const get = () => { const s = st(); return clean(s && s.health && s.health.eatShop, Date.now()); };
    function put(x) { const s = st(); if (!s) return; s.health = s.health || {}; s.health.eatShop = x; try { R2().save(); } catch (e) { } }
    const IC = { bag: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', go: '<path d="M9 5l7 7-7 7"/>', send: '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>' };
    let sheet = null, only = '', open1 = '', sure = 0, said = 0;
    const list0 = () => { const k = kit(); return build(get(), Object.assign(k.week(), { E: W.LowiEat, RX: W.LowiEatRecipes, only })); };
    const nameOf = r => { const l = kit().li(); return r.own ? (Array.isArray(r.own) ? r.own[l] : r.own) : r.n[l]; };
    const face = (src, e) => (src ? '<img src="' + kit().esc(src) + '" alt="" loading="lazy" decoding="async">' : '<i class="es-e" data-emoji aria-hidden="true">' + e + '</i>');
    const dishPic = d => (d.alt ? kit().pic(d.alt.id) : kit().ownPic(d.x)), dishName = d => (d.alt ? d.alt.n[kit().li()] : d.x.n);
    function whyHTML(L, r) {
        const k = kit(), e = k.esc, better = (yes, a, b) => '<small' + (yes ? ' class="es-good"' : '') + '>' + e(t('than', { a, b })) + '</small>';   /* green only when it is really less */
        return '<div class="es-why">' + (r.dish.length ? r.dish.map(i => { const d = L.dishes[i], src = dishPic(d), w = d.was[0], a = d.alt;
            return '<div class="es-d">' + face(src, k.sign(d)) + '<span><b>' + e(dishName(d)) + '</b>' + (a && w ? '<small>' + e(t('inst', { n: d.was.map(x => x.n).filter((x, j, l) => l.indexOf(x) === j).join(', ') })) + '</small>' + better(a.kcal < w.kcal, k.fmt(a.kcal) + ' kcal', k.fmt(w.kcal)) + better(a.eur < w.eur, k.eur(a.eur), k.eur(w.eur)) : '') + (a ? '<button type="button" class="ek-link" data-es="rec" data-id="' + e(a.id) + '">' + e(t('rec')) + '</button>' : '') + '</span></div>'; }).join('') + (r.dish.some(i => L.dishes[i].alt && L.dishes[i].was[0]) ? '<p class="es-fine">' + e(t('estP')) + '</p>' : '') : '<p class="es-fine">' + e(t('young')) + '</p>') +
            (/^(o|r)$/.test(r.a) ? '' : '<button type="button" class="bx-btn is-ghost" data-es="have" data-k="' + e(r.k) + '">' + e(t('have')) + '</button>') + '</div>';
    }
    function rowHTML(L, s, r) {
        const k = kit(), e = k.esc, on = !!s.got[r.k], d = r.dish.length ? L.dishes[r.dish[0]] : null, src = d ? dishPic(d) : '', am = amount(r, k.li()), n = nameOf(r), op = open1 === r.k;
        return '<div class="es-r' + (on ? ' got' : '') + '"><button type="button" class="es-t" data-es="tick" data-k="' + e(r.k) + '" aria-pressed="' + on + '"><i class="es-c" aria-hidden="true">' + (on ? k.SV(IC.ok, 22) : '') + '</i>' + (photo(r.k) ? '<img class="es-e" src="' + photo(r.k) + '" alt="" loading="lazy" decoding="async">' : '<i class="es-e" data-emoji aria-hidden="true">' + (r.e || (d ? k.sign(d) : '')) + '</i>') + '<span><b>' + e(n) + '</b><small>' + e((am ? am + ' \u00b7 ' : '') + k.eur(r.eur)) + '</small></span></button>' +
            (d ? '<button type="button" class="es-w" data-es="why" data-k="' + e(r.k) + '" aria-expanded="' + op + '" aria-label="' + e(t('why', { n })) + '">' + face(src, k.sign(d)) + '</button>' : '') + (op ? whyHTML(L, r) : '') + '</div>';
    }
    const COL = { v: 'green', m: 'red', f: 'blue', d: 'amber', x: 'teal', z: 'violet', o: 'grey', r: 'pink' };
    const tile = (r, a) => '<button type="button" class="bx-t bx-low bx-k-grey ek-f" data-es="' + a + '" data-k="' + kit().esc(r.k) + '"><i data-emoji aria-hidden="true">' + (r.e || '') + '</i><b>' + kit().esc(nameOf(r)) + '</b></button>';
    const pad = (l, f) => l.map((x, i) => f(x).replace('bx-low', 'bx-low' + (i === l.length - 1 ? ['', ' bx-w3', ' bx-w2'][l.length % 3] : ''))).join('');
    function html() {
        const k = kit(), e = k.esc, s = get(), L = list0(), done = L.count && L.got === L.count, spice = L.home.filter(r => r.a === 'h'), home = L.home.filter(r => s.asked ? true : r.a !== 'h'), full = L.till + L.ready, less = only || k.week().young ? 0 : Math.floor(L.usual - full);
        const facts = [L.count === 1 ? t('things1') : t('things', { c: L.count })].concat(only ? [] : [t('w' + s.days)], [s.n === 1 ? t('p1') : t('pn', { n: s.n })]).join(' \u00b7 ');
        const chips = (q, l, on) => '<div class="ek-chips" role="group">' + l.map(x => '<button type="button" class="ek-chip' + (x[0] === on ? ' on' : '') + '" data-es="' + q + '" data-v="' + x[0] + '" aria-pressed="' + (x[0] === on) + '">' + e(x[1]) + '</button>').join('') + '</div>';
        const by = AISLES.map(a => [a, L.rows.filter(r => r.a === a)]).filter(x => x[1].length);
        return '<div class="bx ek-box"><section class="bx-t bx-high bx-top bx-k-green es-head"><h2>' + e(only ? L.dishes[0].alt.n[k.li()] : t('h')) + '</h2>' + (done ? '<p class="ek-name">' + e(t('all')) + '</p><button type="button" class="bx-btn" data-es="cook">' + e(t(only ? 'cook' : 'back')) + '</button>' : L.count ? '<p class="es-sum">\u2248 ' + e(k.eur(full)) + '</p><p class="ek-sub">' + e(facts) + '</p>' + (less >= 5 ? '<p class="es-less">' + e(t('save', { e: k.eur(less).replace(/[.,]00/, '') })) + '</p>' : '') : '<p class="ek-name">' + e(t('empty')) + '</p>') + '</section>' +
            (spice.length && !s.asked ? '<section class="bx-t bx-mid bx-k-amber es-sp"><h3>' + e(t('spice')) + '</h3><p class="ek-sub">' + e(t('spiceS')) + '</p><div class="bx-g bx-fill">' + pad(spice, r => tile(r, 'need')) + '</div><button type="button" class="bx-btn is-ghost" data-es="asked">' + e(t('spiceOk')) + '</button></section>' : '') +
            '<div class="es-in">' + (L.count ? '<div class="es-bar" role="status"><span style="--p:' + Math.round(L.got / L.count * 100) + '%"></span><b>' + e(t('inCart', { g: L.got, c: L.count })) + '</b></div>' : '') +
            by.map(x => '<section class="bx-t bx-mid bx-k-' + COL[x[0]] + ' es-a"><h3>' + e(t(x[0])) + '</h3>' + x[1].map(r => rowHTML(L, s, r)).join('') + '</section>').join('') + '</div>' +
            (home.length ? '<div class="bx-h"><h3>' + e(t('home')) + '</h3></div><p class="es-say">' + e(t('homeS')) + '</p><div class="bx-g bx-fill ek-tiles">' + pad(home, r => tile(r, 'need')) + '</div>' : '') +
            '<section class="bx-t bx-low bx-k-teal ek-q">' + (only ? '' : '<h3>' + e(t('much')) + '</h3>' + chips('days', [[3, t('d3')], [7, t('d7')]], s.days)) + '<h3' + (only ? '' : ' class="es-h2"') + '>' + e(t('ppl')) + '</h3>' + chips('ppl', [1, 2, 3, 4, 5, 6].map(n => [n, String(n)]), s.n) + '</section>' +
            (only ? '<button type="button" class="bx-btn is-ghost" data-es="week">' + e(t('week')) + '</button>' : '<div class="bx-h"><h3>' + e(t('meals')) + '</h3></div><p class="es-say">' + e(t('mealsS')) + '</p>' + L.dishes.map((d, i, l) => '<button type="button" class="bx-t ' + (i === l.length - 1 && l.length % 2 ? 'es-last ' : 'bx-3 ') + 'bx-low bx-k-amber ek-m es-m' + (d.off ? ' is-off' : '') + '" data-es="off" data-id="' + e(d.id) + '" aria-pressed="' + !d.off + '">' + face(dishPic(d), k.sign(d)).replace('es-e', 'ek-sg') + '<b>' + e(dishName(d)) + '</b><small>' + e(t('times', { n: d.n })) + (d.alt ? ' ' + e(t('inst', { n: d.was[0].n })) : '') + '</small></button>').join('')) +
            (L.count ? '<button type="button" class="bx-btn is-ghost" data-es="send">' + k.SV(IC.send, 20) + '<span>' + e(t(said > Date.now() ? 'copied' : 'send')) + '</span></button>' : '') + (L.got ? '<button type="button" class="ek-link" data-es="again">' + e(t(sure > Date.now() ? 'again2' : 'again')) + '</button>' : '') +
            '<section class="bx-t bx-low bx-end bx-k-grey ek-notes"><p>' + e(t('est')) + '</p>' + (only || k.week().young ? '' : '<p>' + e(t('lasts')) + '</p>') + (k.allergy() ? '<p>' + e(k.allergy()) + '</p>' : '') + '</section></div>';
    }
    /* the same page again, at the same place, with the same button in focus */
    function paint(top) {
        if (!sheet) return; const b = sheet.querySelector('.ek-page'), sc = sheet.querySelector('.r2-sh'), y = sc ? sc.scrollTop : 0, a = D.activeElement, at = n => a.getAttribute(n), key = a && sheet.contains(a) && at('data-es') ? ['data-es', 'data-k', 'data-id', 'data-v'].map(n => (at(n) ? '[' + n + '="' + CSS.escape(at(n)) + '"]' : '')).join('') : '';
        b.innerHTML = html(); if (sc) sc.scrollTop = top ? 0 : y; if (key) { const n = b.querySelector(key); if (n) n.focus({ preventScroll: true }); }
    }
    function open(id) {
        const k = kit(), R = R2(); if (!k || !R || !R.sheet || !id && !k.week().plan) return false; if (!id && !W.LowiEat.ready(k.prof())) return false; only = id || ''; open1 = ''; sure = 0; if (sheet) { paint(true); return true; }
        k.css(); sheet = R.sheet('<div class="ek ek-page es" data-noi18n></div>', { full: true, cls: 'ek-ov es-ov', onClose: () => { sheet = null; k.paint(); } }); if (R.xBottom) R.xBottom(sheet); paint(true); return true;
    }
    function close() { if (sheet) { try { R2().close(sheet); } catch (e) { } sheet = null; } }
    /* Shop it on a recipe of the Kitchen: 'eat_<dish>_<language>' */
    function openRec(rid) { const m = /^eat_(.+)_(en|de|es)$/.exec(String(rid || '')); if (!m) return false; return W.LowiEat.alt(m[1]) ? open(m[1]) : open(''); }
    function text() { const k = kit(), L = list0(), l = k.li(); return t('h') + ' \u00b7 LOWiSPIKE\n' + AISLES.map(a => { const r = L.rows.filter(x => x.a === a); return r.length ? '\n' + t(a) + '\n' + r.map(x => '- ' + nameOf(x) + (amount(x, l) ? ', ' + amount(x, l) : '')).join('\n') : ''; }).filter(Boolean).join('\n') + '\n\n\u2248 ' + k.eur(L.till + L.ready); }
    function send() { const x = text(), n = W.navigator, copy = () => kit().copy(x, ok => { if (ok) { said = Date.now() + 2500; paint(); setTimeout(() => paint(), 2600); } }); if (n.share) n.share({ text: x }).catch(e => { if (e && e.name !== 'AbortError') copy(); }); else copy(); }
    D.addEventListener('click', ev => {
        const b = ev.target.closest && ev.target.closest('[data-es]'); if (!b) return; const a = b.getAttribute('data-es'), k = b.getAttribute('data-k'), v = +b.getAttribute('data-v'), id = b.getAttribute('data-id'); ev.preventDefault(); if (a === 'open') return void open(''); if (!sheet) return; const s = get();
        if (a === 'tick') { if (s.got[k]) delete s.got[k]; else { s.got[k] = 1; if (!s.at) s.at = Date.now(); s.asked = 1; } put(s); try { W.navigator.vibrate && W.navigator.vibrate(8); } catch (e) { } paint(); }
        else if (a === 'why') { open1 = open1 === k ? '' : k; paint(); } else if (a === 'have') { s.have[k] = 1; delete s.need[k]; delete s.got[k]; if (!s.at) s.at = Date.now(); open1 = ''; put(s); paint(); }
        else if (a === 'need') { if (P[k] && P[k][3] === 'h') s.need[k] = 1; delete s.have[k]; put(s); paint(); } else if (a === 'asked') { s.asked = 1; put(s); paint(); }
        else if (a === 'days') { s.days = v; put(s); paint(); } else if (a === 'ppl') { s.n = v; put(s); paint(); } else if (a === 'off') { if (s.off[id]) delete s.off[id]; else s.off[id] = 1; put(s); paint(); }
        else if (a === 'rec') { kit().recipe(id); } else if (a === 'cook') { if (only) kit().recipe(only); else close(); } else if (a === 'week') open('');
        else if (a === 'send') send(); else if (a === 'again') { if (sure > Date.now()) { sure = 0; put(fresh(s)); paint(true); } else { sure = Date.now() + 5000; paint(); setTimeout(() => paint(), 5100); } }
    });
    W.addEventListener('lowi:lang', () => paint());
    /* the box in the Kitchen, right under the video */
    function box() {
        const k = kit(); if (!k) return ''; const was = only; only = ''; const L = list0(), e = k.esc; only = was; if (!L.count) return '';
        return '<button type="button" class="bx-t bx-mid bx-k-green ek-row es-row" data-es="open"><i class="bx-i" aria-hidden="true">' + k.SV(IC.bag) + '</i><span><b>' + e(t('h')) + '</b><small>' + e(L.got === L.count ? t('rowAll') : L.got ? t('rowIn', { g: L.got, c: L.count }) : t('row', { c: L.count, e: k.eur(Math.round(L.till + L.ready)).replace(/[.,]00/, '') })) + '</small></span>' + k.SV(IC.go, 20) + '</button>';
    }
    W.LowiShop = Object.assign({ open, openRec, close, box, text, isOpen: () => !!sheet }, core);
    return core;
});
