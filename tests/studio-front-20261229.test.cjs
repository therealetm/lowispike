'use strict';
/* 29 Dec 2026, night: the changed Studio files carry the next number (DECISIONS.md "Your place, your voice, and speech made in the video"). */
/* 29 Dec 2026, evening. Emmanuel, after the first AI video came back from his assistant: "it takes too many clicks to find it. So it
   should be in the main page of the Creator Studio ... We have the B-roll. Maybe put that into a playlist or folder ... Then the AI
   stuff, with the food and the talking head. You need to organize it properly." Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SHELF = R('studio/ai-shelf.js'), SPACE = R('studio/space.js'), HOME = R('studio/home.js'), HO = R('studio/handoff.js'), CX = R('studio/connect.js'), HUB = R('studio/hub.css'), PAGE = R('studio/index.html'), FN = R('supabase/functions/studio-mcp/index.ts');
const CC = require('../studio/connect-core.js');
const plain = x => JSON.parse(JSON.stringify(x)), tick = () => new Promise(r => setImmediate(r));
const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
const vid = u => [{kind: 'video', name: 'clip.mp4', url: u}];
const JOBS = () => [{id: 'w', kind: 'talk_video', state: 'working', title: 'Three pans', created_at: ago(.1), files: []}, {id: 'a', kind: 'food_video', state: 'ready', title: 'Meal prep bowls', created_at: ago(2), files: vid('https://x.example/a1')},
  {id: 'b', kind: 'talk_video', state: 'posted', title: '', created_at: ago(1), files: vid('https://x.example/b1')}];

function boot(o) {
  o = Object.assign({L: 'en', user: {id: 'u1'}, jobs: JOBS(), seen: true}, o || {});
  const store = o.store || {}, timers = [], ticks = [], calls = [], opened = [], pages = [];
  if (o.user) store['lowi.auth'] = JSON.stringify({user: o.user});
  const D = {hidden: false, addEventListener() { }, querySelector: () => o.seen ? {} : null, body: {appendChild() { }}, createElement: () => ({style: {}, setAttribute() { }, removeAttribute() { }, addEventListener() { }, load() { }, remove() { }})};
  const W = {document: D, STUDIO: {L: o.L, esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')}, StudioConnectCore: CC, localStorage: {getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }},
    StudioConnect: {jobList: () => { calls.push(1); return Promise.resolve(typeof o.answer === 'function' ? o.answer(calls.length) : {ok: true, jobs: o.jobs}); }}, StudioHandoff: {open: q => opened.push(q)}, StudioPages: {push: (id, q) => pages.push([id, q]), get: () => null}};
  W.parent = W; W.window = W;
  vm.runInNewContext(SHELF, {window: W, document: D, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout() { }, setInterval: (f, ms) => { ticks.push([f, ms]); return ticks.length; }, clearInterval() { }, Date, JSON, Math, String, Array, Object, Promise, isFinite});
  return {SH: W.StudioShelf, W, D, store, timers, ticks, calls, opened, pages, o};
}

/* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the record button is the first way to make a video. Before: last, fixed over the page. */
/* 31 Dec 2026 (DECISIONS.md "The Studio asks one thing at a time"): the next step, the four ways, the videos, two doors. Before: person, camera, makers, videos, folders, helpers, all on one page. */
test('the front page from top to bottom: the next step, the four ways to make something, the AI videos, two doors; the person, the folders and the helpers behind the doors', () => {
  const w = {document: {}, localStorage: {getItem: () => null, setItem() { }}, STUDIO: {L: 'en', esc: String, sw: () => [], fmtViews: String, cover: () => ''}, location: {}, setTimeout, clearTimeout, StudioRemix: {open() { }}, StudioAiMedia: {openFood() { }}, StudioShelf: {nextHTML: () => '<section class="cs-next"></section>', html: () => '<section class="cs-ai"></section>'}, StudioConnect: {open() { }, title: () => 'C', icon: () => ''}};
  w.window = w; vm.runInNewContext(SPACE, w); const h = w.StudioSpace.html({name: 'Lena'});
  const at = ['cs-next"', 'data-h="pfood"', 'data-h="remix"', 'data-h="remixt"', 'class="cs-rec"', 'class="cs-ai"', 'data-h="csMine"', 'data-h="csMore"'].map(x => h.indexOf(x)); assert.doesNotMatch(h, /cs-head|cs-fold"|data-h="connect"/);
  const mine = w.StudioSpace.mineHTML({name: 'Lena'}); assert.ok(mine.indexOf('cs-head"') > 0 && mine.indexOf('data-h="csFold"') > mine.indexOf('cs-head"')); assert.match(w.StudioSpace.moreHTML(), /data-h="connect"/); assert.match(HOME, /if \(k === 'csMine' \|\| k === 'csMore'\) return W\.StudioSpace && W\.StudioSpace\.door\(/);
  assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1])), at.join());
});

test('the row: finished videos first and newest first, then what waits; one tap opens it, and "New" stays until then', async () => {
  const b = boot(); assert.equal(b.SH.html(), '<section class="cs-ai is-0" hidden></section>', '31 Dec 2026: no box that says nothing (before: a sentence)'); assert.equal(b.SH.nextHTML(), '');
  assert.equal(await b.SH.load(), true); /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): what is being made right now stands before the finished ones, with its bar. Before: ['b', 'a', 'w']. */ assert.deepEqual(plain(b.SH.list().map(j => j.id)), ['w', 'b', 'a']);
  let h = b.SH.html(); assert.equal((h.match(/class="cs-ain"/g) || []).length, 2); /* 31 Dec 2026 (late, DECISIONS.md "The Studio's front page is a status report"): what is being made stands on top, once; its tile is on the page with every video. Before: in this row. */ assert.doesNotMatch(h, /data-id="w"/); assert.match(b.SH.nowHTML(), /data-id="w"/); b.SH.page(); h += b.pages.pop()[1].html; assert.match(h, /aria-label="Play: Talking video, New"/, 'without a title its kind is the name'); assert.match(h, /class="cs-ait is-making"[^>]*data-id="w"/); assert.match(h, /<span class="cs-aib"><i style="width:\d+%"><\/i><\/span>/, 'its bar'); assert.doesNotMatch(h, /<em>\d+:\d\d<\/em>/, '31 Dec 2026 (late): no bare clock on the tile, it said nothing about work (before: its running time)');
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): three across and no strip: See all from the fourth on; with one or two the last place is the door to a new video. Before: from three on. */
  assert.match(h, /aiAll">See all <span>3</, '31 Dec 2026 (late): the one being made is not in this row, so See all is there. Before: from the fourth on'); const four = boot({jobs: JOBS().concat([{id: 'd', kind: 'food_video', state: 'posted', title: 'Soup', created_at: ago(9), files: vid('https://x.example/d1')}])}); await four.SH.load(); assert.match(four.SH.html(), /data-h="aiAll">See all <span>4<\/span>/); assert.equal((four.SH.html().match(/class="cs-ait/g) || []).length, 3);
  const two = boot({jobs: JOBS().slice(1)}); two.W.StudioRemix = {open() { }}; await two.SH.load(); /* 31 Dec 2026: the four ways stand right above it, so no fifth door. Before: a plus tile */ assert.match(two.SH.html(), /n2">/); assert.doesNotMatch(two.SH.html(), /cs-aiplus/); assert.doesNotMatch(two.SH.html(), /aiAll/);
  b.SH.open('a'); assert.equal(b.opened[0].job, 'a'); assert.equal(b.opened[0].ready, true);
  h = b.SH.html(); assert.equal((h.match(/class="cs-ain"/g) || []).length, 1); assert.match(h, /aria-label="Play: Meal prep bowls"/);
  b.SH.open('w'); assert.equal(b.opened[1].ready, false, 'what waits opens the hand-off page');
  b.SH.page(); assert.equal(b.pages[0][0], 'aivids'); /* night: an unknown id comes from the note "your video is ready", before the row knows the video: the page asks for it. Before: false. */ assert.equal(b.SH.open('nope'), true); assert.equal(b.opened[2].job, 'nope'); assert.equal(b.SH.open(''), false);
});

test('one picture source per video: a new address on every answer never reloads a tile', async () => {
  const b = boot(); await b.SH.load(); const one = b.SH.html(); assert.match(one, /<span class="cs-im is-none"><\/span>/, '31 Dec 2026 (a black tile on an iPhone): a plain colour until its picture is taken. Before: the video itself'); assert.doesNotMatch(one, /<video/);
  b.o.jobs = JOBS().map(j => ({...j, files: j.files.map(f => ({...f, url: f.url + '-next'}))})); await b.SH.load(true); assert.equal(b.SH.html(), one);
});

test('asked too early it asks again: not allowed yet, then no answer yet, then the videos', async () => {
  const b = boot({answer: n => n === 1 ? {ok: false, shut: true, jobs: []} : n === 2 ? {ok: false, jobs: []} : {ok: true, jobs: JOBS()}});
  assert.equal(await b.SH.load(), false); assert.equal(b.timers.at(-1)[1], 1500);
  assert.equal(await b.SH.load(true), false); assert.equal(b.timers.at(-1)[1], 2050, 'two seconds, not a minute');
  assert.match(CX, /shut\(\) \? Promise\.resolve\(\{ok: false, shut: true, jobs: \[\]\}\)/);
});

test('nothing is asked for a guest or for a page nobody looks at; it asks again only while something fresh waits', async () => {
  for (const user of [null, {id: 'g', is_anonymous: true}]) { const g = boot({user}); await g.SH.load(true); assert.equal(g.calls.length, 0); assert.match(g.SH.html(), /is-0" hidden/); }
  const n = boot({seen: false}); await n.SH.load(true); assert.equal(n.calls.length, 0);
  const f = boot(); await f.SH.load(); assert.equal(f.timers.at(-1)[1], 10000, 'night: every 10 seconds while one is being made (before: 20 s)');
  const w = boot({jobs: [{id: 'q', kind: 'food_video', state: 'queued', title: 'x', created_at: ago(.1), files: []}]}); await w.SH.load(); assert.equal(w.timers.at(-1)[1], 20000, 'every 20 seconds while one only waits');
  const old = boot({jobs: [{id: 'o', kind: 'food_video', state: 'queued', title: 'x', created_at: ago(50), files: []}]}); await old.SH.load(); await tick(); assert.equal(old.timers.length, 0);
});

test('the row is there at once on the next visit, and only for the same person', async () => {
  const b = boot(); await b.SH.load(); const again = boot({store: b.store, answer: () => ({ok: false})}); assert.equal(again.SH.list().length, 3);
  assert.doesNotMatch(b.store['lowi.studio.ai.list.v1'], /https/, 'no address is kept on the phone');
  assert.equal(boot({store: b.store, user: {id: 'u2'}}).SH.list().length, 0);
});

test('words in three languages, plain, and the assistant only by its one name', () => {
  const T = boot().SH._T; for (const k of Object.keys(T)) { assert.equal(T[k].length, 3, k); for (const s of T[k]) { assert.ok(s && s.length < 60, k); assert.doesNotMatch(s, /MCP|queue|server|token|assistant/i); } }
  assert.ok(!SHELF.includes("'" + CC.HELPER.name)); assert.equal(T.wait[1], 'Noch nicht bei {n}'); assert.equal(T.work, undefined, '31 Dec 2026: never "is on it" while nobody told it');
});

test('a finished video opens without making a new address, plays after the tap, and saves with the phone\'s own sheet', () => {
  /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): only a video nobody has begun yet gets a new address; a finished one and a preview play at once. */
  const op = HO.slice(HO.indexOf('  function open(o)')); assert.match(op, /if \(view\(j\) === 'send'\) return start\(\); me\.step = 'ready'; me\.since = Date\.now\(\); paint\(\); if \(view\(j\) === 'done' \|\| view\(j\) === 'prev'\) \{ keepFile\(\);[^}]*play\(\);/);
  assert.match(HO, /if \(phone\(\) && navigator\.canShare\(\{files: \[fl\]\}\)\) return navigator\.share\(\{files: \[fl\]\}\)/); assert.match(HO, /e\.name === 'AbortError'\) return;/, 'closing the sheet is no error');
  assert.equal(CC.t('hoTapAgain', 'en'), 'Ready. Tap once more.');
});

test('the folders: a page each, one step back, and an editor opened from a folder comes back to it', () => {
  assert.match(SPACE, /P\.push\('folder', \{title: t\(sub\)/); assert.match(HOME, /function outOfFold\(\)/); assert.match(HOME, /var ff = FROMF; FROMF = ''; if \(ff && HT === 'me' && W\.StudioSpace\) W\.StudioSpace\.fold\(a, ff\);/);
  assert.match(HOME, /if \(P\.get\('folder'\)\) P\.close\('folder'\); W\.scrollTo/, 'the empty Saved folder leads to the Swipe file, not under itself');
  assert.match(SHELF, /class="bx bx-k-violet cs-aig"/); assert.match(HUB, /\.bx-t\.cs-fold\{[^}]*min-height:78px/);
  assert.match(SPACE, /only real pictures/, 'a saved video without a picture puts no scraps of text on the folder');
});

test('the room above every page is kept free once: 0 inside the app\'s frame', () => {
  assert.match(PAGE, /window\.parent!==window&&window\.frameElement\)document\.documentElement\.classList\.add\('st-framed'\)/); assert.match(R('studio/st.css'), /html\.st-framed\{--st-sat:0px\}/);
  for (const f of ['st', 'connect', 'remix', 'creators']) assert.doesNotMatch(R('studio/' + f + '.css').replace(/var\(--st-sat,env\(safe-area-inset-top,0px\)\)/g, ''), /env\(safe-area-inset-top/, f);
});

test('deleted means deleted: the finished files of that job leave the store too, and only that job\'s', () => {
  const d = FN.slice(FN.indexOf('if (b.action === "job_delete" || b.action === "job_posted")'), FN.indexOf('if (b.action === "queue_pull")'));
  assert.match(d, /CC\.JOB_INPUTS\.map/); assert.match(d, /if \(p\.startsWith\(at\)\) gone\.push\(p\);/); assert.match(d, /prefixes: gone/); assert.ok(d.indexOf('jobsOf(me.uid)') < d.indexOf('call("studio_job_set"'), 'the names are read before the row is gone');
});

test('loaded in order and written down', () => {
  const at = s => { const i = PAGE.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('<script src="handoff.js?v=35">') < at('<script src="ai-shelf.js?v=22">') && at('<script src="ai-shelf.js?v=22">') < at('<script src="../video-ready.js?v=4">') && at('<script src="../video-ready.js?v=4">') < at('<script src="home.js?v=36">'));   /* 29 Dec 2026, night (plain labels, pictures without half words, more photos of you; tests/avatar-photo-20261229.test.cjs): handoff v=6, ai-shelf v=3, video-ready v=2, connect.js and connect.css v=8, me.js v=3, space.js v=6, hub.css v=13. Before: 5, 2, 1, 7, 7, 2, 5, 12 */ /* 30 Dec 2026 (the box look behind the tabs): home v24, member v8. Before: 23, 7 */
  assert.match(R('DECISIONS.md'), /## 29 Dec 2026: the Studio's front page \(front\)/); for (const f of ['SCREEN_MAP.md', 'ARCHITECTURE.md', 'DATA_CONTRACTS.md', 'TESTING.md']) assert.ok(R(f).includes('ai-shelf'), f);
});
