/* LOWiSPIKE meal details (Oct 25 2026, E-man: "I can click on a friend's picture and see the information that they got about
   whatever they are eating"). A meal post in Chat / Circles / For You carries what the POSTER's own photo check said, and the spike
   label opens it in a sheet.
   - fromLog(log): built on the poster's phone at share time, from that one meal's photo analysis (log.ai) and the same verdict
     engine the result screen used (LowiMealSnap.bloodSugar + LowiFoodKnowledge.rateMeal). Nothing else is ever read.
   - clean(d): the ONLY way a detail is read or written. A strict whitelist (WHITE): unknown keys are dropped, numbers clamped,
     strings cut. So cycle, sleep, weight, goals or anything outside this meal can never ride along, from us or from anyone.
   - sheetHTML(d, ctx): the glass sheet. Only what was stored is shown; a meal without details gets a calm "No details" line.
   Pure: runs in node tests (tests/meal-detail.test.cjs). The DOM side is meal-detail.js.
   Oct 25 2026 (Emmanuel, honesty rule: no medical promises): the labels and why lines are the scanner's own words (meal-result.js
   STR: Lower impact / Small rise / Spike likely, "About {net} g net carbs."), never "blood sugar should stay steady";
   tests/steady-onion.test.cjs keeps them equal. */
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LowiMealDetailCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
    'use strict';
    const KEYS = ['kcal', 'carbs', 'protein', 'fiber', 'sugar', 'fat'];
    const CAP = { kcal: 6000, protein: 400, carbs: 800, sugar: 600, fiber: 200, fat: 500, net: 800 };
    const WHITE = ['v', 'name', 'lvl', 'bs', 'net', 'drink', 'verdict', 'rule', 'low', 'note', 'items', 'total'];
    const LV = ['low', 'mid', 'high'], VERDICTS = ['JA', 'SELTEN', 'NEIN'];
    const STR = {
        en: {
            title: 'Meal details', from: 'From {n}’s photo check', low: 'Insulin-friendly', mid: 'Not insulin-friendly', high: 'Not insulin-friendly',
            netOf: ' ({carbs} g carbs − {fiber} g fibre)', enNuts: 'Energy, not blood sugar: {what} is a big portion of nuts, a lot of calories. A small handful (about 30 g) is enough.', enCheese: 'Energy, not blood sugar: {what} is a big portion of cheese, a lot of calories. About 30 g is enough.',
            why: 'Why', whyLow: 'About {net} g net carbs.', whyMid: 'About {net} g net carbs.',
            whyHigh: 'About {net} g net carbs. That’s enough to spike.', whyDrink: 'The sugary drink alone is enough to spike.',
            ing: 'What the photo check saw', nut: 'Numbers from the photo', tip: 'Tip', est: 'Estimate from the photo, not a measurement.',
            lowConf: 'The photo was hard to read, so this is a rough guess.', none: 'No details for this meal.', noneS: 'It was shared before meal details were saved with posts.',
            hint: 'Details', open: '{l}. Show meal details', close: 'Close',
            kcal: 'kcal', carbs: 'carbs', protein: 'protein', fiber: 'fiber', sugar: 'sugar', fat: 'fat'
        },
        de: {
            title: 'Mahlzeit-Details', from: 'Aus dem Foto-Check von {n}', low: 'Insulinfreundlich', mid: 'Nicht insulinfreundlich', high: 'Nicht insulinfreundlich',
            netOf: ' ({carbs} g KH − {fiber} g Ballaststoffe)', enNuts: 'Energie, nicht Blutzucker: {what} ist eine große Portion Nüsse, viele Kalorien. Eine kleine Handvoll (etwa 30 g) reicht.', enCheese: 'Energie, nicht Blutzucker: {what} ist eine große Portion Käse, viele Kalorien. Etwa 30 g reichen.',
            why: 'Warum', whyLow: 'Etwa {net} g Netto-Kohlenhydrate.', whyMid: 'Etwa {net} g Netto-Kohlenhydrate.',
            whyHigh: 'Etwa {net} g Netto-Kohlenhydrate. Das reicht für einen Spike.', whyDrink: 'Allein das süße Getränk reicht für einen Spike.',
            ing: 'Was der Foto-Check erkannt hat', nut: 'Zahlen aus dem Foto', tip: 'Tipp', est: 'Schätzung aus dem Foto, keine Messung.',
            lowConf: 'Das Foto war schwer zu erkennen, daher nur eine grobe Schätzung.', none: 'Keine Details zu dieser Mahlzeit.', noneS: 'Sie wurde geteilt, bevor Details mit Posts gespeichert wurden.',
            hint: 'Details', open: '{l}. Mahlzeit-Details zeigen', close: 'Schließen',
            kcal: 'kcal', carbs: 'Kohlenh.', protein: 'Eiweiß', fiber: 'Ballastst.', sugar: 'Zucker', fat: 'Fett'
        },
        es: {
            title: 'Detalles de la comida', from: 'Del análisis de foto de {n}', low: 'Apto para la insulina', mid: 'No apto para la insulina', high: 'No apto para la insulina',
            netOf: ' ({carbs} g de carbohidratos − {fiber} g de fibra)', enNuts: 'Energía, no azúcar en sangre: {what} es una porción grande de frutos secos, muchas calorías. Basta un puñado pequeño (unos 30 g).', enCheese: 'Energía, no azúcar en sangre: {what} es una porción grande de queso, muchas calorías. Bastan unos 30 g.',
            why: 'Por qué', whyLow: 'Unos {net} g de carbohidratos netos.', whyMid: 'Unos {net} g de carbohidratos netos.',
            whyHigh: 'Unos {net} g de carbohidratos netos. Suficiente para un pico.', whyDrink: 'Solo la bebida azucarada ya basta para un pico.',
            ing: 'Lo que vio el análisis', nut: 'Números de la foto', tip: 'Consejo', est: 'Estimación a partir de la foto, no una medición.',
            lowConf: 'La foto era difícil de leer, así que es una estimación aproximada.', none: 'No hay detalles de esta comida.', noneS: 'Se compartió antes de que los detalles se guardaran con las publicaciones.',
            hint: 'Detalles', open: '{l}. Ver detalles de la comida', close: 'Cerrar',
            kcal: 'kcal', carbs: 'carbohidratos', protein: 'proteína', fiber: 'fibra', sugar: 'azúcar', fat: 'grasa'
        }
    };
    const lang = (l) => { try { l = l || (root.LowiLang && root.LowiLang.get && root.LowiLang.get()) || (root.localStorage && root.localStorage.getItem('lowispike.lang')) || (root.document && root.document.documentElement.lang) || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2).toLowerCase(); return STR[l] ? l : 'en'; };
    const t = (k, l, v) => { let s = (STR[lang(l)] || STR.en)[k]; if (s == null) s = STR.en[k] != null ? STR.en[k] : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const num = (v, max) => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 10) / 10) : 0; };
    const lvlOf = (v) => { v = v === 'medium' ? 'mid' : String(v || ''); return LV.includes(v) ? v : ''; };
    const rule = (v) => { v = String(v || ''); return /^[a-z]+(\.[a-z_]+)?$/.test(v) && v.length <= 40 ? v : ''; };
    /* 29 Dec 2026: a photo that was changed with AI says so on its page too (ai-photo-core.js, read from the picture's file name) */
    const aiPill = (src, l) => { const A = req('ai-photo-core.js', 'LowiAiPhoto'); return A ? A.pill(A.of(src), l) : ''; };
    const req = (name, glob) => { try { if (root[glob]) return root[glob]; return typeof require === 'function' ? require('./' + name) : null; } catch (e) { return null; } };

    /* the only gate, used on write (fromLog, the insert) and on read (every message / post that claims a detail) */
    function clean(d) {
        if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
        const o = { v: 1 };
        const name = str(d.name, 100); if (name) o.name = name;
        const lvl = lvlOf(d.lvl); if (lvl) o.lvl = lvl;
        const bs = lvlOf(d.bs); if (bs) o.bs = bs;
        if (d.net != null && isFinite(+d.net) && +d.net >= 0) o.net = Math.min(CAP.net, Math.round(+d.net));
        if (d.drink === true) o.drink = true;
        if (d.snack === true) o.snack = true;   /* 1 Jan 2027: one plain food, no meal (lowi-ampel.js snack) */
        if (VERDICTS.includes(d.verdict)) o.verdict = d.verdict;
        const r = rule(d.rule); if (r) o.rule = r;
        if (d.low === true) o.low = true;
        const note = str(d.note, 160); if (note) o.note = note;
        const en = d.energy;   /* 28 Oct 2026: the energy note (big portion of nuts / cheese), never a verdict */
        if (en && typeof en === 'object' && /^policy\.(nuts|cheese)_large$/.test(String(en.rule || ''))) {
            const n = str(en.name, 60); if (n) { o.energy = { rule: en.rule, name: n }; const p = str(en.portion, 40); if (p) o.energy.portion = p; }
        }
        const items = (Array.isArray(d.items) ? d.items : []).map(x => {
            if (!x || typeof x !== 'object') return null;
            const n = str(x.name, 60); if (!n) return null;
            const it = { name: n }; const p = str(x.portion, 40); if (p) it.portion = p; if (VERDICTS.includes(x.v)) it.v = x.v; return it;
        }).filter(Boolean).slice(0, 8);
        if (items.length) o.items = items;
        const tot = d.total && typeof d.total === 'object' ? d.total : null;
        if (tot) { const total = {}; for (const k of KEYS) { const n = k === 'kcal' ? Math.round(num(tot[k], CAP.kcal)) : num(tot[k], CAP[k]); if (n > 0) total[k] = n; } if (Object.keys(total).length) o.total = total; }
        return o.name || o.items || o.total || o.lvl ? o : null;
    }
    const hasDetail = (d) => !!(d && (d.items || d.total || d.net != null || d.verdict || d.note));

    /* built on the poster's phone, from one logged meal: its photo analysis (log.ai = {name, items, total, bs, note, low}) and its
       spike label. Re-runs the same deterministic engine as the result screen, so the verdict and the why match what they saw. */
    function fromLog(log, lvl) {
        if (!log || typeof log !== 'object') return null;
        const ai = log.ai && typeof log.ai === 'object' ? log.ai : null;
        const name = str((ai && ai.name) || log.t, 100), L = lvlOf(lvl || log.lvl || (ai && ai.bs));
        if (!ai) return clean({ name, lvl: L });
        const S = req('meal-photo.js', 'LowiMealSnap'), K = req('food-knowledge-core.js', 'LowiFoodKnowledge');
        const items = (Array.isArray(ai.items) ? ai.items : []).filter(x => x && x.name);
        const total = ai.total && typeof ai.total === 'object' ? ai.total : (log.macros && typeof log.macros === 'object' ? log.macros : null);
        let bs = null; try { bs = S && S.bloodSugar && total ? S.bloodSugar(total, items) : null; } catch (e) { bs = null; }
        /* bloodSugar() says high for a sugary drink (>= 20 g sugar) even below the 40 load line: that is the drink case */
        const drinkSugar = !!(bs && bs.level === 'high' && bs.score < 40);
        const level = (bs && bs.level) || lvlOf(ai.bs) || '';
        let food = null; try { food = K && K.rateMeal && items.length ? K.rateMeal(items, { level, score: bs ? bs.score : undefined }, 'en') : null; } catch (e) { food = null; }
        const d = {
            name, lvl: L, bs: level, net: bs ? bs.net : (total ? Math.max(0, Math.round(num(total.carbs, CAP.carbs) - num(total.fiber, CAP.fiber))) : undefined),
            drink: !!drinkSugar, verdict: food && food.verdict, rule: food && food.rule, low: ai.low === true, note: ai.note,
            energy: food && food.notes && food.notes[0] ? { rule: food.notes[0].rule, name: food.notes[0].name, portion: food.notes[0].portion } : undefined,
            items: items.map((x, i) => ({ name: x.name, portion: x.portion, v: food && food.dishes && food.dishes[i] ? food.dishes[i].verdict : undefined })),
            total
        };
        return clean(d);
    }

    /* ---------- what the sheet says ---------- */
    function whyText(d, l) {
        if (!d) return '';
        if (d.drink) return t('whyDrink', l);
        const k = d.bs || d.lvl; if (d.net == null || !k) return '';
        let w = t(k === 'high' ? 'whyHigh' : k === 'mid' ? 'whyMid' : 'whyLow', l, { net: d.net });
        /* 28 Oct 2026: the net figure names its sum (total carbs minus fibre), as on the photo result */
        const tot = d.total, carbs = tot && isFinite(+tot.carbs) ? Math.round(+tot.carbs) : null;
        if (carbs != null && carbs > d.net && tot.fiber != null) { const dot = w.indexOf('.'); const sum = t('netOf', l, { carbs, fiber: carbs - d.net }); w = dot > 0 ? w.slice(0, dot) + sum + w.slice(dot) : w + sum; }
        return w;
    }
    /* 28 Oct 2026 (owner: calories are not blood sugar): a big portion of nuts or cheese is its own energy line */
    function energyText(d, l) {
        const e = d && d.energy; if (!e || !e.name) return '';
        return t(e.rule === 'policy.cheese_large' ? 'enCheese' : 'enNuts', l, { what: e.portion ? sayName(e.name, l) + ' (' + sayPortion(e.portion, l) + ')' : sayName(e.name, l) });
    }
    function foodLines(d, l) {
        const K = req('food-knowledge-core.js', 'LowiFoodKnowledge'); if (!d || !d.verdict || !K) return null;
        const tier = K.TIERS && (K.TIERS[lang(l)] || K.TIERS.en)[d.verdict];
        const reason = d.rule && K.reasonText ? K.reasonText(d.rule, l) : '';
        const sub = tier ? (d.verdict === 'NEIN' && d.rule === 'glucose.high' && tier.subSpike ? tier.subSpike : tier.sub) : '';
        return { name: tier ? tier.name : '', light: K.LIGHT ? K.LIGHT[d.verdict] : '', reason, sub, anyway: d.verdict !== 'JA' && K.anywayLine ? K.anywayLine(l) : '' };
    }
    function chipHTML(lvl, l, cls) {
        lvl = lvlOf(lvl) || 'mid';
        return '<span class="md-lv md-lv-' + lvl + (cls ? ' ' + cls : '') + '"><i aria-hidden="true"></i>' + esc(t(lvl, l)) + '</span>';
    }
    /* ctx: {by, name, lvl, photo, l} - by/name/lvl/photo come from the post itself (its body), the rest only from the stored detail */
    function sheetHTML(detail, ctx) {
        ctx = ctx || {}; const l = lang(ctx.l), d = clean(detail);
        const name = (d && d.name) || str(ctx.name, 100), lvl = lvlOf(ctx.lvl) || (d && d.lvl) || '';
        let h = '<div class="md-sheet" data-noi18n>';
        if (ctx.photo && /^https:\/\//.test(String(ctx.photo))) h += '<figure class="md-photo"><img alt="" src="' + esc(ctx.photo) + '"></figure>';
        h += '<p class="md-k">' + esc(t('title', l)) + '</p>';
        if (name) h += '<h3 class="md-name">' + esc(name) + '</h3>';
        if (ctx.by) h += '<p class="md-by">' + esc(t('from', l, { n: str(ctx.by, 40) })) + '</p>';
        /* 27 Oct 2026: one verdict only. A low estimate with a food rule against it is Not insulin-friendly, never green */
        /* 20 Dec 2026 (the owner: "Only % wise"): the LOWiSCORE percent, no verdict word on the whole meal; the old pill only without lowi-ampel.js */
        const A = amp(), sc = lvl && A && A.of ? A.of(d, lvl) : null;
        if (sc != null) h += '<p class="md-score">' + A.html(sc, { size: 's', l }) + '<span>' + esc(pt(sc === 'snack' ? 'snackMean' : 'mean', l)) + '</span></p>';
        else if (lvl) h += chipHTML(lvl === 'low' && d && d.verdict && d.verdict !== 'JA' ? 'high' : lvl, l);
        if (!hasDetail(d)) return h + '<p class="md-none" role="status"><b>' + esc(t('none', l)) + '</b><small>' + esc(t('noneS', l)) + '</small></p></div>';
        const why = sc != null ? pageWhy(d, l) : whyText(d, l), fl = foodLines(d, l);
        if (why || (fl && (fl.reason || fl.sub))) {
            h += '<section class="md-sec md-why"><h4>' + esc(t('why', l)) + '</h4>';
            if (why) h += '<p>' + esc(why) + '</p>';
            const en = energyText(d, l); if (en) h += '<p class="md-energy">' + esc(en) + '</p>';
            if (fl && fl.reason) h += '<p class="md-verdict"><span>' + esc(fl.reason) + '</span></p>';
            h += '</section>';
        }
        if (d.items) {
            h += '<section class="md-sec"><h4>' + esc(t('ing', l)) + '</h4><ul class="md-ing">' + d.items.map(x =>
                '<li' + (x.v ? ' class="md-i-' + x.v.toLowerCase() + '"' : '') + '><i aria-hidden="true"></i><span>' + esc(sayName(x.name, l)) + (x.portion ? ' <small>' + esc(sayPortion(x.portion, l)) + '</small>' : '') + '</span></li>').join('') + '</ul></section>';
        }
        if (d.total) {
            const cells = KEYS.filter(k => d.total[k] > 0).map(k => '<span class="md-n"><b>' + (k === 'kcal' ? Math.round(d.total[k]) : Math.round(d.total[k]) + ' g') + '</b>' + esc(t(k, l)) + '</span>').join('');
            if (cells) h += '<section class="md-sec"><h4>' + esc(t('nut', l)) + '</h4><div class="md-nut">' + cells + '</div></section>';
        }
        if (fl && (fl.sub || fl.anyway)) h += '<section class="md-sec md-tip"><h4>' + esc(t('tip', l)) + '</h4>' + (fl.sub ? '<p>' + esc(fl.sub) + '</p>' : '') + (fl.anyway ? '<p>' + esc(fl.anyway) + '</p>' : '') + '</section>';
        if (d.note) h += '<p class="md-note">' + esc(d.note) + '</p>';
        h += '<p class="md-est">' + esc(t(d.low ? 'lowConf' : 'est', l)) + '</p>';
        return h + '</div>';
    }
    /* ---------- the meal page (20 Dec 2026, r20 food design SPEC section 4; the owner, 20 Dec 2026: "the recipe button and the follow
       button shouldn't even be on there. Everything should be when they click on their picture ... That space that opens, you have to
       design that better ... Even the save photo button and the save button is so weird. Design that space really, really nicely. So
       that has everything, the recipe and XYZ"). One full page, read top to bottom: the photo (nothing on it), the food's name, who
       made it (with Follow), the LOWiSCORE block (lowi-ampel.js: the percent, the food that pulls it down with a safer one), one action row (Recipe, Save, Share), the numbers
       from the photo, what is on the plate, the recipe, the tip. The DOM side is meal-detail.js (LowiMeal). ---------- */
    const PAGE = {
        en: { score: 'LOWiSCORE', recipe: 'Recipe', save: 'Save', saved: 'Saved', share: 'Share', follow: 'Follow', following: 'Following', fix: 'Edit', own: 'Written by {n}.', fixRec: 'Edit the recipe',
            level: 'Level {lv}', nums: 'Numbers from the photo', kcal: 'kcal', protein: 'protein', net: 'net carbs', fibre: 'fibre', plate: 'On the plate',
            ing: 'Ingredients', for2: 'for 1', steps: 'Preparation', shop: 'Add to my shopping list', onList: 'On your shopping list', recNote: 'Recipe written from the photo. Amounts are rough.',
            foodsOnly: 'These are the foods the photo check saw. Written steps are not ready for this meal yet.',
            writing: 'Writing the recipe…', notReady: 'The recipe isn’t ready. Try again later.', retry: 'Try again', offline: 'No connection. The recipe loads when you’re back online.',
            limit: 'That was a lot of new recipes for today. Recipes already written still open.', gone: 'This meal was deleted.', visitorRec: 'The recipe shows here once someone in LOWiSPIKE opened it.',
            visitor: 'See every recipe, free', getApp: 'Get LOWiSPIKE', savedToast: 'Saved to your recipe book', unsaved: 'Removed from Saved', snackK: 'One food', snackMean: 'One food alone is a snack, so it has no percent.', noNums: 'No numbers for this meal. It was shared before meal details were saved.',
            back: 'Back', shareA: 'Share this meal as a picture', photoMissing: 'Photo not available', followA: 'Follow the meals of {n}', followingA: 'You follow the meals of {n}. Tap to stop',
            profileA: '{n}, open their page', mean: 'of this plate is insulin-friendly', down: 'Brings the % down', swap: 'Try instead:', prev: 'Previous meal', next: 'Next meal', count: 'Meal {i} of {n}', grill: 'The same, grilled instead of breaded', making: 'One moment…', shareFail: 'Couldn’t make the picture. The link is shared instead.', pageA: 'Meal: {d}' },
        de: { score: 'LOWiSCORE', recipe: 'Rezept', save: 'Speichern', saved: 'Gespeichert', share: 'Teilen', follow: 'Folgen', following: 'Folge ich', fix: 'Bearbeiten', own: 'Geschrieben von {n}.', fixRec: 'Rezept bearbeiten',
            level: 'Level {lv}', nums: 'Zahlen aus dem Foto', kcal: 'kcal', protein: 'Eiweiß', net: 'Netto-KH', fibre: 'Ballaststoffe', plate: 'Auf dem Teller',
            ing: 'Zutaten', for2: 'für 1', steps: 'Zubereitung', shop: 'Auf meine Einkaufsliste', onList: 'Auf deiner Einkaufsliste', recNote: 'Rezept aus dem Foto geschrieben. Mengen sind ungefähr.',
            foodsOnly: 'Das sind die Lebensmittel, die der Foto-Check erkannt hat. Geschriebene Schritte gibt es für diese Mahlzeit noch nicht.',
            writing: 'Rezept wird geschrieben…', notReady: 'Das Rezept ist noch nicht fertig. Versuch es später noch einmal.', retry: 'Nochmal', offline: 'Keine Verbindung. Das Rezept lädt, sobald du wieder online bist.',
            limit: 'Das waren viele neue Rezepte für heute. Schon geschriebene Rezepte öffnen sich weiter.', gone: 'Diese Mahlzeit wurde gelöscht.', visitorRec: 'Das Rezept steht hier, sobald es jemand in LOWiSPIKE geöffnet hat.',
            visitor: 'Alle Rezepte sehen, kostenlos', getApp: 'LOWiSPIKE holen', savedToast: 'In deinem Rezeptbuch gespeichert', unsaved: 'Aus Gespeichert entfernt', snackK: 'Ein Lebensmittel', snackMean: 'Ein Lebensmittel allein ist ein Snack, darum ohne Prozent.', noNums: 'Keine Zahlen zu dieser Mahlzeit. Sie wurde geteilt, bevor Details gespeichert wurden.',
            back: 'Zurück', shareA: 'Diese Mahlzeit als Bild teilen', photoMissing: 'Foto nicht verfügbar', followA: 'Den Mahlzeiten von {n} folgen', followingA: 'Du folgst den Mahlzeiten von {n}. Tippen zum Beenden',
            profileA: '{n}, Seite öffnen', mean: 'von diesem Teller ist insulinfreundlich', down: 'Zieht die % runter', swap: 'Lieber:', prev: 'Vorherige Mahlzeit', next: 'Nächste Mahlzeit', count: 'Mahlzeit {i} von {n}', grill: 'Dasselbe, gegrillt statt paniert', making: 'Einen Moment…', shareFail: 'Das Bild ging nicht. Stattdessen wird der Link geteilt.', pageA: 'Mahlzeit: {d}' },
        es: { score: 'LOWiSCORE', recipe: 'Receta', save: 'Guardar', saved: 'Guardado', share: 'Compartir', follow: 'Seguir', following: 'Siguiendo', fix: 'Editar', own: 'Escrita por {n}.', fixRec: 'Editar la receta',
            level: 'Nivel {lv}', nums: 'Números de la foto', kcal: 'kcal', protein: 'proteína', net: 'carbohidratos netos', fibre: 'fibra', plate: 'En el plato',
            ing: 'Ingredientes', for2: 'para 1', steps: 'Preparación', shop: 'Añadir a mi lista de la compra', onList: 'En tu lista de la compra', recNote: 'Receta escrita a partir de la foto. Las cantidades son aproximadas.',
            foodsOnly: 'Estos son los alimentos que vio el análisis de la foto. Aún no hay pasos escritos para esta comida.',
            writing: 'Escribiendo la receta…', notReady: 'La receta aún no está lista. Inténtalo más tarde.', retry: 'Reintentar', offline: 'Sin conexión. La receta se carga cuando vuelvas a estar en línea.',
            limit: 'Han sido muchas recetas nuevas por hoy. Las ya escritas se siguen abriendo.', gone: 'Esta comida fue eliminada.', visitorRec: 'La receta aparece aquí cuando alguien en LOWiSPIKE la haya abierto.',
            visitor: 'Todas las recetas, gratis', getApp: 'Descargar LOWiSPIKE', savedToast: 'Guardado en tu libro de recetas', unsaved: 'Quitado de Guardados', snackK: 'Un solo alimento', snackMean: 'Un solo alimento es un tentempié, por eso no lleva porcentaje.', noNums: 'No hay números de esta comida. Se compartió antes de que se guardaran los detalles.',
            back: 'Atrás', shareA: 'Compartir esta comida como imagen', photoMissing: 'Foto no disponible', followA: 'Seguir las comidas de {n}', followingA: 'Sigues las comidas de {n}. Toca para dejar de seguir',
            profileA: '{n}, abrir su página', mean: 'de este plato es apto para la insulina', down: 'Baja el %', swap: 'Mejor:', prev: 'Comida anterior', next: 'Comida siguiente', count: 'Comida {i} de {n}', grill: 'Lo mismo, a la plancha en vez de rebozado', making: 'Un momento…', shareFail: 'No se pudo crear la imagen. Se comparte el enlace.', pageA: 'Comida: {d}' }
    };
    const pt = (k, l, v) => { let s = (PAGE[lang(l)] || PAGE.en)[k]; if (s == null) s = PAGE.en[k] != null ? PAGE.en[k] : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; };
    const ICON = {
        back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>',
        share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>',
        book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H18v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H18v-3"/><path d="M9 7.5h5"/></svg>',
        mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/></svg>',
        cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 4h2.5l2.2 10.5h9.8L19.5 7H7"/><circle cx="9" cy="18.5" r="1.4"/><circle cx="16.5" cy="18.5" r="1.4"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
        swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8h13M13 4l4 4-4 4"/><path d="M20 16H7M11 12l-4 4 4 4"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>',
        pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>'
    };
    const amp = () => { try { if (root.LowiAmpel) return root.LowiAmpel; return typeof require === 'function' ? require('./lowi-ampel.js') : null; } catch (e) { return null; } };
    /* ---------- the food that pulls the percent down, singled out like an allergy note (20 Dec 2026, the owner: "when one thing in
       the meal is not insulin safe it will single it out like a allergy which is replaced by an alternative that's safer & logically
       makes sense"). flags(d, l) -> at most the two worst foods of the plate (NEIN before SELTEN, then the order on the plate), each
       with a safer alternative for THAT food. The alternative is the app's own: LowiFoodAssess.betterAlternative (food-assess-core.js
       ALT, the same table the scanner's better pick uses), asked with the food's own rules and kinds (LowiFoodPolicy.rateName). Where
       that table only has its catch-all ("a whole-food choice ..."), which says nothing about this food, the few cases below pick
       another line the app already has; anything else gets the smaller-portion line. A plate where everything is fine: []. ---------- */
    const BREADISH = /bread|brot|br(?:ö|oe)tchen|semmel|toast|\bbun\b|\broll\b|bagel|baguette|\bpan\b|panecillo|wrap|tortilla|pita|fladen|croissant/i;
    const FRIES = /fries|pommes|frites|patatas fritas|papas fritas|wedges/i, OATS = /oat|hafer|avena|porridge|m(?:ü|ue)sli|muesli|granola|cereal/i;
    const SWEETENER = /honey|honig|\bmiel\b|s[iy]rup|jarabe|sugar|zucker|az[uú]car|\bjam\b|marmelade|mermelada|konfit(?:ü|ue)re|nutella/i;
    function altFor(name, l) {
        l = lang(l); name = str(name, 60); if (!name) return '';
        const P = req('food-policy-core.js', 'LowiFoodPolicy'), FA = req('food-assess-core.js', 'LowiFoodAssess'), K = req('food-knowledge-core.js', 'LowiFoodKnowledge');
        if (!P || !P.rateName || !FA || !FA.betterAlternative || !FA.ALT) return '';
        let r = null; try { r = P.rateName(name); } catch (e) { r = null; }
        if (!r || !r.verdict || r.verdict === 'JA') return '';
        const rules = r.rules || [], cats = Object.assign({}, r.cats || {}), has = id => rules.indexOf(id) >= 0;
        const alt = k => (FA.ALT[k] && (FA.ALT[k][l] || FA.ALT[k].en)) || '', said = id => (K && K.reasonText ? K.reasonText(id, l) : '');
        if (FRIES.test(name)) return alt('crunchy_veg');
        if (cats.chips_snack) delete cats.starch_bread;
        if (cats.starch_bread && !BREADISH.test(name) && !cats.candy_dessert) return alt('legumes_portion');
        if (cats.sweet_sauce && SWEETENER.test(name) && !cats.nuts) return alt('plain_version');
        const drink = rules.some(id => /sugar_drink|juice|smoothie|alcohol/.test(id));
        let b = null; try { b = FA.betterAlternative({ product: { name }, unit: drink ? 'ml' : '', policy: { verdict: r.verdict, rules: rules.map(id => ({ id })), categories: Object.keys(cats) } }); } catch (e) { b = null; }
        if (b && b.key && b.key !== 'whole_food_choice') return (b.text && (b.text[l] || b.text.en)) || '';
        if (cats.sweet_fruit || cats.fruit_whole) return said('ja.berries_small');
        if (has('policy.milk_glass')) return said('ja.milk');
        if (cats.starch_grain) return alt(OATS.test(name) ? 'yoghurt_nuts' : 'cauli_rice');
        if (cats.breaded) return pt('grill', l);
        return alt('legumes_portion');
    }
    /* a food this phone's rules do not know (or rate as fine) still gets a line that is true for any food */
    function portionLine(l) { const FA = req('food-assess-core.js', 'LowiFoodAssess'), a = FA && FA.ALT && FA.ALT.legumes_portion; return a ? a[lang(l)] || a.en : ''; }
    /* ---------- 30 Dec 2026 (the owner, with a plate of eggs whose tip said "eggs instead of bread": "sensible things that they can eat for that
       specific meal they posted"). fitFor(name, items, l, used) looks at the whole plate first: a tip never offers a food that is already on it,
       builds on what is good there ("more spinach and scrambled eggs, without the bread"), and two foods on one plate never get the same tip.
       altFor (one food, no plate) stays the first choice wherever it fits. ---------- */
    const FIT = {
        more2: ['More {v} and {p}, without the {x}', 'Mehr {v} und {p}, dafür ohne {x}', 'Más {v} y {p}, sin {x}'],
        more: ['More {v} instead of the {x}', 'Mehr {v} statt {x}', 'Más {v} en vez de {x}'],
        moreP: ['More {p} instead', 'Mehr {p} stattdessen', 'Más {p} en su lugar'],
        fresh: ['The {p} with cucumber, tomato or avocado, without the {x}', '{p} mit Gurke, Tomate oder Avocado, dafür ohne {x}', '{p} con pepino, tomate o aguacate, sin {x}'],
        leaf: ['Wrapped in big lettuce leaves instead of bread', 'In großen Salatblättern statt in Brot', 'En hojas grandes de lechuga en vez de pan'],
        fries: ['Oven vegetables or a green salad instead of fries', 'Ofengemüse oder ein grüner Salat statt Pommes', 'Verduras al horno o ensalada verde en vez de patatas fritas'],
        half: ['Half of it, with a big salad', 'Die Hälfte davon, mit einem großen Salat', 'La mitad, con una ensalada grande'],
        halfV: ['Half of it, and more {v}', 'Die Hälfte davon, dafür mehr {v}', 'La mitad, y más {v}'],
        halfOnly: ['Half of it is enough', 'Die Hälfte davon reicht', 'Con la mitad basta'],
        oil: ['Olive oil, lemon and herbs', 'Olivenöl, Zitrone und Kräuter', 'Aceite de oliva, limón y hierbas'],
        spice: ['Cinnamon or vanilla instead of sugar, honey or jam', 'Zimt oder Vanille statt Zucker, Honig oder Marmelade', 'Canela o vainilla en vez de azúcar, miel o mermelada'],
        yo: ['The {p} with nuts or seeds, without the {x}', '{p} mit Nüssen oder Samen, dafür ohne {x}', '{p} con frutos secos o semillas, sin {x}'],
        berries: ['Just the berries', 'Nur die Beeren', 'Solo los frutos rojos'],
        yoB: ['Just the yoghurt with the berries', 'Nur der Joghurt mit den Beeren', 'Solo el yogur con los frutos rojos'],
        plusYo: ['Plain yoghurt with the berries', 'Naturjoghurt mit den Beeren', 'Yogur natural con los frutos rojos'],
        water: ['Just the water with it', 'Einfach nur das Wasser dazu', 'Solo el agua para acompañar'],
        x: { bread: ['bread', 'Brot', 'pan'], rice: ['rice', 'Reis', 'arroz'], pasta: ['pasta', 'Nudeln', 'pasta'], potato: ['potatoes', 'Kartoffeln', 'patatas'], cereal: ['cereal', 'Flocken', 'cereales'], grain: ['grains', 'Getreide', 'cereal'] },
        v: ['vegetables', 'Gemüse', 'verduras'], p: ['protein', 'Eiweiß', 'proteína']
    };
    /* the foods a ready-made line brings along: it is left out when one of them is on the plate already */
    const BRINGS = { cauli_rice: /cauliflower|blumenkohl|coliflor/i, veg_noodles: /zucchini|courgette|calabac/i, cauli_mash: /cauliflower|blumenkohl|coliflor|sellerie|celeriac|apionabo/i, protein_breakfast: /\begg|\beier?\b|r(?:ü|ue)hrei|spiegelei|omelet|huevo|quark/i, yoghurt_nuts: /yog|jogh|skyr/i,
        yoghurt_berries: /yog|jogh|quark|berr|beere|frutos rojos|ar[aá]ndano|fresa|frambuesa/i, herb_dip: /mustard|senf|mostaza|yog|jogh/i, fresh_meat: /chicken|h(?:ä|ae)hnchen|pollo|turkey|\bpute|pavo/i, poultry_beef: /chicken|h(?:ä|ae)hnchen|pollo|turkey|\bpute|pavo|beef|rind|ternera/i, sparkling_water: /water|wasser|\bagua/i, whole_fruit: /$^/, crunchy_veg: /cucumber|gurke|pepino/i, sweet_nut_snack: /almond|mandel|almendra/i };
    const HOLDS = /\bbun\b|burger|hamburg|\bwraps?\b|tortilla(?! (?:francesa|chip))|taco|pita|d(?:ö|oe)ner|kebab|sandwich|burrito/i;
    const BERRY = /berr(?:y|ies)|beere|frutos rojos|ar[aá]ndano|fresa|frambuesa/i;
    const FN = () => req('food-names-core.js', 'LowiFoodNames');
    /* a food's name and its amount in the reader's language (food-names-core.js); a name it does not know stays as written */
    const sayName = (n, l) => { const F = FN(); return F && F.say ? F.say(n, lang(l)) : str(n, 60); };
    const sayPortion = (p, l) => { const F = FN(); return F && F.portion ? F.portion(p, lang(l)) : str(p, 40); };
    const rated = (n) => { const P = req('food-policy-core.js', 'LowiFoodPolicy'); let r = null; try { r = P && P.rateName ? P.rateName(n) : null; } catch (e) { r = null; } return r || {}; };
    const RP = /^ja\.(eggs|poultry|lean_beef|fish|plain_yoghurt_quark|plant_protein|fresh_cheese|cheese_moderate)$/;
    function fitFor(name, items, l, used) {
        l = lang(l); used = used || []; const li = { en: 0, de: 1, es: 2 }[l], F = FN();
        const others = (Array.isArray(items) ? items : []).filter(x => x && x.name && x.name !== name), all = others.map(x => x.name).join(' | ');
        const good = (re) => others.filter(x => x.v !== 'NEIN' && x.v !== 'SELTEN' && (rated(x.name).rules || []).some(id => re.test(id)));
        /* the good food's own name when it is short and known in the reader's language, else the plain word */
        const word = (list, plain) => { for (const x of list) { let s = F && F.read ? F.read(x.name, l) : ''; if (!s && l === 'en') s = str(x.name, 60); s = s.replace(/\s*\(.*$/, '').split(/,| (?:with|mit|con|and|und|y) /)[0].trim(); if (s && s.length <= 22) return /^Greek/.test(s) || (l === 'de' && !/^\p{Lu}\p{Ll}+(?:e|er|es|en) \p{Lu}/u.test(s)) ? s : s.charAt(0).toLowerCase() + s.slice(1); } return plain; };
        const prot = good(RP), veg = good(/^ja\.nonstarchy_veg$/).filter(x => !/sauce|so(?:ß|ss)e|salsa|passata|paste|juice|saft|soup|suppe|sopa|garlic|knoblauch|\bajo|onion|zwiebel|cebolla|pickle|gurkerl|pepinillo/i.test(x.name)), v = word(veg, FIT.v[li]), p = word(prot, FIT.p[li]);
        const r = rated(name), c = r.cats || {}, first = altFor(name, l) || portionLine(l);
        const kind = FRIES.test(name) ? 'fries' : OATS.test(name) || c.breakfast_cereal ? 'cereal' : c.candy_dessert ? 'sweet' : c.starch_rice ? 'rice' : c.starch_pasta ? 'pasta' : c.starch_potato ? 'potato' : c.starch_bread && BREADISH.test(name) ? 'bread' : c.starch_grain ? 'grain' : '';
        const X = FIT.x[kind] ? FIT.x[kind][li] : '', say = (k) => { let s = FIT[k][li].split('{v}').join(v).split('{p}').join(p).split('{x}').join(X); return s.charAt(0).toUpperCase() + s.slice(1); };
        const FA = req('food-assess-core.js', 'LowiFoodAssess'), key = FA && FA.ALT ? Object.keys(FA.ALT).find(k => FA.ALT[k][l] === first) : '', yo = prot.filter(x => /yog|jogh|quark|skyr/i.test(x.name));
        const ready = first && !(key && BRINGS[key] && BRINGS[key].test(all)) && !(key === 'legumes_portion' && veg.length && prot.length) ? first : '';
        const out = [];
        if (kind === 'bread') { if (HOLDS.test(name)) out.push(say('leaf')); if (veg.length && prot.length) out.push(say('more2')); else if (prot.length && !/cucumber|gurke|pepino|tomat|avocado|aguacate/i.test(all)) out.push(say('fresh')); if (!prot.length) out.push(ready); if (veg.length) out.push(say('more')); }
        else if (kind === 'fries') { if (!/salad|salat|ensalada/i.test(all)) out.push(say('fries')); if (veg.length) out.push(say('more').replace(/ (instead of the|statt|en vez de) $/, '')); out.push(ready); }
        else if (kind === 'cereal' && yo.length) { const y = word(yo, FIT.p[li]); out.push(FIT.yo[li].split('{p}').join(y).split('{x}').join(FIT.x.cereal[li])); }
        else if (/^(rice|pasta|potato|grain)$/.test(kind)) { out.push(ready); if (veg.length) out.push(say('more')); }
        else if (kind === 'sweet' && BERRY.test(all)) out.push(say(yo.length ? 'yoB' : 'plusYo'));
        else if ((c.sweet_fruit || c.fruit_whole) && BERRY.test(all)) out.push(say('berries'));
        else out.push(ready);
        if (key === 'fresh_meat' || key === 'poultry_beef') { if (prot.length) out.push(say('moreP')); }
        if (key === 'herb_dip') out.push(say('oil')); if (key === 'plain_version' && SWEETENER.test(name)) out.unshift(say('spice')); if (key === 'sparkling_water') out.push(say('water'));
        if (key === 'yoghurt_berries' && FA && !BRINGS.sweet_nut_snack.test(all)) out.push(FA.ALT.sweet_nut_snack[l]);
        if (veg.length) out.push(say('halfV')); else out.push(say('half')); out.push(say('halfOnly'));
        return out.map(s => String(s || '').trim()).map(s => s && s.charAt(0).toUpperCase() + s.slice(1)).find(s => s && used.indexOf(s) < 0) || '';
    }
    function flags(d, l) {
        const items = d && Array.isArray(d.items) ? d.items : [];
        return items.filter(x => x && x.v === 'NEIN').concat(items.filter(x => x && x.v === 'SELTEN')).slice(0, 2)
            .reduce((a, x) => a.concat({ name: x.name, portion: x.portion || '', v: x.v, alt: fitFor(x.name, items, l, a.map(y => y.alt)) }), []);
    }
    function flagsHTML(d, l) {
        const f = flags(d, l); if (!f.length) return '';
        return '<p class="lm-downk">' + esc(pt('down', l)) + '</p><ul class="lm-flags">' + f.map(x =>
            '<li class="lm-flag">' + ICON.swap + '<b>' + esc(sayName(x.name, l)) + (x.portion ? '<small>' + esc(sayPortion(x.portion, l)) + '</small>' : '') + '</b>' +
            (x.alt ? '<span><em>' + esc(pt('swap', l)) + '</em> ' + esc(x.alt) + '</span>' : '') + '</li>').join('') + '</ul>';
    }
    /* the meal page's why line: the net carbs with their sum, in plain words at every level (no verdict on the whole meal) */
    function pageWhy(d, l) {
        if (!d || d.net == null) return '';
        let w = t('whyLow', l, { net: d.net });
        const tot = d.total, carbs = tot && isFinite(+tot.carbs) ? Math.round(+tot.carbs) : null;
        if (carbs != null && carbs > d.net && tot.fiber != null) { const dot = w.indexOf('.'); const sum = t('netOf', l, { carbs, fiber: carbs - d.net }); w = dot > 0 ? w.slice(0, dot) + sum + w.slice(dot) : w + sum; }
        return w;
    }
    /* the numbers row: at most four tiles, only what was stored (sugar and fat stay off so the row stays one line) */
    function numsOf(d, l) {
        const tot = d && d.total; if (!tot) return [];
        const A = amp(), out = [], k = A ? A.kcal(d) : Math.round(+tot.kcal || 0);
        if (k > 0) out.push({ k: 'kcal', v: '\u2248' + k, u: pt('kcal', l) });
        if (tot.protein > 0) out.push({ k: 'protein', v: Math.round(tot.protein) + ' g', u: pt('protein', l) });
        const net = d.net != null ? d.net : (tot.carbs != null ? Math.max(0, Math.round((+tot.carbs || 0) - (+tot.fiber || 0))) : null);
        if (net != null && (tot.carbs != null || d.net != null)) out.push({ k: 'net', v: Math.round(net) + ' g', u: pt('net', l) });
        if (tot.fiber > 0) out.push({ k: 'fibre', v: Math.round(tot.fiber) + ' g', u: pt('fibre', l) });
        return out.slice(0, 4);
    }
    /* post: {id, uid, by, face, src, title, lvl, md, caption, mine, level, bot}; o: {l, public, following, canFollow, saved, fix} */
    function pageHTML(post, o) {
        post = post || {}; o = o || {}; const l = lang(o.l), d = clean(post.md), A = amp();
        const title = str(post.title, 100) || (d && d.name) || '', lvl = lvlOf(post.lvl) || (d && d.lvl) || '';
        const sc = A ? A.of(d, lvl, title) : null, by = str(post.by, 40), src = /^(https:\/\/|blob:|data:image\/(jpeg|png|webp);base64,)/.test(String(post.src || '')) ? String(post.src) : ''; /* blob/data (28 Dec 2026): a meal kept on this phone (chat-post-save.js keepMeal) */
        let h = '<div class="lm-top"><button type="button" class="lm-back" data-lm="back" aria-label="' + esc(pt('back', l)) + '">' + ICON.back + '</button><b class="lm-tt" aria-hidden="true">' + esc(title) + '</b>' +
            (src ? '<button type="button" class="lm-tshare" data-lm="share" aria-label="' + esc(pt('shareA', l)) + '">' + ICON.share + '</button>' : '<i class="lm-tsp"></i>') + '</div>';
        h += '<div class="lm-scroll"><div class="lm-col">';
        h += '<figure class="lm-hero">' + (src ? '<img alt="" decoding="async" src="' + esc(src) + '">' + aiPill(src, l) : '') + '<figcaption class="lm-miss" hidden>' + esc(pt('photoMissing', l)) + '</figcaption></figure>' + navHTML(o.pos, o.total, l);
        if (title) h += '<h1 class="lm-title">' + esc(title) + '</h1>';
        /* 2 Jan 2027: your own meal says Edit right under its name, a button as wide as the page (before: a small "Fix the name") */
        const edit = !o.public && post.mine && o.fix ? '<button type="button" class="lm-fix" data-lm="fix">' + ICON.pen + '<span>' + esc(pt('fix', l)) + '</span></button><section class="lm-fixbox" hidden></section>' : '';
        /* who made it: a tap opens their page; Follow on someone else's meal; a visitor sees no button */
        if (by) {
            const lv = +post.level > 0 ? pt('level', l, { lv: Math.round(+post.level) }) : '';
            h += '<div class="lm-by"><button type="button" class="lm-who" data-lm="profile" aria-label="' + esc(pt('profileA', l, { n: by })) + '">' + (post.face ? '<span class="lm-face" aria-hidden="true">' + post.face + '</span>' : '') +
                '<span class="lm-whot"><b>' + esc(by) + '</b>' + (lv ? '<small>' + esc(lv) + '</small>' : '') + '</span></button>';
            if (!o.public && !post.mine && o.canFollow) h += followHTML(!!o.following, by, l);
            h += '</div>';
        }
        h += edit;
        /* 30 Dec 2026 (cook-film.js): this dish as a video with you in it, seen without scrolling; the button comes ready made from meal-detail.js,
           never for a visitor */
        if (o.film && !o.public) h += o.film;
        /* the LOWiSCORE block: the percent, one line that says what it is, the food that pulls it down with a safer one, the carbs */
        if (sc != null) {
            h += '<section class="lm-score" data-lm-score><p class="lm-k">' + esc(pt(sc === 'snack' ? 'snackK' : 'score', l)) + '</p>' + A.html(sc, { size: 'm', l }) + '<p class="lm-mean"' + (sc === 'snack' ? '' : ' aria-hidden="true"') + '>' + esc(pt(sc === 'snack' ? 'snackMean' : 'mean', l)) + '</p>';
            if (hasDetail(d)) {
                const fh = flagsHTML(d, l), why = pageWhy(d, l), en = energyText(d, l), fl = fh ? null : foodLines(d, l);
                h += fh;
                if (why) h += '<p class="lm-why">' + esc(why) + '</p>';
                if (en) h += '<p class="lm-why lm-energy">' + esc(en) + '</p>';
                if (fl && fl.reason && d.verdict !== 'JA') h += '<p class="lm-why lm-reason">' + esc(fl.reason) + '</p>';
            } else h += '<p class="lm-why lm-none">' + esc(pt('noNums', l)) + '</p>';
            /* 30 Dec 2026 (inside-film.js): why? four short films of what sugar does in the body; ready made markup from meal-detail.js */
            if (o.inside && !o.public) h += o.inside;
            h += '</section>';
        }
        /* one action row: Recipe (the main one), Save, Share */
        h += '<div class="lm-acts">' +
            '<button type="button" class="lm-act lm-pri" data-lm="recipe">' + ICON.book + '<span>' + esc(pt('recipe', l)) + '</span></button>' +
            (o.public ? '' : '<button type="button" class="lm-act" data-lm="save" aria-pressed="' + !!o.saved + '">' + ICON.mark + '<span>' + esc(pt(o.saved ? 'saved' : 'save', l)) + '</span></button>') +
            (src ? '<button type="button" class="lm-act" data-lm="share" aria-label="' + esc(pt('shareA', l)) + '">' + ICON.share + '<span>' + esc(pt('share', l)) + '</span></button>' : '') + '</div>';
        const nums = numsOf(d, l);
        if (nums.length) h += '<h2 class="lm-h">' + esc(pt('nums', l)) + '</h2><div class="lm-nums" style="--n:' + nums.length + '">' + nums.map(n => '<span class="lm-num lm-num-' + n.k + '"><b>' + esc(n.v) + '</b><small>' + esc(n.u) + '</small></span>').join('') + '</div><p class="lm-note">' + esc(t(d && d.low ? 'lowConf' : 'est', l)) + '</p>';
        if (d && d.items) h += '<h2 class="lm-h">' + esc(pt('plate', l)) + '</h2><ul class="lm-plate">' + d.items.map(x => '<li' + (x.v ? ' class="lm-v-' + x.v.toLowerCase() + '"' : '') + '><i aria-hidden="true"></i><span>' + esc(sayName(x.name, l)) + '</span>' + (x.portion ? '<small>' + esc(sayPortion(x.portion, l)) + '</small>' : '') + '</li>').join('') + '</ul>';
        h += '<h2 class="lm-h" id="lmRecH">' + esc(pt('recipe', l)) + '</h2><section class="lm-rec" data-lm-rec aria-live="polite">' + recipeHTML(null, { l, state: 'idle' }) + '</section>';
        /* one tip: an everyday plate says so; any other plate gets the "eating it anyway" line (the swap is in the score block) */
        const fl = hasDetail(d) ? foodLines(d, l) : null, tip = fl ? (d.verdict === 'JA' ? fl.sub : fl.anyway) : '';
        if (tip) h += '<p class="lm-tip">' + esc(tip) + '</p>';
        h += '</div></div>';
        if (o.public) h += '<div class="lm-cta"><b>' + esc(pt('visitor', l)) + '</b><a class="lm-cta-b" data-lm="get" href="' + esc(o.getUrl || 'https://lowispike.com/') + '">' + esc(pt('getApp', l)) + '</a></div>';
        return h;
    }
    /* under the photo, like the dots under a carousel: "3 / 17" with a step back and forward, only when the page was opened with a list (LowiMeal.open(post, {list})) */
    function navHTML(pos, total, l) {
        pos = Math.round(+pos); total = Math.round(+total); if (!(total > 1) || !(pos >= 1) || pos > total) return '';
        return '<div class="lm-nav" role="group" aria-label="' + esc(pt('count', l, { i: pos, n: total })) + '">' +
            '<button type="button" class="lm-nb lm-prev" data-lm="prev" aria-label="' + esc(pt('prev', l)) + '"' + (pos <= 1 ? ' disabled' : '') + '>' + ICON.back + '</button>' +
            '<b class="lm-count"><span aria-hidden="true">' + pos + ' / ' + total + '</span><i class="lm-sr">' + esc(pt('count', l, { i: pos, n: total })) + '</i></b>' +
            '<button type="button" class="lm-nb lm-next" data-lm="next" aria-label="' + esc(pt('next', l)) + '"' + (pos >= total ? ' disabled' : '') + '>' + ICON.next + '</button></div>';
    }
    function followHTML(on, n, l) {
        return '<button type="button" class="lm-pill lm-follow' + (on ? ' on' : '') + '" data-lm="follow" aria-pressed="' + on + '" aria-label="' + esc(pt(on ? 'followingA' : 'followA', l, { n })) + '">' + (on ? ICON.check : ICON.plus) + '<span>' + esc(pt(on ? 'following' : 'follow', l)) + '</span></button>';
    }
    /* the recipe box. rec: {title, ing:[{n,q}], steps:[], foodsOnly} ; o.state: idle | loading | ready | none | offline | limit | gone | visitor */
    function recipeHTML(rec, o) {
        o = o || {}; const l = lang(o.l), s = o.state || (rec ? 'ready' : 'idle');
        if (s === 'idle' || s === 'loading') return '<div class="lm-skel" role="status"><i></i><i></i><i></i><p>' + esc(pt('writing', l)) + '</p></div>';
        if (s !== 'ready' || !rec || !Array.isArray(rec.ing) || !rec.ing.length) {
            const k = { offline: 'offline', limit: 'limit', gone: 'gone', visitor: 'visitorRec' }[s] || 'notReady';
            return '<div class="lm-recmsg" role="status"><p>' + esc(pt(k, l)) + '</p>' + (k === 'notReady' || k === 'offline' ? '<button type="button" class="lm-quiet" data-lm="retry">' + esc(pt('retry', l)) + '</button>' : '') + '</div>';
        }
        let h = '<div class="lm-rbox"><h3>' + esc(pt('ing', l)) + (rec.foodsOnly ? '' : '<small>' + esc(pt('for2', l)) + '</small>') + '</h3><ul class="lm-ing">' + rec.ing.map(i => '<li><span>' + esc(i.n) + '</span>' + (i.q ? '<b>' + esc(i.q) + '</b>' : '') + '</li>').join('') + '</ul>';
        if (Array.isArray(rec.steps) && rec.steps.length) h += '<h3>' + esc(pt('steps', l)) + '</h3><ol class="lm-steps">' + rec.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>';
        if (!o.public) h += '<button type="button" class="lm-shop' + (o.onList ? ' on' : '') + '" data-lm="shop"' + (o.onList || o.noList ? ' disabled' : '') + '>' + (o.onList ? ICON.check : ICON.cart) + '<span>' + esc(pt(o.onList ? 'onList' : 'shop', l)) + '</span></button>';
        if (o.edit) h += '<button type="button" class="lm-shop lm-redo" data-lm="fixsteps">' + ICON.pen + '<span>' + esc(pt('fixRec', l)) + '</span></button>';
        return h + '</div>' + (rec.own && !o.by ? '' : '<p class="lm-note lm-recnote">' + esc(pt(rec.own ? 'own' : rec.foodsOnly ? 'foodsOnly' : 'recNote', l, { n: str(o.by, 40) })) + '</p>');
    }
    /* the visible tap hint next to a spike label: a small "Details" word + chevron */
    const hintHTML = (l) => '<span class="md-hint" aria-hidden="true">' + esc(t('hint', l)) + '<svg viewBox="0 0 10 16" width="7" height="11"><path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    return { WHITE, KEYS, STR, PAGE, ICON, t, pt, lang, esc, clean, hasDetail, fromLog, whyText, energyText, foodLines, chipHTML, hintHTML, sheetHTML, lvlOf, numsOf, pageHTML, followHTML, recipeHTML, altFor, sayName, flags, flagsHTML, pageWhy, navHTML };
});
