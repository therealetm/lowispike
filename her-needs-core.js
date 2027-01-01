/* LOWiSPIKE her needs (19 Dec 2026, the owner: "The game companion is obviously like the Tamagotchi. We need to make it more severe
   for people who have not used it for a while ... literally your companion dies. And then you have to rebirth another one, which will
   look a bit different ... the stuff in your cave rottens ... they have to bury the companion and clean the cave, and then promise to
   take care of the next one before it's birthed by signing ... It needs pictures to survive. It eats the pictures ... you have to fill
   your fridge, or else the companion gets weak ... You have to move, or else the companion gets sick."; 17 Dec: "if someone hasn't
   logged into their app for like a week ... their companion then is dying").

   This decision overrides two older rules for this feature only (DECISIONS.md, 19 Dec 2026): "Wilting is gentle and reversible ...
   never punishment" and "Stages never regress".

   Pure rules, no DOM, an injectable clock (every function takes `now`). her-needs.js applies them.
   - Two needs, each a function of the time since the last real, completed action of its kind (days = whole 24 h spans):
       fed    a food picture (a meal logged with its photo)                 < 2 fine, from 2 hungry, from 4 starving
       well   movement (a finished Move, steps, a walk)                     < 4 fine, from 4 unwell, from 7 sick
       (strong, the kitchen filled, was the third one until 1 Jan 2027: the fridge left the app, so nobody can be asked to fill it)
     One real action of that kind sets it back to fine.
   - Life: only from Level 2 on. No real action of ANY kind (a meal, a scan, the kitchen, a Move, anything that completes) for
     7 days: dying. 14 days: dead. Opening the app is not care. A Level 1 companion never dies.
   - Time inside the app is never counted against the person: the seconds the app was open and in view since the last action are
     taken off the time that counts (`inside`).
   - Fair start: nothing counts from before the day this rule reached the phone (`start`) or before she was born (`born`).
   - Death is kept (`dead`), so a late action cannot undo it: she is buried, the cave is cleaned, the person signs a promise, and a new
     companion is born at Level 1 with the next generation number. The XP ledger is never deleted: a `rebirth` entry (amt 0) marks
     the moment, and her XP counts from there.
   Tests: tests/her-needs-20261219.test.cjs. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiHerNeedsCore = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
    'use strict';
    const KEY = 'lowispike.her.v1', DAY = 864e5;
    /* days since the last action of that kind: [from this many she feels it, from this many it is serious] */
    const T = { fed: [2, 4], well: [4, 7], strong: [10, 14], dying: 7, dead: 14, fade: 5, minLevel: 2 };
    const KINDS = ['fed', 'well'];   /* 1 Jan 2027: a filled kitchen is no need any more (the fridge left the app); what was put away before still counts as being cared for (last().any) */
    const GEN_STEP = 7919, PAST_MAX = 12, SIG_MAX = 900;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const num = v => { v = +v; return isFinite(v) && v > 0 ? v : 0; };

    /* ---------- what counts ---------- */
    const isPic = p => typeof p === 'string' ? p.length > 0 : !!p;
    /* a meal entry: 'fed' when it came with its picture */
    function logKinds(l) {
        const out = { any: true };
        if (!l) return {};
        if (isPic(l.photo) || String(l.via || '') === 'photo') out.fed = true;
        return out;
    }
    /* an XP ledger entry: only completed actions are in the ledger with amt > 0 (taps and navigation pay nothing, AGENTS.md) */
    const MOVE = /move|walk|workout|steps|dance|yoga|stretch|bewegung|mirror/;
    function ledgerKinds(e) {
        if (!e || !(+e.amt > 0)) return {};
        const src = String(e.src || ''), id = String(e.eventId || ''), txt = (src + ' ' + (e.label || '')).toLowerCase();
        const out = { any: true };
        if (/^macro-goal/.test(src) || /^meal/.test(src) || /^meal:|^plan-meal:/.test(id)) return out;
        if (MOVE.test(txt)) out.well = true;
        return out;
    }
    /* the newest time of each kind. o: { logs, ledger, kitchen: [{at}] or [ms], seen: {fed, well, strong, any} (times this phone
       saw the action happen, so a backdated meal still feeds her today) } */
    function last(o) {
        o = o || {};
        const out = { fed: 0, well: 0, strong: 0, any: 0 };
        const put = (k, t) => { t = num(t); if (t > out[k]) out[k] = t; };
        (Array.isArray(o.logs) ? o.logs : []).forEach(l => { const k = logKinds(l), t = l && l.ts; if (k.any) put('any', t); if (k.fed) put('fed', t); });
        (Array.isArray(o.ledger) ? o.ledger : []).forEach(e => { const k = ledgerKinds(e), t = e && e.ts; if (k.any) put('any', t); if (k.well) put('well', t); });
        (Array.isArray(o.kitchen) ? o.kitchen : []).forEach(i => { const t = typeof i === 'number' ? i : i && i.at; put('strong', t); put('any', t); });
        const s = o.seen || {};
        ['fed', 'well', 'strong', 'any'].forEach(k => put(k, s[k]));
        ['fed', 'well', 'strong'].forEach(k => put('any', out[k]));
        return out;
    }
    /* whole days that count since `t`: nothing before `base` counts, nothing in the future, and the time spent inside the app is taken off */
    function daysSince(t, now, base, inside) {
        const from = Math.max(num(t), num(base));
        if (!from) return 0;
        return Math.max(0, Math.floor((num(now) - from - num(inside)) / DAY));
    }
    const levelOf = (d, th) => d >= th[1] ? 2 : d >= th[0] ? 1 : 0;
    const NAMES = { fed: ['fine', 'hungry', 'starving'], well: ['fine', 'unwell', 'sick'], strong: ['fine', 'weak', 'veryweak'] };
    /* the whole reading. o: { last, now, base, inside: {fed, well, strong, any} ms, level (her level, 1..25), dead (kept death) }
       -> { fed, well, strong: { lv 0..2, days, name }, life: 'ok' | 'dying' | 'dead', days (since any action), worst: kind or '',
            state: one word for the page (dead, dying, starving, sick, veryweak, hungry, unwell, weak, fine), body } */
    function read(o) {
        o = o || {};
        const L = o.last || {}, now = num(o.now), base = num(o.base), ins = o.inside || {}, lvl = Math.max(1, +o.level | 0 || 1);
        const r = {};
        r.strong = { lv: 0, days: 0, name: 'fine' };
        KINDS.forEach(k => { const d = daysSince(L[k], now, base, ins[k]), lv = levelOf(d, T[k]); r[k] = { lv, days: d, name: NAMES[k][lv] }; });
        r.days = daysSince(L.any, now, base, ins.any);
        r.level = lvl;
        r.mortal = lvl >= T.minLevel;
        r.life = o.dead ? 'dead' : r.mortal && r.days >= T.dead ? 'dead' : r.mortal && r.days >= T.dying ? 'dying' : 'ok';
        r.fading = r.mortal && r.life !== 'dead' && r.days >= T.fade;
        /* the need that weighs most: the most serious one; between equals food, then movement */
        r.worst = ''; let w = 0; KINDS.forEach(k => { if (r[k].lv > w) { w = r[k].lv; r.worst = k; } });
        r.state = r.life !== 'ok' ? r.life : r.worst ? r[r.worst].name : 'fine';
        r.body = body(r);
        return r;
    }
    /* how it shows in her body, all 0..1: dim (her light), slow (her strokes), low (she keeps to the floor), sleepy (heavy eyes),
       still (no movement at all), grey (her colour is gone) */
    function body(r) {
        const b = { dim: 0, slow: 0, low: 0, sleepy: 0, still: 0, grey: 0 };
        if (!r) return b;
        if (r.life === 'dead') return { dim: 1, slow: 1, low: 1, sleepy: 1, still: 1, grey: 1 };
        if (r.fed && r.fed.lv) { b.dim = Math.max(b.dim, r.fed.lv === 2 ? 0.6 : 0.3); b.slow = Math.max(b.slow, r.fed.lv === 2 ? 0.45 : 0.2); }
        if (r.well && r.well.lv) { b.slow = Math.max(b.slow, r.well.lv === 2 ? 0.7 : 0.4); b.dim = Math.max(b.dim, r.well.lv === 2 ? 0.3 : 0.1); b.sleepy = Math.max(b.sleepy, r.well.lv === 2 ? 1 : 0); }
        if (r.strong && r.strong.lv) { b.slow = Math.max(b.slow, r.strong.lv === 2 ? 0.55 : 0.3); b.low = Math.max(b.low, r.strong.lv === 2 ? 0.6 : 0); b.dim = Math.max(b.dim, r.strong.lv === 2 ? 0.25 : 0.1); }
        if (r.life === 'dying') { b.dim = 0.85; b.slow = 0.85; b.low = 1; b.sleepy = 1; }
        return b;
    }

    /* ---------- the kept state (lowispike.her.v1, synced with the account like every lowispike.* key) ---------- */
    function blank() { return { v: 1, gen: 0, start: 0, born: 0, xp0: 0, led0: 0, dead: null, rite: 0, mark: null, past: [] }; }
    const txt = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>&"`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    function cleanSig(s) { s = String(s == null ? '' : s); return /^[0-9 ,|]*$/.test(s) ? s.slice(0, SIG_MAX) : ''; }
    function grave(g) {
        if (!g || typeof g !== 'object') return null;
        const o = { id: /^g\d{1,4}$/.test(g.id) ? g.id : '', name: txt(g.name, 24), lv: clamp(+g.lv | 0 || 1, 1, 25), from: num(g.from), to: num(g.to), sig: cleanSig(g.sig) };
        return o.id && o.to ? o : null;
    }
    function parse(raw) {
        const st = blank(); let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
        if (!o || typeof o !== 'object') return st;
        st.gen = clamp(Math.floor(num(o.gen)), 0, 9999); st.start = num(o.start); st.born = num(o.born); st.xp0 = num(o.xp0); st.led0 = num(o.led0);
        if (o.dead && typeof o.dead === 'object' && num(o.dead.at)) st.dead = { at: num(o.dead.at), name: txt(o.dead.name, 24), lv: clamp(+o.dead.lv | 0 || 1, 1, 25), from: num(o.dead.from), gen: clamp(Math.floor(num(o.dead.gen)), 0, 9999) };
        /* a death recorded for an earlier generation is over (another phone already held the rite) */
        if (st.dead && st.dead.gen < st.gen) st.dead = null;
        st.rite = st.dead ? clamp(+o.rite | 0, 0, 3) : 0;
        st.mark = grave(o.mark);
        const seen = {}; (Array.isArray(o.past) ? o.past : []).forEach(g => { const c = grave(g); if (c && !seen[c.id]) { seen[c.id] = 1; st.past.push(c); } });
        st.past.sort((a, b) => a.to - b.to); if (st.past.length > PAST_MAX) st.past = st.past.slice(-PAST_MAX);
        return st;
    }
    /* nothing counts from before this moment */
    function baseOf(st) { return Math.max(num(st && st.start), num(st && st.born)); }
    /* she died: kept once, with who she was. o: { now, name, lv, from (when she was born), at (the moment she died) } */
    function die(st, o) {
        st = parse(st); if (st.dead) return st; o = o || {};
        st.dead = { at: num(o.at) || num(o.now), name: txt(o.name, 24), lv: clamp(+o.lv | 0 || 1, 1, 25), from: num(o.from), gen: st.gen }; st.rite = 0;
        return st;
    }
    /* the moment she died: 14 counted days after the last action */
    function deathAt(lastAny, base, inside) { const from = Math.max(num(lastAny), num(base)); return from ? from + T.dead * DAY + num(inside) : 0; }
    /* the steps of the return: 0 she lies there, 1 buried (the cave is still rotten), 2 the cave is clean (the promise), 3 signed (birth) */
    function step(st, n) { st = parse(st); if (!st.dead) return st; st.rite = clamp(Math.max(st.rite, n | 0), 0, 3); return st; }
    function bury(st) {
        st = parse(st); if (!st.dead) return st;
        st.mark = { id: 'g' + st.dead.gen, name: st.dead.name, lv: st.dead.lv, from: st.dead.from, to: st.dead.at, sig: '' };
        st.rite = Math.max(st.rite, 1); return st;
    }
    /* the promise is signed and the next one is born. o: { now, sig, xp (her XP as she died), led (the ledger's sum then) }
       -> { st, entry (the ledger's rebirth marker), gone (the one who is now in "Before her") } or null */
    function rebirth(st, o) {
        st = parse(st); o = o || {}; if (!st.dead) return null;
        const now = num(o.now), d = st.dead, sig = cleanSig(o.sig);
        const gone = { id: 'g' + d.gen, name: d.name, lv: d.lv, from: d.from, to: d.at, sig };
        st.past = st.past.filter(g => g.id !== gone.id).concat(gone).slice(-PAST_MAX);
        st.mark = gone; st.gen = d.gen + 1; st.born = now; st.xp0 = num(o.xp); st.led0 = num(o.led); st.dead = null; st.rite = 0;
        const entry = { ts: now, day: dayKey(now), amt: 0, label: 'Rebirth', src: 'rebirth', eventId: 'rebirth:' + st.gen, base: num(o.xp), led: num(o.led), gen: st.gen };
        return { st, entry, gone };
    }
    const pad = n => String(n).padStart(2, '0');
    function dayKey(t) { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

    /* ---------- XP after a rebirth (the ledger stays the one source of truth) ---------- */
    const ledgerSum = led => (Array.isArray(led) ? led : []).reduce((s, e) => s + (e && +e.amt > 0 ? +e.amt : 0), 0);
    function marker(led) { let m = null; (Array.isArray(led) ? led : []).forEach(e => { if (e && e.src === 'rebirth' && num(e.ts) && (!m || e.ts > m.ts)) m = e; }); return m; }
    /* her XP since the newest rebirth marker, or null when there is none */
    function xpSince(led) {
        const m = marker(led); if (!m) return null;
        return (Array.isArray(led) ? led : []).reduce((s, e) => s + (e && e !== m && +e.amt > 0 && num(e.ts) >= m.ts ? +e.amt : 0), 0);
    }
    /* what S.xp must be on a phone that has not applied the rebirth yet (another phone held the rite): never more than what was
       earned since the marker. Without a marker nothing changes. */
    function reconcile(xp, led) { const s = xpSince(led); return s == null ? Math.max(0, +xp || 0) : Math.min(Math.max(0, +xp || 0), s); }

    /* ---------- the next one looks a bit different ---------- */
    /* the seed of her look (companion.js seed()) for this generation: generation 0 is the seed itself, so everyone alive today
       keeps exactly the look they have */
    function variantSeed(seed, gen) { seed = Math.abs(+seed | 0) % 65536; gen = Math.max(0, +gen | 0); return gen ? (seed + gen * GEN_STEP) % 65536 : seed; }

    /* ---------- the signature: finger strokes kept as small whole numbers on a 300 x 90 sheet ---------- */
    const SIG = { W: 300, H: 90, MIN: 60 };
    /* strokes: [[[x, y], ...], ...] in the sheet's own 0..W / 0..H -> "x,y x,y|x,y ..." */
    function sigPack(strokes) {
        const out = [];
        (Array.isArray(strokes) ? strokes : []).forEach(s => {
            const pts = []; let px = -99, py = -99;
            (Array.isArray(s) ? s : []).forEach(p => { const x = clamp(Math.round(+p[0] || 0), 0, SIG.W), y = clamp(Math.round(+p[1] || 0), 0, SIG.H); if (Math.abs(x - px) + Math.abs(y - py) >= 3 || !pts.length) { pts.push(x + ',' + y); px = x; py = y; } });
            if (pts.length) out.push(pts.join(' '));
        });
        let str = out.join('|');
        while (str.length > SIG_MAX) { const cut = Math.max(str.lastIndexOf(' '), str.lastIndexOf('|')); if (cut <= 0) { str = ''; break; } str = str.slice(0, cut); }
        return str;
    }
    function sigStrokes(str) {
        return cleanSig(str).split('|').map(s => s.trim().split(/\s+/).map(p => p.split(',').map(Number)).filter(p => p.length === 2 && isFinite(p[0]) && isFinite(p[1]))).filter(s => s.length);
    }
    /* how long the line is: a signature is a real stroke, not a dot */
    function sigLength(str) { let n = 0; sigStrokes(str).forEach(s => { for (let i = 1; i < s.length; i++) n += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); }); return n; }
    function sigOk(str) { return sigLength(str) >= SIG.MIN; }
    /* an SVG path for it (viewBox 0 0 300 90) */
    function sigPath(str) { return sigStrokes(str).map(s => s.length === 1 ? 'M' + s[0][0] + ' ' + s[0][1] + 'l.1 0' : 'M' + s.map(p => p[0] + ' ' + p[1]).join('L')).join(''); }

    /* ---------- where the marker stands in her home (the same ground as her garden) ---------- */
    const MARK = { x: -0.95, z: -6.2, h: 0.66, EYE: 1.6 };
    function project(x, h, z, v) {
        if (!v || !(v.tanY > 0)) return null;
        const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), eo = v.eo || [0, 0, 0];
        const F = [sy * cp, sp, -cy * cp], R = [cy, 0, sy], U = [-sy * sp, cp, cy * sp];
        const qx = x - eo[0], qy = -MARK.EYE + h - eo[1], qz = z - eo[2], f = qx * F[0] + qy * F[1] + qz * F[2];
        if (!(f > 0.35)) return null;
        return { nx: (qx * R[0] + qz * R[2]) / f / v.tanX, ny: (qx * U[0] + qy * U[1] + qz * U[2]) / f / v.tanY, f };
    }

    /* ---------- her words (EN / DE / ES): worried about YOU, honest about herself; no shame, no health claim ----------
       1 Jan 2027 (the owner, as a new member: "the text is very bad ... [the companion] is like a Tamagotchi ... more like a Digimon ... It eats
       pictures ... it shouldn't be a show me ... Imagine a cat or a dog being able to talk, cats, all they want is food"): a small animal
       that can talk. It wants food and says so, it notices humans, and it never says that somebody is back or was missed: on the first
       day that is not true. DECISIONS.md "The companion is an animal that eats pictures". */
    const TX = {
        en: {
            fresh: ['Human. I live in here.', 'I eat pictures of food.', 'Feed me and I grow.', 'I am hungry.'],
            fine: ['I am strong today.', 'Human. What is in the pan?', 'I am thinking about cheese.', 'Tap me. Then feed me.'],
            taste: ['I still taste it: {dish}.', '{dish}. That was good.'],
            morning: ['I am awake. Where is breakfast?', 'Human. Eggs, please.'],
            evening: ['I am sleepy. And a bit hungry.', 'It is late. I will sleep soon.'],
            hungry: ['Human, feed me.', 'I am hungry.', 'I need energy. Real food, please.'],
            starving: ['Human. I am starving.', 'I am weak. Feed me something good.'],
            unwell: ['I am stiff. Come, we move.', 'Human. My legs need a workout.'],
            sick: ['I feel weak. Moving would help me.', 'A short workout. For me. Please.'],
            dying: ['Human, feed me. I am so weak.', 'One food picture wakes me up.', 'Please stay a moment.'],
            ate: ['Devoured. That was good.', 'Mmm. Now I am full.', 'I liked that one. More of it.'],
            moved: ['That felt good. Now food.', 'I am strong again.'],
            gone: '{name} did not make it.', waited: 'She waited for you.',
            bury: 'Touch her to lay her to rest.', buryA: 'Lay {name} to rest', rest: 'Rest well, {name}.',
            clean: 'Wipe her cave clean.', cleanA: 'Wipe this spot clean',
            promiseT: 'Your promise', promise: 'I will take care of the next one.', sign: 'Sign with your finger', signA: 'Sign here with your finger',
            again: 'Sign again', keep: 'Keep my promise', born: '{name} is here.', born2: 'Level 1. She needs you.',
            mark: '{name}, {from} to {to}', before: 'Before her', row: '{name} \u00b7 Level {lv} \u00b7 {from} \u2013 {to}',
            fadeN: 'I am fading. Are you okay? Come and see me.', goneN: 'It got very quiet here. Come back when you can.'
        },
        de: {
            fresh: ['Mensch. Ich wohne hier drin.', 'Ich fresse Essensfotos.', 'Füttere mich und ich wachse.', 'Ich habe Hunger.'],
            fine: ['Ich bin heute stark.', 'Mensch. Was ist in der Pfanne?', 'Ich denke gerade an Käse.', 'Tipp mich an. Dann füttere mich.'],
            taste: ['Ich schmecke es noch: {dish}.', '{dish}. Das war lecker.'],
            morning: ['Ich bin wach. Wo ist mein Frühstück?', 'Mensch. Eier, bitte.'],
            evening: ['Ich bin müde. Und etwas hungrig.', 'Es ist spät. Ich schlafe bald.'],
            hungry: ['Mensch, füttere mich.', 'Ich habe Hunger.', 'Ich brauche Kraft. Richtiges Essen, bitte.'],
            starving: ['Mensch. Ich verhungere.', 'Ich bin schwach. Gib mir was Gutes.'],
            unwell: ['Ich bin steif. Komm, wir bewegen uns.', 'Mensch. Ich brauche ein Training.'],
            sick: ['Ich fühle mich schwach. Bewegung würde mir helfen.', 'Ein kurzes Training. Für mich. Bitte.'],
            dying: ['Mensch, füttere mich. Ich bin so schwach.', 'Ein Essensfoto weckt mich auf.', 'Bleib bitte kurz bei mir.'],
            ate: ['Verschlungen. Das war gut.', 'Mmm. Jetzt bin ich satt.', 'Das mochte ich. Mehr davon.'],
            moved: ['Das hat gutgetan. Jetzt Essen.', 'Ich bin wieder stark.'],
            gone: '{name} hat es nicht geschafft.', waited: 'Sie hat auf dich gewartet.',
            bury: 'Ber\u00fchre sie, um sie zur Ruhe zu legen.', buryA: '{name} zur Ruhe legen', rest: 'Ruhe sanft, {name}.',
            clean: 'Wisch ihre H\u00f6hle sauber.', cleanA: 'Diese Stelle sauber wischen',
            promiseT: 'Dein Versprechen', promise: 'Ich werde mich um die N\u00e4chste k\u00fcmmern.', sign: 'Unterschreibe mit dem Finger', signA: 'Hier mit dem Finger unterschreiben',
            again: 'Neu unterschreiben', keep: 'Mein Versprechen halten', born: '{name} ist da.', born2: 'Level 1. Sie braucht dich.',
            mark: '{name}, {from} bis {to}', before: 'Vor ihr', row: '{name} \u00b7 Level {lv} \u00b7 {from} \u2013 {to}',
            fadeN: 'Ich werde schw\u00e4cher. Geht\u2019s dir gut? Komm mich besuchen.', goneN: 'Hier ist es sehr still geworden. Komm zur\u00fcck, wenn du kannst.'
        },
        es: {
            fresh: ['Humano. Vivo aquí dentro.', 'Como fotos de comida.', 'Dame de comer y crezco.', 'Tengo hambre.'],
            fine: ['Hoy tengo mucha fuerza.', 'Humano. ¿Qué hay en la sartén?', 'Estoy pensando en queso.', 'Tócame. Y luego dame comida.'],
            taste: ['Todavía noto el sabor: {dish}.', '{dish}. Qué rico.'],
            morning: ['Ya no duermo. ¿Y mi desayuno?', 'Humano. Huevos, por favor.'],
            evening: ['Tengo sueño. Y algo de hambre.', 'Es tarde. Pronto me duermo.'],
            hungry: ['Humano, dame de comer.', 'Tengo hambre.', 'Necesito energía. Comida de verdad, por favor.'],
            starving: ['Humano. Me muero de hambre.', 'Estoy débil. Dame algo bueno.'],
            unwell: ['Noto el cuerpo rígido. Ven, nos movemos.', 'Humano. Necesito ejercicio.'],
            sick: ['Me siento débil. Moverme me ayudaría.', 'Un ejercicio corto. Por mí. Por favor.'],
            dying: ['Humano, dame de comer. Estoy muy débil.', 'Una foto de comida me despierta.', 'Quédate un momento, por favor.'],
            ate: ['Devorado. Qué rico.', 'Mmm. Ya no tengo hambre.', 'Esa me gustó. Quiero más.'],
            moved: ['Qué bien me ha sentado. Ahora comida.', 'Vuelvo a tener fuerza.'],
            gone: '{name} no lo logr\u00f3.', waited: 'Te estuvo esperando.',
            bury: 'T\u00f3cala para darle descanso.', buryA: 'Dar descanso a {name}', rest: 'Descansa, {name}.',
            clean: 'Limpia su cueva.', cleanA: 'Limpiar esta mancha',
            promiseT: 'Tu promesa', promise: 'Cuidar\u00e9 de la siguiente.', sign: 'Firma con el dedo', signA: 'Firma aqu\u00ed con el dedo',
            again: 'Firmar otra vez', keep: 'Cumplir mi promesa', born: '{name} est\u00e1 aqu\u00ed.', born2: 'Nivel 1. Te necesita.',
            mark: '{name}, del {from} al {to}', before: 'Antes de ella', row: '{name} \u00b7 Nivel {lv} \u00b7 {from} \u2013 {to}',
            fadeN: 'Me estoy apagando. \u00bfEst\u00e1s bien? Ven a verme.', goneN: 'Aqu\u00ed se qued\u00f3 todo muy callado. Vuelve cuando puedas.'
        }
    };
    const LANGS = ['en', 'de', 'es'];
    const langOf = l => { l = String(l || 'en').slice(0, 2).toLowerCase(); return LANGS.indexOf(l) >= 0 ? l : 'en'; };
    function t(key, lang, o) { const L = TX[langOf(lang)], v = L[key] != null ? L[key] : TX.en[key]; return typeof v === 'string' ? v.replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : '')) : v; }
    /* 1 Jan 2027 (COMPANION.md): what she says when nothing is missing comes from what is true now. o: { now, ate: { name, at } (the last
       food picture), met (false = no food picture was ever taken) } -> the kinds of lines that fit, the first one first */
    const DISH = 26;
    function dishOf(a) { const s = txt(a && a.name, 60); return s && Array.from(s).length <= DISH ? s : ''; }
    function kindsNow(o) {
        o = o || {}; if (o.met === false) return ['fresh'];
        const h = new Date(num(o.now) || Date.now()).getHours(), out = [], a = o.ate, age = a && a.at ? num(o.now) - a.at : -1;
        if (dishOf(a) && age >= 0 && age < 6 * 36e5) out.push('taste');
        if (h >= 5 && h < 10) out.push('morning'); else if (h >= 21 || h < 5) out.push('evening');
        return out.concat('fine');
    }
    /* one line of hers for how she is (state: read().state, or 'ate' / 'moved' / one of kindsNow); never one of `recent` while there is
       another; o.once: '' when all of them were said (she would rather be quiet than repeat herself) */
    function line(state, lang, o) {
        o = o || {}; const list = TX[langOf(lang)][state] || TX[langOf(lang)].fine, rnd = o.rnd || Math.random, seen = o.recent || [];
        if (!Array.isArray(list)) return '';
        const dish = dishOf(o.ate), all = list.map(x => x.replace('{dish}', dish)).filter(x => dish || state !== 'taste'), free = all.filter(x => seen.indexOf(x) < 0), from = free.length ? free : o.once ? [] : all;
        if (!from.length) return '';
        return from[Math.min(from.length - 1, Math.floor(rnd() * from.length))];
    }
    /* the one daily reminder (herb-tamagotchi-core.js reminder): from day 5 she says she is fading; once she is gone it stays kind.
       c: { careAt (ms of the last real action), lvl (her level) }. '' = the usual reminder */
    function remind(c, now, lang) {
        c = c || {}; const at = num(c.careAt), lvl = +c.lvl | 0;
        if (!at || lvl < T.minLevel) return '';
        const d = Math.floor((num(now) - at) / DAY);
        return d >= T.dead ? t('goneN', lang) : d >= T.fade ? t('fadeN', lang) : '';
    }
    /* a date as the marker shows it: "3 Nov 2026" / "3. Nov. 2026" / "3 nov 2026" */
    const MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], de: ['Jan.', 'Feb.', 'M\u00e4rz', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'], es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] };
    function dateText(ms, lang) { if (!num(ms)) return ''; const d = new Date(ms), l = langOf(lang); return d.getDate() + (l === 'de' ? '. ' : ' ') + MON[l][d.getMonth()] + ' ' + d.getFullYear(); }

    return { KEY, DAY, T, KINDS, NAMES, GEN_STEP, PAST_MAX, SIG, MARK, TX, LANGS, logKinds, ledgerKinds, last, daysSince, read, body, blank, parse, baseOf, die, deathAt, step, bury, rebirth, dayKey,
        ledgerSum, marker, xpSince, reconcile, variantSeed, sigPack, sigStrokes, sigLength, sigOk, sigPath, project, t, line, kindsNow, dishOf, remind, dateText };
});
