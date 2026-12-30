// @ts-nocheck
// DO NOT EDIT HERE: this is page-kit-core.js, unchanged, written by scripts/sync-creator-prep-core.cjs.
const module = { exports: {} };
/* page-kit-core.js, 24 Dec 2026: the creator page's own things (DECISIONS.md "the creator page: links, social, codes, contact,
   Impressum"). Emmanuel, 24 Dec 2026: "I want it to be a link tree alternative for food creators ... in Germany, everyone needs a
   Impressum, there was no place to be able to add our own Impressum ... I want it to be a beacon alternative."
   Pure rules and drawing, no DOM: the same file runs in the app, on the visitor page (u/index.html) and in node
   (tests/page-kit-20261224.test.cjs). The server keeps the same rules (supabase/tx/page_kit_20261224.sql page_kit_clean, the only way a kit is stored); the limits below and the ones in that file must stay equal (the test compares them).

   The kit (public.page_kits.kit jsonb, one row per person, read and written only through the page_kit_* functions), every part optional, unknown keys dropped:
   { v: 1,
     bio: text <= 160,
     links: [ { t: title <= 60, u: https link, s?: second line <= 40, g?: a small label on the big tile <= 16 ("My brand"),
                k?: 'shop' | 'news' | 'podcast', ad?: true (shows "Ad"), f?: true (featured, at most one),
                p?: the link's own picture in OUR storage (the person's own folder, link-...) | m?: one of the person's own
                meal photos as the picture; a link carries p or m, p wins (25 Dec 2026, "every tile can have a picture"),
                c?: [ { t: name <= 60, u: https link, s?: line <= 40, p? | m? (as above), ad?: true } ] what is INSIDE the link
                (25 Dec 2026, "a link can open like a box"): 1 to 6 things, 24 on the whole page; they do not count towards
                the 24 links; a thing never carries c itself (no box inside a box) } ]   (max 24),
     social: { instagram | tiktok | youtube | pinterest | facebook | x | threads | twitch | spotify | website : https link },
     no: [ network names ]   the order of the networks' boxes as the person arranged them (25 Dec 2026, "channels change
         places"): known names only, never website, each once; the page shows these first, then the others as before,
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

    const LIM = { bio: 160, links: 24, title: 60, sub: 40, tag: 16, inside: 6, insideAll: 24, url: 500, codes: 8, brand: 40, code: 30, note: 60, email: 120,
        name: 80, stage: 60, co: 80, street: 80, zip: 12, city: 60, country: 60, phone: 30, vat: 20, resp: 120, shown: 5, size: 40000 };
    const SOCIAL = ['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify', 'website'];
    const KINDS = ['shop', 'news', 'podcast'];
    const MODES = ['form', 'link', 'none'];
    /* the same two patterns the server uses (page_kit_20261224.sql page_kit_url / page_kit_mail) */
    const URL_RE = /^https:\/\/[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}(:[0-9]{1,5})?([/?#][A-Za-z0-9._~:/?#@!$&()*+,;=%\[\]-]*)?$/i;
    const MAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}$/i;
    /* the person's own meal photo (profile-page.js SRC_RE, the same storage rule): [1] is the member id it belongs to */
    const MEAL_RE = /^https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$/;
    /* 25 Dec 2026: a link's own picture, in OUR storage and the person's own folder (uploaded by them, or copied there by the
       page-import function). The same pattern as supabase/tx/page_kit_pics_20261225.sql (tests/page-pics-app-20261225.test.cjs
       compares the two texts): [1] is the member id it belongs to. Nothing from another host is ever a link's picture. */
    const PIC_RE = /^https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/link-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png)$/;
    /* what a tile may draw: a link picture or a meal photo of our storage, and nothing else (the drawing asks again) */
    const ownPic = v => typeof v === 'string' && (PIC_RE.test(v) || MEAL_RE.test(v));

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
       line, no picture (neither p nor m), no Ad mark, nothing inside (c)) moved to that network's symbol, when the network has no symbol yet; the same account saved
       as a symbol AND as such a button keeps the symbol only. The first editor saved "Instagram" as a button; this is how the
       page draws it as a symbol without anyone retyping it. Used for drawing (view) and when the guide loads a page (tidy). */
    function promote(kit) {
        const k = kit || {}, a = Array.isArray(k.links) ? k.links : null; if (!a) return k;
        /* 25 Dec 2026 ("channels change places"): on a page its owner has arranged in Move (it carries `no`) only the FIRST
           link of a network is taken for its symbol. A plain account link that stands after another link of the same network
           stays where the person put it (seen): that is how a second account can come before the one that used to be first.
           A page without `no` is read exactly as before. */
        const soc = Object.assign({}, k.social), keep = [], seen = {}, own = Array.isArray(k.no) && k.no.length > 0;
        for (const x of a) {
            const cn = x && !x.ad && !x.k && !x.c ? profileOf(x.u) : '', net = cn && !x.s && !x.m && !x.p ? cn : '';
            if (net && plainTitle(x.t, net, x.u) && (sameUrl(soc[net], x.u) || (!soc[net] && !(own && seen[net])))) { if (!soc[net]) soc[net] = x.u; seen[net] = true; continue; }
            if (cn) seen[cn] = true;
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
                const out = []; let feat = false, inside = 0, kept = 0;
                raw.links.slice(0, LIM.links).forEach((x, i) => {
                    const at = 'links.' + i; if (!isObj(x)) { bad(at, 'shape'); return; }
                    const u = url(x.u, at + '.u'), t = text(x.t, LIM.title, at + '.t');
                    if (!u) { if (x.u == null || x.u === '') bad(at + '.u', 'need'); return; }
                    if (!t) { bad(at + '.t', 'need'); return; }
                    const l = { t, u }, s = text(x.s, LIM.sub, at + '.s'); if (s) l.s = s;
                    /* 25 Dec 2026: a small label shown on the big tile ("My brand"): text, at most 16 characters */
                    const tag = text(x.g, LIM.tag, at + '.g'); if (tag) l.g = tag;
                    if (x.k != null && x.k !== '') { if (KINDS.indexOf(x.k) >= 0) l.k = x.k; else bad(at + '.k', 'kind'); }
                    if (x.ad === true) l.ad = true;
                    if (x.f === true && !feat) { l.f = true; feat = true; }
                    if (x.m != null && x.m !== '') { const mm = typeof x.m === 'string' ? MEAL_RE.exec(x.m) : null; if (mm && (!o.uid || mm[1] === o.uid)) l.m = x.m; else bad(at + '.m', 'photo'); }
                    /* 25 Dec 2026: the link's own picture in OUR storage, only the person's own folder, only a link-... picture
                       file. A link carries m or p; when both are sent, p is kept (m is still checked first, as the server does). */
                    if (x.p != null && x.p !== '') { const mm = typeof x.p === 'string' ? PIC_RE.exec(x.p) : null; if (mm && (!o.uid || mm[1] === o.uid)) { delete l.m; l.p = x.p; } else bad(at + '.p', 'photo'); }
                    /* 25 Dec 2026 ("a link can open like a box"): what is inside this link: 1 to 6 things (name, https link, line,
                       picture, Ad) by the link's own rules, 24 on the whole page, and never a box inside a box. The same checks in
                       the same order as supabase/tx/page_kit_box_20261225.sql; here a bad thing is left out and named, there the
                       kit is refused. */
                    if (x.c != null) {
                        if (!Array.isArray(x.c)) bad(at + '.c', 'shape');
                        else {
                            if (x.c.length > LIM.inside) bad(at + '.c', 'many');
                            inside += x.c.length;
                            if (x.c.length <= LIM.inside && inside > LIM.insideAll) bad(at + '.c', 'many');
                            const things = [];
                            x.c.slice(0, Math.max(0, Math.min(LIM.inside, LIM.insideAll - kept))).forEach((y, j) => {
                                const ca = at + '.c.' + j; if (!isObj(y)) { bad(ca, 'shape'); return; }
                                if (y.c != null) bad(ca + '.c', 'shape');
                                const cu = url(y.u, ca + '.u'); if (!cu) { if (y.u == null || y.u === '') bad(ca + '.u', 'need'); return; }
                                const ct = text(y.t, LIM.title, ca + '.t'); if (!ct) { if (!errors.some(e => e.at === ca + '.t')) bad(ca + '.t', 'need'); return; }
                                const th = { t: ct, u: cu }, cs = text(y.s, LIM.sub, ca + '.s'); if (cs) th.s = cs;
                                if (y.ad === true) th.ad = true;
                                if (y.m != null && y.m !== '') { const mm = typeof y.m === 'string' ? MEAL_RE.exec(y.m) : null; if (mm && (!o.uid || mm[1] === o.uid)) th.m = y.m; else bad(ca + '.m', 'photo'); }
                                if (y.p != null && y.p !== '') { const mm = typeof y.p === 'string' ? PIC_RE.exec(y.p) : null; if (mm && (!o.uid || mm[1] === o.uid)) { delete th.m; th.p = y.p; } else bad(ca + '.p', 'photo'); }
                                things.push(th);
                            });
                            if (things.length) { l.c = things; kept += things.length; }
                        }
                    }
                    out.push(l);
                });
                if (out.length) kit.links = out;
            }
        }
        if (raw.social != null) {
            if (!isObj(raw.social)) bad('social', 'shape');
            else { const s = {}; for (const k of SOCIAL) { const u = url(raw.social[k], 'social.' + k); if (u) s[k] = u; } if (Object.keys(s).length) kit.social = s; }
        }
        /* 25 Dec 2026 ("channels change places"): the order of the networks' boxes. Unknown names, website, a name twice and
           everything after the 20th entry are dropped without an error (the server does the same): an order never costs a save. */
        if (raw.no != null) {
            if (!Array.isArray(raw.no)) bad('no', 'shape');
            else { const a = []; for (const n of raw.no.slice(0, 20)) if (typeof n === 'string' && n !== 'website' && SOCIAL.indexOf(n) >= 0 && a.indexOf(n) < 0) a.push(n); if (a.length) kit.no = a; }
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
        /* 24 Dec 2026 (night), the bento box. Emmanuel: "The only thing that I would change is the name meals. We call it recipe." */
        recipes: ['Recipes', 'Rezepte', 'Recetas'],
        oneRecipe: ['1 recipe', '1 Rezept', '1 receta'],
        nRecipes: ['{n} recipes', '{n} Rezepte', '{n} recetas'],
        seeAll: ['See all', 'Alle ansehen', 'Ver todas'],
        seeAllA: ['See all {n} recipes', 'Alle {n} Rezepte ansehen', 'Ver las {n} recetas'],
        allT: ['{n}’s recipes', 'Rezepte von {n}', 'Recetas de {n}'],
        allMine: ['Your recipes', 'Deine Rezepte', 'Tus recetas'],
        allEmptyT: ['No recipes yet', 'Noch keine Rezepte', 'Aún no hay recetas'],
        allEmptyO: ['{n} hasn’t shared a recipe yet.', '{n} hat noch kein Rezept geteilt.', '{n} todavía no ha compartido ninguna receta.'],
        allEmptyMe: ['Post a food photo in Chat and its recipe shows here.', 'Teile ein Essensfoto im Chat, dann erscheint das Rezept hier.', 'Publica una foto de comida en el chat y su receta aparecerá aquí.'],
        openCam: ['Open the camera', 'Kamera öffnen', 'Abrir la cámara'],
        addRecipe: ['Add your first recipe', 'Füge dein erstes Rezept hinzu', 'Añade tu primera receta'],
        recErr: ['Couldn’t load the recipes.', 'Rezepte konnten nicht laden.', 'No se pudieron cargar las recetas.'],
        retry: ['Try again', 'Nochmal', 'Reintentar'],
        channels: ['{n} channels', '{n} Kanäle', '{n} canales'],
        /* 25 Dec 2026: an account whose link carries no name (youtube.com/channel/UC...) said "youtube.com" under "YouTube" */
        chan1: ['Channel', 'Kanal', 'Canal'], prof1: ['Profile', 'Profil', 'Perfil'],
        netOpenA: ['{s}: opens {n} channels', '{s}: öffnet {n} Kanäle', '{s}: abre {n} canales'],
        /* 25 Dec 2026, "a link can open like a box": a link with things inside says what a tap does; N = the link itself + its things */
        inOpenA: ['{s}: opens {n} links', '{s}: öffnet {n} Links', '{s}: abre {n} enlaces'],
        more: ['+{n} more', '+{n} mehr', '+{n} más'],
        moreA: ['{n} more links: opens the list', '{n} weitere Links: öffnet die Liste', '{n} enlaces más: abre la lista'],
        moreT: ['More links', 'Weitere Links', 'Más enlaces'],
        codes: ['Codes', 'Codes', 'Códigos'],
        codesN: ['{n} codes', '{n} Codes', '{n} códigos'],
        codesA: ['Discount codes: opens {n}', 'Rabattcodes: öffnet {n}', 'Códigos de descuento: abre {n}'],
        video: ['Video', 'Video', 'Vídeo'],
        /* 25 Dec 2026 ("a preview for podcast and video") */
        playHere: ['Play here', 'Hier abspielen', 'Reproducir aquí'],
        openIn: ['Open in {s}', 'In {s} öffnen', 'Abrir en {s}'],
        playNote: ['Nothing is loaded from {s} until you tap Play here.', 'Von {s} wird erst etwas geladen, wenn du auf „Hier abspielen“ tippst.', 'No se carga nada de {s} hasta que tocas «Reproducir aquí».'],
        playFrom: ['The player comes from {s}.', 'Der Player kommt von {s}.', 'El reproductor es de {s}.'],
        playOpenA: ['{s}: opens the preview', '{s}: öffnet die Vorschau', '{s}: abre la vista previa'],
        playerT: ['{s} player: {t}', '{s}-Player: {t}', 'Reproductor de {s}: {t}'],
        aboutA: ['About {n}: opens the details', 'Über {n}: öffnet die Details', 'Sobre {n}: abre los detalles'],
        close: ['Close', 'Schließen', 'Cerrar'],
        back: ['Back', 'Zurück', 'Atrás'],
        madeWith: ['Made with LOWiSPIKE', 'Erstellt mit LOWiSPIKE', 'Hecho con LOWiSPIKE'],
        madeA: ['Made with LOWiSPIKE: get your own page', 'Erstellt mit LOWiSPIKE: hol dir deine eigene Seite', 'Hecho con LOWiSPIKE: consigue tu propia página'],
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
        addLinksS: ['Instagram, shop, codes, Impressum: all in one box.', 'Instagram, Shop, Codes, Impressum: alles in einer Box.', 'Instagram, tienda, códigos, aviso legal: todo en una caja.'],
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
        /* 25 Dec 2026 ("our own design for network tiles"): these three are drawn again, because the symbol is now the face of the tile:
           TikTok's note is larger, YouTube's play mark is solid, Threads has its inner loop (it read as a "6") */
        tiktok: S('<path d="M13.8 3v11.9a4.2 4.2 0 1 1-4.2-4.2"/><path d="M13.8 3c.4 2.9 2.3 4.8 5.3 5.1"/>'),
        youtube: S('<rect x="2.8" y="6" width="18.4" height="12" rx="4"/><path d="M10.1 9.1l5 2.9-5 2.9z" fill="currentColor"/>'),
        pinterest: S('<circle cx="12" cy="12" r="8.7"/><path d="M10 20l2-9.2M9 13.2c-1.6-3 0-5.7 3-5.7s4.3 2.3 3.6 4.8c-.6 2.2-2.4 3.1-4 2"/>'),
        facebook: S('<circle cx="12" cy="12" r="8.7"/><path d="M12.6 20.5v-8.3c0-1.7.9-2.6 2.7-2.4M10 13h5"/>'),
        x: S('<path d="M5 4.5l14 15M19 4.5L5 19.5"/>'),
        threads: S('<path d="M17.9 8.1c-.9-2.6-2.9-4-5.8-4-4 0-6.4 2.8-6.4 7.9s2.5 7.9 6.5 7.9c3.2 0 5.5-1.9 5.5-4.4 0-2.4-2-3.8-5.2-3.8-2.2 0-3.5.9-3.5 2.4 0 1.3 1 2.2 2.6 2.2 2.2 0 3.4-1.6 3.4-4.5 0-2.2-1-3.3-2.8-3.3-1 0-1.8.4-2.4 1.2"/>'),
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
        tag: S('<path d="M3.5 12.5V5a1.5 1.5 0 0 1 1.5-1.5h7.5l8 8a1.6 1.6 0 0 1 0 2.2l-6.8 6.8a1.6 1.6 0 0 1-2.2 0z"/><circle cx="8.2" cy="8.2" r="1.3"/>'),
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

    /* ---- 24 Dec 2026 (night): the page is ONE bento box (DECISIONS.md "the page is one bento box"). Emmanuel: "if someone opens a
       link tree, everything is in the first page, in the first click ... if I took a screenshot, I should be able to see everything."
       "I like this Japanese bento box style ... even the profile picture, everywhere, even the bio." "What's not important gets
       smaller." "They can just highlight one thing." "When you click on Instagram ... then opens her secondary channels. Like
       opening a bento box." "In threes, so it looks more symmetrical." "We call it recipe."
       slots(kit): what goes where. bento(kit, recipes, box, o): the slots plus every row's height in px for the space there is.
       Both are pure; the page (profile-page.js), the guide's preview (page-guide.js) and the tests use the same two. ---- */
    const NETS = SOCIAL.filter(s => s !== 'website');
    const CAP = 7;   /* tiles for ordinary links on the first screen: 1 highlight + 3 medium + 3 small */
    /* a single video (it gets the play mark); an account or a channel is not one */
    function isVideo(u) {
        const p = parts(u); if (!p) return false; const h = p.host.replace(/^(www|m)\./, ''), a = p.path;
        if (h === 'youtu.be') return a.length > 1;
        if (h === 'youtube.com') return /^\/(watch|shorts\/|live\/|embed\/|playlist)/.test(a);
        if (h === 'vimeo.com') return /^\/\d+/.test(a);
        if (h === 'tiktok.com') return /\/video\/\d+/.test(a);
        if (h === 'instagram.com') return /^\/(reel|reels|tv)\/[^/]+/.test(a);
        if (h === 'twitch.tv') return /^\/videos\/\d+/.test(a);
        if (h === 'facebook.com') return /^\/watch/.test(a) || /\/videos\//.test(a);
        return false;
    }
    /* ---- 25 Dec 2026, a preview for podcast and video (Emmanuel, with another link service's podcast preview as the
       example: "you see how the preview looks like"). A link to ONE show, episode, playlist, album, track or video on a
       service that has an OFFICIAL embeddable player opens a panel on the page; in it one button loads that player.
       mediaOf(u) -> { svc: 'spotify' | 'youtube', kind, id, src } or null. The player's address is DERIVED from the link's own
       text by the exact patterns below: nothing is fetched, nothing is looked up, no other host is ever written.
       - Whole-string patterns, https only, the host spelled out and followed at once by "/" (so no look-alike host such as
         open.spotify.com.evil.example, no user@host, no port), ids of the services' own alphabets and lengths, and a query
         of plain characters only. Anything else is null and the link opens as it always did.
       - An account, a channel or an artist is NOT media (profileOf decides those: they stay network tiles).
       - YouTube plays from www.youtube-nocookie.com (its own privacy-enhanced player host). ---- */
    const Q = '(?:\\?[A-Za-z0-9_=&%.~+-]*)?(?:#[A-Za-z0-9_=&%.~+-]*)?';
    const SPOTIFY_RE = new RegExp('^https://open\\.spotify\\.com/(?:intl-[a-z]{2}/)?(show|episode|playlist|album|track)/([A-Za-z0-9]{22})/?' + Q + '$');
    const YT = 'https://(?:www\\.|m\\.)?youtube\\.com/', YT_ID = /^[A-Za-z0-9_-]{11}$/, YT_LIST = /^[A-Za-z0-9_-]{13,64}$/;
    const YT_PATH_RE = new RegExp('^(?:https://youtu\\.be/|' + YT + '(?:shorts|live|embed)/)([A-Za-z0-9_-]{11})/?' + Q + '$');
    const YT_Q_RE = new RegExp('^' + YT + '(watch|playlist)\\?([A-Za-z0-9_=&%.~+-]+)(?:#[A-Za-z0-9_=&%.~+-]*)?$');
    const MEDIA = { spotify: { name: 'Spotify', icon: 'spotify' }, youtube: { name: 'YouTube', icon: 'youtube' } };
    /* the only two addresses a player is ever loaded from */
    const SP_EMBED = 'https://open.spotify.com/embed/', YT_EMBED = 'https://www.youtube-nocookie.com/embed/';
    function mediaOf(u) {
        if (typeof u !== 'string' || u.length > 300) return null;
        let m = SPOTIFY_RE.exec(u);
        if (m) return { svc: 'spotify', kind: m[1], id: m[2], src: SP_EMBED + m[1] + '/' + m[2] };
        m = YT_PATH_RE.exec(u);
        if (m) return { svc: 'youtube', kind: 'video', id: m[1], src: YT_EMBED + m[1] };
        m = YT_Q_RE.exec(u);
        if (m) {
            /* exactly one v (a video) or, on /playlist, exactly one list; the value must be an id and nothing else */
            const want = m[1] === 'watch' ? 'v' : 'list', got = m[2].split('&').filter(x => x.split('=')[0] === want);
            if (got.length !== 1) return null; const id = got[0].slice(want.length + 1);
            if (want === 'v') return YT_ID.test(id) ? { svc: 'youtube', kind: 'video', id, src: YT_EMBED + id } : null;
            return YT_LIST.test(id) ? { svc: 'youtube', kind: 'playlist', id, src: YT_EMBED + 'videoseries?list=' + id } : null;
        }
        return null;
    }
    /* "@lena.cooks" for an account link; '' where the address carries no readable name (youtube.com/channel/UC...) */
    function handleOf(net, u) {
        const seg = pathOf(u).split('/').filter(Boolean), last = seg[seg.length - 1] || '', before = seg[seg.length - 2] || '';
        if (!last || before === 'channel' || net === 'spotify') return '';
        return '@' + last.replace(/^@/, '');
    }
    /* a title without the network's own name in front ("Instagram: my day" -> "my day"); '' when the title only names the network */
    function ownWords(title, net, u, l) {
        if (plainTitle(title, net, u)) return '';
        const n = socialName(net, l).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return String(title || '').replace(new RegExp('^\\s*' + n + '\\s*[:\u00b7|\u2013\u2014-]?\\s*', 'i'), '').trim() || String(title || '').trim();
    }
    /* 25 Dec 2026 ("every tile can have a picture"): the picture a link's tile draws: its own picture p, else the recipe photo m,
       else none (the symbol). Both passed clean(); the drawing still asks ownPic() before it writes an address. */
    const picOf = x => (x && ownPic(x.p) ? x.p : x && ownPic(x.m) ? x.m : '');
    /* 25 Dec 2026 ("a link can open like a box"): a link with things inside is a tile that opens. Its slot carries
       c: [{t, s, u, icon, pic, ad}] (what the opened box draws after the link itself), ck: 'in:<n>' (the box's key), and
       line: what the big tile says under the name: the person's own second line, else the first three things' names.
       A thing's line is its own; without one it shows its address only when that is another site than the link's (the same
       address under every tile says nothing). */
    const thingsOf = x => { const home = hostOf(x.u); return (x.c || []).map(y => ({ kind: 'link', t: y.t, s: y.s || (hostOf(y.u) !== home ? hostOf(y.u) : ''), u: y.u, icon: iconOf(y), pic: picOf(y), ad: !!y.ad, play: false })); };
    function slots(raw, o) {
        o = o || {}; const l = o.l, k = view(raw), soc = k.social || {}, by = {}, order = [], plain = []; let boxes = 0, plays = 0;
        /* the same account twice (the symbol and a link button) is one channel; it keeps the words and the picture the button had */
        const put = (net, e) => { if (!by[net]) { by[net] = []; order.push(net); } const dup = by[net].find(x => sameUrl(x.u, e.u)); if (!dup) by[net].push(e); else { if (!dup.s && e.s) { dup.t = e.t; dup.s = e.s; } if (!dup.pic && e.pic) dup.pic = e.pic; if (e.ref) dup.ref = e.ref; } };
        const chan = (net, x) => ({ u: x.u, h: handleOf(net, x.u), t: x.t || '', s: x.s || (x.t ? ownWords(x.t, net, x.u, l) : ''), pic: picOf(x) });
        /* 25 Dec 2026 ("the editor is the box"): for the editor alone (o.edit) every tile, channel and thing says where it comes
           from in the kit: ref 'l<i>' = links[i], 'l<i>.<j>' = links[i].c[j], 's:<net>' = social[net], 'x:mail' | 'x:codes' |
           'x:more'; fix: a tile whose place does not follow the order of the links. The page itself never asks for them. */
        const ed = !!o.edit, at = x => 'l' + (k.links || []).indexOf(x), mark = (e, ref, fix) => { if (ed) { e.ref = ref; if (fix) e.fix = true; } return e; };
        for (const net of NETS) if (soc[net]) put(net, mark(chan(net, { u: soc[net] }), 's:' + net));
        /* a page saved before the guide may still carry a pin: it means "first", as it does in the editor (page-guide-core.js finish) */
        const links = (k.links || []).slice(), pin = links.findIndex(x => x && x.f);
        if (pin > 0) links.unshift(links.splice(pin, 1)[0]);
        for (const x of links) {
            const net = !x.ad && !x.k && !x.c ? profileOf(x.u) : '';
            if (net && NETS.indexOf(net) >= 0) put(net, mark(chan(net, x), ed ? at(x) : ''));
            else {
                const tile = { kind: 'link', t: x.t, s: x.s || hostOf(x.u), u: x.u, icon: iconOf(x), pic: picOf(x), g: x.g || '', ad: !!x.ad, play: isVideo(x.u) };
                if (ed) mark(tile, at(x));
                if (x.c && x.c.length) { tile.c = thingsOf(x); tile.ck = 'in:' + boxes++; tile.line = x.s || tile.c.slice(0, 3).map(y => y.t).join(' \u00b7 '); if (ed) tile.c.forEach((y, j) => mark(y, tile.ref + '.' + j)); }
                /* 25 Dec 2026 ("a preview for podcast and video"): one show, episode or video with an official player opens its
                   preview (mk = the panel's key). A link with things inside opens its own box instead, as before. */
                else { const md = mediaOf(x.u); if (md) { tile.media = md; tile.mk = 'play:' + plays++; if (x.s) tile.own = x.s; } }
                plain.push(tile);
            }
        }
        if (soc.website) plain.push(mark({ kind: 'link', t: socialName('website', l), s: hostOf(soc.website), u: soc.website, icon: 'website', pic: '', ad: false, play: false }, 's:website', true));
        /* `pic` is the picture of the first channel that has one. Since 25 Dec 2026 the page's network tile does not draw it
           (socHTML: our own design, no photo); in the opened box every channel wears its own. A fourth network and the ones
           after it are ordinary tiles: they show the network's symbol too, never a photo. */
        /* 25 Dec 2026 ("channels change places"): the networks the person put in an order of their own come first, in that
           order; the others follow as they always did. `nets` (all of them, in page order) is for the editor's Move. */
        if (k.no && k.no.length) { const at = n => { const i = k.no.indexOf(n); return i < 0 ? k.no.length + order.indexOf(n) : i; }; order.sort((a, b) => at(a) - at(b)); }
        const nets = order.slice(0, 3).map(net => ({ net, name: socialName(net, l), icon: net, list: by[net], n: by[net].length, pic: (by[net].find(x => x.pic) || {}).pic || '' }));
        for (const net of order.slice(3)) for (const c of by[net]) plain.push(mark({ kind: 'link', t: socialName(net, l), s: c.h || c.s || noName(net, l), u: c.u, icon: net, pic: '', ad: false, play: false }, c.ref, true));
        if (k.contact && k.contact.email) plain.push(mark({ kind: 'mail', t: t('contact', l), s: k.contact.show ? k.contact.email : '', u: 'mailto:' + k.contact.email, icon: 'mail', pic: '', ad: false, play: false }, 'x:mail', true));
        const codes = k.codes || [], special = codes.length ? [mark({ kind: 'codes', t: t('codes', l), s: codes.length === 1 ? codes[0].brand : t('codesN', l, { n: codes.length }), icon: 'tag', n: codes.length }, 'x:codes', true)] : [];
        let tiles, more = [];
        if (plain.length + special.length <= CAP) tiles = plain.concat(special);
        else { const keep = CAP - 1 - special.length; more = plain.slice(keep); tiles = plain.slice(0, keep).concat(special, [mark({ kind: 'more', t: t('more', l, { n: more.length }), s: '', icon: 'plus', n: more.length }, 'x:more', true)]); }
        /* the big tile is a link (the first one); a page whose first tile is Contact or Codes has no big tile */
        const high = tiles[0] && tiles[0].kind === 'link' ? tiles[0] : null, rest = high ? tiles.slice(1) : tiles, r = rest.length, cut = r <= 3 ? r : r === 4 ? 2 : 3;
        /* the small label belongs to the big tile only: no other tile shows or says one */
        for (const x of rest.concat(more)) if (x.g) x.g = '';
        return { high, mid: rest.slice(0, cut), small: rest.slice(cut), soc: nets, nets: order.slice(), more, codes, links: plain.length, bio: k.bio || '', empty: empty(k) };
    }
    /* the shape of the recipe block for n recipes */
    function recipeShape(n, o) { o = o || {}; if (o.noRecipes) return ''; if (o.loading && !n) return 'five'; if (o.err && !n) return 'err'; return n >= 5 ? 'five' : n === 4 ? 'four' : n === 3 ? 'three' : n === 2 ? 'two' : n === 1 ? 'one' : o.own ? 'add' : ''; }
    const SIZE = { top: 8, foot: 36, pad: 8, gap: 6, maxW: 460,
        /* 25 Dec 2026 ("on the iPad it looks bad. On the computer also it looks bad"): the two layouts of a big screen.
           lg: one larger column from 700 x 700; two: two panes in one box when the screen is wide and low. */
        lg: { minW: 700, minH: 700, maxW: 640, side: 24, top: 24, under: 12, pad: 10, gap: 8, u: 1.66 },
        two: { minW: 900, minH: 560, ratio: 1.1, maxW: 1080, left: .42, minTray: 360, uL: 1.3, uR: 1.6 } };
    /* which layout a screen gets: '' (a phone: today's rules), 'lg' or 'two'. two needs something for its right pane. */
    function modeOf(box, o, S) {
        o = o || {}; box = box || {}; const w = +box.w || 0, h = +box.h || 0;
        if (o.force != null) return o.force === 'two' || o.force === 'lg' ? o.force : '';   /* the editor decided already (page-guide-core.js editBento) */
        if (o.only || o.natural || !(h > 0)) return '';
        const T = SIZE.two, L = SIZE.lg, links = !!S && (!!S.high || S.mid.length > 0 || S.soc.length > 0 || S.small.length > 0 || (!!o.addLinks && S.empty) || !!o.edit);
        if (links && w >= T.minW && h >= T.minH && w >= T.ratio * h) return 'two';
        return w >= L.minW && h >= L.minH ? 'lg' : '';
    }
    /* every row's smallest, ideal and largest height. big: the larger type of a big screen needs larger smallest sizes. */
    function rowSizes(S, shape, o, u, big, gap) {
        const R = Math.round, rows = [], only = o.only;
        const act = o.acts ? (big ? 56 : 54) : 0;   /* 28 Dec 2026: the row of buttons under the name (another member's page) */
        const lk = o.link ? 20 : 0;   /* 30 Dec 2026: the link under the name is a button (30 px and its air) and no longer a line (16 px) */
        if (only !== 'links') rows.push(big ? { k: 'head', min: 156 + act + lk, ideal: 196 + act + lk, max: 196 + act + lk } : { k: 'head', min: 124 + act + lk, ideal: 146 + act + lk, max: 146 + act + lk });
        if (only === 'head') { /* the header alone */ }
        else if (shape === 'add') rows.push(big ? { k: 'rec', min: 64, ideal: 64, max: 64 } : { k: 'rec', min: 56, ideal: 56, max: 56 });
        else if (shape === 'err') rows.push(big ? { k: 'rec', min: 96, ideal: 108, max: 120 } : { k: 'rec', min: 84, ideal: 96, max: 104 });
        else if (shape === 'one' || shape === 'two') rows.push({ k: 'rec', min: big ? 130 : 96, ideal: R(132 * u), max: R(160 * u) });
        else if (shape) rows.push({ k: 'rec', min: big ? 2 * 86 + gap : 142, ideal: 2 * R(100 * u) + gap, max: 2 * R(116 * u) + gap });
        if (only !== 'head') {
        if (o.addLinks && S.empty) rows.push(big ? { k: 'add', min: 72, ideal: 72, max: 72 } : { k: 'add', min: 64, ideal: 64, max: 64 });
        if (S.high) rows.push({ k: 'high', min: big ? 100 : 72, ideal: R(112 * u), max: R(128 * u) });
        /* 25 Dec 2026 ("the editor is the box"): the editor's own dashed rows go through the same solver, so a pane still ends
           where the other ends. o.edit = { add: 'mid' | 'end' | '' (where "Add a link" stands), soc: true (no network yet) } */
        const E = o.edit || null, free = k => (big ? { k, min: 64, ideal: 70, max: 76 } : { k, min: 58, ideal: 62, max: 66 });
        if (S.mid.length) rows.push(S.mid.length === 1 ? (big ? { k: 'mid', min: 72, ideal: 80, max: 88, n: 1 } : { k: 'mid', min: 60, ideal: 64, max: 68, n: 1 }) : { k: 'mid', min: big ? 108 : 84, ideal: R(92 * u), max: R(98 * u), n: S.mid.length });
        if (E && E.add === 'mid') rows.push(free('fadd'));
        if (E && E.soc && !S.soc.length) rows.push(free('fsoc'));
        if (S.soc.length) rows.push(S.soc.length === 1 ? (big ? { k: 'soc', min: 88, ideal: 104, max: 120, n: 1 } : { k: 'soc', min: 72, ideal: 88, max: 100, n: 1 }) : { k: 'soc', min: big ? 124 : 92, ideal: R(150 * u), max: R(176 * u), n: S.soc.length });
        if (S.small.length) rows.push(big ? { k: 'small', min: 52, ideal: 60, max: 64, n: S.small.length } : { k: 'small', min: 44, ideal: 48, max: 52, n: S.small.length });
        if (E && E.add === 'end') rows.push(free('fadd'));
        /* nothing at all under the header (no recipe, no link) on somebody else's page: one quiet compartment says so in words */
        if (!only && rows.length === 1 && !o.loading && !o.quiet) rows.push(big ? { k: 'none', min: 96, ideal: 108, max: 120 } : { k: 'none', min: 84, ideal: 96, max: 104 });
        }
        for (const x of rows) { x.ideal = Math.max(x.min, x.ideal); x.max = Math.max(x.ideal, x.max); }   /* a narrow tray scales the ideal down, never under the minimum */
        return rows;
    }
    /* bento(kit, recipes, box, o) -> { slots, shape, rows: [{k, h, n}], w, h, total, fits, scroll, tight, template, mode, lift, panes }
       recipes: a number or a list. box: { w, h, top, bottom, side } = the screen the page has (width, height), what is taken
       above and below the page (safe areas; top defaults to 8) and the margin left and right of the tray (8; 6 under 360 px). o: { l, own (my own view: 0 recipes draws "Add your first recipe"), addLinks (my own view
       and the page is still empty: "Add your links"), loading, err, foot (a footer line is drawn), natural (no height
       to fill, every row at its ideal size: the guide's preview), only: 'head' | 'links' (my Feed tab: the header alone above
       the Feed's own tabs, the link rows alone in its Links tab; both natural), noRecipes }.
       mode (25 Dec 2026): '' = a phone, exactly as before; 'lg' = one larger column (a tablet upright, a tall window); 'two' =
       two panes in one box (a tablet on its side, a computer): panes = { l: {template, w}, r: {template, w} } and every row
       carries p: 'l' | 'r'. lift: px the box is pushed down so it sits in the middle of a screen it does not fill. */
    function bento(raw, recipes, box, o) {
        o = o || {}; box = box || {};
        const only = o.only === 'head' || o.only === 'links' ? o.only : '';
        if (only === 'links') o = Object.assign({}, o, { noRecipes: true });
        const S = o.slots || slots(raw, o), n = typeof recipes === 'number' ? Math.max(0, recipes | 0) : (recipes || []).length, shape = recipeShape(n, o);
        if (o.wall && !only && !o.edit && n > 0 && !S.soc.length) return wallPage(S, n, box, o);
        const mode = modeOf(box, o, S);
        if (mode === 'two') { const B = twoPanes(S, n, shape, box, o); if (B) return B; }
        const big = mode !== '', G = big ? SIZE.lg : SIZE, gap = G.gap, pad = G.pad;
        const bw = Math.max(240, +box.w || 390), side = big ? G.side : box.side != null ? Math.max(0, +box.side || 0) : only ? 0 : bw < 360 ? 6 : 8, w = Math.min(bw - 2 * side, G.maxW), W = w - 2 * pad;
        const u = Math.max(.85, Math.min(big ? G.u : 1.2, W / 374));
        const rows = rowSizes(S, shape, o, u, big, gap), hi = rows[0].ideal, lo = rows[0].min;
        const top0 = box.top != null ? Math.max(0, +box.top || 0) : SIZE.top, top = big ? Math.max(top0, G.top, cornerTop(o, bw, w)) : top0, foot = (o.foot ? SIZE.foot : 8) + Math.max(0, +box.bottom || 0) + (big ? G.under : 0);
        const fixed = top + foot + 2 * pad + gap * Math.max(0, rows.length - 1);
        const sum = f => rows.reduce((a, x) => a + f(x), 0), body = rows.slice(1);
        const A = only || o.natural || !(+box.h > 0) ? Infinity : box.h - fixed;
        let scroll = false, tight = false;
        const between = (head, tf) => { rows[0].h = head; for (const x of body) x.h = Math.floor(x.min + tf * (x.ideal - x.min)); };
        if (A === Infinity) for (const x of rows) x.h = x.ideal;
        else if (A >= sum(x => x.ideal)) { const extra = A - sum(x => x.ideal), room = sum(x => x.max - x.ideal); rows[0].h = hi; for (const x of body) x.h = Math.floor(x.ideal + (room ? Math.min(1, extra / room) * (x.max - x.ideal) : 0)); }
        else {
            const least = body.reduce((a, x) => a + x.min, 0), span = body.reduce((a, x) => a + x.ideal - x.min, 0);
            if (A >= hi + least) between(hi, span ? (A - hi - least) / span : 0);
            else if (A >= lo + least) { tight = true; between(lo, span ? (A - lo - least) / span : 0); }
            else { tight = true; scroll = true; between(lo, .35); }
        }
        const h = sum(x => x.h) + 2 * pad + gap * Math.max(0, rows.length - 1), total = top + h + foot;
        /* a big screen the box does not fill: it sits in the middle (the footer line with it), never higher than its top margin */
        const lift = big ? Math.max(top - top0, Math.floor((box.h - h - (o.foot ? SIZE.foot : 0)) / 2) - top0) : 0;
        return { slots: S, shape: only === 'head' ? '' : shape, only, n, rows: rows.map(x => ({ k: x.k, h: x.h, n: x.n || 0 })), w, inner: W, side, h, total, foot, fits: !scroll, scroll, tight, mode, lift, gap,
            template: rows.map(x => (scroll ? 'minmax(' + x.h + 'px,auto)' : x.h + 'px')).join(' ') };
    }
    /* 28 Dec 2026 (the owner: "people who I haven't added their social media, their page just looks weird because there's so much empty
       space at the bottom ... you can expand the images of their food more ... we don't have to do the see all"): without a channel
       (o.wall, no S.soc) the page is not one screen with five small pictures: the header, the link rows there are, then EVERY
       recipe, big, in the box itself ('gal', as tall as it gets); the page scrolls. With channels nothing changes. */
    function wallPage(S, n, box, o) {
        const L = SIZE.lg, big = !o.natural && +box.w >= L.minW && +box.h >= L.minH, G = big ? L : SIZE, gap = G.gap, pad = G.pad;
        const bw = Math.max(240, +box.w || 390), side = big ? G.side : box.side != null ? Math.max(0, +box.side || 0) : bw < 360 ? 6 : 8, w = Math.min(bw - 2 * side, G.maxW), W = w - 2 * pad;
        const u = Math.max(.85, Math.min(big ? G.u : 1.2, W / 374)), rows = rowSizes(S, '', Object.assign({}, o, { quiet: true }), u, big, gap);
        for (const x of rows) x.h = x.ideal;
        const top0 = box.top != null ? Math.max(0, +box.top || 0) : SIZE.top, top = big ? Math.max(top0, G.top, cornerTop(o, bw, w)) : top0, foot = (o.foot ? SIZE.foot : 8) + Math.max(0, +box.bottom || 0);
        const h = rows.reduce((a, x) => a + x.h, 0) + 2 * pad + gap * rows.length;
        return { slots: S, shape: 'wall', only: '', n, rows: rows.map(x => ({ k: x.k, h: x.h, n: x.n || 0 })).concat({ k: 'gal', h: 0, n }), w, inner: W, side, h, total: top + h + foot, foot, fits: true, scroll: false, tight: false, mode: big ? 'lg' : '', lift: big ? top - top0 : 0, gap,
            template: rows.map(x => x.h + 'px').concat('auto').join(' ') };
    }
    /* the rhythm of that wall: few pictures are big ones, so the page is full with three recipes too; from seven on the See-all mosaic */
    function wall(n) {
        const W = { 1: ['one'], 2: ['tall', 'tall'], 3: ['wide', 'half', 'half'], 4: ['big-l', 'sm', 'sm', 'wide'], 5: ['big-l', 'sm', 'sm', 'half', 'half'], 6: ['big-l', 'sm', 'sm', 'half', 'half', 'wide'] };
        return (W[n] || mosaic(n)).slice();
    }
    /* 25 Dec 2026, a wide and low screen: ONE box with two panes. Left = the person (the header, the recipes), right = the
       link rows. Both panes end on the same line: the box is as high as the link pane wants (never under minTray, never
       over the screen), the header takes what is left on the left, the big link (else the first row) on the right.
       null when the screen cannot hold even the smallest sizes: the caller falls back to one column. */
    /* in the app a round Back sits in the screen's top left corner (o.corner = the room it takes): a box that would start
       under or beside it without clearing it starts below it instead */
    function cornerTop(o, bw, w) { const c = +(o && o.corner) || 0; return c > 0 && (bw - w) / 2 < c ? c : 0; }
    function twoPanes(S, n, shape, box, o) {
        const T = SIZE.two, G = SIZE.lg, gap = G.gap, pad = G.pad, R = Math.round;
        const bw = +box.w, side = G.side, w = Math.min(bw - 2 * side, T.maxW), inner = w - 2 * pad, wl = R(inner * T.left), wr = inner - gap - wl;
        const left = rowSizes(S, shape, Object.assign({}, o, { quiet: true }), Math.max(.85, Math.min(T.uL, wl / 374)), true, gap).filter(x => x.k === 'head' || x.k === 'rec');
        const right = rowSizes(S, '', Object.assign({}, o, { only: 'links' }), Math.max(.85, Math.min(T.uR, wr / 374)), true, gap);
        if (!right.length) return null;
        const head = left[0], rec = left[1] || null, act = o.acts ? 56 : 0; head.min = 180 + act; head.ideal = 240 + act;
        const top0 = box.top != null ? Math.max(0, +box.top || 0) : SIZE.top, top = Math.max(top0, G.top, cornerTop(o, bw, w)), foot = (o.foot ? SIZE.foot : 8) + Math.max(0, +box.bottom || 0) + G.under;
        const gaps = r => gap * Math.max(0, r.length - 1), tot = (r, f) => r.reduce((a, x) => a + f(x), 0) + gaps(r);
        const A = box.h - top - foot - 2 * pad, least = Math.max(tot(right, x => x.min), tot(left, x => x.min));
        if (A < least) return null;
        const H = Math.min(A, Math.max(tot(right, x => x.ideal), least, T.minTray - 2 * pad));
        /* the link pane: between smallest and ideal, or ideal and largest; what is still left goes to the big link (else the first row) */
        const room = H - gaps(right), id = tot(right, x => x.ideal) - gaps(right), mn = tot(right, x => x.min) - gaps(right), mx = tot(right, x => x.max) - gaps(right);
        for (const x of right) x.h = room >= id ? Math.floor(x.ideal + (mx > id ? Math.min(1, (room - id) / (mx - id)) * (x.max - x.ideal) : 0)) : Math.floor(x.min + (id > mn ? (room - mn) / (id - mn) : 0) * (x.ideal - x.min));
        (right.find(x => x.k === 'high') || right[0]).h += room - right.reduce((a, x) => a + x.h, 0);
        /* the person pane: the recipes take what the header's ideal leaves (between their smallest and largest), the header the rest */
        if (rec) { rec.h = Math.max(rec.min, Math.min(rec.max, H - gap - head.ideal)); head.h = H - gap - rec.h; } else head.h = H;
        const h = H + 2 * pad, total = top + h + foot, lift = Math.max(top - top0, Math.floor((box.h - h - (o.foot ? SIZE.foot : 0)) / 2) - top0);
        const tpl = r => r.map(x => x.h + 'px').join(' '), rows = left.map(x => ({ k: x.k, h: x.h, n: x.n || 0, p: 'l' })).concat(right.map(x => ({ k: x.k, h: x.h, n: x.n || 0, p: 'r' })));
        return { slots: S, shape, only: '', n, rows, w, inner: wr, side, h, total, foot, fits: true, scroll: false, tight: false, mode: 'two', lift, gap,
            panes: { l: { w: wl, template: tpl(left) }, r: { w: wr, template: tpl(right) } }, template: tpl(left) + ' / ' + tpl(right) };
    }
    /* the See-all window's rhythm for n pictures, one word per picture: big-l (2 x 2, left), big-r (2 x 2, right), sm, half, wide.
       Every 12: [big-l sm sm] [sm sm sm] [sm big-r sm] [sm sm sm]; a rest of 2 is two halves, a rest of 1 one wide picture. */
    function mosaic(n) {
        const out = [], P = [['big-l', 'sm', 'sm'], ['sm', 'sm', 'sm'], ['sm', 'big-r', 'sm'], ['sm', 'sm', 'sm']];
        n = Math.max(0, n | 0);
        for (let i = 0, b = 0; i < n; b++) { const left = n - i; if (left >= 3) { out.push.apply(out, P[b % 4]); i += 3; } else if (left === 2) { out.push('half', 'half'); i += 2; } else { out.push('wide'); i += 1; } }
        return out;
    }

    /* ---- drawing. Every value goes through esc(); every link was checked by clean() first. ---- */
    const kc = icon => ' pb-k-' + (IC[icon] ? icon : 'link');
    const adHTML = l => '<em class="pb-ad">' + esc(t('ad', l)) + '</em>';
    const lineHTML = (x, l) => (x.ad || x.s ? '<small>' + (x.ad ? adHTML(l) : '') + (x.s ? '<span>' + esc(x.s) + '</span>' : '') + '</small>' : '');
    const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8.5 5.6v12.8c0 .8.9 1.3 1.6.8l9.4-6.4a1 1 0 0 0 0-1.6l-9.4-6.4c-.7-.5-1.6 0-1.6.8z"/></svg>';
    const PLAY = '<i class="pb-play" aria-hidden="true">' + PLAY_SVG + '</i>';
    /* a picture is drawn only from an https address (a recipe's passed profile-page.js mealOf); anything else draws nothing */
    const imgHTML = (src, cls) => (typeof src === 'string' && /^https:\/\/[a-z0-9.-]+\//i.test(src) ? '<img class="' + cls + '" alt="" loading="lazy" decoding="async" src="' + esc(src) + '">' : '');
    /* 25 Dec 2026, a link's picture (p, else the recipe photo m): only ever an address in OUR storage that passed clean(); the
       bring-over's own address, another host, data: or anything else draws nothing. Class pb-lp marks it for the page's one
       listener (profile-page.js): a picture that does not load is taken out and the tile shows its symbol, which is always in
       the markup beside it. The box it sits in has its size from the stylesheet, so nothing moves when it arrives. */
    const picHTML = (src, cls) => (ownPic(src) ? '<img class="' + cls + ' pb-lp" alt="" loading="lazy" decoding="async" src="' + esc(src) + '">' : '');
    const symHTML = icon => IC[icon] || IC.link;
    /* ---- 25 Dec 2026, the big tile wears its own colours (Emmanuel, about a creator's brand tile that showed what is inside
       it: "it should be her store slash main page with her branding colors"). The big tile shows the link's OWN picture, and
       its light is the colour of that picture. Nobody sets a colour: profile-page.js reads it from the picture when the
       picture has loaded (brandOf) and tells this file (setBrand), so every later drawing writes it at once. Nothing is stored
       on the server and the kit has no new key.
       brandOf(rgba) -> '#rrggbb' | '': the strongest colour family of a small copy of the picture (grey, white and black do
       not count; a picture without colour gives '', and the tile keeps its kind's light).
       litOf(hex) -> the tile's four tones of that hue, always in the same range of lightness whatever the picture: k and k2
       (the light: edge, halo, label), d and d2 (the deep ground the white words stand on: 9:1 or more for every hue). ---- */
    const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l];
        const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return [h, Math.min(1, s), l]; };
    const hex2 = n => { const v = Math.max(0, Math.min(255, Math.round(n))).toString(16); return v.length < 2 ? '0' + v : v; };
    const rgbOf = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, i = Math.floor(h / 60) % 6;
        const v = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][i]; return '#' + hex2((v[0] + m) * 255) + hex2((v[1] + m) * 255) + hex2((v[2] + m) * 255); };
    const HEX_RE = /^#[0-9a-f]{6}$/;
    function brandOf(px) {
        if (!px || !(px.length >= 4)) return '';
        const N = 24, w = new Array(N).fill(0), R = new Array(N).fill(0), G = new Array(N).fill(0), B = new Array(N).fill(0); let seen = 0;
        for (let i = 0; i + 3 < px.length; i += 4) {
            if (px[i + 3] < 128) continue; seen++;
            const c = hsl(px[i], px[i + 1], px[i + 2]); if (c[1] < 0.22 || c[2] < 0.1 || c[2] > 0.9) continue;
            const k = Math.floor(c[0] / (360 / N)) % N, f = c[1] * (1 - Math.abs(c[2] - 0.5));
            w[k] += f; R[k] += px[i] * f; G[k] += px[i + 1] * f; B[k] += px[i + 2] * f;
        }
        let best = -1, top = 0;
        for (let k = 0; k < N; k++) { const v = w[(k + N - 1) % N] * 0.5 + w[k] + w[(k + 1) % N] * 0.5; if (v > top) { top = v; best = k; } }
        /* too little colour in the picture (a black and white logo): no colour of its own */
        if (best < 0 || !seen || w[best] / seen < 0.012) return '';
        return '#' + hex2(R[best] / w[best]) + hex2(G[best] / w[best]) + hex2(B[best] / w[best]);
    }
    function litOf(hex) {
        if (typeof hex !== 'string' || !HEX_RE.test(hex)) return null;
        const c = hsl(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)), h = c[0], s = c[1], cl = (v, a, b) => Math.max(a, Math.min(b, v));
        return { k: rgbOf(h, cl(s, 0.5, 0.85), 0.74), k2: rgbOf((h + 24) % 360, cl(s, 0.5, 0.8), 0.7), d: rgbOf(h, cl(s, 0.38, 0.6), 0.2), d2: rgbOf(h, cl(s, 0.3, 0.5), 0.1) };
    }
    /* what this browser has read so far: picture address -> colour. Only addresses in OUR storage, only '#rrggbb'. */
    const BRAND = Object.create(null);
    function setBrand(src, hex) { if (ownPic(src) && typeof hex === 'string' && HEX_RE.test(hex)) BRAND[src] = hex; }
    const brandAt = src => (ownPic(src) && BRAND[src]) || '';
    const brandStyle = src => { const c = litOf(brandAt(src)); return c ? '--pb-k:' + c.k + ';--pb-k2:' + c.k2 + ';--pb-d:' + c.d + ';--pb-d2:' + c.d2 : ''; };
    /* the big tile's own picture: the one picture whose pixels the page may read (our storage answers any page), so it is
       asked for in that way from the start; class pb-bp marks it for profile-page.js */
    const brandPicHTML = src => (ownPic(src) ? '<img class="pb-pic pb-lp pb-bp" crossorigin="anonymous" alt="" loading="lazy" decoding="async" src="' + esc(src) + '">' : '');
    const brandAttr = src => { const st = brandStyle(src); return st ? ' style="' + st + '"' : ''; };
    const thHTML = (x, cls) => { const im = picHTML(x.pic, 'pb-pic'); return '<i class="pb-th' + (cls || '') + (im ? ' has-pic' : '') + '" aria-hidden="true">' + symHTML(x.icon) + im + '</i>'; };
    /* what a screen reader says for a tile: its name, its small label, its second line, "Advertising" where it is tagged, and what a tap does */
    function tileLabel(x, l) {
        if (x.kind === 'more') return t('moreA', l, { n: x.n });
        if (x.kind === 'codes') return t('codesA', l, { n: x.n });
        const a = [x.t], same = (p, q) => String(p || '').toLowerCase() === String(q || '').toLowerCase();
        if (x.g && !same(x.g, x.t) && !same(x.g, x.s)) a.push(x.g);
        if (x.s && x.s !== x.t) a.push(x.s); if (x.ad) a.push(t('adA', l)); if (x.play) a.push(t('video', l));
        return a.join('. ') + (x.kind === 'mail' ? '' : ' (' + t('newTab', l) + ')');
    }
    /* 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."):
       a tile that opens something is a disclosure: aria-expanded on the tile (profile-page.js sets it, and aria-controls
       while its panel is in the page); nothing is a dialog but the See-all window. */
    /* one tile for an ordinary link, the Codes tile or "+N more". size: 'high' | 'mid' | 'small' | 'boxt'.
       The big tile (25 Dec 2026): the words on the left (the small label g as a pill on top, the name and one line at the bottom)
       and ONE rounded picture on the right; without a picture the symbol sits there as before. */
    /* 25 Dec 2026 ("a link can open like a box"): a tile whose link has things inside is a button that opens its box.
       The big tile shows up to three rounded squares on the right: the pictures of its first three things (a thing without a
       picture shows its symbol on its kind's tint), and under the name one line with a small chevron. When none of those
       things has a picture and the link has its own, it keeps its ONE picture. A medium, small or More tile looks as it did
       and wears the lid edge of a channel stack. */
    const hasIn = x => !!x && x.kind === 'link' && !!x.ck && !!x.c && x.c.length > 0;
    function inTileHTML(x, size, l, extra) {
        /* 25 Dec 2026 ("it should be her store ... with her branding colors"): the big tile shows the link's OWN picture when it
           has one (the store, the brand); the three squares of what is inside only when the link itself has no picture */
        const brand = size === 'high' && ownPic(x.pic), im = brand ? brandPicHTML(x.pic) : picHTML(x.pic, 'pb-pic'), first = x.c.slice(0, 3), sq = size === 'high' && !im;
        const cls = 'pb-t pb-' + size + kc(x.icon) + (im && !sq ? ' has-pic' : '') + (brand ? ' pb-brand' + (brandAt(x.pic) ? ' is-lit' : '') : '') + (sq ? ' pb-hasq pb-q' + first.length : '') + (size === 'high' ? ' pb-in' : ' pb-in pb-stack') + (extra || '');
        const open = '<button type="button" class="' + cls + '"' + (brand ? brandAttr(x.pic) : '') + ' data-pb="open" data-k="' + esc(x.ck) + '" aria-expanded="false" aria-label="' + esc(t('inOpenA', l, { s: x.t, n: x.c.length + 1 })) + '">';
        if (size === 'high') return open + '<i class="pb-big" aria-hidden="true">' + symHTML(x.icon) + '</i>' +
            '<span class="pb-tx">' + (x.g ? '<em class="pb-tag">' + esc(x.g) + '</em>' : '') + '<b>' + esc(x.t) + '</b><small class="pb-inl">' + (x.ad ? adHTML(l) : '') + '<span>' + esc(x.line) + '</span><i aria-hidden="true">' + IC.chev + '</i></small></span>' +
            (sq ? '<span class="pb-hps" aria-hidden="true">' + first.map(y => { const p = picHTML(y.pic, 'pb-pic'); return '<i class="pb-hq' + kc(y.icon) + (p ? ' has-pic' : '') + '">' + symHTML(y.icon) + p + '</i>'; }).join('') + '</span>' :
                '<i class="pb-hp" aria-hidden="true">' + im + '</i>') + '</button>';
        if (size === 'small') return open + thHTML(x, ' pb-ths') + '<span class="pb-tx"><b' + (/\s/.test(x.t) ? '' : ' class="pb-1w"') + '>' + esc(x.t) + '</b>' + (x.ad ? adHTML(l) : '') + '</span></button>';
        return open + thHTML(x) + '<span class="pb-tx"><b>' + esc(x.t) + '</b>' + lineHTML(x, l) + '</span></button>';
    }
    /* 25 Dec 2026 ("a preview for podcast and video"): a link to one show, episode or video with an official player. Its tile
       looks as it did, with the play mark, and is a button that opens the preview panel (boxHTML 'play:<n>'). */
    const hasMedia = x => !!x && x.kind === 'link' && !!x.mk && !!x.media && !!MEDIA[x.media.svc] && !hasIn(x);
    function tileHTML(x, size, l, extra) {
        if (hasIn(x)) return inTileHTML(x, size, l, extra);
        const brand = size === 'high' && x.kind === 'link' && ownPic(x.pic);
        const im = brand ? brandPicHTML(x.pic) : x.kind === 'link' ? picHTML(x.pic, 'pb-pic') : '', med = hasMedia(x), btn = x.kind === 'more' || x.kind === 'codes' || med, play = x.play || med;
        const cls = 'pb-t pb-' + size + kc(x.icon) + (im ? ' has-pic' : '') + (brand ? ' pb-brand' + (brandAt(x.pic) ? ' is-lit' : '') : '') + (x.kind === 'more' ? ' pb-more' : '') + (med ? ' pb-med' : '') + (extra || '');
        const lab = ' aria-label="' + esc(med ? t('playOpenA', l, { s: tileLabel(x, l).replace(/ \([^()]*\)$/, '') }) : tileLabel(x, l)) + '"';
        const bst = brand ? brandAttr(x.pic) : '';
        const open = btn ? '<button type="button" class="' + cls + '"' + bst + ' data-pb="open" data-k="' + esc(med ? x.mk : x.kind) + '" aria-expanded="false"' + lab + '>' :
            '<a class="' + cls + '"' + bst + ' href="' + esc(x.u) + '"' + (x.kind === 'mail' ? '' : EXT) + lab + '>', shut = btn ? '</button>' : '</a>';
        if (x.kind === 'more' && size === 'small') return open + '<span class="pb-tx"><b>' + esc(x.t) + '</b></span>' + shut;
        if (size === 'high') return open + '<i class="pb-big" aria-hidden="true">' + symHTML(x.icon) + '</i>' + (play && !im ? PLAY : '') +
            '<span class="pb-tx">' + (x.g ? '<em class="pb-tag">' + esc(x.g) + '</em>' : '') + '<b>' + esc(x.t) + '</b>' + lineHTML(x, l) + '</span>' +
            (im ? '<i class="pb-hp" aria-hidden="true">' + im + (play ? PLAY : '') + '</i>' : '') + shut;
        if (size === 'small') return open + thHTML(x, ' pb-ths') + '<span class="pb-tx"><b' + (/\s/.test(x.t) ? '' : ' class="pb-1w"') + '>' + esc(x.t) + '</b>' + (x.ad ? adHTML(l) : '') + '</span>' + shut;
        return open + thHTML(x) + (play ? PLAY : '') + '<span class="pb-tx"><b>' + esc(x.t) + '</b>' + lineHTML(x, l) + '</span>' + shut;
    }
    /* a tall network tile: one channel opens it, two or more open the box. One channel shows its @name, or the words the
       person gave that link ("My recipes on Insta"): they say something the name cannot.
       25 Dec 2026 (Emmanuel: "YouTube, Instagram, TikTok. Those profile pictures are just repetitive. Would be better if we
       have our own internal design."): a network tile on the page draws NO photo any more. It is our own design: the
       network's symbol on a lit badge in the network's colours (profile-page.css .pb-soc .pb-big), its name, and the handle or
       "2 channels". A picture the person gave a network link stays in the kit and is drawn where it tells something apart:
       on that channel's tile inside the network's opened box (boxHTML). */
    /* the second line of a network's account that has neither a name in its link nor words of its own */
    function noName(net, l) { return t(net === 'youtube' || net === 'twitch' ? 'chan1' : 'prof1', l); }
    function socHTML(g, l, name, extra) {
        const one = g.n === 1, c = g.list[0], cls = 'pb-t pb-soc' + kc(g.icon) + (one ? '' : ' pb-stack') + (extra || '');
        const inner = '<i class="pb-big" aria-hidden="true">' + IC[g.icon] + '</i>' +
            '<span class="pb-tx"><b>' + esc(g.name) + '</b><small><span>' + esc(one ? c.s || c.h || noName(g.net, l) : t('channels', l, { n: g.n })) + '</span></small></span>';
        return one ? '<a class="' + cls + '" href="' + esc(c.u) + '"' + EXT + ' aria-label="' + esc(t('socialA', l, { n: name || c.h || '', s: g.name }) + (c.h ? ', ' + c.h : '') + (c.s ? '. ' + c.s : '') + ' (' + t('newTab', l) + ')') + '">' + inner + '</a>' :
            '<button type="button" class="' + cls + '" data-pb="open" data-k="net:' + g.net + '" aria-expanded="false" aria-label="' + esc(t('netOpenA', l, { s: g.name, n: g.n })) + '">' + inner + '</button>';
    }
    /* the recipe block. list: [{src, title, a (spoken label)}], n: how many there are in all */
    function recipesHTML(B, list, o) {
        const l = o.l, sh = B.shape; if (!sh) return '';
        if (sh === 'add') return '<button type="button" class="pb-t pb-addrec" data-pp="camera">' + IC.plus + '<span>' + esc(t('addRecipe', l)) + '</span></button>';
        if (o.err && !list.length) return '<div class="pb-c pb-recerr"><p>' + esc(t('recErr', l)) + '</p><button type="button" class="pb-pill" data-pp="reload">' + esc(t('retry', l)) + '</button></div>';
        const lbl = '<span class="pb-lbl">' + esc(t('recipes', l)) + '</span>';
        if (o.loading && !list.length) return '<div class="pb-rec pb-five" aria-busy="true" aria-label="' + esc(t('recipes', l)) + '">' + '<span class="pb-t pb-m pb-sk"></span>'.repeat(5) + '</div>';
        const cut = sh === 'five' ? 5 : sh === 'four' ? 4 : sh === 'three' ? 3 : sh === 'two' ? 2 : 1;
        return '<div class="pb-rec pb-' + sh + '" role="group" aria-label="' + esc(t('recipes', l)) + '">' + list.slice(0, cut).map((m, i) => {
            const all = sh === 'five' && i === 4;
            return '<button type="button" class="pb-t pb-m' + (i ? '' : ' pb-m0') + (all ? ' pb-seeall' : '') + '" ' + (all ? 'data-pb="all" aria-haspopup="dialog" aria-label="' + esc(t('seeAllA', l, { n: o.count || B.n })) + '"' : 'data-pp="meal" data-i="' + i + '" aria-label="' + esc(m.a || m.title) + '"') + '>' +
                imgHTML(m.src, 'pb-bg') + (i ? '' : lbl) + (all ? '<span class="pb-alltx">' + esc(t('seeAll', l)) + '</span>' : '') + '</button>';
        }).join('') + '</div>';
    }
    /* the header compartment. m: { name, link (shown as text), avatar (markup of the round picture), corners (markup of the small
       controls), about: true when a tap opens About, loading, photo, acts }.
       28 Dec 2026 (the owner: "when I click on someone's profile picture, I should be able to open it", "the world button there, so
       random. Even the follow button is so random"): with photo (its spoken name) the picture is a button of its own that opens it
       big, and the name with the lines under it opens About; acts is ONE row of buttons under them, nothing hangs in the corners. */
    function headHTML(m, bio, o) {
        const l = o.l, name = m.name || '';
        /* 30 Dec 2026 (the owner: the link "below the profile so that when you click on it, it's automatically copied ... we don't have to
           have it twice"): with copy (its spoken name) the link is a button of its own under the name; a tap copies it. It stands nowhere else. */
        const cp = m.photo && m.link && m.copy;
        const words = '<span class="pb-n"><b>' + esc(name) + '</b>' + (m.about ? '<i aria-hidden="true">' + IC.chev + '</i>' : '') + '</span>' +
            (m.link && !cp ? '<span class="pb-l">' + esc(m.link) + '</span>' : '') + (bio ? '<span class="pb-bio">' + esc(bio) + '</span>' : '');
        const about = (cls, inner) => (m.about ? '<button type="button" class="' + cls + '" data-pb="open" data-k="about" aria-expanded="false" aria-label="' + esc(t('aboutA', l, { n: name })) + '">' + inner + '</button>' : '<div class="' + cls + '">' + inner + '</div>');
        const me = m.photo ? '<div class="pb-me pb-me2"><button type="button" class="pb-av pb-avb" data-pp="photo" aria-haspopup="dialog" aria-label="' + esc(m.photo) + '">' + (m.avatar || '') + '</button>' + about('pb-abt', words) + (cp ? '<button type="button" class="pb-lk" data-pp="copy" aria-label="' + esc(m.copy) + '"><span>' + esc(m.link) + '</span>' + IC.copy + '</button>' : '') + (m.acts || '') + '</div>'
            : about('pb-me', '<span class="pb-av">' + (m.avatar || '') + '</span>' + words);
        return '<div class="pb-c pb-head' + (m.photo && m.acts ? ' pb-has-do' : '') + '">' + me + '<h1 class="pb-sr">' + esc(name) + '</h1>' + (m.corners || '') + '</div>';
    }
    /* the whole first screen: the tray and the footer line. B = bento(...). m: the person (see headHTML) + recipes: [{src, title, a}].
       o: { l, own, loading, err, count, foot: { made: href of the app for a visitor } } */
    function bentoHTML(B, m, o) {
        o = o || {}; m = m || {}; const l = o.l, S = B.slots, has = k => B.rows.some(r => r.k === k);
        if (!B.rows.length) return '';
        /* the last row of the tray (in two panes: of each pane) carries pb-last, for the tray's round corners */
        const two = B.mode === 'two', endOf = p => { const r = B.rows.filter(x => !p || x.p === p); return r.length ? r[r.length - 1].k : ''; }, ends = two ? [endOf('l'), endOf('r')] : [endOf('')], isLast = k => ends.indexOf(k) >= 0;
        /* the big tile's height, for the size of its picture (profile-page.css .pb-hp): the solver's number, so nothing is measured */
        const hr = B.rows.find(r => r.k === 'high'), hi = hr ? ';--pb-high:' + hr.h + 'px' : '';
        const row = (k, n, html) => '<div class="pb-row pb-r-' + k + ' pb-n' + n + (isLast(k) ? ' pb-last' : '') + '">' + html + '</div>';
        const P = { head: '', rec: '', none: '', add: '', high: '', mid: '', soc: '', small: '', fadd1: '', fsoc: '', fadd2: '', gal: '' };
        /* the editor's dashed rows (o.edit.row(k, last) -> markup): "Add a link" where the next link lands, "Your channels" */
        if (o.edit && o.edit.row) { if (has('fadd')) P[o.edit.add === 'mid' ? 'fadd1' : 'fadd2'] = o.edit.row('fadd', isLast('fadd')); if (has('fsoc')) P.fsoc = o.edit.row('fsoc', isLast('fsoc')); }
        if (has('head')) P.head = headHTML(m, S.bio, o).replace('class="pb-c pb-head', 'class="pb-c pb-head' + (isLast('head') ? ' pb-last' : ''));
        if (has('rec')) P.rec = recipesHTML(B, m.recipes || [], o).replace(/^<(div|button type="button") class="/, (s) => s + (isLast('rec') ? 'pb-last ' : ''));
        if (has('none')) P.none = '<div class="pb-c pb-quiet pb-none pb-last"><b>' + esc(t('allEmptyT', l)) + '</b><p>' + esc(t('allEmptyO', l, { n: m.name || '' })) + '</p></div>';
        if (has('add')) P.add = '<button type="button" class="pb-t pb-addlinks' + (isLast('add') ? ' pb-last' : '') + '" data-pk="edit">' + IC.plus + '<span><b>' + esc(t('addLinks', l)) + '</b><small>' + esc(t('addLinksS', l)) + '</small></span></button>';
        if (has('high')) P.high = tileHTML(S.high, 'high', l, isLast('high') ? ' pb-last' : '');
        if (has('mid')) P.mid = row('mid', S.mid.length, S.mid.map(x => tileHTML(x, 'mid', l)).join(''));
        if (has('soc')) P.soc = row('soc', S.soc.length, S.soc.map(g => socHTML(g, l, m.name)).join(''));
        if (has('small')) P.small = row('small', S.small.length, S.small.map(x => tileHTML(x, 'small', l)).join(''));
        /* every recipe of a page without channels, with the number and the LOWiSCORE above them (m.all, m.score, m.more) */
        if (has('gal')) P.gal = '<section class="pb-gal pb-last"><header class="pb-galh"><h2>' + esc(B.n === 1 && !(o.count > 1) ? t('oneRecipe', l) : t('nRecipes', l, { n: (o.count || B.n) + (m.plus ? '+' : '') })) + '</h2>' + (m.score ? '<span>' + esc(m.score) + '</span>' : '') + '</header>' + gridHTML({ recipes: m.all || m.recipes || [], more: m.more, name: m.name }, { l, wall: true }) + '</section>';
        const cls = 'pb' + (has('gal') ? ' pb-wall' : '') + (B.scroll ? ' pb-scroll' : '') + (B.tight ? ' pb-tight' : '') + (B.inner < 330 ? ' pb-narrow' : '') + (o.natural || B.only ? ' pb-natural' : '') + (B.only ? ' pb-only-' + B.only : '') + (has('head') ? '' : ' pb-nohead') + (B.mode ? ' pb-lg' : '') + (two ? ' pb-two' : '');
        const box = 'padding-left:' + B.side + 'px;padding-right:' + B.side + 'px;max-width:' + (B.w + 2 * B.side) + 'px' + (B.mode ? ';padding-top:' + B.lift + 'px' : '');
        /* 25 Dec 2026, two panes in one box (a wide, low screen): the person on the left, the link rows on the right */
        const tray = two ? '<div class="pb-tray" style="' + hi.slice(1) + '"><div class="pb-pane pb-pl" style="grid-template-rows:' + B.panes.l.template + '">' + P.head + P.rec + '</div>' +
            '<div class="pb-pane pb-pr" style="grid-template-rows:' + B.panes.r.template + '">' + P.add + P.high + P.mid + P.fadd1 + P.fsoc + P.soc + P.small + P.fadd2 + '</div></div>' :
            '<div class="pb-tray" style="grid-template-rows:' + B.template + hi + '">' + P.head + P.rec + P.none + P.add + P.high + P.mid + P.fadd1 + P.fsoc + P.soc + P.small + P.fadd2 + P.gal + '</div>';
        return '<div class="' + cls + '" style="' + box + '">' + tray + (o.footHTML || '') + '</div>';
    }
    /* an opened box: a compartment of the tray that opens under the row of its tile (profile-page.js puts it there and folds
       it open). key: 'net:instagram' | 'more' | 'codes' | 'in:<n>' (a link with things inside). '' when there is nothing to open.
       25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."):
       no dim layer and no dialog any more: a named group with a title row and a Close square. */
    /* pic (25 Dec 2026): markup of a picture for the title's small square (the opened link's own picture); the symbol stays under it */
    function boxWrap(title, icon, body, o, cls, pic, st) {
        return '<div class="pb-box' + (cls || '') + '"' + (st ? ' style="' + st + '"' : '') + ' role="group" aria-label="' + esc(title) + '" data-back-layer>' +
            '<div class="pb-bh">' + (icon ? '<i' + (pic ? ' class="pb-bhi has-pic"' : '') + ' aria-hidden="true">' + icon + (pic || '') + '</i>' : '') + '<b>' + esc(title) + '</b><button type="button" class="pb-x" data-pb="close" data-no-bx aria-label="' + esc(t('close', o.l)) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></div>' + body + '</div>';
    }
    /* 25 Dec 2026 ("a link can open like a box"): the opened link. Title = its name with its picture; the first tile is the
       link itself ("Website", or the service's own name where we know it, and its address), then one tall tile per thing:
       picture under a dark gradient, name, line, the Ad tag. 2 = two halves, 3 = one row, 4 = two and two, 5 = three and two,
       6 = three and three, 7 = three and four: never more than two rows, never wider than the tray. */
    /* big (25 Dec 2026): the opened box of the big tile wears the same colours as the tile (brandStyle) */
    function inBoxHTML(x, o, big) {
        const l = o.l, kn = known(x.u), self = { kind: 'link', t: kn && kn.n !== 'PayPal' && kn.n !== 'Shop' ? kn.n : socialName('website', l), s: hostOf(x.u), u: x.u, icon: x.icon === 'link' ? 'website' : x.icon, pic: x.pic, ad: x.ad, play: false };
        const tiles = [self].concat(x.c);
        return boxWrap(x.t, symHTML(x.icon), '<div class="pb-ing pb-in-n' + tiles.length + '">' + tiles.map(y => { const im = picHTML(y.pic, 'pb-bg');
            return '<a class="pb-t pb-soc pb-chan pb-int' + kc(y.icon) + (im ? ' has-pic' : '') + '" href="' + esc(y.u) + '"' + EXT + ' aria-label="' + esc(tileLabel(y, l)) + '">' + im +
                '<i class="pb-big" aria-hidden="true">' + symHTML(y.icon) + '</i><span class="pb-tx"><b>' + esc(y.t) + '</b>' + lineHTML(y, l) + '</span></a>'; }).join('') + '</div>', o, ' pb-inbox' + kc(x.icon), picHTML(x.pic, 'pb-pic'), big ? brandStyle(x.pic) : '');
    }
    /* 25 Dec 2026 ("a preview for podcast and video"): the preview of one show, episode or video. Our own header (the link's
       name with its picture or its symbol, and the person's own second line), a stage of FIXED size with one button "Play
       here", one line that says nothing is loaded before that tap, and one button that opens the service. There is NO iframe
       and no address of the other company's player in this markup: playerHTML() makes the frame when the person taps. */
    const mediaAt = (S, key) => [S.high].concat(S.mid, S.small, S.more).find(y => hasMedia(y) && y.mk === key) || null;
    function mediaBoxHTML(x, o, big) {
        const l = o.l, sv = MEDIA[x.media.svc], im = picHTML(x.pic, 'pb-bg');
        return boxWrap(x.t, symHTML(x.icon), '<div class="pb-media">' + (x.own ? '<p class="pb-mline">' + (x.ad ? adHTML(l) : '') + esc(x.own) + '</p>' : x.ad ? '<p class="pb-mline">' + adHTML(l) + '</p>' : '') +
            '<div class="pb-stage pb-st-' + x.media.svc + ' pb-st-' + x.media.kind + (im ? ' has-pic' : '') + '">' + im +
            '<button type="button" class="pb-playb" data-pb="play"><i aria-hidden="true">' + PLAY_SVG + '</i><span>' + esc(t('playHere', l)) + '</span></button></div>' +
            '<p class="pb-mnote" aria-live="polite">' + esc(t('playNote', l, { s: sv.name })) + '</p>' +
            '<a class="pb-mopen" href="' + esc(x.u) + '"' + EXT + ' aria-label="' + esc(t('openIn', l, { s: sv.name }) + ' (' + t('newTab', l) + ')') + '"><i aria-hidden="true">' + IC[sv.icon] + '</i><span>' + esc(t('openIn', l, { s: sv.name })) + '</span><i class="pb-mout" aria-hidden="true">' + IC.out + '</i></a></div>',
            o, ' pb-mbox' + kc(x.icon), picHTML(x.pic, 'pb-pic'), big ? brandStyle(x.pic) : '');
    }
    /* the official player, made only on the tap on "Play here" (profile-page.js): { html: the frame, note: the line under it }.
       null when `key` is not a preview of this page. The frame: lazy, named, sandboxed to what a player needs (its scripts, its
       own origin's storage, a new tab for "open in the app", going full screen), allowed only to play (autoplay after the tap,
       protected media, full screen, picture in picture). The address is written again from the link by mediaOf, never read
       from the page. Spotify gets no referrer at all. YouTube's player refuses to play without one, so it gets the site's
       origin only (strict-origin: never the page's address, so not whose page it is). */
    const FRAME = { spotify: { ref: 'no-referrer', allow: 'autoplay; encrypted-media; fullscreen', q: '' },
        youtube: { ref: 'strict-origin', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', q: 'autoplay=1&playsinline=1' } };
    function playerHTML(B, key, o) {
        o = o || {}; const x = B && B.slots ? mediaAt(B.slots, key) : null, md = x ? mediaOf(x.u) : null; if (!md) return null;
        const f = FRAME[md.svc], sv = MEDIA[md.svc], src = md.src + (f.q ? (md.src.indexOf('?') >= 0 ? '&' : '?') + f.q : '');
        const title = t('playerT', o.l, { s: sv.name, t: x.t });
        return { svc: md.svc, src, title, note: t('playFrom', o.l, { s: sv.name }),
            html: '<iframe class="pb-player" src="' + esc(src) + '" title="' + esc(title) + '" loading="lazy" referrerpolicy="' + f.ref + '"' +
                ' sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation" allow="' + f.allow + '" allowfullscreen></iframe>' };
    }
    function boxHTML(B, key, o) {
        o = o || {}; const l = o.l, S = B.slots;
        if (/^play:\d+$/.test(key || '')) { const x = mediaAt(S, key); return x ? mediaBoxHTML(x, o, x === S.high) : ''; }
        if (/^in:\d+$/.test(key || '')) { const x = [S.high].concat(S.mid, S.small, S.more).find(y => hasIn(y) && y.ck === key); return x ? inBoxHTML(x, o, x === S.high) : ''; }
        if (key === 'more' && S.more.length) return boxWrap(t('moreT', l), IC.link, '<div class="pb-bg3 pb-n' + Math.min(3, S.more.length) + '">' + S.more.map(x => tileHTML(x, 'boxt', l)).join('') + '</div>', o);
        if (key === 'codes' && S.codes.length) return boxWrap(t('codesT', l), IC.tag, '<div class="pb-codes">' + S.codes.map((c, i) =>
            '<div class="pb-codew"><button type="button" class="pb-code" data-pk="code" data-i="' + i + '" data-code="' + esc(c.code) + '" aria-label="' + esc(t('codeA', l, { b: c.brand, c: c.code })) + '">' +
            '<span class="pb-cb">' + esc(c.brand) + (c.note ? '<small>' + esc(c.note) + '</small>' : '') + '</span><b>' + esc(c.code) + '</b><i aria-hidden="true">' + IC.copy + '</i></button>' +
            (c.u ? '<a class="pb-codeu" href="' + esc(c.u) + '"' + EXT + ' aria-label="' + esc(t('shopA', l, { b: c.brand })) + ' (' + esc(t('newTab', l)) + ')">' + IC.out + '</a>' : '') + '</div>').join('') + '</div>', o, ' pb-k-tag');
        const m = /^net:([a-z]+)$/.exec(key || ''), g = m ? S.soc.find(x => x.net === m[1]) : null;
        if (g && g.n > 1) return boxWrap(g.name, IC[g.icon], '<div class="pb-bg3 pb-n' + (g.n === 4 ? 2 : Math.min(3, g.n)) + '">' + g.list.map(c =>
            '<a class="pb-t pb-soc pb-chan' + kc(g.icon) + (picHTML(c.pic, 'pb-bg') ? ' has-pic' : '') + '" href="' + esc(c.u) + '"' + EXT + ' aria-label="' + esc([c.h || g.name, c.s].filter(Boolean).join('. ') + ' (' + t('newTab', l) + ')') + '">' +
            picHTML(c.pic, 'pb-bg') + '<i class="pb-big" aria-hidden="true">' + IC[g.icon] + '</i><span class="pb-tx"><b>' + esc((c.h || g.name).replace(/^@/, '')) + '</b>' + (c.s ? '<small><span>' + esc(c.s) + '</span></small>' : '') + '</span></a>').join('') + '</div>', o, kc(g.icon));
        return '';
    }
    /* every recipe as a mosaic (the See-all window, and the Recipes tab of my Feed). m: { name, own, recipes: [{src, title, a,
       chip (markup of the score pill)}], more (there are older ones: a sentinel loads them) }. o: { l, loading } */
    function gridHTML(m, o) {
        o = o || {}; m = m || {}; const l = o.l, list = m.recipes || [], shape = o.wall ? wall(list.length) : mosaic(list.length);
        if (o.loading && !list.length) return '<div class="pb-allgrid" aria-busy="true">' + mosaic(6).map(k => '<span class="pb-t pb-a pb-a-' + k + ' pb-sk"></span>').join('') + '</div>';
        if (!list.length) return '<div class="pb-allempty"><b>' + esc(t('allEmptyT', l)) + '</b><p>' + esc(m.own ? t('allEmptyMe', l) : t('allEmptyO', l, { n: m.name || '' })) + '</p>' +
            (m.own ? '<button type="button" class="pb-pill pb-pill-on" data-pp="camera">' + esc(t('openCam', l)) + '</button>' : '') + '</div>';
        /* 30 Dec 2026 (the owner: "every photo should be in the recipe"): an item may bring its own attributes (act) and picture (html):
           the person's own photos stand between the recipes on their own page (profile-page.js wallItems); i: the recipe's own number */
        return '<div class="pb-allgrid' + (o.edit ? ' pb-ed' : '') + '">' + list.map((r, i) => '<button type="button" class="pb-t pb-a pb-a-' + shape[i] + (r.act ? ' pb-own' : '') + '" ' + (r.act || 'data-pp="meal" data-i="' + (r.i != null ? r.i : i) + '"') + ' aria-label="' + esc(r.a || r.title) + '">' +
            (r.html || imgHTML(r.src, 'pb-bg')) + (r.over || '') + (r.chip ? '<span class="pb-chip">' + r.chip + '</span>' : '') + '<span class="pb-atx">' + esc(r.title) + '</span></button>').join('') + '</div>' + (m.more ? '<div class="pp-more-sent" aria-hidden="true"></div>' : '');
    }
    /* "See all": a bar that stays (small round photo, "Lena's recipes", the count) and the mosaic. m as gridHTML + { avatar, count,
       plus (the count is "60+") }. o: { l, back: true draws the window's own Back (the visitor page; in the app the page has the round Back) } */
    function allHTML(m, o) {
        o = o || {}; m = m || {}; const l = o.l, n = m.count != null ? m.count : (m.recipes || []).length;
        const title = m.own ? t('allMine', l) : t('allT', l, { n: m.name || '' });
        return '<div class="pb-all' + (o.back ? ' pb-all-v' : '') + '" data-noi18n data-sfx="none"><header class="pb-allbar">' + (o.back ? '<button type="button" class="pb-sq pb-allback" data-pb="all-back" aria-label="' + esc(t('back', l)) + '">' + IC.back + '</button>' : '') +
            '<span class="pb-av pb-avs" aria-hidden="true">' + (m.avatar || '') + '</span><span class="pb-alltt"><h2>' + esc(title) + '</h2><small>' + esc(n === 1 ? t('oneRecipe', l) : t('nRecipes', l, { n: n + (m.plus ? '+' : '') })) + '</small></span></header>' + gridHTML(m, o) + '</div>';
    }
    /* the quiet line under the tray: Impressum · Privacy · Made with LOWiSPIKE (the last one for a visitor: the way into the app).
       o: { l, made: the app's address (visitor page only) } */
    function footHTML(raw, o) {
        o = o || {}; const k = clean(raw).kit, l = o.l, g = k.legal, parts = [];
        if (hasLegal(k)) parts.push(g.mode === 'link' ? '<a href="' + esc(g.url) + '"' + EXT + '>' + esc(t('imprint', l)) + '</a>' : '<button type="button" data-pk="legal">' + esc(t('imprint', l)) + '</button>');
        if (g && g.privacy_url) parts.push('<a href="' + esc(g.privacy_url) + '"' + EXT + '>' + esc(t('privacy', l)) + '</a>');
        if (o.made) parts.push('<a class="pb-made" href="' + esc(o.made) + '" data-pp="get" aria-label="' + esc(t('madeA', l)) + '">' + esc(t('madeWith', l)) + '</a>');
        return parts.length ? '<nav class="pb-foot" aria-label="' + esc(t('footA', l)) + '">' + parts.join('<i aria-hidden="true">·</i>') + '</nav>' : '';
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

    const core = { LIM, SOCIAL, KINDS, MODES, URL_RE, MAIL_RE, MEAL_RE, PIC_RE, ownPic, picOf, TX, IC, txt, len, okUrl, okMail, fixUrl, hostOf, known, iconOf, suggestTitle, socialUrl, socialShow, socialName,
        clean, empty, hasLegal, advice, t, li, esc, profileOf, plainTitle, sameUrl, pathOf, urlParts: parts, promote, view, footHTML, legalHTML,
        CAP, SIZE, isVideo, mediaOf, playerHTML, brandOf, litOf, setBrand, brandAt, brandStyle, handleOf, slots, recipeShape, modeOf, bento, mosaic, hasIn, tileHTML, socHTML, recipesHTML, headHTML, bentoHTML, boxWrap, boxHTML, gridHTML, allHTML };
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiPageKitCore = core;
})(typeof window !== 'undefined' ? window : globalThis);

export default module.exports;
