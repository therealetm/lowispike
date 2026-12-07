/* LOWiSPIKE · the stream ride's sound (6 Dec 2026). Emmanuel: "My game is on mute. I want sounds ... Frequency, point sounds. I want
   it to almost be like a meditative, hypnotic, relaxing type of game where you play, where the sounds and the frequency help you."
   Everything is made live with Web Audio (no files, nothing to download):
   - the drone: a low open chord (root and fifth, two octaves) tuned to A = 432 Hz, each note a sine and a soft triangle a few cents
     apart, breathing slowly; over it one quiet pair of high sines 0.7 Hz apart whose slow beat is the frequency you hear. Each part
     of the world (the cosmos, the garden of cells, the golden trail, open space) glides it to its own chord, all on one pentatonic
     scale, so nothing ever clashes. Riding faster opens the sound a little; holding her to fly fast opens it more.
   - point sounds: every light you catch rings a soft bell on the same scale, one step higher as your streak grows (any order sounds
     good, a broken streak starts low again); a glass bubble rings a singing bowl; a jump is a soft rising breath, landing a small
     tick, a bad cell a low, soft thump (never an alarm); the window into the cosmos and the end ring a bowl, the end with one note
     per star.
   Comfort rules as in world-audio-core.js: nothing above 3 kHz (and a low-pass on the output), soft attacks, a limiter, slow fades,
   no noise and no beeps. It follows Settings > Game sounds (LowiSFX: on/off and volume) and the ride's own speaker button (stored in
   lowi.rideSound, on unless switched off). Like every app sound it respects the iPhone's silent switch. While the ride plays, the
   world's own soundscape (world-audio.js) steps aside (window 'lowi:media'). Its own audio context, made inside the tap that starts
   the ride (iOS only allows sound from a tap), put to sleep between rides and closed when the ride is freed.
   No health, sleep or anxiety claims anywhere. Pure helpers (the notes) are tested in tests/stream-ride-sound.test.cjs. */
(function () {
    'use strict';
    /* ---------- the notes (pure) ---------- */
    const KEY = 'lowi.rideSound', MAX_HZ = 3000, A4 = 432, ROOT = A4 / 4;   /* the drone's root: A2 at 432 Hz tuning (108 Hz) */
    const PENTA = [0, 2, 4, 7, 9];                                         /* A major pentatonic: A B C# E F# */
    /* the drone per part of the world: root and fifth in two octaves, every note on the pentatonic scale (A-E, F#-C#, E-B, B-F#) */
    const ZONES = [[0, 7, 12, 19], [-3, 4, 9, 16], [-5, 2, 7, 14], [2, 9, 14, 21]];
    const VOICE = [0.5, 0.34, 0.22, 0.1];                                  /* how loud each drone note is, low to high */
    const BELL = [[1, 1, 1], [2.76, 0.22, 0.45]];                          /* bell partials: [ratio, amplitude, decay share] */
    const BOWL = [[1, 1, 1], [2.71, 0.42, 0.55], [5.1, 0.16, 0.3]];         /* singing bowl partials (calm-sound-core.js) */
    const STEPS = 8, GAP = 0.06;                                           /* the streak climbs 8 steps; at most one bell per 60 ms */
    const semi = s => +(ROOT * Math.pow(2, s / 12)).toFixed(3);
    /* the i-th step of the pentatonic ladder up from A4 (432 Hz) */
    function step(i) { i = Math.max(0, i | 0); const o = Math.floor(i / 5), d = i % 5; return semi(24 + PENTA[d] + 12 * o); }
    /* the bell for a caught light: one step higher per light in the streak, gold two steps above, back to the bottom after 8 */
    function catchHz(combo, kind) { return Math.min(MAX_HZ, step(((Math.max(1, combo | 0) - 1) % STEPS) + (kind === 'g' ? 2 : 0))); }
    function chord(z) { return ZONES[Math.max(0, Math.min(ZONES.length - 1, z | 0))].map(semi); }
    /* the end: one rising note per star, on the scale */
    function finishNotes(stars) { return [0, 2, 4].slice(0, Math.max(1, Math.min(3, stars | 0))).map(i => step(i + 2)); }
    /* partials of a strike at f, the ones above 3 kHz left out */
    function partials(f, kind) { return (kind === 'bowl' ? BOWL : BELL).map(p => ({ hz: +(f * p[0]).toFixed(2), amp: p[1], decay: p[2] })).filter(p => p.hz <= MAX_HZ); }
    /* the drone's brightness (low-pass cutoff) for a speed and the boost */
    function cutoff(v, boost) { const k = Math.max(0, Math.min(1, ((+v || 0) - 14) / 32)); return Math.round(520 + 480 * k + (boost ? 900 : 0)); }
    /* Settings > Game sounds volume (0..1) to the ride's master gain, the same curve as LowiSFX */
    function gainFor(vol) { const v = Math.max(0, Math.min(1, +vol)); return +(0.9 * Math.pow(isFinite(v) ? v : 0.7, 1.6)).toFixed(4); }
    const loadOn = raw => raw !== '0';
    const CORE = { KEY, MAX_HZ, A4, ROOT, PENTA, ZONES, STEPS, GAP, step, catchHz, chord, finishNotes, partials, cutoff, gainFor, loadOn };
    if (typeof module !== 'undefined' && module.exports) module.exports = CORE;
    const W = typeof window !== 'undefined' ? window : null;
    if (!W || !W.document || W.LowiRideSound) return;

    /* ---------- the engine ---------- */
    const D = W.document, AC = W.AudioContext || W.webkitAudioContext;
    const st = { ctx: null, master: null, droneBus: null, fxBus: null, lp: null, drone: null, beat: null, zone: 0, live: false, cut: 0, boost: false, lastBell: -1, held: false, stopT: 0, unlocked: false, bells: 0 };
    let prefOn = true; try { prefOn = loadOn(W.localStorage.getItem(KEY)); } catch (e) { }
    const sfx = () => W.LowiSFX && typeof W.LowiSFX.on === 'function' ? W.LowiSFX : null;
    const appOn = () => { const s = sfx(); try { return s ? s.on() !== false : true; } catch (e) { return true; } };
    const appVol = () => { const s = sfx(); try { return s && s.vol ? +s.vol() : 0.7; } catch (e) { return 0.7; } };
    const enabled = () => prefOn && appOn();
    const now = () => st.ctx ? st.ctx.currentTime : 0;
    function hold(on) {
        if (st.held === on) return; st.held = on;
        try { W.dispatchEvent(new CustomEvent('lowi:media', { detail: { id: 'stream-ride', on } })); } catch (e) { }
    }
    function ramp(p, v, tc) { if (!st.ctx || !p) return; const n = now(); try { p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.setTargetAtTime(v, n, tc); } catch (e) { p.value = v; } }
    function ensure() {
        if (st.ctx && st.ctx.state !== 'closed') return st.ctx;
        if (!AC) return null;
        let ctx; try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (x) { return null; } }
        const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -18; lim.knee.value = 12; lim.ratio.value = 6; lim.attack.value = 0.005; lim.release.value = 0.25;
        const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = MAX_HZ; tone.Q.value = 0.5;
        const master = ctx.createGain(); master.gain.value = 0;
        const droneBus = ctx.createGain(); droneBus.gain.value = 0;
        const fxBus = ctx.createGain(); fxBus.gain.value = 1;
        droneBus.connect(master); fxBus.connect(master); master.connect(tone); tone.connect(lim); lim.connect(ctx.destination);
        Object.assign(st, { ctx, master, droneBus, fxBus, drone: null, beat: null, unlocked: false });
        ctx.onstatechange = () => { if (ctx === st.ctx && st.live && enabled() && !D.hidden && (ctx.state === 'interrupted' || ctx.state === 'suspended')) wake(); };
        return ctx;
    }
    function unlock() {
        if (st.unlocked || !st.ctx) return;
        try { const b = st.ctx.createBuffer(1, 1, st.ctx.sampleRate || 44100), s = st.ctx.createBufferSource(); s.buffer = b; s.connect(st.ctx.destination); s.start(0); st.unlocked = true; } catch (e) { }
    }
    function resume() { if (!st.ctx) return; if (st.ctx.state !== 'running') { try { const p = st.ctx.resume(); if (p && p.catch) p.catch(() => { }); } catch (e) { } } }
    /* call inside a tap: the context exists and may play from now on (iOS) */
    function prime() { if (!enabled()) return false; if (!ensure()) return false; resume(); unlock(); return true; }
    function buildDrone() {
        const ctx = st.ctx, t = now(), notes = chord(st.zone);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff(26, false); lp.Q.value = 0.5;
        const g = ctx.createGain(); g.gain.value = 0.16; lp.connect(g); g.connect(st.droneBus);
        const breath = ctx.createOscillator(); breath.frequency.value = 0.07; const bd = ctx.createGain(); bd.gain.value = 0.045; breath.connect(bd); bd.connect(g.gain); breath.start(t);
        const voices = notes.map((hz, i) => {
            const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = hz; a.detune.value = (i - 1.5) * 3;
            const b = ctx.createOscillator(); b.type = 'triangle'; b.frequency.value = hz; b.detune.value = -(i - 1.5) * 3 - 5;
            const vg = ctx.createGain(); vg.gain.value = VOICE[i]; const sg = ctx.createGain(); sg.gain.value = 0.22;
            a.connect(vg); b.connect(sg); sg.connect(vg); vg.connect(lp); a.start(t); b.start(t);
            return [a, b];
        });
        /* the frequency: two quiet high sines 0.7 Hz apart, a slow shimmering beat */
        const bl = ctx.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 1400; const bg = ctx.createGain(); bg.gain.value = 0.028; bl.connect(bg); bg.connect(st.droneBus);
        const f1 = ctx.createOscillator(), f2 = ctx.createOscillator(); f1.frequency.value = A4; f2.frequency.value = A4 + 0.7; f1.connect(bl); f2.connect(bl); f1.start(t); f2.start(t);
        st.drone = { lp, g, voices, srcs: [breath, f1, f2].concat(...voices) }; st.beat = bg; st.cut = lp.frequency.value;
    }
    function killDrone() {
        const d = st.drone; st.drone = null; st.beat = null; if (!d) return;
        d.srcs.forEach(o => { try { o.stop(); } catch (e) { } try { o.disconnect(); } catch (e) { } });
        try { d.lp.disconnect(); d.g.disconnect(); } catch (e) { }
    }
    /* the ride starts (or the speaker is switched on mid-ride): the drone fades in over a few seconds */
    function start(zone) {
        st.live = true; if (zone != null) st.zone = zone | 0;
        clearTimeout(st.stopT); st.stopT = 0;
        if (!enabled() || D.hidden || !ensure()) { hold(false); return false; }
        resume(); hold(true);
        if (!st.drone) buildDrone();
        ramp(st.master.gain, gainFor(appVol()), 0.05);
        ramp(st.droneBus.gain, 1, 0.9);
        return true;
    }
    /* back Home (or the speaker switched off): a short fade, then the drone stops and the context sleeps */
    function stop(keepLive) {
        if (!keepLive) st.live = false;
        hold(false);
        if (!st.ctx) return;
        ramp(st.droneBus.gain, 0, 0.18); ramp(st.master.gain, 0, 0.25);
        clearTimeout(st.stopT);
        st.stopT = setTimeout(() => { st.stopT = 0; if (st.live && enabled()) return; killDrone(); if (st.ctx && st.ctx.state === 'running') st.ctx.suspend().catch(() => { }); }, 1100);
    }
    function wake() { if (!st.live || !enabled() || D.hidden) return; if (!st.ctx || st.ctx.state === 'closed') { start(st.zone); return; } resume(); unlock(); if (!st.drone) start(st.zone); }
    function dispose() { stop(); clearTimeout(st.stopT); killDrone(); if (st.ctx) { try { st.ctx.close(); } catch (e) { } } st.ctx = null; }
    const live = () => !!(st.live && st.drone && st.ctx && st.ctx.state === 'running' && enabled());
    /* one strike: a bell, a bowl or a tick, through the fx bus, panned a little */
    function strike(f, kind, peak, decay, pan, at) {
        if (!live()) return;
        const ctx = st.ctx, t = now() + (at || 0), out = ctx.createGain(); out.gain.value = 1;
        let dest = out; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan || 0; out.connect(p); p.connect(st.fxBus); } else out.connect(st.fxBus);
        let end = t;
        partials(f, kind).forEach(p => {
            const o = ctx.createOscillator(), g = ctx.createGain(), d = Math.max(0.12, decay * p.decay);
            o.type = 'sine'; o.frequency.value = p.hz; if (kind === 'bowl') o.detune.value = (Math.random() - 0.5) * 6;
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * p.amp), t + (kind === 'bowl' ? 0.05 : 0.012)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.05); end = Math.max(end, t + d);
        });
        setTimeout(() => { try { out.disconnect(); } catch (e) { } }, (end - now() + 0.3) * 1000);
        st.bells++;
    }
    /* a soft glide: a jump's rising breath */
    function glide(f0, f1, dur, peak) {
        if (!live()) return;
        const ctx = st.ctx, t = now(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o2.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        o2.frequency.setValueAtTime(f0 * 1.5, t); o2.frequency.exponentialRampToValueAtTime(f1 * 1.5, t + dur);
        const g2 = ctx.createGain(); g2.gain.value = 0.35; o2.connect(g2); g2.connect(g);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.6);
        o.connect(g); g.connect(st.fxBus); o.start(t); o2.start(t); o.stop(t + dur * 1.7); o2.stop(t + dur * 1.7);
    }
    const pan = () => (Math.random() - 0.5) * 0.7;
    const API = {
        core: CORE,
        prime, start, stop: () => stop(false), wake, dispose,
        /* the speaker button (a tap): on also switches Settings > Game sounds back on, since the user asked for sound right here */
        setOn(on) {
            prefOn = !!on; try { W.localStorage.setItem(KEY, prefOn ? '1' : '0'); } catch (e) { }
            if (prefOn) { const s = sfx(); try { if (s && s.on() === false && s.set) s.set(true); } catch (e) { } if (st.live) { prime(); start(st.zone); } }
            else stop(true);
            return API.on();
        },
        on: () => enabled(),
        zone(z) { z = z | 0; if (z === st.zone) return; st.zone = z; const d = st.drone; if (!d) return; chord(z).forEach((hz, i) => { d.voices[i].forEach(o => ramp(o.frequency, hz, 1.6)); }); },
        /* every frame: the drone opens a little with speed, more with the boost */
        tick(v, boost) { const d = st.drone; if (!d) return; const c = cutoff(v, boost); if (Math.abs(c - st.cut) > 40 || !!boost !== st.boost) { st.cut = c; ramp(d.lp.frequency, c, boost ? 0.25 : 0.6); } if (!!boost !== st.boost) { st.boost = !!boost; if (st.beat) ramp(st.beat.gain, boost ? 0.05 : 0.028, 0.4); } },
        catch(kind, combo) {
            if (!live()) return;
            if (kind === 'b') { strike(step(0) / 2, 'bowl', 0.2, 3.2, pan()); return; }
            const t = now(); if (t - st.lastBell < GAP) return; st.lastBell = t;
            strike(catchHz(combo, kind), 'bell', kind === 'g' ? 0.13 : 0.09, kind === 'g' ? 1.4 : 0.9, pan());
        },
        pad() { strike(step(4), 'bell', 0.1, 1.1, 0); strike(step(7), 'bell', 0.07, 1.3, 0, 0.09); },
        jump() { glide(semi(12), semi(19), 0.22, 0.09); },
        pull() { glide(semi(7), semi(19), 0.9, 0.07); },   /* pulled across to a world: one long rising breath */
        hop() { glide(semi(12), semi(16), 0.16, 0.06); },
        land() { strike(step(0), 'bell', 0.05, 0.35, 0); },
        hit(smash) {
            if (!live()) return;
            if (smash) { strike(semi(7), 'bowl', 0.09, 0.8, pan()); return; }
            const ctx = st.ctx, t = now(), o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
            lp.type = 'lowpass'; lp.frequency.value = 300; o.type = 'sine'; o.frequency.setValueAtTime(98, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.35);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
            o.connect(lp); lp.connect(g); g.connect(st.fxBus); o.start(t); o.stop(t + 0.55);
            ramp(st.droneBus.gain, 0.55, 0.05); setTimeout(() => { if (st.droneBus && live()) ramp(st.droneBus.gain, 1, 0.5); }, 260);
        },
        portal() { strike(step(0) / 2, 'bowl', 0.22, 4, -0.2); strike(step(2), 'bowl', 0.1, 3.5, 0.25, 0.35); },
        finish(stars) { finishNotes(stars).forEach((f, i) => strike(f, 'bowl', 0.16, 3.4, (i - 1) * 0.3, 0.45 + i * 0.42)); },
        /* the finish card (7 Dec 2026): the medal lands with a bright rising run, fireworks bloom, a bump spills light as a falling run */
        medal() { [0, 2, 4, 7].forEach((s, i) => strike(step(s + 3), 'bell', 0.1 - i * 0.012, 1.6 + i * 0.3, (i - 1.5) * 0.2, i * 0.11)); },
        firework() { if (!live()) return; const p = pan() * 1.3; strike(step(0) / 2, 'bowl', 0.05, 1.1, p); strike(step(5 + ((Math.random() * 5) | 0)), 'bell', 0.045, 1.8, p, 0.04); },
        lose() { [4, 2, 0].forEach((s, i) => strike(step(s + 3), 'bell', 0.07, 0.45, pan(), i * 0.07)); },
        look: () => ({ on: enabled(), pref: prefOn, app: appOn(), live: st.live, state: st.ctx ? st.ctx.state : 'none', drone: !!st.drone, zone: st.zone, cut: st.cut, gain: st.master ? +st.master.gain.value.toFixed(4) : 0, bells: st.bells, held: st.held, chord: st.drone ? st.drone.voices.map(v => +v[0].frequency.value.toFixed(2)) : null })
    };
    D.addEventListener('visibilitychange', () => {
        if (!st.ctx) return;
        if (D.hidden) { hold(false); if (st.ctx.state === 'running') st.ctx.suspend().catch(() => { }); }
        else if (st.live && enabled()) { hold(true); wake(); }
    });
    W.addEventListener('pagehide', () => { if (st.ctx && !st.live) dispose(); });
    W.LowiRideSound = API;
})();
