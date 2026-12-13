/* 14 Dec 2026 (Emmanuel, iPhone, about the chat with his companion: "Why are the two ... speakers? Doesn't make sense, and none of them
   work."). The panel had a speaker at the top ("read answers aloud" for every new answer) and one under the answer. Neither talked on
   an iPhone: both went through LowiVoice.speak, which first waits for the recorded-clip list and a clip download (an AI answer never
   has a clip) and only then starts the device voice, outside the tap, and iPhone Safari does not let speech start outside a tap.
   Now: ONE speaker, under the answer; it reads that answer and is the stop button while it reads. The voice starts synchronously
   inside the tap (LowiVoice.sayNow). These tests run the real app-voice.js and redesign-p2.js against a tiny fake page whose
   speechSynthesis records every speak() call and when it happened. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P2 = rd('redesign-p2.js'), P2CSS = rd('redesign-p2.css'), AV = rd('app-voice.js');

function page(lang) {
    const ls = {}, made = [], spoken = [], log = [];
    const cl = () => { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), contains: x => s.has(x), toggle: (x, v) => { v = v === undefined ? !s.has(x) : !!v; if (v) s.add(x); else s.delete(x); return v; } }; };
    const mk = t => { const kids = {}; return { tagName: String(t || 'div').toUpperCase(), classList: cl(), style: { setProperty() { } }, dataset: {}, attrs: {}, children: [], innerHTML: '', textContent: '', value: '', scrollTop: 0, scrollHeight: 100, clientHeight: 100, offsetWidth: 1,
        setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, addEventListener(n, f) { (this['on_' + n] = this['on_' + n] || []).push(f); },
        querySelector(q) { return kids[q] || (kids[q] = mk()); }, querySelectorAll() { return []; }, insertBefore(c) { this.children.unshift(c); }, appendChild(c) { this.children.push(c); },
        getBoundingClientRect: () => ({ top: 700, left: 0, width: 300, height: 50 }), closest() { return null; }, matches() { return false; }, focus() { }, blur() { }, remove() { }, play() { return Promise.resolve(); }, pause() { } }; };
    const dock = mk(); dock.children = [];
    const H = mk('html'); H.lang = lang || 'en';
    const D = { readyState: 'complete', documentElement: H, body: mk('body'), head: mk('head'), getElementById: id => id === 'rdDock' ? dock : null, createElement: t => { const e = mk(t); made.push(e); return e; },
        querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, dispatchEvent() { } };
    let inTap = false;
    const synth = { speaking: false, pending: false, paused: false, cancels: 0, getVoices: () => [], addEventListener() { },
        speak(u) { spoken.push({ text: u.text, lang: u.lang, inTap }); this.pending = true; }, cancel() { this.cancels++; this.pending = this.speaking = false; const q = spoken.filter(s => !s.done); q.forEach(s => { s.done = true; }); }, resume() { } };
    function Utt(t) { this.text = t; }
    const W = { document: D, innerHeight: 844, innerWidth: 390, LowiRedesign: { on: () => true }, addEventListener() { }, dispatchEvent() { return true; }, open() { },
        speechSynthesis: synth, SpeechSynthesisUtterance: Utt,
        LowiAsk: { call: async b => { log.push(b); return { ok: true, text: 'Eggs with spinach are a steady pick. Add olive oil.' }; } },
        setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout, setInterval: () => 0, clearInterval() { } };
    ls['lowi.rd.chat.v1'] = JSON.stringify({ m: [{ r: 'u', t: 'Hey', at: 1 }, { r: 'a', t: 'Hey there! ✨ What **delicious**, steady-energy food can I help you find today?', at: 2 }] });
    const ctx = { window: W, document: D, localStorage: { getItem: k => ls[k] == null ? null : ls[k], setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
        location: { search: '' }, URLSearchParams, MutationObserver: function () { this.observe = () => { }; }, CustomEvent: function (n, o) { this.type = n; this.detail = o && o.detail; }, navigator: {}, console,
        setTimeout: W.setTimeout, clearTimeout, setInterval: W.setInterval, clearInterval: W.clearInterval, innerHeight: 844, innerWidth: 390,
        speechSynthesis: synth, SpeechSynthesisUtterance: Utt, Audio: function () { return mk('audio'); }, caches: undefined, fetch: () => Promise.reject(new Error('offline')) };
    vm.createContext(ctx); vm.runInContext(AV, ctx); vm.runInContext(P2, ctx);
    const T = W.LowiRedesign2._t;
    T.show(true);
    const panel = made.find(e => e.tagName === 'SECTION');
    const list = panel.querySelector('.rd-pl');
    /* a tap on a panel button: the click runs synchronously; inTap marks speech started inside it */
    const tap = (rc, i) => { inTap = true; try { for (const f of panel.on_click || []) f({ target: { closest: q => q === '[data-rc]' ? { dataset: { rc, i: String(i) }, classList: cl() } : null } }); } finally { inTap = false; } };
    return { W, T, panel, list, spoken, synth, tap, log };
}
const tick = (n) => new Promise(r => setTimeout(r, n || 20));

test('one speaker: the panel top has only the close button; every answer has one speaker, a 44 px target', () => {
    const p = page();
    assert.doesNotMatch(p.panel.innerHTML, /data-rc="spk"|rd-spk/, 'no speaker in the panel header');
    assert.match(p.panel.innerHTML, /<button type="button" class="rd-pb" data-rc="down" data-no-bx>/);
    const say = p.list.innerHTML.match(/data-rc="say"/g) || [];
    assert.strictEqual(say.length, 1, 'one speaker, under the answer');
    assert.match(p.list.innerHTML, /data-rc="say" data-i="1" aria-label="Read aloud" aria-pressed="false"/);
    assert.doesNotMatch(P2, /lowi\.rd\.spk|spkOn\(\)|data-rc="spk"/, 'the always-read switch and its setting are gone');
    assert.doesNotMatch(P2CSS, /\.rd-spk/);
    assert.match(P2CSS, /\.rd-ac\[data-rc="say"\]\{width:44px;height:44px/);
});

test('a tap on the speaker starts the device voice inside the tap (iPhone), sentence by sentence, without emoji or markdown', () => {
    const p = page();
    p.tap('say', 1);
    assert.ok(p.spoken.every(s => s.inTap), 'every utterance was handed over inside the tap');
    assert.deepStrictEqual(p.spoken.map(s => s.text), ['Hey there!', 'What delicious, steady-energy food can I help you find today?'], 'one utterance per sentence, no emoji, no markdown stars');
    assert.strictEqual(p.spoken[0].lang, 'en-US');
    assert.strictEqual(p.W.LowiVoice.speaking(), true, 'it is talking');
});

test('the same speaker again stops it; it shows that it is reading (aria-pressed, "Stop reading")', () => {
    const p = page();
    p.tap('say', 1);
    p.T.show(true);   /* a repaint keeps the state */
    assert.match(p.list.innerHTML, /class="rd-ac on" data-rc="say" data-i="1" aria-label="Stop reading" aria-pressed="true"/);
    const c0 = p.synth.cancels;
    p.tap('say', 1);
    assert.ok(p.synth.cancels > c0, 'speechSynthesis.cancel() on the second tap');
    assert.strictEqual(p.W.LowiVoice.speaking(), false);
    p.T.show(true);
    assert.match(p.list.innerHTML, /data-rc="say" data-i="1" aria-label="Read aloud" aria-pressed="false"/);
});

test('German and Spanish: the device voice in the app language, labels in all three languages', () => {
    const de = page('de');
    de.tap('say', 1);
    assert.strictEqual(de.spoken[0].lang, 'de-DE');
    de.T.show(true);
    assert.match(de.list.innerHTML, /aria-label="Vorlesen stoppen" aria-pressed="true"/);
    for (const w of ['Read aloud', 'Vorlesen', 'Leer en voz alta', 'Stop reading', 'Vorlesen stoppen', 'Parar la lectura']) assert.ok(P2.includes("'" + w + "'"), w);
});

test('answers are never read by themselves, and a new question or closing the panel stops the reading', async () => {
    const p = page();
    await p.T.send('What can I eat for breakfast?');
    await tick();
    assert.strictEqual(p.log.length, 1);
    assert.strictEqual(p.spoken.length, 0, 'an answer that arrives later never starts the voice by itself');
    p.tap('say', 3);
    assert.ok(p.spoken.length >= 1 && p.spoken.every(s => s.inTap));
    const c0 = p.synth.cancels;
    p.T.show(false);
    assert.ok(p.synth.cancels > c0, 'closing the panel stops the voice');
    assert.strictEqual(p.W.LowiVoice.speaking(), false);
});

test('app-voice: sayNow is the synchronous device-voice path; speak() still waits for clips (why the old speakers were silent on iPhone)', () => {
    assert.match(AV, /function sayNow\(text, o\) \{/);
    assert.match(AV, /W\.LowiVoice = Object\.assign\(\{\}, api, \{ speak, sayNow, cancel, speaking,/);
    /* sayNow: no await anywhere before S.speak */
    const body = AV.slice(AV.indexOf('function sayNow('), AV.indexOf('const speaking = () =>'));
    assert.doesNotMatch(body, /\bawait\b|\.then\(/, 'nothing async before the voice starts');
    assert.match(body, /S\.speak\(u\)/);
    /* speak(): the old path awaits the clip list first */
    assert.match(AV, /async function run\(h\) \{\s*cur = h; h\.started = true;\s*const d = await data\(\);/);
    assert.match(P2, /else if \(k === 'say' && m\) readAloud\(i\);/);
    assert.match(P2, /h = V && V\.sayNow \? V\.sayNow\(m\.t, \{ onend: end \}\) : sayRaw\(m\.t, end\);/);
});
