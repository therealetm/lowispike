/* food-points-core.js (29 Dec 2026): what a food photo in the Community pays.
   Emmanuel: "depending on how much percentage you get by documenting what you eat, based on your food, should also determine the points
   that you get. So if you have 100%, you should be getting, I would say 500 points ... And depending on your percentage, you get the
   percentage of that 500. That motivates people to try and eat healthier to get points."
   The rule, one sentence: a food photo pays its LOWiSCORE percent of 500 XP, and the best photo of the day counts.
     100 % = 500 XP, 58 % = 290 XP. A better photo later the same day pays the difference; a lower one takes nothing away.
   What pays nothing: a picture without food, a picture made by AI (ai-photo-core.js). When the app could not look at the photo (no
   connection, no checks left) it pays FLAT, so nobody goes empty for something the app could not do; words typed for it then give the
   photo a percent and that counts.
   30 Dec 2026 (Emmanuel, about photos of single ingredients sent one by one for points: "one apple is not really a meal ... so they just
   get the point as if they went grocery shopping"): one plain food alone is no meal. Such a photo may be posted, it stands at ONE (10 XP,
   the shopping bonus of grocery-hunt-core.js) and never at its percent, so ten of them on one day are still 10 XP together and a real meal
   later that day pays its percent less those 10. Logged outside the chat it gives ONE_LOG instead of a meal's 15. What is one food: the
   photo check says so itself (single, supabase/functions/food-photo); or its one dish has
   a plain name, and that only for fruit, vegetables, nuts, cheese, bread and plain drinks: eggs, meat and fish can be a whole meal.
   1 Jan 2027 (the owner, about one food after the other posted for points; "Snack" on its card instead of a percent): EITHER word is enough,
   the photo check's or the name's. And the owner can turn a posted photo into a snack (photo-penalty.js, src 'snack'): what it had paid
   more than a snack is taken off that day again, and a real meal later that day still reaches its full percent.
   One source of truth: the ledger, src 'community-photo', event id 'community-photo:<day>' for the day's first one (as since
   27 Dec 2026) and 'community-photo:<day>:<xp it stands at>' for a better one, so the same photo can never pay twice.
   Pure: no DOM, no storage. window.LowiFoodPoints / require. Tested in tests/food-points-20261229.test.cjs. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiFoodPoints = api;
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const MAX = 500, FLAT = 100, ONE = 10, ONE_LOG = 3, SRC = 'community-photo';
    const p2 = n => (n < 10 ? '0' : '') + n;
    const dayKey = t => { const d = new Date(+t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    const pctOf = v => (v == null || v === '' || !Number.isFinite(+v) ? null : Math.max(0, Math.min(100, Math.round(+v))));
    const xpFor = pct => { const p = pctOf(pct); return p == null ? 0 : Math.round(MAX * p / 100); };
    /* ---------- one plain food, by its name (EN / DE / ES, accents off) ---------- */
    const W = s => new Set(s.split(' '));
    const FOODS = W('apple apples apfel manzana manzanas banana bananas banane bananen platano platanos pear pears birne birnen pera peras orange oranges orangen naranja naranjas mandarin mandarins mandarine mandarinen mandarina mandarinas ' +
        'clementine clementines clementinen tangerine tangerines lemon lemons zitrone zitronen limon limones lime limes limette limetten lima limas grapefruit grapefruits pomelo pomelos grape grapes traube trauben weintraube weintrauben uva uvas ' +
        'berry berries beere beeren baya bayas strawberry strawberries erdbeere erdbeeren fresa fresas raspberry raspberries himbeere himbeeren frambuesa frambuesas blueberry blueberries heidelbeere heidelbeeren blaubeere blaubeeren arandano arandanos ' +
        'blackberry blackberries brombeere brombeeren mora moras cherry cherries kirsche kirschen cereza cerezas peach peaches pfirsich pfirsiche melocoton melocotones nectarine nectarines nektarine nektarinen nectarina nectarinas ' +
        'apricot apricots aprikose aprikosen albaricoque albaricoques plum plums pflaume pflaumen ciruela ciruelas kiwi kiwis mango mangos papaya papayas pineapple pineapples ananas pina pinas melon melons melone melonen watermelon watermelons wassermelone sandia ' +
        'fig figs feige feigen higo higos date dates dattel datteln datil datiles pomegranate pomegranates granatapfel avocado avocados aguacate aguacates coconut coconuts kokosnuss coco persimmon persimmons kaki kakis fruit obst fruta ' +
        'carrot carrots karotte karotten mohre mohren mohrrube mohrruben zanahoria zanahorias cucumber cucumbers gurke gurken salatgurke salatgurken pepino pepinos tomato tomatoes tomate tomaten tomates cherrytomate cherrytomaten kirschtomate kirschtomaten ' +
        'pepper peppers paprika paprikas pimiento pimientos onion onions zwiebel zwiebeln cebolla cebollas garlic knoblauch ajo ajos broccoli brokkoli brocoli cauliflower blumenkohl coliflor zucchini zucchinis courgette courgettes calabacin calabacines ' +
        'eggplant eggplants aubergine aubergines auberginen berenjena berenjenas mushroom mushrooms champignon champignons pilz pilze champinon champinones seta setas celery sellerie staudensellerie apio leek leeks lauch porree puerro puerros ' +
        'spinach spinat espinaca espinacas kale grunkohl lettuce kopfsalat eisbergsalat romanasalat lechuga lechugas cabbage weisskohl rotkohl kohl col radish radishes radieschen rabano rabanos potato potatoes kartoffel kartoffeln patata patatas papa papas ' +
        'susskartoffel susskartoffeln batata batatas boniato boniatos asparagus spargel esparrago esparragos corn sweetcorn mais maiz beet beets beetroot beetroots bete remolacha remolachas pumpkin pumpkins kurbis calabaza calabazas ginger ingwer jengibre ' +
        'olive olives oliven aceituna aceitunas kohlrabi rucola rocket arugula fennel fenchel hinojo ' +
        'nut nuts nuss nusse almond almonds mandel mandeln almendra almendras walnut walnuts walnuss walnusse nuez nueces hazelnut hazelnuts haselnuss haselnusse avellana avellanas cashew cashews cashewkerne anacardo anacardos ' +
        'pistachio pistachios pistazie pistazien pistacho pistachos peanut peanuts erdnuss erdnusse cacahuete cacahuetes macadamia macadamias pecan pecans pekannuss pekannusse seeds samen semillas ' +
        'cheese kase queso butter mantequilla milk milch leche bread brot pan chocolate schokolade water wasser agua coffee kaffee cafe espresso tea tee te cola coke');
    /* words that change nothing about what it is: how many, how it is packed, its colour, that it is fresh */
    const FILL = W('a an one two three some the of single ein eine einen einer zwei drei einzeln einzelne einzelner von der die das un una unos unas uno dos tres el la los las de ' +
        'whole ganz ganze ganzer ganzes ganzen entera enteras entero enteros fresh frisch frische frischer frisches frischen fresca frescas fresco frescos raw roh rohe roher rohes rohen cruda crudas crudo crudos ripe reif reife reifer reifes madura maduras maduro maduros ' +
        'organic bio ecologica ecologicas ecologico ecologicos red rot rote roter rotes roten roja rojas rojo rojos green grun grune gruner grunes grunen verde verdes yellow gelb gelbe gelber gelbes gelben amarilla amarillas amarillo amarillos ' +
        'black schwarz schwarze schwarzer schwarzes negra negro white weiss weisse weisser weisses blanca blanco brown braun braune brauner purple violet lila morada morado sweet suss susse susser susses dulce dulces small klein kleine kleiner kleines pequena pequeno ' +
        'large big gross grosse grosser grosses grande grandes mini baby bell spring plain natural pur sparkling mineral still con sin gas ' +
        'bag beutel tute bolsa pack packung package paquete punnet schale bandeja bunch bund manojo handful handvoll punado glass glas vaso cup tasse taza bottle flasche botella ' +
        'piece pieces stuck stucke pieza piezas slice slices scheibe scheiben rodaja rodajas sliced geschnitten geschnittene cortada cortadas peeled geschalt geschalte pelada peladas half halbe halber halbes media medio');
    /* a fruit's name that is also a colour or a kind: "orange carrots", "cherry tomatoes" are one food */
    const KIND = W('orange naranja cherry');
    const plain = s => String(s == null ? '' : s).toLowerCase().replace(/\u00df/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    function oneName(name) {
        const w = plain(name).split(' ').filter(x => x && !/^\d+(g|kg|ml|l)?$/.test(x)); if (!w.length || w.length > 7) return false;
        const f = w.filter(x => FOODS.has(x)); if (!f.length || w.some(x => !FOODS.has(x) && !FILL.has(x))) return false;
        return f.length === 1 || f.filter(x => !KIND.has(x)).length === 1;
    }
    /* r = a photo read ({ single, dishes }) or a meal's details ({ items }): is it one plain food and no meal? */
    function one(r) {
        if (!r || typeof r !== 'object') return false;
        if (r.single === true || r.snack === true) return true;
        const d = Array.isArray(r.dishes) ? r.dishes : Array.isArray(r.items) ? r.items : [];
        return d.length === 1 && oneName(d[0] && (d[0].name || d[0].n) || d[0]);
    }
    /* what this photo is worth on its own. o = { pct: the percent on its card, food: false when the app saw no food, ai: made by AI,
       one: one plain food, no meal } */
    function worth(o) {
        o = o || {};
        if (o.ai || o.food === false) return 0;
        if (o.one) return ONE;
        const p = pctOf(o.pct);
        return p == null ? FLAT : xpFor(p);
    }
    /* today so far: { paid: XP from food photos, pct: the best percent (null when none is known), n: photos turned into a snack } */
    function today(ledger, now) {
        const day = dayKey(now == null ? Date.now() : now); let paid = 0, pct = null, n = 0, off = 0;
        for (const e of Array.isArray(ledger) ? ledger : []) {
            if (e && e.src === 'snack' && e.for === day) { const x = (+e.pen || 0) - (e.back ? +e.gave || 0 : 0); if (+e.pen > 0) n++; off += x; continue; }
            if (!e || e.src !== SRC || (e.day || dayKey(e.ts)) !== day) continue;
            paid += +e.amt || 0; const p = e.one ? null : pctOf(e.pct); if (p != null && (pct == null || p > pct)) pct = p;
        }
        if (off > 0) { paid = Math.max(0, paid - off); pct = paid > ONE ? Math.round(paid / MAX * 100) : null; }
        return { paid, pct, n };
    }
    /* what posting it now would really add, as one ledger entry; null when it adds nothing */
    function plan(ledger, now, o) {
        now = now == null ? Date.now() : now;
        const w = worth(o), t = today(ledger, now), amt = w - t.paid; if (!(amt > 0)) return null;
        const day = dayKey(now), one = !!(o && o.one), p = one ? null : pctOf(o && o.pct), x = { amt, stands: w, pct: p, eventId: SRC + ':' + day + (t.paid > 0 || t.n ? ':' + w : '') + (t.n ? ':s' + t.n : '') };
        if (one) x.one = true;
        return x;
    }
    /* what is still open today: the most a food photo can add now */
    const open = (ledger, now) => Math.max(0, MAX - today(ledger, now).paid);
    return { MAX, FLAT, ONE, ONE_LOG, SRC, dayKey, xpFor, worth, today, plan, open, one, oneName };
});
