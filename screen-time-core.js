/* LOWiSPIKE screen time, pure core (16 Dec 2026, Emmanuel: "it tracks how long you've been on other apps ... and that affects your
   inner world and your companion too ... You figure out what the allowed time is to be on each app every day, and then figure out how
   much damage they get by ... how longer they exceed the time ... exactly at that point of our time it's damaging you ... at night,
   every time we stare at our phone ... that gives us like extra damage ... the mood as a clock, and then in that clock red spots").
   No DOM, no storage (tests/screen-time-20261216.test.cjs). screen-time.js draws it and keeps the store.

   What a web app can know: nothing about other apps. So a day is what the person typed in from the phone's own Screen Time page (or,
   later, what a reader took from a screenshot of it: fromReader), plus what this app saw itself: the minutes LOWiSPIKE was open in
   the night window (note()).

   THE RULES, written down:
   - Allowed minutes a day come from the app's kind (KINDS, each with its reason) until the person sets their own for that app.
     Talking and listening (music, audio, voice with an AI: his "freeing", eyes off the screen) and work tools have no limit.
   - Damage is the game's word: a score from 0 to 100, never a health measurement. Per app it only counts the minutes OVER the
     allowed time: over / 8 + 3 * (over / 45)^2, so it rises gently, then faster; at most APP_CAP for one app.
   - Night is one window for everybody: 23:00 to 06:00 local time (NIGHT). Every active stretch in it costs PICK for picking the
     phone up plus PER_MIN for each minute, at most NIGHT_CAP a night. "Phone-free night" is the longest stretch of the window
     without any known activity. It says nothing about sleep itself.
   - A day's damage is the apps plus last night, at most DAY_CAP. Mood: clear below HAZY, hazy below HEAVY, heavy from there.
   - The world (world-mood-core.js): damage adds a little haze (at most WORLD.haze of the storm scale, so one Move clears it), and
     a day with data whose night stayed phone-free for at least WORLD.freeMin brightens it a touch. Nothing else changes: no XP is
     paid or taken, no level moves, nothing is lost. */
(function (root) {
    'use strict';
    /* a lowi.* key that account-sync-core.js does not list: it stays on this phone (never in the cloud backup), like `health` */
    const KEY = 'lowi.screentime.v1', V = 1;
    const NIGHT = { start: 23 * 60, end: 6 * 60, len: 7 * 60 };
    const APP_CAP = 40, NIGHT_CAP = 40, DAY_CAP = 100, PICK = 2, PER_MIN = 0.4, HAZY = 10, HEAVY = 35;
    const WORLD = { haze: 0.3, per: 0.4, freeMin: 390, cushion: 0.05 };
    const KEEP_DAYS = 60, MAX_APPS = 24, MAX_MIN = 24 * 60, JOIN = 2;
    const KINDS = {
        svideo: { limit: 30, i: '🎞️', n: ['Short videos', 'Kurzvideos', 'Vídeos cortos'], why: ['Endless feeds are the hardest to put down.', 'Endlose Feeds lassen am schwersten los.', 'Los feeds sin fin son los más difíciles de soltar.'] },
        social: { limit: 30, i: '👥', n: ['Social', 'Soziale Medien', 'Redes sociales'], why: ['Half an hour is enough to catch up.', 'Eine halbe Stunde reicht zum Aufholen.', 'Media hora basta para ponerte al día.'] },
        games: { limit: 30, i: '🎮', n: ['Games', 'Spiele', 'Juegos'], why: ['A round or two, then eyes up.', 'Ein, zwei Runden, dann Augen hoch.', 'Una o dos partidas y arriba la vista.'] },
        video: { limit: 60, i: '🎬', n: ['Films and series', 'Filme und Serien', 'Pelis y series'], why: ['About one episode a day.', 'Etwa eine Folge am Tag.', 'Más o menos un capítulo al día.'] },
        browser: { limit: 45, i: '🌐', n: ['Browser', 'Browser', 'Navegador'], why: ['Look it up, then put it down.', 'Nachschauen, dann weglegen.', 'Búscalo y suéltalo.'] },
        chat: { limit: 60, i: '💬', n: ['Messages', 'Nachrichten', 'Mensajes'], why: ['Your people matter, so this gets more room.', 'Deine Leute zählen, darum mehr Raum.', 'Tu gente importa, por eso más margen.'] },
        voice: { limit: null, i: '🎧', n: ['Talking and listening', 'Sprechen und Hören', 'Hablar y escuchar'], why: ['Music, audio and talking to an AI: your eyes are free.', 'Musik, Audio und mit einer KI sprechen: deine Augen sind frei.', 'Música, audio y hablar con una IA: tus ojos están libres.'] },
        work: { limit: null, i: '🧰', n: ['Work and tools', 'Arbeit und Werkzeuge', 'Trabajo y herramientas'], why: ['Maps, bank, camera, work: no limit.', 'Karten, Bank, Kamera, Arbeit: kein Limit.', 'Mapas, banco, cámara, trabajo: sin límite.'] },
        other: { limit: 45, i: '📱', n: ['Other', 'Anderes', 'Otros'], why: ['A fair middle for everything else.', 'Eine faire Mitte für alles andere.', 'Un término medio para lo demás.'] }
    };
    const KIND_IDS = Object.keys(KINDS);
    /* a first guess of the kind from the app's name; the person can always change it */
    const GUESS = [
        [/tiktok|reels|shorts|snapchat|likee/, 'svideo'], [/instagram|facebook|threads|twitter|^x$|reddit|pinterest|linkedin|bluesky|mastodon|tumblr/, 'social'],
        [/game|spiel|juego|puzzle|candy|clash|roblox|minecraft|chess|schach|sudoku|wordle|pok[eé]mon/, 'games'], [/youtube|netflix|prime video|disney|twitch|mediathek|\btv\b|hbo|crunchyroll/, 'video'],
        [/safari|chrome|firefox|browser|edge|opera|duckduckgo/, 'browser'], [/whatsapp|telegram|signal|messag|nachricht|mensaje|imessage|discord|mail|slack|teams/, 'chat'],
        [/spotify|music|musik|m[uú]sica|podcast|audible|h[oö]rbuch|radio|voice|sprach|\bai\b|\bki\b|\bia\b|assistant|assistent|asistente|phone|telefon|tel[eé]fono|facetime/, 'voice'],
        [/maps|karten|mapas|bank|camera|kamera|c[aá]mara|calendar|kalender|notes|notizen|notas|docs|sheets|office|wallet|lowispike/, 'work']
    ];
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const r1 = x => Math.round(x * 10) / 10;
    const pad = n => (n < 10 ? '0' : '') + n;
    const isDay = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
    const dayKey = t => { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    const noon = k => { const p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0, 0); };
    const shift = (k, n) => { const d = noon(k); d.setDate(d.getDate() + n); return dayKey(d.getTime()); };
    const name = s => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);
    const appId = s => name(s).toLowerCase();
    const guessKind = s => { const n = appId(s); for (const g of GUESS) if (g[0].test(n)) return g[1]; return 'other'; };
    const mins = v => { const n = Math.round(+v); return n > 0 ? Math.min(MAX_MIN, n) : 0; };

    /* minutes in each of the 24 hours, from the hours the person marked: spread evenly, at most 60 in one hour */
    function spread(total, hours) {
        const hs = Array.from(new Set((Array.isArray(hours) ? hours : []).map(h => Math.floor(+h)).filter(h => h >= 0 && h < 24))).sort((a, b) => a - b);
        total = mins(total); if (!hs.length || !total) return null;
        const h = new Array(24).fill(0); let left = Math.min(total, hs.length * 60);
        hs.forEach((x, i) => { const part = Math.min(60, Math.round(left / (hs.length - i))); h[x] = part; left -= part; });
        return h;
    }
    function cleanHours(h, total) {
        if (!Array.isArray(h) || h.length !== 24) return null;
        const o = h.map(x => clamp(Math.round(+x) || 0, 0, 60)); const sum = o.reduce((a, x) => a + x, 0);
        return sum > 0 && sum <= total + 24 ? o : null;
    }
    function cleanApp(a) {
        if (!a || typeof a !== 'object') return null;
        const n = name(a.n), m = mins(a.m); if (!n || !m) return null;
        const o = { n, c: KINDS[a.c] ? a.c : guessKind(n), m }; const h = cleanHours(a.h, m); if (h) o.h = h;
        return o;
    }
    const cleanSpans = l => merge((Array.isArray(l) ? l : []).map(x => Array.isArray(x) ? [clamp(Math.round(+x[0]) || 0, 0, NIGHT.len), clamp(Math.round(+x[1]) || 0, 0, NIGHT.len)] : null).filter(x => x && x[1] > x[0]), JOIN);
    function blank() { return { v: V, limits: {}, days: {}, night: {} }; }
    /* whatever is in storage becomes a valid store; anything unknown is dropped; old days fall off */
    function clean(raw, now) {
        const s = blank(); if (!raw || typeof raw !== 'object') return s;
        const lim = raw.limits && typeof raw.limits === 'object' ? raw.limits : {};
        Object.keys(lim).slice(0, 200).forEach(k => { const id = appId(k), v = lim[k]; if (!id) return; if (v === null || v === -1) s.limits[id] = -1; else if (+v >= 0 && isFinite(+v)) s.limits[id] = clamp(Math.round(+v / 5) * 5, 0, 600); });
        const first = shift(dayKey(now), -KEEP_DAYS);
        const days = raw.days && typeof raw.days === 'object' ? raw.days : {};
        Object.keys(days).filter(k => isDay(k) && k >= first).forEach(k => {
            const seen = {}, apps = [];
            (Array.isArray(days[k] && days[k].apps) ? days[k].apps : []).forEach(a => { const c = cleanApp(a); if (c && !seen[appId(c.n)] && apps.length < MAX_APPS) { seen[appId(c.n)] = 1; apps.push(c); } });
            if (apps.length) s.days[k] = { apps, src: days[k].src === 'shot' ? 'shot' : 'manual' };
        });
        const night = raw.night && typeof raw.night === 'object' ? raw.night : {};
        Object.keys(night).filter(k => isDay(k) && k >= first).forEach(k => { const l = cleanSpans(night[k]); if (l.length) s.night[k] = l; });
        return s;
    }
    function merge(list, gap) {
        const l = list.slice().sort((a, b) => a[0] - b[0]), out = [];
        for (const x of l) { const p = out[out.length - 1]; if (p && x[0] <= p[1] + (gap || 0)) p[1] = Math.max(p[1], x[1]); else out.push([x[0], x[1]]); }
        return out;
    }

    /* ---------- limits and damage ---------- */
    function limitOf(store, app) {
        const id = appId(app && app.n), own = store && store.limits ? store.limits[id] : undefined;
        if (own === -1) return null; if (own >= 0) return own;
        const k = KINDS[app && app.c] || KINDS.other; return k.limit;
    }
    function setLimit(store, n, v) { const id = appId(n); if (!id) return store; if (v === undefined) delete store.limits[id]; else store.limits[id] = v === null ? -1 : clamp(Math.round(+v / 5) * 5, 0, 600); return store; }
    function overDamage(over) { over = Math.max(0, +over || 0); return over ? r1(Math.min(APP_CAP, over / 8 + 3 * Math.pow(over / 45, 2))) : 0; }
    /* the minute of the day an app went over its allowed time, when its hours are known (else null) */
    function crossAt(app, limit) {
        if (limit == null || !app || !app.h || app.m <= limit) return null;
        let used = 0;
        for (let h = 0; h < 24; h++) { const m = app.h[h]; if (!m) continue; if (used + m > limit) return h * 60 + Math.max(0, Math.min(59, Math.round((limit - used) / m * 60))); used += m; }
        return null;
    }

    /* ---------- the night ---------- */
    /* minutes since 23:00 for a moment inside the window, else -1; the night belongs to the day it ends on */
    function nightPos(ts) { const d = new Date(ts), m = d.getHours() * 60 + d.getMinutes(); return m >= NIGHT.start ? m - NIGHT.start : m < NIGHT.end ? m + 60 : -1; }
    function nightKey(ts) { const d = new Date(ts); return d.getHours() * 60 + d.getMinutes() >= NIGHT.start ? shift(dayKey(ts), 1) : dayKey(ts); }
    /* this app is open right now: if that is inside the night window, remember the minute. Returns true when the store changed. */
    function note(store, ts) {
        const p = nightPos(ts); if (p < 0) return false;
        const k = nightKey(ts), l = store.night[k] || [], last = l[l.length - 1];
        if (last && p >= last[0] && p < last[1]) return false;
        store.night[k] = merge(l.concat([[p, Math.min(NIGHT.len, p + 1)]]), JOIN);
        return true;
    }
    /* the known active stretches of the night that ends on `day`: this app's own minutes, and the hours marked for apps
       (23:00 of the day before, 00:00 to 06:00 of the day itself) */
    function spots(store, day) {
        let l = (store.night[day] || []).map(x => [x[0], x[1]]);
        const add = (d, hour, pos) => { const e = store.days[d]; if (!e) return; let m = 0; e.apps.forEach(a => { if (a.h) m += a.h[hour] || 0; }); m = Math.min(60, m); if (m > 0) l.push([pos, pos + m]); };
        add(shift(day, -1), 23, 0); for (let h = 0; h < 6; h++) add(day, h, 60 + h * 60);
        l = merge(l, JOIN);
        let left = NIGHT_CAP;
        return l.map(x => { const min = x[1] - x[0], raw = PICK + PER_MIN * min, dmg = r1(Math.max(0, Math.min(left, raw))); left = r1(left - dmg); return { s: x[0], e: x[1], min, dmg, from: (NIGHT.start + x[0]) % 1440, to: (NIGHT.start + x[1]) % 1440 }; });
    }
    function phoneFree(sp) { let best = 0, at = 0; for (const x of sp) { best = Math.max(best, x.s - at); at = Math.max(at, x.e); } return Math.max(best, NIGHT.len - at); }

    /* ---------- one day ---------- */
    function day(store, k) {
        const e = store.days[k], has = !!(e && e.apps.length);
        const apps = (has ? e.apps : []).map(a => { const limit = limitOf(store, a), over = limit == null ? 0 : Math.max(0, a.m - limit); return { id: appId(a.n), n: a.n, c: a.c, m: a.m, limit, over, dmg: overDamage(over), cross: crossAt(a, limit), h: a.h || null }; });
        apps.sort((a, b) => (b.dmg - a.dmg) || (b.m - a.m) || (a.n < b.n ? -1 : 1));
        const sp = spots(store, k), nightDmg = r1(sp.reduce((a, x) => a + x.dmg, 0)), appDmg = r1(apps.reduce((a, x) => a + x.dmg, 0));
        const damage = Math.round(Math.min(DAY_CAP, appDmg + nightDmg)), any = has || sp.length > 0;
        return { day: k, has, any, src: has ? e.src : '', apps, total: apps.reduce((a, x) => a + x.m, 0), appDmg, night: { spots: sp, dmg: nightDmg, free: phoneFree(sp) }, damage, score: 100 - damage,
            mood: !any ? 'none' : damage >= HEAVY ? 'heavy' : damage >= HAZY ? 'hazy' : 'clear', worst: apps.length && apps[0].dmg > 0 ? apps[0] : null };
    }
    function week(store, end) { const out = []; for (let i = 6; i >= 0; i--) { const k = shift(end, -i), d = day(store, k); out.push({ day: k, has: d.has, any: d.any, damage: d.damage, total: d.total, mood: d.mood, free: d.night.free }); } return out; }
    /* what the world gets: a little haze from today's damage, a little light after a phone-free night on a day with data */
    function world(store, now) {
        const d = day(store, dayKey(now));
        return { haze: Math.round(Math.min(WORLD.haze, d.damage / 100 * WORLD.per) * 1000) / 1000, lift: d.has && d.night.free >= WORLD.freeMin && d.damage < HAZY ? 1 : 0 };
    }

    /* ---------- writing ---------- */
    function putApp(store, k, app, was) {
        const c = cleanApp(app); if (!c || !isDay(k)) return false;
        const e = store.days[k] || (store.days[k] = { apps: [], src: 'manual' }), id = appId(c.n), old = was ? appId(was) : id;
        e.apps = e.apps.filter(a => appId(a.n) !== id && appId(a.n) !== old);
        if (e.apps.length >= MAX_APPS) return false;
        e.apps.push(c); return true;
    }
    function dropApp(store, k, n) { const e = store.days[k]; if (!e) return false; const id = appId(n), len = e.apps.length; e.apps = e.apps.filter(a => appId(a.n) !== id); if (!e.apps.length) delete store.days[k]; return e.apps.length !== len; }
    /* a reader's answer (a screenshot of the phone's Screen Time page) -> the apps of one day. The reader is plugged in by
       screen-time.js (READER); this only makes its answer safe. Shape: { apps: [{ name, minutes, kind?, hours? (24 numbers) }] } */
    function fromReader(j) {
        const seen = {}, out = [];
        (j && Array.isArray(j.apps) ? j.apps : []).forEach(a => { const c = cleanApp({ n: a && a.name, m: a && a.minutes, c: a && a.kind, h: a && a.hours }); if (c && !seen[appId(c.n)] && out.length < MAX_APPS) { seen[appId(c.n)] = 1; out.push(c); } });
        return out;
    }

    /* ---------- words ---------- */
    const li = lang => ({ en: 0, de: 1, es: 2 })[String(lang || 'en').slice(0, 2)] || 0;
    function dur(m, lang) { m = Math.max(0, Math.round(+m || 0)); const h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + pad(r) : '') : r + ' min'; }
    function clock(m) { m = ((Math.round(+m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
    const MOOD = { none: ['No data yet', 'Noch keine Daten', 'Aún sin datos'], clear: ['Clear day', 'Klarer Tag', 'Día despejado'], hazy: ['Hazy day', 'Diesiger Tag', 'Día brumoso'], heavy: ['Heavy day', 'Schwerer Tag', 'Día pesado'] };
    /* her one short line when the room opens: what she sees and one easy thing, never blame */
    const LINES = {
        none: [['Show me your day? Type in your top apps.', 'Zeigst du mir deinen Tag? Tipp deine Top-Apps ein.', '¿Me enseñas tu día? Escribe tus apps más usadas.']],
        free: [['A phone-free night. My water is so clear today!', 'Eine handyfreie Nacht. Mein Wasser ist heute so klar!', 'Una noche sin móvil. ¡Mi agua está tan clara hoy!'],
            ['You let the night be night. I feel light.', 'Du hast die Nacht Nacht sein lassen. Ich fühl mich leicht.', 'Dejaste que la noche fuera noche. Me siento ligera.']],
        clear: [['All inside your times. It is bright in here.', 'Alles in deinen Zeiten. Hier drin ist es hell.', 'Todo dentro de tus tiempos. Aquí dentro hay luz.'],
            ['An easy day for your eyes. I like it.', 'Ein leichter Tag für deine Augen. Mag ich.', 'Un día suave para tus ojos. Me gusta.']],
        hazy: [['A little haze in here. Look far out of a window for a minute?', 'Ein bisschen Dunst hier drin. Schaust du eine Minute weit aus dem Fenster?', 'Un poco de bruma aquí. ¿Miras lejos por la ventana un minuto?'],
            ['{app} ran a bit long. A short Move clears my water.', '{app} lief etwas lang. Eine kurze Bewegung klärt mein Wasser.', '{app} se alargó un poco. Un Movimiento corto aclara mi agua.']],
        heavy: [['My water is dim today. One short Move and it clears again.', 'Mein Wasser ist heute trüb. Eine kurze Bewegung und es klart wieder auf.', 'Mi agua está turbia hoy. Un Movimiento corto y se aclara.'],
            ['Long day on {app}. Put the phone down with me for five minutes?', 'Langer Tag mit {app}. Legst du das Handy fünf Minuten mit mir weg?', 'Día largo con {app}. ¿Dejas el móvil cinco minutos conmigo?']],
        night: [['You were up in the night. Tonight the phone sleeps outside the bed?', 'Du warst nachts wach. Schläft das Handy heute neben dem Bett statt drin?', 'Estuviste despierto de noche. ¿Hoy el móvil duerme fuera de la cama?']]
    };
    function line(d, lang, seed) {
        const k = !d || !d.any ? 'none' : d.night.spots.length && d.night.dmg >= d.appDmg ? 'night' : d.mood === 'clear' ? (d.has && d.night.free >= WORLD.freeMin ? 'free' : 'clear') : d.mood;
        const set = LINES[k].filter(x => d && d.worst ? true : x[0].indexOf('{app}') < 0), pick = set[Math.abs(Math.floor(+seed || 0)) % set.length];
        return pick[li(lang)].replace('{app}', d && d.worst ? d.worst.n : '');
    }

    const api = { KEY, V, NIGHT, KINDS, KIND_IDS, APP_CAP, NIGHT_CAP, DAY_CAP, PICK, PER_MIN, HAZY, HEAVY, WORLD, MAX_APPS, KEEP_DAYS, MOOD, LINES,
        dayKey, shift, noon, name, appId, guessKind, spread, blank, clean, limitOf, setLimit, overDamage, crossAt, nightPos, nightKey, note, spots, phoneFree, day, week, world,
        putApp, dropApp, fromReader, dur, clock, line, li };
    if (typeof module === 'object' && module.exports) module.exports = api;
    root.LowiScreenTimeCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
