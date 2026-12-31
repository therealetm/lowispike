/* 16 Dec 2026 (Emmanuel: "the camera is fine, but we don't actually have a creator space ... turn camera into creator ... Turn it to
   studio. And then have it look like a TikTok account ... with a big record button ... the red thingy. So when they click on that,
   obviously then the camera opens"). The middle tab of the Studio's top bar is "Studio": the person's creator space
   (studio/space.js) with one round red record button that opens the camera. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HOME = R('studio/home.js'), SPACE = R('studio/space.js'), HUB = R('studio/hub.css'), SH = R('studio/index.html'), CAM = R('studio/cam.js'), FRAME = R('studio-frame.js');
const J = x => JSON.parse(JSON.stringify(x));
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); const j = src.indexOf('\n  function ', i + 10); return src.slice(i, j > 0 ? j : undefined); };

/* studio/space.js in a small fake Studio: an account, the phone's stores as plain data */
function boot(lang, o) {
  o = o || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const store = {};
  const W = {
    STUDIO: {L: lang, esc, EYE: '<svg class="eye"></svg>', fmtViews: n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(n || ''),
      sw: () => o.sw || [], cover: x => '<div class="cv" data-cover="' + esc(x.id) + '"></div>'},
    StudioAcc: {avatar: (a, n) => '<span class="av" data-size="' + n + '"></span>', list: () => [o.acc || {}]},
    StudioVM: {rolls: () => o.rolls || []},
    localStorage: {getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }},
    location: {pathname: '/studio/', href: '/studio/?hub=1'},
    indexedDB: null
  };
  vm.runInNewContext(SPACE, {window: W, document: {}, URL: {createObjectURL: () => 'blob:x'}, setTimeout, Promise, JSON, Date, Math, parseInt, String, Array, Object});
  const SP = W.StudioSpace;
  if (o.data) Object.assign(SP.data(), o.data);
  return {SP, W, store};
}
const NOW = 1797400000000, tid = ago => (NOW - ago).toString(36) + 'abcd';
const FULL = () => ({
  acc: {id: 'a1', name: 'Sunny Kitchen', handle: '@sunny.kitchen', followers: 12400, bio: 'Easy recipes.',
    spoken: [{id: 's1', text: 'What my Sunday really looks like'}, {id: 's2', text: 'I ate eggs every day for a week'}],
    wins: [{t: '3 things I stopped doing after 30', ts: 5}, {t: 'I ate eggs every day for a week', ts: 4}], liked: [{t: 'You do not need a plan.', ts: 3}, {t: '3 things I stopped doing after 30', ts: 2}], drafts: [{text: 'an old note', ts: 1}]},
  data: {acc: 'a1', made: [{id: 'm1', ts: NOW - 10, kind: 'talk', text: 'Nobody tells you', thumb: 'data:image/jpeg;base64,AA'}, {id: 'm2', ts: NOW - 900, kind: 'photo', text: '', thumb: ''}],
    takes: [{id: 'k1', textId: 's2', text: 'I ate eggs every day for a week', at: NOW - 50, thumb: null}], trayP: [{id: tid(300), thumb: 'data:image/jpeg;base64,BB'}], trayB: [{id: tid(400), thumb: ''}]},
  rolls: [{id: 'b1', name: 'kitchen.mp4', dur: 74, thumb: 'data:image/jpeg;base64,CC', ts: NOW - 600}],
  sw: [{id: 'V1', src: 'share', creator: 'Calm Coach', views: 2400000, ts: 9}, {id: 'V2', own: true, creator: 'Fit Demo', ts: 8}, {id: 'V3', creator: 'From the file'}, {id: 'V4', src: 'share', hide: true}]
});

test('the top bar: Swipe file, Studio (where Camera was), Download; the middle tab is a real tab and no longer opens the camera', () => {
  const rail = fnBody(HOME, 'railHTML');
  const a = rail.indexOf("tabB('swipe'"), b = rail.indexOf("tabB('me', t('tCam'))"), c = rail.indexOf("tabB('dl'");
  assert.ok(a > 0 && b > a && c > b, 'Swipe file, Studio, Download');
  assert.doesNotMatch(rail, /camgo/, 'no tab opens the camera directly any more');
  assert.match(HOME, /tCam: \['Studio', 'Studio', 'Studio'\]/, 'the tab is called Studio in English, German and Spanish');
  assert.doesNotMatch(HOME, /tCam: \['Camera'/);
  assert.match(HOME, /var HT = 'swipe'/, 'the Swipe file stays the tab you land on');
  assert.match(fnBody(HOME, 'hubPaint'), /var SP = HT === 'me' \? W\.StudioSpace : null; if \(SP\) SP\.load\(A\(\)\);/);
  assert.match(fnBody(HOME, 'hubPaint'), /SP \? SP\.html\(A\(\)\) : youHTML\(\)/, 'the Studio tab draws the creator space');   /* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): the page has no sub-tab any more. Before: SP.html(A(), CSUB) */
  assert.match(fnBody(HOME, 'hubPaint'), /HT === 'me' \? t\('tCam'\)/, 'the panel is named after its tab');
});

test('the record button opens the camera the way the Camera tab did, and the camera X comes back to the Studio tab', () => {
  const { SP } = boot('en', {acc: {id: 'a1', name: 'Mia'}});
  const h = SP.html({id: 'a1', name: 'Mia'}, 'vid');
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the red button stands in its own red compartment, first of the ways to make a video. Before: fixed over the foot of the page, where it covered the names of the videos under it. */
  assert.match(h, /<button type="button" class="bx-t bx-3 bx-high cs-film cs-mk bx-k-red[^"]*" data-h="camgo"><span class="cs-rec" aria-hidden="true"><span><\/span><\/span><span class="cs-mk-tx"><b>Dual camera<\/b>/, 'one record button, the same action as the old Camera tab');
  assert.equal((h.match(/data-h="camgo"/g) || []).length, 1);
  assert.match(HOME, /if \(k === 'camgo'\) \{ try \{ W\.location\.href = W\.location\.pathname; \}/, 'studio/ without hub: the camera, full screen');
  assert.match(HOME, /if \(ht0 === 'swipe' \|\| ht0 === 'dl' \|\| ht0 === 'you' \|\| ht0 === 'me'( \|\| ht0 === 'school')?\) HT = ht0;/, 'the Studio tab is remembered for the visit (29 Dec 2026: the Swipe file too, because it is no longer always the first)');   /* 20 Dec 2026: the School tab too */
  assert.match(HOME, /if \(k === 'tab'\) \{ var nt = b\.dataset\.t; if \(P\.get\('folder'\)\) P\.close\('folder'\); W\.scrollTo\(0, 0\); if \(nt === HT\) return; HT = nt; try \{ W\.sessionStorage\.setItem\('lowi\.studio\.hubtab', HT\);/);
  assert.match(CAM, /hub=1\/\.test\(new URL\(D\.referrer\)\.search\) && W\.history\.length > 1\) \{ W\.history\.back\(\); return; \}/, 'X = exactly one step back, to studio/?hub=1');
  assert.match(CAM, /OLD_ROUTE = \/\[\?&\]\(owner\|s=\|hub=1\)\//, 'studio/?hub=1 is never the camera');
  assert.match(FRAME, /const HUB = 'studio\/\?hub=1'/); assert.match(FRAME, /on = isOpen\(\) && !\/\[\?&\]hub=1\/\.test\(q\)/, 'the camera still fills the screen inside the app');
  for (const [l, w] of [['en', 'Dual camera'], ['de', 'Dual-Kamera'], ['es', 'Cámara dual']]) assert.match(boot(l).SP.html({id: 'a'}, 'vid'), new RegExp('data-h="camgo"><span class="cs-rec"[^]*?<b>' + w + '</b>'));
});

test('the profile: picture, name, @name, followers only when the account has them, and four real numbers on the four folders', () => {
  /* 31 Dec 2026: behind the door My things (DECISIONS.md "The Studio asks one thing at a time"). Before: on the front page. */
  const f = FULL(), { SP } = boot('en', f), h = SP.mineHTML(f.acc); assert.match(SP.html(f.acc, 'vid'), /data-h="csMine"/);
  assert.match(h, /class="cs-av" data-h="accounts" aria-label="Switch account: Sunny Kitchen"><span class="av" data-size="84">/);
  assert.match(h, /class="cs-name" data-h="accounts"[^>]*><b>Sunny Kitchen<\/b>/);
  assert.match(h, /<p class="cs-handle">@sunny\.kitchen · 12\.4K followers<\/p>/);
  assert.match(h, /<p class="cs-bio">Easy recipes\.<\/p>/);
  assert.deepEqual(JSON.parse(JSON.stringify(SP.counts(f.acc))), {vid: 4, pho: 2, idea: 5, sav: 2});
  /* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): the four numbers were tabs over one wall of tiles; now each is a folder that opens as its own page. */
  const folds = [...h.matchAll(/class="bx-t bx-low bx-3 cs-fold [^"]*" data-h="csFold" data-s="(\w+)" aria-label="([^"]+)">[\s\S]*?<span class="cs-ft"><b>([^<]+)<\/b><small>(\d+)<\/small>/g)].map(m => [m[1], m[2], m[3], m[4]]);
  assert.deepEqual(folds, [['vid', 'My clips: 4', 'My clips', '4'], ['pho', 'Photos: 2', 'Photos', '2'], ['idea', 'Ideas: 5', 'Ideas', '5'], ['sav', 'Saved: 2', 'Saved', '2']]);
  assert.doesNotMatch(h, /role="tab|class="cs-tile |cs-grid"/, 'no wall of tiles on the front page');
  /* an account without @name or followers: no made-up number, a way to add the name instead */
  const e = boot('en').SP.mineHTML({id: 'x', name: 'Mia'});
  assert.doesNotMatch(e, /followers/); assert.match(e, /<button type="button" class="cs-handle cs-add" data-h="accounts">Add your @name<\/button>/);
  assert.doesNotMatch(Object.values(boot('en').SP._T).flat().join(' '), /\blikes\b|views|Aufrufe|vistas/i, 'no likes or views counter is invented');
  assert.match(HOME, /if \(k === 'csFold'\) return W\.StudioSpace && W\.StudioSpace\.fold\(a, b\.dataset\.s\);/);
});

test('Videos: what was made with the camera, Talking recordings, B-rolls and the camera\'s clip tray, newest first, each with its own door', () => {
  const f = FULL(), { SP } = boot('en', f), l = SP.lists(f.acc).vid;
  assert.deepEqual(J(l.map(x => x.k + ':' + x.id)), ['made:m1', 'take:k1', 'clip:' + tid(400), 'roll:b1']);
  const h = SP.foldHTML(f.acc, 'vid');
  assert.match(h, /class="cs-tile cs-made" data-h="csMade" data-id="m1" data-k="made" aria-label="Video you made: Nobody tells you"><span class="cs-im" style="background-image:url\(&quot;data:image\/jpeg;base64,AA&quot;\)">/);
  assert.match(h, /class="cs-tile cs-take" data-h="csTake" data-id="k1" data-k="take" aria-label="Recording: I ate eggs every day for a week"><span class="cs-tx"><q>I ate eggs every day for a week<\/q>/, 'no picture: the text is the tile');
  assert.match(h, /class="cs-tile cs-roll" data-h="csRoll" data-id="b1" data-k="roll" aria-label="B-roll: kitchen\.mp4">[\s\S]*?<i>1:14<\/i>/, 'a B-roll shows how long it is');
  assert.match(h, /data-h="csTray" data-id="[a-z0-9]+" data-k="clip" aria-label="Camera clip 1"/);
  assert.equal((h.match(/class="cs-tile /g) || []).length, 4);
  /* the doors (studio/home.js) */
  assert.match(HOME, /if \(k === 'csMade'\) return W\.StudioSpace && W\.StudioSpace\.openMade\(b\.dataset\.id\);/);
  assert.match(HOME, /if \(k === 'csTray'\) return W\.StudioSpace && W\.StudioSpace\.useTray\(b\.dataset\.k, b\.dataset\.id\);/);
  assert.match(HOME, /if \(k === 'csRoll'\) \{ outOfFold\(\); HV = 'work'; if \(a && a\.mode !== 'broll'\) W\.StudioAcc\.update\(a\.id, \{mode: 'broll'\}\); if \(v\) v\.pick\(b\.dataset\.id\);/, 'a B-roll opens its editor (Text on a video)');
  assert.match(HOME, /if \(k === 'csTake'\)[\s\S]{0,400}W\.StudioSpoken\.feed\(a, ci\); return recsPage\(\); \}/, 'a recording plays in the feed that already plays recordings');
});

test('Photos, Ideas and Saved: only what is really kept; a text is listed once; hidden and foreign Swipe file cards stay out', () => {
  const f = FULL(), { SP } = boot('en', f), l = SP.lists(f.acc);
  assert.deepEqual(J(l.pho.map(x => x.k)), ['pic', 'made']);
  assert.deepEqual(J(l.idea.map(x => x.k + ':' + x.text)), ['talk:What my Sunday really looks like', 'saved:3 things I stopped doing after 30', 'saved:I ate eggs every day for a week', 'saved:an old note', 'liked:You do not need a plan.']);
  assert.deepEqual(J(l.sav.map(x => x.id)), ['V1', 'V2']);
  const hi = SP.foldHTML(f.acc, 'idea');
  assert.match(hi, /data-h="csText" data-id="s1" data-k="talk" aria-label="Text to film: What my Sunday really looks like"/);
  assert.match(hi, /data-h="csText" data-id="" data-k="liked" aria-label="Liked text: You do not need a plan\."/);
  assert.match(HOME, /if \(k === 'csText'\) \{ if \(b\.dataset\.k !== 'talk'\) return textsPage\(b\.dataset\.k\); outOfFold\(\); HV = 'work';/, 'liked and saved texts open Your texts on that tab; a text to film opens Talking');
  const hs = SP.foldHTML(f.acc, 'sav');
  assert.match(hs, /data-h="csCard" data-id="V1" data-k="card" aria-label="Calm Coach"><div class="cv" data-cover="V1"><\/div><span class="cs-bd"><svg class="eye"><\/svg><i>2\.4M<\/i>/, 'the Swipe file\'s own cover, the views it really has');
  assert.match(HOME, /if \(k === 'csCard'\) return S\.openCard && S\.openCard\(b\.dataset\.id\);/, 'the card opens in the Swipe file\'s viewer');
  assert.match(SH, /StudioHome\.repaint\('swipe'\); if \(window\.StudioHome && StudioHome\.space\) StudioHome\.space\(\);/, 'a newly saved video shows up without a reload');
});

/* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the red button is not on the folder's page, so the words no longer point at it; the empty folder has the way to the camera itself. Before: the words named the red button in all three languages. */
test('empty states say in words what is missing and lead to the camera (EN/DE/ES); an unknown folder falls back to the clips', () => {
  for (const [l, words] of [['en', ['No clips yet', 'Open the camera', 'No photos yet', 'No ideas yet', 'Nothing saved yet', 'Open the Swipe file']],
    ['de', ['Noch keine Clips', 'Kamera öffnen', 'Noch keine Fotos', 'Noch keine Ideen', 'Noch nichts gespeichert', 'Swipe-Datei öffnen']],
    ['es', ['Aún no hay clips', 'Abrir la cámara', 'Aún no hay fotos', 'Aún no hay ideas', 'Aún no hay nada guardado', 'Abrir el archivo de swipe']]]) {
    const { SP } = boot(l), a = {id: 'a', name: 'Mia'};
    const all = SP.subs.map(s => SP.foldHTML(a, s)).join('');
    for (const w of words) assert.ok(all.includes(w), l + ': ' + w);
    assert.equal((all.match(/class="cs-tile /g) || []).length, 0);
    assert.match(SP.foldHTML(a, 'sav'), /class="bx-btn cs-eb" data-h="tab" data-t="swipe"/, 'the empty Saved tab leads to the Swipe file');
    assert.match(SP.foldHTML(a, 'nope'), /<div class="bx cs" data-sub="vid">/); assert.match(SP.foldHTML(a, 'vid'), /data-h="camgo"/);
  }
  const T = boot('en').SP._T;
  for (const k of Object.keys(T)) { assert.equal(T[k].length, 3, k + ' EN/DE/ES'); for (const s of T[k]) assert.ok(s && s.length <= 110, k + ' is short'); }
});

test('the camera leaves a small note of what was saved or posted, once per take; the creator space only reads', () => {
  const mk = fnBody(CAM, 'madeKeep');
  assert.match(mk, /if \(!own \|\| own\.made\) return Promise\.resolve\(\); own\.made = 1;/, 'once per take');
  assert.match(mk, /cv\.width = 180; cv\.height = 320;/, 'a small picture, not the video');
  assert.match(mk, /keptPut\('made', \[o\]\.concat\(Array\.isArray\(l\) \? l : \[\]\)\.slice\(0, MADE_MAX\)\)/); assert.match(CAM, /var MADE_MAX = 60;/);
  assert.match(CAM, /W\.StudioAcc\.win\(ST\.text, 'spoken'\); madeKeep\(r, r\.kind === 'photo' \? 'photo' : 'broll', \$\('cmReview'\)\.querySelector\('\.cm-rv'\), false\); \} \}\);/);
  assert.match(CAM, /W\.StudioAcc\.win\(ST\.text, 'spoken'\); madeKeep\(tk, 'talk', CLIPV, tk\.mir\); \} \}\);/);
  assert.equal((CAM.match(/madeKeep\(/g) || []).length, 4, 'only after a successful save or post (31 Dec 2026, night: and after Save both)');
  /* space.js never creates a database and writes one key only: which tray item the camera should use */
  assert.match(fnBody(SPACE, 'openOld'), /r\.onupgradeneeded = function \(\) \{ try \{ r\.transaction\.abort\(\); \}/);
  /* changed 16 Dec 2026, later (space-delete, Emmanuel: "add a X toggle ... it needs to be actually deleted"): the X of a tile now
     writes too (tests/space-delete-20261216.test.cjs); it still never creates or drops a database, and opening a tile writes one key */
  assert.doesNotMatch(SPACE, /createObjectStore|deleteDatabase/);
  assert.equal((fnBody(SPACE, 'useTray').match(/'readwrite'/g) || []).length, 1); assert.match(fnBody(SPACE, 'useTray'), /put\(id, 'sel\.' \+ m\)/);
  assert.match(fnBody(SPACE, 'load'), /\(DATA\.acc === id && !again\)\) return Promise\.resolve\(DATA\);/, 'read once per visit, not on every repaint');
});

test('a made video opens a page with its picture, its text and Film it again; a tray picture opens the camera with it in use', () => {
  const f = FULL(), b = boot('de', f), pushed = [];
  b.W.StudioPages = {push: (id, o) => { pushed.push([id, o]); }, close: () => {}};
  assert.equal(b.SP.openMade('m1'), true); assert.equal(b.SP.openMade('zz'), false);
  const [id, o] = pushed[0]; assert.equal(id, 'made'); assert.equal(o.title, 'Dein Video');
  assert.match(o.html, /<img class="cs-m-im" src="data:image\/jpeg;base64,AA" alt="">/); assert.match(o.html, /<p class="cs-m-tx">Nobody tells you<\/p>/);
  assert.match(o.html, /Die Datei selbst liegt in der Galerie deines Handys\./, 'it says where the file is: the app does not keep it');
  assert.match(o.html, /data-cs="again">Nochmal aufnehmen<\/button>/);
  assert.match(fnBody(SPACE, 'toCam'), /if \(o && o\.text != null\) st\.text = String\(o\.text\); if \(o && \/\^\(talk\|photo\|broll\)\$\/\.test\(o\.mode \|\| ''\)\) st\.mode = o\.mode;/);
  assert.match(SPACE, /var SKEY = 'lowi\.studio\.cam\.v1'/); assert.match(CAM, /SKEY = 'lowi\.studio\.cam\.v1'/, 'the camera\'s own settings key');
});

test('the look: 3 tiles across at 9:16, the big red button in its own compartment, 44 px targets, Reduce Motion', () => {
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the folder is a tray of six columns, a tile takes two; the button is 84 px and no longer lies over the page. Before: .cs-grid of three, .cs-recw fixed with 108 px kept free under it, 76 px. */
  assert.match(HUB, /\.cs-grid>\.cs-cell\{grid-column:span 2\}/);
  assert.match(HUB, /\.cs-tile\{[^}]*aspect-ratio:9\/16/);
  assert.doesNotMatch(HUB, /cs-recw/); assert.match(HUB, /\.bx-t\.cs-film\{grid-row:span 3;/ /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): three AI videos beside it. Before: span 2 */);
  assert.match(HUB, /\.cs-rec\{[^}]*width:84px;height:84px;[^}]*border:4px solid #fff/); assert.match(HUB, /\.cs-rec span\{[^}]*background:linear-gradient\(160deg,#ff5b5b,#e5143c\)/);
  assert.match(HUB, /\.bx-t\.cs-fold\{[^}]*min-height:78px/); assert.doesNotMatch(HUB, /\.cs-stat\b/); assert.match(HUB, /\.cs-name\{[^}]*min-height:44px/); assert.match(HUB, /\.bx-btn\.cs-eb\{[^}]*min-height:48px/); assert.match(HUB, /button\.cs-handle\{[^}]*min-height:44px/);
  assert.doesNotMatch(HUB, /\.cs-rec span\{[^}]*transition/, 'nothing on the button moves by itself; the press is the compartment\'s, bento.css, which answers Reduce Motion');
  assert.match(FRAME, /d\.documentElement\.style\.setProperty\('--nav-b', \(gap \|\| 72\) \+ 'px'\)/, 'the frame tells the Studio how high the navigation is');
  assert.doesNotMatch(HUB.slice(HUB.indexOf('the creator space')), /backdrop-filter|animation:/, 'no blur or looping animation on the repeated tiles');
});

test('loaded once, in order, with fresh versions; no other app\'s name on the page', () => {
  const at = x => SH.indexOf('<script src="' + x);
  assert.ok(at('space.js?v=') > at('accounts.js?v=') && at('space.js?v=') > at('video-machine.js?v=') && at('space.js?v=') < at('home.js?v='), 'space.js before home.js');
  assert.equal((SH.match(/<script src="space\.js/g) || []).length, 1);
  assert.match(SPACE, /if \(!S \|\| W\.StudioSpace\) return;/, 'idempotent');
  /* 30 Dec 2026, evening: but the camera says what it makes (Emmanuel: "our camera within the studio is special because it is a dual camera, TikTok and YouTube. You just call it the camera as if it's nothing special") */
  const T = boot('en').SP._T, strings = Object.entries(T).filter(e => e[0] !== 'filmS').map(e => e[1]).flat().join(' ');
  assert.doesNotMatch(strings, /tiktok|snapchat|instagram/i); assert.equal(T.film.join(' | '), 'Dual camera | Dual-Kamera | Cámara dual'); T.filmS.forEach(w => assert.match(w, /TikTok\u00a0\+\u00a0YouTube$/));
  assert.match(HOME, /space: function \(\) \{ if \(HT === 'me'\) soon\(\); \}/); assert.match(HOME, /if \(W\.StudioSpace\) W\.StudioSpace\.on\(soon\);/);
});
