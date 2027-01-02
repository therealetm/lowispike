/* follow-meals-core.js, 19 Dec 2026: "copy their plate", the pure rules (no DOM, no network; follow-meals.js draws and talks to the server).
   The owner, 17 Dec 2026: "everyone can follow everyone else's meal prep ... all the user has to do is post the picture of the food
   into the community ... That then gets converted into a recipe ... if you follow someone, you get a notification and see exactly what
   they cooked and what they bought ... you know how people have the best traders, and you can just trade what they're trading. I want
   that for food."
   What is decided here:
   - following is public-content only: a followed person's meals are their Community meal posts (the plate mark, room 'all'), nothing else;
   - the list of people you follow is kept on the phone too (KEY + your account id) so it shows at once and still works while the
     server part is not deployed; what could not be sent yet waits in `pend` and is sent the next time the server answers;
   - a recipe is a title, ingredients with rough amounts and 3 to 6 steps; it never carries nutrition numbers or health words
     (the same filter the server uses), and when no written recipe is to be had, the foods the photo check recognised are the
     ingredient list (no steps are invented);
   - a shared weekly shop is names and rough amounts only.
   Tested in tests/follow-meals-20261219.test.cjs. */
(function (root) {
    'use strict';
    const KEY = 'lowi.follow.v1.';
    const MAX_FOLLOW = 300, MAX_SHOP = 60;
    const LANGS = ['en', 'de', 'es'];
    const T = {
        follow: ['Follow', 'Folgen', 'Seguir'],
        following: ['Following', 'Folge ich', 'Siguiendo'],
        followA: ['Follow the meals of {n}', 'Den Mahlzeiten von {n} folgen', 'Seguir las comidas de {n}'],
        followingA: ['You follow the meals of {n}. Tap to stop', 'Du folgst den Mahlzeiten von {n}. Tippen zum Beenden', 'Sigues las comidas de {n}. Toca para dejar de seguir'],
        openA: ['You follow {n}. Open the meals you follow', 'Du folgst {n}. Mahlzeiten öffnen, denen du folgst', 'Sigues a {n}. Abrir las comidas que sigues'],
        followBig: ['Follow their meals', 'Mahlzeiten folgen', 'Seguir sus comidas'],
        followWhy: ['You see what {n} posts in the Community, with the recipe.', 'Du siehst, was {n} in der Community postet, mit Rezept.', 'Ves lo que {n} publica en la comunidad, con la receta.'],
        followers1: ['1 person follows', '1 Person folgt', '1 persona sigue'],
        followersN: ['{k} people follow', '{k} Personen folgen', '{k} personas siguen'],
        off: ['{n} has turned following off.', '{n} hat das Folgen ausgeschaltet.', '{n} ha desactivado los seguidores.'],
        nowFollow: ['You follow {n}. Their meals are under Feed, Following.', 'Du folgst {n}. Die Mahlzeiten stehen unter Feed, Folge ich.', 'Sigues a {n}. Sus comidas están en Feed, Siguiendo.'],
        unfollowed: ['You no longer follow {n}.', 'Du folgst {n} nicht mehr.', 'Ya no sigues a {n}.'],
        full: ['You follow 300 people. Stop following someone first.', 'Du folgst 300 Personen. Beende zuerst eine.', 'Sigues a 300 personas. Deja de seguir a alguien primero.'],
        signIn: ['Sign in to follow people.', 'Melde dich an, um Leuten zu folgen.', 'Inicia sesión para seguir a personas.'],
        recipe: ['Recipe', 'Rezept', 'Receta'],
        recipeA: ['Recipe for {n}', 'Rezept für {n}', 'Receta de {n}'],
        title: ['Following', 'Folge ich', 'Siguiendo'],
        sub: ['Meals from the people you follow, newest first', 'Mahlzeiten der Leute, denen du folgst, neueste zuerst', 'Comidas de las personas que sigues, las más nuevas primero'],
        people: ['People you follow', 'Leute, denen du folgst', 'Personas que sigues'],
        emptyT: ['You follow no one yet', 'Du folgst noch niemandem', 'Aún no sigues a nadie'],
        empty: ['Tap Follow on a meal in the Chat. That person’s next meals show up here, each with its recipe.', 'Tippe im Chat bei einer Mahlzeit auf Folgen. Die nächsten Mahlzeiten dieser Person stehen dann hier, jede mit Rezept.', 'Toca Seguir en una comida del chat. Las próximas comidas de esa persona aparecen aquí, cada una con su receta.'],
        toChat: ['Go to the Chat', 'Zum Chat', 'Ir al chat'],
        noMeals: ['No meals from them yet. A new one shows up here as soon as they post it.', 'Noch keine Mahlzeiten von ihnen. Eine neue steht hier, sobald sie gepostet ist.', 'Aún no hay comidas suyas. Una nueva aparece aquí en cuanto la publiquen.'],
        loading: ['Loading meals…', 'Mahlzeiten werden geladen…', 'Cargando comidas…'],
        failed: ['The meals did not load.', 'Die Mahlzeiten wurden nicht geladen.', 'Las comidas no se cargaron.'],
        retry: ['Try again', 'Nochmal', 'Reintentar'],
        low: ['Insulin-friendly', 'Insulinfreundlich', 'Apto para la insulina'],
        notLow: ['Not insulin-friendly', 'Nicht insulinfreundlich', 'No apto para la insulina'],
        from: ['From a photo by {n}', 'Aus einem Foto von {n}', 'De una foto de {n}'],
        writing: ['Writing the recipe from the picture…', 'Das Rezept wird aus dem Bild geschrieben…', 'Escribiendo la receta a partir de la foto…'],
        ing: ['Ingredients', 'Zutaten', 'Ingredientes'],
        steps: ['Steps', 'Zubereitung', 'Preparación'],
        rough: ['Written from the picture. Amounts are rough.', 'Aus dem Bild geschrieben. Die Mengen sind ungefähr.', 'Escrita a partir de la foto. Las cantidades son aproximadas.'],
        onlyFoods: ['These are the foods the photo check recognised. Written steps are not available for this meal right now.', 'Das sind die Lebensmittel, die der Foto-Check erkannt hat. Geschriebene Schritte gibt es für diese Mahlzeit gerade nicht.', 'Estos son los alimentos que reconoció la revisión de la foto. Ahora mismo no hay pasos escritos para esta comida.'],
        noRecipe: ['No recipe for this meal right now. Try again later.', 'Für diese Mahlzeit gibt es gerade kein Rezept. Versuch es später nochmal.', 'Ahora mismo no hay receta para esta comida. Inténtalo más tarde.'],
        limit: ['That was a lot of new recipes for today. Recipes already written still open.', 'Das waren viele neue Rezepte für heute. Schon geschriebene Rezepte öffnen sich weiter.', 'Han sido muchas recetas nuevas por hoy. Las ya escritas se siguen abriendo.'],
        gone: ['This meal was deleted.', 'Diese Mahlzeit wurde gelöscht.', 'Esta comida fue eliminada.'],
        toList: ['Put the ingredients on my shopping list', 'Zutaten auf meine Einkaufsliste', 'Poner los ingredientes en mi lista de compras'],
        onList: ['On your shopping list', 'Auf deiner Einkaufsliste', 'En tu lista de compras'],
        save: ['Save to my recipe book', 'In mein Rezeptbuch', 'Guardar en mi recetario'],
        saved: ['In your recipe book', 'In deinem Rezeptbuch', 'En tu recetario'],
        noBook: ['Your recipe book is not available here, so the recipe stays on this card.', 'Dein Rezeptbuch ist hier nicht verfügbar, das Rezept bleibt auf dieser Karte.', 'Tu recetario no está disponible aquí; la receta se queda en esta tarjeta.'],
        noList: ['Your shopping list is not available right now.', 'Deine Einkaufsliste ist gerade nicht verfügbar.', 'Tu lista de compras no está disponible ahora.'],
        bought: ['What they bought', 'Was sie gekauft haben', 'Lo que compraron'],
        shopOf: ['Weekly shop of {n}', 'Wocheneinkauf von {n}', 'Compra semanal de {n}'],
        things1: ['1 thing', '1 Sache', '1 cosa'], thingsN: ['{k} things', '{k} Sachen', '{k} cosas'],
        addAll: ['Add all to my list', 'Alles auf meine Liste', 'Añadir todo a mi lista'],
        shopNote: ['{n} chose to share this with followers.', '{n} teilt das freiwillig mit Followern.', '{n} eligió compartirlo con sus seguidores.'],
        mine: ['Your sharing', 'Was du teilst', 'Lo que compartes'],
        allow: ['People can follow my meals', 'Leute können meinen Mahlzeiten folgen', 'La gente puede seguir mis comidas'],
        allowS: ['Followers only see what you already post in the Community.', 'Follower sehen nur, was du ohnehin in der Community postest.', 'Los seguidores solo ven lo que ya publicas en la comunidad.'],
        allowOffS: ['Off. Nobody follows your meals.', 'Aus. Niemand folgt deinen Mahlzeiten.', 'Desactivado. Nadie sigue tus comidas.'],
        share: ['Share my weekly shopping with followers', 'Meinen Wocheneinkauf mit Followern teilen', 'Compartir mi compra semanal con seguidores'],
        shareS: ['Off. Your shopping stays private.', 'Aus. Dein Einkauf bleibt privat.', 'Desactivado. Tu compra sigue siendo privada.'],
        shareOnS: ['On. Followers see the names of what you bought after your weekly kitchen check. Nothing else.', 'An. Follower sehen die Namen deiner Einkäufe nach deinem wöchentlichen Küchen-Check. Sonst nichts.', 'Activado. Los seguidores ven los nombres de lo que compraste tras tu revisión semanal de cocina. Nada más.'],
        myFollowers0: ['Nobody follows your meals yet.', 'Noch folgt niemand deinen Mahlzeiten.', 'Aún nadie sigue tus comidas.'],
        myFollowers1: ['1 person follows your meals.', '1 Person folgt deinen Mahlzeiten.', '1 persona sigue tus comidas.'],
        myFollowersN: ['{k} people follow your meals.', '{k} Personen folgen deinen Mahlzeiten.', '{k} personas siguen tus comidas.'],
        notSaved: ['Not saved. Check your connection and try again.', 'Nicht gespeichert. Prüf die Verbindung und versuch es nochmal.', 'No guardado. Revisa la conexión y vuelve a intentarlo.'],
        soon: ['Your follows are kept on this phone for now. Notes when they cook and shared shopping come with the next update.', 'Wem du folgst, bleibt vorerst auf diesem Handy. Hinweise, wenn sie kochen, und geteilte Einkäufe kommen mit dem nächsten Update.', 'A quién sigues se guarda por ahora en este teléfono. Los avisos cuando cocinan y las compras compartidas llegan con la próxima actualización.'],
        notifOn: ['You get a note when they post a meal: at most one per person a day, never at night.', 'Du bekommst einen Hinweis, wenn sie eine Mahlzeit posten: höchstens einen pro Person am Tag, nie nachts.', 'Recibes un aviso cuando publican una comida: como mucho uno por persona al día, nunca de noche.'],
        notifOff: ['Want a note when they cook? Turn on notifications in Settings.', 'Hinweis gewünscht, wenn sie kochen? Schalte Benachrichtigungen in den Einstellungen ein.', '¿Quieres un aviso cuando cocinan? Activa las notificaciones en Ajustes.'],
        seeAll: ['Open the meals I follow', 'Mahlzeiten öffnen, denen ich folge', 'Abrir las comidas que sigo'],
        tab: ['Following', 'Folge ich', 'Siguiendo']
    };
    const li = l => { const i = typeof l === 'number' ? l : LANGS.indexOf(String(l || 'en').slice(0, 2)); return i < 0 || i > 2 ? 0 : i; };
    function t(k, l, v) { let s = (T[k] || [k])[li(l)] || (T[k] || [k])[0]; if (v) for (const n in v) s = s.split('{' + n + '}').join(String(v[n])); return s; }
    const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUid = v => typeof v === 'string' && UUID.test(v);

    /* ---------- the people I follow, as kept on the phone ---------- */
    function fresh() { return { v: 1, ids: {}, pend: {} }; }
    function parse(raw) {
        let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
        const s = fresh(); if (!o || typeof o !== 'object') return s;
        for (const id of Object.keys(o.ids && typeof o.ids === 'object' ? o.ids : {}).slice(0, MAX_FOLLOW)) { if (!isUid(id)) continue; const x = o.ids[id] || {}; s.ids[id] = { n: clip(x.n, 40), at: +x.at || 0 }; }
        for (const id of Object.keys(o.pend && typeof o.pend === 'object' ? o.pend : {}).slice(0, MAX_FOLLOW)) { if (isUid(id) && (o.pend[id] === 1 || o.pend[id] === -1)) s.pend[id] = o.pend[id]; }
        return s;
    }
    const isFollowing = (s, id) => !!(s && s.ids && s.ids[id]);
    const count = s => Object.keys((s && s.ids) || {}).length;
    /* follow or stop following. sent: the server took it (true), or it waits in pend (false). me: never yourself.
       -> {ok, why} ; why 'self' | 'bad' | 'full' */
    function set(s, id, name, on, sent, me, now) {
        if (!isUid(id)) return { ok: false, why: 'bad' };
        if (me && id === me) return { ok: false, why: 'self' };
        if (on) {
            if (!s.ids[id] && count(s) >= MAX_FOLLOW) return { ok: false, why: 'full' };
            s.ids[id] = { n: clip(name, 40) || (s.ids[id] && s.ids[id].n) || '', at: (s.ids[id] && s.ids[id].at) || now || Date.now() };
            if (sent) delete s.pend[id]; else if (s.pend[id] === -1) delete s.pend[id]; else s.pend[id] = 1;
        } else {
            delete s.ids[id];
            if (sent) delete s.pend[id]; else if (s.pend[id] === 1) delete s.pend[id]; else s.pend[id] = -1;
        }
        return { ok: true };
    }
    /* the server's list is the truth; what still waits to be sent stays on top of it */
    function merge(s, serverRows) {
        const next = {};
        for (const r of serverRows || []) { const id = r && (r.id || r.followee); if (!isUid(id)) continue; next[id] = { n: clip(r.name, 40) || (s.ids[id] && s.ids[id].n) || '', at: (s.ids[id] && s.ids[id].at) || 0 }; }
        for (const id of Object.keys(s.pend)) { if (s.pend[id] === 1 && s.ids[id]) next[id] = s.ids[id]; else if (s.pend[id] === -1) delete next[id]; }
        s.ids = next; return s;
    }
    /* a server answer that means "this part of the server is not there (yet)" rather than "no" */
    function missing(err, data) {
        if (!err) return data === false || data == null;
        const c = String(err.code || ''), m = String(err.message || '') + ' ' + String(err.details || ''), st = +err.status || 0;
        return c === 'PGRST202' || c === 'PGRST205' || c === '42P01' || c === '42883' || st === 404 || /could not find|does not exist|schema cache|not found/i.test(m);
    }
    const denied = err => !!err && (String(err.code || '') === '42501' || /row-level security|permission denied|not allowed/i.test(String(err.message || '')));

    /* ---------- meals ---------- */
    const levelKey = lvl => (lvl === 'low' ? 'low' : 'notLow');
    /* message rows ({id, user_id, who, body, created_at, meal} or the chat's own {id, uid, by, t, ts, md}) -> the followed people's
       meal cards, newest first. o: {meal: LowiChatCore.meal, following: id => bool, hide: id => bool (blocked, removed, bots), me} */
    function meals(rows, o) {
        o = o || {}; const out = [], seen = new Set();
        for (const r of rows || []) {
            if (!r) continue;
            const id = String(r.id || ''), uid = String(r.user_id || r.uid || ''), body = String(r.body != null ? r.body : r.t || '');
            if (!id || seen.has(id) || !isUid(uid) || (o.me && uid === o.me)) continue;
            if (r.room != null && r.room !== 'all') continue;
            if (r.status || r.local || r.demo || r.bot) continue;
            if (o.following && !o.following(uid)) continue;
            if (o.hide && o.hide(uid)) continue;
            const ml = o.meal ? o.meal(body, uid) : null; if (!ml) continue;
            const md = r.meal && typeof r.meal === 'object' ? r.meal : r.md && typeof r.md === 'object' ? r.md : null;
            seen.add(id);
            out.push({ id, uid, by: clip(r.who != null ? r.who : r.by, 40) || '', ts: r.created_at ? Date.parse(r.created_at) || 0 : +r.ts || 0, src: ml.src, lvl: ml.lvl, name: ml.name, caption: ml.caption || '', items: foods(md), md: o.clean && md ? o.clean(md) : null });   /* md: the whitelisted photo check (20 Dec 2026, for the LOWiSCORE label) */
        }
        return out.sort((a, b) => b.ts - a.ts);
    }
    function foods(md) {
        const it = md && Array.isArray(md.items) ? md.items : [];
        return it.slice(0, 14).map(x => ({ n: clip(x && x.name, 60), q: clip(x && x.portion, 24) })).filter(x => x.n);
    }

    /* ---------- recipes ---------- */
    /* the same filter as the server (supabase/functions/lowi-ai/photorecipe.ts BANNED): no nutrition numbers, no health or medical words */
    const BANNED = /\b(k?cal|kalorien?|calor[ií]as?|kilojoule|kj)\b|\d\s*(g|gramm|grams?|gramos)\s+(of\s+|de\s+)?(carbs?|carbohydrates?|kohlenhydrate|carbohidratos|hidratos|(?:protein|eiwei(ß|ss)|prote[ií]na)(?!s?[\s-]*(?:powder|pulver|en polvo))|sugar|zucker|az[uú]car|fat|fett|grasa|fib(er|re)|ballaststoffe|fibra)|blood sugar|blutzucker|az[uú]car en sangre|gluc(ose|osa)|glukose|insulin|diabet|glyc?[ae]mi|gluc[eé]mi|cholesterin|cholesterol|colesterol|blood pressure|blutdruck|lose weight|weight loss|abnehm|adelgaz|bajar de peso|detox|heals?\b|heilt|cura\b|cures?\b|treats?\b|behandelt|medic|medik|arzt|doctor|m[eé]dico|therap|terap/i;
    /* whatever came back (server or cache) -> {title, ing:[{n,q}], steps:[...]} or null. Lines with banned words are dropped. */
    function recipe(r, fallbackTitle) {
        if (!r || typeof r !== 'object') return null; const own = r.own === true;   /* 2 Jan 2027: the poster's own words (meal-edit.js) stand as they wrote them */
        const ing = (Array.isArray(r.ing) ? r.ing : []).slice(0, 14).map(x => ({ n: clip(x && x.n, 60), q: clip(x && x.q, 24) })).filter(x => x.n && (own || !BANNED.test(x.n))).map(x => (!own && BANNED.test(x.q) ? { n: x.n, q: '' } : x));
        const steps = (Array.isArray(r.steps) ? r.steps : []).map(s => clip(s, own ? 300 : 220)).filter(s => s && (own || !BANNED.test(s))).slice(0, own ? 10 : 6);
        if (!ing.length) return null;
        let title = clip(r.title, 80); if (!title || BANNED.test(title)) title = clip(fallbackTitle, 80);
        return own ? { title, ing, steps, own } : { title, ing, steps };
    }
    /* no written recipe to be had: the foods the photo check recognised are the ingredients; no steps are invented */
    function fromFoods(card) { return card && card.items && card.items.length ? { title: clip(card.name, 80), ing: card.items.map(x => ({ n: x.n, q: x.q })), steps: [], foodsOnly: true } : null; }
    /* the recipe as the recipe book keeps it (recipe-book.js LowiBook.add); the same id as the feed's Save recipe, so it is never twice */
    function bookEntry(card, rec) { return { id: 'post:' + card.id, n: rec.title || card.name, e: '\u{1F37D}\uFE0F', sub: card.by || '', ing: rec.ing.map(i => ({ n: i.n, q: i.q })), steps: rec.steps.slice() }; }
    /* the lines for the shopping list (LOWI_SHELF.addIngredients): names with their rough amount */
    function listItems(list) { const seen = new Set(), out = []; for (const i of list || []) { const n = clip(i && i.n, 60), k = n.toLocaleLowerCase(); if (!n || seen.has(k)) continue; seen.add(k); out.push({ n, q: clip(i && i.q, 24) }); } return out; }

    /* ---------- the shared weekly shop ---------- */
    /* what the kitchen reports as a proven shop (event lowi:kitchen-proof, detail.items: strings or objects with a name and maybe an
       amount) -> names and rough amounts only. Nothing else of an item ever leaves the phone (no price, shop, date, photo). */
    function shopItems(items) {
        const out = [], seen = new Set();
        for (const x of Array.isArray(items) ? items : []) {
            const o = typeof x === 'string' ? { n: x } : x && typeof x === 'object' ? x : null; if (!o) continue;
            const n = clip(o.n != null ? o.n : o.name != null ? o.name : o.t, 60), k = n.toLocaleLowerCase(); if (!n || seen.has(k)) continue;
            let q = o.q != null ? o.q : o.qty != null ? o.qty : o.amount != null ? o.amount : '';
            q = typeof q === 'number' ? (q > 1 && q < 100 ? String(Math.round(q)) : '') : clip(q, 24);
            seen.add(k); out.push({ n, q }); if (out.length >= MAX_SHOP) break;
        }
        return out;
    }
    /* a row of meal_follow_shops() -> what the list shows, or null */
    function shop(row) {
        if (!row || !isUid(String(row.user_id || ''))) return null;
        const items = listItems((Array.isArray(row.items) ? row.items : []).slice(0, MAX_SHOP)); if (!items.length) return null;
        return { uid: String(row.user_id), by: clip(row.name, 40), at: Date.parse(row.shop_at) || 0, items };
    }
    const followersLine = (k, l, mine) => { k = Math.max(0, Math.round(+k || 0)); return mine ? t(k === 0 ? 'myFollowers0' : k === 1 ? 'myFollowers1' : 'myFollowersN', l, { k }) : k === 0 ? '' : t(k === 1 ? 'followers1' : 'followersN', l, { k }); };

    const api = { KEY, MAX_FOLLOW, MAX_SHOP, LANGS, T, t, li, clip, isUid, fresh, parse, isFollowing, count, set, merge, missing, denied, levelKey, meals, foods, BANNED, recipe, fromFoods, bookEntry, listItems, shopItems, shop, followersLine };
    if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiFollowCore = api;
})(typeof window === 'object' ? window : globalThis);
