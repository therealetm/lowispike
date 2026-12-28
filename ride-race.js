/* LOWiSPIKE · race a friend on the stream ride (9 Dec 2026). Emmanuel: "what happened to the racing other people? ... at the finish
   line when the scoreboard opens I can tap on play with and then I can choose ... they get a notification in the world to race me at
   XYZ time ... then we set a date and then we race together."

   - The score card has "Play with" (stream-ride.js). It opens this full page (#rrPage, not a pop-up): who (the real members the
     Community knows, never a bot or someone you blocked), when (in 10 minutes, this evening, tomorrow evening, or your own time), Send.
   - The invitation is a private world note (world-notes.js, public.world_notes: live today): the friend's Home shows your companion
     flying in with the words (home-visit.js), and its button opens this page on their phone with "I'm in" and "Not now". Their answer
     comes back the same way.
   - From the set time on (for two days) each rides the same stream (LowiStreamRide.race: both phones make it from the same number).
     A finished ride sends its result as a note; both pages then show both results and who won. The score card says it too.
   - "Send a link" works for anyone, without an account: the link opens the app on this page with your score to beat.
   - The list of your races is kept on this phone (lowi.ride.races.v1:<account>). No XP for any of it. Race notes pay no care points.
   - Since 9 Dec 2026 (TICKETS.md LS-RIDE-RACE-SERVER) each race is also a row in public.ride_races (live): the invitation writes it
     beside the note, the answer goes through ride_race_answer, the result through ride_race_result (kept once, by the server), and
     the page reads the account's rows when it opens (the list on every phone of the account). When the race opens the server pushes
     both phones (n1-push races.ts); the push opens the app with ?n1go=race, which opens this page (index.html go()). The notes stay,
     so an older phone still gets the words; without the table (offline, signed out) everything works on notes alone.
   The rules are ride-race-core.js. Probe: LowiRideRace.look(). */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiRideRace) return;
    const C = W.LowiRideRaceCore; if (!C) return;
    const KEY = 'lowi.ride.races.v1';
    const lang = () => { try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; } catch (e) { return 'en'; } };
    const T = (en, de, es) => ({ de, es })[lang()] || en;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const tx = () => ({
        /* 22 Dec 2026 (the owner: "Make the UI better & simpler to understand"): one tap on a friend plays now; a time is only asked
           for under "Plan a game for later" */
        title: T('Play against a friend', 'Gegen einen Freund spielen', 'Jugar contra un amigo'),
        sub: T('Tap a friend to play now. You start together. Most light wins.', 'Tippe auf einen Freund, um jetzt zu spielen. Ihr startet zusammen. Das meiste Licht gewinnt.', 'Toca a un amigo para jugar ahora. Empezáis a la vez. Gana quien atrape más luz.'),
        subP: T('Pick a friend and a time. They get your invitation.', 'Wähl einen Freund und eine Zeit. Er bekommt deine Einladung.', 'Elige a un amigo y una hora. Recibe tu invitación.'),
        playNow: T('Play', 'Spielen', 'Jugar'), planB: T('Plan a game for later', 'Spiel für später planen', 'Planear una partida para más tarde'), planX: T('Play now instead', 'Doch jetzt spielen', 'Mejor jugar ahora'),
        yours: T('Your races', 'Deine Rennen', 'Tus carreras'),
        who: T('Who do you race?', 'Gegen wen fährst du?', '¿Contra quién corres?'),
        gF: T('Your friends', 'Deine Freunde', 'Tus amigos'), gC: T('Community', 'Community', 'Comunidad'),
        when: T('When?', 'Wann?', '¿Cuándo?'),
        slot: { soon: T('In 10 minutes', 'In 10 Minuten', 'En 10 minutos'), eve: w => T('Evening, ', 'Abends, ', 'Por la tarde, ') + w, tom: w => w.charAt(0).toUpperCase() + w.slice(1) },
        other: T('Another time', 'Andere Zeit', 'Otra hora'),
        send: T('Send invitation', 'Einladung senden', 'Enviar invitación'), sending: T('Sending…', 'Wird gesendet…', 'Enviando…'),
        sent: n => T(n + ' gets your invitation in their world.', n + ' bekommt deine Einladung in die eigene Welt.', n + ' recibe tu invitación en su mundo.'),
        pick: T('Choose a friend first.', 'Wähl zuerst einen Freund.', 'Elige primero a un amigo.'),
        pickT: T('Choose a time that is still ahead.', 'Wähl eine Zeit, die noch kommt.', 'Elige una hora que aún no haya pasado.'),
        fail: T('That did not send. Try again.', 'Das ging nicht raus. Versuch es nochmal.', 'No se envió. Inténtalo otra vez.'),
        refused: T('This invitation could not be delivered.', 'Diese Einladung konnte nicht zugestellt werden.', 'Esta invitación no se pudo entregar.'),
        signin: T('Sign in to invite a friend. A link works without an account.', 'Melde dich an, um einen Freund einzuladen. Ein Link geht auch ohne Konto.', 'Inicia sesión para invitar a un amigo. Un enlace funciona sin cuenta.'),
        nobody: T('No one to ask yet. People show up here once they are in the Community. A link works for anyone.', 'Noch niemand zum Fragen. Wer in der Community ist, erscheint hier. Ein Link geht für alle.', 'Aún no hay a quién preguntar. Quien esté en la Comunidad aparece aquí. Un enlace sirve para cualquiera.'),
        linkQ: T('Or race someone who is not in the list', 'Oder jemand, der nicht in der Liste ist', 'O alguien que no está en la lista'),
        linkB: T('Send a link', 'Link senden', 'Enviar un enlace'),
        linkNeed: T('Finish a ride first. Then the link carries your score to beat.', 'Fahr zuerst eine Fahrt zu Ende. Dann trägt der Link dein Ergebnis zum Schlagen.', 'Termina primero un viaje. Así el enlace lleva tu resultado a batir.'),
        copied: T('Link copied. Paste it into a message.', 'Link kopiert. Füg ihn in eine Nachricht ein.', 'Enlace copiado. Pégalo en un mensaje.'),
        yes: T('I\'m in', 'Ich bin dabei', 'Me apunto'), no: T('Not now', 'Jetzt nicht', 'Ahora no'), ride: T('Ride now', 'Jetzt fahren', 'Correr ahora'), rm: T('Remove', 'Entfernen', 'Quitar'),
        back: T('Back', 'Zurück', 'Volver'), open: T('Open', 'Öffnen', 'Abrir'),
        cant: T('The ride can\'t start right now. Go to Home and tap "Ride now" again.', 'Die Fahrt kann gerade nicht starten. Geh zu Home und tipp nochmal auf „Jetzt fahren“.', 'El viaje no puede empezar ahora. Ve a Inicio y toca «Correr ahora» otra vez.'),
        time: n => T('It\'s time: your race with ' + n + ' is open.', 'Es ist so weit: dein Rennen mit ' + n + ' ist offen.', 'Es la hora: tu carrera con ' + n + ' está abierta.'),
        friend: T('a friend', 'ein Freund', 'un amigo'),
        now: T('Now', 'Jetzt', 'Ahora'), later: T('Later', 'Später', 'Más tarde'), play: T('Let\'s play', 'Spielen', 'Jugar'),
        join: T('Join', 'Beitreten', 'Entrar'),
        ask: {
            w: n => [T(n + ' is waiting for you', n + ' wartet auf dich', n + ' te está esperando'), T('In the room right now. You start together.', 'Gerade im Raum. Ihr startet zusammen.', 'En la sala ahora mismo. Empezáis a la vez.')],
            i: n => [T(n + ' wants to play with you', n + ' will mit dir spielen', n + ' quiere jugar contigo'), T('Join the room. You start together.', 'Komm in den Raum. Ihr startet zusammen.', 'Entra en la sala. Empezáis a la vez.')],
            iw: (n, w) => [T(n + ' wants to play with you', n + ' will mit dir spielen', n + ' quiere jugar contigo'), w.charAt(0).toUpperCase() + w.slice(1) + T('. Are you in?', '. Bist du dabei?', '. ¿Te apuntas?')],
            a: n => [T(n + ' is in', n + ' ist dabei', n + ' se apunta'), T('Join the room. You start together.', 'Komm in den Raum. Ihr startet zusammen.', 'Entra en la sala. Empezáis a la vez.')],
            r: (n, s) => [T(n + ' played: ' + s + ' light', n + ' hat gespielt: ' + s + ' Licht', n + ' jugó: ' + s + ' de luz'), T('Your turn. Beat it!', 'Du bist dran. Schlag das!', 'Te toca. ¡Supéralo!')],
            d: (n, a, b, w) => [w === 'me' ? T('You won!', 'Du hast gewonnen!', '¡Ganaste!') : w === 'them' ? T(n + ' won', n + ' hat gewonnen', 'Ganó ' + n) : T('A tie', 'Unentschieden', 'Empate'), T('You ' + a + ' · ' + n + ' ' + b, 'Du ' + a + ' · ' + n + ' ' + b, 'Tú ' + a + ' · ' + n + ' ' + b)]
        },
        st: {
            asked: (n, w) => T(n + ' asks you to race, ' + w + '.', n + ' will mit dir um die Wette fahren, ' + w + '.', n + ' te propone una carrera, ' + w + '.'),
            sent: (n, w) => T('You asked ' + n + ', ' + w + '. Waiting for an answer.', 'Du hast ' + n + ' gefragt, ' + w + '. Die Antwort fehlt noch.', 'Le preguntaste a ' + n + ', ' + w + '. Falta su respuesta.'),
            wait: (n, w) => T('You and ' + n + ' race ' + w + '.', 'Du und ' + n + ' fahrt ' + w + '.', n + ' y tú corréis ' + w + '.'),
            go: n => T('It\'s time. Ride your race with ' + n + '.', 'Es ist so weit. Fahr dein Rennen mit ' + n + '.', 'Es la hora. Corre tu carrera con ' + n + '.'),
            goL: s => T('A friend\'s stream. Beat ' + s + ' light.', 'Der Strom eines Freundes. Schlag ' + s + ' Licht.', 'La corriente de un amigo. Supera ' + s + ' de luz.'),
            mine: (n, a) => T('You: ' + a + ' light. Waiting for ' + n + '.', 'Du: ' + a + ' Licht. ' + n + ' fehlt noch.', 'Tú: ' + a + ' de luz. Falta ' + n + '.'),
            /* 27 Dec 2026: you finished first in a race ridden together; the friend is still on the stream */
            live: (n, a) => T('You: ' + a + ' light. ' + n + ' is still playing…', 'Du: ' + a + ' Licht. ' + n + ' spielt noch…', 'Tú: ' + a + ' de luz. ' + n + ' sigue jugando…'),
            mineL: a => T('You: ' + a + ' light. Your link is out.', 'Du: ' + a + ' Licht. Dein Link ist unterwegs.', 'Tú: ' + a + ' de luz. Tu enlace está enviado.'),
            done: (n, a, b, w) => T('You ' + a + ' · ' + n + ' ' + b + '. ', 'Du ' + a + ' · ' + n + ' ' + b + '. ', 'Tú ' + a + ' · ' + n + ' ' + b + '. ') + (w === 'me' ? T('You won!', 'Du hast gewonnen!', '¡Ganaste!') : w === 'them' ? T(n + ' won.', n + ' hat gewonnen.', 'Ganó ' + n + '.') : T('A tie.', 'Unentschieden.', 'Empate.')),
            doneL: (a, b, w) => T('You ' + a + ' · to beat ' + b + '. ', 'Du ' + a + ' · zu schlagen ' + b + '. ', 'Tú ' + a + ' · a batir ' + b + '. ') + (w === 'me' ? T('You beat it!', 'Geschlagen!', '¡Lo superaste!') : w === 'them' ? T('Not this time.', 'Diesmal nicht.', 'Esta vez no.') : T('A tie.', 'Unentschieden.', 'Empate.')),
            no: n => T(n + ' can\'t this time.', n + ' kann diesmal nicht.', n + ' no puede esta vez.'),
            late: T('This race is over. Nobody rode in time.', 'Dieses Rennen ist vorbei. Niemand ist rechtzeitig gefahren.', 'Esta carrera terminó. Nadie corrió a tiempo.')
        }
    });
    const toast = m => { try { if (W.LowiR2 && W.LowiR2.toast) W.LowiR2.toast(m); } catch (e) { } };
    const me = () => { try { const x = W.LOWI_CLOUD_X, st = x && x.state && x.state(); return (st && st.live && st.uid) || ''; } catch (e) { return ''; } };
    const canSend = () => !!(me() && W.LowiWorldNotes && W.LowiWorldNotes.send);
    const key = () => KEY + ':' + (me() || 'anon');
    const load = () => { try { return C.clean(JSON.parse(W.localStorage.getItem(key()) || '[]')); } catch (e) { return []; } };
    const save = l => { try { W.localStorage.setItem(key(), JSON.stringify(C.clean(l))); } catch (e) { } };
    /* your friends (the Friends list), then everyone in the Community (the same real-members list as Add a friend); a bot or someone
       you blocked never shows. Without those modules: the people the Community room shows */
    const friends = () => { try { const r = W.LowiCellRoom, c = W.LowiCommunity, safe = f => { try { return f() || []; } catch (e) { return []; } };
        return C.friends(r && r.friends ? safe(r.friends) : [], r && r.people ? safe(r.people) : c && c.people ? safe(c.people) : [], c && c.bots ? safe(c.bots) : [], c && c.blocked ? c.blocked : null); } catch (e) { return []; } };
    /* ---------- the races table (public.ride_races) ---------- */
    const client = async () => { const x = W.LOWI_CLOUD_X; if (!x || !x.client || !me()) throw new Error('signin'); const sb = await x.client(); if (!sb) throw new Error('signin'); return sb; };
    const nameOf = uid => { try { const f = friends().find(x => x.uid === uid); return f ? f.name : ''; } catch (e) { return ''; } };
    let rows = [], syncing = null, syncT = 0;
    /* this account's races of the last two weeks, laid over the list on the phone; then whatever the phone still owes the server */
    function sync(force) {
        if (syncing) return syncing;
        if (!force && Date.now() - syncT < 20000) return Promise.resolve(false);
        const uid = me(); if (!uid) return Promise.resolve(false);
        syncT = Date.now();
        syncing = (async () => {
            const sb = await client();
            const r = await sb.from('ride_races').select('id,from_uid,to_uid,seed,starts_at,status,from_score,from_stars,from_time,to_score,to_stars,to_time')
                .gte('starts_at', new Date(Date.now() - 14 * 864e5).toISOString()).order('starts_at', { ascending: false }).limit(40);
            if (r.error || !Array.isArray(r.data)) return false;
            rows = r.data; const before = JSON.stringify(load());
            let l = C.merge(load(), rows, uid, nameOf); save(l);
            for (const x of l) { const w = x.sid && rows.find(y => String(y.id).toLowerCase() === x.sid), o = C.owe(x, w, uid);
                if (o === 'answer') await sendAnswer(x, x.ans === 'yes'); else if (o === 'result') await sendResult(x, x.mine); }
            if (JSON.stringify(load()) !== before) { if (S.open) paint(); cardLine(); }
            askSoon();
            return true;
        })().catch(() => false).finally(() => { syncing = null; });
        return syncing;
    }
    async function writeRow(uid, at) {
        const o = C.row(uid, C.SEED, at); if (!o) return '';
        const sb = await client(); const id = W.crypto && W.crypto.randomUUID ? W.crypto.randomUUID() : '';
        if (id) { const r = await sb.from('ride_races').insert(Object.assign({ id }, o)); if (r.error) throw r.error; return id; }
        const r = await sb.from('ride_races').insert(o).select('id').single(); if (r.error) throw r.error; return r.data && r.data.id || '';
    }
    const setRace = (id, f) => { const l = load(); const r = l.find(x => x.id === id); if (r) { f(r); save(l); } };
    async function sendAnswer(r, yes) {
        try { const sb = await client(); const x = await sb.rpc('ride_race_answer', { p_id: r.sid, p_yes: !!yes }); if (!x.error) setRace(r.id, y => { delete y.ans; }); } catch (e) { }
    }
    async function sendResult(r, v) {
        if (!r.sid || !v) return false;
        try { const sb = await client(); const x = await sb.rpc('ride_race_result', { p_id: r.sid, p_score: Math.round(v.score) || 0, p_stars: Math.max(0, Math.min(3, Math.round(v.st) || 0)), p_time: Math.max(0, Math.min(36000, +v.time || 0)) }); return !x.error && x.data === true; } catch (e) { return false; }
    }
    const S = { open: false, page: null, uid: '', name: '', at: 0, slot: '', last: null, busy: false, err: '', seen: -1e9 };
    /* 28 Dec 2026: a tap counts for what the person had seen. The race page and the invitation card act on one tap (an invitation
       goes out, a race is joined), so a tap whose finger came down before they had been in sight for OPEN_MS is not theirs: it was
       aimed at what was there before. The finger's own time is the event's (e.timeStamp), not the moment the phone got round to
       it: a busy phone hands a tap over late. Seen in the two-phone walk: two taps in one place on "Play against a friend", the
       second arrived 2.5 s later on the row that had come up under the finger, and the invitation went to Ana. */
    const OPEN_MS = 400;
    function sight(set) { let done = false; const mark = () => { if (done) return; done = true; set(performance.now()); }; set(Infinity); try { requestAnimationFrame(mark); } catch (e) { } setTimeout(mark, 600); }
    function early(e, seen) { const t = performance.now(), at = e && e.timeStamp > 0 && e.timeStamp <= t ? e.timeStamp : t; return at < seen + OPEN_MS; }
    const notYet = (e, seen) => { if (!early(e, seen)) return false; e.preventDefault(); e.stopImmediatePropagation(); return true; };

    /* ---------- what happens ---------- */
    function put(e, who, mine) { const l = C.apply(load(), e, who, mine); save(l); if (S.open) paint(); cardLine(); askSoon(); return l; }
    async function sendNote(uid, k, o) { await W.LowiWorldNotes.send(uid, C.note(k, lang(), Object.assign({ when: C.when(o.at, lang()) }, o)), true); }
    async function invite() {
        const t = tx(); if (S.busy) return;
        if (!S.uid) { S.err = t.pick; return paint(); }
        if (S.slot === 'now') S.at = Math.floor(Date.now() / 60000) * 60000;
        if (!(S.at > Date.now() - 60000)) { S.err = t.pickT; return paint(); }
        /* 27 Dec 2026: a phone that cannot run the game says so here, before a friend is called into a room for nothing */
        if (S.slot === 'now') { const y = cantNow(); if (y) { S.err = y; return paint(); } }
        const e = { k: 'i', seed: C.SEED, at: S.at }, who = { uid: S.uid, name: S.name };
        S.busy = true; S.err = ''; paint(); let room = null;
        try { await sendNote(S.uid, 'i', e); put(e, who, true); toast(t.sent(S.name));
            /* the race's row (the push at its time, the list on every phone): a refused or missing table leaves the note working alone */
            const id = C.idOf(e.seed, e.at, who.uid); if (S.slot === 'now') setRace(id, r => { r.told = true; });   /* you just sent it: no "it's time" on top */
            writeRow(who.uid, e.at).then(sid => { if (sid) setRace(id, r => { r.sid = String(sid).toLowerCase(); }); }, () => { });
            if (S.slot === 'now') room = load().find(x => x.id === id) || null;
            S.uid = ''; S.name = ''; }
        catch (x) { S.err = x && x.message === 'refused' ? t.refused : x && x.message === 'signin' ? t.signin : t.fail; }
        S.busy = false; paint();
        if (room) ride(room);   /* asked for now: you wait for them in the room */
    }
    async function answer(r, yes) {
        const e = { k: yes ? 'a' : 'n', seed: r.seed, at: r.at }; put(e, r.with, true);
        /* the server's answer: now when the row is known, else on the next sync (its row may not have been read yet) */
        setRace(r.id, y => { y.ans = yes ? 'yes' : 'no'; }); { const x = load().find(y => y.id === r.id); if (x && x.sid) sendAnswer(x, yes); else sync(true); }
        try { if (canSend() && r.with.uid) await sendNote(r.with.uid, e.k, e); } catch (x) { toast(tx().fail); }
    }
    function remove(r) { save(load().filter(x => x.id !== r.id)); paint(); }
    /* 22 Dec 2026 (the owner: "it just started the game ... the person who wanted to play with me isn't even on their phone yet"):
       a race between two friends starts in the waiting room (ride-lobby.js): both there, a countdown, then both ride. A race the
       friend already rode, or a link, starts at once as before */
    function ride(r) {
        const lb = W.LowiRideLobby, from = S.open;   /* Back from the room is one step: to this page when it was open */
        if (r && r.with && r.with.uid && !r.theirs && !r.mine && lb && lb.open) {
            close(); hush(r.id, 'a'); hush(r.id, 'w'); setRace(r.id, y => { y.told = true; }); askOff();
            if (lb.open(r, { go: () => rideNow(r), back: () => { if (from) open(); else askSoon(); } })) return;
        }
        rideNow(r);
    }
    /* the sentence for a phone that cannot run the game (reduced motion, Calm mode, no 3D): '' when it can, or will in a moment */
    function cantNow() { try { const sr = W.LowiStreamRide, y = sr && sr.why ? sr.why() : ''; return y && sr.waits && !sr.waits(y) ? sr.words(y) : ''; } catch (e) { return ''; } }
    function rideNow(r) {
        try { const co = W.LowiCompanion; if (co && co.close) co.close(); } catch (e) { }   /* opened from her card page: that page leaves, the ride is on Home */
        close(); hush(r.id, 'a'); hush(r.id, 'r'); setRace(r.id, y => { y.told = true; });
        /* 21 Dec 2026: the page and the invite card open from any tab, so the ride goes Home first and waits for the world to be up */
        const sr = W.LowiStreamRide, on = () => { try { return !!(sr && sr.look && sr.look().on); } catch (e) { return false; } };
        const tryIt = () => { try { return !!(sr && sr.race && sr.race(r.id, r.seed)); } catch (e) { return false; } };
        if (on()) { if (!tryIt()) toast(tx().cant); return; }
        try { const h = D.getElementById('tab-home'); if (typeof W.goTab === 'function' && !(h && h.classList.contains('active'))) W.goTab('home'); } catch (e) { }
        /* 27 Dec 2026 (two real phones: "Multi player frozen"): it asked again every 0.8 s for up to 16 s and said nothing meanwhile.
           Now: it starts in this very frame when it can (from the room it can: the stream was made while you waited). What does not
           pass (reduced motion, Calm mode, no 3D) is said in words at once. What passes in a moment (the world coming up after a
           tab change) is waited for, five times a second, with "Getting the stream ready…" after 0.6 s, for 8 s at most; then it
           says that the stream is not ready, or that the game could not load */
        const busy = () => { try { return !!(sr && sr.look && sr.look().busy); } catch (e) { return false; } };
        const why = () => { try { return sr && sr.why ? sr.why() : ''; } catch (e) { return ''; } };
        const say = k => { try { if (sr && sr.say && sr.say(k)) return; } catch (e) { } toast(tx().cant); };
        const t0 = Date.now(), WAIT = (sr && sr.START && sr.START.wait) || 8000; let said = false;
        const go = () => {
            if (on()) return;
            const y = why(); if (y && sr.waits && !sr.waits(y)) { say(y); return; }
            if (!busy()) tryIt(); if (on()) return;
            const t = Date.now() - t0;
            if (!said && t >= 600) { said = true; say('wait'); }
            if (t < WAIT) setTimeout(go, 200); else say(busy() ? 'noload' : 'later');
        }; go();
    }
    async function shareLink() {
        const t = tx(), v = S.last; if (!v) { S.err = t.linkNeed; return paint(); }
        const e = { k: 'l', seed: C.SEED, at: Math.floor(Date.now() / 60000) * 60000, score: v.score, st: v.st, time: v.time || 0 };
        const text = C.note('l', lang(), e);
        save(C.apply(load(), Object.assign({ mineRes: v }, e), null, true));
        try { if (navigator.share) { await navigator.share({ text }); paint(); return; } } catch (x) { if (x && x.name === 'AbortError') { paint(); return; } }
        try { await navigator.clipboard.writeText(text); toast(t.copied); } catch (x) { S.err = text; }
        paint();
    }
    /* a finished ride: a race's result is kept, sent to the friend and said on the card */
    W.addEventListener('lowi:ride-finish', ev => {
        const d = ev && ev.detail; if (!d || d.quit) return;
        S.last = { score: d.score, st: d.st, time: d.time };
        const r = d.race ? load().find(x => x.id === d.race) : null; if (!r) return;
        if (!r.with.uid) { save(load().map(x => x.id === r.id && !x.mine ? Object.assign({}, x, { mine: S.last }) : x)); cardLine(r.id); return; }
        const e = { k: 'r', seed: r.seed, at: r.at, score: d.score, st: d.st, time: d.time };
        const first = !r.mine; hush(r.id, 'd'); put(e, r.with, true); cardLine(r.id);
        if (first && canSend()) sendNote(r.with.uid, 'r', e).catch(() => { });
        if (first) { const x = load().find(y => y.id === r.id); if (x && x.sid) sendResult(x, x.mine); else sync(true); }
    });
    function line(r, t) {
        t = t || tx(); const n = r.with.name || t.friend, w = C.when(r.at, lang()), st = C.stage(r);
        if (st === 'asked') return t.st.asked(n, w); if (st === 'sent') return t.st.sent(n, w); if (st === 'wait') return t.st.wait(n, w);
        if (st === 'go') return r.with.uid ? t.st.go(n) : t.st.goL(r.theirs ? r.theirs.score : 0);
        if (st === 'mine') return r.with.uid ? t.st.mine(n, r.mine.score) : t.st.mineL(r.mine.score);
        if (st === 'done') return r.with.uid ? t.st.done(n, r.mine.score, r.theirs.score, C.winner(r.mine, r.theirs)) : t.st.doneL(r.mine.score, r.theirs.score, C.winner(r.mine, r.theirs));
        if (st === 'no') return t.st.no(n); return t.st.late;
    }
    /* the score card's own line: the race just ridden, or the one whose result just came in.
       27 Dec 2026: who won is said first and large, the two scores under it; while the friend is still on the stream it says so */
    let cardId = '';
    function cardLine(id) {
        if (id) cardId = id; const el = D.querySelector('#lwRide .lr-race'); if (!el || !cardId) return;
        const r = load().find(x => x.id === cardId); if (!r || !r.mine) return;
        const t = tx(), n = r.with.name || t.friend, lb = W.LowiRideLobby; let big = '', txt = line(r, t);
        if (r.with.uid && r.theirs) { const w = t.ask.d(n, r.mine.score, r.theirs.score, C.winner(r.mine, r.theirs)); big = w[0]; txt = w[1]; }
        else if (r.with.uid && lb && lb.live && lb.live(r.id)) txt = t.st.live(n, r.mine.score);
        el.textContent = '';
        if (big) { const b = D.createElement('b'); b.textContent = big; el.appendChild(b); }
        el.appendChild(D.createTextNode(txt)); el.classList.toggle('won', !!big); el.hidden = false;
    }
    /* the friend's result, straight from the room you rode in together (ride-lobby.js): on your end card at once, not with the next note */
    W.addEventListener('lowi:race-result', ev => {
        const d = ev && ev.detail; if (!d || !d.id || !(d.score >= 0)) return;
        const r = load().find(x => x.id === d.id); if (!r || !r.with.uid || r.with.uid !== d.uid || r.theirs) return;
        put({ k: 'r', seed: r.seed, at: r.at, score: Math.round(d.score) || 0, st: Math.max(0, Math.min(3, Math.round(d.st) || 0)), time: Math.max(0, Math.min(36000, +d.time || 0)) }, r.with, false);
    });
    W.addEventListener('lowi:ride-finish', ev => { if (!(ev.detail && ev.detail.race)) cardId = ''; }, true);

    /* ---------- notes from friends (world-notes.js) ---------- */
    function ingest() {
        let ns = []; try { ns = W.LowiWorldNotes ? W.LowiWorldNotes.list() : []; } catch (e) { ns = []; }
        let l = load(), ch = false; const before = JSON.stringify(l);
        ns.forEach(n => { const f = C.fromText(n.text); if (f && f.ev.k !== 'l' && n.uid) l = C.apply(l, f.ev, { uid: n.uid, name: n.by }, false); });
        /* a race whose time has come is said once, when you are in the app */
        const t = tx(); l.forEach(r => { if (!r.told && r.with.uid && (r.st === 'on' || r.st === 'sent') && C.stage(r) === 'go') { r.told = true; ch = true; if (!S.open && !D.hidden) toast(t.time(r.with.name || t.friend)); } });
        if (ch || JSON.stringify(l) !== before) { save(l); if (S.open) paint(); cardLine(); }
        askSoon();
    }
    /* home-visit.js asks: is this note a race note? Then its card shows these words (the time in this phone's own clock) and its
       button opens this page */
    function note(text, from) {
        const f = C.fromText(text); if (!f || f.ev.k === 'l') return null;
        if (from && from.uid) { const l = C.apply(load(), f.ev, { uid: from.uid, name: from.by || from.name }, false); save(l); }
        return { text: C.words(f.ev.k, lang(), { when: C.when(f.ev.at, lang()), score: f.ev.score }), label: tx().open, open: () => open() };
    }

    /* ---------- the invite card (21 Dec 2026) ----------
       Emmanuel: "Fix invite game. It's not working. Should get a instead: X wants to play with you. They waiting let's play."
       Before, a race note only showed as a visitor on Home (home-visit.js), and in the two-tab app Home never counted as "in front",
       so an invitation, an answer and a result showed nowhere. Now this module shows them itself, on whatever screen you are: one
       small card at the top with the friend's companion, "Lena wants to play with you", "They're waiting. Let's play!" and one
       button. Let's play says yes and starts the race ride at once when its time has come (else the page shows when). The x is
       "later": nothing is sent, the race stays on the page. One card at a time, never over the ride, the gate or another dialog. */
    const HKEY = 'lowi.ride.asks.v1';
    const hushed = () => { try { const o = JSON.parse(W.localStorage.getItem(HKEY + ':' + (me() || 'anon')) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
    function hush(id, k) { try { const o = hushed(), ids = Object.keys(o); if (ids.length > 60) ids.slice(0, ids.length - 60).forEach(x => delete o[x]); const v = String(o[id] || ''); if (v.indexOf(k) < 0) { o[id] = v + k; W.localStorage.setItem(HKEY + ':' + (me() || 'anon'), JSON.stringify(o)); } } catch (e) { } }
    /* which card a race asks for now: i (asked), a (they said yes, it is open), r (they rode, your turn), d (both rode) or '' */
    function kind(r, now) {
        const st = C.stage(r, now); if (!r.with.uid) return '';
        /* the friend is in the waiting room right now (ride-lobby.js): that comes first */
        try { const lb = W.LowiRideLobby; if (lb && lb.waiting(r) && !r.theirs && !r.mine && ((st === 'asked' && (now || Date.now()) >= r.at) || (st === 'go' && r.st === 'on'))) return 'w'; } catch (e) { }
        if (st === 'asked') return 'i'; if (st === 'done') return 'd';
        if (st === 'go' && r.st === 'on') return r.theirs ? 'r' : 'a';
        return '';
    }
    function wanted(now) { const h = hushed(); for (const r of load()) { const k = kind(r, now); if (k && String(h[r.id] || '').indexOf(k) < 0) return { r, k }; } return null; }
    /* the notes that belong to a race are read once you answered its card (they never come back on another phone either) */
    function seenNotes(r) { try { const wn = W.LowiWorldNotes; if (!wn || !wn.list || !wn.seen) return; wn.list().forEach(n => { const f = C.fromText(n.text); if (f && n.uid && C.idOf(f.ev.seed, f.ev.at, n.uid) === r.id) wn.seen(n.id); }); } catch (e) { } }
    const owns = text => { const f = C.fromText(text); return !!(f && f.ev.k !== 'l'); };
    const vis = el => { if (!el || !el.isConnected) return false; const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return false; const cs = W.getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    function clear() {
        try { const lb = W.LowiRideLobby; if (lb && lb.look().open) return false; } catch (e) { }
        if (!me() || S.open || D.hidden || D.querySelector('#r2gate') || H.classList.contains('gate-up')) return false;
        try { const sr = W.LowiStreamRide; if (sr && sr.look && sr.look().on) return false; } catch (e) { }
        try { const T2 = W.LowiTutorial; if (T2 && T2.busyBy && T2.busyBy()) return false; } catch (e) { return false; }
        for (const el of D.querySelectorAll('[aria-modal="true"]')) if (vis(el)) return false;
        return true;
    }
    /* what is in the card's way is a sheet, a dialog, the gate or the tour: they do not say when they close, so the card looks again
       each second while an invitation waits behind one. The room, the race page and the ride do say (lowi:race-room, close(), the
       ride's end), so nothing looks while they are up. 28 Dec 2026: with her card page open on the invited phone, the card came
       only with the friend's next signal, up to 8 s after the page was closed, and never for an invitation nobody waits in */
    function behind() {
        try { const lb = W.LowiRideLobby; if (lb && lb.look().open) return false; } catch (e) { }
        if (!me() || S.open || D.hidden) return false;
        try { const sr = W.LowiStreamRide; if (sr && sr.look && sr.look().on) return false; } catch (e) { }
        return true;
    }
    let ask = null, askT = 0;
    function askCss() {
        if (D.getElementById('rrAskCss')) return;
        const s = D.createElement('style'); s.id = 'rrAskCss';
        s.textContent = '#rrAsk{position:fixed;z-index:100150;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);width:calc(100% - 24px);max-width:440px;transform:translateX(-50%);box-sizing:border-box;padding:12px;border-radius:24px;color:#f2fbff;font:500 16px/1.3 -apple-system,system-ui,sans-serif;background:rgba(8,30,38,.82);border:1px solid var(--rd-glass-line,rgba(94,234,212,.38));box-shadow:0 14px 40px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.14);-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3);animation:rrAskIn .28s cubic-bezier(.2,.9,.3,1) both}' +
            '@keyframes rrAskIn{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}' +
            '#rrAsk .ra-top{display:flex;align-items:center;gap:12px}' +
            '#rrAsk .ra-face{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:20px;color:#fff;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.3),rgba(255,255,255,.06));box-shadow:0 0 16px var(--c,#5eead4),inset 0 0 0 1px rgba(255,255,255,.22)}#rrAsk .ra-face svg{width:84%;height:84%;display:block;overflow:visible}' +
            '#rrAsk .ra-tx{flex:1;min-width:0}#rrAsk .ra-t{display:block;font-size:17px;font-weight:700;color:#fff;overflow-wrap:anywhere}#rrAsk .ra-s{display:block;margin-top:2px;color:#bfe3ea}' +
            '#rrAsk .ra-x{flex:none;align-self:flex-start;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:none;color:#bfe3ea;font-size:24px;line-height:1;cursor:pointer}' +
            '#rrAsk .ra-go{display:block;width:100%;min-height:50px;margin-top:12px;border:0;border-radius:99px;cursor:pointer;font:inherit;font-size:17px;font-weight:700;color:#03202a;background:linear-gradient(180deg,#a6f6ff,#3cc9e0);box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 6px 24px rgba(60,200,230,.3)}' +
            '#rrAsk button:focus-visible{outline:2px solid #9ff6ff;outline-offset:3px}' +
            '@media (prefers-reduced-motion:reduce){#rrAsk{animation:none}}';
        (D.head || H).appendChild(s);
    }
    function askOff() { if (ask) { ask.el.remove(); ask = null; } }
    function askShow() {
        askT = 0;
        const now = Date.now(), free = clear(), w = free || behind() ? wanted(now) : null;
        if (!free) { askOff(); if (w) askT = setTimeout(askShow, 1000); return; }
        if (!w) { askOff(); return; }
        const t = tx(), r = w.r, n = r.with.name || t.friend, open = now >= r.at;
        const tw = w.k === 'w' ? t.ask.w(n) : w.k === 'i' ? (open ? t.ask.i(n) : t.ask.iw(n, C.when(r.at, lang()))) : w.k === 'a' ? t.ask.a(n) : w.k === 'r' ? t.ask.r(n, r.theirs.score) : t.ask.d(n, r.mine.score, r.theirs.score, C.winner(r.mine, r.theirs));
        const btn = w.k === 'd' ? t.open : w.k === 'i' && !open ? t.yes : w.k === 'r' ? t.play : t.join, sig = r.id + '|' + w.k + '|' + tw.join('|') + '|' + btn;
        if (ask && ask.sig === sig) return;
        const had = ask && ask.id === r.id && ask.btn === btn && ask.seen < Infinity ? ask.seen : null;   /* the same card with new words: it has been seen */
        askOff(); askCss();
        const el = D.createElement('div'); el.id = 'rrAsk'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', tw[0]); el.setAttribute('data-noi18n', '');
        el.innerHTML = '<div class="ra-top"><span class="ra-face" aria-hidden="true"></span><span class="ra-tx" role="status"><b class="ra-t"></b><span class="ra-s"></span></span><button type="button" class="ra-x" data-no-bx>\u00d7</button></div><button type="button" class="ra-go" data-no-bx></button>';
        const q = s => el.querySelector(s), face = q('.ra-face');
        q('.ra-t').textContent = tw[0]; q('.ra-s').textContent = tw[1]; q('.ra-go').textContent = btn; q('.ra-x').setAttribute('aria-label', t.later);
        try { const c = W.LowiCommunity, col = c && c.colorOf && c.colorOf(r.with.uid); if (col && /^[#a-z0-9(),.% -]+$/i.test(col)) face.style.setProperty('--c', col);
            const svg = c && c.face ? c.face(r.with.uid, 'ra' + Math.abs(r.at % 1e6).toString(36)) : ''; if (svg) face.innerHTML = svg; else face.textContent = (n.charAt(0) || '?').toUpperCase(); } catch (e) { face.textContent = (n.charAt(0) || '?').toUpperCase(); }
        const card = { el, sig, id: r.id, btn, seen: Infinity }; if (had != null) card.seen = had; else sight(v => { card.seen = v; });
        el.addEventListener('click', e => { notYet(e, card.seen); }, true);   /* the card came by itself: a tap that was already on its way is not for it */
        ['pointerdown', 'pointerup', 'click'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
        q('.ra-x').addEventListener('click', () => { hush(r.id, w.k); seenNotes(r); askOff(); askSoon(); });
        q('.ra-go').addEventListener('click', () => {
            hush(r.id, w.k); seenNotes(r); askOff();
            if (w.k === 'd') { open2(); return; }
            if (w.k === 'w' && r.st === 'asked') { hush(r.id, 'i'); answer(r, true); }
            if (w.k === 'i') { hush(r.id, 'a'); answer(r, true); }
            const r2 = load().find(x => x.id === r.id) || r;
            if (C.stage(r2) === 'go') ride(r2); else open2();
        });
        D.body.appendChild(el); ask = card;
    }
    const open2 = () => open();
    function askSoon() { if (!askT) askT = setTimeout(askShow, 400); }

    /* ---------- the page ---------- */
    function css() {
        if (D.getElementById('rrCss')) return;
        const s = D.createElement('style'); s.id = 'rrCss';
        s.textContent = '#rrPage{position:fixed;inset:0;z-index:100200;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(5,10,22,.92);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);color:#e8f6ff;font:500 16px/1.4 -apple-system,system-ui,sans-serif}' +
            '#rrPage .rr-in{box-sizing:border-box;max-width:460px;min-height:100%;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 62px) 18px calc(env(safe-area-inset-bottom,0px) + 24px);display:flex;flex-direction:column;gap:10px}' +
            '#rrPage h2{margin:0;font-size:24px;line-height:1.15;font-weight:700;color:#fff}#rrPage p{margin:0}#rrPage .rr-sub{color:#b9d3e4}' +
            '#rrPage .rr-q{margin-top:10px;font-weight:700;color:#fff}#rrPage [hidden]{display:none!important}' +
            '#rrPage .rr-back{position:absolute;left:calc(env(safe-area-inset-left,0px) + 14px);top:calc(env(safe-area-inset-top,0px) + 10px);width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;color:#fff;background:rgba(255,255,255,.12);font-size:22px}' +
            '#rrPage .rr-list,#rrPage .rr-people{display:flex;flex-direction:column;gap:8px}' +
            '#rrPage .rr-race{padding:12px 14px;border-radius:20px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.16)}#rrPage .rr-race.hot{box-shadow:inset 0 0 0 2px #ffe08a}' +
            '#rrPage .rr-acts{display:flex;gap:8px;margin-top:10px}#rrPage .rr-acts:empty{display:none}' +
            '#rrPage .rr-b{flex:1;min-height:48px;padding:0 14px;border-radius:99px;border:0;cursor:pointer;font:inherit;font-weight:700;color:#fff;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)}' +
            '#rrPage .rr-b.go{color:#03202a;background:linear-gradient(180deg,#a6f6ff,#3cc9e0);box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 6px 24px rgba(60,200,230,.3)}#rrPage .rr-b:disabled{opacity:.6}' +
            '#rrPage .rr-in>.rr-b{flex:0 0 auto}' +
            '#rrPage .rr-b.small{flex:0 0 auto;min-height:44px;font-weight:600;color:#b9d3e4;background:none;box-shadow:none;padding:0 6px}' +
            '#rrPage .rr-people{max-height:232px;overflow:auto;padding:2px}#rrPage .rr-people.rr-now{max-height:46vh}' +
            '#rrPage .rr-pp{min-height:60px;padding-right:8px}#rrPage .rr-pn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rrPage .rr-pg{flex:none;min-width:84px;min-height:44px;padding:0 16px;display:grid;place-items:center;border-radius:99px;font-size:16px;font-weight:700;color:#03202a;background:linear-gradient(180deg,#a6f6ff,#3cc9e0);box-shadow:inset 0 1px 0 rgba(255,255,255,.65)}#rrPage .rr-pp:disabled{opacity:.6}' +
            '#rrPage .rr-plan{align-self:flex-start;text-decoration:underline;text-underline-offset:3px}' +
            '#rrPage .rr-p{display:flex;align-items:center;gap:12px;min-height:52px;padding:0 14px;border-radius:18px;border:0;cursor:pointer;font:inherit;font-size:17px;font-weight:600;text-align:left;color:#e8f6ff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.14)}' +
            '#rrPage .rr-g{margin:4px 2px 0;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8fb3c8}' +
            '#rrPage .rr-p i{width:14px;height:14px;border-radius:50%;flex:none;background:var(--c,#7ef6ff);box-shadow:0 0 10px var(--c,#7ef6ff)}' +
            '#rrPage .rr-p[aria-checked="true"],#rrPage .rr-s[aria-checked="true"]{background:rgba(120,230,255,.16);box-shadow:inset 0 0 0 2px #7ef6ff;color:#fff}' +
            '#rrPage .rr-slots{display:grid;grid-template-columns:1fr;gap:8px}' +
            '#rrPage .rr-s{min-height:48px;padding:0 14px;border-radius:18px;border:0;cursor:pointer;font:inherit;font-weight:600;text-align:left;color:#e8f6ff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.14)}' +
            '#rrPage .rr-other{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;padding:0 14px;border-radius:18px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(200,240,255,.14);font-weight:600}' +
            '#rrPage .rr-other.on{box-shadow:inset 0 0 0 2px #7ef6ff}#rrPage .rr-other input{min-height:40px;max-width:60%;border:0;border-radius:10px;padding:0 8px;font:inherit;font-size:16px;color:#fff;background:rgba(255,255,255,.1);color-scheme:dark}' +
            '#rrPage .rr-note{color:#b9d3e4}#rrPage .rr-err{min-height:1.3em;color:#ffc3b8;overflow-wrap:anywhere}' +
            '#rrPage button:focus-visible,#rrPage input:focus-visible{outline:2px solid #9ff6ff;outline-offset:3px}';
        (D.head || H).appendChild(s);
    }
    function build() {
        css();
        const p = D.createElement('div'); p.id = 'rrPage'; p.setAttribute('data-rda', 'skip'); /* it has its own Back: no second one from index.html rdA, which took the round Back's press */ p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
        p.innerHTML = '<div class="rr-in"><button type="button" class="rr-back" data-bx>‹</button><h2></h2><p class="rr-sub"></p>' +
            '<p class="rr-q rr-qy"></p><div class="rr-list"></div>' +
            '<p class="rr-q rr-qw" id="rrQ1"></p><p class="rr-note rr-none"></p><div class="rr-people" role="radiogroup" aria-labelledby="rrQ1"></div>' +
            '<button type="button" class="rr-b small rr-plan" data-rr="plan"></button><p class="rr-q rr-qt" id="rrQ2"></p><div class="rr-slots" role="radiogroup" aria-labelledby="rrQ2"></div><label class="rr-other"><span></span><input type="datetime-local"></label>' +
            '<p class="rr-err" role="status" aria-live="polite"></p><button type="button" class="rr-b go rr-send"></button>' +
            '<p class="rr-q rr-ql"></p><button type="button" class="rr-b rr-link"></button></div>';
        const q = s => p.querySelector(s);
        S.page = { root: p, h: q('h2'), sub: q('.rr-sub'), qy: q('.rr-qy'), list: q('.rr-list'), qw: q('.rr-qw'), none: q('.rr-none'), people: q('.rr-people'), qt: q('.rr-qt'), slots: q('.rr-slots'), other: q('.rr-other'), otherL: q('.rr-other span'), input: q('.rr-other input'), err: q('.rr-err'), send: q('.rr-send'), plan: q('.rr-plan'), ql: q('.rr-ql'), link: q('.rr-link'), back: q('.rr-back') };
        p.addEventListener('click', e => { notYet(e, S.seen); }, true);   /* before every button of the page: see OPEN_MS */
        S.page.back.addEventListener('click', close);
        p.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        p.addEventListener('pointerdown', e => e.stopPropagation()); p.addEventListener('pointerup', e => e.stopPropagation());   /* over the ride: never a jump or a steer under it */
        p.addEventListener('click', e => {
            e.stopPropagation();
            const b = e.target.closest && e.target.closest('[data-rr]'); if (!b) return;
            const a = b.dataset.rr, r = b.dataset.id ? load().find(x => x.id === b.dataset.id) : null;
            if (a === 'play') { if (S.busy) return; S.uid = b.dataset.uid; S.name = b.dataset.name; S.slot = 'now'; invite(); }
            else if (a === 'plan') { S.plan = !S.plan; S.uid = ''; S.name = ''; S.err = ''; if (!S.plan) S.slot = 'now'; paint(); }
            else if (a === 'p') { S.uid = b.dataset.uid; S.name = b.dataset.name; S.err = ''; paint(); }
            else if (a === 's') { S.slot = b.dataset.slot; S.at = +b.dataset.at; S.err = ''; paint(); }
            else if (a === 'yes' && r) answer(r, true); else if (a === 'no' && r) answer(r, false);
            else if (a === 'ride' && r) ride(r); else if (a === 'rm' && r) remove(r);
        });
        S.page.input.addEventListener('change', () => { const v = C.typed(S.page.input.value); S.slot = 'other'; S.at = v; S.err = v ? '' : tx().pickT; paint(); });
        S.page.send.addEventListener('click', invite);
        S.page.link.addEventListener('click', shareLink);
        D.body.appendChild(p);
    }
    function paint() {
        const P = S.page; if (!P || !S.open) return; const t = tx(), L = lang(), now = Date.now();
        P.root.setAttribute('aria-label', t.title); P.h.textContent = t.title; P.sub.textContent = S.plan ? t.subP : t.sub; P.back.setAttribute('aria-label', t.back);
        const races = load(); P.qy.hidden = P.list.hidden = !races.length; P.qy.textContent = t.yours;
        P.list.innerHTML = races.map(r => { const st = C.stage(r, now), id = esc(r.id);
            const acts = st === 'asked' ? '<button type="button" class="rr-b" data-rr="no" data-id="' + id + '">' + esc(t.no) + '</button><button type="button" class="rr-b go" data-rr="yes" data-id="' + id + '">' + esc(t.yes) + '</button>'
                : st === 'go' ? '<button type="button" class="rr-b go" data-rr="ride" data-id="' + id + '">' + esc(t.ride) + '</button>'
                : st === 'no' || st === 'late' || st === 'done' ? '<button type="button" class="rr-b small" data-rr="rm" data-id="' + id + '">' + esc(t.rm) + '</button>' : '';
            return '<div class="rr-race' + (st === 'asked' || st === 'go' ? ' hot' : '') + '"><p>' + esc(line(r, t)) + '</p><div class="rr-acts">' + acts + '</div></div>'; }).join('');
        const ok = canSend(), fr = ok ? friends() : [];
        P.qw.textContent = t.who; P.qw.hidden = !S.plan && ok && fr.length > 0; P.none.hidden = ok && fr.length > 0; P.none.textContent = !ok ? t.signin : t.nobody;
        P.people.hidden = !fr.length;
        if (S.uid && !fr.some(f => f.uid === S.uid)) { S.uid = ''; S.name = ''; }
        let grp = '';
        P.people.innerHTML = fr.map(f => { const g = f.friend ? 'f' : 'c', head = g !== grp ? '<p class="rr-g" role="presentation">' + esc(g === 'f' ? t.gF : t.gC) + '</p>' : ''; grp = g; const col = /^[#a-z0-9(),.% -]+$/i.test(f.color) ? ' style="--c:' + f.color + '"' : '', who = ' data-uid="' + esc(f.uid) + '" data-name="' + esc(f.name) + '"';
            if (!S.plan) return head + '<button type="button" class="rr-p rr-pp" data-rr="play"' + who + col + (S.busy ? ' disabled' : '') + '><i></i><span class="rr-pn">' + esc(f.name) + '</span><b class="rr-pg">' + esc(S.busy && S.uid === f.uid ? t.sending : t.playNow) + '</b></button>';
            return head + '<button type="button" class="rr-p" role="radio" aria-checked="' + (f.uid === S.uid) + '" data-rr="p"' + who + col + '><i></i>' + esc(f.name) + '</button>'; }).join('');
        P.people.classList.toggle('rr-now', !S.plan); if (S.plan) P.people.setAttribute('role', 'radiogroup'); else P.people.removeAttribute('role');
        const some = ok && fr.length > 0, form = some && !!S.plan; P.qt.hidden = P.slots.hidden = P.other.hidden = P.send.hidden = !form;
        P.plan.hidden = !some; P.plan.textContent = S.plan ? t.planX : t.planB;
        P.qt.textContent = t.when;
        const sl = [{ id: 'now', at: Math.floor(now / 60000) * 60000 }].concat(C.slots(now)); if (!S.slot) { S.slot = 'now'; S.at = sl[0].at; } else if (S.slot !== 'other') S.at = (sl.find(x => x.id === S.slot) || sl[0]).at;
        P.slots.innerHTML = sl.map(x => '<button type="button" class="rr-s" role="radio" aria-checked="' + (S.slot === x.id) + '" data-rr="s" data-slot="' + x.id + '" data-at="' + x.at + '">' + esc(x.id === 'now' ? t.now : x.id === 'soon' ? t.slot.soon : x.id === 'eve' ? t.slot.eve(C.when(x.at, L, now)) : t.slot.tom(C.when(x.at, L, now))) + '</button>').join('');
        P.otherL.textContent = t.other; P.other.classList.toggle('on', S.slot === 'other');
        P.send.textContent = S.busy ? t.sending : t.send; P.send.disabled = S.busy;
        P.err.textContent = S.err || '';
        P.ql.textContent = t.linkQ; P.link.textContent = t.linkB;
    }
    function open(o) {
        if (o && o.score >= 0) S.last = { score: o.score, st: o.st || 0, time: o.time || 0 };
        if (!S.page) build();
        if (!S.open) sight(v => { S.seen = v; });
        S.open = true; S.err = ''; S.plan = false; S.slot = 'now'; askOff(); try { if (W.LowiWorldNotes && W.LowiWorldNotes.load) W.LowiWorldNotes.load().then(ingest, () => { }); } catch (e) { }
        sync(true);
        ingest(); paint();
        try { S.page.back.focus({ preventScroll: true }); } catch (e) { }
        return true;
    }
    function close() { if (!S.open) return; S.open = false; if (S.page) { S.page.root.remove(); S.page = null; } askSoon(); }

    setInterval(() => { if (!D.hidden) ingest(); }, 30000); setTimeout(ingest, 9000);
    /* the card waits while something covers the app (the ride, a dialog) and comes when that is gone */
    setInterval(() => { if (!D.hidden && (ask || load().length)) askShow(); }, 4000);
    W.addEventListener('lowi:ride-finish', () => setTimeout(askSoon, 1500));
    /* a friend entered the waiting room: read their invitation now (it may not have arrived yet) and show the card */
    /* a friend's phone says "I am waiting" every few seconds (ride-lobby.js). 28 Dec 2026: the card is written again only when its
       words change (it was taken down and put up again at every signal), and the server is asked only while this phone does not
       know the race yet, when the friend came or went, and otherwise every 8 s at most */
    let waitAt = 0, waitKey = '';
    W.addEventListener('lowi:race-wait', ev => {
        const d = (ev && ev.detail) || {}, k = d.seed + '|' + d.at + '|' + d.from + '|' + (d.gone ? 0 : 1), t = Date.now();
        let known = false; try { known = load().some(r => r.seed === +d.seed && r.at === +d.at && r.with && String(r.with.uid).toLowerCase() === String(d.from)); } catch (e) { }
        if (!known || k !== waitKey || t - waitAt >= 8000) { waitKey = k; waitAt = t;
            try { if (W.LowiWorldNotes && W.LowiWorldNotes.load) W.LowiWorldNotes.load().then(ingest, () => { }); } catch (e) { } sync(true); }
        askSoon();
    });
    /* the room closed: the end card no longer says "still playing". 28 Dec 2026: and when this phone still has no result of theirs
       for the race on the score card (their app is from before 27 Dec and tells its result to the server only, or the last word
       was lost), the server is asked once, a moment later; sync() rewrites the line when the result is there */
    W.addEventListener('lowi:race-room', ev => { askSoon(); cardLine();
        try { if (ev && ev.detail && ev.detail.open === false && cardId) { const r = load().find(x => x.id === cardId); if (r && r.mine && !r.theirs && r.with.uid) setTimeout(() => { sync(true); }, 2500); } } catch (e) { } });
    /* the races table: at start, every two minutes while the app is in view (a race on another phone of the account, an answer) */
    setTimeout(() => sync(true), 10000); setInterval(() => { if (!D.hidden) sync(false); }, 120000);
    D.addEventListener('visibilitychange', () => { if (!D.hidden) sync(false); });
    W.addEventListener('lowi:lang', () => { paint(); if (ask) { ask.sig = ''; askShow(); } });
    /* a race link opened the app: its race is in the list and the page shows it (once the app is up) */
    try {
        /* ?race=open: the page itself (the race-time push, TICKETS.md LS-RIDE-RACE-SERVER, opens the app this way) */
        const e = C.fromSearch(W.location.search), plain = /[?&]race=open(&|$)/.test(W.location.search);
        if (e || plain) { const u = new URL(W.location.href); u.searchParams.delete('race'); W.history.replaceState(W.history.state, '', u.pathname + u.search + u.hash);
            if (e && e.k === 'l') save(C.apply(load(), e, null, false));
            if (plain || e) { const go = n => { if (typeof W.goTab === 'function' && !D.querySelector('#r2gate')) open(); else if (n > 0) setTimeout(() => go(n - 1), 1500); }; setTimeout(() => go(20), 2500); } }
    } catch (e) { }

    W.LowiRideRace = { open, close, note, ingest, owns, ask: () => (ask ? { id: ask.sig.split('|')[0], kind: ask.sig.split('|')[1], title: ask.el.querySelector('.ra-t').textContent, sub: ask.el.querySelector('.ra-s').textContent, button: ask.el.querySelector('.ra-go').textContent } : null), sync: () => sync(true), look: () => ({ open: S.open, rows: rows.length, races: load().map(r => ({ id: r.id, sid: r.sid || '', st: r.st, stage: C.stage(r), mine: r.mine, theirs: r.theirs, with: r.with.name })), canSend: canSend(), friends: friends().length, last: S.last }) };
})();
