'use strict';
/* 27 Dec 2026 (evening): the lead's wiring of "Connect your AI" into the one-screen video maker (DECISIONS.md "27 Dec 2026
   (evening): Connect your AI", "The queue on the one screen"). A script the person's own AI assistant queued waits on the screen
   as an entry with nothing made: "From your assistant", its title, its words and one button with its price. Only that tap makes
   it. What is pinned here:
   - the entry keeps where it came from across a reload, and nothing else gets in through that field;
   - the queue is asked when the screen opens and never changes anything when it could not be asked;
   - a waiting script never pushes a finished video out; one the assistant took back leaves; one the person deleted stays gone;
   - making, changing, filming or deleting it tells the queue; nothing is spent before the tap.
   Fixture people only (Lena) with .example names. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/remix-core.js'), CC = require('../studio/connect-core.js');
const UI = R('studio/remix.js'), CX = R('studio/connect.js'), CSS = R('studio/remix.css');
const fnBody = (src, name) => { const a = src.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = src.indexOf('\n  function ', a + 10); return src.slice(a, b < 0 ? undefined : b); };
const ROW = { id: '0a1b2c3d-1111-4222-8333-444444444444', created_at: '2026-12-27T12:00:00Z',
  body: { title: 'Sunday sauce in ten minutes', look: 'car', lang: 'en', caption: 'Try it once.',
    scenes: [{ say: 'Stop buying jar sauce. This one takes ten minutes.', act: 'You sit in the parked car and talk to the camera.' }, { say: 'Garlic, tomatoes, butter. That is all.', act: 'You hold up three fingers and smile.' }],
    from: { id: 'V7', link: 'https://www.tiktok.com/@lena.kocht/video/7000000000000000001', creator: 'Lena', views: 81000 } } };

test('a queued script becomes an entry of the one screen with nothing made, and keeps where it came from across a reload', () => {
  const d = CC.fromQueue(ROW, C, Date.parse('2026-12-27T13:00:00Z'));
  assert.ok(d, 'the row is an entry'); assert.equal(d.kind, 'gen'); assert.equal(d.id, 'rxq0a1b2c3d111142228333444444444444'); assert.equal(d.run, false);
  assert.equal(C.stageOf(d), 'pics', 'its words are written; its pictures are the next step, and they wait for a tap');
  assert.ok(d.scenes.length === 2 && d.scenes.every(x => x.pic === 'none' && x.vid === 'none'), 'nothing is made');
  assert.equal(d.queue.id, ROW.id); assert.equal(d.queue.title, 'Sunday sauce in ten minutes'); assert.equal(d.queue.from.id, 'V7');
  const back = C.draftsLoad(JSON.stringify([d]));
  assert.equal(back.length, 1); assert.deepEqual(back[0].queue, { id: ROW.id, title: 'Sunday sauce in ten minutes', caption: 'Try it once.', lang: 'en', at: d.queue.at, from: { id: 'V7', link: d.queue.from.link, creator: 'Lena', views: 81000 }, took: false });
  back[0].queue.took = true; assert.equal(C.draftsLoad(JSON.stringify(back))[0].queue.took, true, 'that the person acted on it is kept');
});

test('nothing else gets in through that field: a made-up id, a script tag, extra keys', () => {
  const d = CC.fromQueue(ROW, C, 1);
  const bad = JSON.parse(JSON.stringify(d)); bad.queue = { id: 'not-an-id', title: 'x' };
  assert.equal(C.revive(bad).queue, undefined, 'no id of the queue, no field');
  const odd = JSON.parse(JSON.stringify(d)); odd.queue = { id: ROW.id, title: 'A <b>title</b>\nwith a line break', caption: 'c', lang: 'xx', at: 'yesterday', took: 'yes', secret: 'token', from: { id: 'V7', link: 'javascript:alert(1)', creator: 'Lena', views: -5, extra: 1 } };
  const q = C.revive(odd).queue;
  assert.deepEqual(Object.keys(q).sort(), ['at', 'caption', 'from', 'id', 'lang', 'title', 'took']);
  assert.ok(!/\n/.test(q.title)); assert.equal(q.lang, ''); assert.equal(q.at, ''); assert.equal(q.took, false, 'only true is true');
  assert.deepEqual(Object.keys(q.from).sort(), ['creator', 'id', 'link', 'views']); assert.equal(q.from.link, ''); assert.equal(q.from.views, 0);
  const plain = JSON.parse(JSON.stringify(d)); delete plain.queue; assert.equal(C.revive(plain).queue, undefined, 'an entry of the person\'s own has none');
});

test('the queue is asked when the screen opens, and when it could not be asked nothing changes', () => {
  assert.match(fnBody(UI, 'open'), /loadCR\(\)\.then\(resumeAll, resumeAll\);\n\s+pullQueue\(\);/, 'asked on opening, by nothing else');
  assert.equal(UI.split('pullQueue()').length - 1, 2, 'its definition and that one call');
  const pq = fnBody(UI, 'pullQueue');
  assert.match(pq, /var SC = W\.StudioConnect; if \(!SC \|\| !SC\.queue\) return;/); assert.match(pq, /if \(!r \|\| !r\.ok\) return;/, 'could not be asked: nothing changes');
  /* connect.js: queue() says whether it could be asked; pull() stays the list alone and never rejects */
  const qf = fnBody(CX, 'queue');
  assert.match(qf, /if \(!RC \|\| shut\(\)\) return Promise\.resolve\(\{ok: false, list: \[\]\}\);/, 'signed out or not a member: not asked at all');
  assert.match(qf, /function \(\) \{ return \{ok: false, list: \[\]\}; \}/, 'a failed request is not an empty queue');
  assert.match(qf, /var ok = !!\(j && Array\.isArray\(j\.rows\)\);/);
  assert.match(CX, /function pull\(\) \{ return queue\(\)\.then\(function \(r\) \{ return r\.list; \}\); \}/);
});

test('a waiting script never pushes a finished video out; one the assistant took back leaves; one the person deleted stays gone', () => {
  const pq = fnBody(UI, 'pullQueue');
  assert.match(pq, /if \(d \|\| drafts\(\)\.length >= LIM\.drafts\) return;/, 'free places only: the rest keep waiting on the server');
  assert.match(pq, /if \(!d\.queue \|\| d\.queue\.took \|\| here\[d\.id\] \|\| !waits\(d\)\) return;/, 'only an untouched, unmade script of the queue can leave by itself');
  assert.match(pq, /if \(c\.gone\.indexOf\(x\.id\) >= 0 \|\| \(d && d\.queue && d\.queue\.took\)\) \{ SC\.done\(x\); return; \}/, 'deleted or acted on, but the queue had not heard: it is told again and the script does not come back');
  assert.match(pq, /sort\(function \(a, b\) \{ return a\.ts - b\.ts; \}\)/, 'oldest first, so the newest is in front');
  assert.match(pq, /if \(fresh && !running\(\)\) \{ CUR = fresh; SURE = ''; \}/, 'a new arrival is what the screen shows, unless something is being made');
  assert.match(fnBody(UI, 'waits'), /return !!d\.queue && !d\.run && !d\.fail && d\.stage !== 'done' && !made\(d\);/);
  const dd = fnBody(UI, 'dropDraft');
  assert.match(dd, /if \(d\.queue\) \{ var c = comp\(\); if \(c\.gone\.indexOf\(d\.id\) < 0\) c\.gone = c\.gone\.concat\(d\.id\)\.slice\(-40\); saveComp\(\); took\(d\); \}/);
  assert.match(fnBody(UI, 'comp'), /gone: \(Array\.isArray\(o\.gone\) \? o\.gone : \[\]\)\.map\(String\)\.filter\(function \(x\) \{ return \/\^rxq\[0-9a-f\]\{32\}\$\/\.test\(x\); \}\)\.slice\(-40\)/);
  assert.match(fnBody(UI, 'stop'), /if \(gate && !made\(d\) && !d\.queue\)/, 'a run that stops at the door does not throw the assistant\'s script away');
});

test('only a tap makes it: the card says whose it is, shows its words and one button with its price; the queue is told then', () => {
  const card = fnBody(UI, 'cardHTML'), a = card.indexOf('else if (waits(d))'), b = card.indexOf('else if (code)');
  assert.ok(a > 0 && b > a, 'a waiting script is not shown as a stopped run');
  const mine = card.slice(a, b);
  assert.match(mine, /esc\(t\('gFromAi'\)\)/); assert.match(mine, /esc\(d\.queue\.title \|\| d\.topic\)/); assert.match(mine, /d\.scenes\.map\(function \(x\) \{ return x\.say; \}\)/, 'its words are in view before anything is made');
  assert.match(mine, /data-rx="retry">' \+ esc\(t\('gMakeIt'\) \+ credLabel\(C\.genLeft\(d, CR, false\)\.total\)\)/, 'the button says what it costs'); assert.match(mine, /esc\(t\('gQReady'\)\)/);
  assert.equal((mine.match(/data-rx="/g) || []).length, 1, 'one button');
  const rt = fnBody(UI, 'retry'), i = rt.indexOf('lack(C.genLeft(d, CR, false).total)'), j = rt.indexOf('took(d);'), k = rt.indexOf('go(d)');
  assert.ok(i > 0 && j > i && k > j, 'the queue is told after the checks and before anything is asked for');
  assert.match(rt, /if \(!faces\(\)\.length && d\.scenes\.some\(function \(x\) \{ return x\.pic !== 'ok'; \}\)\) \{ tell\(t\('needFace'\)\); return pageYou\(\); \}/, 'no selfie yet: that page, nothing spent');
  const tk = fnBody(UI, 'took');
  assert.match(tk, /if \(!d \|\| !d\.queue\) return;/); assert.match(tk, /if \(!d\.queue\.took\) \{ d\.queue\.took = true; if \(byId\(d\.id\)\) save\(\); \}/); assert.match(tk, /if \(SC && SC\.done\) SC\.done\(d\);/);
  assert.match(UI, /if \(k === 'words'\) \{ took\(d\); return pageScript\(d\); \}/); assert.match(UI, /if \(k === 'film'\) \{ took\(d\); return pageFilm\(d\); \}/);
  assert.ok(!/took\(/.test(fnBody(UI, 'pullQueue').replace(/d\.queue\.took/g, '')), 'arriving on the screen is not acting on it');
  assert.ok(!/go\(|makePic\(|makeClip\(|AM\(\)\.call|call\(\{/.test(fnBody(UI, 'pullQueue')), 'arriving asks for nothing and spends nothing');
});

test('its words are there in English, German and Spanish; the strip marks it as new, not as failed', () => {
  for (const k of ['gFromAi', 'gMakeIt', 'gQReady', 'gItemQ']) { const w = C.TX[k]; assert.ok(Array.isArray(w) && w.length === 3 && w.every(x => typeof x === 'string' && x.length > 3), k); assert.equal(new Set(w).size, 3, k + ' differs per language'); }
  assert.ok(!/chatgpt|claude|gemini|openai|anthropic|google/i.test(['gFromAi', 'gMakeIt', 'gQReady', 'gItemQ'].map(k => C.TX[k].join(' ')).join(' ')), 'no assistant or company is named');
  const st = fnBody(UI, 'stripHTML');
  assert.match(st, /bad = !d\.run && d\.stage !== 'done' && !waits\(d\);/); assert.match(st, /class="rx-it' \+ \(waits\(d\) \? ' is-new' : ''\) \+ '"/);
  assert.match(CSS, /\.rx-it\.is-new\{outline:2px solid var\(--ld-accent,#5eead4\)/); assert.match(CSS, /\.rx-now\.rx-from\{/); assert.match(CSS, /\.rx-qt\{/);
});

test('the server\'s copies of the rules carry it, the papers say it, and no file ends with a blank line', () => {
  for (const f of ['supabase/functions/ai-media/remix-core.ts', 'supabase/functions/studio-mcp/remix-core.ts']) assert.match(R(f), /function queueOf\(q\)/, f + ' is in step');
  const DEC = R('DECISIONS.md'), DATA = R('DATA_CONTRACTS.md'), MAP = R('SCREEN_MAP.md'), TST = R('TESTING.md');
  assert.match(DEC, /The queue on the one screen/); assert.match(DATA, /`queue: \{id, title, caption, lang, at, from, took\}`/); assert.match(DATA, /`gone`/);
  assert.match(MAP, /From your assistant/); assert.match(TST, /studio-queue-20261227\.test\.cjs/);
  for (const f of ['studio/remix.js', 'studio/remix-core.js', 'studio/remix.css', 'studio/connect.js', 'tests/studio-queue-20261227.test.cjs', 'DECISIONS.md', 'DATA_CONTRACTS.md', 'SCREEN_MAP.md', 'TESTING.md']) assert.ok(!/\n\n$/.test(R(f)), f);
});
