/* Redesign Phases 2 to 5 (11 Dec 2026, redesign-p2.js): loaded after Phase 1, behind its own switches, reuses the tested paths
   (LowiAsk.call, LowiMic.dictate, openScanner, the doors), and leaves the paywall, Secret Santa and the old screens alone. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = rd('redesign-p2.js'), CSS = rd('redesign-p2.css'), HTML = rd('index.html');

test('index loads Phase 2-5 right after Phase 1, once', () => {
    const a = HTML.indexOf('redesign-p1.js'), b = HTML.indexOf('redesign-p2.js');
    assert.ok(a > 0 && b > a, 'p2 after p1');
    assert.strictEqual(HTML.split('<script src="redesign-p2.js').length, 2);
    assert.strictEqual(HTML.split('href="redesign-p2.css').length, 2);
});
test('runs only on top of Phase 1, each phase has its own switch', () => {
    assert.match(JS, /!W\.LowiRedesign \|\| !W\.LowiRedesign\.on\) return/);
    for (const p of ['p2', 'p3', 'p4', 'p5']) assert.ok(JS.includes("'" + p + "'"), p);
    assert.match(JS, /'lowi\.redesign\.' \+ p/);
    assert.match(JS, /'rd' \+ p/);
    /* 1 Jan 2027: rd-p4 only styled the pull-down strip at the top of Home; the owner had it removed */
    for (const p of ['rd-p2', 'rd-p5']) assert.ok(CSS.includes(p), p + ' styled under its class');
    assert.match(JS, /if \(FL\.p3\) initCam\(\)/, 'the camera sheet is only built with its switch on');
});
test('reuses the tested paths instead of new ones', () => {
    assert.match(JS, /W\.LowiAsk\.call\(\{ action: 'ask'/, 'same AI call as the Misty chat');
    assert.match(JS, /W\.LowiMic\.dictate\(/, 'same mic as the bar');
    assert.match(JS, /W\.openScanner\(m\)/, 'same scan flows');
    /* changed 30 Dec 2026: the doors belonged to the fallback list of cards, which is gone; the rooms are redesign-ward.js alone */
    for (const d of ['LowiWaterDoor', 'LowiFastDoor', 'LowiSleepDoor']) assert.ok(!JS.includes(d), d);
    assert.match(JS, /return W\.LowiWardV3\.show\(v\)/);
    assert.ok(!/fetch\(/.test(JS), 'no own network calls');
    /* 13 Dec 2026 (Emmanuel: "we can't send voice note ... it just doesn't even work"): the one recorder is Misty's voice note
       (vnStart ... vnSend); everywhere else the bar keeps the shared dictation */
    const a = JS.indexOf('the bar: a real voice note to Misty'), b = JS.indexOf('function initChat(');
    assert.ok(a > 0 && b > a, 'the voice note block sits before initChat');
    assert.ok(!/getUserMedia|MediaRecorder/.test(JS.slice(0, a) + JS.slice(b)), 'no other recorder');
});
test('leaves paywall, pricing and Secret Santa alone; the undecided points stay TODO', () => {
    assert.ok(!/paywall\(|checkout|stripe|price/i.test(JS.replace(/\/\*[\s\S]*?\*\//g, '')), 'no paywall code');
    assert.ok(!/santa/i.test(JS), 'no Secret Santa code');
    assert.match(JS, /TODO, NOT DECIDED HERE/);
    assert.match(JS, /monthly only/);
});
test('the chat panel stops at about 65% and the camera sheet covers the lower 60%', () => {
    assert.match(CSS, /rd-tall #rdPanel\{max-height:65vh\}/);
    assert.match(CSS, /height:60vh/);
});
test('the press-down timer is 3 s plus 1 s per 4 words and pauses while touching', () => {
    assert.match(JS, /3000 \+ Math\.ceil\(words \/ 4\) \* 1000/);
    /* 12 Dec 2026: the timer also waits while the speaker reads the answer (upLeft === Infinity until the audio ends) */
    assert.match(JS, /if \(upHold \|\| upLeft === Infinity\) return;/);
});
test('chat history is kept on the phone and capped', () => {
    assert.match(JS, /lowi\.rd\.chat\.v1/);
    assert.match(JS, /MAXM = 80/);
});
