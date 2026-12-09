/* LOWiSPIKE · race a friend on the stream ride: the rules (9 Dec 2026). Emmanuel: "at the finish line when the scoreboard opens I can
   tap on play with and then I can choose ... they get a notification in the world to race me at XYZ time ... then we set a date and
   then we race together."

   Pure: no DOM, no network. ride-race.js sends and reads the notes (world-notes.js: a private note from one member to another, shown
   in their world) and keeps the list on the phone.
   - A race is: the stream both ride (seed: the number it is made from), the time it opens (at, epoch ms, to the minute), and the
     friend ({ uid, name }). Its id is seed.at-in-minutes.uid.
   - What travels is one short code in a link at the end of a note: kind.seed.minutes[.score.stars], base 36.
     i = an invitation, a = "I'm in", n = "not this time", r = a result, l = a link anyone can open (a score to beat, no friend).
     The words before the link are plain sentences, so a phone with an older version of the app still shows something readable.
   - Each phone rides the same stream from the set time on (for two days) and sends its own result. Who caught more light wins; the
     same light: the faster time; else a tie. Results are what each phone says: a game between friends, not a ranking.
   Tested in tests/ride-race.test.cjs. */
(function (root) {
    'use strict';
    const BASE = 'https://therealetm.github.io/lowispike/', SEED = 7, OPEN_MS = 48 * 3600e3, KEEP = 20, KEEP_MS = 14 * 864e5, MIN = 60000;
    const KINDS = ['i', 'a', 'n', 'r', 'l'];
    const b36 = n => Math.max(0, Math.round(+n || 0)).toString(36), un = s => /^[0-9a-z]{1,9}$/.test(s || '') ? parseInt(s, 36) : NaN;
    /* { k, seed, at (ms), score?, st?, time? (s) } -> "i.7.xxxxx" */
    function code(o) {
        if (!o || KINDS.indexOf(o.k) < 0) return '';
        let c = o.k + '.' + b36(o.seed || SEED) + '.' + b36((+o.at || 0) / MIN);
        if (o.k === 'r' || o.k === 'l') c += '.' + b36(o.score) + '.' + b36(Math.min(3, o.st || 0)) + '.' + b36((+o.time || 0) * 10);
        return c;
    }
    function parse(c) {
        const p = String(c || '').trim().split('.'); if (KINDS.indexOf(p[0]) < 0 || p.length < 3) return null;
        const seed = un(p[1]), min = un(p[2]); if (!(seed >= 1 && seed < 2147483647) || !(min >= 0)) return null;
        const o = { k: p[0], seed, at: min * MIN };
        if (o.k === 'r' || o.k === 'l') { const s = un(p[3]), st = un(p[4]), t = un(p[5]); if (!(s >= 0) || s > 1e7) return null; o.score = s; o.st = st >= 0 ? Math.min(3, st) : 0; o.time = t >= 0 ? t / 10 : 0; }
        return o;
    }
    const link = c => BASE + '?race=' + c;
    /* a note's text -> { ev (the parsed code), plain (its words without the link) }, or null when it is no race note */
    function fromText(t) {
        t = String(t || ''); const m = t.match(/(?:https?:\/\/\S*)?[?&]race=([0-9a-z.]{5,60})\S*/i); if (!m) return null;
        const ev = parse(m[1].toLowerCase()); if (!ev) return null;
        return { ev, plain: t.replace(m[0], '').replace(/\s+/g, ' ').trim() };
    }
    function fromSearch(q) { const m = String(q || '').match(/[?&]race=([0-9a-z.]{5,60})/i); return m ? parse(m[1].toLowerCase()) : null; }
    const two = n => (n < 10 ? '0' : '') + n;
    /* "Sat 12 Dec, 18:00" in the phone's own time, short, the same pattern in every language */
    function when(at, lang, now) {
        const d = new Date(at), n = new Date(now == null ? Date.now() : now), day = x => Math.floor((x.getTime() - x.getTimezoneOffset() * MIN) / 864e5), dd = day(d) - day(n), hm = two(d.getHours()) + ':' + two(d.getMinutes());
        const L = { en: ['today', 'tomorrow'], de: ['heute', 'morgen'], es: ['hoy', 'mañana'] }[lang] || ['today', 'tomorrow'];
        if (dd === 0 || dd === 1) return L[dd] + ' ' + hm;
        let s = ''; try { s = d.toLocaleDateString(lang || 'en', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { s = d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
        return s + ', ' + hm;
    }
    /* the sentence that travels with the code. It names the time in the sender's words; the receiving phone shows its own (line()) */
    function words(k, lang, o) {
        o = o || {}; const w = o.when || '', s = o.score;
        const T = { en: { i: 'Race me on the stream ride, ' + w + '. Same stream for both of us.', a: 'I\'m in! We race ' + w + '.', n: 'Not this time. Ask me again another day.', r: 'I finished our race: ' + s + ' light.', l: 'Race me on the stream ride. My score to beat: ' + s + ' light.' },
            de: { i: 'Fahr mit mir um die Wette, ' + w + '. Derselbe Strom für uns beide.', a: 'Ich bin dabei! Wir fahren ' + w + '.', n: 'Diesmal nicht. Frag mich an einem anderen Tag.', r: 'Ich bin unser Rennen gefahren: ' + s + ' Licht.', l: 'Fahr mit mir um die Wette. Mein Ergebnis zum Schlagen: ' + s + ' Licht.' },
            es: { i: 'Haz una carrera conmigo por la corriente, ' + w + '. La misma corriente para los dos.', a: '¡Me apunto! Corremos ' + w + '.', n: 'Esta vez no. Pregúntame otro día.', r: 'Terminé nuestra carrera: ' + s + ' de luz.', l: 'Haz una carrera conmigo por la corriente. Mi resultado a batir: ' + s + ' de luz.' } };
        return (T[lang] || T.en)[k] || '';
    }
    const note = (k, lang, o) => words(k, lang, o) + ' ' + link(code(Object.assign({ k }, o)));

    /* ---------- the list on the phone ---------- */
    const idOf = (seed, at, uid) => (seed || SEED) + '.' + Math.round((+at || 0) / MIN) + '.' + (uid || 'link');
    const res = v => v && v.score >= 0 ? { score: Math.round(+v.score) || 0, st: Math.max(0, Math.min(3, Math.round(+v.st) || 0)), time: Math.max(0, +v.time || 0) } : null;
    function clean(list, now) {
        now = now == null ? Date.now() : now;
        const out = [], seen = {};
        (Array.isArray(list) ? list : []).forEach(r => {
            if (!r || typeof r !== 'object' || !(r.at >= 0) || !(r.seed >= 1)) return;
            const w = r.with && typeof r.with === 'object' ? { uid: String(r.with.uid || '').slice(0, 64), name: String(r.with.name || '').slice(0, 40) } : { uid: '', name: '' };
            const id = idOf(r.seed, r.at, w.uid); if (seen[id]) return; seen[id] = 1;
            if (now - r.at > KEEP_MS) return;
            const o = { id, seed: +r.seed, at: +r.at, with: w, st: ['sent', 'asked', 'on', 'no'].indexOf(r.st) >= 0 ? r.st : 'on', mine: res(r.mine), theirs: res(r.theirs), told: !!r.told, t: +r.t || 0 };
            if (UUID.test(String(r.sid || ''))) o.sid = String(r.sid).toLowerCase();   /* the race's row in public.ride_races (9 Dec 2026) */
            if (r.ans === 'yes' || r.ans === 'no') o.ans = r.ans;   /* an answer the server has not taken yet */
            out.push(o);
        });
        out.sort((a, b) => b.at - a.at || b.t - a.t);
        return out.slice(0, KEEP);
    }
    /* something happened to a race. e: { k, seed, at, score?, st?, time? } (a code), who: { uid, name } the friend, mine: true when
       this phone did it (I invited, I accepted, I finished), false when the friend's note said it. Doing it twice changes nothing. */
    function apply(list, e, who, mine, now) {
        now = now == null ? Date.now() : now; list = clean(list, now);
        if (!e || KINDS.indexOf(e.k) < 0) return list;
        const w = e.k === 'l' ? { uid: '', name: '' } : { uid: String((who && who.uid) || ''), name: String((who && who.name) || '').slice(0, 40) };
        if (e.k !== 'l' && !w.uid) return list;
        const id = idOf(e.seed, e.at, w.uid); let r = list.find(x => x.id === id);
        if (!r) {
            if (e.k === 'n' || (e.k === 'a' && !mine)) return list;   /* an answer to a race this phone does not know: nothing */
            r = { id, seed: e.seed, at: e.at, with: w, st: e.k === 'i' ? (mine ? 'sent' : 'asked') : 'on', mine: null, theirs: null, told: false, t: now }; list.push(r);
        }
        if (w.name) r.with.name = w.name;
        if (e.k === 'i') { if (!mine && r.st === 'sent') r.st = 'on'; /* we invited each other to the very same race: it is on */ }
        else if (e.k === 'a') { if (r.st !== 'no' || mine) r.st = 'on'; }
        else if (e.k === 'n') { if (!r.mine && !r.theirs) r.st = 'no'; }
        else if (e.k === 'r') { const v = res(e); if (mine) { if (!r.mine) r.mine = v; } else r.theirs = v; if (r.st !== 'no') r.st = 'on'; }
        else if (e.k === 'l') { if (mine && e.mineRes) { if (!r.mine) r.mine = res(e.mineRes); } else if (!r.theirs) r.theirs = res(e); r.st = 'on'; }
        return clean(list, now);
    }
    /* where a race stands now: asked (answer it), sent (waiting for their answer), no, wait (it is on, not time yet), go (ride now),
       mine (I rode, waiting for theirs), done, late (nobody rode in time) */
    function stage(r, now) {
        now = now == null ? Date.now() : now;
        if (!r) return ''; if (r.st === 'no') return 'no';
        if (r.mine && r.theirs) return 'done';
        const open = now >= r.at, over = now > r.at + OPEN_MS;
        if (r.st === 'asked') return over ? 'late' : 'asked';
        if (r.mine) return 'mine';
        if (over) return 'late';
        if (!r.with.uid) return 'go';   /* a link (a score to beat): ride it any time in its two days */
        if (r.st === 'sent') return open ? 'go' : 'sent';   /* the time has come: ride, even if they never answered */
        return open ? 'go' : 'wait';
    }
    /* ---------- the races on the server (public.ride_races, 9 Dec 2026, TICKETS.md LS-RIDE-RACE-SERVER) ----------
       The notes stay (an older phone still gets the words); the table adds the list on every phone of the account, the push when a
       race opens, and each result kept once. merge() lays the rows the server gives this account over the list on the phone:
       row: { id, from_uid, to_uid, seed, starts_at (ISO), status 'asked'|'on'|'no', from_score/stars/time, to_score/stars/time }.
       me: this account's uid; names(uid): a name the phone knows (the friend lists), or ''. The server wins for the state and for
       results it holds; a result the phone has and the server not yet is kept (sent again by ride-race.js). */
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    function rowRes(sc, st, tm) { return sc == null || !(+sc >= 0) ? null : res({ score: +sc, st: +st || 0, time: +tm || 0 }); }
    function merge(list, rows, me, names, now) {
        now = now == null ? Date.now() : now; list = clean(list, now);
        if (!me || !Array.isArray(rows)) return list;
        rows.forEach(w => {
            if (!w || !UUID.test(String(w.id || '')) || !(w.from_uid === me || w.to_uid === me) || w.from_uid === w.to_uid) return;
            const at = Math.round(new Date(w.starts_at).getTime() / MIN) * MIN, seed = +w.seed; if (!isFinite(at) || !(seed >= 1)) return;
            const sent = w.from_uid === me, other = String(sent ? w.to_uid : w.from_uid), id = idOf(seed, at, other);
            let r = list.find(x => x.id === id || x.sid === String(w.id).toLowerCase());
            if (!r) { if (now - at > KEEP_MS) return; r = { id, seed, at, with: { uid: other, name: '' }, st: '', mine: null, theirs: null, told: false, t: now }; list.push(r); }
            r.sid = String(w.id).toLowerCase();
            if (!r.with.name && names) { try { r.with.name = String(names(other) || '').slice(0, 40); } catch (e) { } }
            r.st = w.status === 'no' ? 'no' : w.status === 'on' ? 'on' : sent ? (r.st === 'on' ? 'on' : 'sent') : r.ans ? (r.ans === 'yes' ? 'on' : 'no') : (r.st === 'on' ? 'on' : 'asked');
            if (w.status !== 'asked') delete r.ans;
            const m = sent ? rowRes(w.from_score, w.from_stars, w.from_time) : rowRes(w.to_score, w.to_stars, w.to_time);
            const th = sent ? rowRes(w.to_score, w.to_stars, w.to_time) : rowRes(w.from_score, w.from_stars, w.from_time);
            if (m) r.mine = m; if (th) r.theirs = th;
        });
        return clean(list, now);
    }
    /* what this phone still owes the server for a race: 'answer' (it said I'm in / Not now before the row was known), 'result' (a
       result the row does not hold yet), or '' */
    function owe(r, row, me, now) {
        now = now == null ? Date.now() : now;
        if (!r || !row || !me) return '';
        const sent = row.from_uid === me;
        if (!sent && row.status === 'asked' && r.ans) return 'answer';
        if (r.mine && (sent ? row.from_score == null : row.to_score == null) && row.status !== 'no' && (sent || row.status === 'on') && now >= r.at && now <= r.at + OPEN_MS) return 'result';   /* the server takes a result from the start time on, for two days */
        return '';
    }
    /* the row an invitation writes (only these columns may be written: the rest starts at the server's defaults) */
    function row(to, seed, at) { return UUID.test(String(to || '')) && seed >= 1 && at > 0 ? { to_uid: String(to), seed: Math.round(seed), starts_at: new Date(at).toISOString() } : null; }
    function winner(a, b) {
        if (!a || !b) return ''; if (a.score !== b.score) return a.score > b.score ? 'me' : 'them';
        if (a.time > 0 && b.time > 0 && Math.abs(a.time - b.time) >= 0.1) return a.time < b.time ? 'me' : 'them';
        return 'tie';
    }
    /* three quick times to pick from, in the phone's own clock: in 10 minutes, this evening at 8 (tomorrow's when that is under an
       hour away), tomorrow at 6 in the evening */
    function slots(now) {
        now = now == null ? Date.now() : now; const r = t => Math.round(t / MIN) * MIN;
        const eve = new Date(now); eve.setHours(20, 0, 0, 0); if (eve.getTime() - now < 3600e3) eve.setDate(eve.getDate() + 1);
        const tom = new Date(now); tom.setDate(tom.getDate() + 1); tom.setHours(18, 0, 0, 0);
        return [{ id: 'soon', at: r(now + 10 * MIN) }, { id: 'eve', at: eve.getTime() }, { id: 'tom', at: tom.getTime() }];
    }
    /* a time typed into the page's own field ("2026-12-12T18:00"): ms, or 0 when it is not a time or already over */
    function typed(v, now) { const t = new Date(String(v || '')).getTime(); now = now == null ? Date.now() : now; return isFinite(t) && t > now - MIN && t < now + 60 * 864e5 ? Math.round(t / MIN) * MIN : 0; }
    /* who can be asked: your friends first (the Friends list, LowiCellRoom.friends()), then everyone else the Community knows
       (LowiCellRoom.people(): real members only). Never yourself, a bot, a test account or someone you blocked; one row per person.
       Rows may say n/name and c/color (the two lists use the short keys). -> [{ uid, name, color, friend }] */
    function friends(mine, people, bots, blocked) {
        const b = {}; (bots || []).forEach(x => { if (x && x.uid) b[x.uid] = 1; });
        const seen = {}, out = [];
        const take = (p, fr) => {
            if (!p || !p.uid || p.me || p.bot || p.test || b[p.uid] || seen[p.uid]) return;
            const name = String(p.name || p.n || '').trim(); if (!name || (blocked && blocked(p.uid))) return;
            seen[p.uid] = 1; out.push({ uid: String(p.uid), name: name.slice(0, 40), color: String(p.color || p.c || ''), friend: fr });
        };
        (mine || []).forEach(p => take(p, true)); (people || []).forEach(p => take(p, false));
        const by = (x, y) => x.name.localeCompare(y.name);
        return out.filter(x => x.friend).sort(by).concat(out.filter(x => !x.friend).sort(by)).slice(0, 80);
    }
    const api = { BASE, SEED, OPEN_MS, UUID, merge, owe, row, code, parse, link, fromText, fromSearch, when, words, note, idOf, clean, apply, stage, winner, slots, typed, friends };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiRideRaceCore = api;
})(typeof window !== 'undefined' ? window : null);
