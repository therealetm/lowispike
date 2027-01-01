/* LOWiSPIKE: the owner fills in somebody's Kitchen (1 Jan 2027). The owner: "I want to be able to do this for other people manually too ...
   the video where we can see the before and after, you can already upload that into where it's supposed to be ... fill out all the stats and
   the grocery list ... send her a little notification that she can make her video herself".
   Owner: somebody's profile > … > Only you > Fill their Kitchen (owner-admin.js draws the row): the same food tiles as in the Kitchen, the
     way, a video from the phone if there is one, a note to their phone, one button. A prepared list (a link with #kf= that the owner was
     given in private) fills the page by itself; what stands behind the # never leaves the phone until the button is tapped.
   The person: an empty Kitchen fills itself the next time it is opened; a full one asks first. The video stands where their own would.
     They can change, refuse or delete all of it. Allergies, illnesses and the like are never sent: the Kitchen asks them itself.
   Server: supabase/functions/eat-in (gift_*), supabase/tx/kitchen_gifts_20270101.sql, the note n1-push kitchen.ts. S.health.eatGift. No XP. */
(function (root, make) { const o = make(root); if (typeof module === 'object' && module.exports) module.exports = o; })(typeof window !== 'undefined' ? window : null, function (W) {
    'use strict';
    const S = {
        row: ['Fill their Kitchen', 'Küche für sie ausfüllen', 'Rellenar su cocina'], h: ['Fill the Kitchen for {n}', 'Küche ausfüllen für {n}', 'Rellenar la cocina de {n}'], who: ['Who is this for?', 'Für wen ist das?', '¿Para quién es?'], whoP: ['Name', 'Name', 'Nombre'], whoNo: ['Nobody has this name.', 'Niemand heißt so.', 'Nadie se llama así.'], whoS: ['Tap the right person.', 'Tipp die richtige Person an.', 'Toca a la persona correcta.'], other: ['Somebody else', 'Jemand anderes', 'Otra persona'],
        eat: ['What do they usually eat?', 'Was isst die Person normalerweise?', '¿Qué come normalmente?'], list: ['On the list', 'Auf der Liste', 'En la lista'], perW: ['{n} times a week', '{n}-mal pro Woche', '{n} veces por semana'], rm: ['Take {n} away', '{n} entfernen', 'Quitar {n}'], paste: ['Paste a prepared list', 'Fertige Liste einfügen', 'Pegar una lista preparada'], pasteNo: ['There is no prepared list in what you copied.', 'In dem, was du kopiert hast, ist keine fertige Liste.', 'En lo que has copiado no hay ninguna lista preparada.'],
        way: ['How strict?', 'Wie streng?', '¿Cómo de estricto?'], strict: ['Strict', 'Streng', 'Estricto'], slow: ['Gentle', 'Sanft', 'Suave'],
        vid: ['Before and after video', 'Vorher-Nachher-Video', 'Vídeo del antes y el después'], vidS: ['If you have one. Only this person sees it.', 'Falls du eins hast. Nur diese Person sieht es.', 'Si tienes uno. Solo lo ve esta persona.'], vidB: ['Choose the video', 'Video auswählen', 'Elegir el vídeo'], vidX: ['Take the video out', 'Video rausnehmen', 'Quitar el vídeo'], big: ['This video is over 100 MB. Save it smaller and try again.', 'Das Video ist größer als 100 MB. Speicher es kleiner und versuch es nochmal.', 'El vídeo pesa más de 100 MB. Guárdalo más pequeño e inténtalo otra vez.'],
        note: ['Tell them on their phone', 'Auf dem Handy Bescheid sagen', 'Avisar en su móvil'], noteS: ['One notification, not at night.', 'Eine Mitteilung, nicht nachts.', 'Un aviso, no de noche.'], go: ['Fill it in', 'Ausfüllen', 'Rellenar'], up: ['The video is going up: {p} %', 'Das Video wird hochgeladen: {p} %', 'El vídeo se está subiendo: {p} %'], saving: ['Saving', 'Wird gespeichert', 'Guardando'],
        ok: ['Done. It is in their Kitchen as soon as they open it.', 'Fertig. Es ist in der Küche, sobald die Person sie öffnet.', 'Listo. Estará en su cocina en cuanto la abra.'], okB: ['OK', 'OK', 'OK'], has: ['Their phone has it.', 'Das Handy der Person hat es.', 'Su móvil ya lo tiene.'], waits: ['It waits until they open the Kitchen.', 'Es wartet, bis die Person die Küche öffnet.', 'Espera a que abra la cocina.'], under: ['Under 18 the Kitchen shows no calories and no video.', 'Unter 18 zeigt die Küche keine Kalorien und kein Video.', 'Con menos de 18 la cocina no muestra calorías ni vídeo.'],
        fail: ['That did not work. Nothing was sent.', 'Das hat nicht geklappt. Es wurde nichts geschickt.', 'No ha funcionado. No se ha enviado nada.'], failV: ['The video did not arrive. Try again.', 'Das Video ist nicht angekommen. Versuch es nochmal.', 'El vídeo no ha llegado. Inténtalo otra vez.'], again: ['Try again', 'Nochmal versuchen', 'Reintentar'],
        inH: ['Your Kitchen is filled in', 'Deine Küche ist ausgefüllt', 'Tu cocina está rellenada'], inS: ['LOWiSPIKE did it for you. Look through it and change what is not right.', 'LOWiSPIKE hat das für dich gemacht. Schau es durch und ändere, was nicht stimmt.', 'LOWiSPIKE lo ha hecho por ti. Míralo y cambia lo que no sea así.'], inB: ['Look at my meals', 'Meine Mahlzeiten ansehen', 'Ver mis comidas'], inOk: ['All good', 'Passt alles', 'Todo bien'],
        newH: ['LOWiSPIKE filled in {c} meals for you', 'LOWiSPIKE hat {c} Mahlzeiten für dich ausgefüllt', 'LOWiSPIKE ha rellenado {c} comidas para ti'], newS: ['Use them instead of yours?', 'Statt deiner eigenen nehmen?', '¿Usarlas en vez de las tuyas?'], use: ['Use these', 'Diese nehmen', 'Usar estas'], keep: ['Keep mine', 'Meine behalten', 'Dejar las mías'],
        mine: ['Your food vlog: before and after', 'Dein Essens-Vlog: vorher und nachher', 'Tu vlog de comida: antes y después'], own: ['Make a new one myself', 'Selbst ein neues machen', 'Hacer uno nuevo yo'], del: ['Delete this video', 'Dieses Video löschen', 'Borrar este vídeo'], del2: ['Tap again to delete it', 'Zum Löschen noch mal tippen', 'Toca otra vez para borrarlo']
    };
    /* a prepared list: {n: name, w: way, t: 1 = tell them, i: [[name, kind, slot, times a week, kcal, carbs, euros, minutes], ...]}, UTF-8 JSON as base64url */
    const b64 = { to: s => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s).toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), from: s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString(); } };
    const pack = o => 'kf=' + b64.to(JSON.stringify(o));
    function unpack(text) {
        const m = /(?:^|[#&?\s])kf=([A-Za-z0-9_-]{8,12000})/.exec(String(text || '')); if (!m) return null;
        try { const j = JSON.parse(b64.from(m[1])); if (!j || !Array.isArray(j.i)) return null; return { name: String(j.n || '').replace(/[<>]/g, '').slice(0, 40), way: /^(strict|slow)$/.test(j.w) ? j.w : '', note: j.t === 1, items: j.i.slice(0, 40).map(x => ({ n: x[0], k: x[1], slot: x[2], week: x[3], kcal: x[4], carbs: x[5], eur: x[6], min: x[7] })) }; } catch (e) { return null; }
    }
    /* the meals as the server takes them, and in the language of the phone they arrive on when they came from a tile */
    const heardOf = p => ({ meals: p.items.map(x => ({ name: x.n, k: x.k, slot: x.slot, week: x.week, kcal: x.kcal, carbs: x.carbs, eur: x.eur, min: x.min })) });
    function inMy(E, heard, li) { const p = E.clean({ items: heard && heard.meals, way: heard && heard.way }); p.items = p.items.map(x => { const t = E.tileOf(x), q = t && E.PICK.filter(y => y.id === t)[0]; return q ? E.item(Object.assign({}, x, { n: q.n[li] })) : x; }); return p; }
    /* what the phone has + what was filled in: the meals are replaced, every answer the person gave stays */
    function take(E, was, heard, li, now) { const p = E.clean(was), g = inMy(E, heard, li); p.items = g.items; if (g.way && !p.way) p.way = g.way; p.at = now; return E.clean(p); }
    const core = { S, pack, unpack, heardOf, take };
    const D = W && W.document; if (!D || W.LowiEatGift) return core;

    const kit = () => (W.LowiKitchen && W.LowiKitchen.kit) || null, E = () => W.LowiEat, R2 = () => W.LowiR2 || null, t = (k, v) => { let s = S[k][kit().li()]; if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
    const DOOR = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/eat-in', KEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd', MAX = 100 * 1048576;
    const auth = () => { try { const a = JSON.parse(W.localStorage.getItem('lowi.auth') || 'null'), u = a && a.user; return u && u.id && !u.is_anonymous && a.access_token ? { id: u.id, tk: a.access_token } : null; } catch (e) { return null; } };
    async function post(b) { const a = auth(); if (!a) return { error: 'sign_in' }; let tk = a.tk; try { const c = W.LOWI_CLOUD_X && await W.LOWI_CLOUD_X.client(), s = c && await c.auth.getSession(); tk = s && s.data && s.data.session && s.data.session.access_token || tk; } catch (e) { } try { const r = await W.fetch(DOOR, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + tk }, body: JSON.stringify(b) }), j = await r.json().catch(() => ({})); return r.ok && j.ok ? j : { error: j.error || 'net' }; } catch (e) { return { error: 'net' }; } }
    const esc = s => kit().esc(s), red = (k, b, a) => (W.LowiNotice && W.LowiNotice.box ? W.LowiNotice.box({ text: t(k), button: t(b), attr: 'data-eg="' + a + '"' }) : '<p class="ek-sub">' + esc(t(k)) + '</p>');

    /* ---------- the person it is for ---------- */
    let NEW = null, VID = null, at = 0, whoAt = '', sure = 0;
    const st = () => { try { return R2().S(); } catch (e) { return null; } }, mark = () => { const s = st(), g = s && s.health && s.health.eatGift; return g && typeof g === 'object' ? g : null; };
    function setMark(g) { const s = st(); if (!s) return; s.health = s.health || {}; if (g) s.health.eatGift = g; else delete s.health.eatGift; try { R2().save(); } catch (e) { } }
    function look(force) {
        const a = auth(); if (!a) { NEW = VID = null; return; } if (whoAt !== a.id) { NEW = VID = null; at = 0; whoAt = a.id; } if (!force && Date.now() - at < 60000) return; at = Date.now();
        post({ action: 'gift_get' }).then(j => {
            if (j.error || whoAt !== a.id) return; const g = j.gift, had = JSON.stringify([VID && VID.id, NEW && NEW.id]); VID = g && g.video ? { id: g.id, url: VID && VID.id === g.id ? VID.url : g.video } : null; NEW = null; const m = mark(); if (g && g.heard && m && m.id === g.id) { g.heard = null; post({ action: 'gift_done', id: g.id, what: 'foods' }); }   /* asked twice at the same moment: this phone has it already */
            if (g && g.heard) { if (!E().ready(kit().prof())) use(g); else NEW = g; } if (JSON.stringify([VID && VID.id, NEW && NEW.id]) !== had || g && g.heard) kit().paint();
        });
    }
    function use(g) { W.LowiKitchen._put(take(E(), kit().prof(), g.heard, kit().li(), Date.now())); setMark({ id: g.id, at: Date.now() }); NEW = null; post({ action: 'gift_done', id: g.id, what: 'foods' }); }
    function box() {
        const g = mark(), two = (h, s, a, A, b, B) => '<section class="bx-t bx-mid bx-k-violet ek-q eg-in"><h3>' + esc(h) + '</h3><p class="ek-sub">' + esc(s) + '</p><div class="eg-two"><button type="button" class="bx-btn is-ghost" data-eg="' + a + '">' + esc(A) + '</button><button type="button" class="ek-link" data-eg="' + b + '">' + esc(B) + '</button></div></section>';
        if (NEW) return two(t('newH', { c: NEW.heard.meals.length }), t('newS'), 'use', t('use'), 'keep', t('keep')); return g && !g.ok ? two(t('inH'), t('inS'), 'mine', t('inB'), 'fine', t('inOk')) : '';
    }
    /* stands where the person's own film would; more = there is a way to make one now */
    function film(more) { return VID ? '<section class="bx-t bx-high bx-top bx-k-pink ek-film"><h3>' + esc(t('mine')) + '</h3><video controls playsinline preload="metadata" src="' + esc(VID.url) + '" aria-label="' + esc(t('mine')) + '"></video>' + (more ? '<button type="button" class="bx-btn" data-ek="film">' + esc(t('own')) + '</button>' : '') + '<button type="button" class="ek-link" data-eg="vdel">' + esc(t(sure > Date.now() ? 'del2' : 'del')) + '</button></section>' : ''; }
    /* everything about food is deleted in the Kitchen: this too */
    function gone() { const g = mark(), id = VID && VID.id || NEW && NEW.id || g && g.id; NEW = VID = null; setMark(null); if (id) post({ action: 'gift_done', id, what: 'all' }); }

    /* ---------- the owner's page ---------- */
    let sheet = null, F = null, url = '', LINK = null;
    const owner = () => { try { return !!W.LowiOwnerAdmin.isOwner(); } catch (e) { return false; } }, people = () => { try { return (W.LOWI_CLOUD.people() || []).filter(p => p && p.uid && p.n); } catch (e) { return []; } };
    const rowHTML = uid => (owner() && uid && kit() ? '<button class="r2-btn ghost" data-eg="open" data-id="' + esc(uid) + '">' + esc(t('row')) + '</button>' : '');
    const faceOf = p => (p.avatar && /^(https:|data:image\/)/.test(p.avatar) ? '<img class="eg-av" alt="" src="' + esc(p.avatar) + '">' : '<i class="eg-av" aria-hidden="true">' + esc(String(p.n).trim().slice(0, 1).toUpperCase()) + '</i>');
    const found = q => { q = String(q || '').trim().toLowerCase(); const l = people(); return q ? l.filter(p => p.n.toLowerCase().indexOf(q) >= 0).sort((a, b) => a.n.length - b.n.length).slice(0, 8) : []; };
    function foundHTML() { const l = found(F.q); return l.length ? l.map(p => '<button type="button" class="eg-p" data-eg="who" data-id="' + esc(p.uid) + '">' + faceOf(p) + '<b>' + esc(p.n) + '</b></button>').join('') : F.q ? '<p class="ek-sub">' + esc(t('whoNo')) + '</p>' : ''; }
    function html() {
        const k = kit(), e = E(), p = F.p, w = F.who, own = p.items.filter(x => !e.tileOf(x)), chip = (a, v, n, on) => '<button type="button" class="ek-chip' + (on ? ' on' : '') + '" data-eg="' + a + '" data-v="' + v + '" aria-pressed="' + on + '">' + esc(n) + '</button>';
        if (F.done) return '<div class="bx ek-box"><section class="bx-t bx-high bx-top bx-end bx-k-teal eg-head">' + faceOf(w) + '<h2>' + esc(w.n) + '</h2><p class="ek-lead">' + esc(t('ok')) + '</p><button type="button" class="bx-btn" data-eg="close">' + esc(t('okB')) + '</button></section></div>';
        const head = w ? '<section class="bx-t bx-high bx-top bx-k-teal eg-head">' + faceOf(w) + '<h2>' + esc(t('h', { n: w.n })) + '</h2>' + (F.state ? '<p class="ek-sub">' + esc(t(F.state.taken ? 'has' : 'waits')) + '</p>' : '') + (F.link ? '<button type="button" class="ek-link" data-eg="other">' + esc(t('other')) + '</button>' : '') + '</section>'
            : '<section class="bx-t bx-high bx-top bx-k-teal ek-q"><h2>' + esc(t('who')) + '</h2><p class="ek-sub">' + esc(t('whoS')) + '</p><input class="ek-in eg-q" maxlength="40" autocomplete="off" placeholder="' + esc(t('whoP')) + '" aria-label="' + esc(t('whoP')) + '" value="' + esc(F.q) + '"><div class="eg-ps">' + foundHTML() + '</div></section>';
        return '<div class="bx ek-box">' + head + '<div class="bx-h"><h2>' + esc(t('eat')) + '</h2></div>' + (own.length ? '<section class="bx-t bx-mid bx-k-violet ek-list"><h3>' + esc(t('list')) + '</h3>' + own.map(x => '<div class="ek-it"><span><b>' + esc(x.n) + '</b><small>' + esc(t('perW', { n: String(Math.round(x.week * 10) / 10) })) + '</small></span><button type="button" data-eg="rm" data-id="' + esc(x.id) + '" aria-label="' + esc(t('rm', { n: x.n })) + '">\u00d7</button></div>').join('') + '</section>' : '') +
            k.tiles(p.items.map(e.tileOf)).replace(/data-ek=/g, 'data-eg=') + (F.link ? '' : '<button type="button" class="ek-link" data-eg="paste">' + esc(t('paste')) + '</button>') + (F.err === 'pasteNo' ? red('pasteNo', 'okB', 'clear') : '') +
            '<section class="bx-t bx-mid bx-k-teal ek-q"><h3>' + esc(t('way')) + '</h3><div class="ek-chips" role="group">' + chip('way', 'slow', t('slow'), p.way === 'slow') + chip('way', 'strict', t('strict'), p.way === 'strict') + '</div></section>' +
            '<section class="bx-t bx-mid bx-k-pink ek-q eg-v"><h3>' + esc(t('vid')) + '</h3><p class="ek-sub">' + esc(t('vidS')) + '</p>' + (F.file ? '<video controls playsinline muted preload="metadata" src="' + esc(url) + '"></video><button type="button" class="ek-link" data-eg="vout">' + esc(t('vidX')) + '</button>' : '<label class="bx-btn is-ghost">' + esc(t('vidB')) + '<input type="file" accept="video/*" class="eg-file"></label>') + (F.err === 'big' ? red('big', 'okB', 'clear') : '') + '</section>' +
            '<button type="button" class="bx-t bx-low bx-k-blue ek-row eg-note" data-eg="note" aria-pressed="' + F.note + '"><i class="es-c" aria-hidden="true">' + (F.note ? k.SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 22) : '') + '</i><span><b>' + esc(t('note')) + '</b><small>' + esc(t('noteS')) + '</small></span></button>' +
            (F.err === 'fail' || F.err === 'failV' ? red(F.err, 'again', 'go') : F.busy ? '<p class="ek-stand eg-up" role="status">' + esc(t(F.pct == null ? 'saving' : 'up', { p: F.pct })) + '</p>' : '<button type="button" class="bx-btn" data-eg="go"' + (w && (p.items.length || F.file) ? '' : ' disabled') + '>' + esc(t('go')) + '</button>') +
            '<section class="bx-t bx-low bx-end bx-k-grey ek-notes"><p>' + esc(t('under')) + '</p></section></div>';
    }
    function paint(top) { if (!sheet) return; const b = sheet.querySelector('.ek-page'), sc = sheet.querySelector('.r2-sh'), y = sc ? sc.scrollTop : 0; b.innerHTML = html(); if (sc) sc.scrollTop = top ? 0 : y; }
    function state() { const w = F && F.who, f = F; if (w) post({ action: 'gift_state', to: w.uid }).then(j => { if (F === f && F.who === w && j.state) { F.state = j.state; paint(); } }); }
    function open(uid, link) {
        const k = kit(), R = R2(); if (!k || !R || !R.sheet || !owner()) return false; close();
        const p = people().filter(x => x.uid === uid)[0] || null; F = { who: p, p: E().clean(link ? { items: link.items, way: link.way } : null), file: null, note: link ? link.note : true, q: link ? link.name : '', link: !!link || !p, busy: false, pct: null, err: '', done: false, state: null }; if (!F.p.way) F.p.way = 'slow';
        if (link && !p) { const l = found(link.name); if (l.length === 1) F.who = l[0]; }
        k.css(); sheet = R.sheet('<div class="ek ek-page eg" data-noi18n></div>', { full: true, cls: 'ek-ov eg-ov', onClose: () => { sheet = null; free(); } }); if (R.xBottom) R.xBottom(sheet); paint(true); state(); return true;
    }
    const free = () => { if (url) { try { W.URL.revokeObjectURL(url); } catch (e) { } url = ''; } };
    function close() { if (sheet) { try { R2().close(sheet); } catch (e) { } sheet = null; } }
    const send = (to, file, f) => new Promise(ok => { const x = new W.XMLHttpRequest(); x.open('PUT', to); x.setRequestHeader('Content-Type', 'video/mp4'); x.upload.onprogress = e => { if (e.lengthComputable && F === f) { const n = Math.floor(e.loaded / e.total * 100); if (n !== F.pct) { F.pct = n; const s = sheet && sheet.querySelector('.eg-up'); if (s) s.textContent = t('up', { p: n }); } } }; x.onload = () => ok(x.status >= 200 && x.status < 300); x.onerror = x.onabort = () => ok(false); x.send(file); });
    async function go() {
        const f = F; if (!f || f.busy || !f.who || !(f.p.items.length || f.file)) return; f.busy = true; f.err = ''; f.pct = null; paint(); const stop = k => { f.busy = false; f.err = k; if (F === f) paint(); };
        const j = await post({ action: 'gift_put', to: f.who.uid, heard: f.p.items.length ? heardOf(f.p) : null, way: f.p.way, video: !!f.file, note: f.note }); if (j.error) return stop('fail');
        if (f.file) { f.pct = 0; if (F === f) paint(); if (!j.upload || !await send(j.upload, f.file, f)) return stop('failV'); const r = await post({ action: 'gift_ready', to: f.who.uid, id: j.id }); if (r.error) return stop('failV'); }
        if (f.note) W.fetch(DOOR.replace(/eat-in$/, 'n1-push'), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: '{"a":"kitchen"}' }).catch(() => { });
        f.busy = false; f.done = true; if (F === f) paint(true);
    }
    function fill(l) { F.p = E().clean({ items: l.items, way: l.way || F.p.way }); F.note = l.note; F.err = ''; paint(); }
    D.addEventListener('click', ev => {
        const b = ev.target.closest && ev.target.closest('[data-eg]'); if (!b) return; const a = b.getAttribute('data-eg'), id = b.getAttribute('data-id'), v = b.getAttribute('data-v'); ev.preventDefault();
        if (a === 'open') return void open(id); if (a === 'use') { if (NEW) { use(NEW); setMark(Object.assign(mark() || {}, { ok: 1 })); kit().paint(); } return; } if (a === 'keep') { const g = NEW; NEW = null; if (g) post({ action: 'gift_done', id: g.id, what: 'foods' }); return void kit().paint(); }
        if (a === 'mine' || a === 'fine') { setMark(Object.assign(mark() || {}, { ok: 1 })); kit().paint(); if (a === 'mine') kit().mine(); return; }
        if (a === 'vdel') { if (sure > Date.now()) { const g = VID; sure = 0; VID = null; if (g) post({ action: 'gift_done', id: g.id, what: 'all' }); } else { sure = Date.now() + 5000; setTimeout(() => kit().paint(), 5100); } return void kit().paint(); }
        if (!sheet || !F || F.busy && a !== 'close') return;
        if (a === 'tile') { F.p = Object.assign(E().toggleTile(F.p, id, kit().li()), { way: F.p.way }); paint(); } else if (a === 'wide') { kit().wide(v); paint(); } else if (a === 'rm') { F.p.items = F.p.items.filter(x => x.id !== id); paint(); } else if (a === 'way') { F.p.way = v; paint(); } else if (a === 'note') { F.note = !F.note; paint(); }
        else if (a === 'who') { F.who = people().filter(x => x.uid === id)[0] || null; F.state = null; paint(true); state(); } else if (a === 'other') { F.who = null; F.state = null; F.q = ''; paint(true); } else if (a === 'vout') { F.file = null; free(); paint(); } else if (a === 'clear') { F.err = ''; paint(); } else if (a === 'go') go(); else if (a === 'close') close();
        else if (a === 'paste') { const no = () => { F.err = 'pasteNo'; paint(); }; try { W.navigator.clipboard.readText().then(x => { const l = unpack(x); if (l) fill(l); else no(); }, no); } catch (e) { no(); } }
    });
    D.addEventListener('input', ev => { if (!sheet || !F || !ev.target.classList || !ev.target.classList.contains('eg-q')) return; F.q = ev.target.value; sheet.querySelector('.eg-ps').innerHTML = foundHTML(); });
    D.addEventListener('change', ev => { const x = ev.target; if (!sheet || !F || !x.classList || !x.classList.contains('eg-file')) return; const f = x.files && x.files[0]; if (!f) return; if (f.size > MAX) { F.err = 'big'; return paint(); } free(); F.err = ''; F.file = f; url = W.URL.createObjectURL(f); paint(); });
    /* a prepared list in the address: taken out of it at once, opened as soon as the app knows that this is the owner and who is there */
    try { LINK = unpack(W.location.hash); if (LINK) W.sessionStorage.setItem('lowi.kf', W.location.hash); else LINK = unpack(W.sessionStorage.getItem('lowi.kf')); if (unpack(W.location.hash)) W.history.replaceState(W.history.state, '', W.location.pathname + W.location.search); } catch (e) { LINK = null; }
    if (LINK) { let n = 0; const wait = () => { const c = D.documentElement.classList; if (owner() && people().length && kit() && R2() && !c.contains('gate-up') && !c.contains('gate-boot')) { const l = LINK; LINK = null; try { W.sessionStorage.removeItem('lowi.kf'); } catch (e) { } open('', l); } else if (n++ < 240) setTimeout(wait, 500); }; wait(); }
    /* a tapped phone notification: the Kitchen */
    function push() { let n = 0; const go = () => { const V = W.LowiWardV3, c = D.documentElement.classList; if (V && kit() && !c.contains('gate-up') && !c.contains('gate-boot')) { if (!V.isOpen()) { try { const b = D.querySelector('#rdDock .rd-t[data-rd="widgets"]'); if (b) b.click(); } catch (e) { } if (!V.isOpen()) V.show(true); } V.focus('kitchen'); look(true); } else if (n++ < 60) setTimeout(go, 500); }; go(); }
    W.LowiEatGift = Object.assign({ look, box, film, gone, rowHTML, open, push, _st: () => ({ NEW, VID, F }) }, core);
    return core;
});
