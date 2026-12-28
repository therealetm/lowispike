/* move-finish-core.js: what finishing a Move session is worth, and the words of its finish celebration (MAYA-HANDOFF 0.37, Mon 26 Oct 2026).
   Emmanuel, 26 Oct: "This should be giving me the most points ever ... And then the animation should be grandiose."
   27 Dec 2026 (the amount changed; the celebration stays). Emmanuel: "the highest points should be posting a picture" and "since we
   can't really track them actually doing the stuff inside of the gym, we need to be cautious". A workout is paid by its timer, and a
   timer cannot see anybody move, so:
   - The reward: a session that really ran at least MIN_MIN minutes pays BASE + PER_MIN per minute, counting at most MAX_MIN minutes
     (no reward for overdoing it), for at most PER_DAY sessions a day (LowiHost.award perDay). 3 min = 53 XP, 5 = 55, 10 = 60,
     12 = 62, 20 = 70, 30 and more = 80. When the camera counted the movement (Mirror mode's deadlift with its camera on: the session
     carries cam and reps > 0) it pays CAM_X times that (106 to 160). Three workouts a day are at most 240 XP by the timer and 480 XP
     counted by the camera: never more than one picture in the Community (500, community-chat.js PHOTO_XP).
     Before (26 Oct to 27 Dec 2026): 150 + 5 a minute up to 60 minutes (165 to 450), "the biggest reward in the app".
   - Minutes are the time that really ran: the Move player's moved seconds (index.html loop(): paused time and skipped blocks never
     count; time while the screen was off counts up to the end of the plan), Mirror mode's and Kreuzheben's running time.
   - Never silently nothing: why(min, xp, complete) names the reason a session paid no XP ('short' = under MIN_MIN minutes,
     'cap' = today's PER_DAY rewards are collected) and none() says it in plain words; sum() explains the number that was paid.
   - The words: EN/DE/ES, the companion's own name (never a fixed name), three shuffled spoken lines per language (recorded voice,
     tools/app-voice/phrases.cjs reads SAY), none of them with a number or a name in it so every one has a clip.
   Pure: shared by move-finish.js, index.html's Move player, mirror-move.js, ranking.js and the tests through module.exports. */
(function (root) {
    'use strict';
    const BASE = 50, PER_MIN = 1, MIN_MIN = 3, MAX_MIN = 30, PER_DAY = 3, CAM_X = 2;
    const L = l => { l = String(l || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; };
    /* whole minutes from seconds that really ran (the Move player rounds the same way) */
    const minutesOf = sec => Math.max(0, Math.round((+sec || 0) / 60));
    /* XP for one finished session; 0 when it was too short to count. complete = the routine ran to its own end (Mirror mode,
       Kreuzheben, a Move player plan): then a real minute is enough, because a Kreuzheben session is only about 3 minutes and
       skipping a rest makes it shorter, and finishing it must never pay nothing again (MAYA-HANDOFF 0.37). */
    function counts(min, complete) { min = Math.floor(+min || 0); return min >= MIN_MIN || (!!complete && min >= 1); }
    /* cam = the camera counted the movement (not only the timer): CAM_X times the amount */
    function xpFor(min, complete, cam) {
        min = Math.floor(+min || 0);
        if (!counts(min, complete)) return 0;
        return (BASE + PER_MIN * Math.min(MAX_MIN, min)) * (cam ? CAM_X : 1);
    }
    /* the least and the most one paid workout gives (the Ranking's box reads these, so it cannot drift from the truth) */
    const range = cam => ({ min: xpFor(MIN_MIN, false, cam), max: xpFor(MAX_MIN, false, cam) });
    /* why a session paid nothing: '' (it paid), 'short' (too short to count), 'cap' (today's PER_DAY rewards are collected) */
    function why(min, xp, complete) { return +xp > 0 ? '' : counts(min, complete) ? 'cap' : 'short'; }
    /* the count-up: 0..1 eased (ease-out cubic) */
    const ease = p => { p = Math.max(0, Math.min(1, +p || 0)); return 1 - Math.pow(1 - p, 3); };
    const countAt = (ms, total, dur) => Math.round(ease((+ms || 0) / (dur || 1)) * (+total || 0));

    const TXT = {
        title: { en: 'Done!', de: 'Geschafft!', es: '¡Lo lograste!' },
        capTitle: { en: 'Done!', de: 'Geschafft!', es: '¡Hecho!' },
        min: { en: '{n} min moved', de: '{n} Min bewegt', es: '{n} min de movimiento' },
        min1: { en: '1 min moved', de: '1 Min bewegt', es: '1 min de movimiento' },
        xp: { en: 'XP', de: 'XP', es: 'XP' },
        /* 27 Dec 2026: the line under the number says where the number comes from (it said "The biggest reward in the app", which a
           picture in the Community is now). sumMax when more minutes ran than count; sumCam when the camera counted the movement. */
        sum: { en: '{b} XP for finishing + {p} XP for every minute', de: '{b} XP fürs Schaffen + {p} XP für jede Minute', es: '{b} XP por terminar + {p} XP por cada minuto' },
        sumMax: { en: '{b} XP for finishing + {p} XP for every minute, up to {m} minutes', de: '{b} XP fürs Schaffen + {p} XP für jede Minute, bis {m} Minuten', es: '{b} XP por terminar + {p} XP por cada minuto, hasta {m} minutos' },
        sumCam: { en: 'The camera counted your moves: double XP', de: 'Die Kamera hat mitgezählt: doppelte XP', es: 'La cámara contó tus movimientos: XP doble' },
        /* never silently nothing: the two reasons a workout pays no XP, in plain words (the done screens and the celebration) */
        capped: { en: 'No XP for this one: you already have today\'s {n} workout rewards. It still counts for your week.', de: 'Keine XP für dieses: Die {n} Trainings-Belohnungen für heute hast du schon. Es zählt trotzdem für deine Woche.', es: 'Sin XP esta vez: ya tienes las {n} recompensas de entreno de hoy. Igual cuenta para tu semana.' },
        short: { en: 'No XP this time: you moved under {n} minutes. A workout gives XP from {n} minutes.', de: 'Diesmal keine XP: Du hast dich weniger als {n} Minuten bewegt. Ab {n} Minuten gibt ein Training XP.', es: 'Esta vez sin XP: te moviste menos de {n} minutos. Un entreno da XP desde {n} minutos.' },
        glow: [
            { en: '{name} is glowing with you', de: '{name} leuchtet mit dir', es: '{name} brilla contigo' },
            { en: '{name} felt every minute of that', de: '{name} hat jede Minute mitgefühlt', es: '{name} sintió cada minuto' },
            { en: '{name} is doing a happy loop', de: '{name} dreht vor Freude eine Runde', es: '{name} da una vuelta de alegría' }
        ],
        /* 24 Dec 2026 (the rooms redesign): this card IS the done screen now, so its one button says Done and goes back to the room */
        more: { en: 'Done', de: 'Fertig', es: 'Listo' },
        dialog: { en: 'Session done', de: 'Einheit geschafft', es: 'Sesión hecha' },
        tap: { en: 'Tap anywhere to continue', de: 'Tippe irgendwo, um weiterzumachen', es: 'Toca en cualquier sitio para seguir' }
    };
    /* spoken by the companion (recorded clips; no numbers or names so every sentence has its clip) */
    const SAY = {
        en: ['You did it! That was the best move of your day.', 'Session done! I am glowing with you.', 'Look at you go! I felt every minute of that.'],
        de: ['Geschafft! Das war die beste Bewegung deines Tages.', 'Einheit geschafft! Ich leuchte mit dir.', 'Wow, schau dich an! Ich habe jede Minute mitgefühlt.'],
        es: ['¡Lo lograste! Fue el mejor movimiento de tu día.', '¡Sesión hecha! Estoy brillando contigo.', '¡Mírate! Sentí cada minuto.']
    };
    const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
    const t = (k, lang, o) => { const v = TXT[k]; return fill(v[L(lang)] || v.en, o); };
    /* where a paid number comes from, in one line */
    function sum(min, lang, cam) { return cam ? t('sumCam', lang) : t(Math.floor(+min || 0) > MAX_MIN ? 'sumMax' : 'sum', lang, { b: BASE, p: PER_MIN, m: MAX_MIN }); }
    /* why there is no XP, in plain words: reason = why()'s 'cap' or 'short'; '' when the session paid */
    function none(reason, lang) { return reason === 'cap' ? t('capped', lang, { n: PER_DAY }) : reason === 'short' ? t('short', lang, { n: MIN_MIN }) : ''; }
    /* everything the celebration shows, for one finish; pick (0..2) shuffles the companion line and the spoken line */
    function words(o) {
        o = o || {}; const lang = L(o.lang), n = Math.max(0, Math.floor(+o.min || 0)), xp = Math.max(0, Math.floor(+o.xp || 0));
        const pick = ((Math.floor(+o.pick || 0) % 3) + 3) % 3, name = String(o.name || '').trim();
        const ok = counts(n, o.complete);
        return {
            lang, xp, min: n, capped: !xp && ok,
            title: t(xp ? 'title' : 'capTitle', lang),
            minutes: n === 1 ? t('min1', lang) : t('min', lang, { n }),
            glow: name ? fill(TXT.glow[pick][lang], { name }) : '',
            note: xp ? sum(n, lang, !!o.cam) : none(why(n, xp, o.complete), lang),
            more: t('more', lang), dialog: t('dialog', lang), tap: t('tap', lang), xpWord: t('xp', lang),
            say: SAY[lang][pick]
        };
    }
    const api = { BASE, PER_MIN, MIN_MIN, MAX_MIN, PER_DAY, CAM_X, minutesOf, counts, xpFor, range, why, sum, none, ease, countAt, words, SAY, TXT, t, L };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiMoveFinishCore = api;
})(typeof window !== 'undefined' ? window : null);
