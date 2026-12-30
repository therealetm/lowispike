/* The one notice of the app and the Creator Studio (notice.js, notice.css) and what goes with it (30 Dec 2026).
   Emmanuel: "when something doesn't work, it needs to be a red disclaimer, red button ... it's just written there in words, just tiny.
   Nobody reads it, nobody sees it"; "even the notifications are too fast, or you don't even notice them, and from the design it doesn't
   even fit. Every pop-up should have a similar design"; "I added a link and there was no press button, you know". */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const N = require('../notice.js'), CSS = R('notice.css'), IX = R('index.html'), ST = R('studio/index.html'), HOME = R('studio/home.js'), HUB = R('studio/hub.css'), VW = R('studio/video-words.js');

test('a failure is known by its words in English, German and Spanish; food talk and good news are not failures', () => {
  for (const s of ["That didn't work. Try again.", 'Could not reach the Community chat.', 'Storage is full on this phone.', 'Recipe not found.', 'Still uploading. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich nochmal.', 'Teilen geht gerade nicht.', 'Das ging leider nicht',
    'Keine Verbindung', 'Der Name ließ sich nicht speichern. Bitte nochmal versuchen.', 'Nicht gespeichert', 'No se pudo guardar', 'No funcionó. Inténtalo de nuevo en un momento.', 'Compartir no está disponible.', 'Sin conexión']) assert.equal(N.kindOf(s), 'err', s);
  for (const s of ['Saved', 'Link copied', 'Gespeichert', 'Kopiert', 'Gestartet. Läuft weiter, auch wenn du die App schließt.', 'Guardado', '+15 XP · Mahlzeit']) assert.equal(N.kindOf(s), 'ok', s);
  for (const s of ['Now in For You', "You won't see Tom anymore.", 'Hidden for you', 'Nur 3 g Zucker, nicht schlecht', "It can't be a spike", 'No sugar today', 'Geht weiter, auch wenn du die App nicht offen hast', 'Das geht heute nicht ohne Training']) assert.equal(N.kindOf(s), 'info', s);
  assert.equal(N.kindOf('Sending to the Community…'), 'work');
});

/* a small page with one body */
function page(lang) {
  const timers = [], made = [];
  const el = (tag) => { const c = new Set(), a = {}, l = {}; const e = { tag, id: '', hidden: false, style: { p: {}, setProperty(k, v) { this.p[k] = v; } }, innerHTML: '', parentNode: null, attrs: a, offsetWidth: 1,
    classList: { add: (...x) => x.forEach(y => c.add(y)), remove: (...x) => x.forEach(y => c.delete(y)), contains: x => c.has(x) }, get className() { return [...c].join(' '); }, set className(v) { c.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => c.add(x)); },
    setAttribute(k, v) { a[k] = v; }, addEventListener(k, f) { l[k] = f; }, fire(k, t) { l[k]({ stopPropagation() { }, target: { closest: s => (t && s === '.lwn-b' ? {} : null) } }); } }; made.push(e); return e; };
  const body = { kids: [], appendChild(e) { e.parentNode = body; if (!body.kids.includes(e)) body.kids.push(e); } };
  const document = { body, documentElement: { lang }, getElementById: id => body.kids.find(x => x.id === id) || null, createElement: el, querySelectorAll: () => [] };
  const W = { document, innerHeight: 844, localStorage: { getItem: () => null }, getComputedStyle: () => ({ getPropertyValue: () => '' }), LowiReadTime: require('../read-time-core.js') };
  W.window = W;
  vm.runInNewContext(R('notice.js'), { window: W, console, Date, RegExp, String, Object, Math, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout() { } });
  return { W, N: W.LowiNotice, timers, body, t: () => document.getElementById('toast') };
}
test('one element under <body>; a message stays as long as reading takes, never under 4.5 s; a failure stays a minute or until it is tapped', () => {
  const p = page('de'); p.N.show('Kopiert');
  assert.equal(p.body.kids.length, 1); assert.equal(p.t().className, 'lwn is-ok show on'); assert.equal(p.t().attrs.role, 'status'); assert.equal(p.timers.at(-1)[1], 4500);
  const long = 'Gestartet. Läuft weiter, auch wenn du die App schließt, und meldet sich hier, sobald alles fertig ist.'; p.N.show(long);
  assert.ok(p.timers.at(-1)[1] > 6500, 'a long line stays longer'); assert.equal(p.body.kids.length, 1);
  p.N.show('Das hat nicht geklappt.'); assert.equal(p.t().attrs.role, 'alert'); assert.equal(p.timers.at(-1)[1], 60000);
  assert.match(p.t().innerHTML, /<button type="button" class="lwn-b">OK<\/button>$/, 'a red button');
});
test('good news never pushes a failure away: it waits until the failure was tapped', () => {
  const p = page('en'); p.N.show('Could not save.'); p.N.show('Saved'); assert.match(p.t().innerHTML, /Could not save/);
  p.t().fire('click', true); assert.ok(!p.t().classList.contains('on')); p.timers.at(-1)[0](); assert.match(p.t().innerHTML, /Saved/); assert.ok(p.t().classList.contains('is-ok'));
  p.t().fire('click', false); assert.ok(!p.t().classList.contains('on'), 'any other card closes on a tap');
});
test('a card can carry its own button (Undo): the button does it, a tap beside it only closes', () => {
  const p = page('es'); let n = 0; p.N.show('Meta quitada', { kind: 'ok', action: { t: 'Deshacer', fn: () => { n++; } } });
  assert.match(p.t().innerHTML, />Deshacer<\/button>$/); p.t().fire('click', false); assert.equal(n, 0); p.N.show('Meta quitada', { kind: 'ok', action: { t: 'Deshacer', fn: () => { n++; } } }); p.t().fire('click', true); assert.equal(n, 1);
  p.N.show('<b>x</b>'); assert.ok(!/<b>x/.test(p.t().innerHTML), 'words are never markup');
});
test('the red box in a page: symbol, words, a full-width red button; loaded by the app, the Studio, the public page and the Fakeaway week', () => {
  const h = N.box({ title: 'The video did not open', text: 'Only its caption is here.', button: 'Try again', attr: 'data-vw="go"' });
  assert.match(h, /^<div class="lwn-box" role="alert"><span class="lwn-i"/); assert.match(h, /<button type="button" class="lwn-b" data-vw="go">Try again<\/button><\/div>$/); assert.ok(!/<button/.test(N.box({ text: 'x' })));
  assert.match(CSS, /\.lwn-box \.lwn-b\{flex:1 1 100%;min-height:50px\}/); assert.match(CSS, /#toast\.lwn\.is-err \.lwn-b,\.lwn-box \.lwn-b\{background:#d92b2b;color:#fff\}/);
  const b = /<meta name="lowi-build" content="([^"]+)"/.exec(IX)[1]; assert.ok(IX.includes('<script src="notice.js?v=' + b + '">') && IX.includes('href="notice.css?v=' + b + '"')); assert.ok(R('sw.js').includes('STATIC.push("notice.js", "notice.css")'));
  assert.match(ST, /\.\.\/notice\.css\?v=\d+/); assert.match(ST, /\.\.\/notice\.js\?v=\d+/); for (const f of ['u/index.html', 'fakeaway/index.html']) assert.match(R(f), /\.\.\/notice\.js/);
  assert.ok(ST.indexOf('src="../read-time-core.js') > 0 && ST.indexOf('src="../read-time-core.js') < ST.indexOf('src="../notice.js'));
});
test('every line that says what did not work has the red look, and no old notice is left in the code', () => {
  for (const c of ['r2-err', 'od-err', 'pk-err', 'kg-err', 'rx-err', 'am-err', 'f2-err', 'cm-err', 'sty-err']) assert.ok(CSS.includes('.' + c + ','), c);
  assert.match(CSS, /:not\(:empty\):not\(\[hidden\]\)\{[^}]*border:1\.5px solid #ff5a55!important;[^}]*font-size:16px!important/);
  const src = fs.readdirSync(ROOT).filter(f => /\.(js|css)$/.test(f)).concat(['index.html', 'studio/index.html', 'studio/st.css']);
  for (const f of src) { const s = R(f); for (const x of ['gr-toast', 'ig-toast', 'wb-toast', 'csh-toast', 'kg-toast', 'pp-toast', 'lm-toast', 'ak-toast', 'mb-toast', 'ss-toast', 'a1-toast', 'hq-snack', 'hqSnack', 'shToast"', 'mbToast', 'ppToast']) assert.ok(!s.includes(x), x + ' in ' + f); }
  assert.ok(!/\n#toast\b/.test(IX.replace(/#toast\.lwn/g, '')), 'the notice is styled in notice.css only');
});

/* ---------- the Download tab ---------- */
test('a pasted link brings its own big buttons right under the field; Paste and the cards that say the same step aside; a wrong link is red', () => {
  const a = HOME.indexOf('function dlPaint()'), p = HOME.slice(a, HOME.indexOf('\n  }\n', a));
  assert.match(p, /\(ch \? dgo\('dlCh', 'chan', t\('chGo'\), true\) : ''\) \+ \(vid \? dgo\('dlTx', 'words', t\('txGo'\), !ch\) \+ \(own \? dgo\('dlVid', 'phone', t\('vGo'\), false\) : ''\) : ''\)/);
  assert.match(p, /classList\.toggle\('has-l', any\)/); assert.match(HUB, /\.st-dl-f\.has-l \.st-dl-p\{display:none\}/); assert.match(HUB, /\.st-dl-b\.is-main\{flex-basis:100%;min-height:60px/);
  assert.match(p, /W\.LowiNotice\.box\(\{text: det, button: t\('dlOther'\), attr: 'data-h="dlClear"'\}\)/); assert.match(p, /card = !ready && !bad/);
  assert.match(HOME, /dlOther: \['Another link', 'Anderer Link', 'Otro enlace'\]/);
  assert.match(HOME, /if \(k === 'dlCh' \|\| k === 'dlTx' \|\| k === 'dlVid'\)/, 'the same three actions as the cards'); assert.match(R('studio/paywall.js'), /'\[data-h="dlTx"\]'/, 'and the same rules for members');
});
test('the transcript page: a failure is the red box with a button that helps (again, another link, or the words from the video itself)', () => {
  assert.match(VW, /busy = false; paint\(err\(e\), true\); \}\);\n  \}\n  function translate/); assert.match(VW, /button: own \? CR\.label\('fromVid'\) : t\('again'\)/);
  for (const k of ['noVideoT', 'noVideo', 'again', 'other']) assert.match(VW, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' EN/DE/ES');
  assert.ok(!/esc\(f\.error\)/.test(VW) && !/esc\(it\.error \|\| ''\)/.test(R('studio/creators.js')), "the server's English sentence is never shown");
});
