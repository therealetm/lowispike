/* page-import-core.js, 24 Dec 2026: "Bring my links over" (DECISIONS.md "My page is a guide, and links come over from Linktree").
   Emmanuel, 24 Dec 2026, about a creator's Linktree with 11 buttons: she already HAS all of that somewhere; she must not type it again.
   Pure rules, no DOM and no network of its own: which address may be read (norm), how it is read (fetchPage, with the caller's
   fetch), and what is taken from the page (parse). The server runs the same text (supabase/functions/page-import/core.ts holds the
   part between the two @core marks, character for character; tests/page-guide-20261224.test.cjs compares them). The app loads this
   file only to say at the field whether an address can be read at all (norm).

   What may be read: https://linktr.ee/<name> and https://beacons.ai/<name>, nothing else. The address is never taken from the
   person: norm() pulls a strictly checked name out of what was typed and builds the address itself.
   What comes back: { bio, email?, avatar?, links: [{t, u, sub?, pic?}], social: [{k, u}], picsSkipped }: text and https links.

   25 Dec 2026, a picture for every link (DECISIONS.md "a link's picture comes over and lives in our storage"): the reader also says
   WHERE a link's picture and the person's own photo are (pic, avatar), only when that is an https address on the other service's
   own picture host (PIC_HOSTS). The picture itself is never shown from there: the server copies it into our own storage
   (fetchPic, and the second action of supabase/functions/page-import), and a page only ever draws the copy. */
(function (root) {
    'use strict';
/* @core:start */
    const HOSTS = { linktree: 'linktr.ee', beacons: 'beacons.ai' };
    const LIM = { input: 200, bytes: 1500000, ms: 8000, hops: 2, links: 60, social: 20, title: 120, sub: 120, bio: 500, url: 500, perHour: 10, allPerHour: 600,
        /* pictures: 24 addresses a call, 1.5 MB and 5 s each, 4 at a time, 20 s for the whole call */
        pics: 24, picBytes: 1500000, picMs: 5000, picsAtOnce: 4, picsMs: 20000 };
    /* The ONE list of hosts a picture may be read from, per service. https only, the host exactly as written here.
       NOT CONFIRMED AGAINST A LIVE PAGE YET (25 Dec 2026): it starts with Linktree's upload host as the fixtures show it. When an
       answer's picsSkipped is above 0 for a real page, that page keeps pictures on a host this list misses: add it here and run
       node scripts/sync-page-import-core.cjs. Beacons is not offered (it refuses a server's request) and has no host yet. */
    const PIC_HOSTS = { linktree: ['ugc.production.linktr.ee'], beacons: [] };
    /* where a copied picture lives: our own public bucket, the member's own folder (supabase/tx/page_kit_pics_20261225.sql, key p) */
    const PIC_BASE = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
    const PIC_KINDS = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    /* a plain browser's name: nothing about the app, the member or the server */
    const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
    /* the same two patterns as page-kit-core.js (URL_RE, MAIL_RE): a link that would not be stored is not sent either */
    const URL_RE = /^https:\/\/[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}(:[0-9]{1,5})?([/?#][A-Za-z0-9._~:/?#@!$&()*+,;=%\[\]-]*)?$/i;
    const MAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}$/i;
    const MAIL_IN = /[a-z0-9._%+-]{1,64}@[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24}/i;
    const NAME_RE = /^[a-z0-9_][a-z0-9._-]{0,59}$/;
    /* the services' own pages, never a person's */
    const RESERVED = ['login', 'register', 'signup', 'admin', 'help', 'blog', 'marketplace', 'products', 'pricing', 'discover', 'privacy', 'terms', 's', 'api', 'static', 'assets', '_next', 'about', 'legal', 'i', 'templates', 'creators'];
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    function okName(n) { return typeof n === 'string' && NAME_RE.test(n) && n.indexOf('..') < 0 && !/[.-]$/.test(n) && RESERVED.indexOf(n) < 0; }

    /* what the person typed -> { src, name, url } or null. Accepts "linktr.ee/lena", "https://www.linktr.ee/lena?utm=x", "@lena",
       "lena" (then `want` says which service; Linktree when it says nothing). Only printable ASCII: a look-alike letter, a space, a
       backslash or a control character is refused, as is anything with more than the one name after the host. */
    function norm(input, want) {
        if (typeof input !== 'string') return null;
        const s = input.trim();
        if (!s || s.length > LIM.input || /[^\x21-\x7e]/.test(s) || s.indexOf('\\') >= 0) return null;
        let src = '', name = '';
        const m = /^(?:https?:\/\/)?(?:www\.)?(linktr\.ee|beacons\.ai|beacons\.page)\/@?([A-Za-z0-9._-]{1,60})\/?(?:[?#][\x21-\x7e]*)?$/i.exec(s);
        if (m) { src = /^linktr/i.test(m[1]) ? 'linktree' : 'beacons'; name = m[2].toLowerCase(); }
        else if (/^@?[A-Za-z0-9._-]{1,60}$/.test(s) && !/^@?(www\.|linktr\.ee|beacons\.(ai|page))/i.test(s)) { src = want === 'beacons' ? 'beacons' : 'linktree'; name = s.replace(/^@/, '').toLowerCase(); }
        else return null;
        if (!okName(name)) return null;
        return { src, name, url: 'https://' + HOSTS[src] + '/' + name };
    }
    /* where a redirect may lead: the same service, a person's page there. Anything else is refused. The address that is then read is
       built again from the checked name, so nothing of the Location header reaches fetch. */
    function sameTarget(loc, base, target) {
        if (typeof loc !== 'string' || !loc.trim()) return '';
        let u; try { u = new URL(loc, base); } catch (e) { return ''; }
        if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return '';
        const h = u.hostname.toLowerCase(), host = HOSTS[target.src];
        if (h !== host && h !== 'www.' + host) return '';
        const n = norm('https://' + host + u.pathname, target.src);
        return n && n.src === target.src ? n.url : '';
    }
    /* reads the page: no redirect is followed blindly, one clock (8 s) runs over the answer AND its body, the body stops at 1.5 MB.
       -> { ok: true, html } | { ok: false, why: 'redirect' | 'notfound' | 'big' | 'slow' | 'fetch' } */
    async function fetchPage(target, fetchImpl, o) {
        o = o || {}; const max = o.max || LIM.bytes, ms = o.ms || LIM.ms, no = why => ({ ok: false, why });
        if (!target || !target.src || !HOSTS[target.src] || target.url !== 'https://' + HOSTS[target.src] + '/' + target.name || !okName(target.name)) return no('link');
        const ctl = new AbortController(); let timed = false, timer = null;
        const gone = new Promise((_, rej) => { timer = setTimeout(() => { timed = true; try { ctl.abort(); } catch (e) { } rej(new Error('slow')); }, ms); });
        gone.catch(() => { });
        try {
            let url = target.url;
            for (let hop = 0; hop <= LIM.hops; hop++) {
                const r = await Promise.race([fetchImpl(url, { method: 'GET', redirect: 'manual', credentials: 'omit', signal: ctl.signal, headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en' } }), gone]);
                if (r.status >= 300 && r.status < 400) {
                    const next = sameTarget(r.headers.get('location'), url, target);
                    try { if (r.body && r.body.cancel) await r.body.cancel(); } catch (e) { }
                    if (!next || next === url) return no('redirect');
                    url = next; continue;
                }
                if (r.status === 404 || r.status === 410) return no('notfound');
                if (r.status !== 200) return no('fetch');
                const ct = r.headers.get('content-type') || '';
                if (ct && !/text\/html|application\/xhtml/i.test(ct)) return no('fetch');
                if (+(r.headers.get('content-length') || 0) > max) { try { if (r.body && r.body.cancel) await r.body.cancel(); } catch (e) { } return no('big'); }
                if (!r.body || !r.body.getReader) { const t = await Promise.race([r.text(), gone]); return t.length > max ? no('big') : { ok: true, html: t }; }
                const reader = r.body.getReader(), parts = []; let n = 0;
                for (;;) {
                    const c = await Promise.race([reader.read(), gone]);
                    if (c.done) break;
                    n += c.value.length;
                    if (n > max) { try { await reader.cancel(); } catch (e) { } return no('big'); }
                    parts.push(c.value);
                }
                const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
                return { ok: true, html: new TextDecoder('utf-8').decode(all) };
            }
            return no('redirect');
        } catch (e) { return no(timed ? 'slow' : 'fetch'); }
        finally { clearTimeout(timer); if (timed) { try { ctl.abort(); } catch (e) { } } }
    }

    /* ---- pictures (25 Dec 2026) ---- */
    /* a picture's address as it may be read, or ''. Only https, only a host of PIC_HOSTS written exactly (so no name or password
       before it, no port after it, no IP address, no look-alike), a path, plain URL characters. `src` narrows it to one service's
       hosts; without it any listed host passes (the server's second action gets addresses, not a service). */
    function picUrl(v, src) {
        if (typeof v !== 'string') return '';
        const s = v.trim();
        if (!s || s.length > LIM.url || /[^\x21-\x7e]/.test(s) || s.indexOf('\\') >= 0) return '';
        const m = /^https:\/\/([^/?#]+)\//i.exec(s); if (!m) return '';
        const own = k => (Object.prototype.hasOwnProperty.call(PIC_HOSTS, k) ? PIC_HOSTS[k] : []);
        const hosts = src ? own(String(src)) : own('linktree').concat(own('beacons')), h = m[1].toLowerCase();
        if (hosts.indexOf(h) < 0) return '';
        let u; try { u = new URL(s); } catch (e) { return ''; }
        if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hostname !== h || u.pathname.length < 2) return '';
        const out = u.href;
        return out.length <= LIM.url && URL_RE.test(out) ? out : '';
    }
    /* what the bytes ARE, by their first bytes and never by a name or a header: 'jpg' | 'png' | 'webp' | '' (SVG, HTML, GIF, anything else) */
    function picKind(b) {
        if (!b || typeof b.length !== 'number' || b.length < 16) return '';
        if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
        if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
        /* RIFF....WEBPVP8 */
        if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 && b[12] === 0x56 && b[13] === 0x50 && b[14] === 0x38) return 'webp';
        return '';
    }
    /* reads ONE picture with the caller's fetch: the address is checked again here (picUrl), no redirect is followed at all, one
       clock (5 s) runs over the answer and its body, the body stops at 1.5 MB, no cookies, and what arrives must be a JPEG, PNG or
       WebP by its bytes. -> { ok: true, bytes, ext, type } | { ok: false, why: 'link' | 'redirect' | 'notfound' | 'big' | 'slow' | 'type' | 'fetch' } */
    async function fetchPic(url, fetchImpl, o) {
        o = o || {}; const max = o.max || LIM.picBytes, ms = o.ms || LIM.picMs, no = why => ({ ok: false, why });
        const u = picUrl(url); if (!u) return no('link');
        const ctl = new AbortController(); let timed = false, timer = null;
        const gone = new Promise((_, rej) => { timer = setTimeout(() => { timed = true; try { ctl.abort(); } catch (e) { } rej(new Error('slow')); }, ms); });
        gone.catch(() => { });
        const drop = async r => { try { if (r.body && r.body.cancel) await r.body.cancel(); } catch (e) { } };
        try {
            const r = await Promise.race([fetchImpl(u, { method: 'GET', redirect: 'manual', credentials: 'omit', signal: ctl.signal, headers: { 'User-Agent': UA, Accept: 'image/jpeg,image/png,image/webp' } }), gone]);
            if (r.type === 'opaqueredirect' || (r.status >= 300 && r.status < 400)) { await drop(r); return no('redirect'); }
            if (r.status === 404 || r.status === 410) { await drop(r); return no('notfound'); }
            if (r.status !== 200) { await drop(r); return no('fetch'); }
            if (+(r.headers.get('content-length') || 0) > max) { await drop(r); return no('big'); }
            let all;
            if (!r.body || !r.body.getReader) { all = new Uint8Array(await Promise.race([r.arrayBuffer(), gone])); if (all.length > max) return no('big'); }
            else {
                const reader = r.body.getReader(), parts = []; let n = 0;
                for (;;) {
                    const c = await Promise.race([reader.read(), gone]);
                    if (c.done) break;
                    n += c.value.length;
                    if (n > max) { try { await reader.cancel(); } catch (e) { } return no('big'); }
                    parts.push(c.value);
                }
                all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
            }
            const ext = picKind(all); if (!ext) return no('type');
            return { ok: true, bytes: all, ext, type: PIC_KINDS[ext] };
        } catch (e) { return no(timed ? 'slow' : 'fetch'); }
        finally { clearTimeout(timer); if (timed) { try { ctl.abort(); } catch (e) { } } }
    }

    /* ---- what is taken from the page ---- */
    const clip = (v, n) => (typeof v === 'string' ? Array.from(v.replace(/[\u0000-\u001f\u007f-\u009f\u00a0\u2028\u2029]+/g, ' ').replace(/ +/g, ' ').trim()).slice(0, n).join('').trim() : '');
    /* an https link as it may be stored, or '' (http, javascript:, data:, a link with a password, odd characters: all '') */
    function httpsUrl(v) {
        if (typeof v !== 'string') return '';
        const s = v.trim(); if (!s || s.length > LIM.url || !/^https:\/\//i.test(s)) return '';
        let u; try { u = new URL(s); } catch (e) { return ''; }
        if (u.protocol !== 'https:' || u.username || u.password) return '';
        const out = u.href;
        return out.length <= LIM.url && URL_RE.test(out) ? out : '';
    }
    function mailOf(v) {
        if (typeof v !== 'string') return '';
        let s = v.trim().replace(/^mailto:/i, '').replace(/\?.*$/, '');
        try { s = decodeURIComponent(s); } catch (e) { }
        s = s.trim();
        return s.length <= 120 && MAIL_RE.test(s) ? s : '';
    }
    const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    function decodeEnt(s) {
        return String(s).replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,6});/gi, (m, e) => {
            if (e[0] === '#') { const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; } catch (x) { return ''; } }
            const k = e.toLowerCase(); return ENT[k] != null ? ENT[k] : m;
        });
    }
    const hostOf = u => { const m = /^https:\/\/([^/?#:]+)/i.exec(String(u || '')); return m ? m[1].toLowerCase() : ''; };
    /* the two services' own addresses (their sign-up, their pictures): never one of the person's links */
    const ownHost = h => /(^|\.)(linktr\.ee|linktree\.com|beacons\.ai|beacons\.page)$/.test(h);
    const ASSET = /\.(png|jpe?g|webp|gif|svg|ico|avif|css|js|mjs|json|woff2?|ttf|mp4|webm|mp3)$/i;
    const NETS = [[/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)tiktok\.com$/, 'tiktok'], [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube'], [/(^|\.)pinterest\.[a-z.]+$/, 'pinterest'], [/(^|\.)facebook\.com$/, 'facebook'],
        [/(^|\.)x\.com$|(^|\.)twitter\.com$/, 'x'], [/(^|\.)threads\.(net|com)$/, 'threads'], [/(^|\.)twitch\.tv$/, 'twitch'], [/(^|\.)spotify\.com$/, 'spotify']];
    function netOf(u) { const h = hostOf(u); for (const r of NETS) if (r[0].test(h)) return r[1]; return ''; }

    /* 25 Dec 2026, two things the other service writes itself and that are never the person's own words:
       - its slogan, which a page without a sentence of its own carries as its description ("Linktree. Make your link do more."):
         never offered as "Your sentence";
       - the button title "Open original link" of an embedded player (see addLink). */
    const SLOGAN = /^\s*linktree\.?\s*make your link do more/i;
    const ownWords = bio => (SLOGAN.test(String(bio || '')) ? '' : bio);
    const NO_TITLE = /^open original link$/i;
    const POD_HOST = /^(podcasts\.apple\.com|podcasts\.google\.com|podcasters\.spotify\.com|creators\.spotify\.com|anchor\.fm|pod\.link|pca\.st|overcast\.fm|castbox\.fm|(www\.)?podcast\.de|([a-z0-9-]+\.)?(podigee\.io|podbean\.com|buzzsprout\.com|letscast\.fm|captivate\.fm|transistor\.fm|simplecast\.com|libsyn\.com|acast\.com|spreaker\.com|podcaster\.de))$/;
    const POD_PATH = /^https:\/\/(open\.spotify\.com\/(intl-[a-z-]+\/)?(show|episode)\/|music\.amazon\.[a-z.]+\/podcasts\/|(www\.)?deezer\.com\/([a-z]{2}\/)?show\/|(www\.)?audible\.[a-z.]+\/podcast\/)/i;
    const podcastAt = u => POD_HOST.test(hostOf(u)) || POD_PATH.test(String(u || ''));
    function bag(src) { return { bio: '', email: '', avatar: '', links: [], social: [], seen: {}, src: src === 'beacons' ? 'beacons' : 'linktree', skipped: 0 }; }
    /* the first of the given values that is a picture on the service's own picture host, or ''. A page that offered a picture we
       do not take (another host, http, a name and password, a port, an IP address, data:) adds one to the count, nothing else. */
    function pickPic(out, cands) {
        let any = false;
        for (const c of cands) { if (typeof c !== 'string' || !c.trim()) continue; any = true; const p = picUrl(c, out.src); if (p) return p; }
        if (any) out.skipped++;
        return '';
    }
    const thumbs = x => [x.thumbnail, x.thumbnailUrl, isObj(x.modifiers) ? x.modifiers.thumbnailUrl : '', isObj(x.modifiers) ? x.modifiers.thumbnailImage : ''];
    /* -> the link as it was added, or null (the caller may then give it its picture) */
    function addLink(out, title, url, sub) {
        if (typeof url === 'string' && /^mailto:/i.test(url.trim())) { const e = mailOf(url); if (e && !out.email) out.email = e; return null; }
        const u = httpsUrl(url); if (!u || out.seen[u] || out.links.length >= LIM.links) return null;
        const p = u.replace(/[?#].*$/, '');
        if (ownHost(hostOf(u)) || ASSET.test(p)) return null;
        out.seen[u] = 1;
        const l = { t: clip(title, LIM.title), u }, s = clip(sub, LIM.sub);
        /* 25 Dec 2026: an embedded player's button is called "Open original link" on the other page. On a podcast host that says nothing; it is the podcast. */
        if (NO_TITLE.test(l.t) && podcastAt(u)) l.t = 'Podcast';
        if (s && s !== l.t) l.sub = s;
        out.links.push(l);
        return l;
    }
    function addPic(out, l, cands) { if (!l) return; const p = pickPic(out, cands); if (p) l.pic = p; }
    function addSocial(out, kind, url) {
        if (typeof url === 'string' && /^mailto:/i.test(url.trim())) { const e = mailOf(url); if (e && !out.email) out.email = e; return; }
        if (/^e-?mail/i.test(String(kind || '')) && typeof url === 'string') { const e = mailOf(url); if (e) { if (!out.email) out.email = e; return; } }
        const u = httpsUrl(url); if (!u || out.seen['s ' + u] || out.social.length >= LIM.social || ownHost(hostOf(u))) return;
        const k = netOf(u) || String(kind || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20); if (!k) return;
        out.seen['s ' + u] = 1; out.social.push({ k, u });
    }
    const str = v => (typeof v === 'string' && v.trim() ? v : '');
    /* Linktree: the page carries its data as <script id="__NEXT_DATA__">; the names below are read one by one and every one may be missing */
    function fromLinktree(j, out) {
        const pp = isObj(j) && isObj(j.props) && isObj(j.props.pageProps) ? j.props.pageProps : null; if (!pp) return;
        const acc = isObj(pp.account) ? pp.account : pp;
        out.bio = out.bio || clip(str(acc.description) || str(pp.description) || str(acc.bio) || str(pp.bio), LIM.bio);
        const links = Array.isArray(pp.links) ? pp.links : Array.isArray(acc.links) ? acc.links : [];
        const soc = Array.isArray(pp.socialLinks) ? pp.socialLinks : Array.isArray(acc.socialLinks) ? acc.socialLinks : [];
        for (const x of links) {
            if (!isObj(x) || /^header$/i.test(String(x.type || '')) || x.locked === true) continue;
            addPic(out, addLink(out, str(x.title) || str(x.label) || str(x.name), str(x.url) || str(x.link) || str(x.href), str(x.subtitle) || str(x.subTitle) || str(x.description)), thumbs(x));
        }
        /* her own photo: account.profilePictureUrl on the pages seen so far */
        if (!out.avatar) out.avatar = pickPic(out, [acc.profilePictureUrl, pp.profilePictureUrl, acc.customAvatar]);
        for (const x of soc) if (isObj(x)) addSocial(out, str(x.type) || str(x.platform), str(x.url) || str(x.link));
    }
    /* any other shape (Beacons, a changed Linktree): every object that has a title and a link is a link; one with a network name and a
       link is an icon. A bounded walk: at most 20,000 values, 14 levels deep. */
    function walk(v, out, st, depth) {
        if (st.n++ > 20000 || depth > 14 || v == null || typeof v !== 'object') return;
        if (Array.isArray(v)) { for (const x of v) walk(x, out, st, depth + 1); return; }
        const u = str(v.url) || str(v.link) || str(v.href) || str(v.destination_url), t = str(v.title) || str(v.label) || str(v.text) || str(v.name);
        const kind = str(v.platform) || str(v.network) || str(v.service) || (!t ? str(v.type) : '');
        if (u && t) addPic(out, addLink(out, t, u, str(v.subtitle) || str(v.description)), thumbs(v));
        else if (u && kind) addSocial(out, kind, u);
        if (!out.avatar && str(v.profilePictureUrl)) out.avatar = pickPic(out, [v.profilePictureUrl]);
        if (!out.bio) out.bio = clip(str(v.bio) || (v.links || v.blocks || v.socialLinks ? str(v.description) : ''), LIM.bio);
        for (const k in v) if (v[k] && typeof v[k] === 'object') walk(v[k], out, st, depth + 1);
    }
    /* Tags are found by walking the text once (indexOf), never by one pattern over the whole page: a page built to be slow
       ('<a href="' ten thousand times) costs one pass, not minutes. A tag is read up to 4,000 characters, a text up to 6,000. */
    function tags(html, name, max, each) {
        const low = html.toLowerCase(), open = '<' + name, close = '</' + name; let i = 0, n = 0;
        while (n < max) {
            const a = low.indexOf(open, i); if (a < 0) return;
            const after = low.charCodeAt(a + open.length);
            if (!(after === 62 || after === 47 || after === 32 || after === 9 || after === 10 || after === 13)) { i = a + open.length; continue; }
            const b = low.indexOf('>', a); if (b < 0) return;
            if (b - a > 4000) { i = a + open.length; continue; }
            n++;
            const attrs = html.slice(a + open.length, b);
            if (name === 'meta') { each(attrs, ''); i = b + 1; continue; }
            const c = low.indexOf(close, b + 1); if (c < 0) return;
            if (each(attrs, c - b - 1 > (name === 'a' ? 6000 : 3000000) ? '' : html.slice(b + 1, c)) === false) return;
            i = c + close.length;
        }
    }
    const attr = (attrs, name) => { const m = new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(attrs); return m ? (m[1] != null ? m[1] : m[2]) : null; };
    /* the last way: every <a href> with words in it. Tags inside the words are dropped, so nothing of the page's HTML comes along. */
    function fromAnchors(html, out) {
        tags(html, 'a', 400, (attrs, inner) => {
            const h = attr(attrs, 'href'); if (h == null) return;
            const href = decodeEnt(h).trim();
            const text = clip(decodeEnt(inner.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')), LIM.title);
            if (/^mailto:/i.test(href)) { const e = mailOf(href); if (e && !out.email) out.email = e; return; }
            if (!text) { if (netOf(href)) addSocial(out, '', href); return; }
            addLink(out, text, href, '');
        });
    }
    function metaBio(html) {
        let found = '';
        tags(html, 'meta', 300, attrs => { if (found) return; const n = attr(attrs, 'name') || attr(attrs, 'property') || ''; if (!/^(og:)?description$/i.test(n.trim())) return; const c = attr(attrs, 'content'); if (c) found = clip(decodeEnt(c), LIM.bio); });
        return found;
    }
    /* parse(html, src) -> { bio, email?, avatar?, links, social, picsSkipped }. Never throws; rubbish gives empty lists.
       picsSkipped is a number and nothing else: how many pictures the page offered that are not on a listed host. */
    function parse(html, src) {
        const out = bag(src); html = typeof html === 'string' ? html : '';
        const blocks = []; let tries = 0;
        try { tags(html, 'script', 400, (attrs, inner) => {
            const next = (attr(attrs, 'id') || '') === '__NEXT_DATA__';
            if (!next && !/application\/(ld\+)?json/i.test(attr(attrs, 'type') || '')) return;
            if (++tries > 40) return false;
            try { blocks.push({ next, j: JSON.parse(inner) }); } catch (e) { }
        }); } catch (e) { }
        try { if (src !== 'beacons') for (const b of blocks) if (b.next) fromLinktree(b.j, out); } catch (e) { }
        if (!out.links.length) { try { const st = { n: 0 }; for (const b of blocks) walk(b.j, out, st, 0); } catch (e) { } }
        if (!out.links.length) { try { fromAnchors(html, out); } catch (e) { } }
        out.bio = ownWords(out.bio);
        if (!out.bio && (out.links.length || out.social.length)) out.bio = ownWords(metaBio(html));
        if (!out.email) { const f = MAIL_IN.exec(out.bio); if (f && MAIL_RE.test(f[0])) out.email = f[0]; }
        const res = { bio: out.bio, links: out.links, social: out.social, picsSkipped: out.skipped };
        if (out.email) res.email = out.email;
        if (out.avatar) res.avatar = out.avatar;
        return res;
    }
    /* the whole job with the caller's fetch: -> { ok: true, src, name, bio, email?, avatar?, links, social, picsSkipped } | { ok: false, why } */
    async function run(input, want, fetchImpl, o) {
        const t = norm(input, want); if (!t) return { ok: false, why: 'link' };
        const p = await fetchPage(t, fetchImpl, o); if (!p.ok) return { ok: false, why: p.why };
        const d = parse(p.html, t.src);
        if (!d.links.length && !d.social.length) return { ok: false, why: 'empty' };
        return Object.assign({ ok: true, src: t.src, name: t.name }, d);
    }
    const core = { HOSTS, LIM, UA, URL_RE, MAIL_RE, PIC_HOSTS, PIC_BASE, PIC_KINDS, okName, norm, sameTarget, fetchPage, picUrl, picKind, fetchPic, httpsUrl, mailOf, parse, run };
/* @core:end */
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiPageImportCore = core;
})(typeof window !== 'undefined' ? window : globalThis);
