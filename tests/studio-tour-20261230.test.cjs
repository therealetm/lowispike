/* 30 Dec 2026. The owner: "Another thing needs a more detailed tutorial, which is the Creator Studio. After the people have entered, that
   needs like an extra tutorial, so that they understand exactly what to do and how to use it." studio/tour.js, tour-words.js, tour.css. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const K = require('../studio/tour-words.js'), T = R('studio/tour.js'), CSS = R('studio/tour.css'), PG = R('studio/pages.js'), HOME = R('studio/home.js'), SP = R('studio/space.js'), PAGE = R('studio/index.html');
const step = id => K.STEPS.find(s => s.id === id), said = s => s.replace(/\{n\}/g, require('../studio/connect-core.js').HELPER.name);      /* 30 Dec, later: the one name stands in HELPER only */

/* 30 Dec 2026, evening: "today" came in (what the app's own AI does for free every day, ../ai-share.js). Before: seventeen. */
/* 31 Dec 2026 (DECISIONS.md "The Studio asks one thing at a time"): eleven. Before: eighteen. */
test('eleven cards in the order of a first video, short, in three languages', () => {
  assert.deepStrictEqual(K.STEPS.map(s => s.id), ['hello', 'save', 'remake', 'cook', 'make', 'send', 'ready', 'film', 'more', 'school', 'done']);
  for (const s of K.STEPS) for (const i of [0, 1, 2]) {
    assert.ok(s.t[i] && s.t[i].length <= 28, s.id + ' title: ' + s.t[i]); assert.ok(s.s[i].length >= 60 && s.s[i].length <= 215, s.id + ' ' + K.LANGS[i] + ': ' + s.s[i].length);
    for (const one of s.s[i].split(/(?<=[.?!])\s/)) assert.ok(one.split(/\s+/).length <= 26, s.id + ': ' + one);
    assert.ok(!/[—–]|\bMCP\b|\bAPI\b|assistant|Assistent|asistente|billing|queue/i.test(s.t[i] + s.s[i]), 'plain words: ' + s.id);
  }
  for (const k in K.UI) assert.strictEqual(K.UI[k].length, 3, k);
  assert.ok(K.STEPS.every(s => ['me', 'you', 'swipe', 'dl', 'school'].includes(s.tab))); assert.strictEqual(K.STEPS.filter(s => s.last).length, 1);
});

test('a button is called what the screen calls it, in every language', () => {
  const says = (id, file, en) => { const src = R(file), i = src.indexOf("['" + en + "', '"); assert.ok(i > 0, file + ' ' + en); const l = new Function('return ' + src.slice(i, src.indexOf(']', i) + 1))(); l.forEach((w, n) => assert.ok(step(id).s[n].includes(w), id + ' ' + K.LANGS[n] + ' says "' + w + '"')); };
  says('remake', 'studio/remix-core.js', 'Remake this video'); says('more', 'studio/space.js', 'More');
  /* 31 Dec 2026: and it says who sends it. Before: "your AI app makes a free preview" */ assert.match(step('send').s[0], /you copy one message and send it to \{n\} yourself\. Only then/); assert.match(step('send').s[1], /selbst an \{n\}/); assert.match(step('send').s[2], /mandas tú a \{n\}/);
  for (const [id, en] of [['cook', 'Cooking video'], ['film', 'Dual camera' /* 30 Dec 2026, evening: named for what it is; before: Film yourself */]]) { const i = SP.indexOf("['" + en + "', '"), l = new Function('return ' + SP.slice(i, SP.indexOf(']', i) + 1))(); assert.deepStrictEqual(step(id).t, l, en); }
});

test('what a card points at exists', () => {
  const all = HOME + SP + R('studio/remix.js') + R('studio/me.js') + R('studio/ai-shelf.js') + R('studio/school.js') + PAGE + R('studio/swipe-share.js') + R('studio/plan.js');
  for (const s of K.STEPS) for (const q of [...s.at, ...(s.instead || [])]) { const m = q.match(/\[data-(\w+)="(\w+)"\]$/), c = q.match(/\.([\w-]+)$/);
    if (m && m[1] === 't') assert.match(HOME, new RegExp("tabB\\('" + m[2] + "'")); else if (m) assert.ok(all.includes('data-' + m[1] + '="' + m[2] + '"') || new RegExp("(mkCard|row|one|tile|door)\\('" + m[2] + "'").test(all), q); else assert.ok(all.includes(c[1]), q); }
});

test('nothing starts by itself: one tile, one tap; then it lives behind More (31 Dec 2026; before: at the bottom of the Studio tab)', () => {
  assert.match(T, /if \(k === 'start'\) return start\(\);/); assert.strictEqual((T.match(/[^.\w]start\(\)/g) || []).length, 2, 'its own definition and the tap, nothing else');
  assert.match(HOME, /var th = HUBEL\.querySelector\('\.stt-host'\), tt = W\.StudioTour \? W\.StudioTour\.topHTML\(\) : '';/);
  assert.match(SP, /function moreHTML\(\) \{[^\n]*helpers\(\) \+ \(W\.StudioTour \? W\.StudioTour\.endHTML\(\) : ''\)/);
  assert.match(T, /function fresh\(\) \{ return HUB && !get\(KEY\) && !on; \}/); assert.match(T, /function endHTML\(\) \{ return HUB && !fresh\(\) \? tile\(false\) : ''; \}/);
  const at = s => { const i = PAGE.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('<script src="pages.js?v=') < at('<script src="tour-words.js?v=') && at('<script src="tour-words.js?v=') < at('<script src="tour.js?v=') && at('<script src="tour.js?v=') < at('<script src="home.js?v=')); at('<link rel="stylesheet" href="tour.css?v=');
});

test('one Back is one step, and the tour is never a page', () => {
  assert.match(PG, /\.sp-feed, #stTour';/); assert.match(PG, /if \(el\.id === 'stTour'\) \{ if \(W\.StudioTour\) W\.StudioTour\.close\(\);/);
  assert.strictEqual((PG.match(/toggle\('st-paged', (?:n|count\(\)) > tour\(\)\)/g) || []).length, 2); assert.match(PG, /if \(t && t\.id === 'stTour'\) t = null;/);
  assert.match(T, /if \(opened && Date\.now\(\) - seen > 250 && !P\.get\(opened\)\) \{ opened = ''; return go\(at - 1\); \}/, 'the page it opened was closed with Back: one card back');
  assert.match(R('studio/member.js'), /function gateNow\(\) \{ if \(W\.StudioTour && W\.StudioTour\.isOn\(\)\) return false;/, 'no price sheet over the tour');
  assert.match(T, /'lowi:studio-frame', function \(e\) \{ if \(e\.detail && e\.detail\.open === false\) close\(\); \}/, 'another room of the app: it is over and quiet');
  assert.match(R('studio/school.js'), /'lowi:studio-frame', function \(e\) \{ if \(AU && e\.detail && e\.detail\.open === false\) AU\.pause\(\); \}/, 'a voice note does not talk on over the rest of the app');
});

test('every card is recorded, and says what it shows', () => {
  const n = JSON.parse(R('voices/studio-tour-notes.json')), v = JSON.parse(R('voices/studio-tour.json')).cards;
  for (const s of K.STEPS) K.LANGS.forEach((l, i) => { const f = path.join(ROOT, 'studio/tour-voice', l, s.id + '.mp3'); assert.ok(fs.statSync(f).size > 15000, f);
    assert.strictEqual(n[l + '/' + s.id], crypto.createHash('sha256').update(said(s.s[i])).digest('hex').slice(0, 12), 'run tools/studio-tour-voice/build.py: ' + l + '/' + s.id); assert.strictEqual(v[s.id][l].say, said(s.s[i])); });
  for (const l of K.LANGS) assert.strictEqual(fs.readdirSync(path.join(ROOT, 'studio/tour-voice', l)).length, K.STEPS.length, 'no leftovers');
  assert.match(R('sw.js'), /\/tour-voice\\\/\[\^\/\]\+\\\/\[\^\/\]\+\\\.mp3\$\/\.test\(url\.pathname\)\) return;/);
  assert.match(R('voices/README.md'), /studio-tour\.json/);
  /* 30 Dec 2026, night (the owner: "Why is the tutorial voice still the old one & not [the assistant's] deep English voice"): one deep voice in
     every language until the recordings are in; before, three women's voices */
  const B = R('tools/studio-tour-voice/build.py'); assert.ok(!/Ava|Seraphina|Ximena/.test(B)); assert.match(B, /VOICES = \{l: '[\w-]+' for l in \('en', 'de', 'es'\)\}/); assert.strictEqual(new Set(n.voice.map(x => x.split('Neural')[0])).size, 1);
  assert.match(B, /\(same or k in notes\['own'\]\)/, 'a card somebody recorded is never read over'); for (const s of K.STEPS) assert.ok(R('voices/README.md').includes(s.id), 'asked for: ' + s.id);
});

/* 30 Dec 2026, night: the deep voice. An mp3 at 48 kbit/s has 6000 bytes a second. */
for (const l of ['en', 'de', 'es']) test('the deep voice in ' + l + ': every card is a whole sentence long and none drags', () => {
  const own = JSON.parse(R('voices/studio-tour-notes.json')).own || [], k = K.LANGS.indexOf(l);
  for (const s of K.STEPS) { if (own.includes(l + '/' + s.id)) continue; const sec = fs.statSync(path.join(ROOT, 'studio/tour-voice', l, s.id + '.mp3')).size / 6000, n = said(s.s[k]).length;
    assert.ok(sec > n / 22 && sec < n / 8, l + '/' + s.id + ': ' + sec.toFixed(1) + ' s for ' + n + ' letters'); }
});

test('Spanish: no "18 en 6" (it is read out as a date), the numbers stand in their own sentence', () => {
  for (const s of K.STEPS) assert.doesNotMatch(s.s[K.LANGS.indexOf('es')], /\d+ en \d/, s.id);
});

test('the look: no blur, nothing moves, no circles, 44 px', () => {
  assert.ok(!/blur\(|animation|transition|border-radius:50%/.test(CSS)); assert.match(CSS, /\.stt-snd\{flex:none;width:44px;height:44px/); assert.match(CSS, /\.stt-x\{[^}]*width:44px;height:44px/); assert.match(CSS, /\.stt-skip\{min-height:44px/);
  assert.match(T, /setItem|SOUND = 'lowi\.tutorial\.voice\.v1'/, 'one speaker switch for both tours');
});
