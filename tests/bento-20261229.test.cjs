/* 29 Dec 2026 (Emmanuel: "you actually want the bento box design everywhere. You know, that's going to be our core thing ... The glowy
   bento box, but you know, Japanese bento box logic. Apply that, please, especially in the schoolroom ... a lot of the image is not even
   working ... the voice notes have been made. That's the most important thing."). DECISIONS.md "the bento box is the app's design". */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BX = R('bento.css'), SC = R('studio/school.js'), CSS = R('studio/school.css'), SH = R('studio/index.html'), C = require('../studio/school-core.js');
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('one file holds the box: tray, compartments, colours, light, badge, button; every part of the light has a plain fallback', () => {
  for (const c of ['.bx{', '.bx-t{', '.bx-t.bx-high{', '.bx-t.bx-low{', '.bx-i{', '.bx-h{', '.bx-btn{', '.bx-k-pink{', '.bx-k-violet{']) assert.ok(BX.includes(c), c);
  assert.match(BX, /\.bx,\.bx-k-teal\{--bx-k:#5eead4/, 'the tray sets the colour, so a row can hand its own colour down to its tiles');
  assert.doesNotMatch(bare(BX), /\.bx-t[^{]*\{--bx-k:/, 'a tile never sets a colour of its own accord');
  const t = bare(BX).slice(bare(BX).indexOf('.bx-t{')); const rule = t.slice(0, t.indexOf('}'));
  for (const p of ['background:', 'border', 'box-shadow:']) { const l = rule.split(p); assert.ok(l.length >= 3, p + ' stands twice: plain first, then color-mix'); }
  assert.ok(rule.indexOf('background:linear-gradient') < rule.indexOf('color-mix(in srgb,var(--bx-k) 72%'));
});

test('the light is still: no blur filter, no animation; reduced motion and high contrast are answered; no round controls', () => {
  assert.doesNotMatch(bare(BX), /filter:|animation|@keyframes/);
  assert.match(BX, /prefers-reduced-motion:reduce/); assert.match(BX, /prefers-contrast:more/);
  assert.doesNotMatch(bare(BX), /border-radius:50%/);
  assert.strictEqual((bare(CSS).match(/border-radius:50%/g) || []).length, 1, 'in the School only the teacher\'s picture is a circle');
});

test('the Studio loads the box before the School\'s own rules', () => {
  assert.ok(SH.indexOf('../bento.css?v=') > 0 && SH.indexOf('../bento.css?v=') < SH.indexOf('school.css?v='));
});

test('the ten voice notes are real sound files of the app; the page plays the copy next to it, only on a tap', () => {
  for (let i = 1; i <= 10; i++) { const b = fs.readFileSync(path.join(ROOT, 'studio/school-audio/lesson-' + i + '.mp3')); assert.ok(b.length > 400000, i + ': whole'); assert.ok(b.slice(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), i + ': an mp3'); }
  assert.ok(!fs.readdirSync(path.join(ROOT, 'studio')).some((f) => /audio\.txt$/.test(f)), 'no sound packed as text any more');
  assert.match(SC, /function voiceSrc\(u\)/); const fn = new Function('return ' + /function voiceSrc\(u\) \{.*\}/.exec(SC)[0])();
  assert.strictEqual(fn('https://lowispike.com/studio/school-audio/lesson-7.mp3'), 'school-audio/lesson-7.mp3');
  assert.strictEqual(fn('https://lena-kocht.example/talk.mp3'), 'https://lena-kocht.example/talk.mp3', 'the owner\'s own link stays');
  assert.doesNotMatch(SC, /autoplay = true;[^\n]*AU|AU\.autoplay/); assert.match(SC, /if \(k === 'listen'\) return listen\(b\);/);
  assert.match(SC, /onClose: hush/, 'closing the lesson stops the voice'); assert.match(SC, /MSG = ''; hush\(\);/, 'so does another lesson');
  /* 30 Dec 2026: the address answers a sound file whole (200, no pieces): an iPhone refuses that, so the note is fetched whole and played from memory */
  assert.match(SC, /MSG = ''; hush\(\); var vo = C\.video\(x\.video\); if \(vo && vo\.src\) note\(vo\.src\);/, 'fetched when the lesson opens'); assert.match(SC, /if \(here\) \{ a\.src = k \? k\.url : url; start\(\); \}/); assert.match(SC, /a\.src = silence\(\); var q0 = a\.play\(\);/, 'an early tap keeps its permission to sound');
  assert.match(SC, /k\.p\.catch\(function \(\) \{ delete NOTES\[src\]; \}\);/, 'a failed one is asked for again');
  assert.match(R('sw.js'), /school-audio\\\/\(\?:\[\^\/\]\+\\\/\)\?\[\^\/\]\+\\\.mp3\$\/\.test\(url\.pathname\)\) return;/, 'the phone asks for pieces of the sound: straight to the network (30 Dec 2026: the German and Spanish notes too)');
});

test('no picture inside the code any more, and the one picture is whole', () => {
  assert.doesNotMatch(SC, /data:image/); assert.ok(SC.length < 80000);
  const b = fs.readFileSync(path.join(ROOT, 'studio/school-teacher.webp')); assert.strictEqual(b.slice(0, 4).toString(), 'RIFF'); assert.strictEqual(b.readUInt32LE(4) + 8, b.length, 'not cut off');
  assert.match(SC, /src="school-teacher\.webp" alt="" width="84" height="84"/);
});

test('the front page: one big tile, then the chapters as rows without a lonely tile', () => {
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7].map(C.spans), [[6], [3, 3], [2, 2, 2], [3, 3, 3, 3], [2, 2, 2, 3, 3], [2, 2, 2, 2, 2, 2], [2, 2, 2, 3, 3, 3, 3]]);
  for (let n = 1; n < 30; n++) assert.strictEqual(C.spans(n).reduce((a, b) => a + b, 0) % 6, 0, n + ' tiles fill their rows'); assert.deepStrictEqual(C.spans(0), []);
  assert.strictEqual((SC.match(/bigHTML\(/g) || []).length, 2, 'drawn once');
  assert.doesNotMatch(SC, /proofHTML|stagesHTML|sc-chips|sc-hero/);
});

test('chapter names without the word module, lengths as a clock', () => {
  assert.strictEqual(C.chapter('Module 1 · Start clean'), 'Start clean'); assert.strictEqual(C.chapter('Modul 2: Los'), 'Los'); assert.strictEqual(C.chapter('Módulo 3 - Ya'), 'Ya'); assert.strictEqual(C.chapter('Modules'), 'Modules'); assert.strictEqual(C.chapter('Module 4'), 'Module 4'); assert.strictEqual(C.chapter(''), '');
  assert.deepStrictEqual([42, 60, 125, 0, 'x'].map(C.clock), ['0:42', '1:00', '2:05', '', '']);
});

/* the other Studio tabs, the same night */
const HOME = R('studio/home.js'), SPACE = R('studio/space.js'), HUB = R('studio/hub.css'), CR = R('studio/creators.js'), SHELF = R('studio/ai-shelf.js');
test('every Studio tab is one tray: Studio, Swipe file, Download, menu; none keeps a list or a card of the old look', () => {
  assert.match(SPACE, /'<section class="bx cs cs-one">'/); assert.match(HOME, /SWH\.className = 'bx st-sw st-hubsw'/); assert.match(HOME, /DLH\.className = 'bx st-dl'/); assert.match(HOME, /'<div class="bx st-you">'/);
  const you = HOME.slice(HOME.indexOf('  function youHTML()'), HOME.indexOf('  function youHTML()') + 2600).split('\n  }\n')[0]; assert.doesNotMatch(you, /ld-list|ld-label/); assert.match(you, /bx-k-pink/); assert.match(you, /bx-k-grey/);
  assert.match(HOME, /function row\(k, icon, title, sub, extra\) \{ return '<button type="button" class="bx-t bx-low ld-row st-row"/);
});

test('one strongest light a tab: the camera on Studio, the prepared list on Download', () => {
  assert.strictEqual((SPACE.match(/bx-high/g) || []).length, 1); assert.match(SPACE, /bx-high cs-film/); assert.match(R('studio/inbox.js'), /bx-t bx-high bx-k-amber st-dc in-card/); assert.doesNotMatch(HOME, /bx-high/); assert.doesNotMatch(CR, /bx-high/);
});

test('nothing lies over the front page, and a row is always full', () => {
  assert.doesNotMatch(HUB + SPACE, /cs-recw/); assert.doesNotMatch(HUB.slice(HUB.indexOf('29 Dec 2026, night: the five tabs')), /position:fixed/);
  const wide = new Function('return ' + /function wide\(n\) \{.*\}/.exec(CR)[0])();
  for (let n = 1; n < 20; n++) { const w = wide(n) === ' bx-w2' ? 2 : wide(n) === ' bx-w3' ? 3 : 1; assert.strictEqual((n - 1 + w) % 3, 0, n + ' creators'); }
  assert.match(BX, /\.bx-fill>\.bx-t\.bx-w2\{grid-column:span 2\}/); assert.match(SHELF, /k = l\.length % 3; return tiles\(l\) \+ \(k \? plus\(k === 1 \? 2 : 1\) : ''\)/);
  assert.match(HUB, /\.bx-rows>\.bx-t\.ld-row:last-child:nth-child\(odd\)\{grid-column:span 6;/);
});

test('the creators are rounded squares, not circles', () => {
  const css = R('studio/creators.css'); assert.match(css, /\.cr-face\{[^}]*border-radius:28%/); assert.doesNotMatch(/\.cr-face\{[^}]*\}/.exec(css)[0], /50%/);
});

/* 30 Dec 2026: the pages behind the Studio's tabs */
test('every page behind the Studio tabs is a tray, and its cards, rows and fields are compartments', () => {
  const PG = R('studio/pages.js'), CSS = R('studio/box-pages.css'), IX = R('studio/index.html');
  assert.match(PG, /var BARE = \/\^\(crplace\|crchat\|folder\|aivids\)\$\/;/); assert.match(PG, /classList\.add\('bx-pgb'\)/);
  assert.ok(IX.indexOf('box-pages.css') > IX.indexOf('connect.css'), 'after the sheets it dresses');
  for (const c of ['.bx-pgb{', '.ld-card:not(.bx-t)', '.ld-row:not(.bx-t)', '.ld-field', '.ml-admin', '#aiuse', '#amFood']) assert.ok(CSS.includes(c), c);
  assert.ok(!/backdrop-filter:blur|animation:|border-radius:(?:50%|999px)/.test(CSS), 'no blur, no motion, no circles');
  CSS.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => /\{/.test(l) && !/^@media/.test(l) && !/^\s/.test(l)).forEach((l) => assert.match(l, /^html\.st-hub[ .]/, 'only inside the app: ' + l.slice(0, 60)));   /* 30 Dec 2026: also html.st-hub.kb-open (the keyboard is up). Before: a space only */
});
test('headings behind the Studio tabs are plain words, no capitals, and no word names a colour the button does not have', () => {
  const bare = (f) => R(f).replace(/\/\*[\s\S]*?\*\//g, ''), H = bare('studio/home.js'), M = bare('studio/member.js');
  for (const k of ['whichV', 'lenQ', 'howMany', 'readTalk', 'look', 'howWrite', 'best', 'textsIn', 'lineTop', 'knows']) { const m = H.match(new RegExp('\\b' + k + ": \\['([^']+)', '([^']+)', '([^']+)'\\]")); assert.ok(m, k); m.slice(1, 4).forEach((w) => assert.notStrictEqual(w, w.toUpperCase(), w)); }
  assert.ok(!/'[^']*\b(gold button|gold Record|goldenen Knopf|botón dorado)[^']*'/.test(H)); assert.ok(!/'[^']*(gold Write|goldene Schreiben|dorado Escribir)[^']*'/.test(M));
});

/* 30 Dec 2026, 01:16. Emmanuel, with four pictures: "Make sure you apply this bento box style also inside here ... it's even covering
   something, that's not even supposed to be like that. But yeah, I like the bento box style and image 2. Apply it in more places." */
/* 31 Dec 2026 (Emmanuel: "the bento box style is there to simplify things. But this is just all of it"): three numbered steps, one button, the rest folded. Before: nine compartments at once. */
test('Make a video is one box: who, like which video, the words, one big button; place, clothes and the rest folded under it; the earlier ones three across', () => {
  const X = R('studio/remix.js'), C = R('studio/remix.css'), B = R('studio/box-pages.css'), P = R('studio/pages.js');
  const cp = X.slice(X.indexOf('  function compHTML()'), X.indexOf('  function sw2(')); assert.ok(cp.indexOf('id="rxSlots"') < cp.indexOf('class="rx-words bx-t bx-low bx-k-blue"') && cp.indexOf('id="rxText"') < cp.indexOf('class="rx-bar') && cp.indexOf('class="rx-bar') < cp.indexOf('id="rxRoute"') && cp.indexOf('id="rxRoute"') < cp.indexOf('class="ho-more rx-more"') && cp.indexOf('class="ho-more rx-more"') < cp.indexOf('id="rxSort"') && cp.indexOf('id="rxSort"') < cp.indexOf('id="rxOpts"'), 'who, words, button, what it costs, the rest folded');
  for (const k of [/* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): two big ones, you and the video, and under them place and clothes in words. Before: three side by side, bx-2, the look in amber */ "step(1, 'data-rx=\"you\"'", "step(2, 'data-rx=\"like\"'", 'rx-slotw', "mini('spot', 'amber'", "mini('wear', 'pink'", 'rx-sort bx-t bx-3 bx-low']) assert.ok(X.includes(k), k);
  assert.match(C, /\.rx-stage:not\(:empty\)\+\.rx-comp \.rx-way\.ld-btn--primary\{background:rgba\(255,255,255,\.08\)/, 'never two filled buttons'); assert.match(X, /end = ALL \|\| n <= 6 \? n : 6/); assert.match(X, /if \(k === 'allEarly'\) \{ ALL = true; return paintEarly\(\); \}/);
  assert.match(X, /bad && route\(d\.mode\) !== 'app' \? ' is-calm'/, 'no red sign for a known state'); assert.match(R('studio/ai-shelf.js'), /W\.StudioShelf = \{redraw: tell, pic: pic,/); /* 31 Dec 2026, 13:38: redraw, for the choice Free or Pro */
  assert.doesNotMatch(P, /rx-s-/, 'its pages are trays too'); assert.match(B, /\.bx-pgb \.rx-foot\{/); assert.equal((X.match(/<section class="rx-part bx-t/g) || []).length, 3, 'your photos, your Studio pictures, the clothes in words');   /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): the photo of clothes is one of the choices now. Before: 4 */
});
test('You in your videos: photos, places and voice are a compartment each; the Food video: a lit door for the photo, the plate, a row per video', () => {
  const M = R('studio/me.js'), A = R('studio/ai-media.js'), B = R('studio/box-pages.css');
  for (const k of ['me-s bx-t bx-top bx-k-violet', 'me-s me-where bx-t bx-k-amber', 'me-s bx-t bx-k-teal']) assert.ok(M.includes('<section class="' + k + '"><h2 class="me-h"><i class="bx-i"'), k);
  for (const k of ['am-pickf bx-t bx-top bx-high bx-k-amber', 'am-plate bx-t', 'am-parts bx-t bx-k-green', 'am-row bx-t bx-low']) assert.ok(A.includes(k), k); assert.doesNotMatch(A, /class="btn am-row"/);
  assert.match(A, /\.am-food>\*\{flex:none\}/, 'nothing is squeezed'); assert.match(B, /:is\(#aiuse,#amFood\)\.view\.on\{display:block;overflow-y:auto/, 'the page scrolls, the tray is whole');
});

/* 30 Dec 2026: the widget room */
test('the widget room is a bento box: every room a tray, its cards compartments, loaded after the sheets of its rooms', () => {
  const C = R('ward-box.css'), IX = R('index.html');
  assert.ok(IX.indexOf('href="ward-box.css') > IX.indexOf('href="workout-room.css') && IX.indexOf('href="ward-box.css') > IX.indexOf('href="my-stats.css'), 'last'); assert.match(IX, /id="wdCss" data-tb-keep href="ward-box\.css/); assert.ok(R('sw.js').includes('"ward-box.css"'), 'offline too');
  for (const k of ['days', 'kitchen', 'move', 'cycle', 'settings']) assert.ok(C.includes('[data-room=' + k + ']'), k);
  for (const c of ['.ms-t.ms-t', '#kgOv .kg-zone', '.wk .wk-tile', '.cyw-card', '#cmePage .cme-list', '.yd-card']) assert.ok(C.includes(c), c);
  const body = C.replace(/\/\*[\s\S]*?\*\//g, ''); assert.ok(!/blur\(|animation:|border-radius:(?:50%|999px)/.test(body), 'no blur, no motion, no circles'); assert.ok(!/#mv-player|#mmOv|data-wk-full/.test(body), 'a running workout is left alone');
  assert.match(C, /\.wk-tiles>:last-child:nth-child\(odd\)\{grid-column:1\/-1/, 'full rows');
});
test('the Kitchen is as tall as its food; a sheet takes the fixed frame and closing it gives the place back', () => {
  const C = R('ward-box.css'), K = R('fridge-kitchen.js');
  /* 30 Dec 2026: asked of its own child only (>), which is cheap */
  assert.match(C, /#kgOv\.kg-kitchen:not\(:has\(>\.kg-sheet:not\(\[hidden\]\)\)\)\{height:auto!important;overflow:visible!important\}/);
  assert.match(K, /if \(sh\.hidden && !ov\.__re\) \{ const b = roomBody\(\); ov\.__top = b \? b\.scrollTop : 0; \}/); assert.match(K, /if \(b && ov\.__top\) b\.scrollTop = ov\.__top;/);
});

/* 30 Dec 2026: the pages behind Settings */
test('the pages behind Settings are bento boxes: loaded with the widget room, a compartment per subject, no blur, no motion, no pills', () => {
  const C = R('settings-box.css'), IX = R('index.html'), body = C.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(IX.indexOf('href="settings-box.css') > IX.indexOf('href="ward-box.css'), 'after the widget room'); assert.match(C, /html:root:root:root:root:root:root:root body /, 'stronger than the sheets that come later'); assert.match(IX, /id="sbCss" data-tb-keep href="settings-box\.css/); assert.ok(R('sw.js').includes('"settings-box.css"'), 'offline too');
  for (const c of ['.cme-sub .sb-s', '.atm-grouped .atm-sec', '.pd-row.pd-row', '.n1-sheet .n1-row', '#waPanel .wa-group', '.fbk-ov .fbk-text', '.rm-ob-rules']) assert.ok(C.includes(c), c);
  assert.ok(!/blur\(|animation:|transition:|border-radius:(?:50%|999px)/.test(body)); assert.equal((body.match(/\{/g) || []).length, (body.match(/\}/g) || []).length, 'every rule is closed');
});
test('About, Privacy and Feedback write their compartments; every one that opens is closed', () => {
  const n = (s, x) => s.split(x).length - 1, about = R('home-settings-sleep-v2.js'), chat = R('community-chat.js'), i = chat.indexOf('function settings(){const m=own()'), priv = chat.slice(i, chat.indexOf('\n', i)), fb = R('feedback.js');
  assert.equal(n(about, '<section class="sb-s'), 4); assert.equal(n(about, '</section>'), n(about, '<section '));
  assert.equal(n(priv, '<section class="sb-s'), 4); assert.equal(n(priv, '</section>'), 4); assert.ok(chat.includes("seenT:['What others see','Was andere sehen','Lo que ven los demás']"));
  assert.equal(n(fb, '<section class="sb-s'), 1); assert.match(fb, /fbk-limits">' \+ esc\(t\.limits\) \+ '<\/p><\/section>'/);
});
test('the Kitchen\'s inner pages and the pages around a workout are boxes; a note never lies on the food being tapped', () => {
  const W = R('ward-box.css'), S = R('settings-box.css'), lay = S.slice(S.indexOf('@layer wkfull{'));
  for (const c of ['.kg-sheet .kg-addf:not(.kg-has)', '.kg-sheet .kg-list', '.kg-sheet .kp-list', '.kg-recs .kg-rec']) assert.ok(W.includes(c), c);
  /* 30 Dec 2026: the one notice (notice.js, tests/notice-20261230.test.cjs) */ assert.match(R('fridge-kitchen.js'), /cls: ov\.querySelector\('\.kg-sheet:not\(\[hidden\]\)'\) \? 'is-top' : ''/); assert.match(R('notice.css'), /#toast\.lwn\.is-top,html\.kb-open #toast\.lwn\{left:70px;/); assert.match(W, /@media \(max-width:350px\)\{/);
  assert.ok(S.includes('@layer wkfull{'), 'workout-room.css writes those pages in this layer'); for (const c of ['.co-ov .co-ch:not(.on)', '#mmOv .mm-sheet:not(.mm-ask) .mm-rt']) assert.ok(lay.includes(c), c);
  assert.ok(!/#mv-player|mm-stage|mm-cv|mm-video/.test(lay.replace(/\/\*[\s\S]*?\*\//g, '')), 'the running workout is left alone');
});
test('sit down on the floor: three poses, one at a time, nobody is squashed', () => {
  const J = R('coach.js'), C = R('coach.css'); for (const p of ['co-p1', 'co-p2', 'co-p3']) assert.ok(J.includes('class="co-fig ' + p + '"'), p); assert.doesNotMatch(C, /scaleY\(|coSit/); assert.match(C, /\.co-p3 \{ opacity: 1;/, 'Reduce Motion still shows a pose');
});
test('30 Dec: one place gives the whole app the bento colours; Chat, For You and Ranking are boxes; Ranking and Weight sheets are pages', () => {
  const B = R('bento-app.css'), I = R('index.html'), one = n => assert.equal((I.match(new RegExp('id="' + n + '"', 'g')) || []).length, 1, n);
  one('bxaCss'); one('sbCss'); one('wdCss'); assert.match(I, /id="bxaCss" data-tb-keep href="bento-app\.css/); assert.match(R('sw.js'), /STATIC\.push\("bento-app\.css"\)/);
  for (const t of ['--rf-bg', '--rf-frost', '--rf-glass', '--ld-bg', '--ld-frost', '--ld-glass-fill', '--nm-glass', '--nm-active', '--rm-glass', '--lg-blue']) assert.ok(B.includes(t + ':'), t);
  assert.doesNotMatch(B, /blur\(|animation:|transition:|border-radius:(50%|999px)/); assert.equal(B.split('{').length, B.split('}').length);
  assert.match(B, /--bx-k:var\(--chat-color,#5eead4\)/, 'a message has its sender\'s colour'); assert.match(B, /\.rk-lad-wrap\.rk-lad-wrap/); assert.match(B, /\.bs-ov\.bs-ov/);
});
test('30 Dec: Privacy, People, Look, About, Body sound and the Community rules look the same from wherever they are opened', () => {
  assert.match(R('people-directory.js'), /'pd-ov cme-sub'/); assert.match(R('atmosphere.js'), /'atm-ov cme-sub'/); assert.match(R('world-audio.js'), /classList\.add\('cme-sub'\)/);
  assert.match(R('home-settings-sleep-v2.js'), /'ss2-about-ov cme-sub'/); assert.match(R('community-chat.js'), /ov\.classList\.add\('cme-sub'\)/); assert.match(R('community-rooms-ui.js'), /rm-ob-card-wrap cme-sub"/);
});
test('30 Dec: a tapped message is lit as a whole box and its heart stays clear of the Back button', () => {
  const C = R('community-chat.js'); assert.match(C, /const cardEl=\(bub\.closest&&bub\.closest\('\.cm-msg\.cm-tpost,\.cm-msg\.lm-post'\)\)\|\|bub/); assert.match(C, /bar\.style\.left=Math\.max\(hx\(bw\),offBack\(bt\)\)/);
});
test('30 Dec: the Kitchen as its own page, the running workout and the evening catch-up stand on the same ground; the points stay clear of Back', () => {
  const B = R('bento-app.css'), W = R('ward-box.css'); assert.ok(W.includes(':is(#rdWard3#rdWard3#rdWard3,body) #kgOv.kg.kg')); assert.doesNotMatch(W, /#rdWard3#rdWard3#rdWard3 #kgOv/);
  assert.match(B, /#kgOv#kgOv\.kg\{--ld-bg:var\(--gr,#050505\)/); /* 30 Dec 2026: the ground follows the mode, atmosphere-core.js ground() */ assert.match(B, /@layer wkfull\{#mv-player#mv-player\{background-color:var\(--gr,#050505\)!important/); assert.match(B, /\.ec-top>\.ec-pts\{order:3;justify-self:end!important\}/);
});
test('30 Dec: Settings and the posting pages: every group is a lit box on the black ground', () => {
  const B = R('bento-app.css'); for (const c of ['#cmePage#cmePage{', '#ydOv#ydOv.yd-ov{', '.cme-sec:nth-of-type(4) .cme-list', '.r3f-post .si-row', '.si-card.si-card', '.pg-head.pg-head']) assert.ok(B.replace(/,html[^{]*(?=\{)/g, '').includes(c) || B.includes(c), c);
});
