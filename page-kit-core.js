/* page-kit-core.js, 24 Dec 2026: the creator page's own things (DECISIONS.md "the creator page: links, social, codes, contact,
   Impressum"). Emmanuel, 24 Dec 2026: "I want it to be a link tree alternative for food creators ... in Germany, everyone needs a
   Impressum, there was no place to be able to add our own Impressum ... I want it to be a beacon alternative."
   Pure rules and drawing, no DOM: the same file runs in the app, on the visitor page (u/index.html) and in node
   (tests/page-kit-20261224.test.cjs). The server keeps the same rules (supabase/tx/page_kit_20261224.sql page_kit_clean, the only way a kit is stored); the limits below and the ones in that file must stay equal (the test compares them).

   The kit (public.page_kits.kit jsonb, one row per person, read and written only through the page_kit_* functions), every part optional, unknown keys dropped:
   { v: 1,
     bio: text <= 160,
     links: [ { t: title <= 60, u: https link, s?: second line <= 40, k?: 'shop' | 'news' | 'podcast', ad?: true (shows "Ad"),
                f?: true (featured, at most one), m?: one of the person's own meal photos as the picture } ]   (max 24),
     social: { instagram | tiktok | youtube | pinterest | facebook | x | threads | twitch | spotify | website : https link },
     contact: { email?, show?: true (the e-mail is shown under the name), form?: true (reserved for the relayed contact form) },
     codes: [ { brand <= 40, code <= 30, note?: bonus line <= 60, u?: https link } ]   (max 8),
     legal: { mode: 'form' | 'link' | 'none',
              name, stage, biz: true ("Geschäftsmäßiger Anbieter"), co (c/o line of an address service), street, zip, city, country,
              email, email_show: false (hide the e-mail on the Impressum; default shown), phone, vat, small: true (§ 19 UStG),
              resp (person responsible for content), url (the person's own Impressum, when mode is 'link'), privacy_url } }
   Text is text: it is stored as typed (control characters out, spaces collapsed) and escaped when drawn; it is never HTML.
   A link is https only, with a real host and none of the characters that could leave an attribute. */
(function (root) {
    'use strict';

    const LIM = { bio: 160, links: 24, title: 60, sub: 40, url: 500, codes: 8, brand: 40, code: 30, note: 60, email: 120,
        name: 80, stage: 60, co: 80, street: 80, zip: 12, city: 60, country: 60, phone: 30, vat: 20, resp: 120, shown: 5, size: 40000 };
    const SOCIAL = ['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify', 'website'];
    const KINDS = ['shop', 'news', 'podcast'];
    const MODES = ['form', 'link', 'none'];
    /* the same two patterns the server uses (page_kit_20261224.sql page_kit_url / page_kit_mail) */
    const URL_RE = /^https:\/\/[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}(:[0-9]{1,5})?([/?#][A-Za-z0-9._~:/?#@!$&()*+,;=%\[\]-]*)?$/i;
    const MAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}$/i;
    /* the person's own meal photo (profile-page.js SRC_RE, the same storage rule): [1] is the member id it belongs to */
    const MEAL_RE = /^https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$/;

    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const len = s => Array.from(s).length;   /* characters as the server counts them (char_length), not UTF-16 units */
    /* text as stored: control characters become a space, runs of white space one space, trimmed */
    function txt(v) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u00a0\u2028\u2029]+/g, ' ').replace(/ +/g, ' ').replace(/^ | $/g, '') : ''; }
    function okUrl(u) { return typeof u === 'string' && u.length <= LIM.url && URL_RE.test(u); }
    function okMail(m) { return typeof m === 'string' && m.length <= LIM.email && MAIL_RE.test(m); }
    /* what a person typed or pasted -> an https link, or '' ("instagram.com/lena", "http://x.de", " https://x.de ") */
    function fixUrl(v) {
        let s = String(v == null ? '' : v).trim(); if (!s) return '';
        if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
        else if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https:\/\//i.test(s)) return '';   /* javascript:, data:, mailto:, ftp: ... */
        else if (!/^https:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
        s = s.replace(/^https:\/\//i, 'https://').replace(/ /g, '%20');
        try { s = s.replace(/[^\u0000-\u007f]+/g, m => encodeURIComponent(m)); } catch (e) { return ''; }
        return okUrl(s) ? s : '';
    }
    function hostOf(u) { const m = /^https:\/\/([^/?#:]+)/i.exec(String(u || '')); return m ? m[1].toLowerCase().replace(/^(www|m|mobile)\./, '') : ''; }

    /* ---- which picture and which name a link gets by itself (no favicon is fetched from anyone) ---- */
    const HOSTS = [
        [/(^|\.)instagram\.com$|(^|\.)instagr\.am$/, 'instagram', 'Instagram'], [/(^|\.)tiktok\.com$/, 'tiktok', 'TikTok'],
        [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube', 'YouTube'], [/(^|\.)pinterest\.[a-z.]+$|(^|\.)pin\.it$/, 'pinterest', 'Pinterest'],
        [/(^|\.)facebook\.com$|(^|\.)fb\.(com|me)$/, 'facebook', 'Facebook'], [/(^|\.)x\.com$|(^|\.)twitter\.com$/, 'x', 'X'],
        [/(^|\.)threads\.(net|com)$/, 'threads', 'Threads'], [/(^|\.)twitch\.tv$/, 'twitch', 'Twitch'],
        [/(^|\.)spotify\.com$|(^|\.)spotify\.link$/, 'spotify', 'Spotify'], [/^podcasts\.apple\.com$|(^|\.)podcasts\.google\.com$|(^|\.)podigee\.io$|(^|\.)anchor\.fm$/, 'podcast', 'Podcast'],
        [/(^|\.)amazon\.[a-z.]+$|(^|\.)amzn\.(to|eu)$/, 'shop', 'Amazon'], [/(^|\.)etsy\.com$/, 'shop', 'Etsy'], [/(^|\.)ebay\.[a-z.]+$/, 'shop', 'eBay'],
        [/(^|\.)shopify\.com$|(^|\.)myshopify\.com$/, 'shop', 'Shop'],
        [/(^|\.)substack\.com$|(^|\.)beehiiv\.com$|(^|\.)mailchi\.mp$|(^|\.)steady(hq)?\.(com|page)$/, 'news', 'Newsletter'],
        [/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/, 'chat', 'WhatsApp'], [/(^|\.)t\.me$|(^|\.)telegram\.(me|org)$/, 'send', 'Telegram'],
        [/(^|\.)paypal\.(com|me)$|(^|\.)ko-fi\.com$|(^|\.)buymeacoffee\.com$|(^|\.)patreon\.com$/, 'pay', 'PayPal'],
        [/(^|\.)discord\.(gg|com)$/, 'chat', 'Discord'], [/(^|\.)lowispike\.com$/, 'plate', 'LOWiSPIKE']
    ];
    function known(u) { const h = hostOf(u); for (const r of HOSTS) if (r[0].test(h)) return { i: r[1], n: r[2] }; return null; }
    const KIND_ICON = { shop: 'shop', news: 'news', podcast: 'podcast' };
    function iconOf(link) { const k = link && link.k && KIND_ICON[link.k]; if (k) return k; const r = known(link && link.u); return r ? r.i : 'link'; }
    /* a first title for a pasted link: the service's name, else the domain without its ending ("meinkochbuch.de" -> "Meinkochbuch") */
    function suggestTitle(u) {
        const r = known(u); if (r && r.n !== 'PayPal' && r.n !== 'Shop') return r.n;
        const h = hostOf(u); if (!h) return '';
        const p = h.split('.'); const w = p.length > 1 ? p[p.length - 2] : p[0];
        return (w.charAt(0).toUpperCase() + w.slice(1)).slice(0, LIM.title);
    }
    /* Social: "@lena", "lena" or a link -> the https link that is stored; '' when it cannot be one */
    const BASE = { instagram: 'https://www.instagram.com/', tiktok: 'https://www.tiktok.com/@', youtube: 'https://www.youtube.com/@', pinterest: 'https://www.pinterest.com/',
        facebook: 'https://www.facebook.com/', x: 'https://x.com/', threads: 'https://www.threads.net/@', twitch: 'https://www.twitch.tv/', spotify: '', website: '' };
    function socialUrl(net, v) {
        const s = String(v == null ? '' : v).trim(); if (!s || SOCIAL.indexOf(net) < 0) return '';
        /* a plain name (also one with a dot, "lena.cooks") is a name on that network; anything with a slash or https is a link */
        if (BASE[net] && /^@?[A-Za-z0-9._-]{1,60}$/.test(s)) return BASE[net] + s.replace(/^@/, '');
        if (/^@/.test(s)) return '';
        return fixUrl(s);
    }
    /* what the Social field shows again for a stored link: "@lena" where the link is the plain one, else the link */
    function socialShow(net, u) {
        const b = BASE[net]; u = String(u || '');
        if (b && u.indexOf(b) === 0 && /^[A-Za-z0-9._-]{1,60}\/?$/.test(u.slice(b.length))) return '@' + u.slice(b.length).replace(/\/$/, '');
        return u;
    }

    /* ---- a person's own account on a network (not a single post, video or playlist). 24 Dec 2026, "one profile editor, a link
       is never shown twice": this test lived in page-guide-core.js; the page needs it too, to DRAW such a link as a symbol. ---- */
    const PROFILE = {
        instagram: [/^(www\.)?instagram\.com$/, /^\/[A-Za-z0-9._]{1,30}\/?$/], tiktok: [/^(www\.)?tiktok\.com$/, /^\/@[A-Za-z0-9._]{1,30}\/?$/],
        youtube: [/^(www\.|m\.)?youtube\.com$/, /^\/(@[^/]{1,60}|c\/[^/]{1,80}|channel\/[^/]{1,80}|user\/[^/]{1,80})\/?$/], pinterest: [/^([a-z]{2,3}\.)?pinterest\.[a-z.]{2,6}$/, /^\/[A-Za-z0-9_-]{1,40}\/?$/],
        facebook: [/^(www\.|m\.)?facebook\.com$/, /^\/[A-Za-z0-9.]{1,60}\/?$/], x: [/^(www\.)?(x|twitter)\.com$/, /^\/[A-Za-z0-9_]{1,15}\/?$/],
        threads: [/^(www\.)?threads\.(net|com)$/, /^\/@[A-Za-z0-9._]{1,30}\/?$/], twitch: [/^(www\.)?twitch\.tv$/, /^\/[A-Za-z0-9_]{1,25}\/?$/], spotify: [/^open\.spotify\.com$/, /^\/(user|artist)\/[A-Za-z0-9]{1,40}\/?$/]
    };
    const NOT_PROFILE = /^\/(p|reel|reels|tv|explore|stories|watch|playlist|shorts|pin|groups|events|share|sharer|sharer\.php|hashtag|search|home|i|intent|login|signup|about|help|legal|privacy|terms|settings|videos|directory|embed|results|feed|marketplace|gaming|live)\/?$/i;
    function parts(u) { const m = /^https:\/\/([^/?#:]+)(?::\d+)?([^?#]*)/i.exec(String(u || '')); return m ? { host: m[1].toLowerCase(), path: m[2] || '/' } : null; }
    const pathOf = u => { const p = parts(u); let s = p ? p.path : ''; try { s = decodeURIComponent(s); } catch (e) { } return s; };
    /* 'instagram' when u is somebody's account on Instagram, '' for anything else */
    function profileOf(u) {
        const p = parts(u); if (!p || NOT_PROFILE.test(p.path)) return '';
        for (const k of Object.keys(PROFILE)) if (PROFILE[k][0].test(p.host) && PROFILE[k][1].test(p.path)) return k;
        return '';
    }
    /* a title that only names the network ("Instagram", "@lena", "My TikTok") carries nothing a symbol would lose */
    function plainTitle(title, net, u) {
        const s = String(title || '').trim().toLowerCase(); if (!s) return true;
        const n = socialName(net, 'en').toLowerCase(), h = (pathOf(u).split('/').filter(Boolean).pop() || '').replace(/^@/, '').toLowerCase();
        return s === n || s === h || s === '@' + h || s.replace(/^(my|mein|meine|mi)\s+/, '') === n || (net === 'x' && s === 'twitter');
    }
    const sameUrl = (a, b) => { const n = s => String(s || '').toLowerCase().replace(/^https:\/\/(www\.|m\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, ''); return !!a && n(a) === n(b); };
    /* promote(kit) -> the same kit with every link that is nothing but a network account (a title that only names it, no second
       line, no picture, no Ad mark) moved to that network's symbol, when the network has no symbol yet; the same account saved
       as a symbol AND as such a button keeps the symbol only. The first editor saved "Instagram" as a button; this is how the
       page draws it as a symbol without anyone retyping it. Used for drawing (view) and when the guide loads a page (tidy). */
    function promote(kit) {
        const k = kit || {}, a = Array.isArray(k.links) ? k.links : null; if (!a) return k;
        const soc = Object.assign({}, k.social), keep = [];
        for (const x of a) {
            const net = x && !x.s && !x.m && !x.ad && !x.k ? profileOf(x.u) : '';
            if (net && plainTitle(x.t, net, x.u) && (!soc[net] || sameUrl(soc[net], x.u))) { if (!soc[net]) soc[net] = x.u; continue; }
            keep.push(x);
        }
        if (keep.length === a.length) return k;
        const out = Object.assign({}, k, { social: soc });
        if (keep.length) out.links = keep; else delete out.links;
        return out;
    }
    /* what the page draws: the cleaned kit, tidied as above. Stored data is not touched. */
    function view(raw) { return promote(clean(raw).kit); }

    /* ---- the one rule: clean(raw, {uid}) -> { kit, errors: [{at, why}], ok }.
       kit holds only what is allowed (too long text is cut, a bad link or entry is left out), so it is always safe to draw;
       errors says what was wrong, by field ("links.2.u"), for the editor. The server refuses the same things. ---- */
    function clean(raw, o) {
        o = o || {}; const errors = [], kit = {}, bad = (at, why) => { errors.push({ at, why }); };
        if (!isObj(raw)) return { kit, errors: raw == null ? errors : [{ at: '', why: 'shape' }], ok: raw == null };
        const text = (v, max, at) => { let s = txt(v); if (v != null && typeof v !== 'string') { bad(at, 'shape'); return ''; } if (len(s) > max) { bad(at, 'long'); s = Array.from(s).slice(0, max).join('').trim(); } return s; };
        const url = (v, at) => { if (v == null || v === '') return ''; if (!okUrl(v)) { bad(at, 'url'); return ''; } return v; };
        const mail = (v, at) => { if (v == null || v === '') return ''; const s = typeof v === 'string' ? v.replace(/^ +| +$/g, '') : ''; if (!okMail(s)) { bad(at, 'mail'); return ''; } return s; };

        const bio = text(raw.bio, LIM.bio, 'bio'); if (bio) kit.bio = bio;

        if (raw.links != null) {
            if (!Array.isArray(raw.links)) bad('links', 'shape');
            else {
                if (raw.links.length > LIM.links) bad('links', 'many');
                const out = []; let feat = false;
                raw.links.slice(0, LIM.links).forEach((x, i) => {
                    const at = 'links.' + i; if (!isObj(x)) { bad(at, 'shape'); return; }
                    const u = url(x.u, at + '.u'), t = text(x.t, LIM.title, at + '.t');
                    if (!u) { if (x.u == null || x.u === '') bad(at + '.u', 'need'); return; }
                    if (!t) { bad(at + '.t', 'need'); return; }
                    const l = { t, u }, s = text(x.s, LIM.sub, at + '.s'); if (s) l.s = s;
                    if (x.k != null && x.k !== '') { if (KINDS.indexOf(x.k) >= 0) l.k = x.k; else bad(at + '.k', 'kind'); }
                    if (x.ad === true) l.ad = true;
                    if (x.f === true && !feat) { l.f = true; feat = true; }
                    if (x.m != null && x.m !== '') { const mm = typeof x.m === 'string' ? MEAL_RE.exec(x.m) : null; if (mm && (!o.uid || mm[1] === o.uid)) l.m = x.m; else bad(at + '.m', 'photo'); }
                    out.push(l);
                });
                if (out.length) kit.links = out;
            }
        }
        if (raw.social != null) {
            if (!isObj(raw.social)) bad('social', 'shape');
            else { const s = {}; for (const k of SOCIAL) { const u = url(raw.social[k], 'social.' + k); if (u) s[k] = u; } if (Object.keys(s).length) kit.social = s; }
        }
        if (raw.contact != null) {
            if (!isObj(raw.contact)) bad('contact', 'shape');
            else { const c = {}, e = mail(raw.contact.email, 'contact.email'); if (e) { c.email = e; if (raw.contact.show === true) c.show = true; } if (raw.contact.form === true) c.form = true; if (Object.keys(c).length) kit.contact = c; }
        }
        if (raw.codes != null) {
            if (!Array.isArray(raw.codes)) bad('codes', 'shape');
            else {
                if (raw.codes.length > LIM.codes) bad('codes', 'many');
                const out = [];
                raw.codes.slice(0, LIM.codes).forEach((x, i) => {
                    const at = 'codes.' + i; if (!isObj(x)) { bad(at, 'shape'); return; }
                    const brand = text(x.brand, LIM.brand, at + '.brand'), code = text(x.code, LIM.code, at + '.code');
                    if (!brand) { bad(at + '.brand', 'need'); return; } if (!code) { bad(at + '.code', 'need'); return; }
                    const c = { brand, code }, note = text(x.note, LIM.note, at + '.note'), u = url(x.u, at + '.u'); if (note) c.note = note; if (u) c.u = u;
                    out.push(c);
                });
                if (out.length) kit.codes = out;
            }
        }
        if (raw.legal != null) {
            if (!isObj(raw.legal)) bad('legal', 'shape');
            else {
                const g = raw.legal, mode = MODES.indexOf(g.mode) >= 0 ? g.mode : (g.mode == null ? 'none' : (bad('legal.mode', 'kind'), 'none')), L = { mode };
                for (const k of ['name', 'stage', 'co', 'street', 'zip', 'city', 'country', 'phone', 'vat', 'resp']) { const s = text(g[k], LIM[k], 'legal.' + k); if (s) L[k] = s; }
                const e = mail(g.email, 'legal.email'); if (e) L.email = e;
                if (g.email_show === false) L.email_show = false;
                if (g.biz === true) L.biz = true;
                if (g.small === true) L.small = true;
                const u = url(g.url, 'legal.url'), pu = url(g.privacy_url, 'legal.privacy_url'); if (u) L.url = u; if (pu) L.privacy_url = pu;
                if (mode === 'link' && !u && !errors.some(x => x.at === 'legal.url')) bad('legal.url', 'need');
                if (mode === 'form') { for (const k of ['name', 'street', 'zip', 'city']) if (!L[k] && !errors.some(x => x.at === 'legal.' + k)) bad('legal.' + k, 'need'); }
                if (mode !== 'none' || Object.keys(L).length > 1) kit.legal = L;
            }
        }
        if (Object.keys(kit).length) kit.v = 1;
        if (JSON.stringify(kit).length > LIM.size) bad('', 'big');
        return { kit, errors, ok: !errors.length };
    }
    /* nothing to show at all (a page without a kit looks exactly like before) */
    function empty(kit) { const k = clean(kit).kit; return !(k.bio || k.links || k.social || k.codes || (k.contact && k.contact.email) || hasLegal(k)); }
    function hasLegal(k) { const g = k && k.legal; return !!g && ((g.mode === 'form' && !!g.name) || (g.mode === 'link' && !!g.url)); }
    /* soft advice for the editor, never a refusal: [{at, k}] */
    function advice(kit) {
        const k = clean(kit).kit, g = k.legal, out = [];
        if (g && g.mode === 'form') {
            const mailShown = !!g.email && g.email_show !== false;
            if (!mailShown && !(k.contact && k.contact.form)) out.push({ at: 'legal.email', k: 'wReach' });
            if (g.vat && g.small) out.push({ at: 'legal.vat', k: 'wVat' });
        }
        if ((k.links || []).some(l => l.k === 'shop' && !l.ad)) out.push({ at: 'links', k: 'wAd' });
        return out;
    }

    /* ---- words (EN / DE / ES) ---- */
    const TX = {
        /* the page */
        socialA: ['{n} on {s}', '{n} auf {s}', '{n} en {s}'],
        linksA: ['Links', 'Links', 'Enlaces'],
        tabMeals: ['Meals', 'Essen', 'Comidas'],
        tabLinks: ['Links', 'Links', 'Enlaces'],
        tabsA: ['What to show', 'Was gezeigt wird', 'Qué mostrar'],
        postsLinks: ['Posts with a link', 'Beiträge mit Link', 'Posts con enlace'],
        showAll: ['Show all {n} links', 'Alle {n} Links zeigen', 'Ver los {n} enlaces'],
        showLess: ['Show fewer', 'Weniger zeigen', 'Ver menos'],
        ad: ['Ad', 'Anzeige', 'Anuncio'],
        adA: ['Advertising', 'Werbung', 'Publicidad'],
        codesT: ['Discount codes', 'Rabattcodes', 'Códigos de descuento'],
        codeA: ['{b}: copy the code {c}', '{b}: Code {c} kopieren', '{b}: copiar el código {c}'],
        copied: ['Copied', 'Kopiert', 'Copiado'],
        shopA: ['Open {b}', '{b} öffnen', 'Abrir {b}'],
        contact: ['Contact', 'Kontakt', 'Contacto'],
        contactA: ['Write an e-mail to {n}', 'E-Mail an {n} schreiben', 'Escribir un correo a {n}'],
        imprint: ['Impressum', 'Impressum', 'Aviso legal'],
        privacy: ['Privacy', 'Datenschutz', 'Privacidad'],
        footA: ['Legal information', 'Rechtliches', 'Información legal'],
        newTab: ['opens in a new tab', 'öffnet in neuem Tab', 'se abre en otra pestaña'],
        /* my own prompts */
        addLinks: ['Add your links', 'Füge deine Links hinzu', 'Añade tus enlaces'],
        addLinksS: ['Instagram, shop, codes, Impressum: all under your name.', 'Instagram, Shop, Codes, Impressum: alles unter deinem Namen.', 'Instagram, tienda, códigos, aviso legal: todo bajo tu nombre.'],
        editLinks: ['Edit my links', 'Meine Links bearbeiten', 'Editar mis enlaces'],
        myLinks: ['My links', 'Meine Links', 'Mis enlaces'],
        row: ['My page', 'Meine Seite', 'Mi página'],
        rowS: ['Links, codes, contact, Impressum', 'Links, Codes, Kontakt, Impressum', 'Enlaces, códigos, contacto, aviso legal'],
        /* the Impressum page */
        backPage: ['Back to the page', 'Zurück zur Seite', 'Volver a la página'],
        lgH: ['Legal notice (Impressum)', 'Impressum', 'Aviso legal (Impressum)'],
        lgLaw: ['Information required by § 5 DDG (German law)', 'Angaben gemäß § 5 DDG', 'Datos según el § 5 DDG (ley alemana)'],
        lgWho: ['Operator', 'Betreiber', 'Responsable'],
        lgStage: ['Stage name', 'Künstlername', 'Nombre artístico'],
        lgBiz: ['Commercial provider', 'Geschäftsmäßiger Anbieter', 'Proveedor comercial'],
        lgPost: ['Postal address', 'Postanschrift', 'Dirección postal'],
        lgContact: ['Contact', 'Kontakt', 'Contacto'],
        lgMail: ['E-mail', 'E-Mail', 'Correo'],
        lgPhone: ['Phone', 'Telefon', 'Teléfono'],
        lgVatH: ['VAT', 'Umsatzsteuer', 'IVA'],
        lgVat: ['VAT ID (§ 27 a of the German VAT Act)', 'Umsatzsteuer-ID gemäß § 27 a Umsatzsteuergesetz', 'NIF-IVA (§ 27 a de la ley alemana del IVA)'],
        lgSmall: ['As a small business under § 19 UStG, no VAT is charged.', 'Als Kleinunternehmer im Sinne von § 19 UStG wird keine Umsatzsteuer berechnet.', 'Como pequeño empresario según el § 19 UStG no se cobra IVA.'],
        lgResp: ['Responsible for the content', 'Verantwortlich für den Inhalt', 'Responsable del contenido'],
        lgPriv: ['To the privacy policy', 'Zur Datenschutzerklärung', 'A la política de privacidad'],
        lgBy: ['These details were entered by {n}. LOWiSPIKE only shows them.', 'Diese Angaben stammen von {n}. LOWiSPIKE zeigt sie nur an.', 'Estos datos los escribió {n}. LOWiSPIKE solo los muestra.']
    };
    const LI = { en: 0, de: 1, es: 2 };
    function li(l) { const s = String(l || '').slice(0, 2).toLowerCase(); return LI[s] != null ? s : 'en'; }
    function t(k, l, v, T) { const r = (T || TX)[k]; let s = r ? r[LI[li(l)]] || r[0] : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"'`]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));

    /* ---- line icons (24 px grid, stroke = currentColor): simple pictures of each service, drawn here, nothing fetched ---- */
    const S = (d, fill) => '<svg viewBox="0 0 24 24" fill="' + (fill ? 'currentColor' : 'none') + '" stroke="' + (fill ? 'none' : 'currentColor') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
    const IC = {
        instagram: S('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/>'),
        tiktok: S('<path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8"/><path d="M14 3.5c.4 2.6 2.1 4.3 4.8 4.6"/>'),
        youtube: S('<rect x="2.8" y="6" width="18.4" height="12" rx="4"/><path d="M10.2 9.4l4.6 2.6-4.6 2.6z"/>'),
        pinterest: S('<circle cx="12" cy="12" r="8.7"/><path d="M10 20l2-9.2M9 13.2c-1.6-3 0-5.7 3-5.7s4.3 2.3 3.6 4.8c-.6 2.2-2.4 3.1-4 2"/>'),
        facebook: S('<circle cx="12" cy="12" r="8.7"/><path d="M12.6 20.5v-8.3c0-1.7.9-2.6 2.7-2.4M10 13h5"/>'),
        x: S('<path d="M5 4.5l14 15M19 4.5L5 19.5"/>'),
        threads: S('<path d="M16.5 8.6c-.9-2-2.4-3.1-4.6-3.1-3.2 0-5.2 2.4-5.2 6.5s2 6.5 5.3 6.5c2.6 0 4.5-1.4 4.5-3.5 0-2-1.6-3.1-4-3.1-1.8 0-3 .8-3 2.1"/>'),
        twitch: S('<path d="M5 4h15v10l-4 4h-4l-3 3v-3H5z"/><path d="M11 8v4M15.5 8v4"/>'),
        spotify: S('<circle cx="12" cy="12" r="8.7"/><path d="M7.6 9.6c3-1 6.3-.7 9 .9M8.2 12.6c2.5-.8 5-.5 7.2.8M8.9 15.4c1.9-.5 3.7-.3 5.3.6"/>'),
        podcast: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>'),
        shop: S('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>'),
        news: S('<rect x="3.5" y="6" width="17" height="12.5" rx="2.4"/><path d="M4.5 7.5l7.5 6 7.5-6"/>'),
        chat: S('<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.1A2.5 2.5 0 0 1 4 13.5z"/>'),
        send: S('<path d="M20.5 3.5L3.5 10.5l6 2.5 2.5 6z"/><path d="M9.5 13l5-4.5"/>'),
        pay: S('<rect x="3" y="6" width="18" height="12.5" rx="2.5"/><path d="M3 10.5h18M7 14.5h3"/>'),
        plate: S('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6"/>'),
        website: S('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-3 3.2-3 13.8 0 17M12 3.5c3 3.2 3 13.8 0 17"/>'),
        link: S('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>'),
        mail: S('<rect x="3.5" y="6" width="17" height="12.5" rx="2.4"/><path d="M4.5 7.5l7.5 6 7.5-6"/>'),
        copy: S('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
        check: S('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
        out: S('<path d="M9 5h10v10M19 5L6 18"/>'),
        chev: S('<path d="M9 5l7 7-7 7"/>'),
        down: S('<path d="M5 9l7 7 7-7"/>'),
        up: S('<path d="M5 15l7-7 7 7"/>'),
        plus: S('<path d="M12 5v14M5 12h14"/>'),
        pen: S('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
        trash: S('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>'),
        back: S('<path d="M15 5l-7 7 7 7"/>')
    };
    const SOCIAL_NAME = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', pinterest: 'Pinterest', facebook: 'Facebook', x: 'X', threads: 'Threads', twitch: 'Twitch', spotify: 'Spotify', website: ['Website', 'Website', 'Sitio web'] };
    function socialName(k, l) { const n = SOCIAL_NAME[k]; return Array.isArray(n) ? n[LI[li(l)]] : n || k; }
    const EXT = ' target="_blank" rel="noopener nofollow"';

    /* ---- drawing. Every value goes through esc(); every link was checked by clean() first. ---- */
    /* under the name: the e-mail (only when the person switched it on) and the bio */
    function introHTML(raw, o) {
        o = o || {}; const k = clean(raw).kit, l = o.l, c = k.contact;
        return (c && c.email && c.show ? '<a class="pk-mailline" href="mailto:' + esc(c.email) + '" aria-label="' + esc(t('contactA', l, { n: o.name || '' })) + '">' + esc(c.email) + '</a>' : '') +
            (k.bio ? '<p class="pk-bio">' + esc(k.bio) + '</p>' : '');
    }
    function linkHTML(x, l) {
        const pic = x.m ? '<img alt="" loading="lazy" decoding="async" src="' + esc(x.m) + '">' : IC[iconOf(x)] || IC.link;
        return '<a class="pk-link' + (x.f ? ' is-feat' : '') + '" href="' + esc(x.u) + '"' + EXT + '><i class="pk-th' + (x.m ? ' has-pic' : '') + '" aria-hidden="true">' + pic + '</i>' +
            '<span class="pk-lt"><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span>' +
            (x.ad ? '<em class="pk-ad" aria-label="' + esc(t('adA', l)) + '">' + esc(t('ad', l)) + '</em>' : '<em class="pk-go" aria-hidden="true">' + IC.out + '</em>') + '</a>';
    }
    /* legacy: the link the first editor "pinned" (f), else the first. Nothing is pinned above the food any more. */
    function pinned(k) { const a = (k && k.links) || []; return a.find(x => x.f) || a[0] || null; }
    /* is there anything for the Links tab: link buttons, codes, or the Contact button. Without any: no tab, no tab bar. */
    function hasLinks(raw) { const k = view(raw); return !!(k.links || k.codes || (k.contact && k.contact.email && !k.contact.show)); }
    /* 24 Dec 2026 (Emmanuel on his own page: "the social media should go somewhere else ... why are we doing circles when the whole
       time we were doing not circles"): the network symbols sit directly under the page's link, above the sign and birthday, as
       rounded squares (the shape of the picture tile in a link row), 48 px each, centred, wrapping to a second row from the 7th. */
    function symbolsHTML(raw, o) {
        o = o || {}; const k = view(raw), l = o.l, n = o.name || '';
        if (!k.social) return '';
        const h = SOCIAL.filter(s => k.social[s]).map(s => '<a class="pk-soc pk-sym" href="' + esc(k.social[s]) + '"' + EXT + ' aria-label="' + esc(t('socialA', l, { n, s: socialName(s, l) })) + ' (' + esc(t('newTab', l)) + ')">' + IC[s] + '</a>').join('');
        return h ? '<div class="pk-social">' + h + '</div>' : '';
    }
    /* between the buttons and the food: nothing of the kit any more (no pinned link: every link button lives in the Links tab, so
       no link is ever shown twice and the food starts on the first screen). Only my own empty page says what is missing.
       o: {l, name, own (my own page: the prompt while the kit is empty)} */
    function topHTML(raw, o) {
        o = o || {}; const k = clean(raw).kit, l = o.l;
        const h = o.own && empty(k) ? '<button type="button" class="pk-prompt" data-pk="edit">' + IC.plus + '<span><b>' + esc(t('addLinks', l)) + '</b><small>' + esc(t('addLinksS', l)) + '</small></span></button>' : '';
        return h ? '<div class="pk-block pk-top">' + h + '</div>' : '';
    }
    /* the Links tab: EVERY link button in the person's order (5, then "Show all N links"), the codes, Contact. o: {l, name, open} */
    function linksHTML(raw, o) {
        o = o || {}; const k = view(raw), l = o.l, n = o.name || '';
        let h = '';
        if (k.links) {
            const all = k.links, cut = !o.open && all.length > LIM.shown, list = cut ? all.slice(0, LIM.shown) : all;
            h += '<div class="pk-links" role="list" aria-label="' + esc(t('linksA', l)) + '">' + list.map(x => '<div role="listitem">' + linkHTML(Object.assign({}, x, { f: false }), l) + '</div>').join('') + '</div>' +
                (all.length > LIM.shown ? '<button type="button" class="pk-all" data-pk="all" aria-expanded="' + !cut + '">' + esc(cut ? t('showAll', l, { n: all.length }) : t('showLess', l)) + (cut ? IC.down : IC.up) + '</button>' : '');
        }
        if (k.codes) h += '<div class="pk-codes" role="group" aria-label="' + esc(t('codesT', l)) + '">' + k.codes.map((c, i) =>
            '<span class="pk-codew"><button type="button" class="pk-code" data-pk="code" data-i="' + i + '" data-code="' + esc(c.code) + '" aria-label="' + esc(t('codeA', l, { b: c.brand, c: c.code })) + '">' +
            '<span class="pk-cb">' + esc(c.brand) + '</span><b>' + esc(c.code) + '</b><i aria-hidden="true">' + IC.copy + '</i></button>' +
            (c.u ? '<a class="pk-codeu" href="' + esc(c.u) + '"' + EXT + ' aria-label="' + esc(t('shopA', l, { b: c.brand })) + ' (' + esc(t('newTab', l)) + ')">' + IC.out + '</a>' : '') +
            (c.note ? '<small class="pk-cn">' + esc(c.note) + '</small>' : '') + '</span>').join('') + '</div>';
        if (k.contact && k.contact.email && !k.contact.show) h += '<a class="ld-btn ld-btn--glass pk-contact" href="mailto:' + esc(k.contact.email) + '" aria-label="' + esc(t('contactA', l, { n })) + '">' + IC.mail + '<span>' + esc(t('contact', l)) + '</span></a>';
        return h ? '<div class="pk-block pk-linkstab">' + h + '</div>' : '';
    }
    /* the two tabs under the buttons (only when there is something for Links): Meals | Links. o: {l, tab: 'meals'|'links', n: links count} */
    function tabsHTML(o) {
        o = o || {}; const l = o.l, tab = (k, ic, w) => '<button type="button" role="tab" data-pk="tab" data-k="' + k + '" aria-selected="' + (o.tab === k) + '">' + ic + '<span>' + esc(w) + '</span></button>';
        return '<div class="pk-tabs" role="tablist" aria-label="' + esc(t('tabsA', l)) + '">' + tab('meals', IC.plate, t('tabMeals', l)) + tab('links', IC.link, t('tabLinks', l)) + '</div>';
    }
    /* the quiet footer at the very bottom of the page */
    function footHTML(raw, o) {
        o = o || {}; const k = clean(raw).kit, l = o.l, g = k.legal, parts = [];
        if (hasLegal(k)) parts.push(g.mode === 'link' ? '<a href="' + esc(g.url) + '"' + EXT + '>' + esc(t('imprint', l)) + '</a>' : '<button type="button" data-pk="legal">' + esc(t('imprint', l)) + '</button>');
        if (g && g.privacy_url) parts.push('<a href="' + esc(g.privacy_url) + '"' + EXT + '>' + esc(t('privacy', l)) + '</a>');
        return parts.length ? '<nav class="pk-foot" aria-label="' + esc(t('footA', l)) + '">' + parts.join('<i aria-hidden="true">·</i>') + '</nav>' : '';
    }
    /* the Impressum page from the form: every field that was given, nothing for an empty one. o: {l, name (the page's name), back: false to leave the Back link out} */
    function legalHTML(raw, o) {
        o = o || {}; const k = clean(raw).kit, l = o.l, g = k.legal;
        if (!g || g.mode !== 'form' || !g.name) return '';
        const line = s => '<span>' + esc(s) + '</span>', sec = (h, body) => (body ? '<section><h3>' + esc(h) + '</h3>' + body + '</section>' : '');
        const addr = [g.co ? line('c/o ' + g.co.replace(/^c\/o\s+/i, '')) : '', g.street ? line(g.street) : '', g.zip || g.city ? line([g.zip, g.city].filter(Boolean).join(' ')) : '', g.country ? line(g.country) : ''].join('');
        const mailOn = !!g.email && g.email_show !== false;
        const contact = (mailOn ? '<span>' + esc(t('lgMail', l)) + ': <a href="mailto:' + esc(g.email) + '">' + esc(g.email) + '</a></span>' : '') +
            (g.phone ? '<span>' + esc(t('lgPhone', l)) + ': <a href="tel:' + esc(g.phone.replace(/[^0-9+]/g, '')) + '">' + esc(g.phone) + '</a></span>' : '');
        const vat = (g.vat ? line(t('lgVat', l) + ': ' + g.vat) : '') + (g.small && !g.vat ? line(t('lgSmall', l)) : '');
        return '<article class="pk-legal" lang="' + li(l) + '">' +
            (o.back === false ? '' : '<button type="button" class="pk-lback" data-pk="legal-back">' + IC.back + '<span>' + esc(t('backPage', l)) + '</span></button>') +
            '<h1>' + esc(t('lgH', l)) + '</h1><h2>' + esc(t('lgLaw', l)) + '</h2>' +
            sec(t('lgWho', l), line(g.name) + (g.stage ? line(t('lgStage', l) + ': ' + g.stage) : '') + (g.biz ? line(t('lgBiz', l)) : '')) +
            sec(t('lgPost', l), addr) + sec(t('lgContact', l), contact) + sec(t('lgVatH', l), vat) +
            sec(t('lgResp', l), g.resp ? line(g.resp) + addr : '') +
            (g.privacy_url ? '<p class="pk-lpriv"><a href="' + esc(g.privacy_url) + '"' + EXT + '>' + esc(t('lgPriv', l)) + '</a></p>' : '') +
            '<p class="pk-lby">' + esc(t('lgBy', l, { n: o.name || g.stage || g.name })) + '</p></article>';
    }

    const core = { LIM, SOCIAL, KINDS, MODES, URL_RE, MAIL_RE, MEAL_RE, TX, IC, txt, len, okUrl, okMail, fixUrl, hostOf, known, iconOf, suggestTitle, socialUrl, socialShow, socialName,
        clean, empty, hasLegal, advice, t, li, esc, pinned, hasLinks, profileOf, plainTitle, sameUrl, pathOf, urlParts: parts, promote, view, symbolsHTML, introHTML, linkHTML, topHTML, linksHTML, tabsHTML, footHTML, legalHTML };
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiPageKitCore = core;
})(typeof window !== 'undefined' ? window : globalThis);
