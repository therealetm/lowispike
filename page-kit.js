/* page-kit.js, 24 Dec 2026: the creator page's moving parts (DECISIONS.md "the creator page: links, social, codes, contact,
   Impressum"; rules and drawing: page-kit-core.js; server: supabase/tx/page_kit_20261224.sql; the page itself: profile-page.js).
   Emmanuel, 24 Dec 2026: "I want it to be a link tree alternative for food creators ... there was no place to be able to add our own
   Impressum." And: "Please don't just add features. Always have a design process behind." / "I dislike manual work."
   - on every person page (app and visitor page u/): the Meals | Links tabs; a tap on a code copies it and the chip says "Copied";
     "Show all N links" opens the list in place; "Impressum" in the footer opens the Impressum page (one Back);
   - for me: the editor "My page" (LowiPageKit.edit()): About you, Your links, Social, Discount codes, Contact, Impressum, ONE Save.
     Ways in: the row on Edit profile (rowHTML), the prompt on my own empty page, my More page, "Edit my links" on the Links tab.
   While the server part is not there yet (page_kit_me unknown) the ways in stay hidden and nothing else changes.
   No XP is paid here. No health data is read or shown here.
   API: LowiPageKit.edit(o) · rowHTML() · legal(kit, name, from) · status() · TX (the editor's words, also read by the test). */
(function (root) {
    'use strict';
    /* ---- the editor's words (EN / DE / ES) ---- */
    const TX = {
        title: ['My page', 'Meine Seite', 'Mi página'],
        sub: ['What people see under your name.', 'Was Leute unter deinem Namen sehen.', 'Lo que la gente ve bajo tu nombre.'],
        privNote: ['Your page is private. People see this once you share your page.', 'Deine Seite ist privat. Andere sehen das, sobald du deine Seite teilst.', 'Tu página es privada. Los demás lo verán cuando compartas tu página.'],
        loading: ['Loading…', 'Lädt…', 'Cargando…'],
        soon: ['This part is coming in a moment. Please try again later.', 'Dieser Teil kommt gleich. Bitte versuch es später noch einmal.', 'Esta parte llega enseguida. Inténtalo más tarde.'],
        loadErr: ['Couldn’t load your page. Check your connection and try again.', 'Deine Seite konnte nicht laden. Prüf deine Verbindung und versuch es noch einmal.', 'No se pudo cargar tu página. Revisa tu conexión e inténtalo de nuevo.'],
        signIn: ['Sign in to do that', 'Melde dich dafür an', 'Inicia sesión para hacerlo'],
        save: ['Save', 'Speichern', 'Guardar'],
        saving: ['Saving…', 'Speichert…', 'Guardando…'],
        saved: ['Saved', 'Gespeichert', 'Guardado'],
        notSaved: ['Not saved. Try again in a moment.', 'Nicht gespeichert. Versuch es gleich noch einmal.', 'No se guardó. Inténtalo de nuevo en un momento.'],
        fix: ['Please check the marked fields.', 'Bitte prüf die markierten Felder.', 'Revisa los campos marcados.'],
        leaveT: ['Leave without saving?', 'Ohne Speichern verlassen?', '¿Salir sin guardar?'],
        leaveS: ['Your changes will be lost.', 'Deine Änderungen gehen verloren.', 'Se perderán tus cambios.'],
        keep: ['Keep editing', 'Weiter bearbeiten', 'Seguir editando'],
        leave: ['Leave', 'Verlassen', 'Salir'],
        optional: ['optional', 'optional', 'opcional'],
        /* About you */
        bioH: ['About you', 'Über dich', 'Sobre ti'],
        bioS: ['One or two sentences. Who are you, what do you cook?', 'Ein oder zwei Sätze. Wer bist du, was kochst du?', 'Una o dos frases. ¿Quién eres, qué cocinas?'],
        bioP: ['e.g. Low-carb dinners in 20 minutes', 'z. B. Low-Carb-Abendessen in 20 Minuten', 'p. ej. Cenas bajas en carbohidratos en 20 minutos'],
        /* links */
        linksH: ['Your links', 'Deine Links', 'Tus enlaces'],
        linksS: ['Shop, newsletter, podcast, anything. One link sits on top of your page, all of them under “Links”.', 'Shop, Newsletter, Podcast, alles. Ein Link steht oben auf deiner Seite, alle unter „Links“.', 'Tienda, boletín, pódcast, lo que quieras. Un enlace va arriba en tu página, todos en «Enlaces».'],
        paste: ['Paste a link', 'Link einfügen', 'Pega un enlace'],
        pasteP: ['e.g. instagram.com/yourname', 'z. B. instagram.com/deinname', 'p. ej. instagram.com/tunombre'],
        add: ['Add', 'Hinzufügen', 'Añadir'],
        linksFull: ['You have 24 links. Remove one to add another.', 'Du hast 24 Links. Entferne einen, um einen neuen hinzuzufügen.', 'Tienes 24 enlaces. Quita uno para añadir otro.'],
        up: ['Move {t} up', '{t} nach oben', 'Subir {t}'],
        down: ['Move {t} down', '{t} nach unten', 'Bajar {t}'],
        editL: ['Edit {t}', '{t} bearbeiten', 'Editar {t}'],
        lTitle: ['Title', 'Titel', 'Título'],
        lSub: ['Second line', 'Zweite Zeile', 'Segunda línea'],
        lSubP: ['e.g. Podcast · every Friday', 'z. B. Podcast · jeden Freitag', 'p. ej. Pódcast · cada viernes'],
        lUrl: ['Link', 'Link', 'Enlace'],
        lPic: ['Picture', 'Bild', 'Imagen'],
        picAuto: ['Icon', 'Symbol', 'Icono'],
        picMeal: ['Use this meal photo', 'Dieses Essensfoto nehmen', 'Usar esta foto de comida'],
        lKind: ['What is it?', 'Was ist es?', '¿Qué es?'],
        kAuto: ['Just a link', 'Einfach ein Link', 'Solo un enlace'],
        kShop: ['Shop', 'Shop', 'Tienda'],
        kNews: ['Newsletter', 'Newsletter', 'Boletín'],
        kPodcast: ['Podcast', 'Podcast', 'Pódcast'],
        feat: ['Pin to the top', 'Oben anheften', 'Fijar arriba'],
        featS: ['It stays in view above your meals. Without a pin, your first link is on top.', 'Er bleibt über deinem Essen sichtbar. Ohne Anheften steht dein erster Link oben.', 'Se queda a la vista sobre tus comidas. Sin fijar, tu primer enlace va arriba.'],
        adSw: ['This is advertising', 'Das ist Werbung', 'Esto es publicidad'],
        adS: ['Shows “Ad”. Needed when you earn money with the link.', 'Zeigt „Anzeige“. Nötig, wenn du mit dem Link Geld verdienst.', 'Muestra «Anuncio». Necesario si ganas dinero con el enlace.'],
        remove: ['Remove', 'Entfernen', 'Quitar'],
        done: ['Done', 'Fertig', 'Listo'],
        /* social */
        socH: ['Social', 'Social Media', 'Redes'],
        socS: ['Type @name or paste a link. They show as a row of icons.', 'Tippe @name oder füge einen Link ein. Sie erscheinen als Reihe von Symbolen.', 'Escribe @nombre o pega un enlace. Se muestran como una fila de iconos.'],
        socP: ['@name or link', '@name oder Link', '@nombre o enlace'],
        webP: ['yourwebsite.com', 'deinewebsite.de', 'tuweb.com'],
        socMore: ['More networks', 'Mehr Netzwerke', 'Más redes'],
        /* codes */
        codesH: ['Discount codes', 'Rabattcodes', 'Códigos de descuento'],
        codesS: ['People tap a code to copy it.', 'Leute tippen auf einen Code, um ihn zu kopieren.', 'La gente toca un código para copiarlo.'],
        cBrand: ['Brand', 'Marke', 'Marca'],
        cCode: ['Code', 'Code', 'Código'],
        cNote: ['What they get', 'Was man bekommt', 'Qué reciben'],
        cNoteP: ['e.g. 10 % off', 'z. B. 10 % Rabatt', 'p. ej. 10 % de descuento'],
        cUrl: ['Link to the shop', 'Link zum Shop', 'Enlace a la tienda'],
        addCode: ['Add a code', 'Code hinzufügen', 'Añadir un código'],
        codeN: ['Code {n}', 'Code {n}', 'Código {n}'],
        /* contact */
        conH: ['Contact', 'Kontakt', 'Contacto'],
        conS: ['Where brands and readers can write to you.', 'Wohin dir Marken und Leser schreiben können.', 'Donde las marcas y los lectores pueden escribirte.'],
        email: ['E-mail', 'E-Mail', 'Correo'],
        emailP: ['you@example.com', 'du@example.com', 'tu@example.com'],
        showMail: ['Show my e-mail under my name', 'Meine E-Mail unter meinem Namen zeigen', 'Mostrar mi correo bajo mi nombre'],
        showMailS: ['Off: people see a “Contact” button instead.', 'Aus: Leute sehen stattdessen einen „Kontakt“-Knopf.', 'Desactivado: la gente ve un botón «Contacto».'],
        /* Impressum */
        lgH: ['Impressum', 'Impressum', 'Aviso legal (Impressum)'],
        lgS: ['If you earn money with your page and live in Germany, Austria or Switzerland you must show who you are. Fill this in once.',
            'Wenn du mit deiner Seite Geld verdienst und in Deutschland, Österreich oder der Schweiz lebst, musst du zeigen, wer du bist. Füll das einmal aus.',
            'Si ganas dinero con tu página y vives en Alemania, Austria o Suiza, debes mostrar quién eres. Rellénalo una vez.'],
        lgNo: ['This is not legal advice. If you are unsure, ask a lawyer.', 'Das ist keine Rechtsberatung. Wenn du unsicher bist, frag eine Anwältin oder einen Anwalt.', 'Esto no es asesoría legal. Si tienes dudas, consulta a un abogado.'],
        lgQ: ['How do you want to show it?', 'Wie möchtest du es zeigen?', '¿Cómo quieres mostrarlo?'],
        mForm: ['Fill in the form', 'Formular ausfüllen', 'Rellenar el formulario'],
        mFormS: ['We build the page for you.', 'Wir bauen die Seite für dich.', 'Creamos la página por ti.'],
        mLink: ['I already have one', 'Ich habe schon eins', 'Ya tengo uno'],
        mLinkS: ['Paste its link.', 'Füge den Link ein.', 'Pega su enlace.'],
        mNone: ['None', 'Keins', 'Ninguno'],
        mNoneS: ['I don’t need one.', 'Ich brauche keins.', 'No lo necesito.'],
        gUrl: ['Link to your Impressum', 'Link zu deinem Impressum', 'Enlace a tu aviso legal'],
        gUrlP: ['https://…', 'https://…', 'https://…'],
        gName: ['Your real first and last name', 'Dein echter Vor- und Nachname', 'Tu nombre y apellido reales'],
        gStage: ['Stage name', 'Künstlername', 'Nombre artístico'],
        gBiz: ['I act as a business', 'Ich handle geschäftsmäßig', 'Actúo como negocio'],
        gBizS: ['Prints “Commercial provider”.', 'Druckt „Geschäftsmäßiger Anbieter“.', 'Imprime «Proveedor comercial».'],
        gCo: ['c/o (address service)', 'c/o (Adress-Service)', 'c/o (servicio de dirección)'],
        gCoS: ['An address service is allowed and keeps your home address private.', 'Ein Adress-Service ist erlaubt und hält deine Wohnadresse privat.', 'Un servicio de dirección está permitido y mantiene privada tu dirección.'],
        gCoP: ['e.g. Address Service · 12345', 'z. B. Adress-Service · 12345', 'p. ej. Servicio de dirección · 12345'],
        gStreet: ['Street and number', 'Straße und Hausnummer', 'Calle y número'],
        gZip: ['Postcode', 'PLZ', 'Código postal'],
        gCity: ['City', 'Ort', 'Ciudad'],
        gCountry: ['Country', 'Land', 'País'],
        gMail: ['E-mail for the Impressum', 'E-Mail fürs Impressum', 'Correo para el aviso legal'],
        gMailShow: ['Show my e-mail on the Impressum', 'Meine E-Mail im Impressum zeigen', 'Mostrar mi correo en el aviso legal'],
        gPhone: ['Phone', 'Telefon', 'Teléfono'],
        gVatH: ['VAT', 'Umsatzsteuer', 'IVA'],
        gVat: ['VAT ID', 'Umsatzsteuer-ID', 'NIF-IVA'],
        gVatP: ['e.g. DE123456789', 'z. B. DE123456789', 'p. ej. DE123456789'],
        gSmall: ['I am a small business (§ 19 UStG)', 'Ich bin Kleinunternehmer (§ 19 UStG)', 'Soy pequeño empresario (§ 19 UStG)'],
        gSmallS: ['Prints: no VAT is charged.', 'Druckt: Es wird keine Umsatzsteuer berechnet.', 'Imprime: no se cobra IVA.'],
        gResp: ['Responsible for the content', 'Verantwortlich für den Inhalt', 'Responsable del contenido'],
        gRespP: ['Usually your own name', 'Meist dein eigener Name', 'Normalmente tu propio nombre'],
        gPriv: ['Link to your privacy policy', 'Link zu deiner Datenschutzerklärung', 'Enlace a tu política de privacidad'],
        preview: ['See my Impressum', 'Mein Impressum ansehen', 'Ver mi aviso legal'],
        /* warnings (advice, never a refusal) */
        wReach: ['An Impressum needs a fast way to reach you. Without your e-mail people cannot write to you yet.', 'Ein Impressum braucht einen schnellen Weg, dich zu erreichen. Ohne deine E-Mail kann dir noch niemand schreiben.', 'Un aviso legal necesita una forma rápida de contactarte. Sin tu correo nadie puede escribirte todavía.'],
        wVat: ['You gave a VAT ID, so the small-business line is not printed.', 'Du hast eine Umsatzsteuer-ID angegeben, deshalb wird der Kleinunternehmer-Satz nicht gedruckt.', 'Diste un NIF-IVA, así que no se imprime la línea de pequeño empresario.'],
        wAd: ['A shop link is usually advertising. Switch “This is advertising” on for it.', 'Ein Shop-Link ist meist Werbung. Schalte dafür „Das ist Werbung“ ein.', 'Un enlace de tienda suele ser publicidad. Activa «Esto es publicidad».'],
        /* errors, next to the field */
        e_url: ['This is not a link we can use. It must be a web address like https://example.com', 'Das ist kein Link, den wir nehmen können. Es muss eine Webadresse sein wie https://example.com', 'No es un enlace válido. Debe ser una dirección web como https://example.com'],
        e_mail: ['This does not look like an e-mail address.', 'Das sieht nicht wie eine E-Mail-Adresse aus.', 'No parece una dirección de correo.'],
        e_need: ['Please fill this in.', 'Bitte füll das aus.', 'Rellena este campo.'],
        e_long: ['That is too long. Please shorten it.', 'Das ist zu lang. Bitte kürze es.', 'Es demasiado largo. Acórtalo.'],
        e_many: ['Too many. Please remove some.', 'Zu viele. Bitte entferne ein paar.', 'Demasiados. Quita algunos.'],
        e_photo: ['Please pick one of your own meal photos.', 'Bitte wähl eines deiner eigenen Essensfotos.', 'Elige una de tus propias fotos de comida.'],
        e_other: ['Something here is not right. Please check it.', 'Hier stimmt etwas nicht. Bitte prüf es.', 'Algo no está bien aquí. Revísalo.'],
        e_notallowed: ['Your account cannot have a public page.', 'Dein Konto kann keine öffentliche Seite haben.', 'Tu cuenta no puede tener una página pública.']
    };
    if (typeof module === 'object' && module.exports) { module.exports = { TX }; return; }

    const W = root, D = W.document, K = W.LowiPageKitCore;
    if (!D || !K || W.LowiPageKit) return;
    const esc = K.esc, IC = K.IC;
    const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || ''; } catch (e) { } return K.li(l || D.documentElement.lang || (W.navigator && W.navigator.language) || 'en'); };
    const tr = (k, v) => K.t(k, lang(), v, TX);
    const tc = (k, v) => K.t(k, lang(), v);
    const reduced = () => { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    function toast(m) {
        try { if (W.LowiR2 && W.LowiR2.toast) { W.LowiR2.toast(m); return; } } catch (e) { }
        let el = D.getElementById('ppToast');
        if (!el) { el = D.createElement('div'); el.id = 'ppToast'; el.className = 'pp-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); D.body.appendChild(el); }
        el.textContent = m; el.classList.add('on'); clearTimeout(el.__t); el.__t = setTimeout(() => el.classList.remove('on'), 2200);
    }
    const X = () => W.LOWI_CLOUD_X || null;
    const meId = () => { try { const x = X(); return String((x && x.state && x.state().uid) || ''); } catch (e) { return ''; } };
    const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function rpc(name, args) { const x = X(); if (!x || !x.client || !meId()) throw new Error('auth'); const sb = await within(x.client(), 8000); const r = await within(sb.rpc(name, args || {}), 12000); if (r.error) throw r.error; return r.data; }
    const missingFn = e => !!e && (/PGRST202|42883/.test(String(e.code || '')) || /could not find the function|does not exist/i.test(String(e.message || '')));
    let server = 'unknown';   /* 'yes' | 'no' (the server part is not there yet) | 'unknown' */
    function status(s) { if (s) server = s; return server; }

    /* ---------------- on the page: copy a code, show all links, the Impressum ---------------- */
    function copyText(s, done) {
        try { if (W.navigator.clipboard && W.navigator.clipboard.writeText) { W.navigator.clipboard.writeText(s).then(done, () => old(s, done)); return; } } catch (e) { }
        old(s, done);
    }
    function old(s, done) { try { const a = D.createElement('textarea'); a.value = s; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; D.body.appendChild(a); a.select(); D.execCommand('copy'); a.remove(); done(); } catch (e) { } }
    function copied(b) {
        const label = b.getAttribute('aria-label') || '';
        b.classList.add('is-copied'); const i = b.querySelector('i'); if (i) i.innerHTML = IC.check;
        const say = b.querySelector('b'), was = say ? say.textContent : ''; if (say) say.textContent = tc('copied');
        b.setAttribute('aria-label', tc('copied'));
        let live = D.getElementById('pkLive'); if (!live) { live = D.createElement('div'); live.id = 'pkLive'; live.className = 'pk-live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); D.body.appendChild(live); }
        live.textContent = tc('copied');
        clearTimeout(b.__t); b.__t = setTimeout(() => { b.classList.remove('is-copied'); if (i) i.innerHTML = IC.copy; if (say) say.textContent = was; b.setAttribute('aria-label', label); live.textContent = ''; }, 1800);
    }
    /* the Impressum page. In the app: a LowiR2 page (its Back top left). On the visitor page: its own full page with one Back; the
       phone's Back closes it too (one history step). */
    let legalOv = null;
    function legal(kit, name, from) {
        const html = K.legalHTML(kit, { l: lang(), name, back: !(W.LowiR2 && W.LowiR2.sheet) });
        if (!html) return null;
        const R = W.LowiR2;
        if (R && R.sheet) {
            const ov = R.sheet('<div class="pk-legalpage" data-noi18n data-sfx="none">' + html + '</div>', { cls: 'pk-legal-ov pp-more-ov' });
            try { ov.setAttribute('data-rda', 'skip'); ov.querySelector('.r2-sh').setAttribute('aria-label', tc('imprint')); } catch (e) { }
            return ov;
        }
        if (legalOv) return legalOv;
        const ov = legalOv = D.createElement('div'); ov.className = 'pk-legal-full' + (reduced() ? '' : ' pk-in'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tc('imprint')); ov.setAttribute('data-noi18n', '');
        ov.innerHTML = '<div class="pk-legalpage">' + html + '</div>';
        let pushed = false;
        try { W.history.pushState({ pkLegal: 1 }, ''); pushed = true; } catch (e) { }
        const shut = () => { if (legalOv !== ov) return; legalOv = null; W.removeEventListener('popstate', shut); D.removeEventListener('keydown', key, true); ov.remove(); D.documentElement.classList.remove('pk-legal-open'); try { if (from && from.isConnected) from.focus(); } catch (e) { } };
        const back = () => { if (pushed) { try { W.history.back(); return; } catch (e) { } } shut(); };
        const key = e => { if (e.key === 'Escape') { e.preventDefault(); back(); } };
        W.addEventListener('popstate', shut); D.addEventListener('keydown', key, true);
        ov.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-pk="legal-back"]')) { e.preventDefault(); back(); } });
        D.body.appendChild(ov); D.documentElement.classList.add('pk-legal-open');
        try { ov.querySelector('.pk-lback').focus(); } catch (e) { }
        return ov;
    }
    D.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-pk]'); if (!b) return;
        const a = b.getAttribute('data-pk');
        if (a === 'code') { e.preventDefault(); const c = b.getAttribute('data-code') || ''; if (c) copyText(c, () => copied(b)); return; }
        if (a === 'edit') { e.preventDefault(); e.stopPropagation(); edit(); return; }
        const PP = W.LowiProfilePage, ctx = PP && PP.kitFor ? PP.kitFor(b) : null;
        if (a === 'all') { e.preventDefault(); if (ctx && ctx.toggle) ctx.toggle(); return; }
        if (a === 'tab') { e.preventDefault(); if (ctx && ctx.tab) ctx.tab(b.getAttribute('data-k')); return; }
        if (a === 'legal') { e.preventDefault(); if (ctx) legal(ctx.kit, ctx.name, b); return; }
    });

    /* ---------------- the editor ---------------- */
    let ed = null;   /* {ov, d (the draft), dirty, on, errors, openSoc} */
    const FIRST_SOC = ['instagram', 'tiktok', 'youtube', 'website'];
    function draftOf(kit) {
        const k = K.clean(kit).kit, g = k.legal || {}, c = k.contact || {}, soc = {};
        for (const s of K.SOCIAL) soc[s] = k.social && k.social[s] ? K.socialShow(s, k.social[s]) : '';
        return { bio: k.bio || '', links: (k.links || []).map(x => Object.assign({ s: '', k: '', ad: false, f: false, m: '' }, x)), social: soc, email: c.email || '', show: !!c.show, form: !!c.form,
            codes: (k.codes || []).map(x => Object.assign({ note: '', u: '' }, x)),
            legal: { mode: g.mode || 'none', name: g.name || '', stage: g.stage || '', biz: !!g.biz, co: g.co || '', street: g.street || '', zip: g.zip || '', city: g.city || '', country: g.country || '', email: g.email || '',
                email_show: g.email_show !== false, phone: g.phone || '', vat: g.vat || '', small: !!g.small, resp: g.resp || '', url: g.url || '', privacy_url: g.privacy_url || '' } };
    }
    /* the draft as the kit that is sent: links made https, @names made links; what cannot be one stays as typed so the field gets its words */
    function kitOf(d) {
        const fix = v => { const s = String(v || '').trim(); return s ? (K.fixUrl(s) || s) : ''; };
        const kit = { bio: d.bio, links: d.links.map(x => { const o = { t: x.t, u: fix(x.u) }; if (x.s) o.s = x.s; if (x.k) o.k = x.k; if (x.ad) o.ad = true; if (x.f) o.f = true; if (x.m) o.m = x.m; return o; }), social: {}, contact: {}, codes: d.codes.map(c => { const o = { brand: c.brand, code: c.code }; if (c.note) o.note = c.note; if (String(c.u || '').trim()) o.u = fix(c.u); return o; }) };
        for (const s of K.SOCIAL) { const v = String(d.social[s] || '').trim(); if (v) kit.social[s] = K.socialUrl(s, v) || v; }
        if (String(d.email || '').trim()) { kit.contact.email = d.email.trim(); if (d.show) kit.contact.show = true; }
        if (d.form) kit.contact.form = true;
        const g = d.legal, L = { mode: g.mode };
        if (g.mode === 'form') { for (const k of ['name', 'stage', 'co', 'street', 'zip', 'city', 'country', 'phone', 'vat', 'resp']) if (g[k]) L[k] = g[k]; if (String(g.email || '').trim()) L.email = g.email.trim(); if (!g.email_show) L.email_show = false; if (g.biz) L.biz = true; if (g.small) L.small = true; }
        if (g.mode === 'link') L.url = fix(g.url);
        if (g.mode !== 'none' && String(g.privacy_url || '').trim()) L.privacy_url = fix(g.privacy_url);
        kit.legal = L;
        return kit;
    }
    const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
    function set(o, path, v) { const p = path.split('.'); let a = o; for (let i = 0; i < p.length - 1; i++) a = a[p[i]]; a[p[p.length - 1]] = v; }

    /* ---- drawing the editor ---- */
    const field = (path, label, o) => {
        o = o || {}; const id = 'pk_' + path.replace(/\./g, '_'), v = get(ed.d, path) || '';
        return '<div class="pk-f' + (o.half ? ' pk-half' : '') + '" data-at="' + esc(o.at || path) + '"><label for="' + id + '">' + esc(label) + (o.opt ? ' <small>(' + esc(tr('optional')) + ')</small>' : '') + '</label>' +
            (o.area ? '<textarea class="ld-field pk-area" id="' + id + '" data-f="' + esc(path) + '" rows="3" maxlength="' + o.max + '" placeholder="' + esc(o.ph || '') + '">' + esc(v) + '</textarea>' :
                '<input class="ld-field" id="' + id + '" data-f="' + esc(path) + '" type="' + (o.type || 'text') + '" inputmode="' + (o.mode || 'text') + '" autocapitalize="' + (o.cap || 'none') + '" autocomplete="' + (o.auto || 'off') + '" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="' + (o.max || 500) + '" value="' + esc(v) + '" placeholder="' + esc(o.ph || '') + '">') +
            (o.hint ? '<p class="pk-hint">' + esc(o.hint) + '</p>' : '') + (o.count ? '<p class="pk-count" aria-hidden="true"><span data-count="' + esc(path) + '">' + K.len(v) + '</span>/' + o.max + '</p>' : '') + '</div>';
    };
    const sw = (path, label, sub) => { const on = !!get(ed.d, path); return '<button type="button" class="pk-sw" role="switch" aria-checked="' + on + '" data-sw="' + esc(path) + '"><span class="pk-swtx"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="pp-sw" aria-hidden="true"></span></button>'; };
    const head = (h, s) => '<h3 class="pk-h">' + esc(h) + '</h3>' + (s ? '<p class="pk-s">' + esc(s) + '</p>' : '');
    function thumb(x) { return '<i class="pk-th' + (x.m ? ' has-pic' : '') + '" aria-hidden="true">' + (x.m ? '<img alt="" src="' + esc(x.m) + '">' : IC[K.iconOf({ k: x.k, u: K.fixUrl(x.u) })] || IC.link) + '</i>'; }
    function myMeals() { try { const PP = W.LowiProfilePage; return (PP && PP.myMeals ? PP.myMeals() : []).filter(m => m && K.MEAL_RE.test(m.src)).slice(0, 12); } catch (e) { return []; } }
    const SEC = {
        bio: () => head(tr('bioH'), tr('bioS')) + field('bio', tr('bioH'), { area: true, max: K.LIM.bio, ph: tr('bioP'), count: true, cap: 'sentences' }),
        links: () => {
            const d = ed.d, full = d.links.length >= K.LIM.links, meals = myMeals();
            const rows = d.links.map((x, i) => {
                const t = x.t || K.hostOf(K.fixUrl(x.u)) || tr('lUrl');
                let h = '<div class="pk-row' + (x._open ? ' is-open' : '') + '" data-at="links.' + i + '"><div class="pk-rowtop">' + thumb(x) + '<span class="pk-lt"><b>' + esc(t) + '</b><small>' + esc(K.hostOf(K.fixUrl(x.u)) || x.u) + '</small></span>' +
                    '<button type="button" class="pk-ib" data-ed="up" data-i="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="' + esc(tr('up', { t })) + '">' + IC.up + '</button>' +
                    '<button type="button" class="pk-ib" data-ed="down" data-i="' + i + '"' + (i < d.links.length - 1 ? '' : ' disabled') + ' aria-label="' + esc(tr('down', { t })) + '">' + IC.down + '</button>' +
                    '<button type="button" class="pk-ib" data-ed="open" data-i="' + i + '" aria-expanded="' + !!x._open + '" aria-label="' + esc(tr('editL', { t })) + '">' + IC.pen + '</button></div>';
                if (x._open) h += '<div class="pk-rowed">' + field('links.' + i + '.t', tr('lTitle'), { max: K.LIM.title, cap: 'sentences' }) + field('links.' + i + '.s', tr('lSub'), { max: K.LIM.sub, opt: true, ph: tr('lSubP'), cap: 'sentences' }) +
                    field('links.' + i + '.u', tr('lUrl'), { max: K.LIM.url, mode: 'url', type: 'url' }) +
                    '<div class="pk-f"><span class="pk-lab" id="pkKind' + i + '">' + esc(tr('lKind')) + '</span><div class="pk-chips" role="radiogroup" aria-labelledby="pkKind' + i + '">' +
                    [['', 'kAuto'], ['shop', 'kShop'], ['news', 'kNews'], ['podcast', 'kPodcast']].map(o => '<button type="button" class="pk-chip" role="radio" aria-checked="' + ((x.k || '') === o[0]) + '" data-ed="kind" data-i="' + i + '" data-v="' + o[0] + '">' + esc(tr(o[1])) + '</button>').join('') + '</div></div>' +
                    (meals.length ? '<div class="pk-f" data-at="links.' + i + '.m"><span class="pk-lab" id="pkPic' + i + '">' + esc(tr('lPic')) + '</span><div class="pk-pics" role="radiogroup" aria-labelledby="pkPic' + i + '">' +
                        '<button type="button" class="pk-pic pk-picauto" role="radio" aria-checked="' + !x.m + '" data-ed="pic" data-i="' + i + '" data-v="" aria-label="' + esc(tr('picAuto')) + '">' + (IC[K.iconOf({ k: x.k, u: K.fixUrl(x.u) })] || IC.link) + '</button>' +
                        meals.map(m => '<button type="button" class="pk-pic" role="radio" aria-checked="' + (x.m === m.src) + '" data-ed="pic" data-i="' + i + '" data-v="' + esc(m.src) + '" aria-label="' + esc(tr('picMeal') + ': ' + (m.title || '')) + '"><img alt="" loading="lazy" src="' + esc(m.src) + '"></button>').join('') + '</div></div>' : '') +
                    sw('links.' + i + '.f', tr('feat'), tr('featS')) + sw('links.' + i + '.ad', tr('adSw'), tr('adS')) +
                    '<div class="pk-rowbtns"><button type="button" class="ld-btn ld-btn--quiet pk-del" data-ed="del" data-i="' + i + '">' + IC.trash + '<span>' + esc(tr('remove')) + '</span></button><button type="button" class="ld-btn ld-btn--glass" data-ed="open" data-i="' + i + '">' + esc(tr('done')) + '</button></div></div>';
                return h + '</div>';
            }).join('');
            return head(tr('linksH'), tr('linksS')) + '<div class="pk-rows" data-at="links">' + rows + '</div>' +
                (full ? '<p class="pk-hint">' + esc(tr('linksFull')) + '</p>' :
                    '<div class="pk-f pk-addf" data-at="newlink"><label for="pkNew">' + esc(tr('paste')) + '</label><div class="pk-addrow"><input class="ld-field" id="pkNew" type="url" inputmode="url" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="500" placeholder="' + esc(tr('pasteP')) + '">' +
                    '<button type="button" class="ld-btn ld-btn--glass pk-addb" data-ed="add" aria-label="' + esc(tr('add')) + '">' + IC.plus + '<span>' + esc(tr('add')) + '</span></button></div></div>');
        },
        social: () => {
            const d = ed.d, shown = K.SOCIAL.filter(s => ed.openSoc || FIRST_SOC.indexOf(s) >= 0 || d.social[s]);
            return head(tr('socH'), tr('socS')) + shown.map(s => '<div class="pk-f pk-socf" data-at="social.' + s + '"><label for="pk_social_' + s + '"><i aria-hidden="true">' + IC[s] + '</i>' + esc(K.socialName(s, lang())) + '</label>' +
                '<input class="ld-field" id="pk_social_' + s + '" data-f="social.' + s + '" type="text" inputmode="url" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="500" value="' + esc(d.social[s] || '') + '" placeholder="' + esc(tr(s === 'website' || s === 'spotify' ? (s === 'website' ? 'webP' : 'gUrlP') : 'socP')) + '"></div>').join('') +
                (shown.length < K.SOCIAL.length ? '<button type="button" class="ld-btn ld-btn--quiet pk-more" data-ed="soc-more">' + IC.plus + '<span>' + esc(tr('socMore')) + '</span></button>' : '');
        },
        codes: () => {
            const d = ed.d;
            return head(tr('codesH'), tr('codesS')) + d.codes.map((c, i) => '<fieldset class="pk-card" data-at="codes.' + i + '"><legend>' + esc(tr('codeN', { n: i + 1 })) + '</legend><div class="pk-two">' +
                field('codes.' + i + '.brand', tr('cBrand'), { max: K.LIM.brand, half: true, cap: 'words' }) + field('codes.' + i + '.code', tr('cCode'), { max: K.LIM.code, half: true, cap: 'characters' }) + '</div>' +
                field('codes.' + i + '.note', tr('cNote'), { max: K.LIM.note, opt: true, ph: tr('cNoteP'), cap: 'sentences' }) + field('codes.' + i + '.u', tr('cUrl'), { max: K.LIM.url, opt: true, mode: 'url', type: 'url' }) +
                '<button type="button" class="ld-btn ld-btn--quiet pk-del" data-ed="code-del" data-i="' + i + '">' + IC.trash + '<span>' + esc(tr('remove')) + '</span></button></fieldset>').join('') +
                (d.codes.length < K.LIM.codes ? '<button type="button" class="ld-btn ld-btn--glass pk-addc" data-ed="code-add">' + IC.plus + '<span>' + esc(tr('addCode')) + '</span></button>' : '');
        },
        contact: () => head(tr('conH'), tr('conS')) + field('email', tr('email'), { at: 'contact.email', max: K.LIM.email, type: 'email', mode: 'email', auto: 'email', ph: tr('emailP') }) + sw('show', tr('showMail'), tr('showMailS')),
        legal: () => {
            const g = ed.d.legal, m = g.mode;
            const modes = [['form', 'mForm', 'mFormS'], ['link', 'mLink', 'mLinkS'], ['none', 'mNone', 'mNoneS']];
            let h = head(tr('lgH'), tr('lgS')) + '<p class="pk-s pk-nolaw">' + esc(tr('lgNo')) + '</p>' +
                '<div class="pk-f"><span class="pk-lab" id="pkModeQ">' + esc(tr('lgQ')) + '</span><div class="pk-modes" role="radiogroup" aria-labelledby="pkModeQ">' + modes.map(o => '<button type="button" class="pk-mode" role="radio" aria-checked="' + (m === o[0]) + '" data-ed="mode" data-v="' + o[0] + '"><b>' + esc(tr(o[1])) + '</b><small>' + esc(tr(o[2])) + '</small></button>').join('') + '</div></div>';
            if (m === 'link') h += field('legal.url', tr('gUrl'), { max: K.LIM.url, mode: 'url', type: 'url', ph: tr('gUrlP') });
            if (m === 'form') h += field('legal.name', tr('gName'), { max: K.LIM.name, cap: 'words', auto: 'name' }) + field('legal.stage', tr('gStage'), { max: K.LIM.stage, opt: true, cap: 'words' }) + sw('legal.biz', tr('gBiz'), tr('gBizS')) +
                field('legal.co', tr('gCo'), { max: K.LIM.co, opt: true, ph: tr('gCoP'), hint: tr('gCoS'), cap: 'words' }) + field('legal.street', tr('gStreet'), { max: K.LIM.street, cap: 'words', auto: 'street-address' }) +
                '<div class="pk-two">' + field('legal.zip', tr('gZip'), { max: K.LIM.zip, half: true, auto: 'postal-code' }) + field('legal.city', tr('gCity'), { max: K.LIM.city, half: true, cap: 'words', auto: 'address-level2' }) + '</div>' +
                field('legal.country', tr('gCountry'), { max: K.LIM.country, opt: true, cap: 'words', auto: 'country-name' }) +
                field('legal.email', tr('gMail'), { max: K.LIM.email, type: 'email', mode: 'email', auto: 'email', ph: tr('emailP') }) + sw('legal.email_show', tr('gMailShow'), '') +
                field('legal.phone', tr('gPhone'), { max: K.LIM.phone, opt: true, type: 'tel', mode: 'tel', auto: 'tel' }) +
                '<h4 class="pk-h4">' + esc(tr('gVatH')) + '</h4>' + field('legal.vat', tr('gVat'), { max: K.LIM.vat, opt: true, ph: tr('gVatP'), cap: 'characters' }) + sw('legal.small', tr('gSmall'), tr('gSmallS')) +
                field('legal.resp', tr('gResp'), { max: K.LIM.resp, opt: true, ph: tr('gRespP'), cap: 'words' });
            if (m !== 'none') h += field('legal.privacy_url', tr('gPriv'), { max: K.LIM.url, opt: true, mode: 'url', type: 'url', ph: tr('gUrlP') });
            if (m === 'form') h += '<button type="button" class="ld-btn ld-btn--glass pk-prev" data-ed="preview">' + esc(tr('preview')) + '</button>';
            return h;
        }
    };
    const ORDER = ['bio', 'links', 'social', 'codes', 'contact', 'legal'];
    function paintSec(name) {
        const el = ed && ed.ov.querySelector('[data-sec="' + name + '"]'); if (!el) return;
        el.innerHTML = SEC[name]();
        marks();
    }
    /* errors (after a Save that was refused) and advice, in words next to their field */
    function marks() {
        if (!ed) return; const ov = ed.ov;
        ov.querySelectorAll('.pk-err, .pk-warn').forEach(n => n.remove()); ov.querySelectorAll('.is-bad').forEach(n => n.classList.remove('is-bad'));
        const put = (at, cls, text) => {
            let box = ov.querySelector('[data-at="' + at + '"]'), p = at;
            while (!box && p.indexOf('.') > 0) { p = p.slice(0, p.lastIndexOf('.')); box = ov.querySelector('[data-at="' + p + '"]'); }
            if (!box) return null;
            const n = D.createElement('p'); n.className = cls; n.textContent = text; if (cls === 'pk-err') { n.setAttribute('role', 'alert'); box.classList.add('is-bad'); const inp = box.querySelector('input,textarea'); if (inp) { n.id = (inp.id || 'pk') + '_err'; inp.setAttribute('aria-describedby', n.id); inp.setAttribute('aria-invalid', 'true'); } }
            box.appendChild(n); return box;
        };
        for (const e of ed.errors || []) put(e.at, 'pk-err', tr(TX['e_' + e.why] ? 'e_' + e.why : 'e_other'));
        for (const a of K.advice(kitOf(ed.d))) put(a.at, 'pk-warn', tr(a.k));
    }
    function paintAll() {
        const ov = ed.ov, box = ov.querySelector('.pk-edit'); if (!box) return;
        box.innerHTML = '<h2 class="ld-title pk-title">' + esc(tr('title')) + '</h2><p class="pk-s pk-top">' + esc(tr('sub')) + '</p>' +
            (ed.on === false ? '<p class="pk-note">' + esc(tr('privNote')) + '</p>' : '') +
            ORDER.map(s => '<section class="pk-sec" data-sec="' + s + '">' + SEC[s]() + '</section>').join('') +
            '<div class="pk-savebar"><button type="button" class="ld-btn ld-btn--primary ld-btn--block pk-save" data-ed="save">' + esc(tr('save')) + '</button></div>';
        marks();
    }
    function dirty() { if (ed) ed.dirty = true; }
    function focusOn(sel) { try { const n = ed.ov.querySelector(sel); if (n) n.focus({ preventScroll: false }); } catch (e) { } }

    function addLink() {
        const inp = ed.ov.querySelector('#pkNew'), raw = inp ? inp.value.trim() : ''; ed.errors = (ed.errors || []).filter(e => e.at !== 'newlink');
        if (!raw) { ed.errors.push({ at: 'newlink', why: 'need' }); marks(); focusOn('#pkNew'); return; }
        const u = K.fixUrl(raw);
        if (!u) { ed.errors.push({ at: 'newlink', why: 'url' }); marks(); focusOn('#pkNew'); return; }
        ed.d.links.forEach(x => { x._open = false; });
        const kn = K.known(u), k = kn && (kn.i === 'shop' || kn.i === 'news' || kn.i === 'podcast') ? kn.i : '';
        ed.d.links.push({ t: K.suggestTitle(u), u, s: '', k: '', ad: k === 'shop', f: false, m: '', _open: true });
        dirty(); paintSec('links');
        const i = ed.d.links.length - 1; focusOn('#pk_links_' + i + '_t'); try { ed.ov.querySelector('#pk_links_' + i + '_t').select(); } catch (e) { }
    }
    async function save() {
        if (!ed || ed.busy) return;
        ed.d.codes = ed.d.codes.filter(c => String(c.brand || '').trim() || String(c.code || '').trim() || String(c.note || '').trim() || String(c.u || '').trim());
        const sent = kitOf(ed.d), r = K.clean(sent, { uid: meId() });
        ed.errors = r.errors.slice();
        if (!r.ok) { for (const e of r.errors) { const m = /^links\.(\d+)/.exec(e.at); if (m && ed.d.links[+m[1]]) ed.d.links[+m[1]]._open = true; } paintAll(); toast(tr('fix')); const bad = ed.ov.querySelector('.is-bad'); if (bad) { try { const i = bad.querySelector('input,textarea'); if (i) i.focus({ preventScroll: true }); bad.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { } } return; }
        const b = ed.ov.querySelector('.pk-save'); ed.busy = true; if (b) { b.disabled = true; b.textContent = tr('saving'); }
        let res = null, err = null;
        try { res = await rpc('page_kit_set', { p_kit: r.kit }); } catch (e) { err = e; }
        if (!ed) return; ed.busy = false; if (b && b.isConnected) { b.disabled = false; b.textContent = tr('save'); }
        if (res && res.ok) {
            const kit = K.clean(res.kit).kit; ed.dirty = false; ed.errors = [];
            try { if (W.LowiProfilePage && W.LowiProfilePage.kitSaved) W.LowiProfilePage.kitSaved(kit); } catch (e) { }
            toast(tr('saved'));
            const R = W.LowiR2, ov = ed.ov; try { R.back(ov); } catch (e) { }
            return;
        }
        if (res && res.why) { ed.errors = [{ at: res.at || '', why: res.why }]; paintAll(); toast(tr(res.why === 'notallowed' ? 'e_notallowed' : 'fix')); return; }
        if (missingFn(err)) { server = 'no'; toast(tr('soon')); return; }
        toast(tr('notSaved'));
    }
    function askLeave() {
        const ov = ed.ov; if (ov.querySelector('.pk-ask')) return;
        const n = D.createElement('div'); n.className = 'pk-ask'; n.setAttribute('role', 'alertdialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-labelledby', 'pkAskT'); n.setAttribute('aria-describedby', 'pkAskS');
        n.innerHTML = '<div class="pk-askin"><h3 id="pkAskT">' + esc(tr('leaveT')) + '</h3><p id="pkAskS">' + esc(tr('leaveS')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-ed="keep">' + esc(tr('keep')) + '</button><button type="button" class="ld-btn ld-btn--quiet ld-btn--block" data-ed="leave">' + esc(tr('leave')) + '</button></div>';
        ov.appendChild(n); try { n.querySelector('[data-ed="keep"]').focus(); } catch (e) { }
    }
    function onClick(e) {
        const b = e.target.closest && e.target.closest('[data-ed],[data-sw]'); if (!b || !ed) return;
        e.preventDefault();
        const d = ed.d, swp = b.getAttribute('data-sw');
        if (swp) {
            const v = !get(d, swp); set(d, swp, v);
            if (v && /^links\.\d+\.f$/.test(swp)) d.links.forEach((x, i) => { if ('links.' + i + '.f' !== swp) x.f = false; });
            dirty(); const sec = b.closest('[data-sec]'); paintSec(sec.getAttribute('data-sec')); focusOn('[data-sw="' + swp + '"]'); return;
        }
        const a = b.getAttribute('data-ed'), i = +b.getAttribute('data-i');
        if (a === 'add') addLink();
        else if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1; if (j < 0 || j >= d.links.length) return; const x = d.links[i]; d.links[i] = d.links[j]; d.links[j] = x; ed.errors = (ed.errors || []).filter(x2 => !/^links\./.test(x2.at)); dirty(); paintSec('links'); focusOn('[data-ed="' + a + '"][data-i="' + j + '"]:not([disabled])'); if (D.activeElement === D.body || !ed.ov.contains(D.activeElement)) focusOn('[data-ed="' + (a === 'up' ? 'down' : 'up') + '"][data-i="' + j + '"]'); }
        else if (a === 'open') { const was = !!d.links[i]._open; d.links.forEach(x => { x._open = false; }); d.links[i]._open = !was; paintSec('links'); focusOn(was ? '.pk-row[data-at="links.' + i + '"] [data-ed="open"]' : '#pk_links_' + i + '_t'); }
        else if (a === 'del') { d.links.splice(i, 1); ed.errors = (ed.errors || []).filter(x2 => !/^links\./.test(x2.at)); dirty(); paintSec('links'); focusOn('#pkNew'); }
        else if (a === 'kind') { const v = b.getAttribute('data-v'); d.links[i].k = v; if (v === 'shop') d.links[i].ad = true; dirty(); paintSec('links'); focusOn('[data-ed="kind"][data-i="' + i + '"][aria-checked="true"]'); }
        else if (a === 'pic') { d.links[i].m = b.getAttribute('data-v') || ''; dirty(); paintSec('links'); focusOn('[data-ed="pic"][data-i="' + i + '"][aria-checked="true"]'); }
        else if (a === 'soc-more') { ed.openSoc = true; paintSec('social'); focusOn('#pk_social_' + K.SOCIAL.find(s => FIRST_SOC.indexOf(s) < 0)); }
        else if (a === 'code-add') { d.codes.push({ brand: '', code: '', note: '', u: '' }); dirty(); paintSec('codes'); focusOn('#pk_codes_' + (d.codes.length - 1) + '_brand'); }
        else if (a === 'code-del') { d.codes.splice(i, 1); ed.errors = (ed.errors || []).filter(x2 => !/^codes\./.test(x2.at)); dirty(); paintSec('codes'); focusOn('[data-ed="code-add"]'); }
        else if (a === 'mode') { d.legal.mode = b.getAttribute('data-v'); if (d.legal.mode === 'form' && !d.legal.email && d.email) d.legal.email = d.email; ed.errors = (ed.errors || []).filter(x2 => !/^legal\./.test(x2.at)); dirty(); paintSec('legal'); focusOn('[data-ed="mode"][aria-checked="true"]'); }
        else if (a === 'preview') { const k = K.clean(kitOf(d)).kit; if (!legal(k, '', b)) { ed.errors = K.clean(kitOf(d)).errors.filter(x2 => /^legal\./.test(x2.at)); marks(); toast(tr('fix')); } }
        else if (a === 'save') save();
        else if (a === 'keep') { const n = ed.ov.querySelector('.pk-ask'); if (n) n.remove(); focusOn('.pk-save'); }
        else if (a === 'leave') { ed.dirty = false; const ov = ed.ov; try { W.LowiR2.back(ov); } catch (x) { } }
    }
    function onInput(e) {
        const f = e.target && e.target.getAttribute && e.target.getAttribute('data-f'); if (!f || !ed) return;
        set(ed.d, f, e.target.value); dirty();
        const c = ed.ov.querySelector('[data-count="' + f + '"]'); if (c) c.textContent = K.len(e.target.value);
        const box = e.target.closest('.is-bad'); if (box) { box.classList.remove('is-bad'); const er = box.querySelector(':scope > .pk-err'); if (er) er.remove(); e.target.removeAttribute('aria-invalid'); ed.errors = (ed.errors || []).filter(x => x.at !== box.getAttribute('data-at')); }
    }
    /* Edit profile's own row (index.html editHTML) and my More page: hidden while the server part is not there */
    function rowHTML() {
        if (server === 'no' || !meId()) return '';
        return '<button type="button" class="pp-row pk-entry" data-pk="edit" data-noi18n data-sfx="none"><i aria-hidden="true">' + IC.link + '</i><span class="pp-rowtx"><b>' + esc(tc('row')) + '</b><small>' + esc(tc('rowS')) + '</small></span><em aria-hidden="true">' + IC.chev + '</em></button>';
    }
    function edit() {
        const R = W.LowiR2; if (!R || !R.sheet) return null;
        if (!meId()) { toast(tr('signIn')); return null; }
        if (ed && ed.ov && ed.ov.isConnected) return ed.ov;
        if (server === 'no') { toast(tr('soon')); return null; }
        const me = { ov: null, d: draftOf(null), dirty: false, errors: [], on: null, openSoc: false, busy: false };
        const ov = R.sheet('<div class="pk-edit" data-noi18n data-sfx="none"><h2 class="ld-title pk-title">' + esc(tr('title')) + '</h2><p class="pk-s pk-loading" role="status">' + esc(tr('loading')) + '</p></div>',
            { cls: 'pk-ed-ov pp-more-ov', onClose: () => { if (ed === me) ed = null; try { W.visualViewport && W.visualViewport.removeEventListener('resize', vv); } catch (e) { } }, guard: () => { if (ed !== me || !me.dirty) return true; askLeave(); return false; } });
        if (!ov) return null;
        me.ov = ov; ed = me;
        try { ov.setAttribute('data-rda', 'skip'); ov.querySelector('.r2-sh').setAttribute('aria-label', tr('title')); } catch (e) { }
        ov.addEventListener('click', onClick); ov.addEventListener('input', onInput);
        ov.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT') return; e.preventDefault(); if (e.target.id === 'pkNew') addLink(); else try { e.target.blur(); } catch (x) { } });
        /* the keyboard on a small phone: the field being typed in stays in view, the Save bar steps aside while typing */
        const vv = () => { try { const h = W.visualViewport ? W.visualViewport.height : W.innerHeight; ov.classList.toggle('pk-typing', h < 430 && !!D.activeElement && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName) && ov.contains(D.activeElement)); } catch (e) { } };
        ov.addEventListener('focusin', e => { vv(); if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) setTimeout(() => { try { e.target.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (x) { } }, 250); });
        ov.addEventListener('focusout', () => setTimeout(vv, 50));
        try { W.visualViewport && W.visualViewport.addEventListener('resize', vv); } catch (e) { }
        rpc('page_kit_me').then(r => {
            if (ed !== me) return; if (!r || typeof r !== 'object') throw new Error('old');
            server = 'yes'; me.d = draftOf(r.kit); me.on = !!r.on; paintAll();
        }).catch(e => {
            if (ed !== me) return;
            if (missingFn(e) || /old/.test(String(e && e.message))) { server = 'no'; toast(tr('soon')); try { R.back(ov); } catch (x) { } return; }
            const p = ov.querySelector('.pk-loading'); if (p) { p.textContent = tr('loadErr'); p.className = 'pk-s pk-loaderr'; }
        });
        return ov;
    }

    W.LowiPageKit = { edit, rowHTML, legal, status, TX, _ed: () => ed };
})(typeof window !== 'undefined' ? window : globalThis);
