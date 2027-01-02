/* meal-edit.js (2 Jan 2027): edit a meal on one page, before and after it is shared.
   Why: somebody's recipe was written from the photo and one thing in it was wrong (a sauce that is mixed by itself and poured on top, not
   stirred in). They could change foods and grams, never the preparation, and after posting only the name. The owner: "you can still edit it
   afterwards when you tap the picture", "make it easy to find", "simpler and clearer". DECISIONS.md "A meal can be edited, before and after".
   One page, top to bottom: the photo with the name; "What is different?" (say it or type it: the app changes the rest); the ingredients with
   their grams; the preparation step by step; Save. Everything is a plain field, nothing hides behind a swipe.
     LowiMealEdit.open({src, title, foods, rec, loadRec, save, at})  rec/loadRec: the recipe {ing, steps} or a promise of it
       foods: [{name, grams, portion, kcal, ...}] (before sharing, with their numbers) or [{name, portion}] (after sharing, names only)
       save(result) -> promise; result = {title, foods, foodsChanged, titleChanged, rec}; rec is null when the recipe stays as it is
     LowiMealEdit.openPost(post, {loadRec, done})   the own meal that is already shared: saves it for everybody (fix_my_meal, meal_recipe_save)
     LowiMealEdit.saveRecipe(id, lang, rec)         the recipe of a meal that was just shared; tried again later when there is no connection
   No XP is paid or taken for an edit: the photo paid once, when it was shared.
   The first half is pure (tests/meal-edit-20270102.test.cjs). */
(function (root, factory) {
    const C = factory(); if (typeof module === 'object' && module.exports) module.exports = C;
    if (root && root.document) C.start(root);
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const LANGS = ['en', 'de', 'es'], MAXF = 8, MAXS = 10;
    const T = {
        h: ['Edit meal', 'Mahlzeit bearbeiten', 'Editar la comida'],
        back: ['Back', 'Zurück', 'Atrás'],
        what: ['What is different?', 'Was ist anders?', '¿Qué es diferente?'],
        whatS: ['Say it or type it. We change the recipe for you.', 'Sag es oder schreib es. Wir ändern das Rezept für dich.', 'Dilo o escríbelo. Cambiamos la receta por ti.'],
        whatPh: ['e.g. I mix the cocoa with a little water and pour it on top', 'z. B. Ich rühre den Kakao mit etwas Wasser an und gieße ihn obendrauf', 'p. ej. Mezclo el cacao con un poco de agua y lo echo por encima'],
        go: ['Change it', 'Ändern', 'Cambiar'],
        going: ['Changing it…', 'Wird geändert…', 'Cambiando…'],
        went: ['Changed. Have a look, then tap Save.', 'Geändert. Schau es dir an, dann tippe auf Speichern.', 'Cambiado. Míralo y toca Guardar.'],
        name: ['Name', 'Name', 'Nombre'],
        ing: ['Ingredients', 'Zutaten', 'Ingredientes'],
        also: ['Also in the recipe', 'Auch im Rezept', 'También en la receta'],
        food: ['Ingredient {n}', 'Zutat {n}', 'Ingrediente {n}'],
        grams: ['{n}, grams', '{n}, Gramm', '{n}, gramos'],
        amount: ['{n}, how much', '{n}, wie viel', '{n}, cuánto'],
        addF: ['Add an ingredient', 'Zutat dazu', 'Añadir ingrediente'],
        newF: ['What is it?', 'Was ist es?', '¿Qué es?'],
        steps: ['Preparation', 'Zubereitung', 'Preparación'],
        step: ['Step {n}', 'Schritt {n}', 'Paso {n}'],
        stepPh: ['What do you do?', 'Was machst du?', '¿Qué haces?'],
        addS: ['Add a step', 'Schritt dazu', 'Añadir un paso'],
        rm: ['Remove {n}', '{n} entfernen', 'Quitar {n}'],
        writing: ['Loading the steps…', 'Die Schritte werden geladen…', 'Cargando los pasos…'],
        noSteps: ['No steps yet. Write the first one.', 'Noch keine Schritte. Schreib den ersten.', 'Aún no hay pasos. Escribe el primero.'],
        save: ['Save', 'Speichern', 'Guardar'],
        saving: ['Saving…', 'Wird gespeichert…', 'Guardando…'],
        counting: ['Working out the numbers…', 'Die Zahlen werden berechnet…', 'Calculando los números…'],
        same: ['Nothing changed', 'Nichts geändert', 'Sin cambios'],
        all: ['Everybody sees the change.', 'Alle sehen die Änderung.', 'Todos ven el cambio.'],
        fail: ['That did not work. Your changes are still here. Try again.', 'Das hat nicht geklappt. Deine Änderungen sind noch da. Versuch es nochmal.', 'No funcionó. Tus cambios siguen aquí. Inténtalo de nuevo.'],
        half: ['The recipe is saved. The name and the numbers are not. Try again.', 'Das Rezept ist gespeichert. Name und Zahlen noch nicht. Versuch es nochmal.', 'La receta está guardada. El nombre y los números no. Inténtalo de nuevo.'],
        net: ['No connection. Your changes are still here.', 'Keine Verbindung. Deine Änderungen sind noch da.', 'Sin conexión. Tus cambios siguen aquí.'],
        limit: ['That was a lot of changes by voice today. You can still change the fields yourself.', 'Heute waren es viele Änderungen so. In den Feldern kannst du weiter ändern.', 'Hoy fueron muchos cambios así. Aún puedes cambiar los campos.'],
        limitN: ['No new numbers left today. Undo the new ingredients, or save tomorrow.', 'Heute gibt es keine neuen Zahlen mehr. Nimm die neuen Zutaten raus oder speichere morgen.', 'Hoy no quedan números nuevos. Quita los ingredientes nuevos o guarda mañana.'],
        sign: ['Sign in to do that.', 'Melde dich dafür an.', 'Inicia sesión para hacerlo.'],
        drop: ['Throw the changes away?', 'Änderungen verwerfen?', '¿Descartar los cambios?'],
        dropY: ['Throw away', 'Verwerfen', 'Descartar'],
        dropN: ['Keep editing', 'Weiter bearbeiten', 'Seguir editando'],
        saved: ['Saved', 'Gespeichert', 'Guardado']
    };
    const li = l => { const i = LANGS.indexOf(String(l || 'en').slice(0, 2).toLowerCase()); return i < 0 ? 0 : i; };
    const t = (k, l, v) => { let s = (T[k] || [k])[li(l)]; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const key = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const gramsOf = s => { const m = /(\d+(?:[.,]\d+)?)\s*(?:g|gramm?s?|gramos)\b/i.exec(String(s || '')); return m ? Math.round(+m[1].replace(',', '.')) : 0; };

    /* ---------------- the state ---------------- */
    let uid = 0;
    /* a food row keeps the food it came from (src, with its numbers) and what stands in its two fields */
    const row = d => ({ id: ++uid, name: clip(d && d.name, 60), g: Math.round(+(d && d.grams) || 0) || gramsOf(d && d.portion), p: clip(d && d.portion, 40), src: d || null });
    /* one written ingredient and one food are the same thing: the same name, or one word more ("grilled chicken"). A dish of several things
       ("casserole with cheese") is not its cheese: its ingredients stand on their own */
    const JOIN = /\b(with|and|mit|und|con|y|e|auf|on|in)\b/;
    function same(a, b) { a = key(a); b = key(b); if (!a || !b) return false; if (a === b) return true; const [s, l] = a.length < b.length ? [a, b] : [b, a]; return s.length > 2 && !JOIN.test(l) && (' ' + l + ' ').includes(' ' + s + ' ') && l.split(' ').length - s.split(' ').length < 2; }
    function fresh(o) {
        const foods = (o.foods || []).filter(d => d && d.name).slice(0, MAXF).map(row);
        return { title: clip(o.title, 80), title0: clip(o.title, 80), foods, foods0: foods.map(f => f.id + '|' + f.name + '|' + f.g).join('\n'), ing: [], extras: [], steps: [], rec: null, rec0: '', recSt: 'load', say: '', busy: '', msg: '', ok: '', ask: false };
    }
    /* the recipe comes in: an ingredient that is one of the foods is changed there; what has no food of its own (oil, salt, water) is
       listed below the foods. Every food remembers how it stood at that moment (n0, g0) and its line (at). */
    function setRec(s, r, keep) {
        s.ing = (r && Array.isArray(r.ing) ? r.ing : []).map(i => ({ n: clip(i.n, 60), q: clip(i.q, 24) })).filter(i => i.n).slice(0, 14);
        s.steps = (r && Array.isArray(r.steps) ? r.steps : []).map(x => clip(x, 300)).filter(Boolean).slice(0, MAXS).map(x => ({ id: ++uid, t: x }));
        const used = new Set(); for (const f of s.foods) { const o = f.n0 == null || keep; if (o) { f.n0 = clip(f.name, 60); f.g0 = f.g; } f.at = s.ing.findIndex((i, n) => !used.has(n) && key(i.n) === key(f.n0)); if (f.at < 0) f.at = s.ing.findIndex((i, n) => !used.has(n) && same(i.n, f.n0)); if (f.at >= 0) used.add(f.at); }
        s.extras = s.ing.map((i, n) => ({ id: ++uid, n: i.n, q: i.q, at: n })).filter(e => !used.has(e.at));
        s.recSt = s.steps.length ? 'ok' : 'none'; if (!keep) s.rec0 = recKey(s);
    }
    const recKey = s => s.extras.map(e => e.n + '|' + e.q).join('\n') + '\n\n' + s.steps.map(x => clip(x.t, 300)).filter(Boolean).join('\n');
    const foodsKey = s => s.foods.map(f => f.id + '|' + clip(f.name, 60) + '|' + f.g).join('\n');
    const real = s => s.foods.filter(f => clip(f.name, 60));
    const changed = s => ({ title: clip(s.title, 80) !== s.title0 && !!clip(s.title, 80), foods: foodsKey({ foods: real(s) }) !== s.foods0, rec: s.recSt !== 'load' && recKey(s) !== s.rec0 });
    const dirty = s => { const c = changed(s); return c.title || c.foods || c.rec; };
    /* the ingredients of the recipe after the edit, in the recipe's own order: a food that stayed as it was keeps its written line; a changed
       one stands there with its own name and amount; a removed one is gone; new ones come last. A food without a line that nobody touched is
       the dish itself (the written lines say it better). */
    function ingOf(s) {
        const fs = real(s), out = [], put = (f, q) => ({ n: clip(f.name, 60), q: clip(f.g ? f.g + ' g' : q || f.p, 24) }), still = f => f.n0 === clip(f.name, 60) && f.g0 === f.g;
        s.ing.forEach((i, n) => { const f = fs.find(x => x.at === n); if (f) return out.push(still(f) ? i : put(f, i.q)); const e = s.extras.find(x => x.at === n); if (e) out.push({ n: clip(e.n, 60), q: clip(e.q, 24) }); });
        for (const f of fs) if (!(f.at >= 0) && (!s.ing.length || f.n0 == null || f.n0 !== clip(f.name, 60))) out.push(put(f));
        const seen = new Set(); return out.filter(i => { const k = key(i.n) || i.n; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 14);
    }
    const stepsOf = s => s.steps.map(x => clip(x.t, 300)).filter(Boolean).slice(0, MAXS);
    /* the foods with their numbers, as far as this phone knows them: more or less of the same food is worked out in proportion (regram);
       need = true when a new or renamed food has no numbers yet, or the numbers are not on this phone (a meal already shared) */
    function foodsOf(s, regram) {
        let need = false;
        const foods = real(s).map(f => {
            const n = clip(f.name, 60), src = f.src, known = src && src.kcal != null && key(src.name) === key(n);
            if (known && (!f.g || Math.round(+src.grams || 0) === f.g)) return src;
            if (known && +src.grams > 0 && regram) return regram(src, f.g);
            need = true; return { name: n, grams: f.g || 0, portion: f.g ? f.g + ' g' : f.p };
        });
        return { foods, need };
    }
    const recOf = s => { const ing = ingOf(s), steps = stepsOf(s); return ing.length ? { title: clip(s.title, 80) || s.title0, ing, steps, own: true } : null; };
    /* what the AI gave back for "What is different?": foods it did not change keep their row (and so their numbers) */
    function apply(s, j) {
        const got = (j && Array.isArray(j.dishes) ? j.dishes : []).filter(d => d && clip(d.name, 60)).slice(0, MAXF); if (!got.length) return false;
        const old = real(s);
        s.foods = got.map(d => { const k = old.find(f => key(f.name) === key(d.name)); const g = Math.round(+d.grams || 0) || gramsOf(d.portion); if (k && (!g || !k.g || Math.abs(g - k.g) <= Math.max(5, k.g * 0.05))) return k; const r = row(d); if (k) r.id = k.id; return r; });
        const r = j.recipe; if (r && Array.isArray(r.steps) && r.steps.length) setRec(s, { ing: r.ing, steps: r.steps }, true);
        return true;
    }

    /* ---------------- the page ---------------- */
    const SV = (d, w) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
    const IC = { back: SV('<path d="M14.500 5.500L8 12l6.500 6.500"/>', 2.4), x: SV('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', 2.2), plus: SV('<path d="M12 5v14M5 12h14"/>', 2.4), ok: SV('<path d="M5.500 12.500l4.300 4.300L18.500 8"/>', 2.8) };
    const ta = (k, v, o) => '<textarea class="me-in" rows="1" data-me-in="' + k + '"' + (o.i != null ? ' data-id="' + o.i + '"' : '') + ' maxlength="' + o.max + '" autocomplete="off" data-mic="off" enterkeyhint="' + (o.key || 'done') + '" aria-label="' + esc(o.a) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v) + '</textarea>';
    const rm = (k, id, n, l) => '<button type="button" class="me-rm" data-me="' + k + '" data-id="' + id + '" aria-label="' + esc(t('rm', l, { n })) + '">' + IC.x + '</button>';
    /* which one button is next: it glows (next-tap.js). Nothing changed yet: the field on top; something changed: Save. */
    const nextOf = s => (s.busy ? '' : clip(s.say, 20) ? 'say' : dirty(s) ? 'save' : 'what');
    function html(s, o) {
        const l = o.l, nx = nextOf(s), off = s.busy ? ' disabled' : '';
        const foods = s.foods.map((f, i) => '<li>' + ta('food', f.name, { i: f.id, max: 60, a: t('food', l, { n: i + 1 }), ph: t('newF', l) }) +
            '<label class="me-g"><input class="me-in" type="text" inputmode="numeric" maxlength="4" data-me-in="grams" data-id="' + f.id + '" data-mic="off" autocomplete="off" enterkeyhint="done" aria-label="' + esc(t('grams', l, { n: f.name || t('food', l, { n: i + 1 }) })) + '" value="' + (f.g || '') + '"><i aria-hidden="true">g</i></label>' +
            (s.foods.length > 1 ? rm('rmf', f.id, f.name || t('food', l, { n: i + 1 }), l) : '<i class="me-rm0"></i>') + '</li>').join('');
        const extras = s.extras.map(e => '<li>' + '<span class="me-x">' + esc(e.n) + '</span><label class="me-q"><input class="me-in" type="text" maxlength="24" data-me-in="q" data-id="' + e.id + '" data-mic="off" autocomplete="off" enterkeyhint="done" aria-label="' + esc(t('amount', l, { n: e.n })) + '" value="' + esc(e.q) + '"></label>' + rm('rme', e.id, e.n, l) + '</li>').join('');
        const steps = s.recSt === 'load' ? '<p class="me-note" role="status">' + esc(t('writing', l)) + '</p>'
            : (s.steps.length ? '' : '<p class="me-note">' + esc(t('noSteps', l)) + '</p>') + '<ol class="me-steps">' + s.steps.map((x, i) => '<li><b aria-hidden="true">' + (i + 1) + '</b>' + ta('step', x.t, { i: x.id, max: 300, a: t('step', l, { n: i + 1 }), ph: t('stepPh', l), key: 'enter' }) + rm('rms', x.id, t('step', l, { n: i + 1 }), l) + '</li>').join('') + '</ol>' +
            (s.steps.length < MAXS ? '<button type="button" class="me-add" data-me="adds">' + IC.plus + '<span>' + esc(t('addS', l)) + '</span></button>' : '');
        return '<header class="me-top"><button type="button" class="me-back" data-me="back" aria-label="' + esc(t('back', l)) + '">' + IC.back + '</button><h2>' + esc(t('h', l)) + '</h2></header>' +
            '<div class="me-scroll"><div class="me-col bx">' +
            '<div class="me-head bx-t bx-low bx-top">' + (o.src ? '<img alt="" src="' + esc(o.src) + '">' : '') + '<label><small>' + esc(t('name', l)) + '</small>' + ta('title', s.title, { max: 80, a: t('name', l) }) + '</label></div>' +
            '<section class="me-say bx-t bx-high bx-k-teal"><h3>' + esc(t('what', l)) + '</h3><p>' + esc(t('whatS', l)) + '</p>' +
            '<div class="me-sayf"' + (nx === 'what' ? ' data-next="1"' : '') + '><textarea class="me-in" rows="3" data-me-in="say" data-mic maxlength="1000" autocomplete="off" aria-label="' + esc(t('what', l)) + '" placeholder="' + esc(t('whatPh', l)) + '"' + off + '>' + esc(s.say) + '</textarea></div>' +
            '<button type="button" class="me-go" data-me="say"' + (nx === 'say' ? ' data-next="1"' : '') + (s.busy || !clip(s.say, 20) ? ' disabled' : '') + '>' + esc(t(s.busy === 'say' ? 'going' : 'go', l)) + '</button>' +
            (s.ok ? '<p class="me-ok" role="status">' + IC.ok + '<span>' + esc(t(s.ok, l)) + '</span></p>' : '') + '</section>' +
            '<section class="bx-t bx-mid bx-k-green"><h3>' + esc(t('ing', l)) + '</h3><ul class="me-foods">' + foods + '</ul>' + (s.foods.length < MAXF ? '<button type="button" class="me-add" data-me="addf">' + IC.plus + '<span>' + esc(t('addF', l)) + '</span></button>' : '') +
            (extras ? '<h4>' + esc(t('also', l)) + '</h4><ul class="me-foods me-ext">' + extras + '</ul>' : '') + '</section>' +
            '<section class="bx-t bx-mid bx-end bx-k-amber"><h3>' + esc(t('steps', l)) + '</h3>' + steps + '</section></div></div>' +
            '<footer class="me-foot">' + (s.ask ? '<p class="me-msg" role="alert">' + esc(t('drop', l)) + '</p><div class="me-two"><button type="button" class="bx-btn is-ghost" data-me="dropy">' + esc(t('dropY', l)) + '</button><button type="button" class="bx-btn" data-me="dropn">' + esc(t('dropN', l)) + '</button></div>'
                : (s.msg ? '<p class="me-msg" role="alert">' + esc(t(s.msg, l)) + '</p>' : '') + '<button type="button" class="bx-btn" data-me="save"' + (nx === 'save' ? ' data-next="1"' : '') + (s.busy || !dirty(s) ? ' disabled' : '') + '>' + esc(t(s.busy === 'save' ? 'saving' : s.busy === 'count' ? 'counting' : 'save', l)) + '</button>' + (o.all ? '<p class="me-all">' + esc(t('all', l)) + '</p>' : '')) + '</footer>';
    }

    /* ---------------- in the browser ---------------- */
    function start(W) {
        const D = W.document; if (W.LowiMealEdit) return;
        const lang = () => { const l = String(D.documentElement.lang || 'en').slice(0, 2); return LANGS.includes(l) ? l : 'en'; };
        let cur = null;
        const rmo = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
        const ask = async (o, ms) => { const A = W.LowiAsk; if (!A || !A.call) throw new Error('net'); let to = 0; try { return await Promise.race([A.call(o), new Promise((a, no) => { to = setTimeout(() => no(new Error('slow')), ms || 45000); })]); } finally { clearTimeout(to); } };
        const why = (e, d) => { const c = String((e && (e.code || e.message)) || ''); return c === 'limit' ? 'limit' : c === 'sign_in' || c === 'auth' ? 'sign' : W.navigator && W.navigator.onLine === false ? 'net' : d || 'fail'; };
        function z() { let n = 246; D.querySelectorAll('.lm-page,[data-lowi-page],.r2-ov.on:not(.off)').forEach(e => { const v = parseInt(e.style.zIndex || W.getComputedStyle(e).zIndex, 10); if (v >= n && v < 100000) n = v + 1; }); return n; }
        const grow = el => { if (!el || el.tagName !== 'TEXTAREA' || el.rows > 1) return; el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };
        function paint(e, foc) {
            const sc = e.el.querySelector('.me-scroll'), y = sc ? sc.scrollTop : 0, a = D.activeElement, k = !foc && a && e.el.contains(a) && a.dataset && a.dataset.meIn ? '[data-me-in="' + a.dataset.meIn + '"]' + (a.dataset.id ? '[data-id="' + a.dataset.id + '"]' : '') : foc || '';
            e.el.innerHTML = html(e.s, e.o); e.el.querySelectorAll('textarea').forEach(grow);
            const n = e.el.querySelector('.me-scroll'); if (n) n.scrollTop = y;
            if (k) { const f = e.el.querySelector(k); if (f) { try { f.focus({ preventScroll: !foc }); if (foc && f.scrollIntoView) f.scrollIntoView({ block: 'center' }); } catch (x) { } } }
            try { if (W.LowiMic && W.LowiMic.refresh) W.LowiMic.refresh(); } catch (x) { }
        }
        /* while typing nothing is drawn again: only the two buttons and the glow follow */
        function light(e) {
            const s = e.s, nx = nextOf(s), g = e.el.querySelector('[data-me="say"]'), b = e.el.querySelector('[data-me="save"]'), w = e.el.querySelector('.me-sayf'), on = (x, v) => { if (x) { if (v) x.setAttribute('data-next', '1'); else x.removeAttribute('data-next'); } };
            if (g) g.disabled = !!s.busy || !clip(s.say, 20); if (b) b.disabled = !!s.busy || !dirty(s); on(g, nx === 'say'); on(b, nx === 'save'); on(w, nx === 'what');
        }
        function shut(e, stack) {
            if (cur !== e) return; cur = null; if (!stack) { try { W.LowiBackStack.drop('meal-edit'); } catch (x) { } }
            try { if (e.vv) W.visualViewport.removeEventListener('resize', e.vv); } catch (x) { }
            e.el.classList.remove('me-in-v'); e.el.setAttribute('aria-hidden', 'true'); setTimeout(() => e.el.remove(), rmo() ? 20 : 260);
            try { if (e.was && e.was.isConnected) e.was.focus({ preventScroll: true }); } catch (x) { }
        }
        /* Back with changes asks once; while it saves, Back waits */
        function back(e, stack) {
            if (e.s.busy === 'save' || e.s.busy === 'count' || (dirty(e.s) && !e.s.ask)) { if (stack) push(e); if (!e.s.busy) { e.s.ask = true; e.s.msg = ''; paint(e); } return; }
            shut(e, stack);
        }
        function push(e) { try { const S = W.LowiBackStack; if (S && S.push) S.push('meal-edit', () => back(e, true), { label: t('back', e.o.l) }); } catch (x) { } }
        async function say(e) {
            const s = e.s, text = clip(s.say, 1000); if (!text || s.busy) return; s.busy = 'say'; s.msg = s.ok = ''; s.ask = false; paint(e);
            try {
                if (s.recSt === 'load' && e.job) await Promise.race([e.job, new Promise(r => setTimeout(r, 20000))]);
                const j = await ask({ action: 'mealfix', lang: e.o.l, text, dishes: foodsOf(s, e.regram).foods.map(d => ({ name: d.name, portion: d.portion || (d.grams ? Math.round(d.grams) + ' g' : ''), grams: d.grams, kcal: d.kcal, protein: d.protein, carbs: d.carbs, fiber: d.fiber })), recipe: { ing: ingOf(s), steps: stepsOf(s) } });
                if (cur !== e) return; if (!apply(s, j)) throw new Error('fail'); s.say = ''; s.ok = 'went';
            } catch (x) { if (cur !== e) return; s.msg = why(x); }
            s.busy = ''; paint(e); if (s.ok) try { const m = e.el.querySelector('.me-ok'); if (m) m.scrollIntoView({ block: 'nearest' }); } catch (x) { }
        }
        async function save(e) {
            const s = e.s; if (s.busy || !dirty(s)) return; const ch = changed(s); s.msg = s.ok = ''; s.ask = false; let f = foodsOf(s, e.regram);
            try {
                if (ch.foods && f.need) {
                    s.busy = 'count'; paint(e);
                    const j = await ask({ action: 'mealfix', exact: true, lang: e.o.l, text: 'The list above is right as it stands. Only work out its numbers.', dishes: f.foods.map(d => ({ name: d.name, portion: d.portion || '', grams: d.grams || 0 })) });
                    const A = W.LowiFoodAI, got = (j && j.dishes) || []; if (got.length !== f.foods.length) throw new Error('fail');
                    /* the names and grams are the person's; a food whose numbers were known keeps them */
                    const full = got.map((d, i) => (f.foods[i].kcal != null ? f.foods[i] : Object.assign({}, d, { name: f.foods[i].name, grams: f.foods[i].grams || d.grams, portion: f.foods[i].portion || d.portion })));
                    f = { foods: A && A.normalize ? A.normalize({ dishes: full }).dishes : full, need: false };
                    if (f.foods.length !== full.length) throw new Error('fail');
                }
                if (cur !== e) return; s.busy = 'save'; paint(e);
                const r = (ch.foods || ch.rec) && s.recSt !== 'load' ? recOf(s) : null;
                await e.o.save({ title: clip(s.title, 80) || s.title0, foods: f.foods, foodsChanged: ch.foods, titleChanged: ch.title, rec: r });
                s.busy = ''; shut(e); try { if (W.LowiNotice && e.o.all) W.LowiNotice.show(t('saved', e.o.l)); } catch (x) { }
            } catch (x) { if (cur !== e) return; const was = s.busy; s.busy = ''; s.msg = x && x.half ? 'half' : why(x); if (s.msg === 'limit' && was === 'count') s.msg = 'limitN'; paint(e); }
        }
        function open(o) {
            if (cur) shut(cur); o = Object.assign({ l: lang() }, o); const el = D.createElement('div');
            el.className = 'me-page'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', t('h', o.l)], ['data-noi18n', ''], ['data-sfx', 'none'], ['data-lowi-page', 'meal-edit'], ['data-rda', 'skip']]) el.setAttribute(k, v);
            el.style.zIndex = String(z()); const P = W.LowiMealPop, e = cur = { el, o, s: fresh(o), was: D.activeElement, regram: P && P.regram };
            D.body.appendChild(el); push(e);
            if (o.rec) setRec(e.s, o.rec); else if (o.loadRec) e.job = Promise.resolve().then(o.loadRec).catch(() => null).then(r => { if (cur !== e) return; const own = e.s.steps.length; if (!own) setRec(e.s, r && !r.none && !r.gone ? r : null); paint(e); if (o.at === 'steps' && !e.was0) { const h = el.querySelector('.me-col>section:last-child'); if (h) h.scrollIntoView({ block: 'start' }); } }); else setRec(e.s, null);
            if (o.at === 'add') addFood(e); else paint(e, o.at === 'steps' ? '[data-me-in="step"]' : '');
            if (W.visualViewport) { e.vv = () => { el.style.height = Math.round(W.visualViewport.height) + 'px'; }; W.visualViewport.addEventListener('resize', e.vv); }
            requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('me-in-v')));
            el.addEventListener('click', ev => {
                const b = ev.target.closest && ev.target.closest('[data-me]'); if (!b || b.disabled) return; ev.preventDefault(); ev.stopPropagation(); const k = b.dataset.me, id = +b.dataset.id, s = e.s;
                if (k === 'back') return back(e); if (k === 'dropy') { s.ask = true; s.busy = ''; return shut(e); } if (k === 'dropn') { s.ask = false; return paint(e); }
                if (k === 'say') return say(e); if (k === 'save') return save(e); if (s.busy) return; s.ok = s.msg = ''; s.ask = false;
                if (k === 'addf') return addFood(e);
                if (k === 'adds') { const x = { id: ++uid, t: '' }; s.steps.push(x); return paint(e, '[data-me-in="step"][data-id="' + x.id + '"]'); }
                if (k === 'rmf' && s.foods.length > 1) s.foods = s.foods.filter(f => f.id !== id); if (k === 'rme') s.extras = s.extras.filter(f => f.id !== id); if (k === 'rms') s.steps = s.steps.filter(f => f.id !== id);
                paint(e);
            });
            el.addEventListener('input', ev => {
                const i = ev.target, k = i.dataset && i.dataset.meIn, id = +i.dataset.id, s = e.s; if (!k) return; e.was0 = 1; grow(i);
                if (k === 'say') s.say = i.value; if (k === 'title') s.title = i.value;
                if (k === 'food') { const f = s.foods.find(x => x.id === id); if (f) f.name = i.value; } if (k === 'grams') { const f = s.foods.find(x => x.id === id); if (f) f.g = Math.min(3000, Math.round(+i.value.replace(/[^\d.,]/g, '').replace(',', '.')) || 0); }
                if (k === 'q') { const f = s.extras.find(x => x.id === id); if (f) f.q = i.value; } if (k === 'step') { const f = s.steps.find(x => x.id === id); if (f) f.t = i.value; }
                light(e);
            });
            el.addEventListener('focusin', ev => { const i = ev.target; if (i.dataset && i.dataset.meIn === 'grams') try { i.select(); } catch (x) { } });
            /* Enter in a step starts the next one right below it, everywhere else it closes the keyboard (not in the big field) */
            el.addEventListener('keydown', ev => {
                if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return back(e); } const i = ev.target, k = i.dataset && i.dataset.meIn; if (ev.key !== 'Enter' || !k || k === 'say' || ev.isComposing) return; ev.preventDefault();
                if (k !== 'step') return i.blur(); const n = e.s.steps.findIndex(x => x.id === +i.dataset.id); if (n < 0 || e.s.steps.length >= MAXS || e.s.busy) return i.blur();
                const at = i.selectionStart, x = { id: ++uid, t: i.value.slice(at).trim() }; e.s.steps[n].t = i.value.slice(0, at).trim(); e.s.steps.splice(n + 1, 0, x); paint(e, '[data-me-in="step"][data-id="' + x.id + '"]');
            });
            return el;
        }
        function addFood(e) { const f = row({ name: '' }); e.s.foods.push(f); paint(e, '[data-me-in="food"][data-id="' + f.id + '"]'); }

        /* ---- the meal that is already shared ---- */
        const KEY = 'lowi.mealRecipe.v1', wait = () => { try { const o = JSON.parse(W.localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }, keep = o => { try { if (Object.keys(o).length) W.localStorage.setItem(KEY, JSON.stringify(o)); else W.localStorage.removeItem(KEY); } catch (e) { } };
        const client = async () => { const X = W.LOWI_CLOUD_X; if (!X || !X.client) throw new Error('net'); return X.client(); };
        const me = () => { try { return String(W.LOWI_CLOUD_X.state().uid || ''); } catch (e) { return ''; } };
        async function putRecipe(id, l, rec) { const sb = await client(), r = await sb.rpc('meal_recipe_save', { msg_id: String(id), lang: l, recipe: rec }); if (r && r.error) throw r.error; }
        function tell(id, l, rec) { try { if (W.LowiFollow && W.LowiFollow.setRecipe) W.LowiFollow.setRecipe(String(id), l, rec); } catch (e) { } }
        /* right after sharing: kept on the phone until the server has it (the post may still be on its way) */
        async function saveRecipe(id, l, rec) { const u = me(); tell(id, l, rec); const o = wait(); o[id] = { u, l, rec, at: Date.now() }; keep(o); return flush(); }
        let flushing = null;
        function flush() {
            if (flushing) return flushing; const u = me(); if (!u) return Promise.resolve(false);
            return (flushing = (async () => { let all = true; for (const [id, x] of Object.entries(wait())) { if (!x || !x.rec || x.u !== u) continue; let done = Date.now() - x.at > 7 * 864e5; try { await putRecipe(id, x.l, x.rec); done = true; } catch (e) { if (/^22/.test(String(e && e.code))) done = true; } if (done) { const o = wait(); if (o[id] && o[id].at === x.at) { delete o[id]; keep(o); } } else all = false; } return all; })().finally(() => { flushing = null; }));
        }
        const can = p => !!(p && p.mine && p.src && p.id && !/^fy-/.test(String(p.id)) && W.LowiAsk && W.LowiChatFood && (p.local || (p.uid && p.uid === me())));
        function openPost(p, o) {
            o = o || {}; if (!can(p)) return null; const l = lang(), md = p.md && typeof p.md === 'object' ? p.md : null;
            return open({ src: p.src, title: p.title, foods: (md && md.items) || [], loadRec: o.loadRec, at: o.at, all: !p.local, l, save: async r => {
                const F = W.LowiChatFood, K = W.LowiChatCore; let lvl = p.lvl, nm = md ? Object.assign({}, md, { name: r.title }) : null, card = null;
                if (r.foodsChanged) { card = F.card({ isFood: true, dishes: r.foods, title: r.title, note: '', confidence: 'high' }); if (!card) throw new Error('fail'); lvl = card.lvl; nm = F.clean(card, r.title); }
                const meal = r.foodsChanged || r.titleChanged;
                if (p.local) { if (!W.LowiChatPost.change(p.id, { title: r.title, lvl, md: nm, rec: r.rec })) throw new Error('fail'); }
                else {
                    if (r.rec) { await putRecipe(p.id, l, r.rec); tell(p.id, l, r.rec); const w = wait(); if (w[p.id]) { delete w[p.id]; keep(w); } }
                    if (meal) try { const sb = await client(), old = await sb.from('messages').select('body').eq('id', String(p.id)).maybeSingle(); if (old.error) throw old.error; const m0 = old.data && K.meal(String(old.data.body || ''), p.uid), nb = m0 ? K.mealBody(m0.src, r.title, lvl, m0.caption || '') : ''; /* the words on the photo stay (a profile tile does not know them) */ if (!nb) throw new Error('fail'); const a = await sb.rpc('fix_my_meal', { msg_id: String(p.id), new_body: nb, new_meal: nm }); if (a && a.error) throw a.error; try { F.changed(String(p.id), nb, nm, card); } catch (x) { } } catch (x) { throw r.rec ? Object.assign(new Error('fail'), { half: true }) : x; }
                }
                if (meal) { p.title = r.title; p.lvl = lvl; p.md = nm; }
                try { W.dispatchEvent(new CustomEvent('lowi:meal-changed', { detail: { id: String(p.id), title: p.title, lvl: p.lvl, md: p.md, rec: r.rec } })); } catch (x) { }
                if (o.done) o.done(r);
            } });
        }
        W.LowiMealEdit = { open, openPost, can, saveRecipe, flush, close: () => { if (cur) back(cur); }, isOpen: () => !!cur, t };
        const later = () => { try { if (W.localStorage.getItem(KEY)) flush(); } catch (e) { } };
        W.addEventListener('online', later); setTimeout(later, 9000);
    }
    return { T, t, LANGS, fresh, setRec, changed, dirty, ingOf, stepsOf, foodsOf, recOf, apply, same, gramsOf, nextOf, html, start };
});
