'use strict';
/* tests/stream-ride-sound.test.cjs (6 Dec 2026). Emmanuel: "My game is on mute. I want sounds ... Frequency, point sounds ...
   meditative, hypnotic, relaxing". The stream ride plays a calm drone tuned to A = 432 Hz and soft bells on one pentatonic scale for
   the light you catch (stream-ride-sound.js). Checks: the notes, the comfort rules, the switches it follows, the wiring in the ride,
   and the engine itself on a fake audio context. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../stream-ride-sound.js');
const SRC = read('stream-ride-sound.js'), RIDE = read('stream-ride.js');
const PC = new Set([0, 2, 4, 7, 9]);   /* A major pentatonic, in semitones from A */
const r2 = a => a.map(x => +x.toFixed(2));
const pitchClass = hz => ((Math.round(12 * Math.log2(hz / 432)) % 12) + 12) % 12;

test('every note is on one pentatonic scale tuned to A = 432 Hz, so nothing ever clashes', () => {
    assert.strictEqual(C.A4, 432); assert.strictEqual(C.ROOT, 108);
    for (let i = 0; i < 15; i++) assert.ok(PC.has(pitchClass(C.step(i))), 'step ' + i);
    for (let z = 0; z < 4; z++) for (const hz of C.chord(z)) assert.ok(PC.has(pitchClass(hz)), 'zone ' + z + ' ' + hz);
    assert.deepStrictEqual(C.chord(0), [108, 161.817, 216, 323.634], 'the cosmos: A and E in two octaves');
    assert.deepStrictEqual(C.chord(9), C.chord(3), 'past the last part it stays there');
    for (const s of [1, 2, 3]) for (const hz of C.finishNotes(s)) assert.ok(PC.has(pitchClass(hz)));
});

test('the bells climb with the streak, gold sounds higher, and a long streak starts low again', () => {
    const run = [1, 2, 3, 4, 5, 6, 7, 8].map(n => C.catchHz(n, 'm'));
    for (let i = 1; i < run.length; i++) assert.ok(run[i] > run[i - 1], 'climbs');
    assert.strictEqual(C.catchHz(9, 'm'), C.catchHz(1, 'm'), 'after 8 the ladder starts again');
    assert.strictEqual(C.catchHz(0, 'm'), C.catchHz(1, 'm'), 'a broken streak starts at the bottom');
    assert.ok(C.catchHz(1, 'g') > C.catchHz(1, 'm'), 'gold rings higher');
    for (let n = 0; n < 40; n++) for (const k of ['m', 'g']) { const hz = C.catchHz(n, k); assert.ok(hz >= 400 && hz <= 1500, 'warm range: ' + hz); }
    assert.deepStrictEqual(C.finishNotes(3).length, 3); assert.deepStrictEqual(C.finishNotes(0).length, 1); assert.deepStrictEqual(C.finishNotes(7).length, 3);
});

test('comfort rules: nothing above 3 kHz, soft and calm, no noise, a limiter, no health claims', () => {
    assert.strictEqual(C.MAX_HZ, 3000);
    for (let n = 1; n < 20; n++) for (const k of ['bell', 'bowl']) for (const p of C.partials(C.catchHz(n, 'g'), k)) assert.ok(p.hz <= 3000);
    assert.ok(C.partials(1296, 'bell').length === 1, 'a high bell drops the partial that would ring above 3 kHz');
    assert.match(SRC, /tone\.type = 'lowpass'; tone\.frequency\.value = MAX_HZ;/, 'a low-pass on the output');
    assert.match(SRC, /createDynamicsCompressor\(\)/, 'a limiter');
    assert.ok(!/getChannelData|Math\.random\(\) \* 2 - 1/.test(SRC), 'no noise anywhere');
    assert.ok(C.cutoff(46, false) > C.cutoff(14, false) && C.cutoff(26, true) > C.cutoff(46, false) && C.cutoff(46, true) <= 3000, 'faster opens the sound, the boost more');
    assert.strictEqual(C.GAP, 0.06, 'at most one bell every 60 ms');
    const visible = (RIDE.match(/sound: T\([^)]*\)/) || [''])[0];
    assert.ok(visible && !/sleep|schlaf|dormir|anx|angst|ansiedad|heal|heil|cura|therap/i.test(visible), 'the button says Sound, nothing more');
});

test('it follows Settings > Game sounds and its own speaker, and the world soundscape steps aside while it plays', () => {
    assert.strictEqual(C.KEY, 'lowi.rideSound');
    assert.strictEqual(C.loadOn(null), true, 'on unless switched off');
    assert.strictEqual(C.loadOn('0'), false); assert.strictEqual(C.loadOn('1'), true);
    assert.strictEqual(C.gainFor(0.7), 0.5086, 'the same volume curve as the app sounds');
    assert.strictEqual(C.gainFor(0), 0);
    assert.match(SRC, /const enabled = \(\) => prefOn && appOn\(\);/);
    assert.match(SRC, /W\.LowiSFX && typeof W\.LowiSFX\.on === 'function'/);
    assert.match(SRC, /new CustomEvent\('lowi:media', \{ detail: \{ id: 'stream-ride', on \} \}\)/);
    assert.match(read('world-audio.js'), /W\.addEventListener\('lowi:media'/, 'world-audio.js listens for it');
    assert.ok(!/audioSession/.test(SRC), 'it never changes the audio session: like every app sound it respects the silent switch');
});

test('the ride wires every moment to a sound, and the speaker sits in the ride', () => {
    assert.match(RIDE, /const SND = \(k, a, b\) => \{[\s\S]{0,200}?try \{ const s = W\.LowiRideSound;/);   /* 7 Dec 2026: a buzz first (ride-turn-haptics) */
    /* 27 Dec 2026: the start is tapNow(at, fly) (tap(at) around it waits and speaks; it primes the sound inside the tap too, when the
       start has to wait). Before: RIDE.indexOf('function tap(at, fly)') */
    assert.ok(RIDE.indexOf('function tapNow(at, fly)') > 0 && RIDE.includes("if (y0) SND('prime');"), 'a start that waits is primed inside the tap as well');
    const tap = RIDE.slice(RIDE.indexOf('function tapNow(at, fly)'), RIDE.indexOf('function begin('));
    assert.ok(tap.indexOf("SND('prime')") > 0 && tap.indexOf("SND('prime')") < tap.indexOf('prepare()'), 'primed inside the tap (iOS)');
    for (const s of ["R.start(from); SND('start', 0);", "SND('catch', it.t, G.combo)", "SND('hit', true)", "SND('hit', false)", "SND('jump')", "SND('hop')", "SND('land')", "SND('pad')", "SND('portal')", "SND('finish', st)", "SND('zone', z)", "SND('tick', G.v, G.boostOn)", "SND('dispose')", "SND('wake')"])
        assert.ok(RIDE.includes(s), s);
    const ex = RIDE.slice(RIDE.indexOf('function exit()'), RIDE.indexOf('function lostIt()'));
    assert.ok(ex.includes("SND('stop')"), 'quiet on the way out');
    assert.ok(RIDE.slice(RIDE.indexOf('function lostIt()')).includes("SND('stop')"));
    assert.match(RIDE, /<button type="button" class="lr-snd" data-no-bx aria-pressed="true">' \+ ICON\.snd \+ '<\/button>/);
    assert.match(RIDE, /sound: T\('Sound', 'Ton', 'Sonido'\)/);
    assert.match(RIDE, /UI\.snd\.addEventListener\('click', e => \{ e\.stopPropagation\(\); SND\('setOn', !SND\('on'\)\); sndPaint\(\); \}\);/);
    assert.match(RIDE, /if \(e\.target\.closest && e\.target\.closest\('button,\.lr-end'\)\) return;/, 'a tap on the speaker never jumps');
    const css = read('stream-ride.css');
    assert.match(css, /#lwRide \.lr-snd \{ pointer-events: auto;[^}]*width: 44px; height: 44px;/, 'a 44 px target');
    assert.match(css, /#lwRide \.lr-snd\.off \.lr-m \{ display: inline; \}/, 'off shows the speaker crossed out');
});

test('loaded before the ride and cached for offline', () => {
    const html = read('index.html'), a = html.indexOf('<script src="stream-ride-sound.js?v='), b = html.indexOf('<script src="stream-ride.js?v=');
    assert.ok(a > 0 && a < b, 'sound first');
    assert.match(read('sw.js'), /"stream-ride\.js", "stream-ride-sound\.js", "stream-ride\.css"/);
});

/* ---------- the engine on a fake audio context ---------- */
function fakeAudio() {
    const made = { osc: 0, started: 0, stopped: 0, ctx: [] };
    const param = v => ({ value: v, setValueAtTime(x) { this.value = x; }, setTargetAtTime(x) { this.value = x; }, cancelScheduledValues() { }, exponentialRampToValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; } });
    const node = extra => Object.assign({ connect() { }, disconnect() { } }, extra || {});
    class Ctx {
        constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = node(); made.ctx.push(this); }
        createGain() { return node({ gain: param(1) }); }
        createOscillator() { made.osc++; return node({ type: 'sine', frequency: param(440), detune: param(0), start() { made.started++; }, stop() { made.stopped++; } }); }
        createBiquadFilter() { return node({ type: 'lowpass', frequency: param(350), Q: param(1) }); }
        createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(1), attack: param(0), release: param(0) }); }
        createStereoPanner() { return node({ pan: param(0) }); }
        createBuffer() { return {}; }
        createBufferSource() { return node({ start() { } }); }
        resume() { this.state = 'running'; return Promise.resolve(); }
        suspend() { this.state = 'suspended'; return Promise.resolve(); }
        close() { this.state = 'closed'; return Promise.resolve(); }
    }
    return { Ctx, made };
}
function boot(opts) {
    opts = opts || {};
    const A = fakeAudio(), store = Object.assign({}, opts.store), events = [], timers = [];
    const doc = { hidden: false, addEventListener() { } };
    const win = {
        document: doc, AudioContext: A.Ctx,
        localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
        dispatchEvent: e => events.push(e.detail), addEventListener() { },
        LowiSFX: opts.sfx === undefined ? { on: () => true, vol: () => 0.7, set(on) { this.on = () => on; } } : opts.sfx
    };
    const ctx = { window: win, CustomEvent: function (n, o) { this.type = n; this.detail = o.detail; }, setTimeout: (f, ms) => { timers.push(f); return timers.length; }, clearTimeout() { }, Math, console };
    vm.createContext(ctx); vm.runInContext(SRC, ctx);
    const plain = x => JSON.parse(JSON.stringify(x));   /* objects made in the sandbox: compare them by their contents */
    const S0 = win.LowiRideSound, S = Object.assign({}, S0, { look: () => plain(S0.look()) });
    return { S, A, store, events: { at: i => plain(events.at(i)), some: f => events.some(f) }, timers, win, flush: () => { const t = timers.splice(0); t.forEach(f => f()); } };
}

test('engine: the drone starts with the ride at the Game sounds volume, the world soundscape is asked to step aside, and it all goes quiet after', () => {
    const b = boot(), S = b.S;
    assert.ok(S.prime(), 'primed in the tap');
    assert.ok(S.start(0));
    const l = S.look();
    assert.strictEqual(l.drone, true); assert.strictEqual(l.state, 'running'); assert.strictEqual(l.gain, C.gainFor(0.7));
    assert.deepStrictEqual(l.chord, r2(C.chord(0)));
    assert.deepStrictEqual(b.events.at(-1), { id: 'stream-ride', on: true });
    S.zone(2); assert.deepStrictEqual(S.look().chord, r2(C.chord(2)), 'a new part of the world glides to its chord');
    S.stop(); b.flush();
    assert.deepStrictEqual(b.events.at(-1), { id: 'stream-ride', on: false });
    assert.strictEqual(S.look().drone, false); assert.strictEqual(S.look().state, 'suspended');
});

test('engine: one bell at most every 60 ms, a glass bubble rings a bowl, and nothing plays while switched off', () => {
    const b = boot(), S = b.S; S.prime(); S.start(0);
    const ctx = b.A.made.ctx[0];
    S.catch('m', 1); S.catch('m', 2); assert.strictEqual(S.look().bells, 1, 'two lights in the same instant ring once');
    ctx.currentTime = 0.1; S.catch('g', 3); assert.strictEqual(S.look().bells, 2);
    S.catch('b', 4); assert.strictEqual(S.look().bells, 3, 'the bubble is not held back by the bell gap');
    S.setOn(false); b.flush();
    assert.strictEqual(b.store['lowi.rideSound'], '0', 'remembered');
    ctx.currentTime = 1; S.catch('m', 5); S.jump(); S.hit(false); S.finish(3);
    assert.strictEqual(S.look().bells, 3, 'silent when off');
    assert.strictEqual(S.look().drone, false);
    S.setOn(true);
    assert.strictEqual(b.store['lowi.rideSound'], '1'); assert.strictEqual(S.look().drone, true, 'back on mid-ride: the drone comes back');
});

test('engine: Game sounds off in Settings keeps the ride quiet, and the speaker switches it back on', () => {
    let on = false;
    const sfx = { on: () => on, vol: () => 0.5, set(v) { on = v; } };
    const b = boot({ sfx }), S = b.S;
    assert.strictEqual(S.prime(), false); assert.strictEqual(S.start(0), false);
    assert.strictEqual(S.look().drone, false); assert.strictEqual(S.on(), false);
    assert.ok(!b.events.some(e => e.on), 'the world soundscape is not asked to stop for a silent ride');
    S.setOn(true);
    assert.strictEqual(on, true, 'the speaker turns Game sounds back on: the user asked for sound right here');
    assert.strictEqual(S.look().drone, true); assert.strictEqual(S.look().gain, C.gainFor(0.5));
});

test('engine: switched off before, the ride stays quiet until the speaker is pressed', () => {
    const b = boot({ store: { 'lowi.rideSound': '0' } }), S = b.S;
    assert.strictEqual(S.on(), false); assert.strictEqual(S.prime(), false); S.start(0);
    assert.strictEqual(b.A.made.osc, 0, 'no sound made at all');
    S.dispose(); assert.strictEqual(S.look().state, 'none');
});
