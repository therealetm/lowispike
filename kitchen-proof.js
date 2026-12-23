/* LOWiSPIKE weekly kitchen check and weekly essentials, inside the Kitchen (19 Dec 2026). Rules: kitchen-proof-core.js.
   Emmanuel, 19 Dec 2026: "there should be like an annoying kitchen fridge check ... they need to prove that they've bought the
   ingredients ... every week ... take a picture, and based on the date of the picture ... either with the Quittung ... or by taking a
   picture of their grocery. And we need to determine for them all the things that they need to have in their fridge ... so that they
   will always have the essentials at home." And: "nothing enters my home without being scanned. That's how my fridge became a safe place."
   What it does, only inside the Kitchen (fridge-kitchen.js #kgOv; never on Home, no notification of its own):
   - While this week's check is open the Kitchen shows one full-width card first, before the fridge: "Show me this week's shopping",
     Show it now / Not today (back tomorrow). Otherwise one slim row: Weekly essentials 9/15, and the streak of checked weeks.
   - The check: a picture taken now with the camera in the app counts; a picture from the library counts when its own date (EXIF, else the
     file's date) is within the last 7 days, else a kind "older than this week" and nothing is saved. The picture is then read by the
     kitchen's own reader (LowiKitchen.readPhotos: lowi-ai "receipt", or "groceries" for a picture of the shopping), reviewed on the
     kitchen's own "check" page and put into the kitchen's own baskets (no second store). If it cannot be read (offline, an older
     server, the day's allowance used up) the picture still counts and the person taps what they bought.
   - Weekly essentials: the app's fixed list with at home / missing from what is in the kitchen now; one tap puts every missing one on
     the kitchen's own shopping list.
   - Read-only for others (the companion's needs): LowiKitchenProof.last() = time of the last checked week (ms, 0 = never), weeks() =
     checked weeks in a row, status(), reminder() = the one easy action a daily reminder may use. A check and every product it brings
     home fire the existing 'lowi:kitchen' event.
   HONEST LIMIT: a nudge, not proof against cheating (picture dates can be edited). The words on screen never claim more.
   Walks only: window.__lowiProofNow (ms or a function) is the clock. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiKitchenProof) return;
    const C = W.LowiKitchenProofCore; if (!C) return;
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const S = {
        /* 24 Dec 2026, the rooms redesign (Emmanuel: "An 80-year-old person would know how to use it, and an 8-year-old"): the card says
           what it is (one photo a week), what you get (the food lands in your kitchen) and its two buttons say what they do */
        cardT: ['Your weekly shopping photo', 'Dein Einkaufsfoto der Woche', 'Tu foto de la compra de la semana'],
        /* 25 Dec 2026 (tester: "That keeps it a safe place." is not understandable): the benefit in plain words */
        cardP: ['One photo of what you bought this week, and I put the food in your kitchen. Then you always see what you have at home.', 'Ein Foto von deinem Einkauf dieser Woche, und ich räume das Essen in deine Küche. So siehst du immer, was du zu Hause hast.', 'Una foto de lo que compraste esta semana y guardo la comida en tu cocina. Así siempre ves lo que tienes en casa.'],
        now: ['Take the photo', 'Foto machen', 'Hacer la foto'], later: ['Not today', 'Heute nicht', 'Hoy no'],
        rowCheck: ['Weekly shopping photo', 'Einkaufsfoto der Woche', 'Foto de la compra semanal'], rowNow: ['Take it now', 'Jetzt machen', 'Hacerla ahora'], rowDone: ['Done for this week', 'Für diese Woche erledigt', 'Hecha esta semana'],
        essRow: ['Foods to keep at home', 'Das sollte immer da sein', 'Lo que conviene tener en casa'], essVal: ['{a} of {b} are there', '{a} von {b} sind da', 'hay {a} de {b}'],
        laterSaid: ['Okay. I’ll ask again tomorrow.', 'Okay. Ich frag morgen wieder.', 'Vale. Mañana te pregunto otra vez.'],
        ess: ['Foods to keep at home', 'Das sollte immer da sein', 'Lo que conviene tener en casa'], essShort: ['Keep at home', 'Immer da', 'Tener en casa'],
        essAria: ['Foods to keep at home: {a} of {b} are there', 'Das sollte immer da sein: {a} von {b} sind da', 'Lo que conviene tener en casa: hay {a} de {b}'],
        checkAria: ['This week’s kitchen check', 'Küchen-Check dieser Woche', 'Revisión de cocina de esta semana'],
        streakAria: ['{n} weeks checked in a row', '{n} Wochen in Folge gecheckt', '{n} semanas seguidas revisadas'], streakAria1: ['1 week checked', '1 Woche gecheckt', '1 semana revisada'],
        back: ['Back', 'Zurück', 'Atrás'], done: ['Done', 'Fertig', 'Listo'],
        /* the check */
        chT: ['Weekly shopping photo', 'Einkaufsfoto der Woche', 'Foto de la compra semanal'],
        chP: ['Show me what you bought this week. I read the date of the picture, so it has to be from the last 7 days.', 'Zeig mir, was du diese Woche gekauft hast. Ich lese das Datum vom Foto, es muss also aus den letzten 7 Tagen sein.', 'Enséñame lo que compraste esta semana. Leo la fecha de la foto, así que tiene que ser de los últimos 7 días.'],
        whatQ: ['What are you showing?', 'Was zeigst du?', '¿Qué enseñas?'], groc: ['The food', 'Das Essen', 'La comida'], rec: ['The receipt', 'Den Kassenbon', 'El ticket'],
        take: ['Take a picture now', 'Jetzt ein Foto machen', 'Hacer una foto ahora'], pick: ['Choose a picture', 'Foto auswählen', 'Elegir una foto'], pickS: ['From the last 7 days', 'Aus den letzten 7 Tagen', 'De los últimos 7 días'],
        old: ['That picture is older than this week ({d}). Take a new one of this week’s shopping and we’re good.', 'Das Foto ist älter als diese Woche ({d}). Mach ein neues von deinem Einkauf dieser Woche, dann passt es.', 'Esa foto es de antes de esta semana ({d}). Haz una nueva de la compra de esta semana y listo.'],
        nodate: ['I can’t see when that picture was taken. Take one now with the camera, that always counts.', 'Ich sehe nicht, wann das Foto gemacht wurde. Mach jetzt eins mit der Kamera, das zählt immer.', 'No veo cuándo se hizo esa foto. Haz una ahora con la cámara, eso siempre cuenta.'],
        future: ['That picture’s date is in the future, so I can’t use it. Take one now with the camera.', 'Das Datum vom Foto liegt in der Zukunft, das kann ich nicht nehmen. Mach jetzt eins mit der Kamera.', 'La fecha de esa foto está en el futuro, no puedo usarla. Haz una ahora con la cámara.'],
        notpic: ['That is not a picture. Choose a photo or take one now.', 'Das ist kein Foto. Wähl ein Foto oder mach jetzt eins.', 'Eso no es una foto. Elige una foto o haz una ahora.'],
        /* the camera */
        camT: ['Take the picture', 'Mach das Foto', 'Haz la foto'], camG: ['All your groceries in one picture', 'Dein ganzer Einkauf auf einem Foto', 'Toda tu compra en una foto'], camR: ['The whole receipt, flat and sharp', 'Der ganze Kassenbon, flach und scharf', 'El ticket entero, plano y nítido'],
        shutter: ['Take the picture', 'Foto aufnehmen', 'Hacer la foto'], camWait: ['Opening the camera…', 'Kamera wird geöffnet…', 'Abriendo la cámara…'],
        camNo: ['The camera did not open here. Tap below to take the picture with your phone’s camera.', 'Die Kamera ging hier nicht auf. Tipp unten, um das Foto mit der Kamera deines Handys zu machen.', 'La cámara no se abrió aquí. Toca abajo para hacer la foto con la cámara de tu móvil.'],
        camOpen: ['Open the camera', 'Kamera öffnen', 'Abrir la cámara'],
        /* reading */
        busyG: ['Looking at your groceries…', 'Ich schau mir deinen Einkauf an…', 'Mirando tu compra…'], busyR: ['Reading your receipt…', 'Dein Kassenbon wird gelesen…', 'Leyendo tu ticket…'],
        revT: ['Check your shopping', 'Prüf deinen Einkauf', 'Revisa tu compra'], revH: ['This is what I see. Untick what is wrong, then put it in your kitchen.', 'Das sehe ich. Nimm raus, was nicht stimmt, dann ab in deine Küche.', 'Esto es lo que veo. Quita lo que no sea correcto y guárdalo en tu cocina.'],
        /* tap what you bought */
        tkT: ['Your picture counts', 'Dein Foto zählt', 'Tu foto cuenta'],
        tkP: ['I could not read it this time. Tap what you bought and I put it in your kitchen.', 'Ich konnte es diesmal nicht lesen. Tipp an, was du gekauft hast, und ich räum es in deine Küche.', 'Esta vez no pude leerla. Toca lo que compraste y lo guardo en tu cocina.'],
        tkPut: ['Put in my kitchen', 'In meine Küche', 'Guardar en mi cocina'], tkSkip: ['Nothing of these', 'Nichts davon', 'Nada de esto'],
        /* done */
        dnT: ['This week is checked', 'Diese Woche ist gecheckt', 'Esta semana está revisada'],
        dnP: ['{n} foods went into your kitchen. Put them on their shelf.', '{n} Sachen sind in deiner Küche gelandet. Räum sie in ihr Fach.', '{n} alimentos han llegado a tu cocina. Ponlos en su estante.'], dnP1: ['1 food went into your kitchen. Put it on its shelf.', '1 Sache ist in deiner Küche gelandet. Räum sie in ihr Fach.', '1 alimento ha llegado a tu cocina. Ponlo en su estante.'], dnP0: ['Thank you for showing me.', 'Danke fürs Zeigen.', 'Gracias por enseñármelo.'],
        dnNext: ['I’ll ask again on {d}.', 'Ich frag wieder am {d}.', 'Te pregunto otra vez el {d}.'],
        dnEss: ['See the foods to keep at home', 'Ansehen, was immer da sein sollte', 'Ver lo que conviene tener en casa'],
        /* essentials */
        esT: ['Foods to keep at home', 'Das sollte immer da sein', 'Lo que conviene tener en casa'],
        esP: ['With these at home there is always a good meal in your kitchen.', 'Mit diesen Sachen zu Hause gibt es in deiner Küche immer etwas Gutes zu essen.', 'Con esto en casa siempre hay una buena comida en tu cocina.'],
        esHave: ['{a} of {b} at home', '{a} von {b} zu Hause', '{a} de {b} en casa'],
        home: ['At home', 'Zu Hause', 'En casa'], miss: ['Missing', 'Fehlt', 'Falta'], onList: ['On your list', 'Auf deiner Liste', 'En tu lista'],
        addAll: ['Put the {n} missing on my shopping list', 'Die {n} fehlenden auf meine Einkaufsliste', 'Poner los {n} que faltan en mi lista'], addOne: ['Put the missing one on my shopping list', 'Das fehlende auf meine Einkaufsliste', 'Poner el que falta en mi lista'],
        okWord: ['Got it', 'Alles klar', 'Entendido'],
        added: ['{n} on your shopping list', '{n} auf deiner Einkaufsliste', '{n} en tu lista de la compra'],
        allThere: ['Everything is there. You have all you need at home.', 'Alles da. Du hast alles zu Hause, was du brauchst.', 'Está todo. Tienes en casa todo lo que necesitas.'],
        allListed: ['What is missing is on your shopping list.', 'Was fehlt, steht auf deiner Einkaufsliste.', 'Lo que falta está en tu lista de la compra.'],
        esCheck: ['Show this week’s shopping', 'Einkauf der Woche zeigen', 'Enseñar la compra de la semana'],
        esStreak: ['{n} weeks checked in a row', '{n} Wochen in Folge gecheckt', '{n} semanas seguidas revisadas'], esStreak1: ['1 week checked', '1 Woche gecheckt', '1 semana revisada'],
        esFoot: ['Photograph what comes home each week, and you always see what you have at home.', 'Fotografier jede Woche, was nach Hause kommt, dann siehst du immer, was du zu Hause hast.', 'Fotografía cada semana lo que entra en casa y siempre verás lo que tienes en casa.'],
        g_protein: ['Protein', 'Eiweiß', 'Proteína'], g_veg: ['Vegetables', 'Gemüse', 'Verduras'], g_fruit: ['Fruit', 'Obst', 'Fruta'], g_fibre: ['Fibre', 'Ballaststoffe', 'Fibra'], g_fats: ['Healthy fats', 'Gesunde Fette', 'Grasas saludables'], g_basics: ['Basics', 'Basics', 'Básicos'],
        /* the one easy action a daily reminder may use, in the companion's voice */
        remind: ['Shall we look at this week’s shopping together? One picture is enough.', 'Schauen wir uns deinen Einkauf der Woche zusammen an? Ein Foto reicht.', '¿Miramos juntos la compra de esta semana? Con una foto basta.']
    };
    const t = (k, v, l) => { let s = S[k] ? S[k][l == null ? li() : l] || S[k][0] : k; for (const x in v || {}) s = s.split('{' + x + '}').join(v[x]); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const LOC = () => ['en-GB', 'de-DE', 'es-ES'][li()];
    const now = () => { try { const n = W.__lowiProofNow; if (typeof n === 'function') return +n() || Date.now(); if (+n > 0) return +n; } catch (e) { } return Date.now(); };
    const K = () => W.LowiKitchen || null;
    const ov = () => D.getElementById('kgOv');
    const ic = n => { try { const k = K(); return (k && k.icon && k.icon(n)) || ''; } catch (e) { return ''; } };

    /* ---------- state ---------- */
    function load() { let r = null; try { r = localStorage.getItem(C.KEY); } catch (e) { } return C.parse(r); }
    function save(s) { try { localStorage.setItem(C.KEY, JSON.stringify(s)); } catch (e) { } return s; }
    function kitchen() { try { const k = K(); return k && k.state ? k.state() : null; } catch (e) { return null; } }
    function diet() { try { const o = JSON.parse(localStorage.getItem('lowispike.weekshop.v1') || 'null'); return o && Array.isArray(o.diet) ? o.diet : []; } catch (e) { return []; } }
    const rows = () => C.check(kitchen(), diet());
    const status = () => C.status(load(), now());
    const weeks = () => C.weeks(load(), now());
    const last = () => C.last(load());
    function tell(extra) {
        try { const k = kitchen() || {}; const count = ['fridge', 'cab', 'bag'].reduce((a, z) => a + (Array.isArray(k[z]) ? k[z].length : 0), 0);
            W.dispatchEvent(new CustomEvent('lowi:kitchen', { detail: Object.assign({ count, proof: last(), weeks: weeks() }, extra || {}) })); } catch (e) { }
        /* 20 Dec 2026: a proven shop is announced for follow-meals.js ("what they bought"; it shares only when the person's switch is on) */
        try { if (extra && extra.added > 0 && W.document) { const k = kitchen() || {}, K2 = W.LowiKitchen, CAT = (K2 && K2.CAT) || {};
            const items = (Array.isArray(k.bag) ? k.bag : []).map(it => ({ n: it.name || (CAT[it.k] && CAT[it.k].n && CAT[it.k].n[0]) || '', q: it.n > 1 ? it.n : '' })).filter(x => x.n);
            if (items.length) W.document.dispatchEvent(new CustomEvent('lowi:kitchen-proof', { detail: { items } })); } } catch (e) { }
    }
    const catName = k => { try { const k2 = K(); return (k2 && k2.catName && k2.catName(k)) || k; } catch (e) { return k; } };
    const artOf = k => { try { const k2 = K(); return (k2 && k2.artOf && k2.artOf(k)) || ''; } catch (e) { return ''; } };
    const dayName = ts => { try { return new Date(ts).toLocaleDateString(LOC(), { weekday: 'long' }); } catch (e) { return ''; } };
    const dateTxt = ts => { try { return new Date(ts).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };

    /* ---------- in the Kitchen: the card (check open) or the slim row ---------- */
    /* 24 Dec 2026, the rooms redesign: the open check is one card in words (what it is, what you get, two worded buttons); everything
       else is a row in the Kitchen's own list of rows (rowsHTML): the foods to keep at home with "10 of 15 are there", and the weekly
       photo with what is true now (take it now / done, and the weeks in a row in words). No emoji, no bare "12/15", no medal number. */
    const streakTxt = n => n === 1 ? t('esStreak1') : t('esStreak', { n });
    function streakHTML(n) { return n > 0 ? '<span class="kp-streak">' + ic('medal') + '<span>' + esc(streakTxt(n)) + '</span></span>' : ''; }
    function essBtn(c) { return '<button type="button" class="kp-ess kg-rowb" data-kp="ess" aria-label="' + esc(t('essAria', { a: c.have, b: c.all })) + '">' + ic('home') + '<span class="kg-pt">' + esc(t('essRow')) + '</span><small>' + esc(t('essVal', { a: c.have, b: c.all })) + '</small>' + ic('go') + '</button>'; }
    function cardHTML() {
        const st = status(), n = weeks();
        if (st !== 'open') return '';
        return '<section class="kp-card" data-kp-card="open" aria-label="' + esc(t('checkAria')) + '"><div class="kp-ch"><b class="kp-ct">' + esc(t('cardT')) + '</b></div><p class="kp-cp">' + esc(t('cardP')) + '</p>' + streakHTML(n) +
            '<div class="kp-crow"><button type="button" class="kg-btn kp-now" data-kp="check">' + ic('cam') + esc(t('now')) + '</button><button type="button" class="kg-btn kp-later" data-kp="later">' + esc(t('later')) + '</button></div></section>';
    }
    function rowsHTML() {
        const st = status(), c = C.counts(rows()), n = weeks();
        let h = '<div class="kp-strip" data-kp-card="' + st + '">' + essBtn(c);
        if (st === 'later') h += '<button type="button" class="kp-cam kg-rowb" data-kp="check" aria-label="' + esc(t('checkAria')) + '">' + ic('cam') + '<span class="kg-pt">' + esc(t('rowCheck')) + '</span><small>' + esc(t('rowNow')) + '</small>' + ic('go') + '</button>';
        else if (st === 'done') h += '<div class="kp-done-row kg-rowb">' + ic('check') + '<span class="kg-pt">' + esc(t('rowCheck')) + '</span><small>' + esc(t('rowDone')) + (n > 0 ? ' · ' + esc(streakTxt(n)) : '') + '</small></div>';
        return h + '</div>';
    }
    /* after the kitchen painted: mark the open card, so the kitchen gives it room */
    /* after the kitchen painted: tell it how much room the card or the row takes (the widget room gives the kitchen a fixed height) */
    let ro = null;
    function measure(el, box) { try { if (!el.isConnected || !box.isConnected) return; const cs = W.getComputedStyle(box); el.style.setProperty('--kp-h', Math.ceil(box.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0)) + 'px'); } catch (e) { } }
    function painted(el, scene) {
        if (!el) return; const box = scene === 'kitchen' ? el.querySelector('.kp-card, .kp-strip') : null;
        el.classList.toggle('kp-on', !!box);
        try { if (ro) ro.disconnect(); } catch (e) { }
        if (!box) { try { el.style.removeProperty('--kp-h'); } catch (e) { } return; }
        measure(el, box);
        /* the kitchen is moved into its widget after it opened, and the card's lines wrap differently there */
        try { if (W.ResizeObserver) { ro = ro || new W.ResizeObserver(() => { const e2 = ov(), b2 = e2 && e2.querySelector('.kp-card, .kp-strip'); if (b2) measure(e2, b2); }); ro.observe(box); } } catch (e) { }
    }

    /* ---------- the sheets (inside the kitchen's own sheet) ---------- */
    let what = 'groceries', msg = '', sel = {}, doneN = -1, cam = { stream: null, state: '' };
    const head = (title, back) => '<div class="kg-sh-h"><button type="button" class="kg-close kg-bk2" data-kp="' + (back || 'shut') + '" aria-label="' + esc(t('back')) + '">' + ic('back') + '</button><b>' + esc(title) + '</b></div>';
    function essRow(r) {
        const stt = r.have ? 'home' : r.listed ? 'onList' : 'miss';
        return '<li class="kp-it kp-' + stt + '"><span class="kp-art" aria-hidden="true">' + artOf(r.k) + '</span><span class="kp-nm">' + esc(catName(r.k)) + '</span><span class="kp-st">' + (r.have ? ic('check') : '') + esc(t(stt)) + '</span></li>';
    }
    function sheetHTML(kind) {
        if (kind === 'kpcheck') {
            return head(t('chT')) + '<p class="kg-hint">' + esc(t('chP')) + '</p>' +
                '<p class="kg-sub" id="kpWhatQ">' + esc(t('whatQ')) + '</p><div class="kp-what" role="radiogroup" aria-labelledby="kpWhatQ">' +
                [['groceries', 'basket', 'groc'], ['receipt', 'receipt', 'rec']].map(x => '<button type="button" role="radio" aria-checked="' + (what === x[0]) + '" class="kg-chip' + (what === x[0] ? ' on' : '') + '" data-kp="what" data-v="' + x[0] + '">' + ic(x[1]) + esc(t(x[2])) + '</button>').join('') + '</div>' +
                '<p class="kp-msg" role="status">' + esc(msg) + '</p>' +
                '<button type="button" class="kg-big kg-pri" data-kp="cam">' + ic('cam') + '<span>' + esc(t('take')) + '</span></button>' +
                '<label class="kg-big kp-pick"><input type="file" accept="image/*" hidden data-kp-file="library">' + ic('photo') + '<span>' + esc(t('pick')) + '<small>' + esc(t('pickS')) + '</small></span></label>';
        }
        if (kind === 'kpcam') {
            return head(t('camT'), 'tocheck') + '<p class="kg-hint">' + esc(t(what === 'receipt' ? 'camR' : 'camG')) + '</p>' +
                '<div class="kp-view"><video class="kp-video" playsinline muted autoplay></video><p class="kp-camst" role="status">' + esc(t('camWait')) + '</p></div>' +
                '<button type="button" class="kp-shut" data-kp="shoot" aria-label="' + esc(t('shutter')) + '" disabled><i aria-hidden="true"></i></button>' +
                '<label class="kg-big kg-pri kp-camfile" hidden><input type="file" accept="image/*" capture="environment" hidden data-kp-file="camera">' + ic('cam') + '<span>' + esc(t('camOpen')) + '</span></label>';
        }
        if (kind === 'kptick') {
            const rs = rows().filter(r => !r.have);
            const list = rs.length ? rs : rows();
            return head(t('tkT')) + '<p class="kg-hint">' + esc(t('tkP')) + '</p><div class="kp-tick">' +
                list.map(r => '<button type="button" class="kp-tk' + (sel[r.buy] ? ' on' : '') + '" role="checkbox" aria-checked="' + (!!sel[r.buy]) + '" data-kp="tick" data-k="' + esc(r.buy) + '"><span class="kp-art" aria-hidden="true">' + artOf(r.buy) + '</span><span>' + esc(catName(r.buy)) + '</span></button>').join('') + '</div>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kp="tickput">' + esc(t('tkPut')) + '</button><button type="button" class="kg-btn kg-wide" data-kp="tickskip">' + esc(t('tkSkip')) + '</button>';
        }
        if (kind === 'kpdone') {
            const n = weeks(), s = load();
            return head(t('dnT')) + '<div class="kp-done"><div class="kp-medal" aria-hidden="true">' + ic('check') + '</div>' +
                '<p class="kp-dl">' + esc(n === 1 ? t('esStreak1') : t('esStreak', { n })) + '</p><p class="kg-hint">' + esc(doneN > 1 ? t('dnP', { n: doneN }) : doneN === 1 ? t('dnP1') : t('dnP0')) + ' ' + esc(t('dnNext', { d: dayName(C.nextAt(s, now())) })) + '</p></div>' +
                '<button type="button" class="kg-btn kg-pri kg-wide" data-kp="ess">' + esc(t('dnEss')) + '</button><button type="button" class="kg-btn kg-wide" data-kp="shut">' + esc(t('done')) + '</button>';
        }
        if (kind === 'kpess') {
            const rs = rows(), c = C.counts(rs), buy = C.toBuy(rs), st = status(), n = weeks();
            let h = head(t('esT')) + '<p class="kg-hint">' + esc(t('esP')) + '</p><p class="kp-sum"><b>' + esc(t('esHave', { a: c.have, b: c.all })) + '</b>' + (n > 0 ? '<span>' + esc(n === 1 ? t('esStreak1') : t('esStreak', { n })) + '</span>' : '') + '</p>';
            h += buy.length ? '<button type="button" class="kg-btn kg-pri kg-wide kp-add" data-kp="addall">' + ic('list') + esc(buy.length === 1 ? t('addOne') : t('addAll', { n: buy.length })) + '</button>'
                : '<p class="kp-ok" role="status">' + esc(c.missing ? t('allListed') : t('allThere')) + '</p>';
            for (const g of C.GROUPS) { const gr = rs.filter(r => r.g === g); if (gr.length) h += '<p class="kg-sub">' + esc(t('g_' + g)) + '</p><ul class="kp-list">' + gr.map(essRow).join('') + '</ul>'; }
            if (st !== 'done') h += '<button type="button" class="kg-btn kg-wide" data-kp="check">' + ic('cam') + esc(t('esCheck')) + '</button>';
            return h + '<p class="kg-hint kg-small kp-foot">' + esc(t('esFoot')) + '</p>';
        }
        return '';
    }
    function open(kind) { const k = K(); if (!k || !k.sheet) return false; return k.sheet(kind); }
    function shutSheet() { const k = K(); if (k && k.sheet) k.sheet(''); }

    /* ---------- the camera ---------- */
    function camStop() { const s = cam.stream; cam.stream = null; cam.state = ''; if (s) try { s.getTracks().forEach(x => x.stop()); } catch (e) { } }
    function camFallback(sh) {
        camStop(); if (!sh || !sh.isConnected) return;
        const v = sh.querySelector('.kp-view'), b = sh.querySelector('.kp-shut'), f = sh.querySelector('.kp-camfile'), stt = sh.querySelector('.kp-camst');
        if (v) v.classList.add('kp-nocam'); if (stt) stt.textContent = t('camNo'); if (b) b.hidden = true; if (f) f.hidden = false;
    }
    function camStart(sh) {
        camStop(); cam.state = 'wait';
        const md = navigator.mediaDevices;
        if (!md || !md.getUserMedia) { camFallback(sh); return; }
        let p; try { p = md.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); } catch (e) { camFallback(sh); return; }
        Promise.resolve(p).then(stream => {
            const v = sh.querySelector('.kp-video');
            if (!sh.isConnected || !v || cam.state !== 'wait') { try { stream.getTracks().forEach(x => x.stop()); } catch (e) { } return; }
            cam.stream = stream; cam.state = 'live'; v.srcObject = stream;
            const ready = () => { const b = sh.querySelector('.kp-shut'), stt = sh.querySelector('.kp-camst'); if (b) b.disabled = false; if (stt) stt.textContent = ''; };
            v.addEventListener('loadedmetadata', ready, { once: true }); try { const pl = v.play(); if (pl && pl.catch) pl.catch(() => { }); } catch (e) { }
            if (v.readyState >= 1) ready();
        }).catch(() => camFallback(sh));
    }
    function shoot() {
        const el = ov(), v = el && el.querySelector('.kp-video'); if (!v || !v.videoWidth) return;
        try {
            const k = Math.min(1, 1800 / Math.max(v.videoWidth, v.videoHeight)), c = D.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
            c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
            c.toBlob(b => { camStop(); if (b) accept(b, { how: 'camera' }); else { msg = t('nodate'); open('kpcheck'); } }, 'image/jpeg', 0.85);
        } catch (e) { camFallback(el.querySelector('.kg-sheet')); }
    }

    /* ---------- a picture arrives ---------- */
    function readHead(file) {
        return new Promise(res => {
            try { const fr = new FileReader(); fr.onload = () => res(new Uint8Array(fr.result || 0)); fr.onerror = () => res(new Uint8Array(0)); fr.readAsArrayBuffer(file.slice(0, 262144)); } catch (e) { res(new Uint8Array(0)); }
        });
    }
    async function onFile(file, how) {
        if (!file) return;
        if (file.type && !/^image\//.test(file.type)) { msg = t('notpic'); open('kpcheck'); return; }
        const exif = C.exifDate(await readHead(file));
        const j = C.judge({ how, exif, lastModified: file.lastModified }, now());
        if (!j.ok) { msg = t(j.why === 'old' ? 'old' : j.why === 'future' ? 'future' : 'nodate', { d: dateTxt(j.date) }); open('kpcheck'); return; }
        accept(file, { how });
    }
    /* a fresh picture: this week is checked, then the kitchen reads what was bought */
    function accept(file, o) {
        msg = ''; doneN = -1;
        save(C.prove(load(), now(), o.how, what, 0)); tell({ checked: true });
        const k = K(), put = n => { doneN = n; save(C.setCount(load(), n)); if (k.listDropHave) k.listDropHave(); tell({ added: n }); open('kpdone'); };
        const fail = () => { sel = {}; open('kptick'); };
        if (!k || !k.readPhotos || !k.readPhotos([file], { action: what === 'receipt' ? 'receipt' : 'groceries', busy: t(what === 'receipt' ? 'busyR' : 'busyG'), title: t('revT'), hint: what === 'receipt' ? '' : t('revH'), onFail: fail, onPut: put })) fail();
    }

    /* ---------- taps ---------- */
    function sheetMounted(kind, sh) {
        if (kind === 'kpcam') camStart(sh);
        /* inside the widget room the page scrolls: bring the page that just opened into view */
        try { if (ov() && ov().hasAttribute('data-w3emb') && sh.scrollIntoView) sh.scrollIntoView({ block: 'nearest' }); } catch (e) { }
        sh.querySelectorAll('[data-kp-file]').forEach(fi => fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; const how = fi.getAttribute('data-kp-file') === 'camera' ? 'camera' : 'library'; if (f) onFile(f, how); }));
    }
    /* the kitchen opens another sheet, closes its sheet or closes itself: the camera goes off */
    function sheetChange(kind) { if (kind !== 'kpcam') camStop(); const el = ov(); if (el) el.classList.toggle('kp-sheet', !!kind); }
    function onClick(e) {
        const el = ov(); if (!el || !e.target || !e.target.closest) return;
        const b = e.target.closest('[data-kp]'); if (!b || !el.contains(b)) return;
        const a = b.getAttribute('data-kp'), k = K();
        if (a === 'check') { msg = ''; open('kpcheck'); return; }
        if (a === 'later') { save(C.putOff(load(), now())); if (k) { k.repaint(); k.say(t('laterSaid')); } return; }
        if (a === 'ess') { open('kpess'); return; }
        if (a === 'shut') { shutSheet(); if (k) k.repaint(); return; }
        if (a === 'tocheck') { camStop(); open('kpcheck'); return; }
        if (a === 'what') { what = b.getAttribute('data-v') === 'receipt' ? 'receipt' : 'groceries'; open('kpcheck'); return; }
        if (a === 'cam') { msg = ''; open('kpcam'); return; }
        if (a === 'shoot') { shoot(); return; }
        if (a === 'tick') { const key = b.getAttribute('data-k'); if (sel[key]) delete sel[key]; else sel[key] = 1; b.classList.toggle('on', !!sel[key]); b.setAttribute('aria-checked', String(!!sel[key])); return; }
        if (a === 'tickput' || a === 'tickskip') { const keys = a === 'tickput' ? Object.keys(sel) : []; sel = {}; const n = k && keys.length ? k.putKeys(keys) : 0; doneN = n; save(C.setCount(load(), n)); if (n) { if (k.listDropHave) k.listDropHave(); tell({ added: n }); } open('kpdone'); return; }
        if (a === 'addall') { const n = k ? k.listAddKeys(C.toBuy(rows())) : 0; open('kpess'); if (k && n) k.say(t('added', { n })); return; }
    }
    try { D.addEventListener('click', onClick); } catch (e) { }

    /* the one easy action a daily reminder may point to (null while there is nothing to ask). Read-only: it sends nothing itself. */
    function reminder() {
        if (status() !== 'open') return null;
        return { id: 'kitchen-check', line: { en: t('remind', null, 0), de: t('remind', null, 1), es: t('remind', null, 2) }, open: () => { const k = K(); if (!k || !k.open) return false; k.open(); msg = ''; return open('kpcheck'); } };
    }
    W.LowiKitchenProof = { last, weeks, status, essentials: rows, reminder, cardHTML, rowsHTML, painted, sheetHTML, sheetMounted, sheetChange, openCheck: () => { msg = ''; return open('kpcheck'); }, openEssentials: () => open('kpess'), _onFile: onFile, _now: now };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
