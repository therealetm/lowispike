/* LOWiSPIKE jelly-voice (9 Dec 2026, Emmanuel on the aquarium Home: "And there are no sounds. The very videos that I showed you ...
   had sounds. That's what made it viral.")
   Her small voice and the water's sounds at Home, made live with Web Audio (no files, nothing to download):
   - drop: a crumb lands in the water (a soft plip); notice: her "?" (two rising notes); eat: two small blips; pet: a happy trill;
     bump: she nudges one of her things (a small glassy tock); flick: you flick her pearl (a quick rising ping) (10 Dec, jelly-things.js);
     pull: a long rising breath while she is pulled to the stream; sleep: a low, quiet sigh; talk: one short note per syllable of
     what she says (jelly-talk.js), the last one rising when she asks.
   - her voice is higher while she is small and lower as she grows (her six forms), always on one pentatonic scale (A = 432 Hz, the
     same as the ride's bells), so nothing clashes with the ride or the world's soundscape.
   Comfort rules as in stream-ride-sound.js: nothing above 3 kHz (and a low-pass on the output), soft attacks, a limiter, no noise,
   no beeps, quiet. It follows Settings > Game sounds (LowiSFX: on/off and volume), is silent during the ride (the ride has its own
   sound) and with the screen hidden, and respects the iPhone's silent switch like every app sound. Its audio context is made inside
   a touch on Home (iOS only allows sound from a touch): before the first touch she is silent.
   No words, no reward, no health claims. Pure helpers (the notes) are tested in tests/jelly-voice.test.cjs. */
(function () {
    'use strict';
    const MAX_HZ = 3000, A4 = 432, PENTA = [0, 2, 4, 7, 9], KINDS = ['drop', 'notice', 'eat', 'pet', 'pull', 'sleep', 'talk', 'bump', 'flick', 'note'];
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    /* the i-th step of the pentatonic ladder from A4 (i may be negative) */
    function step(i) { i = Math.round(i); const o = Math.floor(i / 5), k = ((i % 5) + 5) % 5; return Math.min(MAX_HZ, +(A4 * Math.pow(2, (12 * o + PENTA[k]) / 12)).toFixed(2)); }
    /* where her voice sits: small forms speak higher (form 0..5 -> ladder step 7..2) */
    function base(form) { return 7 - clamp(form | 0, 0, 5); }
    /* a sound as gliding notes: { f0, f1 (Hz), t (start, s), d (length, s), a (peak 0..1) } */
    function phrase(kind, form, n, rnd, ask) {
        rnd = rnd || Math.random; const b = base(form), N = [];
        const add = (f0, f1, t, d, a) => N.push({ f0: clamp(+f0.toFixed(2), 60, MAX_HZ), f1: clamp(+f1.toFixed(2), 60, MAX_HZ), t: +t.toFixed(3), d: +d.toFixed(3), a });
        if (kind === 'drop') add(1150, 520, 0, 0.09, 0.42);
        else if (kind === 'notice') { add(step(b), step(b + 1), 0, 0.11, 0.4); add(step(b + 2), step(b + 4), 0.14, 0.16, 0.45); }
        else if (kind === 'eat') { add(step(b + 1), step(b + 2), 0, 0.07, 0.4); add(step(b + 3), step(b + 4), 0.1, 0.08, 0.42); }
        else if (kind === 'pet') { [0, 2, 4].forEach((s, i) => add(step(b + s), step(b + s + (i === 2 ? 1 : 0)), i * 0.11, i === 2 ? 0.22 : 0.09, 0.42)); }
        else if (kind === 'pull') add(step(b - 6), step(b + 1), 0, 0.9, 0.3);
        else if (kind === 'sleep') add(step(b - 5), step(b - 7), 0, 0.7, 0.14);
        else if (kind === 'bump') add(step(b + 3), step(b + 1), 0, 0.07, 0.3);                       /* she nudges one of her things: a small glassy tock */
        else if (kind === 'flick') { add(step(b + 1), step(b + 5), 0, 0.09, 0.36); add(step(b + 6), step(b + 4), 0.07, 0.12, 0.26); }   /* you flick her pearl: a quick rising ping */
        else if (kind === 'note') { const s = clamp(Math.round(+n || 0), -5, 8); add(step(s), step(s), 0, 0.5, 0.34); }   /* her music shell: one ringing note of the ladder (n = which step), the same for every form */
        else if (kind === 'talk') {
            n = clamp(n | 0 || 2, 1, 7); let t = 0, s = b;
            for (let i = 0; i < n; i++) {
                s = clamp(s + Math.round(rnd() * 4 - 2), b - 2, b + 3); const last = i === n - 1, d = 0.085 + rnd() * 0.06;
                add(step(s), step(s + (last ? (ask ? 2 : -1) : (rnd() < 0.5 ? 1 : 0))), t, last ? d * 1.5 : d, 0.36); t += d + 0.045;
            }
        }
        return N;
    }
    /* Settings > Game sounds volume (0..1) to the master gain: her voice stays quiet */
    function gainFor(vol) { const v = clamp(isFinite(+vol) ? +vol : 0.7, 0, 1); return +(0.55 * Math.pow(v, 1.6)).toFixed(4); }
    const CORE = { MAX_HZ, A4, PENTA, KINDS, step, base, phrase, gainFor };
    if (typeof module !== 'undefined' && module.exports) { module.exports = CORE; return; }
    const W = typeof window !== 'undefined' ? window : null;
    if (!W || !W.document || W.LowiJellyVoice) return;

    /* ---------- the engine ---------- */
    const D = W.document, H = D.documentElement, AC = W.AudioContext || W.webkitAudioContext;
    const st = { ctx: null, master: null, last: 0, plays: 0 };
    const sfx = () => W.LowiSFX && typeof W.LowiSFX.on === 'function' ? W.LowiSFX : null;
    const appOn = () => { const s = sfx(); try { return s ? s.on() !== false : true; } catch (e) { return true; } };
    const appVol = () => { const s = sfx(); try { return s && s.vol ? +s.vol() : 0.7; } catch (e) { return 0.7; } };
    const enabled = () => appOn() && !D.hidden && !H.classList.contains('lr-on');
    function ensure() {
        if (st.ctx && st.ctx.state !== 'closed') return st.ctx;
        if (!AC) return null;
        let ctx; try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (x) { return null; } }
        const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -20; lim.knee.value = 12; lim.ratio.value = 6; lim.attack.value = 0.005; lim.release.value = 0.2;
        const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = MAX_HZ; tone.Q.value = 0.5;
        const master = ctx.createGain(); master.gain.value = gainFor(appVol());
        master.connect(tone); tone.connect(lim); lim.connect(ctx.destination);
        st.ctx = ctx; st.master = master; st.lim = lim; st.tap = null; return ctx;
    }
    /* inside a touch on Home: iOS lets her voice start from here on */
    function prime() { if (!appOn()) return false; const c = ensure(); if (!c) return false; if (c.state !== 'running') { try { c.resume().catch(() => { }); } catch (e) { } } return true; }
    function play(kind, o) {
        o = o || {};
        if (!enabled() || !st.ctx || st.ctx.state !== 'running' || KINDS.indexOf(kind) < 0) return false;
        const ctx = st.ctx, t0 = ctx.currentTime + 0.01;
        if (t0 - st.last < 0.08) return false; st.last = t0;
        st.master.gain.value = gainFor(appVol());
        const notes = phrase(kind, o.form, o.n, null, o.ask), out = ctx.createGain(); out.gain.value = 1; out.connect(st.master);
        let end = t0;
        notes.forEach(nt => {
            const t = t0 + nt.t, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
            o1.type = 'sine'; o2.type = 'triangle'; g2.gain.value = 0.18;
            o1.frequency.setValueAtTime(nt.f0, t); o1.frequency.exponentialRampToValueAtTime(nt.f1, t + nt.d);
            o2.frequency.setValueAtTime(Math.min(MAX_HZ, nt.f0 * 2), t); o2.frequency.exponentialRampToValueAtTime(Math.min(MAX_HZ, nt.f1 * 2), t + nt.d);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(nt.a, t + Math.min(0.02, nt.d * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + nt.d + 0.06);
            o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); o1.start(t); o2.start(t); o1.stop(t + nt.d + 0.1); o2.stop(t + nt.d + 0.1);
            end = Math.max(end, t + nt.d + 0.1);
        });
        setTimeout(() => { try { out.disconnect(); } catch (e) { } }, (end - ctx.currentTime + 0.3) * 1000);
        st.plays++; return true;
    }
    D.addEventListener('visibilitychange', () => { const c = st.ctx; if (!c) return; try { if (D.hidden && c.state === 'running') c.suspend().catch(() => { }); else if (!D.hidden && c.state !== 'running' && appOn()) c.resume().catch(() => { }); } catch (e) { } });
    W.addEventListener('pagehide', () => { if (st.ctx) { try { st.ctx.close(); } catch (e) { } st.ctx = null; } });
    /* 10 Dec 2026 (jelly-film.js): her voice as a sound track for a film of her. Nothing leaves the phone. */
    function tap() { const c = ensure(); if (!c || !st.lim || !c.createMediaStreamDestination) return null; if (!st.tap) { try { st.tap = c.createMediaStreamDestination(); st.lim.connect(st.tap); } catch (e) { st.tap = null; } } return st.tap ? st.tap.stream : null; }
    W.LowiJellyVoice = Object.assign({ prime, play, tap, state: () => ({ ctx: st.ctx ? st.ctx.state : 'none', plays: st.plays, on: appOn() }) }, CORE);
})();
