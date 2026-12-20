// 20 Dec 2026 (chat-first). The owner: "Let's move the companion interface into page 2 and the community chat into page 1, because
// every time you open the app, the companion takes too long to load ... if the chat is the first thing that opens, then at least the
// companion has time to load in the background, so that when they switch to the companion, that lag doesn't come."
// Pinned here: the tab row's order, which screen the app opens on (and every case that still opens on the companion), the world being
// made ready behind the chat in quiet steps and then left alone, and the two small things that came with it.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html'), p1 = read('redesign-p1.js'), b3 = read('body-world-3d.js'), sc = read('body-world-3d-scene.js');
const pre = (html.match(/<script id="lwPre">([\s\S]*?)<\/script>/) || [])[1] || '';

const AUTH = JSON.stringify({ user: { id: 'u1', email: 'f@example.invalid', is_anonymous: false } });
const DONE = { 'lowispike.v2': JSON.stringify({ v: 2, setupDone: true, onboarded: true, user: { name: 'Fixture', bday: '1990-03-01' } }), 'lowispike.companion.v1': JSON.stringify({ v: 1, bday: '1990-03-01', name: 'Nami' }), 'lowi.auth': AUTH, 'lowi.gate': 'done' };
function run(init, o) {
    o = o || {};
    const m = new Map(Object.entries(init || {})), classes = new Set((o.cls || '').split(/\s+/).filter(Boolean)), head = { children: [], appendChild(c) { this.children.push(c); return c; } };
    const H = { classList: { contains: c => classes.has(c) } }; Object.defineProperty(H, 'className', { get: () => [...classes].join(' ') });
    const W = { document: { documentElement: H, head, createElement: () => ({}) }, localStorage: { getItem: k => (m.has(k) ? m.get(k) : null) }, location: { hash: o.hash || '', search: o.search || '' }, JSON, RegExp, String };
    W.window = W; vm.createContext(W); vm.runInContext(pre, W);
    return { L: W.LowiLaunch, head };
}
const but = (o) => Object.assign({}, DONE, o);
const without = k => { const o = Object.assign({}, DONE); delete o[k]; return o; };

test('the tab row reads Community, the companion, Studio, Widgets, in the page itself (keyboard and screen reader follow)', () => {
    const row = p1.match(/<div class="rd-tabs" role="tablist">(.*?)<\/div>/)[1];
    assert.deepStrictEqual([...row.matchAll(/data-rd="(\w+)"/g)].map(x => x[1]), ['foryou', 'home', 'widgets', 'studio']);   /* changed 20 Dec 2026 (lead): Studio moves to the last place */
    assert.strictEqual((row.match(/role="tab"/g) || []).length, 4, 'four tabs, each a button with role tab');
    assert.doesNotMatch(p1, /\.rd-t\[data-rd="foryou"\]\{order/, 'no CSS reordering in this module: the order is the DOM order');
    assert.match(p1, /dock\.querySelector\('\[data-rd="home"\]'\)\.textContent = wnm\('Misty'\)/, 'her tab keeps her own name as its spoken label');
    assert.match(p1, /dock\.querySelector\('\[data-rd="foryou"\]'\)\.textContent = L\('Community', 'Community', 'Comunidad'\)/);
});

test('someone who has finished onboarding opens on Community: with an account, and trying it without one', () => {
    let r = run(DONE);
    assert.deepStrictEqual([r.L.tab, r.L.start], ['foryou', 'community']);
    assert.strictEqual(r.head.children.length, 0, 'the world\'s files are not preloaded beside the chat');
    r = run(but({ 'lowi.auth': null, 'lowi.gate': 'try' })); assert.strictEqual(r.L.tab, 'foryou', 'a guest (try)');
    r = run(but({ 'lowi.auth': null, 'lowi.gate': 'skip' })); assert.strictEqual(r.L.tab, 'foryou', 'a guest from before Oct 10 (skip)');
    r = run(DONE, { search: '?v=20261220-154900&q=1' }); assert.strictEqual(r.L.tab, 'foryou', 'an update reload is not a link to somewhere');
    r = run(DONE, { search: '?redesign=1' }); assert.strictEqual(r.L.tab, 'foryou');
    r = run(but({ 'lowispike.tutorial-auto.v1': JSON.stringify({ s: 'done' }) })); assert.strictEqual(r.L.tab, 'foryou', 'a finished tour');
});

test('everything that is not a settled person still opens on the companion, as before', () => {
    const home = (init, o, why) => { const r = run(init, o); assert.deepStrictEqual([r.L.tab, r.L.start], ['home', 'misty'], why); };
    /* changed 20 Dec 2026 (one-door): a first start is a visitor now, and a visitor is inside the app on the Community chat (read only,
       with the "Get started" pill); before, the sign-in gate covered the companion tab here */
    { const r = run({}, {}); assert.deepStrictEqual([r.L.tab, r.L.start], ['foryou', 'community'], 'a first start: a visitor reads the chat'); }
    home(without('lowispike.v2'), {}, 'no profile yet');
    home(but({ 'lowispike.v2': JSON.stringify({ v: 2, setupDone: false, user: {} }) }), {}, 'set-up not finished');
    home(but({ 'lowispike.v2': JSON.stringify({ v: 2, setupDone: true, setupMid: 1, user: {} }) }), {}, 'set-up reopened in the middle');
    home(without('lowispike.companion.v1'), {}, 'the companion is not born yet');
    /* changed 20 Dec 2026 (one-door): there is no sign-in screen in front of the app any more. Signed out (or with only the anonymous
       session every visitor gets) a person is a visitor: on the chat, with the one sheet coming up over it when they had an account */
    { const chat = (init, why) => { const r = run(init, {}); assert.deepStrictEqual([r.L.tab, r.L.start], ['foryou', 'community'], why); };
      chat(but({ 'lowi.auth': null }), 'signed out: a visitor reads the chat');
      chat(but({ 'lowi.auth': JSON.stringify({ user: { id: 'a', is_anonymous: true } }), 'lowi.gate': 'done' }), 'an anonymous session is not an account: a visitor too');
      chat(but({ 'lowi.auth': null, 'lowi.playfirst': '1', 'lowi.gate': 'try' }), 'someone marked by the old store page: a visitor too');
      home(but({ 'lowi.auth': null, 'lowi.playfirst': '0', 'lowi.gate': 'try', 'lowispike.v2': JSON.stringify({ v: 2, setupDone: false, user: {} }) }), {}, 'a guest in the middle of set-up: the companion, as before'); }
    home(but({ 'lowi.playfirst': '1' }), {}, 'play first (a new visitor in a browser)');
    for (const s of ['pending', 'running', 'offered']) home(but({ 'lowispike.tutorial-auto.v1': JSON.stringify({ s }) }), {}, 'the tour is ' + s);
    home(DONE, { cls: 'lowi-door door-kitchen' }, 'a door app');
    home(DONE, { cls: 'lw-quick' }, 'the quick way back from a door');
    home(DONE, { hash: '#share=https%3A%2F%2Fexample.invalid' }, 'a shared link');
    home(DONE, { hash: '#u=abc' }, 'a profile link');
    home(DONE, { search: '?n1go=fast' }, 'a notification');
    home(DONE, { search: '?door=kitchen' }, 'a door link');
    home(but({ 'lowi.redesign.start': 'misty' }), {}, 'this phone asked for the companion first');
    assert.strictEqual(run(but({ 'lowi.redesign.start': 'misty' })).head.children.length >= 2, true, 'and then her world is preloaded as before');
});

test('"community" still forces Community as before, whatever else is stored', () => {
    assert.strictEqual(run({ 'lowi.redesign.start': 'community' }).L.tab, 'foryou');
});

test('the app goes to its opening screen in the same breath as Home is laid out, never after a frame of Home', () => {
    const f = html.match(/function showMain\(\)\{[^\n]*\n[^\n]*\}/)[0];
    assert.match(f, /\$\("#main"\)\.classList\.remove\("hidden"\); goTab\("home"\);/, 'Home is still laid out first: everything that expects it finds it');
    assert.match(f, /if \(L && L\.tab === "foryou" && !window\.LowiDoor\) \{ goTab\("foryou"\); L\.opened = TAB; \}/);
    assert.doesNotMatch(f, /setTimeout|requestAnimationFrame/, 'no wait between the two');
    assert.match(html, /\nshowMain\(\);\n/, 'called once at start, as before');
});

test('her world is made ready behind the chat: after the chat has drawn, in quiet steps, then left alone', () => {
    const blk = b3.slice(b3.indexOf("api.warmth = 'wait';"), b3.indexOf('/* only while Home is the page you see'));
    assert.ok(blk.length > 500, 'the warm-up block is there');
    assert.match(b3, /if \(!\(LL && LL\.start === 'community'\) \|\| homeSeen\(\)\) \{/, 'only when the app opened on Community and her tab is not showing');
    assert.match(blk, /if \(W\.LowiBoot && W\.LowiBoot\.done && W\.LowiBoot\.done\(\)\) later\(\); else W\.addEventListener\('lowi:boot-ready', later, \{ once: true \}\);/, 'never under the launch cover');
    assert.match(blk, /const WARM_AFTER = (\d+);/); assert.ok(+blk.match(/const WARM_AFTER = (\d+);/)[1] >= 800, 'the chat gets its first second to itself');
    assert.match(blk, /const later = \(\) => \(W\.requestAnimationFrame \|\| setTimeout\)\(\(\) => \(W\.requestAnimationFrame \|\| setTimeout\)\(\(\) => setTimeout\(\(\) => shownNow\(\(\) => quiet\(pre, 1500\)\), WARM_AFTER\)\)\);/, 'two drawn frames, the wait, then a quiet moment');
    assert.match(blk, /Promise\.all\(\[import\('\.\/' \+ THREE_FILE \+ q\), import\('\.\/' \+ SCENE_FILE \+ q\)\]\)\.then\(\(\) => shownNow\(\(\) => quiet\(\(\) => \{/, 'step 1 the code, step 2 in its own quiet moment');
    assert.match(blk, /wake\(\); \(loading \|\| Promise\.resolve\(null\)\)\.then\(w => \{ if \(w\) shownNow\(\(\) => quiet\(draw1, 1500\)\); \}\);/, 'step 3, the one picture, in another');
    assert.match(blk, /if \(Date\.now\(\) - lastIn < 1200 \|\| typing\(\)\) \{ setTimeout\(go, 600\); return; \}/, 'not under a finger and not while a text field has the keyboard');
    assert.match(blk, /const shownNow = fn => \{ if \(!D\.hidden\) \{ fn\(\); return; \}/, 'not while the app is in the background: it waits for it to come back');
    assert.match(blk, /!api\.warmed1\) \{/, 'one picture, once');
    assert.match(blk, /api\.warmth = 'drawn'; inOff\(\);/, 'and its listeners go when it is done');
    assert.doesNotMatch(blk, /setInterval|world\.start\(\)/, 'the warm-up starts no loop of its own');
    assert.match(b3, /const tab = D\.getElementById\('spHome'\); if \(tab && !tab\.offsetParent\) return false;/, 'the world still draws nothing while her tab is not shown (shouldRender)');
    assert.match(b3, /rest: backFaded,/, 'and behind steady Community it rests, as it always has');
    assert.match(b3, /if \(env\.saveData\) return \{ ok: false, why: 'save-data' \};/, 'Save Data: no 3D, so no warm-up');
});

test('the warm frame: hooks once, hidden keepers count as shown for one unseen picture, then hidden again', () => {
    const f = sc.slice(sc.indexOf('function warmFrame(unseen) {'), sc.indexOf('/* 6 Dec 2026 (Emmanuel: "when I click on my companion'));
    assert.match(f, /frameFns\.forEach\(fn => \{ hookGuard\.run\('onFrame', \(\) => fn\(0\.016, now\)\); out\.hooks\+\+; \}\);/, 'she is built by her frame hook');
    assert.match(f, /if \(o && o\.userData && o\.userData\.lwKeep && !o\.visible\) \{ o\.visible = true; hid\.push\(o\); \}/);
    assert.match(f, /renderer\.compile\(scene, camera\)/);
    assert.match(f, /if \(unseen\) out\.drawn = !!guard\.run\('render', \(\) => drawFrame\(0\.016\)\);/, 'drawn only when nobody can see the canvas');
    assert.ok(f.indexOf('hid.forEach(o => { o.visible = false; });') > f.indexOf('drawFrame(0.016)'), 'what was hidden is hidden again afterwards');
    assert.match(sc, /stop, fps, warmFrame, renderOnce, warm,/, 'handed to body-world-3d.js');
    /* run it against a tiny fake scene */
    const src = 'let paintNow = false; const frameFns = new Set(), calls = [];' +
        'const guard = { run: (n, fn) => { fn(); return true; } }, hookGuard = guard;' +
        'function step() { calls.push("step"); } function drawFrame() { calls.push("draw:" + scene.children.map(o => +o.visible).join("")); return true; }' +
        'const camera = {}, renderer = { compile: () => calls.push("compile:" + scene.children.map(o => +o.visible).join("")) };' +
        'const scene = { children: [{ visible: false, userData: { lwKeep: true } }, { visible: false, userData: {} }, { visible: true, userData: { lwKeep: true } }] };' +
        'frameFns.add(() => calls.push("hook"));' + f + '; ({ run: u => warmFrame(u), calls, scene, paint: () => paintNow })';
    const t = vm.runInNewContext(src, { performance: { now: () => 5 } });
    const a = t.run(true);
    assert.deepStrictEqual(Array.from(t.calls), ['step', 'hook', 'compile:101', 'draw:101']);
    assert.deepStrictEqual([a.hooks, a.shown, a.drawn], [1, 1, true]);
    assert.deepStrictEqual(Array.from(t.scene.children, o => o.visible), [false, false, true], 'her body is hidden again; what was never kept stays hidden');
    assert.strictEqual(t.paint(), true, 'the next real frame repaints');
    t.calls.length = 0; const b = t.run(false);
    assert.deepStrictEqual(Array.from(t.calls), ['step', 'hook', 'compile:101'], 'seen: programs only, nothing drawn');
    assert.strictEqual(b.drawn, false);
});

test('For You\'s "open at the top" looks once per drawn frame, not after every change in the page', () => {
    const f = html.slice(html.indexOf('(function fyTopOnOpen(){'), html.indexOf('function renderForYou(el){'));
    assert.match(f, /let asked = 0; const soon = \(\) => \{ if \(asked\) return; asked = requestAnimationFrame\(\(\) => \{ asked = 0; check\(\); \}\); \};/);
    assert.match(f, /new MutationObserver\(soon\)\.observe\(document\.body,/);
    assert.doesNotMatch(f, /new MutationObserver\(check\)/);
    assert.match(f, /if \(now && !was\) \{ const f = document\.getElementById\("fyFeed"\); f\.scrollTop = 0;/, 'what it does is unchanged');
});

test('without the 3D world her standing picture is asked for in the frame her tab appears', () => {
    assert.match(p1, /if \(t === 'home' && lastTab !== 'home' && shown && H\.classList\.contains\('bw3-off'\)\) \{ try \{ W\.dispatchEvent\(new CustomEvent\('lowi:portrait', \{ detail: \{ key: '', why: 'tab' \} \}\)\); \} catch \(e\) \{ \} \}/);
    assert.ok(p1.indexOf("lastTab !== 'home' && shown") > p1.indexOf("H.classList.toggle('rd-home', shown && t === 'home');"), 'after Home is marked as shown, so the look finds it');
    assert.match(read('jelly-home.js'), /W\.addEventListener\('lowi:portrait', \(\) => stillTick\(\)\)/, 'the look it asks for');
});

test('nothing new on Home, no new words, the tutorial steps untouched', () => {
    assert.doesNotMatch(b3.slice(b3.indexOf("api.warmth = 'wait';"), b3.indexOf('/* only while Home is the page you see')), /createElement|innerHTML|LowiJellyTalk|say\(/, 'the warm-up adds nothing to the page and says nothing');
    assert.match(read('tutorial-steps.js'), /const OFF = false/);
});

/* 20 Dec 2026 (lead): Back on the screen the app opened on leaves in one step */
{
  const test2 = require('node:test'), assert2 = require('node:assert'), fs2 = require('node:fs'), path2 = require('node:path');
  const rd = f => fs2.readFileSync(path2.join(__dirname, '..', f), 'utf8');
  test2('chat first: the opening screen gets no history entry of its own (section-nav.js root)', () => {
    const s = rd('section-nav.js');
    assert2.match(s, /if \(first && !touched && from === 'home' && L && L\.tab === to && !isSec\(history\.state\)\) \{ root = to; return; \}/);
    assert2.match(s, /if \(root && from === root && to !== root\) root = '';/, 'changing tab ends it: after that a tab is one step again');
    assert2.match(s, /api\.root = \(\) => root;/);
    assert2.match(s, /if \(root && root === tabOf\(\)\) return;\s+\/\* the opening screen: back-swipe\.js lets this Back leave \*\//);
  });
  test2('chat first: Back on the opening screen does not go to the companion first (back-swipe.js)', () => {
    const s = rd('back-swipe.js');
    assert2.match(s, /if \(activeTab\(\) !== 'home' && activeTab\(\) !== root\) \{ home\(\); guard\(\); return; \}/);
  });
}
