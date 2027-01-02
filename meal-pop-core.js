/* meal-pop-core.js (28 Dec 2026): the stats popup over the Community composer, everything about it that needs no page.
   Emmanuel, with a picture of how it should look: "Build the LOWiSPIKE stats popup ... Glowing teal corner brackets on all four
   corners around the popup only, so it reads as a temporary popup. User's sent food photo large at top of popup. Dish name full, no
   truncation. Score big ... Protein + fibre highlighted (foundations), net carbs secondary. Actions below: Recipe autofilled / Turn
   into AI cooking video / Add ingredients to grocery list. Buttons: Share recipe with community / Save meal to profile. Edit button
   highlighted a little: Edit meal for accuracy (not "Not this?") ... Minimalist ... one small logo only."
   It replaces the small food card of 20 Dec 2026 in the composer. The scan, the numbers and Send stay what they were
   (community-chat.js); the meal card in the chat is not touched.
   html(v) draws one of three pages of the same popup, or its two short states:
     v.st 'look' (the photo is being read), 'plain' (no food / could not read), 'ok' with v.view:
       front   the photo with name, score, protein and fibre; Recipe, AI Video, Grocery List; Share, Save; Edit and +
       edit    the name, every food with its grams (change, remove), add a food, say what it really is
       recipe  the ingredients and the steps
   items(foods, l, names) splits the dishes the scan saw into things to buy: "Zucchini chicken casserole with cheese" becomes
   Zucchini, Chicken, Cheese. It only splits a name that is plainly a dish; a food it does not know stays as it is written.
   Pure: no DOM, no storage, no network. Tested in tests/meal-pop-20261228.test.cjs. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiMealPop = api;
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const LANGS = ['en', 'de', 'es'];
    const T = {
        recipe: ['Recipe', 'Rezept', 'Receta'],
        auto: ['Autofilled', 'Ausgefüllt', 'Rellenada'],
        more: ['+{n} more', '+{n} weitere', '+{n} más'],
        video: ['AI Video', 'KI-Video', 'Vídeo con IA'],
        videoS: ['Turn it into a cooking video', 'Mach ein Kochvideo daraus', 'Conviértelo en un vídeo de cocina'],
        list: ['Grocery List', 'Einkaufsliste', 'Lista de la compra'],
        addN: ['Add {n} items', '{n} Sachen dazu', 'Añadir {n} cosas'],
        add1: ['Add 1 item', '1 Sache dazu', 'Añadir 1 cosa'],
        add0: ['Pick something', 'Wähle etwas aus', 'Elige algo'],
        onList: ['On your list', 'Auf deiner Liste', 'En tu lista'],
        share: ['Share recipe with community', 'Rezept mit der Community teilen', 'Compartir receta con la comunidad'],
        sharing: ['Sharing…', 'Wird geteilt…', 'Compartiendo…'],
        save: ['Save meal to profile', 'Mahlzeit im Profil sichern', 'Guardar comida en el perfil'],
        saving: ['Saving…', 'Wird gespeichert…', 'Guardando…'],
        saved: ['Saved to profile', 'Im Profil gesichert', 'Guardada en el perfil'],
        saveFail: ['Could not save it. Free some space on this phone and try again.', 'Konnte nicht speichern. Mach etwas Platz auf dem Handy und versuch es noch mal.', 'No se pudo guardar. Libera espacio en el móvil e inténtalo de nuevo.'],
        edit: ['Edit meal for accuracy', 'Mahlzeit bearbeiten', 'Editar la comida'], editR: ['Edit the recipe', 'Rezept bearbeiten', 'Editar la receta'],
        add: ['Add a food', 'Essen dazu', 'Añadir comida'],
        addPh: ['Add a food', 'Essen dazu', 'Añadir comida'],
        say: ['Say what it really is', 'Sag, was es wirklich ist', 'Di qué es en realidad'],
        sayPh: ['e.g. lentil soup with carrots', 'z. B. Linsensuppe mit Möhren', 'p. ej. sopa de lentejas'],
        name: ['Name', 'Name', 'Nombre'],
        plate: ['On the plate', 'Auf dem Teller', 'En el plato'],
        grams: ['{n}, grams', '{n}, Gramm', '{n}, gramos'],
        rm: ['Remove {n}', '{n} entfernen', 'Quitar {n}'],
        done: ['Done', 'Fertig', 'Listo'],
        ok: ['Done', 'Fertig', 'Listo'],
        close: ['Close', 'Schließen', 'Cerrar'],
        back: ['Back to the meal', 'Zurück zur Mahlzeit', 'Volver a la comida'],
        ing: ['Ingredients', 'Zutaten', 'Ingredientes'],
        steps: ['Steps', 'Zubereitung', 'Pasos'],
        writing: ['Writing the steps…', 'Die Schritte werden geschrieben…', 'Escribiendo los pasos…'],
        noSteps: ['The steps could not be written right now.', 'Die Schritte konnten gerade nicht geschrieben werden.', 'Ahora mismo no se pudieron escribir los pasos.'],
        limit: ['That was a lot of recipes today. Try again tomorrow.', 'Heute waren es viele Rezepte. Morgen wieder.', 'Muchas recetas hoy. Vuelve mañana.'],
        again: ['Try again', 'Nochmal', 'Reintentar'],
        protein: ['protein', 'Eiweiß', 'proteína'],
        fibre: ['fibre', 'Ballaststoffe', 'fibra'],
        net: ['net carbs', 'Netto-KH', 'carb. netos'],
        popA: ['Your meal, not shared yet', 'Deine Mahlzeit, noch nicht geteilt', 'Tu comida, aún sin compartir']
    };
    const li = l => { const i = LANGS.indexOf(String(l || 'en').slice(0, 2).toLowerCase()); return i < 0 ? 0 : i; };
    const t = (k, l, v) => { let s = (T[k] || [k])[li(l)] || (T[k] || [k])[0]; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    /* ---------------- a dish -> what to buy ---------------- */
    /* foods the shared list (food-names-core.js) has only in a longer form: [en, de, es, ...spellings] */
    const MORE = [
        ['Chicken', 'Hähnchen', 'Pollo', 'Huhn', 'Hühnchen', 'Poulet'], ['Beef', 'Rindfleisch', 'Ternera', 'Rind'], ['Pork', 'Schweinefleisch', 'Cerdo', 'Schwein'],
        ['Turkey', 'Pute', 'Pavo'], ['Lamb', 'Lamm', 'Cordero'], ['Minced meat', 'Hackfleisch', 'Carne picada', 'Hack', 'mince', 'ground beef'], ['Fish', 'Fisch', 'Pescado'],
        ['Salad greens', 'Blattsalat', 'Hojas verdes', 'green salad', 'mixed green salad', 'leafy greens', 'greens', 'leaf salad', 'side salad', 'grüner Salat', 'gemischter Blattsalat', 'Beilagensalat', 'Salatblätter', 'ensalada verde'],
        ['Mushrooms', 'Pilze', 'Champiñones', 'mushroom', 'Champignons', 'setas'], ['Peas', 'Erbsen', 'Guisantes'], ['Sweetcorn', 'Mais', 'Maíz', 'corn'], ['Pumpkin', 'Kürbis', 'Calabaza'],
        ['Aubergine', 'Aubergine', 'Berenjena', 'eggplant'], ['Beetroot', 'Rote Bete', 'Remolacha'], ['Vegetables', 'Gemüse', 'Verduras', 'veggie', 'veggies', 'vegetable', 'verdura'],
        ['Goat cheese', 'Ziegenkäse', 'Queso de cabra'], ['Halloumi', 'Halloumi', 'Halloumi'], ['Coconut milk', 'Kokosmilch', 'Leche de coco'], ['Noodles', 'Nudeln', 'Fideos', 'noodle'],
        ['Rice noodles', 'Reisnudeln', 'Fideos de arroz'], ['Peanuts', 'Erdnüsse', 'Cacahuetes'], ['Bean sprouts', 'Sojasprossen', 'Brotes de soja']
    ];
    /* a name with one of these is a dish, not one food */
    const DISH = new Set(('casserole bake bakes salad soup stew curry stirfry stir fry bowl wrap sandwich omelette omelet pizza burger gratin pan skillet plate kebab skewers skewer tacos taco burrito quiche tart pie lasagne lasagna goulash chili frittata ' +
        'auflauf salat suppe eintopf pfanne spieße spiesse omelett rührei gratin teller gulasch bolognese quiche lasagne schnitzel ragout frikassee geschnetzeltes bällchen ' +
        'ensalada sopa guiso tortilla revuelto pastel gratinado cazuela bocadillo hamburguesa pincho pinchos brocheta brochetas lasaña salteado estofado').split(' '));
    /* German writes them as one word: "Hähnchenauflauf" */
    const TAIL = ['auflauf', 'salat', 'suppe', 'pfanne', 'eintopf', 'curry', 'gratin', 'spieße', 'spiesse', 'omelett', 'gulasch', 'ragout', 'bowl', 'burger', 'wrap', 'quiche', 'filet', 'streifen', 'würfel', 'stücke', 'scheiben', 'bällchen', 'sauce', 'soße', 'püree'];
    const JOIN = /\s*(?:,|;|\+|&|\/|\b(?:with|and|in|on|over|mit|und|auf|dazu|con|y|e|sobre)\b)\s*/i;
    const COOK = /^(?:grilled|fried|pan-?fried|roasted?|baked|steamed|boiled|cooked|poached|sauteed|sautéed|crispy|fresh|homemade|gegrillte[rns]?|gebratene[rns]?|gebackene[rns]?|gekochte[rns]?|gedünstete[rns]?|knusprige[rns]?|frische[rns]?|hausgemachte[rns]?)\s+/i;
    const COOKES = /\s+(?:a la plancha|al horno|al vapor|fritos?|fritas?|asados?|asadas?|cocidos?|cocidas?)$/i;
    /* never something to buy: "tuna in water" */
    const NOT = new Set(['water', 'wasser', 'agua', 'ice', 'eiswürfel', 'hielo']);
    const key = s => String(s == null ? '' : s).toLowerCase().normalize('NFC').replace(/[’'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const cap = s => { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };
    const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const EXTRA = new Map(); MORE.forEach((r, i) => r.forEach(s => { const k = key(s); if (!EXTRA.has(k)) EXTRA.set(k, i); }));
    /* the food's name in the app's language, '' when nobody knows it. names = LowiFoodNames */
    function known(s, l, names) {
        const k = key(s); if (!k) return '';
        for (const q of [k, k.replace(/n$/, ''), k.replace(/en$/, ''), k.replace(/s$/, ''), k.replace(/es$/, '')]) {
            if (EXTRA.has(q)) return MORE[EXTRA.get(q)][li(l)];
            if (names && names.find) { const i = names.find(q); if (i >= 0) return names.ROWS[i][li(l)]; }
        }
        return '';
    }
    /* "Hähnchenauflauf" -> "Hähnchen", only when the rest of the word is one of TAIL */
    function compound(w, l, names) {
        const k = key(w); if (k.length < 8 || k.includes(' ')) return '';
        for (const e of TAIL) if (k.length > e.length + 2 && k.endsWith(e)) return known(k.slice(0, -e.length), l, names);
        return '';
    }
    /* the known foods inside a few words, the longest names first ("sweet potato" before "potato") */
    function inside(words, l, names) {
        const out = [];
        for (let i = 0; i < words.length;) {
            let hit = '', len = 1;
            for (let n = Math.min(3, words.length - i); n > 0 && !hit; n--) { const g = words.slice(i, i + n).join(' '); if (n === 1 && DISH.has(key(g))) break; hit = known(g, l, names); len = n; }
            if (!hit) { hit = compound(words[i], l, names); len = 1; }
            if (hit) out.push(hit);
            i += hit ? len : 1;
        }
        return out;
    }
    function split(name, l, names) {
        const whole = clip(name, 60); if (!whole) return [];
        const w0 = known(whole, l, names); if (w0) return [w0];
        const out = [];
        for (const seg of whole.split(JOIN).map(s => s.trim()).filter(Boolean)) {
            const all = known(seg, l, names); if (all) { out.push(all); continue; }
            const words = seg.split(/[\s-]+/).filter(Boolean), dish = words.some(w => DISH.has(key(w)) || TAIL.some(e => key(w).length > e.length + 2 && key(w).endsWith(e)));
            if (dish) { const f = inside(words, l, names); if (f.length) { out.push(...f); continue; } }
            const plain = seg.replace(COOK, '').replace(COOKES, '').trim() || seg;
            out.push(known(plain, l, names) || cap(dish ? seg : plain));
        }
        return out.length ? out : [whole];
    }
    /* [{name, grams, portion}] -> [{n, q}], every thing once, at most 14. A dish that is one food keeps its amount. */
    function items(foods, l, names) {
        const out = [], seen = new Set();
        for (const d of Array.isArray(foods) ? foods : []) {
            /* the amount stays only with a food that is bought as it is; the chicken in a 250 g casserole is not 250 g of chicken */
            const parts = split(d && d.name, l, names), one = parts.length === 1 && (!!known(d.name, l, names) || key(parts[0]) === key(String(d.name).replace(COOK, '').replace(COOKES, '')) || !!known(String(d.name).replace(COOK, '').replace(COOKES, ''), l, names));
            for (const n of parts) { const k = key(n); if (!k || seen.has(k) || (parts.length > 1 && NOT.has(k))) continue; seen.add(k); out.push({ n, q: one ? amount(d) : '' }); if (out.length >= 14) return out; }
        }
        return out;
    }
    const amount = d => { const g = +(d && d.grams) || 0; return g > 0 ? Math.round(g) + ' g' : clip(d && d.portion, 24); };
    /* one food's grams changed by hand: its numbers follow in proportion. The same food back when nothing can be worked out. */
    const NUMS = ['kcal', 'protein', 'carbs', 'sugar', 'fiber', 'fat'];
    function regram(d, g) {
        const was = +(d && d.grams) || 0, now = Math.round(+String(g).replace(',', '.')); if (!(was > 0) || !(now > 0) || now === Math.round(was)) return d;
        const to = Math.min(3000, now), f = to / was, o = Object.assign({}, d, { grams: to, portion: '' });
        for (const k of NUMS) if (o[k] != null) o[k] = k === 'kcal' ? Math.round(+o[k] * f) : Math.round(+o[k] * f * 10) / 10;
        return o;
    }

    /* ---------------- the markup ---------------- */
    const SV = (d, w) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
    const IC = {
        spark: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2c.9 5.6 3.4 8.6 10 10-6.600 1.400-9.100 4.400-10 10-.9-5.600-3.400-8.600-10-10 6.600-1.400 9.100-4.400 10-10z"/></svg>',
        x: SV('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', 2.2),
        back: SV('<path d="M14.500 5.500L8 12l6.500 6.500"/>', 2.2),
        go: SV('<path d="M9.500 5.500L16 12l-6.500 6.500"/>', 2.2),
        recipe: SV('<rect x="4.500" y="3.500" width="15" height="17" rx="3"/><path d="M8.500 8.500h7M8.500 12h7M8.500 15.500h4"/>'),
        video: SV('<rect x="3.500" y="4" width="17" height="16" rx="4"/><path d="M10 8.700v6.600l5.400-3.300z" fill="currentColor"/>'),
        cart: SV('<path d="M3.500 9.500h17l-1.800 8.700a2 2 0 0 1-2 1.600H7.300a2 2 0 0 1-2-1.600zM8 9.500l2.500-5M16 9.500l-2.500-5M9.500 13v3.500M12 13v3.500M14.500 13v3.500"/>'),
        share: SV('<path d="M12 15V4.500M8 8l4-4 4 4"/><path d="M5.500 12.500v5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-5"/>'),
        save: SV('<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4.200L6 20V5a1 1 0 0 1 1-1z"/>'),
        ok: SV('<path d="M5.500 12.500l4.300 4.300L18.500 8"/>', 2.6),
        plus: SV('<path d="M12 5v14M5 12h14"/>', 2.2),
        play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 6.500v11l9-5.500z"/></svg>'
    };
    const CORNERS = '<i class="smp-c smp-tl" aria-hidden="true"></i><i class="smp-c smp-tr" aria-hidden="true"></i><i class="smp-c smp-bl" aria-hidden="true"></i><i class="smp-c smp-br" aria-hidden="true"></i>';
    const g = v => Math.max(0, Math.round(+v || 0));
    /* protein and fibre stand out, net carbs stay quiet behind them; one line of words, no boxes */
    function nutHTML(n, l) {
        if (!n) return '';
        return '<p class="smp-nut"><span class="smp-key"><b>' + g(n.protein) + ' g</b> ' + esc(t('protein', l)) + '</span><span class="smp-key"><b>' + g(n.fibre) + ' g</b> ' + esc(t('fibre', l)) + '</span>' +
            (n.net == null ? '' : '<span class="smp-net">' + g(n.net) + ' g ' + esc(t('net', l)) + '</span>') + '</p>';
    }
    /* 29 Dec 2026: what sending this photo pays (community-chat.js pinXp, food-points-core.js): { t: the words, on: it pays something } */
    const xpHTML = x => (x && x.t ? '<span class="smp-xp' + (x.on ? '' : ' smp-xp0') + '">' + esc(x.t) + '</span>' : '');
    /* 30 Dec 2026: why a photo with a percent pays so little ("Just one ingredient: counts like shopping") */
    const whyHTML = x => (x && x.why ? '<p class="smp-one">' + esc(x.why) + '</p>' : '');
    /* v.ring = the LOWiSCORE's own markup (LowiAmpel.html), trusted; everything else is escaped here */
    function heroHTML(v) {
        const l = v.l;
        const body = v.st === 'ok' ? '<h3 class="smp-name" id="mpName">' + esc(v.title) + '</h3><p class="smp-sc" aria-live="polite">' + (v.ring || '') + (v.kcal ? '<span class="smp-k">\u2248 <b>' + g(v.kcal) + '</b> kcal</span>' : '') + xpHTML(v.xp) + '</p>' + whyHTML(v.xp) + nutHTML(v.nut, l)
            : v.st === 'look' ? '<p class="smp-look" role="status"><i aria-hidden="true"></i>' + esc(v.line) + '</p>' : '<p class="smp-why" role="status">' + esc(v.line) + '</p>' + (v.xp ? '<p class="smp-sc">' + xpHTML(v.xp) + '</p>' : '');
        return '<div class="smp-hero"><img class="smp-img" alt="" src="' + esc(v.img) + '"><span class="smp-logo" data-noi18n>' + IC.spark + 'LOWiSPIKE</span><div class="smp-cap">' + body + '</div></div>' + (v.note ? '<span class="smp-sr">' + esc(v.note) + '</span>' : '');
    }
    const row = (k, ic, title, sub, right) => '<button type="button" class="smp-row smp-r-' + k + '" data-sfx="none" data-csfix="' + k + '"><span class="smp-ic">' + ic + '</span><span class="smp-tx"><b>' + esc(title) + '</b>' + (sub.head || '') + '</span><span class="smp-rt">' + right + '<span class="smp-go">' + IC.go + '</span></span>' + (sub.rest ? '<span class="smp-ln">' + sub.rest + '</span>' : '') + '</button>';
    function groHTML(v) {
        const l = v.l, gr = v.gro || { items: [] }, n = gr.items.filter(i => i.on !== false).length, on = gr.state === 'on';
        const word = on ? t('onList', l) : n === 1 ? t('add1', l) : n ? t('addN', l, { n }) : t('add0', l);
        return '<div class="smp-row smp-gro' + (on ? ' smp-ison' : '') + '"><button type="button" class="smp-ghead" data-sfx="none" data-csfix="list"' + (n || on ? '' : ' disabled') + '><span class="smp-ic">' + IC.cart + '</span><span class="smp-tx"><b>' + esc(t('list', l)) + '</b></span><span class="smp-rt"><em class="smp-n">' + (on ? IC.ok : '') + esc(word) + '</em><span class="smp-go">' + IC.go + '</span></span></button>' +
            '<ul class="smp-chips">' + gr.items.map((i, k) => '<li><button type="button" class="smp-chip" data-sfx="none" data-csfix="tick" data-i="' + k + '" aria-pressed="' + (i.on !== false) + '"' + (on ? ' disabled' : '') + '><i aria-hidden="true">' + IC.ok + '</i><span>' + esc(i.n) + '</span></button></li>').join('') + '</ul></div>';
    }
    function pairHTML(v) {
        const l = v.l, b = v.busy || '';
        return '<div class="smp-two"><button type="button" class="smp-b smp-share" data-sfx="none" data-csfix="share"' + (b ? ' disabled' : '') + '>' + IC.share + '<span>' + esc(t(b === 'share' ? 'sharing' : 'share', l)) + '</span></button>' +
            '<button type="button" class="smp-b smp-save' + (v.saved ? ' smp-ison' : '') + '" data-sfx="none" data-csfix="save"' + (b || v.saved ? ' disabled' : '') + '>' + (v.saved ? IC.ok : IC.save) + '<span>' + esc(t(v.saved ? 'saved' : b === 'save' ? 'saving' : 'save', l)) + '</span></button></div>' +
            (v.msg ? '<p class="smp-msg" role="status">' + esc(v.msg) + '</p>' : '');
    }
    function frontHTML(v) {
        const l = v.l, fs = v.foods || [], shown = fs.length === 4 ? fs : fs.slice(0, 3) /* four fit where three and "+1 more" would */, rest = fs.length - shown.length;
        const lines = shown.map(d => { const a = amount(d); return '<small>' + esc(d.name) + (a ? ' •\u00a0' + esc(a).replace(' ', '\u00a0') : '') + '</small>'; }).join('') + (rest > 0 ? '<small>' + esc(t('more', l, { n: rest })) + '</small>' : '');
        const mid = row('rec', IC.recipe, t('recipe', l), { rest: lines }, '<em class="smp-auto">' + esc(t('auto', l)) + '</em>') +
            (v.video === false ? '' : row('vid', IC.video, t('video', l), { head: '<small>' + esc(t('videoS', l)) + '</small>' }, '<span class="smp-thumb"><img alt="" src="' + esc(v.img) + '"><i aria-hidden="true">' + IC.play + '</i></span>')) +
            (v.gro && v.gro.items.length ? groHTML(v) : '');
        const foot = pairHTML(v) + (v.can === false ? '' : '<div class="smp-ed"><button type="button" class="smp-edit" data-sfx="none" data-csfix="edit">' + esc(t('edit', l)) + '</button><button type="button" class="smp-plus" data-sfx="none" data-csfix="add" aria-label="' + esc(t('add', l)) + '">' + IC.plus + '</button></div>');
        return { mid, foot };
    }
    /* one more food (add) or the whole plate in words (say): typed or by the shared mic, the round teal check sends it */
    function fieldHTML(v, k) {
        const l = v.l, f = v.fx && v.fx.st === k ? v.fx : {}, busy = !!f.busy, txt = v.txt && v.txt[k] || '';
        return '<span class="cs-fc-form"><input class="cs-fc-in" type="text" data-mic data-k="' + k + '" maxlength="' + (k === 'add' ? 60 : 300) + '" enterkeyhint="done" autocomplete="off" aria-label="' + esc(t(k, l)) + '" placeholder="' + esc(t(k + 'Ph', l)) + '" value="' + esc(txt) + '"' + (busy ? ' disabled' : '') + '>' +
            '<button type="button" class="cs-fc-go" data-sfx="none" data-csfix="go" data-k="' + k + '" aria-label="' + esc(t('ok', l)) + '"' + (busy ? ' disabled' : '') + '>' + (busy ? '…' : IC.ok) + '</button></span>' + (f.msg ? '<span class="cs-fc-msg cs-fc-err" role="status">' + esc(f.msg) + '</span>' : '');
    }
    function editHTML(v) {
        const l = v.l, fs = v.foods || [];
        const mid = '<h4 class="smp-h">' + esc(t('edit', l)) + '</h4><label class="smp-f"><span>' + esc(t('name', l)) + '</span><textarea class="cs-food-t" rows="2" maxlength="80" enterkeyhint="done" autocomplete="off" spellcheck="false" data-mic="off">' + esc(v.title) + '</textarea></label>' +
            '<div class="smp-f"><span>' + esc(t('plate', l)) + '</span><ul class="smp-foods">' + fs.map((d, i) => '<li><span class="smp-fn">' + esc(d.name) + '</span>' +
                (+d.grams > 0 ? '<label class="smp-g"><input class="smp-gi" type="text" inputmode="numeric" maxlength="4" enterkeyhint="done" autocomplete="off" data-mic="off" data-i="' + i + '" aria-label="' + esc(t('grams', l, { n: d.name })) + '" value="' + g(d.grams) + '"><i aria-hidden="true">g</i></label>' : d.portion ? '<small>' + esc(clip(d.portion, 24)) + '</small>' : '') +
                (fs.length > 1 ? '<button type="button" class="cs-fc-rm" data-sfx="none" data-csfix="rm" data-i="' + i + '" aria-label="' + esc(t('rm', l, { n: d.name })) + '">' + IC.x + '</button>' : '') + '</li>').join('') + '</ul>' + (fs.length < 8 ? fieldHTML(v, 'add') : '') + '</div>' +
            '<div class="smp-f"><span>' + esc(t('say', l)) + '</span>' + fieldHTML(v, 'say') + '</div>';
        return { mid, foot: '<button type="button" class="smp-b smp-done" data-sfx="none" data-csfix="x">' + esc(t('done', l)) + '</button>' };
    }
    function recipeHTML(v) {
        const l = v.l, r = v.rec || {}, ing = r.ing && r.ing.length ? r.ing : (v.foods || []).map(d => ({ n: d.name, q: amount(d) }));
        const steps = r.steps && r.steps.length ? '<ol class="smp-steps">' + r.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>'
            : r.st === 'load' ? '<p class="smp-look" role="status"><i aria-hidden="true"></i>' + esc(t('writing', l)) + '</p>'
                : '<p class="smp-quiet" role="status">' + esc(t(r.why === 'limit' ? 'limit' : 'noSteps', l)) + '</p>' + (r.why === 'limit' ? '' : '<button type="button" class="smp-again" data-sfx="none" data-csfix="recgo">' + esc(t('again', l)) + '</button>');
        return { mid: '<h4 class="smp-h">' + esc(t('recipe', l)) + '</h4><div class="smp-f"><span>' + esc(t('ing', l)) + '</span><ul class="smp-ing">' + ing.map(i => '<li><span>' + esc(i.n) + '</span>' + (i.q ? '<small>' + esc(i.q) + '</small>' : '') + '</li>').join('') + '</ul></div><div class="smp-f"><span>' + esc(t('steps', l)) + '</span>' + steps + '</div>', foot: pairHTML(v) + (v.can === false || r.st === 'load' ? '' : '<div class="smp-ed"><button type="button" class="smp-edit" data-sfx="none" data-csfix="steps">' + esc(t('editR', l)) + '</button></div>') };
    }
    function html(v) {
        const view = v.st === 'ok' ? (v.view === 'edit' || v.view === 'recipe' ? v.view : 'front') : v.st;
        const b = view === 'front' ? frontHTML(v) : view === 'edit' ? editHTML(v) : view === 'recipe' ? recipeHTML(v) : { mid: v.mid || '', foot: '' };
        const sub = view === 'edit' || view === 'recipe', x = '<button type="button" class="smp-x" data-no-bx data-sfx="none" data-csfix="x" aria-label="' + esc(t(sub ? 'back' : 'close', v.l)) + '">' + (sub ? IC.back : IC.x) + '</button>';
        return '<section class="smp smp-v-' + view + '" role="group" aria-label="' + esc(t('popA', v.l)) + '" data-noi18n>' + CORNERS + '<div class="smp-card">' + x + '<div class="smp-body">' + heroHTML(v) + (b.mid ? '<div class="smp-mid">' + b.mid + '</div>' : '') + (b.foot ? '<div class="smp-foot">' + b.foot + '</div>' : '') + '</div></div></section>';
    }
    return { T, t, items, split, known, regram, amount, html, field: fieldHTML, nutHTML };
});
