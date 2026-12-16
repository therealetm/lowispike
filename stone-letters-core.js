/* LOWiSPIKE stone-letters-core (9 Dec 2026, Emmanuel: "the letter actually has to take time to arrive ... The higher the level, the
   stronger your companion, the faster it arrives. Max speed is ... 1 hour ... 8 hours, 24 hours ... 3 business days ... a week ... a
   handwritten letter on stone"). The pure rules of letters (on stone until 15 Dec 2026, carved into his trees since), shared by the
   app (stone-letters.js), the public letter page
   (mail/mail.js) and the tests (tests/stone-letters.test.cjs). The SERVER decides every travel time and every check
   (supabase/tx/stone_letters_20261209.sql); these copies only let the screen say beforehand what the server will do. The test
   compares the numbers and the word list with the SQL, so the two never drift apart. */
(function (root) {
    'use strict';
    /* the five speeds, in hours: 0 = the strongest companion .. 4 = the weakest (and every letter without an account) */
    const HOURS = [1, 8, 24, 72, 168];
    /* all-time XP each level starts at (world-home-core.js STAGES, 25 levels) */
    const LEVEL_XP = [0, 100, 300, 700, 1500, 3000, 5000, 7500, 10500, 14000, 17500, 21200, 25100, 29200, 33500, 38000, 42700, 47600, 52700, 58000, 63500, 69200, 75100, 81200, 87500];
    const SUN_STEP = 5, CREDIT_PRICE = 3, MAX = 500, MAX_LINES = 12, NAME_MAX = 30;
    const levelOfXp = xp => { let n = 0; for (const t of LEVEL_XP) if (t <= Math.max(0, +xp || 0)) n++; return n; };
    const tierOfLevel = lv => lv >= 25 ? 0 : lv >= 15 ? 1 : lv >= 8 ? 2 : lv >= 3 ? 3 : 4;
    /* the server trusts a profile's level only as far as its XP reaches */
    function tierOf(p) { if (!p) return 4; const lv = Math.min(Math.max(1, +p.lv || 1), levelOfXp(p.xp)); return tierOfLevel(lv); }
    const hoursOf = tier => HOURS[Math.max(0, Math.min(4, tier == null ? 4 : tier | 0))];
    /* faster: 'sun' = one speed faster, 'credit' = 1 hour. Never later than it was, never sooner than a minute from now */
    function boosted(l, how, now) {
        const tier = how === 'credit' ? 0 : Math.max(0, (l.tier | 0) - 1), sent = +new Date(l.sent_at), was = +new Date(l.arrive_at);
        return { tier, at: Math.min(was, Math.max(now + 60e3, sent + hoursOf(tier) * 3600e3)) };
    }

    /* the same checks as public.stone_letter_why (keep in step: the test compares BAD with the SQL) */
    const BAD = 'fu+c?k\\w*|shit|shits|shitty|bullshit|bitch\\w*|cunt\\w*|dick|dicks|pussy|whore\\w*|slut\\w*|nigg\\w*|fag|fags|faggot\\w*|retard\\w*|rape|raped|rapist\\w*|kys|kill yourself|fotze\\w*|hure|huren\\w*|schlampe\\w*|wichser\\w*|arschloch\\w*|missgeburt\\w*|spast\\w*|schwuchtel\\w*|neger\\w*|bring dich um|puta|putas|puto|putos|pendej\\w*|cabr[oó]n\\w*|co[nñ]o|maric[oó]n\\w*|zorra\\w*|gilipollas|m[aá]tate';
    const BAD_RX = new RegExp('(^|[^\\p{L}\\p{N}])(' + BAD + ')($|[^\\p{L}\\p{N}])', 'iu');
    const LINK_RX = /(https?:|www\.|[a-z0-9-]+\.(com|net|org|de|es|io|ly|me|gg|xyz|ru|info|biz|app|link|tk|co|tv|to|sh|cc|ws)(\/|\b)|[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}|t\.me\/|discord\.gg)/i;
    /* '' = fine, else 'empty' | 'long' | 'lines' | 'link' | 'number' | 'words' */
    function why(body) {
        const s = String(body == null ? '' : body).trim();
        if (!s) return 'empty';
        if (s.length > MAX) return 'long';
        if (s.split('\n').length > MAX_LINES) return 'lines';
        if (LINK_RX.test(s)) return 'link';
        if (/[0-9]{8,}/.test(s.replace(/[\s().+\/-]/g, ''))) return 'number';
        if (BAD_RX.test(s.toLowerCase())) return 'words';
        return '';
    }
    const cleanName = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>"`\\{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
    const HANDLE_RX = /^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$/;
    const SITE = 'https://lowispike.com/';
    const link = h => SITE + 'mail/#' + h;
    /* the handle in a page address: mail/#misty-4k2p, mail/?to=misty-4k2p, or the app's #mail/misty-4k2p */
    function handleIn(hash, search) {
        const pick = v => { v = String(v || '').toLowerCase().replace(/^#/, '').replace(/^mail\//, '').replace(/^@/, '').split(/[?&#/]/)[0]; try { v = decodeURIComponent(v); } catch (e) { } return HANDLE_RX.test(v) ? v : ''; };
        const m = /[?&]to=([^&#]+)/.exec(String(search || ''));
        return pick(hash) || (m ? pick(m[1]) : '');
    }

    /* words: EN / DE / ES */
    const TX = {
        en: { speed: ['about 1 hour', 'about 8 hours', 'about a day', 'about 3 days', 'about a week'], soon: 'any minute now', min: 'in {n} min', hrs: 'in {n} h', days: 'in {n} days', day1: 'in 1 day',
            err: { empty: 'Write a few words first.', long: 'That is too long for one letter (500 characters at most).', lines: 'That is too many lines for one letter (12 at most).', link: 'No links or emails in a letter, please.', number: 'No phone numbers in a letter, please.', words: 'Please write it kindly. Some words are not allowed.', name: 'Please pick another name.', limit: 'You wrote a lot today. Try again tomorrow.', full: 'These trees are full for today. Try again tomorrow.', blocked: 'This letter could not be sent.', closed: 'This companion takes no letters right now.', who: 'This letter page does not exist.', self: 'That is your own companion.', signin: 'Sign in first.', fail: 'That did not work. Try again.', bad: 'That did not work. Try again.', busy: 'Busy right now. Try again in a minute.', off: 'Letters are not open yet. Try again later.', sun: 'You need 5 sunbeams from this week.', credits: 'You need 3 credits.', fastest: 'It is already as fast as it gets.', slow: 'Slow down a little and try again.' } },
        de: { speed: ['etwa 1 Stunde', 'etwa 8 Stunden', 'etwa einen Tag', 'etwa 3 Tage', 'etwa eine Woche'], soon: 'jeden Moment', min: 'in {n} Min.', hrs: 'in {n} Std.', days: 'in {n} Tagen', day1: 'in 1 Tag',
            err: { empty: 'Schreib zuerst ein paar Worte.', long: 'Das ist zu lang für einen Brief (höchstens 500 Zeichen).', lines: 'Das sind zu viele Zeilen für einen Brief (höchstens 12).', link: 'Bitte keine Links oder E-Mails in einen Brief.', number: 'Bitte keine Telefonnummern in einen Brief.', words: 'Bitte schreib es freundlich. Manche Wörter sind nicht erlaubt.', name: 'Bitte nimm einen anderen Namen.', limit: 'Du hast heute viel geschrieben. Morgen wieder.', full: 'Diese Bäume sind für heute voll. Morgen wieder.', blocked: 'Dieser Brief konnte nicht gesendet werden.', closed: 'Dieser Begleiter nimmt gerade keine Briefe an.', who: 'Diese Briefseite gibt es nicht.', self: 'Das ist dein eigener Begleiter.', signin: 'Melde dich zuerst an.', fail: 'Das hat nicht geklappt. Versuch es nochmal.', bad: 'Das hat nicht geklappt. Versuch es nochmal.', busy: 'Gerade viel los. Versuch es gleich nochmal.', off: 'Briefe sind noch nicht offen. Versuch es später.', sun: 'Du brauchst 5 Sonnenstrahlen aus dieser Woche.', credits: 'Du brauchst 3 Credits.', fastest: 'Schneller geht es nicht.', slow: 'Etwas langsamer, dann nochmal.' } },
        es: { speed: ['más o menos 1 hora', 'más o menos 8 horas', 'más o menos un día', 'más o menos 3 días', 'más o menos una semana'], soon: 'en cualquier momento', min: 'en {n} min', hrs: 'en {n} h', days: 'en {n} días', day1: 'en 1 día',
            err: { empty: 'Escribe primero unas palabras.', long: 'Es demasiado largo para una carta (500 caracteres como máximo).', lines: 'Son demasiadas líneas para una carta (12 como máximo).', link: 'Sin enlaces ni correos en una carta, por favor.', number: 'Sin números de teléfono en una carta, por favor.', words: 'Escríbelo con cariño. Algunas palabras no están permitidas.', name: 'Elige otro nombre, por favor.', limit: 'Hoy escribiste mucho. Vuelve mañana.', full: 'Estos árboles están llenos por hoy. Vuelve mañana.', blocked: 'Esta carta no se pudo enviar.', closed: 'Este compañero no recibe cartas ahora.', who: 'Esta página de cartas no existe.', self: 'Es tu propio compañero.', signin: 'Inicia sesión primero.', fail: 'No funcionó. Inténtalo otra vez.', bad: 'No funcionó. Inténtalo otra vez.', busy: 'Hay mucho movimiento. Inténtalo en un minuto.', off: 'Las cartas aún no están abiertas. Inténtalo más tarde.', sun: 'Necesitas 5 rayos de sol de esta semana.', credits: 'Necesitas 3 créditos.', fastest: 'Ya va lo más rápido posible.', slow: 'Ve más despacio e inténtalo otra vez.' } }
    };
    const L = l => TX[l] ? l : 'en';
    const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : ''));
    const speedText = (tier, lang) => TX[L(lang)].speed[Math.max(0, Math.min(4, tier | 0))];
    const errText = (code, lang) => TX[L(lang)].err[code] || TX[L(lang)].err.fail;
    /* "in 3 days", "in 5 h", "in 20 min" */
    function eta(at, now, lang) {
        const T = TX[L(lang)], ms = +new Date(at) - now;
        if (!(ms > 60e3)) return T.soon;
        if (ms < 3600e3) return fill(T.min, { n: Math.ceil(ms / 60e3) });
        if (ms < 36 * 3600e3) return fill(T.hrs, { n: Math.ceil(ms / 3600e3) });
        const d = Math.round(ms / 864e5); return d <= 1 ? T.day1 : fill(T.days, { n: d });
    }

    /* an uneven outline from a seed (points 0..1 in a w x h box), the same for the same letter everywhere */
    function seedOf(id) { let h = 2166136261; for (const c of String(id || 'stone')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
    function outline(id, n) {
        n = n || 14; let s = seedOf(id); const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
        const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 0.9 + r() * 0.1; pts.push([0.5 + Math.cos(a) * 0.5 * k, 0.5 + Math.sin(a) * 0.5 * (0.92 + r() * 0.08)]); }
        return pts;
    }
    /* an SVG path for the outline (smooth: through the middles of its sides) */
    function pathOf(pts, w, h) {
        const P = pts.map(p => [p[0] * w, p[1] * h]), n = P.length, mid = i => { const a = P[i % n], b = P[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
        let d = 'M' + mid(0).map(v => v.toFixed(1)).join(' ');
        for (let i = 1; i <= n; i++) { const c = P[i % n], m = mid(i); d += 'Q' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ' ' + m[0].toFixed(1) + ' ' + m[1].toFixed(1); }
        return d + 'Z';
    }
    /* break words into lines of at most `w` characters (for the small carvings on his trees) */
    function lines(text, w, max) {
        const out = []; for (const para of String(text || '').split('\n')) { let cur = ''; for (const word of para.split(/\s+/).filter(Boolean)) { if (cur && (cur + ' ' + word).length > w) { out.push(cur); cur = word; } else cur = cur ? cur + ' ' + word : word; while (cur.length > w) { out.push(cur.slice(0, w)); cur = cur.slice(w); } } out.push(cur); }
        const res = out.filter((l, i) => l || (i > 0 && out[i - 1])); if (max && res.length > max) { const cut = res.slice(0, max); cut[max - 1] = cut[max - 1].replace(/.{0,2}$/, '') + '…'; return cut; }
        return res;
    }

    /* 15 Dec 2026 (letters are carved into his trees now, no stones): a piece of his trees' bark as an SVG picture, for the letter pages
       and the public letter page: dark and scaled like his trunks, a vein of light down each side, an uneven edge from the letter's id
       (the same everywhere for the same letter), her colours in its rim (ca, cb: '#rrggbb'; anything else falls back) */
    function barkSVG(id, ca, cb, cls) {
        const s0 = seedOf(id), g = 'slb' + s0.toString(36), col = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
        let s = s0; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, f = v => v.toFixed(1);
        const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); pts.push([0.5 + 0.5 * (0.95 + r() * 0.05) * Math.sign(c) * Math.pow(Math.abs(c), 0.22), 0.5 + 0.5 * (0.95 + r() * 0.05) * Math.sign(sn) * Math.pow(Math.abs(sn), 0.22)]); }
        const d = pathOf(pts, 236, 200), A = col(ca, '#b89cff'), B = col(cb, '#7fe9db');
        const v1 = 'M' + f(14 + r() * 8) + ' 4C' + f(30 + r() * 14) + ' 60 ' + f(6 + r() * 12) + ' 130 ' + f(22 + r() * 10) + ' 198', v2 = 'M' + f(220 - r() * 8) + ' 4C' + f(204 - r() * 14) + ' 70 ' + f(230 - r() * 10) + ' 140 ' + f(212 - r() * 8) + ' 198';
        return '<svg class="' + String(cls || '').replace(/[^\w -]/g, '') + '" viewBox="-8 -8 252 216" aria-hidden="true" focusable="false"><defs>' +
            '<linearGradient id="' + g + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#20263d"/><stop offset=".55" stop-color="#11152a"/><stop offset="1" stop-color="#080a15"/></linearGradient>' +
            '<pattern id="' + g + 'p" width="18" height="15.6" patternUnits="userSpaceOnUse" patternTransform="rotate(' + f(-8 + r() * 6) + ')"><path d="M0 7.8L4.5 0H13.5L18 7.8L13.5 15.6H4.5Z" fill="none" stroke="rgba(170,200,255,.16)" stroke-width="1.1"/></pattern>' +
            '<radialGradient id="' + g + 'b" cx="50%" cy="50%" r="62%"><stop offset=".7" stop-color="' + A + '" stop-opacity="0"/><stop offset="1" stop-color="' + A + '" stop-opacity=".14"/></radialGradient>' +
            '<linearGradient id="' + g + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
            '<clipPath id="' + g + 'k"><path d="' + d + '"/></clipPath></defs>' +
            '<path d="' + d + '" transform="translate(4 8)" fill="rgba(0,0,20,.4)"/><path d="' + d + '" fill="url(#' + g + 'a)"/><path d="' + d + '" fill="url(#' + g + 'p)"/><path d="' + d + '" fill="url(#' + g + 'b)"/>' +
            '<g clip-path="url(#' + g + 'k)" fill="none" stroke-linecap="round"><path d="' + v1 + '" stroke="#bfefff" stroke-opacity=".75" stroke-width="2.2"/><path d="' + v2 + '" stroke="' + B + '" stroke-opacity=".7" stroke-width="2"/></g>' +
            '<path d="' + d + '" fill="url(#' + g + 'c)"/><path d="' + d + '" fill="none" stroke="#bfefff" stroke-opacity=".22" stroke-width="1.4"/></svg>';
    }
    /* how big the handwriting is: short letters big, long ones smaller, so every letter fits its piece of bark */
    const handSize = n => n < 60 ? 34 : n < 140 ? 27 : n < 260 ? 22 : n < 380 ? 19 : 16;

    /* 15 Dec 2026: the birthday wish cut into your tree during your birthday month (stone-letters.js wish()): from your companion,
       not a letter. lines: the two lines in the bark; say: what she says when you tap it; aria: its spoken label */
    const WISH = {
        en: { a: 'Happy birthday', b: 'from {c}', say: 'Happy birthday! I carved it for you.', aria: 'Carved in your tree: Happy birthday, from {c}. Tap to hear it.' },
        de: { a: 'Alles Gute zum', b: 'Geburtstag! {c}', say: 'Alles Gute zum Geburtstag! Das habe ich für dich geschnitzt.', aria: 'In deinen Baum geschnitzt: Alles Gute zum Geburtstag, von {c}. Tippe, um es zu hören.' },
        es: { a: 'Feliz cumpleaños', b: 'de {c}', say: '¡Feliz cumpleaños! Lo tallé para ti.', aria: 'Tallado en tu árbol: Feliz cumpleaños, de {c}. Toca para oírlo.' }
    };
    function wish(name, lang) {
        const L = WISH[String(lang || 'en').slice(0, 2)] || WISH.en, c = cleanName(name) || '', f = t => t.replace('{c}', c).replace(/\s+/g, ' ').trim();
        return { lines: c ? [L.a, f(L.b)] : [L.a + (L === WISH.de ? ' Geburtstag' : '')], say: L.say, aria: f(c ? L.aria : L.aria.replace(/,? (from|von|de) \{c\}/, '')) };
    }

    const core = { WISH, wish, HOURS, LEVEL_XP, SUN_STEP, CREDIT_PRICE, MAX, MAX_LINES, NAME_MAX, BAD, HANDLE_RX, SITE, TX, levelOfXp, tierOfLevel, tierOf, hoursOf, boosted, why, cleanName, link, handleIn, speedText, errText, eta, fill, seedOf, outline, pathOf, lines, barkSVG, handSize };
    if (typeof module === 'object' && module.exports) module.exports = core;
    else root.LowiStoneCore = core;
})(typeof window !== 'undefined' ? window : globalThis);
