/* profile-page.js, 20 Dec 2026: a person's page = their own link-in-bio food feed (SPEC r20 section 5; server:
   supabase/tx/public_page_20261220.sql; the visitor page u/index.html; the pretty link 404.html; DECISIONS.md "their own link tree").
   Emmanuel, 20 Dec 2026: "And then when we click on the profile, or we click on the name. This is where you should be designing it way,
   way better. This is what becomes their link tree, their own link tree. And that's supposed to look like basically feed. Their own
   feed, but from the perspective of when someone else views this stuff." ... "The goal is to have food creators want to use our app so
   that they can have their recipes very simply found within our app. The creator can put the link in the description. Make sure also
   the link is our domain link ... When people click on it, they get on the profile where they see the birthday, like all that stuff
   that we already have, and the pictures, which are not just pictures. When you click on it, you get the full detail."

   One page, three views of it:
   - member: someone else, inside the app (their name or face in the chat). Follow (the app's main accent), Message (a note to their
     world, world-notes.js), and a More page with today's person-card actions (Send energy, Letter, Add to my tree, Block person: the
     same buttons and handlers, community-chat.js data-chat=..., life-tree.js and community-remove.js decorate it as before);
   - own (20 Dec 2026, profile-one: one design for everyone): the same page seen as yourself. Edit profile, Share profile and a More
     page (Edit posts, the Public page switch, default OFF, which says exactly what becomes public before it goes on, Privacy & quiet
     hours, About you). In the Community Feed tab it is the page itself (feed(): the head and the Meals grid are drawn here, the tabs
     Meals / Photos / Links / Saved (+ Following, follow-meals.js) switch what is under them; index.html listSheet owns the old grids);
   - visitor: anyone with https://lowispike.com/@handle and no account (u/index.html): Follow in LOWiSPIKE (remembered, done after
     sign-in), Share, a bottom bar "See every recipe, free".
   What is read first: the face and name, then the facts the Community card already showed (sign, birthday as day and month, type,
   level), then the numbers (meals, their LOWiSCORE mix; since 24 Dec 2026 no follower count, and the weight where it may be shown), the buttons, and then their food: a three-column grid, every
   tile the photo (nothing on it) with its LOWiSCORE letter and the dish name under it; a tap opens the meal page (LowiMeal.open, the
   food builder's page; before it ships, today's meal details).
   In the app the page is a LowiR2 page (Back top left, the phone's Back, parking: a meal opened from it comes back to it). Bots and
   blocked people keep today's card (community-chat.js decides that before it calls here).
   While the server part is older the page still works from what the app already reads (profiles, room messages); only the link and
   the Public page switch stay away. No XP is paid here. No health data is read or shown here.
   24 Dec 2026: the person's own additions (bio, social icons, links, codes, Contact, Impressum footer) are drawn from their kit
   (page-kit-core.js; the editor and the Impressum page: page-kit.js).
   API: LowiProfilePage.open(uid, name, {from}) · openHandle(handle, {visitor, root}) · linkOf(uid) -> Promise<url|''> ·
        myLink() -> url|'' (sync, cached) · close(). Pure parts run in node (tests/creator-page-20261220.test.cjs). */
(function (root) {
    'use strict';

    /* ---------------- pure core ---------------- */
    const HANDLE_RE = /^[a-z0-9][a-z0-9._]{2,23}$/;
    /* the same words the server refuses (public_page_20261220.sql page_reserved): every top-level folder of the site and service words */
    const RESERVED = ['u', 'app', 'admin', 'lowispike', 'api', 'help', 'www', 'index', 'support', 'privacy', 'impressum', 'login', 'signup', 'settings',
        'me', 'official', 'team', 'owner', 'root', 'null', 'undefined',
        'affiliates', 'app-voice', 'behealthy', 'camera', 'chat', 'claim', 'companion', 'create', 'dac', 'data', 'docs', 'doors', 'fakeaway', 'fhp',
        'fonts', 'fy-img', 'gap', 'handoff', 'home-stream', 'ios', 'kitchen', 'last-words-voice', 'launch', 'list', 'mail', 'media', 'move',
        'mystore', 'playtest', 'pmos', 'post', 'review-voice', 'santa', 'scripts', 'seller-zone-img', 'share-in', 'sleep', 'startup',
        'steps', 'store', 'stream-ride', 'studio', 'supabase', 'tests', 'tools', 'tutorial-img', 'tutorial-voice', 'vendor', 'voices', 'water'];
    const HOME = 'https://lowispike.com/';
    /* what a person typed (or pasted: "@Lena", "lowispike.com/@lena") -> the handle as stored */
    function norm(h) { return String(h == null ? '' : h).trim().replace(/^(https?:\/\/)?([a-z0-9.-]+\.[a-z]+\/)?(lowispike\/)?(u\/\?)?@?/i, '').toLowerCase(); }
    function why(h) { h = norm(h); if (!HANDLE_RE.test(h)) return 'bad'; if (RESERVED.indexOf(h) >= 0) return 'reserved'; return 'ok'; }
    function link(h) { h = norm(h); return why(h) === 'ok' ? HOME + '@' + h : ''; }
    /* a first handle to offer, from the name ("Léna Müller" -> "lena.muller"), always valid or '' */
    function suggest(name) {
        let s = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss')
            .replace(/[^a-z0-9._ -]+/g, '').trim().replace(/[\s-]+/g, '.').replace(/\.{2,}/g, '.').replace(/^[._]+|[._]+$/g, '').slice(0, 24).replace(/[._]+$/, '');
        if (s.length && s.length < 3) s = (s + 'eats').slice(0, 24);
        if (RESERVED.indexOf(s) >= 0) s = (s + '.eats').slice(0, 24);
        return why(s) === 'ok' ? s : '';
    }
    /* the visitor page's link: u/?lena (u/?lena&as=visitor keeps a signed-in person on the visitor view) */
    function handleOfSearch(q) { const m = /^\??@?([A-Za-z0-9][A-Za-z0-9._]{2,23})(?:[&#]|$)/.exec(String(q || '')); return m ? m[1].toLowerCase() : ''; }

    /* ---- LOWiSCORE: A (very insulin-friendly) .. E (spike likely). The food builder's LowiAmpel is the one rule; this is its
       stand-in (SPEC 2.2, the same table) for as long as lowi-ampel.js is not loaded, so the grid and the mix never differ from it. */
    const STEPS = ['A', 'B', 'C', 'D', 'E'];
    function stepOf(md, lvl, snap) {
        const A = root && root.LowiAmpel;
        if (A && typeof A.step === 'function') { try { const r = A.step(md, lvl); return r && STEPS.indexOf(r.step) >= 0 ? r.step : ''; } catch (e) { } }
        if (lvl !== 'low' && lvl !== 'mid' && lvl !== 'high') return '';
        const m = md && typeof md === 'object' ? md : null, S = snap || (root && root.LowiMealSnap);
        let i;
        if (m && m.total && typeof m.total === 'object' && S && typeof S.bloodSugar === 'function') {
            let sc = null; try { sc = +S.bloodSugar(m.total, m.items || []).score; } catch (e) { sc = null; }
            i = !(sc >= 0) ? null : sc < 8 ? 0 : sc < 20 ? 1 : sc < 30 ? 2 : sc < 40 ? 3 : 4;
            if (i == null) i = lvl === 'low' ? 1 : lvl === 'mid' ? 2 : 4;
            i = lvl === 'low' ? Math.min(i, 1) : lvl === 'mid' ? Math.min(Math.max(i, 2), 3) : 4;
        } else i = lvl === 'low' ? 1 : lvl === 'mid' ? 2 : 4;
        if (m) {
            const v = String(m.verdict || '').toUpperCase();
            if (v === 'SELTEN') i = Math.max(i, 2);
            if (v === 'NEIN') i = Math.max(i, 3);
            if ((v === 'NEIN' && m.rule === 'glucose.high') || m.drink === true) i = 4;
        }
        return STEPS[i];
    }
    /* a person's mix: how many of their meals sit on each step, and the words "Mostly A" (one step >= 60 %) or "Mostly A–B" (the two
       neighbouring steps with the most meals); '' with no meals */
    function mix(steps) {
        const n = [0, 0, 0, 0, 0]; let total = 0;
        for (const s of steps || []) { const i = STEPS.indexOf(s); if (i >= 0) { n[i]++; total++; } }
        if (!total) return { n, total, label: '' };
        let top = 0; for (let i = 1; i < 5; i++) if (n[i] > n[top]) top = i;
        if (n[top] / total >= 0.6) return { n, total, label: STEPS[top] };
        let best = 0; for (let i = 1; i < 4; i++) if (n[i] + n[i + 1] > n[best] + n[best + 1]) best = i;
        return { n, total, label: STEPS[best] + '\u2013' + STEPS[best + 1] };
    }
    /* 20 Dec 2026 (Emmanuel: "let's not rate something red - insulin spike. Only % wise"): a person's number is the average percent
       of their meals (LowiAmpel.pct per meal); null with no meal that has one. Never a letter, never a colour of its own. */
    function avgPct(list) {
        let n = 0, sum = 0;
        for (const v of list || []) { if (v === null || v === undefined || v === '' || typeof v === 'boolean') continue; const x = Number(v); if (Number.isFinite(x) && x >= 0 && x <= 100) { sum += x; n++; } }
        return n ? Math.round(sum / n) : null;
    }
    /* the list the meal page swipes through: every meal of the grid, in grid order, as the posts LowiMeal.open takes */
    function mealPosts(list, by) {
        by = by || {};
        return (list || []).map(m => ({ id: m.id, uid: by.uid || '', by: by.n || '', face: by.face || '', level: by.lv || 1, src: m.src, title: m.title, lvl: m.lvl, md: m.md, ts: m.ts, mine: !!by.mine, source: by.source || 'profile' }));
    }
    /* the dish name in a meal link: n=<url-encoded> (community-chat-core.js dish(): the same cleaning) */
    function dish(v) { let s = ''; try { s = decodeURIComponent(String(v || '')); } catch (e) { s = ''; } return s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
    const SRC_RE = /^https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/[A-Za-z0-9_-]{6,64}\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$/;
    /* one meal for the grid, from a messages row ({id,user_id,who,body,created_at,room,meal}), the chat's own message ({id,uid,by,t,ts,md})
       or a public_page meal ({id,src,lvl,n,md,ts}). meal = LowiChatCore.meal (checks the photo is the poster's own). Never the caption. */
    function mealOf(r, mealFn, uid) {
        if (!r || typeof r !== 'object') return null;
        const id = String(r.id || ''); if (!id) return null;
        if (r.room != null && r.room !== 'all') return null;
        if (r.status || r.local || r.demo) return null;
        let src = '', lvl = '', title = '';
        if (r.src != null && r.n != null) { src = String(r.src); lvl = String(r.lvl || ''); title = dish(r.n); }
        else {
            const u = String(r.user_id || r.uid || ''); if (uid && u && u !== uid) return null;
            const ml = mealFn ? mealFn(String(r.body != null ? r.body : r.t || ''), u) : null; if (!ml) return null;
            src = ml.src; lvl = ml.lvl; title = ml.name;
        }
        if (!SRC_RE.test(src) || !/^(low|mid|high)$/.test(lvl) || !title) return null;
        const md = r.meal && typeof r.meal === 'object' ? r.meal : r.md && typeof r.md === 'object' ? r.md : null;
        const ts = r.created_at ? Date.parse(r.created_at) || 0 : +r.ts || 0;
        return { id, src, lvl, title, md, ts };
    }
    function meals(rows, mealFn, uid) {
        const out = [], seen = new Set();
        for (const r of rows || []) { const m = mealOf(r, mealFn, uid); if (m && !seen.has(m.id)) { seen.add(m.id); out.push(m); } }
        return out.sort((a, b) => b.ts - a.ts);
    }

    /* ---- words (EN / DE / ES) ---- */
    const TX = {
        back: ['Back', 'Zurück', 'Atrás'],
        share: ['Share', 'Teilen', 'Compartir'],
        pageOf: ['{n} on LOWiSPIKE', '{n} auf LOWiSPIKE', '{n} en LOWiSPIKE'],
        /* 24 Dec 2026 (night): on this page they are recipes ("We call it recipe"), the words are page-kit-core.js TX recipes / nRecipes */
        aboutT: ['About {n}', 'Über {n}', 'Sobre {n}'],
        aboutMe: ['About you', 'Über dich', 'Sobre ti'],
        pctLine: ['{x} % LOWiSCORE', '{x} % LOWiSCORE', '{x} % LOWiSCORE'],
        sharePageO: ['Share this page', 'Diese Seite teilen', 'Compartir esta página'],
        mailA: ['Write an e-mail to {n}', 'E-Mail an {n} schreiben', 'Escribir un correo a {n}'],
        wStart: ['Start', 'Start', 'Inicio'],
        wNow: ['Now', 'Jetzt', 'Ahora'],
        wAdd: ['Add your weight', 'Gewicht eintragen', 'Añade tu peso'],
        wAddS: ['Only you see it', 'Nur du siehst es', 'Solo tú lo ves'],
        wA: ['Weight at the start: {a}. Now: {b}.', 'Gewicht am Start: {a}. Jetzt: {b}.', 'Peso al inicio: {a}. Ahora: {b}.'],
        wOpen: ['Open my weight', 'Mein Gewicht öffnen', 'Abrir mi peso'],
        score: ['LOWiSCORE', 'LOWiSCORE', 'LOWiSCORE'],
        pctA: ['LOWiSCORE: {x} % on average', 'LOWiSCORE: im Schnitt {x} %', 'LOWiSCORE: {x} % de media'],
        pctNone: ['No LOWiSCORE yet', 'Noch kein LOWiSCORE', 'Aún sin LOWiSCORE'],
        editProfile: ['Edit profile', 'Profil bearbeiten', 'Editar perfil'],
        shareProfile: ['Share profile', 'Profil teilen', 'Compartir perfil'],
        tabMeals: ['Recipes', 'Rezepte', 'Recetas'],
        tabLinks: ['Links', 'Links', 'Enlaces'],
        tabSaved: ['Saved', 'Gemerkt', 'Guardado'],
        tabsA: ['Your page: what to show', 'Deine Seite: was gezeigt wird', 'Tu página: qué mostrar'],
        follow: ['Follow', 'Folgen', 'Seguir'],
        following: ['Following', 'Folge ich', 'Siguiendo'],
        followA: ['Follow {n}’s recipes', '{n}s Rezepten folgen', 'Seguir las recetas de {n}'],
        followingA: ['You follow {n}’s recipes. Tap to stop', 'Du folgst {n}s Rezepten. Tippen zum Beenden', 'Sigues las recetas de {n}. Toca para dejar de seguir'],
        followOff: ['{n} turned following off', '{n} hat Folgen ausgeschaltet', '{n} desactivó que la sigan'],
        message: ['Message', 'Nachricht', 'Mensaje'],
        messageA: ['Message {n}', 'Nachricht an {n}', 'Mensaje para {n}'],
        more: ['More', 'Mehr', 'Más'],
        moreA: ['More for {n}', 'Mehr für {n}', 'Más para {n}'],
        message: ['Message', 'Nachricht', 'Mensaje'],
        photoA: ['See {n}’s photo', 'Foto von {n} ansehen', 'Ver la foto de {n}'],
        photoT: ['Photo of {n}', 'Foto von {n}', 'Foto de {n}'],
        photoNew: ['New photo', 'Neues Foto', 'Foto nueva'],
        photoAdd: ['Add a photo', 'Foto hinzufügen', 'Añadir foto'],
        photoMore: ['More photos of you', 'Mehr Fotos von dir', 'Más fotos tuyas'],
        photoMoreS: ['So it is really you in your AI videos.', 'Damit in KI-Videos wirklich du zu sehen bist.', 'Para que en tus vídeos con IA salgas tú.'],
        photoOld: ['This photo was saved small back then. Choose it again and it is sharp.', 'Dieses Foto wurde damals klein gespeichert. Wähl es noch mal aus, dann ist es scharf.', 'Esta foto se guardó pequeña en su día. Elígela otra vez y se verá nítida.'],
        energy: ['Send energy', 'Energie senden', 'Enviar energía'],
        energyS: ['A little boost for their companion', 'Ein kleiner Schub für den Begleiter', 'Un impulso para su compañero'],
        letterS: ['Carved into a tree in their world', 'In einen Baum in ihrer Welt geritzt', 'Grabada en un árbol de su mundo'],
        block: ['Block person', 'Person blockieren', 'Bloquear persona'],
        blockNote: ['Hide this person’s messages, replies and mentions for your account on this device.', 'Nachrichten, Antworten und Erwähnungen dieser Person für dein Konto auf diesem Gerät ausblenden.', 'Oculta los mensajes, respuestas y menciones de esta persona para tu cuenta en este dispositivo.'],
        blocked: ['You blocked {n}', 'Du hast {n} blockiert', 'Bloqueaste a {n}'],
        unblock: ['Unblock', 'Entsperren', 'Desbloquear'],
        sharePage: ['Share my page', 'Meine Seite teilen', 'Compartir mi página'],
        shareT: ['Share my page', 'Meine Seite teilen', 'Compartir mi página'],
        lookAt: ['Have a look at {n} on LOWiSPIKE', 'Schau dir {n} auf LOWiSPIKE an', 'Mira a {n} en LOWiSPIKE'],
        getLink: ['Get my link', 'Meinen Link holen', 'Obtener mi enlace'],
        edit: ['Edit', 'Bearbeiten', 'Editar'],
        pub: ['Public page', 'Öffentliche Seite', 'Página pública'],
        pubOff: ['Off · only members see you', 'Aus · nur Mitglieder sehen dich', 'Desactivada · solo los miembros te ven'],
        pubSoon: ['Public pages are coming soon', 'Öffentliche Seiten kommen bald', 'Las páginas públicas llegan pronto'],
        privacy: ['Privacy & quiet hours', 'Privatsphäre & Ruhezeiten', 'Privacidad y horas de silencio'],
        copied: ['Link copied', 'Link kopiert', 'Enlace copiado'],
        copyA: ['Copy my link', 'Meinen Link kopieren', 'Copiar mi enlace'],
        copyO: ['Copy the link to {n}', 'Link zu {n} kopieren', 'Copiar el enlace de {n}'],
        copiedB: ['Copied', 'Kopiert', 'Copiado'],
        /* 30 Dec 2026: my own page, tab Recipes: recipes and photos in one wall */
        editAll: ['Edit posts', 'Beiträge bearbeiten', 'Editar publicaciones'],
        editDone: ['Done', 'Fertig', 'Listo'],
        delA: ['Delete: {n}', 'Löschen: {n}', 'Eliminar: {n}'],
        delQ: ['Delete?', 'Löschen?', '¿Eliminar?'],
        delOk: ['Deleted', 'Gelöscht', 'Eliminado'],
        delNo: ['Not deleted. Check your connection and tap again.', 'Nicht gelöscht. Prüfe deine Verbindung und tippe noch einmal.', 'No se ha eliminado. Comprueba tu conexión y toca otra vez.'],
        photoN: ['Photo', 'Foto', 'Foto'],
        nowOff: ['Your page is private now', 'Deine Seite ist jetzt privat', 'Tu página ahora es privada'],
        nowOn: ['Your page is public: {l}', 'Deine Seite ist öffentlich: {l}', 'Tu página es pública: {l}'],
        notSaved: ['Not saved. Try again in a moment.', 'Nicht gespeichert. Versuch es gleich noch einmal.', 'No se guardó. Inténtalo de nuevo en un momento.'],
        visitorFollow: ['Follow in LOWiSPIKE', 'In LOWiSPIKE folgen', 'Seguir en LOWiSPIKE'],
        getApp: ['Get the app', 'App holen', 'Descargar la app'],
        cta: ['See every recipe, free', 'Alle Rezepte sehen, kostenlos', 'Todas las recetas, gratis'],
        ctaB: ['Get LOWiSPIKE', 'LOWiSPIKE holen', 'Descargar LOWiSPIKE'],
        privT: ['This page is private', 'Diese Seite ist privat', 'Esta página es privada'],
        privS: ['Its owner hasn’t made it public.', 'Die Person hat sie nicht öffentlich gemacht.', 'Su dueño no la ha hecho pública.'],
        missT: ['No one with this link', 'Niemand mit diesem Link', 'Nadie con este enlace'],
        missS: ['Check the spelling, or find people inside LOWiSPIKE.', 'Prüf die Schreibweise oder finde Leute in LOWiSPIKE.', 'Revisa cómo está escrito o busca personas dentro de LOWiSPIKE.'],
        loading: ['Loading…', 'Lädt…', 'Cargando…'],
        level: ['Level', 'Level', 'Nivel'],
        today: ['Today!', 'Heute!', '¡Hoy!'],
        addBday: ['Add my birthday', 'Geburtstag eintragen', 'Añadir mi cumpleaños'],
        addType: ['Add my type', 'Typ eintragen', 'Añadir mi tipo'],
        tileA: ['{d}, LOWiSCORE {s} %. Open the recipe', '{d}, LOWiSCORE {s} %. Rezept öffnen', '{d}, LOWiSCORE {s} %. Abrir la receta'],
        tileA0: ['{d}. Open the recipe', '{d}. Rezept öffnen', '{d}. Abrir la receta'],
        pageA: ['{n}’s page', '{n}s Seite', 'Página de {n}'],
        meA: ['Your page', 'Deine Seite', 'Tu página'],
        /* the Public page sheet (SPEC 5.3 / 8) */
        shT: ['Your public page', 'Deine öffentliche Seite', 'Tu página pública'],
        shLink: ['Your link', 'Dein Link', 'Tu enlace'],
        shHint: ['3 to 24 letters, numbers, . or _', '3 bis 24 Buchstaben, Zahlen, . oder _', 'De 3 a 24 letras, números, . o _'],
        shSees: ['Anyone with the link can see, without an account:', 'Jeder mit dem Link sieht, ohne Konto:', 'Cualquiera con el enlace puede ver, sin cuenta:'],
        shYes: ['your name and profile picture, your companion, your star sign, your birthday (day and month, never the year), your personality type if you set one, your level, and the food photos you posted in the Community chat with their name, LOWiSCORE, numbers and recipe.',
            'deinen Namen und dein Profilbild, deinen Begleiter, dein Sternzeichen, deinen Geburtstag (Tag und Monat, nie das Jahr), deinen Persönlichkeitstyp, falls gesetzt, dein Level und die Essensfotos, die du im Community-Chat geteilt hast, mit Namen, LOWiSCORE, Zahlen und Rezept.',
            'tu nombre y foto de perfil, tu compañero, tu signo, tu cumpleaños (día y mes, nunca el año), tu tipo de personalidad si lo pusiste, tu nivel y las fotos de comida que publicaste en el chat de la Comunidad, con su nombre, LOWiSCORE, números y receta.'],
        shNoT: ['Never public:', 'Nie öffentlich:', 'Nunca público:'],
        shNo: ['your chat messages, captions, voice notes, who you follow, your health, cycle, sleep, weight or anything you logged privately.',
            'deine Chatnachrichten, Bildtexte, Sprachnachrichten, wem du folgst, deine Gesundheit, dein Zyklus, Schlaf, Gewicht oder alles, was du privat eingetragen hast.',
            'tus mensajes, textos de las fotos, notas de voz, a quién sigues, tu salud, ciclo, sueño, peso o lo que registraste en privado.'],
        shOff: ['You can turn it off any time.', 'Du kannst sie jederzeit ausschalten.', 'Puedes desactivarla cuando quieras.'],
        shGo: ['Make it public', 'Öffentlich machen', 'Hacerla pública'],
        shNot: ['Not now', 'Jetzt nicht', 'Ahora no'],
        shOk: ['That link is free', 'Dieser Link ist frei', 'Ese enlace está libre'],
        shMine: ['That’s your link', 'Das ist dein Link', 'Ese es tu enlace'],
        taken: ['That link is taken.', 'Dieser Link ist schon vergeben.', 'Ese enlace ya está ocupado.'],
        bad: ['Only letters, numbers, . and _ please.', 'Bitte nur Buchstaben, Zahlen, . und _.', 'Solo letras, números, . y _.'],
        reserved: ['That word is reserved.', 'Dieses Wort ist reserviert.', 'Esa palabra está reservada.'],
        signIn: ['Sign in to do that', 'Melde dich dafür an', 'Inicia sesión para hacerlo'],
        kcal: ['≈ {k} kcal', '≈ {k} kcal', '≈ {k} kcal'],
        est: ['Estimate from the photo, not a measurement.', 'Schätzung aus dem Foto, keine Messung.', 'Estimación a partir de la foto, no una medición.']
    };
    const LI = { en: 0, de: 1, es: 2 };
    function li(l) { const s = String(l || '').slice(0, 2).toLowerCase(); return LI[s] != null ? s : 'en'; }
    function t(k, l, v) { const r = TX[k]; let s = r ? r[LI[li(l)]] || r[0] : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    /* the facts chips from what the Community card already shows: {sign, md:{m,d}|null, type, lv}; today: a Date */
    function facts(p, l, PS, today) {
        const out = []; p = p || {};
        if (p.sign && PS) { const nm = PS.signName(p.sign, l); if (nm) out.push({ k: 'sign', t: (PS.glyph(p.sign) ? PS.glyph(p.sign) + '\uFE0E ' : '') + nm }); }
        if (p.md && PS) {
            const d = today || new Date(), isToday = d.getMonth() + 1 === p.md.m && d.getDate() === p.md.d;
            out.push({ k: 'bday', t: '\u{1F382} ' + (isToday ? t('today', l) : PS.dayMonth(p.md, l)), today: isToday });
        }
        if (p.type) out.push({ k: 'type', t: String(p.type) });
        out.push({ k: 'lv', t: t('level', l) + ' ' + (Math.max(1, +p.lv || 1)) });
        return out;
    }

    /* a count to show: a whole number >= 0, or null (shown as a dash); never NaN (a count header the server did not send) */
    function whole(v) { if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null; const x = Number(v); return Number.isFinite(x) && x >= 0 ? Math.floor(x) : null; }

    const core = { whole, HANDLE_RE, RESERVED, HOME, STEPS, TX, norm, why, link, suggest, handleOfSearch, stepOf, mix, avgPct, mealPosts, dish, mealOf, meals, facts, t, li, esc };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }

    /* ---------------- the page ---------------- */
    const W = root, D = W.document;
    if (!D || W.LowiProfilePage) return;
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || ''; } catch (e) { } return li(l || D.documentElement.lang || (W.navigator && W.navigator.language) || 'en'); };
    const tr = (k, v) => t(k, lang(), v);
    const reduced = () => { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    const toast = m => { if (W.LowiNotice) W.LowiNotice.show(m); };
    const IC = {
        share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>',
        more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
        world: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="M3.8 10.5c3 1.6 13.4 1.6 16.4 0M12 3.5c-2.4 2.6-2.4 14.4 0 17"/></svg>',
        pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
        copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
        msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z"/></svg>',
        energy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13 3 6 13.5h5L10 21l7-10.5h-5z"/></svg>',
        letter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="6" width="17" height="12.5" rx="2.4"/><path d="M4.5 7.5l7.5 6 7.5-6"/></svg>',
        lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
        meals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6"/></svg>',
        links: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
        saved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 4h10v16l-5-4-5 4z"/></svg>',
        chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>',
        cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
    };
    /* who am I, the cloud */
    const X = () => W.LOWI_CLOUD_X || null;
    const meId = () => { try { const x = X(); return String((x && x.state && x.state().uid) || ''); } catch (e) { return ''; } };
    const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function client() { const x = X(); if (!x || !x.client || !meId()) throw new Error('auth'); return within(x.client(), 8000); }
    async function rpc(name, args) { const sb = await client(); const r = await within(sb.rpc(name, args || {}), 10000); if (r.error) throw r.error; return r.data; }
    const missingFn = e => !!e && (/PGRST202|42883/.test(String(e.code || '')) || /could not find the function|does not exist/i.test(String(e.message || '')));
    /* the visitor page (u/index.html) talks to the server without the app: a plain call with the public key */
    const CFG = () => W.LOWI_CFG || W.LowiPublicCfg || null;
    async function anonRpc(name, args) {
        const c = CFG(); if (!c || !c.url || !c.key) throw new Error('nocfg');
        const r = await within(fetch(c.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }), 12000);
        if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
        return r.json();
    }

    /* ---- what the page knows about a person ---- */
    const PS = () => W.LowiProfileShare || null;
    const H = () => W.LowiCommunityHost || null;
    const Cm = () => W.LowiCommunity || null;
    function personOf(uid, name) {
        const mine = uid === '@me' || (uid && uid === meId()), P = PS();
        if (mine) {
            let me = {}; try { me = (H() && H().identity && H().identity()) || {}; } catch (e) { me = {}; }
            const md = P ? P.monthDay(me.bday) : null;
            let type = ''; try { type = P && P.type ? P.type(me.t) : (me.t || ''); } catch (e) { type = me.t || ''; }
            return { uid, n: String(me.n || name || '').trim() || t('meA', lang()), avatar: me.avatar || '', md, sign: md && P ? P.signOf(md) : (me.s || ''), type, lv: +me.lv || 1, mine: true, bdayMissing: !md, typeMissing: !type };
        }
        let p = null; try { p = ((H() && H().people && H().people()) || []).find(x => x && x.uid === uid) || null; } catch (e) { p = null; }
        p = p || {};
        const pub = P && P.readPublic ? P.readPublic({ bday: p.bday, mbti: p.t }) : { s: '', t: '', md: null };
        return { uid, n: String(name || p.n || '').trim() || 'Member', avatar: p.avatar || '', md: pub.md, sign: pub.s || '', type: pub.t || '', lv: +p.lv || 1, mine: false, w: p.w || '' };   /* w: only there when they switched "Show my weight in Community" on */
    }
    /* bots keep today's bot card (community-chat.js botOf: ids that start with bot:) */
    function bot(uid) { return /^bot:/.test(String(uid || '')); }
    function blocked(uid) { try { return !!(Cm() && Cm().blocked && Cm().blocked(uid)); } catch (e) { return false; } }
    function removed(uid) { try { const A = W.LowiHiddenAccounts; return !!(A && ((A.isRemoved && A.isRemoved(uid)) || (A.isHidden && A.isHidden(uid)))); } catch (e) { return false; } }
    function faceSVG(uid, key) {
        /* their companion: the chat's own picture of them (community-chat.js mate), else the portrait from sign and level */
        try { const C = Cm(); const h = C && C.face ? C.face(uid, key) : ''; if (h) return h; } catch (e) { }
        return '';
    }

    /* ---- one page's state ---- */
    let pages = [];   /* open pages, newest last: {uid, ov, el, st} */
    let feedSt = null;   /* my own page inside the Community Feed tab (feed()) */
    let stN = 0;
    let my = { server: 'unknown', handle: '', on: false, at: 0 };   /* my own page switch (page_me), cached */
    const linkCache = new Map();

    /* ---- drawing ---- */
    /* the score chip is the food builder's (lowi-ampel.js LowiAmpel.html: the percent chip); this page draws no letter and no colour
       of its own (20 Dec 2026). Without lowi-ampel the tile shows the photo and the dish name only. */
    function ampHTML(m, size) {
        const A = W.LowiAmpel; if (!m || !A || typeof A.html !== 'function') return '';
        try { return A.html({ md: m.md, lvl: m.lvl, name: m.title }, { size: size || 'xs', word: false, l: lang() }) || ''; } catch (e) { return ''; }
    }
    function pctOf(m) {
        const A = W.LowiAmpel; if (!m || !A || typeof A.pct !== 'function') return null;
        try { const v = A.pct(m.md, m.lvl, m.title); return v === null || v === undefined || v === '' ? null : (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null); } catch (e) { return null; }
    }
    const hasPct = () => !!(W.LowiAmpel && typeof W.LowiAmpel.pct === 'function');
    /* ---- drawing: the page is ONE bento box (24 Dec 2026, night; DECISIONS.md "the page is one bento box") ----
       Emmanuel: "if someone opens a link tree, everything is in the first page, in the first click ... if I took a screenshot, I
       should be able to see everything." One tray that fills the screen: the header compartment (round photo in the middle, name,
       the page's link, one bio line), the recipes, ONE big link, three medium links, three network tiles, three small links, and a
       quiet footer line. What goes where and how tall each row is comes from page-kit-core.js bento() (pure, tested in node); the
       markup from its bentoHTML(). This file adds the person (my own view, another member, a visitor), the small corner controls,
       the opened box (channels, more links, codes, About) and the See-all window. The old stacked head, the numbers row, the two
       big buttons, the Meals | Links tabs and the symbol row are gone, on every view. */
    const KC = () => W.LowiPageKitCore || null;
    const ownView = st => !!st.p.mine && !st.visitor;
    function avatarHTML(st, id) {
        const p = st.p, comp = st.visitor ? st.comp || '' : faceSVG(p.uid, (id || 'pp') + String(p.uid).replace(/[^a-z0-9]/gi, '').slice(-10));
        if (p.avatar && /^(https:|data:image\/)/.test(p.avatar)) return '<img class="pb-avpic" alt="" src="' + esc(p.avatar) + '">';
        return comp ? '<span class="pb-avc">' + comp + '</span>' : '<b>' + esc(String(p.n || '').charAt(0).toUpperCase()) + '</b>';
    }
    /* the chips of the About box: sign, birthday, type, level; on my own view what is still missing as a button */
    function factsHTML(st) {
        const p = st.p, l = lang();
        const list = facts({ sign: p.sign, md: p.md, type: p.type, lv: p.lv }, l, PS(), new Date());
        let h = list.map(f => '<span class="pb-fact pb-f-' + f.k + (f.today ? ' is-today' : '') + '">' + esc(f.t) + '</span>').join('');
        if (ownView(st)) {
            if (p.bdayMissing) h += '<button type="button" class="pb-fact pb-fadd" data-pp="edit-bday" data-sfx="none">\u{1F382} ' + esc(tr('addBday')) + '</button>';
            if (p.typeMissing && !p.bdayMissing) h += '<button type="button" class="pb-fact pb-fadd" data-pp="edit-type" data-sfx="none">' + esc(tr('addType')) + '</button>';
        }
        return '<div class="pb-facts">' + h + '</div>';
    }
    /* 24 Dec 2026 (Emmanuel: "Let's remove followers because our app is not about followers. We don't want to do that to people.
       Meals and scores, that's nice ... We should also have current weight and starting weight"): no follower number on any page.
       The weight is health data (AGENTS.md: private by default): on MY OWN view the two numbers from my Weight journey, or one
       button in words that opens it. On someone else's page only the weight they chose to show ("Show my weight in Community", the
       number the Community already carries), never on the public visitor page. Two plain numbers: no goal, no BMI, no colour.
       Since the bento box it lives in the About box (a tap on the header), not on the first screen. */
    function myWeights() {
        try {
            const S = W.LowiR2 && W.LowiR2.S && W.LowiR2.S(), J = W.LowiWeightJourney && W.LowiWeightJourney.core; if (!S) return null;
            const fmt = (kg, unit) => { const v = J ? J.show(kg, unit) : Math.round(kg * 10) / 10; if (v == null) return ''; const l = lang(); return (l === 'en' ? String(v) : String(v).replace('.', ',')) + ' ' + unit; };
            if (J) { const x = J.stats(S, {}), unit = x.journey.unit === 'lb' ? 'lb' : 'kg', now = x.latest ? x.latest.kg : null; if (now != null || x.startKg != null) return { start: x.startKg != null ? fmt(x.startKg, unit) : '', now: now != null ? fmt(now, unit) : '' }; }
            const w = parseFloat(String((S.health && S.health.weight) == null ? '' : S.health.weight).replace(',', '.'));
            return Number.isFinite(w) && w > 0 ? { start: '', now: fmt(w, 'kg') } : { start: '', now: '' };
        } catch (e) { return null; }
    }
    function weightHTML(st) {
        if (st.visitor) return '';
        const p = st.p, cell = (v, lab) => '<span class="pb-w"><small>' + esc(lab) + '</small><b>' + esc(v || '\u2013') + '</b></span>';
        if (!p.mine) { const w = parseFloat(String(p.w == null ? '' : p.w).replace(',', '.')); return Number.isFinite(w) && w > 0 ? '<div class="pb-wrow">' + cell((lang() === 'en' ? String(w) : String(w).replace('.', ',')) + ' kg', tr('wNow')) + '</div>' : ''; }
        const m = myWeights(); if (!m) return '';
        if (!m.start && !m.now) return '<button type="button" class="pb-wrow pb-wadd" data-pp="weight"><b>' + esc(tr('wAdd')) + '</b><small>' + esc(tr('wAddS')) + '</small></button>';
        return '<button type="button" class="pb-wrow pb-wpair" data-pp="weight" aria-label="' + esc(tr('wA', { a: m.start || '\u2013', b: m.now || '\u2013' }) + ' ' + tr('wOpen')) + '">' + cell(m.start, tr('wStart')) + cell(m.now, tr('wNow')) + '<i aria-hidden="true">' + IC.chev + '</i></button>';
    }
    /* "8 recipes · 86 % LOWiSCORE": the two numbers that are about the food. Never a follower number. */
    function statsHTML(st) {
        const k = KC(), l = lang(); if (!k || (st.phase === 'loading' && !st.list.length)) return '';
        const c = whole(st.count), n = (c != null ? c : st.list.length) + (st.feed ? (st.photos || []).length : 0), many = c == null && n >= 60 && st.more;   /* 30 Dec 2026: the same number as above the wall */
        const pc = hasPct() ? avgPct(st.list.map(pctOf)) : null;
        return '<p class="pb-stats"><span>' + esc(n === 1 ? k.t('oneRecipe', l) : k.t('nRecipes', l, { n: many ? '60+' : n })) + '</span>' +
            (pc != null ? '<i aria-hidden="true">·</i><span aria-label="' + esc(tr('pctA', { x: pc })) + '">' + esc(tr('pctLine', { x: pc })) + '</span>' : '') + '</p>';
    }
    /* the small controls in the header's corner (rounded squares, never circles; the profile photo is the only circle): only my own
       view has them, Edit and Share, top right. A visitor: nothing (the footer's "Made with LOWiSPIKE" is the way in). */
    function cornersHTML(st) {
        const p = st.p; if (st.visitor || st.gone || st.blocked) return '';
        if (p.mine) return '<span class="pb-cor pb-tr"><button type="button" class="pb-sq" data-pp="edit" aria-label="' + esc(tr('editProfile')) + '">' + IC.pen + '</button>' +
            '<button type="button" class="pb-sq" data-pp="share-me" aria-label="' + esc(tr('shareProfile')) + '">' + IC.share + '</button></span>';
        return '';
    }
    /* 28 Dec 2026 (the owner: "the world button there, so random. Even the follow button is so random"): on another member's page the
       three things you can do stand in ONE row under the name, two of them in words: Follow, Message (their world, world-notes.js),
       and More. Before, Follow hung in one corner, a globe without a word in the other, and three dots under Follow. */
    function actsHTML(st) {
        const p = st.p; if (st.visitor || st.gone || st.blocked || p.mine) return '';
        const F = W.LowiFollow, on = !!(F && F.isFollowing && F.isFollowing(p.uid)), off = st.allowed === false && !on;
        const follow = F && !off ? '<button type="button" class="pb-pill pb-follow' + (on ? ' is-on' : ' pb-pill-on') + '" data-pp="follow" aria-pressed="' + on + '" aria-label="' + esc(tr(on ? 'followingA' : 'followA', { n: p.n })) + '">' + (on ? IC.check : IC.plus) + '<span>' + esc(tr(on ? 'following' : 'follow')) + '</span></button>' : '';
        const msg = W.LowiWorldNotes ? '<button type="button" class="pb-pill" data-chat="world-note" data-sfx="none" data-uid="' + esc(p.uid) + '" data-name="' + esc(p.n) + '" aria-label="' + esc(tr('messageA', { n: p.n })) + '">' + IC.msg + '<span>' + esc(tr('message')) + '</span></button>' : '';
        const more = '<button type="button" class="pb-sq" data-pp="more" aria-label="' + esc(tr('moreA', { n: p.n })) + '">' + IC.more + '</button>';
        return '<div class="pb-do">' + follow + msg + more + '</div>';
    }
    /* the About box (a tap on the header): the whole bio, the chips, the two food numbers, the weight (see weightHTML), the
       contact e-mail when the person shows it, and the page's link to copy or share. Nothing here is on the first screen twice. */
    function aboutHTML(st) {
        const k = KC(), p = st.p, l = lang(), own = ownView(st); if (!k) return '';
        const kit = st.kit ? k.view(st.kit) : {}, c = kit.contact;
        const F = W.LowiFollow, off = !own && !st.visitor && st.allowed === false && !(F && F.isFollowing && F.isFollowing(p.uid));
        /* 30 Dec 2026 (the owner: "we don't have to have it twice"): the link stands under the name, a tap copies it there (page-kit-core.js headHTML) */
        const acts = (!own && st.link ? '<button type="button" class="pb-pill" data-pp="share">' + IC.share + '<span>' + esc(tr('sharePageO')) + '</span></button>' : '') +
            (st.visitor ? '<button type="button" class="pb-pill pb-pill-on" data-pp="v-follow">' + IC.plus + '<span>' + esc(tr('visitorFollow')) + '</span></button>' : '');
        const body = '<div class="pb-ab">' + (kit.bio ? '<p class="pb-abio">' + esc(kit.bio) + '</p>' : '') + factsHTML(st) + statsHTML(st) + weightHTML(st) +
            (c && c.email && c.show ? '<a class="pb-pill pb-mail" href="mailto:' + esc(c.email) + '" aria-label="' + esc(tr('mailA', { n: p.n })) + '">' + k.IC.mail + '<span>' + esc(c.email) + '</span></a>' : '') +
            (off ? '<p class="pb-line">' + esc(tr('followOff', { n: p.n })) + '</p>' : '') + (acts ? '<div class="pb-acts">' + acts + '</div>' : '') + '</div>';
        return k.boxWrap(own ? tr('aboutMe') : tr('aboutT', { n: p.n }), '', body, { l }, ' pb-about');
    }
    /* 29 Dec 2026: "Edited with AI" on the tile of a photo that was (ai-photo-core.js); AI pictures are no meals and never stand here */
    const aiPill = (src, l) => { const A = W.LowiAiPhoto; return A ? A.pill(A.of(src), l, 'lw-aip-s') : ''; };
    const recipeLabel = (m, l) => (pctOf(m) != null ? t('tileA', l, { d: m.title, s: pctOf(m) }) : t('tileA0', l, { d: m.title }));
    const recipeItems = (st, n, chips) => { const l = lang(); return st.list.slice(0, n == null ? st.list.length : n).map(m => ({ src: m.src, title: m.title, a: recipeLabel(m, l) + (aiPill(m.src, l) ? ', ' + W.LowiAiPhoto.word(W.LowiAiPhoto.of(m.src), l) : ''), chip: chips ? ampHTML(m, 'xs') + aiPill(m.src, l) : '' })); };
    /* the screen the page has: its width, the visible height, and what sits above and below the tray (safe areas) */
    function boxOf(st) {
        try {
            const el = st.el, w = el.clientWidth || W.innerWidth || 390, sc = st.visitor ? null : st.scroller;
            if (sc && sc !== D.scrollingElement) {
                const cs = W.getComputedStyle(sc), a = sc.getBoundingClientRect(), b = el.getBoundingClientRect();
                return { w, h: sc.clientHeight, top: Math.max(0, Math.round(b.top - a.top + sc.scrollTop)), bottom: parseFloat(cs.paddingBottom) || 0 };
            }
            const cs = W.getComputedStyle(el), b = el.getBoundingClientRect();
            return { w, h: W.innerHeight, top: Math.max(0, Math.round(b.top + (W.scrollY || 0) + (parseFloat(cs.paddingTop) || 0))), bottom: parseFloat(cs.paddingBottom) || 0 };
        } catch (e) { return { w: 390, h: 0 }; }
    }
    /* the footer line: Impressum · Privacy · Made with LOWiSPIKE (the last one only for a visitor: it opens what "Get started" did) */
    function footHTML(st) { const k = KC(); return k ? k.footHTML(st.kit || null, { l: lang(), made: st.visitor ? appUrl(st.gone ? '' : st.handle) : '' }) : ''; }
    function personHTML(st, o) {
        const p = st.p, lk = st.link ? st.link.replace(/^https:\/\//, '') : '';
        return Object.assign({ name: p.n, link: lk, copy: lk && !st.blocked && !st.gone && p.n ? tr(ownView(st) ? 'copyA' : 'copyO', { n: p.n }) + ': ' + lk : '', avatar: avatarHTML(st), corners: cornersHTML(st), acts: actsHTML(st), about: !st.blocked, photo: st.blocked || st.gone || !p.n ? '' : tr('photoA', { n: p.n }) }, o || {});
    }
    function pageHTML(st) {
        const k = KC(), l = lang(); if (!k || !k.bento) return '';
        const foot = footHTML(st), quiet = (b, s, more) => '<div class="pb pb-natural"><div class="pb-tray">' + (more || '') + '<div class="pb-c pb-quiet pb-last"><b>' + esc(b) + '</b><p>' + esc(s) + '</p>' + '</div></div>' + foot + '</div>';
        if (st.gone) return quiet(tr(st.gone === 'private' ? 'privT' : 'missT'), tr(st.gone === 'private' ? 'privS' : 'missS'));
        if (st.blocked) return '<div class="pb pb-natural"><div class="pb-tray">' + k.headHTML(personHTML(st), '', { l }) + '<div class="pb-c pb-quiet pb-last"><b>' + esc(tr('blocked', { n: st.p.n })) + '</b><p>' + esc(tr('blockNote')) + '</p>' +
            '<button type="button" class="pb-pill" data-chat="unblock" data-sfx="none" data-uid="' + esc(st.p.uid) + '">' + esc(tr('unblock')) + '</button></div></div></div>';
        /* 28 Dec 2026: which of the two pages this is (five pictures and the channels, or every recipe) is only known with the kit;
           until then the pictures' places are drawn, not one page that turns into the other */
        const own = ownView(st), wait = !st.visitor && !own && !st.kitDone, loading = (st.phase === 'loading' && !st.list.length) || (wait && st.list.length > 0), err = st.phase === 'error' && !st.list.length;
        /* quiet: my own empty page says what to add (the two dashed tiles), never "No recipes yet" */
        const o = { l, own, loading, err, quiet: own, wall: !wait && !loading, acts: !!actsHTML(st), link: !!personHTML(st).copy, foot: !!foot, footHTML: foot, corner: st.ov ? 62 : 0, addLinks: own && st.kitServer === 'yes', count: whole(st.count) != null ? Math.max(whole(st.count), st.list.length) : st.list.length };
        const B = st.B = k.bento(st.kit || null, wait ? 0 : st.list.length, boxOf(st), o), full = B.shape === 'wall', pc = full && hasPct() ? avgPct(st.list.map(pctOf)) : null;
        let h = k.bentoHTML(B, personHTML(st, wait ? { recipes: [] } : full ? { all: recipeItems(st, null, true), more: st.more && !st.visitor, plus: whole(st.count) == null && st.list.length >= PAGE && !!st.more, score: pc != null ? tr('pctLine', { x: pc }) : '' } : { recipes: recipeItems(st, 5) }), o);
        if (st.visitor && st.phase === 'loading' && !st.p.n) h = h.replace('class="pb', 'class="pb pb-loading');
        return h;
    }
    /* the profile editor's last step ("This is your page"): my page as people get it, with the kit that is about to be saved.
       No corner controls, nothing to tap (the frame is inert), every row at its ideal height. */
    /* what my own page shows that is not in the kit: the name, the address, the photo and the recipes, as the page draws them.
       25 Dec 2026 ("the editor is the box"): page-guide.js draws my box with these in its edit state. */
    function mineSt() { const mine = pages.find(x => x.p && x.p.mine) || feedSt || { p: personOf(meId() || '@me', ''), list: [], link: myLink() }; return { p: mine.p, list: mine.list || [], link: mine.link || myLink(), visitor: false }; }
    function pageParts() { const st = mineSt(); return { name: st.p.n, link: st.link ? st.link.replace(/^https:\/\//, '') : '', avatar: avatarHTML(st), recipes: recipeItems(st, 5), count: st.list.length }; }
    function previewHTML(kit, w) {
        const k = KC(), l = lang(); if (!k || !k.bento) return '';
        const st = Object.assign(mineSt(), { kit }), foot = k.footHTML(kit, { l });
        const o = { l, natural: true, wall: true, foot: !!foot, footHTML: foot, count: st.list.length };
        const B = k.bento(kit, st.list.length, { w: Math.max(260, +w || 358), side: 0 }, o);
        return k.bentoHTML(B, { name: st.p.n, link: st.link ? st.link.replace(/^https:\/\//, '') : '', avatar: avatarHTML(st), recipes: recipeItems(st, 5), all: recipeItems(st, 12, true) }, o);
    }
    async function loadKit(st) {
        const k = KC(); if (!k || st.visitor) return;
        /* a slow or missing answer never holds the recipes back (pageHTML wait) */
        if (!st.p.mine && !st.kitDone) setTimeout(() => { if (!st.kitDone) { st.kitDone = 1; paint(st); } }, 2500);
        try {
            if (st.p.mine) { if (!meId()) return; const d = await rpc('page_kit_me'); if (!d || typeof d !== 'object') throw new Error('old'); st.kitServer = 'yes'; st.kit = k.clean(d.kit).kit; }
            else { const d = await rpc('page_kit_of', { target: st.p.uid }); st.kit = d && typeof d === 'object' ? k.clean(d).kit : null; }
            st.kitDone = 1;
        } catch (e) { st.kitDone = 1; if (st.p.mine) st.kitServer = missingFn(e) || /old/.test(String(e && e.message)) ? 'no' : (st.kitServer || 'unknown'); }
        try { if (st.p.mine && st.kitServer && W.LowiPageKit && W.LowiPageKit.status) W.LowiPageKit.status(st.kitServer === 'yes' ? 'yes' : st.kitServer === 'no' ? 'no' : ''); } catch (e) { }
        paint(st);
    }
    /* page-kit.js asks: which page is this button on (its kit and name) */
    function kitFor(el) {
        let st = stOf(el); if (!st && feedSt && el && el.closest && el.closest('#fyProf')) st = feedSt;
        return st ? { kit: st.kit || null, name: st.p.n } : null;
    }
    /* the editor saved my kit: every open page of mine shows it at once */
    function kitSaved(kit) { for (const s of pages.concat(feedSt ? [feedSt] : [])) if (s.p && s.p.mine) { s.kit = kit; s.kitServer = 'yes'; paint(s); } feedLinksPaint(); }
    /* my own meal photos, for the editor's "picture of a link" */
    function myMeals() { const s = (feedSt && feedSt.list.length ? feedSt : null) || pages.find(x => x.p && x.p.mine && x.list.length); return s ? s.list.map(m => ({ src: m.src, title: m.title })) : []; }
    /* my Links tab in the Feed (index.html listSheet): my link tiles exactly as people see them (the same rows of the box, without
       the header and the recipes, which the Feed shows itself), then the one row "Edit my links", above the posts that carry a link */
    function feedLinksHTML() {
        const k = KC(), PK = W.LowiPageKit, st = feedSt; if (!k || !k.bento || !PK || !PK.rowHTML || !st || st.kitServer !== 'yes') return '';
        const row = PK.rowHTML(); if (!row) return '';
        const l = lang(), B = st.BL = k.bento(st.kit || null, 0, { w: (st.el && st.el.clientWidth) || W.innerWidth || 390 }, { l, only: 'links' });
        return '<div class="pb-feedlinks" id="pkFeedLinks" data-pp-st="' + st.id + '" data-noi18n data-sfx="none">' + k.bentoHTML(B, {}, { l }) + '<div class="pb-editrow">' + row + '</div></div>';
    }
    function feedLinksPaint() { try { const n = D.getElementById('pkFeedLinks'); if (n) { const h = feedLinksHTML(); if (h) n.outerHTML = h; else n.remove(); } } catch (e) { } }
    function paint(st) {
        const el = st.el; if (!el || !el.isConnected) return;
        /* 25 Dec 2026 ("a preview for podcast and video"): a player the person started is never taken away by a redraw (it
           would stop what they are listening to). The redraw waits until that panel closes (fold / openBox: st.held). */
        if (playing(st)) { st.held = 1; return; }
        const k = KC(), l = lang(), sc = st.scroller, y = sc ? sc.scrollTop : 0, box = alive(st) ? st.box : '', boxIn = box ? st.boxIn : '';
        /* the tile that has the keyboard's focus keeps it over a redraw */
        const af = D.activeElement, fk = af && af.getAttribute && af.getAttribute('data-pb') === 'open' && stOf(af) === st ? [af.getAttribute('data-k'), !!af.closest('.pb-drop')] : null;
        dropBox(st);
        if (st.feed) {
            /* the Feed tab: the header compartment here (Edit and Share in its corner, About on a tap), the Feed's own tabs under it,
               and on its Recipes tab every recipe as the See-all mosaic */
            const B = st.B = k && k.bento ? k.bento(st.kit || null, st.list.length, { w: el.clientWidth || W.innerWidth || 390 }, { l, only: 'head', link: !!personHTML(st).copy }) : null;
            el.innerHTML = B ? k.bentoHTML(B, personHTML(st), { l }) : '';
            if (st.gridEl && st.gridEl.isConnected && k) st.gridEl.innerHTML = (st.phase === 'error' && !st.list.length ? k.recipesHTML({ shape: 'err' }, [], { l, err: true }) : wallHead(st) + k.gridHTML(Object.assign(allModel(st), { recipes: wallItems(st) }), { l, edit: !!st.edit, loading: st.phase === 'loading' && !st.list.length && !(st.photos || []).length })) + footHTML(st);
            el.setAttribute('aria-label', tr('meA'));
        } else {
            el.innerHTML = pageHTML(st);
            el.setAttribute('aria-label', st.p.mine && !st.visitor ? tr('meA') : tr('pageA', { n: st.p.n }));
        }
        if (sc) sc.scrollTop = y;
        if (box) { openBox(st, box, null, 1); if (boxIn && st.boxW) openBox(st, boxIn, null, 2); }
        if (fk) { try { const b = fk[1] ? st.boxW && st.boxW.querySelector('[data-pb="open"][data-k="' + fk[0] + '"]') : tileOf(st, fk[0]); if (b) b.focus({ preventScroll: true }); } catch (e) { } }
        paintAll(st);
        watchMore(st);
    }

    /* ---- the opened box: channels, more links, codes, About ("like opening a bento box") ----
       25 Dec 2026 (Emmanuel: "I don't like how these things open. They should open not on top like a pop-up, but they should
       open below it like a pop-down."): a box is no window over the tray any more. It is a compartment IN the tray: it opens
       directly under the row of the tile that was tapped and the rows below make room. Nothing is dimmed, nothing covers a
       tile, and the page may get longer than the screen (then the document scrolls).
       - One panel is open on a page (st.box, its element st.boxW). A tile INSIDE the open panel that has things of its own
         (a link with things inside, in "More links") opens a second panel under ITS row inside the first (st.boxIn, st.boxInW).
       - The same tile again closes it; another tile closes it and opens the other. Escape, the panel's Close square, the
         round Back and the phone's Back each close ONE level, the inner one first.
       - It is a disclosure, not a dialog: the tile carries aria-expanded and aria-controls, the focus stays on the tile, the
         panel follows the tile's row in the tab order, nothing is trapped. Closing gives the focus back to the tile.
       - It grows downwards from the tile (profile-page.css .pb-drop: the height opens, .28 s) and folds back the same way;
         started again half-way it turns round where it is. Reduce Motion: no growth, a short fade.
       - A panel that would end under the screen: the page scrolls just enough, never past the tile's own top. */
    function dropBox(st) { for (const w of [st.boxInW, st.boxW]) if (w) { try { w.remove(); } catch (e) { } } st.boxW = null; st.boxInW = null; }
    /* a panel that a redraw of its tray took away (my Links tab in the Feed) is not open any more */
    function alive(st) { if (st.boxW && !st.boxW.isConnected) { st.boxW = null; st.boxInW = null; st.box = ''; st.boxIn = ''; } if (st.boxInW && !st.boxInW.isConnected) { st.boxInW = null; st.boxIn = ''; } return !!st.boxW; }
    const depthOf = st => (alive(st) ? (st.boxInW ? 2 : 1) : 0);
    /* 25 Dec 2026 ("a preview for podcast and video"). The preview panel (page-kit-core.js boxHTML 'play:<n>') has a stage
       with the button "Play here". ONLY that tap makes the other company's player: before it there is no frame and no request
       to Spotify or YouTube. The frame's markup and address come from the core (playerHTML: derived from the link, strict
       allow-list). The stage has its size already, so nothing moves. The focus goes to the stage (a named group), NOT into
       the frame: keys pressed inside another company's frame never reach this page, so Escape would stop closing the panel.
       Tab goes on into the player. playing(st): a player is in one of this page's open panels. */
    function playing(st) { try { return !!(alive(st) && ((st.boxW && st.boxW.querySelector('iframe.pb-player')) || (st.boxInW && st.boxInW.querySelector('iframe.pb-player')))); } catch (e) { return false; } }
    function playHere(st, b) {
        const k = KC(), w = b.closest('.pb-drop'), stage = b.closest('.pb-stage'), key = w && w.getAttribute('data-k') || '';
        if (!k || !k.playerHTML || !w || !stage || !st.B || stage.querySelector('iframe')) return false;
        const pl = k.playerHTML(st.B, key, { l: lang() }); if (!pl) return false;
        stage.innerHTML = pl.html; stage.classList.remove('has-pic'); stage.classList.add('is-on');
        /* the line under the stage now says whose player this is; it keeps the height it had (two lines on a narrow phone), so nothing moves */
        try { const n = w.querySelector('.pb-mnote'); if (n) { const h = n.getBoundingClientRect().height; if (h) n.style.minHeight = h + 'px'; n.textContent = pl.note; } } catch (e) { }
        try { stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', pl.title); stage.setAttribute('tabindex', '-1'); stage.focus({ preventScroll: true }); } catch (e) { }
        return true;
    }
    /* the player's panel is gone: what a redraw wanted meanwhile happens now */
    function unheld(st) { if (st.held && !playing(st)) { st.held = 0; setTimeout(() => { if (!playing(st)) paint(st); }, reduced() ? 200 : 400); } }
    function boxMarkup(st, key) { const k = KC(); if (!k || !st.B && key !== 'about') return ''; return key === 'about' ? aboutHTML(st) : k.boxHTML(key === 'more' && st.BL && !st.B.slots.more.length ? st.BL : st.B, key, { l: lang() }); }
    /* the tile on the page that opens `key` (not one inside a panel) */
    function tileOf(st, key) {
        const roots = [st.el].concat(st.feed ? [D.getElementById('pkFeedLinks')] : []);
        for (const r of roots) { if (!r) continue; for (const b of r.querySelectorAll('[data-pb="open"][data-k="' + key + '"]')) if (!b.closest('.pb-drop')) return b; }
        return null;
    }
    /* A tray (or one pane of it) has ONE fixed track per row (page-kit-core.js bento). A panel gets a track of its own, and
       the row above it gives up its gap to the panel (the row keeps its height by .pb-openrow's negative margin; the panel
       carries the gap inside the height that opens). So a folded panel takes exactly no room: nothing moves when it enters
       or leaves the grid. */
    function retrack(g) {
        try {
            if (!g || !g.style || !g.isConnected) return;
            if (g.__pbT == null) g.__pbT = String(g.style.gridTemplateRows || '').match(/[^\s(]+(?:\([^)]*\))?/g) || [];
            const T = g.__pbT; if (!T.length) return;
            const gap = parseFloat(W.getComputedStyle(g).rowGap) || 0, out = []; let i = 0;
            for (const c of g.children) {
                if (c.classList.contains('pb-drop')) { out.push('auto'); continue; }
                const tk = T[i++] || 'auto', nx = c.nextElementSibling;
                out.push(nx && nx.classList.contains('pb-drop') ? tk.replace(/([\d.]+)px/, (m, n) => Math.max(0, n - gap) + 'px') : tk);
            }
            g.style.gridTemplateRows = out.join(' ');
        } catch (e) { }
    }
    /* the row a tile stands in: on the tray the compartment that is the grid's own child; inside a panel the tiles beside it */
    function rowOf(trig, level) {
        if (level === 2) { const top = trig.offsetTop, all = Array.prototype.filter.call(trig.parentNode.children, x => !x.classList.contains('pb-drop') && Math.abs(x.offsetTop - top) < 2); return all.length ? all : [trig]; }
        let r = trig; while (r.parentNode && r.parentNode.classList && !r.parentNode.classList.contains('pb-tray') && !r.parentNode.classList.contains('pb-pane')) r = r.parentNode;
        return [r];
    }
    const markOpen = (trig, on, id) => { try { trig.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) trig.setAttribute('aria-controls', id); else trig.removeAttribute('aria-controls'); (trig.closest('.pb-head') || trig).classList.toggle('pb-open', !!on); } catch (e) { } };
    /* what a page's panel may not go under: in the app the band with the round Back */
    function viewOf(st) {
        const sc = st.visitor ? null : st.scroller;
        if (sc && sc !== D.scrollingElement && sc.getBoundingClientRect) { const r = sc.getBoundingClientRect(), cs = W.getComputedStyle(sc); return { sc, top: r.top + (st.ov ? 72 : 8), bottom: r.bottom - (parseFloat(cs.paddingBottom) || 0) }; }
        return { sc: null, top: 8, bottom: W.innerHeight };
    }
    /* after opening: the panel's end comes into view, the tile stays in view. `less`: what a panel folding away above takes with it */
    function reveal(st, w, rows, less) {
        try {
            const v = viewOf(st), H = w.firstElementChild.scrollHeight, r = w.getBoundingClientRect();
            /* on a wide screen the person pane stays in view while the page scrolls; with a panel open under the header it is the
               longest thing in the box and lies where the box lies: that is the place to measure from */
            const pane = rows[0].closest('.pb-two .pb-pl'), tray = pane && pane.parentNode;
            const lie = tray ? tray.getBoundingClientRect().top + tray.clientTop + (parseFloat(W.getComputedStyle(tray).paddingTop) || 0) - pane.getBoundingClientRect().top : 0;
            const top = rows[0].getBoundingClientRect().top + lie - less, end = r.top + lie + H - less + 12;
            const dy = top < v.top ? top - v.top : end > v.bottom ? Math.min(end - v.bottom, top - v.top) : 0;
            if (Math.abs(dy) < 2) return 0;
            /* the page is about to get longer: it gets the room now, so the scroll runs together with the growth */
            const el = st.el; el.style.minHeight = (el.offsetHeight + H) + 'px'; clearTimeout(el.__pbH); el.__pbH = setTimeout(() => { el.style.minHeight = ''; }, 700);
            (v.sc || W).scrollBy({ top: dy, behavior: reduced() ? 'auto' : 'smooth' });
            return dy;
        } catch (e) { return 0; }
    }
    /* fold one panel away: along the way it came, or at once (o.now) */
    function unplace(w, o) {
        const trig = w.__trig, g = w.parentNode, n = w.__n = (w.__n || 0) + 1;
        if (trig) markOpen(trig, false);
        /* a player stops at once when its panel closes (the stage keeps its size, so the fold looks the same) */
        try { for (const f of w.querySelectorAll('iframe.pb-player')) f.remove(); } catch (e) { }
        try { const box = w.querySelector('.pb-box'); box.removeAttribute('data-back-layer'); box.removeAttribute('id'); w.inert = true; } catch (e) { }
        const done = () => { if (w.__n !== n || !w.parentNode) return; for (const r of w.__rows || []) r.classList.remove('pb-openrow'); w.remove(); retrack(g); };
        if (o && o.now) done();
        else { w.classList.remove('is-open'); w.addEventListener('transitionend', e => { if (e.target === w && e.propertyName !== 'opacity') done(); }); setTimeout(done, reduced() ? 160 : 340); }
        return trig;
    }
    /* close down to `to` open levels (0 = none). The focus goes back to the tile of the outermost panel that closed. */
    function fold(st, to, o) {
        o = o || {}; let trig = null;
        if (to < 2 && st.boxInW) { trig = unplace(st.boxInW, o); st.boxInW = null; st.boxIn = ''; }
        if (to < 1 && st.boxW) { trig = unplace(st.boxW, o); st.boxW = null; st.box = ''; }
        if (trig && o.focus !== false && trig.isConnected) { try { trig.focus({ preventScroll: true }); } catch (e) { } }
        /* a turned or resized screen while a panel was open: the page is laid out again once everything is closed */
        if (!st.box && st.late && o.focus !== false) { st.late = 0; setTimeout(() => { if (!st.box) paint(st); }, reduced() ? 180 : 360); }
        unheld(st);
    }
    /* open `key`. from: the tile that was tapped. quiet (1 or 2 = the level): a redraw puts an open panel back, without motion. */
    function openBox(st, key, from, quiet) {
        const depth = depthOf(st), level = quiet ? quiet : from && st.boxW && st.boxW.contains(from) ? 2 : 1;
        /* the same tile again closes its panel */
        if (!quiet && (level === 2 ? st.boxIn : st.box) === key) return closeBox(st, { to: level - 1 });
        const trig = quiet ? (level === 2 ? st.boxW && st.boxW.querySelector('[data-pb="open"][data-k="' + key + '"]') : tileOf(st, key)) : from, html = trig && trig.isConnected ? boxMarkup(st, key) : '';
        if (!html) { if (level === 1) { st.box = ''; st.boxIn = ''; } else st.boxIn = ''; return false; }
        const rows = rowOf(trig, level), row = rows[rows.length - 1], g = row.parentNode, old = level === 2 ? st.boxInW : st.boxW;
        /* another panel under the same row changes in place; one under another row folds while this one grows */
        const nx = row.nextElementSibling, here = nx && nx.classList.contains('pb-drop') ? nx : null;
        let less = 0;
        if (!quiet && old && old !== here) { try { if (old.compareDocumentPosition(row) & 4) less = old.offsetHeight; } catch (e) { } }
        if (!quiet) fold(st, level - 1, { focus: false, now: false });
        if (here) { here.__n = (here.__n || 0) + 1; for (const r of here.__rows || []) r.classList.remove('pb-openrow'); here.remove(); unheld(st); }
        const w = D.createElement('div'); w.className = 'pb-drop' + (level === 2 ? ' pb-drop2' : ''); w.setAttribute('data-k', key); w.innerHTML = '<div class="pb-dropin">' + html + '</div>';
        const box = w.querySelector('.pb-box'), id = 'pbd-' + (st.id || 'v') + '-' + key.replace(/[^a-z0-9]+/gi, '-');
        box.id = id; w.__trig = trig; w.__rows = rows;
        for (const r of rows) r.classList.add('pb-openrow');
        row.after(w); retrack(g); markOpen(trig, true, id);
        if (level === 2) { st.boxInW = w; st.boxIn = key; } else { st.boxW = w; st.box = key; }
        /* the small notch on the panel's top edge points at the tile */
        try { const a = trig.getBoundingClientRect(), b = w.getBoundingClientRect(); w.style.setProperty('--pb-tie', Math.round(Math.max(26, Math.min(b.width - 26, a.left + a.width / 2 - b.left))) + 'px'); } catch (e) { }
        if (quiet || here) { w.classList.add('pb-now', 'is-open'); void w.offsetHeight; w.classList.remove('pb-now'); if (here && !quiet) w.classList.add('pb-swap'); }
        else { void w.offsetHeight; w.classList.add('is-open'); }
        if (quiet) return true;
        try { trig.focus({ preventScroll: true }); } catch (e) { }
        const sc = viewOf(st).sc || D.scrollingElement, y0 = sc ? sc.scrollTop : 0, dy = reveal(st, w, rows, less);
        /* once more when everything has settled (another panel folded meanwhile, the page got shorter): only if the tile or the
           panel's end is still out of view, and never when the person has scrolled the page since (it is where they put it) */
        if ((old && old !== here) || (st.B && st.B.mode === 'two')) setTimeout(() => {
            if (!sc || !w.isConnected || !w.classList.contains('is-open') || (st.boxW !== w && st.boxInW !== w)) return;
            const y = sc.scrollTop, end = sc.scrollHeight - sc.clientHeight;
            if (Math.abs(y - (y0 + dy)) > 4 && y < end - 1) return;
            reveal(st, w, rows, 0);
        }, reduced() ? 200 : 400);
        /* the visitor page: the phone's Back closes one level, so each level is one history entry (1 = a panel, 2 = one inside it) */
        if (st.visitor) { try { if (level > depth) W.history.pushState({ pbBox: level }, ''); else if (level < depth && W.history.state && W.history.state.pbBox > level) W.history.back(); } catch (e) { } }
        return true;
    }
    /* close ONE level (o.to: down to that many; o.all: everything). On the visitor page the history goes back with it. */
    function closeBox(st, o) {
        o = o || {}; const depth = depthOf(st); if (!depth) return false;
        const to = o.all ? 0 : o.to != null ? Math.max(0, Math.min(depth, o.to)) : depth - 1;
        fold(st, to, o);
        if (st.visitor && !o.popped) { try { const h = W.history.state && +W.history.state.pbBox || 0; if (h > to) W.history.go(to - h); } catch (e) { } }
        return true;
    }
    /* is this page what the person is looking at (nothing lies over it: a recipe, the See-all window, a sheet)? */
    function onTop(st) {
        try {
            const el = st.boxW, r = el.getBoundingClientRect(), vw = W.innerWidth, vh = W.innerHeight;
            if (r.bottom <= 0 || r.top >= vh) { const q = st.el.getBoundingClientRect(), x = Math.min(vw - 1, Math.max(0, q.left + q.width / 2)), y = Math.min(vh - 1, Math.max(0, (Math.max(0, q.top) + Math.min(vh, q.bottom)) / 2)), hit = D.elementFromPoint(x, y); return !!hit && (st.el.contains(hit) || hit.contains(st.el)); }
            const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = (Math.max(0, r.top) + Math.min(vh, r.bottom)) / 2, hit = D.elementFromPoint(x, y);
            return !!hit && (el.contains(hit) || st.el.contains(hit) || !!(hit.closest && hit.closest('#pkFeedLinks')));
        } catch (e) { return true; }
    }
    const boxed = () => { const all = pages.concat(feedSt ? [feedSt] : [], visitorSt ? [visitorSt] : []); for (let i = all.length - 1; i >= 0; i--) if (alive(all[i]) && onTop(all[i])) return all[i]; return null; };
    const mealUp = () => !!D.querySelector('.lm-page:not(.lm-out), .pp-meal');
    /* 2 Jan 2027: an own meal was edited (meal-edit.js): its tile says the new name and percent */
    W.addEventListener('lowi:meal-changed', e => { const d = e.detail || {}; for (const s of new Set(pages.concat(feedSt ? [feedSt] : []))) { const m = (s.list || []).find(x => String(x.id) === String(d.id)); if (!m) continue; m.title = d.title || m.title; m.lvl = d.lvl || m.lvl; m.md = d.md || m.md; try { paint(s); } catch (x) { } } });
    W.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const st = boxed();
        if (st) { e.preventDefault(); e.stopImmediatePropagation(); closeBox(st); return; }
        if (visitorSt && visitorSt.allEl && !mealUp()) { e.preventDefault(); e.stopImmediatePropagation(); closeAll(visitorSt); }
    }, true);
    /* the round Back (bottom-close.js) while a panel is open: it closes the panel, one step, and the page stays */
    W.addEventListener('click', e => { if (!(e.target && e.target.closest && e.target.closest('#lwBX'))) return; const st = boxed(); if (st) { e.preventDefault(); e.stopImmediatePropagation(); closeBox(st); } }, true);
    /* the visitor page: the phone's Back closes one level of panels, or the See-all window (each opened with one history entry).
       The page follows the level the history says (0, 1 or 2), so Back and the page can never disagree. */
    W.addEventListener('popstate', () => {
        const st = visitorSt; if (!st) return; const s = W.history.state || {}, d = Math.min(2, +s.pbBox || 0);
        if (st.allEl && !s.pbAll) { closeAll(st, { popped: true }); return; }
        if (!s.pbAll && depthOf(st) > d) closeBox(st, { popped: true, to: d });
    });
    /* a turned phone, a resized window: the page is laid out again. While a panel is open only when the width changed (a
       phone's address bar comes and goes while the longer page scrolls); the rest waits until the panel is closed. */
    let rsT = 0, rsW = W.innerWidth;
    W.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { const turned = W.innerWidth !== rsW; rsW = W.innerWidth; for (const s of pages.concat(visitorSt ? [visitorSt] : [])) { if (!alive(s) || turned) { s.late = 0; paint(s); } else s.late = 1; } }, 120); });

    /* ---- "See all": every recipe of the person as a mosaic (Emmanuel: "the see all window needs to look extremely good") ----
       In the app a page of its own (LowiR2: the round Back, one step); on the visitor page a full layer with its own Back and one
       history entry. A bar that stays (small round photo, "Lena's recipes", the count), then the mosaic (page-kit-core.js mosaic():
       big left + two, three, two + big right, three). A tap opens the recipe exactly as on the page. It grows from the tile. */
    /* 30 Dec 2026 (the owner: "we don't need photos, that's extra ... every photo should be in the recipe"): on my own page the Recipes tab is
       one wall: the meals from the chat and the photos and videos I posted (index.html hands them in as st.photos: { id, i, ts, html,
       title, tag, armed }), newest first. While older recipes are still to load, a photo older than the last one waits for them. With st.edit every
       tile has a minus: the first tap asks, the second deletes. A photo's taps stay index.html's (data-tr), a recipe's are here (del-meal). */
    function wallItems(st) {
        const l = lang(), ed = !!st.edit, over = on => (ed ? '<span class="pb-min" aria-hidden="true">−</span>' + (on ? '<span class="pb-delq">' + esc(tr('delQ')) + '</span>' : '') : '');
        const rec = recipeItems(st, null, true).map((r, i) => Object.assign(r, { i, ts: +st.list[i].ts || 0 }, ed ? { act: 'data-pp="del-meal" data-id="' + esc(st.list[i].id) + '"', a: tr('delA', { n: r.title }), over: over(st.armed === String(st.list[i].id)) } : {}));
        const last = st.more && rec.length ? rec[rec.length - 1].ts : 0;
        const own = (st.photos || []).filter(p => !last || p.ts >= last).map(p => ({ ts: p.ts, title: p.title || '', a: ed ? tr('delA', { n: p.title || tr('photoN') }) : (p.title || tr('photoN')) + (p.tag ? ' · ' + p.tag : ''), html: p.html, over: over(p.armed),
            act: ed ? 'data-tr="prof-x" data-k="mine" data-id="' + esc(p.id) + '"' : 'data-tr="pv-open" data-k="mine" data-i="' + p.i + '" data-id="' + esc(p.id) + '"' }));
        return own.length ? rec.concat(own).sort((a, b) => b.ts - a.ts) : rec;
    }
    function wallHead(st) {
        const n = st.list.length + (st.photos || []).length; if (!n) return '';
        const c = whole(st.count), all = (c != null ? Math.max(c, st.list.length) : st.list.length) + (st.photos || []).length;
        return '<div class="pp-gh pp-own-gh"><h2>' + all + (c == null && st.more ? '+' : '') + ' ' + esc(tr('tabMeals')) + '</h2><button type="button" class="fy-pedit' + (st.edit ? ' on' : '') + '" data-tr="prof-edit" data-k="mine">' + esc(tr(st.edit ? 'editDone' : 'editAll')) + '</button></div>';
    }
    async function delMeal(st, id) {
        if (st.armed !== id) { st.armed = id; clearTimeout(st.armT); st.armT = setTimeout(() => { if (st.armed === id) { st.armed = ''; paint(st); } }, 4000); paint(st); return; }
        clearTimeout(st.armT); st.armed = '';
        try {
            const R2 = W.LowiR2, x = R2 && R2.X && R2.X(); if (!x || !x.delMsg) throw new Error('offline');
            await x.delMsg(id);
            st.list = st.list.filter(m => String(m.id) !== id); if (whole(st.count) != null) st.count = Math.max(0, st.count - 1);
            toast(tr('delOk'));
        } catch (e) { toast(tr('delNo')); }
        paint(st);
    }
    function allModel(st) { const c = whole(st.count); return { name: st.p.n, avatar: avatarHTML(st), own: ownView(st), recipes: recipeItems(st, null, true), count: c != null ? Math.max(c, st.list.length) : st.list.length, plus: c == null && !!st.more, more: !!st.more && !st.visitor }; }
    function paintAll(st) {
        const el = st.allEl, k = KC(); if (!el || !el.isConnected || !k) return;
        const sc = st.allSc, y = sc ? sc.scrollTop : 0;
        el.innerHTML = k.allHTML(allModel(st), { l: lang(), back: !!st.visitor });
        if (sc) sc.scrollTop = y;
    }
    function originOf(from, box) { try { const a = from.getBoundingClientRect(), b = box.getBoundingClientRect(); return Math.round(a.left + a.width / 2 - b.left) + 'px ' + Math.round(a.top + a.height / 2 - b.top) + 'px'; } catch (e) { return '50% 60%'; } }
    function openAll(st, from) {
        const k = KC(), R = W.LowiR2; if (!k || (st.allEl && st.allEl.isConnected)) return;
        const title = ownView(st) ? k.t('allMine', lang()) : k.t('allT', lang(), { n: st.p.n });
        if (!st.visitor && R && R.sheet) {
            const ov = R.sheet('<div class="pb-allpage" data-pp-st="' + st.id + '" data-noi18n data-sfx="none"></div>', { cls: 'pb-all-ov' + (reduced() ? '' : ' pb-grow'), onClose: () => { st.allEl = null; st.allSc = null; watchMore(st); } });
            if (!ov) return;
            ov.setAttribute('data-rda', 'skip');
            st.allEl = ov.querySelector('.pb-allpage'); st.allSc = ov.querySelector('.r2-sh');
            try { st.allSc.setAttribute('aria-label', title); if (from) ov.style.setProperty('--pb-o', originOf(from, ov)); } catch (e) { }
            paintAll(st); watchMore(st);
            return;
        }
        const ov = D.createElement('div'); ov.className = 'pb-allv' + (reduced() ? '' : ' pb-grow'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title); ov.setAttribute('data-lowi-page', '');
        ov.innerHTML = '<div class="pb-allpage" data-pp-st="v" data-noi18n></div>';
        D.body.appendChild(ov); D.documentElement.classList.add('pb-all-open');
        if (from) ov.style.setProperty('--pb-o', originOf(from, ov));
        st.allEl = ov.querySelector('.pb-allpage'); st.allSc = ov; st.allOv = ov;
        paintAll(st);
        try { W.history.pushState({ pbAll: 1 }, ''); } catch (e) { }
        try { ov.querySelector('.pb-allback').focus({ preventScroll: true }); } catch (e) { }
    }
    function closeAll(st, o) {
        if (!st.allEl) return;
        if (!st.visitor) { try { const ov = st.allEl.closest('.r2-ov'); if (ov && W.LowiR2 && W.LowiR2.back) W.LowiR2.back(ov); } catch (e) { } return; }
        if (!(o && o.popped)) { try { if (W.history.state && W.history.state.pbAll) { W.history.back(); return; } } catch (e) { } }
        const ov = st.allOv; st.allEl = null; st.allSc = null; st.allOv = null;
        D.documentElement.classList.remove('pb-all-open');
        if (ov) { ov.classList.add('pb-out'); ov.removeAttribute('aria-modal'); setTimeout(() => { try { ov.remove(); } catch (e) { } }, reduced() ? 140 : 240); }
        try { const b = st.el.querySelector('[data-pb="all"]'); if (b) b.focus({ preventScroll: true }); } catch (e) { }
    }

    /* ---- loading what the page shows ---- */
    const PAGE = 60;
    async function loadMember(st) {
        const uid = st.p.uid, K = W.LowiChatCore, fn = K && K.meal;
        const local = () => { try { return meals(((H() && H().messages && H().messages()) || []).filter(m => m && (m.uid === uid || m.user_id === uid)), fn, uid); } catch (e) { return []; } };
        if (!uid || uid === '@me') { st.list = []; st.phase = 'ready'; paint(st); return; }
        st.phase = 'loading'; st.list = st.list.length ? st.list : decorate(local()); paint(st);
        try {
            const sb = await client();
            const q = sb.from('messages').select('id,user_id,who,body,created_at,room,meal').eq('room', 'all').eq('user_id', uid).like('body', '\u{1F37D} %').order('created_at', { ascending: false }).limit(PAGE);
            const c = sb.from('messages').select('id', { count: 'exact', head: true }).eq('room', 'all').eq('user_id', uid).like('body', '\u{1F37D} %');
            const [r, n] = await Promise.all([within(q, 12000), within(c, 12000).catch(() => null)]);
            if (r.error) throw r.error;
            st.list = decorate(meals(r.data || [], fn, uid)); st.more = (r.data || []).length >= PAGE; st.last = (r.data || []).length ? r.data[r.data.length - 1].created_at : '';
            st.count = n && !n.error && whole(n.count) != null ? Math.max(whole(n.count), st.list.length) : null;
            st.phase = 'ready';
        } catch (e) { const l = local(); st.list = decorate(l); st.phase = l.length ? 'ready' : (meId() ? 'error' : 'ready'); }
        paint(st);
    }
    /* 28 Dec 2026: the next recipes of an open wall are added under the ones on the screen; the pictures already there are not drawn again */
    function growWall(st) {
        try {
            const g = st.B && st.B.shape === 'wall' && st.el && st.el.querySelector('.pb-gal'), k = KC(), grid = g && g.querySelector('.pb-allgrid'); if (!grid || st.allEl) return false;
            const box = D.createElement('div'); box.innerHTML = k.gridHTML({ recipes: recipeItems(st, null, true), more: st.more, name: st.p.n }, { l: lang(), wall: true });
            const now = [...box.querySelectorAll('.pb-allgrid > .pb-a')], old = [...grid.children];
            now.forEach((b, i) => { if (old[i]) old[i].className = b.className; else grid.appendChild(b); });
            const s = g.querySelector('.pp-more-sent'); if (s && !st.more) s.remove();
            watchMore(st); return true;
        } catch (e) { return false; }
    }
    async function loadMore(st) {
        if (!st.more || st.moreBusy || st.visitor || !st.last) return; st.moreBusy = true; const had = st.list.length;
        try {
            const sb = await client(), K = W.LowiChatCore;
            const r = await within(sb.from('messages').select('id,user_id,who,body,created_at,room,meal').eq('room', 'all').eq('user_id', st.p.uid).like('body', '\u{1F37D} %').lt('created_at', st.last).order('created_at', { ascending: false }).limit(PAGE), 12000);
            if (r.error) throw r.error;
            const have = new Set(st.list.map(m => m.id));
            st.list = st.list.concat(decorate(meals(r.data || [], K && K.meal, st.p.uid)).filter(m => !have.has(m.id)));
            st.more = (r.data || []).length >= PAGE; st.last = (r.data || []).length ? r.data[r.data.length - 1].created_at : st.last;
        } catch (e) { st.more = false; }
        /* nothing new in the answer: that was the end (it never asks for the same page again and again) */
        if (st.list.length <= had) st.more = false;
        st.moreBusy = false; if (!growWall(st)) paint(st);
    }
    function watchMore(st) {
        /* older recipes load when the end of the mosaic comes near: in the See-all window, and in my Feed's Recipes tab */
        const inAll = st.allEl && st.allEl.isConnected ? st.allEl.querySelector('.pp-more-sent') : null, s = inAll || (st.gridEl && st.gridEl.querySelector('.pp-more-sent')) || (st.el && st.el.querySelector('.pb-gal .pp-more-sent'));
        try { if (st.io) st.io.disconnect(); } catch (e) { }
        if (!s || !W.IntersectionObserver) return;
        try { st.io = new W.IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) loadMore(st); }, { root: (inAll ? st.allSc : st.scroller) || null, rootMargin: '600px' }); st.io.observe(s); } catch (e) { }
    }
    function decorate(list) { for (const m of list) if (m.step == null) m.step = stepOf(m.md, m.lvl); return list; }
    async function loadFollow(st) {
        const uid = st.p.uid;
        if (st.p.mine && !meId()) return;
        if (st.p.mine) {
            try { await (W.LowiFollow && W.LowiFollow.refresh ? W.LowiFollow.refresh() : null); } catch (e) { }
            try { const s = W.LowiFollow && W.LowiFollow.state && W.LowiFollow.state(); if (s && s.mine) { st.followers = +s.mine.followers || 0; paint(st); return; } } catch (e) { }
            try { const d = await rpc('meal_follow_me'); if (d && typeof d === 'object') { st.followers = +d.followers || 0; paint(st); } } catch (e) { }
            return;
        }
        try { const d = await rpc('meal_follow_state', { target: uid }); if (d && typeof d === 'object') { st.followers = +d.followers || 0; st.allowed = d.allowed !== false; paint(st); } } catch (e) { }
    }
    async function loadMine(force) {
        if (!meId()) { my = { server: 'no', handle: '', on: false, at: 0 }; return my; }   /* 30 Dec 2026: not signed in YET is no answer to keep for a minute (the link stayed away after a quick start) */
        if (!force && my.at && Date.now() - my.at < 60000 && my.server !== 'unknown') return my;
        try { const d = await rpc('page_me'); if (!d || typeof d !== 'object') throw new Error('old'); my = { server: 'yes', handle: d.handle || '', on: !!d.on, ok: d.ok !== false, at: Date.now() }; }
        catch (e) { my = { server: missingFn(e) || /old/.test(String(e && e.message)) ? 'no' : (my.server === 'yes' ? 'yes' : 'no'), handle: my.handle, on: my.on, at: Date.now() }; }
        return my;
    }
    function linkOf(uid) {
        uid = String(uid || ''); if (!uid) return Promise.resolve('');
        if (uid === meId()) return loadMine().then(m => (m.on && m.handle ? link(m.handle) : ''));
        const c = linkCache.get(uid); if (c && Date.now() - c.at < 300000) return Promise.resolve(c.l);
        return rpc('page_link', { target: uid }).then(h => { const l = h ? link(h) : ''; linkCache.set(uid, { l, at: Date.now() }); return l; }, () => '');
    }
    function myLink() { return my.on && my.handle ? link(my.handle) : ''; }

    /* ---- opening ---- */
    function existing(uid) { return pages.find(x => x.uid === uid && x.ov && x.ov.isConnected && !x.ov.classList.contains('off')); }
    function open(uid, name, o) {
        uid = String(uid || ''); o = o || {};
        if (!uid) return null;
        const R = W.LowiR2;
        if (bot(uid) || blocked(uid) || removed(uid) || !R || !R.sheet) { try { const C = Cm(); return C && C.openProfile ? C.openProfile(uid, name || '') : null; } catch (e) { return null; } }
        /* the same person's page already open under this one: go back to it, never a second copy */
        /* the same person's page already on top: that one. Anywhere lower in the stack it stays parked and a new page opens on top,
           so nothing above it (the Following page, a meal) is closed and Back walks the way you came */
        const was = existing(uid);
        if (was && R.top && R.top() === was.ov && was.ov.style.display !== 'none') return was.ov;
        const p = personOf(uid, name);
        const ov = R.sheet('<div class="pp-page" data-noi18n data-sfx="none" data-uid="' + esc(uid) + '"></div>', { cls: 'pp-ov pb-ov' + (reduced() ? '' : ' pp-in'), onClose: () => { pages = pages.filter(x => x.ov !== ov); } });
        if (!ov) return null;
        ov.setAttribute('data-rda', 'skip');   /* it has its own Back (LowiR2): the rdA helper in index.html must not hide it */
        const el = ov.querySelector('.pp-page'), sc = ov.querySelector('.r2-sh');
        try { sc.setAttribute('aria-label', p.mine ? tr('meA') : tr('pageA', { n: p.n })); } catch (e) { }
        ov.setAttribute('data-uid', uid);
        const st = { id: ++stN, uid, p, ov, el, scroller: sc, list: [], phase: 'loading', count: null, followers: null, allowed: null, link: p.mine ? myLink() : (linkCache.get(uid) || {}).l || '', from: o.from || '' };
        pages.push(st);
        paint(st);
        if (sc) sc.addEventListener('scroll', () => ov.classList.toggle('pp-scrolled', sc.scrollTop > 8), { passive: true });
        loadMember(st); loadFollow(st); loadKit(st);
        if (p.mine) loadMine(true).then(() => { st.link = myLink(); paint(st); });
        else linkOf(uid).then(l => { if (l !== st.link) { st.link = l; paint(st); } });
        return ov;
    }
    /* ?u=lena in the app (from the visitor page or a shared link), and the follow a visitor asked for before they had an account */
    async function openHandle(handle, o) {
        o = o || {}; const h = norm(handle);
        if (o.visitor) return openVisitor(h, o.root, o);
        if (why(h) !== 'ok') { toast(tr('missT')); return null; }
        let d = null;
        try { d = await rpc('public_page', { p_handle: h }); } catch (e) { d = null; }
        if (d && d.uid) return open(String(d.uid), d.name || '', { from: 'link' });
        toast(tr(d && d.private ? 'privT' : 'missT'));
        return null;
    }
    function close() { const s = pages[pages.length - 1]; if (s && W.LowiR2 && W.LowiR2.back) W.LowiR2.back(s.ov); }

    /* ---- the meal page for a tile ---- */
    function openMeal(st, i) {
        const m = st.list[+i]; if (!m) return;
        /* 20 Dec 2026 (Emmanuel: "when I click on a picture I wanna be able to swipe thru the rest easily"): the meal page gets the
           whole grid in grid order as its list (opts.list, the tapped one included); meal-detail.js swipes through it */
        const p = st.p, posts = mealPosts(st.list, { uid: p.uid === '@me' ? '' : p.uid, n: p.n, face: faceOf(st), lv: p.lv, mine: !!p.mine && !st.visitor, source: st.visitor ? 'public' : 'profile' }), post = posts[+i];
        const M = W.LowiMeal;
        if (M && typeof M.open === 'function') {
            const opts = { list: posts, public: !!st.visitor, link: st.link || '', onProfile: (u, n) => { if (String(u) === p.uid || (p.mine && st.feed)) { try { if (M.close) M.close(); } catch (e) { } } else if (!st.visitor) open(u, n); } };
            if (st.visitor) opts.loadRecipe = (id, l) => anonRpc('public_recipe', { p_id: String(id), p_lang: li(l || lang()) }).then(r => (r && Array.isArray(r.ing) && r.ing.length ? r : { none: true, why: 'none' }), () => ({ none: true, why: 'fail' }));
            try { const r = M.open(post, opts); if (r !== null && r !== false) { if (st.visitor) recipeDoor(st, m); return; } } catch (e) { }
        }
        if (st.visitor) { simpleMeal(st, m); recipeDoor(st, m); return; }
        /* before the food builder's page ships: today's meal details (the chat's own route when the message is on this phone) */
        try { const C = Cm(); if (C && C.mealDetail && C.mealDetail(m.id)) return; } catch (e) { }
        try { const MD = W.LowiMealDetail; if (MD && MD.open && MD.open(m.md || null, { by: p.n, name: m.title, lvl: m.lvl, photo: m.src })) return; } catch (e) { }
    }
    /* the person's picture for the meal page: their companion as the chat draws it (LowiCommunity.face, the chat route does the same),
       on the visitor page the portrait from their look; their photo only when there is no companion */
    function faceOf(st) {
        const p = st.p; let h = st.visitor ? st.comp || '' : faceSVG(p.uid, 'lm' + String(p.uid).replace(/[^a-z0-9]/gi, '').slice(-10));
        if (!h && p.avatar && /^https:/.test(p.avatar)) h = '<img alt="" src="' + esc(p.avatar) + '">';
        return h;
    }
    /* the visitor page's own small meal view, only while LowiMeal is not there: photo, LOWiSCORE, name, the one estimate */
    function simpleMeal(st, m) {
        const l = lang(), A = W.LowiAmpel; let k = 0;
        try { k = A && A.kcal ? +A.kcal(m.md) : 0; } catch (e) { k = 0; }
        if (!k && m.md && m.md.total && +m.md.total.kcal > 0) { const v = +m.md.total.kcal; k = v >= 100 ? Math.round(v / 10) * 10 : Math.round(v); }
        const ov = D.createElement('div'); ov.className = 'pp-meal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', m.title);
        ov.innerHTML = '<div class="pp-meal-in"><button type="button" class="ld-icon-btn pp-mx" aria-label="' + esc(t('back', l)) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<img alt="" src="' + esc(m.src) + '"><h2>' + esc(m.title) + '</h2><div class="pp-meal-s">' + ampHTML(m, 's') + '</div>' +
            (k ? '<p class="pp-meal-k">' + esc(t('kcal', l, { k })) + '</p><p class="pp-meal-e">' + esc(t('est', l)) + '</p>' : '') + '</div>';
        const shut = () => { D.removeEventListener('keydown', key, true); ov.remove(); try { st.el.querySelector('[data-i="' + st.list.indexOf(m) + '"]').focus(); } catch (e) { } };
        const key = e => { if (e.key === 'Escape') { e.preventDefault(); shut(); } };
        ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.pp-mx')) shut(); });
        D.addEventListener('keydown', key, true);
        D.body.appendChild(ov); try { ov.querySelector('.pp-mx').focus(); } catch (e) { }
    }

    /* ---- the profile photo, big ----
       28 Dec 2026 (the owner: "when I click on someone's profile picture, I should be able to open it and see their profile picture and
       the complete quality"): a tap on the round picture opens the photo, as large as the screen allows; without a photo their
       companion. Back, the picture, the dark around it and Escape all close it.
       29 Dec 2026 (the owner: "the quality looks bad ... It has to look exactly like the way that they uploaded it"): the whole photo
       opens, uncut and in its own shape (avatar-photo.js keeps it beside the small one; the small one lies at its place in it until the
       big one is there). A picture from before has only 320 px: it is shown as large as it stays sharp, not blown up across the phone.
       Under your own picture: a new photo, and more photos of you for your AI videos (studio/me.js). */
    const AP = () => W.LowiAvatarPhoto || null;
    function bigOf(st) {
        const p = st.p; let u = '', wait = Promise.resolve(null);
        if (p.mine) try { const s = W.LowiR2 && W.LowiR2.S && W.LowiR2.S(); u = (s && s.user && s.user.avatarUrl) || ''; const a = s && s.user && s.user.avatar; if (AP() && /^data:/.test(a || '')) wait = AP().waiting().then(w => (w && w.small === a && w.big ? { blob: w.big, ar: w.w / w.h, px: w.w } : null)); } catch (e) { }
        const pic = [u, p.avatar].find(x => /^(https:|data:image\/)/.test(x || '')) || '';
        return { pic, hd: AP() ? AP().whole(pic) : null, wait };
    }
    function openPhoto(st, b) {
        const p = st.p, own = ownView(st), g = bigOf(st), pic = g.pic, dpr = W.devicePixelRatio || 1;
        const ov = D.createElement('div'); ov.className = 'pp-big' + (own ? ' pp-big-own' : '') + (reduced() ? '' : ' pp-big-in'); ov.setAttribute('data-rda', 'skip'); /* it has its own Back (index.html rdA) */ ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tr('photoT', { n: p.n })); ov.setAttribute('data-noi18n', ''); ov.setAttribute('data-sfx', 'none');
        ov.innerHTML = '<button type="button" class="pp-bigx" aria-label="' + esc(tr('back')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<div class="pp-bigpic' + (pic ? '' : ' is-comp') + '">' + (pic ? '<img alt="" src="' + esc(pic) + '">' : avatarHTML(st, 'pg')) + '</div>' +
            (own ? '<p class="pp-bigold" role="status" hidden>' + esc(tr('photoOld')) + '</p><div class="pp-bigacts"><button type="button" class="ld-btn ld-btn--glass" data-big="new"><span>' + esc(tr(pic ? 'photoNew' : 'photoAdd')) + '</span></button>' +
                (W.LowiStudioFrame && W.LowiStudioFrame.on() ? '<button type="button" class="ld-btn ld-btn--primary" data-big="more"><span>' + esc(tr('photoMore')) + '</span></button><small>' + esc(tr('photoMoreS')) + '</small>' : '') + '</div>' : '<b class="pp-bign">' + esc(p.n) + '</b>');
        const box = ov.querySelector('.pp-bigpic'), one = box.querySelector('img'); let blobU = '';
        const shut = () => { D.removeEventListener('keydown', key, true); ov.remove(); if (blobU) URL.revokeObjectURL(blobU); try { (b && b.isConnected ? b : st.el.querySelector('[data-pp="photo"]')).focus({ preventScroll: true }); } catch (e) { } };
        const key = e => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut(); }
            else if (e.key === 'Tab') { e.preventDefault(); try { const l = [...ov.querySelectorAll('button')], i = l.indexOf(D.activeElement); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); } catch (x) { } }
        };
        ov.addEventListener('click', e => {
            e.stopPropagation(); const k = e.target.closest && e.target.closest('[data-big]'); if (!k) return shut();
            if (k.getAttribute('data-big') === 'new') { try { W.LowiR2.profileEdit.photo(() => { shut(); refreshMe(); openPhoto(st, null); }); } catch (x) { } return; }
            shut(); try { W.LowiR2.closeAll(); } catch (x) { } try { const tab = D.querySelector('#rdDock .rd-t[data-rd="studio"]'); if (tab) tab.click(); W.LowiStudioFrame.me(); } catch (x) { }
        });
        D.addEventListener('keydown', key, true);
        D.body.appendChild(ov); try { ov.querySelector('.pp-bigx').focus({ preventScroll: true }); } catch (e) { }
        const big = (src, ar, w) => { box.style.maxWidth = AP().sharpWidth(w, dpr) + 'px'; box.style.setProperty('--ar', String(ar)); const old = ov.querySelector('.pp-bigold'); if (old) old.hidden = true; const im = new Image(); im.alt = ''; im.className = 'pp-bighd'; im.onload = () => { box.appendChild(im); }; im.src = src; };
        /* only the small one there is: as large as it stays sharp */
        const small = () => { if (!one || !AP()) return; box.style.maxWidth = AP().sharpWidth(one.naturalWidth || 320, dpr) + 'px'; const old = ov.querySelector('.pp-bigold'); if (old) { old.hidden = (one.naturalWidth || 320) >= 700; const l = ov.querySelectorAll('[data-big]'); if (!old.hidden && l[1]) { l[0].className = 'ld-btn ld-btn--primary'; l[1].className = 'ld-btn ld-btn--glass'; } } };
        if (g.hd) big(g.hd.url, g.hd.ar, g.hd.px); else { small(); if (one) one.addEventListener('load', () => { if (!box.style.getPropertyValue('--ar')) small(); }); g.wait.then(w => { if (w && ov.isConnected) { blobU = URL.createObjectURL(w.blob); big(blobU, w.ar, w.px); } }); }
        return ov;
    }

    /* ---- the More page: today's person-card actions, the same buttons and handlers ----
       28 Dec 2026: a list, one thing a row, with a line that says what it does (life-tree.js and friends-aquarium.js add theirs) */
    function openMore(st) {
        const R = W.LowiR2, p = st.p; if (!R || !R.sheet) return;
        if (p.mine) return;
        const care = !!(W.LowiMicroBook && typeof W.LowiMicroBook.openCare === 'function');
        const sl = W.LowiStoneLetters && W.LowiStoneLetters.label ? W.LowiStoneLetters.label(p.n) : null;
        const row = (attr, icon, label, sub) => '<button type="button" class="cp-act" ' + attr + ' data-sfx="none" data-uid="' + esc(p.uid) + '" data-name="' + esc(p.n) + '"><i aria-hidden="true">' + icon + '</i><span>' + esc(label) + '<small>' + esc(sub) + '</small></span></button>';
        const acts = row('data-chat="energy"' + (care ? '' : ' disabled aria-disabled="true"'), IC.energy, tr('energy'), tr('energyS')) + (sl ? row('data-chat="stone-letter" aria-label="' + esc(sl.aria) + '"', IC.letter, sl.text, tr('letterS')) : '');
        const ov = R.sheet('<div class="cs-sheet" data-noi18n data-sfx="none"><div class="cp-card pp-morecard" data-person="' + esc(p.uid) + '"' + (/^https:/.test(p.avatar || '') ? ' data-img="' + esc(p.avatar) + '"' : '') + '><div class="cp-hero pp-morehero"><span class="pb-av" aria-hidden="true">' + avatarHTML(st, 'pm') + '</span><h2>' + esc(p.n) + '</h2></div><div class="cp-acts">' + acts + '</div>' +
            '<div class="cp-blk"><button type="button" class="cs-action pp-block" data-chat="block" data-sfx="none" data-uid="' + esc(p.uid) + '" data-name="' + esc(p.n) + '">' + esc(tr('block')) + '</button><p class="cp-blk-note">' + esc(tr('blockNote')) + '</p><p class="cs-result" id="csBlockResult" role="status"></p></div></div></div>',
            { cls: 'cs-overlay pp-more-ov', onClose: () => { st.blocked = blocked(p.uid); paint(st); } });
        try { ov.setAttribute('data-rda', 'skip'); ov.querySelector('.r2-sh').setAttribute('aria-label', tr('moreA', { n: p.n })); } catch (e) { }
    }

    /* 24 Dec 2026: my own More page (the dots) is gone. What it held: "Public page" is the row "Who can see my page" of the Edit
       profile list (pubToggle), "My page" is that list's rows under "What people see", "Privacy" is its row "Settings", "About you"
       (level, weight, birthday, sign, type) is the head of this page and the list's "About you" rows. "Edit posts" was a second copy
       of the button the Feed's Photos, Links and Saved tabs carry themselves ("Edit posts" beside the count): dropped. */
    /* Share profile (20 Dec 2026, one-door part A; Emmanuel: "The tree isn't working even on a private page"): every Share profile
       hands out the person's page link https://lowispike.com/@handle, never the old #u=<id> link.
       - my own page, already public: the share sheet with my link.
       - my own page, not public yet: ONE small sheet (what a visitor will see, my handle prefilled, one button "Share my page").
         That one tap switches the page on and opens the share sheet. No trip to Settings.
       - someone else: their page link while their page is on (page_link), else the app's own address with their name in the text. */
    function shareMe(st) {
        if (my.on && my.handle) return sharePage(st);
        if (!meId()) { shareApp(st.p.n); return; }
        loadMine().then(() => { if (my.on && my.handle) sharePage(st); else if (my.server === 'yes' && my.ok !== false) openSwitchSheet(st, { share: true }); else shareApp(st.p.n); });
    }
    async function shareUrl(data) {
        try { if (W.navigator.share) { await W.navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        copy(data.url);
    }
    function shareApp(name) {
        const n = String(name || '').trim(), l = lang();
        return shareUrl(n ? { title: t('pageOf', l, { n }), text: t('lookAt', l, { n }), url: HOME } : { title: 'LOWiSPIKE', url: HOME });
    }
    /* index.html share(uid, name) (the member sheet, the Community feed's own card) comes here */
    function shareOf(uid, name) {
        uid = String(uid || ''); const n = String(name || '').trim();
        if (uid && uid === meId()) { const st = pages.find(x => x.p && x.p.mine) || feedSt || { p: personOf(uid, n), link: myLink() }; return shareMe(st); }
        if (!uid) return shareApp(n);
        return linkOf(uid).then(l => (l ? shareUrl({ title: t('pageOf', lang(), { n: n || 'LOWiSPIKE' }), url: l }) : shareApp(n)));
    }

    /* ---- the Public page sheet ---- */
    function openSwitchSheet(st, o) {
        const R = W.LowiR2; if (!R || !R.sheet) return;
        const share = !!(o && o.share);   /* Share profile while the page is still private: the same sheet with one button */
        const l = lang(), start = my.handle || suggest(st.p.n) || '';
        const ov = R.sheet('<div class="pp-sheet' + (share ? ' pp-sharesheet' : '') + '" data-noi18n data-sfx="none"><h2 class="ld-title">' + esc(t(share ? 'shareT' : 'shT', l)) + '</h2>' +
            '<label class="pp-hlabel" for="ppHandle">' + esc(t('shLink', l)) + '</label><div class="pp-hfield"><span aria-hidden="true">lowispike.com/@</span><input id="ppHandle" type="text" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="24" value="' + esc(start) + '" aria-describedby="ppHint ppHstate"></div>' +
            '<p class="pp-hint" id="ppHint">' + esc(t('shHint', l)) + '</p><p class="pp-hstate" id="ppHstate" role="status" aria-live="polite"></p>' +
            /* Share profile: the one button sits right under the link, so it is on screen on a small phone; what a visitor sees follows */
            (share ? '<div class="pp-shbtns"><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-pps="go">' + (share ? IC.share + '<span>' + esc(t('sharePage', l)) + '</span>' : esc(t('shGo', l))) + '</button>' + (share ? '' : '<button type="button" class="ld-btn ld-btn--quiet ld-btn--block" data-pps="not">' + esc(t('shNot', l)) + '</button>') + '</div>' +             '<div class="pp-shlist"><p><b>' + esc(t('shSees', l)) + '</b> ' + esc(t('shYes', l)) + '</p><p><b>' + esc(t('shNoT', l)) + '</b> ' + esc(t('shNo', l)) + '</p><p>' + esc(t('shOff', l)) + '</p></div>' :             '<div class="pp-shlist"><p><b>' + esc(t('shSees', l)) + '</b> ' + esc(t('shYes', l)) + '</p><p><b>' + esc(t('shNoT', l)) + '</b> ' + esc(t('shNo', l)) + '</p><p>' + esc(t('shOff', l)) + '</p></div>' + '<div class="pp-shbtns"><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-pps="go">' + (share ? IC.share + '<span>' + esc(t('sharePage', l)) + '</span>' : esc(t('shGo', l))) + '</button>' + (share ? '' : '<button type="button" class="ld-btn ld-btn--quiet ld-btn--block" data-pps="not">' + esc(t('shNot', l)) + '</button>') + '</div>') + '</div>', { cls: 'pp-sw-ov' });
        if (!ov) return;
        try { ov.setAttribute('data-rda', 'skip'); ov.querySelector('.r2-sh').setAttribute('aria-label', t(share ? 'shareT' : 'shT', l)); } catch (e) { }
        const inp = ov.querySelector('#ppHandle'), out = ov.querySelector('#ppHstate'), go = ov.querySelector('[data-pps="go"]');
        let seq = 0, timer = 0;
        const say = (k, good) => { out.textContent = k ? t(k, l) : ''; out.className = 'pp-hstate' + (good ? ' ok' : k ? ' no' : ''); };
        const check = () => {
            const h = norm(inp.value), w = why(h); clearTimeout(timer);
            if (w !== 'ok') { say(h ? w : '', false); go.disabled = true; return; }
            go.disabled = false; say('', false);
            const n = ++seq;
            timer = setTimeout(() => { rpc('page_handle_free', { p_handle: h }).then(r => { if (n !== seq) return; if (r === 'ok') say('shOk', true); else if (r === 'mine') say('shMine', true); else { say(r === 'taken' || r === 'reserved' || r === 'bad' ? r : '', false); if (r === 'taken' || r === 'reserved' || r === 'bad') go.disabled = true; } }, () => { }); }, 350);
        };
        inp.addEventListener('input', () => { const v = inp.value, c = v.toLowerCase().replace(/^@/, ''); if (c !== v) inp.value = c; check(); });
        check();
        ov.addEventListener('click', async e => {
            const b = e.target.closest && e.target.closest('[data-pps]'); if (!b) return;
            if (b.getAttribute('data-pps') === 'not') { R.back(ov); return; }
            if (go.disabled) return; go.disabled = true;
            let r = null; try { r = await rpc('page_set', { p_on: true, p_handle: norm(inp.value) }); } catch (x) { r = null; }
            if (r && r.ok) { my = { server: 'yes', handle: r.handle || norm(inp.value), on: !!r.on, at: Date.now() }; R.back(ov); refreshMine();
                /* one tap: the page is on and the share sheet opens (the tap is still fresh); where the phone refuses, the link is copied */
                if (share && my.on) { st.link = myLink(); sharePage(st); } else toast(tr('nowOn', { l: link(my.handle).replace(/^https:\/\//, '') }));
                return; }
            go.disabled = false; say(r && r.why && TX[r.why] ? r.why : '', false); if (!r) toast(tr('notSaved'));
        });
    }
    /* 24 Dec 2026: the guide "My page" (page-guide.js) switched my page on with page_set: the same state as after my own switch */
    function setMine(r) { if (!r || !r.ok) return; my = { server: 'yes', handle: r.handle || my.handle, on: !!r.on, ok: true, at: Date.now() }; refreshMine(); }
    /* I changed my name, photo, birthday, type or weight in the editor: my open page shows it at once */
    function refreshMe() { for (const s of pages.concat(feedSt ? [feedSt] : [])) if (s.p && s.p.mine) { try { Object.assign(s.p, personOf(s.p.uid, s.p.n)); paint(s); } catch (e) { } } }
    function refreshMine() { for (const s of pages.concat(feedSt ? [feedSt] : [])) if (s.p.mine) { s.link = myLink(); paint(s); } try { W.LowiPageGuide && W.LowiPageGuide.refresh && W.LowiPageGuide.refresh(); } catch (e) { } }
    async function setOff() {
        let r = null; try { r = await rpc('page_set', { p_on: false, p_handle: null }); } catch (e) { r = null; }
        if (r && r.ok) { my.on = false; my.at = Date.now(); refreshMine(); toast(tr('nowOff')); } else toast(tr('notSaved'));
    }
    async function sharePage(st) {
        const l = st.link || (st.p.mine ? myLink() : ''); if (!l) return;
        const title = t('pageOf', lang(), { n: st.p.n });
        return shareUrl({ title, url: l });
    }
    function copy(s, b) {
        /* the button itself says it (nothing pops up over the page); anywhere else it is a notice */
        const done = () => { const x = b && b.isConnected && b.querySelector('span'); if (!x) { toast(tr('copied')); return; } if (b.classList.contains('is-ok')) return; const was = x.textContent; x.textContent = tr('copiedB') + ' ✓'; b.classList.add('is-ok'); setTimeout(() => { x.textContent = was; b.classList.remove('is-ok'); }, 2600); };
        try { if (W.navigator.clipboard && W.navigator.clipboard.writeText) { W.navigator.clipboard.writeText(s).then(done, () => fallbackCopy(s, done)); return; } } catch (e) { }
        fallbackCopy(s, done);
    }
    function fallbackCopy(s, done) { try { const a = D.createElement('textarea'); a.value = s; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; D.body.appendChild(a); a.select(); D.execCommand('copy'); a.remove(); done(); } catch (e) { } }
    async function toggleFollow(st, b) {
        const F = W.LowiFollow; if (!F) return;
        if (!meId()) { toast(tr('signIn')); return; }
        const on = F.isFollowing(st.p.uid);
        b.disabled = true;
        try { await (on ? F.unfollow(st.p.uid) : F.follow(st.p.uid, st.p.n)); } catch (e) { }
        b.disabled = false;
        if (st.followers != null) { const now = F.isFollowing(st.p.uid); if (now !== on) st.followers = Math.max(0, st.followers + (now ? 1 : -1)); }
        paint(st);
    }
    function edit(view) {
        /* Edit profile is ONE list (page-guide.js), opened right over the page you are on, so Back lands back on it */
        try { if (W.LowiPageGuide && W.LowiPageGuide.open) { W.LowiPageGuide.open(view ? { view } : undefined); return; } } catch (e) { }
        try { if (W.LowiR3 && W.LowiR3.editHere) { W.LowiR3.editHere(view || ''); return; } } catch (e) { }
        try { if (W.LowiR2 && W.LowiR2.closeAll) W.LowiR2.closeAll(); } catch (e) { }
        setTimeout(() => { try { if (W.LowiG2E && W.LowiG2E.overview) W.LowiG2E.overview(); else if (typeof W.goTab === 'function') W.goTab('profile'); } catch (e) { } }, 260);
    }
    /* my weight tile: the Weight journey (with Add weight open while there is none) */
    /* my Weight sheet, from my profile or from the Edit profile list. Closing it comes back here (LowiR2.adopt back), not to Home. */
    function openWeight(add) {
        try { const J = W.LowiWeightJourney, m = myWeights(); if (J && J.open) J.open(add || !(m && (m.now || m.start)) ? { add: true } : undefined); else if (W.LowiBodyStats) W.LowiBodyStats.open(); } catch (e) { }
        try { const el = D.getElementById('bsOv'); if (el && W.LowiR2 && W.LowiR2.adopt) W.LowiR2.adopt(el, { full: true, back: true }); } catch (e) { }
    }
    /* "Who can see my page" (the Edit profile list): the same switch my More page had. -> a promise of the state after it */
    function pubToggle() {
        const st = pages.find(x => x.p && x.p.mine) || feedSt || { p: personOf(meId(), ''), link: myLink() };
        return loadMine().then(() => {
            if (my.server !== 'yes') return my;
            if (my.on) return setOff().then(() => my);
            if (!my.handle) { openSwitchSheet(st); return my; }
            return rpc('page_set', { p_on: true, p_handle: null }).then(r => { if (r && r.ok) { my.on = true; my.at = Date.now(); refreshMine(); toast(tr('nowOn', { l: myLink().replace(/^https:\/\//, '') })); } else openSwitchSheet(st); return my; }, () => { toast(tr('notSaved')); return my; });
        });
    }
    function camera() {
        try { if (W.LowiR2 && W.LowiR2.closeAll) W.LowiR2.closeAll(); } catch (e) { }
        setTimeout(() => { try { if (W.LowiRoomsUI && W.LowiRoomsUI.openOn) W.LowiRoomsUI.openOn('chans'); else if (typeof W.goTab === 'function') W.goTab('foryou'); } catch (e) { } setTimeout(() => { try { const b = D.querySelector('[data-chat="photo-pick"]'); if (b) b.click(); } catch (e) { } }, 500); }, 260);
    }

    /* ---- taps (one listener for every page of this module) ---- */
    const stOf = el => {
        const pg = el && el.closest && el.closest('.pp-page');
        if (pg) return pages.find(x => x.el === pg) || (feedSt && (feedSt.el === pg || feedSt.gridEl === pg) ? feedSt : null) || (visitorSt && visitorSt.el === pg ? visitorSt : null);
        /* a window that belongs to a page: See all recipes, my Links tab in the Feed ('v' = the visitor page) */
        const m = el && el.closest && el.closest('[data-pp-st]'), raw = m ? m.getAttribute('data-pp-st') : '', id = +raw || 0;
        if (raw === 'v') return visitorSt;
        return id ? pages.find(x => x.id === id) || (feedSt && feedSt.id === id ? feedSt : null) : null;
    };
    /* 25 Dec 2026, every tile can have a picture (page-kit-core.js picHTML, class pb-lp): a link's picture that does not load
       is taken out and the tile is the symbol tile again (the symbol is in the markup beside it, hidden by .has-pic), so nobody
       sees a broken-image mark or an empty square. One listener for the app, the visitor page and the guide's preview; `error`
       and `load` do not bubble, so both are caught on the way down. Nothing is asked again and nothing is fetched here. */
    function picFail(im) {
        /* 25 Dec 2026 ("a link can open like a box"): one of the big tile's three small pictures (.pb-hq) or the picture in an
           opened box's title (.pb-bhi) falls back alone: its own symbol shows, the tile and its other pictures stay */
        const th = im.closest('.pb-th, .pb-hq, .pb-bhi'), own = !!th && !th.classList.contains('pb-th'), tile = own ? null : im.closest('.pb-t');
        im.remove(); if (th) th.classList.remove('has-pic'); if (tile) tile.classList.remove('has-pic');
    }
    const linkPic = e => { const im = e.target; return im && im.tagName === 'IMG' && im.classList && im.classList.contains('pb-lp') ? im : null; };
    D.addEventListener('error', e => { const im = linkPic(e); if (im) picFail(im); }, true);
    /* 25 Dec 2026, the big tile wears its own colours (page-kit-core.js brandOf / litOf): when the big tile's own picture has
       loaded, a 24 x 24 copy of it is read once and the tile (and its opened box, on the next drawing) is lit in that colour.
       The colour is remembered for this visit (the core, and sessionStorage so a redraw or the next page of the same visit
       does not flicker). Nothing is sent anywhere; a picture whose pixels cannot be read keeps the tile's usual light. */
    const BRAND_KEY = 'lowi.pb.brand';
    try { const m = JSON.parse(W.sessionStorage.getItem(BRAND_KEY) || '{}'), k = KC(); if (k && k.setBrand && m && typeof m === 'object') for (const u of Object.keys(m).slice(0, 24)) k.setBrand(u, m[u]); } catch (e) { }
    function brandLight(im) {
        const k = KC(), tile = im && im.closest ? im.closest('.pb-high.pb-brand') : null, src = im ? im.getAttribute('src') || '' : '';
        if (!k || !k.brandOf || !tile || !src) return '';
        let hex = k.brandAt(src);
        if (!hex) {
            try { const cv = D.createElement('canvas'); cv.width = cv.height = 24; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, 24, 24); hex = k.brandOf(cx.getImageData(0, 0, 24, 24).data); } catch (e) { hex = ''; }
            if (!hex) return '';
            k.setBrand(src, hex);
            try { const m = JSON.parse(W.sessionStorage.getItem(BRAND_KEY) || '{}'), keys = Object.keys(m); if (keys.length >= 24) delete m[keys[0]]; m[src] = hex; W.sessionStorage.setItem(BRAND_KEY, JSON.stringify(m)); } catch (e) { }
        }
        const st = k.brandStyle(src); if (!st) return '';
        for (const part of st.split(';')) { const i = part.indexOf(':'); if (i > 0) tile.style.setProperty(part.slice(0, i), part.slice(i + 1)); }
        tile.classList.add('is-lit');
        return hex;
    }
    D.addEventListener('load', e => { const im = linkPic(e); if (im) { im.classList.add('is-in'); if (im.classList.contains('pb-bp')) brandLight(im); } }, true);
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-pp]'); if (!b) return;
        const st = stOf(b); if (!st) return;
        e.preventDefault(); e.stopPropagation();
        const a = b.getAttribute('data-pp');
        if (a === 'meal') openMeal(st, b.getAttribute('data-i'));
        else if (a === 'follow') toggleFollow(st, b);
        else if (a === 'more') openMore(st);
        else if (a === 'photo') openPhoto(st, b);
        else if (a === 'share') sharePage(st);
        else if (a === 'share-me') shareMe(st);
        else if (a === 'copy') { if (st.link) copy(st.link, b); }
        else if (a === 'del-meal') delMeal(st, String(b.getAttribute('data-id') || ''));
        else if (a === 'get-link') { if (my.server === 'yes') openSwitchSheet(st); }
        else if (a === 'edit') edit();
        else if (a === 'edit-bday') edit('bday');
        else if (a === 'edit-type') edit('mbti');
        else if (a === 'weight') openWeight();
        else if (a === 'camera') camera();
        else if (a === 'reload') { if (st.visitor) loadVisitor(st); else loadMember(st); }
        else if (a === 'v-follow') visitorFollow(st);
        else if (a === 'get') { if (W.LowiOneDoor && W.LowiOneDoor.open) getStarted(); else { try { W.location.href = b.getAttribute('href') || appUrl(''); } catch (x) { } } }
    }, true);
    /* the panels and the See-all window: [data-pb] = open (data-k: about | net:<network> | more | codes | in:<n> | play:<n>; the
       same tile again closes), play (the preview's "Play here": makes the player), close (the Close square of the panel it is
       in), all, all-back */
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-pb]'); if (!b) return;
        const st = stOf(b); if (!st) return;
        e.preventDefault(); e.stopPropagation();
        const a = b.getAttribute('data-pb');
        if (a === 'open') openBox(st, b.getAttribute('data-k') || '', b);
        else if (a === 'play') playHere(st, b);
        else if (a === 'close') closeBox(st, { to: st.boxInW && st.boxInW.contains(b) ? 1 : 0 });
        else if (a === 'all') openAll(st, b);
        else if (a === 'all-back') closeAll(st);
    }, true);
    /* blocking from the More page: the profile under it shows the blocked state when you come back */
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-chat="unblock"]'); if (!b) return;
        const st = stOf(b); if (!st) return;
        setTimeout(() => { st.blocked = blocked(st.p.uid); paint(st); if (!st.blocked) { loadMember(st); } }, 120);
    });
    /* 28 Dec 2026: "Add to my tree" no longer closes this page: life-tree.js opens over it, and Back lands here again */
    /* a follow made elsewhere (the Following page, the meal page) shows here too */
    let syncT = 0;
    try { new W.MutationObserver(() => { if (syncT || !pages.length) return; syncT = setTimeout(() => { syncT = 0; for (const s of pages) { const b = s.el && s.el.querySelector('[data-pp="follow"]'); const F = W.LowiFollow; if (b && F && (b.getAttribute('aria-pressed') === 'true') !== F.isFollowing(s.p.uid)) paint(s); } }, 400); }).observe(D.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { }

    /* ---------------- my own page in the Community Feed tab (20 Dec 2026) ----------------
       Emmanuel: "make feed Profil look like your new design. Aka it should look the same design for all. Everyone. Just like instagram
       or tiktok when you see your own but also from the perspective of a stranger". index.html listSheet draws the Feed tab and calls:
       feedTabs(kind) -> the tab row (Recipes first; Photos, Links, Saved are listSheet's own grids; follow-meals.js adds Following);
       feed(root, {kind}) -> puts the page's header compartment (24 Dec 2026 night: the bento header, Edit and Share in its corner)
       into root's [data-pp-feed="head"] and, on the Recipes tab, the recipe mosaic into [data-pp-feed="grid"]. The two nodes are kept between redraws, so loading and taps go on while the tab is redrawn. */
    function feedTabs(kind) {
        const tab = (k, ic, key) => '<button type="button" role="tab" data-tr="list-tab" data-k="' + k + '" aria-selected="' + (kind === k) + '">' + ic + '<span>' + esc(tr(key)) + '</span></button>';
        return '<div class="fy-ptabs pp-tabs" role="tablist" data-noi18n aria-label="' + esc(tr('tabsA')) + '">' + tab('meals', IC.meals, 'tabMeals') + tab('links', IC.links, 'tabLinks') + tab('saved', IC.saved, 'tabSaved') + '</div>';
    }
    function feed(host, o) {
        o = o || {}; if (!host || !host.querySelector) return false;
        const uid = meId() || '@me';
        if (!feedSt || feedSt.uid !== uid) {
            const el = D.createElement('div'); el.className = 'pp-page pp-feed'; el.setAttribute('data-noi18n', ''); el.setAttribute('data-sfx', 'none');
            const g = D.createElement('div'); g.className = 'pp-page pp-feed pp-feedgrid'; g.setAttribute('data-noi18n', ''); g.setAttribute('data-sfx', 'none');
            feedSt = { id: ++stN, uid, feed: true, el, gridEl: g, p: null, list: [], phase: 'loading', count: null, followers: null, allowed: null, link: myLink(), at: 0 };
        }
        const st = feedSt;
        st.p = personOf(uid, ''); st.kind = o.kind || 'meals'; st.photos = Array.isArray(o.photos) ? o.photos : []; if (st.edit !== !!o.edit) { st.edit = !!o.edit; st.armed = ''; } st.scroller = (host.closest && host.closest('.rm-feed')) || null; st.link = myLink();
        const a = host.querySelector('[data-pp-feed="head"]'), b = host.querySelector('[data-pp-feed="grid"]');
        if (a) a.replaceWith(st.el);
        if (b) b.replaceWith(st.gridEl); else if (st.gridEl.parentNode) st.gridEl.remove();
        paint(st);
        if (Date.now() - st.at > 45000) { st.at = Date.now(); loadMember(st); loadFollow(st); loadKit(st); loadMine().then(() => { st.link = myLink(); paint(st); }); }
        return true;
    }

    /* ---------------- the visitor page (u/index.html) ---------------- */
    let visitorSt = null;
    function portrait(look, sign, lv) {
        try {
            const P = W.LowiPortrait, C = W.LowiCompanionCore; if (!P || !P.svg) return '';
            let g = null; try { g = look && C && C.decode ? C.decode(look) : null; } catch (e) { g = null; }
            return '<span class="cp-form">' + P.svg(g, 'ppv', { sign: sign || '', level: lv || 1 }) + '</span>';
        } catch (e) { return ''; }
    }
    /* o.uid: an old profile link (lowispike.com/#u=<member id>, index.html sends a signed-out visitor here as u/?uid=<id>): the
       server says which page that is (supabase/tx/page_by_uid_20261220.sql), only while the page is on. o.gone: a link that can never
       be looked up (the old #m=<name>). Until the server knows page_by_uid, and whenever it cannot be reached, the visitor gets the
       quiet "This page is private" state of this same page, never a blank page or the old start screen. */
    const UID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    function openVisitor(h, host, o) {
        o = o || {};
        host = host || D.getElementById('ppRoot') || D.body;
        const el = D.createElement('div'); el.className = 'pp-page pp-visitor'; el.setAttribute('data-noi18n', '');
        host.appendChild(el);
        /* a reloaded page starts closed: a history entry of a panel or the See-all window from before the reload counts for nothing */
        try { const hs = W.history.state; if (hs && (hs.pbBox || hs.pbAll)) W.history.replaceState(null, ''); } catch (e) { }
        const st = visitorSt = { uid: '', p: { uid: '', n: '', avatar: '', md: null, sign: '', type: '', lv: 1 }, el, scroller: D.scrollingElement || null, list: [], phase: 'loading', count: null, followers: null, link: link(h), visitor: true, handle: h };
        if (o.gone) { goneNow(st, o.gone === 'missing' ? 'missing' : 'private'); return st; }
        if (o.uid) { paint(st); byUid(st, String(o.uid)); return st; }
        if (why(h) !== 'ok') { st.gone = 'missing'; paint(st); return st; }
        paint(st); loadVisitor(st);
        return st;
    }
    function goneNow(st, k) { st.gone = k; st.phase = 'ready'; paint(st); try { D.title = t(k === 'private' ? 'privT' : 'missT', lang()) + ' · LOWiSPIKE'; } catch (e) { } }
    async function byUid(st, uid) {
        if (!UID_RE.test(uid)) return goneNow(st, 'private');
        let d = null;
        try { d = await anonRpc('page_by_uid', { p_uid: uid.toLowerCase() }); } catch (e) { d = null; }
        const h = d && typeof d === 'object' && d.handle ? norm(d.handle) : '';
        if (!h || why(h) !== 'ok') return goneNow(st, d && d.missing ? 'missing' : 'private');
        st.handle = h; st.link = link(h);
        try { W.history.replaceState(W.history.state, '', W.location.pathname + '?' + h); } catch (e) { }   /* the address is the real page now */
        try { D.dispatchEvent(new W.CustomEvent('lowi:pp-handle', { detail: { handle: h } })); } catch (e) { }
        return loadVisitor(st);
    }
    async function loadVisitor(st) {
        st.phase = 'loading'; paint(st);
        let d = null;
        try { d = await anonRpc('public_page', { p_handle: st.handle }); } catch (e) { d = { error: true }; }
        if (!d || d.error) { st.phase = 'error'; paint(st); return; }
        if (d.missing || d.private) { st.gone = d.private ? 'private' : 'missing'; paint(st); try { D.title = t(d.private ? 'privT' : 'missT', lang()) + ' · LOWiSPIKE'; } catch (e) { } return; }
        const P = PS(), pub = P && P.readPublic ? P.readPublic({ bday: d.bday || '', mbti: d.mbti || '' }) : { s: '', t: '', md: null };
        st.p = { uid: '', n: String(d.name || '').trim() || '@' + st.handle, avatar: /^https:\/\//.test(d.avatar || '') ? d.avatar : '', md: pub.md, sign: pub.s || '', type: pub.t || '', lv: +d.lv || 1 };
        st.comp = portrait(d.look || '', pub.s || '', +d.lv || 1);
        st.followers = whole(d.followers); st.count = whole(d.meals_n);
        st.list = decorate(meals(Array.isArray(d.meals) ? d.meals : [], null, ''));
        st.phase = 'ready'; st.link = link(d.handle || st.handle);
        try { const k = KC(); st.kit = k && d.kit && typeof d.kit === 'object' ? k.clean(d.kit).kit : null; } catch (e) { st.kit = null; }
        try { D.title = t('pageOf', lang(), { n: st.p.n }); } catch (e) { }
        paint(st);
    }
    /* the app's own address next to this page (u/ sits one folder down) */
    function appUrl(h) { try { return new URL('../' + (h ? '?u=' + encodeURIComponent(h) : ''), W.location.href).href; } catch (e) { return '../' + (h ? '?u=' + encodeURIComponent(h) : ''); } }
    /* 20 Dec 2026 (one-door): the visitor page is free to look at. What needs an account opens the ONE sign-up sheet (one-door.js)
       with its own line; closing it leaves the visitor exactly where they were. What they wanted is remembered for the app
       (lowi.follow.after: {h, at, f: follow them, m: open this meal}) only while the sheet is up. */
    function wish(st, w) { try { if (w && st.handle) localStorage.setItem('lowi.follow.after', JSON.stringify(Object.assign({ h: st.handle, at: Date.now() }, w))); else localStorage.removeItem('lowi.follow.after'); } catch (e) { } }
    function door(st, why, w, then) {
        const Dr = W.LowiOneDoor;
        wish(st, w);
        if (!Dr || !Dr.open) { W.location.href = appUrl(st.handle); return; }   /* the sheet is missing: straight to the app, as before */
        Dr.open({ why, n: st.p.n, then, app: appUrl(st.handle), onClose: () => wish(st, null) });
    }
    function visitorFollow(st) { door(st, 'follow', { f: true }, { k: 'person', h: st.handle, follow: true }); }
    /* Emmanuel, 20 Dec 2026: "The link tree is supposed to work, only when a person clicks on the picture to read the recipe as
       well the signup pops up": the meal page opens, and the sheet rises over it. Closing the sheet leaves them on the meal. */
    let recT = 0;
    function recipeDoor(st, m) {
        clearTimeout(recT);
        recT = setTimeout(() => { if (D.querySelector('.lm-page:not(.lm-out), .pp-meal')) door(st, 'recipe', { f: false, m: String(m.id) }, { k: 'person', h: st.handle, meal: String(m.id) }); }, reduced() ? 60 : 520);
    }
    function getStarted() { const st = visitorSt; if (st) door(st, 'start', st.handle && !st.gone ? { f: false } : null, st.handle && !st.gone ? { k: 'person', h: st.handle } : null); else if (W.LowiOneDoor) W.LowiOneDoor.open({ why: 'start' }); }
    /* the meal page's own "Get LOWiSPIKE" bar on the visitor page (meal-detail-core.js lm-cta) is the same door, not a second way in */
    D.addEventListener('click', e => {
        if (!visitorSt) return; const b = e.target && e.target.closest && e.target.closest('[data-lm="get"]'); if (!b || !W.LowiOneDoor) return;
        e.preventDefault(); e.stopPropagation(); door(visitorSt, 'recipe', { f: false }, { k: 'person', h: visitorSt.handle });
    }, true);

    /* ---------------- the app: ?u=handle and a follow asked for on the visitor page ---------------- */
    /* the meal a visitor tapped before they had an account: once their page has loaded, that meal opens (the recipe they came for) */
    function mealWhenReady(uid, id) {
        let n = 0; const tick = () => { const st = pages.find(x => x.uid === uid); if (!st) return; if (st.phase === 'ready') { const i = st.list.findIndex(m => String(m.id) === id); if (i >= 0) openMeal(st, i); return; } if (++n < 40) setTimeout(tick, 250); };
        setTimeout(tick, 300);
    }
    /* 30 Dec 2026: and never while the sign-in page is up: the person's page opened behind it took the field away from someone typing their name */
    function ready() { const c = D.documentElement.classList; if (W.LowiOneDoor && W.LowiOneDoor.isOpen()) return false; return !c.contains('gate-up') && !c.contains('gate-boot') && !c.contains('g1-touring') && !!W.LowiR2 && !!W.LowiR2.sheet && !!meId() && !!X(); }
    function boot() {
        if (D.querySelector('script[data-pp-visitor]') || !D.getElementById('community-chat-bridge')) return;   /* only inside the app shell */
        let h = '';
        try { const u = new URL(W.location.href); h = norm(u.searchParams.get('u') || ''); if (h) { u.searchParams.delete('u'); W.history.replaceState(W.history.state, '', u.pathname + (u.search || '') + u.hash); } } catch (e) { h = ''; }
        /* 30 Dec 2026: ?mypage=1, the link the owner sends to somebody whose page was filled (creator-prep.js): their own "My page" opens, once
           they are signed in. Opened by their tap on that link and by nothing else. */
        let own = false; try { const u = new URL(W.location.href); own = u.searchParams.has('mypage'); if (own) { u.searchParams.delete('mypage'); W.history.replaceState(W.history.state, '', u.pathname + (u.search || '') + u.hash); } } catch (e) { own = false; }
        if (own) { let k = 0; const mine = () => { if (!ready() || !(W.LowiR2.isAccount && W.LowiR2.isAccount()) || !W.LowiPageGuide) { if (++k < 900) setTimeout(mine, 1000); return; } W.LowiPageGuide.open(); }; setTimeout(mine, 1200); return; }
        let want = null; try { want = JSON.parse(localStorage.getItem('lowi.follow.after') || 'null'); } catch (e) { want = null; }
        if (want && !(want.h && Date.now() - (+want.at || 0) < 7 * 864e5)) { try { localStorage.removeItem('lowi.follow.after'); } catch (e) { } want = null; }
        if (!h && !want) return;
        let n = 0;
        const go = async () => {
            if (!ready()) { if (++n < 600) setTimeout(go, 1000); return; }
            const acct = !!(W.LowiR2.isAccount && W.LowiR2.isAccount());   /* they left the sign-in page without an account: they see the page, nobody is followed */
            let d = null; const hh = (want && want.h) || h;
            try { d = await rpc('public_page', { p_handle: hh }); } catch (e) { d = null; }
            if (want) { try { localStorage.removeItem('lowi.follow.after'); } catch (e) { } if (want.f !== false && acct && d && d.uid && W.LowiFollow && W.LowiFollow.follow && String(d.uid) !== meId()) { try { await W.LowiFollow.follow(String(d.uid), d.name || ''); } catch (e) { } } }
            if (d && d.uid) { open(String(d.uid), d.name || '', { from: 'link' }); if (want && want.m) mealWhenReady(String(d.uid), String(want.m)); }
            else if (h) toast(tr(d && d.private ? 'privT' : 'missT'));
        };
        setTimeout(go, 1500);
    }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

    W.LowiProfilePage = { open, openHandle, linkOf, myLink, close, feed, feedTabs, core, shareOf, shareApp, getStarted, _feed: () => feedSt, _pages: () => pages.slice(), _my: () => Object.assign({}, my), feedLinksHTML, kitFor, kitSaved, myMeals, setMine, loadMine, pubToggle, myWeights, openWeight, refreshMe, previewHTML, _visitor: () => visitorSt, brandLight };
    W.LowiProfilePage.pageParts = pageParts;
})(typeof window !== 'undefined' ? window : globalThis);
