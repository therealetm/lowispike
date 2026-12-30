/* LOWiSPIKE redesign Phase 5: Community is ONE feed of people (12 Dec 2026, Emmanuel's redesign handoff, sections 6 and 7; tester:
   "too much, overwhelming"; the old version "felt more intimate, Reddit vibe: public, but it feels private").

   What it does, only under html.rd-p1.rd-p2.rd-p5 (redesign-p1.js / redesign-p2.js, flag lowi.redesign.p5; ?rdp5=0 turns it off):
   - Community shows a big "Community" title, your own avatar (opens your Profile) and a ⋯ menu (your profile,
     Community settings; 13 Dec 2026: Secret Santa left the app, its page keeps its own link) top right, then ONE feed: meals with their verdict pill, photos (pets, life), albums, voice notes and plain
     updates, newest first. Each post has reactions (the chat's five) and comments (replies, shown under the post, two at first).
   - The old Chat list and the Feed page (My posts) merge into this: the data is the same Community room (messages + reactions
     tables, community-chat-cloud.js), so nothing new is stored and nothing on the server changes. The old row (Chat · Feed · For You
     · Circle · Profile) steps aside while the feed shows; For You stays in the Library widget (redesign-p2.js), Circle stays hidden
     (redesign-p1.css).
   - The input pill at the bottom (#rdDock, the same one Home uses, redesign-p1.js LowiTalkBar) stays where it is, with the same
     typing and recording states (redesign-p2.js); in Community it runs in its 'public' mode: "Write to everyone", a globe in the
     field and a line "Everyone in Community sees this" while you write, so it is never mistaken for the private chat with the
     companion. Drafts stay on their side (a private line never becomes a public post). Send posts through the chat's own outbox
     (same draft, ack and retry), + adds a photo (LowiCommunity.sharePics), the camera opens the camera sheet; its Share lands here
     as a meal post (LowiCommunity.shareMeal). Dictation lands in the field as a draft, never posted by itself.
   - Home <-> Community cross-fades the content above the dock (one view transition); the dock itself does not move.
   - Profile (section 7) is a sheet: companion avatar in a level ring, your name, posts / streak / journey, your photo grid,
     Edit / Share (the existing ones), and "Make it yours": the glow colours (world-home.js auras) right here.
   Reactions, profile cards, photo view, meal details and the ⋯ message menu are the chat's own (data-chat buttons, community-chat.js).
   Pure helpers are exported for tests/community-feed-p5.test.cjs. */
(function (root) {
    'use strict';
    /* ---------- pure helpers ---------- */
    /* the post a message belongs under: walk reply_to up to a message that is not a reply (or whose parent is not loaded) */
    function rootOf(id, byId) {
        let m = byId.get(id), n = 0;
        while (m && m.re && byId.has(m.re) && n++ < 50) m = byId.get(m.re);
        return m ? m.id : id;
    }
    /* messages -> [{post, comments:[...]}], newest post first; comments oldest first */
    function threads(msgs) {
        const byId = new Map(), out = new Map();
        (msgs || []).forEach(m => { if (m && m.id) byId.set(String(m.id), m); });
        const list = [...byId.values()].sort((a, b) => (+a.ts || 0) - (+b.ts || 0));
        list.forEach(m => { if (!m.re || !byId.has(m.re)) out.set(m.id, { post: m, comments: [] }); });
        list.forEach(m => { if (m.re && byId.has(m.re)) { const r = rootOf(m.id, byId), t = out.get(r); if (t) t.comments.push(m); } });
        return [...out.values()].sort((a, b) => (+b.post.ts || 0) - (+a.post.ts || 0));
    }
    /* reactions of one message: [{key, n, mine}] in the shown order (only those with a count) */
    function rxOf(id, rx, me, keys) {
        return keys.map(k => { const r = (rx || []).filter(x => x.message_id === id && x.emoji === k); return { key: k, n: r.length, mine: !!me && r.some(x => x.user_id === me) }; }).filter(x => x.n > 0);
    }
    function ago(ts, now, li) {
        const s = Math.max(0, ((now || Date.now()) - (+ts || 0)) / 1000);
        const W = [['now', 'min', 'h', 'd'], ['jetzt', 'Min.', 'Std.', 'T.'], ['ahora', 'min', 'h', 'd']][li || 0];
        if (s < 60) return W[0]; if (s < 3600) return Math.floor(s / 60) + ' ' + W[1]; if (s < 86400) return Math.floor(s / 3600) + ' ' + W[2];
        return Math.floor(s / 86400) + ' ' + W[3];
    }
    /* the verdict pill of a shared meal: the same three words as the meal photo card (meal-photo.js) */
    const VERDICT = { low: ['Insulin-friendly', 'Insulinfreundlich', 'Apto para la insulina'], mid: ['Not insulin-friendly', 'Nicht insulinfreundlich', 'No apto para la insulina'] };
    function verdict(lvl, li) { return (lvl === 'low' ? VERDICT.low : VERDICT.mid)[li || 0]; }
    /* a pet post: the poster marked it (🐾 at the start, the composer's Pet chip) or its words carry a pet emoji */
    const PET_RE = /^\s*\u{1F43E}|[\u{1F415}\u{1F408}\u{1F436}\u{1F431}\u{1F407}\u{1F430}\u{1F439}\u{1F99C}\u{1F422}\u{1F41F}\u{1F43E}\u{1F429}]/u;
    function isPet(text) { return PET_RE.test(String(text || '')); }
    /* people who posted or commented today (newest first, without me) */
    function todayPeople(msgs, me, now) {
        const d = new Date(now || Date.now()); d.setHours(0, 0, 0, 0); const from = d.getTime(), seen = new Map();
        (msgs || []).slice().sort((a, b) => (+b.ts || 0) - (+a.ts || 0)).forEach(m => { if (m && m.uid && m.uid !== me && +m.ts >= from && !seen.has(m.uid)) seen.set(m.uid, { uid: m.uid, by: m.by || '' }); });
        return [...seen.values()];
    }
    function journeyDays(firstTs, now) { if (!firstTs) return 1; return Math.max(1, Math.floor(((now || Date.now()) - firstTs) / 86400000) + 1); }
    const api = { rootOf, threads, rxOf, ago, verdict, journeyDays, isPet, todayPeople };
    if (typeof module === 'object' && module.exports) { module.exports = api; return; }

    const W = root, D = W.document, H = D.documentElement;
    /* it needs the shared bar's states (redesign-p2.js, html.rd-p2): typing, recording and the send arrow */
    if (W.LowiCommunityFeed || !H.classList.contains('rd-p1') || !H.classList.contains('rd-p2') || !H.classList.contains('rd-p5')) { W.LowiCommunityFeed = W.LowiCommunityFeed || Object.assign({ on: false }, api); return; }
    const li = () => { const l = (H.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const L = (en, de, es) => [en, de, es][li()];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const K = () => W.LowiChatCore, C = () => W.LowiCommunity, HO = () => W.LowiCommunityHost;
    const IC = {
        more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>',
        globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.8 5.7 3.8 9s-1.2 6.3-3.8 9c-2.6-2.7-3.8-5.7-3.8-9S9.4 5.7 12 3z"/></svg>',
        chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
        smile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
        book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>'
    };
    const T = {
        title: ['Community', 'Community', 'Comunidad'],
        write: ['Write to everyone', 'Schreib an alle', 'Escribe a todos'],
        pub: ['Everyone in Community sees this', 'Alle in der Community sehen das', 'Todos en la comunidad lo ven'],
        replyTo: ['Reply to {n} · everyone sees it', 'Antwort an {n} · alle sehen es', 'Responder a {n} · todos lo ven'],
        replying: ['Replying to {n}', 'Antwort an {n}', 'Respondiendo a {n}'],
        reply: ['Reply', 'Antworten', 'Responder'],
        comments: ['{n} comments', '{n} Kommentare', '{n} comentarios'], comment1: ['1 comment', '1 Kommentar', '1 comentario'],
        all: ['View all {n} comments', 'Alle {n} Kommentare ansehen', 'Ver los {n} comentarios'], less: ['Show less', 'Weniger', 'Ver menos'],
        react: ['React', 'Reagieren', 'Reaccionar'], comment: ['Comment', 'Kommentieren', 'Comentar'],
        emptyT: ['Be the first today', 'Sei heute als Erstes dabei', 'Sé el primero hoy'],
        empty: ['Snap your plate and see if it’s insulin-friendly. Everyone here sees it.', 'Fotografier deinen Teller und sieh, ob er insulinfreundlich ist. Alle hier sehen es.', 'Fotografía tu plato y mira si es apto para la insulina. Todos aquí lo ven.'],
        first: ['Post your meal', 'Poste dein Essen', 'Publica tu comida'],
        pet: ['🐾 Pet', '🐾 Haustier', '🐾 Mascota'], petChip: ['🐾 It’s my pet', '🐾 Mein Haustier', '🐾 Es mi mascota'],
        saveR: ['Save recipe', 'Rezept speichern', 'Guardar receta'], savedR: ['In your cookbook', 'In deinem Kochbuch', 'En tu recetario'],
        here1: ['{a} posted today', '{a} hat heute gepostet', '{a} publicó hoy'], here2: ['{a} and {b} posted today', '{a} und {b} haben heute gepostet', '{a} y {b} publicaron hoy'],
        hereN: ['{a}, {b} and {n} more posted today', '{a}, {b} und {n} weitere haben heute gepostet', '{a}, {b} y {n} más publicaron hoy'],
        journey1: ['day on your journey', 'Tag dabei', 'día en tu camino'],
        loading: ['Loading posts…', 'Beiträge werden geladen…', 'Cargando publicaciones…'],
        signIn: ['Sign in to see Community', 'Melde dich an, um die Community zu sehen', 'Inicia sesión para ver la comunidad'],
        error: ['Posts didn’t load.', 'Beiträge nicht geladen.', 'No se cargaron las publicaciones.'], retry: ['Try again', 'Nochmal', 'Reintentar'],
        posting: ['Posting…', 'Wird gepostet…', 'Publicando…'],
        failed: ['Not posted. Check your connection and try again.', 'Nicht gepostet. Prüf die Verbindung und versuch es nochmal.', 'No publicado. Revisa la conexión y vuelve a intentarlo.'],
        needName: ['Add your name in your profile first.', 'Trag zuerst deinen Namen im Profil ein.', 'Primero añade tu nombre en tu perfil.'],
        photoBad: ['That photo didn’t work. Try another one.', 'Das Foto ging nicht. Versuch ein anderes.', 'Esa foto no funcionó. Prueba otra.'],
        addPhoto: ['Add a photo', 'Foto hinzufügen', 'Añadir foto'], removePhoto: ['Remove photo', 'Foto entfernen', 'Quitar foto'],
        voice: ['Voice note', 'Sprachnachricht', 'Nota de voz'], you: ['You', 'Du', 'Tú'],
        me: ['Your profile', 'Dein Profil', 'Tu perfil'], moreM: ['More', 'Mehr', 'Más'],
        settings: ['Community settings', 'Community-Einstellungen', 'Ajustes de la comunidad'],
        posts: ['posts', 'Beiträge', 'publicaciones'], streak: ['day streak', 'Tage Serie', 'días de racha'], journey: ['days on your journey', 'Tage dabei', 'días en tu camino'],
        level: ['Level {n}', 'Level {n}', 'Nivel {n}'], edit: ['Edit', 'Bearbeiten', 'Editar'], share: ['Share', 'Teilen', 'Compartir'],
        yours: ['Make it yours', 'Mach es zu deinem', 'Hazlo tuyo'],
        yoursS: ['Pick {c}’s glow colour. More unlock as you grow.', 'Wähl die Farbe von {c}s Leuchten. Mehr gibt es, wenn ihr wachst.', 'Elige el color del brillo de {c}. Se desbloquean más al crecer.'],
        allGlows: ['All glows', 'Alle Farben', 'Todos los colores'], at: ['at {n} XP', 'ab {n} XP', 'con {n} XP'],
        photos: ['Your photos', 'Deine Fotos', 'Tus fotos'], noPhotos: ['Your photo posts show up here.', 'Deine Foto-Beiträge erscheinen hier.', 'Tus publicaciones con foto aparecen aquí.'],
        close: ['Close', 'Schließen', 'Cerrar'], meal: ['Your meal', 'Dein Essen', 'Tu comida']
    };
    const tr = (k, o) => { let s = (T[k] || [k])[li()] || T[k][0]; if (o) for (const n in o) s = s.split('{' + n + '}').join(o[n]); return s; };
    const compName = () => { try { const B = W.LowiBirthCompanion, c = B && B.has && B.has() ? B.get() : null; return String((c && c.name) || (B && B.withName ? B.withName('Misty') : 'Misty')).slice(0, 24); } catch (e) { return 'Misty'; } };

    /* ---------- state ---------- */
    let feed = null, list = null, strip = null, file = null, sheet = null, pop = null, on = false;
    let sig = '', expanded = new Set(), picker = '', reply = null, att = null, posting = null, note = '', noteT = 0;
    let drafts = { pub: '', priv: '' }, audio = null;
    const me = () => { try { return (HO() && HO().state().uid) || ''; } catch (e) { return ''; } };
    const msgs = () => { try { return (HO() && HO().messages()) || []; } catch (e) { return []; } };
    const rxs = () => { try { return (HO() && HO().reactions()) || []; } catch (e) { return []; } };
    const blocked = uid => { try { return !!(C() && C().blocked && C().blocked(uid)); } catch (e) { return false; } };
    const face = (uid, key) => { try { return (C() && C().face) ? C().face(uid, key) : ''; } catch (e) { return ''; } };
    const myName = () => { try { const i = HO() && HO().identity(); return String((i && i.n) || '').trim(); } catch (e) { return ''; } };
    function visibleMsgs() {
        const k = K(); const out = [];
        for (const m of msgs()) { if (!m || !m.id || !m.uid || m.demo || m.bot || m.status) continue; if (k && k.pinOf && k.pinOf(m.t)) continue; if (blocked(m.uid)) continue; out.push(m); }
        return out;
    }
    function chatPhase() { try { const s = HO().state(); return { uid: s.uid || '' }; } catch (e) { return { uid: '' }; } }

    /* ---------- rendering ---------- */
    function bodyHTML(m) {
        const k = K(), u = String(m.uid || '').indexOf('bot:') === 0 ? 'x' : m.uid, t = String(m.t || '');
        const text = s => (s = String(s || '').replace(/^\s*\u{1F43E}\s*/u, '')) ? '<p class="cfd-t">' + esc(s).replace(/(^|\s)(@[\p{L}\p{N}_-]{1,30})/gu, '$1<b>$2</b>') + '</p>' : '';
        const ml = k && k.meal ? k.meal(t, u) : null;
        if (ml) {
            const lvl = ml.lvl === 'low' ? 'low' : ml.lvl === 'high' ? 'high' : 'mid';
            return text(ml.caption) + '<button type="button" class="cfd-img" data-chat="photo" data-src="' + esc(ml.src) + '" data-name="' + esc(m.by) + '"' + (m.md ? ' data-md="' + esc(m.id) + '"' : '') + ' aria-label="' + esc(ml.name) + '"><img alt="" loading="lazy" decoding="async" src="' + esc(ml.src) + '">' + aiPill(ml.src) + '</button>' +
                '<div class="cfd-meal"><span class="cfd-pill v-' + lvl + '"><i aria-hidden="true"></i>' + esc(verdict(lvl, li())) + '</span><b>' + esc(ml.name) + '</b></div>';
        }
        const al = k && k.album ? k.album(t, u) : null;
        if (al) return text(al.caption) + '<div class="cfd-album">' + al.srcs.map((s, i) => '<button type="button" class="cfd-img" data-chat="photo" data-src="' + esc(s) + '" data-name="' + esc(m.by) + '"><img alt="" loading="lazy" decoding="async" src="' + esc(s) + '">' + aiPill(s) + '<span class="cfd-n">' + (i + 1) + '/' + al.srcs.length + '</span></button>').join('') + '</div>';
        const vo = k && k.voice ? k.voice(t, u) : null;
        if (vo) return '<button type="button" class="cfd-voice" data-cfd="play" data-src="' + esc(vo.src) + '"><span class="cfd-vp" aria-hidden="true">' + IC.play + '</span><span class="cfd-vw" aria-hidden="true">' + wave(vo.src) + '</span><b>' + (vo.dur ? Math.floor(vo.dur / 60) + ':' + String(vo.dur % 60).padStart(2, '0') : '') + '</b><span class="cfd-sr">' + esc(tr('voice')) + '</span></button>' + text(vo.rest);
        const ph = k && k.photo ? k.photo(t, u) : null;
        if (ph) return text(ph.caption) + '<button type="button" class="cfd-img" data-chat="photo" data-src="' + esc(ph.src) + '" data-name="' + esc(m.by) + '"><img alt="" loading="lazy" decoding="async" src="' + esc(ph.src) + '">' + aiPill(ph.src) + '</button>';
        return text(t);
    }
    function wave(seed) { let s = 0, h = ''; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) % 233280; for (let i = 0; i < 24; i++) { s = (s * 9301 + 49297) % 233280; h += '<i style="height:' + (25 + Math.round(s / 233280 * 75)) + '%"></i>'; } return h; }
    /* 13 Dec 2026 (Emmanuel: "we don't want people to feel like they're competing for numbers ... the only emoji that we need, just heart"):
       one heart button (the chat's own heart path, community-chat.js heartTap: one heart per person), the faces of the last three who
       left one, and on a picture one soft heart floating up per heart. No numbers, no emoji picker. */
    const HEART = '❤️';
    const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.4 3.9 4.2 7.3 4.2c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.4 0 5.6 3.2 4.5 6.7-1.6 4.8-9.2 9.4-9.2 9.4z"/></svg>';
    function heartsOf(id) { const seen = new Set(); return rxs().filter(x => x && x.message_id === id && x.emoji === HEART && x.user_id && !seen.has(x.user_id) && seen.add(x.user_id) && !blocked(x.user_id)); }
    function floatHTML(id) { const n = Math.min(12, heartsOf(id).length); let h = ''; for (let i = 0; i < n; i++) h += '<i style="--k:' + i + ';--x:' + ((i * 37) % 5) + ';--d:' + (3.2 + ((i * 53) % 17) / 10).toFixed(1) + 's;--w:' + (-(i * 1.3) % 4.4).toFixed(1) + 's"></i>'; return n ? '<span class="cfd-hfloat" aria-hidden="true">' + h + '</span>' : ''; }
    function rxBar(m, nComments) {
        const mid = me(), rows = heartsOf(m.id), mine = rows.some(r => r.user_id === mid), last = rows.slice(-3).reverse();
        const names = last.map(r => r.user_id === mid ? tr('you') : String(r.who || '').trim() || 'Member');
        let h = '<button type="button" class="cfd-heart' + (mine ? ' on' : '') + '" data-cfd="heart" data-id="' + esc(m.id) + '" aria-pressed="' + mine + '" aria-label="' + esc(L('Like', 'Gefällt mir', 'Me gusta')) + '">' + HEART_SVG + '</button>';
        if (last.length) h += '<span class="cfd-likers" role="img" aria-label="' + esc(L('Liked by ', 'Gefällt ', 'Le gusta a ') + names.join(', ')) + '">' + last.map((r, i) => '<span class="cfd-liker" style="--i:' + i + '">' + face(r.user_id === mid ? mid : r.user_id, 'k' + m.id + i) + '</span>').join('') + '</span>';
        h += '<button type="button" class="cfd-chip cfd-com" data-cfd="reply" data-id="' + esc(m.id) + '" data-name="' + esc(m.uid === mid ? tr('you') : m.by) + '" aria-label="' + esc(tr('comment')) + '">' + IC.chat + (nComments ? '<span>' + nComments + '</span>' : '') + '</button>';
        return '<div class="cfd-bar">' + h + '</div>';
    }
    function heart(b) {
        b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
        let rm = false; try { rm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
        const post = b.closest('.cfd-post'), body = post && post.querySelector('.cfd-body');
        if (!rm && body) { const x = D.createElement('i'); x.className = 'cfd-hburst'; x.setAttribute('aria-hidden', 'true'); x.style.setProperty('--x', (Math.random() * 36 - 18).toFixed(0) + 'px'); body.appendChild(x); const gone = () => x.remove(); x.addEventListener('animationend', gone); setTimeout(gone, 1800); }
        const id = b.dataset.id; if (id && !heartsOf(id).some(r => r.user_id === me())) fire('heart', id);
    }
    function who(m, cls, key) {
        const mid = me(), mine = m.uid === mid;
        return '<button type="button" class="' + cls + '" data-chat="profile" data-uid="' + esc(m.uid) + '" data-name="' + esc(m.by) + '" aria-label="' + esc(mine ? tr('you') : m.by) + '">' + face(mine ? mid : m.uid, key) + '</button>';
    }
    function commentHTML(c) {
        const mine = c.uid === me();
        const k = K(), u = c.uid, t = String(c.t || ''), media = k && ((k.meal && k.meal(t, u)) || (k.photo && k.photo(t, u)) || (k.album && k.album(t, u)) || (k.voice && k.voice(t, u)));
        const nm = '<b>' + esc(mine ? tr('you') : c.by) + '</b>';
        return '<li class="cfd-c" id="cfd-' + esc(c.id) + '">' + who(c, 'cfd-cav', 'c' + c.id) + '<div class="cfd-cb">' + (media ? '<p>' + nm + '</p>' + bodyHTML(c) : '<p>' + nm + ' ' + esc(t) + '</p>') +
            '<div class="cfd-cm"><button type="button" data-cfd="reply" data-id="' + esc(c.id) + '" data-name="' + esc(mine ? tr('you') : c.by) + '">' + esc(tr('reply')) + '</button>' +
            /* 13 Dec 2026: a comment gets the heart only, never a count (no time either: Emmanuel, "We don't want any timestamp") */
            (() => { const on = heartsOf(c.id).some(r => r.user_id === me()); return '<button type="button" class="cfd-mini' + (on ? ' on' : '') + '" data-chat="react" data-id="' + esc(c.id) + '" data-emoji="' + HEART + '" aria-pressed="' + on + '" aria-label="' + esc(L('Like', 'Gefällt mir', 'Me gusta')) + '">' + (on ? '♥' : '♡') + '</button>'; })() + '</div></div></li>';
    }
    /* "Save recipe" on a meal post that has one: an app recipe of the same name, or the poster's own ingredients (meal details) */
    function recipeOf(m) {
        const k = K(), ml = k && k.meal ? k.meal(String(m.t || ''), m.uid) : null; if (!ml) return null;
        const nm = ml.name.toLocaleLowerCase();
        try { const all = typeof W.LowiAllRecipes === 'function' ? W.LowiAllRecipes() : []; const r = (all || []).find(x => x && String(x.n || '').toLocaleLowerCase() === nm); if (r) return { app: r.id, id: r.id, n: r.n }; } catch (e) { }
        const items = m.md && Array.isArray(m.md.items) ? m.md.items : [];
        if (!items.length) return null;
        return { id: 'post:' + m.id, n: ml.name, e: '🍽️', sub: m.by || '', ing: items.map(i => ({ n: String(i.name || ''), q: String(i.portion || '') })), steps: [] };
    }
    function recipeBtn(m) {
        const r = recipeOf(m), B = W.LowiBook; if (!r || !B) return '';
        const has = B.has && B.has(r.id);
        return '<button type="button" class="cfd-save' + (has ? ' on' : '') + '" data-cfd="recipe" data-id="' + esc(m.id) + '" aria-pressed="' + !!has + '">' + IC.book + '<span>' + esc(has ? tr('savedR') : tr('saveR')) + '</span></button>';
    }
    function saveRecipe(id) {
        const m = visibleMsgs().find(x => x.id === id), r = m && recipeOf(m), B = W.LowiBook; if (!r || !B) return;
        if (B.has && B.has(r.id)) { try { B.open(); } catch (e) { } return; }
        if (r.app) { try { B.toggle(r.app); } catch (e) { } } else if (B.add) B.add(r);
        paint(true);
    }
    function hereHTML() {
        const ppl = todayPeople(visibleMsgs(), me()); if (!ppl.length) return '';
        const n = ppl.length, names = ppl.slice(0, 2).map(p => p.by).filter(Boolean);
        const line = n === 1 ? tr('here1', { a: names[0] || '' }) : n === 2 ? tr('here2', { a: names[0], b: names[1] }) : tr('hereN', { a: names[0], b: names[1], n: n - 2 });
        return '<div class="cfd-here">' + '<div class="cfd-faces">' + ppl.slice(0, 6).map(p => '<button type="button" class="cfd-hf" data-chat="profile" data-uid="' + esc(p.uid) + '" data-name="' + esc(p.by) + '" aria-label="' + esc(p.by) + '">' + face(p.uid, 'h' + p.uid.slice(0, 8)) + '</button>').join('') + '</div><span>' + esc(line) + '</span></div>';
    }
    function postHTML(th) {
        const m = th.post, mid = me(), mine = m.uid === mid, cs = th.comments, n = cs.length, open = expanded.has(m.id), shown = open ? cs : cs.slice(-2);
        return '<article class="cfd-post" id="cfd-' + esc(m.id) + '" data-id="' + esc(m.id) + '">' +
            '<header class="cfd-ph">' + who(m, 'cfd-av', 'p' + m.id) + '<div class="cfd-who"><b>' + esc(mine ? tr('you') : m.by) + '</b></div>' +
            (isPet(m.t) ? '<span class="cfd-kind">' + esc(tr('pet')) + '</span>' : '') +
            '<button type="button" class="cfd-more" data-chat="more" data-id="' + esc(m.id) + '" aria-label="' + esc(tr('moreM')) + '">' + IC.more + '</button></header>' +
            '<div class="cfd-body">' + bodyHTML(m) + recipeBtn(m) + (/class="cfd-img"/.test(bodyHTML(m)) ? floatHTML(m.id) : '') + '</div>' + rxBar(m, n) +
            (n ? '<ul class="cfd-cs">' + (n > 2 ? '<li><button type="button" class="cfd-all" data-cfd="all" data-id="' + esc(m.id) + '">' + esc(open ? tr('less') : tr('all', { n })) + '</button></li>' : '') + shown.map(commentHTML).join('') + '</ul>' : '') +
            '</article>';
    }
    function emptyHTML(kind) {
        if (kind === 'signin') return '<div class="cfd-empty"><b>' + esc(tr('signIn')) + '</b></div>';
        if (kind === 'loading') return '<div class="cfd-empty"><span class="cfd-spin" aria-hidden="true"></span><p>' + esc(tr('loading')) + '</p></div>';
        return '<div class="cfd-empty"><b>' + esc(tr('emptyT')) + '</b><p>' + esc(tr('empty')) + '</p><button type="button" class="cfd-white" data-cfd="first">' + esc(tr('first')) + '</button></div>';
    }
    function paint(force) {
        if (!feed) return;
        const vm = visibleMsgs(), rx = rxs(), uid = chatPhase().uid;
        const s = [li(), uid, vm.length, vm.map(m => m.id + ':' + (m.t || '').length).join(','), rx.length, rx.map(r => r.message_id + r.emoji + r.user_id).join('').length, [...expanded].join(','), picker, Math.floor(Date.now() / 60000)].join('|');
        if (!force && s === sig) return; sig = s;
        const y = list.scrollTop;
        if (!uid) list.innerHTML = emptyHTML('signin');
        else if (!vm.length) list.innerHTML = emptyHTML(loaded ? 'empty' : 'loading');
        else list.innerHTML = hereHTML() + threads(vm).slice(0, 120).map(postHTML).join('');
        list.scrollTop = y;
        const t = feed.querySelector('.cfd-top h1'); if (t.textContent !== tr('title')) t.textContent = tr('title');
        const mb = feed.querySelector('[data-cfd="me"]'); const fk = uid + ':' + li(); if (mb.__k !== fk) { mb.__k = fk; mb.innerHTML = face(uid || 'me', 'cfme') || '<span class="cfd-ini">' + esc((myName() || '?')[0]) + '</span>'; mb.setAttribute('aria-label', tr('me')); }
        feed.querySelector('[data-cfd="menu"]').setAttribute('aria-label', tr('moreM'));
    }
    let loaded = false;

    /* ---------- the public pill ----------
       The dock's pill is ONE shared bar (redesign-p1.js LowiTalkBar). Here it runs in its 'public' mode: the placeholder says who reads
       it, its send (Enter, the arrow in the typing row, the arrow in the idle bar) posts into this feed. Growing, typing and recording
       are the bar's own (redesign-p2.js html.rd-typing / html.rd-recing), the same as on Home. */
    const dock = () => D.getElementById('rdDock');
    const TB = () => W.LowiTalkBar || null;
    const pill = () => { const t = TB(); const f = t && t.field ? t.field() : null; return f || D.querySelector('#rdDock .rd-f .rd-in'); };
    const pubPh = () => reply ? tr('replyTo', { n: reply.name }) : tr('write');
    const isPubPh = s => { s = String(s || ''); return T.write.includes(s) || T.replyTo.some(x => { const [p, q] = x.split('{n}'); return s.startsWith(p) && s.endsWith(q); }); };
    function setPublic() {
        const t = TB(); if (!t || !t.setMode) return;
        t.setMode('public', { placeholder: pubPh(), send: text => { post(text); } });
    }
    function paintStrip() {
        const d = dock(); if (!d || !on) return;
        if (!strip || !strip.isConnected) { strip = D.createElement('div'); strip.id = 'cfStrip'; strip.setAttribute('aria-live', 'polite'); d.insertBefore(strip, d.querySelector('.rd-bar')); }
        const inp = pill(), focus = inp && D.activeElement === inp, typed = inp && inp.value.trim();
        let h = '';
        if (att) h += '<div class="cfd-att"><img alt="" src="' + esc(att.preview) + '">' + (att.meal ? '<span class="cfd-pill v-' + (att.meal.lvl === 'low' ? 'low' : 'mid') + '"><i aria-hidden="true"></i>' + esc(verdict(att.meal.lvl === 'low' ? 'low' : 'mid', li())) + '</span><b>' + esc(att.meal.name) + '</b>' : '<button type="button" class="cfd-petc' + (att.pet ? ' on' : '') + '" data-cfd="pet" aria-pressed="' + !!att.pet + '">' + esc(tr('petChip')) + '</button><b></b>') + '<button type="button" class="cfd-xb" data-no-bx data-cfd="unatt" aria-label="' + esc(tr('removePhoto')) + '">' + IC.x + '</button></div>';
        if (reply) h += '<div class="cfd-rep"><span>' + esc(tr('replying', { n: reply.name })) + '</span><button type="button" class="cfd-xb" data-no-bx data-cfd="unreply" aria-label="' + esc(tr('close')) + '">' + IC.x + '</button></div>';
        if (posting || note) h += '<p class="cfd-note">' + esc(posting ? tr('posting') : note) + '</p>';
        else if (focus || typed || att || reply) h += '<p class="cfd-pub">' + IC.globe + '<span>' + esc(tr('pub')) + '</span></p>';
        if (strip.__h !== h) { strip.__h = h; strip.innerHTML = h; }
        const t = TB();
        if (t && (t.mode() !== 'public' || (inp && inp.placeholder !== pubPh()))) setPublic();
        /* the idle bar's fourth button is the Send arrow here (community-feed.css draws it); the bar's labels are its own (p1 label()) */
        const v = d.querySelector('.rd-bar>[data-rd="voice"]'), pl = L('Post', 'Posten', 'Publicar'); if (v && v.getAttribute('aria-label') !== pl) v.setAttribute('aria-label', pl);
        scrim();
    }
    /* the feed darkens under the whole dock (chips, the growing field, the keyboard), so nothing reads through the words above the field */
    let scrT = 0;
    function scrim() {
        const m = () => { const d = dock(); if (!feed || !on || !d) return; const r = d.getBoundingClientRect(); if (!r.height) return; const h = Math.max(120, Math.round(W.innerHeight - r.top + 36)); if (feed.__scr !== h) { feed.__scr = h; feed.style.setProperty('--cfd-scrim', h + 'px'); } };
        W.requestAnimationFrame(m); clearTimeout(scrT); scrT = setTimeout(m, 320);
    }
    function setNote(s) { note = s; clearTimeout(noteT); if (s) noteT = setTimeout(() => { note = ''; paintStrip(); }, 6000); paintStrip(); }
    /* the bar's own typing state (redesign-p2.js html.rd-typing: focus or text) looks at the field on its focus events: after a draft
       swap it looks again, so a draft shows in the grown bar (× / mic / send) and an empty field goes back to the idle bar, as on Home */
    function relook(inp) { try { if (inp && D.activeElement !== inp) inp.dispatchEvent(new FocusEvent(inp.value.trim() ? 'focusin' : 'focusout', { bubbles: true })); } catch (e) { } }
    /* switching Home <-> Community swaps the pill's draft: a private line typed to the companion never turns into a public post */
    function mode(pub) {
        const inp = pill(), d = dock(), t = TB(); if (!inp || !d) return;
        try { if (W.LowiMic && W.LowiMic.listeningIn && W.LowiMic.listeningIn(inp)) W.LowiMic.stop(); } catch (e) { }   /* dictation stays on its own side */
        if (pub) {
            drafts.priv = inp.value; inp.value = drafts.pub;
            setPublic(); paintStrip();
        } else {
            drafts.pub = inp.value; inp.value = drafts.priv;
            if (t && t.setMode && t.mode() !== 'misty') t.setMode('misty');
            if (strip) { strip.innerHTML = ''; strip.__h = ''; }
            if (D.activeElement === inp) inp.blur();
        }
        relook(inp);
    }
    function fire(a, id) { const b = D.createElement('button'); b.type = 'button'; b.dataset.chat = a; if (id) b.dataset.id = id; b.style.display = 'none'; feed.appendChild(b); b.click(); b.remove(); }
    /* the idle bar's arrow: what is in the field (or a waiting photo) goes out */
    function sendField() { const inp = pill(); if (!inp) return; const t = inp.value; if (!t.trim() && !att) { try { inp.focus(); } catch (e) { } return; } inp.value = ''; relook(inp); post(t); }
    async function post(text) {
        const inp = pill(); if (!inp) return;
        const t = String(text || '').trim().slice(0, 600), c = C();
        if (posting) { if (t && !inp.value) inp.value = t; return; }
        if (!t && !att) return;
        const back = s => { if (s && !inp.value.trim()) { inp.value = s; relook(inp); } };
        if (!me()) { back(t); setNote(tr('signIn')); return; }
        if (navigator.onLine === false) { back(t); setNote(tr('failed')); return; }
        if (!myName()) { back(t); setNote(tr('needName')); return; }
        const was = { t, reply, att };
        posting = { t, at: Date.now() }; note = ''; drafts.pub = ''; paintStrip();
        try {
            if (att) {
                const a = att; att = null;
                if (a.meal && c && c.shareMeal) await c.shareMeal({ blob: a.blob, name: a.meal.name, lvl: a.meal.lvl, detail: a.meal.detail || null, single: a.meal.single, caption: t, mark: a.mark });
                else if (c && c.sharePics) await c.sharePics({ blobs: [a.blob], marks: [a.mark || ''], caption: a.pet && !isPet(t) ? '\u{1F43E} ' + t : t });
                else throw new Error('photo');
                posting = null; reply = null; paintStrip(); paint(true); list.scrollTop = 0; setTimeout(() => { list.scrollTop = 0; }, 1500); return;
            }
            const cm = D.getElementById('cmInput'); if (!cm) throw new Error('composer');
            if (reply) fire('reply', reply.id); else fire('noreply');
            cm.value = t; cm.dispatchEvent(new Event('input', { bubbles: true }));
            fire('send'); try { cm.blur(); } catch (e) { }
            const mid = me(), start = Date.now();
            const ok = await new Promise(res => { const iv = setInterval(() => { if (msgs().some(m => m.uid === mid && m.t === t && +m.ts >= start - 60000 && !m.status)) { clearInterval(iv); res(true); } else if (Date.now() - start > 9000) { clearInterval(iv); res(false); } }, 300); });
            if (!ok) throw new Error('ack');
            const rid = reply && reply.id; reply = null; posting = null;
            if (rid) { const byId = new Map(visibleMsgs().map(m => [m.id, m])); expanded.add(rootOf(rid, byId)); }
            paintStrip(); paint(true);
            if (!rid) list.scrollTop = 0;
        } catch (e) {
            posting = null; reply = was.reply; att = was.att || att;
            if (on) back(was.t); else if (!drafts.pub) drafts.pub = was.t;
            setNote(e && e.message === 'name' ? tr('needName') : tr('failed'));
        }
    }
    function shrink(blob) {
        return new Promise((res, rej) => {
            let url = ''; try { url = URL.createObjectURL(blob); } catch (e) { return rej(e); }
            const img = new Image();
            img.onload = () => { try { const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = D.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); const pv = c.toDataURL('image/jpeg', .6); c.toBlob(b => { c.width = c.height = 0; b ? res({ blob: b, preview: pv }) : rej(new Error('bad')); }, 'image/jpeg', .82); } catch (e) { rej(e); } };
            img.onerror = () => { try { URL.revokeObjectURL(url); } catch (x) { } rej(new Error('bad')); };
            img.src = url;
        });
    }
    const aiLang = () => ['en', 'de', 'es'][li()] || 'en', aiPill = (src, m) => { const A = W.LowiAiPhoto; return A ? A.pill(m || A.of(src), aiLang()) : ''; };
    async function attach(blob, meal) {
        /* 29 Dec 2026: the original says whether AI made it (ai-photo-core.js); an AI picture goes out with its label and is no meal */
        const A = W.LowiAiPhoto;
        try { const [p, mark] = await Promise.all([shrink(blob), A ? A.read(blob) : '']); att = { blob: p.blob, preview: p.preview, meal: mark === 'ai' ? null : meal || null, mark }; note = ''; } catch (e) { att = null; setNote(tr('photoBad')); }
        paintStrip(); const inp = pill(); if (inp && on) try { inp.focus({ preventScroll: true }); } catch (e) { }
    }
    /* the camera sheet's Share (cam-sheet.js): its photo and verdict come here as the next post; you add words and send */
    async function shareMeal(o) {
        o = o || {}; let blob = o.file || null;
        if (!blob && o.url) { try { blob = await (await fetch(o.url)).blob(); } catch (e) { blob = null; } }
        if (!blob) return false;
        go();
        const lvl = o.lvl === 'low' ? 'low' : o.lvl === 'high' ? 'high' : 'mid';
        await attach(blob, o.name ? { name: String(o.name).slice(0, 80), lvl, detail: o.detail || null, single: o.single } : null);
        return true;
    }
    function go() { try { if (W.LowiHost && W.LowiHost.go) W.LowiHost.go('foryou'); } catch (e) { } setTimeout(() => { const c = D.querySelector('.rm-tabs .rm-tab[data-rm="chat"]'); if (c && c.getAttribute('aria-selected') !== 'true') c.click(); sync(); }, 300); }

    /* ---------- the tab switch: the content above cross-fades, the dock stays where it is ----------
       One view transition around the tab change (Chrome 111+, Safari 18+). The dock is part of both pictures at the same place, so it
       does not move; only what is above it fades. Without view transitions, or with reduced motion, the switch is instant. */
    const NO_FADE = true;
    function tabSwitch(k) {
        const h = W.LowiHost; if (!h || !h.go) return false;
        let rm = false; try { rm = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
        /* 13 Dec 2026 (Emmanuel: "No transitions. It should be smooth, just like ChatGPT or Claude"): the switch is instant everywhere */
        if (NO_FADE || !D.startViewTransition || rm || D.hidden) return false;
        H.classList.remove('rd-p1-plus'); H.classList.add('cfd-vt');
        try {
            const vt = D.startViewTransition(() => { h.go(k); });
            const done = () => H.classList.remove('cfd-vt');
            if (vt && vt.finished) vt.finished.then(done, done); else setTimeout(done, 400);
            return true;
        } catch (e) { H.classList.remove('cfd-vt'); return false; }
    }

    /* ---------- profile (section 7) ---------- */
    function profileHTML() {
        const R3 = W.LowiR3, WHC = W.LowiWorldHomeCore, WH = W.LowiWorldHome;
        let p = {}; try { p = R3 && R3.me ? R3.me() : {}; } catch (e) { p = {}; }
        const xp = +p.xp || 0; let st = null; try { st = WHC && WHC.stage ? WHC.stage(xp, true) : null; } catch (e) { st = null; }
        const lv = st ? st.index + 1 : (+p.lv || 1), pct = st ? st.pct : 0, stName = st && st.cur && st.cur.n ? (st.cur.n[li()] || st.cur.n[0]) : '';
        let first = 0; try { const S = W.LowiR2 && W.LowiR2.S ? W.LowiR2.S() : null, lg = S && S.ledger; if (lg && lg.length) first = +lg[0].ts || 0; } catch (e) { }
        const uid = me(), mine = visibleMsgs().filter(m => m.uid === uid), k = K();
        const pics = []; for (const m of mine.slice().sort((a, b) => b.ts - a.ts)) { const ml = k.meal && k.meal(m.t, m.uid), ph = k.photo && k.photo(m.t, m.uid), al = k.album && k.album(m.t, m.uid); const s = ml ? ml.src : ph ? ph.src : al ? al.srcs[0] : ''; if (s) pics.push({ s, n: m.by, md: m.md ? m.id : '' }); }
        const posts = threads(visibleMsgs()).filter(t => t.post.uid === uid).length, jd = journeyDays(first);
        const comp = compName();
        let auras = ''; try {
            const cur = WH && WH.auraId ? WH.auraId() : '', onA = WH && WH.auraOn ? WH.auraOn() : true;
            auras = (WHC && WHC.AURAS || []).map(a => { const lock = xp < a.xp, sel = onA && a.id === cur; return '<button type="button" class="cfd-dot' + (sel ? ' on' : '') + (lock ? ' lock' : '') + '" data-wh="aura" data-id="' + esc(a.id) + '" aria-pressed="' + sel + '" aria-label="' + esc((a.n[li()] || a.n[0]) + (lock ? ' · ' + tr('at', { n: a.xp }) : '')) + '" style="--a:' + esc(a.a) + ';--b:' + esc(a.b) + '">' + (lock ? '<span aria-hidden="true">🔒</span>' : '') + '</button>'; }).join('');
        } catch (e) { auras = ''; }
        return '<div class="cfd-sh" role="dialog" aria-modal="true" aria-label="' + esc(tr('me')) + '"><div class="cfd-grip" aria-hidden="true"></div>' +
            '<button type="button" class="cfd-ib cfd-shx" data-no-bx data-cfd="pclose" aria-label="' + esc(tr('close')) + '">' + IC.x + '</button>' +
            '<div class="cfd-pf"><div class="cfd-ring" style="--p:' + Math.round(pct * 100) + '"><div class="cfd-rav">' + face(uid || 'me', 'cfpf') + '</div><span class="cfd-lv">' + esc(tr('level', { n: lv })) + '</span></div>' +
            '<h2>' + esc(myName() || tr('you')) + '</h2><p class="cfd-sub">' + esc(comp) + (stName ? ' · ' + esc(stName) : '') + '</p>' +
            '<div class="cfd-stats"><div><b>' + posts + '</b><span>' + esc(tr('posts')) + '</span></div><div><b>' + (+p.streak || 0) + '</b><span>' + esc(tr('streak')) + '</span></div><div><b>' + jd + '</b><span>' + esc(tr(jd === 1 ? 'journey1' : 'journey')) + '</span></div></div>' +
            '<div class="cfd-acts"><button type="button" class="cfd-btn" data-cfd="edit">' + esc(tr('edit')) + '</button><button type="button" class="cfd-btn" data-r3="share"' + (uid ? ' data-uid="' + esc(uid) + '"' : '') + ' data-who="' + esc(myName()) + '">' + esc(tr('share')) + '</button></div>' +
            '<section class="cfd-yours"><h3>' + esc(tr('yours')) + '</h3><p>' + esc(tr('yoursS', { c: comp })) + '</p><div class="cfd-dots">' + auras + '</div><button type="button" class="cfd-link" data-cfd="glows">' + esc(tr('allGlows')) + ' ›</button></section>' +
            '<section class="cfd-grid-s"><h3>' + esc(tr('photos')) + '</h3>' + (pics.length ? '<div class="cfd-grid">' + pics.slice(0, 30).map(x => '<button type="button" class="cfd-gi" data-chat="photo" data-src="' + esc(x.s) + '" data-name="' + esc(x.n) + '"' + (x.md ? ' data-md="' + esc(x.md) + '"' : '') + '><img alt="" loading="lazy" src="' + esc(x.s) + '"></button>').join('') + '</div>' : '<p class="cfd-none">' + esc(tr('noPhotos')) + '</p>') + '</section>' +
            '<button type="button" class="cfd-row" data-cfd="settings">' + esc(tr('settings')) + ' <span aria-hidden="true">›</span></button></div></div>';
    }
    function profile(open) {
        if (!open) { if (sheet) { const s = sheet; sheet = null; s.classList.remove('on'); setTimeout(() => s.remove(), 260); H.classList.remove('cfd-pfon'); } return; }
        if (!sheet) { sheet = D.createElement('div'); sheet.id = 'cfProfile'; sheet.setAttribute('data-rda', 'skip'); D.body.appendChild(sheet); sheet.addEventListener('click', e => { if (e.target === sheet) profile(false); }); }
        sheet.innerHTML = profileHTML(); H.classList.add('cfd-pfon');
        requestAnimationFrame(() => { sheet && sheet.classList.add('on'); const x = sheet && sheet.querySelector('.cfd-shx'); x && x.focus({ preventScroll: true }); });
    }
    function menu(open, at) {
        if (pop) { pop.remove(); pop = null; }
        if (!open) return;
        pop = D.createElement('div'); pop.className = 'cfd-pop'; pop.setAttribute('role', 'menu');
        pop.innerHTML = '<button type="button" role="menuitem" data-cfd="me"><span aria-hidden="true">☺</span>' + esc(tr('me')) + '</button>' +
            '<button type="button" role="menuitem" data-cfd="settings"><span aria-hidden="true">⚙︎</span>' + esc(tr('settings')) + '</button>';
        feed.appendChild(pop); const f = pop.querySelector('button'); f && f.focus({ preventScroll: true });
    }

    /* ---------- voice playback ---------- */
    function play(b) {
        const src = b.dataset.src;
        if (audio && audio.__src === src) { if (audio.paused) audio.play().catch(() => { }); else audio.pause(); return; }
        if (audio) { try { audio.pause(); } catch (e) { } }
        audio = new Audio(src); audio.__src = src;
        const set = p => { for (const x of D.querySelectorAll('.cfd-voice[data-src="' + CSS.escape(src) + '"] .cfd-vp')) x.innerHTML = p ? IC.pause : IC.play; };
        audio.onplay = () => set(true); audio.onpause = audio.onended = () => set(false);
        audio.play().catch(() => set(false));
    }

    /* ---------- wiring ---------- */
    function build() {
        if (feed) return;
        feed = D.createElement('section'); feed.id = 'cfFeed'; feed.setAttribute('aria-label', 'Community'); feed.setAttribute('data-rda', 'skip'); feed.setAttribute('data-noi18n', '');
        feed.innerHTML = '<header class="cfd-top"><h1></h1><div class="cfd-ta"><button type="button" class="cfd-ib cfd-meb" data-cfd="me"></button><button type="button" class="cfd-ib" data-cfd="menu" aria-haspopup="menu">' + IC.more + '</button></div></header>' +
            '<div class="cfd-list" role="feed" aria-busy="false"></div><input type="file" accept="image/*" class="cfd-file" tabindex="-1" aria-hidden="true">';
        D.body.appendChild(feed); list = feed.querySelector('.cfd-list'); file = feed.querySelector('.cfd-file');
        file.addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) attach(f, null); });
        D.addEventListener('click', e => {
            const b = e.target.closest && e.target.closest('[data-cfd]');
            if (pop && !(e.target.closest && e.target.closest('.cfd-pop,[data-cfd="menu"]'))) menu(false);
            if (!b) { if (picker && !(e.target.closest && e.target.closest('.cfd-pick,[data-chat="react"]'))) { picker = ''; paint(true); } else if (picker && e.target.closest && e.target.closest('[data-chat="react"]')) { picker = ''; setTimeout(() => paint(true), 50); } return; }
            const k = b.dataset.cfd;
            if (k === 'heart') heart(b);
            else if (k === 'pick') { picker = picker === b.dataset.id ? '' : b.dataset.id; paint(true); }
            else if (k === 'reply') { reply = { id: b.dataset.id, name: b.dataset.name || '' }; paintStrip(); const i = pill(); if (i) i.focus(); }
            else if (k === 'unreply') { reply = null; paintStrip(); }
            else if (k === 'unatt') { att = null; paintStrip(); }
            else if (k === 'all') { const id = b.dataset.id; if (expanded.has(id)) expanded.delete(id); else expanded.add(id); paint(true); }
            else if (k === 'first') { if (W.LowiCamSheet && W.LowiCamSheet.open) W.LowiCamSheet.open(); else { const i = pill(); if (i) i.focus(); } }
            else if (k === 'recipe') saveRecipe(b.dataset.id);
            else if (k === 'pet') { if (att) { att.pet = !att.pet; paintStrip(); } }
            else if (k === 'play') play(b);
            else if (k === 'me') { menu(false); profile(true); }
            else if (k === 'menu') menu(!pop);
            else if (k === 'settings') { menu(false); profile(false); try { if (W.LowiCommunityMe && W.LowiCommunityMe.open) W.LowiCommunityMe.open(); } catch (x) { console.error(x); } }
            else if (k === 'pclose') profile(false);
            else if (k === 'edit') { profile(false); setTimeout(() => { try { if (W.LowiR3 && W.LowiR3.editHere) W.LowiR3.editHere(); } catch (x) { console.error(x); } }, 200); }
            else if (k === 'glows') { profile(false); try { if (W.LowiWorldHome && W.LowiWorldHome.openMisty) W.LowiWorldHome.openMisty('aura'); } catch (x) { console.error(x); } }
        });
        W.addEventListener('lowi:aura', () => { if (sheet) setTimeout(() => { if (sheet) sheet.innerHTML = profileHTML(); }, 60); });
        /* the idle bar in public mode (window capture, before redesign-p1.js): + adds a photo, the fourth button posts. Everything else is
           the bar's own: the camera opens the camera sheet, the mic dictates into the field (redesign-p2.js), Enter and the typing row's
           arrow send through LowiTalkBar (setPublic) */
        W.addEventListener('click', e => {
            if (!on) return; const b = e.target.closest && e.target.closest('#rdDock .rd-bar>[data-rd="plus"], #rdDock .rd-bar>[data-rd="voice"]'); if (!b) return;
            e.preventDefault(); e.stopImmediatePropagation();
            if (b.dataset.rd === 'plus') file.click(); else sendField();
        }, true);
        /* the tab row: Home <-> Community cross-fades (tabSwitch), the dock stays put */
        W.addEventListener('click', e => {
            const t = e.target.closest && e.target.closest('#rdDock .rd-tabs .rd-t[data-rd]'); if (!t) return;
            /* 27 Dec 2026 (bar-order.js): the click that ends a hold-and-move of a tab is not a tab switch */
            try { if (W.LowiCommunityTabs && W.LowiCommunityTabs.busy && W.LowiCommunityTabs.busy()) return; } catch (x) { }
            let cur = ''; try { cur = W.LowiHost && W.LowiHost.tab ? W.LowiHost.tab() : ''; } catch (x) { }
            const k = t.dataset.rd; if (!k || !cur || k === cur) return;
            if (tabSwitch(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
        }, true);
        /* a tap on a chip above the field (pet, ×) must not take the keyboard away first, or the bar drops mid-tap */
        const keep = e => { const t = e.target; if (!t || !t.closest || !t.closest('#cfStrip button')) return; const i = pill(); if (i && D.activeElement === i) e.preventDefault(); };
        W.addEventListener('pointerdown', keep, true); W.addEventListener('mousedown', keep, true);
        const isPill = t => !!(t && t.matches && t.matches('#rdDock .rd-f .rd-in'));
        W.addEventListener('focusin', e => { if (on && isPill(e.target)) paintStrip(); }, true);
        W.addEventListener('focusout', e => { if (on && isPill(e.target)) setTimeout(paintStrip, 0); }, true);
        W.addEventListener('input', e => { if (on && isPill(e.target)) paintStrip(); }, true);
        const rs = () => { if (on) scrim(); };
        W.addEventListener('resize', rs); if (W.visualViewport) { W.visualViewport.addEventListener('resize', rs); W.visualViewport.addEventListener('scroll', rs); }
        D.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (sheet) { e.preventDefault(); e.stopPropagation(); profile(false); } else if (pop) { e.preventDefault(); e.stopPropagation(); menu(false); } }, true);
    }
    /* shown while Community's own chat room is the open section (not For You from the Library widget, not an old view) */
    function wanted() {
        if (!H.classList.contains('rd-com')) return false;
        if (H.classList.contains('rm-view')) return false;
        const c = D.querySelector('.rm-tabs .rm-tab[data-rm="chat"]');
        return !c || c.getAttribute('aria-selected') === 'true';
    }
    function sync() {
        startOnFeed();
        const w = wanted();
        if (w !== on) {
            on = w; H.classList.toggle('cfd-on', on); build();
            mode(on);
            if (!on) { profile(false); menu(false); picker = ''; }
            else { sig = ''; }
        }
        if (!on) {
            /* a public placeholder left on the private pill (a dictation that ended after the switch puts back what it saw) */
            const t = TB(), f = pill(); if (t && f && t.mode() === 'misty' && isPubPh(f.placeholder) && t.setMode) t.setMode('misty');
        }
        if (on) {
            if (!loaded) { loaded = visibleMsgs().length > 0 || (Date.now() - onSince > 6000); }
            paint(false); paintStrip();
        }
    }
    let onSince = Date.now();
    /* ===== start tab (lead, 12 Dec 2026, from a member's feedback: "you opened it and bam, you were in"): the app opens on the
       people feed; the companion is the second tab. ONE setting: localStorage lowi.redesign.start = "community" (default) | "misty".
       Tab order in the bar follows it (CSS html.rd-start-com in community-feed.css). A deep link or a tap before the switch wins. ===== */
    const START_KEY = 'lowi.redesign.start';
    /* 13 Dec 2026 (lead): Misty stays the start tab by default (his videos open on her Home and he had not decided); "community" opts in */
    function startTab() { try { return localStorage.getItem(START_KEY) === 'community' ? 'community' : 'misty'; } catch (e) { return 'misty'; } }
    H.classList.toggle('rd-start-com', startTab() === 'community');
    let started = false, acted = false;
    D.addEventListener('pointerdown', () => { acted = true; }, { capture: true, once: true });
    function startOnFeed() {
        if (started) return;
        const main = D.getElementById('main'); if (!main || main.classList.contains('hidden')) return;
        started = true;
        if (startTab() !== 'community' || acted || /^#(community|foryou|scan|move|cook)/.test(location.hash || '')) return;
        try { const h = W.LowiHost; if (h && h.tab && h.tab() === 'home' && h.go) h.go('foryou'); } catch (e) { console.error(e); }
    }
    /* ===== end start tab ===== */
    function start() {
        build();
        new MutationObserver(() => sync()).observe(H, { attributes: true, attributeFilter: ['class', 'lang'] });
        D.addEventListener('click', () => setTimeout(sync, 0));
        setInterval(sync, 700);
        sync();
    }
    W.LowiCommunityFeed = Object.assign({ on: true, shareMeal, open: go, profile: () => profile(true), _t: { paint, state: () => ({ on, reply, att: !!att, posting: !!posting, note }) } }, api);
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})(typeof window === 'object' ? window : globalThis);
